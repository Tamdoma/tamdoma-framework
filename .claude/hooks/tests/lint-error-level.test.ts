// small-truth-fixes done-criterion 2: `bun run lint` on a tree holding one
// lint error prints that error with its file and position and exits non-zero,
// and exits 0 on the clean tree. The proof is a scratch copy of the repo's
// lint wiring (the real package.json, biome.json and the grit plugin
// biome.json names) holding a planted error and a planted warning flood:
// the error must surface even when warnings exist, and warnings must never
// fail the run. The planted error is never written into the repo itself.

import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// A spread of an optional chain is lint/correctness/noUnsafeOptionalChaining,
// an error-level diagnostic in biome 2.5.13 (charting proof biome-error-level).
const PLANTED_ERROR: string = [
  'declare const bag: { items: string[] } | undefined;',
  'export const v = [...bag?.items] /* padding padding padding padding padding padding */;',
  '',
].join('\n');

// noExplicitAny is a warning; a row of them is the flood the default
// diagnostics cap can hide one error behind.
const plantedWarning = (index: number): string =>
  `export const w${index}: any = ${index};\n`;

function scratchLintTree(withError: boolean): string {
  const root: string = mkdtempSync(join(tmpdir(), 'lint-error-level-'));
  tempDirs.push(root);
  cpSync(join(repoRoot, 'package.json'), join(root, 'package.json'));
  cpSync(join(repoRoot, 'biome.json'), join(root, 'biome.json'));
  mkdirSync(join(root, '.claude', 'scripts'), { recursive: true });
  cpSync(join(repoRoot, '.claude', 'scripts', 'file-url-pathname.grit'), join(root, '.claude', 'scripts', 'file-url-pathname.grit'));
  for (const dir of ['.claude/skills', '.claude/hooks', '.claude/workspaces', '.claude/workflow', 'shared', 'integrations']) {
    mkdirSync(join(root, dir), { recursive: true });
  }
  // biome resolves through the repo's own install: a symlink is scratch-local
  // and is never written through (the runner only reads it).
  symlinkSync(join(repoRoot, 'node_modules'), join(root, 'node_modules'));
  if (withError) {
    writeFileSync(join(root, 'integrations', 'zz-planted.ts'), PLANTED_ERROR, 'utf8');
  }
  for (let index = 0; index < 6; index += 1) {
    writeFileSync(join(root, 'integrations', `zz-warn-${index}.ts`), plantedWarning(index), 'utf8');
  }
  return root;
}

function runLint(root: string): { exitCode: number; output: string } {
  const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([process.execPath, 'run', 'lint'], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  return {
    exitCode: result.exitCode,
    output: `${String(result.stdout)}${String(result.stderr)}`,
  };
}

describe('lint script diagnostic level', () => {
  test('a tree holding one lint error prints that error with its file and position and exits non-zero', () => {
    const root: string = scratchLintTree(true);
    const { exitCode, output }: ReturnType<typeof runLint> = runLint(root);
    expect(exitCode).not.toBe(0);
    expect(output).toMatch(/integrations[/\\]zz-planted\.ts:\d+:\d+/);
    expect(output).toContain('lint/correctness/noUnsafeOptionalChaining');
    // The flag, not luck: warning-level diagnostics are filtered out, so the
    // printed output is exactly what failed the command.
    expect(output).not.toContain('noExplicitAny');
  });

  test('the same tree with warnings but no error exits 0', () => {
    const root: string = scratchLintTree(false);
    const { exitCode, output }: ReturnType<typeof runLint> = runLint(root);
    expect(exitCode).toBe(0);
    expect(output).not.toContain('noExplicitAny');
  });
});
