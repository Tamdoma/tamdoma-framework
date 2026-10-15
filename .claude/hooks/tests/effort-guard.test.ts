/**
 * effort-guard Test
 *
 * Literal-input unit tests for the pure dispatch guard rules plus
 * temp-dir tests for the read-only settings reader:
 * - pin missing, slot/worker pin mismatch
 * - env override mismatch and match
 * - caps below, equal, above pin and lowest-of-many
 * - model allow/block with managed-overrides-user and aliases
 * - classifyEvidence verified/mismatch/unverified/no-model-request
 * - readEffortSettings caps, availableModels, unreadable sources, no writes
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import {
  EFFORT_ORDER,
  HOST_VERSION_FLOOR,
  classifyEvidence,
  compareVersions,
  evaluateDispatch,
} from '../infrastructure/effort-guard';
import type { EvaluateInput } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';

const PIN = { model: 'claude-opus-5-5', effort: 'medium' };

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function input(overrides: Partial<EvaluateInput> = {}): EvaluateInput {
  return {
    pin: PIN,
    pinRequired: true,
    envOverride: null,
    caps: [],
    availableModels: { managed: null, user: null },
    ...overrides,
  };
}

function blockedReason(result: ReturnType<typeof evaluateDispatch>): string {
  expect(result.allow).toBe(false);
  return result.allow === false ? result.reason : '';
}

test('exports the effort order and host floor', () => {
  expect(EFFORT_ORDER).toEqual(['low', 'medium', 'high', 'xhigh', 'max']);
  expect(HOST_VERSION_FLOOR).toBe('2.1.280');
});

describe('compareVersions', () => {
  test('equal versions compare 0', () => {
    expect(compareVersions('2.1.280', '2.1.280')).toBe(0);
  });

  test('numeric tuple compare, not string suffix', () => {
    expect(compareVersions('2.1.9', '2.1.280')).toBeLessThan(0);
    expect(compareVersions('2.1.280', '2.1.9')).toBeGreaterThan(0);
    expect(compareVersions('2.10.0', '2.9.0')).toBeGreaterThan(0);
  });

  test('shorter tuple pads with zero', () => {
    expect(compareVersions('2.1', '2.1.0')).toBe(0);
    expect(compareVersions('2.1.280', '2.1')).toBeGreaterThan(0);
  });
});

describe('evaluateDispatch', () => {
  test('missing pin blocks as effort-pin-missing', () => {
    expect(blockedReason(evaluateDispatch(input({ pin: null })))).toBe('effort-pin-missing');
  });

  test('missing pin on an inline skill allows with no effort checks', () => {
    const result = evaluateDispatch(input({
      pin: null,
      pinRequired: false,
      envOverride: 'high',
      caps: [{ source: 'user settings', level: 'low' }],
      availableModels: { managed: null, user: ['haiku'] },
    }));
    expect(result).toEqual({ allow: true });
  });

  test('slot pin differing from worker pin blocks as slot-worker-pin-mismatch', () => {
    const result = evaluateDispatch(input({ slotPin: { model: 'claude-opus-5-5', effort: 'high' } }));
    expect(blockedReason(result)).toBe('slot-worker-pin-mismatch');
  });

  test('equal slot pin allows', () => {
    expect(evaluateDispatch(input({ slotPin: PIN })).allow).toBe(true);
  });

  test('env override differing from pin blocks as effort-override-mismatch', () => {
    expect(blockedReason(evaluateDispatch(input({ envOverride: 'high' })))).toBe('effort-override-mismatch');
  });

  test('env override matching pin allows', () => {
    expect(evaluateDispatch(input({ envOverride: 'medium' })).allow).toBe(true);
  });

  test('cap below pin blocks as effort-cap-below-pin', () => {
    const result = evaluateDispatch(input({ caps: [{ source: 'project-settings', level: 'low' }] }));
    expect(blockedReason(result)).toBe('effort-cap-below-pin');
  });

  test('cap equal to pin allows', () => {
    expect(evaluateDispatch(input({ caps: [{ source: 'project-settings', level: 'medium' }] })).allow).toBe(true);
  });

  test('cap above pin allows', () => {
    expect(evaluateDispatch(input({ caps: [{ source: 'project-settings', level: 'max' }] })).allow).toBe(true);
  });

  test('lowest of several caps applies', () => {
    const result = evaluateDispatch(input({
      caps: [
        { source: 'user-settings', level: 'max' },
        { source: 'managed-settings', level: 'low' },
        { source: 'project-settings', level: 'high' },
      ],
    }));
    expect(blockedReason(result)).toBe('effort-cap-below-pin');
    if (result.allow === false) {
      expect(result.detail).toContain('managed-settings');
    }
  });

  test('model excluded by user list blocks as model-not-available', () => {
    const result = evaluateDispatch(input({ availableModels: { managed: null, user: ['claude-sonnet-4-5'] } }));
    expect(blockedReason(result)).toBe('model-not-available');
  });

  test('model included by exact id allows', () => {
    expect(evaluateDispatch(input({ availableModels: { managed: null, user: ['claude-opus-5-5'] } })).allow).toBe(true);
  });

  test('model included by family alias allows', () => {
    expect(evaluateDispatch(input({ availableModels: { managed: null, user: ['opus'] } })).allow).toBe(true);
  });

  test('managed list applies alone and allows', () => {
    const result = evaluateDispatch(input({ availableModels: { managed: ['opus'], user: ['sonnet'] } }));
    expect(result.allow).toBe(true);
  });

  test('managed list applies alone and blocks despite user list', () => {
    const result = evaluateDispatch(input({ availableModels: { managed: ['sonnet'], user: ['claude-opus-5-5'] } }));
    expect(blockedReason(result)).toBe('model-not-available');
  });

  test('no readable list allows', () => {
    expect(evaluateDispatch(input({ availableModels: { managed: null, user: null } })).allow).toBe(true);
  });
});

describe('classifyEvidence', () => {
  const expected = { model: 'claude-opus-5-5', effort: 'medium' };

  function observed(overrides: Record<string, unknown> = {}) {
    return {
      models: ['claude-opus-5-5'],
      efforts: ['medium'],
      hookEffortLevel: 'medium',
      hostVersions: ['2.1.280'],
      complete: true,
      assistantMessages: 1,
      ...overrides,
    };
  }

  test('complete matching evidence verifies', () => {
    expect(classifyEvidence(expected, observed())).toBe('verified');
  });

  test('null hook effort level still verifies', () => {
    expect(classifyEvidence(expected, observed({ hookEffortLevel: null }))).toBe('verified');
  });

  test('model disagreement on complete evidence is mismatch', () => {
    expect(classifyEvidence(expected, observed({ models: ['claude-sonnet-4-5'] }))).toBe('mismatch');
  });

  test('effort disagreement is mismatch', () => {
    expect(classifyEvidence(expected, observed({ efforts: ['high'] }))).toBe('mismatch');
  });

  test('hook effort disagreement is mismatch', () => {
    expect(classifyEvidence(expected, observed({ hookEffortLevel: 'low' }))).toBe('mismatch');
  });

  test('below-floor host version is mismatch', () => {
    expect(classifyEvidence(expected, observed({ hostVersions: ['2.1.279'] }))).toBe('mismatch');
  });

  test('incomplete evidence is unverified', () => {
    expect(classifyEvidence(expected, observed({ complete: false }))).toBe('unverified');
  });

  test('closed interval with zero assistant entries is no-model-request', () => {
    expect(classifyEvidence(expected, observed({
      models: [], efforts: [], hookEffortLevel: null, hostVersions: [], assistantMessages: 0,
    }))).toBe('no-model-request');
  });

  test('assistant entry missing a model is mismatch, not verified', () => {
    expect(classifyEvidence(expected, observed({ models: [], assistantMessages: 1 }))).toBe('mismatch');
  });

  test('assistant entry missing an effort is mismatch, not verified', () => {
    expect(classifyEvidence(expected, observed({ efforts: [], assistantMessages: 1 }))).toBe('mismatch');
  });

  test('assistant entry missing a host version is mismatch, not verified', () => {
    expect(classifyEvidence(expected, observed({ hostVersions: [], assistantMessages: 1 }))).toBe('mismatch');
  });
});

describe('readEffortSettings', () => {
  function tempDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    cleanupPaths.push(dir);
    return dir;
  }

  function writeJson(filePath: string, data: Record<string, unknown>): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data));
  }

  test('reads caps and models from user, project and local settings', () => {
    const project = tempDir('effort-settings-project-');
    const home = tempDir('effort-settings-home-');
    const managed = tempDir('effort-settings-managed-');
    writeJson(path.join(home, '.claude', 'settings.json'), { maxEffortLevel: 'high', availableModels: ['opus'] });
    writeJson(path.join(project, '.claude', 'settings.json'), { maxEffortLevel: 'medium' });
    writeJson(path.join(project, '.claude', 'settings.local.json'), { maxEffortLevel: 'low', availableModels: ['sonnet'] });

    const result = readEffortSettings(project, { homeDir: home, managedDir: managed });
    expect(result.caps).toEqual([
      { source: 'user-settings', level: 'high' },
      { source: 'project-settings', level: 'medium' },
      { source: 'project-local-settings', level: 'low' },
    ]);
    expect(result.availableModels.user).toEqual(['sonnet']);
    expect(result.availableModels.managed).toBeNull();
  });

  test('reads managed file and managed-settings.d entries', () => {
    const project = tempDir('effort-settings-project-');
    const home = tempDir('effort-settings-home-');
    const managed = tempDir('effort-settings-managed-');
    writeJson(path.join(managed, 'managed-settings.json'), { maxEffortLevel: 'xhigh', availableModels: ['opus'] });
    writeJson(path.join(managed, 'managed-settings.d', '10-org.json'), { maxEffortLevel: 'high' });
    writeJson(path.join(managed, 'managed-settings.d', '20-team.json'), { availableModels: ['sonnet'] });
    fs.writeFileSync(path.join(managed, 'managed-settings.d', 'ignored.txt'), '{}');

    const result = readEffortSettings(project, { homeDir: home, managedDir: managed });
    expect(result.caps).toEqual([
      { source: 'managed-settings', level: 'xhigh' },
      { source: 'managed-settings.d/10-org.json', level: 'high' },
    ]);
    expect(result.availableModels.managed).toEqual(['sonnet']);
  });

  test('missing files are skipped, not errors', () => {
    const project = tempDir('effort-settings-project-');
    const home = tempDir('effort-settings-home-');
    const managed = tempDir('effort-settings-managed-');
    const result = readEffortSettings(project, { homeDir: home, managedDir: managed });
    expect(result.caps).toEqual([]);
    expect(result.availableModels).toEqual({ managed: null, user: null });
  });

  test('unreadable sources are always listed and never block', () => {
    const project = tempDir('effort-settings-project-');
    const result = readEffortSettings(project, {
      homeDir: tempDir('effort-settings-home-'),
      managedDir: tempDir('effort-settings-managed-'),
    });
    for (const source of ['--settings', 'server-managed', 'mdm', 'org-cap']) {
      expect(result.unreadableSources).toContain(source);
    }
  });

  test('unparseable settings file is listed unreadable, not thrown', () => {
    const project = tempDir('effort-settings-project-');
    const home = tempDir('effort-settings-home-');
    fs.mkdirSync(path.join(project, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(project, '.claude', 'settings.json'), '{not json');
    const result = readEffortSettings(project, {
      homeDir: home,
      managedDir: tempDir('effort-settings-managed-'),
    });
    expect(result.unreadableSources).toContain('project-settings');
    expect(result.caps).toEqual([]);
  });

  test('env override comes from CLAUDE_CODE_EFFORT_LEVEL', () => {
    const project = tempDir('effort-settings-project-');
    const previous = process.env.CLAUDE_CODE_EFFORT_LEVEL;
    process.env.CLAUDE_CODE_EFFORT_LEVEL = 'high';
    try {
      const result = readEffortSettings(project, {
        homeDir: tempDir('effort-settings-home-'),
        managedDir: tempDir('effort-settings-managed-'),
      });
      expect(result.envOverride).toBe('high');
    } finally {
      if (previous === undefined) delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
      else process.env.CLAUDE_CODE_EFFORT_LEVEL = previous;
    }
  });

  test('reader never writes into the project directory', () => {
    const project = tempDir('effort-settings-project-');
    readEffortSettings(project, {
      homeDir: tempDir('effort-settings-home-'),
      managedDir: tempDir('effort-settings-managed-'),
    });
    expect(fs.readdirSync(project)).toEqual([]);
  });
});
