#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const fixtureRoot = process.env.N1_CONTENT_SOURCE_FIXTURE_ROOT || path.join(__dirname, '..', 'test', 'n1-content-source-fixtures');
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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `n1-content-source-${name}-`));
  const projectPath = path.join(root, 'project');
  const compositionMapsPath = path.join(root, 'composition-maps');

  writeJson(path.join(compositionMapsPath, 'custom', `${fixture.slug}.json`), fixture.composition);
  writeJson(path.join(projectPath, 'src', 'data', 'pages', `${fixture.slug}.json`), fixture.data);
  if (fixture.manifest) {
    writeJson(path.join(compositionMapsPath, '_vocabulary-manifest.json'), fixture.manifest);
  }

  // .page-map.json is the membership/data-file authority (composition-page-map):
  // bind the materialized page by its composition route.
  writeJson(path.join(projectPath, '.page-map.json'), [{
    route: fixture.composition.page || `/${fixture.slug}/`, unit_id: fixture.slug,
    data_file: `src/data/pages/${fixture.slug}.json`, template: null, sources: [],
  }]);

  return { fixture, projectPath, compositionMapsPath };
}

function runVerifier(projectPath, compositionMapsPath, noStrict) {
  const args = [
    verifier,
    '--project-path',
    projectPath,
    '--composition-maps-path',
    compositionMapsPath
  ];
  if (noStrict) args.push('--no-strict');
  const result = spawnSync(process.execPath, args, {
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
    const result = runVerifier(projectPath, compositionMapsPath, fixture.noStrict === true);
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
console.log('[PASS] N:1 content_source fixtures verified');
