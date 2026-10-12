import fs from "node:fs";
import path from "node:path";
import { parseCsv } from "./lib/parse-csv";

const SOURCE_FILE = "internal_all.csv";
const HANDLER = "page-inventory";

interface CrawlManifest {
  site: string;
  crawl_end: string;
  status: string;
  files?: Array<{ name: string }>;
}

interface FindingsDocument {
  findings: unknown[];
  page_inventory?: PageInventory;
  [key: string]: unknown;
}

type CanonicalState = "none" | "self" | "other" | "conflicting";

interface PageRow {
  address: string | null;
  status_code: number | null;
  content_type: string | null;
  indexability: string | null;
  canonical: { state: CanonicalState; target: string | null };
  title: string | null;
  h1: string | null;
  incomplete: string[];
}

interface PageInventory {
  crawl_root: string;
  site: string;
  crawl_date: string;
  manifest_status: string;
  rooted_at_site_root: boolean;
  source_file: string;
  pages: PageRow[];
}

type MapperSummary =
  | { outcome: "merged"; findings_path: string; source_file: string; pages: number }
  | { outcome: "data_not_available"; findings_path: string; source_file: string; missing: string[] };

interface RequiredColumns {
  address: number;
  statusCode: number;
  contentType: number;
  indexability: number;
  title: number;
  h1: number;
  canonical1: number;
  canonical2: number;
}

const REQUIRED_COLUMN_NAMES: Array<{ key: keyof RequiredColumns; name: string }> = [
  { key: "address", name: "Address" },
  { key: "statusCode", name: "Status Code" },
  { key: "contentType", name: "Content Type" },
  { key: "indexability", name: "Indexability" },
  { key: "title", name: "Title 1" },
  { key: "h1", name: "H1-1" },
  { key: "canonical1", name: "Canonical Link Element 1" },
];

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

const readFindings = (findingsPath: string): FindingsDocument => {
  const findings = JSON.parse(fs.readFileSync(findingsPath, "utf8")) as FindingsDocument;
  if (typeof findings !== "object" || findings === null || !Array.isArray(findings.findings)) {
    throw new Error(`findings.json is not an object with a findings array: ${JSON.stringify({ findingsPath })}`);
  }
  return findings;
};

const normalizeExportName = (name: string): string =>
  path.basename(name).toLowerCase().replace(/\.[^.]*$/, "").replace(/[ \-_()]+/g, "_");

const resolveInternalExport = (crawlRoot: string, manifest: CrawlManifest): string | null => {
  const declared = (manifest.files ?? []).find((file) => normalizeExportName(file.name) === "internal_all");
  if (declared !== undefined) {
    const declaredPath = path.join(crawlRoot, "raw", declared.name);
    if (fs.existsSync(declaredPath)) return declaredPath;
  }
  const rawRoot = path.join(crawlRoot, "raw");
  if (fs.existsSync(rawRoot)) {
    const scanned = fs.readdirSync(rawRoot).find((entry) => normalizeExportName(entry) === "internal_all");
    if (scanned !== undefined) return path.join(rawRoot, scanned);
  }
  return null;
};

const resolveColumns = (headings: string[]): { columns: RequiredColumns; missing: string[] } => {
  const columns = { canonical2: headings.indexOf("Canonical Link Element 2") } as RequiredColumns;
  const missing = REQUIRED_COLUMN_NAMES.filter(({ key, name }) => {
    columns[key] = headings.indexOf(name);
    return columns[key] === -1;
  }).map(({ name }) => name);
  return { columns, missing };
};

const cell = (row: string[], index: number): string => (index === -1 ? "" : (row[index] ?? "").trim());
const cellOrNull = (row: string[], index: number): string | null => {
  const value = cell(row, index);
  return value === "" ? null : value;
};

const projectRow = (row: string[], columns: RequiredColumns): PageRow => {
  const incomplete: string[] = [];
  const address = cellOrNull(row, columns.address);
  if (address === null) incomplete.push("address");
  const statusRaw = cell(row, columns.statusCode);
  const statusCode = statusRaw === "" || Number.isNaN(Number(statusRaw)) ? null : Number(statusRaw);
  if (statusCode === null) incomplete.push("status_code");
  const contentType = cellOrNull(row, columns.contentType);
  if (contentType === null) incomplete.push("content_type");
  const indexability = cellOrNull(row, columns.indexability);
  if (indexability === null) incomplete.push("indexability");
  const isHtml = contentType !== null && contentType.startsWith("text/html");
  const title = cellOrNull(row, columns.title);
  const h1 = cellOrNull(row, columns.h1);
  if (isHtml) {
    if (title === null) incomplete.push("title");
    if (h1 === null) incomplete.push("h1");
  }
  const canonical1 = cell(row, columns.canonical1);
  const canonical2 = cell(row, columns.canonical2);
  const canonical = canonical1 === ""
    ? { state: "none" as CanonicalState, target: null }
    : canonical2 !== "" && canonical2 !== canonical1
      ? { state: "conflicting" as CanonicalState, target: null }
      : { state: (canonical1 === address ? "self" : "other") as CanonicalState, target: canonical1 };
  if (canonical.state === "conflicting") incomplete.push("canonical");
  return { address, status_code: statusCode, content_type: contentType, indexability, canonical, title, h1, incomplete };
};

const writeFindings = (findingsPath: string, findings: FindingsDocument): void => {
  fs.writeFileSync(findingsPath, `${JSON.stringify(findings, null, 2)}\n`, "utf8");
};

const appendGap = (findings: FindingsDocument, missing: string[]): void => {
  delete findings.page_inventory;
  findings.findings.push({
    category: "data_not_available",
    handler: HANDLER,
    source_file: SOURCE_FILE,
    shape: "site",
    scope: "site",
    evidence: { missing },
  });
};

export const buildPageInventory = (manifestPath: string, findingsPath: string): MapperSummary => {
  const manifest = readObject<CrawlManifest>(manifestPath);
  const findings = readFindings(findingsPath);
  const crawlRoot = path.dirname(path.resolve(manifestPath));
  const internalPath = resolveInternalExport(crawlRoot, manifest);
  if (internalPath === null) {
    appendGap(findings, [SOURCE_FILE]);
    writeFindings(findingsPath, findings);
    return { outcome: "data_not_available", findings_path: findingsPath, source_file: SOURCE_FILE, missing: [SOURCE_FILE] };
  }
  const rows = parseCsv(fs.readFileSync(internalPath, "utf8"));
  const { columns, missing } = resolveColumns(rows[0] ?? []);
  if (missing.length > 0) {
    appendGap(findings, missing);
    writeFindings(findingsPath, findings);
    return { outcome: "data_not_available", findings_path: findingsPath, source_file: SOURCE_FILE, missing };
  }
  const inventory: PageInventory = {
    crawl_root: crawlRoot,
    site: manifest.site,
    crawl_date: manifest.crawl_end,
    manifest_status: manifest.status,
    rooted_at_site_root: ["", "/"].includes(new URL(manifest.site).pathname),
    source_file: SOURCE_FILE,
    pages: rows.slice(1).map((row) => projectRow(row, columns)),
  };
  findings.page_inventory = inventory;
  writeFindings(findingsPath, findings);
  return { outcome: "merged", findings_path: findingsPath, source_file: SOURCE_FILE, pages: inventory.pages.length };
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const summary = buildPageInventory(requireArg(args, "manifest-path"), requireArg(args, "findings-path"));
  console.log(JSON.stringify(summary));
}
