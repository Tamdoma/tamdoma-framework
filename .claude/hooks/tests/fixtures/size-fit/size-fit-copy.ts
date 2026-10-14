// Fixture copy helper for the size-fit tests. Links the .claude/ tree into a
// per-run git-inited mkdtemp dir under os.tmpdir() via createLinkedRepo
// (.claude/skills stays a real directory so tests can add skills), installs the
// size-fit fixture pair as skills, and git rev-parse --show-toplevel inside it
// prints the copy root. pinCopyEnv points the in-process env
// (CLAUDE_PROJECT_DIR, TAMDOMA_TEST_SPEC_ROOT) and the repo-paths cache at that
// copy; the returned restore function puts both back.
import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { TEST_SPEC_ROOT_ENV, resetRepoRootCache } from '../../../../skills/_shared/libraries/repo-paths/index';
import { createLinkedRepo } from '../../harness/linked-repo';

export interface SizeFitCopy { copyRoot: string; cleanup: () => void }

const fixtureDir: string = import.meta.dir;

export function makeSizeFitCopy(): SizeFitCopy {
  // Linked entries resolve to the live checkout read-only; .claude/skills is a
  // real directory because tests write extra worker skills into it. No commit:
  // consumers only need rev-parse --show-toplevel, and indexing the tree is
  // the cost this fixture exists to remove.
  // context-build anchors its root at import.meta.dir and Bun realpaths
  // symlinked modules, so the chain that must see copy-registered worker
  // skills is materialized as real copies: context-build itself, the scripts
  // consumers run that reach it through relative imports, and the handoff
  // validators that require it when they gate a dispatch on skillBuildable.
  const linked = createLinkedRepo('size-fit-', {
    dirs: ['.claude'],
    links: ['node_modules'],
    realDirs: ['.claude/skills'],
    realFiles: [
      '.claude/skills/_shared/scripts/context-build.ts',
      '.claude/skills/_shared/scripts/inject-context.ts',
      '.claude/skills/_shared/scripts/batch-lane.ts',
      '.claude/skills/_shared/scripts/batch-size-fit.ts',
      '.claude/hooks/validation/validate-handoff-schema.ts',
      '.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts',
    ],
  });
  const copyRoot: string = linked.root;
  for (const skill of ['size-fit-batch', 'size-fit-parent']) {
    cpSync(join(fixtureDir, skill), join(copyRoot, '.claude/skills', skill), { recursive: true });
  }
  const toplevel: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: copyRoot, encoding: 'utf8' }).trim().replace(/\/+$/, '');
  if (toplevel !== copyRoot.replace(/\/+$/, '')) {
    throw new Error('size-fit-copy: rev-parse ' + toplevel + ' != copyRoot ' + copyRoot);
  }
  return { copyRoot, cleanup: () => linked.cleanup() };
}

// Pins the copied tree into the process: hooks and scripts resolving via
// CLAUDE_PROJECT_DIR or the copy's own repo-paths module both see copyRoot.
// cwd follows the pin because repo-paths refuses a CLAUDE_PROJECT_DIR in a
// different git checkout than the current directory.
// The copy's repo-paths entries are symlinks to the checkout's, so the static
// import above binds the same module instance the copy's context-build loads.
export function pinCopyEnv(copyRoot: string, specRoot: string): () => void {
  const savedProjectDir: string | undefined = process.env.CLAUDE_PROJECT_DIR;
  const savedSpecRoot: string | undefined = process.env[TEST_SPEC_ROOT_ENV];
  const savedCwd: string = process.cwd();
  process.env.CLAUDE_PROJECT_DIR = copyRoot;
  process.env[TEST_SPEC_ROOT_ENV] = specRoot;
  process.chdir(copyRoot);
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
