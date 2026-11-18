import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { load as loadYaml } from "js-yaml";
import {
  buildInventory,
  createRedirectInventory,
  resolveCrawlSiteRoot,
  runSeoSpiderCrawl,
} from "../../test-audit-technical-seo/scripts/build-redirect-inventory";
import { parseCsv } from "../../test-audit-technical-seo/scripts/lib/parse-csv";
import * as emitMapModule from "../../dev-build-redirects/scripts/emit-map";
import { renderRedirects } from "../../dev-build-redirects/scripts/emit-map";
import { buildProposedMap, materializeMappingDecisions } from "../../dev-build-redirects/scripts/propose-map";
import { buildReviewDecisionList, freezeRedirectMap } from "../../dev-build-redirects/scripts/review-and-freeze";
import type { RedirectEntry, RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";
import * as continuityModule from "./verify-redirect-continuity";
import { validateCoverageReport, verifyRedirectContinuity, type CoverageReport, type VerifyInputs } from "./verify-redirect-continuity";

const DEPLOYED_VERIFY_SCRIPT = path.resolve(import.meta.dir, "verify-deployed-redirects.ts");
const VERIFY_CLI_SCRIPT = path.resolve(import.meta.dir, "verify-redirect-continuity.ts");
const EXTENSION_MANIFEST = path.resolve(import.meta.dir, "../../../extensions/redirect-continuity/extension.yaml");

interface DeployedRedirectModule {
  buildDeployedRedirectRequests(input: {
    map: RedirectMap;
    canonical_host: string;
    declared_hosts: string[];
  }): Array<{ url: string; row_source: string; disposition: string; kind: string }>;
  deployedRedirectVerdict(input: {
    map: RedirectMap;
    canonical_host: string;
    declared_hosts: string[];
    observations: Array<{ url: string; hops: Array<{ status: number; location?: string }>; error?: string }>;
  }): {
    verdict: "PASS" | "FAIL";
    urls: Array<{
      url: string;
      row_source: string;
      disposition: string;
      hops: Array<{ status: number; location?: string }>;
      result: "pass" | "fail" | "recorded" | "not observed";
      reason?: string;
    }>;
  };
}

const loadDeployedModule = async (): Promise<DeployedRedirectModule> => {
  let module_: DeployedRedirectModule | null = null;
  try {
    module_ = await import(DEPLOYED_VERIFY_SCRIPT) as DeployedRedirectModule;
  } catch {
    module_ = null;
  }
  assert(module_ !== null, "verify-deployed-redirects.ts must exist and export the verdict API");
  return module_;
};

const skillRoot = path.resolve(import.meta.dir, "..");
const inventorySchema = path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json");
const SD_CONTROLLED_CSV = path.resolve(import.meta.dir, "../../../../integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv");
const SD_CONTROLLED_ORIGIN = "http://localhost:18765";
const INVENTORY_SCRIPT = path.resolve(import.meta.dir, "../../test-audit-technical-seo/scripts/build-redirect-inventory.ts");
const EMIT_SCRIPT = path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/emit-map.ts");
const PROPOSE_SCRIPT = path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/propose-map.ts");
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
    { source: "/old", disposition: "redirect", target: "/new", reason: "Old page moved to /new" },
    { source: "/legacy.pdf", disposition: "external", target: "https://archive.example.com/legacy.pdf", reason: "PDF lives on the archive host" },
    { source: "/retired", disposition: "excluded", confirmed: true, reason: "Intentionally removed" },
  ],
});

const inventoryEntry = (_origin: string, source: string): object => ({
  source,
  found_in: ["crawl"],
});

const inventoryForMap = (map: RedirectMap): object => ({
  version: "1.1.0",
  origin: map.origin,
  sources: [{ kind: "crawl", label: "crawl", path: "fixture-crawl", run_id: "fixture-run", crawl_end: "2026-01-01T00-10-00Z", kept: map.entries.length, collapsed: 0, refused: 0 }],
  entries: map.entries.map((entry) => inventoryEntry(map.origin, entry.source)),
});

interface Fixture {
  root: string;
  inputs: VerifyInputs;
  approved: RedirectMap;
}

const REGION_BEGIN = "# tamdoma:redirects:begin";
const REGION_END = "# tamdoma:redirects:end";

const regionBlock = (lines: string): string => `${REGION_BEGIN}\n${lines}${REGION_END}\n`;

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
  fs.mkdirSync(distRoot, { recursive: true });
  fs.writeFileSync(path.join(distRoot, "index.html"), "home", "utf8");
  fs.writeFileSync(path.join(distRoot, "new.html"), "new", "utf8");
  const rendered = renderRedirects(approved);
  fs.mkdirSync(path.dirname(publicRedirectsPath), { recursive: true });
  fs.writeFileSync(publicRedirectsPath, regionBlock(rendered.content), "utf8");
  fs.writeFileSync(path.join(distRoot, "_redirects"), regionBlock(rendered.content), "utf8");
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
  fs.rmSync(path.join(fixture.inputs.distRoot, "new.html"));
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
    { source: "/a", disposition: "redirect", target: "/b", reason: "Chain fixture hop" },
    { source: "/b", disposition: "redirect", target: "/new", reason: "Chain fixture hop" },
  ];
  writeJson(fixture.inputs.inventoryPath, inventoryForMap(fixture.approved));
  writeJson(fixture.inputs.approvedMapPath, fixture.approved);
  const chainRules = regionBlock(renderRedirects(fixture.approved).content);
  fs.writeFileSync(fixture.inputs.publicRedirectsPath, chainRules, "utf8");
  fs.writeFileSync(path.join(fixture.inputs.distRoot, "_redirects"), chainRules, "utf8");
  assert(verifyRedirectContinuity(fixture.inputs).errors.some((error) => error.includes("chain")), "expected chain error");
  fixture.approved.entries[2].target = "/a";
  writeJson(fixture.inputs.approvedMapPath, fixture.approved);
  const loopRules = regionBlock(renderRedirects(fixture.approved).content);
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
  const content = `${fs.readFileSync(fixture.inputs.publicRedirectsPath, "utf8")}`.replace(REGION_END, `/orphan /new 301\n${REGION_END}`);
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

// --- exact-final-urls criterion tests ---------------------------------------

interface ScratchSite {
  root: string;
  distRoot: string;
  pagesRoot: string;
}

const scratchSite = (options: { distFiles?: Record<string, string>; pagesFiles?: string[] }): ScratchSite => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "exact-final-urls-"));
  const distRoot = path.join(root, "dist");
  const pagesRoot = path.join(root, "src", "pages");
  fs.mkdirSync(distRoot, { recursive: true });
  fs.mkdirSync(pagesRoot, { recursive: true });
  for (const [relative, content] of Object.entries(options.distFiles ?? {})) {
    const filePath = path.join(distRoot, relative);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, "utf8");
  }
  for (const relative of options.pagesFiles ?? []) {
    const filePath = path.join(pagesRoot, relative);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, "---\n---", "utf8");
  }
  return { root, distRoot, pagesRoot };
};

const cleanupSite = (site: ScratchSite): void => fs.rmSync(site.root, { recursive: true, force: true });

const scratchMap = (entries: RedirectEntry[]): RedirectMap => ({
  version: "1.0.0",
  origin: "https://example.com",
  route_patterns: [],
  entries,
});

const scratchContinuity = (site: ScratchSite, entries: RedirectEntry[], rules: string): VerifyInputs => {
  const approved = scratchMap(entries);
  const inventoryPath = path.join(site.root, "inventory.json");
  const approvedMapPath = path.join(site.root, "approved.json");
  const publicRedirectsPath = path.join(site.root, "public", "_redirects");
  writeJson(inventoryPath, inventoryForMap(approved));
  writeJson(approvedMapPath, approved);
  fs.mkdirSync(path.dirname(publicRedirectsPath), { recursive: true });
  const content = rules.includes(REGION_BEGIN) || rules.includes(REGION_END) ? rules : regionBlock(rules);
  fs.writeFileSync(publicRedirectsPath, content, "utf8");
  fs.writeFileSync(path.join(site.distRoot, "_redirects"), content, "utf8");
  return { inventoryPath, approvedMapPath, publicRedirectsPath, distRoot: site.distRoot };
};

const verifyReport = (site: ScratchSite, entries: RedirectEntry[], rules: string): ReturnType<typeof verifyRedirectContinuity> =>
  verifyRedirectContinuity(scratchContinuity(site, entries, rules));

const verifyErrors = (site: ScratchSite, entries: RedirectEntry[], rules: string): string[] =>
  verifyReport(site, entries, rules).errors;

const runEmit = (site: ScratchSite, entries: RedirectEntry[]): string => {
  const approvedPath = path.join(site.root, "emit-approved.json");
  const outputPath = path.join(site.root, "emit", "_redirects");
  writeJson(approvedPath, scratchMap(entries));
  const run = spawnSync(process.execPath, [EMIT_SCRIPT, "--approved", approvedPath, "--output", outputPath, "--pages-root", site.pagesRoot], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `emit should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  return fs.readFileSync(outputPath, "utf8");
};


test("live-route sources must be exact final URLs derived from dist", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "about.html": "about" } });
  const slashed = verifyErrors(site, [{ source: "/about/", disposition: "live-route" }], "");
  assert(slashed.some((error) => error.includes("/about/") && error.endsWith("use /about")), `file-built /about/ should name the exact URL /about, got ${JSON.stringify(slashed)}`);
  const filePath = verifyErrors(site, [{ source: "/about.html", disposition: "live-route" }], "");
  assert(filePath.some((error) => error.includes("/about.html") && error.endsWith("use /about")), `file-built /about.html should name the exact URL /about, got ${JSON.stringify(filePath)}`);
  const passing = verifyReport(site, [{ source: "/", disposition: "live-route" }, { source: "/about", disposition: "live-route" }], "");
  assert(passing.verdict === "PASS", `file-built exact live-routes should pass, got ${JSON.stringify(passing.errors)}`);
  const dirSite = scratchSite({ distFiles: { "index.html": "home", "about/index.html": "about" } });
  const bare = verifyErrors(dirSite, [{ source: "/about", disposition: "live-route" }], "");
  assert(bare.some((error) => error.includes("/about") && error.endsWith("use /about/")), `directory-built /about should name the exact URL /about/, got ${JSON.stringify(bare)}`);
  const dirPass = verifyReport(dirSite, [{ source: "/", disposition: "live-route" }, { source: "/about/", disposition: "live-route" }], "");
  assert(dirPass.verdict === "PASS", `directory-built exact live-routes should pass, got ${JSON.stringify(dirPass.errors)}`);
  fs.mkdirSync(path.join(site.distRoot, "files"), { recursive: true });
  fs.writeFileSync(path.join(site.distRoot, "files", "guide.pdf"), "pdf", "utf8");
  const terminal = verifyReport(site, [{ source: "/files/guide.pdf", disposition: "live-route" }], "");
  assert(terminal.verdict === "PASS", `terminal file live-route should stay valid, got ${JSON.stringify(terminal.errors)}`);
  cleanupSite(site);
  cleanupSite(dirSite);
});

test("redirect and merged targets must be exact final URLs or terminal files", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new", "files/guide.pdf": "pdf" } });
  const errors = verifyErrors(site, [
    { source: "/to-slashed", disposition: "redirect", target: "/new/", reason: "Prior content moved to the declared target" },
    { source: "/to-file", disposition: "redirect", target: "/new.html", reason: "Prior content moved to the declared target" },
    { source: "/legacy", disposition: "merged", target: "/new/", reason: "Prior content moved to the declared target" },
  ], ["/to-slashed /new/ 301", "/to-file /new.html 301", "/legacy /new/ 301"].join("\n") + "\n");
  assert(errors.some((error) => error.includes("/to-slashed") && error.includes("/new/") && error.endsWith("use /new")), `slashed target should name /new, got ${JSON.stringify(errors)}`);
  assert(errors.some((error) => error.includes("/to-file") && error.includes("/new.html") && error.endsWith("use /new")), `html target should name /new, got ${JSON.stringify(errors)}`);
  assert(errors.some((error) => error.includes("/legacy") && error.endsWith("use /new")), `merged target should follow the same exactness rule, got ${JSON.stringify(errors)}`);
  const passing = verifyReport(site, [
    { source: "/to-new", disposition: "redirect", target: "/new", reason: "Prior content moved to the declared target" },
    { source: "/to-pdf", disposition: "redirect", target: "/files/guide.pdf", reason: "Prior content moved to the declared target" },
    { source: "/to-home", disposition: "redirect", target: "/", reason: "Prior content moved to the declared target" },
  ], ["/to-new /new 301", "/to-new/ /new 301", "/to-pdf /files/guide.pdf 301", "/to-pdf/ /files/guide.pdf 301", "/to-home / 301", "/to-home/ / 301"].join("\n") + "\n");
  assert(passing.verdict === "PASS", `exact, terminal and / targets should pass, got ${JSON.stringify(passing.errors)}`);
  const dirSite = scratchSite({ distFiles: { "index.html": "home", "new/index.html": "new" } });
  const dirErrors = verifyErrors(dirSite, [{ source: "/to-index", disposition: "redirect", target: "/new/index.html", reason: "Prior content moved to the declared target" }], "/to-index /new/index.html 301\n");
  assert(dirErrors.some((error) => error.includes("/to-index") && error.endsWith("use /new/")), `directory-built index.html target should name /new/, got ${JSON.stringify(dirErrors)}`);
  cleanupSite(site);
  cleanupSite(dirSite);
});

test("emitted rule sources never shadow built pages; twin forms that are routes are skipped", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "news.html": "news", "blog.html": "blog" }, pagesFiles: ["index.astro", "news.astro", "blog.astro", "[slug].astro"] });
  const entries: RedirectEntry[] = [{ source: "/blog/", disposition: "redirect", target: "/news", reason: "Prior content moved to the declared target" }];
  const emitted = runEmit(site, entries);
  assert(emitted === regionBlock("/blog/ /news 301\n"), `emit should write only /blog/ since the twin /blog is a static route, got ${JSON.stringify(emitted)}`);
  const passing = verifyReport(site, entries, emitted);
  assert(passing.verdict === "PASS", `verify should expect only /blog/ and pass, got ${JSON.stringify(passing.errors)}`);
  const dirSite = scratchSite({ distFiles: { "index.html": "home", "news/index.html": "news", "about/index.html": "about", "post-1/index.html": "post" }, pagesFiles: ["index.astro", "news.astro", "about.astro", "[slug].astro"] });
  const shadowed = verifyErrors(dirSite, [{ source: "/about", disposition: "redirect", target: "/news/", reason: "Prior content moved to the declared target" }], "/about /news/ 301\n/about/ /news/ 301\n");
  assert(shadowed.some((error) => error.includes("/about/") && error.includes("shadows a built page")), `emitted /about/ on the built page should be refused, got ${JSON.stringify(shadowed)}`);
  const dynamicEntries: RedirectEntry[] = [{ source: "/post-1/", disposition: "redirect", target: "/news/", reason: "Prior content moved to the declared target" }];
  const dynamicEmission = runEmit(dirSite, dynamicEntries);
  assert(dynamicEmission === regionBlock("/post-1 /news/ 301\n/post-1/ /news/ 301\n"), `emit must not skip a twin matching only a route pattern, got ${JSON.stringify(dynamicEmission)}`);
  const dynamicErrors = verifyErrors(dirSite, dynamicEntries, dynamicEmission);
  assert(dynamicErrors.some((error) => error.includes("/post-1/") && error.includes("shadows a built page")), `verify should refuse the emitted form shadowing the built dynamic page, got ${JSON.stringify(dynamicErrors)}`);
  cleanupSite(site);
  cleanupSite(dirSite);
});

test("emit and verify agree on hand-written _redirects lines", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "about.html": "about", "new.html": "new" }, pagesFiles: ["index.astro", "new.astro"] });
  const entries: RedirectEntry[] = [
    { source: "/about/", disposition: "redirect", target: "/about", reason: "Prior content moved to the declared target" },
    { source: "/old", disposition: "redirect", target: "/new", reason: "Prior content moved to the declared target" },
    { source: "/about.html", disposition: "redirect", target: "/about", reason: "Prior content moved to the declared target" },
  ];
  const emitted = runEmit(site, entries);
  assert(emitted === regionBlock("/about.html /about 301\n/about/ /about 301\n/old /new 301\n/old/ /new 301\n"), `same-site rows should emit the hand-written forms inside the region, got ${JSON.stringify(emitted)}`);
  const report = verifyReport(site, entries, emitted);
  assert(report.verdict === "PASS", `verify should pass the emitted same-site rules, got ${JSON.stringify(report.errors)}`);
  const externalSite = scratchSite({ distFiles: { "index.html": "home", "contact.html": "contact" }, pagesFiles: ["index.astro", "contact.astro"] });
  const externalEntries: RedirectEntry[] = [{ source: "/about", disposition: "external", target: "https://other.example/about", reason: "Prior content moved to the declared target" }];
  const externalEmitted = runEmit(externalSite, externalEntries);
  assert(externalEmitted === regionBlock("/about https://other.example/about 301\n/about/ https://other.example/about 301\n"), `external rows should keep both slash forms, got ${JSON.stringify(externalEmitted)}`);
  const externalReport = verifyReport(externalSite, externalEntries, externalEmitted);
  assert(externalReport.verdict === "PASS", `verify should pass the external row's two forms, got ${JSON.stringify(externalReport.errors)}`);
  cleanupSite(site);
  cleanupSite(externalSite);
});

test("external rows retain both forms when the twin is a static route", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "about.html": "about" }, pagesFiles: ["about.astro"] });
  const entries: RedirectEntry[] = [{ source: "/about/", disposition: "external", target: "https://other.example/about", reason: "Prior content moved to the declared target" }];
  const expected: string = "/about https://other.example/about 301\n/about/ https://other.example/about 301\n";
  try {
    const emitted: string = runEmit(site, entries);
    const missing: string[] = verifyErrors(site, entries, "/about/ https://other.example/about 301\n");
    const complete: string[] = verifyErrors(site, entries, expected);
    assert(emitted === regionBlock(expected), `external emission must retain the static-route twin, got ${JSON.stringify(emitted)}`);
    assert(missing.includes("Missing emitted rule for /about"), `verify must require the external twin, got ${JSON.stringify(missing)}`);
    assert(complete.length === 1 && complete[0] === "Emitted rule source shadows a built page: /about", `complete external forms must fail only for page shadowing, got ${JSON.stringify(complete)}`);
  } finally {
    cleanupSite(site);
  }
});

test("proposal marks live-route only on exact routes and lists slash twins", () => {
  const site = scratchSite({ distFiles: { "index.html": "home" }, pagesFiles: ["index.astro", "about.astro"] });
  const inventoryPath = path.join(site.root, "inventory.json");
  const decisionsAuthoringPath = path.join(site.root, "decisions.yaml");
  const decisionsPath = path.join(site.root, "decisions.json");
  const proposalPath = path.join(site.root, "proposed.json");
  writeJson(inventoryPath, inventoryForMap(scratchMap([
    { source: "/about", disposition: "unresolved" },
    { source: "/about/", disposition: "unresolved" },
  ])));
  fs.writeFileSync(decisionsAuthoringPath, "version: 1.0.0\ndecisions: []\n", "utf8");
  const run = spawnSync(process.execPath, [PROPOSE_SCRIPT, "--inventory", inventoryPath, "--decisions-authoring", decisionsAuthoringPath, "--decisions-json", decisionsPath, "--pages-root", site.pagesRoot, "--output", proposalPath], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `propose should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const line = JSON.parse(run.stdout.trim()) as { slash_twins?: Array<{ source: string; route: string }> };
  assert(JSON.stringify(line.slash_twins) === JSON.stringify([{ source: "/about/", route: "/about" }]), `result line should list the slash twin of route /about, got ${run.stdout}`);
  const proposal = JSON.parse(fs.readFileSync(proposalPath, "utf8")) as { entries: Array<{ source: string; disposition: string }> };
  const bySource = new Map(proposal.entries.map((entry) => [entry.source, entry.disposition]));
  assert(bySource.get("/about") === "live-route", `exact route /about should be live-route, got ${JSON.stringify(proposal.entries)}`);
  assert(bySource.get("/about/") === "unresolved", `non-exact /about/ should stay unresolved, got ${JSON.stringify(proposal.entries)}`);
  cleanupSite(site);
});

test("propose-map materializes an absent authoring file as zero decisions and keeps an existing file's decisions", () => {
  const site = scratchSite({ distFiles: { "index.html": "home" }, pagesFiles: ["index.astro", "about.astro"] });
  const inventoryPath = path.join(site.root, "inventory.json");
  const decisionsAuthoringPath = path.join(site.root, "mapping-decisions.yaml");
  const decisionsPath = path.join(site.root, "mapping-decisions.json");
  const proposalPath = path.join(site.root, "proposed.json");
  writeJson(inventoryPath, inventoryForMap(scratchMap([
    { source: "/about", disposition: "unresolved" },
    { source: "/gone", disposition: "unresolved" },
  ])));
  const run = spawnSync(process.execPath, [PROPOSE_SCRIPT, "--inventory", inventoryPath, "--decisions-authoring", decisionsAuthoringPath, "--decisions-json", decisionsPath, "--pages-root", site.pagesRoot, "--output", proposalPath], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `propose should exit 0 with no authoring file, got ${String(run.status)} stderr ${run.stderr}`);
  const canonical = JSON.parse(fs.readFileSync(decisionsPath, "utf8")) as { decisions: unknown[] };
  assert(canonical.decisions.length === 0, "absent authoring file should materialize zero canonical decisions");
  const proposal = JSON.parse(fs.readFileSync(proposalPath, "utf8")) as { entries: Array<{ source: string; disposition: string }> };
  const bySource = new Map(proposal.entries.map((entry) => [entry.source, entry.disposition]));
  assert(bySource.get("/about") === "live-route", `static route /about should be live-route, got ${JSON.stringify(proposal.entries)}`);
  assert(bySource.get("/gone") === "unresolved", `route-less /gone should stay unresolved, got ${JSON.stringify(proposal.entries)}`);
  fs.writeFileSync(decisionsAuthoringPath, "version: 1.0.0\ndecisions:\n  - source: /gone\n    disposition: redirect\n    target: /new\n    reason: Moved to /new\n", "utf8");
  const authored = materializeMappingDecisions(decisionsAuthoringPath, path.join(site.root, "decisions-authored.json"));
  assert(authored.decisions[0]?.source === "/gone" && authored.decisions[0]?.disposition === "redirect", "existing authoring file keeps its decisions");
  fs.writeFileSync(decisionsAuthoringPath, "version: 1.0.0\ndecisions:\n  - source: /gone\n", "utf8");
  let refused: string | null = null;
  try {
    materializeMappingDecisions(decisionsAuthoringPath, path.join(site.root, "decisions-invalid.json"));
  } catch (error) {
    refused = error instanceof Error ? error.message : String(error);
  }
  assert(refused !== null && refused.length > 0, "a present but invalid authoring file is refused, not treated as absent");
  cleanupSite(site);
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

interface VerifyCliResult {
  status: number | null;
  stderr: string;
  reportPath: string;
}

const runVerifyCli = (args: string[], reportPath: string): VerifyCliResult => {
  const run = spawnSync(process.execPath, [VERIFY_CLI_SCRIPT, ...args, "--report", reportPath], { encoding: "utf8", timeout: 60_000 });
  return { status: run.status, stderr: run.stderr, reportPath };
};

const runVerifyInputs = (inputs: VerifyInputs, reportPath: string): VerifyCliResult => {
  const args = [
    "--inventory", inputs.inventoryPath,
    "--approved", inputs.approvedMapPath,
    "--public-redirects", inputs.publicRedirectsPath,
    "--dist-root", inputs.distRoot,
  ];
  if (inputs.wranglerConfigPath !== undefined) args.push("--wrangler-config", inputs.wranglerConfigPath);
  return runVerifyCli(args, reportPath);
};

type WrittenReport = CoverageReport & {
  wrangler_config?: { status: "checked" | "skipped"; path?: string; reason?: string };
};

const readReport = (result: VerifyCliResult): WrittenReport => {
  assert(result.status !== null, `verifier should exit cleanly, stderr ${result.stderr}`);
  assert(fs.existsSync(result.reportPath), `report must be written at ${result.reportPath}, stderr ${result.stderr}`);
  return JSON.parse(fs.readFileSync(result.reportPath, "utf8")) as WrittenReport;
};

const createTomlFixture = (): Fixture => {
  const fixture = createFixture();
  fs.rmSync(fixture.inputs.wranglerConfigPath as string);
  fixture.inputs.wranglerConfigPath = undefined;
  const tomlPath = path.join(fixture.root, "wrangler.toml");
  fs.writeFileSync(tomlPath, 'name = "fixture"\ncompatibility_date = "2026-01-01"\n\n[assets]\ndirectory = "dist"\nnot_found_handling = "404-page"\n', "utf8");
  return fixture;
};

test("wrangler config parses TOML discovered beside dist and JSON/JSONC by explicit flag", () => {
  const fixture = createTomlFixture();
  const discovered = runVerifyInputs(fixture.inputs, path.join(fixture.root, "report-toml.json"));
  const tomlReport = readReport(discovered);
  assert(discovered.status === 0, `valid TOML should exit 0, stderr ${discovered.stderr}`);
  assert(tomlReport.verdict === "PASS", `valid TOML should pass, got ${JSON.stringify(tomlReport.errors)}`);
  assert(tomlReport.wrangler_config?.status === "checked", `TOML discovery should report checked, got ${JSON.stringify(tomlReport.wrangler_config)}`);
  assert(tomlReport.wrangler_config?.path === path.join(fixture.root, "wrangler.toml"), "checked report should name the discovered TOML path");

  fs.rmSync(path.join(fixture.root, "wrangler.toml"));
  const jsonPath = path.join(fixture.root, "wrangler.json");
  writeJson(jsonPath, { name: "fixture", assets: { directory: "dist" } });
  const jsonRun = runVerifyInputs({ ...fixture.inputs, wranglerConfigPath: jsonPath }, path.join(fixture.root, "report-json.json"));
  const jsonReport = readReport(jsonRun);
  assert(jsonRun.status === 0 && jsonReport.verdict === "PASS", `valid JSON should pass, got ${JSON.stringify(jsonReport.errors)}`);
  assert(jsonReport.wrangler_config?.status === "checked" && jsonReport.wrangler_config?.path === jsonPath, "JSON explicit flag should be checked at the flag path");

  const jsoncPath = path.join(fixture.root, "wrangler.jsonc");
  fs.writeFileSync(jsoncPath, '{\n  // deployment config\n  "name": "fixture",\n  "assets": {\n    "directory": "dist",\n    "not_found_handling": "404-page",\n  },\n}\n', "utf8");
  const jsoncRun = runVerifyInputs({ ...fixture.inputs, wranglerConfigPath: jsoncPath }, path.join(fixture.root, "report-jsonc.json"));
  const jsoncReport = readReport(jsoncRun);
  assert(jsoncRun.status === 0 && jsoncReport.verdict === "PASS", `JSONC with comments and trailing commas should pass, got ${JSON.stringify(jsoncReport.errors)}`);
  assert(jsoncReport.wrangler_config?.status === "checked" && jsoncReport.wrangler_config?.path === jsoncPath, "JSONC explicit flag should be checked at the flag path");
  cleanup(fixture);
});

test("wrangler config failures are report errors naming the path", () => {
  const cases: Array<{ name: string; file: string; content: string; extra?: string }> = [
    { name: "broken TOML", file: "broken.toml", content: 'name = "fixture"\n\n[assets\ndirectory = "dist"\n' },
    { name: "broken JSON", file: "broken.json", content: '{ "assets": { "directory": "dist" ' },
    { name: "null JSON body", file: "null.jsonc", content: "null\n" },
    { name: "array JSON body", file: "array.jsonc", content: "[]\n" },
    { name: "unknown extension", file: "wrangler.yaml", content: "assets:\n  directory: dist\n" },
    { name: "no assets table", file: "no-assets.jsonc", content: '{ "name": "fixture" }\n', extra: "[assets] directory" },
  ];
  for (const entry of cases) {
    const fixture = createFixture();
    const configPath = path.join(fixture.root, entry.file);
    fs.writeFileSync(configPath, entry.content, "utf8");
    fs.rmSync(fixture.inputs.wranglerConfigPath as string);
    const result = runVerifyInputs({ ...fixture.inputs, wranglerConfigPath: configPath }, path.join(fixture.root, "report.json"));
    const report = readReport(result);
    assert(result.status === 1, `${entry.name} should exit 1 on a FAIL report, stderr ${result.stderr}`);
    assert(report.verdict === "FAIL", `${entry.name} should FAIL, got ${JSON.stringify(report.errors)}`);
    assert(report.errors.some((error) => error.includes(configPath)), `${entry.name} error should name the path ${configPath}, got ${JSON.stringify(report.errors)}`);
    if (entry.extra !== undefined) {
      assert(report.errors.some((error) => error.includes(entry.extra as string)), `${entry.name} error should name ${entry.extra}, got ${JSON.stringify(report.errors)}`);
    }
    assert(report.wrangler_config?.status === "checked", `${entry.name} should still record a checked selection, got ${JSON.stringify(report.wrangler_config)}`);
    cleanup(fixture);
  }
});

test("wrangler discovery skips, checks one and refuses many", () => {
  const fixture = createFixture();
  fs.rmSync(fixture.inputs.wranglerConfigPath as string);
  fixture.inputs.wranglerConfigPath = undefined;
  const skipped = runVerifyInputs(fixture.inputs, path.join(fixture.root, "report-skip.json"));
  const skipReport = readReport(skipped);
  assert(skipped.status === 0, `a recorded skip should exit 0, stderr ${skipped.stderr}`);
  assert(skipReport.verdict === "PASS", `skip should keep the PASS verdict, got ${JSON.stringify(skipReport.errors)}`);
  assert(skipReport.errors.length === 0, `a skip never enters errors, got ${JSON.stringify(skipReport.errors)}`);
  assert(skipReport.wrangler_config?.status === "skipped" && typeof skipReport.wrangler_config?.reason === "string" && skipReport.wrangler_config.reason.length > 0, `skip should carry a reason, got ${JSON.stringify(skipReport.wrangler_config)}`);

  fs.writeFileSync(path.join(fixture.root, "wrangler.toml"), 'name = "fixture"\n\n[assets]\ndirectory = "dist"\n', "utf8");
  const jsoncPath = path.join(fixture.root, "wrangler.jsonc");
  writeJson(jsoncPath, { name: "fixture", assets: { directory: "dist" } });
  const ambiguous = runVerifyInputs(fixture.inputs, path.join(fixture.root, "report-two.json"));
  const ambiguousReport = readReport(ambiguous);
  assert(ambiguous.status === 1, `two configs should exit 1, stderr ${ambiguous.stderr}`);
  assert(ambiguousReport.errors.some((error) => error.includes("wrangler.toml") && error.includes("wrangler.jsonc")), `ambiguous discovery should name both files, got ${JSON.stringify(ambiguousReport.errors)}`);
  assert(ambiguousReport.wrangler_config === undefined, `ambiguous discovery leaves wrangler_config absent, got ${JSON.stringify(ambiguousReport.wrangler_config)}`);

  const explicitPath = path.join(fixture.root, "explicit.jsonc");
  writeJson(explicitPath, { name: "fixture", assets: { directory: "dist" } });
  const explicit = runVerifyInputs({ ...fixture.inputs, wranglerConfigPath: explicitPath }, path.join(fixture.root, "report-explicit.json"));
  const explicitReport = readReport(explicit);
  assert(explicit.status === 0 && explicitReport.verdict === "PASS", `explicit flag should win over discovery, got ${JSON.stringify(explicitReport.errors)}`);
  assert(explicitReport.wrangler_config?.status === "checked" && explicitReport.wrangler_config?.path === explicitPath, "checked report should name the explicit path");

  const missingPath = path.join(fixture.root, "missing.jsonc");
  const missing = runVerifyInputs({ ...fixture.inputs, wranglerConfigPath: missingPath }, path.join(fixture.root, "report-missing.json"));
  const missingReport = readReport(missing);
  assert(missing.status === 1, `missing explicit config should exit 1, stderr ${missing.stderr}`);
  assert(missingReport.errors.some((error) => error.includes("Declared Wrangler config is missing")), `missing explicit config should be named, got ${JSON.stringify(missingReport.errors)}`);
  assert(missingReport.wrangler_config === undefined, `selection failure leaves wrangler_config absent, got ${JSON.stringify(missingReport.wrangler_config)}`);
  cleanup(fixture);
});

test("the redirect-continuity-verify step discovers wrangler.toml without a flag", () => {
  const manifest = loadYaml(fs.readFileSync(EXTENSION_MANIFEST, "utf8")) as { phases: Array<{ name: string; inputs?: Record<string, string> }> };
  const step = manifest.phases.find((phase) => phase.name === "redirect-continuity-verify");
  assert(step !== undefined, "redirect-continuity-verify step should exist in the extension manifest");
  const stepInputs = step.inputs ?? {};
  assert(!("wrangler_config_path" in stepInputs), "extension.yaml must not declare wrangler_config_path; discovery replaces the hard-coded path");
  const fixture = createTomlFixture();
  const flagFor: Record<string, string> = {
    existing_url_inventory_path: "--inventory",
    approved_redirect_map_path: "--approved",
    public_redirects_path: "--public-redirects",
    dist_root: "--dist-root",
    redirect_coverage_report_path: "--report",
  };
  const values: Record<string, string> = {
    existing_url_inventory_path: fixture.inputs.inventoryPath,
    approved_redirect_map_path: fixture.inputs.approvedMapPath,
    public_redirects_path: fixture.inputs.publicRedirectsPath,
    dist_root: fixture.inputs.distRoot,
    redirect_coverage_report_path: path.join(fixture.root, "report-extension.json"),
  };
  const args: string[] = [];
  for (const key of Object.keys(stepInputs)) {
    if (key === "redirect_coverage_report_path") continue;
    const flag = key === "wrangler_config_path" ? "--wrangler-config" : flagFor[key];
    const value = key === "wrangler_config_path" ? stepInputs[key] : values[key];
    if (flag === undefined || value === undefined) continue;
    args.push(flag, value);
  }
  assert(!args.includes("--wrangler-config"), "the step inputs must not produce a --wrangler-config flag");
  const result = runVerifyCli(args, values.redirect_coverage_report_path);
  const report = readReport(result);
  assert(result.status === 0, `extension-shaped invocation on a TOML-only site should exit 0, stderr ${result.stderr}`);
  assert(report.verdict === "PASS", `extension-shaped invocation should pass, got ${JSON.stringify(report.errors)}`);
  assert(report.wrangler_config?.status === "checked", `the step should report the discovered config as checked, got ${JSON.stringify(report.wrangler_config)}`);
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
  const inventory = buildInventory(crawlRoot, inventorySchema, bindingFor(crawlRoot, "https://example.com")) as unknown as SuppliedInventoryFile;
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/", "inventory should contain only crawled 200 URL");
  assert(inventory.sources[0].kind === "crawl" && inventory.sources[0].crawl_end === "2026-01-01T00-10-00Z", "crawl source record should retain the crawl end");
  assert(inventory.entries[0].found_in.includes("crawl"), "inventory entry should list the crawl label");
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
  assert(inventory.entries[0].source === "/old", "inventory source should omit the query string");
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
  assert((report.inventory as unknown as SuppliedInventoryFile).sources[0].crawl_end === "2026-10-13T00-10-00Z", "crawl source record should read the run the crawl returned");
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
  const cafe = inventory.entries.find((entry) => entry.source === "/caf%C3%A9");
  assert(cafe !== undefined, "serialized /caf%C3%A9 path should be present");
  const query = inventory.entries.find((entry) => entry.source === "/about");
  assert(query !== undefined, "query URL should collapse to its path-only source");
  assert(summary.raw_rows === 6 && summary.emitted_entries === 6 && summary.coalesced_rows === 0, "recorded crawl summary counts should match six emitted entries");
  const excludedTotal =
    Object.values(summary.excluded.status).reduce((sum, count) => sum + count, 0) +
    Object.values(summary.excluded["media-type"]).reduce((sum, count) => sum + count, 0) +
    summary.excluded.hashbang;
  assert(summary.raw_rows === excludedTotal + summary.coalesced_rows + summary.emitted_entries, "summary counts should balance");
  assert(summary.hashbang_urls.length === 0, "recorded crawl has no hashbang rows");
  const outputPath = path.join(root, "out", "inventory.json");
  assert(fs.existsSync(outputPath), "inventory file should be written");
  const written = JSON.parse(fs.readFileSync(outputPath, "utf8")) as { entries: { source: string }[] };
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
  assert(inventory.entries.some((entry) => entry.source === "/guide.pdf"), "PDF row should be kept");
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
  assert(inventory.entries[0].source === "/page", "coalesced path should be fragment-free");
  assert(summary.coalesced_rows === 1 && summary.emitted_entries === 1 && summary.raw_rows === 2, "coalesced row should count");
  const alone = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-anchor-alone-"));
  writeCrawl(alone, minimalCsv([minimalRow(`${SD_CONTROLLED_ORIGIN}/page#top`, "text/html")]));
  const lone = await runInventory(alone);
  assert(lone.inventory.entries.length === 1 && lone.inventory.entries[0].source === "/page", "anchor-only row should yield its fragment-free path");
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
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/store", "bare /store path should survive hashbang exclusion");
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
  const shared = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-shared-canon-"));
  writeCrawl(shared, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page?a=1`, "text/html", `${SD_CONTROLLED_ORIGIN}/page`),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/page?a=2`, "text/html", `${SD_CONTROLLED_ORIGIN}/page`),
  ]));
  const sharedMessage = await failureMessage(shared);
  assert(sharedMessage.includes("distinct query variants") && sharedMessage.includes("/page") && sharedMessage.includes("?a=1") && sharedMessage.includes("?a=2"), `same-canonical variants failure should name path and URLs, got ${JSON.stringify(sharedMessage)}`);
  fs.rmSync(html, { recursive: true, force: true });
  fs.rmSync(pdf, { recursive: true, force: true });
  fs.rmSync(shared, { recursive: true, force: true });
});

test("coverage basis names the eligible prior URL set", () => {
  const fixture = createFixture();
  const report = verifyRedirectContinuity(fixture.inputs);
  assert(report.coverage_basis.surface.includes("eligible prior HTML and PDF server paths"), `surface should name the eligible prior URL set without "crawled", got ${report.coverage_basis.surface}`);
  cleanup(fixture);
});

test("CLI prints the classification summary", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-cli-"));
  writeCrawl(root, fs.readFileSync(SD_CONTROLLED_CSV));
  const outputPath = path.join(root, "out", "inventory.json");
  const run = spawnSync(process.execPath, [INVENTORY_SCRIPT, "--target-url", SD_CONTROLLED_ORIGIN, "--run-id", "2026-10-13", "--crawl-root", path.join(root, "crawls", "2026-10-13"), "--output", outputPath], { encoding: "utf8", timeout: 60_000 });
  assert(run.status === 0, `CLI should exit 0, got status ${String(run.status)} stderr ${run.stderr}`);
  const line = JSON.parse(run.stdout.trim()) as { outputPath: string; summary: { raw_rows: number; emitted_entries: number; hashbang_urls: string[]; lists?: Array<{ label: string; collapsed: Record<string, string[]>; hashbang_rows: string[] }> } };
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
    const inventory = JSON.parse(fs.readFileSync(outputPath, "utf8")) as { origin: string; sources: Array<{ crawl_end?: string }>; entries: unknown[] };
    assert(inventory.origin === "https://modernmedicalfl.com", `inventory should carry the recorded origin, got ${inventory.origin}`);
    assert(inventory.sources[0].crawl_end === "2026-10-18T06-38-43Z", `crawl source record should carry the recorded crawl_end, got ${JSON.stringify(inventory.sources)}`);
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

// --- supplied-url inventory criterion tests ---------------------------------

interface SuppliedSourceRecord {
  kind: string;
  label: string;
  path: string;
  sha256?: string;
  run_id?: string;
  crawl_end?: string;
  kept: number;
  collapsed: number;
  refused: number;
}

interface SuppliedInventoryFile {
  version: string;
  origin: string;
  sources: SuppliedSourceRecord[];
  entries: Array<{ source: string; found_in: string[] }>;
}

const sha256File = (filePath: string): string => createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

const writeUrlList = (root: string, name: string, lines: string[]): string => {
  const listPath = path.join(root, name);
  fs.writeFileSync(listPath, `${lines.join("\n")}\n`, "utf8");
  return listPath;
};

const runInventoryCli = (args: string[]): { status: number | null; stdout: string; stderr: string } => {
  const run = spawnSync(process.execPath, [INVENTORY_SCRIPT, ...args], { encoding: "utf8", timeout: 60_000 });
  return { status: run.status, stdout: run.stdout ?? "", stderr: run.stderr ?? "" };
};

const readInventoryFile = (outputPath: string): SuppliedInventoryFile =>
  JSON.parse(fs.readFileSync(outputPath, "utf8")) as SuppliedInventoryFile;

test("supplied list run builds entries and source record without crawling", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-list-basic-"));
  const listPath = writeUrlList(root, "wayback.txt", ["/a", "/b", "/a"]);
  const outputPath = path.join(root, "out", "inventory.json");
  const run = runInventoryCli(["--url-list", `wayback=${listPath}`, "--origin", "https://example.com", "--output", outputPath]);
  assert(run.status === 0, `list run should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const inventory = readInventoryFile(outputPath);
  assert(inventory.origin === "https://example.com", `origin should come from --origin, got ${inventory.origin}`);
  assert(inventory.entries.length === 2, `distinct paths should give two entries, got ${JSON.stringify(inventory.entries)}`);
  for (const entry of inventory.entries) {
    assert(entry.found_in.length === 1 && entry.found_in[0] === "wayback", `entry ${entry.source} should list only wayback, got ${JSON.stringify(entry.found_in)}`);
  }
  const record = inventory.sources.find((source) => source.kind === "list");
  assert(record !== undefined, "a list source record should exist");
  assert(record.label === "wayback" && record.path === listPath, `source record should carry label and file path, got ${JSON.stringify(record)}`);
  assert(record.sha256 === sha256File(listPath), `source record should carry the file sha256, got ${record.sha256}`);
  assert(record.kept === 3 && record.collapsed === 1 && record.refused === 0, `source record counts should be kept=3 collapsed=1 refused=0, got ${JSON.stringify(record)}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("list rows fold http, https and the www twin into the origin and offenders stop the run", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-list-fold-"));
  const foldPath = writeUrlList(root, "fold.txt", ["http://example.com/a", "https://www.example.com/a", "/a"]);
  const foldOut = path.join(root, "out", "fold.json");
  const fold = runInventoryCli(["--url-list", `wayback=${foldPath}`, "--origin", "https://example.com", "--output", foldOut]);
  assert(fold.status === 0, `fold run should exit 0, got ${String(fold.status)} stderr ${fold.stderr}`);
  const inventory = readInventoryFile(foldOut);
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/a", `three folded rows should give one /a entry, got ${JSON.stringify(inventory.entries)}`);
  const badPath = writeUrlList(root, "bad.txt", ["/a", "https://other.com/b", "not a url"]);
  const badOut = path.join(root, "out", "bad.json");
  const bad = runInventoryCli(["--url-list", `wayback=${badPath}`, "--origin", "https://example.com", "--output", badOut]);
  assert(bad.status !== 0, `offender run should fail, got exit ${String(bad.status)}`);
  assert(bad.stderr.includes("https://other.com/b"), `failure should name the off-origin row, got ${bad.stderr}`);
  assert(bad.stderr.includes("not a url"), `failure should name the malformed line, got ${bad.stderr}`);
  assert(!fs.existsSync(badOut), "offender run must not write an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

test("list query variants and repeated slashes collapse with originals in the summary", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-list-collapse-"));
  const listPath = writeUrlList(root, "variants.txt", ["/p?id=1", "/p?id=2", "/p", "/a//b", "/a/b"]);
  const outputPath = path.join(root, "out", "inventory.json");
  const run = runInventoryCli(["--url-list", `wayback=${listPath}`, "--origin", "https://example.com", "--output", outputPath]);
  assert(run.status === 0, `collapse run should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const inventory = readInventoryFile(outputPath);
  const sources = inventory.entries.map((entry) => entry.source).sort();
  assert(sources.join(",") === "/a/b,/p", `collapsed entries should be /a/b and /p, got ${sources.join(",")}`);
  const summary = JSON.parse(run.stdout.trim()) as { lists?: Array<{ label: string; collapsed?: Record<string, string[]>; hashbang_rows?: string[] }> };
  const collapsed = JSON.stringify(summary.lists?.map((list) => list.collapsed) ?? summary);
  assert(collapsed.includes("/p?id=1") && collapsed.includes("/p?id=2") && collapsed.includes("/a//b"), `summary should list collapsed originals /p?id=1, /p?id=2 and /a//b, got ${run.stdout}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("source requirement and origin validation refuse with named causes", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-list-refusals-"));
  const listPath = writeUrlList(root, "one.txt", ["/a"]);
  const emptyPath = writeUrlList(root, "empty.txt", []);
  const outFor = (name: string): string => path.join(root, "out", name);
  const noSource = runInventoryCli(["--output", outFor("none.json")]);
  assert(noSource.status !== 0 && !fs.existsSync(outFor("none.json")), `no-source run should fail without output, got ${String(noSource.status)}`);
  assert(noSource.stderr.length > 0, `no-source run should name the cause, got ${JSON.stringify(noSource.stderr)}`);
  const noOrigin = runInventoryCli(["--url-list", `wayback=${listPath}`, "--output", outFor("no-origin.json")]);
  assert(noOrigin.status !== 0 && !fs.existsSync(outFor("no-origin.json")), `list without --origin should fail, got ${String(noOrigin.status)}`);
  assert(noOrigin.stderr.includes("origin"), `missing-origin failure should name origin, got ${noOrigin.stderr}`);
  const pathOrigin = runInventoryCli(["--url-list", `wayback=${listPath}`, "--origin", "https://example.com/x", "--output", outFor("path-origin.json")]);
  assert(pathOrigin.status !== 0 && !fs.existsSync(outFor("path-origin.json")), `origin with a path should fail, got ${String(pathOrigin.status)}`);
  assert(pathOrigin.stderr.includes("https://example.com/x"), `path-origin failure should name the given origin, got ${pathOrigin.stderr}`);
  const empty = runInventoryCli(["--url-list", `wayback=${emptyPath}`, "--origin", "https://example.com", "--output", outFor("empty.json")]);
  assert(empty.status !== 0 && !fs.existsSync(outFor("empty.json")), `empty list should fail, got ${String(empty.status)}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("crawl and list merge into the union with both labels on shared paths", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-merge-"));
  writeCrawl(root, minimalCsv([
    minimalRow(`${SD_CONTROLLED_ORIGIN}/a`, "text/html"),
    minimalRow(`${SD_CONTROLLED_ORIGIN}/b`, "text/html"),
  ]));
  const listPath = writeUrlList(root, "wayback.txt", ["/b", "/c"]);
  const outputPath = path.join(root, "out", "inventory.json");
  const run = runInventoryCli([
    "--target-url", SD_CONTROLLED_ORIGIN,
    "--run-id", "2026-10-13",
    "--crawl-root", runDirOf(root),
    "--url-list", `wayback=${listPath}`,
    "--origin", SD_CONTROLLED_ORIGIN,
    "--output", outputPath,
  ]);
  assert(run.status === 0, `union run should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const inventory = readInventoryFile(outputPath);
  const bySource = new Map(inventory.entries.map((entry) => [entry.source, entry.found_in]));
  assert(bySource.size === 3 && bySource.has("/a") && bySource.has("/b") && bySource.has("/c"), `union should hold /a, /b and /c, got ${JSON.stringify(inventory.entries)}`);
  assert((bySource.get("/a") ?? []).join(",") === "crawl", `/a should list only crawl, got ${JSON.stringify(bySource.get("/a"))}`);
  assert((bySource.get("/c") ?? []).join(",") === "wayback", `/c should list only wayback, got ${JSON.stringify(bySource.get("/c"))}`);
  const shared = (bySource.get("/b") ?? []).slice().sort();
  assert(shared.join(",") === "crawl,wayback", `/b should list both labels, got ${JSON.stringify(bySource.get("/b"))}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("prior map joins as prior-map label only for rule-emitting dispositions and refuses foreign origins", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-prior-map-"));
  const listPath = writeUrlList(root, "wayback.txt", ["/fresh"]);
  const mapPath = path.join(root, "approved.json");
  writeJson(mapPath, {
    version: "1.0.0",
    origin: "https://example.com",
    route_patterns: [],
    entries: [
      { source: "/a", disposition: "redirect", target: "/new-a", reason: "Moved to /new-a" },
      { source: "/b", disposition: "merged", target: "/b", reason: "Content merged into the same path" },
      { source: "/c", disposition: "external", target: "https://archive.example.com/c", reason: "Content lives on the archive host" },
      { source: "/d", disposition: "live-route" },
      { source: "/e", disposition: "excluded", confirmed: true, reason: "Intentionally removed" },
    ],
  });
  const outputPath = path.join(root, "out", "inventory.json");
  const run = runInventoryCli(["--url-list", `wayback=${listPath}`, "--origin", "https://example.com", "--prior-map", mapPath, "--output", outputPath]);
  assert(run.status === 0, `prior-map run should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const inventory = readInventoryFile(outputPath);
  const bySource = new Map(inventory.entries.map((entry) => [entry.source, entry.found_in]));
  for (const source of ["/a", "/b", "/c"]) {
    assert((bySource.get(source) ?? []).includes("prior-map"), `${source} should list prior-map, got ${JSON.stringify(bySource.get(source))}`);
  }
  assert(!bySource.has("/d") && !bySource.has("/e"), `live-route and excluded rows must not enter, got ${JSON.stringify(inventory.entries)}`);
  const record = inventory.sources.find((source) => source.kind === "prior-map");
  assert(record !== undefined && record.path === mapPath && record.sha256 === sha256File(mapPath), `prior-map source record should carry path and sha256, got ${JSON.stringify(record)}`);
  assert(record.kept === 3, `prior-map kept should count rule-emitting entries, got ${JSON.stringify(record)}`);
  const foreign = path.join(root, "foreign.json");
  writeJson(foreign, {
    version: "1.0.0",
    origin: "https://other.example.com",
    route_patterns: [],
    entries: [{ source: "/a", disposition: "redirect", target: "/new-a", reason: "Moved to /new-a" }],
  });
  const foreignOut = path.join(root, "out", "foreign.json");
  const refused = runInventoryCli(["--url-list", `wayback=${listPath}`, "--origin", "https://example.com", "--prior-map", foreign, "--output", foreignOut]);
  assert(refused.status !== 0, `foreign-origin prior map should fail, got ${String(refused.status)}`);
  assert(refused.stderr.includes("https://other.example.com") && refused.stderr.includes("https://example.com"), `failure should name both origins, got ${refused.stderr}`);
  assert(!fs.existsSync(foreignOut), "foreign prior map must not write an inventory");
  fs.rmSync(root, { recursive: true, force: true });
});

testAsync("list inventory runs the real propose freeze emit verify chain and a rerun keeps prior rules", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-chain-"));
  const pagesRoot = path.join(root, "website", "src", "pages");
  const distRoot = path.join(root, "website", "dist");
  const publicRedirects = path.join(root, "website", "public", "_redirects");
  fs.mkdirSync(pagesRoot, { recursive: true });
  fs.writeFileSync(path.join(pagesRoot, "index.astro"), "---\n---", "utf8");
  fs.writeFileSync(path.join(pagesRoot, "new.astro"), "---\n---", "utf8");
  fs.mkdirSync(path.join(distRoot, "new"), { recursive: true });
  fs.mkdirSync(path.join(distRoot, "new2"), { recursive: true });
  fs.writeFileSync(path.join(distRoot, "index.html"), "home", "utf8");
  fs.writeFileSync(path.join(distRoot, "new", "index.html"), "new", "utf8");
  fs.writeFileSync(path.join(distRoot, "new2", "index.html"), "new2", "utf8");
  const reportPath = path.join(root, "coverage.json");
  const scripts = {
    inventory: INVENTORY_SCRIPT,
    propose: path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/propose-map.ts"),
    review: path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/review-and-freeze.ts"),
    emit: path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/emit-map.ts"),
    verify: path.resolve(import.meta.dir, "./verify-redirect-continuity.ts"),
  };
  const runScript = (script: string, args: string[], label: string): string => {
    const run = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", timeout: 60_000 });
    assert(run.status === 0, `${label} should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
    return (run.stdout ?? "").trim();
  };
  const chain = (inventoryPath: string, decisionsAuthoring: string, approvedPath: string): void => {
    const decisionsJson = path.join(root, "mapping-decisions.json");
    const proposedPath = path.join(root, "proposed.json");
    runScript(scripts.propose, ["--inventory", inventoryPath, "--decisions-authoring", decisionsAuthoring, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--output", proposedPath], "propose");
    runScript(scripts.review, ["--inventory", inventoryPath, "--decisions-authoring", decisionsAuthoring, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--proposal-output", proposedPath, "--approved-output", approvedPath], "review-freeze");
    runScript(scripts.emit, ["--approved", approvedPath, "--output", publicRedirects, "--pages-root", pagesRoot], "emit");
    fs.copyFileSync(publicRedirects, path.join(distRoot, "_redirects"));
    const verifyOut = runScript(scripts.verify, ["--inventory", inventoryPath, "--approved", approvedPath, "--public-redirects", publicRedirects, "--dist-root", distRoot, "--report", reportPath], "verify");
    assert(verifyOut.startsWith("PASS"), `verify should report PASS, got ${verifyOut}`);
    const report = JSON.parse(fs.readFileSync(reportPath, "utf8")) as { verdict: string };
    assert(report.verdict === "PASS", `coverage report should be PASS, got ${JSON.stringify(report)}`);
  };
  const list1 = writeUrlList(root, "run1.txt", ["/", "/legacy1", "/retired"]);
  const inv1 = path.join(root, "inv1.json");
  runScript(scripts.inventory, ["--url-list", `wayback=${list1}`, "--origin", "https://example.com", "--output", inv1], "inventory run 1");
  const decisionsAuthoring = path.join(root, "mapping-decisions.yaml");
  fs.writeFileSync(decisionsAuthoring,
    "version: 1.0.0\ndecisions:\n  - source: /legacy1\n    disposition: redirect\n    target: /new/\n    reason: Moved to /new\n  - source: /retired\n    disposition: excluded\n    confirmed: true\n    reason: Retired page\n", "utf8");
  const approved1 = path.join(root, "approved-redirect-map.json");
  chain(inv1, decisionsAuthoring, approved1);
  const firstRules = fs.readFileSync(publicRedirects, "utf8");
  assert(firstRules.includes("/legacy1 /new/ 301"), `first run should emit the /legacy1 rule, got ${firstRules}`);
  assert(!firstRules.includes("/retired"), `excluded source should emit no rule, got ${firstRules}`);
  const list2 = writeUrlList(root, "run2.txt", ["/legacy2"]);
  const inv2 = path.join(root, "inv2.json");
  runScript(scripts.inventory, ["--url-list", `fresh=${list2}`, "--origin", "https://example.com", "--prior-map", approved1, "--output", inv2], "inventory run 2");
  fs.writeFileSync(decisionsAuthoring,
    "version: 1.0.0\ndecisions:\n  - source: /legacy1\n    disposition: redirect\n    target: /new/\n    reason: Moved to /new\n  - source: /retired\n    disposition: excluded\n    confirmed: true\n    reason: Retired page\n  - source: /legacy2\n    disposition: redirect\n    target: /new2/\n    reason: Moved to /new2\n", "utf8");
  const approved2 = path.join(root, "approved-redirect-map-2.json");
  chain(inv2, decisionsAuthoring, approved2);
  const secondRules = fs.readFileSync(publicRedirects, "utf8");
  assert(secondRules.includes("/legacy1 /new/ 301"), `second run should keep the first-run /legacy1 rule, got ${secondRules}`);
  assert(secondRules.includes("/legacy2 /new2/ 301"), `second run should emit the new /legacy2 rule, got ${secondRules}`);
  fs.rmSync(root, { recursive: true, force: true });
});

// --- reasoned-map criterion tests -------------------------------------------

const REVIEW_SCRIPT = path.resolve(import.meta.dir, "../../dev-build-redirects/scripts/review-and-freeze.ts");

interface FanInSourceRow {
  source: string;
  disposition: string;
  reason: string;
}

interface FanInRow {
  target: string;
  count: number;
  share_of_all: number;
  share_of_redirected: number;
  sources: FanInSourceRow[];
}

interface ResultLine {
  fan_in?: FanInRow[];
  live_routes?: string[];
}

const parseResultLine = (stdout: string): ResultLine => JSON.parse(stdout.trim()) as ResultLine;

const runRedirectCli = (script: string, args: string[]): { status: number | null; stdout: string; stderr: string } => {
  const run = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", timeout: 60_000 });
  return { status: run.status, stdout: run.stdout ?? "", stderr: run.stderr ?? "" };
};

const writeAuthoring = (filePath: string, decisions: Array<Record<string, unknown>>): void => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `version: 1.0.0\ndecisions: ${JSON.stringify(decisions)}\n`, "utf8");
};

const writeListInventory = (filePath: string, origin: string, sources: string[]): void =>
  writeJson(filePath, {
    version: "1.1.0",
    origin,
    sources: [{ kind: "list", label: "fixture", path: "fixture-list", sha256: "0".repeat(64), kept: sources.length, collapsed: 0, refused: 0 }],
    entries: sources.map((source) => ({ source, found_in: ["fixture"] })),
  });

const writePages = (pagesRoot: string, routes: string[]): void => {
  for (const route of routes) {
    const relative = route === "/" ? "index.astro" : `${route.replace(/^\//, "").replace(/\/$/, "")}.astro`;
    const filePath = path.join(pagesRoot, relative);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, "---\n---", "utf8");
  }
};

test("reasonless rule-emitting decisions are refused with every source listed", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-reason-refusal-"));
  const inventoryPath = path.join(root, "inventory.json");
  const authoringPath = path.join(root, "mapping-decisions.yaml");
  const decisionsJson = path.join(root, "mapping-decisions.json");
  const pagesRoot = path.join(root, "src", "pages");
  writeListInventory(inventoryPath, "https://example.com", ["/a", "/b", "/c", "/live"]);
  writeAuthoring(authoringPath, [
    { source: "/a", disposition: "redirect", target: "/" },
    { source: "/b", disposition: "merged", target: "/" },
    { source: "/c", disposition: "external", target: "https://archive.example.com/c" },
    { source: "/live", disposition: "live-route" },
  ]);
  writePages(pagesRoot, ["/", "/live"]);
  const run = runRedirectCli(PROPOSE_SCRIPT, ["--inventory", inventoryPath, "--decisions-authoring", authoringPath, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--output", path.join(root, "proposed.json")]);
  assert(run.status !== 0, `reasonless decisions must be refused, got exit ${String(run.status)}`);
  for (const source of ["/a", "/b", "/c"]) {
    assert(run.stderr.includes(source), `refusal should name the reasonless source ${source}, got ${run.stderr}`);
  }
  assert(!run.stderr.includes("Schema validation failed"), `refusal should precede schema validation, got ${run.stderr}`);
  assert(!fs.existsSync(decisionsJson), "a refused decisions file must not materialize a canonical JSON");
  writeAuthoring(authoringPath, [
    { source: "/a", disposition: "redirect", target: "/", reason: "Moved home" },
    { source: "/b", disposition: "merged", target: "/", reason: "Merged into home" },
    { source: "/c", disposition: "external", target: "https://archive.example.com/c", reason: "Moved off site" },
    { source: "/live", disposition: "live-route" },
  ]);
  const approvedPath = path.join(root, "approved.json");
  const ok = runRedirectCli(REVIEW_SCRIPT, ["--inventory", inventoryPath, "--decisions-authoring", authoringPath, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--proposal-output", path.join(root, "proposed.json"), "--approved-output", approvedPath]);
  assert(ok.status === 0, `reasoned decisions should propose and freeze, got ${String(ok.status)} stderr ${ok.stderr}`);
  assert(fs.existsSync(approvedPath), "reasoned decisions should produce an approved map");
  fs.rmSync(root, { recursive: true, force: true });
});

test("an excluded row without reason or confirmation still fails at materialization", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-exclusion-reason-"));
  const authoringPath = path.join(root, "mapping-decisions.yaml");
  writeAuthoring(authoringPath, [{ source: "/gone", disposition: "excluded" }]);
  expectThrow(() => materializeMappingDecisions(authoringPath, path.join(root, "out.json")), "Schema validation failed");
  writeAuthoring(authoringPath, [{ source: "/gone", disposition: "excluded", confirmed: true }]);
  expectThrow(() => materializeMappingDecisions(authoringPath, path.join(root, "out.json")), "Schema validation failed");
  writeAuthoring(authoringPath, [{ source: "/gone", disposition: "excluded", confirmed: true, reason: "Intentionally removed" }]);
  const canonical = materializeMappingDecisions(authoringPath, path.join(root, "kept.json"));
  assert(canonical.decisions.length === 1 && canonical.decisions[0].reason === "Intentionally removed", "a complete excluded row materializes with its reason");
  fs.rmSync(root, { recursive: true, force: true });
});

test("proposal and freeze result lines carry the fan-in view and live-route sources", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-fan-in-"));
  const inventoryPath = path.join(root, "inventory.json");
  const authoringPath = path.join(root, "mapping-decisions.yaml");
  const decisionsJson = path.join(root, "mapping-decisions.json");
  const pagesRoot = path.join(root, "src", "pages");
  const redirectSources = ["/r1", "/r2", "/r3", "/r4", "/r5", "/r6", "/r7", "/r8"];
  writeListInventory(inventoryPath, "https://example.com", [...redirectSources, "/", "/about"]);
  writeAuthoring(authoringPath, redirectSources.map((source) => ({
    source,
    disposition: "redirect",
    target: "/",
    reason: `${source} folded into the home page`,
  })));
  writePages(pagesRoot, ["/", "/about"]);
  const proposeOut = runRedirectCli(PROPOSE_SCRIPT, ["--inventory", inventoryPath, "--decisions-authoring", authoringPath, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--output", path.join(root, "proposed.json")]);
  assert(proposeOut.status === 0, `proposal should exit 0, got ${String(proposeOut.status)} stderr ${proposeOut.stderr}`);
  const proposed = parseResultLine(proposeOut.stdout);
  const fanIn = proposed.fan_in ?? [];
  const home = fanIn.find((row) => row.target === "/");
  assert(home !== undefined, `proposal fan_in should list target /, got ${proposeOut.stdout}`);
  assert(home.count === 8, `target / should count 8 sources, got ${home.count}`);
  assert(home.share_of_all === 0.8, `share_of_all should be 0.8, got ${home.share_of_all}`);
  assert(home.share_of_redirected === 1, `share_of_redirected should be 1, got ${home.share_of_redirected}`);
  assert(home.sources.length === 8, `target / should list its 8 sources, got ${home.sources.length}`);
  for (const row of home.sources) {
    assert(row.disposition === "redirect", `fan-in source ${row.source} should carry its disposition, got ${row.disposition}`);
    assert(row.reason === `${row.source} folded into the home page`, `fan-in source ${row.source} should carry its reason, got ${row.reason}`);
  }
  const liveRoutes = proposed.live_routes ?? [];
  assert(liveRoutes.length === 2 && liveRoutes.includes("/") && liveRoutes.includes("/about"), `live_routes should list / and /about, got ${JSON.stringify(liveRoutes)}`);
  const reviewOut = runRedirectCli(REVIEW_SCRIPT, ["--inventory", inventoryPath, "--decisions-authoring", authoringPath, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--proposal-output", path.join(root, "proposed.json"), "--approved-output", path.join(root, "approved.json")]);
  assert(reviewOut.status === 0, `freeze should exit 0, got ${String(reviewOut.status)} stderr ${reviewOut.stderr}`);
  const frozen = parseResultLine(reviewOut.stdout);
  const frozenHome = (frozen.fan_in ?? []).find((row) => row.target === "/");
  assert(frozenHome !== undefined && frozenHome.count === 8 && frozenHome.share_of_all === 0.8 && frozenHome.share_of_redirected === 1, `freeze result should carry the same fan-in row, got ${reviewOut.stdout}`);
  assert((frozen.live_routes ?? []).length === 2, `freeze result should list the 2 live-route sources, got ${reviewOut.stdout}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("the fan-in view lists targets largest count first and carries external targets", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-fan-order-"));
  const inventoryPath = path.join(root, "inventory.json");
  const authoringPath = path.join(root, "mapping-decisions.yaml");
  const decisionsJson = path.join(root, "mapping-decisions.json");
  const pagesRoot = path.join(root, "src", "pages");
  writeListInventory(inventoryPath, "https://example.com", ["/a1", "/a2", "/a3", "/b1", "/b2", "/x1", "/retired", "/live"]);
  writeAuthoring(authoringPath, [
    { source: "/a1", disposition: "redirect", target: "/a", reason: "Moved to /a" },
    { source: "/a2", disposition: "merged", target: "/a", reason: "Merged into /a" },
    { source: "/a3", disposition: "redirect", target: "/a", reason: "Moved to /a" },
    { source: "/b1", disposition: "redirect", target: "/b", reason: "Moved to /b" },
    { source: "/b2", disposition: "redirect", target: "/b", reason: "Moved to /b" },
    { source: "/x1", disposition: "external", target: "https://archive.example.com/x", reason: "Moved off site" },
    { source: "/retired", disposition: "excluded", confirmed: true, reason: "Intentionally removed" },
  ]);
  writePages(pagesRoot, ["/a", "/b", "/live"]);
  const proposeOut = runRedirectCli(PROPOSE_SCRIPT, ["--inventory", inventoryPath, "--decisions-authoring", authoringPath, "--decisions-json", decisionsJson, "--pages-root", pagesRoot, "--output", path.join(root, "proposed.json")]);
  assert(proposeOut.status === 0, `proposal should exit 0, got ${String(proposeOut.status)} stderr ${proposeOut.stderr}`);
  const fanIn = parseResultLine(proposeOut.stdout).fan_in ?? [];
  const targets = fanIn.map((row) => row.target);
  assert(targets.join(",") === "/a,/b,https://archive.example.com/x", `fan-in should list targets largest count first, got ${targets.join(",")}`);
  assert(fanIn[0].count === 3 && fanIn[1].count === 2 && fanIn[2].count === 1, `fan-in counts should be 3, 2, 1, got ${JSON.stringify(fanIn.map((row) => row.count))}`);
  const external = fanIn[2];
  assert(external.sources.length === 1 && external.sources[0].source === "/x1" && external.sources[0].disposition === "external", `external target should carry its row, got ${JSON.stringify(external)}`);
  assert(external.sources[0].reason === "Moved off site", `external row should carry its reason, got ${JSON.stringify(external.sources[0])}`);
  const everySource = fanIn.flatMap((row) => row.sources.map((sourceRow) => sourceRow.source));
  assert(!everySource.includes("/retired") && !everySource.includes("/live"), `excluded and live-route sources stay out of fan_in, got ${everySource.join(",")}`);
  fs.rmSync(root, { recursive: true, force: true });
});

const deployedEntry = (entry: RedirectEntry): RedirectEntry => entry;

const deployedMap = (entries: RedirectEntry[]): RedirectMap => ({
  version: "1.0.0",
  origin: "https://canon.example.com",
  route_patterns: [],
  entries,
});

const CANON = "canon.example.com";
const ALIAS = "www.canon.example.com";

testAsync("deployed verdict judges redirect and merged row hops", async () => {
  const mod = await loadDeployedModule();
  const map = deployedMap([
    deployedEntry({ source: "/old", disposition: "redirect", target: "/new", reason: "Moved" }),
    deployedEntry({ source: "/joined", disposition: "merged", target: "/united", reason: "Merged" }),
    deployedEntry({ source: "/q", disposition: "redirect", target: "/new?x=1", reason: "Moved with query" }),
    deployedEntry({ source: "/blog/", disposition: "redirect", target: "/news", reason: "Twin is a live page" }),
    deployedEntry({ source: "/blog", disposition: "live-route" }),
  ]);
  const requests = mod.buildDeployedRedirectRequests({ map, canonical_host: CANON, declared_hosts: [] });
  const rowUrls = requests.filter((request) => request.kind === "row").map((request) => request.url);
  assert(rowUrls.includes(`https://${CANON}/old`) && rowUrls.includes(`https://${CANON}/old/`), `both emitted forms of /old must be requested, got ${JSON.stringify(rowUrls)}`);
  assert(rowUrls.includes(`https://${CANON}/joined`) && rowUrls.includes(`https://${CANON}/joined/`), `both emitted forms of /joined must be requested, got ${JSON.stringify(rowUrls)}`);
  assert(rowUrls.includes(`https://${CANON}/blog/`), `the remaining emitted form of /blog/ must be requested, got ${JSON.stringify(rowUrls)}`);
  const blogRowRequests = requests.filter((request) => request.url === `https://${CANON}/blog`);
  assert(blogRowRequests.length === 1 && blogRowRequests[0].disposition === "live-route", `live-route /blog must be requested once as its own row, not as a twin of /blog/, got ${JSON.stringify(blogRowRequests)}`);
  const verdictFor = (url: string, hops: Array<{ status: number; location?: string }>) =>
    mod.deployedRedirectVerdict({
      map,
      canonical_host: CANON,
      declared_hosts: [],
      observations: [{ url, hops }],
    });
  const passCase = verdictFor(`https://${CANON}/old`, [
    { status: 301, location: "/new" },
    { status: 200 },
  ]);
  assert(passCase.verdict === "PASS", `one 301 to the exact target answering 200 should pass, got ${JSON.stringify(passCase)}`);
  const mergedPass = verdictFor(`https://${CANON}/joined/`, [
    { status: 301, location: `https://${CANON}/united` },
    { status: 200 },
  ]);
  assert(mergedPass.verdict === "PASS", `merged row with absolute canonical Location should pass, got ${JSON.stringify(mergedPass)}`);
  const queryPass = verdictFor(`https://${CANON}/q`, [
    { status: 301, location: "/new?x=1" },
    { status: 200 },
  ]);
  assert(queryPass.verdict === "PASS", `query-bearing exact target should pass, got ${JSON.stringify(queryPass)}`);
  const failCases: Array<[string, Array<{ status: number; location?: string }>]> = [
    ["302", [{ status: 302, location: "/new" }, { status: 200 }]],
    ["307", [{ status: 307, location: "/new" }, { status: 200 }]],
    ["non-exact slash Location", [{ status: 301, location: "/new/" }, { status: 200 }]],
    ["second hop", [{ status: 301, location: "/new" }, { status: 301, location: "/new2" }, { status: 200 }]],
    ["target 404", [{ status: 301, location: "/new" }, { status: 404 }]],
    ["missing rule direct 200", [{ status: 200 }]],
  ];
  for (const [label, hops] of failCases) {
    const verdict = verdictFor(`https://${CANON}/old`, hops);
    assert(verdict.verdict === "FAIL", `${label} should fail, got ${JSON.stringify(verdict)}`);
    const entry = verdict.urls[0];
    assert(entry.url === `https://${CANON}/old` && entry.result === "fail", `failing URL must be named with its result, got ${JSON.stringify(entry)}`);
    assert(JSON.stringify(entry.hops) === JSON.stringify(hops), `failing entry must list its observed hops, got ${JSON.stringify(entry)}`);
  }
});

testAsync("deployed verdict judges external, live-route and excluded rows", async () => {
  const mod = await loadDeployedModule();
  const map = deployedMap([
    deployedEntry({ source: "/out", disposition: "external", target: "https://outside.example.com/out", reason: "Moved off site" }),
    deployedEntry({ source: "/same", disposition: "external", target: "https://outside.example.com/same", reason: "Moved off site" }),
    deployedEntry({ source: "/keep", disposition: "live-route" }),
    deployedEntry({ source: "/gone", disposition: "excluded", confirmed: true, reason: "Retired" }),
  ]);
  const verdict = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [],
    observations: [
      { url: `https://${CANON}/out`, hops: [{ status: 301, location: "https://outside.example.com/out" }, { status: 404 }] },
      { url: `https://${CANON}/out/`, hops: [{ status: 301, location: "https://outside.example.com/out" }, { status: 500 }] },
      { url: `https://${CANON}/same`, hops: [{ status: 301, location: "https://outside.example.com/same" }] },
      { url: `https://${CANON}/same/`, hops: [{ status: 301, location: "https://outside.example.com/same" }] },
      { url: `https://${CANON}/keep`, hops: [{ status: 200 }] },
      { url: `https://${CANON}/gone`, hops: [{ status: 200 }] },
      { url: `https://${CANON}/gone/`, hops: [{ status: 404 }] },
    ],
  });
  assert(verdict.verdict === "PASS", `external 301s, live-route 200 and recorded excluded rows should pass, got ${JSON.stringify(verdict)}`);
  const excluded = verdict.urls.filter((entry) => entry.row_source === "/gone");
  assert(excluded.every((entry) => entry.result === "recorded"), `excluded rows must be recorded never failed, got ${JSON.stringify(excluded)}`);
  const externalEntries = verdict.urls.filter((entry) => entry.disposition === "external");
  assert(externalEntries.length === 4 && externalEntries.every((entry) => entry.result === "pass"), `every external emitted form must pass, got ${JSON.stringify(externalEntries)}`);
  const liveRoute307 = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [],
    observations: [{ url: `https://${CANON}/keep`, hops: [{ status: 307, location: "/keep2" }, { status: 200 }] }],
  });
  assert(liveRoute307.verdict === "FAIL", `live-route answering 307 must fail, got ${JSON.stringify(liveRoute307)}`);
  const wrongLocation = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [],
    observations: [{ url: `https://${CANON}/out`, hops: [{ status: 301, location: "https://outside.example.com/other" }] }],
  });
  assert(wrongLocation.verdict === "FAIL", `external 301 to a different Location must fail, got ${JSON.stringify(wrongLocation)}`);
});

testAsync("deployed verdict judges host forms and not-observed URLs", async () => {
  const mod = await loadDeployedModule();
  const map = deployedMap([
    deployedEntry({ source: "/z-out", disposition: "external", target: "https://outside.example.com/z", reason: "Moved off site" }),
    deployedEntry({ source: "/m-joined", disposition: "merged", target: "/united", reason: "Merged" }),
    deployedEntry({ source: "/r-old", disposition: "redirect", target: "/new", reason: "Moved" }),
  ]);
  const requests = mod.buildDeployedRedirectRequests({ map, canonical_host: CANON, declared_hosts: [ALIAS] });
  const hostForms = requests.filter((request) => request.kind === "host-form").map((request) => request.url);
  assert(hostForms.includes(`http://${CANON}/`) && hostForms.includes(`https://${ALIAS}/`), `root host forms must be requested, got ${JSON.stringify(hostForms)}`);
  assert(hostForms.includes(`http://${CANON}/m-joined`) && hostForms.includes(`https://${ALIAS}/m-joined`), `sample source must be the first redirect or merged row by sorted source (/m-joined), got ${JSON.stringify(hostForms)}`);
  assert(!hostForms.some((url) => url.includes("/z-out")), `external rows must never be host-form samples, got ${JSON.stringify(hostForms)}`);
  const rootPass = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [ALIAS],
    observations: [
      { url: `http://${CANON}/`, hops: [{ status: 308, location: `https://${CANON}/` }, { status: 200 }] },
      { url: `http://${CANON}/m-joined`, hops: [{ status: 301, location: `https://${CANON}/m-joined` }, { status: 301, location: "/united" }, { status: 200 }] },
      { url: `https://${ALIAS}/`, hops: [{ status: 301, location: `https://${CANON}/` }, { status: 200 }] },
      { url: `https://${ALIAS}/m-joined`, hops: [{ status: 301, location: `https://${CANON}/m-joined` }, { status: 301, location: "/united" }, { status: 200 }] },
    ],
  });
  assert(rootPass.verdict === "PASS", `host-form chains through 301/308 ending at the canonical target should pass, got ${JSON.stringify(rootPass)}`);
  const hostEntries = rootPass.urls.filter((entry) => entry.row_source === "/m-joined" || entry.url === `http://${CANON}/` || entry.url === `https://${ALIAS}/`);
  assert(hostEntries.every((entry) => Array.isArray(entry.hops) && entry.hops.length > 0), `host-form hop counts must be recorded, got ${JSON.stringify(hostEntries)}`);
  const tempHop = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [ALIAS],
    observations: [{ url: `http://${CANON}/`, hops: [{ status: 302, location: `https://${CANON}/` }, { status: 200 }] }],
  });
  assert(tempHop.verdict === "FAIL", `a 302 host hop must fail, got ${JSON.stringify(tempHop)}`);
  const foreignEnd = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [ALIAS],
    observations: [{ url: `http://${CANON}/`, hops: [{ status: 301, location: `https://${CANON}/` }, { status: 301, location: "https://elsewhere.example.net/" }, { status: 200 }] }],
  });
  assert(foreignEnd.verdict === "FAIL", `a host-form chain ending on another host must fail, got ${JSON.stringify(foreignEnd)}`);
  const rootOnly = deployedMap([
    deployedEntry({ source: "/x", disposition: "external", target: "https://outside.example.com/x", reason: "Moved off site" }),
    deployedEntry({ source: "/live", disposition: "live-route" }),
  ]);
  const rootOnlyRequests = mod.buildDeployedRedirectRequests({ map: rootOnly, canonical_host: CANON, declared_hosts: [ALIAS] });
  const rootOnlyForms = rootOnlyRequests.filter((request) => request.kind === "host-form").map((request) => request.url);
  assert(JSON.stringify(rootOnlyForms.sort()) === JSON.stringify([`http://${CANON}/`, `https://${ALIAS}/`]), `a map without a same-site redirect or merged row samples roots only, got ${JSON.stringify(rootOnlyForms)}`);
  const unobserved = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [],
    observations: [
      { url: `https://${CANON}/r-old`, hops: [], error: "connect timeout" },
      { url: `https://${CANON}/r-old/`, hops: [{ status: 0 }] },
    ],
  });
  assert(unobserved.verdict === "FAIL", `unobservable URLs must fail, got ${JSON.stringify(unobserved)}`);
  assert(unobserved.urls.every((entry) => entry.result === "not observed"), `unobservable URLs must be named not observed, got ${JSON.stringify(unobserved.urls)}`);
  const excludedUnobserved = mod.deployedRedirectVerdict({
    map: deployedMap([deployedEntry({ source: "/gone", disposition: "excluded", confirmed: true, reason: "Retired" })]),
    canonical_host: CANON,
    declared_hosts: [],
    observations: [{ url: `https://${CANON}/gone`, hops: [], error: "connection refused" }],
  });
  assert(excludedUnobserved.verdict === "FAIL" && excludedUnobserved.urls[0].result === "not observed", `an excluded row that cannot be observed fails as not observed, got ${JSON.stringify(excludedUnobserved)}`);
});

testAsync("deployed check requests canonical HTTP root and sample without aliases", async () => {
  const mod: DeployedRedirectModule = await loadDeployedModule();
  const map: RedirectMap = deployedMap([
    deployedEntry({ source: "/old", disposition: "redirect", target: "/new", reason: "Moved" }),
  ]);
  const requests: ReturnType<DeployedRedirectModule["buildDeployedRedirectRequests"]> = mod.buildDeployedRedirectRequests({ map, canonical_host: CANON, declared_hosts: [] });
  const hostUrls: string[] = requests.filter((request) => request.kind === "host-form").map((request) => request.url);
  assert(JSON.stringify(hostUrls) === JSON.stringify([`http://${CANON}/`, `http://${CANON}/old`]), `canonical HTTP root and sample must be requested without aliases, got ${JSON.stringify(hostUrls)}`);
  const verdict: ReturnType<DeployedRedirectModule["deployedRedirectVerdict"]> = mod.deployedRedirectVerdict({
    map,
    canonical_host: CANON,
    declared_hosts: [],
    observations: [{ url: `http://${CANON}/`, hops: [{ status: 302, location: `https://${CANON}/` }, { status: 200 }] }],
  });
  assert(verdict.verdict === "FAIL" && verdict.urls[0].result === "fail", `a temporary canonical HTTP hop must fail, got ${JSON.stringify(verdict)}`);
});

const runOpenssl = (args: string[]): void => {
  const result = spawnSync("openssl", args, { encoding: "utf8", timeout: 30_000 });
  assert(result.status === 0, `openssl ${args.join(" ")} failed: ${result.stderr}`);
};

testAsync("verify-deployed-redirects CLI returns verdicts over local HTTP and TLS listeners", async () => {
  await loadDeployedModule();
  const http = await import("node:http");
  const https = await import("node:https");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "deployed-redirects-cli-"));
  const caKey = path.join(root, "ca.key");
  const caCrt = path.join(root, "ca.crt");
  runOpenssl(["req", "-x509", "-newkey", "rsa:2048", "-keyout", caKey, "-out", caCrt, "-days", "1", "-nodes", "-subj", "/CN=Fixture CA"]);
  const serverKey = path.join(root, "server.key");
  const serverCsr = path.join(root, "server.csr");
  const serverCrt = path.join(root, "server.crt");
  const sanFile = path.join(root, "san.ext");
  runOpenssl(["req", "-newkey", "rsa:2048", "-nodes", "-keyout", serverKey, "-out", serverCsr, "-subj", `/CN=${CANON}`]);
  fs.writeFileSync(sanFile, `subjectAltName=DNS:${CANON},DNS:${ALIAS},DNS:outside.example.com\n`);
  runOpenssl(["x509", "-req", "-in", serverCsr, "-CA", caCrt, "-CAkey", caKey, "-CAcreateserial", "-out", serverCrt, "-days", "1", "-extfile", sanFile]);
  const handler = (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse): void => {
    const host = String(request.headers.host ?? "").split(":")[0];
    const url = String(request.url ?? "/");
    const redirect = (status: number, location: string): void => { response.writeHead(status, { location }); response.end(); };
    const ok = (): void => { response.writeHead(200, { "content-type": "text/plain" }); response.end("ok"); };
    const canonRedirect = ["/old", "/old/"].includes(url) ? "/new" : (["/out", "/out/"].includes(url) ? "https://outside.example.com/out" : undefined);
    if (host === CANON && canonRedirect !== undefined) redirect(301, canonRedirect);
    else if (host === CANON && ["/new", "/live", "/"].includes(url)) ok();
    else if (host === ALIAS) redirect(301, `https://${CANON}${url === "/" ? "/" : url}`);
    else if (host === "outside.example.com") ok();
    else response.writeHead(404).end();
  };
  const httpHandler = (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse): void => {
    const url = String(request.url ?? "/");
    response.writeHead(301, { location: `https://${CANON}${url}` }).end();
  };
  const tlsServer = https.createServer({ key: fs.readFileSync(serverKey, "utf8"), cert: fs.readFileSync(serverCrt, "utf8") }, handler);
  const httpServer = http.createServer(httpHandler);
  await new Promise<void>((resolve) => tlsServer.listen(0, "127.0.0.1", resolve));
  await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
  const tlsPort = (tlsServer.address() as { port: number }).port;
  const httpPort = (httpServer.address() as { port: number }).port;
  const mapPath = path.join(root, "approved-map.json");
  writeJson(mapPath, deployedMap([
    deployedEntry({ source: "/old", disposition: "redirect", target: "/new", reason: "Moved" }),
    deployedEntry({ source: "/out", disposition: "external", target: "https://outside.example.com/out", reason: "Moved off site" }),
    deployedEntry({ source: "/live", disposition: "live-route" }),
  ]) as object);
  const pin = JSON.stringify({
    [CANON]: { ip: "127.0.0.1", https_port: tlsPort, http_port: httpPort, ca_file: caCrt },
    [ALIAS]: { ip: "127.0.0.1", https_port: tlsPort, ca_file: caCrt },
    "outside.example.com": { ip: "127.0.0.1", https_port: tlsPort, ca_file: caCrt },
  });
  try {
    const runCli = async (args: string[]): Promise<{ status: number | null; stdout: string; stderr: string }> => {
      const proc = Bun.spawn([process.execPath, DEPLOYED_VERIFY_SCRIPT, ...args], {
        env: { ...process.env, VERIFY_DEPLOYED_REDIRECTS_PIN: pin },
        stdout: "pipe",
        stderr: "pipe",
      });
      const stdout = await new Response(proc.stdout).text();
      const stderr = await new Response(proc.stderr).text();
      const status = await proc.exited;
      return { status, stdout, stderr };
    };
    const pass = await runCli(["--approved-map", mapPath, "--canonical-host", CANON, "--host", ALIAS, "--inventory", path.join(root, "inventory.json")]);
    assert(pass.status === 0, `passing map should exit 0, got ${String(pass.status)} stderr ${pass.stderr} stdout ${pass.stdout}`);
    const passVerdict = JSON.parse(pass.stdout) as { verdict: string; urls?: Array<{ result: string }>; next_step?: string };
    assert(passVerdict.verdict === "PASS", `passing map should print PASS verdict, got ${pass.stdout}`);
    assert(Array.isArray(passVerdict.urls) && passVerdict.urls.length > 0, `verdict JSON must list requested URLs, got ${pass.stdout}`);
    assert(typeof passVerdict.next_step === "string" && passVerdict.next_step.includes("inventory.json"), `verdict should name the inventory recrawl step, got ${pass.stdout}`);
    const failMapPath = path.join(root, "failing-map.json");
    writeJson(failMapPath, deployedMap([
      deployedEntry({ source: "/live", disposition: "redirect", target: "/new", reason: "Moved" }),
      deployedEntry({ source: "/old", disposition: "live-route" }),
    ]) as object);
    const fail = await runCli(["--approved-map", failMapPath, "--canonical-host", CANON]);
    assert(fail.status === 1, `failing map should exit 1, got ${String(fail.status)} stderr ${fail.stderr} stdout ${fail.stdout}`);
    const failVerdict = JSON.parse(fail.stdout) as { verdict: string; urls: Array<{ url: string; result: string }> };
    assert(failVerdict.verdict === "FAIL", `failing map should print FAIL, got ${fail.stdout}`);
    assert(failVerdict.urls.some((entry) => entry.url === `https://${CANON}/live` && entry.result === "fail"), `failing URLs must be named, got ${fail.stdout}`);
  } finally {
    tlsServer.close();
    httpServer.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// --- redirect-region criterion tests -----------------------------------------

const writeApproved = (root: string, name: string, map: RedirectMap): string => {
  const filePath = path.join(root, name);
  writeJson(filePath, map);
  return filePath;
};

const emitTo = (approvedPath: string, outputPath: string, pagesRoot: string): { status: number | null; stdout: string; stderr: string } => {
  const run = spawnSync(process.execPath, [EMIT_SCRIPT, "--approved", approvedPath, "--output", outputPath, "--pages-root", pagesRoot], { encoding: "utf8", timeout: 60_000 });
  return { status: run.status, stdout: run.stdout ?? "", stderr: run.stderr ?? "" };
};

const regionMapEntries = (): RedirectEntry[] => [
  { source: "/", disposition: "live-route" },
  { source: "/old", disposition: "redirect", target: "/new", reason: "Old page moved to /new" },
];

const REGION_LINES = "/old /new 301\n/old/ /new 301\n";

const FOREIGN = "# hand-maintained redirects\n\n/rewrite /page 200\n/blog/* /news 301\n/promo /sale 302\n/de /de/home 301 Language=de\nnot-a-rule\n";

test("region emission keeps foreign lines byte-exact above the first rule", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const outputPath = path.join(site.root, "public", "_redirects");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, FOREIGN, "utf8");
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  const run = emitTo(approved, outputPath, site.pagesRoot);
  assert(run.status === 0, `emit should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const content = fs.readFileSync(outputPath, "utf8");
  const expected = "# hand-maintained redirects\n\n" + regionBlock(REGION_LINES) + FOREIGN.slice("# hand-maintained redirects\n\n".length);
  assert(content === expected, `region should sit above the first rule and foreign bytes should be identical, got ${JSON.stringify(content)}`);
  const ruleFirst = "rule-first-redirects";
  fs.writeFileSync(outputPath, FOREIGN.slice("# hand-maintained redirects\n\n".length), "utf8");
  assert(emitTo(approved, outputPath, site.pagesRoot).status === 0, "emit on a rule-first file should exit 0");
  const head = regionBlock(REGION_LINES) + FOREIGN.slice("# hand-maintained redirects\n\n".length);
  assert(fs.readFileSync(outputPath, "utf8") === head, `a rule-first file should take the region at the top, got ${ruleFirst}`);
  fs.writeFileSync(outputPath, "# only comments\n# more comments\n", "utf8");
  assert(emitTo(approved, outputPath, site.pagesRoot).status === 0, "emit on a comments-only file should exit 0");
  assert(fs.readFileSync(outputPath, "utf8") === "# only comments\n# more comments\n" + regionBlock(REGION_LINES), "a comments-only file should end with the region");
  cleanupSite(site);
});

test("a second emission of the same map changes no byte", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const outputPath = path.join(site.root, "public", "_redirects");
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  const first = emitTo(approved, outputPath, site.pagesRoot);
  assert(first.status === 0, `first emit should exit 0, got ${String(first.status)} stderr ${first.stderr}`);
  const once = fs.readFileSync(outputPath, "utf8");
  assert(once.includes(REGION_BEGIN), `emitted file should carry the region begin marker, got ${JSON.stringify(once)}`);
  const second = emitTo(approved, outputPath, site.pagesRoot);
  assert(second.status === 0, `second emit should exit 0, got ${String(second.status)} stderr ${second.stderr}`);
  assert(fs.readFileSync(outputPath, "utf8") === once, "second emission must not change a byte");
  cleanupSite(site);
});

test("a missing or empty _redirects ends up holding the region only", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  const missingPath = path.join(site.root, "public", "_redirects");
  const run = emitTo(approved, missingPath, site.pagesRoot);
  assert(run.status === 0, `emit into a missing file should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  assert(fs.readFileSync(missingPath, "utf8") === regionBlock(REGION_LINES), `missing file should hold the region only, got ${JSON.stringify(fs.readFileSync(missingPath, "utf8"))}`);
  const emptyPath = path.join(site.root, "empty", "_redirects");
  fs.mkdirSync(path.dirname(emptyPath), { recursive: true });
  fs.writeFileSync(emptyPath, "", "utf8");
  assert(emitTo(approved, emptyPath, site.pagesRoot).status === 0, "emit into an empty file should exit 0");
  assert(fs.readFileSync(emptyPath, "utf8") === regionBlock(REGION_LINES), "empty file should hold the region only");
  cleanupSite(site);
});

test("a foreign line identical to a region rule stands and is no duplicate", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const outputPath = path.join(site.root, "public", "_redirects");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, "/old /new 301\n", "utf8");
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  const run = emitTo(approved, outputPath, site.pagesRoot);
  assert(run.status === 0, `emit should exit 0, got ${String(run.status)} stderr ${run.stderr}`);
  const emitted = fs.readFileSync(outputPath, "utf8");
  assert(emitted === regionBlock(REGION_LINES) + "/old /new 301\n", `the identical foreign line should stand, got ${JSON.stringify(emitted)}`);
  const report = verifyReport(site, regionMapEntries(), emitted);
  assert(report.verdict === "PASS", `an identical foreign rule should pass, got ${JSON.stringify(report.errors)}`);
  assert(!report.errors.some((error) => error.toLowerCase().includes("duplicate")), `no duplicate may be reported, got ${JSON.stringify(report.errors)}`);
  cleanupSite(site);
});

test("a same-source foreign rule with different content refuses emission before writing", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const outputPath = path.join(site.root, "public", "_redirects");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  for (const foreign of ["/old /elsewhere 301\n", "/old /new 302\n"]) {
    fs.writeFileSync(outputPath, foreign, "utf8");
    const run = emitTo(approved, outputPath, site.pagesRoot);
    assert(run.status !== 0, `emit must refuse ${foreign.trim()}, got exit 0`);
    assert(run.stderr.includes("/old /new 301"), `refusal should name the region line, got ${run.stderr}`);
    assert(run.stderr.includes(foreign.trim()), `refusal should name the foreign line, got ${run.stderr}`);
    assert(run.stderr.includes("redirect-map-review"), `refusal should point at redirect-map-review, got ${run.stderr}`);
    assert(fs.readFileSync(outputPath, "utf8") === foreign, "refused emission must leave the file unchanged");
  }
  const report = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + "/old /elsewhere 301\n");
  assert(report.errors.some((error) => error.toLowerCase().includes("duplicate")), `a same-source differing foreign rule should read as a duplicate, got ${JSON.stringify(report.errors)}`);
  cleanupSite(site);
});

test("foreign lines join no checks", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const foreign = [
    "/promo /sale 302",
    "/rewrite /page 200",
    "/de /de/home 301 Language=de",
    "old /y 301",
    "not-a-rule",
    "/fc1 /fc2 301",
    "/fc2 /fc3 301",
    "/dup /m 301",
    "/dup /m 301",
    "/blog/* /news 301",
  ].join("\n") + "\n";
  const report = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + foreign);
  assert(report.errors.length === 0, `foreign-only defects must not be judged, got ${JSON.stringify(report.errors)}`);
  assert(report.verdict === "PASS", "foreign-only file should pass");
  cleanupSite(site);
});

test("chains and loops through a region line are reported", () => {
  const entries: RedirectEntry[] = [
    { source: "/", disposition: "live-route" },
    { source: "/old", disposition: "redirect", target: "/new", reason: "Moved to /new" },
    { source: "/moved", disposition: "redirect", target: "/news/feature/", reason: "Moved to /news/feature" },
    { source: "/legacy", disposition: "redirect", target: "/docs/x/", reason: "Moved to /docs/x" },
    { source: "/vid", disposition: "redirect", target: "/media/9", reason: "Moved to /media/9" },
    { source: "/promo", disposition: "redirect", target: "/news/today/", reason: "Moved to /news/today" },
  ];
  const site = scratchSite({
    distFiles: { "index.html": "home", "new.html": "new", "news/feature/index.html": "f", "docs/x/index.html": "x", "media/9": "v", "news/today/index.html": "t" },
    pagesFiles: ["index.astro"],
  });
  const foreign = [
    "/into-region /old 301",
    "/news/feature/ /moved 301",
    "/docs/* /hub 301",
    "/media/:id /cdn 301",
    "/news/today/ /page 200",
  ].join("\n") + "\n";
  const errors = verifyErrors(site, entries, regionBlock(renderRedirects(scratchMap(entries)).content) + foreign);
  assert(errors.some((error) => error.includes("chain") && error.includes("/into-region")), `foreign-to-region chain should be reported, got ${JSON.stringify(errors)}`);
  assert(errors.some((error) => error.includes("loop") && error.includes("/moved")), `region-to-foreign loop should be reported, got ${JSON.stringify(errors)}`);
  assert(errors.some((error) => error.includes("chain") && error.includes("/legacy") && error.includes("/docs/x/")), `splat-matched region target should chain, got ${JSON.stringify(errors)}`);
  assert(errors.some((error) => error.includes("chain") && error.includes("/vid")), `placeholder-matched region target should chain, got ${JSON.stringify(errors)}`);
  assert(!errors.some((error) => error.includes("chain") && error.includes("/news/today/") && error.includes("/page")), `a foreign 200 rewrite must not be a hop, got ${JSON.stringify(errors)}`);
  cleanupSite(site);
});

test("the budget counts the whole file", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const statics = (count: number): string => Array.from({ length: count }, (_, index) => `/f${index} /new 301`).join("\n") + "\n";
  const overflow = verifyErrors(site, regionMapEntries(), regionBlock(REGION_LINES) + statics(1999));
  assert(overflow.some((error) => error.includes("2001 static")), `2001 whole-file static rules should fail the budget, got ${JSON.stringify(overflow.slice(0, 5))}`);
  const boundary = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + statics(1998));
  assert(boundary.verdict === "PASS", `2000 whole-file static rules should pass, got ${JSON.stringify(boundary.errors)}`);
  const dynamics = Array.from({ length: 101 }, (_, index) => `/d/:id/${index} /new 301`).join("\n") + "\n";
  const dynamicOverflow = verifyErrors(site, regionMapEntries(), regionBlock(REGION_LINES) + dynamics);
  assert(dynamicOverflow.some((error) => error.includes("101 dynamic")), `101 whole-file dynamic rules should fail the budget, got ${JSON.stringify(dynamicOverflow)}`);
  cleanupSite(site);
});

test("unclosed and repeated region markers refuse emission and fail verification naming the line", () => {
  const site = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  const outputPath = path.join(site.root, "public", "_redirects");
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const approved = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
  const cases: Array<{ name: string; content: string; line: string }> = [
    { name: "unclosed", content: `${REGION_BEGIN}\n/old /new 301\n`, line: "line 1" },
    { name: "repeated begin", content: `${regionBlock(REGION_LINES)}${REGION_BEGIN}\n/x /y 301\n${REGION_END}\n`, line: "line 5" },
    { name: "stray end", content: `${REGION_END}\n${regionBlock(REGION_LINES)}`, line: "line 1" },
  ];
  for (const { name, content, line } of cases) {
    fs.writeFileSync(outputPath, content, "utf8");
    const run = emitTo(approved, outputPath, site.pagesRoot);
    assert(run.status !== 0, `${name}: emit should refuse, got exit 0`);
    assert(run.stderr.includes(line), `${name}: emit refusal should name ${line}, got ${run.stderr}`);
    assert(fs.readFileSync(outputPath, "utf8") === content, `${name}: refused emission must leave the file unchanged`);
    const errors = verifyErrors(site, regionMapEntries(), content);
    assert(errors.some((error) => error.includes(line)), `${name}: verifier should name ${line}, got ${JSON.stringify(errors)}`);
  }
  cleanupSite(site);
});

test("emitter and verifier region markers stay identical", () => {
  const emitMarkers = emitMapModule as unknown as { REGION_BEGIN?: string; REGION_END?: string };
  const verifyMarkers = continuityModule as unknown as { REGION_BEGIN?: string; REGION_END?: string };
  assert(emitMarkers.REGION_BEGIN === "# tamdoma:redirects:begin" && emitMarkers.REGION_END === "# tamdoma:redirects:end", `emitter markers drifted: ${JSON.stringify({ begin: emitMarkers.REGION_BEGIN, end: emitMarkers.REGION_END })}`);
  assert(verifyMarkers.REGION_BEGIN === emitMarkers.REGION_BEGIN && verifyMarkers.REGION_END === emitMarkers.REGION_END, "verifier markers must equal the emitter's kept copy");
});

test("equivalent foreign rule fields preserve whitespace through emission and verification", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  try {
    const outputPath: string = path.join(site.root, "public", "_redirects");
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    const foreign: string = "/old\t /new  301\r\n";
    fs.writeFileSync(outputPath, foreign, "utf8");
    const approvedPath: string = writeApproved(site.root, "approved.json", scratchMap(regionMapEntries()));
    const run: ReturnType<typeof emitTo> = emitTo(approvedPath, outputPath, site.pagesRoot);
    assert(run.status === 0, `equivalent fields must emit successfully: ${run.stderr}`);
    const emitted: string = fs.readFileSync(outputPath, "utf8");
    assert(emitted === regionBlock(REGION_LINES) + foreign, "foreign whitespace must stay byte-exact");
    const report: ReturnType<typeof verifyReport> = verifyReport(site, regionMapEntries(), emitted);
    assert(report.verdict === "PASS", `equivalent fields must verify: ${JSON.stringify(report.errors)}`);
  } finally {
    cleanupSite(site);
  }
});

test("foreign splats match literal suffixes without collapsing placeholder path segments", () => {
  const cases: Array<{ pattern: string; target: string; file: string; chain: boolean }> = [
    { pattern: "/services/fillers/dermal*", target: "/services/fillers/dermal-filler/", file: "services/fillers/dermal-filler/index.html", chain: true },
    { pattern: "/docs/*", target: "/docs/", file: "docs/index.html", chain: true },
    { pattern: "/media/:id", target: "/media/", file: "media/index.html", chain: false },
    { pattern: "/media/:id", target: "/media/9/", file: "media/9/index.html", chain: false },
  ];
  for (const entry of cases) {
    const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home", [entry.file]: "target" }, pagesFiles: ["index.astro"] });
    try {
      const entries: RedirectEntry[] = [{ source: "/old", disposition: "redirect", target: entry.target, reason: "Moved" }];
      const report: ReturnType<typeof verifyReport> = verifyReport(site, entries, regionBlock(renderRedirects(scratchMap(entries)).content) + `${entry.pattern} /terminal 301\n`);
      const chained: boolean = report.errors.some((error: string): boolean => error.includes("chain") && error.includes("/old"));
      assert(chained === entry.chain, `${entry.pattern} against ${entry.target}: ${JSON.stringify(report.errors)}`);
      if (!entry.chain) assert(report.verdict === "PASS", `unmatched rule must pass: ${JSON.stringify(report.errors)}`);
    } finally {
      cleanupSite(site);
    }
  }
});

test("foreign fragment destinations stay valid and their path still participates in loops", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  try {
    const passing: ReturnType<typeof verifyReport> = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + "/page/ /page2/#fragment 301\n");
    assert(passing.verdict === "PASS", `foreign fragment must pass: ${JSON.stringify(passing.errors)}`);
    const loop: ReturnType<typeof verifyReport> = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + "/new /old#details 301\n");
    assert(loop.errors.some((error: string): boolean => error.includes("loop") && error.includes("/old")), `fragment-free path must reveal the region loop: ${JSON.stringify(loop.errors)}`);
  } finally {
    cleanupSite(site);
  }
});

test("a foreign redirect into an external region rule counts the terminal redirect hop", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home" }, pagesFiles: ["index.astro"] });
  try {
    const entries: RedirectEntry[] = [{ source: "/legacy.pdf", disposition: "external", target: "https://archive.example.com/legacy.pdf", reason: "Archived externally" }];
    const region: string = regionBlock(renderRedirects(scratchMap(entries)).content);
    const direct: ReturnType<typeof verifyReport> = verifyReport(site, entries, region);
    assert(direct.verdict === "PASS", `one external hop must pass: ${JSON.stringify(direct.errors)}`);
    const report: ReturnType<typeof verifyReport> = verifyReport(site, entries, region + "/incoming /legacy.pdf 302\n");
    assert(report.errors.some((error: string): boolean => error.includes("chain") && error.includes("/incoming") && error.includes("https://archive.example.com/legacy.pdf")), `terminal external hop must reveal the chain: ${JSON.stringify(report.errors)}`);
  } finally {
    cleanupSite(site);
  }
});

test("the full static and dynamic redirect allowances can coexist", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  try {
    const statics: string = Array.from({ length: 1998 }, (_, index: number): string => `/f${index} /new 301`).join("\n") + "\n";
    const dynamics: string = Array.from({ length: 100 }, (_, index: number): string => `/d${index}/:id /new 301`).join("\n") + "\n";
    const report: ReturnType<typeof verifyReport> = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + statics + dynamics);
    assert(report.verdict === "PASS", `2000 static plus 100 dynamic rules must pass: ${JSON.stringify(report.errors)}`);
  } finally {
    cleanupSite(site);
  }
});

test("foreign dynamic rules can start region chains with first-match precedence", () => {
  const site: ScratchSite = scratchSite({ distFiles: { "index.html": "home", "new.html": "new" }, pagesFiles: ["index.astro"] });
  try {
    const cases: Array<{ foreign: string; chain: boolean }> = [
      { foreign: "/legacy/* /old 301\n", chain: true },
      { foreign: "/legacy/:id /old 302\n", chain: true },
      { foreign: "/legacy/* /terminal 301\n/legacy/* /old 301\n", chain: false },
      { foreign: "/legacy/* /terminal 301\n/legacy/:id /old 301\n", chain: false },
      { foreign: "/legacy/keep /terminal 301\n/legacy/* /old 301\n", chain: true },
      { foreign: "/legacy/* /old 200\n", chain: false },
      { foreign: "/legacy/* /new 301\n", chain: false },
    ];
    for (const entry of cases) {
      const report: ReturnType<typeof verifyReport> = verifyReport(site, regionMapEntries(), regionBlock(REGION_LINES) + entry.foreign);
      const chained: boolean = report.errors.some((error: string): boolean => error.includes("chain") && error.includes("/legacy/") && error.includes("/old"));
      assert(chained === entry.chain, `${JSON.stringify(entry.foreign)}: ${JSON.stringify(report.errors)}`);
      if (!entry.chain) assert(report.verdict === "PASS", `non-region, dead or rewrite paths must pass: ${JSON.stringify(report.errors)}`);
    }
  } finally {
    cleanupSite(site);
  }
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
