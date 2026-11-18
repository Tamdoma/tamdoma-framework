
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const { extractHandoffPathFromText, parseHandoffFile } = require('../infrastructure/handoff');
const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { resetWorkspaceCache } = require('../infrastructure/paths');

import { test, expect, afterAll } from 'bun:test';

console.log('Handoff Path Extraction Tests');
console.log('=============================');
console.log('');

test('matches root handoff paths', () => {
  const input = 'Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Root handoff path should be returned verbatim').toBe('/.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('matches workspace handoff paths', () => {
  const input = 'Verify: /.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Workspace handoff path should be returned verbatim').toBe('/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('normalizes Windows path separators', () => {
  const input = 'Handoff ($ARGUMENTS): \\.spec\\workspaces\\website\\orchestrator\\handoffs\\2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Windows separators should normalize to forward slashes').toBe('/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('returns null for non-handoff text', () => {
  expect(extractHandoffPathFromText('No handoff path is present here'), 'Non-handoff text should not match').toBe(null);
});

test('does not mistake a library sidecar for a handoff JSON path', () => {
  expect(extractHandoffPathFromText('Read /.spec/orchestrator/handoffs/worker.libraries.md'), 'Library sidecar should not match the handoff extractor').toBe(null);
});

test('returns null for null input', () => {
  expect(extractHandoffPathFromText(null), 'Null input should return null').toBe(null);
});

test('returns null for empty input', () => {
  expect(extractHandoffPathFromText(''), 'Empty input should return null').toBe(null);
});

// ---------------------------------------------------------------------------
// absolute-handoff-path: resolveRepoPath must accept an OS-absolute path that
// sits inside the repo root or the (possibly overridden) spec root, while
// still rejecting a sibling-root prefix and a symlink that escapes the
// matched root. Fixture roots are mkdtemp dirs bound through
// CLAUDE_PROJECT_DIR / TAMDOMA_TEST_SPEC_ROOT, following the
// close-attempt-records.test.ts env-override-then-require precedent; the
// handoff module resolves both roots per call so binding after require is
// enough once the repo-root cache is reset.
// ---------------------------------------------------------------------------

const HANDOFF_TMP_PREFIX = 'handoff-abs-paths-';

type BoundRoot = {
  root: string;
  specRoot: string | null;
};

function boundRepoRoot(withSpecInside: boolean): BoundRoot {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), HANDOFF_TMP_PREFIX));
  fs.mkdirSync(path.join(root, '.claude', 'workflow'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'workflow', 'orchestrator.md'), '# Orchestrator\n');
  const specRoot = withSpecInside ? path.join(root, '.spec') : null;
  if (specRoot) fs.mkdirSync(specRoot, { recursive: true });
  return { root, specRoot };
}

const boundRoots: BoundRoot[] = [];
const savedProjectDir = process.env.CLAUDE_PROJECT_DIR;
const savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;

function bind(bound: BoundRoot): void {
  boundRoots.push(bound);
  process.env.CLAUDE_PROJECT_DIR = bound.root;
  if (bound.specRoot) {
    process.env.TAMDOMA_TEST_SPEC_ROOT = bound.specRoot;
  } else {
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  }
  resetRepoRootCache();
  resetWorkspaceCache();
}

function writeJson(filePath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value));
}

afterAll(() => {
  if (savedProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = savedProjectDir;
  }
  if (savedSpecRoot === undefined) {
    delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  } else {
    process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
  }
  resetRepoRootCache();
  resetWorkspaceCache();
  for (const bound of boundRoots) {
    fs.rmSync(bound.root, { recursive: true, force: true });
  }
});

test('parses one handoff given as absolute in-repo, repo-relative and slash-rooted convention spellings', () => {
  const bound = boundRepoRoot(true);
  bind(bound);
  const specFile = path.join(bound.specRoot!, 'spelling-probe.json');
  writeJson(specFile, { marker: 'absolute-handoff-path' });

  const abs = parseHandoffFile(specFile);
  const slashRooted = parseHandoffFile('/.spec/spelling-probe.json');
  const repoRelative = parseHandoffFile('.spec/spelling-probe.json');

  expect(abs, 'Absolute in-repo spelling should resolve').not.toBe(null);
  expect(slashRooted, 'Slash-rooted convention spelling should resolve').not.toBe(null);
  expect(repoRelative, 'Repo-relative spelling should resolve').not.toBe(null);
  expect(abs!.handoff, 'All spellings return the same handoff').toEqual(slashRooted!.handoff);
  expect(abs!.handoff, 'All spellings return the same handoff').toEqual(repoRelative!.handoff);
});

test('absolute path under a spec root outside the repo resolves to its file', () => {
  const repo = boundRepoRoot(false);
  const outsideSpec = fs.mkdtempSync(path.join(os.tmpdir(), `${HANDOFF_TMP_PREFIX}spec-`));
  boundRoots.push({ root: outsideSpec, specRoot: null });
  bind({ root: repo.root, specRoot: outsideSpec });
  const specFile = path.join(outsideSpec, 'outside-spec.json');
  writeJson(specFile, { marker: 'spec-root-override' });

  const parsed = parseHandoffFile(specFile);
  expect(parsed, 'Absolute path under the overridden spec root should resolve').not.toBe(null);
  expect(parsed!.handoff, 'Overridden spec root file should parse to the written handoff').toEqual({ marker: 'spec-root-override' });
});

test('sibling-root prefix and symlink escape make parseHandoffFile return null', () => {
  const repo = boundRepoRoot(false);
  bind(repo);
  const sibling = fs.mkdtempSync(`${repo.root}-sibling-`);
  boundRoots.push({ root: sibling, specRoot: null });
  const siblingFile = path.join(sibling, 'sibling.json');
  writeJson(siblingFile, { marker: 'sibling-root' });
  expect(
    sibling.startsWith(repo.root + path.sep) || sibling === repo.root,
    'fixture sanity: sibling root must not sit inside the repo root'
  ).toBe(false);

  expect(
    parseHandoffFile(siblingFile),
    'Sibling-root prefix path (/<repo>sibling/...) must not resolve'
  ).toBe(null);

  const outsideFile = path.join(sibling, 'outside-target.json');
  writeJson(outsideFile, { marker: 'escape-target' });
  const linkInside = path.join(repo.root, 'link-escape.json');
  fs.symlinkSync(outsideFile, linkInside);

  expect(
    parseHandoffFile(linkInside),
    'Symlink inside the repo resolving outside the matched root must not resolve'
  ).toBe(null);
});

