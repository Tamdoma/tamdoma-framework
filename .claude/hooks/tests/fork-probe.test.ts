/**
 * fork-probe Test
 *
 * Covers the probe-fork-concurrency.sh prepare/report contract:
 * - prepare creates the run-dir file next to the probe SKILL.md and prints a
 *   dispatch block with N flat Skill calls plus 2 nested dispatchers that each
 *   invoke the probe twice
 * - report sweeps start/end timestamps and prints the max overlap per group
 *   as fork-concurrency <date> <version> flat=<n> nested=<n>
 * - bash -n parses the script
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/probe-fork-concurrency.sh');
const runDirFile = path.join(repoRoot, '.claude/skills/_shared/test-fork-probe/run-dir');
const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'fork-probe-test-'));

// Clear residue from prior failed runs before the tests touch the fixture.
fs.rmSync(runDirFile, { force: true });

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bash', script, ...args], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeLog(dir: string, name: string, startNs: number, endNs: number): void {
  fs.writeFileSync(path.join(dir, name), `start ${startNs}\nend ${endNs}\n`);
}

test('bash -n parses probe-fork-concurrency.sh', () => {
  const proc = Bun.spawnSync(['bash', '-n', script], { stdout: 'pipe', stderr: 'pipe' });
  expect(proc.exitCode === 0, `bash -n failed: ${proc.stderr.toString()}`).toBe(true);
});

test('prepare writes the run-dir file and prints flat plus nested dispatch lines', () => {
  const runDir = path.join(fixtureRoot, 'prepare-run');
  const r = run(['prepare', runDir, '4']);
  expect(r.code === 0, `prepare exited ${r.code}: ${r.stderr}`).toBe(true);
  expect(fs.existsSync(runDirFile), 'run-dir file not written next to SKILL.md').toBe(true);
  const recorded = fs.readFileSync(runDirFile, 'utf8').trim();
  expect(path.isAbsolute(recorded), `run-dir file must hold an absolute path, got ${recorded}`).toBe(true);
  expect(fs.realpathSync(recorded) === fs.realpathSync(runDir), `run-dir file points at ${recorded}, expected ${runDir}`).toBe(true);
  const flat = r.stdout.match(/args="flat-/g) ?? [];
  expect(flat.length === 4, `expected 4 flat dispatch lines, got ${flat.length}: ${r.stdout}`).toBe(true);
  const nested = r.stdout.match(/args="nested-/g) ?? [];
  expect(nested.length === 4, `expected 4 nested dispatch lines (2 dispatchers x 2 workers), got ${nested.length}: ${r.stdout}`).toBe(true);
  expect(r.stdout.includes('test-fork-probe'), `dispatch block must name the probe skill: ${r.stdout}`).toBe(true);
});

test('report computes max overlap per group from timestamp logs', () => {
  const runDir = path.join(fixtureRoot, 'report-run');
  fs.mkdirSync(runDir, { recursive: true });
  writeLog(runDir, 'flat-1.log', 100, 300);
  writeLog(runDir, 'flat-2.log', 150, 250);
  writeLog(runDir, 'flat-3.log', 200, 400);
  writeLog(runDir, 'flat-4.log', 500, 600);
  writeLog(runDir, 'nested-d1-1.log', 100, 300);
  writeLog(runDir, 'nested-d1-2.log', 150, 250);
  writeLog(runDir, 'nested-d2-1.log', 400, 500);
  writeLog(runDir, 'nested-d2-2.log', 600, 700);
  const r = run(['report', runDir]);
  expect(r.code === 0, `report exited ${r.code}: ${r.stderr}`).toBe(true);
  const m = r.stdout.match(/^fork-concurrency \d{4}-\d{2}-\d{2} .* flat=(\d+) nested=(\d+)\s*$/m);
  expect(m !== null, `result line missing or malformed: ${r.stdout}`).toBe(true);
  expect(m![1] === '3', `expected flat=3, got flat=${m![1]}: ${r.stdout}`).toBe(true);
  expect(m![2] === '2', `expected nested=2, got nested=${m![2]}: ${r.stdout}`).toBe(true);
});

test('report on an empty run-dir prints flat=0 nested=0', () => {
  const runDir = path.join(fixtureRoot, 'empty-run');
  fs.mkdirSync(runDir, { recursive: true });
  const r = run(['report', runDir]);
  expect(r.code === 0, `report exited ${r.code}: ${r.stderr}`).toBe(true);
  expect(/flat=0 nested=0/.test(r.stdout), `expected flat=0 nested=0: ${r.stdout}`).toBe(true);
});

test('probe SKILL.md allows the Skill tool and carries the dispatcher branch', () => {
  const skillMd = fs.readFileSync(path.join(repoRoot, '.claude/skills/_shared/test-fork-probe/SKILL.md'), 'utf8');
  const fm = skillMd.match(/^---\n([\s\S]*?)\n---/);
  expect(fm !== null, 'SKILL.md frontmatter missing').toBe(true);
  const toolsLine = fm![1].match(/^allowed-tools:\s*\[(.*)\]/m);
  expect(toolsLine !== null, `allowed-tools line missing: ${fm![1]}`).toBe(true);
  const tools = toolsLine![1].split(',').map((t) => t.trim());
  expect(tools.includes('Skill'), `allowed-tools must include Skill: ${toolsLine![1]}`).toBe(true);
  expect(skillMd.includes('dispatcher-'), 'body must branch on dispatcher-* args').toBe(true);
  expect(skillMd.includes('nested-'), 'body must dispatch nested-* workers').toBe(true);
  expect(skillMd.includes('Skill(skill="test-fork-probe"'), 'dispatcher branch must invoke the probe skill').toBe(true);
});

afterAll(() => {
  fs.rmSync(runDirFile, { force: true });
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});
