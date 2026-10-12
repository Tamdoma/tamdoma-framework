import fs from "node:fs";
import path from "node:path";

const SOURCE_HOST = "www.robertbpayne.com";
const FIXTURE_HOST = "page-inventory.ref.test";
const FIXTURE_SLUG = "page-inventory-ref-test";

interface ManifestFile {
  name: string;
}

interface Manifest {
  site: string;
  site_slug: string;
  vps_host_alias?: string;
  files: ManifestFile[];
  status: string;
}

const parseArgs = (argv: string[]): Map<string, string> => {
  const args = new Map<string, string>();
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
    }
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

const main = (): void => {
  const args = parseArgs(Bun.argv.slice(2));
  const sourceCrawlRoot = requireArg(args, "source");
  const destRoot = requireArg(args, "dest");

  const internalSource = path.join(sourceCrawlRoot, "raw", "internal_all.csv");
  const manifestSource = path.join(sourceCrawlRoot, "manifest.json");
  if (!fs.existsSync(internalSource)) throw new Error(`Missing Internal:All export: ${JSON.stringify({ internalSource })}`);
  if (!fs.existsSync(manifestSource)) throw new Error(`Missing crawl manifest: ${JSON.stringify({ manifestSource })}`);

  const csv = fs.readFileSync(internalSource, "utf8").replace(/^\uFEFF/, "").split(SOURCE_HOST).join(FIXTURE_HOST);
  if (csv.includes(SOURCE_HOST)) throw new Error(`Host scrub incomplete: ${JSON.stringify({ internalSource })}`);

  const manifest = readObject<Manifest>(manifestSource);
  if (manifest.status !== "complete") throw new Error(`Source crawl is not complete: ${JSON.stringify({ manifestSource, status: manifest.status })}`);

  const rewritten: Manifest = {
    ...manifest,
    site: manifest.site.split(SOURCE_HOST).join(FIXTURE_HOST),
    site_slug: FIXTURE_SLUG,
    vps_host_alias: "fixture",
    files: manifest.files.filter((file) => file.name === "internal_all.csv"),
  };

  const internalDest = path.join(destRoot, "raw", "internal_all.csv");
  const manifestDest = path.join(destRoot, "manifest.json");
  fs.mkdirSync(path.dirname(internalDest), { recursive: true });
  fs.writeFileSync(internalDest, csv, "utf8");
  fs.writeFileSync(manifestDest, `${JSON.stringify(rewritten, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ manifestDest, internalDest, files: rewritten.files.length }));
};

if (import.meta.main) main();
