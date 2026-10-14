import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { RunnerHalt, normalizeHost, verifyPack } from "./select-technical-pack";

interface TechnicalPackRecord {
  readonly root: string;
  readonly findings_sha256: string;
  readonly target_host: string;
}

type DiscoverySetupKey =
  | "competitor_pull_cap"
  | "competitive_lines"
  | "declared_competitors"
  | "serp_depth"
  | "max_discovery_units";

const DISCOVERY_SETUP_KEYS: readonly DiscoverySetupKey[] = [
  "competitor_pull_cap",
  "competitive_lines",
  "declared_competitors",
  "serp_depth",
  "max_discovery_units",
];

const parseArgs = (argv: string[]): { flags: Map<string, string>; resume: boolean } => {
  const valueFlags = new Set(["--root", "--site-slug", "--run-id", "--target-url", "--setup-fields-json", "--technical-pack"]);
  const flags = new Map<string, string>();
  let resume = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--resume") {
      if (resume) throw new RunnerHalt("USAGE", "duplicate argument: --resume");
      resume = true;
      continue;
    }
    if (!valueFlags.has(arg)) throw new RunnerHalt("USAGE", `unexpected argument: ${arg}`);
    const value = argv[index + 1];
    if (value === undefined) throw new RunnerHalt("USAGE", `${arg} requires a value`);
    if (flags.has(arg)) throw new RunnerHalt("USAGE", `duplicate argument: ${arg}`);
    flags.set(arg, value);
    index += 1;
  }
  return { flags, resume };
};

const required = (flags: Map<string, string>, flag: string): string => {
  const value = flags.get(flag);
  if (value === undefined) throw new RunnerHalt("USAGE", `required: --root --site-slug --run-id --target-url`);
  return value;
};

const parseDiscoverySetup = (raw: string | undefined): Partial<Record<DiscoverySetupKey, unknown>> => {
  if (raw === undefined) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new RunnerHalt("USAGE", "--setup-fields-json must be a JSON object");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new RunnerHalt("USAGE", "--setup-fields-json must be a JSON object");
  }
  const record = parsed as Record<string, unknown>;
  return Object.fromEntries(
    DISCOVERY_SETUP_KEYS.filter((key) => record[key] !== undefined).map((key) => [key, record[key]]),
  );
};

// whole-skill-setup step 4: the manifest skeleton every run starts with;
// prep/target-resolution fills canonical target identity and the token block.
const buildManifest = (
  runId: string,
  siteSlug: string,
  discoverySetup: Partial<Record<DiscoverySetupKey, unknown>>,
  technicalPack?: TechnicalPackRecord,
): Record<string, unknown> => ({
  run_id: runId,
  site_slug: siteSlug,
  target_url: `https://${siteSlug}/`,
  input_source: null,
  target_resolved_at: null,
  preflight_doctor_status: null,
  preflight_doctor_notes: null,
  toxicity_window_days: 90,
  target_site_tokens: {
    domain_tokens: [],
    brand_tokens: [],
    service_tokens: [],
    body_scrape_sentinels: [],
    location_tokens: [],
    competitor_domain_tokens: [],
  },
  disavow_justification: { status: "unevaluated" },
  ...(Object.keys(discoverySetup).length === 0 ? {} : { discovery: discoverySetup }),
  ...(technicalPack === undefined ? {} : { technical_pack: technicalPack }),
});

const recordedManifest = (manifestPath: string): { site_slug: string; run_id: string; technical_pack?: TechnicalPackRecord } | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  if (typeof record.site_slug !== "string" || typeof record.run_id !== "string") return null;
  if (record.technical_pack === undefined) {
    return { site_slug: record.site_slug, run_id: record.run_id };
  }
  const pack = record.technical_pack;
  if (typeof pack !== "object" || pack === null || Array.isArray(pack)) return null;
  const packRecord = pack as Record<string, unknown>;
  if (typeof packRecord.root !== "string" || typeof packRecord.findings_sha256 !== "string" || typeof packRecord.target_host !== "string") {
    return null;
  }
  return {
    site_slug: record.site_slug,
    run_id: record.run_id,
    technical_pack: { root: packRecord.root, findings_sha256: packRecord.findings_sha256, target_host: packRecord.target_host },
  };
};

// --resume verifies the run's recorded identity against the bound inputs. The
// recorded manifest is the one under seo/<site_slug>/backlink-pulls/; when the
// bound run_id disagrees the only observable state is the mismatch.
const resumeManifestPath = (pullsDir: string): string => {
  if (!existsSync(pullsDir)) throw new RunnerHalt("IDENTITY_MISMATCH", `no recorded manifest under ${pullsDir}`);
  const candidates = readdirSync(pullsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(pullsDir, entry.name, "manifest.json"))
    .filter((candidate) => existsSync(candidate))
    .sort((left, right) => left.localeCompare(right));
  if (candidates.length === 0) throw new RunnerHalt("IDENTITY_MISMATCH", `no recorded manifest under ${pullsDir}`);
  return candidates[0];
};

// A recorded technical_pack is part of the run's identity: resume re-verifies
// it (host + recorded sha256, so drift refuses PACK_CHANGED) and never
// retro-binds a pack the manifest does not record.
const checkResume = (
  recordedPath: string,
  siteSlug: string,
  runId: string,
  root: string,
  suppliedPack: string | undefined,
): void => {
  const identity = recordedManifest(recordedPath);
  if (identity === null || identity.site_slug !== siteSlug || identity.run_id !== runId) {
    throw new RunnerHalt("IDENTITY_MISMATCH", `${recordedPath} does not record site_slug=${siteSlug} run_id=${runId}`);
  }
  const recorded = identity.technical_pack;
  if (suppliedPack !== undefined && recorded === undefined) {
    throw new RunnerHalt("IDENTITY_MISMATCH", `${recordedPath} records no technical_pack; --technical-pack cannot bind one on resume`);
  }
  if (recorded !== undefined) {
    if (suppliedPack !== undefined && resolve(suppliedPack) !== resolve(root, recorded.root)) {
      throw new RunnerHalt("IDENTITY_MISMATCH", `${recordedPath} records technical_pack root ${recorded.root}`);
    }
    verifyPack(resolve(root, recorded.root), recorded.target_host, recorded.findings_sha256);
  }
};

// Fresh init verifies a supplied pack before any write: the target host is
// derived from --target-url by the shared normalizeHost rule, never the raw
// --site-slug string.
const freshTechnicalPack = (root: string, targetUrl: string, suppliedPack: string | undefined): TechnicalPackRecord | undefined => {
  if (suppliedPack === undefined) return undefined;
  let hostname: string;
  try {
    hostname = new URL(targetUrl).hostname;
  } catch {
    throw new RunnerHalt("USAGE", `--target-url is not a URL: ${targetUrl}`);
  }
  const targetHost = normalizeHost(hostname);
  const packDir = resolve(suppliedPack);
  const verified = verifyPack(packDir, targetHost);
  const rel = relative(root, packDir);
  return { root: rel === "" || rel.startsWith("..") ? packDir : rel, findings_sha256: verified.findingsSha256, target_host: targetHost };
};

const main = (): void => {
  const { flags, resume } = parseArgs(process.argv.slice(2));
  const root = resolve(required(flags, "--root"));
  const siteSlug = required(flags, "--site-slug");
  const runId = required(flags, "--run-id");
  const targetUrl = required(flags, "--target-url");
  const discoverySetup = parseDiscoverySetup(flags.get("--setup-fields-json"));
  const suppliedPack = flags.get("--technical-pack");

  const pullsDir = join(root, "seo", siteSlug, "backlink-pulls");
  const runDir = join(pullsDir, runId);
  const manifestPath = join(runDir, "manifest.json");

  if (existsSync(manifestPath)) {
    if (!resume) throw new RunnerHalt("MANIFEST_EXISTS", manifestPath);
    checkResume(manifestPath, siteSlug, runId, root, suppliedPack);
    process.stdout.write(`${manifestPath}\n`);
    return;
  }

  if (resume) {
    const recordedPath = resumeManifestPath(pullsDir);
    checkResume(recordedPath, siteSlug, runId, root, suppliedPack);
    process.stdout.write(`${recordedPath}\n`);
    return;
  }

  const technicalPack = freshTechnicalPack(root, targetUrl, suppliedPack);
  mkdirSync(join(runDir, "raw"), { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(buildManifest(runId, siteSlug, discoverySetup, technicalPack), null, 2)}\n`, "utf8");
  process.stdout.write(`${manifestPath}\n`);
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
