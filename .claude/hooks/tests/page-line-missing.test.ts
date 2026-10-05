import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect, test } from 'bun:test';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');

test('page-line gate rejects a handoff skill with every page command removed', () => {
  const skillPath: string = path.join(repoRoot, '.claude/skills/write-batch/SKILL.md');
  const source: string = fs.readFileSync(skillPath, 'utf8');
  fs.writeFileSync(skillPath, source.split('\n').filter((line: string) => !/^!`.*inject-context/.test(line)).join('\n'));
  try {
    const result = Bun.spawnSync([
      'bun', 'test', './.claude/hooks/tests/page-line-contract.test.ts',
      '--test-name-pattern', 'every skill',
    ], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
    expect(result.exitCode, result.stderr.toString()).not.toBe(0);
    expect(result.stderr.toString()).toContain('write-batch');
  } finally {
    fs.writeFileSync(skillPath, source);
  }
});
