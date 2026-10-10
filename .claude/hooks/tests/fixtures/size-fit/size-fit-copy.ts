// Fixture copy helper for the size-fit tests. Copies the whole .claude/ tree
// into a per-run mkdtemp dir under os.tmpdir(), installs the size-fit fixture pair as skills,
// and git-inits the copy so git rev-parse --show-toplevel inside it prints
// the copy root. pinCopyEnv points the in-process env (CLAUDE_PROJECT_DIR,
// TAMDOMA_TEST_SPEC_ROOT) and the copy's repo-paths cache at that copy; the
// returned restore function puts both back.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { TEST_SPEC_ROOT_ENV } from '../../../../skills/_shared/libraries/repo-paths/index';

export interface SizeFitCopy { copyRoot: string; cleanup: () => void }

const repoRoot: string = resolve(import.meta.dir, '../../../../../');
const fixtureDir: string = import.meta.dir;

export function makeSizeFitCopy(): SizeFitCopy {
  const copyRoot: string = mkdtempSync(join(tmpdir(), 'size-fit-'));
  cpSync(join(repoRoot, '.claude'), join(copyRoot, '.claude'), { recursive: true });
  // node_modules keeps bare imports (js-yaml via extract-template-family)
  // resolving exactly as they did when the copy lived under the checkout.
  symlinkSync(join(repoRoot, 'node_modules'), join(copyRoot, 'node_modules'), 'dir');
  for (const skill of ['size-fit-batch', 'size-fit-parent']) {
    cpSync(join(fixtureDir, skill), join(copyRoot, '.claude/skills', skill), { recursive: true });
  }
  execFileSync('git', ['init', '-q'], { cwd: copyRoot });
  const toplevel: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: copyRoot, encoding: 'utf8' }).trim().replace(/\/+$/, '');
  if (toplevel !== copyRoot.replace(/\/+$/, '')) {
    throw new Error('size-fit-copy: rev-parse ' + toplevel + ' != copyRoot ' + copyRoot);
  }
  return { copyRoot, cleanup: () => rmSync(copyRoot, { recursive: true, force: true }) };
}

// Pins the copied tree into the process: hooks and scripts resolving via
// CLAUDE_PROJECT_DIR or the copy's own repo-paths module both see copyRoot.
// cwd follows the pin because repo-paths refuses a CLAUDE_PROJECT_DIR in a
// different git checkout than the current directory.
// Loads resetRepoRootCache from the COPY's repo-paths through require so the
// reset lands on the same module instance the copy's context-build imports.
export function pinCopyEnv(copyRoot: string, specRoot: string): () => void {
  const savedProjectDir: string | undefined = process.env.CLAUDE_PROJECT_DIR;
  const savedSpecRoot: string | undefined = process.env[TEST_SPEC_ROOT_ENV];
  const savedCwd: string = process.cwd();
  process.env.CLAUDE_PROJECT_DIR = copyRoot;
  process.env[TEST_SPEC_ROOT_ENV] = specRoot;
  process.chdir(copyRoot);
  const copyRequire = createRequire(join(copyRoot, '.claude/skills/_shared/libraries/repo-paths/index.ts'));
  const { resetRepoRootCache } = copyRequire(join(copyRoot, '.claude/skills/_shared/libraries/repo-paths/index.ts')) as { resetRepoRootCache: () => void };
  resetRepoRootCache();
  return () => {
    if (savedProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
    else process.env.CLAUDE_PROJECT_DIR = savedProjectDir;
    if (savedSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = savedSpecRoot;
    process.chdir(savedCwd);
    resetRepoRootCache();
  };
}
