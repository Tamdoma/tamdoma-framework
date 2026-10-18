import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  buildInventory,
  createRedirectInventory,
  resolveCrawlSiteRoot,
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

const assert = (condition: boolean, message: string): asserts condition => {
  if (!condition) throw new Error(message);
};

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

const writeCrawl = (root: string, csv: string | Buffer, site = SD_CONTROLLED_ORIGIN): void => {
  const crawlRoot = path.join(root, "crawls", "2026-10-13");
  const rawRoot = path.join(crawlRoot, "raw");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(root, "latest.json"), { path: "crawls/2026-10-13" });
  writeJson(path.join(crawlRoot, "manifest.json"), { site, crawl_end: "2026-10-13T00-10-00Z", status: "complete", files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), csv);
};

type InventoryReport = Awaited<ReturnType<typeof createRedirectInventory>>;

const runInventory = async (root: string): Promise<InventoryReport> =>
  createRedirectInventory({ targetUrl: SD_CONTROLLED_ORIGIN, outputPath: path.join(root, "out", "inventory.json"), schemaPath: inventorySchema }, {
    runCrawl: async () => {},
    resolveSiteRoot: () => root,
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

test("SEO Spider inventory requires latest, manifest, raw export and keeps only 200", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(root, "latest.json"), { path: "crawls/2026-01-01" });
  writeJson(path.join(crawlRoot, "manifest.json"), { site: "https://example.com", crawl_end: "2026-01-01T00-10-00Z", status: "complete", files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://example.com/,text/html,200,https://example.com/\nhttps://example.com/missing,text/html,404,\n", "utf8");
  const inventory = buildInventory(root, inventorySchema);
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/", "inventory should contain only crawled 200 URL");
  assert(inventory.crawl_timestamp === "2026-01-01T00-10-00Z", "inventory should retain crawl timestamp");
  assert(inventory.entries[0].original_url === "https://example.com/", "inventory should retain original URL");
  assert(inventory.entries[0].normalized_path === "/", "inventory should retain normalized path");
  assert(inventory.entries[0].final_status === 200, "inventory should retain final status");
  assert(inventory.entries[0].final_canonical_url === "https://example.com/", "inventory should retain final canonical URL");
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://other.example/,text/html,200,\n", "utf8");
  expectThrow(() => buildInventory(root, inventorySchema), "outside the manifest origin");
  fs.rmSync(path.join(root, "latest.json"));
  expectThrow(() => buildInventory(root, inventorySchema), "Latest crawl pointer is missing");
  fs.rmSync(root, { recursive: true, force: true });
});

test("query-bearing crawl URLs retain provenance and emit path-only rules", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-query-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  const exportPath = path.join(rawRoot, "internal_all.csv");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(root, "latest.json"), { path: "crawls/2026-01-01" });
  writeJson(path.join(crawlRoot, "manifest.json"), { site: "https://example.com", crawl_end: "2026-01-01T00-10-00Z", status: "complete", files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(exportPath, "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://example.com/old?campaign=spring,text/html,200,https://example.com/old?campaign=spring\n", "utf8");
  const inventory = buildInventory(root, inventorySchema);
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
  expectThrow(() => buildInventory(root, inventorySchema), "distinct query variants");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("redirect inventory invokes the old-origin crawl and uses its URL-slugged artifact root", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-run-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  const outputPath = path.join(root, "output", "inventory.json");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(root, "latest.json"), { path: "crawls/2026-01-01" });
  writeJson(path.join(crawlRoot, "manifest.json"), { site: "https://legacy.example.com", crawl_end: "2026-01-01T00-10-00Z", status: "complete", files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Content Type,Status Code,Canonical Link Element 1\nhttps://legacy.example.com/,text/html,200,\n", "utf8");
  const invoked: string[] = [];
  const report = await createRedirectInventory({ targetUrl: "https://legacy.example.com", outputPath, schemaPath: inventorySchema }, {
    runCrawl: async (targetUrl) => { invoked.push(targetUrl); },
    resolveSiteRoot: () => root,
  });
  assert(invoked.join() === "https://legacy.example.com", "inventory should invoke the crawler with the authoritative old origin");
  assert(report.inventory.origin === "https://legacy.example.com", "inventory should project the crawled old origin");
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
      resolveSiteRoot: () => root,
    }),
    "Remote crawl failed",
  );
  assert(!fs.existsSync(outputPath), "failed crawl must not produce an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("redirect inventory fails closed when the crawl output is incomplete", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-artifact-fail-"));
  const outputPath = path.join(root, "inventory.json");
  await expectReject(
    () => createRedirectInventory({ targetUrl: "https://legacy.example.com", outputPath, schemaPath: inventorySchema }, {
      runCrawl: async () => {},
      resolveSiteRoot: () => root,
    }),
    "Latest crawl pointer is missing",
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
  const script = path.resolve(import.meta.dir, "../../test-audit-technical-seo/scripts/build-redirect-inventory.ts");
  const run = spawnSync("bun", [script, "--target-url", SD_CONTROLLED_ORIGIN, "--crawl-root", path.join(root, "crawls", "2026-10-13"), "--output", outputPath], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `CLI should exit 0, got status ${String(run.status)} stderr ${run.stderr}`);
  const line = JSON.parse(run.stdout.trim()) as { outputPath: string; summary: { raw_rows: number; emitted_entries: number; hashbang_urls: string[] } };
  assert(line.outputPath === outputPath, "CLI line should report the output path");
  assert(line.summary.raw_rows === 6 && line.summary.emitted_entries === 6, "CLI summary should classify the recorded rows");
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
