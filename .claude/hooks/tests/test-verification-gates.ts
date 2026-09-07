#!/usr/bin/env bun
/**
 * Verification Gates Lifecycle Tests
 *
 * Covers:
 * - pending_verification_gate create/read/clear lifecycle
 * - Same-skill retry (enforcement rule recovery lane)
 * - Phase matching (phases array vs legacy phase string)
 * - Bypass removed (no skipVerificationGates in posttool-skill.ts)
 * - Shell safety (no execSync in posttool-skill.ts)
 * - Fail-closed behavior for missing script / malformed JSON
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import {
  setPendingVerificationGate,
  getPendingVerificationGate,
  getCheckpointGate,
  resolveVerificationGate,
  resetState
} from '../infrastructure/hook-state';
import { evaluateVerificationDisposition, processProgression } from '../posttool/posttool-core';
import type { ParsedHandoff } from '../types';
import { makeRuleResult } from '../infrastructure/hook-logger';
import { test as runTest, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';

// ============================================================================
// Test Harness
// ============================================================================

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetState();
    fn();
  });
}

function assertNull(actual: unknown, msg: string): void {
  if (actual !== null && actual !== undefined) {
    throw new Error(`${msg}: expected null/undefined, got ${JSON.stringify(actual)}`);
  }
}

function assertNotNull(actual: unknown, msg: string): void {
  if (actual === null || actual === undefined) {
    throw new Error(`${msg}: expected non-null, got ${actual}`);
  }
}

function assertTrue(actual: boolean, msg: string): void {
  if (!actual) {
    throw new Error(`${msg}: expected true, got false`);
  }
}

function assertFalse(actual: boolean, msg: string): void {
  if (actual) {
    throw new Error(`${msg}: expected false, got true`);
  }
}

function runDesignSystemGatePhase(phase: string | undefined, validTokens: boolean): string {
  fs.mkdirSync(path.join(process.cwd(), '.temp'), { recursive: true });
  const fixtureRoot = fs.mkdtempSync(path.join(process.cwd(), '.temp', 'satellite-gate-phase-'));
  const outputPath = path.join(fixtureRoot, 'site');
  const deliverableDir = path.join(outputPath, '05-design-system');
  const handoffPath = path.join(fixtureRoot, 'handoff.json');
  fs.mkdirSync(deliverableDir, { recursive: true });
  if (validTokens) {
    fs.writeFileSync(path.join(deliverableDir, 'tokens.yaml'), 'meta:\n  name: test\nprimitive:\n  colors:\n    brand:\n      primary:\n        500: "#112233"\n      secondary:\n        500: "#223344"\n      accent:\n        500: "#334455"\nsemantic:\n  colors:\n    light:\n      surface:\n        base: "#445566"\n');
  }
  fs.writeFileSync(handoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    mode: phase === undefined ? 'direct' : 'blueprint',
    skill: 'design-create-design-system',
    ...(phase === undefined ? {} : { phase }),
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
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill: 'design-create-design-system', args: path.relative(process.cwd(), handoffPath) },
        tool_result: 'DONE'
      })
    });
    assertEqual(result.status, 0, `PostToolUse runner should exit cleanly for ${phase ?? 'direct-mode'}: ${result.stderr}`);
    return `${result.stdout}${result.stderr}`;
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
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
  assertNotNull(gate, 'Gate should exist');
  assertEqual(gate!.skill, 'dev-build-astro', 'Skill name');
  assertEqual(gate!.gateId, 'architecture-compliance', 'Gate ID');
  assertEqual(gate!.script, 'scripts/verify-astro-architecture.js', 'Script path');
  assertEqual(gate!.phase, 'development', 'Phase');
  assertNotNull(gate!.set_at, 'set_at timestamp should exist');
});

test('getPendingVerificationGate returns null when no gate set', () => {
  assertNull(getPendingVerificationGate(), 'Should be null with no gate');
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
  assertNull(getPendingVerificationGate(), 'Gate should be cleared');
});

test('resolveVerificationGate is no-op when no gate exists', () => {
  resolveVerificationGate();
  assertNull(getPendingVerificationGate(), 'Should remain null');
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
  assertNotNull(gate, 'Gate should exist');
  assertEqual(gate!.gateId, 'data-granularity', 'Should have second gate');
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
  assertEqual(result.blocks.length, 0, 'Same skill should not be blocked');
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
  assertTrue(result.blocks.length > 0, 'Different skill should be blocked');
  assertTrue(result.blocks[0].message.includes('Re-run skill'), 'Block message should instruct re-run');
});

test('Agent tool is blocked when gate is pending', () => {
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
    tool: 'Agent',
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
  assertTrue(result.blocks.length > 0, 'Agent should be blocked when gate is pending');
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
  assertEqual(result.blocks.length, 0, 'No gate = no blocks');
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
  assertEqual(result.blocks.length, 0, 'Case-insensitive match should allow through');
});

// --------------------------------------------------------------------------
// 3. Phase matching
// --------------------------------------------------------------------------
console.log('\nPhase matching (verification-gates.json schema):');

test('phases array: "development" matches "development"', () => {
  const gate = { phases: ['development'], blocking: true, id: 'test', script: 'test.js' };
  const matches = gate.phases.includes('development');
  assertTrue(matches, '"development" should be in phases array');
});

test('phases array: "development" does not match "post-build"', () => {
  const gate = { phases: ['development'], blocking: true, id: 'test', script: 'test.js' };
  const matches = gate.phases.includes('post-build');
  assertFalse(matches, '"post-build" should not be in phases array');
});

test('verification-gates.json uses phases array (not phase string)', () => {
  const gatesPath = path.join(process.cwd(), '.claude/skills/dev-build-astro/verification-gates.json');
  const gatesContent = JSON.parse(fs.readFileSync(gatesPath, 'utf8'));
  for (const gate of gatesContent.gates) {
    assertNotNull(gate.phases, `Gate "${gate.id}" should have phases array`);
    assertTrue(Array.isArray(gate.phases), `Gate "${gate.id}" phases should be an array`);
    assertTrue(gate.phases.includes('development'), `Gate "${gate.id}" should include "development" phase`);
    assertEqual(gate.phase, undefined, `Gate "${gate.id}" should not have legacy "phase" string`);
  }
});

test('satellite token gate runner selects only per-site-design-system', () => {
  const matching = runDesignSystemGatePhase('per-site-design-system', true);
  assertTrue(matching.includes('verification-gate-pass'), `Satellite phase should execute the token gate: ${matching}`);

  for (const phase of ['design-system', 'operator-design-system', undefined]) {
    const nonMatching = runDesignSystemGatePhase(phase, false);
    assertFalse(nonMatching.includes('verification-gate-fail'), `${phase ?? 'direct-mode'} should not execute the satellite token gate`);
    assertFalse(nonMatching.includes('verification-gate-pass'), `${phase ?? 'direct-mode'} should not execute the satellite token gate`);
  }
});

// --------------------------------------------------------------------------
// 4. Bypass removed
// --------------------------------------------------------------------------
console.log('\nBypass removed:');

test('posttool-skill.ts does not contain skipVerificationGates', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertFalse(content.includes('skipVerificationGates'), 'skipVerificationGates bypass must be removed');
});

// --------------------------------------------------------------------------
// 5. Shell safety
// --------------------------------------------------------------------------
console.log('\nShell safety:');

test('posttool-skill.ts does not contain execSync', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertFalse(content.includes('execSync'), 'execSync must be replaced with spawnSync');
});

test('posttool-skill.ts uses spawnSync', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertTrue(content.includes('spawnSync'), 'spawnSync should be used for gate execution');
});

test('posttool-skill.ts uses process.execPath for bun binary', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertTrue(content.includes('process.execPath'), 'process.execPath should resolve the running bun binary');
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
  assertNotNull(gate, 'Gate should be set for missing script');
  assertEqual(gate!.gateId, 'architecture-compliance', 'Gate ID should match');
  assertTrue(gate!.output.includes('not found'), 'Output should mention not found');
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
  assertNotNull(gate, 'Gate should be set for parse error');
  assertEqual(gate!.gateId, 'parse-error', 'Gate ID should be parse-error');
  assertTrue(gate!.output.includes('parse'), 'Output should mention parse');
});

test('posttool-skill.ts runs verification before core progression dispatch', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');

  const gateCallPos = content.indexOf('? runVerificationGates(skill, skillName, handoff, typeof handoff?.phase === \'string\' ? handoff.phase : \'direct-mode\')');
  const completionDispatchPos = content.indexOf('processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: argsPath });');
  const helperPos = content.indexOf('function processVerifiedSkillCompletion(');
  const verifyEvalPos = content.indexOf('const verificationResult = evaluateVerificationDisposition({', helperPos);
  const progressionPos = content.indexOf('processProgression({', helperPos);

  assertTrue(gateCallPos > 0, 'Unified verification gate call should exist');
  assertTrue(completionDispatchPos > 0, 'Verified completion dispatch should exist');
  assertTrue(verifyEvalPos > 0, 'Core verification evaluation call should exist');
  assertTrue(progressionPos > 0, 'Core progression dispatch should exist');
  assertTrue(gateCallPos < completionDispatchPos, 'Verification gates must run before verified completion dispatch');
  assertTrue(verifyEvalPos < progressionPos, 'Deliverable verification must run before progression dispatch');
});

// --------------------------------------------------------------------------
// 7. Deliverable verification / verification-gate interaction
// --------------------------------------------------------------------------
console.log('\nDeliverable verification / verification-gate interaction:');

test('deliverable verification remains deferred until after verification gates in the extracted flow', () => {
  const skillPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const skillContent = fs.readFileSync(skillPath, 'utf8');
  const corePath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-core.ts');
  const coreContent = fs.readFileSync(corePath, 'utf8');

  const gateCallPos = skillContent.indexOf('? runVerificationGates(skill, skillName, handoff, typeof handoff?.phase === \'string\' ? handoff.phase : \'direct-mode\')');
  const completionDispatchPos = skillContent.indexOf('processVerifiedSkillCompletion({ skillName, logPath, handoff, handoffPath: argsPath });');
  const verifyEvalPos = skillContent.indexOf('const verificationResult = evaluateVerificationDisposition({');
  const verificationCallPos = coreContent.indexOf('const verificationResult = runDeliverableVerification(params.logPath, params.handoff);');

  assertTrue(gateCallPos > 0, 'Verification gate call should exist');
  assertTrue(completionDispatchPos > 0, 'Verified completion dispatch should exist');
  assertTrue(verifyEvalPos > 0, 'Skill adapter should dispatch to core deliverable verification evaluation');
  assertTrue(verificationCallPos > 0, 'Core evaluation should own deliverable verification');
  assertTrue(gateCallPos < completionDispatchPos, 'Core deliverable verification must stay behind verification gates');
});

test('deliverable verification is guarded by !verificationGatesFailed', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertTrue(
    content.includes('if (logPath && !verificationGatesFailed && !hasHaltOrFailedEarly) {'),
    'Core verification/progression dispatch must be guarded by !verificationGatesFailed'
  );
});

test('shared-promotion failure blocks advancement in posttool-core.ts', () => {
  const corePath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-core.ts');
  const coreContent = fs.readFileSync(corePath, 'utf8');
  assertTrue(
    coreContent.includes("emit('WARN', 'shared-promotion-failed'"),
    'Promotion failure should emit a shared-promotion failure warning'
  );
  assertTrue(
    coreContent.includes("return { disposition: 'blocked', blueprintPhases, phaseResolution };"),
    'Shared-output verification failures must block progression'
  );
  assertTrue(
    coreContent.includes("if (ctx.verificationDisposition === 'blocked') {"),
    'Progression must early-exit when verification leaves the phase blocked'
  );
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
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: 'fixture-base-start',
    skill: 'test-verify'
  } as ParsedHandoff;

  const verification = evaluateVerificationDisposition({
    skillName: 'test-verify',
    logPath: '/.spec/testing/logs/test-verify/mismatch.md',
    handoff,
    handoffPath: null,
    phaseResolution
  });
  assertEqual(verification.disposition, 'blocked', 'Blueprint mismatch should block verification disposition');

  processProgression({
    skillName: 'test-verify',
    logPath: '/.spec/testing/logs/test-verify/mismatch.md',
    mode: 'blueprint',
    blueprintName: 'website/local-business-website',
    phaseName: 'fixture-base-start',
    phaseIndex: 0,
    phaseResolution,
    verificationDisposition: 'skip'
  });
  assertNull(getCheckpointGate(), 'Blueprint mismatch must not create a checkpoint gate');
});

// --------------------------------------------------------------------------
// 8. Runner error fail-closed (SEV-2 fix)
// --------------------------------------------------------------------------
console.log('\nRunner error fail-closed:');

test('runVerificationGates outer catch sets pending gate (fail-closed)', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');

  // The catch block should set a pending gate and return true
  const catchBlock = content.indexOf("gateId: 'runner-error'");
  assertTrue(catchBlock > 0, 'Outer catch should set pending gate with runner-error gateId');

  // Verify the catch returns true (fail-closed)
  const returnTrueAfterCatch = content.indexOf('return true;', catchBlock);
  assertTrue(returnTrueAfterCatch > 0 && returnTrueAfterCatch - catchBlock < 500,
    'Outer catch must return true (fail-closed)');
});

test('posttool-skill.ts supports evidence gate type', () => {
  const posttoolPath = path.join(process.cwd(), '.claude/hooks/posttool/posttool-skill.ts');
  const content = fs.readFileSync(posttoolPath, 'utf8');
  assertTrue(content.includes('gateType === \'evidence\''), 'runVerificationGates should handle evidence gate type');
  assertTrue(content.includes('mustContain'), 'Evidence gates should support mustContain checks');
  assertTrue(content.includes('mustNotContain'), 'Evidence gates should support mustNotContain checks');
  assertTrue(content.includes('mustMatch'), 'Evidence gates should support mustMatch regex checks');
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

  assertEqual(missing.length, 0, `Skills missing verification-gates.json: ${missing.join(', ')}`);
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
  assertEqual(result.blocks.length, 0, 'Same skill + same phase should be allowed');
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
  assertTrue(result.blocks.length > 0, 'Same skill + different phase should be blocked');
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
  assertEqual(result.blocks.length, 0, 'Same skill without handoff phase should be allowed (direct-mode retry)');
});

// ============================================================================
// Summary
// ============================================================================

resetState();

finish();
