import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';

interface CorpusCase {
  name: string;
  expectedCodes: string[];
}

const repoRoot = resolve(import.meta.dir, '../../../../../..');
const runner = resolve(import.meta.dir, 'verify-fixtures.ts');
const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('motion-vocabulary verify-fixtures collect-all', () => {
  test('two seeded corpus failures are both named and the run exits non-zero', () => {
    const root = mkdtempSync(join(tmpdir(), 'motion-root-'));
    tempDirs.push(root);
    const fixturesTarget = join(root, '.claude/skills/_shared/libraries/motion-vocabulary/fixtures');
    mkdirSync(fixturesTarget, { recursive: true });
    cpSync(join(repoRoot, '.claude/skills/_shared/libraries/motion-vocabulary/fixtures'), fixturesTarget, { recursive: true });
    for (const skill of ['dev-build-astro', 'dev-create-pitch']) {
      const kitTarget = join(root, `.claude/skills/${skill}/kit`);
      mkdirSync(kitTarget, { recursive: true });
      cpSync(join(repoRoot, `.claude/skills/${skill}/kit/pattern-motion-observer.js`), join(kitTarget, 'pattern-motion-observer.js'));
      cpSync(join(repoRoot, `.claude/skills/${skill}/kit/pattern-motion-styles.css`), join(kitTarget, 'pattern-motion-styles.css'));
    }

    const corpusPath = join(fixturesTarget, 'corpus.json');
    const corpus = JSON.parse(readFileSync(corpusPath, 'utf8')) as CorpusCase[];
    const seeded = corpus.slice(0, 2).map((entry) => entry.name);
    for (const name of seeded) {
      const entry = corpus.find((candidate) => candidate.name === name);
      if (entry === undefined) throw new Error(`corpus case ${name} missing`);
      entry.expectedCodes = ['SEEDED_MISSING_CODE'];
    }
    writeFileSync(corpusPath, JSON.stringify(corpus), 'utf8');

    const result = Bun.spawnSync(['bun', runner, '--root', root], { cwd: repoRoot });
    const output = `${result.stdout.toString()}${result.stderr.toString()}`;
    expect(result.exitCode).not.toBe(0);
    for (const name of seeded) expect(output).toContain(name);
    expect(output).toContain('corpus/');
  });
});
