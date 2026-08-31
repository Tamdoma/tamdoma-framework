#!/usr/bin/env bun
/**
 * Satellite Token Location Gate Tests
 *
 * The phase-scoped token gate must decide file identity before schema validity, so a
 * gate-passing token file written outside the canonical consumer folder halts the phase
 * instead of being reported as a schema outcome.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';

import { test, finish } from './harness/test-harness';
import { assert, assertContains } from './harness/asserts';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const GATES = path.join(REPO_ROOT, '.claude/skills/design-create-design-system/verification-gates.json');
const VERIFIER = path.join(REPO_ROOT, '.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs');

const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-token-gate-'));
const emitted = path.join(sandbox, 'design-scratch', 'tokens.yaml');
const canonical = path.join(sandbox, '05-design-system', 'tokens.yaml');
fs.mkdirSync(path.dirname(emitted), { recursive: true });
fs.mkdirSync(path.dirname(canonical), { recursive: true });
fs.writeFileSync(emitted, 'not: a valid token projection\n', 'utf8');
fs.writeFileSync(canonical, 'not: a valid token projection\n', 'utf8');

function runVerifier(args: readonly string[]): { status: number; output: string } {
  // `posttool-skill.ts:runVerificationGates` spawns gate scripts with `process.execPath`, so the
  // verifier runs under the hook runtime. Node cannot resolve the transitive `ajv/dist/2020` import
  // in `satellite-tokens.mjs`, which is why this probe must not hardcode `node`.
  const result = spawnSync(process.execPath, [VERIFIER, ...args], { encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

test('the gate passes an independently sourced canonical path', () => {
  const gates = JSON.parse(fs.readFileSync(GATES, 'utf8')) as { gates: { id: string; args: string[] }[] };
  const gate = gates.gates.find((entry) => entry.id === 'satellite-tokens-schema');
  assert(gate !== undefined, 'the satellite-tokens-schema gate must exist');
  assertContains(gate!.args.join(' '), '--canonical-path', 'the gate must pass a canonical path argument');
  assertContains(
    gate!.args.join(' '),
    '${output_path}/05-design-system/tokens.yaml',
    'the canonical path must resolve from output_path, not from deliverable_dir'
  );
});

test('a divergent emitted path halts before schema validation and names both paths', () => {
  const { status, output } = runVerifier(['--tokens-path', emitted, '--canonical-path', canonical]);
  assert(status !== 0, 'a divergent path must exit nonzero');
  assertContains(output, 'SATELLITE_TOKEN_PATH_DIVERGENCE', 'the failure must be a location failure, not a schema failure');
  assertContains(output, emitted, 'the error must name the emitted path');
  assertContains(output, canonical, 'the error must name the canonical path');
});

test('identical paths fall through to schema validation', () => {
  const { status, output } = runVerifier(['--tokens-path', canonical, '--canonical-path', canonical]);
  assert(status !== 0, 'an invalid token projection must still fail');
  assert(
    !output.includes('SATELLITE_TOKEN_PATH_DIVERGENCE'),
    'identical paths must reach the schema check rather than the location check'
  );
});

test('a missing canonical file is reported as a location failure', () => {
  const absent = path.join(sandbox, '05-design-system', 'absent.yaml');
  const { status, output } = runVerifier(['--tokens-path', emitted, '--canonical-path', absent]);
  assert(status !== 0, 'a missing canonical file must exit nonzero');
  assertContains(output, absent, 'the error must name the missing canonical path');
});

test('the canonical path argument is required', () => {
  const { status, output } = runVerifier(['--tokens-path', canonical]);
  assert(status !== 0, 'omitting the canonical path must exit nonzero');
  assertContains(output, '--canonical-path', 'the refusal must name the missing argument');
});

finish();
