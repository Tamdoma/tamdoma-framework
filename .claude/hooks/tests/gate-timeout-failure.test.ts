/**
 * Gate timeout failure record (first-paint-parallel-pairs criterion 3).
 *
 * A script gate killed at its timeout_ms records {kind:'failed'} whose
 * output names the gate id and the timeout and keeps what the child wrote
 * before the kill. A gate that exits non-zero on its own never gets the
 * timeout line. Fixture pattern mirrors the dist-probe cases in
 * verification-gates.test.ts: one temp project root holding a fixture
 * skill, chdir + cache resets, in-process executeVerificationGates.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test as runTest, expect, afterAll } from 'bun:test';
import { readHookState, resetState } from '../infrastructure/hook-state';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import type { ParsedHandoff } from '../types';

const SKILL = 'test-timeout-gates';
const SOURCE_REPO_ROOT = process.cwd();

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetState();
    fn();
  });
}

interface TimeoutFixture {
  project: TempProjectRoot;
  projectPath: string;
  previousCwd: string;
}

function makeTimeoutFixture(): TimeoutFixture {
  const project = createTempProjectRoot('gate-timeout-');
  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + SKILL, 'version: "1.0.0"',
      'description: "Fixture skill for the gate-timeout failure record"',
      'argument-kind: handoff', 'output-type: log', 'inputs:',
      '  optional:', '    - key: project_path', '      type: path', '---',
      '', '# ' + SKILL, ''].join('\n')
  );
  fs.writeFileSync(
    path.join(skillDir, 'scripts', 'slow.js'),
    "console.log('GATE_TIMEOUT_PARTIAL'); console.error('GATE_TIMEOUT_STDERR'); setTimeout(() => {}, 60000);\n"
  );
  fs.writeFileSync(
    path.join(skillDir, 'scripts', 'ordinary.js'),
    "console.log('ORDINARY_FAIL'); process.exit(1);\n"
  );
  fs.writeFileSync(
    path.join(skillDir, 'verification-gates.json'),
    JSON.stringify({
      $schema: 'verification-gates-v1',
      skill: SKILL,
      gates: [
        { id: 'slow-gate', type: 'script', script: 'scripts/slow.js',
          blocking: true, phases: ['*'], args: [], timeout_ms: 500 },
        { id: 'ordinary-gate', type: 'script', script: 'scripts/ordinary.js',
          blocking: true, phases: ['*'], args: [], timeout_ms: 5000 }
      ]
    })
  );
  const projectPath = path.join(project.root, 'project');
  fs.mkdirSync(projectPath, { recursive: true });
  const previousCwd = process.cwd();
  process.chdir(project.root);
  resetRepoRootCache();
  invalidateSkillCache();
  return { project, projectPath, previousCwd };
}

function restore(fx: TimeoutFixture): void {
  process.chdir(fx.previousCwd);
  resetRepoRootCache();
  invalidateSkillCache();
  fx.project.cleanup();
}

function failedOutput(label: string): string {
  const handoff: ParsedHandoff = {
    id: 'timeout-' + label,
    skill: SKILL,
    mode: 'direct',
    inputs: { project_path: SOURCE_REPO_ROOT },
    outputs: { log_path: path.join(SOURCE_REPO_ROOT, 'timeout-' + label + '.md') }
  };
  const result = executeVerificationGates({
    skillName: SKILL,
    handoff,
    phase: 'direct-mode',
    attempt: { session: 'gate-timeout', window_key: 'w-' + label, opened_at: Date.now() }
  });
  expect(result.error, 'executor should not error').toBeNull();
  const run = Object.values(readHookState(true).gate_runs ?? {})
    .find((entry) => entry.gateId === label);
  expect(run?.outcome?.kind, label + ' records a failed run').toBe('failed');
  return run?.outcome?.kind === 'failed' ? run.outcome.output : '';
}

afterAll(() => {
  resetState();
});

test('a gate killed at its timeout_ms records gate id, timeout and pre-kill output', () => {
  const fx = makeTimeoutFixture();
  try {
    const output = failedOutput('slow-gate');
    expect(output, 'pre-kill child stdout is kept').toContain('GATE_TIMEOUT_PARTIAL');
    expect(output, 'pre-kill child stderr is kept').toContain('GATE_TIMEOUT_STDERR');
    expect(output, 'the failure names the gate id').toContain('slow-gate');
    expect(output, 'the failure names the timeout_ms').toContain('500');
  } finally {
    restore(fx);
  }
});

test('a gate exiting non-zero on its own records no timeout line', () => {
  const fx = makeTimeoutFixture();
  try {
    const output = failedOutput('ordinary-gate');
    expect(output).toContain('ORDINARY_FAIL');
    expect(output, 'no timeout line on an ordinary failure').not.toMatch(/timeout/i);
  } finally {
    restore(fx);
  }
});
