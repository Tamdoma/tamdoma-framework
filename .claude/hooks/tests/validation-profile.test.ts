/**
 * Validation Profile Tests
 *
 * Pins pre-change severity table, canonical order, and harness behaviors.
 */

import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const VP = require('../infrastructure/validation-profile');
const PROFILES = VP.PROFILES;
const getAllProfiles = VP.getAllProfiles;

const CANONICAL_ORDER = [
  'spec-path',
  'state-transition',
  'handoff-schema',
  'skill-invocation',
  'phase-sequence',
  'parallel-execution',
  'body-blocks',
  'section-contract',
  'yaml-frontmatter',
  'log-size',
  'log-route'
];
const EXPECTED = {
  strict: {
    'spec-path': 'BLOCK',
    'state-transition': 'BLOCK',
    'handoff-schema': 'BLOCK',
    'skill-invocation': 'BLOCK',
    'phase-sequence': 'BLOCK',
    'parallel-execution': 'BLOCK',
    'body-blocks': 'BLOCK',
    'section-contract': 'BLOCK',
    'yaml-frontmatter': 'BLOCK',
    'log-size': 'BLOCK',
    'log-route': 'BLOCK'
  },
  balanced: {
    'spec-path': 'BLOCK',
    'state-transition': 'BLOCK',
    'handoff-schema': 'BLOCK',
    'skill-invocation': 'BLOCK',
    'phase-sequence': 'BLOCK',
    'parallel-execution': 'BLOCK',
    'body-blocks': 'WARN',
    'section-contract': 'WARN',
    'yaml-frontmatter': 'WARN',
    'log-size': 'WARN',
    'log-route': 'BLOCK'
  },
  fast: {
    'spec-path': 'BLOCK',
    'state-transition': 'BLOCK',
    'handoff-schema': 'BLOCK',
    'skill-invocation': 'BLOCK',
    'phase-sequence': 'BLOCK',
    'parallel-execution': 'BLOCK',
    'body-blocks': 'OFF',
    'section-contract': 'OFF',
    'yaml-frontmatter': 'NOTICE',
    'log-size': 'NOTICE',
    'log-route': 'BLOCK'
  }
};
const tempDirs = [];
afterAll(() => {
  for (const dir of tempDirs) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function trackTemp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}
test('severity table matches pre-change values', () => {
  const profiles = getAllProfiles();
  for (const name of ['strict', 'balanced', 'fast']) {
    for (const key of CANONICAL_ORDER) {
      expect(profiles[name].validators[key]).toBe(EXPECTED[name][key]);
      expect(PROFILES[name].validators[key]).toBe(EXPECTED[name][key]);
    }
  }
});
test('validator key order is canonical', () => {
  const profiles = getAllProfiles();
  for (const name of ['strict', 'balanced', 'fast']) {
    expect(Object.keys(profiles[name].validators)).toEqual(CANONICAL_ORDER);
    expect(Object.keys(PROFILES[name].validators)).toEqual(CANONICAL_ORDER);
  }
});
test('CLI dump prints canonical order', () => {
  for (const name of ['strict', 'balanced', 'fast']) {
    const result = spawnSync('bun', ['.claude/hooks/infrastructure/validation-profile.ts'], {
      cwd: sourceRoot,
      encoding: 'utf8',
      env: { ...process.env, TAMDOMA_VALIDATION_PROFILE: name }
    });
    expect(result.status).toBe(0);
    const keys = [];
    const sev = {};
    for (const line of (result.stdout || '').split('\n')) {
      const m = line.match(/^\s{2}([^:]+):\s+(\w+)\s/);
      if (m) {
        keys.push(m[1]);
        sev[m[1]] = m[2];
      }
    }
    expect(keys).toEqual(CANONICAL_ORDER);
    for (const key of CANONICAL_ORDER) {
      expect(sev[key]).toBe(EXPECTED[name][key]);
    }
  }
});
test('fatal schema-load blocks in fast', () => {
  const tempRoot = trackTemp('profile-fatal-');
  fs.cpSync(path.join(sourceRoot, '.claude', 'workflow'), path.join(tempRoot, '.claude', 'workflow'), { recursive: true });
  const cfg = '---\nmode: blueprint\nstarted: 2026-01-01\n---\n# Config\n';
  const result = spawnSync('bun', ['.claude/hooks/index.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '.spec/config.md', content: cfg } }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_VALIDATION_PROFILE: 'fast', TAMDOMA_TEST_MODE: 'true' }
  });
  expect(result.status).toBe(2);
  expect(result.stderr || '').toContain('yaml-schema-load');
});
function makeLogContent(routeLine) {
  const filler = 'Log filler sentence with enough words to grow the file. '.repeat(30);
  const route = routeLine === null ? '' : routeLine + '\n\n';
  return '---\nskill: admin-activate-workspace\nstatus: success\n---\n\n# Execution Log: Test\n\n' + route + '## Summary\n\n' + filler + '\n\nCoverage: complete\n';
}
function balancedEnv() {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: sourceRoot, TAMDOMA_TEST_MODE: 'true' };
  delete env.TAMDOMA_VALIDATION_PROFILE;
  return env;
}

const LOG_PATH = '.spec/administration/logs/admin-activate-workspace/2026-09-14-test.md';

// The log-route gate now requires a dispatched context for the log path, so
// an allowed write needs a declared-output window and a matching handoff.
// A temp spec root keeps that state out of the live .spec directory.
function envWithLogDispatch() {
  const specRoot = trackTemp('profile-spec-');
  const previousSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  const { setTestSpecRoot, resetTestSpecRoot } = require('../infrastructure/paths');
  const tracking = require('../infrastructure/hook-state-tracking');
  const handoffPath = path.join(specRoot, 'orchestrator', 'handoffs', 'profile-log.json');
  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, JSON.stringify({
    skill: 'admin-activate-workspace',
    route: 'whole-skill',
    outputs: { log_path: LOG_PATH },
    work: { items: [] }
  }));
  setTestSpecRoot(specRoot);
  try {
    tracking.openDeclaredOutputWindow(
      '.spec/orchestrator/handoffs/profile-log.json',
      { handoff_path: '.spec/orchestrator/handoffs/profile-log.json', exact_paths: [LOG_PATH], directory_roots: [] },
      Date.now(),
      { session_id: 'profile-test', skill: 'admin-activate-workspace', log_path: LOG_PATH }
    );
  } finally {
    if (previousSpecRoot === undefined) resetTestSpecRoot();
    else setTestSpecRoot(previousSpecRoot);
  }
  return { ...balancedEnv(), TAMDOMA_TEST_SPEC_ROOT: specRoot };
}

test('warnings-first allowed', () => {
  const content = makeLogContent('Route: whole-skill');
  expect(content.length > 1500).toBe(true);
  const result = spawnSync('bun', ['.claude/hooks/index.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: LOG_PATH, content } }),
    encoding: 'utf8',
    env: envWithLogDispatch()
  });
  expect(result.status).toBe(0);
  expect(result.stderr || '').toContain('[tamdoma][WARN][log-size] Log is ');
  expect(result.stderr || '').toContain('Move detailed content to deliverable');
});
test('warnings-first blocked', () => {
  const content = makeLogContent(null);
  expect(content.length > 1500).toBe(true);
  const result = spawnSync('bun', ['.claude/hooks/index.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: LOG_PATH, content } }),
    encoding: 'utf8',
    env: balancedEnv()
  });
  expect(result.status).toBe(2);
  const stderr = result.stderr || '';
  expect(stderr).toContain('[tamdoma][WARN][log-size]');
  expect(stderr).toContain('[log-route]');
  const w = stderr.indexOf('[tamdoma][WARN][log-size]');
  const b = stderr.indexOf('[log-route]');
  expect(w).toBeGreaterThan(-1);
  expect(b).toBeGreaterThan(-1);
  expect(w).toBeLessThan(b);
});
