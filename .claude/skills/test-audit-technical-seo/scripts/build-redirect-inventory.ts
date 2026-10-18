import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import * as yaml from "js-yaml";
import { getSeoSiteArtifactRoot, getSeoSpiderSettings, getSeoWorkspaceArtifactRoot, repoRoot, siteSlugFromUrl } from "../../../../integrations/seo-spider/shared";
import { parseCsv } from "./lib/parse-csv";

interface CrawlManifest {
  run_id?: string;
  site: string;
  crawl_end: string;
  status: string;
  config_profile?: string | null;
  config_sha256?: string | null;
  files: Array<{ name: string }>;
}

interface InventoryEntry {
  original_url: string;
  source: string;
  normalized_path: string;
  status: 200;
  final_status: 200;
  final_canonical_url: string;
}

interface Inventory {
  version: "1.0.0";
  origin: string;
  crawl_timestamp: string;
  entries: InventoryEntry[];
}

export interface InventorySummary {
  raw_rows: number;
  excluded: {
    status: Record<string, number>;
    "media-type": Record<string, number>;
    hashbang: number;
  };
  coalesced_rows: number;
  emitted_entries: number;
  hashbang_urls: string[];
}

export interface InventoryProjection {
  entries: InventoryEntry[];
  summary: InventorySummary;
}

export interface InventoryReport {
  inventory: Inventory;
  summary: InventorySummary;
}

export interface PullCrawlRef {
  runId: string;
  crawlPath: string;
}

export interface RedirectInventoryDependencies {
  runCrawl?: (targetUrl: string, profile: string) => Promise<PullCrawlRef>;
  resolveRunDir?: (runId: string, crawlPath?: string) => string;
  env?: NodeJS.ProcessEnv;
}

export interface RedirectInventoryOptions {
  targetUrl: string;
  outputPath: string;
  schemaPath: string;
  runId?: string;
  profile?: string;
  crawlRoot?: string;
}

interface RunBinding {
  runId: string;
  targetUrl: string;
  configProfile: string;
  approvedProfiles: Record<string, string>;
}

const parseArgs = (argv: string[]): Map<string, string> => {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    args.set(key.slice(2), value);
  }
  return args;
};

const requireArg = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};

const readObject = <T>(filePath: string): T => JSON.parse(fs.readFileSync(filePath, "utf8")) as T;

const ELIGIBLE_MEDIA_TYPES: ReadonlySet<string> = new Set(["text/html", "application/pdf"]);

interface CrawlColumns {
  address: number;
  status: number;
  contentType: number;
  canonical: number;
}

const resolveColumns = (headings: string[], internalPath: string): CrawlColumns => {
  const columns: CrawlColumns = {
    address: headings.indexOf("Address"),
    status: headings.indexOf("Status Code"),
    contentType: headings.indexOf("Content Type"),
    canonical: headings.indexOf("Canonical Link Element 1"),
  };
  if (columns.address === -1 || columns.status === -1 || columns.contentType === -1) {
    throw new Error(`Crawl export lacks required columns: ${JSON.stringify({ internalPath, headings })}`);
  }
  return columns;
};

const crawlAddressUrl = (address: string): URL => {
  const url = new URL(address);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Crawl address is not HTTP(S): ${JSON.stringify({ address })}`);
  return url;
};

const assertKeptAddress = (url: URL, address: string, origin: string): void => {
  if ([url.username.length > 0, url.password.length > 0].some(Boolean)) {
    throw new Error(`Crawl address contains credentials: ${JSON.stringify({ address })}`);
  }
  if (url.origin !== origin) throw new Error(`Crawl address is outside the manifest origin: ${JSON.stringify({ address, origin })}`);
};

const fragmentFree = (url: URL): string => {
  const copy = new URL(url.href);
  copy.hash = "";
  return copy.href;
};

const canonicalUrl = (candidate: string): string => {
  const url = new URL(candidate);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Canonical URL is not HTTP(S): ${JSON.stringify({ candidate })}`);
  if ([url.username.length > 0, url.password.length > 0].some(Boolean)) {
    throw new Error(`Canonical URL contains credentials: ${JSON.stringify({ candidate })}`);
  }
  url.hash = "";
  return url.href;
};

interface KeptRow {
  address: string;
  originalUrl: string;
  pageUrl: string;
  source: string;
  canonical: string;
  hasFragment: boolean;
}

type RowOutcome =
  | { kind: "excluded"; group: "status" | "media-type"; key: string }
  | { kind: "hashbang"; address: string }
  | { kind: "kept"; row: KeptRow };

const classifyRow = (row: string[], columns: CrawlColumns, origin: string): RowOutcome => {
  const status = row[columns.status] ?? "";
  if (status !== "200") return { kind: "excluded", group: "status", key: status };
  const mediaType = (row[columns.contentType] ?? "").split(";")[0].trim().toLowerCase();
  if (!ELIGIBLE_MEDIA_TYPES.has(mediaType)) return { kind: "excluded", group: "media-type", key: mediaType };
  const address = row[columns.address] ?? "";
  const url = crawlAddressUrl(address);
  if (url.hash.startsWith("#!")) return { kind: "hashbang", address };
  assertKeptAddress(url, address, origin);
  const pageUrl = fragmentFree(url);
  const canonicalCell = columns.canonical === -1 ? "" : (row[columns.canonical] ?? "").trim();
  return {
    kind: "kept",
    row: {
      address,
      originalUrl: url.href,
      pageUrl,
      source: url.pathname,
      canonical: canonicalUrl(canonicalCell === "" ? pageUrl : canonicalCell),
      hasFragment: url.hash.length > 0,
    },
  };
};

const increment = (counts: Record<string, number>, key: string): void => {
  counts[key] = (counts[key] ?? 0) + 1;
};

const groupKeptRows = (rows: KeptRow[]): Map<string, KeptRow[]> => {
  const groups = new Map<string, KeptRow[]>();
  for (const row of rows) {
    const group = groups.get(row.source);
    if (group === undefined) groups.set(row.source, [row]);
    else group.push(row);
  }
  return groups;
};

const coalesceRows = (source: string, rows: KeptRow[]): InventoryEntry => {
  const urls = rows.map((row) => row.address);
  const pageUrls = new Set(rows.map((row) => row.pageUrl));
  if (pageUrls.size > 1) throw new Error(`Crawl export contains distinct query variants for one path: ${JSON.stringify({ path: source, urls })}`);
  const canonicals = new Set(rows.map((row) => row.canonical));
  if (canonicals.size > 1) throw new Error(`Crawl export rows disagree on canonical for one path: ${JSON.stringify({ path: source, urls })}`);
  const chosen = rows.find((row) => !row.hasFragment) ?? rows[0];
  return {
    original_url: chosen.originalUrl,
    source,
    normalized_path: source,
    status: 200,
    final_status: 200,
    final_canonical_url: chosen.canonical,
  };
};

export const projectInventory = (internalPath: string, origin: string): InventoryProjection => {
  const rows = parseCsv(fs.readFileSync(internalPath, "utf8"));
  const columns = resolveColumns(rows[0] ?? [], internalPath);
  const dataRows = rows.slice(1);
  const keptRows: KeptRow[] = [];
  const statusCounts: Record<string, number> = {};
  const mediaTypeCounts: Record<string, number> = {};
  const hashbangUrls: string[] = [];
  for (const row of dataRows) {
    const outcome = classifyRow(row, columns, origin);
    if (outcome.kind === "kept") keptRows.push(outcome.row);
    else if (outcome.kind === "hashbang") hashbangUrls.push(outcome.address);
    else increment(outcome.group === "status" ? statusCounts : mediaTypeCounts, outcome.key);
  }
  const groups = groupKeptRows(keptRows);
  const entries = [...groups.entries()]
    .map(([source, group]) => coalesceRows(source, group))
    .sort((left, right) => left.source.localeCompare(right.source));
  return {
    entries,
    summary: {
      raw_rows: dataRows.length,
      excluded: { status: statusCounts, "media-type": mediaTypeCounts, hashbang: hashbangUrls.length },
      coalesced_rows: keptRows.length - groups.size,
      emitted_entries: entries.length,
      hashbang_urls: hashbangUrls,
    },
  };
};

const validateInventory = (inventory: Inventory, schemaPath: string): Inventory => {
  const schema = readObject<Record<string, object>>(schemaPath);
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(inventory)) throw new Error(`Inventory schema validation failed: ${JSON.stringify({ schemaPath, errors: validate.errors })}`);
  return inventory;
};

interface CrawlArtifacts {
  manifest: CrawlManifest;
  internalPath: string;
}

const readCrawlManifest = (crawlRoot: string): CrawlManifest => {
  const manifestPath = path.join(crawlRoot, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`Crawl manifest is missing: ${JSON.stringify({ manifestPath })}`);
  const manifest = readObject<CrawlManifest>(manifestPath);
  const incomplete = manifest.status !== "complete" || !Array.isArray(manifest.files) || typeof manifest.crawl_end !== "string";
  if (incomplete) throw new Error(`Crawl manifest is incomplete: ${JSON.stringify({ manifestPath, status: manifest.status })}`);
  return manifest;
};

const resolveInternalExport = (crawlRoot: string, manifest: CrawlManifest): string => {
  const manifestPath = path.join(crawlRoot, "manifest.json");
  const rawRoot = path.join(crawlRoot, "raw");
  if (!fs.existsSync(rawRoot)) throw new Error(`Raw crawl directory is missing: ${JSON.stringify({ rawRoot })}`);
  const internalFile = manifest.files.find((file) => file.name.toLowerCase() === "internal_all.csv");
  if (!internalFile) throw new Error(`Crawl manifest does not declare internal_all.csv: ${JSON.stringify({ manifestPath })}`);
  const internalPath = path.join(rawRoot, internalFile.name);
  if (!fs.existsSync(internalPath)) throw new Error(`Crawl export is missing: ${JSON.stringify({ internalPath })}`);
  return internalPath;
};

const readCrawlArtifacts = (crawlRoot: string, binding: RunBinding): CrawlArtifacts => {
  if (!fs.existsSync(crawlRoot)) throw new Error(`Crawl run folder is missing: ${JSON.stringify({ crawlRoot })}`);
  const manifest = readCrawlManifest(crawlRoot);
  if (manifest.run_id !== binding.runId) {
    throw new Error(`Crawl run manifest field 'run_id' mismatch: ${JSON.stringify({ runDir: crawlRoot, expected: binding.runId, found: manifest.run_id ?? null })}`);
  }
  const targetOrigin = new URL(binding.targetUrl).origin;
  let manifestOrigin: string | null = null;
  try {
    manifestOrigin = new URL(manifest.site).origin;
  } catch {
    manifestOrigin = null;
  }
  if (manifestOrigin !== targetOrigin) {
    throw new Error(`Crawl run manifest field 'site' mismatch: ${JSON.stringify({ runDir: crawlRoot, expected: binding.targetUrl, found: manifest.site })}`);
  }
  if (manifest.config_profile !== binding.configProfile) {
    throw new Error(`Crawl run manifest field 'config_profile' mismatch: ${JSON.stringify({ runDir: crawlRoot, expected: binding.configProfile, found: manifest.config_profile ?? null })}`);
  }
  const expectedDigest = binding.approvedProfiles[binding.configProfile];
  const foundDigest = (manifest.config_sha256 ?? "").toLowerCase();
  if (foundDigest !== expectedDigest) {
    throw new Error(`Crawl run manifest field 'config_sha256' mismatch: ${JSON.stringify({ runDir: crawlRoot, expected: expectedDigest, found: manifest.config_sha256 ?? null })}`);
  }
  return { manifest, internalPath: resolveInternalExport(crawlRoot, manifest) };
};

const buildReport = (artifacts: CrawlArtifacts, schemaPath: string): InventoryReport => {
  const origin = new URL(artifacts.manifest.site).origin;
  const projection = projectInventory(artifacts.internalPath, origin);
  const inventory = validateInventory({
    version: "1.0.0",
    origin,
    crawl_timestamp: artifacts.manifest.crawl_end,
    entries: projection.entries,
  }, schemaPath);
  return { inventory, summary: projection.summary };
};

export const buildInventoryReport = (runDir: string, schemaPath: string, binding: RunBinding): InventoryReport =>
  buildReport(readCrawlArtifacts(runDir, binding), schemaPath);

export const buildInventory = (runDir: string, schemaPath: string, binding: RunBinding): Inventory =>
  buildInventoryReport(runDir, schemaPath, binding).inventory;

export const runSeoSpiderCrawl = async (
  targetUrl: string,
  profile: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<PullCrawlRef> => {
  const command = ["bun", "run", "integration", "seo-spider", "pull", "--url", targetUrl, "--config", profile];
  const proc = Bun.spawn(command, {
    cwd: path.resolve(import.meta.dir, "../../../.."),
    env,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const failure = (reason: string): Error =>
    new Error(`SEO Spider pull output has no usable crawl binding (${reason}): ${JSON.stringify({ targetUrl, command, exitCode, stdout, stderr })}`);
  if (exitCode !== 0) throw failure(`exit ${exitCode}`);
  let result: unknown;
  try {
    result = JSON.parse(stdout);
  } catch {
    throw failure("stdout is not valid JSON");
  }
  const binding = (typeof result === "object" && result !== null ? result : {}) as Record<string, unknown>;
  const crawl = (typeof binding.crawl === "object" && binding.crawl !== null ? binding.crawl : {}) as Record<string, unknown>;
  const { runId, path: crawlPath } = crawl;
  if (typeof runId !== "string" || runId.trim() === "" || typeof crawlPath !== "string" || crawlPath.trim() === "") {
    throw failure("result JSON lacks nonempty crawl.runId and crawl.path");
  }
  return { runId, crawlPath };
};

export const resolveCrawlSiteRoot = (targetUrl: string): string => getSeoSiteArtifactRoot(siteSlugFromUrl(targetUrl));

const defaultResolveRunDir = (crawlPath: string): string => {
  const resolved = path.resolve(repoRoot(), crawlPath);
  const workspaceRoot = path.resolve(getSeoWorkspaceArtifactRoot());
  if (resolved !== workspaceRoot && !resolved.startsWith(`${workspaceRoot}${path.sep}`)) {
    throw new Error(`Pull result crawl.path escapes the seo workspace root: ${JSON.stringify({ crawlPath, workspaceRoot })}`);
  }
  return resolved;
};

const resolveArtifacts = async (
  options: RedirectInventoryOptions,
  profile: string,
  approvedProfiles: Record<string, string>,
  dependencies: RedirectInventoryDependencies,
): Promise<{ artifacts: CrawlArtifacts; binding: RunBinding }> => {
  const bindingFor = (runId: string): RunBinding => ({
    runId,
    targetUrl: options.targetUrl,
    configProfile: profile,
    approvedProfiles,
  });
  const resolve = dependencies.resolveRunDir ?? ((_runId, crawlPath) => defaultResolveRunDir(crawlPath!));
  if (options.crawlRoot !== undefined && options.runId !== undefined) {
    const runId = options.runId;
    return { artifacts: readCrawlArtifacts(options.crawlRoot, bindingFor(runId)), binding: bindingFor(runId) };
  }
  if (options.runId !== undefined) {
    const runId = options.runId;
    const runDir = resolve(runId, path.join("seo", siteSlugFromUrl(options.targetUrl), "crawls", runId));
    return { artifacts: readCrawlArtifacts(runDir, bindingFor(runId)), binding: bindingFor(runId) };
  }
  const ref = await (dependencies.runCrawl ?? ((url, prof) => runSeoSpiderCrawl(url, prof, dependencies.env)))(options.targetUrl, profile);
  const runDir = resolve(ref.runId, ref.crawlPath);
  return { artifacts: readCrawlArtifacts(runDir, bindingFor(ref.runId)), binding: bindingFor(ref.runId) };
};

const loadApprovedProfiles = (): Record<string, string> => {
  const configPath = path.resolve(import.meta.dir, "../../../../integrations/seo-spider/config.yaml");
  const parsed = yaml.load(fs.readFileSync(configPath, "utf8")) as { settings?: Record<string, unknown> };
  return getSeoSpiderSettings(parsed.settings ?? {}).approvedProfiles;
};

export const createRedirectInventory = async (
  options: RedirectInventoryOptions,
  dependencies: RedirectInventoryDependencies = {},
): Promise<InventoryReport> => {
  const profile = options.profile ?? "technical-audit-v1";
  const approvedProfiles = loadApprovedProfiles();
  if (!Object.hasOwn(approvedProfiles, profile)) {
    throw new Error(`Refusing seo-spider crawl profile: ${JSON.stringify({ profile, approved: Object.keys(approvedProfiles) })}`);
  }
  if (options.crawlRoot !== undefined && options.runId === undefined) {
    throw new Error(`--crawl-root requires --run-id: it names the local run folder to bind, not a crawl to run: ${JSON.stringify({ crawlRoot: options.crawlRoot })}`);
  }
  const { artifacts } = await resolveArtifacts(options, profile, approvedProfiles, dependencies);
  const report = buildReport(artifacts, options.schemaPath);
  fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
  fs.writeFileSync(options.outputPath, `${JSON.stringify(report.inventory, null, 2)}\n`, "utf8");
  return report;
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const outputPath = requireArg(args, "output");
  const report = await createRedirectInventory({
    targetUrl: requireArg(args, "target-url"),
    outputPath,
    schemaPath: path.resolve(import.meta.dir, "../schemas/existing-url-inventory.schema.json"),
    runId: args.get("run-id"),
    profile: args.get("profile"),
    crawlRoot: args.get("crawl-root"),
  });
  console.log(JSON.stringify({ outputPath, summary: report.summary }));
}
