#!/usr/bin/env bun

import { transcriptEvidence } from './adoption-evidence';
import type { AdoptionEvidence } from './adoption-lock-policy';
import { evaluateAdoption } from './adoption-lock-policy';
import type { RefusalClass } from './command-boundaries';
import type { DiscoveredPair } from './pair-discovery';
import type { BootstrapPairRecord } from './postcondition-policy';
import { slotGrammarOffenders } from './prompt-templates';
import { templateConfig, transcriptFixtures } from './self-test-fixtures';
import { requireTranscriptUsage } from './session-lock';
import { assert, assertRefusal, assertRefusalMessage, assertThrows } from './test-harness';
import type { ContextPolicyInput } from './transcript-policy';
import {
  decideBootstrapContextSkip,
  decideContextPolicy,
  operatorStallEndsContext,
  parseClaudeTranscript,
  parsePiTranscript,
  resolveAutoContextCeiling
} from './transcript-policy';

function runTranscriptBoundarySelfTests(): void {
  const transcripts = transcriptFixtures();
  const claude = parseClaudeTranscript(transcripts.claude, 'claude-session', 'claude.jsonl');
  const pi = parsePiTranscript(transcripts.pi, 'pi-session', 'pi.jsonl');
  assert(
    claude.tokens === 205_000 && claude.model === 'claude-opus-4-1',
    'expected Claude three-component context sum'
  );
  assert(pi.tokens === 199_000 && pi.model === 'gpt-5.6-sol', 'expected pi cumulative totalTokens');
  assertThrows(
    () => parseClaudeTranscript(transcripts.claude, 'missing-session', 'claude.jsonl'),
    'does not identify session'
  );
  const freshClear = JSON.stringify({
    type: 'user',
    sessionId: 'fresh-session',
    message: { role: 'user', content: [{ type: 'text', text: 'first prompt' }] }
  });
  const freshPi = JSON.stringify({ type: 'session', id: 'fresh-pi' });
  assertThrows(
    () => requireTranscriptUsage('claude', { sourcePath: 'fresh.jsonl', raw: freshClear }, 'fresh-session'),
    'no claude assistant usage'
  );
  assertThrows(
    () => requireTranscriptUsage('pi', { sourcePath: 'fresh-pi.jsonl', raw: freshPi }, 'fresh-pi'),
    'no pi assistant usage'
  );
  assertThrows(() => requireTranscriptUsage('claude', undefined, 'fresh-session'), 'missing claude transcript');
  assert(
    transcriptEvidence('claude', { sourcePath: 'fresh.jsonl', raw: freshClear }, 'fresh-session', false).kind ===
      'bootstrap-pending',
    'expected a zero-usage Claude session to enter bootstrap adoption'
  );
  assert(
    transcriptEvidence('pi', undefined, 'fresh-pi', true).kind === 'bootstrap-pending',
    'expected a transcript-less new pi session to enter bootstrap adoption'
  );
  assertThrows(() => transcriptEvidence('pi', undefined, 'prior-pi', false), 'missing pi transcript');
  assert(
    requireTranscriptUsage('claude', { sourcePath: 'claude.jsonl', raw: transcripts.claude }, 'claude-session')
      .tokens === 205_000,
    'expected substantive Claude transcript usage'
  );
  assert(
    requireTranscriptUsage('pi', { sourcePath: 'pi.jsonl', raw: transcripts.pi }, 'pi-session').tokens === 199_000,
    'expected substantive pi transcript usage'
  );
  assertThrows(
    () => requireTranscriptUsage('claude', { sourcePath: 'claude.jsonl', raw: '{malformed' }, 'claude-session'),
    'JSON boundary error'
  );
  assertThrows(() => parsePiTranscript(transcripts.pi, 'missing-session', 'pi.jsonl'), 'does not identify session');
  assertThrows(() => parseClaudeTranscript('{malformed', 'claude-session', 'claude.jsonl'), 'JSON boundary error');
  assertThrows(
    () => parsePiTranscript(`${transcripts.pi}\n{malformed`, 'pi-session', 'pi.jsonl'),
    'JSON boundary error'
  );
}

function runTranscriptVariantSelfTests(): void {
  const transcripts = transcriptFixtures();
  const fallbackClaude = `${transcripts.claude}\n${JSON.stringify({
    type: 'assistant',
    sessionId: 'claude-session',
    message: {
      model: 'fallback-model',
      usage: { input_tokens: 1, cache_creation_input_tokens: 1, cache_read_input_tokens: 1 }
    }
  })}`;
  const fallbackUsage = parseClaudeTranscript(fallbackClaude, 'claude-session', 'claude.jsonl');
  assert(
    fallbackUsage.model === 'fallback-model' && fallbackUsage.tokens === 3,
    'expected a multi-model session to report the latest entry model and usage'
  );
  const stringContentClaude = `${transcripts.claude}\n${JSON.stringify({
    type: 'user',
    sessionId: 'claude-session',
    message: { role: 'user', content: 'plain typed prompt' }
  })}`;
  const stringContentUsage = parseClaudeTranscript(stringContentClaude, 'claude-session', 'claude.jsonl');
  assert(stringContentUsage.tokens === 205_000, 'expected string-content Claude user records to parse');
  const fallbackPi = `${transcripts.pi}\n${JSON.stringify({
    type: 'message',
    message: { role: 'assistant', model: 'fallback-model', usage: { totalTokens: 200_000 } }
  })}`;
  assert(
    parsePiTranscript(fallbackPi, 'pi-session', 'pi.jsonl').model === 'fallback-model',
    'expected a multi-model pi session to report the latest entry model'
  );
  const freshPiAfterStale = [
    JSON.stringify({ type: 'session', id: 'stale-pi' }),
    JSON.stringify({
      type: 'message',
      message: { role: 'assistant', model: 'stale-model', usage: { totalTokens: 10 } }
    }),
    JSON.stringify({ type: 'session', id: 'fresh-pi' })
  ].join('\n');
  assertThrows(
    () => parsePiTranscript(freshPiAfterStale, 'fresh-pi', 'pi-multi.jsonl'),
    'no pi assistant usage for session fresh-pi'
  );
  assert(
    parsePiTranscript(freshPiAfterStale, 'stale-pi', 'pi-multi.jsonl').model === 'stale-model',
    'expected pi usage to remain scoped to the requested session block'
  );
}

function contextDecisionFixture(overrides: Partial<ContextPolicyInput>): ReturnType<typeof decideContextPolicy> {
  return decideContextPolicy({
    policy: 'per-phase',
    semanticKey: 'planning_position',
    previousSemanticKey: undefined,
    chainAfter: undefined,
    operatorStall: false,
    tokens: 1,
    ceiling: 150_000,
    ...overrides
  });
}

// Every durable boundary the staged rollout names, expressed the way the execution-policy table
// owns it: `contextBoundaryBefore` on the action being dispatched, `contextBoundaryAfter` on the
// action the pane last settled.
const BOUNDARY_CASES: readonly (readonly [string, Partial<ContextPolicyInput>])[] = [
  ['after planning synthesis', { previousSemanticKey: 'planning_synthesize' }],
  ['after implementation synthesis', { previousSemanticKey: 'implementation_synthesize' }],
  ['after fidelity completion', { previousSemanticKey: 'fidelity_repair' }],
  ['before implementation execute', { semanticKey: 'implementation_execute' }],
  ['after implementation execute', { previousSemanticKey: 'implementation_execute' }],
  ['before check review', { semanticKey: 'check_review' }],
  ['before repair execute', { semanticKey: 'repair_execute' }],
  ['after a completed C-fix cycle', { previousSemanticKey: 'repair_execute' }],
  ['after a terminal issue result', { previousSemanticKey: 'merge.execute' }]
];

// The chain mark is a request, not a decision: it only spends its exception on the one hop whose
// prior step the pane actually settled, and it never buys a step out of a durable boundary or the
// ceiling.
function runWarmChainSelfTests(): void {
  const chained = contextDecisionFixture({
    policy: 'per-step',
    semanticKey: 'planning_synthesize',
    previousSemanticKey: 'planning_rebuttal_round2_classify',
    chainAfter: 'planning_rebuttal_round2_classify'
  });
  assert(
    chained.kind === 'keep' &&
      chained.reason === 'warm-chain' &&
      chained.chainedAfter === 'planning_rebuttal_round2_classify',
    'expected the marked no-fork classify hop to keep its context under per-step'
  );
  const unmarkedNextHop = contextDecisionFixture({
    semanticKey: 'implementation_position',
    previousSemanticKey: 'planning_synthesize',
    chainAfter: undefined
  });
  assert(
    unmarkedNextHop.kind === 'clear-before-next-prompt' && unmarkedNextHop.reason === 'phase-boundary',
    'expected the hop after a chained one to reset like any other'
  );
  const wrongPrior = contextDecisionFixture({
    policy: 'per-step',
    semanticKey: 'planning_synthesize',
    previousSemanticKey: 'planning_rebuttal_round2',
    chainAfter: 'planning_rebuttal_round2_classify'
  });
  assert(
    wrongPrior.kind === 'clear-before-next-prompt' && wrongPrior.reason === 'fresh-step',
    'expected a chain mark whose prior step the pane did not settle to reset'
  );
  const interview = contextDecisionFixture({
    policy: 'per-step',
    semanticKey: 'planning_position',
    previousSemanticKey: 'planning_position',
    chainAfter: 'planning_position'
  });
  assert(interview.kind === 'keep' && interview.reason === 'warm-chain', 'expected a resumed interview to chain');
  const unmarkedRetry = contextDecisionFixture({
    semanticKey: 'planning_position',
    previousSemanticKey: 'planning_position',
    chainAfter: undefined
  });
  assert(
    unmarkedRetry.kind === 'clear-before-next-prompt' && unmarkedRetry.reason === 'fresh-step',
    'expected an unmarked same-step retry to clear under per-phase instead of shadowing'
  );
  const boundary = contextDecisionFixture({
    semanticKey: 'check_review',
    previousSemanticKey: 'check_review',
    chainAfter: 'check_review'
  });
  assert(
    boundary.kind === 'clear-before-next-prompt' && boundary.reason === 'phase-boundary',
    'expected a durable boundary to outrank a chain mark'
  );
  const overCeiling = contextDecisionFixture({
    semanticKey: 'planning_position',
    previousSemanticKey: 'planning_position',
    chainAfter: 'planning_position',
    tokens: 205_000
  });
  assert(
    overCeiling.kind === 'clear-before-next-prompt' && overCeiling.reason === 'over-ceiling',
    'expected the ceiling to outrank a chain mark'
  );
}

function runOperatorStallSelfTests(): void {
  const resumed = contextDecisionFixture({ operatorStall: true, semanticKey: 'planning_rebuttal_round1' });
  assert(
    resumed.kind === 'clear-before-next-prompt' && resumed.reason === 'operator-stall',
    'expected a pane resuming from an operator-gated stall to reset under per-phase'
  );
  const chainedThroughStall = contextDecisionFixture({
    operatorStall: true,
    semanticKey: 'planning_position',
    previousSemanticKey: 'planning_position',
    chainAfter: 'planning_position'
  });
  assert(
    chainedThroughStall.kind === 'clear-before-next-prompt' && chainedThroughStall.reason === 'operator-stall',
    'expected a stall boundary to outrank a chain mark'
  );
  const ceilingOnly = contextDecisionFixture({ policy: 'ceiling-only', operatorStall: true });
  assert(ceilingOnly.kind === 'keep', 'expected ceiling-only to ignore the stall boundary like every other boundary');
  assert(
    operatorStallEndsContext('planning.approve') &&
      operatorStallEndsContext('park.hold') &&
      operatorStallEndsContext('merge.approve') &&
      !operatorStallEndsContext('operator.answers.wait'),
    'expected every parked or approval stall to end the pane context and the answered interview to keep it'
  );
}

function runContextPolicySelfTests(covered: Set<RefusalClass>): void {
  const overCeiling = contextDecisionFixture({ policy: 'ceiling-only', tokens: 205_000 });
  assert(
    overCeiling.kind === 'clear-before-next-prompt' && overCeiling.reason === 'over-ceiling',
    'expected the ceiling to clear under every policy'
  );
  BOUNDARY_CASES.forEach(([label, overrides]) => {
    const decision = contextDecisionFixture(overrides);
    assert(
      decision.kind === 'clear-before-next-prompt' && decision.reason === 'phase-boundary',
      `expected a per-phase reset ${label}`
    );
    const ceilingOnly = contextDecisionFixture({ ...overrides, policy: 'ceiling-only' });
    assert(ceilingOnly.kind === 'keep', `expected ceiling-only to ignore the boundary ${label}`);
  });
  // Superseded deliberately: B used to keep its transcript through the whole C-fix loop. Its
  // continuity now comes from the review addendum and recovery packet on disk.
  const repairAfterCheck = contextDecisionFixture({
    semanticKey: 'repair_execute',
    previousSemanticKey: 'check_review'
  });
  assert(
    repairAfterCheck.kind === 'clear-before-next-prompt' && repairAfterCheck.reason === 'phase-boundary',
    'expected the C-fix continuity carve-out to be gone'
  );
  const shadowed = contextDecisionFixture({ semanticKey: 'planning_rebuttal_round1' });
  assert(
    shadowed.kind === 'keep' && shadowed.reason === 'within-ceiling' && shadowed.shadowClearReason === 'fresh-step',
    'expected a non-boundary per-phase step to shadow the per-step reset without taking it'
  );
  const perStep = contextDecisionFixture({ policy: 'per-step', semanticKey: 'planning_rebuttal_round1' });
  assert(
    perStep.kind === 'clear-before-next-prompt' && perStep.reason === 'fresh-step',
    'expected per-step to reset before every dispatch'
  );
  const ceilingOnlyKeep = contextDecisionFixture({ policy: 'ceiling-only', semanticKey: 'check_review' });
  assert(
    ceilingOnlyKeep.kind === 'keep' &&
      ceilingOnlyKeep.reason === 'within-ceiling' &&
      ceilingOnlyKeep.shadowClearReason === undefined,
    'expected ceiling-only to neither reset nor shadow'
  );
  runWarmChainSelfTests();
  runOperatorStallSelfTests();
  const codeOwned = contextDecisionFixture({ semanticKey: undefined });
  assert(codeOwned.kind === 'keep', 'expected an action without an execution-policy row to carry no boundary');
  assert(
    decideBootstrapContextSkip(false) === 'skip-once' && decideBootstrapContextSkip(true) === 'refuse',
    'expected exactly one bootstrap ceiling skip per session'
  );
  assert(
    resolveAutoContextCeiling('pi', 272_000) === 204_000 && resolveAutoContextCeiling('pi', 272_000) < 210_000,
    'expected pi auto ceiling below native compaction'
  );
  assert(
    resolveAutoContextCeiling('claude', 1_000_000) === 850_000,
    'expected the Claude auto ceiling calibration to remain unchanged'
  );
  covered.add('context-boundary');
}

export function runContextSelfTests(covered: Set<RefusalClass>): void {
  runTranscriptBoundarySelfTests();
  runTranscriptVariantSelfTests();
  runContextPolicySelfTests(covered);
}

export function sameRuntimeAdoptionEvidence(pair: DiscoveredPair, evidence: AdoptionEvidence): AdoptionEvidence {
  const transcripts = transcriptFixtures();
  const peerRaw = transcripts.claude.replaceAll('claude-session', pair.slots.b.sessionId);
  return {
    ...evidence,
    pair: { ...pair, slots: { a: pair.slots.a, b: { ...pair.slots.b, runtime: 'claude' } } },
    slotMarkers: { a: 'a', b: 'a' },
    transcriptUsage: {
      a: evidence.transcriptUsage.a,
      b: { kind: 'usage', usage: parseClaudeTranscript(peerRaw, pair.slots.b.sessionId, 'claude.jsonl') }
    }
  };
}

export function runSameRuntimeAdoptionSelfTests(
  pair: DiscoveredPair,
  evidence: AdoptionEvidence,
  covered: Set<RefusalClass>
): void {
  const sameRuntime = sameRuntimeAdoptionEvidence(pair, evidence);
  const adopted = evaluateAdoption(sameRuntime);
  assert(
    adopted.a !== undefined && adopted.b !== undefined,
    'expected a same-runtime pair to adopt on a shared slot marker when the grammar proves the slot'
  );
  const templates = templateConfig();
  const slotlessConfig = {
    ...templates,
    prompts: { ...templates.prompts, planning_position: '{skill} {target_path}', check_review: '{skill} {target_path}' }
  };
  const slotlessOffenders = { ...sameRuntime, slotGrammarOffenders: slotGrammarOffenders(slotlessConfig, 'claude') };
  assertRefusal(() => evaluateAdoption(slotlessOffenders), 'slot-grammar-slotless');
  covered.add('slot-grammar-slotless');
  assertRefusalMessage(
    () => evaluateAdoption(slotlessOffenders),
    'slot-grammar-slotless',
    'planning_position, check_review'
  );
  assertRefusalMessage(() => evaluateAdoption(slotlessOffenders), 'slot-grammar-slotless', 'slot {slot}');
  assert(
    slotGrammarOffenders(templates, 'claude').length === 0,
    'expected the delivered grammar to adopt without an offender'
  );

  const boundA = adopted.a;
  const boundB = adopted.b;
  assert('pane_id' in boundA && 'pane_id' in boundB, 'expected same-runtime adoption to bind both pane locations');
  const swapped = { a: { ...boundB, role: 'strategist' as const }, b: { ...boundA, role: 'implementer' as const } };
  assertRefusal(() => evaluateAdoption({ ...sameRuntime, existingPair: swapped }), 'pair-slot-swapped');
  covered.add('pair-slot-swapped');
  const recreated = evaluateAdoption({ ...sameRuntime, existingPair: { a: boundA, b: boundB } });
  assert(
    recreated.a !== undefined && recreated.b !== undefined,
    'expected lawful pane recreation on the same slot to keep merging'
  );
  const bootstrapExisting: BootstrapPairRecord = {
    runtime: 'claude',
    session_id: pair.slots.b.sessionId,
    bootstrap_pending: true,
    role: 'strategist'
  };
  const bootstrapReadoption = evaluateAdoption({ ...sameRuntime, existingPair: { a: bootstrapExisting } });
  assert(bootstrapReadoption.a !== undefined, 'expected an unbound bootstrap record not to trip the swap guard');

  const crossRuntime = evaluateAdoption(evidence);
  assert(crossRuntime.a !== undefined, 'expected cross-runtime adoption to remain marker-gated and unchanged');
}
