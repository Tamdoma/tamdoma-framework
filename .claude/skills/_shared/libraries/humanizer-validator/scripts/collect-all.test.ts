import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

const repoRoot = resolve(import.meta.dir, '../../../../../..');
const scriptsDir = import.meta.dir;
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runRunner(script: string, args: string[], cwd = repoRoot) {
  const result = Bun.spawnSync(['bun', join(scriptsDir, script), ...args], { cwd });
  return {
    exitCode: result.exitCode,
    output: `${result.stdout.toString()}${result.stderr.toString()}`
  };
}

describe('verify-rule-consistency collect-all', () => {
  test('two broken rules are both named and the run exits non-zero', () => {
    const root = makeTempDir('rule-consistency-');
    cpSync(join(repoRoot, '.claude/skills/_shared/libraries/humanizer-contract'), join(root, '.claude/skills/_shared/libraries/humanizer-contract'), { recursive: true });
    cpSync(join(repoRoot, '.claude/skills/_shared/libraries/humanizer-validator/kit'), join(root, '.claude/skills/_shared/libraries/humanizer-validator/kit'), { recursive: true });

    for (const ruleId of ['em-dash', 'hedging']) {
      const adapterPath = join(root, '.claude/skills/_shared/libraries/humanizer-validator/kit/rules', `${ruleId}.yaml`);
      const source = readFileSync(adapterPath, 'utf8');
      if (!source.includes('severity:')) throw new Error(`adapter ${ruleId} has no severity line`);
      writeFileSync(adapterPath, source.replace('severity:', 'severity: WRONG-'), 'utf8');
    }

    const { exitCode, output } = runRunner('verify-rule-consistency.ts', ['--root', root]);
    expect(exitCode).not.toBe(0);
    expect(output).toContain('severity mismatch for em-dash');
    expect(output).toContain('severity mismatch for hedging');
  });
});

describe('verify-validator-fixtures collect-all', () => {
  test('two failing fixtures are both named and the run exits non-zero', () => {
    const fixtureRoot = makeTempDir('validator-fixtures-');
    mkdirSync(join(fixtureRoot, 'seeded-mismatch'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-mismatch', 'case.md'), 'Plain paragraph text.\n', 'utf8');
    writeFileSync(join(fixtureRoot, 'seeded-mismatch', 'expected.json'), '{"exit_code":1,"status":"fail","violation_rules":["em-dash"]}', 'utf8');
    mkdirSync(join(fixtureRoot, 'seeded-malformed'), { recursive: true });
    writeFileSync(join(fixtureRoot, 'seeded-malformed', 'case.md'), 'Plain paragraph text.\n', 'utf8');
    writeFileSync(join(fixtureRoot, 'seeded-malformed', 'expected.json'), '{not-json', 'utf8');

    const { exitCode, output } = runRunner('verify-validator-fixtures.ts', ['--fixtures-root', fixtureRoot]);
    expect(exitCode).not.toBe(0);
    expect(output).toContain('seeded-mismatch');
    expect(output).toContain('seeded-malformed');
  });
});
