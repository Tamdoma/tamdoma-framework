// Runner aggregation contract (D7): every converted coverage runner must name
// every failing fixture and exit non-zero instead of stopping at the first
// failure. Each test copies the skill folder, seeds two broken fixtures, runs
// the verifier and asserts both names appear with a non-zero exit.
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

// The verifier scripts resolve shared libraries relative to the .claude tree,
// so the copy sits at <root>/.claude/skills/<skill> with the rest of .claude
// and node_modules symlinked back to the checkout.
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
  for (const entry of ['scripts', 'kit']) {
    fs.cpSync(path.join(skillDir, entry), path.join(skillCopy, entry), { recursive: true });
  }
  fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir');
  return skillCopy;
}

function runVerifier(scriptPath: string): RunResult {
  const proc = Bun.spawnSync(['bun', scriptPath], { stdout: 'pipe', stderr: 'pipe' });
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

test('verify-local-business-coverage names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'local-business-coverage');
  for (const name of ['plb-plumbing-positive', 'b2b-negative-scope']) {
    breakJson(path.join(fixtureRoot, name, 'expected.json'), (data) => {
      data.required_component_ids = ['bogus-component'];
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-local-business-coverage.ts'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL plb-plumbing-positive');
  expect(result.output).toContain('FAIL b2b-negative-scope');
});

test.each(['hvac', 'electrical', 'roofing'])('verify-local-business-coverage requires the grid for %s', (industry: string) => {
  const root: string = copiedSkillRoot();
  const fixturePath: string = path.join(root, 'kit', 'fixtures', 'local-business-coverage', 'plb-plumbing-positive', 'handoff.json');
  const handoff: { inputs: { industry: string } } = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  fs.writeFileSync(fixturePath, JSON.stringify({ ...handoff, inputs: { ...handoff.inputs, industry } }));

  const result: RunResult = runVerifier(path.join(root, 'scripts', 'verify-local-business-coverage.ts'));
  expect(result.status, result.output).toBe(0);
});

test('verify-ecommerce-coverage names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'ecommerce-coverage');
  for (const name of ['shop-positive', 'shop-negative']) {
    breakJson(path.join(fixtureRoot, name, 'expected.json'), (data) => {
      data.required_component_ids = ['bogus-component'];
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-ecommerce-coverage.ts'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL shop-positive');
  expect(result.output).toContain('FAIL shop-negative');
});

test('verify-markdown-field-coverage names two failing fixtures and exits non-zero', () => {
  const root = copiedSkillRoot();
  const fixtureRoot = path.join(root, 'kit', 'fixtures', 'markdown-piping');
  for (const name of ['negative-missing-markdown-fields.json', 'negative-unrendered-markdown-field.json']) {
    breakJson(path.join(fixtureRoot, name), (data) => {
      data.expected_halt = 'BOGUS_HALT_CODE';
    });
  }
  const result = runVerifier(path.join(root, 'scripts', 'verify-markdown-field-coverage.ts'));
  expect(result.status).toBe(1);
  expect(result.output).toContain('FAIL negative-missing-markdown-fields.json');
  expect(result.output).toContain('FAIL negative-unrendered-markdown-field.json');
});
