/**
 * satellite-live-replay-batch-phase Test
 *
 * Brief-5 coverage for chunked concurrent batch launching (cap 4) and the
 * session-trace async split. All seams are stubbed: no claude process and no
 * real session ever runs. Watch/release/launch order, chunk concurrency,
 * slot-order records and settle-then-throw are asserted against injected
 * fakes; watchDispatchCapture is exercised against temp files only.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, afterEach, expect, test } from 'bun:test';
import {
  consumerPaths,
  dispatchOutcome,
  runBatchChunk,
  watchDispatchCapture,
  type BatchChunkJob,
  type BatchChunkSeams,
  type ConsumerPaths,
} from '../../workflow/scripts/run-satellite-live-replay';
import { slotGroupMembers, type ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';
import {
  launchSkillSession,
  launchSkillSessionAsync,
  type SessionRecord,
} from '../../workflow/scripts/lib/session-trace';

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
});

const savedPath = process.env.PATH;
afterEach(() => {
  process.env.PATH = savedPath;
});

function tempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(dir);
  return dir;
}

function makeRecord(sessionId: string): SessionRecord {
  return { argv: ['claude', '-p'], cwd: '/tmp', session_id: sessionId, dispatches: [] };
}

// Only consumer.root is exercised by the batch seams; the rest pads the
// object to the real ReplayConsumer shape.
function stubConsumer(root: string): ReplayConsumer {
  return { root, revision: 'test', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
}

function makeJobs(n: number): BatchChunkJob[] {
  return Array.from({ length: n }, (_, i) => ({
    slot: 'meta-batch-slot-' + (i + 1),
    handoff_rel: '.spec/handoffs/h' + (i + 1) + '.json',
    launch: { consumer: '/x', prompt: 'p' + i, model: 'm', effort: 'e' },
  }));
}

// --- AC1: serial launches, one slot session at a time ----------------------

test('six handoffs launch one at a time', async () => {
  const consumer = stubConsumer(tempDir('batch-ac1-'));
  const paths = consumerPaths(consumer.root, 'net-ac1');
  const inFlightAtLaunch: number[] = [];
  const released: number[] = [];
  let inFlight = 0;
  const seams: BatchChunkSeams = {
    launch: (job) => {
      inFlight += 1;
      const idx = inFlightAtLaunch.length;
      inFlightAtLaunch.push(inFlight);
      return Promise.resolve({
        done: new Promise<SessionRecord>((resolve) => {
          setTimeout(() => {
            inFlight -= 1;
            resolve(makeRecord('s' + (idx + 1)));
          }, 5);
        }),
      });
    },
    watchDispatch: () => Promise.resolve(null),
    release: () => {
      released.push(1);
    },
  };
  const records = await runBatchChunk(consumer, paths, 'content-writing', makeJobs(6), seams);
  expect(inFlightAtLaunch).toEqual([1, 1, 1, 1, 1, 1]);
  expect(released.length).toBe(6);
  expect(records.map((r) => r.session_id)).toEqual(['s1', 's2', 's3', 's4', 's5', 's6']);
});

// --- AC2: sessions recorded in handoff order despite completion order ------

test('records keep handoff order when chunk resolves out of order', async () => {
  const consumer = stubConsumer(tempDir('batch-ac2-'));
  const paths = consumerPaths(consumer.root, 'net-ac2');
  const seams: BatchChunkSeams = {
    launch: (job) => {
      const idx = Number(job.slot.slice(-1));
      return Promise.resolve({
        done: new Promise<SessionRecord>((resolve) => {
          setTimeout(() => resolve(makeRecord('s' + idx)), (6 - idx) * 4); // reverse completion order
        }),
      });
    },
    watchDispatch: () => Promise.resolve(null),
    release: () => {},
  };
  const records = await runBatchChunk(consumer, paths, 'content-writing', makeJobs(5), seams);
  expect(records.map((r) => r.session_id)).toEqual(['s1', 's2', 's3', 's4', 's5']);
});

// --- AC3: settle in-flight then throw first error; next chunk never starts -

test('a settled-failed launcher throws after the chunk joins, chunk 2 never launches', async () => {
  const consumer = stubConsumer(tempDir('batch-ac3-'));
  const paths = consumerPaths(consumer.root, 'net-ac3');
  const launched: number[] = [];
  const settled: boolean[] = [false, false, false, false, false, false];
  const seams: BatchChunkSeams = {
    launch: (job) => {
      const idx = Number(job.slot.slice(-1)) - 1;
      launched.push(idx);
      const done = new Promise<SessionRecord>((resolve, reject) => {
        setTimeout(() => (idx === 1 ? reject(new Error('boom-slot-2')) : resolve(makeRecord('s' + (idx + 1)))), 10);
      });
      done.then(() => { settled[idx] = true; }, () => { settled[idx] = true; });
      return Promise.resolve({ done });
    },
    watchDispatch: () => Promise.resolve(null),
    release: () => {},
  };
  await expect(runBatchChunk(consumer, paths, 'content-writing', makeJobs(6), seams)).rejects.toThrow('boom-slot-2');
  expect(launched).toEqual([0, 1]); // launches after the failed job never started
  expect(settled.slice(0, 2)).toEqual([true, true]); // launched dones were joined
});

test('a later chunk failure retains every fulfilled session exactly once', async () => {
  for (const failure of ['watch', 'completion'] as const) {
    const consumer: ReplayConsumer = stubConsumer(tempDir('batch-records-'));
    const paths: ConsumerPaths = consumerPaths(consumer.root, 'net-records');
    const error: Error = new Error(failure);
    const seams: BatchChunkSeams = {
      launch: (job) => Promise.resolve({
        done: new Promise<SessionRecord>((resolve, reject) => {
          setTimeout(() => {
            if (failure === 'completion' && job.slot === 'meta-batch-slot-6') reject(error);
            else resolve(makeRecord(job.slot));
          }, 5);
        }),
      }),
      watchDispatch: (job) => failure === 'watch' && job.slot === 'meta-batch-slot-6'
        ? Promise.reject(error)
        : Promise.resolve(null),
      release: () => {},
    };
    const result: SessionRecord[] | Error = await runBatchChunk(consumer, paths, 'content-writing', makeJobs(6), seams)
      .catch((caught: Error & { records: SessionRecord[] }): Error => {
        expect(caught.records.map((record: SessionRecord): string => record.session_id)).toEqual(
          makeJobs(failure === 'watch' ? 6 : 5).map((job: BatchChunkJob): string => job.slot),
        );
        return caught;
      });
    expect(result).toBe(error);
  }
});

test('a watch failure aborts the chunk mid-launch and still joins in-flight dones', async () => {
  const consumer = stubConsumer(tempDir('batch-ac3b-'));
  const paths = consumerPaths(consumer.root, 'net-ac3b');
  const launched: number[] = [];
  const settled: boolean[] = [false, false, false, false, false, false];
  const seams: BatchChunkSeams = {
    launch: (job) => {
      const idx = Number(job.slot.slice(-1)) - 1;
      launched.push(idx);
      const done = new Promise<SessionRecord>((resolve) => {
        setTimeout(() => resolve(makeRecord('s' + (idx + 1))), 15);
      });
      done.then(() => { settled[idx] = true; });
      return Promise.resolve({ done });
    },
    watchDispatch: (job) =>
      job.slot === 'meta-batch-slot-2'
        ? Promise.reject(new Error('watch-timeout-slot-2'))
        : Promise.resolve(null),
    release: () => {},
  };
  await expect(runBatchChunk(consumer, paths, 'content-writing', makeJobs(6), seams)).rejects.toThrow('watch-timeout-slot-2');
  expect(launched).toEqual([0, 1]); // launches after the failed watch never started
  expect(settled.slice(0, 2)).toEqual([true, true]); // launched dones were joined
});

// --- AC4: launch -> watch -> release per slot, no overlap -------------------

test('each slot launches, is watched, then the lease releases before the next launch', async () => {
  const consumer = stubConsumer(tempDir('batch-ac4-'));
  const paths = consumerPaths(consumer.root, 'net-ac4');
  const events: string[] = [];
  let launchedNotReleased = 0;
  let maxLaunchedNotReleased = 0;
  const seams: BatchChunkSeams = {
    launch: (job) => {
      launchedNotReleased += 1;
      maxLaunchedNotReleased = Math.max(maxLaunchedNotReleased, launchedNotReleased);
      events.push('launch:' + job.slot);
      return Promise.resolve({ done: Promise.resolve(makeRecord('s-' + job.slot)) });
    },
    watchDispatch: (job, watch) => {
      expect(watch.slot).toBe(job.slot);
      events.push('watch:' + watch.slot);
      return Promise.resolve(null);
    },
    release: () => {
      launchedNotReleased -= 1;
      events.push('release');
    },
  };
  await runBatchChunk(consumer, paths, 'content-writing', makeJobs(3), seams);
  expect(events).toEqual([
    'launch:meta-batch-slot-1', 'watch:meta-batch-slot-1', 'release',
    'launch:meta-batch-slot-2', 'watch:meta-batch-slot-2', 'release',
    'launch:meta-batch-slot-3', 'watch:meta-batch-slot-3', 'release',
  ]);
  expect(maxLaunchedNotReleased).toBe(1); // never two undispatched launchers
});

// --- session-trace split: async export + parity with the existing wrapper ---

interface FakeClaude { dir: string; consumer: string }

// A stub claude binary (echoes a session_id JSON) proves the async export's
// spawn+collect path end to end with zero real sessions.
function makeFakeClaude(exitCode: number): FakeClaude {
  const dir = tempDir('fake-claude-');
  const bin = path.join(dir, 'claude');
  fs.writeFileSync(bin, '#!/bin/sh\nprintf \'{"session_id":"sess-fake"}\n\'\nexit ' + exitCode + '\n');
  fs.chmodSync(bin, 0o755);
  const consumer = tempDir('fake-consumer-');
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  fs.writeFileSync(path.join(captureDir, 'pretool-tu1.json'), JSON.stringify({
    session_id: 'sess-fake',
    tool_use_id: 'tu1',
    tool_input: { skill: 'meta-batch-slot-1', args: 'h.json' },
  }));
  fs.writeFileSync(path.join(captureDir, 'posttool-tu1.json'), JSON.stringify({
    tool_response: { agentId: 'agent-1' },
  }));
  fs.writeFileSync(path.join(captureDir, 'subagentstop-agent-1.json'), JSON.stringify({
    agent_transcript_path: '/tmp/agent-1.jsonl',
  }));
  process.env.PATH = dir + ':' + (savedPath ?? '');
  return { dir, consumer };
}

const LAUNCH = { prompt: 'p', model: 'm', effort: 'e' };

test('launchSkillSessionAsync returns at once and done resolves the same record as launchSkillSession', async () => {
  const { consumer } = makeFakeClaude(0);
  const handle = await launchSkillSessionAsync({ consumer, ...LAUNCH });
  const asyncRecord = await handle.done;
  const syncRecord = await launchSkillSession({ consumer, ...LAUNCH });
  expect(asyncRecord).toEqual(syncRecord);
  expect(asyncRecord.session_id).toBe('sess-fake');
  expect(asyncRecord.dispatches.length).toBe(1);
});

test('launchSkillSessionAsync done rejects when the session exits nonzero', async () => {
  const { consumer } = makeFakeClaude(3);
  const handle = await launchSkillSessionAsync({ consumer, ...LAUNCH });
  await expect(handle.done).rejects.toThrow('claude exited 3');
});

// --- watchDispatchCapture: pretool sighting then bound dispatch record ------

function writePretool(captureDir: string, toolUseId: string, skill: string): void {
  fs.writeFileSync(path.join(captureDir, 'pretool-' + toolUseId + '.json'), JSON.stringify({
    session_id: 'sess-x',
    tool_use_id: toolUseId,
    tool_input: { skill, args: 'h.json' },
  }));
}

function writeBoundRecord(hookStateFile: string, toolUseId: string, handoffRel: string): void {
  fs.mkdirSync(path.dirname(hookStateFile), { recursive: true });
  fs.writeFileSync(hookStateFile, JSON.stringify({
    skill_dispatches: {
      [handoffRel]: { session_id: 'sess-x', tool_use_id: toolUseId, agent_id: 'agent-1' },
    },
  }));
}

test('watchDispatchCapture resolves once the pretool lands and the record binds', async () => {
  const consumer = tempDir('watch-ok-');
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const hookStateFile = path.join(consumer, '.spec', 'workspaces', 'seo', 'orchestrator', '.hook-state.json');
  const pending = watchDispatchCapture({
    slot: 'meta-batch-slot-1',
    handoff_rel: '.spec/handoffs/h1.json',
    captureDir,
    knownPretools: new Set<string>(),
    hookStateFile,
    timeoutMs: 5000,
    pollMs: 10,
  });
  setTimeout(() => writePretool(captureDir, 'tu-1', 'meta-batch-slot-1'), 15);
  setTimeout(() => writeBoundRecord(hookStateFile, 'tu-1', '.spec/handoffs/h1.json'), 30);
  await pending; // resolves only after BOTH sightings
});

test('watchDispatchCapture resolves on the admission record alone (tool_use_id match, no agent_id)', async () => {
  // Live hook binding stamps agent_id only when the worker's forked response
  // lands at its completion; the admission record's tool_use_id is the bind
  // the chunked lane needs before releasing the lease.
  const consumer = tempDir('watch-admit-');
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  const hookStateFile = path.join(consumer, 'state.json');
  const pending = watchDispatchCapture({
    slot: 'meta-batch-slot-1',
    handoff_rel: '.spec/handoffs/h1.json',
    captureDir,
    knownPretools: new Set<string>(),
    hookStateFile,
    timeoutMs: 5000,
    pollMs: 10,
  });
  setTimeout(() => writePretool(captureDir, 'tu-1', 'meta-batch-slot-1'), 15);
  setTimeout(() => {
    fs.writeFileSync(hookStateFile, JSON.stringify({
      skill_dispatches: {
        '.spec/handoffs/h1.json': { session_id: 'sess-x', tool_use_id: 'tu-1' },
      },
    }));
  }, 30);
  await pending;
});

test('watchDispatchCapture ignores pre-existing and foreign-slot pretools, then times out naming slot and phase', async () => {
  const consumer = tempDir('watch-miss-');
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  writePretool(captureDir, 'tu-old', 'meta-batch-slot-1'); // baseline: invisible
  const hookStateFile = path.join(consumer, 'state.json');
  const pending = watchDispatchCapture({
    slot: 'meta-batch-slot-2',
    handoff_rel: '.spec/handoffs/h2.json',
    captureDir,
    knownPretools: new Set<string>(['pretool-tu-old.json']),
    hookStateFile,
    phaseName: 'content-writing',
    timeoutMs: 120,
    pollMs: 10,
  });
  setTimeout(() => writePretool(captureDir, 'tu-foreign', 'meta-batch-slot-3'), 15); // wrong slot
  await expect(pending).rejects.toThrow(/content-writing.*meta-batch-slot-2/);
});

test('dispatchOutcome reads passed attempts preserved after the hot record retires', () => {
  const consumer = tempDir('outcome-');
  const stateFile = path.join(consumer, 'state.json');
  fs.writeFileSync(stateFile, JSON.stringify({
    skill_dispatches: {},
    attempt_records: {
      '.spec/handoffs/h1.json:1': { handoff_path: '.spec/handoffs/h1.json', completion_outcome: 'passed' },
      '.spec/handoffs/h2.json:1': { handoff_path: '.spec/handoffs/h2.json', completion_outcome: 'blocked' },
    },
  }));
  expect(dispatchOutcome(stateFile, '.spec/handoffs/h1.json')).toEqual({ done: true, passed: true });
  expect(dispatchOutcome(stateFile, '.spec/handoffs/h2.json')).toEqual({ done: true, passed: false });
  expect(dispatchOutcome(stateFile, '.spec/handoffs/h3.json')).toEqual({ done: false, passed: false });
});

test('dispatchOutcome prefers a live skill_dispatches record over older attempts', () => {
  const consumer = tempDir('outcome-');
  const stateFile = path.join(consumer, 'state.json');
  fs.writeFileSync(stateFile, JSON.stringify({
    skill_dispatches: {
      '.spec/handoffs/h1.json': { completed_at: 2, completion_outcome: 'blocked' },
    },
    attempt_records: {
      '.spec/handoffs/h1.json:1': { handoff_path: '.spec/handoffs/h1.json', completion_outcome: 'passed' },
    },
  }));
  // A blocked latest attempt in the hot table wins over an older passed
  // attempt: the rerun must still happen.
  expect(dispatchOutcome(stateFile, '.spec/handoffs/h1.json')).toEqual({ done: true, passed: false });
});

test('slotGroupMembers returns the members of the worker skill\'s group tier', () => {
  const root = tempDir('slot-pool-');
  fs.mkdirSync(path.join(root, '.claude', 'skills', 'worker-skill'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'skills', 'worker-skill', 'SKILL.md'),
    '---\nname: worker-skill\nmodel: claude-opus-5-5\neffort: medium\n---\n'
  );
  fs.mkdirSync(path.join(root, '.claude', 'skills', '_shared', 'constants'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'),
    JSON.stringify({
      session_max_claims: 5,
      groups: [
        { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1', 'meta-batch-slot-2', 'meta-batch-slot-3'], capacity: 3 },
        { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-4'], capacity: 1 },
      ],
    })
  );
  expect(slotGroupMembers(root, 'worker-skill')).toEqual(['meta-batch-slot-1', 'meta-batch-slot-2', 'meta-batch-slot-3']);
});

test('slotGroupMembers throws when no group matches the worker pin', () => {
  const root = tempDir('slot-pool-');
  fs.mkdirSync(path.join(root, '.claude', 'skills', 'worker-skill'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'skills', 'worker-skill', 'SKILL.md'),
    '---\nname: worker-skill\nmodel: claude-opus-5-5\neffort: medium\n---\n'
  );
  fs.mkdirSync(path.join(root, '.claude', 'skills', '_shared', 'constants'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'),
    JSON.stringify({ groups: [] })
  );
  expect(() => slotGroupMembers(root, 'worker-skill')).toThrow('batch slot pool has no group');
});
