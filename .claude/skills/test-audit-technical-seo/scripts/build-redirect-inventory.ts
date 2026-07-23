import fs from "node:fs";
import path from "node:path";
import Ajv from "ajv";
import addFormats from "ajv-formats";

interface LatestPointer {
  path: string;
}

interface CrawlManifest {
  site: string;
  status: string;
  files: Array<{ name: string }>;
}

interface Inventory {
  version: "1.0.0";
  origin: string;
  entries: Array<{ source: string; status: 200 }>;
}

const parseCsv = (content: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"') {
      if (quoted && content[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && content[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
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
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(`Crawl address is not HTTP(S): ${JSON.stringify({ address })}`);
  if (url.username || url.password || url.hash) throw new Error(`Crawl address contains credentials or a fragment: ${JSON.stringify({ address })}`);
  if (url.origin !== origin) throw new Error(`Crawl address is outside the manifest origin: ${JSON.stringify({ address, origin })}`);
  return `${url.pathname.replace(/\/{2,}/g, "/")}${url.search}`;
};

export const buildInventory = (siteRoot: string, schemaPath: string): Inventory => {
  const latestPath = path.join(siteRoot, "latest.json");
  if (!fs.existsSync(latestPath)) throw new Error(`Latest crawl pointer is missing: ${JSON.stringify({ latestPath })}`);
  const latest = readObject<LatestPointer>(latestPath);
  if (typeof latest.path !== "string" || latest.path.trim() === "") throw new Error(`Latest crawl pointer is invalid: ${JSON.stringify({ latestPath })}`);
  const crawlRoot = path.resolve(siteRoot, latest.path);
  if (!crawlRoot.startsWith(`${path.resolve(siteRoot)}${path.sep}`)) throw new Error(`Latest crawl pointer escapes site root: ${JSON.stringify({ siteRoot, pointer: latest.path })}`);
  const manifestPath = path.join(crawlRoot, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`Crawl manifest is missing: ${JSON.stringify({ manifestPath })}`);
  const manifest = readObject<CrawlManifest>(manifestPath);
  if (manifest.status !== "complete" || !Array.isArray(manifest.files)) throw new Error(`Crawl manifest is incomplete: ${JSON.stringify({ manifestPath, status: manifest.status })}`);
  const rawRoot = path.join(crawlRoot, "raw");
  if (!fs.existsSync(rawRoot)) throw new Error(`Raw crawl directory is missing: ${JSON.stringify({ rawRoot })}`);
  const internalFile = manifest.files.find((file) => file.name.toLowerCase() === "internal_all.csv");
  if (!internalFile) throw new Error(`Crawl manifest does not declare internal_all.csv: ${JSON.stringify({ manifestPath })}`);
  const internalPath = path.join(rawRoot, internalFile.name);
  if (!fs.existsSync(internalPath)) throw new Error(`Crawl export is missing: ${JSON.stringify({ internalPath })}`);
  const rows = parseCsv(fs.readFileSync(internalPath, "utf8"));
  const headings = rows[0] ?? [];
  const addressIndex = headings.indexOf("Address");
  const statusIndex = headings.indexOf("Status Code");
  if (addressIndex === -1 || statusIndex === -1) throw new Error(`Crawl export lacks Address or Status Code columns: ${JSON.stringify({ internalPath, headings })}`);
  const origin = new URL(manifest.site).origin;
  const sources = rows.slice(1)
    .filter((row) => Number(row[statusIndex]) === 200)
    .map((row) => normalizedSource(row[addressIndex], origin))
    .sort((left, right) => left.localeCompare(right));
  const uniqueSources = [...new Set(sources)];
  if (uniqueSources.length !== sources.length) throw new Error(`Crawl export contains duplicate normalized 200 sources: ${JSON.stringify({ internalPath })}`);
  const inventory: Inventory = {
    version: "1.0.0",
    origin,
    entries: uniqueSources.map((source) => ({ source, status: 200 })),
  };
  const schema = readObject<Record<string, object>>(schemaPath);
  const ajv = new Ajv({ allErrors: true, strict: true });
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(inventory)) throw new Error(`Inventory schema validation failed: ${JSON.stringify({ schemaPath, errors: validate.errors })}`);
  return inventory;
};

if (import.meta.main) {
  const args = parseArgs(Bun.argv.slice(2));
  const outputPath = requireArg(args, "output");
  const inventory = buildInventory(requireArg(args, "site-root"), path.resolve(import.meta.dir, "../schemas/existing-url-inventory.schema.json"));
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(inventory, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ outputPath, entries: inventory.entries.length }));
}
