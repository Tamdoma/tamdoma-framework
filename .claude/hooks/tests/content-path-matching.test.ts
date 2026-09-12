/**
 * Content Path Matching Tests
 *
 * Verifies workspace-aware content path matching and expected-path generation.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { setTestSpecRoot } from '../infrastructure/paths';

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'content-path-matching-'));

process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));

const pathsModule = require(path.join(__dirname, '..', 'infrastructure', 'paths.ts')) as {
  CONTENT_PATHS: {
    WRITING_PAGES: string;
    ARCHITECTURE_WIREFRAMES: string;
  };
  matchesContentPath: (normalizedRepoRelPath: string, contentPath: string) => boolean;
  resetWorkspaceCache: () => void;
};
const verifyDeliverablesModule = require(path.join(__dirname, '..', 'infrastructure', 'verify-deliverables.ts')) as {
  generateExpectedPaths: (context: {
    agent: string;
    deliverableType: string;
    deliverableName: string;
    taskDate?: string;
    taskName?: string;
  }) => { deliverables: string[]; qaLogs: string[] };
};
const paragraphRhythmModule = require(path.join(__dirname, '..', 'validation', 'validate-paragraph-rhythm.ts')) as {
  shouldValidate: (filePath: string) => boolean;
};
const bodyBlocksModule = require(path.join(__dirname, '..', 'validation', 'validate-body-blocks.ts')) as {
  shouldValidate: (filePath: string) => boolean;
};
const batchModule = require(path.join(__dirname, '..', 'validation', 'validate-batch.ts')) as {
  isWritingPagesDeliverable: (filePath: string) => boolean;
};
const sectionContractModule = require(path.join(__dirname, '..', 'validation', 'validate-section-contract.ts')) as {
  shouldValidate: (filePath: string) => boolean;
};

function statePath(): string {
  return path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
}

function writeState(frontmatter: string): void {
  const target = statePath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${frontmatter}\n\n# Project State\n`, 'utf8');
  pathsModule.resetWorkspaceCache();
}

function rootWritingPagePath(): string {
  return path.join(tempRoot, '.spec', 'writing', 'deliverables', 'pages', 'project', 'home.md');
}

function workspaceWritingPagePath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'writing', 'pages', 'project', 'home.md');
}

function rootWireframePath(): string {
  return path.join(tempRoot, '.spec', 'architecture', 'deliverables', 'wireframes', 'project', 'home.md');
}

function workspaceWireframePath(): string {
  return path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'architecture', 'wireframes', 'project', 'home.md');
}

console.log('\nContent Path Matching Tests');
console.log('='.repeat(50));

test('matches root writing pages path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/writing/deliverables/pages/project/home.md',
        pathsModule.CONTENT_PATHS.WRITING_PAGES
      ), 'Root writing pages path should match').toBe(true);
  });

  test('matches workspace writing pages path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/workspaces/website/deliverables/writing/pages/project/home.md',
        pathsModule.CONTENT_PATHS.WRITING_PAGES
      ), 'Workspace writing pages path should match').toBe(true);
  });

  test('matches root wireframe path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/architecture/deliverables/wireframes/project/home.md',
        pathsModule.CONTENT_PATHS.ARCHITECTURE_WIREFRAMES
      ), 'Root wireframe path should match').toBe(true);
  });

  test('matches workspace wireframe path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/workspaces/website/deliverables/architecture/wireframes/project/home.md',
        pathsModule.CONTENT_PATHS.ARCHITECTURE_WIREFRAMES
      ), 'Workspace wireframe path should match').toBe(true);
  });

  test('rejects non-content root path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/orchestrator/state.md',
        pathsModule.CONTENT_PATHS.WRITING_PAGES
      ), 'Non-content root path should not match').toBe(false);
  });

  test('rejects non-content workspace path', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/workspaces/website/orchestrator/state.md',
        pathsModule.CONTENT_PATHS.WRITING_PAGES
      ), 'Non-content workspace path should not match').toBe(false);
  });

  test('rejects partial path without content segment', () => {
    expect(pathsModule.matchesContentPath(
        '.spec/writing/deliverables/',
        pathsModule.CONTENT_PATHS.WRITING_PAGES
      ), 'Partial path should not match').toBe(false);
  });

  test('generateExpectedPaths uses root .spec when no workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace:
---`);
    const generated = verifyDeliverablesModule.generateExpectedPaths({
      agent: 'write-pages',
      deliverableType: 'pages',
      deliverableName: 'home',
      taskDate: '2026-03-15',
      taskName: 'draft'
    });
    expect(generated.deliverables[0], 'Root deliverable path').toBe('.spec/write-pages/deliverables/pages/home.md');
    expect(generated.qaLogs[0], 'Root QA path').toBe('.spec/write-pages/qa/2026-03-15-draft.md');
  });

  test('generateExpectedPaths uses workspace .spec when a workspace is active', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    const generated = verifyDeliverablesModule.generateExpectedPaths({
      agent: 'write-pages',
      deliverableType: 'pages',
      deliverableName: 'home',
      taskDate: '2026-03-15',
      taskName: 'draft'
    });
    expect(generated.deliverables[0], 'Workspace deliverable path').toBe('.spec/workspaces/website/write-pages/deliverables/pages/home.md');
    expect(generated.qaLogs[0], 'Workspace QA path').toBe('.spec/workspaces/website/write-pages/qa/2026-03-15-draft.md');
  });

  test('paragraph rhythm validator accepts root and workspace writing page paths', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(paragraphRhythmModule.shouldValidate(rootWritingPagePath()), 'Root writing page path should validate').toBe(true);
    expect(paragraphRhythmModule.shouldValidate(workspaceWritingPagePath()), 'Workspace writing page path should validate').toBe(true);
  });

  test('body block validator accepts root and workspace writing page paths', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(bodyBlocksModule.shouldValidate(rootWritingPagePath()), 'Root writing page path should validate').toBe(true);
    expect(bodyBlocksModule.shouldValidate(workspaceWritingPagePath()), 'Workspace writing page path should validate').toBe(true);
  });

  test('batch validator accepts root and workspace writing page paths', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(batchModule.isWritingPagesDeliverable(rootWritingPagePath()), 'Root writing page path should validate').toBe(true);
    expect(batchModule.isWritingPagesDeliverable(workspaceWritingPagePath()), 'Workspace writing page path should validate').toBe(true);
  });

  test('section contract validator accepts root and workspace wireframe paths', () => {
    writeState(`---
mode: direct
last_updated: null
workspace: website
---`);
    expect(sectionContractModule.shouldValidate(rootWireframePath()), 'Root wireframe path should validate').toBe(true);
    expect(sectionContractModule.shouldValidate(workspaceWireframePath()), 'Workspace wireframe path should validate').toBe(true);
  });

afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

