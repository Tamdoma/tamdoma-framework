import { readdir, readFile } from "fs/promises";
import path from "path";
import { DeployLog, NetworkConfig } from "../../../scripts/libraries/contracts";
import { cloudflareTransport } from "../../../../_shared/libraries/cf-transport";
import { halt } from "../../../scripts/libraries/halt-codes";
import { isTransientStatus, resolveLivenessAddresses, type DohDeps } from "../liveness";

export type UrlSmokeInput = {
  distPath: string;
  origin: string;
  config: NetworkConfig;
  dryRun?: boolean;
  // Addresses liveness settled in the same call; when present the smoke
  // resolves nothing and pins every emitted URL to them (design D G5).
  addresses?: string[];
};

export type UrlSmokeDeps = DohDeps & {
  fetch?: typeof fetch;
  pinned?: (hostnameUrl: string | URL, address: string, init?: RequestInit) => Promise<Response>;
};

const ANCHOR_RE = /<a\b[^>]*?\bhref\s*=\s*"([^"]*)"/gi;
const FORM_ACTION_RE = /<form\b[^>]*?\baction\s*=\s*"([^"]*)"/gi;
const CANONICAL_RE = /<link\b[^>]*?\brel\s*=\s*"canonical"[^>]*?\bhref\s*=\s*"([^"]*)"/i;
const CANONICAL_ALT_RE = /<link\b[^>]*?\bhref\s*=\s*"([^"]*)"[^>]*?\brel\s*=\s*"canonical"/i;
const OG_URL_RE = /<meta\b[^>]*?\bproperty\s*=\s*"og:url"[^>]*?\bcontent\s*=\s*"([^"]*)"/i;
const ROBOTS_RE = /<meta\b[^>]*?\bname\s*=\s*"robots"[^>]*?\bcontent\s*=\s*"([^"]*)"/i;
export const SITEMAP_LOC_RE = /<loc>([^<]+)<\/loc>/g;

const isIndexable = (html: string): boolean => {
  const robots = ROBOTS_RE.exec(html)?.[1] ?? "";
  return !robots.split(/[,\s]+/).some((token) => token.toLowerCase() === "noindex");
};

const canonicalOf = (html: string): string | null =>
  CANONICAL_RE.exec(html)?.[1] ?? CANONICAL_ALT_RE.exec(html)?.[1] ?? null;

// A dotted last segment is an asset file, not a page route.
const looksLikeFile = (pathname: string): boolean => {
  const last = pathname.split("/").at(-1) ?? "";
  return last.includes(".");
};

const toEmittedUrl = (raw: string, origin: string, pagePath: string): string | null => {
  const value = raw.trim();
  if (value === "" || value.startsWith("#")) return null;
  let url: URL;
  try {
    url = value.startsWith("/") || value.startsWith("http")
      ? new URL(value, origin)
      : new URL(value, `${origin}${pagePath}`);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  url.hash = "";
  if (looksLikeFile(url.pathname)) return null;
  return url.toString();
};

const walkHtml = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walkHtml(full)));
    else if (entry.name.endsWith(".html")) files.push(full);
  }
  return files;
};

const defaultSleep = (ms: number): Promise<void> => Bun.sleep(ms);

const pageRouteOf = (distPath: string, file: string): string =>
  file === path.join(distPath, "index.html")
    ? "/"
    : `/${path.relative(distPath, path.dirname(file)).split(path.sep).join("/")}`;

// Every emitted page URL, deduplicated: sitemap locs, canonical and og:url on
// indexable pages, and anchor/form targets on all pages. Non-indexable pages
// contribute their links but not their own canonical or og:url, so the 404
// page's self-og:url never enters the set.
const emittedPageUrls = async (distPath: string, origin: string): Promise<Set<string>> => {
  const urls = new Set<string>();
  const sitemap = await readFile(path.join(distPath, "sitemap.xml"), "utf8").catch(() => "");
  for (const match of sitemap.matchAll(SITEMAP_LOC_RE)) {
    const url = toEmittedUrl(match[1] as string, origin, "/");
    if (url !== null) urls.add(url);
  }
  for (const file of await walkHtml(distPath)) {
    const html = await readFile(file, "utf8");
    const pagePath = pageRouteOf(distPath, file);
    if (isIndexable(html)) {
      const canonical = canonicalOf(html);
      if (canonical !== null) {
        const url = toEmittedUrl(canonical, origin, pagePath);
        if (url !== null) urls.add(url);
      }
      const ogUrl = OG_URL_RE.exec(html)?.[1];
      if (ogUrl !== undefined) {
        const url = toEmittedUrl(ogUrl, origin, pagePath);
        if (url !== null) urls.add(url);
      }
    }
    for (const re of [ANCHOR_RE, FORM_ACTION_RE]) {
      re.lastIndex = 0;
      for (const match of html.matchAll(re)) {
        const url = toEmittedUrl(match[1] as string, origin, pagePath);
        if (url !== null) urls.add(url);
      }
    }
  }
  return urls;
};

// Round 1 requests every URL emitted by the real dist with redirects off.
// Every URL must answer a direct 200. Each indexable page must have a
// self-canonical (design "Trailing slash", brief criteria 3-5).
//
// A 5xx answer or thrown request marks the URL for retry. A redirect, any
// other non-200, or a foreign canonical is recorded as a permanent failure.
// After the round completes, the smoke passes if all URLs have passed. A
// permanent failure or the liveness_check_attempts limit ends the smoke with
// URL_SMOKE_FAILED if any URLs still fail. Otherwise, wait the liveness backoff
// and retry only the marked URLs. The halt lists each failed URL once, with
// the last status or error for those marked for retry.
//
// Resolution: with `input.addresses` (passed down from liveness in the same
// call) nothing resolves; without them the origin host settles once per run
// through the same DoH path as liveness and a settle failure halts
// LIVENESS_SETTLE_TIMEOUT, never URL_SMOKE_FAILED. An injected deps.fetch is
// a serving-level fake that answers hostname URLs, so it never resolves.
export const checkUrlSmoke = async (
  input: UrlSmokeInput,
  deps: UrlSmokeDeps = {},
): Promise<DeployLog["url_smoke"]> => {
  if (input.dryRun) return { skipped: true, reason: "dry-run" };
  const transport = cloudflareTransport();
  const timeoutSeconds = input.config.infrastructure.liveness_check_timeout_seconds ?? 30;
  const concurrency = Math.max(1, input.config.infrastructure.url_smoke_concurrency ?? 8);
  const urls = [...(await emittedPageUrls(input.distPath, input.origin))].sort();
  if (urls.length === 0) {
    halt("URL_SMOKE_EMPTY", `no emitted page URLs found under ${input.distPath}`, "validation/url-smoke", { dist_path: input.distPath });
  }
  let request: (url: string) => Promise<Response>;
  if (deps.fetch !== undefined) {
    request = (url) => deps.fetch!(url, { redirect: "manual", signal: AbortSignal.timeout(timeoutSeconds * 1000) });
  } else {
    const pinned = deps.pinned ?? transport.pinnedFetch;
    const addresses = input.addresses ?? await resolveLivenessAddresses(new URL(input.origin).hostname, input.config, deps);
    request = async (url) => {
      for (const address of addresses) {
        try {
          return await pinned(url, address, { redirect: "manual", signal: AbortSignal.timeout(timeoutSeconds * 1000) });
        } catch {
          // Fail over to the next settled address inside this request.
        }
      }
      throw new Error(`no settled address answered ${url}`);
    };
  }
  const attempts = input.config.infrastructure.liveness_check_attempts ?? 60;
  const backoffSeconds = input.config.infrastructure.liveness_check_backoff_seconds ?? 30;
  const sleep = deps.sleep ?? defaultSleep;
  const failures: string[] = [];
  const started = performance.now();
  const retrying = new Map<string, string>();
  let round = 0;
  for (;;) {
    round += 1;
    const sweep = round === 1 ? urls : [...retrying.keys()].sort();
    retrying.clear();
    let cursor = 0;
    const worker = async (): Promise<void> => {
      while (cursor < sweep.length) {
        const url = sweep[cursor] as string;
        cursor += 1;
        let response: Response;
        try {
          response = await request(url);
        } catch (error) {
          retrying.set(url, `${url} request failed ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
        if (response.status !== 200) {
          if (isTransientStatus(response.status)) retrying.set(url, `${url} answered ${response.status}`);
          else failures.push(`${url} answered ${response.status}`);
          // The body is never read, so the transfer stays open until it is
          // cancelled — release the worker slot only after the socket is torn
          // down, or slow error bodies pile past the concurrency limit and
          // outlive the run (review F4). The received status is already
          // classified above, so a failing cancel must not mask it.
          try {
            await response.body?.cancel();
          } catch {
            // Cancellation cleanup failed; the status entry stands.
          }
          continue;
        }
        // The body is needed only for the canonical rule on a 200. A socket
        // closed mid-body rejects the read outside the request catch, and the
        // received status has already classified non-200 answers above; a 200
        // whose body never arrives can never prove its self-canonical, so it
        // is a permanent failure of this round, not a raw escape (review F1).
        let body: string;
        try {
          body = await response.text();
        } catch (error) {
          failures.push(`${url} answered 200 with an unreadable body (${error instanceof Error ? error.message : String(error)})`);
          continue;
        }
        if (isIndexable(body)) {
          const canonical = canonicalOf(body);
          const expected = toEmittedUrl(canonical ?? "", input.origin, "/");
          if (canonical === null || expected !== url) {
            failures.push(`${url} answered 200 with canonical ${canonical ?? "none"}`);
          }
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, sweep.length) }, () => worker()));
    if (failures.length > 0 || retrying.size === 0 || round >= attempts) break;
    await sleep(backoffSeconds * 1000);
  }
  for (const url of [...retrying.keys()].sort()) failures.push(retrying.get(url) as string);
  if (failures.length > 0) {
    halt("URL_SMOKE_FAILED", `${failures.length} emitted URL(s) failed: ${failures.join("; ")}`, "validation/url-smoke", { failures: failures.join("; ") });
  }
  return { skipped: false, urls_checked: urls.length, duration_seconds: Math.max(0, (performance.now() - started) / 1000) };
};
