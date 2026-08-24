import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { pathToFileURL } from 'node:url';
import { pendingQuestionFileName, processTableCommand } from '../pair-orchestrator';
import { parseLivenessState } from './liveness-codec';
import type { BoardObservation, DriverObservation } from './liveness-model';
import { BoundaryParseError, CommandExecutionError } from './liveness-model';
import { deriveHealth, nextState, targetFingerprint } from './liveness-policy';
import { renderLivenessState } from './liveness-persistence';
import {
  assertProcessCwdOwnership,
  assertTopologyRootNormalization,
  assertWorkspaceClassification
} from './liveness-ownership-self-test';
import {
  assert,
  assertBoundaryFailure,
  assertOwnershipResolver,
  assertObservationHealthPersistence,
  declaration,
  processFixture,
  twoWorkspaceSnapshotRaw
} from './liveness-registry-self-test-fixtures';
import { baseObservation, FIXTURE_WORKSPACE_ID, knownV1Fixture } from './liveness-self-test-fixtures';
import {
  decodeSessionRegistrySegment,
  encodeSessionRegistrySegment,
  parseSessionDeclaration,
  parseSessionRegistrationJournalEntry,
  renderSessionDeclaration,
  renderSessionRegistrationJournalEntry
} from './session-registry-codec';
import {
  appendSessionRegistrationJournalEntry,
  claimantMatchesProcess,
  classifySessionDeclarations,
  classifyWithRecognitionFallback,
  readSessionDeclarations,
  readSessionRegistrationJournal,
  writeSessionDeclaration
} from './session-registry-persistence';
import {
  SESSION_REGISTRATION_JOURNAL_PROTOCOL,
  SESSION_REGISTRY_PROTOCOL,
  type SessionDeclaration,
  type SessionRegistrationJournalEntry
} from './session-registry-model';
import {
  observeProcessTable,
  PROCESS_OBSERVATION_ATTEMPTS,
  selectDurableClaudeClaimant
} from './session-registry-process';
import { observeBoard } from './liveness-observation';
import type { ObservationEffects } from './liveness-model';

function assertCodecAndPathBoundaries(successor: SessionDeclaration): void {
  assert(
    parseSessionDeclaration(renderSessionDeclaration(successor), 'fixture').sessionId === 'successor',
    'expected registry round trip'
  );
  assertBoundaryFailure(
    () => parseSessionDeclaration(JSON.stringify({ protocol: 'session-registry/v2', ...successor }), 'future'),
    'expected unknown registry protocol refusal'
  );
  assertBoundaryFailure(
    () =>
      parseSessionDeclaration(
        JSON.stringify({ protocol: SESSION_REGISTRY_PROTOCOL, ...successor, extra: true }),
        'extra'
      ),
    'expected extra registry field refusal'
  );
  assertBoundaryFailure(
    () =>
      parseSessionDeclaration(
        JSON.stringify({ protocol: SESSION_REGISTRY_PROTOCOL, ...successor, claimantExecutable: undefined }),
        'missing'
      ),
    'expected missing registry field refusal'
  );
  const encoded = encodeSessionRegistrySegment('../workspace/pane');
  assert(!encoded.includes('.') && !encoded.includes('/'), 'expected traversal-safe registry segment');
  assert(decodeSessionRegistrySegment(encoded) === '../workspace/pane', 'expected safe segment round trip');
  assertBoundaryFailure(
    () => decodeSessionRegistrySegment('../workspace'),
    'expected unchecked traversal segment refusal'
  );
}

function registrationJournalEntry(sessionId: string, attemptedAt: string): SessionRegistrationJournalEntry {
  return {
    protocol: SESSION_REGISTRATION_JOURNAL_PROTOCOL,
    source: 'session-start',
    sessionId,
    workspaceId: 'workspace-a',
    paneId: 'pane-a',
    attemptedAt,
    result: 'registered',
    failureCategory: null,
    message: null
  };
}

async function assertConcurrentJournalAppends(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'session-registration-journal-'));
  const moduleUrl = pathToFileURL(path.resolve(import.meta.dir, 'session-registry-persistence.ts')).href;
  const entries = [
    registrationJournalEntry('journal-concurrent-a', '2026-08-01T00:00:02.000Z'),
    registrationJournalEntry('journal-concurrent-b', '2026-08-01T00:00:03.000Z')
  ];
  try {
    const children = entries.map((entry) => {
      const request = { controlRoot: root, entry, timeoutMs: 2_000 };
      const source = `import { appendSessionRegistrationJournalEntry } from ${JSON.stringify(moduleUrl)}; appendSessionRegistrationJournalEntry(${JSON.stringify(request)});`;
      return Bun.spawn({ cmd: [process.execPath, '-e', source], stdout: 'pipe', stderr: 'pipe', windowsHide: true });
    });
    const statuses = await Promise.all(children.map((child) => child.exited));
    const errors = await Promise.all(children.map((child) => new Response(child.stderr).text()));
    assert(
      statuses.every((status) => status === 0),
      `expected concurrent journal appends to succeed: ${errors.join('|')}`
    );
    const written = readSessionRegistrationJournal({ controlRoot: root, tuple: entries[0] });
    assert(
      written.length === 2 &&
        written
          .map((entry) => entry.sessionId)
          .sort()
          .join('|') === 'journal-concurrent-a|journal-concurrent-b',
      'expected both concurrent journal appends to survive'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function assertRegistrationJournalBoundaries(): Promise<void> {
  const entry = registrationJournalEntry('journal-round-trip', '2026-08-01T00:00:01.000Z');
  const rendered = renderSessionRegistrationJournalEntry(entry);
  assert(!rendered.endsWith('\n'), 'expected journal render without a trailing newline');
  assert(
    JSON.stringify(parseSessionRegistrationJournalEntry(rendered, 'round-trip')) === JSON.stringify(entry),
    'expected registration journal round trip'
  );
  assertBoundaryFailure(
    () => parseSessionRegistrationJournalEntry(JSON.stringify({ ...entry, extra: true }), 'extra-journal-field'),
    'expected extra registration journal field refusal'
  );
  assertBoundaryFailure(
    () =>
      parseSessionRegistrationJournalEntry(JSON.stringify({ ...entry, message: undefined }), 'missing-journal-field'),
    'expected missing registration journal field refusal'
  );

  const boundedRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'session-registration-journal-bound-'));
  try {
    for (let index = 0; index < 51; index += 1) {
      appendSessionRegistrationJournalEntry({
        controlRoot: boundedRoot,
        entry: registrationJournalEntry(`journal-${index}`, `2026-08-01T00:00:${String(index).padStart(2, '0')}.000Z`),
        timeoutMs: 2_000
      });
    }
    const retained = readSessionRegistrationJournal({ controlRoot: boundedRoot, tuple: entry });
    const expected = Array.from({ length: 50 }, (_, index) => `journal-${index + 1}`);
    assert(
      retained.length === 50 && retained.map((item) => item.sessionId).join('|') === expected.join('|'),
      'expected the registration journal to retain the newest 50 entries in order'
    );
  } finally {
    fs.rmSync(boundedRoot, { recursive: true, force: true });
  }

  const coexistRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'session-registration-journal-coexist-'));
  const first = declaration('journal-declaration-a', '2026-08-01T00:00:01.000Z');
  const second = declaration('journal-declaration-b', '2026-08-01T00:00:02.000Z');
  try {
    writeSessionDeclaration(coexistRoot, first, 2_000);
    writeSessionDeclaration(coexistRoot, second, 2_000);
    appendSessionRegistrationJournalEntry({
      controlRoot: coexistRoot,
      entry,
      timeoutMs: 2_000
    });
    const declarations = readSessionDeclarations(coexistRoot, first);
    assert(
      declarations.length === 2 &&
        declarations
          .map((item) => item.sessionId)
          .sort()
          .join('|') === 'journal-declaration-a|journal-declaration-b',
      'expected the journal file to be ignored by declaration reads'
    );
  } finally {
    fs.rmSync(coexistRoot, { recursive: true, force: true });
  }

  await assertConcurrentJournalAppends();
}

function assertSelectionRules(predecessor: SessionDeclaration, successor: SessionDeclaration): void {
  const selected = classifySessionDeclarations([predecessor, successor], (): boolean => true);
  assert(
    selected.kind === 'selected' && selected.declaration.sessionId === 'successor',
    'expected clear successor selection'
  );
  const older = declaration('older', '2026-07-31T23:59:59.000Z');
  const ordered = classifySessionDeclarations([successor, older, predecessor], (): boolean => true);
  assert(ordered.kind === 'selected' && ordered.declaration.sessionId === 'successor', 'expected older claim to lose');
  const ambiguous = classifySessionDeclarations(
    [predecessor, declaration('nested', '2026-08-01T00:00:01.000Z', 10)],
    (): boolean => true
  );
  assert(ambiguous.kind === 'ambiguous-claimant', 'expected distinct claimant ambiguity');
  const tied = classifySessionDeclarations(
    [successor, declaration('successor', successor.declaredAt), declaration('tied', successor.declaredAt)],
    (): boolean => true
  );
  assert(tied.kind === 'ambiguous-claimant', 'expected latest timestamp tie to fail closed');
  const mismatch = classifySessionDeclarations([predecessor], (): boolean => false);
  assert(mismatch.kind === 'claimant-mismatch', 'expected claimant mismatch');
  const recognitionSelected = classifyWithRecognitionFallback(
    [predecessor],
    (): boolean => false,
    predecessor.sessionId
  );
  assert(
    recognitionSelected.kind === 'selected' && recognitionSelected.declaration.sessionId === predecessor.sessionId,
    'expected dead-claimant declaration with matching Herdr recognition to select'
  );
  const recognitionUnknown = classifyWithRecognitionFallback([predecessor], (): boolean => false, 'someone-else');
  assert(recognitionUnknown.kind === 'claimant-mismatch', 'expected unknown recognized session to stay mismatched');
  const recognitionAbsent = classifyWithRecognitionFallback([predecessor], (): boolean => false, null);
  assert(recognitionAbsent.kind === 'claimant-mismatch', 'expected null recognition to stay mismatched');
  const recognitionIgnored = classifyWithRecognitionFallback(
    [predecessor, successor],
    (): boolean => true,
    predecessor.sessionId
  );
  assert(
    recognitionIgnored.kind === 'selected' && recognitionIgnored.declaration.sessionId === 'successor',
    'expected live-claimant classification to ignore the recognition fallback'
  );
}

function assertProcessBoundaries(predecessor: SessionDeclaration): void {
  const claimant = selectDurableClaudeClaimant(processFixture(), 30);
  assert(claimant?.pid === 10 && claimant.executable === '/usr/bin/claude', 'expected durable Claude claimant');
  assert(
    selectDurableClaudeClaimant({ rows: [{ pid: 30, parentPid: 1, startedAt: 'hook', executable: 'claude' }] }, 30) ===
      null,
    'expected hook process rejection'
  );
  assert(
    selectDurableClaudeClaimant(
      {
        rows: [
          { pid: 30, parentPid: 20, startedAt: 'job', executable: 'bun' },
          { pid: 20, parentPid: 1, startedAt: 'shell', executable: 'bash' }
        ]
      },
      30
    ) === null,
    'expected inherited background job without a claimant to fail closed'
  );
  assertBoundaryFailure(
    () =>
      selectDurableClaudeClaimant(
        {
          rows: [
            { pid: 30, parentPid: 20, startedAt: 'hook', executable: 'bun' },
            { pid: 20, parentPid: 30, startedAt: 'shell', executable: 'bash' }
          ]
        },
        30
      ),
    'expected process ancestry cycle refusal'
  );
  assert(!claimantMatchesProcess(predecessor, undefined), 'expected dead claimant refusal');
  assert(
    !claimantMatchesProcess(predecessor, { pid: 9, startedAt: 'reused', executable: 'claude' }),
    'expected reused pid refusal'
  );
  assert(
    !claimantMatchesProcess(predecessor, { pid: 9, startedAt: predecessor.claimantStartedAt, executable: 'other' }),
    'expected executable mismatch refusal'
  );
}

function assertProcessTableParsing(): void {
  const rejectWarn = (line: string): void => {
    throw new Error(`unexpected process observation warning: ${line}`);
  };
  const posix = observeProcessTable(
    {
      warn: rejectWarn,
      run: (request): string => {
        assert(request.timeoutMs === 5_000, 'expected bounded POSIX process observation');
        return ' 30 20 Fri Aug  1 00:00:00 2026 bun\n 20 10 Fri Aug  1 00:00:00 2026 bash\n';
      }
    },
    'linux'
  );
  assert(posix.rows.length === 2 && posix.rows[0].parentPid === 20, 'expected POSIX process-table parse');
  const windows = observeProcessTable(
    {
      warn: rejectWarn,
      run: (request): string => {
        assert(request.timeoutMs === 5_000, 'expected bounded Windows process observation');
        return JSON.stringify({
          ProcessId: 30,
          ParentProcessId: 20,
          CreationDate: '2026-08-01T00:00:00.000Z',
          Name: 'claude.exe'
        });
      }
    },
    'win32'
  );
  assert(windows.rows[0].executable === 'claude.exe', 'expected Windows process-table parse');
  let parseRuns = 0;
  assertBoundaryFailure(
    () =>
      observeProcessTable(
        {
          warn: rejectWarn,
          run: (): string => {
            parseRuns += 1;
            return JSON.stringify({
              ProcessId: 30,
              ParentProcessId: 20,
              CreationDate: '2026-08-01T00:00:00.000Z',
              Name: 'claude.exe',
              Extra: true
            });
          }
        },
        'win32'
      ),
    'expected extra Windows process field refusal'
  );
  assert(parseRuns === 1, 'expected no retry on a parse refusal');
}

function assertProcessTableRetries(): void {
  let timedOut = false;
  let exhaustedRuns = 0;
  const exhaustedWarnings: string[] = [];
  try {
    observeProcessTable({
      warn: (line): void => {
        exhaustedWarnings.push(line);
      },
      run: (request): string => {
        exhaustedRuns += 1;
        throw new CommandExecutionError(request, null, '', '', 'timed out');
      }
    });
  } catch (error) {
    timedOut = error instanceof CommandExecutionError && error.request.timeoutMs === 5_000;
  }
  assert(timedOut, 'expected typed process observation timeout');
  assert(exhaustedRuns === PROCESS_OBSERVATION_ATTEMPTS, 'expected every observation attempt before raising');
  assert(
    exhaustedWarnings.length === PROCESS_OBSERVATION_ATTEMPTS - 1 &&
      exhaustedWarnings.every((line) => line.includes('"boundary":"process-table"')),
    'expected a structured warning per failed non-final attempt'
  );
  let transientRuns = 0;
  const transientWarnings: string[] = [];
  const recovered = observeProcessTable(
    {
      warn: (line): void => {
        transientWarnings.push(line);
      },
      run: (request): string => {
        transientRuns += 1;
        if (transientRuns === 1)
          throw new CommandExecutionError(request, null, '', '', 'spawnSync powershell ETIMEDOUT');
        return JSON.stringify({
          ProcessId: 30,
          ParentProcessId: 20,
          CreationDate: '2026-08-01T00:00:00.000Z',
          Name: 'claude.exe'
        });
      }
    },
    'win32'
  );
  assert(recovered.rows[0].pid === 30, 'expected recovery after a transient observation timeout');
  assert(transientRuns === 2 && transientWarnings.length === 1, 'expected one warned retry before recovery');
  assert(processTableCommand('win32', 900).command === 'powershell', 'expected Windows process command fixture');
}

// Regression pin for the 2026-08-22 fixer-watchdog death: a load-killed enumeration flushed a
// truncated JSON stream that exited clean, and the parse failure escaped the retry loop.
function assertTornObservationRetries(): void {
  const whole = JSON.stringify({
    ProcessId: 30,
    ParentProcessId: 20,
    CreationDate: '2026-08-01T00:00:00.000Z',
    Name: 'claude.exe'
  });
  let tornRuns = 0;
  const tornWarnings: string[] = [];
  const recovered = observeProcessTable(
    {
      warn: (line): void => {
        tornWarnings.push(line);
      },
      run: (): string => {
        tornRuns += 1;
        return tornRuns === 1 ? whole.slice(0, 12) : whole;
      }
    },
    'win32'
  );
  assert(recovered.rows[0].pid === 30, 'expected recovery after a torn observation stream');
  assert(tornRuns === 2 && tornWarnings.length === 1, 'expected one warned retry after the torn stream');
  let exhaustedTornRuns = 0;
  let raised = false;
  try {
    observeProcessTable(
      {
        warn: () => {},
        run: (): string => {
          exhaustedTornRuns += 1;
          return whole.slice(0, 12);
        }
      },
      'win32'
    );
  } catch (error) {
    raised = error instanceof BoundaryParseError;
  }
  assert(raised, 'expected a persistently torn stream to raise the boundary error');
  assert(exhaustedTornRuns === PROCESS_OBSERVATION_ATTEMPTS, 'expected every attempt against a torn stream');
}

function assertSingleLaneBoardObservation(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-lane-scope-'));
  try {
    assert(
      Bun.spawnSync({ cmd: ['git', 'init'], cwd: root, windowsHide: true }).exitCode === 0,
      'expected lane-scope git initialization'
    );
    fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
    fs.writeFileSync(
      path.join(root, 'issues', 'config.yaml'),
      'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
      'utf8'
    );
    const markerDirectory = path.join(root, 'issues', 'open', '.pending-questions');
    fs.mkdirSync(markerDirectory, { recursive: true });
    fs.writeFileSync(path.join(markerDirectory, pendingQuestionFileName('pane-b')), '{', 'utf8');
    const effects: ObservationEffects = {
      now: (): string => '2026-08-01T00:00:00.000Z',
      observeClaimantProcesses: () => [],
      readSessionDeclarations: () => [],
      readText: (filePath: string): never => {
        throw new Error(`unexpected lane-scope text read ${filePath}`);
      },
      readTargetStatus: (): never => {
        throw new Error('unexpected lane-scope target status read');
      },
      resolveGitRoot: (): string => root,
      resolveProcessCwd: (): string => root,
      runHerdr: (args): string => {
        if (args.length === 2 && args[0] === 'api' && args[1] === 'snapshot') return twoWorkspaceSnapshotRaw(root);
        throw new Error(`unexpected lane-scope command ${JSON.stringify(args)}`);
      }
    };
    const observation = observeBoard(root, 'workspace-a', null, effects);
    assert(
      Object.keys(observation.lanes).join(',') === 'workspace-a' &&
        observation.lanes['workspace-a'].issueMaster.selection === 'matched',
      'expected board observation to build exactly the scoped workspace lane'
    );
    assert(
      observation.health.kind === 'degraded' &&
        observation.health.reasons.some((reason) => reason.includes('pending-question-marker')),
      'expected a malformed marker to degrade the board observation with marker evidence'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

async function assertConcurrentAtomicWrites(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'session-registry-'));
  const moduleUrl = pathToFileURL(path.resolve(import.meta.dir, 'session-registry-persistence.ts')).href;
  const declarations = [
    declaration('concurrent-a', '2026-08-01T00:00:02.000Z'),
    declaration('concurrent-b', '2026-08-01T00:00:03.000Z')
  ];
  try {
    const children = declarations.map((entry) => {
      const source = `import { writeSessionDeclaration } from ${JSON.stringify(moduleUrl)}; writeSessionDeclaration(${JSON.stringify(root)}, ${JSON.stringify(entry)}, 2000);`;
      return Bun.spawn({ cmd: [process.execPath, '-e', source], stdout: 'pipe', stderr: 'pipe', windowsHide: true });
    });
    const statuses = await Promise.all(children.map((child) => child.exited));
    const errors = await Promise.all(children.map((child) => new Response(child.stderr).text()));
    assert(
      statuses.every((status) => status === 0),
      `expected concurrent writes to succeed: ${errors.join('|')}`
    );
    const written = readSessionDeclarations(root, declarations[0]);
    assert(written.length === 2, 'expected two complete immutable concurrent candidates');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function assertV1RepositoryHealthConversion(): void {
  const current = nextState(null, baseObservation([]));
  const v1 = knownV1Fixture(current);
  const degradedDriver = {
    kind: 'degraded' as const,
    coverage: [],
    cursor: null,
    pid: 77,
    reason: 'degraded:driver-fixture',
    runId: 'driver-run'
  };
  const deadConverted = parseLivenessState(
    JSON.stringify({
      ...v1,
      issueMaster: {
        selection: 'absent',
        paneId: null,
        revision: null,
        sessionId: null,
        stateChangeSeq: null,
        status: null,
        tabId: null
      },
      activityFingerprint: null,
      lastActivityAt: null,
      driver: degradedDriver,
      health: { kind: 'dead', reasons: ['absent', 'degraded:driver-fixture', 'degraded:target-fixture'] }
    }),
    'dead-v1'
  );
  assert(
    deadConverted.health.kind === 'degraded' &&
      deadConverted.health.reasons.join('|') === 'degraded:driver-fixture|degraded:target-fixture',
    'expected v1 dead lane evidence to cold start without dropping repository degradation'
  );
  const ambiguousConverted = parseLivenessState(
    JSON.stringify({
      ...v1,
      issueMaster: {
        selection: 'duplicate-tabs',
        paneId: null,
        revision: null,
        sessionId: null,
        stateChangeSeq: null,
        status: null,
        tabId: null
      },
      activityFingerprint: null,
      lastActivityAt: null,
      health: { kind: 'ambiguous', reasons: ['degraded:target-fixture', 'duplicate-tabs'] }
    }),
    'ambiguous-v1'
  );
  assert(
    ambiguousConverted.health.kind === 'degraded' &&
      ambiguousConverted.health.reasons.join('|') === 'degraded:target-fixture',
    'expected v1 ambiguous lane evidence to cold start without dropping target degradation'
  );
  assertBoundaryFailure(
    () =>
      parseLivenessState(
        renderLivenessState({
          ...current,
          driver: { ...degradedDriver, outcomes: [] },
          health: { kind: 'ok', reasons: [] }
        }),
        'driver-reason-omission'
      ),
    'expected v2 aggregate health to require degraded driver evidence'
  );
}

function assertDominantHealthRoundTrip(): void {
  const driver: DriverObservation = {
    coverage: [],
    outcomes: [],
    cursor: null,
    kind: 'degraded',
    pid: 4,
    reason: 'degraded:driver-transport-unconfirmed',
    runId: 'run'
  };
  const targetReason = 'degraded:target-fixture';
  for (const kind of ['dead', 'ambiguous'] as const) {
    const base = baseObservation([], 'idle', driver);
    const laneReason = kind === 'dead' ? 'degraded:issue-master-absent' : 'degraded:issue-master-duplicate-tabs';
    const target = { ...base.targets[0], quietReason: targetReason };
    const targets = [{ ...target, targetFingerprint: targetFingerprint(target) }];
    const lanes: BoardObservation['lanes'] = {
      [FIXTURE_WORKSPACE_ID]: {
        degradedReasons: [laneReason],
        health: { kind, reasons: [laneReason] },
        identity: { kind: 'absent' },
        issueMaster: {
          paneId: null,
          revision: null,
          rootRefusal: null,
          selection: kind === 'dead' ? 'absent' : 'duplicate-tabs',
          sessionId: null,
          stateChangeSeq: null,
          status: null,
          tabId: null
        }
      }
    };
    const state = nextState(null, {
      ...base,
      driver,
      health: deriveHealth({ driver, lanes, targets }),
      lanes,
      targets
    });
    const expectedReasons = [`${FIXTURE_WORKSPACE_ID}:${laneReason}`, driver.reason, targetReason].sort().join('|');
    assert(
      state.health.kind === kind && state.health.reasons.join('|') === expectedReasons,
      `expected ${kind} health to retain lane, driver, and target reasons`
    );
    const parsed = parseLivenessState(renderLivenessState(state), `${kind}-health-roundtrip`);
    assert(
      parsed.health.kind === kind && parsed.health.reasons.join('|') === expectedReasons,
      `expected ${kind} health with degraded reasons to round trip`
    );
  }
}

export async function runLivenessRegistrySelfTests(): Promise<void> {
  const predecessor = declaration('predecessor', '2026-08-01T00:00:00.000Z');
  const successor = declaration('successor', '2026-08-01T00:00:01.000Z');
  assertCodecAndPathBoundaries(successor);
  await assertRegistrationJournalBoundaries();
  assertSelectionRules(predecessor, successor);
  assertProcessBoundaries(predecessor);
  assertProcessTableParsing();
  assertProcessTableRetries();
  assertTornObservationRetries();
  assertWorkspaceClassification();
  assertProcessCwdOwnership();
  assertTopologyRootNormalization();
  assertOwnershipResolver();
  assertSingleLaneBoardObservation();
  assertV1RepositoryHealthConversion();
  assertDominantHealthRoundTrip();
  assertObservationHealthPersistence();
  await assertConcurrentAtomicWrites();
  console.log('issue-master registry: self-test passed');
}
