import { readFile } from 'node:fs/promises';

import { pick, sha256Hex } from './hash.mjs';

const slotSpecs = {
  hero: {
    aspect_ratio: '16:9',
    dimensions_target: { width: 1600, height: 900 },
    dimensions_min: { width: 1200, height: 675 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  inline_1: {
    aspect_ratio: '4:3',
    dimensions_target: { width: 1200, height: 900 },
    dimensions_min: { width: 800, height: 600 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  inline_2: {
    aspect_ratio: '3:2',
    dimensions_target: { width: 1200, height: 800 },
    dimensions_min: { width: 900, height: 600 },
    format_preferred: 'webp',
    format_fallback: 'jpg',
    reference_path: '06-images/background.svg'
  },
  og_card: {
    aspect_ratio: '1200:630',
    dimensions_target: { width: 1200, height: 630 },
    dimensions_min: { width: 1200, height: 630 },
    format_preferred: 'png',
    format_fallback: 'jpg',
    reference_path: '06-images/og-card-template.svg',
    text_safe_area: { x: 120, y: 96, width: 960, height: 438 }
  }
};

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
  const pages = Object.entries(inputs.pageSchema.pages)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([slug, page]) => buildPage(slug, page, context));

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

function buildPage(slug, page, context) {
  const slotIds = context.inputs.slotRules.rules[page.page_kind];
  const subjects = context.inputs.promptComponents.page_kind_subjects[page.page_kind];
  if (!slotIds || !subjects) {
    throw new Error(`HALT: IMAGE_BOOTSTRAP_TAXONOMY_DRIFT: [${page.page_kind}]`);
  }
  const pageIdentity = { slug, kind: page.page_kind };
  return {
    slug,
    kind: page.page_kind,
    slots: slotIds.map((slotId) => buildSlot(pageIdentity, slotId, context))
  };
}

function buildSlot(page, slotId, context) {
  const spec = slotSpecs[slotId];
  const slotSeed = `${context.seed}|${page.slug}|${slotId}`;
  const slot = {
    slot_id: slotId,
    aspect_ratio: spec.aspect_ratio,
    dimensions_target: spec.dimensions_target,
    dimensions_min: spec.dimensions_min,
    descriptive_prompt: descriptivePrompt(page.kind, slotSeed, context),
    reference_path: spec.reference_path,
    drop_path: `06-images/pages/${page.slug}/${slotId}.${spec.format_preferred}`,
    format_preferred: spec.format_preferred,
    format_fallback: spec.format_fallback,
    exif_required: 'stripped'
  };

  return spec.text_safe_area ? { ...slot, text_safe_area: spec.text_safe_area } : slot;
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
