import { readFile } from 'node:fs/promises';

import { pick, sha256Hex } from './hash.mjs';

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export function buildImageModel(inputs) {
  const siteId = inputs.pageSchema.site_id;
  const personaId = inputs.persona.persona_id;
  const designSystemSlug = inputs.designTokens.name;
  const seed = sha256Hex(`${personaId}|${siteId}|${designSystemSlug}|image-bootstrap:v2`);
  const geographySlug = slugify(inputs.geography);
  const persona = {
    id: personaId,
    brand_name: inputs.persona.business_name,
    brand_archetype: inputs.persona.brand_archetype
  };
  const context = { inputs, seed, persona, geographySlug };
  const pages = inputs.slotPlan.pages.map((planPage) => buildPage(planPage, context));

  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    persona_id: personaId,
    design_system_slug: designSystemSlug,
    tokens: { colors: inputs.designTokens.colors },
    persona,
    seed,
    _library_version: inputs.libraryVersions,
    aspect_tolerance_pct: 2,
    dimensions_tolerance_pct: 5,
    pages
  };
}

function buildPage(planPage, context) {
  const subjects = context.inputs.promptComponents.page_kind_subjects[planPage.kind];
  if (!subjects) {
    throw new Error(`HALT: IMAGE_BOOTSTRAP_TAXONOMY_DRIFT: [${planPage.kind}]`);
  }
  const pageIdentity = { slug: planPage.slug, kind: planPage.kind };
  return {
    slug: planPage.slug,
    kind: planPage.kind,
    slots: planPage.slots.map((planSlot) => buildSlot(pageIdentity, planSlot, context))
  };
}

function buildSlot(page, planSlot, context) {
  const slotSeed = `${context.seed}|${page.slug}|${planSlot.slot_id}`;
  const slot = {
    slot_id: planSlot.slot_id,
    aspect_ratio: planSlot.aspect_ratio,
    dimensions_target: planSlot.dimensions_target,
    dimensions_min: planSlot.dimensions_min,
    descriptive_prompt: descriptivePrompt(page.kind, slotSeed, context),
    reference_path: planSlot.reference_path,
    drop_path: planSlot.drop_path,
    format_preferred: planSlot.format_preferred,
    format_fallback: planSlot.format_fallback,
    exif_required: planSlot.exif_required
  };

  return planSlot.text_safe_area ? { ...slot, text_safe_area: planSlot.text_safe_area } : slot;
}

function descriptivePrompt(pageKind, seed, context) {
  const components = context.inputs.promptComponents;
  const archetypeDescriptors = components.archetype_descriptors[context.persona.brand_archetype] ?? components.archetype_descriptors.default;
  const geoDescriptors = components.geo_descriptors[context.geographySlug] ?? components.geo_descriptors.default;
  const designDescriptors = components.design_system_descriptors[context.inputs.designTokens.name] ?? components.design_system_descriptors.default;

  return [
    pick(archetypeDescriptors, `${seed}|archetype`),
    pick(components.page_kind_subjects[pageKind], `${seed}|subject`),
    `${pick(geoDescriptors, `${seed}|geo`)} in ${context.inputs.geography}`,
    pick(components.lighting_descriptors, `${seed}|lighting`),
    pick(designDescriptors, `${seed}|style`)
  ].join(' ');
}

function slugify(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
