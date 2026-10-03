import { strict as assert } from 'node:assert';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { planImageSlots } from '../../arch-plan-satellite-network/scripts/slot-planner.ts';
import { pick, sha256Hex } from '../libraries/hash.mjs';
import { writeImageManifest } from '../scripts/emit-image-manifest.mjs';
import { helperPrompt } from '../scripts/emit-helper-prompt.mjs';
import { loadModel } from '../scripts/load-model.mjs';

// The pre-move derivation, frozen verbatim from build-image-model.mjs so the
// slot-plan-fed path is compared against what the code did before the split.
const oldSlotSpecs = {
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

function oldBuildImageModel(inputs) {
  const siteId = inputs.pageSchema.site_id;
  const personaId = inputs.persona.persona_id;
  const designSystemSlug = inputs.designTokens.name;
  const seed = sha256Hex(`${personaId}|${siteId}|${designSystemSlug}|image-bootstrap:v2`);
  const geographySlug = oldSlugify(inputs.geography);
  const persona = {
    id: personaId,
    brand_name: inputs.persona.business_name,
    brand_archetype: inputs.persona.brand_archetype
  };
  const context = { inputs, seed, persona, geographySlug };
  const pages = Object.entries(inputs.pageSchema.pages)
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([slug, page]) => oldBuildPage(slug, page, context));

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

function oldBuildPage(slug, page, context) {
  const slotIds = context.inputs.slotRules.rules[page.page_kind];
  const subjects = context.inputs.promptComponents.page_kind_subjects[page.page_kind];
  if (!slotIds || !subjects) {
    throw new Error(`HALT: IMAGE_BOOTSTRAP_TAXONOMY_DRIFT: [${page.page_kind}]`);
  }
  const pageIdentity = { slug, kind: page.page_kind };
  return {
    slug,
    kind: page.page_kind,
    slots: slotIds.map((slotId) => oldBuildSlot(pageIdentity, slotId, context))
  };
}

function oldBuildSlot(page, slotId, context) {
  const spec = oldSlotSpecs[slotId];
  const slotSeed = `${context.seed}|${page.slug}|${slotId}`;
  const slot = {
    slot_id: slotId,
    aspect_ratio: spec.aspect_ratio,
    dimensions_target: spec.dimensions_target,
    dimensions_min: spec.dimensions_min,
    descriptive_prompt: oldDescriptivePrompt(page.kind, slotSeed, context),
    reference_path: spec.reference_path,
    drop_path: `06-images/pages/${page.slug}/${slotId}.${spec.format_preferred}`,
    format_preferred: spec.format_preferred,
    format_fallback: spec.format_fallback,
    exif_required: 'stripped'
  };

  return spec.text_safe_area ? { ...slot, text_safe_area: spec.text_safe_area } : slot;
}

function oldDescriptivePrompt(pageKind, seed, context) {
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

function oldSlugify(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// --- fixture ---

const pageKinds = [
  'home', 'service', 'service_city', 'about', 'contact', 'blog_post', 'topn_list',
  'provider_review', 'comparison', 'article', 'topic_hub', 'question_detail',
  'topic_cluster', 'geo_cluster', 'thank_you'
];

function persona() {
  return {
    _schema_version: '1.1.0',
    persona_id: '0123456789abcdef',
    business_name: 'Helio Check',
    brand_archetype: 'methodical_diagnostician',
    temperament: 'neutral',
    tone_of_voice: 'Clear, practical, locally aware, and focused on useful evidence.',
    writing_instructions: 'Use direct sentences, explain technical details plainly, avoid hype, and connect each recommendation to observable local conditions.',
    voice_seed: {
      sentence_length_band: { min: 8, max: 24, target_mean: 16, target_variance: 4 },
      formality: 3,
      signature_transitions: ['For example', 'In practice', 'That means', 'The result', 'From there'],
      banned_transitions: ['Furthermore', 'Moreover', 'In conclusion', 'Delve into', 'It is important'],
      sensory_preference: 'visual',
      clause_depth_target: 2
    },
    editorial_identity: {
      identity_id: 'ed-01',
      site_reason: 'This site exists so homeowners can separate routine fixes from structural problems before they call anyone.',
      topic_focus: 'Repair versus replacement judgments, red-flag symptoms, and questions worth asking during an estimate.',
      research_method: 'Cross-checks manufacturer installation guides, municipal code summaries, and inspection checklists against each other.',
      voice: 'A plain-spoken explainer that favors plain cause-and-effect over jargon.'
    }
  };
}

function pageSchema() {
  return {
    _schema_version: '0.1.0',
    _identity_binding_hash: 'a'.repeat(64),
    site_id: 'site-1',
    site_type: 'local_qa',
    pages: Object.fromEntries(pageKinds.map((pageKind) => [pageKind.replaceAll('_', '-'), {
      page_kind: pageKind,
      template_id: `local_qa-${pageKind}`,
      entities: ['WebPage'],
      payload: [{ '@type': 'WebPage' }]
    }]))
  };
}

const tokensYamlText = `meta:
  name: heritage-green
primitive:
  colors:
    brand:
      primary:
        500: "#214f35"
      secondary:
        500: "#2b6f95"
      accent:
        500: "#f0b84b"
semantic:
  colors:
    light:
      surface:
        base: "#f8fbff"
`;

async function writeJson(target, value) {
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
}

test('manifest bytes are identical across the slot-plan move', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'slot-plan-parity-'));
  const geography = 'Phoenix, AZ';
  const personaDoc = persona();
  const pageSchemaDoc = pageSchema();
  const personaPath = path.join(root, 'persona.json');
  const pageSchemaPath = path.join(root, 'schema.json');
  const designTokensPath = path.join(root, 'tokens.yaml');
  const outputPath = path.join(root, 'site');
  const oldOutputPath = path.join(root, 'site-old');
  try {
    await mkdir(outputPath);
    await mkdir(oldOutputPath);
    await writeJson(personaPath, personaDoc);
    await writeJson(pageSchemaPath, pageSchemaDoc);
    await writeFile(designTokensPath, tokensYamlText);
    await mkdir(path.join(outputPath, '06-images'), { recursive: true });
    await writeJson(
      path.join(outputPath, '06-images', 'slot-plan.json'),
      planImageSlots({ persona: personaDoc, pageSchema: pageSchemaDoc, geography })
    );

    const newModel = await loadModel({
      persona_path: personaPath,
      page_schema_path: pageSchemaPath,
      design_tokens_path: designTokensPath,
      geography,
      output_path: outputPath
    });
    const oldModel = oldBuildImageModel({
      persona: personaDoc,
      pageSchema: pageSchemaDoc,
      designTokens: { name: 'heritage-green', colors: { primary: '#214f35', secondary: '#2b6f95', accent: '#f0b84b', surface: '#f8fbff' } },
      geography,
      slotRules: JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json', 'utf8')),
      promptComponents: JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json', 'utf8')),
      libraryVersions: { 'logo-templates': '1.0.0', 'background-patterns': '1.0.0' }
    });

    await writeImageManifest(newModel, outputPath);
    await writeImageManifest(oldModel, oldOutputPath);
    const newManifest = await readFile(path.join(outputPath, '06-images', 'image-manifest.json'), 'utf8');
    const oldManifest = await readFile(path.join(oldOutputPath, '06-images', 'image-manifest.json'), 'utf8');
    assert.equal(newManifest, oldManifest);
    assert.equal(helperPrompt(newModel), helperPrompt(oldModel));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
