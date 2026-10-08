import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, expect, test } from 'bun:test';

const repo: string = path.resolve(import.meta.dir, '../../..');
const roots: string[] = [];
const scratchRel: string = '.temp/client-voice/satellite-writing-brief';
const recorderRel: string = '.claude/workflow/scripts/record-satellite-write-stage.ts';

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function fixture(): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-recorder-cleanup-'));
  roots.push(root);
  const scripts: string = path.join(root, '.claude/workflow/scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(path.join(repo, recorderRel), path.join(root, recorderRel));
  fs.symlinkSync(path.join(repo, '.claude/workflow/scripts/lib'), path.join(scripts, 'lib'));
  fs.symlinkSync(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'), path.join(scripts, 'run-satellite-live-replay.ts'));
  fs.symlinkSync(path.join(repo, '.claude/skills'), path.join(root, '.claude/skills'));
  fs.mkdirSync(path.join(root, '.claude/hooks/tests/fixtures/client-voice-spine'), { recursive: true });
  fs.symlinkSync(path.join(repo, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write'), path.join(root, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write'));
  fs.writeFileSync(path.join(root, '.claude.json'), JSON.stringify({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } }));
  fs.writeFileSync(path.join(root, 'preload.ts'), `
import { mock } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
const root: string = ${JSON.stringify(root)};
const repo: string = ${JSON.stringify(repo)};
const os = await import('os');
mock.module('os', () => ({ ...os, homedir: () => root }));
const consumerModule = await import(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'), () => ({
  ...consumerModule,
  createReplayConsumer: async (evidenceDir: string) => {
    const consumer: string = path.join(evidenceDir, 'consumer');
    fs.mkdirSync(path.join(consumer, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(consumer, '.claude/settings.json'), '{}');
    consumerModule.acceptConsumerTrust(consumer, path.join(root, '.claude.json'));
    if (process.env.RECORDER_TEST_FAILURE === 'setup') throw new Error('fixture setup failure');
    return { root: consumer, revision: 'fixture', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
  },
}));
const replay = await import(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/run-satellite-live-replay.ts'), () => ({
  ...replay,
  applyConsumerEnv: () => {}, bootstrapWorkspaceState: () => {}, enterBlueprint: () => {},
  advanceOrdinary: () => {}, advanceChecked: () => {}, clearPendingLogReads: () => {},
  readPinnedTier: () => ({ model: 'claude-sonnet-5-5', effort: 'high' }),
  runBun: (_args: string[], consumer: string) => {
    const handoffs: string = path.join(replay.consumerPaths(consumer, 'summit-notes-2026-q4').controlRoot, 'content-handoffs/round-1');
    fs.mkdirSync(handoffs, { recursive: true });
    fs.writeFileSync(path.join(handoffs, 'fixture.json'), '{}');
  },
  runBatchChunk: async () => {
    if (process.env.RECORDER_TEST_FAILURE === 'session') throw new Error('fixture session failure');
    const transcript: string = path.join(root, 'child.jsonl');
    fs.writeFileSync(transcript, '');
    return [{ session_id: 'fixture', dispatches: [{ skill: 'meta-batch-slot-6', child_transcript_path: transcript }] }];
  },
  runGatePhase: () => ({ repairUnitIds: [], handoffAbs: 'fixture' }),
}));
const trace = await import(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'), () => ({
  ...trace, checkChildTier: () => ({ pass: false, failure: 'fixture tier failure' }),
}));
`);
  return root;
}

function run(root: string, failure: string): { code: number; stderr: string } {
  const result = Bun.spawnSync({
    cmd: [process.execPath, '--preload', path.join(root, 'preload.ts'), path.join(root, recorderRel)],
    cwd: root,
    env: { ...process.env, RECORDER_TEST_FAILURE: failure },
    stdout: 'pipe', stderr: 'pipe',
  });
  return { code: result.exitCode, stderr: result.stderr.toString() };
}

for (const failure of ['setup', 'session', 'tier']) {
  test(`failed ${failure} attempt removes scratch and trust without a model call`, () => {
    const root: string = fixture();
    const result: { code: number; stderr: string } = run(root, failure);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`fixture ${failure} failure`);
    expect(fs.existsSync(path.join(root, scratchRel))).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(root, '.claude.json'), 'utf8'))).toEqual({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } });
  });
}

test('pre-existing scratch is refused and preserved', () => {
  const root: string = fixture();
  const scratch: string = path.join(root, scratchRel);
  fs.mkdirSync(scratch, { recursive: true });
  fs.writeFileSync(path.join(scratch, 'existing.txt'), 'preserve');
  const result: { code: number; stderr: string } = run(root, 'setup');
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('already exists');
  expect(fs.readFileSync(path.join(scratch, 'existing.txt'), 'utf8')).toBe('preserve');
});
