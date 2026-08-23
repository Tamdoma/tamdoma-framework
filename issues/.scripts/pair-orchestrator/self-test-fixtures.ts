#!/usr/bin/env bun

import type { IssuePhase, IssuesOrchestrator, RunStatusRecords } from '../lifecycle';
import { RUN_STATUS_PROTOCOL, RUN_STATUS_PROTOCOL_V3 } from '../lifecycle';
import type { AdoptionEvidence } from './adoption-lock-policy';
import { REQUIRED_SKILLS } from './adoption-lock-policy';
import type { CommandRequest } from './command-boundaries';
import { asObject, parseJson, required } from './command-boundaries';
import type { DedicatedMergerOwnershipResult } from './connector-contract';
import type { ConfiguredPromptKey } from './diagnostics-boundaries';
import type {
  BlockResolutionAction,
  BlockResumeStep,
  BlockSourceStep,
  DriverRunStatusToken,
  JsonObject,
  Slot
} from './driver-model';
import { parseBlockedLedger } from './lifecycle-boundary-codec';
import type {
  BlockEvent,
  BlockOpenedEvent,
  BlockResolvedEvent,
  BlockRoute,
  TargetRef,
  VersionedParsedRunStatus
} from './lifecycle-boundary-model';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { footprintDerivable } from './pair-iteration-footprint';
import { SLOT_AWARE_SKILLS } from './prompt-templates';
import type { ArtifactSources } from './reducer-model';
import { ACTION_SPECS, parseArtifactState } from './reducer-model';
import { requiredSemanticKeys } from './reducer-policy';
import { parseClaudeTranscript, parsePiTranscript } from './transcript-policy';

export function snapshotFixture(): JsonObject {
  return {
    id: 'fixture-snapshot',
    result: {
      type: 'session_snapshot',
      snapshot: {
        agents: [
          {
            agent: 'claude',
            agent_session: { value: 'claude-session' },
            agent_status: 'idle',
            cwd: 'D:\\repo\\',
            pane_id: 'pane-a',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            revision: 41,
            state_change_seq: 51
          },
          {
            agent: 'pi',
            agent_session: { value: 'pi-session' },
            agent_status: 'done',
            cwd: 'D:\\repo',
            pane_id: 'pane-b',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            revision: 42,
            state_change_seq: 52
          }
        ],
        tabs: [{ tab_id: 'tab-1', workspace_id: 'workspace-1', label: 'sample' }],
        layouts: [
          {
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            panes: [
              { pane_id: 'pane-a', rect: { x: 18, y: 1, width: 65, height: 38 } },
              { pane_id: 'pane-b', rect: { x: 83, y: 1, width: 64, height: 38 } }
            ]
          }
        ],
        panes: [{ pane_id: 'pane-a' }, { pane_id: 'pane-b' }],
        protocol: 17,
        version: '0.7.5-preview.2026-07-21-0f10e1453a7f'
      }
    }
  };
}

export function healthyMergerFixture(
  kind: Extract<DedicatedMergerOwnershipResult, { merger: object }>['kind'] = 'healthy'
): DedicatedMergerOwnershipResult {
  return {
    kind,
    merger: {
      runtime: 'claude',
      sessionId: 'fixture-merger',
      paneId: 'fixture-merger-pane',
      tabId: 'fixture-merger-tab',
      workspaceId: 'workspace-1',
      cwd: 'D:\\repo',
      status: 'idle'
    }
  };
}

export function fixtureSnapshotRecord(fixture: JsonObject): JsonObject {
  const result = asObject(required(fixture, 'result', 'fixture'), 'fixture.result');
  return asObject(required(result, 'snapshot', 'fixture.result'), 'fixture.result.snapshot');
}

export function cloneFixture(): JsonObject {
  return asObject(parseJson(JSON.stringify(snapshotFixture()), 'snapshot fixture'), 'snapshot fixture');
}

export function baseArtifactSources(): ArtifactSources {
  return {
    planningA: 'planning a fingerprint fixture\n',
    planningB: 'planning b fingerprint fixture\n',
    planningPlan: 'planning plan fingerprint fixture\n',
    planningAlignment: '',
    implementationA: 'implementation a fingerprint fixture\n',
    implementationB: 'implementation b fingerprint fixture\n',
    implementationPlan: 'implementation plan fingerprint fixture\n'
  };
}

export function completeArtifactSources(): ArtifactSources {
  return {
    planningA: 'planning a complete fingerprint fixture\n',
    planningB: 'planning b complete fingerprint fixture\n',
    planningPlan: 'planning plan complete fingerprint fixture\n',
    planningAlignment: '',
    implementationA: 'implementation a complete fingerprint fixture\n',
    implementationB: 'implementation b complete fingerprint fixture\n',
    implementationPlan: 'implementation plan complete fingerprint fixture\n'
  };
}

export function runFootprintDerivableSelfTests(): void {
  const artifactsFor = (records: RunStatusRecords) =>
    parseArtifactState(completeArtifactSources(), statusFixture('implementation.execute', undefined, records));
  const expect = (condition: boolean, message: string): void => {
    if (!condition) throw new Error(message);
  };
  expect(
    footprintDerivable(
      artifactsFor({
        'unified.position.a': 'complete',
        'unified.position.b': 'complete',
        'unified.rebuttal.a': 'complete',
        'unified.rebuttal.b': 'complete',
        'unified.escalation.classify': 'not-required',
        'unified.synthesize': 'complete'
      })
    ),
    'expected a unified-lane record set to make the footprint derivable'
  );
  expect(
    footprintDerivable(artifactsFor({ 'implementation.synthesize': 'complete' })),
    'expected a split-lane implementation synthesis to keep the footprint derivable'
  );
  expect(
    !footprintDerivable(artifactsFor({ 'planning.position.a': 'complete', 'planning.position.b': 'complete' })),
    'expected an unsynthesized issue to hold no derivable footprint'
  );
}

export function paraphraseArtifactSources(): ArtifactSources {
  return {
    planningA: '# Totally Different Heading\n\nparaphrased planning a\n',
    planningB: '## Renamed Planning Slot\n\nparaphrased planning b\n',
    planningPlan: '### Paraphrased Planning Decisions\n\nparaphrased plan\n',
    planningAlignment: '',
    implementationA: '## Audit Renamed\n\nparaphrased implementation a\n',
    implementationB: '# Implementer Notes\n\nparaphrased implementation b\n',
    implementationPlan: '## Everything Renamed\n\nparaphrased implementation plan\n'
  };
}

// The two positions the walk-through's alignments are alignments OF. They are real slot files: the
// decision-table codec parses them, and every fork id the alignment rows name is a row of the table
// belonging to the slot that row names — asserted in the walk-through, so the fixtures cannot drift
// into describing tables that do not exist.
function positionSource(claim: string, rows: readonly string[]): string {
  return [
    '# Position',
    '',
    `### C1 — ${claim}`,
    'Read live before writing.',
    '',
    '## Decision Table',
    '',
    '| Fork | Decision | Choice | Why | Risk | Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows,
    ''
  ].join('\n');
}

export const AGREEING_POSITION_A = positionSource('the codec has one caller', [
  '| F1 | Where the gate lives | In the reducer | The driver never sees the artifact | Reducer grows | C1 |'
]);

export const AGREEING_POSITION_B = positionSource('the reducer owns every refusal', [
  '| F1 | Which layer refuses | In the reducer | The driver never sees the artifact | Reducer grows | C1 |'
]);

export const CONTESTED_POSITION_A = positionSource('the gate belongs to the reducer', [
  '| F1 | Where the gate lives | In the reducer | The driver never sees the artifact | Reducer grows | C1 |'
]);

export const CONTESTED_POSITION_B = positionSource('the driver already reads the status', [
  '| F1 | Where the gate lives | In the driver | The driver already reads the status | Two readers | C1 |',
  '| F2 | Whether the pane clears | Always | A matcher pane holds nothing worth keeping | Cold start | C1 |'
]);

// An alignment artifact whose every row matched: the one positive record that buys the rebuttal
// skip. The contested fixture leaves its unmatched row unanswered, which is what blocks a synthesis.
export const AGREEING_ALIGNMENT_SOURCE = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F1',
  '    b: F1',
  'escalation:',
  '  verdict: none',
  '  reason: "Both tables decide the same thing for the same reason."',
  ''
].join('\n');

export const UNANSWERED_ALIGNMENT_SOURCE = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: conflict',
  '    a: F1',
  '    b: F1',
  '  - id: A2',
  '    verdict: unmatched',
  '    slot: b',
  '    fork: F2',
  'escalation:',
  '  verdict: none',
  '  reason: "One conflict inside one module cluster."',
  ''
].join('\n');

// The census a round-2 gate can answer from: one agreed row and one unmatched row the peer already
// responded to, so nothing is left for a reader to weigh. Sources match the contested position pair.
export const ALIGNMENT_ROUND_SETTLED_SOURCE = [
  'protocol: alignment/v1',
  'rows:',
  '  - id: A1',
  '    verdict: agree',
  '    a: F1',
  '    b: F1',
  '  - id: A2',
  '    verdict: unmatched',
  '    slot: b',
  '    fork: F2',
  '    response: adopt',
  'escalation:',
  '  verdict: none',
  '  reason: "One unmatched row, answered in round 1."',
  ''
].join('\n');

export function alignedArtifactSources(alignment: string, positionA: string, positionB: string): ArtifactSources {
  return { ...baseArtifactSources(), planningA: positionA, planningB: positionB, planningAlignment: alignment };
}

export function completeRecords(): RunStatusRecords {
  return {
    'planning.position.a': 'complete',
    'planning.position.b': 'complete',
    'planning.align': 'contested',
    'planning.rebuttal.round1.a': 'complete',
    'planning.rebuttal.round1.b': 'complete',
    'planning.rebuttal.round2.classify': 'required',
    'planning.rebuttal.round2.a': 'complete',
    'planning.rebuttal.round2.b': 'complete',
    'planning.synthesize': 'complete',
    'implementation.position.a': 'complete',
    'implementation.position.b': 'complete',
    'implementation.rebuttal.round1.a': 'complete',
    'implementation.rebuttal.round1.b': 'complete',
    'implementation.rebuttal.round2.classify': 'required',
    'implementation.rebuttal.round2.a': 'complete',
    'implementation.rebuttal.round2.b': 'complete',
    'implementation.synthesize': 'complete',
    'fidelity.audit': 'faithful',
    'fidelity.repair': 'complete',
    'implementation.execute': 'complete',
    'repair.execute': 'complete'
  };
}

export function statusFixture(
  nextStep: DriverRunStatusToken,
  verdicts?: VersionedParsedRunStatus['merge_verdicts'],
  records: RunStatusRecords = {}
): VersionedParsedRunStatus {
  return {
    kind: 'versioned-v2',
    protocol: RUN_STATUS_PROTOCOL,
    next_step: nextStep,
    records,
    ...(verdicts === undefined ? {} : { merge_verdicts: verdicts })
  };
}

export function openedBlockFixture(
  blockId: string,
  route: BlockRoute,
  sourceStep: BlockSourceStep = 'check.review',
  slot: Slot = 'a'
): BlockOpenedEvent {
  return {
    event: 'opened',
    block_id: blockId,
    source_step: sourceStep,
    slot,
    recorded_at: '2026-07-30T00:00:00Z',
    blocking_clause: 'blocked clause',
    evidence: 'blocked evidence',
    route
  };
}

export function resolvedBlockFixture(
  blockId: string,
  resumeStep: BlockResumeStep = 'check.review',
  resolutionAction: BlockResolutionAction = 'resume-source',
  slot: Slot = 'a'
): BlockResolvedEvent {
  return {
    event: 'resolved',
    block_id: blockId,
    slot,
    recorded_at: '2026-07-30T00:01:00Z',
    resolution_action: resolutionAction,
    resume_step: resumeStep
  };
}

export function statusFixtureV3(
  nextStep: DriverRunStatusToken,
  events: readonly BlockEvent[],
  verdicts?: VersionedParsedRunStatus['merge_verdicts'],
  records: RunStatusRecords = {}
): VersionedParsedRunStatus {
  return {
    kind: 'versioned-v3',
    protocol: RUN_STATUS_PROTOCOL_V3,
    next_step: nextStep,
    records,
    blocked: parseBlockedLedger(
      parseJson(JSON.stringify({ events }), 'status.records.blocked'),
      'status.records.blocked'
    ),
    ...(verdicts === undefined ? {} : { merge_verdicts: verdicts })
  };
}

export function templateConfig(): IssuesOrchestrator {
  const prompts = Object.fromEntries(
    requiredSemanticKeys().map((key): readonly [ConfiguredPromptKey, string] => [
      key,
      SLOT_AWARE_SKILLS.includes(ACTION_SPECS[key].skill)
        ? '{skill} {phase_folder} slot {slot} target {target_path}'
        : '{skill} {phase_folder} target {target_path}'
    ])
  );
  return {
    enabled: true,
    issue_master_context_threshold: 150_000,
    rebuttal_rounds: 'auto',
    gates: { implementation_synth: 'auto', merge: 'operator-release' },
    prompts,
    grammar: {
      claude: { invocation: '/{skill}', clear_command: '/clear' },
      pi: { invocation: '/{skill}', clear_command: '/clear' }
    },
    model_roles: {
      claude: {
        judge: { model: 'claude-opus-4-1', effort: 'high' },
        consultant: { model: 'claude-opus-4-1', effort: 'medium' },
        implementer: { model: 'claude-opus-4-1', effort: 'low' }
      },
      pi: {
        judge: { model: 'gpt-5.6-sol', effort: 'high' },
        consultant: { model: 'gpt-5.6-sol', effort: 'medium' },
        implementer: { model: 'gpt-5.6-sol', effort: 'low' }
      }
    },
    checkpoint_context_threshold: { claude: 120_000 },
    context_ceiling: { claude: 150_000, pi: 150_000 },
    c_fix_loop_cap: 3
  };
}

export function targetFixture(phase: IssuePhase = 'P-draft'): TargetRef {
  return { target: 'series', series: 'series', leaf: 'sample', phase, stateFilePath: 'issues/open/series/state.yaml' };
}

// `targetFixture()`'s issue root in the tri-form fixture repository: leaf `sample` is the
// marker-form artifact `01-sample/01s-sample.md`, so its root is the directory the marker sits in.
export function targetRootFixture(): string {
  return 'issues/open/series/01-sample';
}

export function transcriptFixtures(): { claude: string; pi: string } {
  return {
    claude: [
      JSON.stringify({
        type: 'assistant',
        sessionId: 'claude-session',
        message: {
          model: 'claude-opus-4-1',
          usage: { input_tokens: 10_000, cache_creation_input_tokens: 20_000, cache_read_input_tokens: 150_000 }
        }
      }),
      JSON.stringify({
        type: 'assistant',
        sessionId: 'claude-session',
        message: {
          model: 'claude-opus-4-1',
          usage: { input_tokens: 12_000, cache_creation_input_tokens: 18_000, cache_read_input_tokens: 175_000 }
        }
      })
    ].join('\n'),
    pi: [
      JSON.stringify({ type: 'session', id: 'pi-session' }),
      JSON.stringify({
        type: 'message',
        message: { role: 'assistant', model: 'gpt-5.6-sol', usage: { totalTokens: 199_000 } }
      })
    ].join('\n')
  };
}

export function adoptionEvidence(pair: DiscoveredPair): AdoptionEvidence {
  const transcripts = transcriptFixtures();
  return {
    pair,
    grammarRuntimes: new Set(['claude', 'pi']),
    installedSkills: {
      a: new Set(REQUIRED_SKILLS.a),
      b: new Set(REQUIRED_SKILLS.b)
    },
    slotMarkers: { a: 'a', b: 'b' },
    slotGrammarOffenders: [],
    statusState: 'present',
    transcriptUsage: {
      a: { kind: 'usage', usage: parseClaudeTranscript(transcripts.claude, 'claude-session', 'claude.jsonl') },
      b: { kind: 'usage', usage: parsePiTranscript(transcripts.pi, 'pi-session', 'pi.jsonl') }
    },
    existingPair: {}
  };
}

export function emptyComposerFixture(): string {
  const divider = '─'.repeat(20);
  return `${divider}\n❯\n${divider}\n`;
}

export function requestMatches(request: CommandRequest, command: string, args: readonly string[]): boolean {
  return request.command === command && args.every((arg) => request.args.includes(arg));
}

export function testPane(runtime: 'claude' | 'pi'): PairPane {
  return {
    slot: runtime === 'claude' ? 'a' : 'b',
    runtime,
    sessionId: `${runtime}-session`,
    status: 'idle',
    paneId: `${runtime}-pane`,
    tabId: 'tab',
    workspaceId: 'workspace',
    cwd: '/repo',
    rect: { x: 0, y: 0, width: 100, height: 100 }
  };
}
