import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, expect, test } from 'bun:test';

const SOURCE_ROOT = process.cwd();
const project = createTempProjectRoot('team-data-relocation-');

const {
  normalizeRepoRelative,
  resetWorkspaceCache,
  rootSpecPath
} = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { invalidateCache } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const {
  closeDeclaredOutputWindow,
  openDeclaredOutputWindow
} = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const {
  validateOrchestratorWork
} = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const { writeActiveWorkspaceState } = require('./harness/state-fixtures') as typeof import('./harness/state-fixtures');

writeActiveWorkspaceState(rootSpecPath('orchestrator', 'state.md'), 'acme');
fs.writeFileSync(rootSpecPath('config.md'), ['---', 'mode: direct', '---'].join('\n'), 'utf8');

const HANDOFF_KEY: string = normalizeRepoRelative('/.spec/orchestrator/handoffs/team-data.json');
const TEAM_DATA_PATH: string = '/.spec/workspaces/acme/deliverables/development/data/team-data.json';
const AUTHORITY: { handoff_path: string; exact_paths: string[]; directory_roots: string[] } = {
  handoff_path: HANDOFF_KEY,
  exact_paths: [],
  directory_roots: ['.spec/workspaces/acme/deliverables/development/data']
};

function openWindow(): void {
  openDeclaredOutputWindow(HANDOFF_KEY, AUTHORITY);
}

afterAll((): void => {
  resetWorkspaceCache();
  invalidateCache();
  project.cleanup();
});

test('declared subagent write at new path is allowed', (): void => {
  openWindow();
  const result = validateOrchestratorWork('Write', { file_path: TEAM_DATA_PATH }, { agentId: 'test-agent-1' });
  expect(result.allowed).toBe(true);
});

test('main-session write at same path is denied', (): void => {
  openWindow();
  const result = validateOrchestratorWork('Write', { file_path: TEAM_DATA_PATH });
  expect(result.allowed).toBe(false);
});

test('undeclared subagent write is denied', (): void => {
  closeDeclaredOutputWindow(HANDOFF_KEY);
  const result = validateOrchestratorWork('Write', { file_path: TEAM_DATA_PATH }, { agentId: 'test-agent-1' });
  expect(result.allowed).toBe(false);
});

test('scan fails on any old reference', (): void => {
  const scanRoot: string = path.join(SOURCE_ROOT, '.claude');
  const fixturesDir: string = path.join(scanRoot, 'hooks', 'tests', 'fixtures');
  const selfFile: string = path.resolve(__dirname, 'team-data-relocation.test.ts');
  const allowedExts: Set<string> = new Set(['.md', '.yaml', '.yml', '.ts', '.json']);
  const needle: string = 'business/team/' + 'team-data.json';
  const hits: string[] = [];

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs: string = path.join(dir, entry.name);
      if (abs === selfFile || abs === fixturesDir || abs.startsWith(fixturesDir + path.sep)) {
        continue;
      }
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }
      if (!allowedExts.has(path.extname(entry.name).toLowerCase())) {
        continue;
      }
      const lines: string[] = fs.readFileSync(abs, 'utf8').split('\n');
      lines.forEach((line: string, index: number): void => {
        if (line.includes(needle)) {
          hits.push(path.relative(SOURCE_ROOT, abs) + ':' + String(index + 1));
        }
      });
    }
  }

  walk(scanRoot);
  expect(hits, hits.join('\n')).toEqual([]);
});
