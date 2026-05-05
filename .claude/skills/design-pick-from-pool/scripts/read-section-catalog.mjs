import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { halt } from "./errors.mjs";
import { assertSchema, loadSkillSchema } from "./schema-validator.mjs";

/**
 * @typedef {{id: string, declared_in: "shared" | "theme_pack", default: boolean}} Variant
 * @typedef {{compatible_page_kinds: string[], variants: Variant[], description: string}} CatalogSection
 * @typedef {{_schema_version: string, industry: string, sections: Record<string, CatalogSection>}} SectionCatalog
 */

/**
 * @param {{repoRoot: string, industry: string, chosenDsPath: string, requiredSectionIds: string[]}} input
 * @returns {Promise<{catalog: SectionCatalog, source: "shared" | "theme_pack"}>}
 */
export async function readSectionCatalog(input) {
  const componentsPath = path.join(input.chosenDsPath, "astro-theme", "src", "components");
  if (existsSync(componentsPath)) {
    const catalog = await readThemePackCatalog(input.repoRoot, componentsPath, input.industry);
    assertRequiredSections(catalog, input.requiredSectionIds, "THEME_PACK_INCOMPLETE");
    return { catalog, source: "theme_pack" };
  }

  const sharedPath = path.join(input.repoRoot, ".claude", "shared", "section-catalogs", input.industry, "sections.json");
  if (!existsSync(sharedPath)) {
    halt("SECTION_CATALOG_MISSING", { industry: input.industry, shared_path: sharedPath });
  }
  const catalog = JSON.parse(await readFile(sharedPath, "utf8"));
  assertSchema(catalog, await loadSkillSchema(input.repoRoot, "section-catalog.schema.json"), "SECTION_CATALOG_INVALID", { shared_path: sharedPath });
  assertRequiredSections(catalog, input.requiredSectionIds, "SECTION_NOT_AVAILABLE");
  return { catalog, source: "shared" };
}

/**
 * @param {string} repoRoot
 * @param {string} componentsPath
 * @param {string} industry
 * @returns {Promise<SectionCatalog>}
 */
async function readThemePackCatalog(repoRoot, componentsPath, industry) {
  const componentSchema = await loadSkillSchema(repoRoot, "component-manifest.schema.json");
  const files = (await readdir(componentsPath)).filter((file) => file.endsWith(".manifest.json"));
  const sections = {};
  for (const file of files) {
    const manifestPath = path.join(componentsPath, file);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    assertSchema(manifest, componentSchema, "COMPONENT_MANIFEST_INVALID", { manifest_path: manifestPath });
    sections[manifest.section_id] = {
      compatible_page_kinds: manifest.compatible_page_kinds,
      variants: manifest.variants.map((variant) => ({
        id: variant.id,
        declared_in: "theme_pack",
        default: variant.default
      })),
      description: manifest.description ?? manifest.section_id
    };
  }
  const catalog = { _schema_version: "1.0.0", industry, sections };
  assertSchema(catalog, await loadSkillSchema(repoRoot, "section-catalog.schema.json"), "SECTION_CATALOG_INVALID", { components_path: componentsPath });
  return catalog;
}

/**
 * @param {SectionCatalog} catalog
 * @param {string[]} requiredSectionIds
 * @param {string} code
 * @returns {void}
 */
function assertRequiredSections(catalog, requiredSectionIds, code) {
  const missing = requiredSectionIds.filter((sectionId) => !catalog.sections[sectionId]);
  if (missing.length > 0) {
    halt(code, { missing_sections: missing });
  }
}
