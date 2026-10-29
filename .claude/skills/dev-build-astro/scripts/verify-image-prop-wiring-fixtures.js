#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const fixtureRoot = process.env.IMAGE_PROP_WIRING_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'image-prop-wiring');
const verifier = path.join(__dirname, 'verify-composition-coverage.js');

function walkFixtureDirs() {
  return fs.readdirSync(fixtureRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function mkdirp(target) {
  fs.mkdirSync(target, { recursive: true });
}

function writeJson(target, value) {
  mkdirp(path.dirname(target));
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function writeText(target, value) {
  mkdirp(path.dirname(target));
  fs.writeFileSync(target, value, 'utf8');
}

function materializeFixture(name) {
  const fixture = JSON.parse(fs.readFileSync(path.join(fixtureRoot, name, 'fixture.json'), 'utf8'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `image-prop-wiring-${name}-`));
  const projectPath = path.join(root, 'project');
  const compositionMapsPath = path.join(root, 'composition-maps');

  writeJson(path.join(projectPath, '_component-map.json'), {
    $schema: 'component-map-v1',
    components: fixture.components
  });

  for (const asset of fixture.publicAssets || []) {
    writeText(path.join(projectPath, 'public', asset.replace(/^\/+/, '')), 'fixture');
  }

  if (fixture.imageManifestVersion) {
    writeJson(path.join(projectPath, '06-images', 'image-manifest.json'), {
      _schema_version: fixture.imageManifestVersion,
      _library_version: { 'logo-templates': 'fixture', 'background-patterns': 'fixture' },
      site_id: 'fixture',
      persona_id: 'fixture',
      design_system_slug: 'fixture',
      aspect_tolerance_pct: 2,
      dimensions_tolerance_pct: 5,
      pages: [{
        slug: 'home',
        kind: 'fixture',
        slots: [{
          slot_id: 'hero',
          aspect_ratio: '16:9',
          dimensions_target: { width: 1200, height: 675 },
          dimensions_min: { width: 800, height: 450 },
          descriptive_prompt: 'Fixture prompt',
          reference_path: '06-images/background.svg',
          drop_path: '06-images/pages/home/hero.webp',
          format_preferred: 'webp',
          format_fallback: 'jpg',
          exif_required: 'stripped'
        }]
      }]
    });
  }

  if (fixture.assignmentManifest) {
    writeJson(path.join(compositionMapsPath, 'assignment-manifest.json'), fixture.assignmentManifest);
  }

  if (fixture.kind === 'custom') {
    writeJson(path.join(compositionMapsPath, 'custom', `${fixture.slug}.json`), fixture.composition);
    writeJson(path.join(projectPath, 'src', 'data', 'pages', `${fixture.slug === 'homepage' ? 'home' : fixture.slug}.json`), fixture.data);
    for (const extra of fixture.extraPages || []) {
      writeJson(path.join(compositionMapsPath, 'custom', `${extra.slug}.json`), extra.composition);
      writeJson(path.join(projectPath, 'src', 'data', 'pages', `${extra.slug}.json`), extra.data);
    }
  } else if (fixture.kind === 'template') {
    writeJson(path.join(compositionMapsPath, 'templates', `${fixture.templateType}.json`), fixture.composition);
    if (fixture.tsData) {
      writeText(path.join(projectPath, 'src', 'data', `${fixture.templateType}s`, '_compositions.ts'), fixture.tsComposition);
      writeText(path.join(projectPath, 'src', 'data', `${fixture.templateType}s`, `${fixture.slug}.ts`), fixture.tsData);
    } else {
      writeJson(path.join(projectPath, 'src', 'data', `${fixture.templateType}s`, `${fixture.slug}.json`), fixture.data);
    }
  }

  // .page-map.json is the membership/data-file authority for compositions
  // (composition-page-map): bind each materialized page by its unit id.
  if (fixture.kind === 'custom') {
    const bindingOf = (slug, pageRoute, rel) => ({
      route: pageRoute, unit_id: slug, data_file: rel, template: null, sources: [],
    });
    const entries = [bindingOf(fixture.slug, fixture.composition.page || `/${fixture.slug}/`, `src/data/pages/${fixture.slug === 'homepage' ? 'home' : fixture.slug}.json`)];
    for (const extra of fixture.extraPages || []) {
      entries.push(bindingOf(extra.slug, extra.composition.page || `/${extra.slug}/`, `src/data/pages/${extra.slug}.json`));
    }
    writeJson(path.join(projectPath, '.page-map.json'), entries);
  } else if (fixture.kind === 'template') {
    const ext = fixture.tsData ? 'ts' : 'json';
    writeJson(path.join(projectPath, '.page-map.json'), [{
      route: `/${fixture.templateType}s/${fixture.slug}/`, unit_id: fixture.slug,
      data_file: `src/data/${fixture.templateType}s/${fixture.slug}.${ext}`,
      template: fixture.templateType, sources: [],
    }]);
  }

  return { fixture, projectPath, compositionMapsPath };
}

function runVerifier(projectPath, compositionMapsPath) {
  const result = spawnSync(process.execPath, [
    verifier,
    '--project-path',
    projectPath,
    '--composition-maps-path',
    compositionMapsPath
  ], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
  return {
    status: result.status,
    output: `${result.stdout || ''}${result.stderr || ''}`
  };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

let failures = 0;
for (const name of walkFixtureDirs()) {
  try {
    const { fixture, projectPath, compositionMapsPath } = materializeFixture(name);
    const dataPath = fixture.kind === 'custom'
      ? path.join(projectPath, 'src', 'data', 'pages', `${fixture.slug === 'homepage' ? 'home' : fixture.slug}.json`)
      : path.join(projectPath, 'src', 'data', `${fixture.templateType}s`, `${fixture.slug}.json`);
    const before = fs.existsSync(dataPath) ? fs.readFileSync(dataPath, 'utf8') : '';
    const result = runVerifier(projectPath, compositionMapsPath);
    const shouldPass = fixture.expectStatus === 'pass';
    assert(shouldPass ? result.status === 0 : result.status !== 0, `${name} expected ${fixture.expectStatus}\n${result.output}`);
    for (const expected of fixture.expectIncludes || []) {
      assert(result.output.includes(expected), `${name} expected output to include ${expected}\n${result.output}`);
    }
    if (fixture.runTwice) {
      const second = runVerifier(projectPath, compositionMapsPath);
      const after = fs.existsSync(dataPath) ? fs.readFileSync(dataPath, 'utf8') : '';
      assert(second.status === 0, `${name} second run should pass\n${second.output}`);
      assert(before === after, `${name} should be byte-identical across verifier reruns`);
    }
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${error.message}`);
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] image-prop-wiring fixtures verified');
