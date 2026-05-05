import { readFile } from 'node:fs/promises';

import { pick, sha256Hex } from './hash.mjs';

export const leaf4PageKinds = [
  'home',
  'service',
  'service_city',
  'about',
  'contact',
  'blog_post',
  'topn_list',
  'provider_review',
  'comparison',
  'article',
  'topic_hub'
];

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
  const siteId = inputs.anatomy.site_id;
  const personaId = inputs.persona.id;
  const designSystemSlug = inputs.chosenDs.chosen_ds_slug;
  const seed = sha256Hex(`${personaId}|${inputs.persona.niche}|${inputs.persona.geography.slug}|${designSystemSlug}|image-bootstrap:v1`);

  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    persona_id: personaId,
    design_system_slug: designSystemSlug,
    tokens: inputs.chosenDs.tokens,
    persona: inputs.persona,
    seed,
    _library_version: inputs.libraryVersions,
    aspect_tolerance_pct: 2,
    dimensions_tolerance_pct: 5,
    pages: inputs.anatomy.pages.map((page) => buildPage(page, inputs, seed))
  };
}

function buildPage(page, inputs, seed) {
  const slotIds = inputs.slotRules.rules[page.page_kind];
  return {
    slug: page.slug,
    kind: page.page_kind,
    slots: slotIds.map((slotId) => buildSlot(page, slotId, inputs, seed))
  };
}

function buildSlot(page, slotId, inputs, seed) {
  const spec = slotSpecs[slotId];
  const slotSeed = `${seed}|${page.slug}|${slotId}`;
  const slot = {
    slot_id: slotId,
    aspect_ratio: spec.aspect_ratio,
    dimensions_target: spec.dimensions_target,
    dimensions_min: spec.dimensions_min,
    descriptive_prompt: descriptivePrompt(page.page_kind, inputs, slotSeed),
    reference_path: spec.reference_path,
    drop_path: `06-images/pages/${page.slug}/${slotId}.${spec.format_preferred}`,
    format_preferred: spec.format_preferred,
    format_fallback: spec.format_fallback,
    exif_required: 'stripped'
  };

  return spec.text_safe_area ? { ...slot, text_safe_area: spec.text_safe_area } : slot;
}

function descriptivePrompt(pageKind, inputs, seed) {
  const components = inputs.promptComponents;
  const archetype = inputs.persona.brand_archetype;
  const geographySlug = inputs.persona.geography.slug;
  const designSystemSlug = inputs.chosenDs.chosen_ds_slug;
  const archetypeDescriptors = components.archetype_descriptors[archetype] ?? components.archetype_descriptors.default;
  const geoDescriptors = components.geo_descriptors[geographySlug] ?? components.geo_descriptors.default;
  const designDescriptors = components.design_system_descriptors[designSystemSlug] ?? components.design_system_descriptors.default;

  return [
    pick(archetypeDescriptors, `${seed}|archetype`),
    pick(components.page_kind_subjects[pageKind], `${seed}|subject`),
    pick(geoDescriptors, `${seed}|geo`),
    pick(components.lighting_descriptors, `${seed}|lighting`),
    pick(designDescriptors, `${seed}|style`)
  ].join(' ');
}

export function assertAnatomyCompatible(slotRules, anatomy) {
  if (slotRules._compatible_anatomy_schema_version !== anatomy._schema_version) {
    throw new Error(`ANATOMY_SCHEMA_DRIFT: expected ${slotRules._compatible_anatomy_schema_version}, got ${anatomy._schema_version}`);
  }
}

export function assertLeaf4Coverage(slotRules) {
  const actual = Object.keys(slotRules.rules).sort();
  const expected = [...leaf4PageKinds].sort();
  if (actual.join('|') !== expected.join('|')) {
    throw new Error(`ANATOMY_SCHEMA_DRIFT: expected page kinds ${expected.join(',')}, got ${actual.join(',')}`);
  }
}
