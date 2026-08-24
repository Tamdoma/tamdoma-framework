#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { LockOwner } from '../../adoption-lock-policy';
import { sessionLockIdentity } from '../../adoption-lock-policy';
import { DiagnosticsOperationError } from '../../diagnostics-boundaries';
import { diagnosticsRunDirectory, diagnosticsRunStartedAtMs } from '../../diagnostics-rendering';
import { passBoundaryRecordFixture } from '../../diagnostics-self-test-fixtures';
import { DIAGNOSTICS_RUN_FILE_LIMIT } from '../../driver-model';
import type { DiagnosticsRetentionPosture, DiagnosticsRunExemption } from '../../node-runtime';
import {
  exemptFromDiagnosticsPruning,
  initializeDiagnosticsRun,
  initializeDiagnosticsRunWithFilesystem,
  resolveDiagnosticsRetentionPosture
} from '../../node-runtime';
import { normalizeFilesystemPath } from '../../pair-discovery';
import { assert } from '../../test-harness';
export function runRetentionDiagnosticsSelfTests(root: string): Promise<void> {
  return Promise.resolve().then(() => {
    // The production wrapper resolves its retention posture from the ambient session lock, and the
    // fixture roots here own no lock: a real HERDR_SOCKET_PATH would defer pruning. Pin the
    // no-session posture so the suite behaves the same inside and outside a Herdr pane.
    const previousSocketPath = process.env.HERDR_SOCKET_PATH;
    delete process.env.HERDR_SOCKET_PATH;
    try {
      runRetentionSuiteBody(root);
    } finally {
      if (previousSocketPath !== undefined) process.env.HERDR_SOCKET_PATH = previousSocketPath;
    }
  });
}

// Every fixture below mints run ids from invented pids, and some of them are real: pid 0 is the
// idle process and pid 4 is System, so the production liveness probe answers `live` for them and
// would skip exactly the files these cases expect to move. A fixture pid says nothing about a
// process, so the writer probe is pinned dead wherever a case asserts archiving happens, and the
// production default is proved separately against this process's own pid.
const fixtureWriterIsDead = (): boolean => false;
const prunePosture: DiagnosticsRetentionPosture = {
  kind: 'prune',
  exemption: null,
  writerIsLive: fixtureWriterIsDead
};

// Archiving is best-effort, but the directory the run file itself needs is not: a root that cannot
// hold one still fails startup, and it fails with the operation and path that name what went wrong.
function assertUncreatableDirectoryFailsStartup(root: string): void {
  const blockedRoot = path.join(root, 'blocked-root');
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(blockedRoot, 'not a directory', 'utf8');
  try {
    initializeDiagnosticsRun(path.join(blockedRoot, 'child'), 'workspace-1');
    throw new Error('Expected diagnostics directory creation failure');
  } catch (startupError) {
    assert(
      startupError instanceof DiagnosticsOperationError,
      `expected contextual diagnostics startup error, got ${startupError instanceof Error ? startupError.name : typeof startupError}`
    );
    assert(
      startupError.operation === 'create diagnostics directory' &&
        startupError.targetPath.includes('pair-orchestrator'),
      `expected startup operation/path context, got ${startupError.message}`
    );
  }
}

function runRetentionSuiteBody(root: string): void {
  assertUncreatableDirectoryFailsStartup(root);

  const retentionRoot = path.join(root, 'retention');

  const retentionDirectory = diagnosticsRunDirectory(retentionRoot, 'workspace-1');

  fs.mkdirSync(retentionDirectory, { recursive: true });

  const retentionTimestamp = '20260729T000000000Z';

  for (let index = 0; index < 12; index += 1) {
    const fileName = `${retentionTimestamp}-${String(index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(
      path.join(retentionDirectory, fileName),
      index === 0 ? `${JSON.stringify(passBoundaryRecordFixture('watch'))}\n` : '',
      'utf8'
    );
  }

  fs.writeFileSync(path.join(retentionDirectory, 'unrelated.jsonl'), '', 'utf8');
  fs.writeFileSync(path.join(retentionDirectory, `${retentionTimestamp}-0000000000.stderr.log`), 'boom', 'utf8');
  fs.writeFileSync(path.join(retentionDirectory, `${retentionTimestamp}-0000000005.stderr.log`), '', 'utf8');

  const initialized = initializeDiagnosticsRunWithFilesystem(retentionRoot, 'workspace-1', fs, prunePosture);

  const retained = fs.readdirSync(retentionDirectory).sort();

  assert(
    /^\d{8}T\d{9}Z-\d{10}$/.test(initialized.runId),
    `expected fixed-width UTC and process run id, got ${initialized.runId}`
  );

  assert(
    retained.length === 14,
    `expected ten completed diagnostics files, one unrelated file, one kept stderr log, the archive, and the active run, got ${retained.join('|')}`
  );

  const archived = fs.readdirSync(path.join(retentionDirectory, 'archive')).sort();
  assert(
    archived.join('|') ===
      [
        `${retentionTimestamp}-0000000000.jsonl`,
        `${retentionTimestamp}-0000000000.stderr.log`,
        `${retentionTimestamp}-0000000001.jsonl`
      ].join('|'),
    `expected aged-out journals and their stderr logs to move into archive, got ${archived.join('|')}`
  );

  assert(
    retained.includes(`${retentionTimestamp}-0000000005.stderr.log`),
    `expected the stderr log of a retained run to stay beside its journal, got ${retained.join('|')}`
  );

  assert(
    retained.includes(path.basename(initialized.filePath)),
    `expected active diagnostics file creation, got ${retained.join('|')}`
  );

  assert(
    retained.includes('unrelated.jsonl'),
    `expected unrelated JSONL to survive retention, got ${retained.join('|')}`
  );

  assert(
    !retained.includes(`${retentionTimestamp}-0000000000.jsonl`) &&
      !retained.includes(`${retentionTimestamp}-0000000001.jsonl`),
    `expected same-timestamp PID ties to prune the lower PIDs, including the boundary-record run, got ${retained.join('|')}`
  );

  assert(
    retained.includes(`${retentionTimestamp}-0000000002.jsonl`),
    `expected the deterministic PID cutoff survivor, got ${retained.join('|')}`
  );

  assertLiveHostExemption(root);
  assertExemptionResolution(root, retentionTimestamp);
  assertWorkspaceDisjointRetention(root, retentionTimestamp);
  assertConcurrentArchiveTolerance(root, retentionTimestamp);
  assertLiveWriterRunIsNeverArchived(root, retentionTimestamp);
  assertProductionProbeReadsRealProcesses(root, retentionTimestamp);
  assertArchiveNeverOverwritesAnExistingRun(root, retentionTimestamp);
}

// The lock exemption covers one run — the session lock owner's. Every other host writing into this
// shared directory is invisible to it, and moving a run its writer still holds is what made the EPERM
// permanent: on Windows the rename SUCCEEDS, the open handle follows the file into archive/, and the
// original path is then re-created by the next writer so every later startup renames onto a
// destination the first writer still owns. The run id carries its writer's pid, so a live pid is the
// evidence that stops it.
function assertLiveWriterRunIsNeverArchived(root: string, retentionTimestamp: string): void {
  const liveRoot = path.join(root, 'retention-live-writer');
  const liveDirectory = diagnosticsRunDirectory(liveRoot, 'workspace-1');
  fs.mkdirSync(liveDirectory, { recursive: true });
  // The live run sits between two dead ones past the limit, so an implementation that skipped the
  // whole tail rather than this one file would keep all three.
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 3; index += 1) {
    const fileName = `${retentionTimestamp}-${String(930000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(liveDirectory, fileName), '', 'utf8');
  }
  const livePid = 930001;
  const liveName = `${retentionTimestamp}-0000930001.jsonl`;
  const liveStderrName = `${retentionTimestamp}-0000930001.stderr.log`;
  fs.writeFileSync(path.join(liveDirectory, liveStderrName), 'still writing', 'utf8');
  const warnings = captureWarnings(() => {
    initializeDiagnosticsRunWithFilesystem(liveRoot, 'workspace-1', fs, {
      kind: 'prune',
      exemption: null,
      writerIsLive: (pid) => pid === livePid
    });
  });
  const remaining = fs.readdirSync(liveDirectory);
  assert(
    remaining.includes(liveName),
    `expected a run whose writer is still alive to stay out of archive/, got ${remaining.join('|')}`
  );
  // The handle that follows a renamed file is just as likely to be the stderr stream's, and the pair
  // is what makes a dead host's death readable: moving half of it loses the other half's context.
  assert(
    remaining.includes(liveStderrName),
    `expected a live writer's stderr log to stay beside its journal, got ${remaining.join('|')}`
  );
  assert(
    !remaining.includes(`${retentionTimestamp}-0000930000.jsonl`) &&
      !remaining.includes(`${retentionTimestamp}-0000930002.jsonl`),
    `expected one live writer not to strand the dead runs around it, got ${remaining.join('|')}`
  );
  // Silent by design: the live host's own run is skipped on every pass, so reporting it would bury
  // the archive failures this channel exists to surface.
  assert(warnings.length === 0, `expected skipping a live writer's run to be silent, got ${warnings.join('|')}`);
}

// A fixture pid says nothing about a process, and the cases above pin the probe precisely because
// some invented pids are real. That pinning is also what would hide a default wired to nothing, so
// the production entrypoint is proved against the one pid this suite can prove is alive: its own.
function assertProductionProbeReadsRealProcesses(root: string, retentionTimestamp: string): void {
  const probeRoot = path.join(root, 'retention-real-probe');
  const probeDirectory = diagnosticsRunDirectory(probeRoot, 'workspace-1');
  fs.mkdirSync(probeDirectory, { recursive: true });
  const selfName = `${retentionTimestamp}-${String(process.pid).padStart(10, '0')}.jsonl`;
  fs.writeFileSync(path.join(probeDirectory, selfName), '', 'utf8');
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 2; index += 1) {
    const fileName = `${retentionTimestamp}-${String(940000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(probeDirectory, fileName), '', 'utf8');
  }
  initializeDiagnosticsRun(probeRoot, 'workspace-1');
  assert(
    fs.readdirSync(probeDirectory).includes(selfName),
    `expected the production default probe to read a real live pid, got ${fs.readdirSync(probeDirectory).join('|')}`
  );
}

// Second-order half of the same defect: once a mis-archived run's writer exits, the stub left at the
// original path renames straight over the full journal already in archive/ and destroys it. Measured
// live at 396 B over 121,775 B. renameSync clobbers silently, and the archive is the only surviving
// evidence of why a dead host died, so an occupied destination must refuse rather than complete.
function assertArchiveNeverOverwritesAnExistingRun(root: string, retentionTimestamp: string): void {
  const clobberRoot = path.join(root, 'retention-clobber');
  const clobberDirectory = diagnosticsRunDirectory(clobberRoot, 'workspace-1');
  fs.mkdirSync(path.join(clobberDirectory, 'archive'), { recursive: true });
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 3; index += 1) {
    const fileName = `${retentionTimestamp}-${String(950000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(clobberDirectory, fileName), '', 'utf8');
  }
  const occupiedName = `${retentionTimestamp}-0000950001.jsonl`;
  const preservedBytes = `${JSON.stringify(passBoundaryRecordFixture('watch'))}\n`;
  fs.writeFileSync(path.join(clobberDirectory, 'archive', occupiedName), preservedBytes, 'utf8');
  fs.writeFileSync(path.join(clobberDirectory, occupiedName), 'stub', 'utf8');
  const warnings = captureWarnings(() => {
    initializeDiagnosticsRunWithFilesystem(clobberRoot, 'workspace-1', fs, prunePosture);
  });
  assert(
    fs.readFileSync(path.join(clobberDirectory, 'archive', occupiedName), 'utf8') === preservedBytes,
    'expected an occupied archive destination to keep its own bytes rather than take the stub that succeeded it'
  );
  const remaining = fs.readdirSync(clobberDirectory);
  assert(
    remaining.includes(occupiedName),
    `expected the refused source to stay in place instead of vanishing, got ${remaining.join('|')}`
  );
  assert(
    !remaining.includes(`${retentionTimestamp}-0000950000.jsonl`) &&
      !remaining.includes(`${retentionTimestamp}-0000950002.jsonl`),
    `expected one occupied destination not to strand the rest of the tail, got ${remaining.join('|')}`
  );
  assert(
    warnings.some((message) => message.includes('archive diagnostics file') && message.includes(occupiedName)),
    `expected the refused archive to be reported with its path, got ${warnings.join('|')}`
  );
}

// Concurrent initializers compute the same aged-out tail and race the renames; the losers must
// treat a vanished source as already archived instead of dying, and must do it silently — a
// vanished source is completion, so warning about it would train the operator to ignore the
// channel that reports real archive failures.
function assertConcurrentArchiveTolerance(root: string, retentionTimestamp: string): void {
  const raceRoot = path.join(root, 'retention-race');
  const raceDirectory = diagnosticsRunDirectory(raceRoot, 'workspace-1');
  fs.mkdirSync(raceDirectory, { recursive: true });
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 2; index += 1) {
    const fileName = `${retentionTimestamp}-${String(900000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(raceDirectory, fileName), '', 'utf8');
  }
  let raced = false;
  const racedRename = (oldPath: string, newPath: string): void => {
    fs.renameSync(oldPath, newPath);
    if (!raced) {
      raced = true;
      const error = new Error('ENOENT: rename race fixture') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      throw error;
    }
  };
  const raceWarnings = captureWarnings(() => {
    initializeDiagnosticsRunWithFilesystem(raceRoot, 'workspace-1', { ...fs, renameSync: racedRename }, prunePosture);
  });
  const survivors = fs.readdirSync(raceDirectory);
  assert(
    !survivors.includes(`${retentionTimestamp}-0000900000.jsonl`) &&
      !survivors.includes(`${retentionTimestamp}-0000900001.jsonl`),
    `expected the rename-race loser to continue archiving the rest of the tail, got ${survivors.join('|')}`
  );
  assert(
    raceWarnings.length === 0,
    `expected a vanished source to archive silently as completion, got ${raceWarnings.join('|')}`
  );
  assertArchiveFailureNeverKillsStartup(root, retentionTimestamp);
  assertUnlistableDirectoryNeverKillsStartup(root);
}

// A rename that cannot succeed must cost one file, never the host. This is the defect that killed
// 1,197 supervision hosts in 24.6 hours: Windows raises EPERM whenever a writer still holds the
// archived destination open, the catch tolerated only ENOENT, and the throw escaped through
// startup initialization on both the watch-supervisor and wake paths. Nothing cleared it, because
// the code that would have moved the source is the code that threw.
function assertArchiveFailureNeverKillsStartup(root: string, retentionTimestamp: string): void {
  const poisonRoot = path.join(root, 'archive-poison');
  const poisonDirectory = diagnosticsRunDirectory(poisonRoot, 'workspace-1');
  fs.mkdirSync(poisonDirectory, { recursive: true });
  // Three files past the retention limit, so the poisoned one sits between two that must still
  // move: an implementation that gave up on the whole tail would keep all three.
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 3; index += 1) {
    const fileName = `${retentionTimestamp}-${String(920000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(poisonDirectory, fileName), '', 'utf8');
  }
  const poisonedName = `${retentionTimestamp}-0000920001.jsonl`;
  const poisonedRename = (oldPath: string, newPath: string): void => {
    if (path.basename(oldPath) !== poisonedName) {
      fs.renameSync(oldPath, newPath);
      return;
    }
    const error = new Error('EPERM: operation not permitted, rename') as NodeJS.ErrnoException;
    error.code = 'EPERM';
    throw error;
  };
  const warnings = captureWarnings(() => {
    const run = initializeDiagnosticsRunWithFilesystem(
      poisonRoot,
      'workspace-1',
      { ...fs, renameSync: poisonedRename },
      prunePosture
    );
    assert(
      fs.existsSync(run.filePath),
      `expected an unarchivable file to still yield a usable diagnostics run, got ${run.filePath}`
    );
  });
  const remaining = fs.readdirSync(poisonDirectory);
  assert(
    remaining.includes(poisonedName),
    `expected the unarchivable source to stay in place, got ${remaining.join('|')}`
  );
  assert(
    !remaining.includes(`${retentionTimestamp}-0000920000.jsonl`) &&
      !remaining.includes(`${retentionTimestamp}-0000920002.jsonl`),
    `expected one unarchivable file not to strand the rest of the tail, got ${remaining.join('|')}`
  );
  assert(
    warnings.some((message) => message.includes('archive diagnostics file') && message.includes(poisonedName)),
    `expected the unarchived run to be reported with its operation and path, got ${warnings.join('|')}`
  );
}

// The listing is housekeeping too, so it carries the same contract: startup survives it. Writing
// the new run file stays fatal, which is what still surfaces a genuinely unusable directory.
function assertUnlistableDirectoryNeverKillsStartup(root: string): void {
  const unlistableRoot = path.join(root, 'archive-unlistable');
  fs.mkdirSync(diagnosticsRunDirectory(unlistableRoot, 'workspace-1'), { recursive: true });
  const unlistableReaddir = (): never => {
    const error = new Error('EBUSY: resource busy or locked, scandir') as NodeJS.ErrnoException;
    error.code = 'EBUSY';
    throw error;
  };
  const warnings = captureWarnings(() => {
    const run = initializeDiagnosticsRunWithFilesystem(
      unlistableRoot,
      'workspace-1',
      { ...fs, readdirSync: unlistableReaddir },
      prunePosture
    );
    assert(
      fs.existsSync(run.filePath),
      `expected an unlistable directory to still yield a usable diagnostics run, got ${run.filePath}`
    );
  });
  assert(
    warnings.some((message) => message.includes('list diagnostics directory')),
    `expected the unlistable directory to be reported, got ${warnings.join('|')}`
  );
}

function captureWarnings(body: () => void): readonly string[] {
  const warnings: string[] = [];
  const previousWarn = console.warn;
  console.warn = (...args: readonly unknown[]): void => {
    warnings.push(args.map((arg) => String(arg)).join(' '));
  };
  try {
    body();
  } finally {
    console.warn = previousWarn;
  }
  return warnings;
}

// Diagnostics runs are a per-workspace world: runs for workspaces A and B land in disjoint
// directories, and retention in A neither prunes nor exempts based on B's runs.
function assertWorkspaceDisjointRetention(root: string, retentionTimestamp: string): void {
  const disjointRoot = path.join(root, 'retention-workspaces');
  const directoryA = diagnosticsRunDirectory(disjointRoot, 'workspace-a');
  const directoryB = diagnosticsRunDirectory(disjointRoot, 'workspace-b');
  assert(directoryA !== directoryB, 'expected per-workspace diagnostics directories to be disjoint');
  fs.mkdirSync(directoryA, { recursive: true });
  fs.mkdirSync(directoryB, { recursive: true });
  const runA = initializeDiagnosticsRun(disjointRoot, 'workspace-a');
  const runB = initializeDiagnosticsRun(disjointRoot, 'workspace-b');
  assert(
    normalizeFilesystemPath(path.dirname(runA.filePath)) === normalizeFilesystemPath(directoryA) &&
      normalizeFilesystemPath(path.dirname(runB.filePath)) === normalizeFilesystemPath(directoryB),
    'expected each workspace run file to land in its own workspace directory'
  );
  const foreignRunId = `${retentionTimestamp}-0000808080`;
  fs.writeFileSync(path.join(directoryB, `${foreignRunId}.jsonl`), '', 'utf8');
  for (let index = 0; index < DIAGNOSTICS_RUN_FILE_LIMIT + 2; index += 1) {
    const fileName = `${retentionTimestamp}-${String(810000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(directoryA, fileName), '', 'utf8');
  }
  initializeDiagnosticsRunWithFilesystem(disjointRoot, 'workspace-a', fs, {
    kind: 'prune',
    exemption: { runId: foreignRunId, pid: 808080, startedAtMs: diagnosticsRunStartedAtMs(foreignRunId) },
    writerIsLive: fixtureWriterIsDead
  });
  assert(
    fs.readdirSync(directoryB).includes(`${foreignRunId}.jsonl`),
    "expected workspace A's retention to leave workspace B's runs untouched"
  );
  assert(
    !fs.readdirSync(directoryA).includes(`${retentionTimestamp}-0000810000.jsonl`),
    "expected workspace A's retention to prune its own oldest runs despite a foreign-workspace run id exemption"
  );
}

// The watch host outlives the short-lived workers that churn this directory, so its own run file must
// not age out of the newest-N window those workers keep refilling.
function assertLiveHostExemption(root: string): void {
  const hostRoot = path.join(root, 'retention-host');
  const hostDirectory = diagnosticsRunDirectory(hostRoot, 'workspace-1');
  fs.mkdirSync(hostDirectory, { recursive: true });

  const hostPid = 424242;
  const hostRunId = '20260729T000000000Z-0000424242';
  const hostFileName = `${hostRunId}.jsonl`;
  fs.writeFileSync(path.join(hostDirectory, hostFileName), '', 'utf8');
  const hostExemption: DiagnosticsRunExemption = {
    runId: null,
    pid: hostPid,
    startedAtMs: diagnosticsRunStartedAtMs(hostRunId)
  };

  const splitExemption = assertHostExemptionPredicates(
    path.join(hostDirectory, hostFileName),
    hostPid,
    hostRunId,
    hostExemption
  );

  for (let cycle = 0; cycle < 300; cycle += 1) {
    const workerName = `20260730T0000000${String(cycle % 10).padStart(2, '0')}Z-${String(500000 + cycle).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(hostDirectory, workerName), '', 'utf8');
    initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, {
      kind: 'prune',
      exemption: hostExemption,
      writerIsLive: fixtureWriterIsDead
    });
  }

  const hostRetained = fs.readdirSync(hostDirectory);
  assert(
    hostRetained.includes(hostFileName),
    `expected the live watch host diagnostics file to survive worker churn, got ${hostRetained.length} files`
  );
  assert(
    hostRetained.filter((entry) => entry !== hostFileName && entry !== 'archive').length ===
      DIAGNOSTICS_RUN_FILE_LIMIT + 1,
    `expected worker files to keep rotating within the retention limit, got ${hostRetained.length} files`
  );

  for (let cycle = 0; cycle < 30; cycle += 1) {
    initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, {
      kind: 'prune',
      exemption: splitExemption,
      writerIsLive: fixtureWriterIsDead
    });
  }
  assert(
    fs.readdirSync(hostDirectory).includes(hostFileName),
    'expected the supervisor-minted run file to survive churn under a worker lock owner'
  );

  initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, { kind: 'defer' });
  assert(
    fs.readdirSync(hostDirectory).includes(hostFileName),
    'expected a deferred retention posture to leave aged-out run files untouched'
  );

  initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, prunePosture);
  assert(
    !fs.readdirSync(hostDirectory).includes(hostFileName),
    'expected a dead owner run file to become prunable once the exemption stops applying'
  );
}

function assertHostExemptionPredicates(
  hostFilePath: string,
  hostPid: number,
  hostRunId: string,
  hostExemption: DiagnosticsRunExemption
): DiagnosticsRunExemption {
  assert(
    exemptFromDiagnosticsPruning(hostFilePath, hostExemption),
    'expected the live lock owner run file to be exempt from pruning'
  );
  assert(!exemptFromDiagnosticsPruning(hostFilePath, null), 'expected no exemption when the lock yields no live owner');
  assert(
    !exemptFromDiagnosticsPruning(hostFilePath, {
      runId: null,
      pid: hostPid + 1,
      startedAtMs: hostExemption.startedAtMs
    }),
    'expected a dead or foreign owner pid to leave its run file prunable'
  );
  assert(
    !exemptFromDiagnosticsPruning(hostFilePath, {
      runId: null,
      pid: hostPid,
      startedAtMs: diagnosticsRunStartedAtMs('20260730T000000000Z-0000424242')
    }),
    'expected a run file older than the live owner start to stay prunable after PID reuse'
  );
  // The run id is minted by the supervisor while the lock owner is the worker, so the declared
  // run id must exempt the file even when the owner pid and start time both disagree with it.
  const splitExemption: DiagnosticsRunExemption = {
    runId: hostRunId,
    pid: hostPid + 1,
    startedAtMs: hostExemption.startedAtMs + 2
  };
  assert(
    exemptFromDiagnosticsPruning(hostFilePath, splitExemption),
    'expected the declared run id to exempt the supervisor-minted run file for a worker lock owner'
  );
  assert(
    !exemptFromDiagnosticsPruning(hostFilePath, {
      runId: '20260730T000000000Z-0000424242',
      pid: hostPid,
      startedAtMs: hostExemption.startedAtMs
    }),
    'expected a foreign declared run id to leave the file prunable despite matching pid evidence'
  );
  return splitExemption;
}

// The exemption probe spawns a subprocess, so it must resolve once per initialization rather than
// once per deletion candidate.
function assertExemptionResolution(root: string, retentionTimestamp: string): void {
  const probeSocketPath = path.join(root, 'probe-session', 'herdr.sock');
  const probeTemporaryDirectory = path.join(root, 'probe-temp');
  const probeIdentity = sessionLockIdentity(probeSocketPath, probeTemporaryDirectory, 'workspace-1');
  fs.mkdirSync(probeIdentity.directory, { recursive: true });

  const probeExecRoot = path.join(root, 'retention-probe');
  const probeOwner: LockOwner = {
    pid: 700000,
    startedAt: '2026-07-29T00:00:00.000Z',
    sessionName: probeIdentity.sessionName,
    socketPath: probeIdentity.socketPath,
    workspaceId: 'workspace-1',
    execRoot: normalizeFilesystemPath(probeExecRoot),
    diagnosticsRunId: `${retentionTimestamp}-0000700000`,
    pairHostKind: 'watch',
    paneId: 'pane-driver',
    ownership: { kind: 'operator-shell-owned' }
  };
  fs.writeFileSync(path.join(probeIdentity.directory, 'owner.json'), `${JSON.stringify(probeOwner)}\n`, 'utf8');
  fs.mkdirSync(diagnosticsRunDirectory(probeExecRoot, 'workspace-1'), { recursive: true });
  for (let index = 0; index < 12; index += 1) {
    const fileName = `${retentionTimestamp}-${String(700000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(diagnosticsRunDirectory(probeExecRoot, 'workspace-1'), fileName), '', 'utf8');
  }

  const ownerPath = path.join(probeIdentity.directory, 'owner.json');
  const previousSocketPath = process.env.HERDR_SOCKET_PATH;
  process.env.HERDR_SOCKET_PATH = probeSocketPath;
  try {
    assertOwnerPosturePruning(probeExecRoot, probeTemporaryDirectory, probeOwner, ownerPath);
    assertIndeterminateOwnerDefer(probeExecRoot, probeTemporaryDirectory, probeOwner, ownerPath);
  } finally {
    if (previousSocketPath === undefined) delete process.env.HERDR_SOCKET_PATH;
    else process.env.HERDR_SOCKET_PATH = previousSocketPath;
  }

  delete process.env.HERDR_SOCKET_PATH;
  try {
    const withoutSocket = resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
      temporaryDirectory: probeTemporaryDirectory,
      processStartedAt: () => undefined
    });
    assert(
      withoutSocket.kind === 'prune' && withoutSocket.exemption === null,
      'expected a missing HERDR_SOCKET_PATH to yield no exemption instead of throwing'
    );
  } finally {
    if (previousSocketPath !== undefined) process.env.HERDR_SOCKET_PATH = previousSocketPath;
  }
}

function assertOwnerPosturePruning(
  probeExecRoot: string,
  probeTemporaryDirectory: string,
  probeOwner: LockOwner,
  ownerPath: string
): void {
  let probeCalls = 0;
  const resolved = resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
    temporaryDirectory: probeTemporaryDirectory,
    processStartedAt: (pid): string | undefined => {
      probeCalls += 1;
      return pid === probeOwner.pid ? probeOwner.startedAt : undefined;
    }
  });
  assert(
    resolved.kind === 'prune' && resolved.exemption?.pid === probeOwner.pid,
    `expected the live local lock owner to resolve an exemption, got ${JSON.stringify(resolved)}`
  );
  assert(
    resolved.kind === 'prune' && resolved.exemption?.runId === probeOwner.diagnosticsRunId,
    `expected the resolved exemption to carry the owner's declared run id, got ${JSON.stringify(resolved)}`
  );
  assert(
    probeCalls === 1,
    `expected the started-at probe to run once per initialization regardless of how many run files are present, got ${probeCalls}`
  );

  // A transient started-at probe mismatch reads as a stale owner; the declared run id must stay
  // exempt so one failed probe in a short-lived initializer cannot prune live driver coverage.
  const stalePosture = resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
    temporaryDirectory: probeTemporaryDirectory,
    processStartedAt: () => 'start-other'
  });
  assert(
    stalePosture.kind === 'prune' && stalePosture.exemption?.runId === probeOwner.diagnosticsRunId,
    `expected a stale owner to keep its declared run id exempt, got ${JSON.stringify(stalePosture)}`
  );

  fs.writeFileSync(ownerPath, `${JSON.stringify({ ...probeOwner, diagnosticsRunId: null })}\n`, 'utf8');
  const staleWithoutRunId = resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
    temporaryDirectory: probeTemporaryDirectory,
    processStartedAt: () => 'start-other'
  });
  assert(
    staleWithoutRunId.kind === 'prune' && staleWithoutRunId.exemption === null,
    'expected a stale owner without a declared run id to yield no exemption (pid fallback is live-only)'
  );
}

// Lock reclaim removes owner.json before rewriting it, so an initializer that reads inside that
// window (or catches a torn record) must defer pruning instead of treating the driver as dead.
function assertIndeterminateOwnerDefer(
  probeExecRoot: string,
  probeTemporaryDirectory: string,
  probeOwner: LockOwner,
  ownerPath: string
): void {
  fs.rmSync(ownerPath);
  assert(
    resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
      temporaryDirectory: probeTemporaryDirectory,
      processStartedAt: () => 'start-other'
    }).kind === 'defer',
    'expected an absent owner record to defer pruning rather than treat the driver as dead'
  );
  fs.writeFileSync(ownerPath, '{not-json', 'utf8');
  assert(
    resolveDiagnosticsRetentionPosture(probeExecRoot, 'workspace-1', {
      temporaryDirectory: probeTemporaryDirectory,
      processStartedAt: () => 'start-other'
    }).kind === 'defer',
    'expected an unreadable owner record to defer pruning rather than treat the driver as dead'
  );
  fs.writeFileSync(ownerPath, `${JSON.stringify(probeOwner)}\n`, 'utf8');
}
