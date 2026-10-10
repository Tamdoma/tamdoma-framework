/**
 * D5/D6 capture-route tests: TAMDOMA_CAPTURE_DIR routing in dispatch-costs,
 * session-trace spawns, run-effort-guard-live spawns and stop-excluded-worker
 * reads; plus the effort-guard flag defaults (--scratch-root, --receipts,
 * --artifact) that moved off .temp to mkdtemp roots under os.tmpdir().
 */

import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { captureHookStdin, captureSkillResponse } from '../../hooks/posttool/dispatch-costs';
import type { SkillDispatch } from '../../hooks/infrastructure/hook-state';
import { createTempProjectRoot, type TempProjectRoot } from '../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { launchSkillSessionAsync } from './lib/session-trace';
import { resolvePaths, runClaude, type RunSpec } from './run-effort-guard-live';
import { resolveArtifactPath } from './check-effort-guard-live';
import { findAttestation } from './stop-excluded-worker';

const TRACKED_ENV = [
  'TAMDOMA_CAPTURE_DIR',
  'TAMDOMA_CAPTURE_HOOK_STDIN',
  'TAMDOMA_CAPTURE_SKILL_RESPONSE',
  'CLAUDE_PROJECT_DIR',
] as const;

interface SpawnOptions { env?: Record<string, string | undefined>; cwd?: string }

const savedEnv = new Map<string, string | undefined>();
const spawnCalls: Array<{ argv: string[]; options: SpawnOptions }> = [];
let spawnSpy: ReturnType<typeof spyOn> | null = null;
let project: TempProjectRoot | null = null;

function stubSpawn(stdoutText: string, exitCode: number): void {
  spawnCalls.length = 0;
  spawnSpy = spyOn(Bun, 'spawn').mockImplementation(((
    argv: string[],
    options: SpawnOptions
  ) => {
    spawnCalls.push({ argv, options });
    return {
      stdout: new Response(stdoutText).body,
      stderr: new Response('').body,
      exited: Promise.resolve(exitCode),
      kill: () => undefined,
    } as unknown as Bun.Subprocess;
  }) as unknown as typeof Bun.spawn);
}

function useProjectRoot(prefix: string): string {
  project = createTempProjectRoot(prefix);
  resetRepoRootCache();
  return project.root;
}

beforeEach(() => {
  for (const name of TRACKED_ENV) savedEnv.set(name, process.env[name]);
});

afterEach(() => {
  spawnSpy?.mockRestore();
  spawnSpy = null;
  project?.cleanup();
  project = null;
  for (const name of TRACKED_ENV) {
    const value = savedEnv.get(name);
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
  resetRepoRootCache();
});

describe('dispatch-costs capture routing', () => {
  test('TAMDOMA_CAPTURE_DIR routes hook stdin capture under <dir>/hook-capture', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-route-'));
    process.env.TAMDOMA_CAPTURE_DIR = dir;
    process.env.TAMDOMA_CAPTURE_HOOK_STDIN = '1';
    captureHookStdin('pretool', { tool_use_id: 'tu-1', session_id: 's' });
    const file = path.join(dir, 'hook-capture', 'pretool-tu-1.json');
    expect(fs.existsSync(file)).toBe(true);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('TAMDOMA_CAPTURE_DIR routes skill response capture under <dir>/skill-response-capture', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-route-'));
    process.env.TAMDOMA_CAPTURE_DIR = dir;
    process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE = '1';
    captureSkillResponse({ tool_use_id: 'tu-2', tool_response: { agentId: 'a-1' } });
    const file = path.join(dir, 'skill-response-capture', 'tu-2.json');
    expect(fs.existsSync(file)).toBe(true);
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ agentId: 'a-1' });
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('unset TAMDOMA_CAPTURE_DIR keeps the legacy <repo>/.temp paths', () => {
    const root = useProjectRoot('capture-legacy-');
    delete process.env.TAMDOMA_CAPTURE_DIR;
    process.env.TAMDOMA_CAPTURE_HOOK_STDIN = '1';
    process.env.TAMDOMA_CAPTURE_SKILL_RESPONSE = '1';
    captureHookStdin('subagentstop', { agent_id: 'a-9' });
    captureSkillResponse({ tool_use_id: 'tu-9', tool_response: { ok: true } });
    expect(fs.existsSync(path.join(root, '.temp', 'hook-capture', 'subagentstop-a-9.json'))).toBe(true);
    expect(fs.existsSync(path.join(root, '.temp', 'skill-response-capture', 'tu-9.json'))).toBe(true);
  });
});

describe('spawn env routing', () => {
  test('session-trace spawns the claude session with TAMDOMA_CAPTURE_DIR=<consumer>/.temp', async () => {
    stubSpawn('not-json', 1);
    const handle = await launchSkillSessionAsync({
      consumer: '/tmp/cap-consumer',
      prompt: 'invoke some-skill',
      model: 'sonnet',
      effort: 'high',
    });
    await expect(handle.done).rejects.toThrow();
    expect(spawnCalls).toHaveLength(1);
    expect(spawnCalls[0].options.env?.TAMDOMA_CAPTURE_DIR).toBe(path.join('/tmp/cap-consumer', '.temp'));
    expect(spawnCalls[0].options.env?.TAMDOMA_CAPTURE_HOOK_STDIN).toBe('1');
  });

  test('run-effort-guard-live runClaude spawns with TAMDOMA_CAPTURE_DIR=<scratch>/.temp', async () => {
    stubSpawn('{"session_id":"sess-1"}', 0);
    const run: RunSpec = {
      run: 'verified',
      worker: 'w',
      env_overrides: {},
      settings_local: null,
      expected: 'verified',
    };
    const receipt = await runClaude('/tmp/effort-scratch', run);
    expect(receipt.session_id).toBe('sess-1');
    expect(spawnCalls).toHaveLength(1);
    expect(spawnCalls[0].options.env?.TAMDOMA_CAPTURE_DIR).toBe(path.join('/tmp/effort-scratch', '.temp'));
    expect(spawnCalls[0].options.env?.TAMDOMA_CAPTURE_HOOK_STDIN).toBe('1');
  });
});

describe('stop-excluded-worker capture lookup', () => {
  const dispatch: SkillDispatch = {
    session_id: 's',
    skill: 'some-skill',
    handoff_path: '/.spec/orchestrator/handoffs/h.json',
    log_path: '/.spec/testing/logs/some-skill/log.md',
    window_key: 'w',
    opened_at: 0,
    task_id: 't-7',
    agent_id: 'a-3',
  };

  test('findAttestation reads captures under TAMDOMA_CAPTURE_DIR/hook-capture', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-route-'));
    process.env.TAMDOMA_CAPTURE_DIR = dir;
    fs.mkdirSync(path.join(dir, 'hook-capture'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'hook-capture', 'taskstop-t-7.json'), '{"task_id":"t-7","result":"stopped"}', 'utf8');
    expect(findAttestation(dispatch)).toEqual({ kind: 'taskstop-capture', detail: 'taskstop-t-7.json' });
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('findAttestation keeps the <repo>/.temp fallback when TAMDOMA_CAPTURE_DIR is unset', () => {
    const root = useProjectRoot('capture-fallback-');
    delete process.env.TAMDOMA_CAPTURE_DIR;
    fs.mkdirSync(path.join(root, '.temp', 'hook-capture'), { recursive: true });
    fs.writeFileSync(path.join(root, '.temp', 'hook-capture', 'subagentstop-a-3.json'), '{"agent_id":"a-3"}', 'utf8');
    expect(findAttestation(dispatch)).toEqual({ kind: 'subagentstop-capture', detail: 'subagentstop-a-3.json' });
  });
});

describe('effort-guard flag routing', () => {
  test('run-effort-guard-live defaults scratch to mkdtemp and receipts to <scratch>/runs.json', () => {
    const { scratchRoot, receiptsPath } = resolvePaths([]);
    expect(scratchRoot.startsWith(path.join(os.tmpdir(), 'effort-guard-live-scratch-'))).toBe(true);
    expect(receiptsPath).toBe(path.join(scratchRoot, 'runs.json'));
    fs.rmSync(scratchRoot, { recursive: true, force: true });
  });

  test('run-effort-guard-live honors --scratch-root and --receipts', () => {
    const paths = resolvePaths(['--scratch-root', '/tmp/eg-scratch', '--receipts', '/tmp/eg-runs.json']);
    expect(paths.scratchRoot).toBe('/tmp/eg-scratch');
    expect(paths.receiptsPath).toBe('/tmp/eg-runs.json');
  });

  test('run-effort-guard-live --receipts default follows an explicit --scratch-root', () => {
    const paths = resolvePaths(['--scratch-root', '/tmp/eg-scratch']);
    expect(paths.receiptsPath).toBe('/tmp/eg-scratch/runs.json');
  });

  test('check-effort-guard-live defaults artifact to live-run.json in a mkdtemp under os.tmpdir()', () => {
    const artifactPath = resolveArtifactPath([]);
    expect(path.basename(artifactPath)).toBe('live-run.json');
    expect(artifactPath.startsWith(path.join(os.tmpdir(), 'effort-guard-artifact-'))).toBe(true);
    fs.rmSync(path.dirname(artifactPath), { recursive: true, force: true });
  });

  test('check-effort-guard-live honors --artifact', () => {
    expect(resolveArtifactPath(['--artifact', '/tmp/eg-live-run.json'])).toBe('/tmp/eg-live-run.json');
  });
});
