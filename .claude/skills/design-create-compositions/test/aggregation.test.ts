// Runner aggregation contract (D7): the converted fixture verifiers must name
// every failing fixture and exit non-zero instead of exiting at the first
// failure. Each test copies the skill's scripts/kit/subroutines under a temp
// dir four levels deep so the scripts still resolve the repo root, seeds two
// broken fixtures, and asserts both names appear.
import { afterAll, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const skillDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(skillDir, '..', '..', '..');
const skillName = path.basename(skillDir);
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), 'test-cleanup-design-'));

interface RunResult {
  status: number;
  output: string;
}

// The verifier scripts resolve repoRoot as ..x4 and read sibling skills, so
// the copy sits at <root>/.claude/skills/<skill> with the rest of .claude and
// node_modules symlinked back to the checkout.
function copiedSkillRoot(): string {
  const root = fs.mkdtempSync(path.join(tempParent, 'skill-'));
  const claudeDir = path.join(root, '.claude');
  const skillsDir = path.join(claudeDir, 'skills');
  fs.mkdirSync(skillsDir, { recursive: true });
  for (const entry of fs.readdirSync(path.join(repoRoot, '.claude'))) {
    if (entry === 'skills') continue;
    fs.symlinkSync(path.join(repoRoot, '.claude', entry), path.join(claudeDir, entry), 'dir');
  }
  for (const entry of fs.readdirSync(path.join(repoRoot, '.claude', 'skills'))) {
    if (entry === skillName) continue;
    fs.symlinkSync(path.join(repoRoot, '.claude', 'skills', entry), path.join(skillsDir, entry), 'dir');
  }
  const skillCopy = path.join(skillsDir, skillName);
  fs.mkdirSync(skillCopy);
  for (const entry of ['scripts', 'kit', 'subroutines']) {
    fs.cpSync(path.join(skillDir, entry), path.join(skillCopy, entry), { recursive: true });
  }
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir');
  return skillCopy;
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
  fs.rmSync(tempParent, { recursive: true, force: true });
});

test('canonical-section-coherence names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'canonical-section-coherence');
  for (const name of ['links-empty-negative', 'framing-literal-negative']) {
    breakJson(path.join(fixtureRoot, `${name}.json`), (data) => {
      data.expectedHalt = 'BOGUS_HALT';
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-canonical-section-coherence-fixtures.js'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL links-empty-negative');
  expect(result.output).toContain('FAIL framing-literal-negative');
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
