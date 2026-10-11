import { expect, test } from 'bun:test';
import { execFileSync, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative, resolve } from 'node:path';
import { pruneConsumerToReceipt } from '../../workflow/scripts/run-batch-lane-trace';
import type { BatchLaneTraceExtension } from '../../workflow/scripts/check-batch-lane-trace';
import type { TraceReceipt } from '../../workflow/scripts/lib/session-trace';

interface WriterCase {
  file: string;
  filter: string;
  prefix: string;
}

const repoRoot: string = resolve(import.meta.dir, '../../..');
const writers: readonly WriterCase[] = [
  {
    file: '.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts',
    filter: 'dry run writes shaped deploy log and leaves ledger domain_ready',
    prefix: 'dev-cf-pages-deploy-',
  },
  {
    file: '.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts',
    filter: 'satellite-network deploys every domain-ready affected site in order and renders STATUS',
    prefix: 'network-deploy-tests-',
  },
  {
    file: '.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts',
    filter: 'concurrent ledger writes keep valid JSON on Windows',
    prefix: 'ledger-',
  },
  {
    file: '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts',
    filter: 'writeJsonAtomic preserves formatted JSON output',
    prefix: 'dev-cf-workers-deploy-',
  },
  {
    file: '.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts',
    filter: 'doctor emits four-class readiness without secret values',
    prefix: 'dev-cf-workers-setup-',
  },
  {
    file: '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts',
    filter: 'gate wiring: buildAtCommit builds each recorded commit in its own worktree',
    prefix: 'gate-build-at-commit-',
  },
  {
    file: '.claude/skills/dev-render-satellite/test/run-render-sites.test.ts',
    filter: 'unlisted Bun halts RENDERER_RUNTIME_UNTESTED naming both',
    prefix: 'render-sites-tests-',
  },
];

for (const writer of writers) {
  test(`${writer.file} removes its scratch root before process exit`, () => {
    const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-cleanup-'));
    try {
      const child: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        ['test', './' + writer.file, '-t', writer.filter],
        { cwd: repoRoot, env: { ...process.env, TMPDIR: scratch }, encoding: 'utf8' },
      );
      expect(child.status, child.stdout + child.stderr).toBe(0);
      const leftovers: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith(writer.prefix));
      expect(leftovers, child.stdout + child.stderr).toEqual([]);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 30000);
}

// review-B F2: the live drivers' self-created scratch must not leak. Both
// cases spawn the real CLI in a child process; nothing is mocked.

test('run-batch-lane-trace removes its default mkdtemp root on dirty-tree refusal', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-cleanup-'));
  try {
    // Dirtied private copy of this worktree's index: package.json staged as
    // deleted. The real index and worktree files are untouched.
    const privateIndex: string = join(scratch, 'private-index');
    const realIndex: string = execFileSync('git', ['rev-parse', '--git-path', 'index'], { cwd: repoRoot, encoding: 'utf8' }).trim();
    copyFileSync(resolve(repoRoot, realIndex), privateIndex);
    execFileSync('git', ['rm', '--cached', '-q', 'package.json'], { cwd: repoRoot, env: { ...process.env, GIT_INDEX_FILE: privateIndex } });

    const child: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-batch-lane-trace.ts'],
      { cwd: repoRoot, env: { ...process.env, TMPDIR: scratch, GIT_INDEX_FILE: privateIndex }, encoding: 'utf8', timeout: 120000 },
    );
    expect(child.status, child.stdout + child.stderr).toBe(2);
    const leftovers: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith('batch-lane-trace-'));
    expect(leftovers, child.stdout + child.stderr).toEqual([]);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 130000);

test('run-effort-guard-live exports .spec receipts and prunes an owned scratch root but keeps a caller --scratch-root', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-cleanup-'));
  try {
    // Stub claude CLI on PATH: runClaude only needs a JSON line carrying
    // session_id, so no live session ever starts.
    const binDir: string = join(scratch, 'bin');
    mkdirSync(binDir, { recursive: true });
    const stub: string = join(binDir, 'claude');
    writeFileSync(stub, '#!/bin/sh\nprintf \'{"session_id":"stub-session"}\\n\'\n');
    chmodSync(stub, 0o755);
    const env: NodeJS.ProcessEnv = { ...process.env, TMPDIR: scratch, PATH: binDir + delimiter + (process.env.PATH ?? '') };

    // Owned root: no --scratch-root, receipts default to <root>/runs.json.
    const owned: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-effort-guard-live.ts'],
      { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(owned.status, owned.stdout + owned.stderr).toBe(0);
    const ownedRoots: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith('effort-guard-live-scratch-'));
    expect(ownedRoots, owned.stdout).toHaveLength(1);
    const ownedRoot: string = join(scratch, ownedRoots[0]);
    const runsJson: Array<{ run: string; consumer: string }> = JSON.parse(readFileSync(join(ownedRoot, 'runs.json'), 'utf8'));
    expect(runsJson).toHaveLength(4);
    for (const run of runsJson) {
      const expectedConsumer: string = join(ownedRoot, 'consumers', run.run);
      expect(run.consumer).toBe(expectedConsumer);
      expect(existsSync(join(expectedConsumer, '.spec', 'orchestrator', 'handoffs', 'live-' + run.run + '.json'))).toBe(true);
      expect(existsSync(join(ownedRoot, run.run))).toBe(false);
    }

    // Caller-named root: consumers stay verbatim, nothing is removed.
    const callerRoot: string = join(scratch, 'caller-scratch-root');
    const caller: SpawnSyncReturns<string> = spawnSync(
      process.execPath,
      ['./.claude/workflow/scripts/run-effort-guard-live.ts', '--scratch-root', callerRoot],
      { cwd: repoRoot, env, encoding: 'utf8', timeout: 280000 },
    );
    expect(caller.status, caller.stdout + caller.stderr).toBe(0);
    expect(existsSync(callerRoot)).toBe(true);
    for (const run of JSON.parse(readFileSync(join(callerRoot, 'runs.json'), 'utf8')) as Array<{ run: string; consumer: string }>) {
      expect(run.consumer).toBe(join(callerRoot, 'consumers', run.run));
      expect(existsSync(join(callerRoot, run.run, '.spec'))).toBe(true);
      expect(existsSync(join(callerRoot, 'consumers', run.run, '.spec'))).toBe(true);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 580000);

// review-B F2: a successful trace run must not retain the full copied
// consumer. The kept set is exactly what check-batch-lane-trace dereferences
// from the receipt; this enumerates a synthetic consumer + receipt and
// asserts only receipt-bound paths survive.

test('run-batch-lane-trace prunes the consumer to receipt-bound files', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-cleanup-'));
  try {
    const consumer: string = join(scratch, 'consumer');
    const write = (rel: string, body: string): string => {
      const abs: string = join(consumer, rel);
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, body);
      return abs;
    };

    // Receipt-bound files (what artifactPaths + the receipt fields name).
    const manifest: string = write('.spec/workspaces/trace/deliverables/writing/pages/trace/manifest.yaml', 'units: []\n');
    const assignments: string = write('.spec/workspaces/trace/context/writing/trace/unit-specs/_batch-assignments.yaml', 'batches: []\n');
    const batchHandoff: string = write('.spec/workspaces/trace/orchestrator/handoffs/batch-1.json', '{}\n');
    const repairHandoff: string = write('.spec/workspaces/trace/orchestrator/handoffs/repair-1.json', '{}\n');
    const repairs: string = write('.spec/workspaces/trace/deliverables/testing/trace-gate/repairs.json', '{}\n');
    const report: string = write('.spec/workspaces/trace/deliverables/testing/trace-gate/findings.json', '[]\n');
    const batchLog: string = write('.spec/workspaces/trace/logs/writing/write-batch/2026-01-01-1.md', 'log\n');
    const mutatedPage: string = write('.spec/workspaces/trace/deliverables/writing/pages/trace/service-pages/a.md', 'page\n');

    // Scratch-only files the run produces but the checker never dereferences.
    write('node_modules/bun/bin/bun', 'binary\n');
    write('.git/objects/aa/bb', 'object\n');
    write('.claude/skills/dev-x/SKILL.md', 'skill\n');
    write('package.json', '{}\n');
    write('.spec/workspaces/trace/orchestrator/handoffs/unbound-extra.json', '{}\n');

    // External child transcript: an artifact key outside consumer/ must be
    // kept verbatim on disk and must not keep the consumer path alive.
    const transcript: string = join(scratch, 'projects', 'child.jsonl');
    mkdirSync(dirname(transcript), { recursive: true });
    writeFileSync(transcript, '{}\n');

    const bound: string[] = [manifest, assignments, batchHandoff, repairHandoff, repairs, report, batchLog, mutatedPage, transcript];
    const artifactSha256: Record<string, string> = {};
    for (const abs of bound) artifactSha256[abs] = 'stub';

    const receipt: TraceReceipt<BatchLaneTraceExtension> = {
      label: 'live',
      source_revision: 'rev',
      sessions: [{
        argv: [], cwd: consumer, session_id: 's1',
        dispatches: [{
          session_id: 's1', skill: 'write-batch', handoff_path: batchHandoff, tool_use_id: 't',
          agent_id: 'a', child_transcript_path: transcript, dispatched_at: 'x', stopped_at: 'y',
        }],
      }],
      gates: [{ gate_handoff_id: 'g1', repairs_path: repairs, repairs_sha256: 's', repair_unit_ids: [], accepted: true }],
      extension: {
        workspace: '.spec/workspaces/trace',
        manifest_path: manifest,
        assignments_path: assignments,
        units: ['u'],
        batches: [{ batch_id: 'b1', handoff_path: batchHandoff, unit_ids: ['u'], slot: 'meta-batch-slot-1' }],
        slot_events: [],
        overlap: { overlap_start: '', overlap_end: '' },
        declared_pins: {},
        mutation: { unit_id: 'u', path: '/x', description: 'd', before_sha256: 'b', after_sha256: 'a' },
        repair_handoff_path: repairHandoff,
        artifact_sha256: artifactSha256,
      },
    };
    writeFileSync(join(scratch, 'trace-receipt.json'), JSON.stringify(receipt));

    const keptCount: number = pruneConsumerToReceipt(consumer, receipt);
    expect(keptCount).toBe(bound.length - 1);

    const listFiles = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const abs: string = join(dir, entry.name);
        return entry.isDirectory() ? listFiles(abs) : [abs];
      });
    const surviving: string[] = listFiles(consumer).map((abs) => relative(consumer, abs)).sort();
    expect(surviving).toEqual(
      bound.filter((abs) => abs !== transcript).map((abs) => relative(consumer, abs)).sort(),
    );

    // Kept content is byte-identical; the receipt still parses and names only
    // paths that exist; the external transcript is untouched.
    expect(readFileSync(manifest, 'utf8')).toBe('units: []\n');
    expect(existsSync(transcript)).toBe(true);
    const parsed = JSON.parse(readFileSync(join(scratch, 'trace-receipt.json'), 'utf8')) as TraceReceipt<BatchLaneTraceExtension>;
    for (const abs of Object.keys(parsed.extension.artifact_sha256)) {
      expect(existsSync(abs), abs).toBe(true);
    }
    expect(statSync(consumer).isDirectory()).toBe(true);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
