/**
 * Pins the admin-activate-workspace ordering: the root sentinel write
 * (workspace: <name> in .spec/orchestrator/state.md) must precede any
 * .spec/workspaces/<name>/ write, because decideSpecPath admits workspace
 * runtime paths only for the active workspace.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

let project: TempProjectRoot;
let decideSpecPath: (normalized: string, workspace: string | null, registeredCategories: ReadonlySet<string>) => { allowed: boolean; message: string };

// The fixture registry holds only write-content, so the log-category set is literal.
const LOG_CATEGORIES: ReadonlySet<string> = new Set(['administration']);

const SENTINEL_PATH = '.spec/orchestrator/state.md';
const WORKSPACE = 'website';
const WORKSPACE_WRITES = [
  '.spec/workspaces/website/orchestrator/state.md',
  '.spec/workspaces/website/orchestrator/handoffs/seed.json',
  '.spec/workspaces/website/deliverables/administration/.gitkeep',
  '.spec/workspaces/website/logs/administration/.gitkeep'
];

beforeAll(() => {
  project = createTempProjectRoot('activate-before-scaffold-');
  decideSpecPath = (require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path')).decideSpecPath;
});

describe('activate-before-scaffold', () => {
  test('ordered sequence passes on a fresh project: sentinel write, then workspace writes', () => {
    const sentinel = decideSpecPath(SENTINEL_PATH, null, LOG_CATEGORIES);
    expect(sentinel.allowed, 'sentinel write should be allowed, got: ' + sentinel.message).toBe(true);

    for (const path of WORKSPACE_WRITES) {
      const result = decideSpecPath(path, WORKSPACE, LOG_CATEGORIES);
      expect(result.allowed, path + ' should be allowed once "' + WORKSPACE + '" is active, got: ' + result.message).toBe(true);
    }
  });

  test('ordered sequence passes when switching from another active workspace', () => {
    const sentinel = decideSpecPath(SENTINEL_PATH, 'seo', LOG_CATEGORIES);
    expect(sentinel.allowed, 'sentinel write should be allowed while "seo" is active, got: ' + sentinel.message).toBe(true);

    for (const path of WORKSPACE_WRITES) {
      const result = decideSpecPath(path, WORKSPACE, LOG_CATEGORIES);
      expect(result.allowed, path + ' should be allowed once "' + WORKSPACE + '" is active, got: ' + result.message).toBe(true);
    }
  });

  test('old order is blocked on a fresh project: first workspace write before the sentinel', () => {
    const result = decideSpecPath(WORKSPACE_WRITES[0], null, LOG_CATEGORIES);
    expect(result.allowed, 'workspace write with no active workspace should be blocked').toBe(false);
  });

  test('old order is blocked while another workspace is active', () => {
    const result = decideSpecPath(WORKSPACE_WRITES[0], 'seo', LOG_CATEGORIES);
    expect(result.allowed, 'cross-workspace write should be blocked').toBe(false);
  });
});

afterAll(() => {
  project.cleanup();
});
