import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect, test } from 'bun:test';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');

test('page-line gate rejects a handoff skill with every page command removed', () => {
  // The contract test resolves skills under the repo root of its own location,
  // so the mutation proof runs against a private copy; stripping inject lines
  // from the live write-batch/SKILL.md races parallel sibling readers.
  const copyRoot: string = fs.mkdtempSync(path.join(os.tmpdir(), 'page-line-missing-'));
  for (const rel of [
    path.join('.claude', 'skills'),
    path.join('.claude', 'hooks', 'infrastructure'),
  ]) {
    fs.cpSync(path.join(repoRoot, rel), path.join(copyRoot, rel), { recursive: true });
  }
  fs.mkdirSync(path.join(copyRoot, '.claude', 'hooks', 'tests'), { recursive: true });
  fs.mkdirSync(path.join(copyRoot, '.claude', 'workflow'), { recursive: true });
  fs.copyFileSync(
    path.join(repoRoot, '.claude', 'hooks', 'tests', 'page-line-contract.test.ts'),
    path.join(copyRoot, '.claude', 'hooks', 'tests', 'page-line-contract.test.ts')
  );
  fs.copyFileSync(
    path.join(repoRoot, '.claude', 'workflow', 'skill-shape-contract.md'),
    path.join(copyRoot, '.claude', 'workflow', 'skill-shape-contract.md')
  );
  fs.copyFileSync(
    path.join(repoRoot, '.claude', 'settings.json'),
    path.join(copyRoot, '.claude', 'settings.json')
  );
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(copyRoot, 'node_modules'), 'dir');
  const skillPath: string = path.join(copyRoot, '.claude', 'skills', 'write-batch', 'SKILL.md');
  const source: string = fs.readFileSync(skillPath, 'utf8');
  fs.writeFileSync(skillPath, source.split('\n').filter((line: string) => !/^!`.*inject-context/.test(line)).join('\n'));
  try {
    const result = Bun.spawnSync([
      'bun', 'test', './.claude/hooks/tests/page-line-contract.test.ts',
      '--test-name-pattern', 'every skill',
    ], { cwd: copyRoot, stdout: 'pipe', stderr: 'pipe' });
    expect(result.exitCode, result.stderr.toString()).not.toBe(0);
    expect(result.stderr.toString()).toContain('write-batch');
  } finally {
    fs.rmSync(copyRoot, { recursive: true, force: true });
  }
});
