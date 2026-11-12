import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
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
  source: string;
  found_in: string[];
}

interface InventorySource {
  kind: "crawl" | "list" | "prior-map";
  label: string;
  path: string;
  sha256?: string;
  run_id?: string;
  crawl_end?: string;
  kept: number;
  collapsed: number;
  refused: number;
}

interface InventoryFile {
  version: "1.1.0";
  origin: string;
  sources: InventorySource[];
  entries: InventoryEntry[];
}

interface Inventory extends InventoryFile {
  crawl_timestamp?: string;
}

interface ListSummary {
  label: string;
  kept: number;
  collapsed: Record<string, string[]>;
  hashbang_rows: string[];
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
  lists: ListSummary[];
  prior_map?: { kept: number; refused: number };
}

export interface InventoryProjection {
  sources: string[];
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
  targetUrl?: string;
  outputPath: string;
  schemaPath: string;
  runId?: string;
  profile?: string;
  crawlRoot?: string;
  origin?: string;
  urlLists?: Array<{ label: string; path: string }>;
  priorMapPath?: string;
}

interface RunBinding {
  runId: string;
  targetUrl: string;
  configProfile: string;
  approvedProfiles: Record<string, string>;
}

interface CliArgs {
  singles: Map<string, string>;
  urlLists: Array<{ label: string; path: string }>;
}

const LIST_LABEL = /^[a-z0-9-]+$/;
const RESERVED_LABELS = new Set(["crawl", "prior-map"]);

const parseArgs = (argv: string[]): CliArgs => {
  const singles = new Map<string, string>();
  const urlLists: Array<{ label: string; path: string }> = [];
  const seenLabels = new Set<string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    if (key === "--url-list") {
      const separator = value.indexOf("=");
      const label = separator === -1 ? "" : value.slice(0, separator);
      const listPath = separator === -1 ? "" : value.slice(separator + 1);
      if (!LIST_LABEL.test(label) || RESERVED_LABELS.has(label) || seenLabels.has(label) || listPath === "") {
        throw new Error(`Invalid --url-list argument: ${JSON.stringify({ value, label, reserved: [...RESERVED_LABELS] })}`);
      }
      seenLabels.add(label);
      urlLists.push({ label, path: listPath });
    } else {
      singles.set(key.slice(2), value);
    }
  }
  return { singles, urlLists };
};

const requireArg = (args: Map<string, string>, key: string): string => {
  const value = args.get(key);
  if (value === undefined) throw new Error(`Missing required argument: ${JSON.stringify({ key })}`);
  return value;
};

const readObject = <T>(filePath: string): T => JSON.parse(fs.readFileSync(filePath, "utf8")) as T;

const sha256File = (filePath: string): string => createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

const bareOrigin = (value: string, flag: string): string => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${flag} must be an http(s) URL: ${JSON.stringify({ value })}`);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.search !== "" || url.hash !== "") {
    throw new Error(`${flag} must be a bare http(s) origin without path, query or fragment: ${JSON.stringify({ value })}`);
  }
  return url.origin;
};

const stripQueryAndFragment = (text: string): string => text.split("#", 1)[0].split("?", 1)[0];

const apexOf = (host: string): string => (host.startsWith("www.") ? host.slice(4) : host);

interface ListRow {
  raw: string;
  entry?: string;
  hashbang: boolean;
}

const parseListRow = (line: string, originApex: string): ListRow | { offender: string } => {
  const trimmed = line.trim();
  if (trimmed === "") return { raw: line, hashbang: false };
  let remainder: string;
  const absolute = /^https?:\/\/([^/?#]*)(.*)$/i.exec(trimmed);
  if (absolute !== null) {
    const authority = absolute[1];
    const rest = absolute[2];
    if (authority === "" || authority.includes("@") || (rest !== "" && !rest.startsWith("/"))) return { offender: trimmed };
    if (apexOf(authority.toLowerCase()) !== originApex) return { offender: trimmed };
    remainder = rest;
  } else if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    remainder = trimmed;
  } else {
    return { offender: trimmed };
  }
  const hashIndex = remainder.indexOf("#");
  if (hashIndex !== -1 && remainder[hashIndex + 1] === "!") return { raw: trimmed, hashbang: true };
  const pathname = stripQueryAndFragment(remainder);
  return { raw: trimmed, entry: (pathname.startsWith("/") ? pathname : `/${pathname}`).replace(/\/{2,}/g, "/"), hashbang: false };
};

const parseUrlList = (list: { label: string; path: string }, originApex: string): { rows: ListRow[]; offenders: string[] } => {
  const rows: ListRow[] = [];
  const offenders: string[] = [];
  for (const line of fs.readFileSync(list.path, "utf8").split("\n")) {
    if (line.trim() === "") continue;
    const parsed = parseListRow(line, originApex);
    if ("offender" in parsed) offenders.push(`${list.label}: ${parsed.offender}`);
    else rows.push({ ...parsed, raw: parsed.raw });
  }
  return { rows, offenders };
};

const foldListRows = (rows: ListRow[]): Map<string, string[]> => {
  const originals = new Map<string, string[]>();
  for (const row of rows) {
    if (row.hashbang || row.entry === undefined) continue;
    const group = originals.get(row.entry);
    if (group === undefined) originals.set(row.entry, [row.raw]);
    else group.push(row.raw);
  }
  return originals;
};

const listSummary = (label: string, rows: ListRow[], originals: Map<string, string[]>): ListSummary => {
  const collapsed: Record<string, string[]> = {};
  for (const [entry, raws] of originals) {
    const folded = raws.filter((raw) => raw !== entry);
    if (folded.length > 0) collapsed[entry] = folded;
  }
  return {
    label,
    kept: rows.filter((row) => !row.hashbang).length,
    collapsed,
    hashbang_rows: rows.filter((row) => row.hashbang).map((row) => row.raw),
  };
};

const priorMapSchemaPath = (): string => path.resolve(import.meta.dir, "../../dev-build-redirects/schemas/approved-redirect-map.schema.json");

const validateAgainst = <T>(value: T, filePath: string, schemaPath: string): T => {
  const schema = readObject<Record<string, object>>(schemaPath);
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(value)) throw new Error(`Schema validation failed: ${JSON.stringify({ filePath, schemaPath, errors: validate.errors })}`);
  return value;
};

interface ApprovedMapEntry {
  source: string;
  disposition: "live-route" | "redirect" | "merged" | "external" | "excluded" | "unresolved";
}

interface ApprovedMap {
  origin: string;
  entries: ApprovedMapEntry[];
}

const RULE_DISPOSITIONS: ReadonlySet<string> = new Set(["redirect", "merged", "external"]);

const readPriorMap = (priorMapPath: string, origin: string): { sources: string[]; kept: number; refused: number } => {
  const approved = validateAgainst(readObject<ApprovedMap>(priorMapPath), priorMapPath, priorMapSchemaPath());
  if (approved.origin !== origin) {
    throw new Error(`Prior map origin does not match the run origin: ${JSON.stringify({ priorMapPath, priorMapOrigin: approved.origin, origin })}`);
  }
  const kept = approved.entries.filter((entry) => RULE_DISPOSITIONS.has(entry.disposition));
  return { sources: kept.map((entry) => entry.source), kept: kept.length, refused: approved.entries.length - kept.length };
};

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

const coalesceRows = (source: string, rows: KeptRow[]): void => {
  const urls = rows.map((row) => row.address);
  const pageUrls = new Set(rows.map((row) => row.pageUrl));
  if (pageUrls.size > 1) throw new Error(`Crawl export contains distinct query variants for one path: ${JSON.stringify({ path: source, urls })}`);
  const canonicals = new Set(rows.map((row) => row.canonical));
  if (canonicals.size > 1) throw new Error(`Crawl export rows disagree on canonical for one path: ${JSON.stringify({ path: source, urls })}`);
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
  const sources = [...groups.keys()].sort((left, right) => left.localeCompare(right));
  for (const [source, group] of groups) coalesceRows(source, group);
  return {
    sources,
    summary: {
      raw_rows: dataRows.length,
      excluded: { status: statusCounts, "media-type": mediaTypeCounts, hashbang: hashbangUrls.length },
      coalesced_rows: keptRows.length - groups.size,
      emitted_entries: sources.length,
      hashbang_urls: hashbangUrls,
      lists: [],
    },
  };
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

const excludedTotal = (excluded: InventorySummary["excluded"]): number =>
  Object.values(excluded.status).reduce((sum, count) => sum + count, 0) +
  Object.values(excluded["media-type"]).reduce((sum, count) => sum + count, 0) +
  excluded.hashbang;

const crawlSource = (crawlRoot: string, manifest: CrawlManifest, projection: InventoryProjection): InventorySource => {
  const kept = projection.summary.raw_rows - excludedTotal(projection.summary.excluded);
  return {
    kind: "crawl",
    label: "crawl",
    path: crawlRoot,
    run_id: manifest.run_id,
    crawl_end: manifest.crawl_end,
    kept,
    collapsed: projection.summary.coalesced_rows,
    refused: excludedTotal(projection.summary.excluded),
  };
};

const mergeEntries = (contributions: Array<{ label: string; sources: string[] }>): InventoryEntry[] => {
  const found = new Map<string, string[]>();
  for (const { label, sources } of contributions) {
    for (const source of sources) {
      const labels = found.get(source);
      if (labels === undefined) found.set(source, [label]);
      else if (!labels.includes(label)) labels.push(label);
    }
  }
  return [...found.entries()]
    .map(([source, found_in]) => ({ source, found_in }))
    .sort((left, right) => left.source.localeCompare(right.source));
};

const emitInventory = (origin: string, sources: InventorySource[], entries: InventoryEntry[], schemaPath: string): InventoryFile =>
  validateAgainst({ version: "1.1.0", origin, sources, entries }, "<memory>", schemaPath);

const buildReport = (crawlRoot: string, artifacts: CrawlArtifacts, schemaPath: string): InventoryReport => {
  const origin = new URL(artifacts.manifest.site).origin;
  const projection = projectInventory(artifacts.internalPath, origin);
  const sources = [crawlSource(crawlRoot, artifacts.manifest, projection)];
  const entries = mergeEntries([{ label: "crawl", sources: projection.sources }]);
  const inventory: Inventory = { ...emitInventory(origin, sources, entries, schemaPath), crawl_timestamp: artifacts.manifest.crawl_end };
  return { inventory, summary: { ...projection.summary, emitted_entries: entries.length } };
};

export const buildInventoryReport = (runDir: string, schemaPath: string, binding: RunBinding): InventoryReport =>
  buildReport(runDir, readCrawlArtifacts(runDir, binding), schemaPath);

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
): Promise<{ artifacts: CrawlArtifacts; binding: RunBinding; runDir: string }> => {
  const targetUrl = options.targetUrl as string;
  const bindingFor = (runId: string): RunBinding => ({
    runId,
    targetUrl,
    configProfile: profile,
    approvedProfiles,
  });
  const resolve = dependencies.resolveRunDir ?? ((_runId, crawlPath) => defaultResolveRunDir(crawlPath!));
  if (options.crawlRoot !== undefined && options.runId !== undefined) {
    const runId = options.runId;
    const runDir = options.crawlRoot;
    return { artifacts: readCrawlArtifacts(runDir, bindingFor(runId)), binding: bindingFor(runId), runDir };
  }
  if (options.runId !== undefined) {
    const runId = options.runId;
    const runDir = resolve(runId, path.join("seo", siteSlugFromUrl(targetUrl), "crawls", runId));
    return { artifacts: readCrawlArtifacts(runDir, bindingFor(runId)), binding: bindingFor(runId), runDir };
  }
  const ref = await (dependencies.runCrawl ?? ((url, prof) => runSeoSpiderCrawl(url, prof, dependencies.env)))(targetUrl, profile);
  const runDir = resolve(ref.runId, ref.crawlPath);
  return { artifacts: readCrawlArtifacts(runDir, bindingFor(ref.runId)), binding: bindingFor(ref.runId), runDir };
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
  const urlLists = options.urlLists ?? [];
  if (options.targetUrl === undefined && urlLists.length === 0) {
    throw new Error(`Inventory needs at least one source: ${JSON.stringify({ targetUrl: options.targetUrl ?? null, urlLists: urlLists.length, note: "--prior-map does not count as a source" })}`);
  }
  if (options.crawlRoot !== undefined && options.runId === undefined) {
    throw new Error(`--crawl-root requires --run-id: it names the local run folder to bind, not a crawl to run: ${JSON.stringify({ crawlRoot: options.crawlRoot })}`);
  }
  const crawlRun = options.targetUrl !== undefined;
  if (!crawlRun && (options.runId !== undefined || options.crawlRoot !== undefined || options.profile !== undefined)) {
    throw new Error(`--run-id, --crawl-root and --profile require --target-url: ${JSON.stringify({ runId: options.runId ?? null, crawlRoot: options.crawlRoot ?? null, profile: options.profile ?? null })}`);
  }
  let origin: string;
  if (crawlRun) {
    const targetOrigin = new URL(options.targetUrl as string).origin;
    if (options.origin !== undefined && bareOrigin(options.origin, "--origin") !== targetOrigin) {
      throw new Error(`--origin must equal the --target-url origin: ${JSON.stringify({ origin: options.origin, targetUrl: options.targetUrl })}`);
    }
    origin = targetOrigin;
  } else {
    if (options.origin === undefined) {
      throw new Error(`--origin is required when --target-url is absent: ${JSON.stringify({ urlLists: urlLists.map((list) => list.path) })}`);
    }
    origin = bareOrigin(options.origin, "--origin");
  }
  const summary: InventorySummary = {
    raw_rows: 0,
    excluded: { status: {}, "media-type": {}, hashbang: 0 },
    coalesced_rows: 0,
    emitted_entries: 0,
    hashbang_urls: [],
    lists: [],
  };
  const sources: InventorySource[] = [];
  const contributions: Array<{ label: string; sources: string[] }> = [];
  let crawlTimestamp: string | undefined;
  if (crawlRun) {
    const profile = options.profile ?? "technical-audit-v1";
    const approvedProfiles = loadApprovedProfiles();
    if (!Object.hasOwn(approvedProfiles, profile)) {
      throw new Error(`Refusing seo-spider crawl profile: ${JSON.stringify({ profile, approved: Object.keys(approvedProfiles) })}`);
    }
    const { artifacts, runDir } = await resolveArtifacts(options, profile, approvedProfiles, dependencies);
    const crawlOrigin = new URL(artifacts.manifest.site).origin;
    const projection = projectInventory(artifacts.internalPath, crawlOrigin);
    sources.push(crawlSource(runDir, artifacts.manifest, projection));
    contributions.push({ label: "crawl", sources: projection.sources });
    summary.raw_rows = projection.summary.raw_rows;
    summary.excluded = projection.summary.excluded;
    summary.coalesced_rows = projection.summary.coalesced_rows;
    summary.hashbang_urls = projection.summary.hashbang_urls;
    crawlTimestamp = artifacts.manifest.crawl_end;
  }
  const originApex = apexOf(new URL(origin).host);
  const parsedLists = urlLists.map((list) => ({ list, ...parseUrlList(list, originApex) }));
  const offenders = parsedLists.flatMap((parsed) => parsed.offenders);
  if (offenders.length > 0) {
    throw new Error(`URL lists contain lines that are neither on-origin http(s) URLs nor root-relative paths: ${JSON.stringify({ offenders })}`);
  }
  for (const { list, rows } of parsedLists) {
    const originals = foldListRows(rows);
    sources.push({
      kind: "list",
      label: list.label,
      path: list.path,
      sha256: sha256File(list.path),
      kept: rows.filter((row) => !row.hashbang).length,
      collapsed: originals.size === 0 ? 0 : rows.filter((row) => !row.hashbang).length - originals.size,
      refused: rows.filter((row) => row.hashbang).length,
    });
    contributions.push({ label: list.label, sources: [...originals.keys()] });
    summary.lists.push(listSummary(list.label, rows, originals));
  }
  if (options.priorMapPath !== undefined) {
    const prior = readPriorMap(options.priorMapPath, origin);
    sources.push({
      kind: "prior-map",
      label: "prior-map",
      path: options.priorMapPath,
      sha256: sha256File(options.priorMapPath),
      kept: prior.kept,
      collapsed: 0,
      refused: prior.refused,
    });
    contributions.push({ label: "prior-map", sources: prior.sources });
    summary.prior_map = { kept: prior.kept, refused: prior.refused };
  }
  const entries = mergeEntries(contributions);
  if (entries.length === 0) {
    throw new Error(`Merged URL inventory holds no entries: ${JSON.stringify({ urlLists: urlLists.map((list) => list.path), targetUrl: options.targetUrl ?? null })}`);
  }
  const file = emitInventory(origin, sources, entries, options.schemaPath);
  const inventory: Inventory = crawlTimestamp === undefined ? file : { ...file, crawl_timestamp: crawlTimestamp };
  summary.emitted_entries = entries.length;
  const report: InventoryReport = { inventory, summary };
  fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
  fs.writeFileSync(options.outputPath, `${JSON.stringify(file, null, 2)}\n`, "utf8");
  return report;
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const outputPath = requireArg(args.singles, "output");
  const report = await createRedirectInventory({
    targetUrl: args.singles.get("target-url"),
    outputPath,
    schemaPath: path.resolve(import.meta.dir, "../schemas/existing-url-inventory.schema.json"),
    runId: args.singles.get("run-id"),
    profile: args.singles.get("profile"),
    crawlRoot: args.singles.get("crawl-root"),
    origin: args.singles.get("origin"),
    urlLists: args.urlLists,
    priorMapPath: args.singles.get("prior-map"),
  });
  console.log(JSON.stringify({ outputPath, summary: report.summary }));
}
