#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { LockOwner } from '../../adoption-lock-policy';
import { sessionLockIdentity } from '../../adoption-lock-policy';
import { DiagnosticsOperationError } from '../../diagnostics-boundaries';
import { diagnosticsRunDirectory, diagnosticsRunStartedAtMs } from '../../diagnostics-rendering';
import { passBoundaryRecordFixture } from '../../diagnostics-self-test-fixtures';
import { DIAGNOSTICS_RUN_FILE_LIMIT } from '../../driver-model';
import type { DiagnosticsRunExemption } from '../../node-runtime';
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

function runRetentionSuiteBody(root: string): void {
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

  const initialized = initializeDiagnosticsRun(retentionRoot, 'workspace-1');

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
}

// Concurrent initializers compute the same aged-out tail and race the renames; the losers must
// treat a vanished source as already archived instead of dying, while a real rename failure still
// surfaces with its operation context.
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
  initializeDiagnosticsRunWithFilesystem(raceRoot, 'workspace-1', { ...fs, renameSync: racedRename });
  const survivors = fs.readdirSync(raceDirectory);
  assert(
    !survivors.includes(`${retentionTimestamp}-0000900000.jsonl`) &&
      !survivors.includes(`${retentionTimestamp}-0000900001.jsonl`),
    `expected the rename-race loser to continue archiving the rest of the tail, got ${survivors.join('|')}`
  );
  for (let index = 0; index < 2; index += 1) {
    const fileName = `${retentionTimestamp}-${String(910000 + index).padStart(10, '0')}.jsonl`;
    fs.writeFileSync(path.join(raceDirectory, fileName), '', 'utf8');
  }
  const brokenRename = (): void => {
    const error = new Error('EPERM: rename fixture') as NodeJS.ErrnoException;
    error.code = 'EPERM';
    throw error;
  };
  try {
    initializeDiagnosticsRunWithFilesystem(raceRoot, 'workspace-1', { ...fs, renameSync: brokenRename });
    throw new Error('Expected a non-ENOENT archive rename failure to surface');
  } catch (error) {
    assert(
      error instanceof DiagnosticsOperationError && error.operation === 'archive diagnostics file',
      `expected a contextual archive failure for a non-ENOENT rename error, got ${error instanceof Error ? error.message : typeof error}`
    );
  }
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
    exemption: { runId: foreignRunId, pid: 808080, startedAtMs: diagnosticsRunStartedAtMs(foreignRunId) }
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
    initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, { kind: 'prune', exemption: hostExemption });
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
    initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, { kind: 'prune', exemption: splitExemption });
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

  initializeDiagnosticsRunWithFilesystem(hostRoot, 'workspace-1', fs, { kind: 'prune', exemption: null });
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
