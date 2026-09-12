/**
 * Shared Deliverable Resolution Tests
 *
 * Verifies the narrow promotion contract:
 * - local deliverables stay local when present
 * - promoted workspace deliverables follow promoted-to.txt markers
 * - root control-plane shared deliverables resolve without workspace activation
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { setTestSpecRoot } from '../infrastructure/paths';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-deliverables-'));
const modulePath = path.join(__dirname, '..', 'infrastructure', 'paths.ts');

process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

const pathsModule = require(modulePath) as {
  resolveDeliverable: (category: string, name: string) => string | null;
  sharedDeliverablePath: (category: string, name: string) => string;
  resetWorkspaceCache: () => void;
};

function writeState(workspace = ''): void {
  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(
    statePath,
    `---
mode: direct
last_updated: null
workspace: ${workspace}
---

# Project State
`,
    'utf8'
  );
  pathsModule.resetWorkspaceCache();
}

function resetSpec(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  fs.rmSync(path.join(tempRoot, 'website'), { recursive: true, force: true });
}

function workspaceDeliverablePath(category: string, name: string): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', category, name);
}

function sharedDeliverablePath(category: string, name: string): string {
  return path.join(tempRoot, '.spec', 'shared', 'deliverables', category, name);
}

console.log('\nShared Deliverable Resolution Tests');
console.log('='.repeat(50));

  test('returns the workspace-local deliverable when no marker is present', () => {
    resetSpec();
    writeState('website');

    const localPath = workspaceDeliverablePath('design', 'button-kit');
    fs.mkdirSync(localPath, { recursive: true });
    fs.writeFileSync(path.join(localPath, 'README.md'), '# Local artifact\n', 'utf8');

    expect(pathsModule.resolveDeliverable('design', 'button-kit'), 'Local deliverable path').toBe(localPath);
  });

  test('follows promoted-to.txt to the shared deliverable when workspace-local marker exists', () => {
    resetSpec();
    writeState('website');

    const localPath = workspaceDeliverablePath('design', 'button-kit');
    const sharedPath = sharedDeliverablePath('design', 'button-kit');
    fs.mkdirSync(localPath, { recursive: true });
    fs.mkdirSync(sharedPath, { recursive: true });
    fs.writeFileSync(
      path.join(localPath, 'promoted-to.txt'),
      'promoted-to: .spec/shared/deliverables/design/button-kit/',
      'utf8'
    );

    expect(pathsModule.resolveDeliverable('design', 'button-kit'), 'Promoted shared path').toBe(sharedPath);
  });

  test('falls back directly to the shared deliverable when no workspace is active', () => {
    resetSpec();
    writeState('');

    const sharedPath = pathsModule.sharedDeliverablePath('design', 'button-kit');
    fs.mkdirSync(sharedPath, { recursive: true });
    fs.writeFileSync(path.join(sharedPath, 'promotion.yaml'), 'promoted_from: website\n', 'utf8');

    expect(pathsModule.resolveDeliverable('design', 'button-kit'), 'Direct shared fallback path').toBe(sharedPath);
  });

  test('returns null when neither a local nor shared deliverable exists', () => {
    resetSpec();
    writeState('website');

    expect(pathsModule.resolveDeliverable('design', 'button-kit'), 'Missing deliverable returns null').toBe(null);
  });
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

