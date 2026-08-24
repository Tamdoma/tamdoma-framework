#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import { RUN_STATUS_PROTOCOL, RUN_STATUS_PROTOCOL_V3 } from '../lifecycle';
import type { CommandRequest, RefusalClass } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { ArtifactAction, LifecycleFailureClass } from './diagnostics-boundaries';
import { classifyLifecycleFailure } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { isNonCurrentStatusRead, parseLifecycleStatusJson } from './lifecycle-boundary-codec';
import type { BlockRoute, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import {
  parseLifecyclePairTargetsJson,
  parseLifecycleBootstrapJson,
  parseLifecyclePhaseJson,
  parseLifecycleResolveJson
} from './lifecycle-boundary-model';
import type { DiscoveredPair } from './pair-discovery';
import type { ArtifactState } from './reducer-model';
import { openedBlockFixture, resolvedBlockFixture, targetFixture } from './self-test-fixtures';
import { bindTarget } from './session-lock';
import { assertStatusReadBoundarySelfTests } from './status-boundary-self-test';
import { assert, assertRejects, assertThrows } from './test-harness';

function runLifecycleTargetBoundarySelfTests(): void {
  const target = targetFixture('I-ready');
  assert(parseLifecycleResolveJson(JSON.stringify(target)).target === 'series', 'expected series resolve parser');
  assert(parseLifecyclePhaseJson(JSON.stringify(target)).phase === 'I-ready', 'expected phase parser');
  assert(
    parseLifecycleBootstrapJson(JSON.stringify({ kind: 'lifecycle', ref: target })).kind === 'lifecycle' &&
      parseLifecycleBootstrapJson(
        JSON.stringify({ kind: 'seed-only', slug: 'sample', seedPath: 'issues/open/sample.md' })
      ).kind === 'seed-only',
    'expected exact bootstrap identity arms to parse'
  );
  assertThrows(
    () =>
      parseLifecycleBootstrapJson(
        JSON.stringify({ kind: 'seed-only', slug: 'sample', seedPath: 'issues/open/sample.md', extra: true })
      ),
    'unexpected key'
  );
  const pairTargets = parseLifecyclePairTargetsJson(
    JSON.stringify([
      {
        target: 'issue',
        slug: 'sample',
        phase: 'I-ready',
        stateFilePath: 'issues/open/sample/state.yaml',
        controlRoot: 'D:/repo',
        pairRoot: 'issues/open/sample',
        pairFilePath: 'issues/open/sample/pair.yaml',
        artifactRoot: 'issues/open/sample',
        sharedArtifactPaths: []
      },
      {
        target: 'series',
        series: 'series',
        leaf: 'folder',
        phase: 'P-draft',
        stateFilePath: 'issues/open/series/state.yaml',
        controlRoot: 'D:/repo',
        pairRoot: 'issues/open/series/02-folder/02p-folder',
        pairFilePath: 'issues/open/series/02-folder/02p-folder/pair.yaml',
        artifactRoot: 'issues/open/series/02-folder/02p-folder',
        sharedArtifactPaths: ['issues/open/series/state.yaml', 'issues/open/series/SERIES.md']
      }
    ])
  );
  assert(
    pairTargets.length === 2 && pairTargets[1].target === 'series' && pairTargets[1].pairFilePath.endsWith('pair.yaml'),
    'expected lifecycle pair-targets parser'
  );
  assertThrows(
    () =>
      parseLifecyclePairTargetsJson(
        JSON.stringify([
          {
            target: 'issue',
            slug: 'sample',
            phase: 'I-ready',
            stateFilePath: 'state.yaml',
            controlRoot: 'D:/repo',
            pairRoot: 'issues/open/sample',
            pairFilePath: 'issues/open/sample/pair.yaml',
            artifactRoot: 'issues/open/sample',
            sharedArtifactPaths: ['unexpected']
          }
        ])
      ),
    'issue pair target must not carry sharedArtifactPaths'
  );
}

function runLifecycleStatusReadSelfTests(): void {
  const absent = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'P-draft',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'absent',
      status: null,
      terminalSentence: null
    })
  );
  assert(!isNonCurrentStatusRead(absent) && absent.statusState === 'absent', 'expected absent lifecycle status');
  const legacy = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'C-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      verdict: 'legacy',
      drivable: false,
      remedy: { action: 'status-migrate', command: 'status-migrate issue sample' },
      diagnostic: {
        format: 'completion-records/v1',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        stateFilePath: 'issues/open/sample/state.yaml',
        phase: 'C-ready'
      },
      status: {
        protocol: 'completion-records/v1',
        next_step: 'check.review',
        records: {},
        merge_verdicts: { a: 'merge-ready' }
      }
    })
  );
  assert(
    isNonCurrentStatusRead(legacy) &&
      legacy.verdict === 'legacy' &&
      legacy.remedy.command === 'status-migrate issue sample',
    'expected legacy lifecycle verdict parsing'
  );
}

function runCurrentLifecycleV2StatusReadSelfTest(): void {
  const present = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'C-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: {
        next_step: 'check.review',
        protocol: 'completion-records/v2',
        records: { 'implementation.execute': 'complete' },
        merge_verdicts: { a: 'merge-ready' }
      },
      terminalSentence: 'Next step: Run check-issue to review the implementation.'
    })
  );
  assert(
    !isNonCurrentStatusRead(present) &&
      present.statusState === 'present' &&
      present.status.kind === 'versioned-v2' &&
      present.status.protocol === RUN_STATUS_PROTOCOL &&
      present.status.records['implementation.execute'] === 'complete',
    'expected versioned lifecycle status parsing'
  );
}

function runCurrentLifecycleV3StatusReadSelfTest(): void {
  const currentV3 = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'C-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: {
        next_step: 'block.resolve',
        protocol: RUN_STATUS_PROTOCOL_V3,
        records: {
          blocked: {
            events: [openedBlockFixture('block-1', { kind: 'consult-round', route_target: 'implementation' })]
          }
        }
      },
      terminalSentence: 'Next step: Run check-issue to review the implementation.'
    })
  );
  assert(
    !isNonCurrentStatusRead(currentV3) &&
      currentV3.statusState === 'present' &&
      currentV3.status.kind === 'versioned-v3' &&
      currentV3.status.next_step === 'block.resolve' &&
      currentV3.status.blocked.unresolved[0]?.block_id === 'block-1',
    'expected current v3 lifecycle status parsing'
  );
}

function runFutureCurrentLifecycleStatusReadSelfTest(): void {
  // The CLI is the currency gatekeeper: a present read carrying a completion-records version newer
  // than this consumer's constants must still parse, or every protocol bump kills the watchdog and
  // driver until redeploy.
  const futureCurrent = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'P-synth',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: {
        next_step: 'unified.rebuttal.a',
        protocol: 'completion-records/v6',
        records: { 'unified.position.a': 'complete', 'unified.position.b': 'complete' }
      },
      terminalSentence: 'Next step: Run consult-issue to write the rebuttal.'
    })
  );
  assert(
    !isNonCurrentStatusRead(futureCurrent) &&
      futureCurrent.statusState === 'present' &&
      futureCurrent.status.kind === 'versioned-v2' &&
      futureCurrent.status.protocol === 'completion-records/v6' &&
      futureCurrent.status.records['unified.position.a'] === 'complete',
    'expected a newer completion-records version in a present read to parse as current'
  );
}

function runHouseRuleDebtLifecycleStatusReadSelfTest(): void {
  // The v6 blocked-ledger vocabulary (`pre-existing-quality-failure` routes resolved as
  // `house-rule-debt`) is written by the lifecycle CLI; the boundary must accept it, or one such
  // ledger kills the watchdog and driver until redeploy.
  const houseRuleDebt = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'I-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      statusState: 'present',
      status: {
        next_step: 'implementation.execute',
        protocol: 'completion-records/v6',
        records: {
          blocked: {
            events: [
              openedBlockFixture('block-debt', { kind: 'pre-existing-quality-failure' }, 'implementation.execute', 'b'),
              resolvedBlockFixture('block-debt', 'implementation.execute', 'house-rule-debt', 'b')
            ]
          }
        }
      },
      terminalSentence: 'Next step: Run implement-issue to execute the implementation plan.'
    })
  );
  assert(
    !isNonCurrentStatusRead(houseRuleDebt) &&
      houseRuleDebt.statusState === 'present' &&
      houseRuleDebt.status.kind === 'versioned-v3' &&
      houseRuleDebt.status.blocked.unresolved.length === 0 &&
      houseRuleDebt.status.blocked.resolutions.get('block-debt')?.resolution_action === 'house-rule-debt',
    'expected a house-rule-debt resolved block ledger to parse as current'
  );
}

function environmentalStatusJson(route: unknown): string {
  return JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    statusState: 'present',
    status: {
      next_step: 'block.resolve',
      protocol: RUN_STATUS_PROTOCOL_V3,
      records: {
        blocked: {
          events: [{ ...openedBlockFixture('block-env', { kind: 'pre-existing-quality-failure' }), route }]
        }
      }
    },
    terminalSentence: 'Next step: Run implement-issue to execute the implementation plan.'
  });
}

function parsedEnvironmentalRoute(route: unknown): Extract<BlockRoute, { kind: 'environmental' }> {
  const read = parseLifecycleStatusJson(environmentalStatusJson(route));
  if (isNonCurrentStatusRead(read) || read.statusState !== 'present' || read.status.kind !== 'versioned-v3') {
    throw new Error('expected the environmental fixture to parse as a current v3 present read');
  }
  const parsed = read.status.blocked.unresolved[0]?.route;
  if (parsed?.kind !== 'environmental') throw new Error('expected the fixture route to parse as environmental');
  return parsed;
}

// R4 records the open-time probe measurement on every environmental route the lifecycle CLI admits.
// The boundary must accept it, or one such ledger kills the watchdog and driver until redeploy — the
// failure this suite exists to catch, and the one a `probe`-blind consumer shipped live.
function runEnvironmentalProbeRouteSelfTests(): void {
  const probed = parsedEnvironmentalRoute({
    kind: 'environmental',
    wall: 'the host cannot reach the package registry',
    failing_check: 'bun install --frozen-lockfile',
    probe: { duration_seconds: 601, cutoff_seconds: 600 }
  });
  assert(
    probed.probe?.duration_seconds === 601 && probed.probe.cutoff_seconds === 600,
    'expected a probed environmental route to parse with both measurements intact'
  );

  const unprobed = parsedEnvironmentalRoute({
    kind: 'environmental',
    wall: 'the host cannot reach the package registry',
    failing_check: 'bun install --frozen-lockfile'
  });
  assert(
    unprobed.probe === undefined,
    'expected an environmental route written before the probe existed to keep parsing'
  );

  assertThrows(
    () =>
      parseLifecycleStatusJson(
        environmentalStatusJson({
          kind: 'environmental',
          wall: 'wall',
          failing_check: 'exit 1',
          probe: { duration_seconds: 601, cutoff_seconds: 600, observed: 'terminated' }
        })
      ),
    'unexpected key(s): observed'
  );
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        environmentalStatusJson({
          kind: 'environmental',
          wall: 'wall',
          failing_check: 'exit 1',
          probe: { duration_seconds: '601', cutoff_seconds: 600 }
        })
      ),
    'expected a finite number'
  );
}

function runCurrentLifecycleStatusProtocolRefusalSelfTests(): void {
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: { next_step: 'check.review', protocol: 'completion-records/v1', records: {} },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'expected completion-records/v2 or a later completion-records version'
  );
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: { next_step: 'check.review', protocol: 'not-completion-records/v2', records: {} },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'expected completion-records/v2 or a later completion-records version'
  );
}

function runCurrentLifecycleStatusReadSelfTests(): void {
  runCurrentLifecycleV2StatusReadSelfTest();
  runCurrentLifecycleV3StatusReadSelfTest();
  runFutureCurrentLifecycleStatusReadSelfTest();
  runHouseRuleDebtLifecycleStatusReadSelfTest();
  runCurrentLifecycleStatusProtocolRefusalSelfTests();
}

function runLifecycleV2StatusRefusalSelfTests(): void {
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: {
            next_step: 'check.review',
            protocol: RUN_STATUS_PROTOCOL,
            records: { 'implementation.execute': 'done' }
          },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'expected one of complete, incomplete'
  );
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: {
            next_step: 'check.review',
            protocol: RUN_STATUS_PROTOCOL,
            records: { 'unknown.record': 'complete' }
          },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'unexpected key(s): unknown.record'
  );
}

function runLifecycleV3StatusRefusalSelfTests(): void {
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: { next_step: 'block.resolve', protocol: RUN_STATUS_PROTOCOL_V3, records: {} },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'missing blocked'
  );
  assertThrows(
    () =>
      parseLifecycleStatusJson(
        JSON.stringify({
          slug: 'sample',
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          statusState: 'present',
          status: {
            next_step: 'block.resolve',
            protocol: RUN_STATUS_PROTOCOL_V3,
            records: {
              blocked: {
                events: [
                  {
                    ...openedBlockFixture('block-2', { kind: 'operator-decision', necessity: 'needed' }),
                    route: { kind: 'operator-decision', necessity: 'needed', route_target: 'planning' }
                  }
                ]
              }
            }
          },
          terminalSentence: 'Next step: Run check-issue to review the implementation.'
        })
      ),
    'unexpected key(s): route_target'
  );
}

function runNonCurrentLifecycleStatusSelfTests(): void {
  const unsupported = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'C-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      verdict: 'unsupported-future',
      drivable: false,
      remedy: { action: 'restart-or-redeploy-stale-reader' },
      diagnostic: {
        observedProtocol: 'completion-records/v9',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        stateFilePath: 'issues/open/sample/state.yaml',
        phase: 'C-ready'
      },
      status: { protocol: 'completion-records/v9', content: { protocol: 'completion-records/v9', future: true } }
    })
  );
  assert(
    isNonCurrentStatusRead(unsupported) &&
      unsupported.verdict === 'unsupported-future' &&
      JSON.stringify(unsupported.remedy) === JSON.stringify({ action: 'restart-or-redeploy-stale-reader' }),
    'expected unsupported lifecycle verdict parsing'
  );
  const malformed = parseLifecycleStatusJson(
    JSON.stringify({
      slug: 'sample',
      phase: 'C-ready',
      runStatusFilePath: 'issues/open/sample/run-status.yaml',
      verdict: 'malformed',
      drivable: false,
      remedy: { action: 'halt-and-escalate' },
      diagnostic: { field: 'issues/open/sample/run-status.yaml.records', message: 'Expected records' }
    })
  );
  assert(
    isNonCurrentStatusRead(malformed) && malformed.verdict === 'malformed' && malformed.status === undefined,
    'expected malformed lifecycle verdict parsing'
  );
}

function assertBootstrapFailureClasses(request: CommandRequest): void {
  const bootstrapRequest = { ...request, args: ['lifecycle.ts', 'resolve-bootstrap', 'sample'] };
  const classify = (stderr: string): LifecycleFailureClass =>
    classifyLifecycleFailure(new CommandExecutionError(bootstrapRequest, 'nonzero-exit', 1, '', stderr, 'failed'));
  assert(
    classify('Expected sample at x or as a leaf in y') === 'no-binding' &&
      classify('Expected exactly one candidate for sample, got 2') === 'ambiguous-binding' &&
      classify('Series root sample is a consult container, not a pair target') === 'series-root',
    'expected bootstrap resolution to preserve lifecycle binding classifications'
  );
}

async function assertSeriesRootRefusal(resolveRequest: CommandRequest): Promise<void> {
  const seriesRootFailure = new CommandExecutionError(
    resolveRequest,
    'nonzero-exit',
    1,
    '',
    'Series root sample is a consult container, not a pair target',
    'failed'
  );
  assert(classifyLifecycleFailure(seriesRootFailure) === 'series-root', 'expected series root classification');
  await assertRejects(async (): Promise<void> => {
    try {
      await bindTarget('D:\\repo', 'sample', {
        execute: (): Promise<CommandResult> =>
          Promise.resolve().then(() => {
            throw seriesRootFailure;
          })
      });
    } catch (error) {
      assert(
        error instanceof OrchestratorRefusalError &&
          error.reason === 'series-root-tab' &&
          error.commandFailure === seriesRootFailure,
        'expected series-root refusal to retain its typed command failure'
      );
      throw error;
    }
  }, 'names a series root consult container');
}

async function runLifecycleFailureSelfTests(covered: Set<RefusalClass>): Promise<void> {
  const request: CommandRequest = {
    command: 'bun',
    args: ['lifecycle.ts', 'status-read', 'series', 'series', 'sample'],
    cwd: 'D:\\repo',
    timeoutMs: 1
  };
  covered.add('run-status-malformed');
  assert(
    classifyLifecycleFailure(
      new CommandExecutionError(request, 'nonzero-exit', 1, '', 'permission denied', 'failed')
    ) === 'propagate',
    'expected unrelated lifecycle failure propagation'
  );
  const resolveRequest = { ...request, args: ['lifecycle.ts', 'resolve', 'sample'] };
  assert(
    classifyLifecycleFailure(
      new CommandExecutionError(
        resolveRequest,
        'nonzero-exit',
        1,
        '',
        'Expected sample at x or as a leaf in y',
        'failed'
      )
    ) === 'no-binding',
    'expected no binding classification'
  );
  assert(
    classifyLifecycleFailure(
      new CommandExecutionError(
        resolveRequest,
        'nonzero-exit',
        1,
        '',
        'Expected exactly one candidate for sample, got 2',
        'failed'
      )
    ) === 'ambiguous-binding',
    'expected ambiguous binding classification'
  );
  assertBootstrapFailureClasses(request);
  const noBindingFailure = new CommandExecutionError(
    resolveRequest,
    'nonzero-exit',
    1,
    '',
    'Expected sample at x or as a leaf in y',
    'failed'
  );
  await assertRejects(async (): Promise<void> => {
    try {
      await bindTarget('D:\\repo', 'sample', {
        execute: (): Promise<CommandResult> =>
          Promise.resolve().then(() => {
            throw noBindingFailure;
          })
      });
    } catch (error) {
      assert(
        error instanceof OrchestratorRefusalError && error.commandFailure === noBindingFailure,
        'expected no-binding refusal to retain its typed command failure'
      );
      throw error;
    }
  }, 'No lifecycle target matches tab label');
  await assertSeriesRootRefusal(resolveRequest);
  covered.add('no-binding');
  covered.add('ambiguous-binding');
  covered.add('series-root-tab');
}

export async function runLifecycleBoundarySelfTests(covered: Set<RefusalClass>): Promise<void> {
  runLifecycleTargetBoundarySelfTests();
  runLifecycleStatusReadSelfTests();
  runCurrentLifecycleStatusReadSelfTests();
  runLifecycleV2StatusRefusalSelfTests();
  runLifecycleV3StatusRefusalSelfTests();
  runEnvironmentalProbeRouteSelfTests();
  runNonCurrentLifecycleStatusSelfTests();
  await assertStatusReadBoundarySelfTests();
  await runLifecycleFailureSelfTests(covered);
}

export interface OmittedRebuttalRoundsCaptureAssertion {
  pair: DiscoveredPair;
  phase: IssuePhase;
  status: VersionedParsedRunStatus;
  artifacts: ArtifactState;
  expectedActionId: ArtifactAction;
  message: string;
}
