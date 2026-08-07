#!/usr/bin/env bun

import type { RunStatusSlot } from '../lifecycle-model';
import { RUN_STATUS_STATUS_ONLY_TOKENS, RUN_STATUS_TOKENS } from '../lifecycle-model';
import type {
  NonCurrentRunStatusRead,
  RunStatus,
  RunStatusLegacyRead,
  RunStatusMalformedRead,
  RunStatusRead,
  RunStatusUnsupportedFutureRead,
  WorkflowRunStatusRecordKey
} from '../run-status-model';
import { RUN_STATUS_ALLOWED_SENTENCES, RUN_STATUS_SENTENCES } from '../run-status-model';
import { RUN_STATUS_WORKFLOW_RECORD_KEYS, legalRunStatusSuccessors } from '../run-status-protocol';
import {
  formatYaml,
  parseIssueState,
  parseIssuesConfig,
  parseSeriesRows,
  parseSeriesState
} from '../config-state-codec';
import {
  assert,
  assertSeriesLeafRetirementAllowed,
  isSeriesContainerRetirementEligible
} from '../repository-discovery';
import { runStatusTerminalSentence } from '../run-status-store';
import { runStatusToYamlMap } from '../merge-status-reconciliation';
import { workflowRunStatusRecordOwner } from '../run-status-transitions';
import {
  assertThrows,
  runConfigRoundTripSelfTests,
  runConfigValidationSelfTests,
  runIssueParsingCoreSelfTests,
  writeFixtureFile
} from '../self-test-support';

export function runWorkflowRecordOwnerSelfTests(): void {
  const expectedOwners: Record<WorkflowRunStatusRecordKey, RunStatusSlot> = {
    'planning.position.a': 'a',
    'planning.position.b': 'b',
    'planning.rebuttal.round1.a': 'a',
    'planning.rebuttal.round1.b': 'b',
    'planning.rebuttal.round2.classify': 'a',
    'planning.rebuttal.round2.a': 'a',
    'planning.rebuttal.round2.b': 'b',
    'planning.synthesize': 'a',
    'implementation.position.a': 'a',
    'implementation.position.b': 'b',
    'implementation.rebuttal.round1.a': 'a',
    'implementation.rebuttal.round1.b': 'b',
    'implementation.rebuttal.round2.classify': 'b',
    'implementation.rebuttal.round2.a': 'a',
    'implementation.rebuttal.round2.b': 'b',
    'implementation.synthesize': 'b',
    'fidelity.audit': 'a',
    'fidelity.repair': 'b',
    'implementation.execute': 'b',
    'repair.execute': 'b'
  };
  assert(
    Object.keys(expectedOwners).length === RUN_STATUS_WORKFLOW_RECORD_KEYS.length,
    'expected owner fixture to enumerate every workflow record key'
  );
  for (const recordKey of RUN_STATUS_WORKFLOW_RECORD_KEYS) {
    const owner = workflowRunStatusRecordOwner(recordKey);
    assert(
      owner.kind === 'slot' && owner.slot === expectedOwners[recordKey],
      `expected ${recordKey} ownership to be ${expectedOwners[recordKey]}`
    );
  }
}

export function runGroundingAndBroadcastParsingSelfTests(): void {
  runGroundingParsingSelfTests();
  runGroundingValidationSelfTests();
  runBroadcastParsingSelfTests();
}

function runGroundingParsingSelfTests(): void {
  const docsOnlyConfig = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  docs:\n    - .claude/docs/llm-context.md\n',
    'docs-only-config.yaml'
  );
  assert(
    docsOnlyConfig.grounding !== 'none' && docsOnlyConfig.grounding.docs?.join('|') === '.claude/docs/llm-context.md',
    'expected grounding docs-only config to parse'
  );
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  surfaces:\n    - issues/.scripts/lifecycle.ts\n',
      'surfaces-config.yaml'
    ).grounding !== 'none',
    'expected grounding surfaces-only config to parse'
  );
  const indexedScopesConfig = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  index: docs/reference-index.md\n  indexed_scopes:\n    - docs/\n    - scripts/\n',
    'indexed-scopes-config.yaml'
  );
  assert(
    indexedScopesConfig.grounding !== 'none' &&
      indexedScopesConfig.grounding.indexed_scopes?.join('|') === 'docs/|scripts/',
    'expected grounding indexed_scopes config to parse'
  );
}

function runGroundingValidationSelfTests(): void {
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  indexed_scopes:\n    - docs/\n',
        'indexed-scopes-without-index-config.yaml'
      ),
    'indexed-scopes-without-index-config.yaml.grounding.indexed_scopes'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  index: docs/reference-index.md\n  indexed_scopes: []\n',
        'empty-indexed-scopes-config.yaml'
      ),
    'empty-indexed-scopes-config.yaml.grounding.indexed_scopes'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding:\n  surfaces: []\n',
        'empty-surfaces-config.yaml'
      ),
    'empty-surfaces-config.yaml.grounding.surfaces'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: {}\n',
        'empty-grounding-config.yaml'
      ),
    'empty-grounding-config.yaml.grounding'
  );
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'none-config.yaml'
    ).grounding === 'none',
    'expected grounding none to parse'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\n',
        'missing-config.yaml'
      ),
    'missing-config.yaml.grounding'
  );
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'no-broadcast-config.yaml'
    ).broadcast === undefined,
    'expected absent broadcast to parse as undefined'
  );
  assert(
    parseIssuesConfig(
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'no-orchestrator-config.yaml'
    ).orchestrator === undefined,
    'expected absent orchestrator config to parse as undefined'
  );
}

function runBroadcastParsingSelfTests(): void {
  const multiWebhookConfig = parseIssuesConfig(
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\nbroadcast:\n  discord:\n    webhook_env:\n      - DISCORD_WEBHOOK_URL_1\n      - DISCORD_WEBHOOK_URL_2\n',
    'multi-webhook-config.yaml'
  );
  assert(
    multiWebhookConfig.broadcast?.discord.webhook_env.join('|') === 'DISCORD_WEBHOOK_URL_1|DISCORD_WEBHOOK_URL_2',
    'expected multi-webhook broadcast config to parse in order'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\nbroadcast: {}\n',
        'missing-discord-config.yaml'
      ),
    'missing-discord-config.yaml.broadcast.discord'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\nbroadcast:\n  discord:\n    webhook_env: []\n',
        'empty-webhook-env-config.yaml'
      ),
    'empty-webhook-env-config.yaml.broadcast.discord.webhook_env'
  );
  assertThrows(
    () =>
      parseIssuesConfig(
        'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\nbroadcast:\n  discord:\n    webhook_env: DISCORD_WEBHOOK_URL\n',
        'scalar-webhook-env-config.yaml'
      ),
    'scalar-webhook-env-config.yaml.broadcast.discord.webhook_env'
  );
}

export function runParsingSelfTests(): void {
  runIssueParsingCoreSelfTests();
  runConfigRoundTripSelfTests();
  runConfigValidationSelfTests();
  runWorkflowRecordOwnerSelfTests();
  runGroundingAndBroadcastParsingSelfTests();
}

export function runStateSelfTests(): void {
  runIssueStateParsingSelfTests();
  runSeriesStateParsingSelfTests();
  runSeriesRowValidationSelfTests();
}

function runIssueStateParsingSelfTests(): void {
  const issueState = parseIssueState(
    'slug: sample\nphase: I-ready\ncreated: "2026-05-31T08:17:17+02:00"\n',
    'fixture-state.yaml'
  );
  assert(
    issueState.slug === 'sample' && issueState.phase === 'I-ready' && issueState.seed_path === undefined,
    'expected issue state round-trip'
  );
  const seededIssueState = parseIssueState(
    'slug: sample\nphase: I-ready\ncreated: "2026-05-31T08:17:17+02:00"\nseed_path: issues/open/sample.md\n',
    'seeded-fixture-state.yaml'
  );
  assert(seededIssueState.seed_path === 'issues/open/sample.md', 'expected issue seed path round-trip');
  const recordedIssueState = parseIssueState(
    `slug: sample\nphase: D-merge\ncreated: "2026-05-31T08:17:17+02:00"\nmerge_candidate:\n  status: recorded\n  commit: ${'A'.repeat(40)}\n`,
    'recorded-fixture-state.yaml'
  );
  assert(
    recordedIssueState.merge_candidate?.status === 'recorded' &&
      recordedIssueState.merge_candidate.commit === 'a'.repeat(40),
    'expected recorded merge candidate evidence to parse and normalize'
  );
  const unverifiableIssueState = parseIssueState(
    'slug: sample\nphase: D-merge\ncreated: "2026-05-31T08:17:17+02:00"\nmerge_candidate:\n  status: unverifiable\n  reason: branch-ref-missing\n',
    'unverifiable-fixture-state.yaml'
  );
  assert(
    unverifiableIssueState.merge_candidate?.status === 'unverifiable' &&
      unverifiableIssueState.merge_candidate.reason === 'branch-ref-missing',
    'expected unverifiable merge candidate evidence to parse'
  );
  assertThrows(
    () =>
      parseIssueState(
        'slug: sample\nphase: D-merge\ncreated: "2026-05-31T08:17:17+02:00"\nmerge_candidate:\n  status: recorded\n  commit: abc\n',
        'bad-commit-state.yaml'
      ),
    'full 40-hex commit ID'
  );
  assertThrows(
    () =>
      parseIssueState(
        'slug: sample\nphase: D-merge\ncreated: "2026-05-31T08:17:17+02:00"\nmerge_candidate:\n  status: unverifiable\n  reason: unknown\n',
        'bad-reason-state.yaml'
      ),
    'Expected bad-reason-state.yaml.merge_candidate.reason'
  );
}

function runSeriesStateParsingSelfTests(): void {
  const seriesState = parseSeriesState(
    'series: sample-series\ncreated: "2026-05-31T08:17:17+02:00"\nleaves:\n  sample: { phase: P-draft, created: "2026-05-31T08:17:17+02:00" }\n',
    'fixture-series.yaml'
  );
  assert(
    seriesState.series === 'sample-series' &&
      seriesState.leaves.sample.phase === 'P-draft' &&
      seriesState.seed_path === undefined,
    'expected series state round-trip'
  );
  const seededSeriesState = parseSeriesState(
    'series: sample-series\ncreated: "2026-05-31T08:17:17+02:00"\nseed_path: issues/open/sample-series.md\nleaves:\n  sample: { phase: P-draft, created: "2026-05-31T08:17:17+02:00" }\n',
    'seeded-fixture-series.yaml'
  );
  assert(seededSeriesState.seed_path === 'issues/open/sample-series.md', 'expected series seed path round-trip');
  const recordedSeriesState = parseSeriesState(
    `series: sample-series\ncreated: "2026-05-31T08:17:17+02:00"\nleaves:\n  sample:\n    phase: D-merge\n    created: "2026-05-31T08:17:17+02:00"\n    merge_candidate:\n      status: recorded\n      commit: ${'b'.repeat(40)}\n`,
    'recorded-series.yaml'
  );
  assert(
    recordedSeriesState.leaves.sample.merge_candidate?.status === 'recorded' &&
      recordedSeriesState.leaves.sample.merge_candidate.commit === 'b'.repeat(40),
    'expected series leaf merge candidate evidence to parse'
  );
  const terminalSeriesState = parseSeriesState(
    'series: terminal-series\ncreated: "2026-05-31T08:17:17+02:00"\nleaves:\n  sample: { phase: D-merge, created: "2026-05-31T08:17:17+02:00" }\n  folder: { phase: D-merge, created: "2026-05-31T08:17:17+02:00" }\n',
    'terminal-fixture-series.yaml'
  );
  assert(
    isSeriesContainerRetirementEligible(terminalSeriesState),
    'expected all-terminal series to be retirement eligible'
  );
  assert(!isSeriesContainerRetirementEligible(seriesState), 'expected mixed series to be retirement ineligible');
  assertSeriesLeafRetirementAllowed(terminalSeriesState, 'sample');
  assertThrows(() => assertSeriesLeafRetirementAllowed(seriesState, 'sample'), 'Series leaf retirement blocked');
}

function runSeriesRowValidationSelfTests(): void {
  assertThrows(
    () =>
      parseSeriesRows(
        '| Order | Mode | State | Leaf | File |\n|---|---|---|---|---|\n| 01 | s | P-draft | sample | `P-draft-01s-sample.md` |\n',
        'stateful-series.md'
      ),
    're-materialize state-free'
  );
  assertThrows(
    () =>
      parseSeriesRows(
        '| Order | State | Leaf | File |\n|---|---|---|---|\n| 01 | P-draft | sample | `P-draft-01s-sample.md` |\n',
        'stateful-series.md'
      ),
    're-materialize state-free'
  );
}

export function runRunStatusSentenceSelfTests(): void {
  assert(
    Object.keys(RUN_STATUS_SENTENCES).sort().join('|') === [...RUN_STATUS_TOKENS].sort().join('|'),
    'expected every run-status token to have one sentence mapping'
  );
  assert(
    Object.values(RUN_STATUS_SENTENCES).every((sentence) =>
      (RUN_STATUS_ALLOWED_SENTENCES as readonly string[]).includes(sentence)
    ),
    'expected every run-status sentence to reuse an existing exact skill sentence'
  );
  assert(
    Object.values(RUN_STATUS_SENTENCES).every((sentence) => sentence.startsWith('Next step: ')),
    'expected every run-status sentence to use terminal Next step syntax'
  );
  assert(
    new Set(Object.values(legalRunStatusSuccessors).flat()).size === RUN_STATUS_TOKENS.length,
    'expected every run-status token to be legal in at least one macro phase'
  );
  assert(
    RUN_STATUS_WORKFLOW_RECORD_KEYS.every((key) => (RUN_STATUS_TOKENS as readonly string[]).includes(key)),
    'expected every workflow run-status record key to also be a run-status token'
  );
  assert(
    !(RUN_STATUS_TOKENS as readonly string[]).includes('merge.landed'),
    'expected merge.landed to stay a record-only fact'
  );
  assert(
    (RUN_STATUS_STATUS_ONLY_TOKENS as readonly string[]).every((token) =>
      (RUN_STATUS_TOKENS as readonly string[]).includes(token)
    ),
    'expected every status-only token to also be a run-status token'
  );
  assert(
    legalRunStatusSuccessors['I-draft'].includes('implementation.approve'),
    'expected I-draft to allow implementation approval'
  );
  assert(
    legalRunStatusSuccessors['I-synth'].includes('implementation.approve'),
    'expected I-synth to allow implementation approval'
  );
  assert(
    runStatusTerminalSentence('implementation.approve') ===
      'Next step: Approve the implementation synthesis to make the issue execution-ready.',
    'expected implementation approval to reuse the exact implementation approval sentence'
  );
}

export function writeRunStatusFixture(root: string, repoPath: string, status: RunStatus): void {
  writeFixtureFile(root, repoPath, formatYaml(runStatusToYamlMap(status)));
}

export function asNonCurrentRunStatusRead(status: RunStatusRead, verdict: 'legacy'): RunStatusLegacyRead;
export function asNonCurrentRunStatusRead(
  status: RunStatusRead,
  verdict: 'unsupported-future'
): RunStatusUnsupportedFutureRead;
export function asNonCurrentRunStatusRead(status: RunStatusRead, verdict: 'malformed'): RunStatusMalformedRead;
export function asNonCurrentRunStatusRead(
  status: RunStatusRead,
  verdict: NonCurrentRunStatusRead['verdict']
): NonCurrentRunStatusRead {
  if ('statusState' in status) throw new Error(`Expected non-current run status for ${status.slug}`);
  if (status.verdict !== verdict) throw new Error(`Expected ${status.slug} to be ${verdict}, got ${status.verdict}`);
  return status;
}
