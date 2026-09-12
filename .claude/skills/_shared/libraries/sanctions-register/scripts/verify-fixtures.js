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
// expected-key presence check do not add further violations.
function buildProject(root) {
  const projectPath = path.join(root, 'project');
  const compositionMapsPath = path.join(root, 'composition-maps');
  writeJson(path.join(compositionMapsPath, 'custom', 'test.json'), {
    sections: [{ component: 'comp-hero', order: 1, content_source: 'hero', conditional: true }]
  });
  writeJson(path.join(projectPath, 'src', 'data', 'pages', 'test.json'), {});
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

function assert(condition, message) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    process.exit(1);
  }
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

// Case 1: matching register entry downgrades the coded violation to a warning.
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sanctions-register-matched-'));
  const specRoot = path.join(root, 'spec');
  mkdirp(specRoot);
  fs.writeFileSync(path.join(specRoot, 'sanctions.yaml'), SANCTIONED_YAML, 'utf8');
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status === 0, `matched-entry expected exit 0, got ${result.status}\n${result.output}`);
  assert(result.output.includes('SANCTIONED'), `matched-entry expected output to include SANCTIONED\n${result.output}`);
  assert(result.output.includes('Fixture Authority'), `matched-entry expected output to include authority\n${result.output}`);
  assert(result.output.includes('Fixture justification for sanctioned coverage gap'), `matched-entry expected output to include justification\n${result.output}`);
}

// Case 2: no register file — the coded violation stands and the gate fails.
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sanctions-register-absent-'));
  const specRoot = path.join(root, 'spec');
  mkdirp(specRoot);
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status !== 0, `no-register expected non-zero exit\n${result.output}`);
  assert(result.output.includes('COMPOSITION_CONTRACT'), `no-register expected output to include COMPOSITION_CONTRACT\n${result.output}`);
}

// Case 3: malformed register fails closed with SANCTIONS_REGISTER_INVALID.
{
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sanctions-register-malformed-'));
  const specRoot = path.join(root, 'spec');
  mkdirp(specRoot);
  fs.writeFileSync(path.join(specRoot, 'sanctions.yaml'), MALFORMED_YAML, 'utf8');
  const { projectPath, compositionMapsPath } = buildProject(root);
  const result = runVerifier(projectPath, compositionMapsPath, specRoot);
  assert(result.status !== 0, `malformed-register expected non-zero exit\n${result.output}`);
  assert(result.output.includes('SANCTIONS_REGISTER_INVALID'), `malformed-register expected output to include SANCTIONS_REGISTER_INVALID\n${result.output}`);
}

console.log('[PASS] sanctions-register fixtures verified');
