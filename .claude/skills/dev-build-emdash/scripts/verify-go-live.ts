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
 * CodedError (GO_LIVE_NO_DEPLOY_EVIDENCE, GO_LIVE_CONFIG_INVALID,
 * GO_LIVE_DNS_FAILED, GO_LIVE_FETCH_FAILED).
 */

import { readFile } from "node:fs/promises";
import { load as loadYaml } from "js-yaml";

export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

export type SpawnImpl = (argv: string[]) => Promise<{ stdout: string; stderr: string; exitCode: number }>;

export interface VerifyGoLiveInput {
  domain: string;
  goLiveEvidencePath: string;
  deployConfigPath: string;
  adminUserId: string;
  token: string;
  fetchImpl?: typeof fetch;
  spawnImpl?: SpawnImpl;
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

const defaultSpawn: SpawnImpl = async (argv: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> => {
  const proc = Bun.spawn(argv, { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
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
  const res: { stdout: string; stderr: string; exitCode: number } = await spawn(argv);
  if (res.exitCode !== 0) {
    throw new CodedError("GO_LIVE_FETCH_FAILED", "curl to " + host + reqPath + " exited " + String(res.exitCode));
  }
  if (!opts.wantBody) {
    const parsed: ParsedHeaders = parseHeaderBlock(res.stdout, host + reqPath);
    return { status: parsed.status, headers: parsed.headers, body: "" };
  }
  const parts: { headerBlock: string; body: string } = splitHeadersBody(res.stdout);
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

export const verifyGoLive = async (input: VerifyGoLiveInput): Promise<VerifyGoLiveResult> => {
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
  if (!linked) {
    findings.push({
      check: "oauth-linked",
      code: "GO_LIVE_OAUTH_UNLINKED",
      detail: "setup admin has no github OAuth account",
    });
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
}

export interface GoLiveCliDeps {
  fetchImpl?: typeof fetch;
  spawnImpl?: SpawnImpl;
}

export function parseArgs(argv: string[]): GoLiveCliArgs {
  const args: GoLiveCliArgs = { domain: "", evidenceDir: "", deployConfig: "", goLiveEvidence: "", adminUserId: "", tokenEnv: null, clientEnv: null };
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
    else if (flag.startsWith("--domain=")) args.domain = flag.slice("--domain=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--deploy-config=")) args.deployConfig = flag.slice("--deploy-config=".length);
    else if (flag.startsWith("--go-live-evidence=")) args.goLiveEvidence = flag.slice("--go-live-evidence=".length);
    else if (flag.startsWith("--admin-user-id=")) args.adminUserId = flag.slice("--admin-user-id=".length);
    else if (flag.startsWith("--token-env=")) args.tokenEnv = flag.slice("--token-env=".length);
    else if (flag.startsWith("--client-env=")) args.clientEnv = flag.slice("--client-env=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.domain === "" || args.evidenceDir === "" || args.deployConfig === "" || args.goLiveEvidence === "" || args.adminUserId === "") {
    throw new CodedError("USAGE", "required: --domain <host> --evidence-dir <dir> --deploy-config <path> --go-live-evidence <path> --admin-user-id <id>");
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

