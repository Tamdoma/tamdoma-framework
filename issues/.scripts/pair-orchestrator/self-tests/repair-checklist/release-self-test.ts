#!/usr/bin/env bun

import * as path from 'path';
import { RUN_STATUS_PROTOCOL, type IssuesOrchestrator } from '../../../lifecycle';
import { renderPairFile } from '../../adoption-lock-policy';
import type {
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  RefusalClass,
  SessionSnapshot
} from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import type { CommandResult } from '../../diagnostics-rendering';
import type { RuntimeKind } from '../../driver-model';
import { completeArtifactByPath } from '../../historical-bootstrap-fixtures';
import { boundPairFileFixture, declaredTargetFixture, emptyComposerFixture } from '../../pair-binding-self-test';
import { validateTemplates } from '../../prompt-templates';
import { createOperationalState } from '../../reconciliation-scheduler';
import { templateConfig, transcriptFixtures } from '../../self-test-fixtures';
import { assert, reconcileRepositoryFixtureOnce } from '../../test-harness';
import type { TranscriptSource } from '../../transcript-policy';
import type { RepairChecklistSelfTestContext } from './self-test-context';
export async function runReleaseRepairSelfTests(
  context: RepairChecklistSelfTestContext,
  covered: Set<RefusalClass>,
  implementationEffects: HostEffects
): Promise<void> {
  await assertReleasedTargetsSkipped(context);
  await assertDuplicateClaimsIsolated(context, implementationEffects);
  void covered;
}

async function assertReleasedTargetsSkipped(context: RepairChecklistSelfTestContext): Promise<void> {
  const { layout, mergeEffects } = context;
  const reads = { list: 0, layout: 0, pane: 0, dispatches: 0 };
  const releasedTarget = declaredTargetFixture('released');
  const releasedUnboundTarget = declaredTargetFixture('released-unbound');
  const releasedFiles = releasedTargetFiles(releasedTarget, releasedUnboundTarget);
  const releasedResult = await reconcileRepositoryFixtureOnce({
    config: templateConfig(),
    validation: validateTemplates(templateConfig()),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector: releasedConnector(layout, reads),
    effects: {
      ...mergeEffects,
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() =>
          request.args.includes('pair-targets')
            ? { exitStatus: 0, stdout: JSON.stringify([releasedTarget, releasedUnboundTarget]), stderr: '' }
            : (() => {
                throw new Error(`unexpected released fixture command ${JSON.stringify(request)}`);
              })()
        ),
      readText: (filePath: string): Promise<string> =>
        Promise.resolve().then(() => releasedFiles.get(filePath) ?? completeArtifactByPath(filePath)),
      fileExists: (filePath: string): Promise<boolean> =>
        Promise.resolve().then(() => releasedFiles.has(filePath) || filePath.endsWith('.md'))
    },
    operational: createOperationalState()
  });
  assert(
    releasedResult === 'idle' && reads.list === 1 && reads.layout === 0 && reads.pane === 0 && reads.dispatches === 0,
    'expected released declared records to participate only in the global discovery scan and skip structural and dispatch work entirely'
  );
}

type DeclaredTargetFixture = ReturnType<typeof declaredTargetFixture>;

function releasedTargetFiles(releasedTarget: DeclaredTargetFixture, releasedUnboundTarget: DeclaredTargetFixture) {
  return new Map<string, string>([
    [
      path.join(releasedTarget.controlRoot, releasedTarget.pairFilePath),
      renderPairFile(
        boundPairFileFixture({ tabId: 'released-tab', aPane: 'released-a', bPane: 'released-b', released: true })
      )
    ],
    [
      path.join(releasedUnboundTarget.controlRoot, releasedUnboundTarget.pairFilePath),
      renderPairFile({
        a: {
          runtime: 'claude',
          session_id: 'released-unbound-session',
          bootstrap_pending: true,
          role: 'strategist',
          released: true
        }
      })
    ]
  ]);
}

function releasedConnector(
  layout: RepairChecklistSelfTestContext['layout'],
  reads: { list: number; layout: number; pane: number; dispatches: number }
) {
  return {
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected snapshot');
      }),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => {
        reads.list += 1;
        return [];
      }),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => {
        reads.layout += 1;
        return layout;
      }),
    readPane: (): Promise<string> =>
      Promise.resolve().then(() => {
        reads.pane += 1;
        return emptyComposerFixture();
      }),
    sendText: (): Promise<void> =>
      Promise.resolve().then(() => {
        reads.dispatches += 1;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (): Promise<void> => Promise.resolve().then(() => undefined)
  };
}

async function assertDuplicateClaimsIsolated(
  context: RepairChecklistSelfTestContext,
  implementationEffects: HostEffects
): Promise<void> {
  const reconciliationIntegrationConfig: IssuesOrchestrator = {
    ...templateConfig(),
    context_ceiling: { claude: 1_000_000, pi: 1_000_000 }
  };
  const fixture = duplicateClaimsFixture();
  const state = { healthySent: false, notifications: [] as string[] };
  const duplicateResult = await reconcileRepositoryFixtureOnce({
    config: reconciliationIntegrationConfig,
    validation: validateTemplates(reconciliationIntegrationConfig),
    options: { execRoot: 'D:\\repo', workspaceId: 'workspace-1', once: true, pauseFilePath: 'pause.flag' },
    connector: duplicateClaimsConnector(state),
    effects: duplicateClaimsEffects(implementationEffects, fixture, state),
    operational: createOperationalState()
  });
  assert(
    duplicateResult === 'progress' && state.healthySent && state.notifications.length === 2,
    'expected duplicate claims to hold only the conflicting targets while a healthy sibling continued'
  );
}

function duplicateClaimsFixture() {
  const duplicateOne = declaredTargetFixture('dup-one');
  const duplicateTwo = declaredTargetFixture('dup-two');
  const healthyTarget = declaredTargetFixture('healthy');
  const files = new Map<string, string>([
    [
      path.join(duplicateOne.controlRoot, duplicateOne.pairFilePath),
      renderPairFile(boundPairFileFixture({ tabId: 'dup-tab', aPane: 'dup-a', bPane: 'dup-b' }))
    ],
    [
      path.join(duplicateTwo.controlRoot, duplicateTwo.pairFilePath),
      renderPairFile(boundPairFileFixture({ tabId: 'dup-tab', aPane: 'dup-a', bPane: 'dup-b' }))
    ],
    [
      path.join(healthyTarget.controlRoot, healthyTarget.pairFilePath),
      renderPairFile(boundPairFileFixture({ tabId: 'healthy-tab', aPane: 'healthy-a', bPane: 'healthy-b' }))
    ]
  ]);
  return { duplicateOne, duplicateTwo, files, healthyTarget };
}

type DuplicateState = { healthySent: boolean; notifications: string[] };

function duplicateClaimsConnector(state: DuplicateState) {
  return {
    // Read only by the healthy target's slot-b clear before implementation-execute; reports the
    // cleared pane adopting a fresh session id.
    snapshot: (): Promise<SessionSnapshot> =>
      Promise.resolve().then(() => ({
        id: 'duplicate-claims-cleared-snapshot',
        agents: [
          {
            agent: 'pi',
            sessionId: 'pi-session-cleared',
            status: 'idle' as const,
            cwd: 'D:\\repo',
            paneId: 'healthy-b',
            tabId: 'healthy-tab',
            workspaceId: 'workspace-1',
            revision: 1,
            stateChangeSeq: 1
          }
        ],
        layouts: [],
        tabs: [],
        paneIds: ['healthy-b'],
        protocol: 1,
        version: 'duplicate-claims-fixture'
      })),
    listPanes: (): Promise<readonly PaneListEntry[]> =>
      Promise.resolve().then(() => [
        {
          paneId: 'healthy-a',
          tabId: 'healthy-tab',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'claude',
          sessionId: 'claude-session',
          status: 'idle'
        },
        {
          paneId: 'healthy-b',
          tabId: 'healthy-tab',
          workspaceId: 'workspace-1',
          cwd: 'D:\\repo',
          runtime: 'pi',
          sessionId: 'pi-session',
          status: 'idle'
        }
      ]),
    layout: (): Promise<PaneLayoutObservation> =>
      Promise.resolve().then(() => ({
        tabId: 'healthy-tab',
        workspaceId: 'workspace-1',
        panes: [
          { paneId: 'healthy-a', rect: { x: 18, y: 1, width: 65, height: 38 } },
          { paneId: 'healthy-b', rect: { x: 83, y: 1, width: 64, height: 38 } }
        ]
      })),
    readPane: (): Promise<string> => Promise.resolve().then(() => emptyComposerFixture()),
    sendText: (_paneId: string, text: string): Promise<void> =>
      Promise.resolve().then(() => {
        if (text === '/clear' || text === '/new') return;
        state.healthySent = true;
      }),
    sendKeys: (): Promise<void> => Promise.resolve().then(() => undefined),
    notify: (title: string): Promise<void> =>
      Promise.resolve().then(() => {
        state.notifications.push(title);
      })
  };
}

function duplicateClaimsPhaseResult(state: DuplicateState, healthyTarget: DeclaredTargetFixture): CommandResult {
  return {
    exitStatus: 0,
    stdout: JSON.stringify({
      target: 'issue',
      slug: 'healthy',
      phase: state.healthySent ? 'C-ready' : 'I-ready',
      stateFilePath: healthyTarget.stateFilePath
    }),
    stderr: ''
  };
}

function duplicateClaimsStatusResult(state: DuplicateState): CommandResult {
  return {
    exitStatus: 0,
    stdout: JSON.stringify({
      slug: 'healthy',
      phase: state.healthySent ? 'C-ready' : 'I-ready',
      runStatusFilePath: 'issues/open/healthy/run-status.yaml',
      statusState: 'present',
      status: state.healthySent
        ? {
            protocol: RUN_STATUS_PROTOCOL,
            next_step: 'check.review',
            records: { 'implementation.execute': 'complete' }
          }
        : { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
      terminalSentence: 'fixture'
    }),
    stderr: ''
  };
}

function duplicateClaimsEffects(
  implementationEffects: HostEffects,
  fixture: ReturnType<typeof duplicateClaimsFixture>,
  state: DuplicateState
): HostEffects {
  const { duplicateOne, duplicateTwo, files, healthyTarget } = fixture;
  return {
    ...implementationEffects,
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.args.includes('pair-targets'))
          return { exitStatus: 0, stdout: JSON.stringify([duplicateOne, duplicateTwo, healthyTarget]), stderr: '' };
        if (request.command === 'git' && request.args.join(' ') === 'worktree list --porcelain')
          return { exitStatus: 0, stdout: `worktree D:\\repo\nHEAD ${'a'.repeat(40)}\n`, stderr: '' };
        if (request.command === 'git' && request.args.join(' ') === 'rev-parse HEAD')
          return { exitStatus: 0, stdout: `${'a'.repeat(40)}\n`, stderr: '' };
        const verb = request.args.find((arg) => arg === 'phase' || arg === 'status-read');
        if (verb === 'phase') return duplicateClaimsPhaseResult(state, healthyTarget);
        if (verb === 'status-read') return duplicateClaimsStatusResult(state);
        throw new Error(`unexpected duplicate fixture command ${JSON.stringify(request)}`);
      }),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => files.get(filePath) ?? completeArtifactByPath(filePath)),
    fileExists: (filePath: string): Promise<boolean> =>
      Promise.resolve().then(() => files.has(filePath) || filePath.endsWith('.md')),
    findTranscript: (runtime: RuntimeKind): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: transcriptFixtures().claude }
          : { sourcePath: 'pi.jsonl', raw: transcriptFixtures().pi }
      )
  };
}
