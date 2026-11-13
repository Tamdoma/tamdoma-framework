/**
 * session-trace buildArgv tests: permission mode composition.
 * Default and skipPermissions: true keep --dangerously-skip-permissions;
 * skipPermissions: false drops it and appends --allowedTools Skill.
 * A budget adds --max-budget-usd; a failed session hands its cost to the caller.
 */

import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { buildArgv, launchSkillSessionAsync, SessionExitError, sessionExitError, type SkillLaunch } from './lib/session-trace';

const launch: SkillLaunch = { consumer: '/tmp/consumer', prompt: 'invoke some-skill', model: 'sonnet', effort: 'high' };

describe('buildArgv', () => {
  test('default launch keeps --dangerously-skip-permissions', () => {
    expect(buildArgv(launch)).toEqual([
      'claude', '-p', '--output-format', 'json',
      '--model', 'sonnet', '--effort', 'high',
      'invoke some-skill', '--dangerously-skip-permissions',
    ]);
  });

  test('skipPermissions true keeps --dangerously-skip-permissions', () => {
    const argv = buildArgv({ ...launch, skipPermissions: true });
    expect(argv).toContain('--dangerously-skip-permissions');
    expect(argv).not.toContain('--allowedTools');
  });

  test('skipPermissions false drops skip flag and appends --allowedTools Skill', () => {
    const argv = buildArgv({ ...launch, skipPermissions: false });
    expect(argv).toEqual([
      'claude', '-p', '--output-format', 'json',
      '--model', 'sonnet', '--effort', 'high',
      'invoke some-skill', '--allowedTools', 'Skill',
    ]);
    expect(argv).not.toContain('--dangerously-skip-permissions');
  });
});

describe('buildArgv budget', () => {
  test('a launch with a budget carries --max-budget-usd with the value as given', () => {
    const argv = buildArgv({ ...launch, maxBudgetUsd: '1.50' });
    const at = argv.indexOf('--max-budget-usd');
    expect(at).toBeGreaterThan(-1);
    expect(argv[at + 1]).toBe('1.50');
  });

  test('a launch without a budget carries no budget flag', () => {
    expect(buildArgv(launch)).not.toContain('--max-budget-usd');
  });
});

// A fake claude on PATH stands in for the CLI: it prints the given stdout and
// exits with the given code, the shapes recorded for claude 2.1.323
// (proof P-HR5: cap stop exits 1 with one result JSON on stdout).
describe('launchSkillSessionAsync non-zero exit', () => {
  const realPath = process.env.PATH ?? '';
  let binDir = '';
  let consumer = '';

  beforeEach(() => {
    binDir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-trace-fake-claude-'));
    consumer = fs.mkdtempSync(path.join(os.tmpdir(), 'session-trace-consumer-'));
    process.env.PATH = binDir + ':' + realPath;
  });

  afterEach(() => {
    process.env.PATH = realPath;
    fs.rmSync(binDir, { recursive: true, force: true });
    fs.rmSync(consumer, { recursive: true, force: true });
  });

  const fakeClaude = (stdout: string, exitCode: number): void => {
    const script = path.join(binDir, 'claude');
    fs.writeFileSync(script, `#!/bin/sh\ncat <<'JSON'\n${stdout}\nJSON\nexit ${exitCode}\n`);
    fs.chmodSync(script, 0o755);
  };

  const rejection = async (): Promise<SessionExitError> => {
    const handle = await launchSkillSessionAsync({ ...launch, consumer, env: { PATH: binDir + ':' + realPath } });
    const error = await handle.done.then(() => null, (caught: unknown) => caught);
    expect(error).toBeInstanceOf(SessionExitError);
    return error as SessionExitError;
  };

  test('a cap stop hands the result subtype and total_cost_usd to the caller', async () => {
    fakeClaude(JSON.stringify({ type: 'result', subtype: 'error_max_budget_usd', is_error: true, total_cost_usd: 0.1518188, session_id: 'cap-stop-session' }), 1);
    const error = await rejection();
    expect(error.exitCode).toBe(1);
    expect(error.timedOut).toBe(false);
    expect(error.cost).toEqual({ known: true, subtype: 'error_max_budget_usd', total_cost_usd: 0.1518188 });
  });

  test('a non-zero exit with no result JSON reports the cost as unknown', async () => {
    fakeClaude('Error: something broke before any result', 2);
    const error = await rejection();
    expect(error.exitCode).toBe(2);
    expect(error.cost).toEqual({ known: false });
  });

  test('a timed-out session with no result JSON reports the cost as unknown', () => {
    const error = sessionExitError({ stdout: '', stderr: '', exitCode: 143, timedOut: true });
    expect(error).toBeInstanceOf(SessionExitError);
    expect(error.timedOut).toBe(true);
    expect(error.cost).toEqual({ known: false });
  });
});
