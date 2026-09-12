
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';
import { specPath } from '../infrastructure/paths';
import type { ParsedPhase } from '../infrastructure/phase-actor';
import {
  resolveCanonicalPhaseTargetContext,
  resolveCanonicalPhaseTarget,
  validatePhaseSequence,
  type CanonicalPhaseTargetResolution
} from '../validation/validate-phase-sequence';
import spawnGateRule, {
  classifySpawnAuthorization,
  SPAWN_UTILITY_ALLOWLIST
} from '../infrastructure/enforcement/rules/spawn-gate';
import {
  clearSpawnGrant,
  confirmIntentGate,
  consumeIntentGateAndAuthorize,
  finalizeProvisionalSpawnAdmission,
  getAuthorizedHandoff,
  getPendingIntentGate,
  getProvisionalSpawnAdmission,
  getSpawnGrantForSession,
  getSpawnOverride,
  invalidateCache,
  issueIntentGate,
  readHookState,
  recordProvisionalSpawnAdmission,
  resetState,
  setSpawnGrant,
  setSpawnOverride,
  writeHookState
} from '../infrastructure/hook-state';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    try {
      resetState();
      fn();
    } finally {
      resetState();
    }
  });
}

function assertHasBlock(result: { blocks: Array<{ code: string }> }, code: string): void {
  expect(result.blocks.some((block) => block.code === code), `Expected block ${code}: ${JSON.stringify(result.blocks)}`).toBe(true);
}

function assertNoBlocks(result: { blocks: Array<{ code: string }> }): void {
  expect(result.blocks.length, `Expected no blocks: ${JSON.stringify(result.blocks)}`).toBe(0);
}

function assertHasNotice(result: { notices: Array<{ code: string }> }, code: string): void {
  expect(result.notices.some((notice) => notice.code === code), `Expected notice ${code}: ${JSON.stringify(result.notices)}`).toBe(true);
}

function seedFinalizedHandoff(handoffId: string): void {
  const admission = recordProvisionalSpawnAdmission({ handoffId, source: 'confirmed-gate' });
  expect(admission.outcome === 'admitted', `${handoffId} provisional seed`).toBe(true);
  expect(finalizeProvisionalSpawnAdmission(handoffId).outcome, `${handoffId} finalization`).toBe('finalized');
}

function writeRawHookState(state: object): void {
  fs.writeFileSync(specPath('orchestrator', '.hook-state.json'), JSON.stringify(state), 'utf8');
  invalidateCache();
}

function phase(checkpoint: boolean): ParsedPhase {
  return {
    name: 'content-writing',
    skill: 'write-content',
    checkpoint,
    actor: 'skill',
    scope: null,
    parallelizable: false,
    parallel_with: null
  };
}

function resolved(checkpoint: boolean): CanonicalPhaseTargetResolution {
  return {
    kind: 'resolved',
    blueprint: 'website/local-business-website',
    phase: phase(checkpoint),
    phaseIndex: 1
  };
}

const direct: CanonicalPhaseTargetResolution = {
  kind: 'direct',
  blueprint: null,
  reason: 'no-state'
};

function classify(overrides: Partial<Parameters<typeof classifySpawnAuthorization>[0]> = {}) {
  return classifySpawnAuthorization({
    phaseTarget: direct,
    currentHandoffAdmission: 'none',
    deltaParentId: null,
    deltaParentAuthorized: false,
    sessionGrantMatches: false,
    utilityAllowlisted: false,
    blueprintExecutionActive: false,
    ...overrides
  });
}

function invocation(id: string, skill = 'write-content'): Record<string, unknown> {
  return {
    tool: 'Agent',
    skillName: skill,
    skillNameFromText: null,
    subagentType: 'general-purpose',
    taskPrompt: `Execute ${skill}`,
    handoffPath: '.spec/testing/handoff.json',
    handoff: {
      $schema: 'handoff-v1',
      id,
      skill,
      mode: 'direct',
      inputs: {},
      outputs: {
        log_path: `.spec/testing/logs/${skill}.md`,
        deliverable_dir: '.spec/testing/deliverables/'
      }
    },
    skillPath: `.claude/skills/${skill}/SKILL.md`,
    filePath: null,
    content: null,
    model: null,
    raw: {}
  };
}

function blueprintInvocation(id: string, skill = 'write-content', phaseName = 'content-writing-prep'): Record<string, unknown> {
  const value = invocation(id, skill);
  Object.assign(value.handoff as Record<string, unknown>, {
    mode: 'blueprint',
    blueprint: 'website/local-business-website',
    phase: phaseName
  });
  return value;
}

function activeBlueprintInvocation(id: string, skill = 'admin-select-blueprint'): Record<string, unknown> {
  const value = invocation(id, skill);
  Object.assign(value.handoff as Record<string, unknown>, {
    mode: 'blueprint',
    blueprint: 'website/local-business-website'
  });
  return value;
}

function writeBlueprintState(statePath: string, workflowState?: string): void {
  fs.writeFileSync(statePath, [
    '---',
    'mode: blueprint',
    'blueprint: website/local-business-website',
    'phase: content-writing-prep',
    'current_phase_index: 5',
    ...(workflowState === undefined ? [] : [`workflow_state: ${workflowState}`]),
    '---',
    '# State'
  ].join('\n'), 'utf8');
}

console.log('Spawn Gate Rule Tests');
console.log('=====================\n');

test('checkpoint phases dominate every continuation tier', () => {
  const combinations = [
    { deltaParentId: 'base', deltaParentAuthorized: true },
    { sessionGrantMatches: true },
    { utilityAllowlisted: true },
    { deltaParentId: 'base', deltaParentAuthorized: true, sessionGrantMatches: true, utilityAllowlisted: true }
  ];
  for (const combination of combinations) {
    expect(classify({ phaseTarget: resolved(true), ...combination }).tier, 'checkpoint result').toBe('hard-gate');
  }
});

test('checkpoint-free blueprint phase is a silent continuation tier', () => {
  expect(classify({ phaseTarget: resolved(false) }).tier, 'continuation tier').toBe('blueprint-continuation');
});

test('checkpoint-free blueprint continuation writes provisional admission', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-continuation-${process.pid}.md`);
  fs.writeFileSync(statePath, [
    '---',
    'mode: blueprint',
    'blueprint: website/local-business-website',
    'phase: content-writing-prep',
    'current_phase_index: 5',
    '---',
    '# State'
  ].join('\n'), 'utf8');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const result = spawnGateRule.run(
      blueprintInvocation('continuation-provisional') as never,
      { phase: 'pre', sessionId: null }
    );
    assertNoBlocks(result);
    expect(getProvisionalSpawnAdmission('continuation-provisional')?.source, 'continuation provisional source').toBe('blueprint-continuation');
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('admission state precedes checkpoint and phase classification', () => {
  const finalized = classify({ phaseTarget: resolved(true), currentHandoffAdmission: 'finalized' });
  expect(finalized.tier, 'finalized tier').toBe('hard-gate');
  expect(finalized.reason, 'finalized reason').toBe('duplicate-handoff-id');
  const provisional = classify({ phaseTarget: resolved(true), currentHandoffAdmission: 'provisional' });
  expect(provisional.tier, 'provisional tier').toBe('provisional-reclaim');
  expect(provisional.reason, 'provisional reason').toBe('stranded-admission');
});

test('unresolved blueprint phase dominates all bypasses', () => {
  const target: CanonicalPhaseTargetResolution = {
    kind: 'unresolved',
    blueprint: 'website/local-business-website',
    reason: 'unknown-phase',
    message: 'Unknown phase'
  };
  expect(classify({
    phaseTarget: target,
    deltaParentId: 'base',
    deltaParentAuthorized: true,
    sessionGrantMatches: true,
    utilityAllowlisted: true
  }).tier, 'unresolved result').toBe('hard-gate');
});

test('blueprint claims without matching canonical state block every bypass tier', () => {
  const directStatePath = path.join(os.tmpdir(), `tamdoma-direct-state-${process.pid}.md`);
  const canonicalStatePath = specPath('orchestrator', 'state.md');
  const canonicalStateContent = fs.existsSync(canonicalStatePath)
    ? fs.readFileSync(canonicalStatePath, 'utf8')
    : null;
  fs.writeFileSync(directStatePath, ['---', 'mode: direct', '---', '# State'].join('\n'), 'utf8');

  const exercise = (label: string): void => {
    const target = resolveCanonicalPhaseTarget({
      skillName: 'arch-create-ia',
      blueprintName: 'website/local-business-website',
      phaseName: 'information-architecture'
    });
    expect(target.kind === 'unresolved' && target.reason === 'blueprint-state-missing', `${label} target must be unresolved`).toBe(true);
    expect(!validatePhaseSequence({
      skillName: 'arch-create-ia',
      blueprintName: 'website/local-business-website',
      phaseName: 'information-architecture'
    }).allowed, `${label} phase owner must block`).toBe(true);

    seedFinalizedHandoff(`${label}-base`);
    const delta = blueprintInvocation(`${label}-delta`);
    (delta.handoff as Record<string, unknown>).delta = {
      enabled: true,
      base_handoff_id: `${label}-base`
    };
    assertHasBlock(spawnGateRule.run(delta as never, { phase: 'pre', sessionId: null }), 'spawn-confirmation-required');

    setSpawnGrant(`${label}-session`);
    assertHasBlock(
      spawnGateRule.run(blueprintInvocation(`${label}-grant`) as never, {
        phase: 'pre',
        sessionId: `${label}-session`
      }),
      'spawn-confirmation-required'
    );

    assertHasBlock(
      spawnGateRule.run(blueprintInvocation(
        `${label}-utility`,
        'admin-project-status',
        'information-architecture'
      ) as never, { phase: 'pre', sessionId: null }),
      'spawn-confirmation-required'
    );

    setSpawnOverride('NO PROCEED');
    assertHasBlock(
      spawnGateRule.run(blueprintInvocation(
        `${label}-override`,
        'arch-create-ia',
        'information-architecture'
      ) as never, { phase: 'pre', sessionId: null }),
      'spawn-confirmation-required'
    );
    expect(Boolean(getSpawnOverride()), `${label} unresolved target must preserve one-shot override`).toBe(true);
  };

  try {
    fs.rmSync(canonicalStatePath, { force: true });
    delete process.env.TAMDOMA_STATE_PATH;
    exercise('no-state');
    resetState();
    process.env.TAMDOMA_STATE_PATH = directStatePath;
    exercise('direct-state');
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(directStatePath, { force: true });
    if (canonicalStateContent !== null) {
      fs.mkdirSync(path.dirname(canonicalStatePath), { recursive: true });
      fs.writeFileSync(canonicalStatePath, canonicalStateContent, 'utf8');
    }
  }
});

test('canonical phase resolver matches phase, scope, and unique skill and blocks blueprint mismatch', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-phase-target-${process.pid}.md`);
  fs.writeFileSync(statePath, [
    '---',
    'mode: blueprint',
    'blueprint: website/local-business-website',
    'phase: content-writing-prep',
    'current_phase_index: 5',
    '---',
    '# State'
  ].join('\n'), 'utf8');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const byPhase = resolveCanonicalPhaseTarget({
      skillName: 'write-content',
      phaseName: 'content-writing-prep'
    });
    expect(byPhase.kind === 'resolved' && byPhase.phase.name === 'content-writing-prep', 'phase + skill target').toBe(true);

    const byScope = resolveCanonicalPhaseTarget({
      skillName: 'write-content',
      scope: 'execution'
    });
    expect(byScope.kind === 'resolved' && byScope.phase.name === 'content-writing-execution', 'scope + skill target').toBe(true);

    const byUniqueSkill = resolveCanonicalPhaseTarget({ skillName: 'arch-create-wireframe' });
    expect(byUniqueSkill.kind === 'resolved' && byUniqueSkill.phase.name === 'wireframing', 'unique skill target').toBe(true);

    const mismatch = resolveCanonicalPhaseTarget({
      skillName: 'write-content',
      blueprintName: 'landing-pages/advertising-landing-page',
      phaseName: 'content-writing-prep'
    });
    expect(mismatch.kind === 'unresolved' && mismatch.reason === 'blueprint-mismatch', 'blueprint mismatch target').toBe(true);
    const validation = validatePhaseSequence({
      skillName: 'write-content',
      blueprintName: 'landing-pages/advertising-landing-page',
      phaseName: 'content-writing-prep'
    });
    expect(!validation.allowed && validation.message.includes('does not match active blueprint'), 'phase surface mismatch block').toBe(true);
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('unparseable canonical state is unresolved and cannot select a bypass tier', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-phase-state-invalid-${process.pid}.md`);
  fs.writeFileSync(statePath, 'not frontmatter\n', 'utf8');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const target = resolveCanonicalPhaseTarget({ skillName: 'admin-project-status' });
    expect(target.kind === 'unresolved' && target.reason === 'state-unparseable', 'invalid state must be unresolved').toBe(true);
    expect(classify({ phaseTarget: target, utilityAllowlisted: true }).tier, 'invalid state bypass').toBe('hard-gate');
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('unreadable canonical state is unresolved and blocks utility admission', () => {
  const statePath = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-phase-state-unreadable-'));
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const target = resolveCanonicalPhaseTarget({ skillName: 'admin-project-status' });
    expect(target.kind === 'unresolved' && target.reason === 'state-unreadable', 'unreadable state must be unresolved').toBe(true);
    const validation = validatePhaseSequence({ skillName: 'admin-project-status' });
    expect(!validation.allowed && validation.message.includes('Could not read canonical runtime state'), 'phase validation must block').toBe(true);
    assertHasBlock(
      spawnGateRule.run(invocation('unreadable-state', 'admin-project-status') as never, {
        phase: 'pre',
        sessionId: null
      }),
      'spawn-confirmation-required'
    );
    expect(getAuthorizedHandoff('unreadable-state'), 'unreadable state must not create admission provenance').toBe(null);
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { recursive: true, force: true });
  }
});

test('direct mode applies delta, session grant, utility, then default tiers', () => {
  expect(classify({ deltaParentId: 'base', deltaParentAuthorized: true }).tier, 'delta tier').toBe('authorized-delta');
  expect(classify({ sessionGrantMatches: true }).tier, 'grant tier').toBe('session-grant');
  expect(classify({ utilityAllowlisted: true }).tier, 'utility tier').toBe('utility-allowlist');
  expect(classify().tier, 'default tier').toBe('hard-gate');
});

test('active blueprint context is last before default and preserves existing provenance', () => {
  const outsideBlueprint: CanonicalPhaseTargetResolution = {
    kind: 'outside-blueprint',
    blueprint: 'website/local-business-website',
    reason: 'skill-not-in-blueprint'
  };
  expect(classify({ phaseTarget: outsideBlueprint, blueprintExecutionActive: true }).tier, 'active context tier').toBe('active-blueprint-context');
  expect(classify({ phaseTarget: outsideBlueprint, blueprintExecutionActive: false }).tier, 'inactive context tier').toBe('hard-gate');
  expect(classify({ phaseTarget: outsideBlueprint, blueprintExecutionActive: true, deltaParentId: 'base', deltaParentAuthorized: true }).tier, 'delta provenance').toBe('authorized-delta');
  expect(classify({ phaseTarget: outsideBlueprint, blueprintExecutionActive: true, sessionGrantMatches: true }).tier, 'grant provenance').toBe('session-grant');
  expect(classify({ phaseTarget: outsideBlueprint, blueprintExecutionActive: true, utilityAllowlisted: true }).tier, 'utility provenance').toBe('utility-allowlist');
});

test('target context carries workflow posture from the canonical state read', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-target-context-${process.pid}.md`);
  writeBlueprintState(statePath, 'phase_active');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const context = resolveCanonicalPhaseTargetContext({ skillName: 'admin-select-blueprint' });
    expect(context.target.kind, 'context target').toBe('outside-blueprint');
    expect(context.workflowState, 'context workflow posture').toBe('phase_active');
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('active workflow postures admit contextless blueprint spawns with ledger provenance', () => {
  const activePostures = ['ready', 'phase_active', 'phase_review', 'blocked'];
  const statePath = path.join(os.tmpdir(), `tamdoma-active-context-${process.pid}.md`);
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    for (const workflowState of activePostures) {
      writeBlueprintState(statePath, workflowState);
      const handoffId = `active-context-${workflowState}`;
      const result = spawnGateRule.run(activeBlueprintInvocation(handoffId) as never, { phase: 'pre', sessionId: null });
      assertNoBlocks(result);
      assertHasNotice(result, 'spawn-authorized');
      expect(result.notices[0]?.meta?.tier, `${workflowState} notice tier`).toBe('active-blueprint-context');
      expect(getProvisionalSpawnAdmission(handoffId)?.source, `${workflowState} ledger source`).toBe('active-blueprint-context');
    }
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('inactive, missing, and unknown workflow postures keep contextless blueprint spawns gated', () => {
  const inactivePostures: Array<string | undefined> = [
    'not_started',
    'initializing',
    'failed',
    'completed',
    'awaiting_operator_resume',
    'future_state',
    undefined
  ];
  const statePath = path.join(os.tmpdir(), `tamdoma-inactive-context-${process.pid}.md`);
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    for (const workflowState of inactivePostures) {
      writeBlueprintState(statePath, workflowState);
      const label = workflowState ?? 'missing';
      const result = spawnGateRule.run(activeBlueprintInvocation(`inactive-context-${label}`) as never, { phase: 'pre', sessionId: null });
      assertHasBlock(result, 'spawn-confirmation-required');
      expect(getProvisionalSpawnAdmission(`inactive-context-${label}`), `${label} admission`).toBe(null);
    }
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('matching blueprint without phase or scope uses active context while mismatch stays unresolved', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-context-blueprint-${process.pid}.md`);
  writeBlueprintState(statePath, 'ready');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    const matching = spawnGateRule.run(activeBlueprintInvocation('matching-context') as never, { phase: 'pre', sessionId: null });
    assertNoBlocks(matching);
    const mismatched = activeBlueprintInvocation('mismatched-context');
    (mismatched.handoff as Record<string, unknown>).blueprint = 'landing-pages/advertising-landing-page';
    assertHasBlock(
      spawnGateRule.run(mismatched as never, { phase: 'pre', sessionId: null }),
      'spawn-confirmation-required'
    );
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }
});

test('unknown delta parent remains in the hard-gate tier', () => {
  expect(classify({ deltaParentId: 'never-admitted', deltaParentAuthorized: false }).tier, 'unknown parent tier').toBe('hard-gate');
  const deltaInvocation = invocation('unknown-parent-child') as Record<string, unknown>;
  (deltaInvocation.handoff as Record<string, unknown>).delta = {
    enabled: true,
    base_handoff_id: 'never-admitted'
  };
  assertHasBlock(
    spawnGateRule.run(deltaInvocation as never, { phase: 'pre', sessionId: null }),
    'spawn-confirmation-required'
  );
  expect(getAuthorizedHandoff('unknown-parent-child'), 'unknown parent must not create admission provenance').toBe(null);
});

test('utility allowlist is exact and frozen', () => {
  expect(SPAWN_UTILITY_ALLOWLIST.has('admin-project-status'), 'expected exact utility').toBe(true);
  expect(!SPAWN_UTILITY_ALLOWLIST.has('admin-project-status-extra'), 'near-match utility must be rejected').toBe(true);
});

test('same-scope issue supersedes an older gate but preserves unrelated scope', () => {
  const oldGate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'handoff-a' }
  });
  const unrelated = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'dev-build-astro', handoffId: 'handoff-b' }
  });
  const replacement = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'handoff-a' }
  });
  const state = readHookState(true);
  expect(!state.intent_gates?.[oldGate.id], 'old same-scope gate should be removed').toBe(true);
  expect(Boolean(state.intent_gates?.[unrelated.id]), 'unrelated gate should remain').toBe(true);
  expect(Boolean(state.intent_gates?.[replacement.id]), 'replacement gate should remain').toBe(true);
});

test('implicit confirmation repairs absent and dangling pending pointers', () => {
  for (const pointer of ['absent', 'dangling']) {
    resetState();
    const gate = issueIntentGate({
      kind: 'spawn',
      scope: { skill: 'write-content', handoffId: `pointer-${pointer}` }
    });
    const state = readHookState(true);
    if (pointer === 'absent') {
      delete state.pending_spawn_gate_id;
    } else {
      state.pending_spawn_gate_id = 'missing-gate';
    }
    writeRawHookState(state);
    const result = confirmIntentGate();
    expect(result.ok && result.gate?.id === gate.id, `${pointer} pointer confirmation`).toBe(true);
    expect(readHookState(true).pending_spawn_gate_id, `${pointer} pointer repair`).toBe(gate.id);
  }
});

test('implicit confirmation reports ambiguity without confirming any alias-less gate', () => {
  const first = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'ambiguous-a' } });
  const second = issueIntentGate({ kind: 'spawn', scope: { skill: 'dev-build-astro', handoffId: 'ambiguous-b' } });
  const state = readHookState(true);
  delete state.pending_spawn_gate_id;
  writeRawHookState(state);
  const result = confirmIntentGate();
  expect(!result.ok && result.reason === 'ambiguous_pending_gates', 'ambiguous result').toBe(true);
  const after = readHookState(true);
  expect(!after.intent_gates?.[first.id].confirmedAt, 'first remains unconfirmed').toBe(true);
  expect(!after.intent_gates?.[second.id].confirmedAt, 'second remains unconfirmed').toBe(true);
});

test('bare PROCEED never confirms an aliased batch gate', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'aliased-only', handoffId: 'aliased-item' },
    consumeLimit: 2
  });
  const result = confirmIntentGate();
  expect(!result.ok && result.reason === 'no_pending_gate', 'bare confirmation must not select an alias').toBe(true);
  expect(!readHookState(true).intent_gates?.[gate.id].confirmedAt, 'aliased gate remains unconfirmed').toBe(true);
});

test('blocking an existing alias-less gate re-arms it for bare PROCEED', () => {
  const intended = issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'rearm-intended' } });
  issueIntentGate({ kind: 'spawn', scope: { skill: 'dev-build-astro', handoffId: 'rearm-other' } });
  assertHasBlock(
    spawnGateRule.run(invocation('rearm-intended') as never, { phase: 'pre', sessionId: null }),
    'spawn-confirmation-required'
  );
  expect(readHookState(true).pending_spawn_gate_id, 'blocked gate pointer').toBe(intended.id);
});

test('confirmed gate transfers provenance to provisional state and deletes final gate without expiry', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'handoff-confirmed' }
  });
  confirmIntentGate({ id: gate.id });
  const result = consumeIntentGateAndAuthorize({
    skill: 'write-content',
    handoffId: 'handoff-confirmed'
  });
  expect(result.ok, `expected consume success: ${result.reason}`).toBe(true);
  const state = readHookState(true);
  expect(!state.intent_gates?.[gate.id], 'fully consumed gate should be deleted').toBe(true);
  expect(getAuthorizedHandoff('handoff-confirmed'), 'finalized ledger remains empty').toBe(null);
  expect(getProvisionalSpawnAdmission('handoff-confirmed')?.source, 'provisional source').toBe('confirmed-gate');
});

test('confirmed gate remains consumable after arbitrary elapsed time', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'long-delay' }
  });
  const state = readHookState(true);
  state.intent_gates![gate.id].createdAt = 1;
  writeRawHookState(state);
  confirmIntentGate({ id: gate.id });
  const result = consumeIntentGateAndAuthorize({ skill: 'write-content', handoffId: 'long-delay' });
  expect(result.ok, `long-delay consume: ${result.reason}`).toBe(true);
  expect(getProvisionalSpawnAdmission('long-delay')?.source, 'long-delay provenance').toBe('confirmed-gate');
});

test('confirming one batch alias leaves unrelated aliases usable', () => {
  const first = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'batch-first', handoffId: 'first-item' },
    consumeLimit: 2
  });
  const second = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'dev-build-astro', batchId: 'batch-second', handoffId: 'second-item' },
    consumeLimit: 2
  });
  expect(confirmIntentGate({ alias: first.alias! }).ok, 'first alias should confirm').toBe(true);
  expect(!readHookState(true).intent_gates![second.id].confirmedAt, 'unrelated alias should remain pending').toBe(true);
  expect(confirmIntentGate({ alias: second.alias! }).ok, 'unrelated alias should remain usable').toBe(true);
});

test('batch gate retains partial state and records each current handoff ID', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'batch-1', handoffId: 'batch-item-1' },
    consumeLimit: 2
  });
  confirmIntentGate({ alias: gate.alias || undefined });
  expect(consumeIntentGateAndAuthorize({ skill: 'write-content', batchId: 'batch-1', handoffId: 'batch-item-1' }).ok, 'first batch consume').toBe(true);
  expect(Boolean(readHookState(true).intent_gates?.[gate.id]), 'partial gate should remain').toBe(true);
  expect(consumeIntentGateAndAuthorize({ skill: 'write-content', batchId: 'batch-1', handoffId: 'batch-item-2' }).ok, 'second batch consume').toBe(true);
  expect(!readHookState(true).intent_gates?.[gate.id], 'final batch consume should delete gate').toBe(true);
  expect(Boolean(getProvisionalSpawnAdmission('batch-item-1')), 'first batch provenance').toBe(true);
  expect(Boolean(getProvisionalSpawnAdmission('batch-item-2')), 'second batch provenance').toBe(true);
});

test('same-ID confirmed-gate retry reclaims without consuming gate capacity twice', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'reclaim-batch', handoffId: 'reclaim-item' },
    consumeLimit: 2
  });
  confirmIntentGate({ alias: gate.alias || undefined });
  const first = consumeIntentGateAndAuthorize({
    skill: 'write-content',
    batchId: 'reclaim-batch',
    handoffId: 'reclaim-item'
  });
  const second = consumeIntentGateAndAuthorize({
    skill: 'write-content',
    batchId: 'reclaim-batch',
    handoffId: 'reclaim-item'
  });
  expect(first.ok && first.admission.outcome === 'admitted', 'first admission').toBe(true);
  expect(second.ok && second.admission.outcome === 'reclaimed', 'retry reclaim').toBe(true);
  expect(readHookState(true).intent_gates?.[gate.id].consumeCount, 'single authority consumption').toBe(1);
});

test('real legacy non-batch intent gate is retired and omitted on the next mutation', () => {
  writeRawHookState({
    pending_spawn_gate_id: 'legacy',
    intent_gates: {
      legacy: {
        id: 'legacy',
        type: 'intent_gate',
        kind: 'spawn',
        alias: null,
        scope: { skill: 'write-content' },
        createdAt: 1,
        expiresAt: 2,
        confirmedAt: null,
        consumedAt: null,
        consumeCount: 0,
        consumeLimit: 1
      } as never
    }
  });
  invalidateCache();
  const normalized = readHookState(true);
  expect(!normalized.intent_gates?.legacy, 'unidentifiable legacy gate should be retired').toBe(true);
  expect(!normalized.pending_spawn_gate_id, 'retired legacy gate should clear pending pointer').toBe(true);
  setSpawnGrant('session-normalize');
  const persisted = JSON.parse(fs.readFileSync(specPath('orchestrator', '.hook-state.json'), 'utf8')) as Record<string, unknown>;
  expect(!JSON.stringify(persisted).includes('legacy'), 'next mutation should omit retired legacy gate').toBe(true);
  expect(!JSON.stringify(persisted).includes('expiresAt'), 'next mutation should persist normalized shape').toBe(true);
});

test('authorization ledger ignores inherited keys while accepting them as explicit opaque IDs', () => {
  seedFinalizedHandoff('ordinary');
  const reservedIds = ['constructor', 'toString', '__proto__'];
  for (const [index, reservedId] of reservedIds.entries()) {
    expect(getAuthorizedHandoff(reservedId), `${reservedId} must not be inherited authorization`).toBe(null);
    const delta = invocation(`reserved-parent-${index}`) as Record<string, unknown>;
    (delta.handoff as Record<string, unknown>).delta = {
      enabled: true,
      base_handoff_id: reservedId
    };
    assertHasBlock(
      spawnGateRule.run(delta as never, { phase: 'pre', sessionId: null }),
      'spawn-confirmation-required'
    );
  }

  for (const reservedId of reservedIds) {
    seedFinalizedHandoff(reservedId);
    expect(getAuthorizedHandoff(reservedId)?.source, `${reservedId} explicit lookup`).toBe('confirmed-gate');
  }
});

test('legacy writes preserve provisional and finalized admission transitions', () => {
  const admitted = recordProvisionalSpawnAdmission({ handoffId: 'strict-owned', source: 'utility-allowlist' });
  expect(admitted.outcome === 'admitted', 'provisional seed').toBe(true);
  const staleBeforeFinalization = readHookState(true);
  const staleWithoutProvisional = { ...staleBeforeFinalization };
  delete staleWithoutProvisional.provisional_spawn_admissions;
  writeHookState(staleWithoutProvisional);
  expect(Boolean(getProvisionalSpawnAdmission('strict-owned')), 'legacy write cannot erase provisional row').toBe(true);
  expect(finalizeProvisionalSpawnAdmission('strict-owned').outcome, 'finalize strict-owned row').toBe('finalized');
  writeHookState(staleBeforeFinalization);
  expect(getProvisionalSpawnAdmission('strict-owned'), 'legacy write cannot resurrect provisional row').toBe(null);
  expect(Boolean(getAuthorizedHandoff('strict-owned')), 'legacy write cannot erase finalized row').toBe(true);
});

test('legacy writes cannot resurrect a consumed spawn override', () => {
  setSpawnOverride('NO PROCEED');
  const staleBeforeConsumption = readHookState(true);
  const first = spawnGateRule.run(invocation('override-stale-1') as never, { phase: 'pre', sessionId: null });
  assertNoBlocks(first);
  writeHookState(staleBeforeConsumption);
  expect(getSpawnOverride(), 'legacy write cannot restore consumed override').toBe(null);
  const second = spawnGateRule.run(invocation('override-stale-2') as never, { phase: 'pre', sessionId: null });
  assertHasBlock(second, 'spawn-confirmation-required');
});

test('legacy writes cannot roll back batch gate consumption', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', batchId: 'stale-batch', handoffId: 'stale-batch-1' },
    consumeLimit: 2
  });
  expect(confirmIntentGate({ alias: gate.alias! }).ok, 'batch confirmation').toBe(true);
  const staleBeforeConsumption = readHookState(true);
  expect(consumeIntentGateAndAuthorize({
    skill: 'write-content',
    batchId: 'stale-batch',
    handoffId: 'stale-batch-1'
  }).ok, 'batch admission').toBe(true);
  writeHookState(staleBeforeConsumption);
  expect(readHookState(true).intent_gates?.[gate.id].consumeCount, 'batch consumption remains committed').toBe(1);
});

test('legacy writes cannot restore a consumed gate or pending pointer', () => {
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'stale-pointer' }
  });
  expect(confirmIntentGate().ok, 'implicit confirmation').toBe(true);
  const staleBeforeConsumption = readHookState(true);
  expect(consumeIntentGateAndAuthorize({
    skill: 'write-content',
    handoffId: 'stale-pointer'
  }).ok, 'single admission').toBe(true);
  writeHookState(staleBeforeConsumption);
  const current = readHookState(true);
  expect(!current.intent_gates?.[gate.id], 'consumed gate stays removed').toBe(true);
  expect(current.pending_spawn_gate_id, 'consumed gate pointer stays cleared').toBe(undefined);
});

test('session grant overwrites, rejects cross-session use, and revokes globally', () => {
  setSpawnGrant('session-a');
  expect(Boolean(getSpawnGrantForSession('session-a')), 'matching session grant').toBe(true);
  expect(getSpawnGrantForSession('session-b'), 'cross-session grant').toBe(null);
  setSpawnGrant('session-b');
  expect(getSpawnGrantForSession('session-a'), 'overwritten session grant').toBe(null);
  expect(Boolean(getSpawnGrantForSession('session-b')), 'new session grant').toBe(true);
  expect(clearSpawnGrant(), 'grant should be cleared').toBe(true);
  expect(getSpawnGrantForSession('session-b'), 'revoked grant').toBe(null);
});

test('rule reclaims a provisional retry and refuses a finalized handoff replay', () => {
  const sidecarPath = specPath('testing', 'handoff.libraries.md');
  fs.mkdirSync(path.dirname(sidecarPath), { recursive: true });
  fs.writeFileSync(sidecarPath, 'fixture', 'utf8');
  const gate = issueIntentGate({
    kind: 'spawn',
    scope: { skill: 'write-content', handoffId: 'rule-confirmed' }
  });
  confirmIntentGate({ id: gate.id });
  const first = spawnGateRule.run(invocation('rule-confirmed') as never, { phase: 'pre', sessionId: null });
  assertNoBlocks(first);
  const stale = readHookState(true);
  stale.provisional_spawn_admissions!['rule-confirmed'].admittedAt = 1;
  writeRawHookState(stale);
  const second = spawnGateRule.run(invocation('rule-confirmed') as never, { phase: 'pre', sessionId: null });
  assertNoBlocks(second);
  assertHasNotice(second, 'spawn-reclaimed');
  expect(getProvisionalSpawnAdmission('rule-confirmed')?.admittedAt, 'reclaim has no expiry').toBe(1);
  expect(finalizeProvisionalSpawnAdmission('rule-confirmed').outcome, 'rule finalization').toBe('finalized');
  const third = spawnGateRule.run(invocation('rule-confirmed') as never, { phase: 'pre', sessionId: null });
  assertHasBlock(third, 'spawn-duplicate-handoff');
  expect(fs.existsSync(sidecarPath), 'Duplicate admission must ignore and preserve the sidecar sibling').toBe(true);
});

test('spawn override is one-shot and records provisional provenance', () => {
  setSpawnOverride('NO PROCEED');
  const first = spawnGateRule.run(invocation('override-1') as never, { phase: 'pre', sessionId: null });
  assertNoBlocks(first);
  expect(getProvisionalSpawnAdmission('override-1')?.source, 'override provenance').toBe('spawn-override');
  const second = spawnGateRule.run(invocation('override-2') as never, { phase: 'pre', sessionId: null });
  assertHasBlock(second, 'spawn-confirmation-required');
});

test('checkpoint hard gate dominates and preserves a one-shot spawn override', () => {
  const statePath = path.join(os.tmpdir(), `tamdoma-checkpoint-override-${process.pid}.md`);
  fs.writeFileSync(statePath, [
    '---',
    'blueprint: website/local-business-website',
    'phase: information-architecture',
    'current_phase_index: 2',
    '---',
    '# State'
  ].join('\n'), 'utf8');
  process.env.TAMDOMA_STATE_PATH = statePath;
  try {
    setSpawnOverride('NO PROCEED');
    const checkpointInvocation = invocation('checkpoint-override', 'arch-create-ia');
    Object.assign(checkpointInvocation.handoff as Record<string, unknown>, {
      mode: 'blueprint',
      blueprint: 'website/local-business-website',
      phase: 'information-architecture'
    });
    assertHasBlock(
      spawnGateRule.run(checkpointInvocation as never, { phase: 'pre', sessionId: null }),
      'spawn-confirmation-required'
    );
  } finally {
    delete process.env.TAMDOMA_STATE_PATH;
    fs.rmSync(statePath, { force: true });
  }

  const directResult = spawnGateRule.run(invocation('override-after-checkpoint') as never, {
    phase: 'pre',
    sessionId: null
  });
  assertNoBlocks(directResult);
  expect(getProvisionalSpawnAdmission('override-after-checkpoint')?.source, 'preserved override provenance').toBe('spawn-override');
});

test('authorized delta records its immediate parent', () => {
  seedFinalizedHandoff('base');
  const deltaInvocation = invocation('delta-child') as Record<string, unknown>;
  (deltaInvocation.handoff as Record<string, unknown>).delta = {
    enabled: true,
    base_handoff_id: 'base'
  };
  const result = spawnGateRule.run(deltaInvocation as never, { phase: 'pre', sessionId: null });
  assertNoBlocks(result);
  expect(getProvisionalSpawnAdmission('delta-child')?.parentHandoffId, 'delta parent').toBe('base');
});

test('provisional-only delta parent does not authorize a child', () => {
  const parent = recordProvisionalSpawnAdmission({ handoffId: 'provisional-parent', source: 'confirmed-gate' });
  expect(parent.outcome === 'admitted', 'provisional parent').toBe(true);
  const child = invocation('provisional-child') as Record<string, unknown>;
  (child.handoff as Record<string, unknown>).delta = {
    enabled: true,
    base_handoff_id: 'provisional-parent'
  };
  assertHasBlock(
    spawnGateRule.run(child as never, { phase: 'pre', sessionId: null }),
    'spawn-confirmation-required'
  );
});

test('pending lookup is scoped by skill and handoff identity', () => {
  issueIntentGate({ kind: 'spawn', scope: { skill: 'write-content', handoffId: 'scope-a' } });
  expect(Boolean(getPendingIntentGate({ skill: 'write-content', handoffId: 'scope-a' })), 'matching pending gate').toBe(true);
  expect(getPendingIntentGate({ skill: 'write-content', handoffId: 'scope-b' }), 'different handoff scope').toBe(null);
});

afterAll(() => {
  const orchestratorFixtureDirectory = specPath('orchestrator');
  const specFixtureDirectory = specPath();
  if (fs.existsSync(orchestratorFixtureDirectory) && fs.readdirSync(orchestratorFixtureDirectory).length === 0) {
    fs.rmdirSync(orchestratorFixtureDirectory);
  }
  if (fs.existsSync(specFixtureDirectory) && fs.readdirSync(specFixtureDirectory).length === 0) {
    fs.rmdirSync(specFixtureDirectory);
  }
});

