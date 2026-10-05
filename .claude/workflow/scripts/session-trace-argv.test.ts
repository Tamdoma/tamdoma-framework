/**
 * session-trace buildArgv tests: permission mode composition.
 * Default and skipPermissions: true keep --dangerously-skip-permissions;
 * skipPermissions: false drops it and appends --allowedTools Skill.
 */

import { describe, expect, test } from 'bun:test';
import { buildArgv, type SkillLaunch } from './lib/session-trace';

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
