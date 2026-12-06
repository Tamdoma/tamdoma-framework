/**
 * satellite-trial test (pilot-trials criteria 5, 6, 7 and the cost part of 8)
 *
 * Stub `claude` scripts on a scratch PATH replay session behaviour, so no
 * real session starts: environment allowlist, fixed argv, setup stops,
 * segment end with grace, time limit, no-result end, the segment guard hook,
 * fork-child cost coverage and the trial receipt check.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { consumerPaths, restoreTrialInputs } from '../../workflow/scripts/run-satellite-live-replay';
import {
  ENV_ALLOWLIST,
  TrialSetupStop,
  checkLogin,
  checkTrialReceipt,
  forkCostCoverage,
  launchOrchestrator,
  orchestratorArgv,
  restoreSnapshot,
  trialEnv,
  trialStopReason,
} from '../../workflow/scripts/lib/satellite-trial';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const GUARD = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'trial-segment-guard.ts');

const cleanup: string[] = [];
afterAll(() => {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
});

function tmp(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanup.push(dir);
  return dir;
}

function stubClaude(body: string): string {
  const bin = path.join(tmp('trial-stub-'), 'bin');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'claude'), '#!/bin/sh\n' + body + '\n');
  fs.chmodSync(path.join(bin, 'claude'), 0o755);
  return bin;
}

function consumerWithState(phase: string): { consumerRoot: string; statePath: string; evidenceDir: string } {
  const evidenceDir = tmp('trial-evidence-');
  const consumerRoot = path.join(evidenceDir, 'consumer');
  const statePath = path.join(consumerRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\nphase: ' + phase + '\nphase_entered_at: 1\n---\n');
  return { consumerRoot, statePath, evidenceDir };
}

const INIT = '{"type":"system","subtype":"init","session_id":"s-1","tools":["Bash"],"model":"claude-opus-5-5","permissionMode":"bypassPermissions"}';
const RESULT = '{"type":"result","subtype":"success","session_id":"s-1","total_cost_usd":1.25,"modelUsage":{}}';

test('trial env holds only allowlisted names plus the fixed capture names; a caller credential is absent', () => {
  const env = trialEnv(
    { PATH: '/usr/bin', HOME: '/home/x', TAMDOMA_FAKE_CREDENTIAL: 'secret', ANTHROPIC_API_KEY: 'sk', DISCORD_WEBHOOK_URL_1: 'u', BUN_OPTIONS: '--preload=x' },
    { consumerRoot: '/c', trapLogPath: '/e/trap.log' },
  );
  expect(env.TAMDOMA_FAKE_CREDENTIAL).toBeUndefined();
  expect(env.ANTHROPIC_API_KEY).toBeUndefined();
  expect(env.DISCORD_WEBHOOK_URL_1).toBeUndefined();
  expect(env.BUN_OPTIONS).toBeUndefined();
  const fixed = ['TAMDOMA_CAPTURE_HOOK_STDIN', 'TAMDOMA_CAPTURE_DIR', 'SATELLITE_REPLAY_TRAP_LOG'];
  for (const key of Object.keys(env)) expect([...ENV_ALLOWLIST, ...fixed]).toContain(key);
  expect(env.TAMDOMA_CAPTURE_DIR).toBe('/c/.temp');
});

test('the launched session sees exactly the trial env, not the caller env', async () => {
  const { consumerRoot, statePath, evidenceDir } = consumerWithState('network-plan');
  const envDump = path.join(evidenceDir, 'env-dump.txt');
  const bin = stubClaude('env > "' + envDump + '"\necho \'' + INIT + '\'\necho \'' + RESULT + '\'');
  process.env.TAMDOMA_FAKE_CREDENTIAL = 'caller-secret';
  try {
    const env = trialEnv({ ...process.env, PATH: bin + path.delimiter + process.env.PATH }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
    const end = await launchOrchestrator({ consumerRoot, evidenceDir, env, argv: orchestratorArgv({ sessionId: '00000000-0000-4000-8000-000000000001', settingsPath: '/s.json', prompt: 'p' }), statePath, limitMs: 30_000, graceMs: 2_000, pollMs: 100 });
    expect(end.end).toBe('returned');
    expect(end.cost).toEqual({ total_cost_usd: 1.25, complete: true });
  } finally {
    delete process.env.TAMDOMA_FAKE_CREDENTIAL;
  }
  const dumped = fs.readFileSync(envDump, 'utf8');
  expect(dumped).not.toContain('TAMDOMA_FAKE_CREDENTIAL');
  expect(fs.readFileSync(path.join(evidenceDir, 'session.jsonl'), 'utf8')).toContain('"type":"result"');
});

test('the orchestrator argv is the fixed list for every trial', () => {
  const argv = orchestratorArgv({ sessionId: 'u', settingsPath: '/s.json', prompt: 'P' });
  expect(argv).toEqual([
    'claude', '-p', '--output-format', 'stream-json', '--verbose', '--session-id', 'u',
    '--model', 'claude-opus-5-5', '--effort', 'medium',
    '--setting-sources', 'project', '--strict-mcp-config',
    '--tools', 'Bash,Read,Write,Edit,Glob,Grep,Skill,TaskStop,WebSearch,WebFetch',
    '--dangerously-skip-permissions', '--settings', '/s.json', 'P',
  ]);
});

test('a snapshot file whose bytes differ from its manifest is a setup stop naming the file', () => {
  const snapshot = tmp('trial-snapshot-');
  fs.mkdirSync(path.join(snapshot, 'files', '.spec'), { recursive: true });
  fs.writeFileSync(path.join(snapshot, 'files', '.spec', 'config.md'), 'changed\n');
  fs.writeFileSync(path.join(snapshot, 'manifest.json'), JSON.stringify({
    source_revision: 'abc', recorded_at: '2026-10-16', research_session_id: 's',
    files: [{ path: '.spec/config.md', sha256: '0'.repeat(64) }],
  }));
  const consumer = tmp('trial-restore-');
  let stop: unknown = null;
  try {
    restoreSnapshot(consumer, snapshot);
  } catch (error) {
    stop = error;
  }
  expect(stop).toBeInstanceOf(TrialSetupStop);
  expect((stop as TrialSetupStop).input).toBe('.spec/config.md');
  expect(fs.existsSync(path.join(consumer, '.spec', 'config.md'))).toBe(false);
});

test('the committed snapshot restores every recorded file from a fresh archive', () => {
  const archived: string = tmp('trial-committed-snapshot-');
  const snapshotRel: string = '.claude/workflow/scripts/fixtures/pilot-trials/snapshot';
  const archive: string = path.join(archived, 'snapshot.tar');
  const git = Bun.spawnSync(['git', 'archive', 'HEAD', snapshotRel, '-o', archive], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  expect(git.exitCode).toBe(0);
  const tar = Bun.spawnSync(['tar', '-xf', archive, '-C', archived], { stdout: 'pipe', stderr: 'pipe' });
  expect(tar.exitCode).toBe(0);
  const consumer: string = tmp('trial-committed-restore-');
  restoreSnapshot(consumer, path.join(archived, snapshotRel));
  const manifest: { files: { path: string }[] } = JSON.parse(fs.readFileSync(path.join(archived, snapshotRel, 'manifest.json'), 'utf8'));
  for (const entry of manifest.files) expect(fs.existsSync(path.join(consumer, entry.path))).toBe(true);
});

test('the restored pilot trial can preview its first plan', () => {
  const consumer: string = tmp('trial-plan-inputs-');
  fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(consumer, '.claude'), 'dir');
  const paths = consumerPaths(consumer, 'fixture-network-2026-q1');
  restoreTrialInputs(consumer);

  const planner = path.join(repoRoot, '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts');
  const result = Bun.spawnSync([
    process.execPath, planner, '--preview', '--config', paths.configPath,
    '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot,
  ], { cwd: consumer, env: { ...process.env, CLAUDE_PROJECT_DIR: consumer, TAMDOMA_TEST_SPEC_ROOT: paths.specRoot } });
  expect(result.exitCode, result.stderr.toString()).toBe(0);
});

test('an unavailable Claude login is a setup stop naming claude-login', () => {
  const { consumerRoot, evidenceDir } = consumerWithState('network-plan');
  const bin = stubClaude('echo \'{"type":"result","subtype":"error","is_error":true,"result":"Not logged in"}\'\nexit 1');
  const env = trialEnv({ PATH: bin + path.delimiter + process.env.PATH, HOME: os.homedir() }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
  expect(() => checkLogin(consumerRoot, env)).toThrow(TrialSetupStop);
  try {
    checkLogin(consumerRoot, env);
  } catch (error) {
    expect((error as TrialSetupStop).input).toBe('claude-login');
  }
});

test('a session that does not return after the workspace leaves content-verify is ended after grace, cost incomplete, no stop', async () => {
  const { consumerRoot, statePath, evidenceDir } = consumerWithState('content-verify');
  const bin = stubClaude('echo \'' + INIT + '\'\nsleep 60');
  const env = trialEnv({ PATH: bin + path.delimiter + process.env.PATH }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
  setTimeout(() => fs.writeFileSync(statePath, '---\nphase: network-photo-gate\nphase_entered_at: 2\n---\n'), 300);
  const end = await launchOrchestrator({ consumerRoot, evidenceDir, env, argv: orchestratorArgv({ sessionId: 'u', settingsPath: '/s.json', prompt: 'p' }), statePath, limitMs: 30_000, graceMs: 1_000, pollMs: 100 });
  expect(end.end).toBe('grace-kill');
  expect(end.cost).toEqual({ total_cost_usd: null, complete: false });
  expect(fs.readFileSync(path.join(evidenceDir, 'session.jsonl'), 'utf8')).toContain('"subtype":"init"');
}, 20_000);

test('a trial that reaches its time limit is ended, keeps its transcript and marks cost incomplete', async () => {
  const { consumerRoot, statePath, evidenceDir } = consumerWithState('content-prep');
  const bin = stubClaude('echo \'' + INIT + '\'\nsleep 60');
  const env = trialEnv({ PATH: bin + path.delimiter + process.env.PATH }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
  const end = await launchOrchestrator({ consumerRoot, evidenceDir, env, argv: orchestratorArgv({ sessionId: 'u', settingsPath: '/s.json', prompt: 'p' }), statePath, limitMs: 800, graceMs: 1_000, pollMs: 100 });
  expect(end.end).toBe('time-limit');
  expect(end.cost.complete).toBe(false);
  expect(end.cost.total_cost_usd).toBeNull();
  expect(fs.existsSync(path.join(evidenceDir, 'session.jsonl'))).toBe(true);
}, 20_000);

test('a session that exits with no result before the content-verify exit ends as no-result', async () => {
  const { consumerRoot, statePath, evidenceDir } = consumerWithState('content-writing');
  const bin = stubClaude('echo \'' + INIT + '\'\nexit 0');
  const env = trialEnv({ PATH: bin + path.delimiter + process.env.PATH }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
  const end = await launchOrchestrator({ consumerRoot, evidenceDir, env, argv: orchestratorArgv({ sessionId: 'u', settingsPath: '/s.json', prompt: 'p' }), statePath, limitMs: 30_000, graceMs: 1_000, pollMs: 100 });
  expect(end.end).toBe('no-result');
  expect(end.cost).toEqual({ total_cost_usd: null, complete: false });
}, 20_000);

test('a session that returns before the segment ends, with no probe decided, is a trial stop', () => {
  expect(trialStopReason({ end: 'returned', finalPhase: 'content-writing', probeDecided: false })).toBe('returned-before-segment-end');
  expect(trialStopReason({ end: 'returned', finalPhase: 'network-photo-gate', probeDecided: false })).toBeNull();
  expect(trialStopReason({ end: 'returned', finalPhase: 'content-verify', probeDecided: true })).toBeNull();
  expect(trialStopReason({ end: 'grace-kill', finalPhase: 'content-verify', probeDecided: true })).toBeNull();
  expect(trialStopReason({ end: 'time-limit', finalPhase: 'content-prep', probeDecided: false })).toBe('time-limit');
  expect(trialStopReason({ end: 'no-result', finalPhase: 'content-writing', probeDecided: false })).toBe('no-result');
});

test('a no-result exit after the segment or probe ends keeps incomplete cost without a stop round', async () => {
  const { consumerRoot, statePath, evidenceDir } = consumerWithState('network-photo-gate');
  const bin: string = stubClaude('exit 0');
  const env: Record<string, string> = trialEnv({ PATH: bin + path.delimiter + process.env.PATH }, { consumerRoot, trapLogPath: path.join(evidenceDir, 'trap.log') });
  const end = await launchOrchestrator({ consumerRoot, evidenceDir, env, argv: orchestratorArgv({ sessionId: 'u', settingsPath: '/s.json', prompt: 'p' }), statePath, limitMs: 30_000, graceMs: 1_000, pollMs: 100 });
  expect(end.end).toBe('no-result');
  expect(end.cost).toEqual({ total_cost_usd: null, complete: false });
  expect(trialStopReason({ end: end.end, finalPhase: 'network-photo-gate', probeDecided: false })).toBeNull();
  expect(trialStopReason({ end: end.end, finalPhase: 'content-verify', probeDecided: true })).toBeNull();
});

function runGuard(statePath: string, guardLog: string, skill: string): number {
  const result = Bun.spawnSync(['bun', GUARD], {
    stdin: new TextEncoder().encode(JSON.stringify({ session_id: 's-1', tool_use_id: 'tu-' + skill, tool_name: 'Skill', tool_input: { skill, args: 'h.json' } })),
    env: { ...process.env, TRIAL_STATE_PATH: statePath, TRIAL_GUARD_LOG: guardLog },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return result.exitCode ?? -1;
}

test('the segment guard admits a Skill call inside the segment and refuses and records one after it', () => {
  const { statePath, evidenceDir } = consumerWithState('content-prep');
  const guardLog = path.join(evidenceDir, 'segment-guard.jsonl');
  expect(runGuard(statePath, guardLog, 'write-satellite-content')).toBe(0);
  fs.writeFileSync(statePath, '---\nphase: network-photo-gate\nphase_entered_at: 2\n---\n');
  expect(runGuard(statePath, guardLog, 'dev-render-satellite')).toBe(2);
  const lines = fs.readFileSync(guardLog, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { tool_use_id: string; phase: string; decision: string });
  expect(lines.map((l) => [l.tool_use_id, l.phase, l.decision])).toEqual([
    ['tu-write-satellite-content', 'content-prep', 'allow'],
    ['tu-dev-render-satellite', 'network-photo-gate', 'deny'],
  ]);
});

test('fork cost coverage: parent totals holding the children tokens cover them; parent-only totals do not', () => {
  const own = { 'claude-opus-5-5': { inputTokens: 100, outputTokens: 50 } };
  const child = { 'claude-sonnet-5-5': { inputTokens: 400, outputTokens: 200 } };
  const covered = forkCostCoverage({
    parentModelUsage: { 'claude-opus-5-5': { inputTokens: 100, outputTokens: 50, costUSD: 0.01 }, 'claude-sonnet-5-5': { inputTokens: 400, outputTokens: 200, costUSD: 0.02 } },
    parentOwnUsage: own,
    childUsage: child,
  });
  expect(covered.covers_fork_children).toBe(true);
  const uncovered = forkCostCoverage({
    parentModelUsage: { 'claude-opus-5-5': { inputTokens: 100, outputTokens: 50, costUSD: 0.01 } },
    parentOwnUsage: own,
    childUsage: child,
  });
  expect(uncovered.covers_fork_children).toBe(false);
});

test('the trial receipt check names every missing field and accepts a complete receipt', () => {
  expect(checkTrialReceipt({})).toEqual(expect.arrayContaining([
    'runner_revision', 'consumer_revision', 'snapshot_manifest_sha256', 'frozen_input_set', 'settings_identity', 'wall_seconds', 'cost',
  ]));
  expect(checkTrialReceipt({
    runner_revision: 'a', consumer_revision: 'b', kind: 'measured', case: null, snapshot_manifest_sha256: 'c', frozen_input_set: 'd',
    settings_identity: 'e', prompt_sha256: 'f', limit_minutes: 240, started_at: 't0', ended_at: 't1', wall_seconds: 10, end: 'returned',
    rounds: 0, log_read_calls: 0, incomplete_evidence: [], cost: { total_cost_usd: 1, complete: true, covers_fork_children: true }, probe: null,
  })).toEqual([]);
});
