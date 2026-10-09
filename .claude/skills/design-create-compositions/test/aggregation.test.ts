// Runner aggregation contract (D7): the converted fixture verifiers must name
// every failing fixture and exit non-zero instead of exiting at the first
// failure. Each test copies the skill's scripts/kit/subroutines under a temp
// dir four levels deep so the scripts still resolve the repo root, seeds two
// broken fixtures, and asserts both names appear.
import { afterAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const skillDir = path.resolve(__dirname, '..');
const tempParent = path.resolve(skillDir, '..', '..', '..', '.temp', 'test-cleanup-design');
const tempRoots: string[] = [];

interface RunResult {
  status: number;
  output: string;
}

function copiedSkillRoot(): string {
  fs.mkdirSync(tempParent, { recursive: true });
  const root = fs.mkdtempSync(path.join(tempParent, 'skill-'));
  tempRoots.push(root);
  for (const entry of ['scripts', 'kit', 'subroutines']) {
    fs.cpSync(path.join(skillDir, entry), path.join(root, entry), { recursive: true });
  }
  return root;
}

function runVerifier(scriptPath: string): RunResult {
  const proc = Bun.spawnSync(['node', scriptPath], { stdout: 'pipe', stderr: 'pipe' });
  return { status: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
}

function breakJson(filePath: string, mutate: (data: Record<string, unknown>) => void): void {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
  mutate(data);
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

afterAll(() => {
  for (const root of tempRoots) fs.rmSync(root, { recursive: true, force: true });
});

test('canonical-section-coherence names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'canonical-section-coherence');
  for (const name of ['links-empty-negative', 'media-empty-negative']) {
    breakJson(path.join(fixtureRoot, `${name}.json`), (data) => {
      data.expectedHalt = 'BOGUS_HALT';
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-canonical-section-coherence-fixtures.js'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL links-empty-negative');
  expect(result.output).toContain('FAIL media-empty-negative');
});

test('composition-rules names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'composition-rules');
  for (const name of ['geo-surface-multiple-negative', 'orphan-section-negative']) {
    breakJson(path.join(fixtureRoot, `${name}.json`), (data) => {
      data.expectedHalt = 'BOGUS_HALT';
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-composition-rules-fixtures.js'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL geo-surface-multiple-negative');
  expect(result.output).toContain('FAIL orphan-section-negative');
});
