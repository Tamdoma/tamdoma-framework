import { expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createLinkedRepo } from './harness/linked-repo';

const repoRoot: string = resolve(import.meta.dir, '../../..');

// selftest-no-copies leaf owns these files; none may copy or git-index the
// whole .claude tree. cp of '.claude' verbatim and 'git add .claude' (which
// hashes every tracked file) are the two banned forms; 'git add -A' on a
// linked tree indexes only symlink entries and stays allowed.
const OWNED: readonly string[] = [
  '.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts',
  '.claude/hooks/tests/driver-failure-mode.test.ts',
  '.claude/hooks/tests/recorder-proof-isolation.test.ts',
  '.claude/hooks/tests/batch-size-fit.test.ts',
  '.claude/hooks/tests/slot-render-fit.test.ts',
];

test('owned hooks tests never copy or git-index the whole .claude tree', () => {
  const offenders: string[] = [];
  const banned: readonly { name: string; pattern: RegExp }[] = [
    { name: 'cpSync of the .claude root', pattern: /cpSync\([^)]*['"`]\.claude['"`]/ },
    { name: 'cp -a/-r of the .claude root', pattern: /['"`]cp['"`],\s*\[['"`]-[ar]/ },
    { name: 'git add of the .claude pathspec', pattern: /['"`]add['"`],\s*['"`]\.claude['"`]/ },
    { name: 'git add .claude shell form', pattern: /git\s+add\s+\.claude\b/ },
  ];
  for (const rel of OWNED) {
    const src: string = readFileSync(join(repoRoot, rel), 'utf8');
    for (const { name, pattern } of banned) {
      if (pattern.test(src)) offenders.push(rel + ': ' + name);
    }
  }
  expect(offenders).toEqual([]);
});

test('createLinkedRepo links entries and materializes declared write prefixes for real', () => {
  const source: string = mkdtempSync(join(tmpdir(), 'linked-src-'));
  const scratchRoot: string | undefined = undefined;
  let repo: { root: string; cleanup(): void } | undefined;
  try {
    mkdirSync(join(source, '.claude', 'skills', 'sk-a'), { recursive: true });
    writeFileSync(join(source, '.claude', 'skills', 'sk-a', 'SKILL.md'), '# a\n');
    mkdirSync(join(source, '.claude', 'hooks', 'deep'), { recursive: true });
    writeFileSync(join(source, '.claude', 'hooks', 'deep', 'f.ts'), 'export {};\n');
    writeFileSync(join(source, '.claude', 'write-me.ts'), 'orig\n');
    writeFileSync(join(source, '.env'), 'SECRET=1\n');

    repo = createLinkedRepo('linked-repo-test-', {
      source,
      dirs: ['.claude'],
      realFiles: ['.claude/write-me.ts'],
    });
    const linked: string = join(repo.root, '.claude');

    // Declared trees become real directories whose undeclared entries are
    // symlinks to the source; ancestors of declared write paths stay real.
    expect(lstatSync(linked).isDirectory() && !lstatSync(linked).isSymbolicLink()).toBe(true);
    const skillLink: string = join(linked, 'skills');
    expect(lstatSync(skillLink).isSymbolicLink()).toBe(true);
    expect(readlinkSync(skillLink)).toBe(join(source, '.claude', 'skills'));
    expect(lstatSync(join(linked, 'hooks')).isSymbolicLink()).toBe(true);

    // Declared write files are real copies: writes never reach the source.
    const writeMe: string = join(linked, 'write-me.ts');
    expect(lstatSync(writeMe).isSymbolicLink()).toBe(false);
    writeFileSync(writeMe, 'changed\n');
    expect(readFileSync(join(source, '.claude', 'write-me.ts'), 'utf8')).toBe('orig\n');

    // Secrets never land in a scratch tree, and the root is a git toplevel.
    expect(existsSync(join(repo.root, '.env'))).toBe(false);
    const top: string = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: repo.root, encoding: 'utf8' }).trim().replace(/\/+$/, '');
    expect(top).toBe(repo.root.replace(/\/+$/, ''));
  } finally {
    repo?.cleanup();
    rmSync(source, { recursive: true, force: true });
  }
  expect(scratchRoot).toBeUndefined();
});
