#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const verifier = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-composition-coverage.js');

function mkdirp(target) {
  fs.mkdirSync(target, { recursive: true });
}

function writeJson(target, value) {
  mkdirp(path.dirname(target));
  fs.writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

// Minimal project producing exactly one coded violation:
// custom/test: COMPOSITION_CONTRACT — data file missing required "sections" wrapper.
// The single section is conditional so the zero-structured-sections halt and the
// expected-key presence check do not add further violations. The page-map entry
// resolves the composition's page to its data file: the verifier's data-file and
// sections-wrapper lanes both read membership through .page-map.json.
function buildProject(root) {
  const projectPath = path.join(root, 'project');
  const compositionMapsPath = path.join(root, 'composition-maps');
  writeJson(path.join(compositionMapsPath, 'custom', 'test.json'), {
    page: '/test',
    sections: [{ component: 'comp-hero', order: 1, content_source: 'hero', conditional: true }]
  });
  writeJson(path.join(projectPath, 'src', 'data', 'pages', 'test.json'), {});
  writeJson(path.join(projectPath, '.page-map.json'), [
    { route: '/test', unit_id: 'test', data_file: 'src/data/pages/test.json' }
  ]);
  return { projectPath, compositionMapsPath };
}

function runVerifier(projectPath, compositionMapsPath, specRoot) {
  const result = spawnSync(process.execPath, [
    verifier,
    '--project-path',
    projectPath,
    '--composition-maps-path',
    compositionMapsPath
  ], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot }
  });
  return {
    status: result.status,
    output: `${result.stdout || ''}${result.stderr || ''}`
  };
}

const specRootIndex = process.argv.indexOf('--spec-root');
const specFixtureRoot = specRootIndex === -1 ? null : path.resolve(process.argv[specRootIndex + 1]);

function specRootFor(name) {
  if (specFixtureRoot === null) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), `sanctions-register-${name}-`));
    const specRoot = path.join(root, 'spec');
    mkdirp(specRoot);
    return { root, specRoot };
  }
  const specRoot = path.join(specFixtureRoot, name, 'spec');
  return { root: specFixtureRoot, specRoot };
}

const SANCTIONED_YAML = [
  '$schema: sanctions-v1',
  'sanctions:',
  '  - rule_id: COMPOSITION_CONTRACT',
  '    scope: custom/test',
  '    authority: "Fixture Authority"',
  '    justification: "Fixture justification for sanctioned coverage gap"',
  '    date: "2026-01-01"',
  ''
].join('\n');

const MALFORMED_YAML = [
  '$schema: not-sanctions-v1',
  'sanctions: []',
  ''
].join('\n');

const failures = [];
function record(name, check) {
  try {
    check();
  } catch (error) {
    failures.push({ name, message: error instanceof Error ? error.message : String(error) });
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

// Case 1: matching register entry downgrades the coded violation to a warning.
record('matched-entry', () => {
  const { root, specRoot } = specRootFor('matched-entry');
  if (specFixtureRoot === null) fs.writeFileSync(path.join(specRoot, 'sanctions.yaml'), SANCTIONED_YAML, 'utf8');
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status === 0, `matched-entry expected exit 0, got ${result.status}\n${result.output}`);
  assert(result.output.includes('SANCTIONED'), `matched-entry expected output to include SANCTIONED\n${result.output}`);
  assert(result.output.includes('Fixture Authority'), `matched-entry expected output to include authority\n${result.output}`);
  assert(result.output.includes('Fixture justification for sanctioned coverage gap'), `matched-entry expected output to include justification\n${result.output}`);
});

// Case 2: no register file — the coded violation stands and the gate fails.
record('no-register', () => {
  const { root, specRoot } = specRootFor('no-register');
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status !== 0, `no-register expected non-zero exit\n${result.output}`);
  assert(result.output.includes('COMPOSITION_CONTRACT'), `no-register expected output to include COMPOSITION_CONTRACT\n${result.output}`);
});

// Case 3: malformed register fails closed with SANCTIONS_REGISTER_INVALID.
record('malformed-register', () => {
  const { root, specRoot } = specRootFor('malformed-register');
  if (specFixtureRoot === null) fs.writeFileSync(path.join(specRoot, 'sanctions.yaml'), MALFORMED_YAML, 'utf8');
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status !== 0, `malformed-register expected non-zero exit\n${result.output}`);
  assert(result.output.includes('SANCTIONS_REGISTER_INVALID'), `malformed-register expected output to include SANCTIONS_REGISTER_INVALID\n${result.output}`);
});

for (const failure of failures) console.error(`[FAIL] ${failure.name}: ${failure.message}`);
if (failures.length > 0) {
  console.error(`[FAIL] sanctions-register fixture failures: ${failures.map((failure) => failure.name).join(', ')}`);
  process.exit(1);
}
console.log('[PASS] sanctions-register fixtures verified');
