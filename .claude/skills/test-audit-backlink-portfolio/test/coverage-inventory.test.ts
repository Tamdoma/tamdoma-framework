import { afterEach, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// coverage-page-inventory criteria. The entry is the real boundary: run
// folders are produced by the real rebuild entry, packs by the real
// build-page-inventory mapper (Robert's recorded export or hand-authored
// exports for seed/veto edges).
const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const pullSlice = join(skillRoot, "kit", "fixtures", "pull-slice");
const robertTaxonomy = join(skillRoot, "kit", "fixtures", "coverage", "robert-taxonomy.yaml");
const robertExport = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "test-audit-technical-seo", "kit", "fixtures", "internal-all-robert",
);
const rebuildEntry = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");
const coverageEntry = join(skillRoot, "scripts", "service-page-coverage.ts");
const inventoryMapper = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "test-audit-technical-seo", "scripts", "build-page-inventory.ts",
);
const ingestScript = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "test-audit-technical-seo", "scripts", "ingest-spider-findings.ts",
);
const noNetworkPreload = join(dirname(fileURLToPath(import.meta.url)), "_helpers", "no-network.ts");

const SLICE_SITE = "fixture-heating.test";
const ROBERT_SITE = "page-inventory-ref-test";
const RUN = "2026-10-15T00-00-00Z";

const tempRoots: string[] = [];
afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
});

interface SpawnResult {
  status: number;
  stdout: string;
  stderr: string;
}

const spawn = (args: string[]): SpawnResult => {
  const result = Bun.spawnSync(args, { stdout: "pipe", stderr: "pipe" });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

const readFindings = (runRoot: string): Array<Record<string, unknown>> =>
  JSON.parse(readFileSync(join(runRoot, "analysis", "coverage-findings.json"), "utf8"));

// Simple YAML read for the recorded Robert taxonomy: the fixture is a
// verbatim copy of the cluster_taxonomy and service_tokens blocks.
const readRobertTaxonomy = (): { cluster_taxonomy: Record<string, string[]>; service_tokens: string[] } => {
  const text = readFileSync(robertTaxonomy, "utf8");
  const lines = text.split("\n");
  const serviceTokens: string[] = [];
  const taxonomy: Record<string, string[]> = {};
  let section: "none" | "service" | "taxonomy" = "none";
  let currentCluster = "";
  for (const line of lines) {
    if (line.startsWith("service_tokens:")) {
      section = "service";
      continue;
    }
    if (line.startsWith("cluster_taxonomy:")) {
      section = "taxonomy";
      continue;
    }
    if (section === "service") {
      const m = line.match(/^\s+-\s+"(.*)"\s*$/);
      if (m) serviceTokens.push(m[1]);
      else if (line.trim() !== "" && !line.startsWith(" ")) section = "none";
      continue;
    }
    if (section === "taxonomy") {
      const key = line.match(/^  ([a-z0-9-]+):\s*$/);
      if (key) {
        currentCluster = key[1];
        taxonomy[currentCluster] = [];
        continue;
      }
      const item = line.match(/^\s+-\s+"(.*)"\s*$/);
      if (item && currentCluster !== "") taxonomy[currentCluster].push(item[1]);
    }
  }
  return { cluster_taxonomy: taxonomy, service_tokens: serviceTokens };
};

// Seed a workspace run folder whose cluster.csv is produced by the real
// rebuild entry against pull-slice raw CSVs with the manifest's taxonomy and
// service tokens replaced by the given vocabulary. `extraAnchors` appends
// anchor rows to the copied anchors.csv input (analyst input, not a writer
// stand-in) so every declared cluster emits a row.
const makeRun = (opts: {
  site: string;
  taxonomy: Record<string, string[]>;
  serviceTokens: string[];
  taxonomySource?: "analyst" | "default";
  packRel?: string;
  packSha?: string;
  extraAnchors?: string[];
  root?: string;
}): { root: string; runRoot: string; manifestPath: string } => {
  const root = opts.root ?? mkdtempSync(join(tmpdir(), "coverage-inventory-"));
  if (opts.root === undefined) tempRoots.push(root);
  const runRoot = join(root, "seo", opts.site, "backlink-pulls", RUN);
  mkdirSync(runRoot, { recursive: true });
  cpSync(join(pullSlice, "raw"), join(runRoot, "raw"), { recursive: true });
  if (opts.extraAnchors !== undefined && opts.extraAnchors.length > 0) {
    const anchorsPath = join(runRoot, "raw", "anchors.csv");
    const extra = opts.extraAnchors
      .map((anchor) => `"${anchor.replace(/"/g, '""')}",10,3,3,3,50,2026-01-01,2026-02-01,false`)
      .join("\n");
    writeFileSync(anchorsPath, `${readFileSync(anchorsPath, "utf8").trimEnd()}\n${extra}\n`, "utf8");
  }
  const manifest = JSON.parse(readFileSync(join(pullSlice, "manifest.json"), "utf8")) as Record<string, unknown>;
  manifest.site_slug = opts.site;
  manifest.target_url = `https://${opts.site}/`;
  const tokens = manifest.target_site_tokens as Record<string, unknown>;
  tokens.cluster_taxonomy = opts.taxonomy;
  tokens.service_tokens = opts.serviceTokens;
  if (opts.taxonomySource !== undefined) manifest.cluster_taxonomy_source = opts.taxonomySource;
  if (opts.packRel !== undefined && opts.packSha !== undefined) {
    manifest.technical_pack = {
      root: opts.packRel,
      findings_sha256: opts.packSha,
      target_host: opts.site,
    };
  }
  writeFileSync(join(runRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  const manifestPath = join(runRoot, "manifest.json");
  const rebuilt = spawn(["bun", rebuildEntry, "--manifest", manifestPath]);
  expect(`${rebuilt.status}: ${rebuilt.stderr.trim()}`).toBe("0: ");
  return { root, runRoot, manifestPath };
};

// Pack produced by the real inventory mapper. `exportRows` are extra
// Internal:All-style data rows for hand-authored exports; omit to use
// Robert's recorded export verbatim.
const buildPack = (
  root: string,
  site: string,
  opts: { exportDir?: string; extraRows?: string[][]; status?: string; siteUrl?: string } = {},
): { packDir: string; sha256: string } => {
  const exportDir = opts.exportDir ?? robertExport;
  const manifest = JSON.parse(readFileSync(join(exportDir, "manifest.json"), "utf8")) as Record<string, unknown>;
  manifest.site = opts.siteUrl ?? `https://${site}/`;
  if (opts.status !== undefined) manifest.status = opts.status;
  if (opts.extraRows !== undefined) {
    const csvPath = join(exportDir, "raw", "internal_all.csv");
    const tmp = mkdtempSync(join(tmpdir(), "coverage-export-"));
    tempRoots.push(tmp);
    const destDir = join(tmp, "crawl");
    mkdirSync(join(destDir, "raw"), { recursive: true });
    const lines = readFileSync(csvPath, "utf8").trimEnd().split("\n");
    const extra = opts.extraRows
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    writeFileSync(join(destDir, "raw", "internal_all.csv"), `${lines.join("\n")}\n${extra}\n`, "utf8");
    const m = { ...manifest, site: opts.siteUrl ?? `https://${site}/` };
    if (opts.status !== undefined) m.status = opts.status;
    writeFileSync(join(destDir, "manifest.json"), `${JSON.stringify(m, null, 2)}\n`, "utf8");
    const packDir = join(root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit", site);
    mkdirSync(packDir, { recursive: true });
    const findingsPath = join(packDir, "findings.json");
    writeFileSync(findingsPath, `${JSON.stringify({ findings: [], provenance: { target_host: site } }, null, 2)}\n`, "utf8");
    const built = spawn(["bun", inventoryMapper, "--manifest-path", join(destDir, "manifest.json"), "--findings-path", findingsPath]);
    expect(`${built.status}: ${built.stderr.trim()}`).toBe("0: ");
    const sha = createHash("sha256").update(readFileSync(findingsPath)).digest("hex");
    return { packDir, sha256: sha };
  }
  const packDir = join(root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit", site);
  mkdirSync(packDir, { recursive: true });
  const findingsPath = join(packDir, "findings.json");
  writeFileSync(findingsPath, JSON.stringify({ findings: [], provenance: { target_host: site } }, null, 2) + "\n", "utf8");
  const built = spawn(["bun", inventoryMapper, "--manifest-path", join(exportDir, "manifest.json"), "--findings-path", findingsPath]);
  expect(`${built.status}: ${built.stderr.trim()}`).toBe("0: ");
  const sha = createHash("sha256").update(readFileSync(findingsPath)).digest("hex");
  return { packDir, sha256: sha };
};

const INTERNAL_ALL_COLUMNS = [
  "Address", "Content Type", "Status Code", "Status", "Indexability", "Indexability Status",
  "Title 1", "H1-1", "Canonical Link Element 1", "Canonical Link Element 2",
];

// Hand-authored export: `rows` cells are keyed by the Internal:All column
// names above; unlisted cells stay empty.
const makeExport = (
  site: string,
  rows: Array<Record<string, string>>,
  opts: { status?: string; siteUrl?: string } = {},
): string => {
  const dir = mkdtempSync(join(tmpdir(), "coverage-export-"));
  tempRoots.push(dir);
  const crawl = join(dir, "crawl");
  mkdirSync(join(crawl, "raw"), { recursive: true });
  const header = INTERNAL_ALL_COLUMNS.join(",");
  const body = rows
    .map((row) => INTERNAL_ALL_COLUMNS.map((name) => `"${(row[name] ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  writeFileSync(join(crawl, "raw", "internal_all.csv"), `${header}\n${body}\n`, "utf8");
  writeFileSync(
    join(crawl, "manifest.json"),
    `${JSON.stringify({
      site: opts.siteUrl ?? `https://${site}/`,
      site_slug: site.replaceAll(".", "-"),
      crawl_start: "2026-05-01T00-00-00Z",
      crawl_end: "2026-05-01T00-10-00Z",
      status: opts.status ?? "complete",
      files: [{ name: "internal_all.csv", type: "export-tab", source: "internal all", rows: rows.length }],
      url_count: rows.length,
      error_count: 0,
    }, null, 2)}\n`,
    "utf8",
  );
  return crawl;
};

const htmlPage = (site: string, path: string, status = "200", indexability = "Indexable"): Record<string, string> => ({
  Address: `https://${site}${path}`,
  "Content Type": "text/html; charset=UTF-8",
  "Status Code": status,
  Status: status === "200" ? "OK" : "Error",
  Indexability: indexability,
  "Indexability Status": "",
  "Title 1": "t",
  "H1-1": "h",
  "Canonical Link Element 1": "",
  "Canonical Link Element 2": "",
});

const SLICE_TAXONOMY: Record<string, string[]> = {
  "AC Repair": ["ac repair", "air conditioning repair", "air conditioner repair"],
  "Heating Repair": ["heating repair", "furnace repair", "heating replacement"],
  "Heat Pump": ["heat pump"],
};

const SLICE_SERVICES = ["hvac", "heating", "cooling", "air conditioning", "ac repair", "furnace", "furnace repair", "heat pump", "water heater", "thermostat", "air conditioner"];

describe("service-page-coverage inventory rule", () => {
  // Criterion 1: Robert's recorded export + recorded taxonomy produce exactly
  // the pinned counts through the real mapper and rebuild entries.
  test("Robert inventory and taxonomy report the pinned cluster counts", () => {
    const { cluster_taxonomy, service_tokens } = readRobertTaxonomy();
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const { packDir, sha256 } = buildPack(root, ROBERT_SITE);
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site: ROBERT_SITE,
      root,
      taxonomy: cluster_taxonomy,
      serviceTokens: service_tokens,
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["fuel oil delivery slots", "indoor air quality duct sealing service"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const findings = readFindings(runRoot);
    const expected: Record<string, number> = {
      "air conditioning": 7,
      heating: 17,
      "water heaters": 2,
      "oil delivery": 2,
      "indoor air quality": 5,
    };
    for (const [label, count] of Object.entries(expected)) {
      const finding = findings.find((f) => f.cluster_id === label);
      expect(finding, `cluster ${label}`).toBeDefined();
      expect(finding!.coverage_status).toBe("covered");
      expect(finding!.service_page_count).toBe(count);
      expect(finding!.service_page_urls).toHaveLength(count);
      expect(finding!.crawl_date).toBe("2026-04-20T11-40-45Z");
      expect(finding!.source_used).toBe("technical-seo-audit");
      expect("recommendation_seed" in finding!).toBe(false);
      expect("severity" in finding!).toBe(false);
      expect("unavailable_reason" in finding!).toBe(false);
    }
    // Excluded section names apply at any segment: blog posts and /blog/
    // pagination never counted, so heating is 17 not more.
    const heating = findings.find((f) => f.cluster_id === "heating")!;
    expect((heating.service_page_urls as string[]).some((u) => u.includes("/blog/"))).toBe(false);
    // Not-live matches are listed separately, not counted: oil-delivery has a
    // 301 row beside the two live pages.
    const oil = findings.find((f) => f.cluster_id === "oil delivery")!;
    const notLive = (oil.not_live_pages ?? []) as Array<Record<string, unknown>>;
    expect(notLive.some((p) => `${p.url}`.includes("/heating/oil-delivery/prices/"))).toBe(true);
  });

  // Criterion 2: a marked-unclear page that could move the band vetoes the
  // cluster; an incomplete matching row vetoes when it can lift 0->1 or 1->2.
  test("unclear marks and incomplete matches veto boundary clusters", () => {
    const site = "veto.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    // Two live plumbing pages -> covered; one live hvac page -> one; no ac page.
    const exportDir = makeExport(site, [
      htmlPage(site, "/plumbing/"),
      htmlPage(site, "/plumbing/repair/"),
      htmlPage(site, "/hvac/service/"),
      { ...htmlPage(site, "/ac-repair/"), "Title 1": "", "H1-1": "", incomplete: undefined } as Record<string, string>,
    ]);
    // The /ac-repair/ row carries missing title/h1 -> incomplete: rebuild the
    // export with the title/h1 cells emptied (mapper flags them).
    void exportDir;
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: {
        plumbing: ["plumbing"],
        hvac: ["hvac"],
        cooling: ["ac repair", "cooling"],
      },
      serviceTokens: ["plumbing", "hvac", "ac repair", "cooling"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["plumbing repair", "hvac service call", "ac repair"],
    });
    // Cooling: zero counted, one incomplete matching row (/ac-repair/ missing
    // title+h1) that could lift it to one -> unavailable.
    let result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    let findings = readFindings(runRoot);
    const cooling = findings.find((f) => f.cluster_id === "cooling")!;
    expect(cooling.coverage_status).toBe("unavailable");
    expect(`${cooling.unavailable_reason}`).toContain("unresolved");
    expect(cooling.crawl_date).toBe("2026-05-01T00-10-00Z");

    // Write the unclear-marks file: mark /plumbing/repair/ unclear for
    // plumbing (2->1 boundary) and /ac/repair/ unclear for cooling.
    mkdirSync(join(runRoot, "analysis"), { recursive: true });
    writeFileSync(
      join(runRoot, "analysis", "coverage-unclear-marks.json"),
      `${JSON.stringify([
        { page: "/plumbing/repair/", cluster_id: "plumbing" },
        { page: "ac-repair", cluster_id: "cooling" },
      ])}\n`,
      "utf8",
    );
    result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    findings = readFindings(runRoot);
    const plumbing = findings.find((f) => f.cluster_id === "plumbing")!;
    expect(plumbing.coverage_status).toBe("unavailable");
    expect(`${plumbing.unavailable_reason}`).toContain("unclear");
    const hvac = findings.find((f) => f.cluster_id === "hvac")!;
    expect(hvac.coverage_status).toBe("one");
    expect(hvac.service_page_count).toBe(1);
  });

  // B F1 (review-B.md): a taxonomy phrase split across two path segments
  // must not count. 'ac repair' against /ac/repair/ is ac in one segment plus
  // repair in the next, not consecutive words in one segment.
  test("a phrase spanning two path segments is not a coverage match", () => {
    const site = "segments.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const exportDir = makeExport(site, [htmlPage(site, "/ac/repair/")]);
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: { cooling: ["ac repair", "cooling"] },
      serviceTokens: ["ac repair", "cooling"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["ac repair"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const cooling = readFindings(runRoot).find((f) => f.cluster_id === "cooling")!;
    expect(cooling.coverage_status).toBe("zero");
    expect(cooling.service_page_count).toBe(0);
    expect(cooling.recommendation_seed).toBeDefined();
  });

  // B F2 (review-B.md): a row whose eligibility fact is absent is unresolved,
  // not not-live. A matching page with a missing status code moves coverage
  // to unavailable at the 0/1 boundary instead of emitting not-live advice.
  test("a matching row with a missing status code is unresolved, not not-live", () => {
    const site = "unknown-status.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const exportDir = makeExport(site, [
      { ...htmlPage(site, "/ac-repair/"), "Status Code": "", Status: "" } as Record<string, string>,
    ]);
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: { cooling: ["ac repair"] },
      serviceTokens: ["ac repair"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["ac repair"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const cooling = readFindings(runRoot).find((f) => f.cluster_id === "cooling")!;
    expect(cooling.coverage_status).toBe("unavailable");
    expect(`${cooling.unavailable_reason}`).toContain("unresolved");
    const unresolved = (cooling.unresolved_pages ?? []) as Array<Record<string, unknown>>;
    expect(unresolved.map((p) => `${p.url}`)).toEqual([`https://${site}/ac-repair/`]);
  });

  // Criterion 3: the add-page seed requires all four gates.
  test("zero seeds only under a complete rooted crawl, analyst taxonomy and no veto", () => {
    const site = "seeds.test";
    const taxonomy = { cooling: ["ac repair", "cooling"], plumbing: ["plumbing"] };
    const base = (): { runRoot: string; manifestPath: string; packDir: string } => {
      const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
      tempRoots.push(root);
      const exportDir = makeExport(site, [htmlPage(site, "/plumbing/"), htmlPage(site, "/plumbing/repair/")]);
      const { packDir, sha256 } = buildPack(root, site, { exportDir });
      const packRel = relative(root, packDir);
      const { runRoot, manifestPath } = makeRun({
        site,
        root,
        taxonomy,
        serviceTokens: ["plumbing", "ac repair", "cooling"],
        taxonomySource: "analyst",
        packRel: packRel.replaceAll("\\", "/"),
        packSha: sha256,
        extraAnchors: ["plumbing repair", "ac repair now"],
      });
      return { runRoot, manifestPath, packDir };
    };

    const runCov = (manifestPath: string, runRoot: string) => {
      const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
      expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
      return readFindings(runRoot);
    };

    // Gate pass: cooling is a qualifying zero -> seed + severity.
    {
      const { runRoot, manifestPath } = base();
      const findings = runCov(manifestPath, runRoot);
      const cooling = findings.find((f) => f.cluster_id === "cooling")!;
      expect(cooling.coverage_status).toBe("zero");
      expect(cooling.service_page_count).toBe(0);
      expect(`${cooling.recommendation_seed}`).toContain("add-service-page");
      expect(typeof cooling.severity).toBe("string");
    }
    // Default taxonomy flag -> no seed.
    {
      const { runRoot, manifestPath } = base();
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
      manifest.cluster_taxonomy_source = "default";
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
      const cooling = runCov(manifestPath, runRoot).find((f) => f.cluster_id === "cooling")!;
      expect(cooling.coverage_status).toBe("zero");
      expect("recommendation_seed" in cooling).toBe(false);
      expect("severity" in cooling).toBe(false);
    }
    // Not-rooted crawl -> no seed.
    {
      const { runRoot, manifestPath, packDir } = base();
      const findingsPath = join(packDir, "findings.json");
      const pack = JSON.parse(readFileSync(findingsPath, "utf8")) as { page_inventory: { rooted_at_site_root: boolean } };
      pack.page_inventory.rooted_at_site_root = false;
      writeFileSync(findingsPath, `${JSON.stringify(pack, null, 2)}\n`, "utf8");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { technical_pack: { findings_sha256: string } };
      manifest.technical_pack.findings_sha256 = createHash("sha256").update(readFileSync(findingsPath)).digest("hex");
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
      const cooling = runCov(manifestPath, runRoot).find((f) => f.cluster_id === "cooling")!;
      expect(cooling.coverage_status).toBe("zero");
      expect("recommendation_seed" in cooling).toBe(false);
    }
    // Not-live match -> no add-seed; the dead page is listed instead.
    {
      const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
      tempRoots.push(root);
      const exportDir = makeExport(site, [
        htmlPage(site, "/plumbing/"),
        htmlPage(site, "/plumbing/repair/"),
        htmlPage(site, "/ac-repair/", "404", "Non-Indexable"),
      ]);
      const { packDir, sha256 } = buildPack(root, site, { exportDir });
      const packRel = relative(root, packDir);
      const { runRoot, manifestPath } = makeRun({
        site,
        root,
        taxonomy,
        serviceTokens: ["plumbing", "ac repair", "cooling"],
        taxonomySource: "analyst",
        packRel: packRel.replaceAll("\\", "/"),
        packSha: sha256,
        extraAnchors: ["plumbing repair", "ac repair now"],
      });
      const cooling = runCov(manifestPath, runRoot).find((f) => f.cluster_id === "cooling")!;
      expect(cooling.coverage_status).toBe("zero");
      expect("recommendation_seed" in cooling).toBe(false);
      const notLive = (cooling.not_live_pages ?? []) as Array<Record<string, unknown>>;
      expect(notLive.length).toBe(1);
      expect(`${notLive[0].seed}`).toBe("fix-this-page");
    }
  });

  // Criterion 4: `one` carries no seed and no severity.
  test("one carries no seed, no severity; covered is a bare count", () => {
    const site = "one-page.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const exportDir = makeExport(site, [htmlPage(site, "/hvac/service/")]);
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: { hvac: ["hvac"] },
      serviceTokens: ["hvac"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["hvac service"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const hvac = readFindings(runRoot).find((f) => f.cluster_id === "hvac")!;
    expect(hvac.coverage_status).toBe("one");
    expect("recommendation_seed" in hvac).toBe(false);
    expect("severity" in hvac).toBe(false);
    expect(`${hvac.crawl_date}`).toBe("2026-05-01T00-10-00Z");
  });

  // Criterion 7: a pack whose findings array is empty still counts pages.
  test("pages count when the pack emits no technical findings", () => {
    const site = "clean.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const exportDir = makeExport(site, [htmlPage(site, "/hvac/"), htmlPage(site, "/hvac/repair/")]);
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const pack = JSON.parse(readFileSync(join(packDir, "findings.json"), "utf8")) as { findings: unknown[] };
    expect(pack.findings.length).toBe(0);
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: { hvac: ["hvac"] },
      serviceTokens: ["hvac"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["hvac service"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const hvac = readFindings(runRoot).find((f) => f.cluster_id === "hvac")!;
    expect(hvac.coverage_status).toBe("covered");
    expect(hvac.service_page_count).toBe(2);
  });

  // ingest-runner criterion 4: service-page-coverage reads the page_inventory
  // merged into the pack the new ingest script writes for the Robert bundle.
  test("the ingest script's pack feeds coverage counts identical to the mapper path", () => {
    const { cluster_taxonomy, service_tokens } = readRobertTaxonomy();
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const packDir = join(root, ".spec", "shared", "deliverables", "seo", "technical-seo-audit", ROBERT_SITE);
    mkdirSync(packDir, { recursive: true });
    const findingsPath = join(packDir, "findings.json");
    const ingested = spawn(["bun", ingestScript, "--manifest-path", join(robertExport, "manifest.json"), "--findings-path", findingsPath]);
    expect(`${ingested.status}: ${ingested.stderr.trim()}`).toBe("0: ");
    const pack = JSON.parse(readFileSync(findingsPath, "utf8")) as { page_inventory?: { pages: unknown[] } };
    expect(pack.page_inventory?.pages.length).toBe(425);
    const packRel = relative(root, packDir).replaceAll("\\", "/");
    const { runRoot, manifestPath } = makeRun({
      // The script's provenance.target_host is the manifest host.
      site: "page-inventory.ref.test",
      root,
      taxonomy: cluster_taxonomy,
      serviceTokens: service_tokens,
      taxonomySource: "analyst",
      packRel,
      packSha: createHash("sha256").update(readFileSync(findingsPath)).digest("hex"),
      extraAnchors: ["fuel oil delivery slots", "indoor air quality duct sealing service"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const findings = readFindings(runRoot);
    for (const [label, count] of Object.entries({
      "air conditioning": 7,
      heating: 17,
      "water heaters": 2,
      "oil delivery": 2,
      "indoor air quality": 5,
    })) {
      const finding = findings.find((f) => f.cluster_id === label);
      expect(finding, `cluster ${label}`).toBeDefined();
      expect(finding!.coverage_status).toBe("covered");
      expect(finding!.service_page_count).toBe(count);
    }
  });

  // Criterion 6, entry side: findings record crawl_date; the diff-side
  // coverage baseline is asserted in the spine test (prior-pack mutation).
  test("every inventory-backed finding carries crawl_date", () => {
    const site = "dates.test";
    const root = mkdtempSync(join(tmpdir(), "coverage-inventory-"));
    tempRoots.push(root);
    const exportDir = makeExport(site, [htmlPage(site, "/hvac/")]);
    const { packDir, sha256 } = buildPack(root, site, { exportDir });
    const packRel = relative(root, packDir);
    const { runRoot, manifestPath } = makeRun({
      site,
      root,
      taxonomy: { hvac: ["hvac"], cooling: ["cooling"] },
      serviceTokens: ["hvac", "cooling"],
      taxonomySource: "analyst",
      packRel: packRel.replaceAll("\\", "/"),
      packSha: sha256,
      extraAnchors: ["hvac", "cooling"],
    });
    const result = spawn(["bun", "--preload", noNetworkPreload, coverageEntry, "--manifest", manifestPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    for (const finding of readFindings(runRoot)) {
      expect(`${finding.crawl_date}`).toBe("2026-05-01T00-10-00Z");
      expect(finding.source_used).toBe("technical-seo-audit");
    }
  });
});
