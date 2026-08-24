#!/usr/bin/env bun

import type { IssuePhase, IssuesConfig, RunStatusToken } from '../lifecycle-model';
import type {
  RunStatusMergeVerdicts,
  RunStatusRecordKey,
  RunStatusRecordValue,
  WorkflowRunStatusRecordKey
} from '../run-status-model';
import {
  IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS,
  IMPLEMENTATION_AFTER_POSITION_KEYS,
  IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS,
  IMPLEMENTATION_AFTER_ROUND_ONE_KEYS,
  IMPLEMENTATION_AFTER_ROUND_TWO_KEYS,
  RUN_STATUS_RECORD_INVALIDATION_RULES
} from '../run-status-protocol';
import { createVersionedRunStatus } from '../run-status-store';
import { copyRunStatusRecords } from '../run-status-boundaries';
import { asPresentRunStatusRead, mergeRunStatusRecord } from '../merge-status-reconciliation';
import { withoutRunStatusRecordKeys, writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import type { FixtureRepo } from '../self-test-support';
import { writeFixtureFile } from '../self-test-support';
import { assert } from '../repository-discovery';
import {
  RUN_STATUS_FULL_RECORDS_FIXTURE,
  assertVersionedStatus,
  writeRunStatusFixture
} from '../run-status-self-test-support';

type RunStatusInvalidationCase = {
  slug: string;
  phase: IssuePhase;
  currentNextStep: RunStatusToken;
  action:
    | {
        [Key in WorkflowRunStatusRecordKey]: {
          kind: 'record';
          recordKey: Key;
          recordValue: RunStatusRecordValue<Key>;
          nextStep: RunStatusToken;
        };
      }[WorkflowRunStatusRecordKey]
    | { kind: 'status-write'; nextStep: RunStatusToken };
  clearedKeys: readonly RunStatusRecordKey[];
  clearMergeVerdicts: boolean;
  expectedNextStep: RunStatusToken;
};

const RUN_STATUS_INVALIDATION_CASES: RunStatusInvalidationCase[] = [
  {
    slug: 'planning-position',
    phase: 'P-draft',
    currentNextStep: 'planning.position.a',
    action: {
      kind: 'record',
      recordKey: 'planning.position.a',
      recordValue: 'complete',
      nextStep: 'planning.align'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.position.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.align'
  },
  // The matcher's own record clears the rounds and the synthesis it gates.
  {
    slug: 'planning-align',
    phase: 'P-draft',
    currentNextStep: 'planning.align',
    action: {
      kind: 'record',
      recordKey: 'planning.align',
      recordValue: 'contested',
      nextStep: 'planning.rebuttal.round1.a'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.align'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.rebuttal.round1.a'
  },
  {
    slug: 'planning-round1',
    phase: 'P-draft',
    currentNextStep: 'planning.rebuttal.round1.a',
    action: {
      kind: 'record',
      recordKey: 'planning.rebuttal.round1.a',
      recordValue: 'complete',
      nextStep: 'planning.rebuttal.round2.classify'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.rebuttal.round1.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.rebuttal.round2.classify'
  },
  {
    slug: 'planning-classify',
    phase: 'P-draft',
    currentNextStep: 'planning.rebuttal.round2.classify',
    action: {
      kind: 'record',
      recordKey: 'planning.rebuttal.round2.classify',
      recordValue: 'not-required',
      nextStep: 'planning.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.rebuttal.round2.classify'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.synthesize'
  },
  {
    slug: 'planning-round2',
    phase: 'P-draft',
    currentNextStep: 'planning.rebuttal.round2.a',
    action: {
      kind: 'record',
      recordKey: 'planning.rebuttal.round2.a',
      recordValue: 'complete',
      nextStep: 'planning.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.rebuttal.round2.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.synthesize'
  },
  {
    slug: 'planning-synthesize',
    phase: 'P-draft',
    currentNextStep: 'planning.synthesize',
    action: {
      kind: 'record',
      recordKey: 'planning.synthesize',
      recordValue: 'complete',
      nextStep: 'planning.approve'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.synthesize'].clearedKeys,
    clearMergeVerdicts: true,
    expectedNextStep: 'planning.approve'
  },
  {
    slug: 'planning-amendment',
    phase: 'I-synth',
    currentNextStep: 'planning.synthesize',
    action: {
      kind: 'record',
      recordKey: 'planning.synthesize',
      recordValue: 'complete',
      nextStep: 'implementation.position.a'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.synthesize'].clearedKeys,
    clearMergeVerdicts: true,
    expectedNextStep: 'implementation.position.a'
  },
  {
    slug: 'planning-classify-post-drafts',
    phase: 'P-synth',
    currentNextStep: 'planning.rebuttal.round2.classify',
    action: {
      kind: 'record',
      recordKey: 'planning.rebuttal.round2.classify',
      recordValue: 'not-required',
      nextStep: 'planning.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.rebuttal.round2.classify'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'planning.synthesize'
  },
  {
    slug: 'planning-synthesize-post-drafts',
    phase: 'P-synth',
    currentNextStep: 'planning.synthesize',
    action: {
      kind: 'record',
      recordKey: 'planning.synthesize',
      recordValue: 'complete',
      nextStep: 'implementation.position.a'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['planning.synthesize'].clearedKeys,
    clearMergeVerdicts: true,
    expectedNextStep: 'implementation.position.a'
  },
  {
    slug: 'implementation-position',
    phase: 'I-draft',
    currentNextStep: 'implementation.position.a',
    action: {
      kind: 'record',
      recordKey: 'implementation.position.a',
      recordValue: 'complete',
      nextStep: 'implementation.rebuttal.round1.a'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['implementation.position.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.rebuttal.round1.a'
  },
  {
    slug: 'implementation-round1',
    phase: 'I-draft',
    currentNextStep: 'implementation.rebuttal.round1.a',
    action: {
      kind: 'record',
      recordKey: 'implementation.rebuttal.round1.a',
      recordValue: 'complete',
      nextStep: 'implementation.rebuttal.round2.classify'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['implementation.rebuttal.round1.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.rebuttal.round2.classify'
  },
  {
    slug: 'implementation-classify',
    phase: 'I-draft',
    currentNextStep: 'implementation.rebuttal.round2.classify',
    action: {
      kind: 'record',
      recordKey: 'implementation.rebuttal.round2.classify',
      recordValue: 'not-required',
      nextStep: 'implementation.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['implementation.rebuttal.round2.classify'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.synthesize'
  },
  {
    slug: 'implementation-round2',
    phase: 'I-draft',
    currentNextStep: 'implementation.rebuttal.round2.a',
    action: {
      kind: 'record',
      recordKey: 'implementation.rebuttal.round2.a',
      recordValue: 'complete',
      nextStep: 'implementation.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['implementation.rebuttal.round2.a'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.synthesize'
  },
  {
    slug: 'implementation-synthesize',
    phase: 'I-synth',
    currentNextStep: 'implementation.synthesize',
    action: {
      kind: 'record',
      recordKey: 'implementation.synthesize',
      recordValue: 'complete',
      nextStep: 'implementation.execute'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['implementation.synthesize'].clearedKeys,
    clearMergeVerdicts: true,
    expectedNextStep: 'implementation.execute'
  },
  {
    slug: 'fidelity-audit-drift',
    phase: 'I-synth',
    currentNextStep: 'fidelity.audit',
    action: { kind: 'record', recordKey: 'fidelity.audit', recordValue: 'drift', nextStep: 'fidelity.repair' },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['fidelity.audit'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'fidelity.repair'
  },
  {
    slug: 'fidelity-audit-faithful',
    phase: 'I-synth',
    currentNextStep: 'fidelity.audit',
    action: {
      kind: 'record',
      recordKey: 'fidelity.audit',
      recordValue: 'faithful',
      nextStep: 'implementation.execute'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['fidelity.audit'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.execute'
  },
  {
    slug: 'fidelity-repair',
    phase: 'I-synth',
    currentNextStep: 'fidelity.repair',
    action: {
      kind: 'record',
      recordKey: 'fidelity.repair',
      recordValue: 'complete',
      nextStep: 'implementation.synthesize'
    },
    clearedKeys: RUN_STATUS_RECORD_INVALIDATION_RULES['fidelity.repair'].clearedKeys,
    clearMergeVerdicts: false,
    expectedNextStep: 'implementation.synthesize'
  },
  {
    slug: 'repair-cycle',
    phase: 'C-ready',
    currentNextStep: 'check.review',
    action: { kind: 'status-write', nextStep: 'repair.execute' },
    clearedKeys: ['repair.execute'],
    clearMergeVerdicts: false,
    expectedNextStep: 'repair.execute'
  },
  {
    slug: 'check-after-implementation',
    phase: 'I-ready',
    currentNextStep: 'implementation.execute',
    action: {
      kind: 'record',
      recordKey: 'implementation.execute',
      recordValue: 'complete',
      nextStep: 'check.review'
    },
    clearedKeys: ['repair.execute'],
    clearMergeVerdicts: true,
    expectedNextStep: 'check.review'
  },
  {
    slug: 'check-after-repair',
    phase: 'C-ready',
    currentNextStep: 'repair.execute',
    action: { kind: 'record', recordKey: 'repair.execute', recordValue: 'complete', nextStep: 'check.review' },
    clearedKeys: ['implementation.execute'],
    clearMergeVerdicts: true,
    expectedNextStep: 'check.review'
  }
];

// The implementation invalidation rules are slices of one ordered key list, so inserting a key
// silently shifts every rule below it. Pin each cut point to the key it must start at.
function assertImplementationCutPoints(): void {
  const cutPoints: readonly (readonly [readonly WorkflowRunStatusRecordKey[], WorkflowRunStatusRecordKey])[] = [
    [IMPLEMENTATION_AFTER_POSITION_KEYS, 'implementation.rebuttal.round1.classify'],
    [IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS, 'implementation.rebuttal.round1.a'],
    [IMPLEMENTATION_AFTER_ROUND_ONE_KEYS, 'implementation.rebuttal.round2.classify'],
    [IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS, 'implementation.rebuttal.round2.a'],
    [IMPLEMENTATION_AFTER_ROUND_TWO_KEYS, 'implementation.synthesize']
  ];
  for (const [keys, expectedFirst] of cutPoints) {
    assert(keys[0] === expectedFirst, `expected the invalidation slice to start at ${expectedFirst}, got ${keys[0]}`);
  }
}

export function runRunStatusInvalidationSelfTests(fixture: FixtureRepo): void {
  assertImplementationCutPoints();
  const mergeVerdicts: RunStatusMergeVerdicts = { a: 'merge-ready', b: 'not-yet-merge-ready' };
  for (const testCase of RUN_STATUS_INVALIDATION_CASES) {
    writeFixtureFile(
      fixture.root,
      `issues/open/${testCase.slug}/state.yaml`,
      `slug: ${testCase.slug}\nphase: ${testCase.phase}\ncreated: '${fixture.created}'\n`
    );
    writeRunStatusFixture(
      fixture.root,
      `issues/open/${testCase.slug}/run-status.yaml`,
      createVersionedRunStatus(testCase.currentNextStep, RUN_STATUS_FULL_RECORDS_FIXTURE, mergeVerdicts)
    );
    const result =
      testCase.action.kind === 'record'
        ? asPresentRunStatusRead(
            writeRunStatusRecord({
              execRoot: fixture.root,
              locator: { target: 'issue', slug: testCase.slug },
              recordKey: testCase.action.recordKey,
              recordValue: testCase.action.recordValue,
              nextStep: testCase.action.nextStep
            })
          )
        : asPresentRunStatusRead(
            writeRunStatusNextStep({
              execRoot: fixture.root,
              locator: { target: 'issue', slug: testCase.slug },
              nextStep: testCase.action.nextStep
            })
          );
    const expectedRecords =
      testCase.action.kind === 'record'
        ? mergeRunStatusRecord(
            withoutRunStatusRecordKeys(copyRunStatusRecords(RUN_STATUS_FULL_RECORDS_FIXTURE), testCase.clearedKeys),
            testCase.action.recordKey,
            testCase.action.recordValue
          )
        : withoutRunStatusRecordKeys(copyRunStatusRecords(RUN_STATUS_FULL_RECORDS_FIXTURE), testCase.clearedKeys);
    assertVersionedStatus(
      result.status,
      testCase.expectedNextStep,
      expectedRecords,
      testCase.clearMergeVerdicts ? undefined : mergeVerdicts
    );
  }
}

export interface ConcurrentRunStatusCliCommand {
  args: string[];
  stage: string;
  expectExitCode: number;
}

export interface SeriesAdvanceToReadyRequest {
  root: string;
  config: IssuesConfig;
  series: string;
  leaf: string;
}

export function advanceSeriesLeafToReady(request: SeriesAdvanceToReadyRequest): void {
  transitionSeriesLeaf(request.root, request.config, request.series, request.leaf, 'P-synth');
  transitionSeriesLeaf(request.root, request.config, request.series, request.leaf, 'I-draft');
  transitionSeriesLeaf(request.root, request.config, request.series, request.leaf, 'I-synth');
  transitionSeriesLeaf(request.root, request.config, request.series, request.leaf, 'I-ready');
}

export { STATUS_RECORD_USAGE } from '../cli/cli-usage';
