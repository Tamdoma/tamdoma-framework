import { strict as assert } from 'node:assert';
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { leaf4PageKinds } from '../libraries/build-image-model.mjs';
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
  'topic_hub'
];

const persona = {
  id: 'helio-check-phoenix',
  niche: 'solar maintenance',
  geography: { slug: 'phoenix-az' },
  brand_archetype: 'high_tech',
  brand_name: 'Helio Check'
};

const chosenDesignSystem = {
  chosen_ds_slug: 'high-tech-blue',
  tokens: {
    colors: {
      primary: '#14315f',
      secondary: '#2b6f95',
      accent: '#f0b84b',
      surface: '#f8fbff'
    }
  }
};

function anatomy(siteId = 'helio-check') {
  return {
    _schema_version: '0.1.0',
    site_id: siteId,
    pages: pageKinds.map((pageKind) => ({
      slug: pageKind.replaceAll('_', '-'),
      page_kind: pageKind
    }))
  };
}

async function writeJson(target, value) {
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
}

async function withFixtureInputs(callback) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'image-bootstrap-'));
  const personaPath = path.join(root, 'persona.json');
  const anatomyPath = path.join(root, 'anatomy.json');
  const chosenDsPath = path.join(root, 'chosen-ds.json');

  await writeJson(personaPath, persona);
  await writeJson(anatomyPath, anatomy());
  await writeJson(chosenDsPath, chosenDesignSystem);

  try {
    await callback({ root, personaPath, anatomyPath, chosenDsPath });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function listFiles(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      return listFiles(root, fullPath);
    }
    return [path.relative(root, fullPath).replaceAll(path.sep, '/')];
  }));

  return files.flat().sort();
}

async function snapshotFiles(root) {
  const files = await listFiles(root);
  const pairs = await Promise.all(files.map(async (file) => [file, await readFile(path.join(root, file), 'utf8')]));
  return Object.fromEntries(pairs);
}

function assertFilesUnchanged(before, after, files) {
  for (const file of files) {
    assert.equal(after[file], before[file], file);
  }
}

function assertPortableSvg(svg) {
  assert.match(svg, /^<svg /);
  assert.doesNotMatch(svg, /<script/i);
  assert.doesNotMatch(svg, /\s(?:href|xlink:href)=["']https?:/i);
  assert.doesNotMatch(svg, /@font-face/i);
  assert.doesNotMatch(svg, /data:image\//i);
}

test('slot rules cover the Leaf 4 page-kind snapshot exactly', async () => {
  const slotRules = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json', 'utf8'));
  assert.deepEqual(Object.keys(slotRules.rules).sort(), [...leaf4PageKinds].sort());
  assert.equal(slotRules._compatible_anatomy_schema_version, '0.1.0');
});

test('full bootstrap is byte-deterministic and writes manifest/helper parity', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    const firstOutput = path.join(root, 'first');
    const secondOutput = path.join(root, 'second');
    await mkdir(firstOutput);
    await mkdir(secondOutput);

    await runBootstrap(personaPath, anatomyPath, chosenDsPath, firstOutput);
    await runBootstrap(personaPath, anatomyPath, chosenDsPath, secondOutput);

    assert.deepEqual(await snapshotFiles(firstOutput), await snapshotFiles(secondOutput));

    const manifest = JSON.parse(await readFile(path.join(firstOutput, '06-images', 'image-manifest.json'), 'utf8'));
    const manifestSchema = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json', 'utf8'));
    const helperPrompt = await readFile(path.join(firstOutput, '06-images', 'helper-prompt.md'), 'utf8');
    const dropPaths = manifest.pages.flatMap((page) => page.slots.map((slot) => slot.drop_path));
    const helperDropPaths = [...helperPrompt.matchAll(/06-images\/pages\/[^;\s]+/g)].map(([dropPath]) => dropPath);

    assert.deepEqual(validateImageManifestAgainstSchema(manifestSchema, manifest), []);
    assert.deepEqual(validateImageManifestAgainstSchema(manifestSchema, { ...manifest, pages: [] }), ['SCHEMA_MIN_ITEMS:manifest.pages']);
    assert.deepEqual(helperDropPaths.sort(), [...dropPaths].sort());

    for (const dropPath of dropPaths) {
      assert.match(dropPath, /^06-images\/pages\/[^/]+\/[^/]+\.(?:webp|png)$/);
      await stat(path.join(firstOutput, path.dirname(dropPath), '.gitkeep'));
    }
  });
});

test('generated SVGs remain portable', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    await runBootstrap(personaPath, anatomyPath, chosenDsPath, root);
    const svgPaths = [
      path.join(root, '06-images', 'logo.svg'),
      path.join(root, '06-images', 'background.svg'),
      path.join(root, '06-images', 'og-card-template.svg')
    ];

    for (const svgPath of svgPaths) {
      assertPortableSvg(await readFile(svgPath, 'utf8'));
    }
  });
});

test('generated SVGs declare stable viewboxes for expected render sizes', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    await runBootstrap(personaPath, anatomyPath, chosenDsPath, root);
    const renderSizes = [
      { width: 1200, height: 600 },
      { width: 800, height: 400 },
      { width: 200, height: 100 }
    ];
    const svgPaths = [
      path.join(root, '06-images', 'logo.svg'),
      path.join(root, '06-images', 'background.svg'),
      path.join(root, '06-images', 'og-card-template.svg')
    ];

    for (const svgPath of svgPaths) {
      const svg = await readFile(svgPath, 'utf8');
      const viewBox = svg.match(/viewBox="0 0 ([0-9]+) ([0-9]+)"/);
      assert.ok(viewBox);
      for (const renderSize of renderSizes) {
        assert.ok(renderSize.width / Number(viewBox[1]) > 0);
        assert.ok(renderSize.height / Number(viewBox[2]) > 0);
      }
    }
  });
});

test('anatomy schema drift halts with named error', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'image-bootstrap-drift-'));
  const personaPath = path.join(root, 'persona.json');
  const anatomyPath = path.join(root, 'anatomy.json');
  const chosenDsPath = path.join(root, 'chosen-ds.json');

  await writeJson(personaPath, persona);
  await writeJson(anatomyPath, { ...anatomy(), _schema_version: '0.2.0' });
  await writeJson(chosenDsPath, chosenDesignSystem);

  try {
    await assert.rejects(
      () => loadModel(personaPath, anatomyPath, chosenDsPath, root),
      /ANATOMY_SCHEMA_DRIFT: expected 0\.1\.0, got 0\.2\.0/
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('library version drift halts before overwriting an existing manifest', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    await mkdir(path.join(root, '06-images'));
    await writeJson(path.join(root, '06-images', 'image-manifest.json'), {
      _library_version: {
        'logo-templates': '0.0.0',
        'background-patterns': '1.0.0'
      }
    });

    await assert.rejects(
      () => runBootstrap(personaPath, anatomyPath, chosenDsPath, root),
      /HALT: LIBRARY_VERSION_MISMATCH: \[logo-templates\]/
    );
  });
});

test('handoff and token-shape validation use named halts', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    const handoffPath = path.join(root, 'handoff.json');
    await writeJson(handoffPath, {
      $schema: 'handoff-v1',
      inputs: {
        persona_path: personaPath,
        anatomy_path: anatomyPath,
        chosen_design_system_path: chosenDsPath,
        output_path: root
      }
    });

    assert.deepEqual(await loadHandoff(handoffPath), {
      inputs: {
        persona_path: personaPath,
        anatomy_path: anatomyPath,
        chosen_design_system_path: chosenDsPath,
        output_path: root
      },
      subroutines: []
    });
    await runBootstrapFromHandoff(handoffPath);

    const badHandoffPath = path.join(root, 'bad-handoff.json');
    await writeJson(badHandoffPath, { $schema: 'handoff-v1', inputs: { persona_path: personaPath } });
    await assert.rejects(
      () => loadHandoff(badHandoffPath),
      /HALT: MISSING_INPUT: \[anatomy_path, chosen_design_system_path, output_path\]/
    );

    await assert.rejects(
      () => loadHandoff(path.join(root, 'missing-handoff.json')),
      /HALT: INVALID_HANDOFF: handoff file not found/
    );

    const malformedHandoffPath = path.join(root, 'malformed-handoff.json');
    await writeFile(malformedHandoffPath, '{');
    await assert.rejects(
      () => loadHandoff(malformedHandoffPath),
      /HALT: INVALID_HANDOFF: handoff JSON is malformed/
    );

    const badChosenDsPath = path.join(root, 'bad-chosen-ds.json');
    await writeJson(badChosenDsPath, { chosen_ds_slug: 'high-tech-blue', tokens: { colors: { primary: '#123456' } } });
    await assert.rejects(
      () => runBootstrap(personaPath, anatomyPath, badChosenDsPath, root),
      /HALT: DESIGN_TOKEN_SCHEMA_DRIFT: \[tokens\.colors\.secondary, tokens\.colors\.accent, tokens\.colors\.surface\]/
    );
  });
});

test('targeted handoff subroutines only write their advertised outputs', async () => {
  await withFixtureInputs(async ({ root, personaPath, anatomyPath, chosenDsPath }) => {
    const outputPath = path.join(root, 'site');
    const changedDsPath = path.join(root, 'changed-chosen-ds.json');
    await mkdir(outputPath);
    await writeJson(changedDsPath, {
      chosen_ds_slug: 'high-tech-green',
      tokens: {
        colors: {
          primary: '#214f35',
          secondary: '#3a7d5a',
          accent: '#f0b84b',
          surface: '#f8fbff'
        }
      }
    });

    await runBootstrap(personaPath, anatomyPath, chosenDsPath, outputPath);
    const svgOnlyBefore = await snapshotFiles(outputPath);
    const svgOnlyHandoffPath = path.join(root, 'svg-only-handoff.json');
    await writeJson(svgOnlyHandoffPath, {
      $schema: 'handoff-v1',
      subroutines: ['targeted/regenerate-svg-only'],
      inputs: {
        persona_path: personaPath,
        anatomy_path: anatomyPath,
        chosen_design_system_path: changedDsPath,
        output_path: outputPath
      }
    });

    await runBootstrapFromHandoff(svgOnlyHandoffPath);
    const svgOnlyAfter = await snapshotFiles(outputPath);
    assertFilesUnchanged(svgOnlyBefore, svgOnlyAfter, [
      '06-images/image-manifest.json',
      '06-images/helper-prompt.md',
      ...pageKinds.map((pageKind) => `06-images/pages/${pageKind.replaceAll('_', '-')}/.gitkeep`)
    ]);

    const manifestOnlyBefore = await snapshotFiles(outputPath);
    const manifestOnlyHandoffPath = path.join(root, 'manifest-only-handoff.json');
    await writeJson(manifestOnlyHandoffPath, {
      $schema: 'handoff-v1',
      subroutines: ['targeted/regenerate-manifest-only'],
      inputs: {
        persona_path: personaPath,
        anatomy_path: anatomyPath,
        chosen_design_system_path: changedDsPath,
        output_path: outputPath
      }
    });

    await runBootstrapFromHandoff(manifestOnlyHandoffPath);
    const manifestOnlyAfter = await snapshotFiles(outputPath);
    assertFilesUnchanged(manifestOnlyBefore, manifestOnlyAfter, [
      '06-images/logo.svg',
      '06-images/background.svg',
      '06-images/og-card-template.svg'
    ]);

    const unknownHandoffPath = path.join(root, 'unknown-handoff.json');
    const unknownBefore = await snapshotFiles(outputPath);
    await writeJson(unknownHandoffPath, {
      $schema: 'handoff-v1',
      subroutines: ['targeted/regenerate-svg-only', 'targeted/regenerate-raster-only'],
      inputs: {
        persona_path: personaPath,
        anatomy_path: anatomyPath,
        chosen_design_system_path: changedDsPath,
        output_path: outputPath
      }
    });
    await assert.rejects(
      () => runBootstrapFromHandoff(unknownHandoffPath),
      /HALT: UNKNOWN_SUBROUTINE: \[targeted\/regenerate-raster-only\]/
    );
    assert.deepEqual(await snapshotFiles(outputPath), unknownBefore);
  });
});

test('synthetic 10-site sample has unique logo/background pairs and bounded background dominance', async () => {
  const weights = JSON.parse(await readFile('.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json', 'utf8'));
  const ids = ['sample-0', 'sample-1', 'sample-2', 'sample-3', 'sample-4', 'sample-5', 'sample-6', 'sample-10', 'sample-14', 'sample-15'];
  const combinations = new Set();
  const backgroundFamilies = [];

  for (const id of ids) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'image-bootstrap-sample-'));
    const personaPath = path.join(root, 'persona.json');
    const anatomyPath = path.join(root, 'anatomy.json');
    const chosenDsPath = path.join(root, 'chosen-ds.json');
    const samplePersona = { ...persona, id, brand_name: `Helio ${id}` };

    await writeJson(personaPath, samplePersona);
    await writeJson(anatomyPath, anatomy(id));
    await writeJson(chosenDsPath, chosenDesignSystem);

    try {
      const model = await loadModel(personaPath, anatomyPath, chosenDsPath, root);
      combinations.add(`${generateLogoSvg(model)}\n${await generateBackgroundSvg(model)}`);
      backgroundFamilies.push(weightedPick(weights.weights, `${model.seed}|background-family`));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }

  const backgroundCounts = Object.fromEntries([...new Set(backgroundFamilies)].map((family) => [
    family,
    backgroundFamilies.filter((value) => value === family).length
  ]));

  assert.equal(combinations.size, 10);
  assert.ok(Math.max(...Object.values(backgroundCounts)) <= 3);
});
