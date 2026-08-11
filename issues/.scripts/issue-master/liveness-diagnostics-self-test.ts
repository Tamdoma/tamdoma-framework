import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
  parseCurrentDiagnosticsRunEvidence,
  parseDiagnosticsRecord
} from '../pair-orchestrator';

import { commandResultWithRetry, parseRunStatusRead, readDiagnosticsWithinBoundary } from './liveness-boundaries';
import { parseLivenessState } from './liveness-codec';
import type { CommandRequest, JsonValue, LivenessState, WarningRecord } from './liveness-model';
import {
  BoundaryParseError,
  CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT,
  CommandExecutionError,
  HERDR_TIMEOUT_MS
} from './liveness-model';
import {
  issueMasterWorkspaceDirectory,
  livenessStatePath,
  readLivenessExtension,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  updateLivenessExtension,
  updatePersistedLivenessState
} from './liveness-persistence';
import { assert, nextState, parseJson } from './liveness-policy';
import { assertThrows, baseObservation, FIXTURE_WORKSPACE_ID } from './liveness-self-test-fixtures';

function assertDiagnosticsParsing(): void {
  const parsed = parseDiagnosticsRecord(
    '{"reference":"d1","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"fixture","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"abc","resumePolicy":"state-change-only"}',
    'diagnostics'
  );
  assert('kind' in parsed && parsed.kind === 'bench', 'expected bench diagnostics parsing');
}

function assertCommandRetryBoundaries(): void {
  const warnings: WarningRecord[] = [];
  const request: CommandRequest = {
    args: ['api', 'snapshot'],
    command: 'herdr',
    cwd: 'D:/repo',
    timeoutMs: HERDR_TIMEOUT_MS
  };
  let attempts = 0;
  const retried = commandResultWithRetry(
    request,
    'herdr',
    (current: CommandRequest): string => {
      attempts += 1;
      if (attempts === 1) throw new CommandExecutionError(current, 1, '', 'retry me', 'non-zero exit');
      return 'ok';
    },
    (record: WarningRecord): void => {
      warnings.push(record);
    }
  );
  assert(
    retried === 'ok' && attempts === 2 && warnings.length === 1 && warnings[0]?.boundary === 'herdr',
    'expected one structured retry warning before success'
  );
  let parseAttempts = 0;
  assertThrows(
    () =>
      commandResultWithRetry(request, 'lifecycle', (): string => {
        parseAttempts += 1;
        throw new BoundaryParseError('json', 'status-read', 'bad');
      }),
    'status-read'
  );
  assert(parseAttempts === 1, 'expected parse failures to skip retry');
}

function assertRunStatusBoundaries(): void {
  assertThrows(
    () =>
      parseRunStatusRead(
        JSON.stringify({
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          slug: 'sample',
          status: { next_step: 'repair.nope', protocol: 'completion-records/v2', records: {} },
          statusState: 'present',
          terminalSentence: 'fixture'
        }),
        'status-read'
      ),
    'next_step'
  );
  assertThrows(
    () =>
      parseRunStatusRead(
        JSON.stringify({
          phase: 'C-ready',
          runStatusFilePath: 'issues/open/sample/run-status.yaml',
          slug: 'sample',
          status: {
            merge_verdicts: { c: 'merge-ready' },
            next_step: 'check.review',
            protocol: 'completion-records/v2',
            records: {}
          },
          statusState: 'present',
          terminalSentence: 'fixture'
        }),
        'status-read'
      ),
    'unexpected key(s): c'
  );
}

function assertLivenessStateInvariants(deliveredDeadman: LivenessState): void {
  const baseline = JSON.parse(renderLivenessState(nextState(null, baseObservation([])))) as LivenessState;
  const baselineLane = baseline.lanes[FIXTURE_WORKSPACE_ID];
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...baseline,
          lanes: {
            ...baseline.lanes,
            [FIXTURE_WORKSPACE_ID]: {
              ...baselineLane,
              issueMaster: {
                paneId: 'pane-im',
                revision: 1,
                selection: 'matched',
                sessionId: null,
                stateChangeSeq: 1,
                status: 'idle',
                tabId: 'tab-im'
              }
            }
          }
        }),
        'illegal-matched'
      ),
    'fully populated'
  );
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({ ...baseline, health: { kind: 'dead', reasons: ['absent'] } }),
        'illegal-health'
      ),
    'expected aggregate degraded health'
  );
  const delivered = JSON.parse(renderLivenessState(deliveredDeadman)) as {
    lanes: Record<string, Record<string, JsonValue>>;
  };
  const deliveredLane = delivered.lanes[FIXTURE_WORKSPACE_ID];
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...delivered,
          lanes: {
            ...delivered.lanes,
            [FIXTURE_WORKSPACE_ID]: { ...deliveredLane, lastWake: null }
          }
        }),
        'illegal-delivery'
      ),
    'lastWake must match the last successful delivery fingerprint'
  );
  assertThrows(
    () =>
      parseLivenessState(
        JSON.stringify({
          ...delivered,
          lanes: {
            ...delivered.lanes,
            [FIXTURE_WORKSPACE_ID]: {
              ...deliveredLane,
              lastSuccessfullyDeliveredActionFingerprint: null
            }
          }
        }),
        'illegal-last-success'
      ),
    'must match the last successful delivery fingerprint'
  );
}

function assertDiagnosticsLimits(): void {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-'));
  const filePath = path.join(directory, 'diagnostics.jsonl');
  const line = (index: number, pair = 'fixture'): string =>
    `{"reference":"d${index}","kind":"bench","timestamp":"2026-08-01T00:00:00.000Z","pair":"${pair}","tabId":"tab-1","target":"issue:fixture","benchStateKeyFingerprint":"abc","resumePolicy":"state-change-only"}`;
  const read = (): ReturnType<typeof readDiagnosticsWithinBoundary> =>
    readDiagnosticsWithinBoundary(filePath, CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT);
  try {
    const longRun = Array.from({ length: 5_000 }, (_, index) => line(index + 1));
    fs.writeFileSync(filePath, `${longRun.join('\n')}\n`, 'utf8');
    const tail = read();
    assert(
      tail.kind === 'available' && tail.raw?.split('\n').length === CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
      'expected a long healthy run to retain the latest 512 records'
    );
    assert(tail.raw?.startsWith(line(4_489)) === true && tail.raw.endsWith(line(5_000)), 'expected latest tail order');

    const exactly = Array.from({ length: CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT }, (_, index) => line(index + 1));
    fs.writeFileSync(filePath, `${exactly.join('\r\n')}\r\n`, 'utf8');
    assert(read().kind === 'available', 'expected exactly 512 CRLF records to remain legal');

    fs.writeFileSync(filePath, `not-json\n${exactly.join('\n')}\n`, 'utf8');
    const historicalMalformed = read();
    assert(historicalMalformed.kind === 'available', 'expected malformed history before the window to be discarded');
    if (historicalMalformed.kind === 'available') {
      const evidence = parseCurrentDiagnosticsRunEvidence(
        { pid: 1, runId: 'run', filePath },
        historicalMalformed.raw,
        CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT
      );
      assert(evidence.kind === 'records', 'expected retained records after malformed history to parse');
    }

    fs.writeFileSync(filePath, `${line(1)}\n{"partial":`, 'utf8');
    const torn = read();
    assert(torn.kind === 'available' && torn.raw === line(1), 'expected an unterminated final record to be dropped');

    const multibyte = line(1, `${'a'.repeat(4_050)}🙂`);
    fs.writeFileSync(filePath, `\n${multibyte}\n\n`, 'utf8');
    const utf8 = read();
    assert(utf8.kind === 'available' && utf8.raw?.includes('🙂') === true, 'expected split UTF-8 chunks to decode');

    fs.writeFileSync(filePath, `${'x'.repeat(CURRENT_RUN_DIAGNOSTICS_BYTE_LIMIT + 1)}\n`, 'utf8');
    assert(read().kind === 'overflow', 'expected bounded diagnostics byte overflow detection');
  } finally {
    fs.rmSync(directory, { force: true, recursive: true });
  }
}

export function runStateUpdateFixture(): void {
  const extensionIndex = process.argv.indexOf('--state-update-extension');
  if (extensionIndex >= 0) {
    const [controlRoot, workspaceId, namespace, raw] = process.argv.slice(extensionIndex + 1, extensionIndex + 5);
    updateLivenessExtension(controlRoot, workspaceId, namespace, (): JsonValue =>
      parseJson(raw, 'state update fixture')
    );
    return;
  }
  const primaryIndex = process.argv.indexOf('--state-update-primary');
  if (primaryIndex >= 0) {
    const [controlRoot, workspaceId, stalePrimaryPath] = process.argv.slice(primaryIndex + 1, primaryIndex + 4);
    replacePersistedLivenessState(
      controlRoot,
      workspaceId,
      parseLivenessState(fs.readFileSync(stalePrimaryPath, 'utf8'), stalePrimaryPath)
    );
  }
}

async function runConcurrentUpdates(entryPath: string, root: string, stalePrimaryPath: string): Promise<void> {
  const children = [
    Bun.spawn(
      [
        process.execPath,
        entryPath,
        '--state-update-extension',
        root,
        FIXTURE_WORKSPACE_ID,
        'fixture',
        JSON.stringify({ metric: 1 })
      ],
      { stderr: 'pipe', stdout: 'pipe' }
    ),
    Bun.spawn(
      [
        process.execPath,
        entryPath,
        '--state-update-extension',
        root,
        FIXTURE_WORKSPACE_ID,
        'other',
        JSON.stringify({ preserved: true })
      ],
      { stderr: 'pipe', stdout: 'pipe' }
    ),
    Bun.spawn([process.execPath, entryPath, '--state-update-primary', root, FIXTURE_WORKSPACE_ID, stalePrimaryPath], {
      stderr: 'pipe',
      stdout: 'pipe'
    })
  ];
  const statuses = await Promise.all(children.map((child) => child.exited));
  const failures = await Promise.all(
    children.map(async (child, index): Promise<string[]> =>
      statuses[index] === 0 ? [] : [await new Response(child.stderr).text()]
    )
  );
  assert(failures.flat().length === 0, `expected concurrent state updater success: ${failures.flat().join(' | ')}`);
}

async function assertSerializedStateUpdates(entryPath: string): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-state-'));
  try {
    const initial = nextState(null, baseObservation([]));
    updatePersistedLivenessState(root, FIXTURE_WORKSPACE_ID, (): LivenessState => initial);
    const primaryUpdate = { ...initial, boardFingerprint: 'updated-primary', extensions: {} };
    const stalePrimaryPath = path.join(root, 'stale-primary.json');
    fs.writeFileSync(stalePrimaryPath, renderLivenessState(primaryUpdate), 'utf8');
    await runConcurrentUpdates(entryPath, root, stalePrimaryPath);
    const persisted = readPersistedLivenessState(root, FIXTURE_WORKSPACE_ID);
    assert(persisted?.boardFingerprint === 'updated-primary', 'expected serialized primary state replacement');
    assert(
      JSON.stringify(persisted.extensions.fixture) === JSON.stringify({ metric: 1 }),
      'expected primary replacement to preserve extension updates'
    );
    assert(
      JSON.stringify(persisted.extensions.other) === JSON.stringify({ preserved: true }),
      'expected concurrent unrelated extension namespace preservation'
    );
    assert(
      JSON.stringify(readLivenessExtension(root, FIXTURE_WORKSPACE_ID, 'fixture')) === JSON.stringify({ metric: 1 }),
      'expected unrelated extension namespace preservation'
    );
    assertThrows(
      () =>
        updateLivenessExtension(path.join(root, 'missing'), FIXTURE_WORKSPACE_ID, 'fixture', (): JsonValue => ({
          metric: 2
        })),
      'Expected initialized issue-master liveness state'
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

function assertWorkspaceScopedPersistence(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-liveness-workspaces-'));
  try {
    const initial = nextState(null, baseObservation([]));
    const pathA = livenessStatePath(root, 'workspace-a');
    const pathB = livenessStatePath(root, 'workspace-b');
    assert(pathA !== pathB, 'expected distinct per-workspace liveness state paths');
    fs.mkdirSync(path.join(issueMasterWorkspaceDirectory(root, 'workspace-a'), 'state-update.lock'), {
      recursive: true
    });
    updatePersistedLivenessState(root, 'workspace-b', (): LivenessState => ({
      ...initial,
      boardFingerprint: 'workspace-b'
    }));
    assert(
      readPersistedLivenessState(root, 'workspace-b')?.boardFingerprint === 'workspace-b' &&
        readPersistedLivenessState(root, 'workspace-a') === null,
      'expected a held workspace-a state lock to leave workspace-b writes uncontended and isolated'
    );
    assertThrows(
      () => updatePersistedLivenessState(root, 'workspace-a', (): LivenessState => initial),
      'Timed out acquiring liveness state update lock'
    );
    fs.rmdirSync(path.join(issueMasterWorkspaceDirectory(root, 'workspace-a'), 'state-update.lock'));
    updatePersistedLivenessState(root, 'workspace-a', (): LivenessState => initial);
    assert(
      readPersistedLivenessState(root, 'workspace-a')?.boardFingerprint === initial.boardFingerprint &&
        readPersistedLivenessState(root, 'workspace-b')?.boardFingerprint === 'workspace-b',
      'expected workspace state files to persist independently under one control root'
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
}

export async function runLivenessDiagnosticsSelfTests(
  entryPath: string,
  deliveredDeadman: LivenessState
): Promise<void> {
  assertDiagnosticsParsing();
  assertCommandRetryBoundaries();
  assertRunStatusBoundaries();
  assertLivenessStateInvariants(deliveredDeadman);
  assertDiagnosticsLimits();
  await assertSerializedStateUpdates(entryPath);
  assertWorkspaceScopedPersistence();
}
