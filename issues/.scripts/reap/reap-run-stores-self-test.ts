#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { reapExecutionEffects, runReapWithGitEffects } from '../reap';
import { artifactTargetKey, groundingManifestDirectory, recordArtifact, type ArtifactTarget } from '../lifecycle';
import {
  childRegistryDirectory,
  childRegistryTargetDirectory,
  implementationFootprintDirectory,
  implementationFootprintTargetDirectory
} from '../pair-orchestrator';
import { taskRecoveryDirectory, taskRecoveryTargetDirectory } from '../task-recovery';
import { drillDirectory } from '../drill/drill-store';
import { mergeReplayDirectory, mergeReplayTargetDirectory } from '../merge-replay-provenance';
import { mergeFinalizeReceiptDirectory } from '../merge-finalize';
import {
  verificationDirectory,
  verificationLedger,
  verificationOutputPath,
  writeVerificationLedger
} from '../verification';
import type { ReapCandidate, ReapReport, ReapRuntimeEffects, RunStore } from './reap-model';
import { assert, herdrSnapshot } from './reap-self-test-fixtures';

const ISSUE_ORPHAN: ArtifactTarget = { target: 'issue', slug: 'orphan' };
const ISSUE_LIVE_FOLDER = { target: 'issue', slug: 'live-folder' } as const;
const ISSUE_LIVE_RECORD: ArtifactTarget = { target: 'issue', slug: 'live-record' };
const SERIES_ORPHAN_LEAF: ArtifactTarget = { target: 'series', series: 'batch', leaf: 'leaf-a' };
const SERIES_LIVE_LEAF: ArtifactTarget = { target: 'series', series: 'batch', leaf: 'leaf-b' };
const UNDECODABLE_SEGMENT = 'issue%zz-broken';
const CHILD_REGISTRY_DIGEST = 'a'.repeat(64);

function writePacket(root: string, segment: string, semanticStep: string): void {
  const directory = path.join(taskRecoveryDirectory(root), segment);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, `${semanticStep}.json`), '{"protocol":"task-recovery/v1"}', 'utf8');
}

function writeTargetPacket(root: string, target: ArtifactTarget, semanticStep: string): void {
  writePacket(root, path.basename(taskRecoveryTargetDirectory(root, artifactTargetKey(target))), semanticStep);
}

// The sweep classifies a segment without reading what it holds, so an unparsable record body is the
// honest fixture: it proves the residue decision never depends on the record's contents.
function writeTargetChildRecord(root: string, target: ArtifactTarget): void {
  const directory = childRegistryTargetDirectory(root, artifactTargetKey(target));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, `${CHILD_REGISTRY_DIGEST}.json`), '{"protocol":"child-registry/v1"}', 'utf8');
}

function writeTargetFootprint(root: string, target: ArtifactTarget): void {
  const directory = implementationFootprintTargetDirectory(root, artifactTargetKey(target));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'footprint.json'), '{"protocol":"implementation-footprint/v1"}', 'utf8');
}

function writeTargetMergeReplay(root: string, target: ArtifactTarget): void {
  const directory = mergeReplayTargetDirectory(root, artifactTargetKey(target));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'stage.json'), '{}', 'utf8');
}

function writeTargetMergeFinalizeReceipt(root: string, target: ArtifactTarget): void {
  const directory = path.join(mergeFinalizeReceiptDirectory(root), targetSegment(target));
  const ownership =
    target.target === 'issue'
      ? {
          kind: 'standalone' as const,
          slug: target.slug,
          artifactRoot: `issues/open/${target.slug}`,
          sharedArtifactPaths: []
        }
      : {
          kind: 'series-leaf' as const,
          slug: target.leaf,
          series: target.series,
          seriesRoot: `issues/open/${target.series}`,
          artifactRoot: `issues/open/${target.series}/leaves/${target.leaf}`,
          sharedArtifactPaths: [`issues/open/${target.series}/state.yaml`, `issues/open/${target.series}/pair.yaml`]
        };
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, 'receipt.json'),
    `${JSON.stringify({ protocol: 'merge-finalize-receipt/v1', targetKey: artifactTargetKey(target), worktreeName: target.target === 'issue' ? target.slug : target.leaf, ownership, worktree: null }, null, 2)}\n`,
    'utf8'
  );
}

// A ledger and one preserved log, so the sweep is measured against a target whose footprint is the
// whole directory rather than the ledger alone.
function writeTargetLedger(root: string, target: ArtifactTarget): void {
  const targetKey = artifactTargetKey(target);
  writeVerificationLedger({
    controlRoot: root,
    ledger: verificationLedger({
      targetKey,
      revision: {
        observedHead: 'b'.repeat(40),
        diffFingerprint: 'c'.repeat(64),
        planHash: 'd'.repeat(64),
        changedFiles: [],
        planRequirementsChanged: false
      }
    })
  });
  fs.writeFileSync(verificationOutputPath(root, targetKey, 'V-01'), 'FAIL', 'utf8');
}

const STORE_DIRECTORIES: Readonly<Record<RunStore, (root: string) => string>> = {
  'recovery-packets': taskRecoveryDirectory,
  'child-registry': childRegistryDirectory,
  'grounding-manifest': groundingManifestDirectory,
  'implementation-footprint': implementationFootprintDirectory,
  verification: verificationDirectory,
  drill: drillDirectory,
  'merge-replay': mergeReplayDirectory,
  'merge-finalize': mergeFinalizeReceiptDirectory
};

function storeDirectory(root: string, store: RunStore): string {
  return STORE_DIRECTORIES[store](root);
}

function targetSegment(target: ArtifactTarget): string {
  return path.basename(taskRecoveryTargetDirectory('.', artifactTargetKey(target)));
}

function targetDirectoryExists(root: string, store: RunStore, target: ArtifactTarget): boolean {
  return fs.existsSync(path.join(storeDirectory(root, store), targetSegment(target)));
}

function createFixtureRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-run-stores-'));
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(root, 'issues', 'config.yaml'));
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  fs.mkdirSync(path.join(root, 'issues', 'open', ISSUE_LIVE_FOLDER.slug), { recursive: true });
  recordArtifact({
    execRoot: root,
    target: ISSUE_LIVE_RECORD,
    artifact: { kind: 'worktree', path: 'observed/live-record', branch: 'observed-live-record' }
  });
  recordArtifact({
    execRoot: root,
    target: SERIES_LIVE_LEAF,
    artifact: { kind: 'worktree', path: 'observed/leaf-b', branch: 'observed-leaf-b' }
  });
  writeTargetPacket(root, ISSUE_ORPHAN, 'implementation.execute');
  writeTargetPacket(root, ISSUE_ORPHAN, 'check.review');
  writeTargetPacket(root, ISSUE_LIVE_FOLDER, 'implementation.execute');
  writeTargetPacket(root, ISSUE_LIVE_RECORD, 'implementation.execute');
  writeTargetPacket(root, SERIES_ORPHAN_LEAF, 'implementation.execute');
  writeTargetPacket(root, SERIES_LIVE_LEAF, 'implementation.execute');
  writePacket(root, UNDECODABLE_SEGMENT, 'implementation.execute');
  writeTargetChildRecord(root, ISSUE_ORPHAN);
  writeTargetChildRecord(root, ISSUE_LIVE_FOLDER);
  writeTargetFootprint(root, ISSUE_ORPHAN);
  writeTargetFootprint(root, ISSUE_LIVE_FOLDER);
  writeTargetMergeReplay(root, ISSUE_ORPHAN);
  writeTargetMergeReplay(root, ISSUE_LIVE_FOLDER);
  writeTargetMergeFinalizeReceipt(root, ISSUE_ORPHAN);
  writeTargetMergeFinalizeReceipt(root, ISSUE_LIVE_FOLDER);
  writeTargetLedger(root, ISSUE_ORPHAN);
  writeTargetLedger(root, ISSUE_LIVE_FOLDER);
  return root;
}

function runFixtureReap(root: string, execute: boolean): ReapReport {
  const readHerdr = (): ReturnType<typeof herdrSnapshot> => herdrSnapshot({});
  const runtime: ReapRuntimeEffects = { readHerdr, execution: reapExecutionEffects(root, readHerdr) };
  return runReapWithGitEffects({
    controlRoot: root,
    workspaceId: 'workspace',
    execute,
    git: { readWorktrees: () => [], readMergedBranches: () => new Set() },
    runtime
  });
}

function storeCandidates(report: ReapReport, store: RunStore): ReapCandidate[] {
  return report.candidates.filter(
    (candidate) => candidate.artifact.kind === 'run-store' && candidate.artifact.store === store
  );
}

function segmentCandidate(report: ReapReport, store: RunStore, segment: string): ReapCandidate {
  const found = storeCandidates(report, store).find(
    (candidate) => candidate.artifact.kind === 'run-store' && candidate.artifact.segment === segment
  );
  if (found === undefined) throw new Error(`expected a ${store} candidate for segment ${segment}`);
  return found;
}

function targetCandidate(report: ReapReport, store: RunStore, target: ArtifactTarget): ReapCandidate {
  return segmentCandidate(report, store, targetSegment(target));
}

function assertMergeReplayReport(report: ReapReport): void {
  const orphan = targetCandidate(report, 'merge-replay', ISSUE_ORPHAN);
  assert(
    orphan.classification === 'ORPHANED-AND-PROVEN' &&
      orphan.artifact.kind === 'run-store' &&
      orphan.artifact.entries.join() === 'stage',
    'expected an abandoned merge replay stage to be a named proven orphan'
  );
  assert(
    targetCandidate(report, 'merge-replay', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED',
    'expected a live target to keep its merge replay stage'
  );
}

function assertMergeFinalizeReport(report: ReapReport): void {
  const orphan = targetCandidate(report, 'merge-finalize', ISSUE_ORPHAN);
  assert(
    orphan.classification === 'ORPHANED-AND-PROVEN' &&
      orphan.artifact.kind === 'run-store' &&
      orphan.artifact.entries.join() === 'receipt',
    'expected an abandoned merge finalize receipt to be a named proven orphan'
  );
  assert(
    targetCandidate(report, 'merge-finalize', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED',
    'expected a live target to keep its merge finalize receipt'
  );
}

function assertReportOnly(root: string): void {
  const report = runFixtureReap(root, false);
  assert(
    storeCandidates(report, 'recovery-packets').length === 6,
    'expected one candidate per recovery packet directory'
  );
  assert(
    targetCandidate(report, 'recovery-packets', ISSUE_ORPHAN).classification === 'ORPHANED-AND-PROVEN' &&
      targetCandidate(report, 'recovery-packets', SERIES_ORPHAN_LEAF).classification === 'ORPHANED-AND-PROVEN',
    'expected a target with no issue artifact and no registry record to be a proven orphan'
  );
  const orphan = targetCandidate(report, 'recovery-packets', ISSUE_ORPHAN);
  assert(
    orphan.artifact.kind === 'run-store' && orphan.artifact.entries.join() === 'check.review,implementation.execute',
    'expected the report to name the semantic steps present'
  );
  assert(
    orphan.reason === 'the target has no issue artifact and no live artifact registry record',
    'expected the report to name the proof that made the target a candidate'
  );
  assert(
    targetCandidate(report, 'recovery-packets', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED' &&
      targetCandidate(report, 'recovery-packets', ISSUE_LIVE_FOLDER).reason === 'the target issue artifact is present',
    'expected a target with a live issue folder to be retained'
  );
  assert(
    targetCandidate(report, 'recovery-packets', ISSUE_LIVE_RECORD).classification === 'LIVE-UNRECORDED' &&
      targetCandidate(report, 'recovery-packets', ISSUE_LIVE_RECORD).reason ===
        'the target still holds a live artifact registry record',
    'expected a target with a live registry record to be retained'
  );
  assert(
    segmentCandidate(report, 'recovery-packets', UNDECODABLE_SEGMENT).classification === 'UNKNOWN-UNREADABLE' &&
      segmentCandidate(report, 'recovery-packets', UNDECODABLE_SEGMENT).target === undefined,
    'expected an undecodable segment to be reported as unknown residue with no target'
  );
  assert(
    fs.readdirSync(taskRecoveryDirectory(root)).length === 6,
    'expected report mode to leave every recovery packet directory on disk'
  );
  const childOrphan = targetCandidate(report, 'child-registry', ISSUE_ORPHAN);
  assert(
    childOrphan.classification === 'ORPHANED-AND-PROVEN' &&
      childOrphan.artifact.kind === 'run-store' &&
      childOrphan.artifact.entries.join() === CHILD_REGISTRY_DIGEST,
    'expected an abandoned target to make its child registry records a proven orphan, named by identity digest'
  );
  assert(
    targetCandidate(report, 'child-registry', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED',
    'expected a live target to keep its child registry records'
  );
  const footprintOrphan = targetCandidate(report, 'implementation-footprint', ISSUE_ORPHAN);
  assert(
    footprintOrphan.classification === 'ORPHANED-AND-PROVEN' &&
      footprintOrphan.artifact.kind === 'run-store' &&
      footprintOrphan.artifact.entries.join() === 'footprint',
    'expected an abandoned target to make its implementation footprint a proven orphan'
  );
  assert(
    targetCandidate(report, 'implementation-footprint', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED',
    'expected a live target to keep the footprint other issues queue behind'
  );
  assertVerificationReport(report);
  assertMergeReplayReport(report);
  assertMergeFinalizeReport(report);
}

function assertVerificationReport(report: ReapReport): void {
  const ledgerOrphan = targetCandidate(report, 'verification', ISSUE_ORPHAN);
  assert(
    ledgerOrphan.classification === 'ORPHANED-AND-PROVEN' &&
      ledgerOrphan.artifact.kind === 'run-store' &&
      ledgerOrphan.artifact.entries.join() === 'V-01,ledger',
    'expected an abandoned target to make its ledger and preserved output one proven orphan'
  );
  assert(
    targetCandidate(report, 'verification', ISSUE_LIVE_FOLDER).classification === 'LIVE-UNRECORDED',
    'expected a live target to keep the evidence its reviewers cite'
  );
}

function assertExecute(root: string): void {
  runFixtureReap(root, true);
  assert(
    !targetDirectoryExists(root, 'recovery-packets', ISSUE_ORPHAN),
    'expected execute mode to clear a proven orphan target'
  );
  assert(
    !targetDirectoryExists(root, 'recovery-packets', SERIES_ORPHAN_LEAF),
    'expected execute mode to clear a proven orphan series leaf'
  );
  assert(
    targetDirectoryExists(root, 'recovery-packets', SERIES_LIVE_LEAF),
    'expected a sibling series leaf to survive the removal of another leaf'
  );
  assert(
    targetDirectoryExists(root, 'recovery-packets', ISSUE_LIVE_FOLDER) &&
      targetDirectoryExists(root, 'recovery-packets', ISSUE_LIVE_RECORD),
    'expected every retained target to survive execute mode'
  );
  assert(
    fs.existsSync(path.join(taskRecoveryDirectory(root), UNDECODABLE_SEGMENT)),
    'expected undecodable residue to survive execute mode'
  );
  assert(
    !targetDirectoryExists(root, 'child-registry', ISSUE_ORPHAN),
    'expected execute mode to clear an abandoned target child registry records'
  );
  assert(
    targetDirectoryExists(root, 'child-registry', ISSUE_LIVE_FOLDER),
    'expected a live target child registry records to survive execute mode'
  );
  assert(
    !targetDirectoryExists(root, 'implementation-footprint', ISSUE_ORPHAN) &&
      targetDirectoryExists(root, 'implementation-footprint', ISSUE_LIVE_FOLDER),
    'expected execute mode to clear an abandoned footprint and keep a live one'
  );
  assert(
    !targetDirectoryExists(root, 'verification', ISSUE_ORPHAN),
    "expected execute mode to clear an abandoned target's ledger and preserved output together"
  );
  assert(
    targetDirectoryExists(root, 'verification', ISSUE_LIVE_FOLDER) &&
      fs.existsSync(verificationOutputPath(root, artifactTargetKey(ISSUE_LIVE_FOLDER), 'V-01')),
    "expected a live target's evidence to survive the sweep intact"
  );
  assert(
    !targetDirectoryExists(root, 'merge-replay', ISSUE_ORPHAN) &&
      targetDirectoryExists(root, 'merge-replay', ISSUE_LIVE_FOLDER),
    'expected execute mode to clear an abandoned merge replay stage and keep a live one'
  );
  assert(
    !targetDirectoryExists(root, 'merge-finalize', ISSUE_ORPHAN) &&
      targetDirectoryExists(root, 'merge-finalize', ISSUE_LIVE_FOLDER),
    'expected execute mode to clear an abandoned merge finalize receipt and keep a live one'
  );
}

export function runReapRunStoreSelfTests(): void {
  const root = createFixtureRoot();
  try {
    assertReportOnly(root);
    assertExecute(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
