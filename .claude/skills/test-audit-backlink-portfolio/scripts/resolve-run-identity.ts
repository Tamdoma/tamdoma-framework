import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

class RunnerHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = "RunnerHalt";
    this.code = code;
  }
}

const VOCABULARY_TEMPLATE = [
  "brand_tokens: []",
  "service_tokens: []",
  "body_scrape_sentinels: []",
  "location_tokens: []",
  "competitor_domain_tokens: []",
  "competitor_brands: {}",
  "cluster_taxonomy:",
  "  Repair:",
  "    - repair",
  "  Installation Service:",
  "    - installation service",
  "    - installation",
  "    - install service",
  "  Inspection:",
  "    - inspection service",
  "    - inspection provider",
  "    - inspections",
  "    - inspection",
  "  Maintenance:",
  "    - maintenance",
  "    - maintenance service",
  "    - recurring service",
  "  Support:",
  "    - support",
  "  Consulting:",
  "    - consulting",
  "  Assessment:",
  "    - assessment",
  "  Scheduling:",
  "    - scheduling",
  "  Planning:",
  "    - planning",
  "  Follow-up:",
  "    - follow-up",
  "    - follow-up service",
  "  Urgent Service:",
  "    - urgent service",
  "    - urgent services",
  "  Service Provider (general):",
  "    - service provider",
  "    - service work",
  "  Core Service (general):",
  "    - core service",
  "",
].join("\n");

const parseArgs = (argv: string[]): Map<string, string> => {
  const valueFlags = new Set(["--root", "--target-url", "--site-slug", "--run-id", "--manifest"]);
  const flags = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!valueFlags.has(arg)) throw new RunnerHalt("USAGE", `unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined) throw new RunnerHalt("USAGE", `${arg} requires a value`);
    if (flags.has(arg)) throw new RunnerHalt("USAGE", `duplicate argument: ${arg}`);
    flags.set(arg, value);
    index += 1;
  }
  return flags;
};

// libraries/url-normalisation.md rules 1-6: protocol-relative -> https:, bare
// host -> https://, host-only parse, lowercase, strip one leading www., strip
// trailing dots. IP literals and non-Punycode (U-label) hosts are rejected.
const canonicalizeTargetHost = (input: string): string => {
  let candidate = input.trim();
  if (candidate.startsWith("//")) candidate = `https:${candidate}`;
  else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) candidate = `https://${candidate}`;
  const authority = candidate.slice(candidate.indexOf("://") + 3).split(/[/?#]/)[0];
  const hostPort = authority.split("@").pop() ?? "";
  if (hostPort.startsWith("[")) throw new RunnerHalt("INVALID_TARGET_URL", input);
  const rawHost = hostPort.split(":")[0];
  if (rawHost === "" || /[^\x21-\x7E]/.test(rawHost)) throw new RunnerHalt("INVALID_TARGET_URL", input);
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new RunnerHalt("INVALID_TARGET_URL", input);
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/\.+$/, "");
  if (host === "" || /^(\d{1,3}\.){3}\d{1,3}$/.test(host)) throw new RunnerHalt("INVALID_TARGET_URL", input);
  return host;
};

// libraries/url-normalisation.md rules 7-9: the registrable apex is the last
// two dot-segments; an override is accepted only when it equals the host or is
// a dot-suffix parent of it (the multi-segment-TLD path).
const deriveSiteSlug = (host: string, override: string | undefined): string => {
  if (override === undefined) return host.split(".").slice(-2).join(".");
  const normalized = override.trim().toLowerCase().replace(/^www\./, "").replace(/\.+$/, "");
  if (host === normalized || host.endsWith(`.${normalized}`)) return normalized;
  throw new RunnerHalt("SITE_SLUG_OVERRIDE_REJECTED", `host=${host}; override=${override}`);
};

// run_id shape: fixture timestamp 2026-04-29T12-00-00Z plus a random tail so
// two calls inside the same second still mint distinct identities.
const mintRunId = (): string =>
  `${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}Z-${randomUUID().replaceAll("-", "").slice(0, 8)}`;

const printIdentity = (identity: { site_slug: string; run_id: string }): void => {
  process.stdout.write(`${JSON.stringify(identity)}\n`);
};

const resolveNew = (root: string, targetUrl: string, siteSlugOverride: string | undefined, runIdOverride: string | undefined): void => {
  const host = canonicalizeTargetHost(targetUrl);
  const siteSlug = deriveSiteSlug(host, siteSlugOverride);
  const vocabularyPath = join(root, "seo", siteSlug, "target-vocabulary.yaml");
  if (!existsSync(vocabularyPath)) {
    throw new RunnerHalt("MISSING_TARGET_VOCABULARY", `expected ${vocabularyPath}\n${VOCABULARY_TEMPLATE}`);
  }
  const runId = runIdOverride ?? mintRunId();
  const manifestPath = join(root, "seo", siteSlug, "backlink-pulls", runId, "manifest.json");
  if (existsSync(manifestPath)) throw new RunnerHalt("RUN_FOLDER_OCCUPIED", manifestPath);
  printIdentity({ site_slug: siteSlug, run_id: runId });
};

const readRecordedIdentity = (manifestPath: string): { site_slug: string; run_id: string } => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    throw new RunnerHalt("MANIFEST_UNPARSEABLE", manifestPath);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new RunnerHalt("MANIFEST_UNPARSEABLE", manifestPath);
  }
  const record = parsed as Record<string, unknown>;
  if (typeof record.site_slug !== "string" || typeof record.run_id !== "string") {
    throw new RunnerHalt("MANIFEST_UNPARSEABLE", manifestPath);
  }
  return { site_slug: record.site_slug, run_id: record.run_id };
};

const resolveResume = (manifestPath: string): void => {
  if (!existsSync(manifestPath)) throw new RunnerHalt("MANIFEST_NOT_FOUND", manifestPath);
  const identity = readRecordedIdentity(manifestPath);
  const segments = resolve(manifestPath).split(/[\\/]/);
  const tail = segments.slice(-5);
  const [seoDir, pathSlug, pullsDir, pathRunId, fileName] = tail;
  const pathIsRunManifest =
    tail.length === 5 && seoDir === "seo" && pullsDir === "backlink-pulls" && fileName === "manifest.json";
  if (!pathIsRunManifest || pathSlug !== identity.site_slug || pathRunId !== identity.run_id) {
    throw new RunnerHalt(
      "MANIFEST_IDENTITY_MISMATCH",
      `path=${manifestPath}; recorded site_slug=${identity.site_slug}; run_id=${identity.run_id}`,
    );
  }
  printIdentity(identity);
};

const main = (): void => {
  const flags = parseArgs(process.argv.slice(2));
  const manifest = flags.get("--manifest");
  if (manifest !== undefined) {
    if (flags.size !== 1) throw new RunnerHalt("USAGE", "--manifest accepts no other arguments");
    resolveResume(resolve(manifest));
    return;
  }
  const root = flags.get("--root");
  const targetUrl = flags.get("--target-url");
  if (root === undefined || targetUrl === undefined) {
    throw new RunnerHalt("USAGE", "required: --root <dir> --target-url <url> | --manifest <path>");
  }
  resolveNew(root, targetUrl, flags.get("--site-slug"), flags.get("--run-id"));
};

try {
  main();
} catch (error) {
  if (error instanceof RunnerHalt) {
    process.stderr.write(`HALT: ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
