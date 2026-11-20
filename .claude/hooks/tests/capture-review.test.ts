import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { LANE_CONFIG } from './fixtures/client-voice-spine/scripts/capture-review';

const root: string = resolve(import.meta.dir, '../../..');
const spineRel: string = '.claude/hooks/tests/fixtures/client-voice-spine';
const shared: string = join(root, spineRel, 'scripts/capture-shared.ts');
const replay: string = join(root, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts');
const recorded: string = join(root, spineRel, 'review/satellite');

test('satellite record keeps the prior fixture when the verifier exits nonzero', () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'capture-review-verify-'));
  try {
    const fixtureRoot: string = join(scratch, 'checkout');
    const fixture: string = join(fixtureRoot, spineRel, 'review/satellite');
    const skill: string = join(fixtureRoot, '.claude/skills/write-review-copy');
    const home: string = join(scratch, 'home');
    const preload: string = join(scratch, 'replay-review.ts');
    mkdirSync(fixture, { recursive: true });
    mkdirSync(dirname(skill), { recursive: true });
    mkdirSync(home);
    symlinkSync(join(root, '.claude/skills/write-review-copy'), skill);
    const previousVerify: string = readFileSync(join(recorded, 'verify-network.json'), 'utf8');
    writeFileSync(join(fixture, 'verify-network.json'), previousVerify);
    // Replay the recorded model output while the capture and verifier run normally.
    writeFileSync(preload, `
      import { mock } from 'bun:test';
      import { readFileSync } from 'node:fs';
      import { join } from 'node:path';
      import type { ReplayConsumer } from ${JSON.stringify(replay)};
      import type { SessionOutcome, SessionSpec, WorkspaceTarget } from ${JSON.stringify(shared)};
      const replay = await import(${JSON.stringify(replay)});
      const { createReplayConsumer } = replay;
      const shared = await import(${JSON.stringify(shared)});
      const source: string = ${JSON.stringify(recorded)};
      const session: string = join(source, '01-review');
      mock.module(${JSON.stringify(replay)}, () => ({
        ...replay,
        createReplayConsumer: (dir: string): Promise<ReplayConsumer> => createReplayConsumer(dir, { allowDirtySource: true }),
      }));
      mock.module(${JSON.stringify(shared)}, () => ({
        ...shared,
        ROOT: ${JSON.stringify(fixtureRoot)},
        runSession: async (consumer: ReplayConsumer, target: WorkspaceTarget, spec: SessionSpec): Promise<SessionOutcome> => {
          const review: { sessions: SessionOutcome[] } = JSON.parse(readFileSync(join(source, 'meta.json'), 'utf8'));
          const record: SessionOutcome['record'] = JSON.parse(readFileSync(join(session, 'session.json'), 'utf8'));
          const dispatch = record.dispatches[0];
          shared.writeWorkspaceState(consumer.root, target, spec.phase);
          shared.restore(consumer.root, join(source, 'after'), join(consumer.root, ${JSON.stringify(LANE_CONFIG.satellite.copyRootRel)}));
          const logName: string = shared.today() + '-' + ${JSON.stringify(LANE_CONFIG.satellite.project)} + '-' + spec.phase + '.md';
          shared.restore(consumer.root, join(source, 'log.md'), join(consumer.root, shared.workspaceRel(target), 'logs/writing/write-review-copy', logName));
          shared.restore(consumer.root, join(session, 'handoff.json'), join(consumer.root, spec.handoffRel));
          shared.restore(consumer.root, join(session, 'captures'), join(consumer.root, '.temp/hook-capture'));
          return {
            ...review.sessions[0],
            record: { ...record, dispatches: [{ ...dispatch, child_transcript_path: join(session, dispatch.child_transcript_path) }] },
            claude_result: readFileSync(join(session, 'claude-result.json'), 'utf8'),
          };
        },
      }));
    `);

    const result = spawnSync(process.execPath, [
      '--preload', preload, join(root, spineRel, 'scripts/capture-review.ts'),
      '--case', 'record', '--lanes', 'satellite', '--evidence-root', join(scratch, 'evidence'),
    ], {
      cwd: root,
      env: { ...process.env, HOME: home, BUN_INSTALL_CACHE_DIR: process.env.BUN_INSTALL_CACHE_DIR ?? join(homedir(), '.bun/install/cache') },
      encoding: 'utf8',
    });

    expect(readFileSync(join(fixture, 'verify-network.json'), 'utf8')).toBe(previousVerify);
    expect(result.status, result.stdout + result.stderr).toBe(1);
    expect(result.stderr).toContain('VERIFY_PHASE_ENTRY');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
// Builds a full replay consumer like capture-failure-mode.test.ts, so it
// takes the same budget: 10.6 s alone, 55.9 s under framework:verify load.
}, 120_000);
