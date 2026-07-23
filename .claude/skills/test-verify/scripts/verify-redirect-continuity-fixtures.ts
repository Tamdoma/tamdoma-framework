import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildInventory } from "../../test-audit-technical-seo/scripts/build-redirect-inventory";
import { renderRedirects } from "../../dev-build-redirects/scripts/emit-map";
import { buildProposedMap } from "../../dev-build-redirects/scripts/propose-map";
import { freezeRedirectMap } from "../../dev-build-redirects/scripts/review-and-freeze";
import type { RedirectMap } from "../../dev-build-redirects/scripts/redirect-contract";
import { verifyRedirectContinuity, type VerifyInputs } from "./verify-redirect-continuity";

const skillRoot = path.resolve(import.meta.dir, "..");
const inventorySchema = path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json");

let passed = 0;
let failed = 0;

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

interface Fixture {
  root: string;
  inputs: VerifyInputs;
  approved: RedirectMap;
}

const createFixture = (): Fixture => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-continuity-"));
  const approved = baseMap();
  const inventory = {
    version: "1.0.0",
    origin: approved.origin,
    entries: approved.entries.map((entry) => ({ source: entry.source, status: 200 })),
  };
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

test("unclassified crawled 200 fails", () => {
  const fixture = createFixture();
  const inventory = JSON.parse(fs.readFileSync(fixture.inputs.inventoryPath, "utf8")) as { entries: Array<{ source: string; status: number }> };
  inventory.entries.push({ source: "/missing", status: 200 });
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
  writeJson(fixture.inputs.inventoryPath, { version: "1.0.0", origin: fixture.approved.origin, entries: fixture.approved.entries.map((entry) => ({ source: entry.source, status: 200 })) });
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

test("file-like sources emit no slash variant", () => {
  const rendered = renderRedirects(baseMap());
  assert(rendered.attribution["/legacy.pdf"].length === 1, "file-like source should have one rule");
});

test("dynamic Astro routes remain explicit proposal patterns", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-proposal-"));
  const pagesRoot = path.join(root, "src", "pages");
  fs.mkdirSync(pagesRoot, { recursive: true });
  fs.writeFileSync(path.join(pagesRoot, "[slug].astro"), "---\n---", "utf8");
  writeJson(path.join(root, "inventory.json"), { version: "1.0.0", origin: "https://example.com", entries: [{ source: "/known", status: 200 }] });
  fs.writeFileSync(path.join(root, "decisions.yaml"), "version: 1.0.0\ndecisions: []\n", "utf8");
  const proposal = buildProposedMap({ inventoryPath: path.join(root, "inventory.json"), decisionsPath: path.join(root, "decisions.yaml"), pagesRoot });
  assert(proposal.route_patterns.includes("/[slug]"), "dynamic pattern should be recorded");
  assert(proposal.entries[0].disposition === "unresolved", "dynamic pattern must not imply a concrete live route");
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

test("SEO Spider inventory requires latest, manifest, raw export and keeps only 200", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "redirect-inventory-"));
  const crawlRoot = path.join(root, "crawls", "2026-01-01");
  const rawRoot = path.join(crawlRoot, "raw");
  fs.mkdirSync(rawRoot, { recursive: true });
  writeJson(path.join(root, "latest.json"), { path: "crawls/2026-01-01" });
  writeJson(path.join(crawlRoot, "manifest.json"), { site: "https://example.com", status: "complete", files: [{ name: "internal_all.csv" }] });
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Status Code\nhttps://example.com/,200\nhttps://example.com/missing,404\n", "utf8");
  const inventory = buildInventory(root, inventorySchema);
  assert(inventory.entries.length === 1 && inventory.entries[0].source === "/", "inventory should contain only crawled 200 URL");
  fs.writeFileSync(path.join(rawRoot, "internal_all.csv"), "Address,Status Code\nhttps://other.example/,200\n", "utf8");
  expectThrow(() => buildInventory(root, inventorySchema), "outside the manifest origin");
  fs.rmSync(path.join(root, "latest.json"));
  expectThrow(() => buildInventory(root, inventorySchema), "Latest crawl pointer is missing");
  fs.rmSync(root, { recursive: true, force: true });
});

console.log(`\nRedirect continuity fixtures: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
