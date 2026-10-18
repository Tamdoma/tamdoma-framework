import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { getSeoSiteArtifactRoot, siteSlugFromUrl } from "../../../../integrations/seo-spider/shared";
import { parseCsv } from "./lib/parse-csv";

interface LatestPointer {
  path: string;
}

interface CrawlManifest {
  site: string;
  crawl_end: string;
  status: string;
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

export interface RedirectInventoryDependencies {
  runCrawl: (targetUrl: string) => Promise<void>;
  resolveSiteRoot: (targetUrl: string) => string;
}

export interface RedirectInventoryOptions {
  targetUrl: string;
  outputPath: string;
  schemaPath: string;
  crawlRoot?: string;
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

const resolveLatestCrawlRoot = (siteRoot: string): string => {
  const latestPath = path.join(siteRoot, "latest.json");
  if (!fs.existsSync(latestPath)) throw new Error(`Latest crawl pointer is missing: ${JSON.stringify({ latestPath })}`);
  const latest = readObject<LatestPointer>(latestPath);
  if (typeof latest.path !== "string" || latest.path.trim() === "") throw new Error(`Latest crawl pointer is invalid: ${JSON.stringify({ latestPath })}`);
  const crawlRoot = path.resolve(siteRoot, latest.path);
  if (!crawlRoot.startsWith(`${path.resolve(siteRoot)}${path.sep}`)) throw new Error(`Latest crawl pointer escapes site root: ${JSON.stringify({ siteRoot, pointer: latest.path })}`);
  return crawlRoot;
};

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

const readCrawlArtifacts = (crawlRoot: string): CrawlArtifacts => {
  const manifest = readCrawlManifest(crawlRoot);
  return { manifest, internalPath: resolveInternalExport(crawlRoot, manifest) };
};

const resolveCrawlArtifacts = (siteRoot: string): CrawlArtifacts => readCrawlArtifacts(resolveLatestCrawlRoot(siteRoot));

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

export const buildInventoryReport = (siteRoot: string, schemaPath: string): InventoryReport =>
  buildReport(resolveCrawlArtifacts(siteRoot), schemaPath);

export const buildInventory = (siteRoot: string, schemaPath: string): Inventory =>
  buildInventoryReport(siteRoot, schemaPath).inventory;

const runSeoSpiderCrawl = async (targetUrl: string): Promise<void> => {
  const command = ["bun", "run", "integration", "seo-spider", "pull", "--url", targetUrl];
  const process = Bun.spawn(command, {
    cwd: path.resolve(import.meta.dir, "../../../.."),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(`SEO Spider crawl failed: ${JSON.stringify({ targetUrl, command, exitCode, stdout, stderr })}`);
  }
};

export const resolveCrawlSiteRoot = (targetUrl: string): string => getSeoSiteArtifactRoot(siteSlugFromUrl(targetUrl));

const defaultDependencies: RedirectInventoryDependencies = {
  runCrawl: runSeoSpiderCrawl,
  resolveSiteRoot: resolveCrawlSiteRoot,
};

const resolveArtifacts = async (
  options: RedirectInventoryOptions,
  dependencies: RedirectInventoryDependencies,
): Promise<CrawlArtifacts> => {
  if (options.crawlRoot !== undefined) return readCrawlArtifacts(options.crawlRoot);
  await dependencies.runCrawl(options.targetUrl);
  return resolveCrawlArtifacts(dependencies.resolveSiteRoot(options.targetUrl));
};

export const createRedirectInventory = async (
  options: RedirectInventoryOptions,
  dependencies: RedirectInventoryDependencies = defaultDependencies,
): Promise<InventoryReport> => {
  const report = buildReport(await resolveArtifacts(options, dependencies), options.schemaPath);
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
    crawlRoot: args.get("crawl-root"),
  });
  console.log(JSON.stringify({ outputPath, summary: report.summary }));
}
