import {
  emptyIssueMasterContainmentState,
  issueMasterContainmentState,
  parseIssueMasterContainmentState,
  writeIssueMasterContainmentState
} from './liveness-containment';
import type { JsonValue, TargetObservation } from './liveness-model';
import { BoundaryParseError, emptyTargetReconcileFacts } from './liveness-model';
import { assert, evaluateWatchdog, nextState, stableStringify, targetFingerprint } from './liveness-policy';
import { actionFixture, baseObservation } from './liveness-self-test-fixtures';

function target(targetKey: string, containment: TargetObservation['containment']): TargetObservation {
  const quietReason =
    containment === null
      ? null
      : containment.kind === 'run-status'
        ? `degraded:status-${containment.verdict}`
        : containment.kind === 'artifact-read'
          ? 'degraded:artifact-unreadable'
          : 'degraded:pair-file-unparseable';
  const value: TargetObservation = {
    actionObservations: [],
    authorizedActions: [],
    benchStateKeyFingerprint: null,
    containment,
    inputWaitKeys: [],
    phase: 'I-ready',
    quietReason,
    reconcile: emptyTargetReconcileFacts(),
    targetFingerprint: '',
    targetKey,
    targetPath: targetKey.slice('issue:'.length)
  };
  return { ...value, targetFingerprint: targetFingerprint(value) };
}

function assertBoundary(value: JsonValue, expected: string): void {
  try {
    parseIssueMasterContainmentState({ issue_master_containment: value });
  } catch (error) {
    assert(error instanceof BoundaryParseError && error.message.includes(expected), `expected ${expected}`);
    return;
  }
  throw new Error(`Expected containment boundary error containing ${JSON.stringify(expected)}`);
}

function assertDiagnosticTypeStrictness(): void {
  const cases: readonly { expected: string; record: JsonValue }[] = [
    {
      expected: 'diagnostic.path',
      record: {
        target_key: 'issue:artifact-path',
        target_path: 'artifact-path',
        kind: 'artifact-read',
        reason: 'degraded:artifact-unreadable',
        diagnostic: { path: 1, code: 'ENOENT', message: 'missing' }
      }
    },
    {
      expected: 'diagnostic.message',
      record: {
        target_key: 'issue:artifact-message',
        target_path: 'artifact-message',
        kind: 'artifact-read',
        reason: 'degraded:artifact-unreadable',
        diagnostic: { path: 'artifact.md', code: 'ENOENT', message: null }
      }
    },
    {
      expected: 'diagnostic.path',
      record: {
        target_key: 'issue:pair-path',
        target_path: 'pair-path',
        kind: 'pair-file-parse',
        reason: 'degraded:pair-file-unparseable',
        diagnostic: { path: 1, message: 'bad pair' }
      }
    },
    {
      expected: 'diagnostic.message',
      record: {
        target_key: 'issue:pair-message',
        target_path: 'pair-message',
        kind: 'pair-file-parse',
        reason: 'degraded:pair-file-unparseable',
        diagnostic: { path: 'pair.yaml', message: null }
      }
    }
  ];
  for (const testCase of cases) {
    assertBoundary({ protocol: 'issue-master-containment/v1', records: [testCase.record] }, testCase.expected);
  }
}

function observationWithContainment(containment: TargetObservation['containment']) {
  const observation = baseObservation([actionFixture()]);
  const broken = target('issue:broken', containment);
  const targets = [...observation.targets, broken].sort((left, right) => left.targetKey.localeCompare(right.targetKey));
  return {
    ...observation,
    targets,
    health:
      containment === null
        ? { kind: 'ok' as const, reasons: [] as const }
        : { kind: 'degraded' as const, reasons: [broken.quietReason ?? 'degraded:contained'] },
    currentObservationExtensions: writeIssueMasterContainmentState({}, issueMasterContainmentState(targets))
  };
}

function assertContainmentIdentity(): void {
  const malformed = observationWithContainment({
    kind: 'run-status',
    verdict: 'malformed',
    remedy: { action: 'repair' },
    diagnostic: { message: 'first' }
  });
  const repeated = observationWithContainment({
    kind: 'run-status',
    verdict: 'malformed',
    remedy: { action: 'repair' },
    diagnostic: { message: 'first' }
  });
  const changedDiagnostic = observationWithContainment({
    kind: 'run-status',
    verdict: 'malformed',
    remedy: { action: 'repair' },
    diagnostic: { message: 'second' }
  });
  const changedVerdict = observationWithContainment({
    kind: 'run-status',
    verdict: 'legacy',
    remedy: { action: 'migrate' },
    diagnostic: { message: 'second' }
  });
  const repaired = observationWithContainment(null);
  const fingerprints = [malformed, repeated, changedDiagnostic, changedVerdict, repaired].map(
    (observation) => observation.targets.find((entry) => entry.targetKey === 'issue:broken')?.targetFingerprint
  );
  assert(fingerprints[0] === fingerprints[1], 'expected stable containment evidence identity');
  assert(fingerprints[0] !== fingerprints[2], 'expected diagnostic changes to move identity');
  assert(fingerprints[2] !== fingerprints[3], 'expected verdict changes to move identity');
  assert(fingerprints[3] !== fingerprints[4], 'expected repair to move identity');
  const first = nextState(null, malformed);
  const second = nextState(first, changedDiagnostic);
  assert(second.changedSlugs.includes('broken'), 'expected containment change in changed slugs');
  assert(
    first.authorizedActionFingerprint === second.authorizedActionFingerprint,
    'expected containment to leave healthy action identity unchanged'
  );
  const wake = evaluateWatchdog(null, malformed, Date.parse(malformed.observedAt));
  assert(
    wake.kind === 'wake-pane' &&
      wake.nextState.health.kind === 'degraded' &&
      wake.nextState.authorizedActions.length === 1 &&
      malformed.targets.find((entry) => entry.targetKey === 'issue:broken')?.authorizedActions.length === 0,
    'expected a contained target to degrade health while its actionable sibling still wakes'
  );
  assert(
    parseIssueMasterContainmentState(repaired.currentObservationExtensions).records.length === 0 &&
      repaired.health.kind === 'ok',
    'expected repair to clear containment and restore ordinary health'
  );
}

function assertCodecStrictness(): void {
  assertDiagnosticTypeStrictness();
  assertBoundary({ protocol: 'wrong', records: [] }, 'expected issue-master-containment/v1');
  assertBoundary({ protocol: 'issue-master-containment/v1', records: [], extra: true }, 'unexpected key');
  assertBoundary({ protocol: 'issue-master-containment/v1' }, 'missing key(s): records');
  assertBoundary(
    {
      protocol: 'issue-master-containment/v1',
      records: [
        {
          target_key: 'issue:beta',
          target_path: 'beta',
          kind: 'artifact-read',
          reason: 'degraded:artifact-unreadable',
          diagnostic: { path: 'x', message: 'missing' }
        }
      ]
    },
    'missing key(s): code'
  );
  assertBoundary(
    {
      protocol: 'issue-master-containment/v1',
      records: [
        {
          target_key: 'issue:alpha',
          target_path: 'alpha',
          kind: 'run-status',
          reason: 'degraded:status-malformed',
          verdict: 'malformed',
          diagnostic: { message: 'broken' }
        }
      ]
    },
    'missing key(s): remedy'
  );
  assertBoundary(
    {
      protocol: 'issue-master-containment/v1',
      records: [
        {
          target_key: 'issue:zeta',
          target_path: 'zeta',
          kind: 'pair-file-parse',
          reason: 'degraded:pair-file-unparseable',
          diagnostic: { path: 'pair.yaml', message: 'bad pair', code: 'ENOENT' }
        }
      ]
    },
    'unexpected key(s): code'
  );
}

export function runLivenessContainmentSelfTests(): void {
  assertContainmentIdentity();
  const targets = [
    target('issue:zeta', { kind: 'pair-file-parse', path: 'issues/open/zeta/pair.yaml', message: 'bad pair' }),
    target('issue:alpha', {
      kind: 'run-status',
      verdict: 'malformed',
      remedy: { action: 'repair' },
      diagnostic: { field: 'protocol' }
    }),
    target('issue:beta', {
      kind: 'artifact-read',
      path: 'issues/open/beta/implementation/b.md',
      code: 'ENOENT',
      message: 'missing'
    })
  ];
  const state = issueMasterContainmentState(targets);
  assert(
    state.records.map((record) => record.target_key).join(',') === 'issue:alpha,issue:beta,issue:zeta',
    'expected sorted containment records'
  );
  const extensions = writeIssueMasterContainmentState({ foreign: { value: 'kept' } }, state);
  const parsed = parseIssueMasterContainmentState(extensions);
  assert(
    stableStringify(writeIssueMasterContainmentState({}, parsed).issue_master_containment) ===
      stableStringify(extensions.issue_master_containment),
    'expected containment round trip'
  );
  assert(extensions.foreign !== undefined, 'expected immutable extension overlay to preserve foreign namespace');
  assert(
    stableStringify(
      writeIssueMasterContainmentState({}, issueMasterContainmentState([...targets].reverse())).issue_master_containment
    ) === stableStringify(extensions.issue_master_containment),
    'expected target permutation to render identically'
  );
  assert(
    parseIssueMasterContainmentState(writeIssueMasterContainmentState({}, emptyIssueMasterContainmentState())).records
      .length === 0,
    'expected explicit empty containment records'
  );
  assert(!JSON.stringify(extensions).includes('timestamp'), 'expected containment records without timestamps');
  assertCodecStrictness();
}
