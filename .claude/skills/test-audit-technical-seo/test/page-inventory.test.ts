import { describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "build-page-inventory.ts");
const FIXTURE = join(import.meta.dir, "..", "kit", "fixtures", "internal-all-robert");

interface Findings {
  [key: string]: unknown;
  findings: unknown[];
}

interface PageInventoryRow {
  address: string;
  status_code: number | null;
  content_type: string | null;
  indexability: string | null;
  canonical: { state: string; target: string | null };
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
  pages: PageInventoryRow[];
}

const seedFindings = (dir: string): string => {
  mkdirSync(join(dir, "deliverable"), { recursive: true });
  const findingsPath = join(dir, "deliverable", "findings.json");
  writeFileSync(findingsPath, `${JSON.stringify({
    site: "https://page-inventory.ref.test/",
    site_slug: "page-inventory-ref-test",
    crawl_manifest: join(dir, "crawl", "manifest.json"),
    findings: [
      { handler: "internal-all", category: "redirect", shape: "relationship", source_address: "https://page-inventory.ref.test/a/", destination_address: "https://page-inventory.ref.test/b/", evidence: { status_code: "301" }, source_file: "internal_all.csv" },
      { handler: "page-titles", category: "page-title", shape: "url", address: "https://page-inventory.ref.test/", evidence: { presence: "present" }, source_file: "page_titles_all.csv" },
    ],
  }, null, 2)}\n`, "utf8");
  return findingsPath;
};

const seedCrawl = (dir: string, csvOverride?: { dropColumns?: string[]; extraRows?: [string, string][][] }): string => {
  const crawlDir = join(dir, "crawl");
  mkdirSync(join(crawlDir, "raw"), { recursive: true });
  const manifest = JSON.parse(readFileSync(join(FIXTURE, "manifest.json"), "utf8")) as Record<string, unknown>;
  writeFileSync(join(crawlDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  const rows = readFileSync(join(FIXTURE, "raw", "internal_all.csv"), "utf8").trimEnd().split("\n").map((line) => line);
  if (csvOverride === undefined) {
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), `${rows.join("\n")}\n`, "utf8");
    return join(crawlDir, "manifest.json");
  }
  const parsed = rows.map((line) => parseCsvLine(line));
  const header = parsed[0];
  const drop = new Set(csvOverride.dropColumns ?? []);
  const keepIndexes = header.map((name, index) => ({ name, index })).filter((entry) => !drop.has(entry.name)).map((entry) => entry.index);
  const keptHeader = keepIndexes.map((index) => header[index]);
  const kept = parsed.map((row) => keepIndexes.map((index) => row[index] ?? ""));
  // Each extra row is a [columnName, value] pair list; unmentioned cells stay empty.
  const extra = (csvOverride.extraRows ?? []).map((pairs) =>
    keptHeader.map((name) => pairs.find((pair) => pair[0] === name)?.[1] ?? ""));
  const out = [...kept, ...extra].map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","));
  writeFileSync(join(crawlDir, "raw", "internal_all.csv"), `${out.join("\n")}\n`, "utf8");
  return join(crawlDir, "manifest.json");
};

const parseCsvLine = (line: string): string[] => {
  const cells: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }
    if (char === "," && !quoted) {
      cells.push(field);
      field = "";
      continue;
    }
    field += char;
  }
  cells.push(field);
  return cells;
};

const run = (manifestPath: string, findingsPath: string): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync("bun", [SCRIPT, "--manifest-path", manifestPath, "--findings-path", findingsPath], { encoding: "utf8" });
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
};

const readInventory = (findingsPath: string): PageInventory | undefined => {
  const findings = JSON.parse(readFileSync(findingsPath, "utf8")) as Findings & { page_inventory?: PageInventory };
  return findings.page_inventory;
};

const withTemp = (fn: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "page-inventory-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("page inventory on the recorded Robert export", () => {
  test("writes page_inventory inside findings.json with crawl metadata and one row per export row", () => withTemp((dir) => {
    const manifestPath = seedCrawl(dir);
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);

    const findings = JSON.parse(readFileSync(findingsPath, "utf8")) as Findings & { page_inventory?: PageInventory };
    const inventory = findings.page_inventory;
    expect(inventory).toBeDefined();
    expect(inventory?.crawl_root).toBe(join(dir, "crawl"));
    expect(inventory?.site).toBe("https://page-inventory.ref.test/");
    expect(inventory?.crawl_date).toBe("2026-04-20T11-40-45Z");
    expect(inventory?.manifest_status).toBe("complete");
    expect(inventory?.rooted_at_site_root).toBe(true);
    expect(inventory?.source_file).toBe("internal_all.csv");
    expect(inventory?.pages.length).toBe(425);

    const eligible = (inventory?.pages ?? []).filter((row) =>
      row.status_code === 200
      && row.indexability === "Indexable"
      && (row.content_type ?? "").startsWith("text/html")
      && (row.canonical.state === "self" || row.canonical.state === "none"));
    expect(eligible.length).toBe(145);

    const depthOf = (address: string): number => {
      const pathname = new URL(address).pathname.replace(/\/+$/, "");
      return pathname === "" ? 0 : pathname.split("/").filter(Boolean).length;
    };
    expect(new Set(eligible.map((row) => depthOf(row.address)))).toEqual(new Set([0, 1, 2, 3]));

    const other = (inventory?.pages ?? []).find((row) => row.canonical.state === "other");
    expect(other?.address).toBe("https://page-inventory.ref.test/reviews/page/2/");
    expect(other?.canonical.target).toBe("https://page-inventory.ref.test/reviews/");

    // The inventory carries only mapped fields, never the raw export row.
    const row = inventory?.pages[0];
    expect(row).not.toHaveProperty("Meta Description 1");
    expect(row).not.toHaveProperty("Inlinks");
    expect(Object.keys(row ?? {}).sort()).toEqual(["address", "canonical", "content_type", "h1", "incomplete", "indexability", "status_code", "title"]);

    // Pre-existing ingest keys and findings survive untouched.
    expect(findings.site_slug).toBe("page-inventory-ref-test");
    expect(findings.findings.length).toBe(2);
  }));

  test("a canonical-free row maps to none and a missing-fact row flags the fact", () => withTemp((dir) => {
    const manifestPath = seedCrawl(dir, {
      extraRows: [[
        ["Address", "https://page-inventory.ref.test/synthetic-no-title/"],
        ["Content Type", "text/html; charset=UTF-8"],
        ["Status Code", "200"],
        ["Indexability", "Indexable"],
      ]],
    });
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const inventory = readInventory(findingsPath);
    const synthetic = inventory?.pages.find((row) => row.address === "https://page-inventory.ref.test/synthetic-no-title/");
    expect(synthetic?.canonical.state).toBe("none");
    expect(synthetic?.title).toBeNull();
    expect(synthetic?.h1).toBeNull();
    expect(synthetic?.incomplete).toEqual(expect.arrayContaining(["title", "h1"]));

    const imageRow = inventory?.pages.find((row) => (row.content_type ?? "").startsWith("image/"));
    expect(imageRow?.incomplete).toEqual([]);
  }));
});

describe("page inventory data gaps", () => {
  test("a missing required column writes no inventory and appends data_not_available naming the column", () => withTemp((dir) => {
    const manifestPath = seedCrawl(dir, { dropColumns: ["Canonical Link Element 1"] });
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);

    const findings = JSON.parse(readFileSync(findingsPath, "utf8")) as Findings & { page_inventory?: PageInventory };
    expect(findings.page_inventory).toBeUndefined();
    expect(findings.findings.length).toBe(3);
    const gap = findings.findings[2] as Record<string, unknown>;
    expect(gap.category).toBe("data_not_available");
    expect(gap.handler).toBe("page-inventory");
    expect(gap.source_file).toBe("internal_all.csv");
    expect(JSON.stringify(gap.evidence)).toContain("Canonical Link Element 1");
  }));

  test("a missing Internal:All export appends data_not_available and leaves findings untouched otherwise", () => withTemp((dir) => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    const manifest = JSON.parse(readFileSync(join(FIXTURE, "manifest.json"), "utf8")) as Record<string, unknown>;
    manifest.files = [] as unknown[];
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);

    const findings = JSON.parse(readFileSync(findingsPath, "utf8")) as Findings & { page_inventory?: PageInventory };
    expect(findings.page_inventory).toBeUndefined();
    expect(findings.findings.length).toBe(3);
    const gap = findings.findings[2] as Record<string, unknown>;
    expect(gap.category).toBe("data_not_available");
    expect(gap.handler).toBe("page-inventory");
    expect(gap.source_file).toBe("internal_all.csv");
  }));
});

describe("canonical states", () => {
  const writeMiniCrawl = (dir: string, rows: string[][]): string => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const header = ["Address", "Content Type", "Status Code", "Indexability", "Title 1", "H1-1", "Canonical Link Element 1", "Canonical Link Element 2"];
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), `${csv}\n`, "utf8");
    const manifestPath = join(crawlDir, "manifest.json");
    const manifest = JSON.parse(readFileSync(join(FIXTURE, "manifest.json"), "utf8")) as Record<string, unknown>;
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    return manifestPath;
  };

  const mini = (address: string, canonical1 = "", canonical2 = ""): string[] =>
    [address, "text/html; charset=UTF-8", "200", "Indexable", "Title", "Heading", canonical1, canonical2];

  test("none, self, other and conflicting map from the canonical columns", () => withTemp((dir) => {
    const manifestPath = writeMiniCrawl(dir, [
      mini("https://page-inventory.ref.test/no-canonical/"),
      mini("https://page-inventory.ref.test/self/", "https://page-inventory.ref.test/self/"),
      mini("https://page-inventory.ref.test/other/", "https://page-inventory.ref.test/"),
      mini("https://page-inventory.ref.test/conflicting/", "https://page-inventory.ref.test/a/", "https://page-inventory.ref.test/b/"),
    ]);
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const inventory = readInventory(findingsPath);
    const byAddress = new Map((inventory?.pages ?? []).map((row) => [row.address, row]));
    expect(byAddress.get("https://page-inventory.ref.test/no-canonical/")?.canonical).toEqual({ state: "none", target: null });
    expect(byAddress.get("https://page-inventory.ref.test/self/")?.canonical).toEqual({ state: "self", target: "https://page-inventory.ref.test/self/" });
    expect(byAddress.get("https://page-inventory.ref.test/other/")?.canonical).toEqual({ state: "other", target: "https://page-inventory.ref.test/" });
    const conflicting = byAddress.get("https://page-inventory.ref.test/conflicting/");
    expect(conflicting?.canonical.state).toBe("conflicting");
    expect(conflicting?.canonical.target).toBeNull();
    expect(conflicting?.incomplete).toEqual(expect.arrayContaining(["canonical"]));
  }));

  test("a missing mapped fact on an HTML row flags incomplete without dropping the row", () => withTemp((dir) => {
    const manifestPath = writeMiniCrawl(dir, [
      ["https://page-inventory.ref.test/no-h1/", "text/html; charset=UTF-8", "200", "Indexable", "Title", "", "https://page-inventory.ref.test/no-h1/", ""],
    ]);
    const findingsPath = seedFindings(dir);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const inventory = readInventory(findingsPath);
    expect(inventory?.pages.length).toBe(1);
    const row = inventory?.pages[0];
    expect(row?.h1).toBeNull();
    expect(row?.incomplete).toEqual(["h1"]);
  }));
});
