import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  buildInventory,
  createRedirectInventory,
  resolveCrawlSiteRoot,
  runSeoSpiderCrawl,
} from "../../test-audit-technical-seo/scripts/build-redirect-inventory";
import { parseCsv } from "../../test-audit-technical-seo/scripts/lib/parse-csv";
import { renderRedirects } from "../../dev-build-redirects/scripts/emit-map";
import { buildProposedMap, materializeMappingDecisions } from "../../dev-build-redirects/scripts/propose-map";
import { buildReviewDecisionList, freezeRedirectMap } from "../../dev-build-redirects/scripts/review-and-freeze";
import type { RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";
import { validateCoverageReport, verifyRedirectContinuity, type VerifyInputs } from "./verify-redirect-continuity";

const skillRoot = path.resolve(import.meta.dir, "..");
const inventorySchema = path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json");
const SD_CONTROLLED_CSV = path.resolve(import.meta.dir, "../../../../integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv");
const SD_CONTROLLED_ORIGIN = "http://localhost:18765";
const INVENTORY_SCRIPT = path.resolve(import.meta.dir, "../../test-audit-technical-seo/scripts/build-redirect-inventory.ts");
const SEO_FIXTURES = path.resolve(import.meta.dir, "../../../../integrations/tests/fixtures/seo-spider");
const MMF_RECORDING = path.join(SEO_FIXTURES, "modernmedicalfl-2026-10-18");
const MMF_RUN_ID = "2026-10-18T06-33-38Z-6fcb2760";
const MMF_TARGET = "https://modernmedicalfl.com/";
const APPROVED_PROFILES: Record<string, string> = { "technical-audit-v1": "1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511" };
const TEST_ORIGIN = "https://run-binding-ref.test";

let passed = 0;
let failed = 0;
const asyncTests: Array<{ name: string; run: () => Promise<void> }> = [];

const test = (name: string, run: () => void): void => {
  try {
    run();
    passed += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`);
  }
};

const testAsync = (name: string, run: () => Promise<void>): void => {
  asyncTests.push({ name, run });
};

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const expectThrow = (run: () => void, text: string): void => {
  let message = "";
  try {
    run();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  assert(message.includes(text), `Expected error containing ${JSON.stringify(text)}, got ${JSON.stringify(message)}`);
};

const expectReject = async (run: () => Promise<object>, text: string): Promise<void> => {
  let message = "";
  try {
    await run();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  assert(message.includes(text), `Expected rejection containing ${JSON.stringify(text)}, got ${JSON.stringify(message)}`);
};

const writeJson = (filePath: string, value: object): void => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const baseMap = (): RedirectMap => ({
  version: "1.0.0",
  origin: "https://example.com",
  route_patterns: [],
  entries: [
    { source: "/", disposition: "live-route" },
    { source: "/old", disposition: "redirect", target: "/new" },
    { source: "/legacy.pdf", disposition: "external", target: "https://archive.example.com/legacy.pdf" },
    { source: "/retired", disposition: "excluded", confirmed: true, reason: "Intentionally removed" },
  ],
});

const inventoryEntry = (origin: string, source: string): object => ({
  original_url: `${origin}${source}`,
  source,
  normalized_path: source,
  status: 200,
  final_status: 200,
  final_canonical_url: `${origin}${source}`,
});

const inventoryForMap = (map: RedirectMap): object => ({
  version: "1.0.0",
  origin: map.origin,
  crawl_timestamp: "2026-01-01T00-10-00Z",
  entries: map.entries.map((entry) => inventoryEntry(map.origin, entry.source)),
});

interface Fixture {
  root: string;
  inputs: VerifyInputs;
  approved: RedirectMap;
}

const createFixture = (): Fixture => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-continuity-"));
  const approved = baseMap();
  const inventory = inventoryForMap(approved);
  const inventoryPath = path.join(root, "inventory.json");
  const approvedMapPath = path.join(root, "approved.json");
  const publicRedirectsPath = path.join(root, "public", "_redirects");
  const distRoot = path.join(root, "dist");
  const wranglerConfigPath = path.join(root, "wrangler.jsonc");
  writeJson(inventoryPath, inventory);
  writeJson(approvedMapPath, approved);
  fs.mkdirSync(path.join(distRoot, "new"), { recursive: true });
  fs.writeFileSync(path.join(distRoot, "index.html"), "home", "utf8");
  fs.writeFileSync(path.join(distRoot, "new", "index.html"), "new", "utf8");
  const rendered = renderRedirects(approved);
  fs.mkdirSync(path.dirname(publicRedirectsPath), { recursive: true });
  fs.writeFileSync(publicRedirectsPath, rendered.content, "utf8");
  fs.writeFileSync(path.join(distRoot, "_redirects"), rendered.content, "utf8");
  writeJson(wranglerConfigPath, { name: "fixture", compatibility_date: "2026-01-01", assets: { directory: "dist", not_found_handling: "404-page" } });
  return { root, inputs: { inventoryPath, approvedMapPath, publicRedirectsPath, distRoot, wranglerConfigPath }, approved };
};

const cleanup = (fixture: Fixture): void => fs.rmSync(fixture.root, { recursive: true, force: true });

test("passing map classifies every 200 and lists exclusions", () => {
  const fixture = createFixture();
  const report = verifyRedirectContinuity(fixture.inputs);
  assert(report.verdict === "PASS", report.errors.join("; "));
  assert(report.excluded_200.includes("/retired"), "excluded URL should remain visible");
  cleanup(fixture);
});

test("coverage report requires coverage_basis and reports census scope", () => {
  const fixture = createFixture();
  const report = verifyRedirectContinuity(fixture.inputs);
  validateCoverageReport(report);
  assert(report.coverage_basis.scope === "census", "coverage basis should declare census scope");
  const missing = JSON.parse(JSON.stringify(report)) as Record<string, unknown>;
  delete missing.coverage_basis;
  expectThrow(() => validateCoverageReport(missing), "Coverage report schema validation failed");
  cleanup(fixture);
});

test("unclassified crawled 200 fails", () => {
  const fixture = createFixture();
  const inventory = JSON.parse(fs.readFileSync(fixture.inputs.inventoryPath, "utf8")) as { entries: object[] };
  inventory.entries.push(inventoryEntry(fixture.approved.origin, "/missing"));
  writeJson(fixture.inputs.inventoryPath, inventory);
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("unclassified")), "expected unclassified error");
  cleanup(fixture);
});

test("missing and stale dist redirects fail", () => {
  const fixture = createFixture();
  const distRedirects = path.join(fixture.inputs.distRoot, "_redirects");
  fs.rmSync(distRedirects);
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("dist/_redirects is missing")), "expected missing dist error");
  fs.writeFileSync(distRedirects, "/wrong /new 301\n", "utf8");
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("not byte-equal")), "expected stale dist error");
  cleanup(fixture);
});

test("nonterminal redirect targets and absent live routes fail", () => {
  const fixture = createFixture();
  fs.rmSync(path.join(fixture.inputs.distRoot, "new", "index.html"));
  fs.rmSync(path.join(fixture.inputs.distRoot, "index.html"));
  const errors = verifyRedirectContinuity(fixture.inputs).errors;
  assert(errors.some((error) => error.includes("Redirect target is not terminal in rebuilt dist")), "expected nonterminal target error");
  assert(errors.some((error) => error.includes("Live-route source is not present in rebuilt dist")), "expected missing live-route error");
  cleanup(fixture);
});

test("missing required target fails schema validation", () => {
  const fixture = createFixture();
  const invalid = baseMap() as RedirectMap;
  delete invalid.entries[1].target;
  writeJson(fixture.inputs.approvedMapPath, invalid);
  expectThrow(() => verifyRedirectContinuity(fixture.inputs), "Schema validation failed");
  cleanup(fixture);
});

test("unresolved or unconfirmed exclusions never freeze", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-freeze-"));
  const approvedPath = path.join(root, "approved.json");
  const unresolved = baseMap();
  unresolved.entries.push({ source: "/undecided", disposition: "unresolved" });
  expectThrow(() => freezeRedirectMap(unresolved, approvedPath), "Redirect map still has unresolved URLs");
  assert(!fs.existsSync(approvedPath), "unresolved proposal must not write an approved map");
  const unconfirmed = baseMap();
  unconfirmed.entries[3] = { source: "/retired", disposition: "excluded" };
  expectThrow(() => freezeRedirectMap(unconfirmed, approvedPath), "Schema validation failed");
  assert(!fs.existsSync(approvedPath), "unconfirmed exclusion must not write an approved map");
  fs.rmSync(root, { recursive: true, force: true });
});

test("freeze decision evidence itemizes exclusions and unresolved sources", () => {
  const complete = buildReviewDecisionList(baseMap());
  assert(complete.unresolved.length === 0, "complete map should have no unresolved sources");
  assert(complete.excluded.length === 1, "expected one excluded decision");
  assert(complete.excluded[0].source === "/retired", "expected excluded source");
  assert(complete.excluded[0].reason === "Intentionally removed", "expected exclusion reason");
  assert(complete.excluded[0].confirmed === true, "expected exclusion confirmation");
  const incomplete = baseMap();
  incomplete.entries.push({ source: "/undecided", disposition: "unresolved" });
  const pending = buildReviewDecisionList(incomplete);
  assert(pending.unresolved[0] === "/undecided", "expected unresolved source evidence");
});

test("external HTTPS target passes without a local terminal", () => {
  const fixture = createFixture();
  assert(verifyRedirectContinuity(fixture.inputs).verdict === "PASS", "external target should pass");
  cleanup(fixture);
});

test("duplicate normalized map sources are rejected", () => {
  const map = baseMap();
  map.entries.push({ source: "https://example.com/old", disposition: "redirect", target: "/new" });
  expectThrow(() => renderRedirects(map), "Duplicate normalized redirect source");
});

test("chains and loops fail independently", () => {
  const fixture = createFixture();
  fixture.approved.entries = [
    { source: "/", disposition: "live-route" },
    { source: "/a", disposition: "redirect", target: "/b" },
    { source: "/b", disposition: "redirect", target: "/new" },
  ];
  writeJson(fixture.inputs.inventoryPath, inventoryForMap(fixture.approved));
  writeJson(fixture.inputs.approvedMapPath, fixture.approved);
  const chainRules = renderRedirects(fixture.approved).content;
  fs.writeFileSync(fixture.inputs.publicRedirectsPath, chainRules, "utf8");
  fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), chainRules, "utf8");
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("chain")), "expected chain error");
  fixture.approved.entries[2].target = "/a";
  writeJson(fixture.inputs.approvedMapPath, fixture.approved);
  const loopRules = renderRedirects(fixture.approved).content;
  fs.writeFileSync(fixture.inputs.publicRedirectsPath, loopRules, "utf8");
  fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), loopRules, "utf8");
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("loop")), "expected loop error");
  cleanup(fixture);
});

test("non-301 rules and slash omissions fail", () => {
  const fixture = createFixture();
  const content = fs.readFileSync(fixture.inputs.publicRedirectsPath, "utf8")
    .replace("/old/ /new 301\n", "")
    .replace("/old /new 301", "/old /new 302");
  fs.writeFileSync(fixture.inputs.publicRedirectsPath, content, "utf8");
  fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), content, "utf8");
  const errors = verifyRedirectContinuity(fixture.inputs).errors;
  assert(errors.some((error) => error.includes("not 301")), "expected status error");
  assert(errors.some((error) => error.includes("Missing emitted rule for /old/")), "expected slash error");
  cleanup(fixture);
});

test("rules outside the approved map fail", () => {
  const fixture = createFixture();
  const content = `${fs.readFileSync(fixture.inputs.publicRedirectsPath, "utf8")}/orphan /new 301\n`;
  fs.writeFileSync(fixture.inputs.publicRedirectsPath, content, "utf8");
  fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), content, "utf8");
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("Unexpected emitted rule source: /orphan")), "expected unexpected source error");
  cleanup(fixture);
});

test("noncanonical emitted sources fail closed while canonical paths pass", () => {
  for (const invalidSource of ["old", "https://other.example/old", "/old?campaign=spring"]) {
    const fixture = createFixture();
    const content = fs.readFileSync(fixture.inputs.publicRedirectsPath, "utf8")
      .replace("/old /new 301", `${invalidSource} /new 301`);
    fs.writeFileSync(fixture.inputs.publicRedirectsPath, content, "utf8");
    fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), content, "utf8");
    const report = verifyRedirectContinuity(fixture.inputs);
    assert(report.verdict === "FAIL", `${invalidSource} source syntax must not pass verification`);
    assert(report.errors.some((error) => error.includes("not canonical path-only syntax")), `expected canonical source error for ${invalidSource}`);
    cleanup(fixture);
  }
  const fixture = createFixture();
  assert(verifyRedirectContinuity(fixture.inputs).verdict === "PASS", "canonical /old source should pass verification");
  cleanup(fixture);
});

test("file-like sources emit no slash variant", () => {
  const rendered = renderRedirects(baseMap());
  assert(rendered.attribution["/legacy.pdf"].length === 1, "file-like source should have one rule");
});

test("dynamic Astro routes remain explicit proposal patterns", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-proposal-"));
  const pagesRoot = path.join(root, "src", "pages");
  fs.mkdirSync(pagesRoot, { recursive: true });
  fs.writeFileSync(path.join(pagesRoot, "[slug].astro"), "---\n---", "utf8");
  const inventoryMap: RedirectMap = { version: "1.0.0", origin: "https://example.com", route_patterns: [], entries: [{ source: "/known", disposition: "unresolved" }] };
  writeJson(path.join(root, "inventory.json"), inventoryForMap(inventoryMap));
  fs.writeFileSync(path.join(root, "decisions.yaml"), "version: 1.0.0\ndecisions: []\n", "utf8");
  const decisionsPath = path.join(root, "mapping-decisions.json");
  materializeMappingDecisions(path.join(root, "decisions.yaml"), decisionsPath);
  const proposal = buildProposedMap({ inventoryPath: path.join(root, "inventory.json"), decisionsPath, pagesRoot });
  assert(proposal.route_patterns.includes("/[slug]"), "dynamic pattern should be recorded");
  assert(proposal.entries[0].disposition === "unresolved", "dynamic pattern must not imply a concrete live route");
  fs.rmSync(root, { recursive: true, force: true });
});

test("mapping decisions are materialized once and proposal consumes canonical JSON", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-decisions-"));
  const pagesRoot = path.join(root, "src", "pages");
  fs.mkdirSync(pagesRoot, { recursive: true });
  fs.writeFileSync(path.join(pagesRoot, "index.astro"), "---\n---", "utf8");
  const inventoryMap: RedirectMap = { version: "1.0.0", origin: "https://example.com", route_patterns: [], entries: [{ source: "/old", disposition: "unresolved" }] };
  const inventoryPath = path.join(root, "inventory.json");
  const authoringPath = path.join(root, "mapping-decisions.yaml");
  const canonicalPath = path.join(root, "mapping-decisions.json");
  writeJson(inventoryPath, inventoryForMap(inventoryMap));
  fs.writeFileSync(authoringPath, "version: 1.0.0\ndecisions:\n  - source: old?campaign=spring\n    disposition: unresolved\n", "utf8");
  const canonical = materializeMappingDecisions(authoringPath, canonicalPath);
  assert(fs.existsSync(canonicalPath), "canonical mapping-decisions.json should be durable");
  assert(canonical.decisions[0].source === "/old", "canonical decisions should normalize sources to path-only");
  const proposal = buildProposedMap({ inventoryPath, decisionsPath: canonicalPath, pagesRoot });
  assert(proposal.entries[0].disposition === "unresolved", "proposal should consume canonical unresolved decision");
  expectThrow(() => buildProposedMap({ inventoryPath, decisionsPath: authoringPath, pagesRoot }), "canonical JSON artifact");
  fs.rmSync(root, { recursive: true, force: true });
});

test("rule budget accepts 2000 and rejects post-expansion 2001+", () => {
  const map = baseMap();
  map.entries = Array.from({ length: 1_000 }, (_, index) => ({ source: `/old-${index}`, disposition: "redirect" as const, target: "/new" }));
  assert(renderRedirects(map).lineCount === 2_000, "expected 2000 expanded lines");
  map.entries.push({ source: "/old-overflow", disposition: "redirect", target: "/new" });
  expectThrow(() => renderRedirects(map), "Redirect rule budget exceeded");
});

test("custom Worker routing covered paths fails closed", () => {
  const fixture = createFixture();
  writeJson(fixture.inputs.wranglerConfigPath as string, { main: "src/index.ts", assets: { directory: "dist", run_worker_first: true } });
  const errors = verifyRedirectContinuity(fixture.inputs).errors;
  assert(errors.some((error) => error.includes("Custom Worker entrypoint")), "expected custom worker error");
  assert(errors.some((error) => error.includes("run_worker_first")), "expected worker-first error");
  cleanup(fixture);
});

test("origin mismatch and missing declared Wrangler config fail closed", () => {
  const fixture = createFixture();
  const inventory = JSON.parse(fs.readFileSync(fixture.inputs.inventoryPath, "utf8")) as { origin: string };
  inventory.origin = "https://other.example";
  writeJson(fixture.inputs.inventoryPath, inventory);
  fs.rmSync(fixture.inputs.wranglerConfigPath as string);
  const errors = verifyRedirectContinuity(fixture.inputs).errors;
  assert(errors.some((error) => error.includes("origins do not match")), "expected origin mismatch error");
  assert(errors.some((error) => error.includes("Declared Wrangler config is missing")), "expected missing Wrangler config error");
  cleanup(fixture);
});

const writeRun = (runDir: string, csv: string | Buffer, site = SD_CONTROLLED_ORIGIN, overrides: { runId?: string; crawlEnd?: string } = {}): void => {
  const rawRoot = path.join(runDir, "raw");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(runDir, "manifest.json"), {
    run_id: overrides.runId ?? path.basename(runDir),
    site,
    crawl_end: overrides.crawlEnd ?? "2026-10-13T00-10-00Z",
    status: "complete",
    config_profile: "technical-audit-v1",
    config_sha256: APPROVED_PROFILES["technical-audit-v1"].toUpperCase(),
    files: [{ name: "internal_all.csv" }],
  });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), csv);
};

const writeCrawl = (root: string, csv: string | Buffer, site = SD_CONTROLLED_ORIGIN): void => {
  writeRun(path.join(root, "crawls", "2026-10-13"), csv, site);
};

const bindingFor = (runDir: string, site = SD_CONTROLLED_ORIGIN) => ({
  runId: path.basename(runDir),
  targetUrl: site,
  configProfile: "technical-audit-v1",
  approvedProfiles: APPROVED_PROFILES,
});

type InventoryReport = Awaited<ReturnType<typeof createRedirectInventory>>;

const runDirOf = (root: string, runId = "2026-10-13"): string => path.join(root, "crawls", runId);

const runInventory = async (root: string): Promise<InventoryReport> =>
  createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, "out", "inventory.json"), schemaPath: inventorySchema, runId: "2026-10-13" }, {
    runCrawl: async () => { throw new Error("run-id reads must not crawl"); },
    resolveRunDir: (runId) => runDirOf(root, runId),
  });

const failureMessage = async (root: string): Promise<string> =>
  runInventory(root).then(
    () => "",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

const quoteField = (value: string): string => `"${value.replace(/"/g, '""')}"`;

const synthRows = (csvText: string, rows: Array<Record<string, string>>): string => {
  const header = parseCsv(csvText)[0];
  const rendered = rows.map((row) => header.map((name) => quoteField(row[name] ?? "")).join(","));
  return `${csvText}${csvText.endsWith("\n") ? "" : "\n"}${rendered.join("\n")}\n`;
};

const MINIMAL_HEADER = "Address,Content Type,Status Code,Canonical Link Element 1";
const minimalCsv = (rows: string[]): string => `${MINIMAL_HEADER}\n${rows.join("\n")}\n`;
const minimalRow = (address: string, contentType: string, canonical = ""): string =>
  [address, contentType, "200", canonical].map(quoteField).join(",");

test("CSV parser preserves quoted commas and escaped quotes", () => {
  const rows = parseCsv('Address,Title\r\n"https://example.com/a,b","A ""quoted"" title"\r\n');
  assert(rows[1][0] === "https://example.com/a,b", "quoted comma should remain in one field");
  assert(rows[1][1] === 'A "quoted" title', "escaped quote should be decoded");
});

test("SEO Spider inventory requires manifest, raw export and keeps only 200", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(crawlRoot, "manifest.json"), { run_id: "2026-01-01", site: "https://example.com", crawl_end: "2026-01-01T00-10-00Z", status: "complete", config_profile: "technical-audit-v1", config_sha256: APPROVED_PROFILES["technical-audit-v1"], files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://example.com/,text/html,200,https://example.com/\nhttps://example.com/missing,text/html,404,\n", "utf8");
  const inventory = buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com"));
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/", "inventory should contain only crawled 200 URL");
  assert(inventory.crawl_timestamp === "2026-01-01T00-10-00Z", "inventory should retain crawl timestamp");
  assert(inventory.entries[0].original_url === "https://example.com/", "inventory should retain original URL");
  assert(inventory.entries[0].normalized_path === "/", "inventory should retain normalized path");
  assert(inventory.entries[0].final_status === 200, "inventory should retain final status");
  assert(inventory.entries[0].final_canonical_url === "https://example.com/", "inventory should retain final canonical URL");
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://other.example/,text/html,200,\n", "utf8");
  expectThrow(() => buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com")), "outside the manifest origin");
  fs.rmSync(path.join(crawlRoot, "manifest.json"));
  expectThrow(() => buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com")), "Crawl manifest is missing");
  fs.rmSync(root, { recursive: true, force: true });
});

test("query-bearing crawl URLs retain provenance and emit path-only rules", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-query-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  const exportPath = path.join(rawRoot, "internal_all.csv");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(crawlRoot, "manifest.json"), { run_id: "2026-01-01", site: "https://example.com", crawl_end: "2026-01-01T00-10-00Z", status: "complete", config_profile: "technical-audit-v1", config_sha256: APPROVED_PROFILES["technical-audit-v1"], files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(exportPath, "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://example.com/old?campaign=spring,text/html,200,https://example.com/old?campaign=spring\n", "utf8");
  const inventory = buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com"));
  assert(inventory.entries[0].original_url === "https://example.com/old?campaign=spring", "inventory should retain the full original URL");
  assert(inventory.entries[0].source === "/old", "inventory source should omit the query string");
  assert(inventory.entries[0].normalized_path === "/old", "normalized path should omit the query string");
  const rendered = renderRedirects({
    version: "1.0.0",
    origin: inventory.origin,
    route_patterns: [],
    entries: [{ source: inventory.entries[0].source, disposition: "redirect", target: "/new?from=legacy" }],
  });
  assert(rendered.content === "/old /new?from=legacy 301\n/old/ /new?from=legacy 301\n", "emitter should use path-only sources while preserving target queries");
  fs.writeFileSync(exportPath, "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://example.com/old?campaign=spring,text/html,200,\nhttps://example.com/old?campaign=summer,text/html,200,\n", "utf8");
  expectThrow(() => buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com")), "distinct query variants");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("redirect inventory invokes the old-origin crawl with the approved profile and binds the returned run", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-run-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const outputPath = path.join(root, "output", "inventory.json");
  writeRun(crawlRoot, "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://legacy.example.com/,text/html,200,\n", "https://legacy.example.com");
  const invoked: string[] = [];
  const report = await createRedirectInventory({ targetUrl: "https://legacy.example.com", outputPath, schemaPath: inventorySchema }, {
    runCrawl: async (targetUrl, profile) => { invoked.push(`${targetUrl} ${profile}`); return { runId: "2026-01-01", crawlPath: "seo/legacy-example-com/crawls/2026-01-01" }; },
    resolveRunDir: (runId) => runDirOf(root, runId),
  });
  assert(invoked.join() === "https://legacy.example.com technical-audit-v1", "inventory should run the crawl with the approved default profile");
  assert(report.inventory.origin === "https://legacy.example.com", "inventory should project the crawled old origin");
  assert(report.inventory.crawl_timestamp === "2026-10-13T00-10-00Z", "inventory should read the run the crawl returned");
  assert(fs.existsSync(outputPath), "inventory should be written after a successful crawl");
  assert(path.basename(resolveCrawlSiteRoot("https://legacy.example.com")) === "legacy-example-com", "crawl root should use the integration's URL slug");
  assert(path.basename(resolveCrawlSiteRoot("https://legacy.example.com")) !== "new-project", "project slug must not select the crawl root");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("redirect inventory fails loudly when the old-origin crawl fails", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-crawl-fail-"));
  const outputPath = path.join(root, "inventory.json");
  await expectReject(
    () => createRedirectInventory({ targetUrl: "https://unreachable.example", outputPath, schemaPath: inventorySchema }, {
      runCrawl: async () => { throw new Error("Remote crawl failed for https://unreachable.example"); },
      resolveRunDir: (runId) => runDirOf(root, runId),
    }),
    "Remote crawl failed",
  );
  assert(!fs.existsSync(outputPath), "failed crawl must not produce an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("redirect inventory fails closed when the bound run is missing artifacts", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-artifact-fail-"));
  const outputPath = path.join(root, "inventory.json");
  await expectReject(
    () => createRedirectInventory({ targetUrl: "https://legacy.example.com", outputPath, schemaPath: inventorySchema }, {
      runCrawl: async () => ({ runId: "missing-run", crawlPath: "seo/legacy-example-com/crawls/missing-run" }),
      resolveRunDir: (runId) => runDirOf(root, runId),
    }),
    "missing-run",
  );
  assert(!fs.existsSync(outputPath), "incomplete crawl artifacts must not produce an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("recorded real crawl projects six HTML entries with balanced summary", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-recording-"));
  const csvBytes = fs.readFileSync(SD_CONTROLLED_CSV);
  writeCrawl(root, csvBytes);
  const report = await runInventory(root);
  const { inventory, summary } = report;
  assert(inventory.origin === SD_CONTROLLED_ORIGIN, `origin should match the recorded crawl, got ${inventory.origin}`);
  assert(inventory.entries.length === 6, `recorded crawl should yield six HTML entries, got ${inventory.entries.length}`);
  const cafe = inventory.entries.find((entry) => entry.normalized_path === "/caf%C3%A9");
  assert(cafe !== undefined, "serialized /caf%C3%A9 path should be present");
  assert(cafe.original_url === `${SD_CONTROLLED_ORIGIN}/caf%C3%A9`, `original_url should be URI-serialized, got ${cafe.original_url}`);
  assert(cafe.final_canonical_url === `${SD_CONTROLLED_ORIGIN}/caf%C3%A9`, `canonical should be URI-serialized, got ${cafe.final_canonical_url}`);
  const query = inventory.entries.find((entry) => entry.normalized_path === "/about");
  assert(query !== undefined && query.original_url === `${SD_CONTROLLED_ORIGIN}/about?x=1&y=two`, "query URL should keep its query in original_url");
  assert(summary.raw_rows === 6 && summary.emitted_entries === 6 && summary.coalesced_rows === 0, "recorded crawl summary counts should match six emitted entries");
  const excludedTotal =
    Object.values(summary.excluded.status).reduce((sum, count) => sum + count, 0) +
    Object.values(summary.excluded["media-type"]).reduce((sum, count) => sum + count, 0) +
    summary.excluded.hashbang;
  assert(summary.raw_rows === excludedTotal + summary.coalesced_rows + summary.emitted_entries, "summary counts should balance");
  assert(summary.hashbang_urls.length === 0, "recorded crawl has no hashbang rows");
  const outputPath = path.join(root, "out", "inventory.json");
  assert(fs.existsSync(outputPath), "inventory file should be written");
  const written = JSON.parse(fs.readFileSync(outputPath, "utf8")) as { entries: { normalized_path: string }[] };
  assert(written.entries.length === 6, "written inventory should carry the six entries");
  fs.writeFileSync(path.join(root, "decisions.yaml"), "version: 1.0.0\ndecisions: []\n", "utf8");
  const decisionsPath = path.join(root, "decisions.json");
  materializeMappingDecisions(path.join(root, "decisions.yaml"), decisionsPath);
  const pagesRoot = path.join(root, "src", "pages");
  fs.mkdirSync(pagesRoot, { recursive: true });
  const proposal = buildProposedMap({ inventoryPath: outputPath, decisionsPath, pagesRoot });
  assert(proposal.entries.length === 6, "proposal reader should accept the written inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("eligible projection excludes asset media types and keeps PDF rows", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-media-"));
  const csv = synthRows(fs.readFileSync(SD_CONTROLLED_CSV, "utf8"), [
    { Address: `${SD_CONTROLLED_ORIGIN}/assets/style.css?v=1`, "Content Type": "text/css", "Status Code": "200" },
    { Address: `${SD_CONTROLLED_ORIGIN}/assets/style.css?v=2`, "Content Type": "text/css", "Status Code": "200" },
    { Address: `${SD_CONTROLLED_ORIGIN}/font.woff2`, "Content Type": "", "Status Code": "200" },
    { Address: `${SD_CONTROLLED_ORIGIN}/guide.pdf`, "Content Type": "application/pdf", "Status Code": "200" },
    { Address: `${SD_CONTROLLED_ORIGIN}/gone`, "Content Type": "text/html", "Status Code": "404" },
  ]);
  writeCrawl(root, csv);
  const { inventory, summary } = await runInventory(root);
  assert(inventory.entries.length === 7, `asset rows must not collide or enter; expected 7 entries, got ${inventory.entries.length}`);
  assert(inventory.entries.some((entry) => entry.normalized_path === "/guide.pdf"), "PDF row should be kept");
  assert(summary.raw_rows === 11, "synthetic rows should count in raw_rows");
  assert(summary.emitted_entries === 7, "emitted count should reflect eligible rows only");
  assert(summary.excluded["media-type"]["text/css"] === 2, "both css variants count under text/css");
  assert(summary.excluded["media-type"][""] === 1, "blank media type counts under the blank group");
  assert(summary.excluded.status["404"] === 1, "non-200 row counts under status");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("missing Content Type column fails naming file and headings", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-columns-"));
  writeCrawl(root, minimalCsv([minimalRow(`${SD_CONTROLLED_ORIGIN}/`, "text/html")]).replace(",Content Type", "").replace('"text/html",', ""));
  const message = await failureMessage(root);
  assert(message.includes("internal_all.csv"), `failure should name the file, got ${JSON.stringify(message)}`);
  assert(message.includes("Status Code"), `failure should list headings, got ${JSON.stringify(message)}`);
  assert(!fs.existsSync(path.join(root, "out", "inventory.json")), "failed projection must not write an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("anchor rows coalesce to the fragment-free path and blank canonical falls back fragment-free", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-anchor-"));
  writeCrawl(root, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page#top`, "text/html"),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page`, "text/html"),
  ]));
  const { inventory, summary } = await runInventory(root);
  assert(inventory.entries.length === 1, `anchor sibling should coalesce, got ${inventory.entries.length}`);
  assert(inventory.entries[0].normalized_path === "/page", "coalesced path should be fragment-free");
  assert(inventory.entries[0].original_url === `${SD_CONTROLLED_ORIGIN}/page`, "fragment-free row should supply original_url");
  assert(inventory.entries[0].final_canonical_url === `${SD_CONTROLLED_ORIGIN}/page`, "blank canonical should fall back fragment-free");
  assert(summary.coalesced_rows === 1 && summary.emitted_entries === 1 && summary.raw_rows === 2, "coalesced row should count");
  const alone = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-anchor-alone-"));
  writeCrawl(alone, minimalCsv([minimalRow(`${SD_CONTROLLED_ORIGIN}/page#top`, "text/html")]));
  const lone = await runInventory(alone);
  assert(lone.inventory.entries.length === 1 && lone.inventory.entries[0].normalized_path === "/page", "anchor-only row should yield its fragment-free path");
  assert(lone.inventory.entries[0].original_url === `${SD_CONTROLLED_ORIGIN}/page#top`, "anchor row keeps the crawled URL as original_url");
  assert(lone.inventory.entries[0].final_canonical_url === `${SD_CONTROLLED_ORIGIN}/page`, "blank canonical should resolve fragment-free");
  fs.rmSync(root, { recursive: true, force: true });
  fs.rmSync(alone, { recursive: true, force: true });
});

testAsync("anchor rows with disagreeing canonicals fail listing every original URL", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-canonical-"));
  writeCrawl(root, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page#top`, "text/html", `${SD_CONTROLLED_ORIGIN}/other`),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page`, "text/html", `${SD_CONTROLLED_ORIGIN}/page`),
  ]));
  const message = await failureMessage(root);
  assert(message.includes(`${SD_CONTROLLED_ORIGIN}/page#top`) && message.includes(`"${SD_CONTROLLED_ORIGIN}/page"`), `failure should name the path and both raw URLs, got ${JSON.stringify(message)}`);
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("hashbang rows are excluded and listed while the bare path stays", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-hashbang-"));
  writeCrawl(root, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/store`, "text/html"),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/store#!/~/cart`, "text/html"),
  ]));
  const { inventory, summary } = await runInventory(root);
  assert(inventory.entries.length === 1 && inventory.entries[0].normalized_path === "/store", "bare /store path should survive hashbang exclusion");
  assert(summary.excluded.hashbang === 1, "hashbang row counts under hashbang");
  assert(summary.hashbang_urls.join(",") === `${SD_CONTROLLED_ORIGIN}/store#!/~/cart`, "hashbang URL should be listed raw");
  assert(summary.emitted_entries === 1 && summary.raw_rows === 2, "counts should balance across the hashbang exclusion");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("distinct HTML and PDF query variants on one path fail naming path and URLs", async () => {
  const html = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-html-variants-"));
  writeCrawl(html, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page?a=1`, "text/html"),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page?a=2`, "text/html"),
  ]));
  const htmlMessage = await failureMessage(html);
  assert(htmlMessage.includes("/page") && htmlMessage.includes("?a=1") && htmlMessage.includes("?a=2"), `HTML variants failure should name path and URLs, got ${JSON.stringify(htmlMessage)}`);
  const pdf = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-pdf-variants-"));
  writeCrawl(pdf, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/doc.pdf?v=1`, "application/pdf"),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/doc.pdf?v=2`, "application/pdf"),
  ]));
  const pdfMessage = await failureMessage(pdf);
  assert(pdfMessage.includes("/doc.pdf") && pdfMessage.includes("?v=1") && pdfMessage.includes("?v=2"), `PDF variants failure should name path and URLs, got ${JSON.stringify(pdfMessage)}`);
  fs.rmSync(html, { recursive: true, force: true });
  fs.rmSync(pdf, { recursive: true, force: true });
});

test("coverage basis names eligible crawled HTML and PDF server paths", () => {
  const fixture = createFixture();
  const report = verifyRedirectContinuity(fixture.inputs);
  assert(report.coverage_basis.surface.includes("eligible crawled HTML and PDF server paths"), `surface should name eligible crawled HTML and PDF server paths, got ${report.coverage_basis.surface}`);
  cleanup(fixture);
});

test("CLI prints the classification summary", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-cli-"));
  writeCrawl(root, fs.readFileSync(SD_CONTROLLED_CSV));
  const outputPath = path.join(root, "out", "inventory.json");
  const run = spawnSync(process.execPath, [INVENTORY_SCRIPT, "--target-url", SD_CONTROLLED_ORIGIN, "--run-id", "2026-10-13", "--crawl-root", path.join(root, "crawls", "2026-10-13"), "--output", outputPath], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `CLI should exit 0, got status ${String(run.status)} stderr ${run.stderr}`);
  const line = JSON.parse(run.stdout.trim()) as { outputPath: string; summary: { raw_rows: number; emitted_entries: number; hashbang_urls: string[] } };
  assert(line.outputPath === outputPath, "CLI line should report the output path");
  assert(line.summary.raw_rows === 6 && line.summary.emitted_entries === 6, "CLI summary should classify the recorded rows");
  fs.rmSync(root, { recursive: true, force: true });
});

// --- run-binding criterion tests -------------------------------------------

const minimalCsvFor = (origin: string): string =>
  `Address,Content Type,Status Code,Canonical Link Element 1\n${origin},text/html,200,\n${origin}gone,text/html,404,\n`;

const writeStubBin = (root: string): string => {
  const binDir = path.join(root, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  const sshStub = path.join(binDir, "ssh");
  fs.writeFileSync(
    sshStub,
    "#!/bin/sh\n" +
      `echo "$@" >> "$RUN_BINDING_SSH_LOG"\n` +
      "echo 'remote stdout progress: crawl 12%'\n" +
      "echo 'remote stderr progress: crawl 12%' >&2\n",
    { encoding: "utf8", mode: 0o755 },
  );
  const scpStub = path.join(binDir, "scp");
  fs.writeFileSync(
    scpStub,
    "#!/bin/sh\n" +
      "localp=\"\"; remotep=\"\"\n" +
      "while [ $# -gt 0 ]; do\n" +
      "  case \"$1\" in\n" +
      "    -i|-o) shift 2 ;;\n" +
      "    -r) shift ;;\n" +
      "    *) if [ -z \"$localp\" ]; then localp=\"$1\"; else remotep=\"$1\"; fi; shift ;;\n" +
      "  esac\n" +
      "done\n" +
      "case \"$remotep\" in\n" +
      "  *:*/profile) exit 0 ;;\n" +
      "  *:*) remote=\"${remotep##*:}\"; localdir=\"$localp\" ;;\n" +
      "  *) remote=\"$localp\"; localdir=\"$remotep\" ;;\n" +
      "esac\n" +
      "mkdir -p \"$localdir\"\n" +
      "case \"$remote\" in\n" +
      "  */crawl) mkdir -p \"$localdir/crawl\" && cp \"$RUN_BINDING_CSV\" \"$localdir/crawl/internal_all.csv\" ;;\n" +
      "  */provenance.json) rid=$(echo \"$remote\" | sed 's|.*/\\([^/]*\\)/provenance.json|\\1|'); printf '{\"run_id\":\"%s\",\"site\":\"%s\",\"crawl_start\":\"2026-10-19T00-00-00Z\",\"crawl_end\":\"%s\",\"sf_version\":\"24.3\",\"config_profile\":\"technical-audit-v1\",\"config_sha256\":\"%s\",\"export_tier\":\"full\",\"auth_config\":null}' \"$rid\" \"$RUN_BINDING_SITE\" \"$RUN_BINDING_CRAWL_END\" \"$RUN_BINDING_SHA\" > \"$localdir/provenance.json\" ;;\n" +
      "  *) exit 9 ;;\n" +
      "esac\n",
    { encoding: "utf8", mode: 0o755 },
  );
  return binDir;
};

testAsync("pull result binds the inventory to its own run while remote progress stays off stdout", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-binding-"));
  const binDir = writeStubBin(root);
  const siteRoot = resolveCrawlSiteRoot(TEST_ORIGIN);
  const sshLog = path.join(root, "ssh-args.log");
  const crawlCsv = path.join(root, "internal_all.csv");
  fs.writeFileSync(crawlCsv, minimalCsvFor(TEST_ORIGIN), "utf8");
  fs.rmSync(siteRoot, { recursive: true, force: true });
  const pullEnv = {
    ...process.env,
    PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ""}`,
    SEO_SPIDER_SSH_HOST: "seo-vps",
    SEO_SPIDER_SSH_USER: "crawlbot",
    SEO_SPIDER_SSH_KEY_PATH: path.join(root, "id_test"),
    RUN_BINDING_SSH_LOG: sshLog,
    RUN_BINDING_CSV: crawlCsv,
    RUN_BINDING_SITE: TEST_ORIGIN,
    RUN_BINDING_CRAWL_END: "2026-10-19T00-05-00Z",
    RUN_BINDING_SHA: APPROVED_PROFILES["technical-audit-v1"].toUpperCase(),
  };
  const pull = spawnSync(process.execPath, ["run", "integration", "seo-spider", "pull", "--url", TEST_ORIGIN, "--config", "technical-audit-v1"], { encoding: "utf8", env: pullEnv, timeout: 120_000 });
  try {
    assert(pull.status === 0, `pull should exit 0, got ${String(pull.status)} stderr ${pull.stderr}`);
    assert(pull.stderr.includes("remote stdout progress") && pull.stderr.includes("remote stderr progress"), `remote progress on both remote streams should reach the parent stderr, got ${JSON.stringify(pull.stderr)}`);
    const result = JSON.parse(pull.stdout) as { crawl?: { runId?: string; path?: string } };
    const crawl = result.crawl;
    assert(typeof crawl?.runId === "string" && crawl.runId.length > 0, `pull stdout should parse as one result with crawl.runId, got ${pull.stdout}`);
    assert(crawl.path === `seo/run-binding-ref-test/crawls/${crawl.runId}`, `crawl.path should name the bound run, got ${crawl.path}`);
    const decoded = fs.readFileSync(sshLog, "utf8").trim().split("\n").map((line) => {
      const encoded = line.match(/-EncodedCommand\s+(\S+)/);
      return encoded ? Buffer.from(encoded[1], "base64").toString("utf16le") : line;
    });
    const crawlCommands = decoded.filter((line) => line.includes("--config") && line.includes("technical-audit-v1.seospiderconfig"));
    assert(crawlCommands.length === 1, `one remote crawl should run under technical-audit-v1 so far, got ${JSON.stringify(crawlCommands)}`);
    const boundRunId = crawl.runId;
    const boundCrawlPath = crawl.path!;
    const boundManifest = JSON.parse(fs.readFileSync(path.join(siteRoot, "crawls", boundRunId, "manifest.json"), "utf8")) as { crawl_end: string; run_id: string };
    assert(boundManifest.run_id === boundRunId && boundManifest.crawl_end === "2026-10-19T00-05-00Z", "the bound run manifest should carry the recorded crawl_end");
    const decoyDir = path.join(siteRoot, "crawls", "decoy-run");
    writeRun(decoyDir, minimalCsvFor(TEST_ORIGIN), TEST_ORIGIN, { runId: "decoy-run", crawlEnd: "1999-01-01T00-00-00Z" });
    const latestPath = path.join(siteRoot, "latest.json");
    const outputPath = path.join(root, "out", "inventory.json");
    const report = await createRedirectInventory({ targetUrl: TEST_ORIGIN, outputPath, schemaPath: inventorySchema }, {
      env: pullEnv,
      runCrawl: async (targetUrl, profile) => {
        const ref = await runSeoSpiderCrawl(targetUrl, profile, pullEnv);
        // The pull's own writeLatestPointer has landed by now; point latest.json
        // at the decoy so a latest-reader regression binds the wrong run.
        writeJson(latestPath, { path: "crawls/decoy-run", timestamp: "1999-01-01T00-00-00Z" });
        return ref;
      },
    });
    const latest = JSON.parse(fs.readFileSync(latestPath, "utf8")) as { path: string };
    assert(latest.path === "crawls/decoy-run", `latest.json should still point at the decoy when the inventory read artifacts, got ${JSON.stringify(latest)}`);
    assert(report.inventory.crawl_timestamp === "2026-10-19T00-05-00Z", `inventory should read the run pull returned, not the latest.json decoy; got ${report.inventory.crawl_timestamp}`);
    assert(report.inventory.origin === TEST_ORIGIN.replace(/\/$/, ""), "inventory should carry the crawled origin");
    assert(report.summary.raw_rows === 2 && report.summary.emitted_entries === 1, "stubbed crawl CSV should project one 200 HTML entry");
    assert(fs.existsSync(outputPath), "inventory should be written");
    const runDirs = fs.readdirSync(path.join(siteRoot, "crawls")).sort();
    assert(runDirs.length === 3 && runDirs.includes("decoy-run") && runDirs.includes(boundRunId), `the inventory's own pull should create a second real run dir, got ${JSON.stringify(runDirs)}`);
    const inventoryCommands = fs.readFileSync(sshLog, "utf8").trim().split("\n").map((line) => {
      const encoded = line.match(/-EncodedCommand\s+(\S+)/);
      return encoded ? Buffer.from(encoded[1], "base64").toString("utf16le") : line;
    }).filter((line) => line.includes("--config") && line.includes("technical-audit-v1.seospiderconfig"));
    assert(inventoryCommands.length === 2, `the inventory's pull should forward the approved profile to the remote crawl, got ${JSON.stringify(inventoryCommands)}`);
  } finally {
    fs.rmSync(siteRoot, { recursive: true, force: true });
    fs.rmSync(root, { recursive: true, force: true });
  }
});

testAsync("an unapproved profile is refused before the crawl runner is called", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-profile-"));
  const calls: string[] = [];
  await createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, "out.json"), schemaPath: inventorySchema }, {
    runCrawl: async (targetUrl, profile) => { calls.push(`${targetUrl} ${profile}`); return { runId: "x", crawlPath: "x" }; },
    resolveRunDir: (runId) => runDirOf(root, runId),
  }).then(() => "", () => "");
  assert(calls.join() === `${SD_CONTROLLED_ORIGIN} technical-audit-v1`, `default profile should reach the crawl runner as technical-audit-v1, got ${JSON.stringify(calls)}`);
  const refused = await createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, "out2.json"), schemaPath: inventorySchema, profile: "not-approved" }, {
    runCrawl: async (targetUrl, profile) => { calls.push(`${targetUrl} ${profile}`); return { runId: "x", crawlPath: "x" }; },
    resolveRunDir: (runId) => runDirOf(root, runId),
  }).then(() => "", (error: unknown) => (error instanceof Error ? error.message : String(error)));
  assert(calls.filter((call) => call.includes("not-approved")).length === 0, `crawl runner must not run for a refused profile, called ${JSON.stringify(calls)}`);
  assert(refused.includes("not-approved") && refused.includes("technical-audit-v1"), `refusal should name the profile and the approved set, got ${JSON.stringify(refused)}`);
  const inherited = await createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, "out3.json"), schemaPath: inventorySchema, profile: "toString" }, {
    runCrawl: async (targetUrl, profile) => { calls.push(`${targetUrl} ${profile}`); return { runId: "x", crawlPath: "x" }; },
    resolveRunDir: (runId) => runDirOf(root, runId),
  }).then(() => "", (error: unknown) => (error instanceof Error ? error.message : String(error)));
  assert(calls.filter((call) => call.includes("toString")).length === 0, `crawl runner must not run for an inherited property name, called ${JSON.stringify(calls)}`);
  assert(inherited.includes("toString"), `inherited-name refusal should name the profile, got ${JSON.stringify(inherited)}`);
  const cli = spawnSync(process.execPath, [INVENTORY_SCRIPT, "--target-url", SD_CONTROLLED_ORIGIN, "--profile", "not-approved", "--output", path.join(root, "cli.json")], { encoding: "utf8", timeout: 60_000 });
  assert(cli.status !== 0, "CLI should refuse the unapproved profile");
  assert((cli.stderr + cli.stdout).includes("not-approved"), `CLI refusal should name the profile, got ${cli.stderr}`);
  fs.rmSync(root, { recursive: true, force: true });
});

const writeForbiddenBin = (root: string): string => {
  const binDir = path.join(root, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  for (const tool of ["ssh", "scp", "bun"]) {
    fs.writeFileSync(path.join(binDir, tool), "#!/bin/sh\nexit 42\n", { encoding: "utf8", mode: 0o755 });
  }
  return binDir;
};

testAsync("--run-id replays the recorded crawl with no crawl call and no network", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-runid-"));
  const binDir = writeForbiddenBin(root);
  const siteRoot = resolveCrawlSiteRoot(MMF_TARGET);
  const runDir = path.join(siteRoot, "crawls", MMF_RUN_ID);
  fs.rmSync(siteRoot, { recursive: true, force: true });
  fs.mkdirSync(path.join(runDir, "raw"), { recursive: true });
  fs.copyFileSync(path.join(MMF_RECORDING, "manifest.json"), path.join(runDir, "manifest.json"));
  fs.copyFileSync(path.join(MMF_RECORDING, "internal_all.csv"), path.join(runDir, "raw", "internal_all.csv"));
  const outputPath = path.join(root, "inventory.json");
  try {
    const run = spawnSync(process.execPath, [INVENTORY_SCRIPT, "--target-url", MMF_TARGET, "--run-id", MMF_RUN_ID, "--output", outputPath], {
      encoding: "utf8",
      timeout: 60_000,
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ""}` },
    });
    assert(run.status === 0, `run-id replay should exit 0 with every external process failing, got ${String(run.status)} stderr ${run.stderr}`);
    const inventory = JSON.parse(fs.readFileSync(outputPath, "utf8")) as { origin: string; crawl_timestamp: string; entries: unknown[] };
    assert(inventory.origin === "https://modernmedicalfl.com", `inventory should carry the recorded origin, got ${inventory.origin}`);
    assert(inventory.crawl_timestamp === "2026-10-18T06-38-43Z", `inventory should carry the recorded crawl_end, got ${inventory.crawl_timestamp}`);
    const summary = JSON.parse(run.stdout.trim()) as { summary: { raw_rows: number; emitted_entries: number } };
    assert(summary.summary.raw_rows === 152, `recorded run has 152 raw rows, got ${summary.summary.raw_rows}`);
    assert(summary.summary.emitted_entries > 0 && summary.summary.emitted_entries <= summary.summary.raw_rows, "summary should balance over recorded rows");
  } finally {
    fs.rmSync(siteRoot, { recursive: true, force: true });
    fs.rmSync(root, { recursive: true, force: true });
  }
});

testAsync("manifest binding mismatches fail naming field, expected and found", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-manifest-"));
  const seedRun = (mutate: (manifest: Record<string, unknown>) => void): string => {
    const runDir = path.join(root, "crawls", MMF_RUN_ID);
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(path.join(runDir, "raw"), { recursive: true });
    const manifest = JSON.parse(fs.readFileSync(path.join(MMF_RECORDING, "manifest.json"), "utf8")) as Record<string, unknown>;
    mutate(manifest);
    writeJson(path.join(runDir, "manifest.json"), manifest);
    fs.copyFileSync(path.join(MMF_RECORDING, "internal_all.csv"), path.join(runDir, "raw", "internal_all.csv"));
    return runDir;
  };
  const attempt = async (mutate: (manifest: Record<string, unknown>) => void): Promise<string> => {
    seedRun(mutate);
    return createRedirectInventory({ targetUrl: MMF_TARGET, outputPath: path.join(root, "out", "i.json"), schemaPath: inventorySchema, runId: MMF_RUN_ID }, {
      runCrawl: async () => { throw new Error("run-id reads must not crawl"); },
      resolveRunDir: (runId) => path.join(root, "crawls", runId),
    }).then(() => "", (error: unknown) => (error instanceof Error ? error.message : String(error)));
  };
  const runIdMiss = await attempt((manifest) => { manifest.run_id = "different-run"; });
  assert(runIdMiss.includes("run_id") && runIdMiss.includes("different-run") && runIdMiss.includes(MMF_RUN_ID), `run_id mismatch should name field, expected and found, got ${JSON.stringify(runIdMiss)}`);
  const siteMiss = await attempt((manifest) => { manifest.site = "https://other.example/"; });
  assert(siteMiss.includes("site") && siteMiss.includes("other.example"), `site mismatch should name field, expected and found, got ${JSON.stringify(siteMiss)}`);
  const profileMiss = await attempt((manifest) => { manifest.config_profile = "other-profile"; });
  assert(profileMiss.includes("config_profile") && profileMiss.includes("other-profile") && profileMiss.includes("technical-audit-v1"), `config_profile mismatch should name field, expected and found, got ${JSON.stringify(profileMiss)}`);
  const digestMiss = await attempt((manifest) => { manifest.config_sha256 = "f".repeat(64); });
  assert(digestMiss.includes("config_sha256") && digestMiss.includes("ffffffff"), `config_sha256 mismatch should name field, expected and found, got ${JSON.stringify(digestMiss)}`);
  const missing = await createRedirectInventory({ targetUrl: MMF_TARGET, outputPath: path.join(root, "out", "i.json"), schemaPath: inventorySchema, runId: "no-such-run" }, {
    runCrawl: async () => { throw new Error("run-id reads must not crawl"); },
    resolveRunDir: (runId) => path.join(root, "crawls", runId),
  }).then(() => "", (error: unknown) => (error instanceof Error ? error.message : String(error)));
  assert(missing.includes("no-such-run"), `missing run folder should name the path, got ${JSON.stringify(missing)}`);
  fs.rmSync(root, { recursive: true, force: true });
});

const writeBunStub = (root: string): string => {
  const binDir = path.join(root, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  fs.writeFileSync(
    path.join(binDir, "bun"),
    "#!/bin/sh\n" +
      "echo 'stub pull progress: crawling' >&2\n" +
      "case \"$BUN_STUB_MODE\" in\n" +
      "  not-json) echo 'this is not json at all' ;;\n" +
      "  null-result) echo 'null' ;;\n" +
      "  no-runid) echo '{\"ok\":true,\"crawl\":{\"path\":\"seo/x/crawls/y\"}}' ;;\n" +
      "  no-path) echo '{\"ok\":true,\"crawl\":{\"runId\":\"y\"}}' ;;\n" +
      "  fail) echo 'partial output on stdout'; exit 3 ;;\n" +
      "esac\n",
    { encoding: "utf8", mode: 0o755 },
  );
  return binDir;
};

testAsync("pull output without a usable crawl binding fails keeping stdout and stderr", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-pullout-"));
  const binDir = writeBunStub(root);
  for (const [mode, needles] of [
    ["not-json", ["this is not json at all", "stub pull progress"]],
    ["null-result", ["stdout", "null", "stub pull progress"]],
    ["no-runid", ["runId", "seo/x/crawls/y", "stub pull progress"]],
    ["no-path", ["crawl", "stub pull progress"]],
    ["fail", ["partial output on stdout", "stub pull progress"]],
  ] as Array<[string, string[]]>) {
    const message = await createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, `out-${mode}.json`), schemaPath: inventorySchema }, {
      runCrawl: undefined,
      resolveRunDir: (runId) => runDirOf(root, runId),
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ""}`, BUN_STUB_MODE: mode },
    }).then(() => "", (error: unknown) => (error instanceof Error ? error.message : String(error)));
    assert(message !== "", `mode ${mode} should fail`);
    for (const needle of needles) {
      assert(message.includes(needle), `mode ${mode} failure should keep the streams, missing ${JSON.stringify(needle)} in ${JSON.stringify(message)}`);
    }
  }
  fs.rmSync(root, { recursive: true, force: true });
});

for (const asyncTest of asyncTests) {
  try {
    await asyncTest.run();
    passed += 1;
    console.log(`PASS ${asyncTest.name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${asyncTest.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

console.log(`\nRedirect continuity fixtures: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
