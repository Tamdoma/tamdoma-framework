import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { collectConvertFitFindings } from "../scripts/lib/convert-fit";
import { noindexRoutes } from "../scripts/lib/convert-shared";
import { rewriteStaticRoute, scanRouteFamilies } from "../scripts/lib/route-families";
import { mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { addServiceLocationRoute, copyFixture, rewriteServiceLocationRoutes, setServiceLocationTemplateType } from "./helpers/index";

const HERE = import.meta.dir;
const scratchParents: string[] = [];

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

process.env["TEST_EMDASH_FOOTER_LABEL"] = "CF Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.cf.invalid";

function collect(projectDir: string) {
  return collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  });
}

async function withSections(projectDir: string, file: string, sections: Array<Record<string, unknown>>): Promise<void> {
  const page = "/" + file.replace(/\.json$/, "");
  await Bun.write(
    path.join(projectDir, "inputs", "composition-maps", "custom", file),
    JSON.stringify({ $schema: "composition-v1", page, pageType: "CUSTOM", title: file, sections }, null, 2),
  );
}

async function withComponent(projectDir: string, name: string): Promise<void> {
  await Bun.write(
    path.join(projectDir, "src", "components", name + ".astro"),
    "---\nconst props = Astro.props;\n---\n<div>{JSON.stringify(props)}</div>\n",
  );
}

test("two components under one registry key are a ROLE_COMPONENT_FORK finding", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-split-body");
  await withSections(projectDir, "fork.json", [
    { order: 1, component: "comp-split-body", shape: "body-prose", content_source: "story" },
  ]);
  const fork = collect(projectDir).find((finding) => finding.code === "ROLE_COMPONENT_FORK");
  expect(fork).toBeDefined();
  expect(fork?.detail).toContain("body-prose");
  expect(fork?.detail).toContain("comp-section-body");
  expect(fork?.detail).toContain("comp-split-body");
});

test("a recorded worker.uploads finding keeps the static runtime until old upload links keep working", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  const overlay = path.join(HERE, "negative", "write-profile", "WORKER_UPLOADS", "files");
  await Bun.write(
    path.join(projectDir, "inputs", "deploy.yaml"),
    await Bun.file(path.join(overlay, "inputs", "deploy.yaml")).text(),
  );
  const finding = collect(projectDir).find((entry) => entry.code === "WORKER_UPLOADS");
  expect(finding).toBeDefined();
  expect(finding?.detail).toContain("fixture-uploads");
  expect(finding?.fix).toContain("keep the static runtime");
  expect(finding?.fix).toContain("old upload links");
  expect(finding?.fix).not.toContain("remove");
});

test("two different hero components are the same finding under the hero key", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-hero-alt");
  await withSections(projectDir, "alt-hero.json", [
    { order: 1, component: "comp-hero-alt", shape: "hero", content_source: "hero" },
  ]);
  const fork = collect(projectDir).find((finding) => finding.code === "ROLE_COMPONENT_FORK");
  expect(fork).toBeDefined();
  expect(fork?.detail).toContain("comp-hero");
  expect(fork?.detail).toContain("comp-hero-alt");
});

// convert-fit-parity criterion 6: an astro:transitions import the kit
// replacement drops is pointed at dev-build-astro's version-migration
// router removal, and no REPLACED_FILE_EXTRA fix text advises deleting the
// import.
test("replaced-file findings name version-migration for astro:transitions and never advise deletion", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const layout = await Bun.file(layoutPath).text();
  await Bun.write(layoutPath, layout
    .replace("import Header", "import { ClientRouter } from 'astro:transitions';\nimport CartDrawer from '../components/CartDrawer.astro';\nimport Header"));
  await Bun.write(path.join(projectDir, "src", "components", "CartDrawer.astro"), '<aside id="cart">Cart</aside>');
  const extras = collect(projectDir).filter((finding) => finding.code === "REPLACED_FILE_EXTRA");
  const router = extras.find((finding) => finding.detail.includes("astro:transitions"));
  expect(router).toBeDefined();
  expect(router?.path).toBe("src/layouts/BaseLayout.astro");
  expect(router?.fix).toContain("version-migration");
  const cart = extras.find((finding) => finding.detail.includes("CartDrawer"));
  expect(cart).toBeDefined();
  for (const finding of extras) {
    expect(finding.fix).not.toContain("delete");
  }
});

// convert-fit-parity criterion 7: the replaced-file src/data exemption
// covers .json files only; a code module moved under src/data is a finding.
test("a .ts module under src/data is a replaced-file finding while a .json import stays exempt", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await Bun.write(path.join(projectDir, "src", "data", "schema-builders.ts"), "export const graph = {};\n");
  const pagePath = path.join(projectDir, "src", "pages", "index.astro");
  const page = await Bun.file(pagePath).text();
  await Bun.write(pagePath, page
    .replace("import data from '../data/pages/home.json';", "import data from '../data/pages/home.json';\nimport { graph } from '../data/schema-builders';"));
  const extras = collect(projectDir).filter((finding) => finding.code === "REPLACED_FILE_EXTRA");
  const builders = extras.find((finding) => finding.detail.includes("schema-builders"));
  expect(builders).toBeDefined();
  expect(builders?.path).toBe("src/pages/index.astro");
  expect(extras.some((finding) => finding.detail.includes("home.json"))).toBe(false);
});

// section-lists criterion 6 (fit-check half), replacing section-identity
// criterion 7 (fit-check half): only unsupported role and projection pairs
// are read-only fit findings naming role and projection, before any write.
// related-links with related-page-routes is supported and is no finding;
// that pair is the survivor of the deleted identity expectation.
test("lists: only unsupported dataSource pairs are fit findings naming role and projection before any write", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-related-links");
  await withComponent(projectDir, "comp-service-area-grid");
  await withSections(projectDir, "canonical.json", [
    {
      order: 1,
      component: "comp-related-links",
      shape: "related-links",
      dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "related-page-routes" },
    },
    {
      order: 2,
      component: "comp-section-body",
      shape: "body-prose",
      dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "related-page-routes" },
    },
    {
      order: 3,
      component: "comp-service-area-grid",
      shape: "service-area-grid",
      dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" },
    },
  ]);
  const findings = collect(projectDir).filter(
    (entry) => entry.code === "DATASOURCE_SECTION_REFUSED" && entry.path.includes("canonical.json"),
  );
  expect(findings.some((entry) => entry.detail.includes("related-links"))).toBe(false);
  expect(findings.length).toBe(2);
  const body = findings.find((entry) => entry.detail.includes("body-prose"));
  expect(body).toBeDefined();
  expect(body?.detail).toContain("related-page-routes");
  expect(body?.fix).toContain("related-page-routes");
  const grid = findings.find((entry) => entry.detail.includes("service-area-grid"));
  expect(grid).toBeDefined();
  expect(grid?.detail).toContain("county-grouped-cities");
  expect(grid?.fix).toContain("county-grouped-cities");
});

test("a role shared between a page component and the grouped offer is not a fork", async () => {
  const projectDir = await copyFixture("fixture", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  await withComponent(projectDir, "comp-offer-body");
  await withSections(projectDir, "spring-sale.json", [
    { order: 1, component: "comp-offer-body", shape: "body-prose", content_source: "story" },
  ]);
  const input = {
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: "spring-sale",
  };
  expect(collectConvertFitFindings(input).some((finding) => finding.code === "ROLE_COMPONENT_FORK")).toBe(false);
});

// seed-fits-emdash criterion 1 refusals: a bucket name EmDash cannot hold is
// a convert-fit finding, never a silent fallback to the family collection.
// Main produces no COLLECTION_SLUG_* finding for any of these and falls back
// to the family name, so every case is red there.

async function rootRoutesCopy(): Promise<string> {
  const projectDir = await copyFixture("fixture-root-routes", os.tmpdir());
  scratchParents.push(path.dirname(projectDir));
  return projectDir;
}

test("two deep buckets whose shortened names clash refuse conversion with COLLECTION_SLUG_TOO_LONG", async () => {
  const projectDir = await rootRoutesCopy();
  addServiceLocationRoute(projectDir, {
    route: "/seasonal-home-protection/extended-yard-guard-plans/amherst-ny",
    unitId: "clash-unit-one",
  });
  addServiceLocationRoute(projectDir, {
    route: "/seasonal-home-guardrails/extended-yard-guard-plans/amherst-ny",
    unitId: "clash-unit-two",
  });
  const tooLong = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_TOO_LONG");
  const seasonalParents = tooLong.filter((finding) => finding.detail.includes("seasonal-home-protection/extended-yard-guard-plans"));
  expect(seasonalParents.length).toBeGreaterThan(0);
  const guardrailParents = tooLong.filter((finding) => finding.detail.includes("seasonal-home-guardrails/extended-yard-guard-plans"));
  expect(guardrailParents.length).toBeGreaterThan(0);
});

test("a bucket whose shortened name is still over 63 characters refuses conversion with COLLECTION_SLUG_TOO_LONG", async () => {
  const projectDir = await rootRoutesCopy();
  addServiceLocationRoute(projectDir, {
    route: "/deep/this-location-name-is-deliberately-far-too-long/amherst-ny",
    unitId: "toolong-unit",
  });
  const tooLong = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_TOO_LONG");
  expect(tooLong.length).toBeGreaterThan(0);
  expect(tooLong.some((finding) => finding.detail.includes("deep/this-location-name-is-deliberately-far-too-long"))).toBe(true);
});

test("a bucket parent with a character the schema slug rule refuses stops conversion with COLLECTION_SLUG_INVALID", async () => {
  const projectDir = await rootRoutesCopy();
  addServiceLocationRoute(projectDir, {
    route: "/BedBugs/deep/amherst-ny",
    unitId: "invalid-slug-unit",
  });
  const invalid = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_INVALID");
  expect(invalid.length).toBeGreaterThan(0);
  expect(invalid[0]?.detail).toContain("SCHEMA_SLUG_INVALID");
  // No fallback: the scan never names the failing bucket after its family.
  const scan = scanRouteFamilies(projectDir, path.join(projectDir, "inputs", "composition-maps"), null);
  const failing = scan.buckets.find((bucket) => bucket.parent === "BedBugs/deep");
  expect(failing).toBeDefined();
  expect(failing?.collection).not.toBe("service_location");
});

test("a single-bucket family whose parent carries a character the schema slug rule refuses stops conversion with COLLECTION_SLUG_INVALID", async () => {
  const projectDir = await rootRoutesCopy();
  rewriteServiceLocationRoutes(projectDir, "seasonal.guard");
  const invalid = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_INVALID");
  expect(invalid.length).toBeGreaterThan(0);
  expect(invalid[0]?.detail).toContain("seasonal.guard");
  expect(invalid[0]?.detail).toContain("SCHEMA_SLUG_INVALID");
});

test("a single-bucket family whose final collection slug is over 63 characters refuses conversion with COLLECTION_SLUG_TOO_LONG", async () => {
  const projectDir = await rootRoutesCopy();
  rewriteServiceLocationRoutes(projectDir, "bed-bugs");
  setServiceLocationTemplateType(projectDir, "service-location-with-a-very-long-family-name-that-exceeds-emdash-limit");
  const tooLong = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_TOO_LONG");
  expect(tooLong.length).toBeGreaterThan(0);
  expect(tooLong.some((finding) => finding.detail.includes("service-location-with-a-very-long-family-name-that-exceeds-emdash-limit"))).toBe(true);
});

test("a valid single-bucket family keeps the family slug and no slug finding", async () => {
  const projectDir = await rootRoutesCopy();
  rewriteServiceLocationRoutes(projectDir, "bed-bugs");
  const slugFindings = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.join(projectDir, "inputs", "deploy.yaml"),
    compositionMapsDir: path.join(projectDir, "inputs", "composition-maps"),
    offerSlug: null,
  }).filter((finding) => finding.code === "COLLECTION_SLUG_INVALID" || finding.code === "COLLECTION_SLUG_TOO_LONG");
  expect(slugFindings).toEqual([]);
  const scan = scanRouteFamilies(projectDir, path.join(projectDir, "inputs", "composition-maps"), null);
  const bucket = scan.buckets.find((entry) => entry.parent === "bed-bugs");
  expect(bucket).toBeDefined();
  expect(bucket?.collection).toBe("service_location");
});

// static-parity only-catcher replacement (P11, cut-heavy-emdash): the
// conversion keeps a static noindex decision through conversion — the
// noindex route list drives robots 'noindex' and a dropped canonical in the
// rewritten static route. A static noindex page that converts to indexable
// ships client-private routes to search engines. Tiny input: two HTML files.

function tinyProject(): string {
  const root = mkdtempSync(join(os.tmpdir(), "robots-parity-"));
  scratchParents.push(root);
  mkdirSync(join(root, "dist-static", "about"), { recursive: true });
  writeFileSync(join(root, "dist-static", "about", "index.html"), '<html><head><meta name="robots" content="noindex, follow"></head><body>x</body></html>');
  writeFileSync(join(root, "dist-static", "index.html"), '<html><head><title>Home</title></head><body>x</body></html>');
  return root;
}

test("a noindex static page joins the conversion noindex route list while the index page stays out", () => {
  const projectDir = tinyProject();
  expect([...noindexRoutes(projectDir)].sort()).toEqual(["/about"]);
});

test("a noindexed retained route rewrites to robots noindex with the canonical dropped", () => {
  const projectDir = tinyProject();
  const source = [
    "---",
    "import BaseLayout from '../layouts/BaseLayout.astro';",
    "---",
    '<BaseLayout title="About us" description="The about page">',
    "<p>about</p>",
    "</BaseLayout>",
  ].join("\n");
  const rewritten = rewriteStaticRoute(source, join(projectDir, "src", "pages", "about.astro"), projectDir, "Fixture Site", "https://fixture.example", "suffixed", ["/about"]);
  expect(rewritten).not.toBeNull();
  expect(rewritten as string).toContain("robots: seoNoindex ? 'noindex' : null");
  expect(rewritten as string).toContain("canonical: seoNoindex ? null :");
  expect(rewritten as string).toContain('["/about"].includes(');
  const clean = rewriteStaticRoute(source, join(projectDir, "src", "pages", "about.astro"), projectDir, "Fixture Site", "https://fixture.example", "suffixed", []);
  expect(clean as string).toContain("robots: null");
  expect(clean as string).not.toContain("seoNoindex");
});
