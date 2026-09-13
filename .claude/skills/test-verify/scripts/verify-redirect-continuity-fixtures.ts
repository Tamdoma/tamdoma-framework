import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buildInventory,
  createRedirectInventory,
  parseCsv,
  resolveCrawlSiteRoot,
} from "../../test-audit-technical-seo/scripts/build-redirect-inventory";
import { renderRedirects } from "../../dev-build-redirects/scripts/emit-map";
import { buildProposedMap, materializeMappingDecisions } from "../../dev-build-redirects/scripts/propose-map";
import { buildReviewDecisionList, freezeRedirectMap } from "../../dev-build-redirects/scripts/review-and-freeze";
import type { RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";
import { validateCoverageReport, verifyRedirectContinuity, type VerifyInputs } from "./verify-redirect-continuity";

const skillRoot = path.resolve(import.meta.dir, "..");
const inventorySchema = path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json");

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

const assert = (condition: boolean, message: string): void => {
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
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Status Code,Canonical Link Element 1\nhttps://example.com/,200,https://example.com/\nhttps://example.com/missing,404,\n", "utf8");
  const inventory = buildInventory(root, inventorySchema);
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/", "inventory should contain only crawled 200 URL");
  assert(inventory.crawl_timestamp === "2026-01-01T00-10-00Z", "inventory should retain crawl timestamp");
  assert(inventory.entries[0].original_url === "https://example.com/", "inventory should retain original URL");
  assert(inventory.entries[0].normalized_path === "/", "inventory should retain normalized path");
  assert(inventory.entries[0].final_status === 200, "inventory should retain final status");
  assert(inventory.entries[0].final_canonical_url === "https://example.com/", "inventory should retain final canonical URL");
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Status Code,Canonical Link Element 1\nhttps://other.example/,200,\n", "utf8");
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
  fs.writeFileSync(exportPath, "Address,Status Code,Canonical Link Element 1\nhttps://example.com/old?campaign=spring,200,https://example.com/old?campaign=spring\n", "utf8");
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
  fs.writeFileSync(exportPath, "Address,Status Code,Canonical Link Element 1\nhttps://example.com/old?campaign=spring,200,\nhttps://example.com/old?campaign=summer,200,\n", "utf8");
  expectThrow(() => buildInventory(root, inventorySchema), "duplicate normalized 200 sources");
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
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Status Code,Canonical Link Element 1\nhttps://legacy.example.com/,200,\n", "utf8");
  const invoked: string[] = [];
  const inventory = await createRedirectInventory({ targetUrl: "https://legacy.example.com", outputPath, schemaPath: inventorySchema }, {
    runCrawl: async (targetUrl) => { invoked.push(targetUrl); },
    resolveSiteRoot: () => root,
  });
  assert(invoked.join() === "https://legacy.example.com", "inventory should invoke the crawler with the authoritative old origin");
  assert(inventory.origin === "https://legacy.example.com", "inventory should project the crawled old origin");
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
