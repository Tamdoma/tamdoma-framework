#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const fixtureRoot = process.env.SECTION_REQUIRED_FIELDS_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'section-required-fields');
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

function materializeFixture(name) {
  const fixture = JSON.parse(fs.readFileSync(path.join(fixtureRoot, name, 'fixture.json'), 'utf8'));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `section-required-fields-${name}-`));
  const projectPath = path.join(root, 'project');
  const compositionMapsPath = path.join(root, 'composition-maps');

  if (fixture.kind === 'custom') {
    writeJson(path.join(compositionMapsPath, 'custom', `${fixture.slug}.json`), fixture.composition);
    writeJson(
      path.join(projectPath, 'src', 'data', 'pages', `${fixture.slug === 'homepage' ? 'home' : fixture.slug}.json`),
      fixture.data
    );
  } else if (fixture.kind === 'template') {
    writeJson(path.join(compositionMapsPath, 'templates', `${fixture.templateType}.json`), fixture.composition);
    writeJson(path.join(projectPath, 'src', 'data', `${fixture.templateType}s`, `${fixture.slug}.json`), fixture.data);
  }

  // Optional verbatim page files: materialize real .astro sources so lanes
  // that scan src/pages (e.g. the removed alias-shadow check's site) run
  // against the fixture's real page content.
  for (const [rel, content] of Object.entries(fixture.pageFiles || {})) {
    const target = path.join(projectPath, rel);
    mkdirp(path.dirname(target));
    fs.writeFileSync(target, content);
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
    const result = runVerifier(projectPath, compositionMapsPath);
    const shouldPass = fixture.expectStatus === 'pass';
    assert(shouldPass ? result.status === 0 : result.status !== 0, `${name} expected ${fixture.expectStatus}\n${result.output}`);
    for (const expected of fixture.expectIncludes || []) {
      assert(result.output.includes(expected), `${name} expected output to include ${expected}\n${result.output}`);
    }
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`[FAIL] ${error.message}`);
  }
}

if (failures > 0) process.exit(1);
console.log('[PASS] section-required-fields fixtures verified');
