import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { planImageSlots } from '../../arch-plan-satellite-network/scripts/slot-planner.ts';
import { buildImageModel } from '../libraries/build-image-model.mjs';
import { weightedPick } from '../libraries/hash.mjs';
import { generateBackgroundSvg } from '../scripts/generate-background.mjs';
import { generateLogoSvg } from '../scripts/generate-logo.mjs';
import { loadHandoff, loadModel } from '../scripts/load-model.mjs';
import { runBootstrap, runBootstrapFromHandoff } from '../scripts/run-bootstrap.mjs';
import { validateImageManifestAgainstSchema } from './helpers/schema-validator.mjs';

const pageKinds = [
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
  'topic_hub',
  'question_detail',
  'topic_cluster',
  'geo_cluster',
  'thank_you'
];

const siteTypes = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'];

function persona(personaId = '0123456789abcdef', businessName = 'Helio Check') {
  return {
    _schema_version: '1.1.0',
    persona_id: personaId,
    business_name: businessName,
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

function pageSchema(siteType = 'local_qa', siteId = 'site-1', kinds = pageKinds) {
  return {
    _schema_version: '0.1.0',
    _identity_binding_hash: 'a'.repeat(64),
    site_id: siteId,
    site_type: siteType,
    pages: Object.fromEntries(kinds.map((pageKind) => [pageKind.replaceAll('_', '-'), {
      page_kind: pageKind,
      template_id: `${siteType}-${pageKind}`,
      entities: ['WebPage'],
      payload: [{ '@type': 'WebPage' }]
    }]))
  };
}

function tokensYaml(name = 'high-tech-blue', primary = '#14315f') {
  return `meta:\n  name: ${name}\nprimitive:\n  colors:\n    brand:\n      primary:\n        500: "${primary}"\n      secondary:\n        500: "#2b6f95"\n      accent:\n        500: "#f0b84b"\nsemantic:\n  colors:\n    light:\n      surface:\n        base: "#f8fbff"\n`;
}

async function writeJson(target, value) {
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
}

// Places the plan-produced 06-images/slot-plan.json input under the site root.
// A page schema the planner itself rejects yields a schema-invalid placeholder
// so loadModel still reaches its own PAGE_SCHEMA_DRIFT halt.
async function writeSlotPlan(outputPath, personaDoc, pageSchemaDoc, geography) {
  let slotPlan;
  try {
    slotPlan = planImageSlots({ persona: personaDoc, pageSchema: pageSchemaDoc, geography });
  } catch {
    slotPlan = { _schema_version: '1.0.0', site_id: pageSchemaDoc.site_id, persona_id: personaDoc.persona_id, geography, pages: [] };
  }
  await mkdir(path.join(outputPath, '06-images'), { recursive: true });
  await writeJson(path.join(outputPath, '06-images', 'slot-plan.json'), slotPlan);
}

async function withFixtureInputs(callback, options = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'image-bootstrap-'));
  const outputPath = path.join(root, 'site');
  const personaPath = path.join(root, 'persona.json');
  const pageSchemaPath = path.join(root, 'schema.json');
  const designTokensPath = path.join(root, 'tokens.yaml');
  const personaDoc = options.persona ?? persona();
  const pageSchemaDoc = options.pageSchema ?? pageSchema();
  const geography = options.geography ?? 'Phoenix, AZ';
  await mkdir(outputPath);
  await writeJson(personaPath, personaDoc);
  await writeJson(pageSchemaPath, pageSchemaDoc);
  await writeFile(designTokensPath, options.tokensYaml ?? tokensYaml());
  await writeSlotPlan(outputPath, personaDoc, pageSchemaDoc, geography);

  try {
    await callback({ root, outputPath, personaPath, pageSchemaPath, designTokensPath, geography, personaDoc, pageSchemaDoc, writeSlotPlan });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }) {
  return {
    persona_path: personaPath,
    page_schema_path: pageSchemaPath,
    design_tokens_path: designTokensPath,
    geography,
    output_path: outputPath
  };
}

async function assertBootstrapHaltsBeforeWrite(options, error) {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    await assert.rejects(
      () => runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath })),
      error
    );
    // The slot plan is a pre-placed input, not a bootstrap output.
    assert.deepEqual(await listFiles(outputPath), ['06-images/slot-plan.json']);
  }, options);
}

async function listFiles(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(current, entry.name);
    return entry.isDirectory() ? listFiles(root, fullPath) : [path.relative(root, fullPath).replaceAll(path.sep, '/')];
  }));
  return files.flat().sort();
}

async function snapshotFiles(root) {
  const files = await listFiles(root);
  return Object.fromEntries(await Promise.all(files.map(async (file) => [file, await readFile(path.join(root, file), 'utf8')])));
}

function assertFilesUnchanged(before, after, files) {
  for (const file of files) assert.equal(after[file], before[file], file);
}

function assertPortableSvg(svg) {
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script/i);
  assert.doesNotMatch(svg, /\s(?:href|xlink:href)=["']https?:/i);
  assert.doesNotMatch(svg, /@font-face/i);
  assert.doesNotMatch(svg, /data:image\//i);
}

test('slot and prompt taxonomies cover the producer enum exactly', async () => {
  const producerSchema = JSON.parse(await readFile('.claude/skills/arch-discover-page-schema/schema.schema.json', 'utf8'));
  const slotRules = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json', 'utf8'));
  const prompts = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json', 'utf8'));
  const producerKinds = producerSchema.$defs.page.properties.page_kind.enum.sort();
  assert.deepEqual(Object.keys(slotRules.rules).sort(), producerKinds);
  assert.deepEqual(Object.keys(prompts.page_kind_subjects).sort(), producerKinds);
});

test('four producer site types and all 15 page kinds build the wired shape', async () => {
  for (const siteType of siteTypes) {
    await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
      const model = await loadModel(imageInputs({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }));
      assert.equal(model.pages.length, 15);
      assert.deepEqual(model.pages.map((page) => page.kind).sort(), [...pageKinds].sort());
      assert.equal(model.persona.id, '0123456789abcdef');
      assert.equal(model.persona.brand_name, 'Helio Check');
      assert.equal(model.design_system_slug, 'high-tech-blue');
      assert.deepEqual(model.tokens.colors, {
        primary: '#14315f', secondary: '#2b6f95', accent: '#f0b84b', surface: '#f8fbff'
      });
    }, { pageSchema: pageSchema(siteType) });
  }
});

test('full bootstrap is byte-deterministic across reordered page keys', async () => {
  await withFixtureInputs(async ({ root, outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const secondOutput = path.join(root, 'second');
    const reorderedSchemaPath = path.join(root, 'reordered-schema.json');
    const original = pageSchema();
    const reorderedSchema = { ...original, pages: Object.fromEntries(Object.entries(original.pages).reverse()) };
    await writeJson(reorderedSchemaPath, reorderedSchema);
    await mkdir(secondOutput);
    await writeSlotPlan(secondOutput, persona(), reorderedSchema, geography);

    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));
    await runBootstrap(imageInputs({ personaPath, pageSchemaPath: reorderedSchemaPath, designTokensPath, geography, outputPath: secondOutput }));
    assert.deepEqual(await snapshotFiles(outputPath), await snapshotFiles(secondOutput));

    const manifest = JSON.parse(await readFile(path.join(outputPath, '06-images', 'image-manifest.json'), 'utf8'));
    const manifestSchema = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json', 'utf8'));
    const helperPrompt = await readFile(path.join(outputPath, '06-images', 'helper-prompt.md'), 'utf8');
    const dropPaths = manifest.pages.flatMap((page) => page.slots.map((slot) => slot.drop_path));
    const helperDropPaths = [...helperPrompt.matchAll(/06-images\/pages\/[^;\s]+/g)].map(([dropPath]) => dropPath);
    assert.deepEqual(validateImageManifestAgainstSchema(manifestSchema, manifest), []);
    assert.deepEqual(helperDropPaths.sort(), [...dropPaths].sort());
    for (const dropPath of dropPaths) await stat(path.join(outputPath, path.dirname(dropPath), '.gitkeep'));
  });
});

test('generated SVGs remain portable', async () => {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));
    for (const file of ['logo.svg', 'background.svg', 'og-card-template.svg']) {
      assertPortableSvg(await readFile(path.join(outputPath, '06-images', file), 'utf8'));
    }
  });
});

test('producer, page, and scalar drift halt before output writes', async () => {
  const cases = [
    { options: { persona: { ...persona(), persona_id: 'bad' } }, error: /PERSONA_SCHEMA_DRIFT/ },
    { options: { pageSchema: { ...pageSchema(), pages: {} } }, error: /PAGE_SCHEMA_DRIFT:.*pages/ },
    { options: { geography: '   ' }, error: /MISSING_INPUT: \[geography\]/ }
  ];
  for (const fixture of cases) {
    await assertBootstrapHaltsBeforeWrite(fixture.options, fixture.error);
  }
});

test('malformed token YAML halts before output writes', async () => {
  await assertBootstrapHaltsBeforeWrite({ tokensYaml: 'meta: [' }, /SATELLITE_TOKEN_SCHEMA_DRIFT/);
});

test('missing pinned token path halts before output writes', async () => {
  const missingSurface = tokensYaml().replace('        base: "#f8fbff"\n', '');
  await assertBootstrapHaltsBeforeWrite({ tokensYaml: missingSurface }, /SATELLITE_TOKEN_SCHEMA_DRIFT/);
});

test('invalid token color halts before output writes', async () => {
  await assertBootstrapHaltsBeforeWrite({ tokensYaml: tokensYaml('high-tech-blue', '#123') }, /SATELLITE_TOKEN_SCHEMA_DRIFT/);
});

test('unknown page kind halts before output writes', async () => {
  await assertBootstrapHaltsBeforeWrite(
    { pageSchema: pageSchema('local_qa', 'site-1', ['unknown_page_kind']) },
    /PAGE_SCHEMA_DRIFT/
  );
});

test('absent slot-plan input derives the plan in memory without writing it', async () => {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const slotPlanPath = path.join(outputPath, '06-images', 'slot-plan.json');
    await rm(slotPlanPath);
    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));
    await assert.rejects(() => stat(slotPlanPath), { code: 'ENOENT' });
    assert.ok((await listFiles(outputPath)).includes('06-images/image-manifest.json'));
  });
});

test('legacy bootstrap without slot-plan.json is byte-identical to the slot-plan-fed path', async () => {
  await withFixtureInputs(async ({ root, outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const legacyOutput = path.join(root, 'legacy');
    await mkdir(legacyOutput);

    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));
    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath: legacyOutput }));

    const fedSnapshot = await snapshotFiles(outputPath);
    const legacySnapshot = await snapshotFiles(legacyOutput);
    delete fedSnapshot['06-images/slot-plan.json'];
    assert.ok(!Object.hasOwn(legacySnapshot, '06-images/slot-plan.json'));
    assert.deepEqual(legacySnapshot, fedSnapshot);
  });
});

test('slot-plan site and persona drift halt with a named error', async () => {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const slotPlanPath = path.join(outputPath, '06-images', 'slot-plan.json');
    await writeJson(slotPlanPath, { ...JSON.parse(await readFile(slotPlanPath, 'utf8')), site_id: 'other-site' });
    await assert.rejects(
      () => runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath })),
      /HALT: SLOT_PLAN_DRIFT: \[site_id\]/
    );
  });
});

test('missing prompt-subject taxonomy lookup halts with a named error', async () => {
  const promptComponents = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json', 'utf8'));
  delete promptComponents.page_kind_subjects.geo_cluster;
  const pageSchemaDoc = pageSchema('local_qa', 'site-1', ['geo_cluster']);
  const slotPlan = planImageSlots({ persona: persona(), pageSchema: pageSchemaDoc, geography: 'Phoenix, AZ' });
  assert.throws(() => buildImageModel({
    persona: persona(),
    pageSchema: pageSchemaDoc,
    designTokens: { name: 'high-tech-blue', colors: { primary: '#14315f', secondary: '#2b6f95', accent: '#f0b84b', surface: '#f8fbff' } },
    geography: 'Phoenix, AZ',
    slotPlan,
    promptComponents,
    libraryVersions: { 'logo-templates': '1.0.0', 'background-patterns': '1.0.0' }
  }), /IMAGE_BOOTSTRAP_TAXONOMY_DRIFT: \[geo_cluster\]/);
});

test('library version drift halts before overwriting an existing manifest', async () => {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    await mkdir(path.join(outputPath, '06-images'), { recursive: true });
    await writeJson(path.join(outputPath, '06-images', 'image-manifest.json'), {
      _library_version: { 'logo-templates': '0.0.0', 'background-patterns': '1.0.0' }
    });
    await assert.rejects(
      () => runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath })),
      /HALT: LIBRARY_VERSION_MISMATCH: \[logo-templates\]/
    );
  });
});

test('handoff validation uses the five-key contract', async () => {
  await withFixtureInputs(async ({ root, outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const handoffPath = path.join(root, 'handoff.json');
    const inputs = { persona_path: personaPath, page_schema_path: pageSchemaPath, design_tokens_path: designTokensPath, geography, output_path: outputPath };
    await writeJson(handoffPath, { $schema: 'handoff-v1', inputs });
    assert.deepEqual(await loadHandoff(handoffPath), { inputs, subroutines: [] });
    await runBootstrapFromHandoff(handoffPath);

    const badHandoffPath = path.join(root, 'bad-handoff.json');
    await writeJson(badHandoffPath, { $schema: 'handoff-v1', inputs: { persona_path: personaPath } });
    await assert.rejects(
      () => loadHandoff(badHandoffPath),
      /MISSING_INPUT: \[page_schema_path, design_tokens_path, geography, output_path\]/
    );
  });
});

test('targeted handoff subroutines only write advertised outputs', async () => {
  await withFixtureInputs(async ({ root, outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const changedTokensPath = path.join(root, 'changed-tokens.yaml');
    await writeFile(changedTokensPath, tokensYaml('heritage-green', '#214f35'));
    await runBootstrap(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));

    const svgBefore = await snapshotFiles(outputPath);
    const svgHandoff = path.join(root, 'svg-handoff.json');
    await writeJson(svgHandoff, {
      $schema: 'handoff-v1', subroutines: ['targeted/regenerate-svg-only'],
      inputs: { persona_path: personaPath, page_schema_path: pageSchemaPath, design_tokens_path: changedTokensPath, geography, output_path: outputPath }
    });
    await runBootstrapFromHandoff(svgHandoff);
    assertFilesUnchanged(svgBefore, await snapshotFiles(outputPath), [
      '06-images/image-manifest.json', '06-images/helper-prompt.md',
      ...pageKinds.map((kind) => `06-images/pages/${kind.replaceAll('_', '-')}/.gitkeep`)
    ]);

    const manifestBefore = await snapshotFiles(outputPath);
    const manifestHandoff = path.join(root, 'manifest-handoff.json');
    await writeJson(manifestHandoff, {
      $schema: 'handoff-v1', subroutines: ['targeted/regenerate-manifest-only'],
      inputs: { persona_path: personaPath, page_schema_path: pageSchemaPath, design_tokens_path: changedTokensPath, geography, output_path: outputPath }
    });
    await runBootstrapFromHandoff(manifestHandoff);
    assertFilesUnchanged(manifestBefore, await snapshotFiles(outputPath), [
      '06-images/logo.svg', '06-images/background.svg', '06-images/og-card-template.svg'
    ]);
  });
});

test('satellite token gate accepts valid YAML and rejects malformed contracts', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'satellite-token-gate-'));
  const script = '.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs';
  try {
    const fixtures = [
      { text: tokensYaml(), status: 0 },
      { text: 'meta: [', status: 1 },
      { text: tokensYaml().replace('  name: high-tech-blue\n', ''), status: 1 },
      { text: tokensYaml('high-tech-blue', '#123'), status: 1 }
    ];
    for (const [index, fixture] of fixtures.entries()) {
      const target = path.join(root, `${index}.yaml`);
      const canonical = path.join(root, `${index}-canonical.yaml`);
      await writeFile(target, fixture.text);
      await symlink(target, canonical);
      const result = spawnSync(process.execPath, [script, '--tokens-path', target, '--canonical-path', canonical], { encoding: 'utf8' });
      assert.equal(result.status, fixture.status);
      if (fixture.status !== 0) assert.match(result.stderr, /SATELLITE_TOKEN_SCHEMA_DRIFT/);
    }
    const stray = path.join(root, 'stray.yaml');
    const strayCanonical = path.join(root, 'stray-canonical.yaml');
    await writeFile(stray, tokensYaml());
    await writeFile(strayCanonical, tokensYaml());
    const divergence = spawnSync(process.execPath, [script, '--tokens-path', stray, '--canonical-path', strayCanonical], { encoding: 'utf8' });
    assert.equal(divergence.status, 1);
    assert.match(divergence.stderr, /SATELLITE_TOKEN_PATH_DIVERGENCE/);
    const gates = JSON.parse(await readFile('.claude/skills/design-create-design-system/verification-gates.json', 'utf8'));
    // Gate binds the satellite route (phase binding moved to routes per
    // gate-input-sources D2); assert it covers satellite and not default.
    assert.deepEqual(gates.gates[0].routes, ['satellite']);
    assert.ok(!gates.gates[0].routes.includes('default'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('synthetic 10-site sample has unique logo/background pairs and bounded background dominance', async () => {
  const weights = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json', 'utf8'));
  const combinations = new Set();
  const backgroundFamilies = [];
  for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 8, 10]) {
    const personaId = index.toString(16).padStart(16, '0');
    await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
      const model = await loadModel(imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }));
      combinations.add(`${generateLogoSvg(model)}\n${await generateBackgroundSvg(model)}`);
      backgroundFamilies.push(weightedPick(weights.weights, `${model.seed}|background-family`));
    }, { persona: persona(personaId, `Helio Sample ${index}`), pageSchema: pageSchema('local_qa', `sample-${index}`) });
  }
  const counts = Object.fromEntries([...new Set(backgroundFamilies)].map((family) => [family, backgroundFamilies.filter((value) => value === family).length]));
  assert.equal(combinations.size, 10);
  assert.ok(Math.max(...Object.values(counts)) <= 3);
});

test('buildImageModel emits empty slots for kinds outside the slot taxonomy', async () => {
  const pageSchemaDoc = pageSchema('local_qa', 'site-1', ['home', 'not_found']);
  const slotPlan = planImageSlots({ persona: persona(), pageSchema: pageSchemaDoc, geography: 'Phoenix, AZ' });
  const model = buildImageModel({
    persona: persona(),
    pageSchema: pageSchemaDoc,
    designTokens: { name: 'high-tech-blue', colors: { primary: '#14315f', secondary: '#2b6f95', accent: '#f0b84b', surface: '#f8fbff' } },
    geography: 'Phoenix, AZ',
    slotPlan,
    promptComponents: JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/prompt-components.json', 'utf8')),
    libraryVersions: { 'logo-templates': '1.0.0', 'background-patterns': '1.0.0' }
  });
  const byKind = new Map(model.pages.map((page) => [page.kind, page]));
  assert.deepEqual(byKind.get('not_found').slots, []);
  assert.deepEqual(byKind.get('home').slots.map((slot) => slot.slot_id), ['hero', 'inline_1', 'og_card']);
});

test('svg_only bootstrap writes the three SVGs and no manifest outputs', async () => {
  await withFixtureInputs(async ({ outputPath, personaPath, pageSchemaPath, designTokensPath, geography }) => {
    const slotPlanPath = path.join(outputPath, '06-images', 'slot-plan.json');
    await writeFile(slotPlanPath, 'not json');
    await runBootstrap({ ...imageInputs({ personaPath, pageSchemaPath, designTokensPath, geography, outputPath }), svg_only: true });
    assert.deepEqual(await listFiles(outputPath), [
      '06-images/background.svg',
      '06-images/logo.svg',
      '06-images/og-card-template.svg',
      '06-images/slot-plan.json'
    ]);
    assert.equal(await readFile(slotPlanPath, 'utf8'), 'not json');
  });
});
