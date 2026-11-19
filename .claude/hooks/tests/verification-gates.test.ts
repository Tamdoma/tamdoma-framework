/**
 * Verification Gates Lifecycle Tests
 *
 * Covers:
 * - pending_verification_gate create/read/clear lifecycle
 * - Same-skill retry (enforcement rule recovery lane)
 * - Phase matching (phases array vs legacy phase string)
 * - Bypass removed (no skipVerificationGates in skill-completion.ts)
 * - Shell safety (no execSync in skill-completion.ts)
 * - Fail-closed behavior for missing script / malformed JSON
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import {
  setPendingVerificationGate,
  getPendingVerificationGate,
  getCheckpointGate,
  resolveVerificationGate,
  resetState,
  readHookState,
} from '../infrastructure/hook-state';
import { invalidateCache as invalidateSkillCache } from '../infrastructure/skill-registry';
import type { GateRun } from '../infrastructure/hook-state';
import { executeVerificationGates } from '../infrastructure/verification-gates';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { evaluateVerificationDisposition, processProgression } from '../posttool/posttool-core';
import type { ParsedHandoff } from '../types';
import { makeRuleResult } from '../infrastructure/hook-logger';
import { afterAll, test as runTest, expect } from 'bun:test';

// ============================================================================
// Test Harness
// ============================================================================

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetState();
    fn();
  });
}

function runDesignSystemGatePhase(route: string, validTokens: boolean): string {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-gate-phase-'));
  const outputPath = path.join(fixtureRoot, 'site');
  const deliverableDir = path.join(outputPath, '05-design-system');
  const handoffPath = path.join(fixtureRoot, 'handoff.json');
  fs.mkdirSync(deliverableDir, { recursive: true });
  if (validTokens) {
    const tokensPath = path.join(deliverableDir, 'tokens.yaml');
    const foregroundRoles = '{ body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }';
    fs.writeFileSync(tokensPath, `meta:
  name: test
  theme_mode: "light"
primitive:
  colors:
    brand:
      primary:
        500: "#112233"
      secondary:
        500: "#223344"
      accent:
        500: "#334455"
semantic:
  colors:
    light:
      surface:
        base: "#ffffff"
        card: "#f5f5f5"
        elevated: "#eeeeee"
      text:
        primary: "#111111"
        secondary: "#222222"
        muted: "#444444"
        inverse: "#111111"
      brand:
        accent: "#005577"
        accentHover: "#003344"
        onAccent: "#ffffff"
      surface_foreground:
        base: ${foregroundRoles}
        card: ${foregroundRoles}
        elevated: ${foregroundRoles}
accessibility:
  contrast:
    body_text: "4.5:1"
`);
    const stamp = spawnSync(process.execPath, [
      path.join(process.cwd(), '.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts'),
      '--stamp',
      tokensPath
    ], { cwd: process.cwd(), encoding: 'utf8' });
    expect(stamp.status, `token-contrast --stamp should succeed on the fixture: ${stamp.stderr}`).toBe(0);
  }
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    mode: 'direct',
    skill: 'design-create-design-system',
    route,
    inputs: { output_path: outputPath },
    outputs: { deliverable_dir: deliverableDir }
  }));
  try {
    const result = spawnSync(process.execPath, [
      '--preload',
      path.join(process.cwd(), '.claude/hooks/tests/harness/spec-sandbox-preload.ts'),
      path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts')
    ], {
      cwd: process.cwd(),
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: process.cwd() },
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'design-create-design-system', args: path.relative(process.cwd(), handoffPath) },
        tool_result: 'DONE'
      })
    });
    expect(result.status, `PostToolUse runner should exit cleanly for route ${route}: ${result.stderr}`).toBe(0);
    return `${result.stdout}${result.stderr}`;
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

// Gate execution moved out of the hook (consume-only semantics): the
// completer consumes attempt-bound GateRun records the executor writes.
// This probes the real executor under the same fixture the completion
// consume sees, then reads the recorded outcomes back.
function executeDesignSystemGates(route: string, outputPath: string): Array<{ gateId: string; outcome?: { kind: string } }> {
  const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-gates-spec-'));
  try {
    const source = process.cwd();
    const handoff = {
      $schema: 'handoff-v1',
      mode: 'direct',
      skill: 'design-create-design-system',
      route,
      inputs: { output_path: outputPath },
      outputs: { deliverable_dir: path.join(outputPath, '05-design-system') }
    };
    const code = [
      `const { executeVerificationGates } = await import(${JSON.stringify(path.join(source, '.claude/hooks/infrastructure/verification-gates.ts'))});`,
      `const { readHookState } = await import(${JSON.stringify(path.join(source, '.claude/hooks/infrastructure/hook-state-core.ts'))});`,
      `const result = executeVerificationGates({ skillName: 'design-create-design-system', handoff: ${JSON.stringify(handoff)}, phase: 'direct-mode', attempt: { session: 'sat-executor', window_key: 'sat-window', opened_at: 1 } });`,
      `const runs = Object.values(readHookState(true).gate_runs ?? {});`,
      `console.log(JSON.stringify({ error: result.error, runs }));`
    ].join('\n');
    const result = spawnSync(process.execPath, [
      '--preload',
      path.join(source, '.claude/hooks/tests/harness/spec-sandbox-preload.ts'),
      '-e',
      code
    ], {
      cwd: source,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: source, TAMDOMA_TEST_SPEC_ROOT: specRoot }
    });
    expect(result.status, `executor probe should exit cleanly for route ${route}: ${result.stderr}`).toBe(0);
    const lastLine = (result.stdout as string).trim().split('\n').pop() ?? '';
    const parsed = JSON.parse(lastLine) as { error: string | null; runs: Array<{ gateId: string; outcome?: { kind: string } }> };
    expect(parsed.error, `executor should not error for route ${route}`).toBeNull();
    return parsed.runs;
  } finally {
    fs.rmSync(specRoot, { recursive: true, force: true });
  }
}

// ============================================================================
// Tests
// ============================================================================

console.log('Verification Gates Lifecycle Tests');
console.log('==================================================\n');

// --------------------------------------------------------------------------
// 1. Basic lifecycle
// --------------------------------------------------------------------------
console.log('Basic lifecycle:');

test('setPendingVerificationGate creates gate', () => {
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'Check failed: missing per-page data'
  });
  const gate = getPendingVerificationGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.skill, 'Skill name').toBe('dev-build-astro');
  expect(gate!.gateId, 'Gate ID').toBe('architecture-compliance');
  expect(gate!.script, 'Script path').toBe('scripts/verify-astro-architecture.js');
  expect(gate!.phase, 'Phase').toBe('development');
  expect(gate!.set_at, 'set_at timestamp should exist').not.toBeNull();
});

test('getPendingVerificationGate returns null when no gate set', () => {
  expect(getPendingVerificationGate(), 'Should be null with no gate').toBeNull();
});

test('resolveVerificationGate clears gate', () => {
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });
  resolveVerificationGate();
  expect(getPendingVerificationGate(), 'Gate should be cleared').toBeNull();
});

test('resolveVerificationGate is no-op when no gate exists', () => {
  resolveVerificationGate();
  expect(getPendingVerificationGate(), 'Should remain null').toBeNull();
});

test('setPendingVerificationGate overwrites existing gate', () => {
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'first failure'
  });
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'data-granularity',
    script: 'scripts/verify-astro-data-granularity.js',
    phase: 'development',
    output: 'second failure'
  });
  const gate = getPendingVerificationGate();
  expect(gate, 'Gate should exist').not.toBeNull();
  expect(gate!.gateId, 'Should have second gate').toBe('data-granularity');
});

// --------------------------------------------------------------------------
// 2. Same-skill retry (enforcement rule recovery lane)
// --------------------------------------------------------------------------
console.log('\nSame-skill retry (enforcement rule):');

test('same skill is allowed through when gate is pending', () => {
  // Load the rule module directly
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'dev-build-astro',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'Same skill should not be blocked').toBe(0);
});

test('different skill is blocked when gate is pending', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'write-content',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length > 0, 'Different skill should be blocked').toBe(true);
  expect(result.blocks[0].message.includes('Re-run skill'), 'Block message should instruct re-run').toBe(true);
});

test('Skill tool is blocked when gate is pending', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: null,
    subagentType: null,
    taskPrompt: 'do something',
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length > 0, 'Skill should be blocked when gate is pending').toBe(true);
});

test('no block when no gate is pending', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  const invocation = {
    tool: 'Skill',
    skillName: 'write-content',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'No gate = no blocks').toBe(0);
});

test('same-skill match is case-insensitive', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'Dev-Build-Astro',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'Case-insensitive match should allow through').toBe(0);
});

// --------------------------------------------------------------------------
// 2b. Slot-rendered reruns (live-replay run 8 deadlock): a batch worker that
// completes blocked leaves checker complaints keyed to the worker skill, but
// every dispatch on that lane invokes a meta slot whose handoff declares the
// worker. The recovery path must match the handoff's declared skill.
// --------------------------------------------------------------------------
console.log('\nSlot-rendered rerun recovery:');

function seedCheckerProblem(workerSkill: string, phase: string): void {
  const { mutateHookStateStrict } = require('../infrastructure/hook-state-core') as typeof import('../infrastructure/hook-state-core');
  mutateHookStateStrict((state) => {
    state.triage_problems = state.triage_problems || {};
    state.triage_problems['deadbeefdeadbeef'] = {
      problem_id: 'deadbeefdeadbeef',
      kind: 'checker',
      location: 'checker:deliverable-verification:deadbeefdeadbeef',
      obligation: 'site-2/04-content/pages/home.md',
      phase,
      skill: workerSkill,
      effect: 'verification failed (unit site-2/home log output): site-2/04-content/pages/home.md',
      recommendation: 'fix',
      evidence: 'verification of log failed: site-2/04-content/pages/home.md',
      uncertainty: '',
      evidence_revision: 'deadbeefdeadbeef',
      scope: { obligations: ['site-2/04-content/pages/home.md'], artifact_revision: 'deadbeefdeadbeef' },
      acceptable: true,
    };
  });
}

test('a slot rerun whose handoff declares the complained skill is admitted', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  seedCheckerProblem('write-satellite-batch', 'content-writing');

  const invocation = {
    tool: 'Skill',
    skillName: 'meta-batch-slot-8',
    subagentType: null,
    taskPrompt: null,
    handoffPath: '.spec/handoffs/b8.json',
    handoff: { id: 'b8', skill: 'write-satellite-batch', phase: 'content-writing', inputs: {}, outputs: {} },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'Slot rerun of the complained skill in its phase should pass').toBe(0);
});

test('a slot dispatch for a different skill in the same phase stays blocked', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  seedCheckerProblem('write-satellite-batch', 'content-writing');

  const invocation = {
    tool: 'Skill',
    skillName: 'meta-batch-slot-8',
    subagentType: null,
    taskPrompt: null,
    handoffPath: '.spec/handoffs/review.json',
    handoff: { id: 'rev', skill: 'write-review-copy', phase: 'content-writing', inputs: {}, outputs: {} },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length > 0, 'A different skill in the complained phase must stay blocked').toBe(true);
});

// --------------------------------------------------------------------------
// 3. Phase matching
// --------------------------------------------------------------------------
console.log('\nPhase matching (verification-gates.json schema):');

test('dev-build-astro verification-gates.json binds gates to SKILL.md route names', () => {
  const yaml = require('js-yaml');
  const skillPath = path.join(process.cwd(), '.claude/skills/dev-build-astro/SKILL.md');
  const frontmatter = (fs.readFileSync(skillPath, 'utf8').match(/^---\n([\s\S]*?)\n---/) as RegExpMatchArray)[1];
  const routeNames = new Set(Object.keys((yaml.load(frontmatter) as { routes: Record<string, unknown> }).routes));
  const gatesPath = path.join(process.cwd(), '.claude/skills/dev-build-astro/verification-gates.json');
  const gatesContent = JSON.parse(fs.readFileSync(gatesPath, 'utf8'));
  for (const gate of gatesContent.gates) {
    expect(Array.isArray(gate.routes), `Gate "${gate.id}" should carry a routes array`).toBe(true);
    for (const route of gate.routes) {
      expect(routeNames.has(route), `Gate "${gate.id}" route "${route}" should be a SKILL.md route name`).toBe(true);
    }
    expect('phases' in gate, `Gate "${gate.id}" should not have a phases key`).toBe(false);
    expect('phase' in gate, `Gate "${gate.id}" should not have legacy "phase" string`).toBe(false);
    expect(gate.id, 'mockup-prefix gate should be absent').not.toBe('mockup-prefix');
  }
});

test('satellite token gate runner selects only the satellite route', () => {
  const matching = runDesignSystemGatePhase('satellite', true);
  // Consume-only: the completion records both satellite-bound gates unrun
  // and names the gate ids; a non-satellite gate never reaches the list.
  expect(matching.includes('GATE_UNRUN'), `Completion must block GATE_UNRUN, it never executes gates: ${matching}`).toBe(true);
  expect(matching.includes('satellite-tokens-schema'), `Satellite route must bind the satellite token gate: ${matching}`).toBe(true);
  expect(matching.includes('token-contrast'), `Satellite route must bind its token-contrast entry: ${matching}`).toBe(true);

  for (const route of ['default', 'targeted']) {
    const nonMatching = runDesignSystemGatePhase(route, false);
    expect(nonMatching.includes('GATE_UNRUN'), `${route} must block GATE_UNRUN`).toBe(true);
    expect(nonMatching.includes('satellite-tokens-schema'), `${route} should not bind the satellite token gate`).toBe(false);
    expect(nonMatching.includes('token-contrast'), `${route} must bind its token-contrast entry`).toBe(true);
  }
});

test('route-bound gates record outcomes through the executor the consume reads', () => {
  // Satellite route with a valid stamped tokens file: both satellite-bound
  // gates record passed runs. token-contrast binds the canonical file.
  const satelliteRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-exec-'));
  try {
    const outputPath = path.join(satelliteRoot, 'site');
    const deliverableDir = path.join(outputPath, '05-design-system');
    fs.mkdirSync(deliverableDir, { recursive: true });
    const tokensPath = path.join(deliverableDir, 'tokens.yaml');
    fs.writeFileSync(tokensPath, `meta:
  name: test
  theme_mode: "light"
primitive:
  colors:
    brand:
      primary:
        500: "#112233"
      secondary:
        500: "#223344"
      accent:
        500: "#334455"
semantic:
  colors:
    light:
      surface:
        base: "#ffffff"
        card: "#f5f5f5"
        elevated: "#eeeeee"
      text:
        primary: "#111111"
        secondary: "#222222"
        muted: "#444444"
        inverse: "#111111"
      brand:
        accent: "#005577"
        accentHover: "#003344"
        onAccent: "#ffffff"
      surface_foreground:
        base: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }
        card: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }
        elevated: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }
accessibility:
  contrast:
    body_text: "4.5:1"
`);
    const stamp = spawnSync(process.execPath, [
      path.join(process.cwd(), '.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts'),
      '--stamp',
      tokensPath
    ], { cwd: process.cwd(), encoding: 'utf8' });
    expect(stamp.status, `token-contrast --stamp should succeed: ${stamp.stderr}`).toBe(0);

    const satelliteRuns = executeDesignSystemGates('satellite', outputPath);
    const byId = new Map(satelliteRuns.map((run) => [run.gateId, run.outcome?.kind]));
    expect(byId.get('satellite-tokens-schema'), 'satellite route passes the satellite token gate').toBe('passed');
    expect(byId.get('token-contrast'), 'satellite route passes token-contrast on the canonical file').toBe('passed');

    for (const route of ['default', 'targeted']) {
      const runs = executeDesignSystemGates(route, path.join(satelliteRoot, 'absent-' + route));
      // token-contrast still binds its route's single file — absent here, so
      // it must fail rather than vacuously pass (#262).
      const contrast = runs.find((run) => run.gateId === 'token-contrast');
      expect(runs.some((run) => run.gateId === 'satellite-tokens-schema'), `${route} must not record the satellite gate`).toBe(false);
      expect(contrast?.outcome?.kind, `${route} token-contrast must fail without its bound tokens file`).toBe('failed');
    }
  } finally {
    fs.rmSync(satelliteRoot, { recursive: true, force: true });
  }
});

// --------------------------------------------------------------------------
// 4. Bypass removed
// --------------------------------------------------------------------------
console.log('\nBypass removed:');

test('skill-completion.ts does not contain skipVerificationGates', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  expect(content.includes('skipVerificationGates'), 'skipVerificationGates bypass must be removed').toBe(false);
});

// --------------------------------------------------------------------------
// 5. Shell safety
// --------------------------------------------------------------------------
console.log('\nShell safety:');

test('skill-completion.ts does not contain execSync', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  expect(content.includes('execSync'), 'execSync must be replaced with spawnSync').toBe(false);
});

test('the gate executor uses spawnSync', () => {
  const executorPath = path.join(process.cwd(), '.claude/hooks/infrastructure/verification-gates.ts');
  const content = fs.readFileSync(executorPath, 'utf8');
  expect(content.includes('spawnSync'), 'spawnSync should be used for gate execution').toBe(true);
});

test('the gate executor uses process.execPath for bun binary', () => {
  const executorPath = path.join(process.cwd(), '.claude/hooks/infrastructure/verification-gates.ts');
  const content = fs.readFileSync(executorPath, 'utf8');
  expect(content.includes('process.execPath'), 'process.execPath should resolve the running bun binary').toBe(true);
});

// --------------------------------------------------------------------------
// 6. Fail-closed behavior
// --------------------------------------------------------------------------
console.log('\nFail-closed behavior:');

test('setPendingVerificationGate for missing script stores gate correctly', () => {
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/nonexistent.js',
    phase: 'development',
    output: 'Gate script not found: scripts/nonexistent.js'
  });
  const gate = getPendingVerificationGate();
  expect(gate, 'Gate should be set for missing script').not.toBeNull();
  expect(gate!.gateId, 'Gate ID should match').toBe('architecture-compliance');
  expect(gate!.output.includes('not found'), 'Output should mention not found').toBe(true);
});

test('setPendingVerificationGate for malformed JSON stores gate correctly', () => {
  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'parse-error',
    script: 'verification-gates.json',
    phase: 'development',
    output: 'Failed to parse verification-gates.json: Unexpected token'
  });
  const gate = getPendingVerificationGate();
  expect(gate, 'Gate should be set for parse error').not.toBeNull();
  expect(gate!.gateId, 'Gate ID should be parse-error').toBe('parse-error');
  expect(gate!.output.includes('parse'), 'Output should mention parse').toBe(true);
});

test('skill-completion.ts consumes verification before core progression dispatch', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');

  const gateCallPos = content.indexOf('consumeVerificationGates(');
  const completionDispatchPos = content.indexOf('evaluateSkillCompletion(skillName');
  const helperPos = content.indexOf('function evaluateSkillCompletion(');
  const verifyEvalPos = content.indexOf('evaluateVerificationDisposition({', helperPos);
  const progressionPos = content.indexOf('processProgression(completion.progression');

  expect(gateCallPos > 0, 'Unified verification gate consume should exist').toBe(true);
  expect(content.includes('runVerificationGates'), 'the completer must not execute gates (consume-only semantics)').toBe(false);
  expect(completionDispatchPos > 0, 'Verified completion dispatch should exist').toBe(true);
  expect(verifyEvalPos > 0, 'Core verification evaluation call should exist').toBe(true);
  expect(progressionPos > 0, 'Core progression dispatch should exist').toBe(true);
  expect(gateCallPos < completionDispatchPos, 'Verification gates must be consumed before verified completion dispatch').toBe(true);
  expect(verifyEvalPos > helperPos, 'Deliverable verification must be evaluated inside the completion evaluator').toBe(true);
  expect(completionDispatchPos < progressionPos, 'Deliverable verification must run before progression dispatch').toBe(true);
});

// --------------------------------------------------------------------------
// 7. Deliverable verification / verification-gate interaction
// --------------------------------------------------------------------------
console.log('\nDeliverable verification / verification-gate interaction:');

test('deliverable verification remains deferred until after verification gates in the extracted flow', () => {
  const skillPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const skillContent = fs.readFileSync(skillPath, 'utf8');
  const corePath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-core.ts');
  const coreContent = fs.readFileSync(corePath, 'utf8');

  const gateCallPos = skillContent.indexOf('consumeVerificationGates(');
  const completionDispatchPos = skillContent.indexOf('evaluateSkillCompletion(skillName');
  const verifyEvalPos = skillContent.indexOf('evaluateVerificationDisposition({');
  const verificationCallPos = coreContent.indexOf('runDeliverableVerification(');

  expect(gateCallPos > 0, 'Verification gate consume should exist').toBe(true);
  expect(completionDispatchPos > 0, 'Verified completion dispatch should exist').toBe(true);
  expect(verifyEvalPos > 0, 'Skill adapter should dispatch to core deliverable verification evaluation').toBe(true);
  expect(verificationCallPos > 0, 'Core evaluation should own deliverable verification').toBe(true);
  expect(gateCallPos < completionDispatchPos, 'Core deliverable verification must stay behind gate consumption').toBe(true);
});

test('deliverable verification is guarded by !verificationGatesFailed', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  // The completion leg runs when no failure evidence was recorded or every
  // produced finding is already accepted-current (gateExcused arm).
  expect(content.includes('logPath && (failureEvidence === null || gateExcused) && effortEligible'), 'Core verification/progression dispatch must be guarded by the failure flags or an excused gate run').toBe(true);
});

test('shared-promotion failure blocks advancement in posttool-core.ts', () => {
  const corePath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-core.ts');
  const coreContent = fs.readFileSync(corePath, 'utf8');
  expect(coreContent.includes("emit('WARN', 'shared-promotion-failed'"), 'Promotion failure should emit a shared-promotion failure warning').toBe(true);
  expect(coreContent.includes("return { disposition: 'blocked', blueprintPhases, phaseResolution, blockedReason: `shared-promotion-failed:"), 'Shared-output verification failures must block progression').toBe(true);
  expect(coreContent.includes("ctx.verificationDisposition === 'blocked'"), 'Progression must early-exit when verification leaves the phase blocked').toBe(true);
  expect(coreContent.includes('!(ctx.verificationFailed === true && ctx.mode === \'blueprint\')'), 'Only verification-failed blueprint completions may pass a block to arm the checkpoint gate').toBe(true);
  expect(coreContent.includes('ctx.verificationFailed === true && !progression.matchedPhase.checkpoint'), 'Verification-failed non-checkpoint phases must still not advance').toBe(true);
});

test('posttool blueprint mismatch blocks verification and progression mutation', () => {
  const phaseResolution = {
    status: 'resolved' as const,
    blueprint: 'global/fixture-extension-proof',
    phases: [{
      name: 'fixture-base-start',
      skill: 'test-verify',
      checkpoint: true,
      actor: 'skill' as const,
      scope: null,
      parallelizable: false,
      parallel_with: null
    }],
    selectionFingerprint: '[]'
  };
  const handoff = {
    $schema: 'handoff-v1',
    id: 'blueprint-mismatch-handoff',
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'fixture-base-start',
    skill: 'test-verify',
    inputs: {},
    outputs: { log_path: '/.spec/testing/logs/test-verify/2026-11-12-mismatch.md' }
  } as ParsedHandoff;

  const verification = evaluateVerificationDisposition({
    skillName: 'test-verify',
    logPath: '/.spec/testing/logs/test-verify/2026-11-12-mismatch.md',
    handoff,
    handoffPath: null,
    phaseResolution
  });
  expect(verification.disposition, 'Blueprint mismatch should block verification disposition').toBe('blocked');

  processProgression({
    skillName: 'test-verify',
    logPath: '/.spec/testing/logs/test-verify/2026-11-12-mismatch.md',
    mode: 'blueprint',
    blueprintName: 'website/local-business-website',
    phaseName: 'fixture-base-start',
    phaseIndex: 0,
    phaseResolution,
    opened_at: null,
    verificationDisposition: 'skip'
  });
  expect(getCheckpointGate(), 'Blueprint mismatch must not create a checkpoint gate').toBeNull();
});

// --------------------------------------------------------------------------
// 8. Runner error fail-closed (SEV-2 fix)
// --------------------------------------------------------------------------
console.log('\nRunner error fail-closed:');

test('gate consume fails closed: applicability errors and unrun gates block', () => {
  // The runner's fail-closed guarantee moved: file-level applicability
  // errors surface as the same pending finding (failGate), and missing
  // attempt-bound runs block as GATE_UNRUN rather than passing silently.
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/skill-completion.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');

  const applicabilityFail = content.indexOf('if (!applicability.ok)');
  expect(applicabilityFail > 0, 'Consume must branch on applicability errors').toBe(true);
  const failGateAfter = content.indexOf('failGate(', applicabilityFail);
  expect(failGateAfter > applicabilityFail, 'Applicability errors must produce the pending gate finding').toBe(true);

  expect(content.includes("'GATE_UNRUN'"), 'Unrun gates must block as GATE_UNRUN').toBe(true);
  const executorPath = path.join(process.cwd(), '.claude/hooks/infrastructure/verification-gates.ts');
  const executorContent = fs.readFileSync(executorPath, 'utf8');
  expect(executorContent.includes('return { ran, error:'), 'Executor errors must return an error, never silently pass').toBe(true);
});

test('the gate executor supports evidence gate type', () => {
  const executorPath = path.join(process.cwd(), '.claude/hooks/infrastructure/verification-gates.ts');
  const content = fs.readFileSync(executorPath, 'utf8');
  expect(content.includes('gateType === \'evidence\''), 'executeVerificationGates should handle evidence gate type').toBe(true);
  expect(content.includes('mustContain'), 'Evidence gates should support mustContain checks').toBe(true);
  expect(content.includes('mustNotContain'), 'Evidence gates should support mustNotContain checks').toBe(true);
  expect(content.includes('mustMatch'), 'Evidence gates should support mustMatch regex checks').toBe(true);
});

test('skills with verification-gates phase doc must have verification-gates.json', () => {
  const skillsRoot = path.join(process.cwd(), '.claude/skills');
  const missing: string[] = [];

  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walk(full));
      else out.push(full);
    }
    return out;
  }

  const allFiles = walk(skillsRoot);
  const phaseDocs = allFiles.filter(f => f.endsWith(path.join('subroutines', 'phases', 'verification-gates.md')));
  for (const docPath of phaseDocs) {
    const skillDir = docPath.slice(0, docPath.indexOf(path.join('subroutines', 'phases', 'verification-gates.md')));
    const gatesPath = path.join(skillDir, 'verification-gates.json');
    if (!fs.existsSync(gatesPath)) {
      missing.push(path.relative(process.cwd(), skillDir));
    }
  }

  expect(missing.length, `Skills missing verification-gates.json: ${missing.join(', ')}`).toBe(0);
});

// --------------------------------------------------------------------------
// 9. Scoped recovery lane (SEV-2 fix)
// --------------------------------------------------------------------------
console.log('\nScoped recovery lane (skill + phase):');

test('same skill + same phase is allowed through', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'dev-build-astro',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: { skill: 'dev-build-astro', phase: 'development', inputs: {}, outputs: {} },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'Same skill + same phase should be allowed').toBe(0);
});

test('same skill + different phase is blocked', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'dev-build-astro',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: { skill: 'dev-build-astro', phase: 'deployment', inputs: {}, outputs: {} },
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length > 0, 'Same skill + different phase should be blocked').toBe(true);
});

test('same skill + no handoff phase (direct-mode) is allowed through', () => {
  const ruleMod = require('../infrastructure/enforcement/rules/verification-gate-failure');
  const rule = ruleMod.default || ruleMod;

  setPendingVerificationGate({
    skill: 'dev-build-astro',
    gateId: 'architecture-compliance',
    script: 'scripts/verify-astro-architecture.js',
    phase: 'development',
    output: 'failed'
  });

  const invocation = {
    tool: 'Skill',
    skillName: 'dev-build-astro',
    subagentType: null,
    taskPrompt: null,
    handoffPath: null,
    handoff: null,
    skillPath: null,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };

  const result = rule.run(invocation, { phase: 'pre' as const });
  expect(result.blocks.length, 'Same skill without handoff phase should be allowed (direct-mode retry)').toBe(0);
});

// --------------------------------------------------------------------------
// Satellite token location gate
// --------------------------------------------------------------------------
console.log('\nSatellite token location gate:');

const SATELLITE_GATES_PATH = path.join(process.cwd(), '.claude/skills/design-create-design-system/verification-gates.json');
const SATELLITE_VERIFIER = path.join(process.cwd(), '.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs');
const satelliteGateSandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-token-gate-'));
const emittedTokensPath = path.join(satelliteGateSandbox, 'design-scratch', 'tokens.yaml');
const canonicalTokensPath = path.join(satelliteGateSandbox, '05-design-system', 'tokens.yaml');
fs.mkdirSync(path.dirname(emittedTokensPath), { recursive: true });
fs.mkdirSync(path.dirname(canonicalTokensPath), { recursive: true });
fs.writeFileSync(emittedTokensPath, 'not: a valid token projection\n', 'utf8');
fs.writeFileSync(canonicalTokensPath, 'not: a valid token projection\n', 'utf8');

function runSatelliteVerifier(args: readonly string[]): { status: number; output: string } {
  // `skill-completion.ts:runVerificationGates` spawns gate scripts with `process.execPath`, so the
  // verifier runs under the hook runtime. Node cannot resolve the transitive `ajv/dist/2020` import
  // in `satellite-tokens.mjs`, which is why this probe must not hardcode `node`.
  const result = spawnSync(process.execPath, [SATELLITE_VERIFIER, ...args], { encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

test('the gate passes an independently sourced canonical path', () => {
  const gates = JSON.parse(fs.readFileSync(SATELLITE_GATES_PATH, 'utf8')) as { gates: { id: string; args: string[] }[] };
  const gate = gates.gates.find((entry) => entry.id === 'satellite-tokens-schema');
  expect(gate !== undefined, 'the satellite-tokens-schema gate must exist').toBe(true);
  expect(gate!.args.join(' ').includes('--canonical-path'), 'the gate must pass a canonical path argument').toBe(true);
  expect(
    gate!.args.join(' ').includes('${output_path}/05-design-system/tokens.yaml'),
    'the canonical path must resolve from output_path, not from deliverable_dir'
  ).toBe(true);
});

test('a divergent emitted path halts before schema validation and names both paths', () => {
  const { status, output } = runSatelliteVerifier(['--tokens-path', emittedTokensPath, '--canonical-path', canonicalTokensPath]);
  expect(status !== 0, 'a divergent path must exit nonzero').toBe(true);
  expect(output.includes('SATELLITE_TOKEN_PATH_DIVERGENCE'), 'the failure must be a location failure, not a schema failure').toBe(true);
  expect(output.includes(emittedTokensPath), 'the error must name the emitted path').toBe(true);
  expect(output.includes(canonicalTokensPath), 'the error must name the canonical path').toBe(true);
});

test('identical paths fall through to schema validation', () => {
  const { status, output } = runSatelliteVerifier(['--tokens-path', canonicalTokensPath, '--canonical-path', canonicalTokensPath]);
  expect(status !== 0, 'an invalid token projection must still fail').toBe(true);
  expect(
    !output.includes('SATELLITE_TOKEN_PATH_DIVERGENCE'),
    'identical paths must reach the schema check rather than the location check'
  ).toBe(true);
});

test('a missing canonical file is reported as a location failure', () => {
  const absent = path.join(satelliteGateSandbox, '05-design-system', 'absent.yaml');
  const { status, output } = runSatelliteVerifier(['--tokens-path', emittedTokensPath, '--canonical-path', absent]);
  expect(status !== 0, 'a missing canonical file must exit nonzero').toBe(true);
  expect(output.includes(absent), 'the error must name the missing canonical path').toBe(true);
});

test('the canonical path argument is required', () => {
  const { status, output } = runSatelliteVerifier(['--tokens-path', canonicalTokensPath]);
  expect(status !== 0, 'omitting the canonical path must exit nonzero').toBe(true);
  expect(output.includes('--canonical-path'), 'the refusal must name the missing argument').toBe(true);
});

// --------------------------------------------------------------------------
// dist_root binding refusal (build-origin-recovery)
//
// resolveGateDistRootUncached refuses a project with no readable
// .build-published.json with GATE_DIST_ROOT_FOREIGN_BUILD; the refusal must
// name the missing record, the build-origin integration, kit/README.md
// `Existing-site canonical repair` step 3, and a rebuild. The stale-record
// branch is a separate refusal that names no install step, and a record the
// real integration writes inside the dispatch window binds dist_root.
// Each case builds its own temp project root holding a fixture skill with one
// phases:['*'] script gate bound to ${project_path}/${dist_root}, chdirs into
// it (resetting the cached repo root + skill registry) and restores on exit.
// --------------------------------------------------------------------------

const DIST_PROBE_SKILL = 'test-dist-probe';
const SOURCE_REPO_ROOT = process.cwd();

interface DistProbeFixture {
  project: { root: string; cleanup(): void };
  projectPath: string;
  builtRoot: string;
  markPath: string;
  previousCwd: string;
}

// Fixture project root: the published-build reader resolves dist-dir.js via
// resolveInRepo, so it must exist at the same repo-relative path inside the
// fixture, and the fixture skill registers under .claude/skills there.
function makeDistProbeFixture(): DistProbeFixture {
  const project = createTempProjectRoot('dist-probe-');
  const skillDir = path.join(project.root, '.claude', 'skills', DIST_PROBE_SKILL);
  fs.mkdirSync(path.join(skillDir, 'scripts'), { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    ['---', 'name: ' + DIST_PROBE_SKILL, 'version: "1.0.0"',
      'description: "Fixture skill for the dist_root binding refusal"',
      'argument-kind: handoff', 'output-type: log', 'inputs:',
      '  optional:', '    - key: project_path', '      type: path', '---',
      '', '# ' + DIST_PROBE_SKILL, ''].join('\n')
  );
  fs.writeFileSync(
    path.join(skillDir, 'scripts', 'probe.ts'),
    ["import * as fs from 'fs';",
      "const mark = process.env.DIST_PROBE_MARK;",
      "if (mark) { fs.mkdirSync(require('path').dirname(mark), { recursive: true }); fs.writeFileSync(mark, process.argv.slice(2).join(' ')); }",
      'process.exit(0);', ''].join('\n')
  );
  fs.writeFileSync(
    path.join(skillDir, 'verification-gates.json'),
    JSON.stringify({
      $schema: 'verification-gates-v1',
      skill: DIST_PROBE_SKILL,
      gates: [{
        id: 'dist-probe', type: 'script', script: 'scripts/probe.ts',
        blocking: true, phases: ['*'], args: ['${project_path}', '${dist_root}']
      }]
    })
  );
  const distDirTarget = path.join(project.root, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js');
  fs.mkdirSync(path.dirname(distDirTarget), { recursive: true });
  fs.copyFileSync(
    path.join(SOURCE_REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'lib', 'dist-dir.js'),
    distDirTarget
  );

  const projectPath = path.join(project.root, 'project');
  const builtRoot = path.join(projectPath, 'dist');
  const markPath = path.join(project.root, '.temp', 'dist-probe.marker');
  fs.mkdirSync(projectPath, { recursive: true });

  const previousCwd = process.cwd();
  process.chdir(project.root);
  resetRepoRootCache();
  invalidateSkillCache();
  return { project, projectPath, builtRoot, markPath, previousCwd };
}

function restoreDistProbeFixture(fx: DistProbeFixture): void {
  process.chdir(fx.previousCwd);
  resetRepoRootCache();
  invalidateSkillCache();
  fx.project.cleanup();
}

// Run the fixture gate in-process and return the recorded runs; with no
// dispatch row, expected_claim stays undefined and no attempt assertion binds.
function runDistProbeGate(
  projectPath: string,
  markPath: string,
  openedAt: number,
  label: string
): { error: string | null; runs: GateRun[] } {
  process.env.DIST_PROBE_MARK = markPath;
  const handoff: ParsedHandoff = {
    id: 'dist-probe-' + label,
    skill: DIST_PROBE_SKILL,
    mode: 'direct',
    inputs: { project_path: projectPath },
    outputs: { log_path: path.join(path.dirname(markPath), 'dist-probe-' + label + '.md') }
  };
  const result = executeVerificationGates({
    skillName: DIST_PROBE_SKILL,
    handoff,
    phase: 'direct-mode',
    attempt: { session: 'dist-probe', window_key: 'w-' + label, opened_at: openedAt }
  });
  expect(result.error, 'executor should not error').toBeNull();
  return { error: result.error, runs: Object.values(readHookState(true).gate_runs ?? {}) };
}

test('missing build record refuses naming the record, the install repair and a rebuild', () => {
  const fx = makeDistProbeFixture();
  try {
    const { runs } = runDistProbeGate(fx.projectPath, fx.markPath, Date.now(), 'missing');
    const run = runs.find((entry) => entry.gateId === 'dist-probe');
    const output = run?.outcome?.kind === 'failed' ? run.outcome.output : '';
    expect(output, 'a missing record must refuse GATE_DIST_ROOT_FOREIGN_BUILD').toContain('GATE_DIST_ROOT_FOREIGN_BUILD');
    expect(output, 'the refusal must name the missing record').toContain('.build-published.json');
    expect(output, 'the refusal must name the build-origin integration').toContain('build-origin');
    expect(output, 'the refusal must name the kit repair doc').toContain('kit/README.md');
    expect(output, 'the refusal must name the repair section').toContain('Existing-site canonical repair');
    expect(output, 'the refusal must name the install step').toContain('step 3');
    expect(output, 'the refusal must name a rebuild').toContain('rebuild');
    expect(fs.existsSync(fx.markPath), 'a refused gate never launches its script').toBe(false);
  } finally {
    restoreDistProbeFixture(fx);
  }
});

test('a build record predating the dispatch window refuses without the install step', () => {
  const fx = makeDistProbeFixture();
  try {
    const openedAt = Date.now();
    const builtRoot = fx.builtRoot;
    fs.mkdirSync(builtRoot, { recursive: true });
    fs.writeFileSync(path.join(builtRoot, 'index.html'), '<html></html>');
    fs.writeFileSync(
      path.join(fx.projectPath, '.build-published.json'),
      JSON.stringify({ site: 'https://example.com', base: '/', built_root: builtRoot, build_id: 'stale', built_at: new Date(openedAt - 60_000).toISOString(), routes: ['/'] })
    );
    const { runs } = runDistProbeGate(fx.projectPath, fx.markPath, openedAt, 'stale');
    const run = runs.find((entry) => entry.gateId === 'dist-probe');
    const output = run?.outcome?.kind === 'failed' ? run.outcome.output : '';
    expect(output, 'a stale record must refuse GATE_DIST_ROOT_FOREIGN_BUILD').toContain('GATE_DIST_ROOT_FOREIGN_BUILD');
    expect(output, 'the stale refusal is the predates-dispatch branch').toContain('predates');
    expect(output, 'the stale refusal names no kit repair doc').not.toContain('kit/README.md');
    expect(output, 'the stale refusal names no install step').not.toContain('Existing-site canonical repair');
    expect(fs.existsSync(fx.markPath), 'a refused gate never launches its script').toBe(false);
  } finally {
    restoreDistProbeFixture(fx);
  }
});

test('a record written by pattern-build-origin astro:build:done inside the window binds dist_root', () => {
  const fx = makeDistProbeFixture();
  try {
    const integration = require(path.join(SOURCE_REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'kit', 'pattern-build-origin.cjs'));
    const openedAt = Date.now();
    integration.hooks['astro:config:done']({
      config: { site: 'https://example.com', base: '/', build: { format: 'file' }, trailingSlash: 'never', root: 'file://' + fx.projectPath }
    });
    fs.mkdirSync(fx.builtRoot, { recursive: true });
    fs.writeFileSync(path.join(fx.builtRoot, 'index.html'), '<html></html>');
    integration.hooks['astro:build:done']({ dir: 'file://' + fx.builtRoot, pages: [{ pathname: '/' }] });
    const record = JSON.parse(fs.readFileSync(path.join(fx.projectPath, '.build-published.json'), 'utf8')) as { built_root: string; built_at: string };
    expect(record.built_root, 'the real hook publishes built_root').toBe(fx.builtRoot);

    const { runs } = runDistProbeGate(fx.projectPath, fx.markPath, openedAt, 'origin');
    const run = runs.find((entry) => entry.gateId === 'dist-probe');
    const output = run?.outcome?.kind === 'failed' ? run.outcome.output : '';
    expect(output, 'a record the integration wrote inside the window never refuses foreign-build').not.toContain('GATE_DIST_ROOT_FOREIGN_BUILD');
    expect(fs.readFileSync(fx.markPath, 'utf8'), 'the gate script ran with the bound argv').toBe(fx.projectPath + ' ' + fx.builtRoot);
    expect(run?.build?.root, 'the recorded build binding names the published built_root').toBe(fx.builtRoot);
  } finally {
    restoreDistProbeFixture(fx);
  }
});

test('the kit repair section the refusal names exists and lists the written fields', () => {
  const readme = fs.readFileSync(path.join(SOURCE_REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'kit', 'README.md'), 'utf8');
  const heading = '## Existing-site canonical repair';
  const start = readme.indexOf(heading);
  expect(start, 'the refusal names a repair section that must exist').not.toBe(-1);
  const next = readme.indexOf('\n## ', start + heading.length);
  const section = readme.slice(start, next === -1 ? readme.length : next);
  for (const token of ['GATE_DIST_ROOT_FOREIGN_BUILD', 'format', 'trailing_slash', 'csp']) {
    expect(section.includes(token), 'the cited repair must mention ' + token).toBe(true);
  }
});

// ============================================================================
// Summary
// ============================================================================

afterAll(() => {
  resetState();
  fs.rmSync(satelliteGateSandbox, { recursive: true, force: true });
});

