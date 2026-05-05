import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { halt } from "./errors.mjs";
import { hashFraction, hashIndex, networkStructuralVarianceHash, structuralVarianceHash } from "./hash-helpers.mjs";
import { normalizePickerConfig } from "./pick-ds.mjs";
import { readSectionCatalog } from "./read-section-catalog.mjs";
import { assertSchema, loadSkillSchema } from "./schema-validator.mjs";

/**
 * @param {{repoRoot: string, industry: string, persona: {id: string}, anatomy: {site_id: string, pages: {slug: string, kind: string}[]}, chosen: Record<string, unknown>, ledger: {sites: Record<string, unknown>[]}, config: Record<string, unknown>, outputDir: string}} input
 * @returns {Promise<Record<string, unknown>>}
 */
export async function generateLayoutPlan(input) {
  const config = normalizePickerConfig(input.config);
  const rulesPath = path.join(input.repoRoot, ".claude", "skills", "design-pick-from-pool", "data", "page-kind-layout-rules.json");
  const rules = JSON.parse(await readFile(rulesPath, "utf8"));
  const chosenDsPath = path.join(input.repoRoot, ".claude", "shared", "design-systems", input.industry, String(input.chosen.chosen_ds_slug));
  const requiredSectionIds = collectMandatorySectionIds(rules, input.anatomy.pages);
  const { catalog, source } = await readSectionCatalog({ repoRoot: input.repoRoot, industry: input.industry, chosenDsPath, requiredSectionIds });

  const retryBudget = Number(config.layout_variance_retry_budget);
  for (let attempt = 0; attempt <= retryBudget; attempt += 1) {
    const plan = buildLayoutPlan(input, rules, catalog, source, config, Number(config.layout_variance_seed_offset) + attempt);
    assertPlanSectionsAvailable(plan, catalog, source);
    if (Number(input.chosen.reuse_generation) === 0 || config.pool_exhaustion_strategy !== "reuse_with_variance") {
      await writePlan(input.repoRoot, input.outputDir, plan);
      return plan;
    }
    const variancePct = compareAgainstPriorSameDs(input, plan);
    if (variancePct >= Number(config.layout_variance_floor_pct)) {
      await writePlan(input.repoRoot, input.outputDir, plan);
      return plan;
    }
  }

  halt("LAYOUT_VARIANCE_FLOOR_NOT_MET", {
    chosen_ds_slug: input.chosen.chosen_ds_slug,
    floor_pct: config.layout_variance_floor_pct,
    retry_budget: config.layout_variance_retry_budget
  });
}

/**
 * @param {Record<string, unknown>} rules
 * @param {{kind: string}[]} pages
 * @returns {string[]}
 */
function collectMandatorySectionIds(rules, pages) {
  const pageKinds = [...new Set(pages.map((page) => page.kind))];
  const requiredSectionIds = pageKinds.flatMap((kind) => {
    const rule = rules.page_kinds[kind];
    if (!rule) {
      halt("PAGE_KIND_LAYOUT_RULE_MISSING", { kind });
    }
    return [
      ...rule.anchored_start,
      ...rule.required_middle,
      ...rule.anchored_end
    ];
  });
  return [...new Set(requiredSectionIds)];
}

/**
 * @param {Parameters<typeof generateLayoutPlan>[0]} input
 * @param {Record<string, unknown>} rules
 * @param {import("./read-section-catalog.mjs").SectionCatalog} catalog
 * @param {"shared" | "theme_pack"} catalogSource
 * @param {import("./pick-ds.mjs").NormalizedPickerConfig} config
 * @param {number} seedOffset
 * @returns {Record<string, unknown>}
 */
function buildLayoutPlan(input, rules, catalog, catalogSource, config, seedOffset) {
  const pages = input.anatomy.pages.map((page) => {
    const rule = rules.page_kinds[page.kind];
    if (!rule) {
      halt("PAGE_KIND_LAYOUT_RULE_MISSING", { kind: page.kind });
    }
    const pageSeed = [input.persona.id, input.chosen.chosen_ds_slug, page.slug, config.picker_seed, seedOffset, input.chosen.reuse_generation];
    const sectionSequence = [
      ...rule.anchored_start.map((sectionId) => sectionEntry(sectionId, page.kind, "anchored_start", pageSeed, catalog, catalogSource)),
      ...shuffle(rule.required_middle, [pageSeed, "required"]).map((sectionId) =>
        sectionEntry(sectionId, page.kind, "required_middle", pageSeed, catalog, catalogSource)
      ),
      ...shuffle(
        rule.optional_middle.filter((section) => hashFraction([pageSeed, "include", section.id]) < section.p).map((section) => section.id),
        [pageSeed, "optional"]
      ).map((sectionId) => sectionEntry(sectionId, page.kind, "optional_middle", pageSeed, catalog, catalogSource)),
      ...rule.anchored_end.map((sectionId) => sectionEntry(sectionId, page.kind, "anchored_end", pageSeed, catalog, catalogSource))
    ];
    return {
      slug: page.slug,
      kind: page.kind,
      section_sequence: sectionSequence,
      structural_variance_hash: structuralVarianceHash(sectionSequence)
    };
  });
  const perPageHashes = pages.map((page) => ({
    page_slug: page.slug,
    structural_variance_hash: page.structural_variance_hash
  }));
  return {
    _schema_version: "1.0.0",
    site_id: input.anatomy.site_id,
    chosen_ds_slug: input.chosen.chosen_ds_slug,
    pages,
    network_structural_variance_hash: networkStructuralVarianceHash(perPageHashes)
  };
}

/**
 * @param {string} sectionId
 * @param {string} pageKind
 * @param {"anchored_start" | "required_middle" | "optional_middle" | "anchored_end"} source
 * @param {unknown} pageSeed
 * @param {import("./read-section-catalog.mjs").SectionCatalog} catalog
 * @param {"shared" | "theme_pack"} catalogSource
 * @returns {{section_id: string, variant: string, source: string}}
 */
function sectionEntry(sectionId, pageKind, source, pageSeed, catalog, catalogSource) {
  const section = catalog.sections[sectionId];
  if (!section) {
    halt(missingSectionCode(catalogSource), missingSectionDetails(sectionId, pageKind, catalogSource));
  }
  const compatibleVariants = section.variants.map((variant) => variant.id);
  const variant = compatibleVariants[hashIndex([pageSeed, sectionId, "variant"], compatibleVariants.length)];
  return { section_id: sectionId, variant, source };
}

/**
 * @param {Record<string, unknown>} plan
 * @param {import("./read-section-catalog.mjs").SectionCatalog} catalog
 * @param {"shared" | "theme_pack"} catalogSource
 * @returns {void}
 */
function assertPlanSectionsAvailable(plan, catalog, catalogSource) {
  const pages = /** @type {{kind: string, section_sequence: {section_id: string}[]}[]} */ (plan.pages);
  const missing = pages.flatMap((page) =>
    page.section_sequence.filter((section) => !catalog.sections[section.section_id]).map((section) => ({ section_id: section.section_id, page_kind: page.kind }))
  );
  if (missing.length > 0) {
    const first = missing[0];
    halt(missingSectionCode(catalogSource), missingSectionDetails(first.section_id, first.page_kind, catalogSource));
  }
}

/**
 * @param {"shared" | "theme_pack"} catalogSource
 * @returns {string}
 */
function missingSectionCode(catalogSource) {
  return catalogSource === "theme_pack" ? "THEME_PACK_INCOMPLETE" : "SECTION_NOT_AVAILABLE";
}

/**
 * @param {string} sectionId
 * @param {string} pageKind
 * @param {"shared" | "theme_pack"} catalogSource
 * @returns {Record<string, unknown>}
 */
function missingSectionDetails(sectionId, pageKind, catalogSource) {
  return catalogSource === "theme_pack"
    ? { missing_sections: [sectionId], page_kind: pageKind }
    : { section_id: sectionId, page_kind: pageKind };
}

/**
 * @param {string[]} values
 * @param {unknown} seed
 * @returns {string[]}
 */
function shuffle(values, seed) {
  return [...values].sort((left, right) => hashFraction([seed, left]) - hashFraction([seed, right]));
}

/**
 * @param {Parameters<typeof generateLayoutPlan>[0]} input
 * @param {Record<string, unknown>} plan
 * @returns {number}
 */
function compareAgainstPriorSameDs(input, plan) {
  const prior = input.ledger.sites.find((site) =>
    site.site_id !== input.anatomy.site_id &&
    site.chosen_ds_slug === input.chosen.chosen_ds_slug &&
    Array.isArray(site.per_page_structural_variance_hashes)
  );
  if (!prior) {
    halt("LAYOUT_VARIANCE_PRECONDITIONS_MISSING", { chosen_ds_slug: input.chosen.chosen_ds_slug });
  }
  const priorBySlug = new Map(prior.per_page_structural_variance_hashes.map((entry) => [entry.page_slug, entry.structural_variance_hash]));
  const pages = /** @type {{slug: string, structural_variance_hash: string}[]} */ (plan.pages);
  const missingPageSlugs = pages.filter((page) => typeof priorBySlug.get(page.slug) !== "string").map((page) => page.slug);
  if (missingPageSlugs.length > 0) {
    halt("LAYOUT_VARIANCE_PRECONDITIONS_MISSING", { chosen_ds_slug: input.chosen.chosen_ds_slug, missing_page_slugs: missingPageSlugs });
  }
  const differing = pages.filter((page) => priorBySlug.get(page.slug) !== page.structural_variance_hash).length;
  return (differing / pages.length) * 100;
}

/**
 * @param {string} repoRoot
 * @param {string} outputDir
 * @param {Record<string, unknown>} plan
 * @returns {Promise<void>}
 */
async function writePlan(repoRoot, outputDir, plan) {
  assertSchema(plan, await loadSkillSchema(repoRoot, "layout-plan.schema.json"), "LAYOUT_PLAN_SCHEMA_INVALID", { output_dir: outputDir });
  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "layout-plan.json"), `${JSON.stringify(plan, null, 2)}\n`, "utf8");
}
