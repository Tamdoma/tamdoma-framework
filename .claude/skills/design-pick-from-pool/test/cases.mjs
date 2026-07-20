import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { canonicalJson } from "../scripts/canonical-json.mjs";
import { hashFraction, hashIndex, sha256OverCanonical } from "../scripts/hash-helpers.mjs";
import { readPool } from "../scripts/read-pool.mjs";
import { pickDesignSystem } from "../scripts/pick-ds.mjs";
import { generateLayoutPlan } from "../scripts/generate-layout-plan.mjs";
import { dryRunPoolCheck } from "../scripts/dry-run-pool-check.mjs";
import { regenerateLayoutOnly } from "../scripts/regenerate-layout-only.mjs";

const testRoot = path.resolve(".claude/skills/design-pick-from-pool/test/.tmp");
const realRepoRoot = process.cwd();
const pickedAt = "2026-05-05T00:00:00Z";

export async function digestAlgorithm() {
  assertEqual(canonicalJson({ b: 2, a: [true, null, "x"] }), '{"a":[true,null,"x"],"b":2}');
  const localeSensitiveKeys = Object.fromEntries([["\u00e4", 1], ["Z", 2], ["a", 3]]);
  assertEqual(canonicalJson(localeSensitiveKeys), '{"Z":2,"a":3,"' + "\u00e4" + '":1}');
  assertEqual(sha256OverCanonical([{ section_id: "Hero", variant: "standard" }]).length, 64);
}

export async function noRepeat10Sites() {
  const repoRoot = await fixtureRepo("no-repeat-10", 12);
  const ledger = { sites: [] };
  const slugs = [];
  for (let index = 1; index <= 10; index += 1) {
    const result = await pickDesignSystem(basePickInput(repoRoot, ledger, `site-${index}`));
    slugs.push(result.chosen.chosen_ds_slug);
    ledger.sites.push({ site_id: `site-${index}`, chosen_ds_slug: result.chosen.chosen_ds_slug });
  }
  assertEqual(new Set(slugs).size, 10);
}

export async function poolExhaustionHalt() {
  const repoRoot = await fixtureRepo("pool-exhaustion-halt", 5);
  const ledger = { sites: Array.from({ length: 5 }, (_, index) => ({ site_id: `site-${index + 1}`, chosen_ds_slug: dsSlug(index + 1) })) };
  await assertRejectsCode(() => pickDesignSystem(basePickInput(repoRoot, ledger, "site-6", { pool_exhaustion_strategy: "halt" })), "POOL_EXHAUSTED");
}

export async function perSiteInvariant() {
  await poolExhaustionHalt();
}

export async function handCuratedPool() {
  const repoRoot = await fixtureRepo("hand-curated-pool", 2);
  const pool = await readPool({ repoRoot, industry: "hvac" });
  assertEqual(pool.mode, "hand_curated");
  assert(pool.warnings.includes("POOL_MANIFEST_FALLBACK"));
}

export async function poolMdYamlFrontmatter() {
  const repoRoot = await fixtureRepo("pool-md-yaml", 2);
  await writePoolMd(repoRoot, yamlManifest());
  const pool = await readPool({ repoRoot, industry: "hvac" });
  assertEqual(pool.mode, "manifest");
  assertEqual(pool.manifest.design_systems.length, 1);
}

export async function poolMdFencedJson() {
  const repoRoot = await fixtureRepo("pool-md-json", 2);
  await writePoolMd(repoRoot, `\n\`\`\`json\n${JSON.stringify(manifestObject(), null, 2)}\n\`\`\`\n`);
  const pool = await readPool({ repoRoot, industry: "hvac" });
  assertEqual(pool.mode, "manifest");
  assertEqual(pool.manifest.design_systems[0].slug, dsSlug(1));
}

export async function poolMdAmbiguousFormat() {
  const repoRoot = await fixtureRepo("pool-md-ambiguous", 2);
  await writePoolMd(repoRoot, `${yamlManifest()}\n\`\`\`json\n${JSON.stringify(manifestObject())}\n\`\`\`\n`);
  await assertRejectsCode(() => readPool({ repoRoot, industry: "hvac" }), "POOL_MANIFEST_AMBIGUOUS_FORMAT");
}

export async function poolMdParseFailure() {
  const repoRoot = await fixtureRepo("pool-md-parse-failure", 2);
  await writePoolMd(repoRoot, "```json\n{\n```\n");
  await assertRejectsCode(() => readPool({ repoRoot, industry: "hvac" }), "POOL_MANIFEST_PARSE_FAILED");
}

export async function poolMdDocumentationOnly() {
  const repoRoot = await fixtureRepo("pool-md-documentation-only", 2);
  await writePoolMd(repoRoot, "# HVAC pool\n\nOperator notes only.\n");
  const pool = await readPool({ repoRoot, industry: "hvac" });
  assertEqual(pool.mode, "hand_curated");
  assert(pool.warnings.includes("POOL_MANIFEST_FALLBACK"));
}

export async function poolMdModeLock() {
  const repoRoot = await fixtureRepo("pool-md-mode-lock", 2);
  await writePoolMd(repoRoot, yamlManifest());
  const pool = await readPool({ repoRoot, industry: "hvac" });
  assert(pool.warnings.includes("POOL_LOCKED_FILESYSTEM_DRIFT"));
}

export async function pickedAtRequired() {
  const repoRoot = await fixtureRepo("picked-at-required", 1);
  await assertRejectsCode(() => pickDesignSystem({ ...basePickInput(repoRoot, { sites: [] }, "site-1"), handoff: undefined }), "PICKED_AT_REQUIRED");
}

export async function dsSnapshotDrift() {
  const repoRoot = await fixtureRepo("ds-snapshot-drift", 1);
  const outputDir = path.join(repoRoot, "out");
  const first = await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir));
  await writeFile(path.join(repoRoot, ".claude/shared/design-systems/hvac", first.chosen.chosen_ds_slug, "tokens.yaml"), "color: changed\n", "utf8");
  await assertRejectsCode(() => pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir)), "DS_SNAPSHOT_DRIFT");
}

export async function poolExtensionNoHalt() {
  const repoRoot = await fixtureRepo("pool-extension-no-halt", 1);
  const outputDir = path.join(repoRoot, "out");
  await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir));
  await makeDesignSystem(repoRoot, 2);
  await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir));
}

export async function layoutRulesVsLeaf4Anatomy() {
  const rules = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), "utf8"));
  const leaf4Kinds = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/test/fixtures/leaf4-page-kinds.json"), "utf8"));
  assertEqual(JSON.stringify(Object.keys(rules.page_kinds).sort()), JSON.stringify(leaf4Kinds.sort()));
}

export async function variantDensityFloor() {
  const rules = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), "utf8"));
  for (const industry of ["hvac", "plumbing", "roofing", "electrical"]) {
    const catalog = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/shared/section-catalogs", industry, "sections.json"), "utf8"));
    for (const [kind, rule] of Object.entries(rules.page_kinds)) {
      assert(rule.optional_middle.length >= 4, `${kind} optional section floor`);
    }
    for (const sectionId of ["Hero", "ServiceGrid", "ReviewCard", "ContactBlock", "Footer"]) {
      assert(catalog.sections[sectionId].variants.length >= 3, `${industry} ${sectionId} variant floor`);
    }
  }
}

export async function layoutRulesSectionCoverage() {
  const rules = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), "utf8"));
  const catalog = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/shared/section-catalogs/hvac/sections.json"), "utf8"));
  const missing = [];
  for (const rule of Object.values(rules.page_kinds)) {
    for (const sectionId of [...rule.anchored_start, ...rule.required_middle, ...rule.anchored_end, ...rule.optional_middle.map((section) => section.id)]) {
      if (!catalog.sections[sectionId]) {
        missing.push(sectionId);
      }
    }
  }
  assertEqual(missing.length, 0);
}

export async function sectionCatalogSharedCatalog() {
  const repoRoot = await fixtureRepo("section-catalog-shared-catalog", 1);
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen;
  const plan = await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1"));
  assertEqual(plan.pages.length, anatomy().pages.length);
}

export async function sectionNotAvailable() {
  const repoRoot = await fixtureRepo("section-not-available", 1);
  await writeFile(path.join(repoRoot, ".claude/shared/section-catalogs/hvac/sections.json"), JSON.stringify({ _schema_version: "1.0.0", industry: "hvac", sections: {} }), "utf8");
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen;
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1")), "SECTION_NOT_AVAILABLE");
}

export async function themePackIncompleteness() {
  const repoRoot = await fixtureRepo("theme-pack-incompleteness", 1);
  const sectionIds = (await currentAnatomySectionIds()).filter((sectionId) => sectionId !== "ContactBlock");
  await writeThemePackManifests(repoRoot, dsSlug(1), sectionIds);
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen;
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1")), "THEME_PACK_INCOMPLETE");
}

export async function themePackCurrentAnatomyScope() {
  const repoRoot = await fixtureRepo("theme-pack-current-anatomy-scope", 1);
  const sectionIds = await currentLayoutSectionIds();
  assert(!sectionIds.includes("TrustBar"), "fixture should omit an unselected optional current-page-kind section");
  await writeThemePackManifests(repoRoot, dsSlug(1), sectionIds);
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen;
  const plan = await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1"));
  assertEqual(plan.pages.length, anatomy().pages.length);
}

export async function layoutVarianceCrossSite() {
  const repoRoot = await fixtureRepo("layout-variance-cross-site", 1);
  const chosen = { ...(await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen, reuse_generation: 0 };
  const planA = await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1"));
  const chosenReuse = { ...chosen, reuse_generation: 1 };
  const prior = { site_id: "site-1", chosen_ds_slug: chosen.chosen_ds_slug, per_page_structural_variance_hashes: pageHashes(planA) };
  const planB = await generateLayoutPlan(baseLayoutInput(repoRoot, chosenReuse, { sites: [prior] }, "site-2", { pool_exhaustion_strategy: "reuse_with_variance" }));
  assert(planB.network_structural_variance_hash !== planA.network_structural_variance_hash);
}

export async function layoutVarianceRuntimeEnforce() {
  await layoutVarianceCrossSite();
}

export async function pickerSeedAffectsLayout() {
  const repoRoot = await fixtureRepo("picker-seed-affects-layout", 1);
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen;
  const baseline = await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1", { picker_seed: "alpha" }));
  const changed = [];
  for (const picker_seed of ["bravo", "charlie", "delta", "echo", "foxtrot"]) {
    const plan = await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1", { picker_seed }, path.join(repoRoot, picker_seed, "05-design-system")));
    changed.push(JSON.stringify(plan) !== JSON.stringify(baseline));
  }
  assert(changed.some(Boolean), "picker_seed should affect at least one deterministic layout output");
}

export async function layoutVarianceRetryExhaust() {
  const repoRoot = await fixtureRepo("layout-variance-retry-exhaust", 1);
  const chosen = { ...(await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen, reuse_generation: 1 };
  const prior = { site_id: "site-1", chosen_ds_slug: chosen.chosen_ds_slug, per_page_structural_variance_hashes: anatomy().pages.map((page) => ({ page_slug: page.slug, structural_variance_hash: "0".repeat(64) })) };
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [prior] }, "site-2", { pool_exhaustion_strategy: "reuse_with_variance", layout_variance_floor_pct: 101, layout_variance_retry_budget: 1 })), "LAYOUT_VARIANCE_FLOOR_NOT_MET");
}

export async function layoutVariancePreconditionsMissing() {
  const repoRoot = await fixtureRepo("layout-variance-preconditions-missing", 1);
  const chosen = { ...(await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1"))).chosen, reuse_generation: 1 };
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [{ site_id: "site-1", chosen_ds_slug: chosen.chosen_ds_slug }] }, "site-2", { pool_exhaustion_strategy: "reuse_with_variance" })), "LAYOUT_VARIANCE_PRECONDITIONS_MISSING");
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(repoRoot, chosen, {
    sites: [{
      site_id: "site-1",
      chosen_ds_slug: chosen.chosen_ds_slug,
      per_page_structural_variance_hashes: [{ page_slug: "home", structural_variance_hash: "0".repeat(64) }]
    }]
  }, "site-2", { pool_exhaustion_strategy: "reuse_with_variance" }, path.join(repoRoot, "partial", "05-design-system"))), "LAYOUT_VARIANCE_PRECONDITIONS_MISSING");
}

export async function poolExhaustionReuse() {
  const repoRoot = await fixtureRepo("pool-exhaustion-reuse", 5);
  const ledger = {
    sites: Array.from({ length: 5 }, (_, index) => ({
      site_id: `site-${index + 1}`,
      chosen_ds_slug: dsSlug(index + 1),
      per_page_structural_variance_hashes: anatomy().pages.map((page) => ({ page_slug: page.slug, structural_variance_hash: "0".repeat(64) }))
    }))
  };
  const result = await pickDesignSystem(basePickInput(repoRoot, ledger, "site-6", { pool_exhaustion_strategy: "reuse_with_variance" }));
  assertEqual(result.chosen.reuse_generation, 1);
  await generateLayoutPlan(baseLayoutInput(repoRoot, result.chosen, ledger, "site-6", { pool_exhaustion_strategy: "reuse_with_variance" }));
}

export async function poolExhaustionPreflight() {
  const repoRoot = await fixtureRepo("pool-exhaustion-preflight", 5);
  const result = await dryRunPoolCheck({ repoRoot, industry: "hvac", ledger: { sites: [] }, target_site_count: 10, config: { pool_exhaustion_strategy: "block_at_network_planning" } });
  assertEqual(result.would_exhaust, true);
  const reuseResult = await dryRunPoolCheck({ repoRoot, industry: "hvac", ledger: { sites: [] }, target_site_count: 10, config: { pool_exhaustion_strategy: "reuse_with_variance" } });
  assertEqual(reuseResult.would_exhaust, false);
}

export async function dryRunPoolCheckCase() {
  await poolExhaustionPreflight();
}

export async function regenerateLayoutOnlyCase() {
  const repoRoot = await fixtureRepo("regenerate-layout-only", 1);
  const outputDir = path.join(repoRoot, "site/05-design-system");
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir))).chosen;
  await generateLayoutPlan(baseLayoutInput(repoRoot, chosen, { sites: [] }, "site-1", {}, outputDir));
  const plan = await regenerateLayoutOnly({ repoRoot, industry: "hvac", persona: { id: "persona-site-1" }, anatomy: anatomy("site-1"), ledger: { sites: [] }, config: {}, outputDir });
  assertEqual(plan.site_id, "site-1");
}

export async function regenerateLayoutMissing() {
  const repoRoot = await fixtureRepo("regenerate-layout-missing", 1);
  await assertRejectsCode(() => regenerateLayoutOnly({ repoRoot, industry: "hvac", persona: { id: "persona-site-1" }, anatomy: anatomy("site-1"), ledger: { sites: [] }, config: {}, outputDir: path.join(repoRoot, "missing") }), "CHOSEN_DS_MISSING");
}

export async function regenerateLayoutCorrupt() {
  const repoRoot = await fixtureRepo("regenerate-layout-corrupt", 1);
  const outputDir = path.join(repoRoot, "site/05-design-system");
  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "chosen-ds.json"), "{", "utf8");
  await assertRejectsCode(() => regenerateLayoutOnly({ repoRoot, industry: "hvac", persona: { id: "persona-site-1" }, anatomy: anatomy("site-1"), ledger: { sites: [] }, config: {}, outputDir }), "CHOSEN_DS_CORRUPT");
}

export async function regenerateLayoutDrift() {
  const repoRoot = await fixtureRepo("regenerate-layout-drift", 1);
  const outputDir = path.join(repoRoot, "site/05-design-system");
  const chosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir))).chosen;
  await writeFile(path.join(repoRoot, ".claude/shared/design-systems/hvac", chosen.chosen_ds_slug, "tokens.yaml"), "color: drifted\n", "utf8");
  await assertRejectsCode(() => regenerateLayoutOnly({ repoRoot, industry: "hvac", persona: { id: "persona-site-1" }, anatomy: anatomy("site-1"), ledger: { sites: [] }, config: {}, outputDir }), "DS_SNAPSHOT_DRIFT");
}

export async function determinism() {
  const repoRoot = await fixtureRepo("determinism", 2);
  const outputDir = path.join(repoRoot, "site/05-design-system");
  const firstChosen = (await pickDesignSystem(basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir))).chosen;
  await generateLayoutPlan(baseLayoutInput(repoRoot, firstChosen, { sites: [] }, "site-1", {}, outputDir));
  const firstChosenBytes = await readFile(path.join(outputDir, "chosen-ds.json"), "utf8");
  const firstPlanBytes = await readFile(path.join(outputDir, "layout-plan.json"), "utf8");
  const secondChosen = (await pickDesignSystem({ ...basePickInput(repoRoot, { sites: [] }, "site-1", {}, outputDir), handoff: undefined })).chosen;
  await generateLayoutPlan(baseLayoutInput(repoRoot, secondChosen, { sites: [] }, "site-1", {}, outputDir));
  assertEqual(await readFile(path.join(outputDir, "chosen-ds.json"), "utf8"), firstChosenBytes);
  assertEqual(await readFile(path.join(outputDir, "layout-plan.json"), "utf8"), firstPlanBytes);
}

export async function schemaShape() {
  for (const name of ["chosen-ds", "layout-plan", "section-catalog", "component-manifest", "pool-manifest-read"]) {
    const schema = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/schemas", `${name}.schema.json`), "utf8"));
    assertEqual(schema.additionalProperties, false);
    assertEqual(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  }

  const badPoolExtraRepo = await fixtureRepo("schema-bad-pool-extra", 1);
  const extraPoolManifest = manifestObject();
  extraPoolManifest.design_systems[0].unexpected = true;
  await writePoolMd(badPoolExtraRepo, `\n\`\`\`json\n${JSON.stringify(extraPoolManifest, null, 2)}\n\`\`\`\n`);
  await assertRejectsCode(() => readPool({ repoRoot: badPoolExtraRepo, industry: "hvac" }), "POOL_MANIFEST_PARSE_FAILED");

  const badPoolSlugRepo = await fixtureRepo("schema-bad-pool-slug", 1);
  const badSlugManifest = manifestObject();
  badSlugManifest.design_systems[0].slug = "Bad_Slug";
  await writePoolMd(badPoolSlugRepo, `\n\`\`\`json\n${JSON.stringify(badSlugManifest, null, 2)}\n\`\`\`\n`);
  await assertRejectsCode(() => readPool({ repoRoot: badPoolSlugRepo, industry: "hvac" }), "POOL_MANIFEST_PARSE_FAILED");

  const badSectionCatalogRepo = await fixtureRepo("schema-bad-section-catalog", 1);
  await writeFile(path.join(badSectionCatalogRepo, ".claude/shared/section-catalogs/hvac/sections.json"), JSON.stringify({
    _schema_version: "1.0.0",
    industry: "hvac",
    sections: {
      Header: {
        compatible_page_kinds: ["*"],
        variants: [{ id: "standard", declared_in: "shared", default: "yes" }],
        description: "Header"
      }
    }
  }), "utf8");
  const badSectionChosen = (await pickDesignSystem(basePickInput(badSectionCatalogRepo, { sites: [] }, "site-1"))).chosen;
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(badSectionCatalogRepo, badSectionChosen, { sites: [] }, "site-1")), "SECTION_CATALOG_INVALID");

  const badComponentRepo = await fixtureRepo("schema-bad-component-manifest", 1);
  const componentsDir = path.join(badComponentRepo, ".claude/shared/design-systems/hvac", dsSlug(1), "astro-theme/src/components");
  await mkdir(componentsDir, { recursive: true });
  await writeFile(path.join(componentsDir, "Header.manifest.json"), JSON.stringify({
    _schema_version: "1.0.0",
    section_id: "Header",
    compatible_page_kinds: ["*"],
    variants: [{ id: "standard", props_schema: {}, default: "yes" }]
  }), "utf8");
  const badComponentChosen = (await pickDesignSystem(basePickInput(badComponentRepo, { sites: [] }, "site-1"))).chosen;
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(badComponentRepo, badComponentChosen, { sites: [] }, "site-1")), "COMPONENT_MANIFEST_INVALID");

  const badPickedAtRepo = await fixtureRepo("schema-bad-picked-at", 1);
  await assertRejectsCode(() => pickDesignSystem(basePickInput(badPickedAtRepo, { sites: [] }, "site-1", {}, path.join(badPickedAtRepo, "site-1", "05-design-system"), { inputs: { picked_at: "not-a-date" } })), "CHOSEN_DS_SCHEMA_INVALID");

  const badLayoutRepo = await fixtureRepo("schema-bad-layout", 1);
  const badLayoutChosen = (await pickDesignSystem(basePickInput(badLayoutRepo, { sites: [] }, "site-1"))).chosen;
  await assertRejectsCode(() => generateLayoutPlan(baseLayoutInput(badLayoutRepo, badLayoutChosen, { sites: [] }, "bad-site-id")), "LAYOUT_PLAN_SCHEMA_INVALID");
}

/**
 * @param {string} name
 * @param {number} poolSize
 * @returns {Promise<string>}
 */
async function fixtureRepo(name, poolSize) {
  const repoRoot = path.join(testRoot, name);
  await rm(repoRoot, { recursive: true, force: true });
  await mkdir(path.join(repoRoot, ".claude/shared/design-systems/hvac"), { recursive: true });
  await mkdir(path.join(repoRoot, ".claude/skills/design-pick-from-pool/data"), { recursive: true });
  await cp(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), path.join(repoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"));
  await cp(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/schemas"), path.join(repoRoot, ".claude/skills/design-pick-from-pool/schemas"), { recursive: true });
  await cp(path.join(realRepoRoot, ".claude/shared/section-catalogs"), path.join(repoRoot, ".claude/shared/section-catalogs"), { recursive: true });
  for (let index = 1; index <= poolSize; index += 1) {
    await makeDesignSystem(repoRoot, index);
  }
  return repoRoot;
}

async function makeDesignSystem(repoRoot, index) {
  const dsPath = path.join(repoRoot, ".claude/shared/design-systems/hvac", dsSlug(index));
  await mkdir(dsPath, { recursive: true });
  await writeFile(path.join(dsPath, "tokens.yaml"), `name: ${dsSlug(index)}\ncolor: blue-${index}\n`, "utf8");
}

function basePickInput(repoRoot, ledger, siteId, config = {}, outputDir = path.join(repoRoot, siteId, "05-design-system"), handoff = { inputs: { picked_at: pickedAt } }) {
  return {
    repoRoot,
    industry: "hvac",
    persona: { id: `persona-${siteId}` },
    ledger,
    config: { network_id: "fixture-network-2026-q2", ...config },
    outputDir,
    handoff
  };
}

function baseLayoutInput(repoRoot, chosen, ledger, siteId, config = {}, outputDir = path.join(repoRoot, siteId, "05-design-system")) {
  return {
    repoRoot,
    industry: "hvac",
    persona: { id: `persona-${siteId}` },
    anatomy: anatomy(siteId),
    chosen,
    ledger,
    config: { network_id: "fixture-network-2026-q2", ...config },
    outputDir
  };
}

function anatomy(siteId = "site-1") {
  return {
    site_id: siteId,
    pages: [
      { slug: "home", kind: "partner_business/home" },
      { slug: "service", kind: "partner_business/service" },
      { slug: "service-city", kind: "partner_business/service_city" },
      { slug: "about", kind: "partner_business/about" },
      { slug: "contact", kind: "partner_business/contact" }
    ]
  };
}

function pageHashes(plan) {
  return plan.pages.map((page) => ({
    page_slug: page.slug,
    structural_variance_hash: page.structural_variance_hash
  }));
}

async function currentAnatomySectionIds() {
  const rules = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), "utf8"));
  const sectionIds = anatomy().pages.flatMap((page) => {
    const rule = rules.page_kinds[page.kind];
    return [
      ...rule.anchored_start,
      ...rule.required_middle,
      ...rule.optional_middle.map((section) => section.id),
      ...rule.anchored_end
    ];
  });
  return [...new Set(sectionIds)];
}

async function currentLayoutSectionIds() {
  const rules = JSON.parse(await readFile(path.join(realRepoRoot, ".claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json"), "utf8"));
  const sectionIds = anatomy().pages.flatMap((page) => {
    const rule = rules.page_kinds[page.kind];
    const pageSeed = [`persona-${anatomy().site_id}`, dsSlug(1), page.slug, "fixture-network-2026-q2", 0, 0];
    return [
      ...rule.anchored_start,
      ...rule.required_middle,
      ...rule.optional_middle.filter((section) => hashFraction([pageSeed, "include", section.id]) < section.p).map((section) => section.id),
      ...rule.anchored_end
    ];
  });
  return [...new Set(sectionIds)];
}

async function writeThemePackManifests(repoRoot, slug, sectionIds) {
  const componentsDir = path.join(repoRoot, ".claude/shared/design-systems/hvac", slug, "astro-theme/src/components");
  await mkdir(componentsDir, { recursive: true });
  for (const sectionId of sectionIds) {
    await writeFile(path.join(componentsDir, `${sectionId}.manifest.json`), JSON.stringify({
      _schema_version: "1.0.0",
      section_id: sectionId,
      compatible_page_kinds: ["*"],
      variants: [{ id: "standard", props_schema: {}, default: true }],
      description: sectionId
    }), "utf8");
  }
}

function dsSlug(index) {
  return `archetype-${String(index).padStart(2, "0")}-blue`;
}

function manifestObject() {
  return {
    _schema_version: "1.0.0",
    industry: "hvac",
    design_systems: [
      {
        slug: dsSlug(1),
        path: dsSlug(1),
        archetype_hint: "archetype",
        dominant_color: "blue",
        theme_pack_version: null
      }
    ]
  };
}

function yamlManifest() {
  return `---\n_schema_version: 1.0.0\nindustry: hvac\ndesign_systems:\n  - slug: ${dsSlug(1)}\n    path: ${dsSlug(1)}\n    archetype_hint: archetype\n    dominant_color: blue\n    theme_pack_version: null\n---\n`;
}

async function writePoolMd(repoRoot, source) {
  await writeFile(path.join(repoRoot, ".claude/shared/design-systems/hvac/POOL.md"), source, "utf8");
}

async function assertRejectsCode(operation, code) {
  try {
    await operation();
  } catch (error) {
    assertEqual(error.code, code);
    return;
  }
  throw new Error(`Expected ${code}`);
}

function assert(value, message = "assertion failed") {
  if (!value) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
