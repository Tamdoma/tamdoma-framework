import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { getSeoSiteArtifactRoot, siteSlugFromUrl } from "../../../../integrations/seo-spider/shared";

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

export interface RedirectInventoryDependencies {
  runCrawl: (targetUrl: string) => Promise<void>;
  resolveSiteRoot: (targetUrl: string) => string;
}

export interface RedirectInventoryOptions {
  targetUrl: string;
  outputPath: string;
  schemaPath: string;
}

interface CsvState {
  rows: string[][];
  row: string[];
  field: string;
  quoted: boolean;
}

const consumeQuote = (state: CsvState, content: string, index: number): number => {
  if (state.quoted && content[index + 1] === '"') {
    state.field += '"';
    return index + 1;
  }
  state.quoted = !state.quoted;
  return index;
};

const finishField = (state: CsvState): void => {
  state.row.push(state.field);
  state.field = "";
};

const finishRow = (state: CsvState): void => {
  finishField(state);
  if (state.row.some((value) => value.length > 0)) state.rows.push(state.row);
  state.row = [];
};

const isDelimiter = (char: string, quoted: boolean): boolean => !quoted && char === ",";
const isLineBreak = (char: string, quoted: boolean): boolean => !quoted && ["\n", "\r"].includes(char);

const consumeLineBreak = (state: CsvState, content: string, index: number): number => {
  finishRow(state);
  return content[index] === "\r" && content[index + 1] === "\n" ? index + 1 : index;
};

export const parseCsv = (content: string): string[][] => {
  const state: CsvState = { rows: [], row: [], field: "", quoted: false };
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"') {
      index = consumeQuote(state, content, index);
      continue;
    }
    if (isDelimiter(char, state.quoted)) {
      finishField(state);
      continue;
    }
    if (isLineBreak(char, state.quoted)) {
      index = consumeLineBreak(state, content, index);
      continue;
    }
    state.field += char;
  }
  if (state.field.length > 0 || state.row.length > 0) finishRow(state);
  return state.rows;
};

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

const normalizedSource = (address: string, origin: string): string => {
  const url = new URL(address);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Crawl address is not HTTP(S): ${JSON.stringify({ address })}`);
  if ([url.username.length > 0, url.password.length > 0, url.hash.length > 0].some(Boolean)) {
    throw new Error(`Crawl address contains credentials or a fragment: ${JSON.stringify({ address })}`);
  }
  if (url.origin !== origin) throw new Error(`Crawl address is outside the manifest origin: ${JSON.stringify({ address, origin })}`);
  return `${url.pathname.replace(/\/{2,}/g, "/")}${url.search}`;
};

const canonicalUrl = (value: string, fallback: string): string => {
  const candidate = value.trim() === "" ? fallback : value.trim();
  const url = new URL(candidate);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error(`Canonical URL is not HTTP(S): ${JSON.stringify({ candidate })}`);
  if ([url.username.length > 0, url.password.length > 0, url.hash.length > 0].some(Boolean)) {
    throw new Error(`Canonical URL contains credentials or a fragment: ${JSON.stringify({ candidate })}`);
  }
  return candidate;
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

const resolveCrawlArtifacts = (siteRoot: string): CrawlArtifacts => {
  const crawlRoot = resolveLatestCrawlRoot(siteRoot);
  const manifest = readCrawlManifest(crawlRoot);
  return { manifest, internalPath: resolveInternalExport(crawlRoot, manifest) };
};

interface CrawlColumns {
  address: number;
  status: number;
  canonical: number;
}

const resolveColumns = (headings: string[], internalPath: string): CrawlColumns => {
  const columns = {
    address: headings.indexOf("Address"),
    status: headings.indexOf("Status Code"),
    canonical: headings.indexOf("Canonical Link Element 1"),
  };
  if (columns.address === -1 || columns.status === -1) {
    throw new Error(`Crawl export lacks Address or Status Code columns: ${JSON.stringify({ internalPath, headings })}`);
  }
  return columns;
};

const projectInventoryEntries = (internalPath: string, origin: string): InventoryEntry[] => {
  const rows = parseCsv(fs.readFileSync(internalPath, "utf8"));
  const columns = resolveColumns(rows[0] ?? [], internalPath);
  const entries = rows.slice(1)
    .filter((row) => Number(row[columns.status]) === 200)
    .map((row): InventoryEntry => {
      const originalUrl = row[columns.address];
      const source = normalizedSource(originalUrl, origin);
      return {
        original_url: originalUrl,
        source,
        normalized_path: source,
        status: 200,
        final_status: 200,
        final_canonical_url: canonicalUrl(columns.canonical === -1 ? "" : row[columns.canonical], originalUrl),
      };
    })
    .sort((left, right) => left.source.localeCompare(right.source));
  const uniqueSources = new Set(entries.map((entry) => entry.source));
  if (uniqueSources.size !== entries.length) throw new Error(`Crawl export contains duplicate normalized 200 sources: ${JSON.stringify({ internalPath })}`);
  return entries;
};

const validateInventory = (inventory: Inventory, schemaPath: string): Inventory => {
  const schema = readObject<Record<string, object>>(schemaPath);
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(inventory)) throw new Error(`Inventory schema validation failed: ${JSON.stringify({ schemaPath, errors: validate.errors })}`);
  return inventory;
};

export const buildInventory = (siteRoot: string, schemaPath: string): Inventory => {
  const { manifest, internalPath } = resolveCrawlArtifacts(siteRoot);
  const origin = new URL(manifest.site).origin;
  return validateInventory({
    version: "1.0.0",
    origin,
    crawl_timestamp: manifest.crawl_end,
    entries: projectInventoryEntries(internalPath, origin),
  }, schemaPath);
};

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

export const createRedirectInventory = async (
  options: RedirectInventoryOptions,
  dependencies: RedirectInventoryDependencies = defaultDependencies,
): Promise<Inventory> => {
  await dependencies.runCrawl(options.targetUrl);
  const inventory = buildInventory(dependencies.resolveSiteRoot(options.targetUrl), options.schemaPath);
  fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
  fs.writeFileSync(options.outputPath, `${JSON.stringify(inventory, null, 2)}\n`, "utf8");
  return inventory;
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const outputPath = requireArg(args, "output");
  const inventory = await createRedirectInventory({
    targetUrl: requireArg(args, "target-url"),
    outputPath,
    schemaPath: path.resolve(import.meta.dir, "../schemas/existing-url-inventory.schema.json"),
  });
  console.log(JSON.stringify({ outputPath, entries: inventory.entries.length }));
}
