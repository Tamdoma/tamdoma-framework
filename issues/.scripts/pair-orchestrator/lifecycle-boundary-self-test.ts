#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import { RUN_STATUS_PROTOCOL, RUN_STATUS_PROTOCOL_V3 } from '../lifecycle';
import type { CommandRequest, RefusalClass } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError } from './command-boundaries';
import type { ArtifactAction } from './diagnostics-boundaries';
import { classifyLifecycleFailure } from './diagnostics-boundaries';
import type { CommandResult } from './diagnostics-rendering';
import { isNonCurrentStatusRead, parseLifecycleStatusJson } from './lifecycle-boundary-codec';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import {
  parseLifecyclePairTargetsJson,
  parseLifecyclePhaseJson,
  parseLifecycleResolveJson
} from './lifecycle-boundary-model';
import type { DiscoveredPair } from './pair-discovery';
import type { ArtifactState } from './reducer-model';
import { openedBlockFixture, targetFixture } from './self-test-fixtures';
import { bindTarget } from './session-lock';
import { assertStatusReadBoundarySelfTests } from './status-boundary-self-test';
import { assert, assertRejects, assertThrows } from './test-harness';

function runLifecycleTargetBoundarySelfTests(): void {
  const target = targetFixture('I-ready');
  assert(parseLifecycleResolveJson(JSON.stringify(target)).target === 'series', 'expected series resolve parser');
  assert(parseLifecyclePhaseJson(JSON.stringify(target)).phase === 'I-ready', 'expected phase parser');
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

function runCurrentLifecycleStatusReadSelfTests(): void {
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
  covered.add('no-binding');
  covered.add('ambiguous-binding');
}

export async function runLifecycleBoundarySelfTests(covered: Set<RefusalClass>): Promise<void> {
  runLifecycleTargetBoundarySelfTests();
  runLifecycleStatusReadSelfTests();
  runCurrentLifecycleStatusReadSelfTests();
  runLifecycleV2StatusRefusalSelfTests();
  runLifecycleV3StatusRefusalSelfTests();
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
