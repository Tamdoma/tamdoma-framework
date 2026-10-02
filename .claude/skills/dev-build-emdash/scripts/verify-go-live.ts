#!/usr/bin/env bun
/**
 * verify-go-live.ts -- post-go-live domain verifier.
 *
 * Resolves the domain only through https://cloudflare-dns.com/dns-query
 * (DoH JSON) and pins the IP via curl --resolve, preserving the URL
 * hostname at the connection layer (learnings/history/
 * 2026-10-01-hostname-preserving-resolve.md). Never queries the system
 * resolver or fetches https://<domain> directly.
 *
 * Evidence gate (GO_LIVE_NO_DEPLOY_EVIDENCE) runs before any network call:
 * the go-live evidence file must exist and its custom_domain_results must
 * carry the domain with a success status (declared_in_wrangler_config for
 * config_declared, or the hostname itself for api_preserved).
 *
 * Sitemap host uses a local <loc> host check, not L4 verifyDeployedSitemap:
 * that function fetches via the global fetch with no injection point, so it
 * cannot satisfy the DoH-only pinned path (see report).
 *
 * Body reads use the brief curl shape with "-o -" instead of "-o /dev/null"
 * to capture the body alongside "-D -" headers; header-only reads use the
 * exact brief shape. Every curl argv includes --resolve. Bearer calls add
 * -H "Authorization: Bearer <token>" with the passed token, never printed.
 *
 * Finding codes are the AC3 names verbatim, plus GO_LIVE_MANIFEST and
 * GO_LIVE_ADMIN_REDIRECT for the section 4 required reads (manifest bearer
 * 200, anonymous admin redirect) which AC3 does not name. Halts use
 * CodedError (GO_LIVE_NO_PROJECT, GO_LIVE_NO_DEPLOY_EVIDENCE,
 * GO_LIVE_CONFIG_INVALID, GO_LIVE_DNS_FAILED, GO_LIVE_FETCH_FAILED).
 */

import { readFile } from "node:fs/promises";
import { load as loadYaml } from "js-yaml";
import { applyContentFix as realApplyContentFix, publishRevision as realPublishRevision, proveServedPage as realProveServedPage } from "./content-update";
import type { PlannedEmdashFix } from "./content-update";
import { PENDING_DRAFT_DETAIL, parseHasChanges } from "./lib/pending-draft";

export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

type SpawnResult = { stdout: string | Uint8Array; stderr: string; exitCode: number };
export type SpawnImpl = (argv: string[]) => Promise<SpawnResult>;

export interface GoLiveContentDeps {
  applyContentFix: typeof realApplyContentFix;
  publishRevision: typeof realPublishRevision;
  proveServedPage: typeof realProveServedPage;
}

export interface VerifyGoLiveInput {
  domain: string;
  goLiveEvidencePath: string;
  deployConfigPath: string;
  adminUserId: string;
  token: string;
  fetchImpl?: typeof fetch;
  spawnImpl?: SpawnImpl;
  projectRoot: string;
  contentDeps?: GoLiveContentDeps;
  // Bound for the post-purge MISS poll; tests pass 0 for a single poll.
  cachePollTimeoutMs?: number;
}

export interface GoLiveFinding {
  check: string;
  code: string;
  detail: string;
}

export interface VerifyGoLiveResult {
  ok: boolean;
  findings: GoLiveFinding[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const DOH_BASE = "https://cloudflare-dns.com/dns-query";

export const defaultSpawn: SpawnImpl = async (argv: string[]): Promise<SpawnResult> => {
  const proc = Bun.spawn(argv, { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).arrayBuffer().then((buffer: ArrayBuffer): Uint8Array => new Uint8Array(buffer)),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { stdout, stderr, exitCode };
};

interface ParsedHeaders {
  status: number;
  headers: Map<string, string>;
}

const parseHeaderBlock = (block: string, label: string): ParsedHeaders => {
  const lines: string[] = block.split(/\r?\n/);
  const statusLine: string = (lines[0] ?? "").trim();
  const statusMatch: RegExpMatchArray | null = statusLine.match(/^HTTP\/\S+\s+(\d{3})/);
  if (statusMatch === null) {
    throw new CodedError("GO_LIVE_FETCH_FAILED", label + " returned unparseable status line");
  }
  const status: number = Number(statusMatch[1]);
  const headers = new Map<string, string>();
  for (const line of lines.slice(1)) {
    const trimmed: string = line.trim();
    if (trimmed === "") continue;
    const at: number = trimmed.indexOf(":");
    if (at <= 0) continue;
    const name: string = trimmed.slice(0, at).trim().toLowerCase();
    const value: string = trimmed.slice(at + 1).trim();
    const prev: string | undefined = headers.get(name);
    headers.set(name, prev === undefined ? value : prev + ", " + value);
  }
  return { status, headers };
};

const splitHeadersBody = (stdout: string): { headerBlock: string; body: string } => {
  const idx: number = stdout.search(/\r?\n\r?\n/);
  if (idx < 0) return { headerBlock: stdout, body: "" };
  const sep: string | undefined = stdout.slice(idx).match(/^\r?\n\r?\n/)?.[0];
  const sepLen: number = sep === undefined ? 2 : sep.length;
  return { headerBlock: stdout.slice(0, idx), body: stdout.slice(idx + sepLen) };
};

interface CurlResult {
  status: number;
  headers: Map<string, string>;
  body: string;
}

const curlPinned = async (
  host: string,
  ip: string,
  reqPath: string,
  spawn: SpawnImpl,
  opts: { wantBody: boolean; token?: string },
): Promise<CurlResult> => {
  const url: string = "https://" + host + reqPath;
  const argv: string[] = [
    "curl",
    "--resolve",
    host + ":443:" + ip,
    "-sS",
    "-D",
    "-",
    "-o",
    opts.wantBody ? "-" : "/dev/null",
    url,
  ];
  if (opts.token !== undefined) argv.push("-H", "Authorization: Bearer " + opts.token);
  const res: SpawnResult = await spawn(argv);
  if (res.exitCode !== 0) {
    throw new CodedError("GO_LIVE_FETCH_FAILED", "curl to " + host + reqPath + " exited " + String(res.exitCode));
  }
  const stdout: string = typeof res.stdout === "string" ? res.stdout : new TextDecoder().decode(res.stdout);
  if (!opts.wantBody) {
    const parsed: ParsedHeaders = parseHeaderBlock(stdout, host + reqPath);
    return { status: parsed.status, headers: parsed.headers, body: "" };
  }
  const parts: { headerBlock: string; body: string } = splitHeadersBody(stdout);
  const parsed: ParsedHeaders = parseHeaderBlock(parts.headerBlock, host + reqPath);
  return { status: parsed.status, headers: parsed.headers, body: parts.body };
};

interface DohAnswer {
  data?: unknown;
}

const dohIp = async (host: string, fetchImpl: typeof fetch): Promise<string> => {
  const url: string = DOH_BASE + "?name=" + encodeURIComponent(host) + "&type=A";
  let res: Response;
  try {
    res = await fetchImpl(url, { headers: { Accept: "application/dns-json" } });
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("GO_LIVE_DNS_FAILED", "DoH query for " + host + " failed: " + message);
  }
  if (!res.ok) throw new CodedError("GO_LIVE_DNS_FAILED", "DoH query for " + host + " status " + String(res.status));
  const payload: unknown = await res.json() as unknown;
  const answers: unknown = isRecord(payload) ? payload["Answer"] : undefined;
  if (!Array.isArray(answers)) throw new CodedError("GO_LIVE_DNS_FAILED", "DoH answer for " + host + " has no Answer array");
  for (const entry of answers) {
    const data: unknown = isRecord(entry) ? (entry as DohAnswer)["data"] : undefined;
    if (typeof data === "string" && (data.includes(".") || data.includes(":"))) return data;
  }
  throw new CodedError("GO_LIVE_DNS_FAILED", "DoH answer for " + host + " has no A/AAAA data");
};

const sitemapLocHosts = (body: string): string[] => {
  const locs: string[] = [...body.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m: RegExpMatchArray) => m[1].trim());
  const hosts: string[] = [];
  for (const entry of locs) {
    if (!URL.canParse(entry)) {
      hosts.push("(unparseable:" + entry.slice(0, 80) + ")");
      continue;
    }
    hosts.push(new URL(entry).host);
  }
  return hosts;
};

const bodyUrlHosts = (body: string): string[] => {
  const urls: string[] = body.match(/https?:\/\/[^\s"'<>\\)]+/gi) ?? [];
  const hosts: string[] = [];
  for (const raw of urls) {
    const cleaned: string = raw.replace(/[.,;!?)]+$/, "");
    if (!URL.canParse(cleaned)) continue;
    hosts.push(new URL(cleaned).host);
  }
  return hosts;
};

// R6: curl-backed fetch for L9 calls. Domain URLs go via curl --resolve
// (pinned path); all other hosts delegate to fetchImpl (DoH only in tests).
export const makePinnedFetch = (domain: string, domainIp: string, spawn: SpawnImpl, fetchImpl: typeof fetch): typeof fetch => {
  const fn = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const urlStr: string = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    let parsed: URL;
    try {
      parsed = new URL(urlStr);
    } catch {
      return fetchImpl(input as never, init);
    }
    if (parsed.hostname !== domain) {
      return fetchImpl(input as never, init);
    }
    const method: string = (init?.method ?? "GET").toUpperCase();
    const headers = new Headers(init?.headers);
    let bodyStr: string | undefined = undefined;
    if (typeof init?.body === "string") bodyStr = init.body as string;
    else if (init?.body !== undefined && init?.body !== null) {
      throw new CodedError("GO_LIVE_FETCH_FAILED", "pinned fetch supports string bodies only");
    }
    const argv: string[] = ["curl", "--resolve", domain + ":443:" + domainIp, "-sS", "-D", "-", "-o", "-", urlStr];
    if (method !== "GET") argv.push("-X", method);
    for (const [k, v] of headers.entries()) argv.push("-H", k + ": " + v);
    if (bodyStr !== undefined) argv.push("--data", bodyStr);
    const res: SpawnResult = await spawn(argv);
    if (res.exitCode !== 0) throw new Error("curl exited " + String(res.exitCode));
    const stdout: Buffer = typeof res.stdout === "string" ? Buffer.from(res.stdout, "utf8") : Buffer.from(res.stdout);
    const parts: { headerBlock: string; body: string } = splitHeadersBody(stdout.toString("latin1"));
    const parsedHeaders: ParsedHeaders = parseHeaderBlock(parts.headerBlock, domain + parsed.pathname);
    const respHeaders = new Headers();
    for (const [k, v] of parsedHeaders.headers.entries()) respHeaders.set(k, v);
    return new Response(Buffer.from(parts.body, "latin1"), { status: parsedHeaders.status, headers: respHeaders });
  }) as unknown as typeof fetch;
  return fn;
};

interface EditableField {
  blockKey: string;
  field: string;
  oldValue: string;
}

const findGoLiveEditable = (data: Record<string, unknown>): EditableField | null => {
  const blocks: unknown = data["blocks"];
  if (!Array.isArray(blocks)) return null;
  for (const b of blocks) {
    if (!isRecord(b)) continue;
    const key: unknown = b["_key"];
    if (typeof key !== "string" || key === "") continue;
    for (const k of Object.keys(b)) {
      if (k === "_key" || k === "_type") continue;
      const v: unknown = b[k];
      if (typeof v === "string" && v !== "" && v.length < 500) return { blockKey: key, field: k, oldValue: v };
    }
  }
  return null;
};

export const verifyGoLive = async (input: VerifyGoLiveInput): Promise<VerifyGoLiveResult> => {
  if (!input.projectRoot) {
    throw new CodedError("GO_LIVE_NO_PROJECT", "go-live projectRoot is required");
  }
  const fetchImpl: typeof fetch = input.fetchImpl ?? fetch;
  const spawn: SpawnImpl = input.spawnImpl ?? defaultSpawn;
  const findings: GoLiveFinding[] = [];

  // Evidence gate before any network call.
  let evidenceRaw: string;
  try {
    evidenceRaw = await readFile(input.goLiveEvidencePath, "utf8");
  } catch {
    throw new CodedError("GO_LIVE_NO_DEPLOY_EVIDENCE", "go-live evidence not found: " + input.goLiveEvidencePath);
  }
  let evidence: unknown;
  try {
    evidence = JSON.parse(evidenceRaw) as unknown;
  } catch {
    throw new CodedError("GO_LIVE_NO_DEPLOY_EVIDENCE", "go-live evidence is not valid JSON");
  }
  const results: unknown = isRecord(evidence) ? evidence["custom_domain_results"] : undefined;
  const hasSuccess: boolean = Array.isArray(results) && results.some((r: unknown) =>
    isRecord(r) && r["hostname"] === input.domain &&
    (r["status"] === "declared_in_wrangler_config" || r["status"] === input.domain));
  if (!hasSuccess) {
    throw new CodedError(
      "GO_LIVE_NO_DEPLOY_EVIDENCE",
      "go-live evidence lacks " + input.domain + " with a success status",
    );
  }

  // Deploy config for workers.dev expectation (still no network).
  let deployRaw: string;
  try {
    deployRaw = await readFile(input.deployConfigPath, "utf8");
  } catch {
    throw new CodedError("GO_LIVE_CONFIG_INVALID", "deploy config not found: " + input.deployConfigPath);
  }
  let deploy: unknown;
  try {
    deploy = loadYaml(deployRaw) as unknown;
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("GO_LIVE_CONFIG_INVALID", "deploy config is not valid YAML: " + message);
  }
  const worker: unknown = isRecord(deploy) ? deploy["worker"] : undefined;
  const workersDevUrl: unknown = isRecord(worker) ? worker["workers_dev_url"] : undefined;
  const keepEnabled: boolean = isRecord(worker) && worker["workers_dev_post_go_live"] === "keep_enabled";
  if (typeof workersDevUrl !== "string" || !URL.canParse(workersDevUrl)) {
    throw new CodedError("GO_LIVE_CONFIG_INVALID", "deploy config worker.workers_dev_url is not a URL");
  }
  const workersHost: string = new URL(workersDevUrl).host;

  // EMDASH_SITE_URL evidence check (no network).
  const siteUrl: unknown = isRecord(evidence) ? evidence["emdash_site_url"] : undefined;
  if (siteUrl !== "https://" + input.domain) {
    findings.push({
      check: "site-url",
      code: "GO_LIVE_SITE_URL",
      detail: "evidence emdash_site_url is not https://" + input.domain,
    });
  }

  // Pinned resolution only through DoH.
  const domainIp: string = await dohIp(input.domain, fetchImpl);
  const workersIp: string = await dohIp(workersHost, fetchImpl);

  // workers.dev state.
  const workersRes: CurlResult = await curlPinned(workersHost, workersIp, "/", spawn, { wantBody: false });
  const expectedWorkers: number = keepEnabled ? 200 : 404;
  if (workersRes.status !== expectedWorkers) {
    findings.push({
      check: "workers-dev",
      code: "GO_LIVE_WORKERS_DEV",
      detail: "workers.dev " + workersHost + " status " + String(workersRes.status) + ", expected " + String(expectedWorkers),
    });
  }

  // Sitemap host (local check; L4 verifyDeployedSitemap cannot use the pinned path).
  const sitemap: CurlResult = await curlPinned(input.domain, domainIp, "/sitemap.xml", spawn, { wantBody: true });
  if (sitemap.status === 200) {
    const bad: string[] = sitemapLocHosts(sitemap.body).filter((h: string) => h !== input.domain);
    if (bad.length > 0) {
      findings.push({
        check: "sitemap-host",
        code: "GO_LIVE_SITEMAP_HOST",
        detail: "sitemap.xml names host " + bad[0],
      });
    }
  }

  // Robots host.
  const robots: CurlResult = await curlPinned(input.domain, domainIp, "/robots.txt", spawn, { wantBody: true });
  if (robots.status === 200) {
    const bad: string[] = bodyUrlHosts(robots.body).filter((h: string) => h !== input.domain);
    if (bad.length > 0) {
      findings.push({
        check: "robots-host",
        code: "GO_LIVE_ROBOTS_HOST",
        detail: "robots.txt names host " + bad[0],
      });
    }
  }

  // Bearer manifest 200.
  const manifest: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/manifest", spawn, { wantBody: false, token: input.token });
  if (manifest.status !== 200) {
    findings.push({
      check: "manifest",
      code: "GO_LIVE_MANIFEST",
      detail: "bearer manifest status " + String(manifest.status) + ", expected 200",
    });
  }

  // Anonymous admin redirect.
  const admin: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/admin", spawn, { wantBody: false });
  const location: string = admin.headers.get("location") ?? "";
  if (admin.status !== 302 || !location.includes("/_emdash/admin/login")) {
    findings.push({
      check: "admin-redirect",
      code: "GO_LIVE_ADMIN_REDIRECT",
      detail: "anonymous admin status " + String(admin.status) + ", expected 302 to login",
    });
  }

  // Media headers via bearer list then anonymous file fetch.
  const mediaList: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/media?limit=5", spawn, { wantBody: true, token: input.token });
  if (mediaList.status === 200 && mediaList.body.trim() !== "") {
    let mediaPayload: unknown = null;
    try {
      mediaPayload = JSON.parse(mediaList.body) as unknown;
    } catch {
      throw new CodedError("GO_LIVE_FETCH_FAILED", "media list returned non-JSON");
    }
    const items: unknown = isRecord(mediaPayload) && isRecord(mediaPayload["data"]) ? (mediaPayload["data"] as Record<string, unknown>)["items"] : undefined;
    const first: unknown = Array.isArray(items) ? items[0] : undefined;
    const filePath: string | null = isRecord(first) && typeof first["url"] === "string"
      ? (first["url"] as string)
      : isRecord(first) && typeof first["storageKey"] === "string"
        ? "/_emdash/api/media/file/" + (first["storageKey"] as string)
        : null;
    if (filePath !== null) {
      const mediaFile: CurlResult = await curlPinned(input.domain, domainIp, filePath, spawn, { wantBody: false });
      const cache: string = mediaFile.headers.get("cache-control") ?? "";
      const lower: string = cache.toLowerCase();
      if (!lower.includes("public") || !lower.includes("max-age=3600") || lower.includes("stale-while-revalidate")) {
        findings.push({
          check: "media-headers",
          code: "GO_LIVE_MEDIA_HEADERS",
          detail: "media file cache-control is not public, max-age=3600 without stale-while-revalidate",
        });
      }
    }
  }

  // Users list: second user after the operator GitHub sign-in.
  const users: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/admin/users?limit=100", spawn, { wantBody: true, token: input.token });
  if (users.status !== 200) throw new CodedError("GO_LIVE_FETCH_FAILED", "users list status " + String(users.status));
  let usersPayload: unknown;
  try {
    usersPayload = JSON.parse(users.body) as unknown;
  } catch {
    throw new CodedError("GO_LIVE_FETCH_FAILED", "users list returned non-JSON");
  }
  const userItems: unknown = isRecord(usersPayload) && isRecord(usersPayload["data"]) ? (usersPayload["data"] as Record<string, unknown>)["items"] : undefined;
  if (Array.isArray(userItems) && userItems.length > 1) {
    findings.push({
      check: "github-second-user",
      code: "GITHUB_SECOND_USER",
      detail: "users list holds " + String(userItems.length) + " users, expected 1",
    });
  }

  // Setup admin must carry a github OAuth account.
  const detail: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/admin/users/" + encodeURIComponent(input.adminUserId), spawn, { wantBody: true, token: input.token });
  if (detail.status !== 200) throw new CodedError("GO_LIVE_FETCH_FAILED", "admin detail status " + String(detail.status));
  let detailPayload: unknown;
  try {
    detailPayload = JSON.parse(detail.body) as unknown;
  } catch {
    throw new CodedError("GO_LIVE_FETCH_FAILED", "admin detail returned non-JSON");
  }
  const item: unknown = isRecord(detailPayload) && isRecord(detailPayload["data"]) ? (detailPayload["data"] as Record<string, unknown>)["item"] : undefined;
  const oauth: unknown = isRecord(item) ? item["oauthAccounts"] : undefined;
  const linked: boolean = Array.isArray(oauth) && oauth.some((a: unknown) =>
    isRecord(a) && typeof a["provider"] === "string" && (a["provider"] as string).toLowerCase() === "github");

  // Unsafe domain state stops mutation proofs; missing human OAuth does not.
  if (findings.length > 0) return { ok: false, findings };
  if (!linked) {
    findings.push({
      check: "oauth-linked",
      code: "GO_LIVE_OAUTH_UNLINKED",
      detail: "setup admin has no github OAuth account",
    });
  }

  const projectRootResolved: string = path.resolve(input.projectRoot);
  const siteBase: string = "https://" + input.domain;

  // (a) deployed crawl/comparison through pinned --resolve.
  try {
    const crawlPath: string = path.join(import.meta.dir, "crawl-compare.ts");
    const crawlArgv: string[] = [process.execPath, crawlPath, "--project", projectRootResolved, "--base-url", siteBase, "--resolve", input.domain + ":443:" + domainIp];
    const crawlRes: SpawnResult = await spawn(crawlArgv);
    if (crawlRes.exitCode !== 0) {
      findings.push({ check: "crawl", code: "GO_LIVE_CRAWL", detail: "crawl-compare exit " + String(crawlRes.exitCode) });
    }
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    findings.push({ check: "crawl", code: "GO_LIVE_CRAWL", detail: "crawl spawn failed: " + message.slice(0, 200) });
  }

  // (b) public-page cache behavior. The crawl above fetches "/" first, so
  // the edge is warm when we arrive; re-publish the current home revision to
  // force a cache purge, then poll "/" until MISS (bounded). A pending
  // draft would be promoted by that publish, so it stops the check first.
  // Without one the publish changes no content, so nothing needs a revert.
  try {
    const mapRaw: string = await readFile(path.join(projectRootResolved, "page-entry-map.json"), "utf8");
    const mapEntries: unknown = JSON.parse(mapRaw) as unknown;
    const homeRow: Record<string, unknown> | undefined = Array.isArray(mapEntries)
      ? mapEntries.find((row: unknown): boolean => isRecord(row) && row["route"] === "/" && typeof row["collection"] === "string" && typeof row["entry_id"] === "string") as Record<string, unknown> | undefined
      : undefined;
    if (homeRow === undefined) throw new Error("page-entry-map.json holds no / entry");
    const homeCollection: string = homeRow["collection"] as string;
    const homeEntryId: string = homeRow["entry_id"] as string;
    const homeEntry: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/content/" + encodeURIComponent(homeCollection) + "/" + homeEntryId, spawn, { wantBody: true, token: input.token });
    if (homeEntry.status !== 200) throw new Error("home entry status " + String(homeEntry.status));
    const homeEnvelope: unknown = JSON.parse(homeEntry.body) as unknown;
    const homeData: unknown = isRecord(homeEnvelope) ? homeEnvelope["data"] : undefined;
    const homeRev: unknown = isRecord(homeData) ? homeData["_rev"] : undefined;
    if (typeof homeRev !== "string" || homeRev === "") throw new Error("home entry has no _rev");
    const compareApiPath: string = "/_emdash/api/content/" + encodeURIComponent(homeCollection) + "/" + homeEntryId + "/compare";
    const homeCompare: CurlResult = await curlPinned(input.domain, domainIp, compareApiPath, spawn, { wantBody: true, token: input.token });
    if (homeCompare.status !== 200) throw new Error("home compare status " + String(homeCompare.status));
    if (parseHasChanges(homeCompare.body, compareApiPath)) throw new Error(PENDING_DRAFT_DETAIL);
    const cachePublishFn: GoLiveContentDeps["publishRevision"] = input.contentDeps?.publishRevision ?? realPublishRevision;
    const prevToken: string | undefined = process.env["EMDASH_TOKEN"];
    process.env["EMDASH_TOKEN"] = input.token;
    const prevFetch: typeof fetch = globalThis.fetch;
    globalThis.fetch = makePinnedFetch(input.domain, domainIp, spawn, fetchImpl);
    try {
      await cachePublishFn(homeCollection, homeEntryId, homeRev, siteBase);
    } finally {
      globalThis.fetch = prevFetch;
      if (prevToken === undefined) delete process.env["EMDASH_TOKEN"];
      else process.env["EMDASH_TOKEN"] = prevToken;
    }
    let miss: CurlResult | null = null;
    let lastCf: string | undefined = undefined;
    const missDeadline: number = Date.now() + (input.cachePollTimeoutMs ?? 30000);
    for (;;) {
      const cur: CurlResult = await curlPinned(input.domain, domainIp, "/", spawn, { wantBody: false });
      lastCf = cur.headers.get("cf-cache-status");
      if (lastCf === "MISS") {
        miss = cur;
        break;
      }
      if (Date.now() >= missDeadline) break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    if (miss === null) throw new Error("purge did not settle to MISS, last cf-cache-status " + String(lastCf));
    const first: CurlResult = miss;
    const second: CurlResult = await curlPinned(input.domain, domainIp, "/", spawn, { wantBody: false });
    const cc1: string = first.headers.get("cache-control") ?? "";
    const cc2: string = second.headers.get("cache-control") ?? "";
    const ccOk: boolean = cc1.toLowerCase().includes("no-cache") && cc2.toLowerCase().includes("no-cache");
    const tagOk: boolean = !first.headers.has("cache-tag") && !second.headers.has("cache-tag");
    const cfOk: boolean = first.headers.get("cf-cache-status") === "MISS" && second.headers.get("cf-cache-status") === "HIT";
    if (first.status !== 200 || second.status !== 200 || !ccOk || !tagOk || !cfOk) {
      findings.push({ check: "cache", code: "GO_LIVE_CACHE", detail: "public-page cache check failed" });
    }
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    findings.push({ check: "cache", code: "GO_LIVE_CACHE", detail: "public-page cache check failed: " + message.slice(0, 200) });
  }

  // (c) L9 mutation purge proof with temp marker + always-revert.
  try {
    let mapRaw: string;
    try {
      mapRaw = await readFile(path.join(projectRootResolved, "page-entry-map.json"), "utf8");
    } catch {
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "missing page-entry-map.json" });
      return { ok: findings.length === 0, findings };
    }
    let entries: unknown;
    try {
      entries = JSON.parse(mapRaw) as unknown;
    } catch {
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "page-entry-map.json is not JSON" });
      return { ok: findings.length === 0, findings };
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "page-entry-map.json holds no entries" });
      return { ok: findings.length === 0, findings };
    }
    let home: Record<string, unknown> | undefined = undefined;
    for (const row of entries) {
      if (!isRecord(row)) continue;
      if (row["route"] === "/" && typeof row["collection"] === "string" && typeof row["entry_id"] === "string") {
        home = row;
        break;
      }
    }
    if (home === undefined) {
      for (const row of entries) {
        if (isRecord(row) && typeof row["route"] === "string" && typeof row["collection"] === "string" && typeof row["entry_id"] === "string") {
          home = row;
          break;
        }
      }
    }
    if (home === undefined) {
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "page-entry-map.json holds no usable entry" });
      return { ok: findings.length === 0, findings };
    }
    const collection: string = home["collection"] as string;
    const entryId: string = home["entry_id"] as string;
    const route: string = home["route"] as string;
    const dataFile: string = typeof home["data_file"] === "string" && (home["data_file"] as string) !== "" ? (home["data_file"] as string) : "src/data/pages/home.json";
    let liveRev = "";
    let editable: EditableField | null = null;
    try {
      const entryRes: CurlResult = await curlPinned(input.domain, domainIp, "/_emdash/api/content/" + encodeURIComponent(collection) + "/" + entryId, spawn, { wantBody: true, token: input.token });
      if (entryRes.status !== 200) throw new Error("entry status " + String(entryRes.status));
      const envelope: unknown = JSON.parse(entryRes.body) as unknown;
      const data: unknown = isRecord(envelope) && isRecord(envelope["data"]) ? (envelope["data"] as Record<string, unknown>) : null;
      const itemRec: unknown = isRecord(data) ? (data as Record<string, unknown>)["item"] : null;
      const rev: unknown = isRecord(data) ? (data as Record<string, unknown>)["_rev"] : null;
      const entryData: unknown = isRecord(itemRec) ? (itemRec as Record<string, unknown>)["data"] : null;
      if (typeof rev !== "string" || rev === "" || !isRecord(entryData)) throw new Error("entry has no item/_rev");
      liveRev = rev;
      editable = findGoLiveEditable(entryData);
      if (editable === null) throw new Error("no editable block field");
    } catch (error: unknown) {
      const message: string = error instanceof Error ? error.message : String(error);
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "purge entry read failed: " + message.slice(0, 200) });
      return { ok: findings.length === 0, findings };
    }
    const marker: string = "GOLIVE-" + String(Date.now());
    const applyFn: GoLiveContentDeps["applyContentFix"] = input.contentDeps?.applyContentFix ?? realApplyContentFix;
    const publishFn: GoLiveContentDeps["publishRevision"] = input.contentDeps?.publishRevision ?? realPublishRevision;
    const proveFn: GoLiveContentDeps["proveServedPage"] = input.contentDeps?.proveServedPage ?? realProveServedPage;
    const markerItem: PlannedEmdashFix = {
      owner: "emdash", collection, entryId, rev: liveRev,
      fieldPath: "blocks." + editable.blockKey + "." + editable.field,
      oldValue: editable.oldValue, newValue: marker,
      dataPath: dataFile, field: editable.field, blockKey: editable.blockKey,
      kind: "data", route, hasPendingDraft: false,
    };
    const prevToken: string | undefined = process.env["EMDASH_TOKEN"];
    process.env["EMDASH_TOKEN"] = input.token;
    const prevFetch: typeof fetch = globalThis.fetch;
    globalThis.fetch = makePinnedFetch(input.domain, domainIp, spawn, fetchImpl);
    let purgeDetail: string | null = null;
    try {
      let applyRes: Awaited<ReturnType<typeof applyFn>>;
      try {
        applyRes = await applyFn(markerItem, siteBase);
      } catch (error: unknown) {
        const message: string = error instanceof Error ? error.message : String(error);
        purgeDetail = "marker apply threw: " + message.slice(0, 200);
        applyRes = null as never;
      }
      if (purgeDetail === null) {
        const res = applyRes as Extract<Awaited<ReturnType<typeof applyFn>>, { status: string }> & { status: string; reason?: string; revAfterPublish?: string };
        if ((res as { status: string }).status !== "applied") {
          purgeDetail = "marker not applied: " + String((res as { reason?: unknown }).reason ?? "unknown");
        } else {
          let currentRev: string = String((res as { revAfterPublish: unknown }).revAfterPublish);
          try {
            const pub = await publishFn(collection, entryId, currentRev, siteBase);
            currentRev = pub.rev;
          } catch {
            // apply already published for data kind; explicit re-publish
            // CONFLICT (already live) is expected and ignored.
          }
          let proved = false;
          try {
            const proof = await proveFn(siteBase + route, { present: [marker], absent: [] }, 10000);
            proved = proof.ok;
          } catch {
            proved = false;
          }
          if (!proved) purgeDetail = "served page did not show marker";
          const revertItem: PlannedEmdashFix = {
            owner: "emdash", collection, entryId, rev: currentRev,
            fieldPath: markerItem.fieldPath, oldValue: marker, newValue: editable.oldValue,
            dataPath: dataFile, field: editable.field, blockKey: editable.blockKey,
            kind: "data", route, hasPendingDraft: false,
          };
          let reverted = false;
          try {
            const revRes = await applyFn(revertItem, siteBase) as { status: string };
            reverted = revRes.status === "applied";
          } catch {
            reverted = false;
          }
          if (!reverted) {
            try {
              const retryRes = await applyFn(revertItem, siteBase) as { status: string };
              reverted = retryRes.status === "applied";
            } catch {
              reverted = false;
            }
          }
          if (!reverted && purgeDetail === null) purgeDetail = "revert not applied";
        }
      }
    } finally {
      globalThis.fetch = prevFetch;
      if (prevToken === undefined) delete process.env["EMDASH_TOKEN"];
      else process.env["EMDASH_TOKEN"] = prevToken;
    }
    if (purgeDetail !== null) {
      findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: purgeDetail });
    }
  } catch {
    findings.push({ check: "purge", code: "GO_LIVE_PURGE", detail: "purge proof failed" });
  }

  return { ok: findings.length === 0, findings };
}

// ---------------------------------------------------------------------------
// CLI (R1): verify the domain after go-live. Appended without touching
// module logic above. Token comes from --token-env (default EMDASH_TOKEN)
// with --client-env as the file fallback; names only in errors.
// ---------------------------------------------------------------------------

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface GoLiveCliArgs {
  domain: string;
  evidenceDir: string;
  deployConfig: string;
  goLiveEvidence: string;
  adminUserId: string;
  tokenEnv: string | null;
  clientEnv: string | null;
  project: string;
}

export interface GoLiveCliDeps {
  fetchImpl?: typeof fetch;
  spawnImpl?: SpawnImpl;
  contentDeps?: GoLiveContentDeps;
}

export function parseArgs(argv: string[]): GoLiveCliArgs {
  const args: GoLiveCliArgs = { domain: "", evidenceDir: "", deployConfig: "", goLiveEvidence: "", adminUserId: "", tokenEnv: null, clientEnv: null, project: "" };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--domain") args.domain = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag === "--deploy-config") args.deployConfig = take();
    else if (flag === "--go-live-evidence") args.goLiveEvidence = take();
    else if (flag === "--admin-user-id") args.adminUserId = take();
    else if (flag === "--token-env") args.tokenEnv = take();
    else if (flag === "--client-env") args.clientEnv = take();
    else if (flag === "--project") args.project = take();
    else if (flag.startsWith("--domain=")) args.domain = flag.slice("--domain=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--deploy-config=")) args.deployConfig = flag.slice("--deploy-config=".length);
    else if (flag.startsWith("--go-live-evidence=")) args.goLiveEvidence = flag.slice("--go-live-evidence=".length);
    else if (flag.startsWith("--admin-user-id=")) args.adminUserId = flag.slice("--admin-user-id=".length);
    else if (flag.startsWith("--token-env=")) args.tokenEnv = flag.slice("--token-env=".length);
    else if (flag.startsWith("--client-env=")) args.clientEnv = flag.slice("--client-env=".length);
    else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.domain === "" || args.project === "" || args.evidenceDir === "" || args.deployConfig === "" || args.goLiveEvidence === "" || args.adminUserId === "") {
    throw new CodedError("USAGE", "required: --domain <host> --project <path> --evidence-dir <dir> --deploy-config <path> --go-live-evidence <path> --admin-user-id <id>");
  }
  return args;
}

const readCliEnvValue = (envPath: string, key: string): string | null => {
  const abs: string = path.resolve(envPath);
  if (!existsSync(abs)) return null;
  const content: string = readFileSync(abs, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    if (rest.slice(0, eq).trim() !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
};

export async function cliMain(argv: string[], deps?: GoLiveCliDeps): Promise<void> {
  const args: GoLiveCliArgs = parseArgs(argv);
  const tokenName: string = args.tokenEnv ?? "EMDASH_TOKEN";
  let token: string = process.env[tokenName] ?? "";
  if (token === "" && args.clientEnv !== null) token = readCliEnvValue(args.clientEnv, tokenName) ?? "";
  if (token === "") {
    throw new CodedError("USAGE", "token missing: set " + tokenName + " or pass --client-env <path> carrying it");
  }
  const result: VerifyGoLiveResult = await verifyGoLive({
    domain: args.domain,
    goLiveEvidencePath: path.resolve(args.goLiveEvidence),
    deployConfigPath: path.resolve(args.deployConfig),
    adminUserId: args.adminUserId,
    token,
    ...(deps?.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
    ...(deps?.spawnImpl === undefined ? {} : { spawnImpl: deps.spawnImpl }),
    ...(deps?.contentDeps === undefined ? {} : { contentDeps: deps.contentDeps }),
    projectRoot: path.resolve(args.project),
  });
  const dir: string = path.resolve(args.evidenceDir);
  await mkdir(dir, { recursive: true });
  const outPath: string = path.join(dir, "go-live-checks.json");
  await writeFile(outPath, JSON.stringify({ at: new Date().toISOString(), domain: args.domain, ok: result.ok, findings: result.findings }, null, 2) + "\n");
  if (!result.ok) {
    const first = result.findings[0] as GoLiveFinding;
    throw new CodedError(first.code, first.detail);
  }
  console.log("go-live: ok findings=0");
}

if (import.meta.main) {
  try {
    await cliMain(process.argv.slice(2));
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("GO_LIVE_FETCH_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
