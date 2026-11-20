import { expect, test } from 'bun:test';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import type { ReplayConsumer } from '../../workflow/scripts/lib/satellite-replay-consumer';
import {
  capture,
  snapshot,
  stepOutputDir,
  type CaptureCase,
  type CaseName,
  type RunState,
} from './fixtures/client-voice-spine/scripts/capture-local';

/**
 * capture-local-staging Test
 *
 * Fake capture-local.ts runs with no model session: every step is a free
 * stand-in that writes a consumer file, records a fake session outcome, and
 * writes its step output through snapshot() and stepOutputDir() (the same
 * destination review() uses). The stand-in consumer is a bare folder under the
 * case dir, so no git archive, bun install or trust entry is made.
 */

interface Scratch {
  scratch: string;
  evidenceRoot: string;
  evidenceDir: string;
  recording: string;
}

const scratchDirs = (): Scratch => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'capture-local-staging-'));
  const evidenceRoot: string = join(scratch, 'evidence');
  mkdirSync(evidenceRoot, { recursive: true });
  return { scratch, evidenceRoot, evidenceDir: join(evidenceRoot, 'local-fake'), recording: join(scratch, 'recording') };
};

const writeFile = (file: string, content: string): void => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

// Every file under dir keyed by its relative path, with its bytes.
const files = (dir: string, prefix: string = ''): Record<string, string> =>
  Object.fromEntries(
    readdirSync(join(dir, prefix)).sort().flatMap((name): [string, string][] => {
      const rel: string = prefix === '' ? name : prefix + '/' + name;
      return statSync(join(dir, rel)).isDirectory() ? Object.entries(files(dir, rel)) : [[rel, readFileSync(join(dir, rel), 'utf8')]];
    }),
  );

const fakeConsumer = async (evidenceDir: string): Promise<ReplayConsumer> => {
  const root: string = join(evidenceDir, 'consumer');
  mkdirSync(root, { recursive: true });
  return { root, revision: 'deadbeef', env: {}, trap_log_path: join(evidenceDir, 'trap.log'), trap_preload_flag: '--preload=none', tracked_bytes: [] };
};

// A fake session: the consumer files recordSession copies, then the outcome.
const fakeSession = (state: RunState, step: number): void => {
  const root: string = state.consumer.root;
  const label: string = 's' + step + '-fake';
  const id: string = 'tool-' + step;
  const agent: string = 'agent-' + step;
  const transcript: string = join(root, '.temp', 'transcripts', label + '.jsonl');
  writeFile(transcript, JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'done ' + label }] } }) + '\n');
  for (const name of ['pretool-' + id + '.json', 'posttool-' + id + '.json', 'subagentstop-' + agent + '.json']) {
    writeFile(join(root, '.temp', 'hook-capture', name), '{}\n');
  }
  const handoffRel: string = '.spec/handoffs/' + label + '.json';
  writeFile(join(root, handoffRel), '{"id":"' + label + '"}\n');
  state.outcomes.push({
    label,
    skill: 'fake-skill',
    handoff_rel: handoffRel,
    expected_child: { model: 'fake-model', effort: 'low' },
    wall_ms: 1,
    total_cost_usd: 0,
    model_usage: null,
    claude_result: '{"total_cost_usd":0}',
    record: {
      argv: ['claude', '-p'],
      cwd: root,
      session_id: 'session-' + step,
      dispatches: [
        {
          session_id: 'session-' + step,
          skill: 'fake-skill',
          handoff_path: '/' + handoffRel,
          tool_use_id: id,
          agent_id: agent,
          child_transcript_path: transcript,
          dispatched_at: '2026-01-01T00:00:00.000Z',
          stopped_at: '2026-01-01T00:00:01.000Z',
        },
      ],
    },
  });
  state.scripts.push({ label: 's' + step + ' fake script', argv: ['bun', 'fake.ts'], status: 0, stdout: 'ok ' + step, stderr: '' });
  state.hashes['s' + step + '-after'] = { fake: String(step) };
};

// Step n: one fake session, one consumer file snapshotted, one review-path file.
const fakeStep = (step: number, version: string, throwAfterOutput: boolean = false) => async (state: RunState): Promise<void> => {
  fakeSession(state, step);
  writeFile(join(state.consumer.root, 'notes', 's' + step + '.txt'), version + ' s' + step + '\n');
  snapshot(state, 'notes/s' + step + '.txt', 'snapshots/s' + step + '/note.txt');
  writeFile(join(stepOutputDir(state), 'review', 's' + step + '.json'), '{"version":"' + version + '"}\n');
  if (throwAfterOutput) throw new Error('fake step ' + step + ' failed');
};

const seed = (): RunState['scripts'] => [{ label: 's0 fake seed', argv: ['seed'], status: 0, stdout: '', stderr: '' }];

const cases = (recording: string, steps: CaptureCase['steps']): Readonly<Record<CaseName, CaptureCase>> => ({
  local: { recording, seed, steps },
  sab: { recording, seed, steps: [] },
});

// writeRecording shells 'claude --version': a stub on PATH keeps the run free.
const withStubClaude = async (scratch: string, run: () => Promise<void>): Promise<void> => {
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'claude'), '#!/bin/sh\necho stub-claude-0.0.0\n');
  chmodSync(join(bin, 'claude'), 0o755);
  const saved: string | undefined = process.env.PATH;
  process.env.PATH = bin + delimiter + (saved ?? '');
  try {
    await run();
  } finally {
    if (saved === undefined) delete process.env.PATH;
    else process.env.PATH = saved;
  }
};

const runCapture = (dirs: Scratch, steps: CaptureCase['steps'], from: number): Promise<void> =>
  capture({
    cases: cases(dirs.recording, steps),
    createConsumer: fakeConsumer,
    evidenceRoot: dirs.evidenceRoot,
    evidenceDir: dirs.evidenceDir,
    from,
    command: 'bun capture-local.ts --case local (fake)',
    caseName: 'local',
  });

// A committed recording from an earlier capture, with a file no fake run writes.
const priorRecording = (recording: string): void => {
  writeFile(join(recording, '01-old-session', 'session.json'), '{"old":true}\n');
  writeFile(join(recording, 'snapshots', 's1', 'note.txt'), 'prior s1\n');
  writeFile(join(recording, 'snapshots', 'hashes.json'), '{"prior":true}\n');
  writeFile(join(recording, 'review', 'old-only.json'), '{"prior":true}\n');
  writeFile(join(recording, 'meta.json'), '{"prior":true}\n');
  writeFile(join(recording, 'scripts.json'), '[]\n');
};

const SESSION_FILES: readonly string[] = ['session.json', 'handoff.json', 'transcript-child.jsonl', 'claude-result.json', 'return.txt'];

const expectSessions = (dir: string, labels: readonly string[], label: string): void => {
  for (const [index, name] of labels.entries()) {
    for (const file of SESSION_FILES) {
      const rel: string = String(index + 1).padStart(2, '0') + '-' + name + '/' + file;
      expect(existsSync(join(dir, rel)), label + ': missing ' + rel).toBe(true);
    }
  }
};

test('criterion 1: a fake successful fresh run commits its staged snapshots/ and review/ with the run files', async () => {
  const dirs: Scratch = scratchDirs();
  try {
    priorRecording(dirs.recording);
    // A stale stage left in the case dir by an older run must not reach a fresh recording.
    writeFile(join(dirs.evidenceDir, 'stage', 'snapshots', 'stale', 'note.txt'), 'stale\n');
    await withStubClaude(dirs.scratch, () => runCapture(dirs, [fakeStep(1, 'new'), fakeStep(2, 'new'), fakeStep(3, 'new')], 1));
    const kept: Record<string, string> = files(dirs.recording);
    for (const step of [1, 2, 3]) {
      expect(kept['snapshots/s' + step + '/note.txt'], 'snapshot s' + step + ' in ' + Object.keys(kept).join(', ')).toBe('new s' + step + '\n');
      expect(kept['review/s' + step + '.json'], 'review s' + step + ' in ' + Object.keys(kept).join(', ')).toBe('{"version":"new"}\n');
    }
    for (const rel of ['scripts.json', 'snapshots/hashes.json', 'meta.json']) expect(kept[rel], 'missing ' + rel).toBeDefined();
    expectSessions(dirs.recording, ['s1-fake', 's2-fake', 's3-fake'], 'criterion 1');
    expect(JSON.parse(kept['snapshots/hashes.json'])).toEqual({ 's1-after': { fake: '1' }, 's2-after': { fake: '2' }, 's3-after': { fake: '3' } });
    for (const rel of ['01-old-session/session.json', 'review/old-only.json', 'snapshots/stale/note.txt']) {
      expect(kept[rel], 'file the run did not write: ' + rel).toBeUndefined();
    }
  } finally {
    rmSync(dirs.scratch, { recursive: true, force: true });
  }
});

test('criterion 2: a fake fresh run whose third step throws keeps the prior recording and stages its output into the failure evidence', async () => {
  const dirs: Scratch = scratchDirs();
  try {
    priorRecording(dirs.recording);
    const before: Record<string, string> = files(dirs.recording);
    await withStubClaude(dirs.scratch, async (): Promise<void> => {
      await expect(runCapture(dirs, [fakeStep(1, 'new'), fakeStep(2, 'new'), fakeStep(3, 'new', true)], 1)).rejects.toThrow('fake step 3 failed');
    });
    expect(files(dirs.recording), 'committed recording changed by a failed run').toEqual(before);
    const failures: string[] = readdirSync(dirs.evidenceRoot).filter((name) => /^failure-local-/.test(name));
    expect(failures.length, 'failure evidence under ' + dirs.evidenceRoot + ': ' + readdirSync(dirs.evidenceRoot).join(', ')).toBe(1);
    const failure: string = join(dirs.evidenceRoot, failures[0]);
    const kept: Record<string, string> = files(failure);
    expectSessions(failure, ['s1-fake', 's2-fake', 's3-fake'], 'criterion 2');
    for (const step of [1, 2, 3]) {
      expect(kept['snapshots/s' + step + '/note.txt'], 'staged snapshot s' + step + ' in ' + Object.keys(kept).join(', ')).toBe('new s' + step + '\n');
      expect(kept['review/s' + step + '.json'], 'staged review s' + step + ' in ' + Object.keys(kept).join(', ')).toBe('{"version":"new"}\n');
    }
  } finally {
    rmSync(dirs.scratch, { recursive: true, force: true });
  }
});

test('a recording write failure after the last step preserves the prior recording', async () => {
  const dirs: Scratch = scratchDirs();
  try {
    priorRecording(dirs.recording);
    const before: Record<string, string> = files(dirs.recording);
    const completeStep = fakeStep(1, 'new');
    const stepWithMissingHandoff = async (state: RunState): Promise<void> => {
      await completeStep(state);
      rmSync(join(state.consumer.root, '.spec/handoffs/s1-fake.json'));
    };
    await withStubClaude(dirs.scratch, async (): Promise<void> => {
      await expect(runCapture(dirs, [stepWithMissingHandoff], 1)).rejects.toMatchObject({ code: 'ENOENT' });
    });
    expect(files(dirs.recording)).toEqual(before);
  } finally {
    rmSync(dirs.scratch, { recursive: true, force: true });
  }
});

test('criterion 3: a run resumed --from S3 on an interrupted case dir commits the earlier staged output and no prior-recording file', async () => {
  const dirs: Scratch = scratchDirs();
  try {
    priorRecording(dirs.recording);
    await withStubClaude(dirs.scratch, async (): Promise<void> => {
      // The interrupted run: S1 and S2 complete, S3 stops partway with partial output staged.
      await expect(runCapture(dirs, [fakeStep(1, 'first'), fakeStep(2, 'first'), fakeStep(3, 'partial', true)], 1)).rejects.toThrow('fake step 3 failed');
      for (const name of readdirSync(dirs.evidenceRoot).filter((n) => /^failure-/.test(n))) rmSync(join(dirs.evidenceRoot, name), { recursive: true });
      expect(existsSync(join(dirs.evidenceDir, 'run-state.json')), 'interrupted run left no run state').toBe(true);
      // The resumed run: steps before S3 would fail if run again.
      const never = async (): Promise<void> => {
        throw new Error('a step before --from ran again');
      };
      await runCapture(dirs, [never, never, fakeStep(3, 'resumed')], 3);
    });
    const kept: Record<string, string> = files(dirs.recording);
    expect(kept['snapshots/s1/note.txt'], 'staged s1 from the interrupted run').toBe('first s1\n');
    expect(kept['snapshots/s2/note.txt'], 'staged s2 from the interrupted run').toBe('first s2\n');
    expect(kept['snapshots/s3/note.txt'], 'resumed s3').toBe('resumed s3\n');
    expect(kept['review/s1.json']).toBe('{"version":"first"}\n');
    expect(kept['review/s2.json']).toBe('{"version":"first"}\n');
    expect(kept['review/s3.json']).toBe('{"version":"resumed"}\n');
    expectSessions(dirs.recording, ['s1-fake', 's2-fake', 's3-fake'], 'criterion 3');
    for (const rel of ['01-old-session/session.json', 'review/old-only.json']) {
      expect(kept[rel], 'prior-recording file the run did not write: ' + rel).toBeUndefined();
    }
    expect(JSON.parse(kept['snapshots/hashes.json'])).toEqual({ 's1-after': { fake: '1' }, 's2-after': { fake: '2' }, 's3-after': { fake: '3' } });
  } finally {
    rmSync(dirs.scratch, { recursive: true, force: true });
  }
});

test('resuming a checkpoint from before staging leaves it intact and runs no steps', async () => {
  const dirs: Scratch = scratchDirs();
  try {
    priorRecording(dirs.recording);
    const before: Record<string, string> = files(dirs.recording);
    const consumer: ReplayConsumer = await fakeConsumer(dirs.evidenceDir);
    const saved: Omit<RunState, 'stage'> & { recording: string } = {
      consumer,
      recording: dirs.recording,
      completed: 1,
      outcomes: [],
      scripts: seed(),
      hashes: {},
    };
    const file: string = join(dirs.evidenceDir, 'run-state.json');
    const checkpoint: string = JSON.stringify(saved);
    writeFile(file, checkpoint);
    let resumed: boolean = false;
    const nextStep = fakeStep(2, 'resumed');
    const runNext = async (state: RunState): Promise<void> => {
      resumed = true;
      await nextStep(state);
    };
    await expect(runCapture(dirs, [fakeStep(1, 'new'), runNext], 2)).rejects.toBeInstanceOf(Error);
    expect(resumed).toBe(false);
    expect(readFileSync(file, 'utf8')).toBe(checkpoint);
    expect(files(dirs.recording)).toEqual(before);
  } finally {
    rmSync(dirs.scratch, { recursive: true, force: true });
  }
});
