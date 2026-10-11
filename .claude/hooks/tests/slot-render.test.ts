import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
// The injector anchors .claude resolution at the script's own tree
// (import.meta.dir), and writeTempSkill creates _test-slot-* dirs beside the
// real skills. A private copy keeps both off the live checkout, where parallel
// siblings scan the same skills dir.
const copyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-render-copy-'));
for (const rel of [
  path.join('.claude', 'skills'),
  path.join('.claude', 'hooks', 'infrastructure'),
  path.join('.claude', 'hooks', 'validation'),
  path.join('.claude', 'hooks', 'types'),
]) {
  fs.cpSync(path.join(repoRoot, rel), path.join(copyRoot, rel), { recursive: true });
}
fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(copyRoot, 'node_modules'), 'dir');
const script = path.join(copyRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const scratchRepo = createScratchRepo('slot-render-');
const fixtureRoot = scratchRepo.root;

const WORKERS = [
  'arch-template-build-batch',
  'design-compose-batch',
  'design-variant-batch',
  'dev-assemble-batch',
  'dev-extract-batch',
  'test-check-batch',
  'test-meta-tag-batch',
  'test-schema-batch',
  'write-batch',
];

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], { cwd: copyRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function stripFrontmatter(source: string): string {
  const m = /^---\n[\s\S]*?\n---\n?/.exec(source);
  return m ? source.slice(m[0].length) : source;
}

function firstUnitType(worker: string): string {
  const src = fs.readFileSync(path.join(repoRoot, '.claude/skills', worker, 'SKILL.md'), 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(src);
  const fm = load(m![1]) as { batch: { units: Record<string, string> } };
  return Object.keys(fm.batch.units)[0];
}

function createReadsKeys(worker: string): string[] {
  const src = fs.readFileSync(path.join(repoRoot, '.claude/skills', worker, 'SKILL.md'), 'utf8');
  const m = /^---\n([\s\S]*?)\n---/.exec(src);
  const fm = load(m![1]) as { batch: { reads?: Record<string, string[]> } };
  return fm.batch.reads?.create ?? [];
}

function writeHandoff(worker: string, skill: string): string {
  fs.mkdirSync(fixtureRoot, { recursive: true });
  const spec = path.join(fixtureRoot, 'spec-' + worker + '.md');
  fs.writeFileSync(spec, '# spec\n');
  const file = path.join(fixtureRoot, 'handoff-' + worker + '.json');
  const item: Record<string, string> = { unit_id: 'u1', unit_type: firstUnitType(worker), spec_path: spec };
  for (const key of createReadsKeys(worker)) {
    if (!(key in item)) item[key] = spec;
  }
  const body = {
    $schema: 'handoff-v1',
    id: 't',
    skill: skill,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: '/.spec/x/log.md' },
    work: { items: [item] },
  };
  fs.writeFileSync(file, JSON.stringify(body, null, 2) + '\n');
  return file;
}

function expectedFor(worker: string, handoffArg: string, directOut: string): string {
  const src = fs.readFileSync(path.join(repoRoot, '.claude/skills', worker, 'SKILL.md'), 'utf8');
  const body = stripFrontmatter(src);
  const lines = body.split('\n');
  const matches: number[] = [];
  lines.forEach((l, i) => {
    if (/^!`.*inject-context\.ts/.test(l)) matches.push(i);
  });
  if (matches.length === 0) throw new Error('fixture worker has no inject line: ' + worker);
  const out = lines
    .map((l, i) => (i === matches[0] ? directOut : l.replaceAll('$ARGUMENTS', handoffArg)))
    .filter((_, i) => i === matches[0] || !matches.includes(i));
  return out.join('\n');
}

for (const worker of WORKERS) {
  test('--render prints transformed ' + worker + ' body', () => {
    const handoff = writeHandoff(worker, worker);
    const direct = run([worker, handoff]);
    expect(direct.code === 0, 'direct ' + worker + ' exited ' + direct.code + ': ' + direct.stderr).toBe(true);
    const rendered = run(['--render', 'meta-batch-slot-1', handoff]);
    expect(rendered.code === 0, '--render ' + worker + ' exited ' + rendered.code + ': ' + rendered.stderr).toBe(true);
    const expected = expectedFor(worker, handoff, direct.stdout);
    expect(rendered.stdout === expected, '--render output mismatch for ' + worker).toBe(true);
  });
}

afterAll(() => {
  scratchRepo.cleanup();
  fs.rmSync(copyRoot, { recursive: true, force: true });
});

test('render fails for skill without batch frontmatter', () => {
  const handoff = writeHandoff('write-batch', 'write-content');
  const r = run(['--render', 'meta-batch-slot-1', handoff]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
  expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
});

test('render fails for slot name without batch', () => {
  const handoff = writeHandoff('write-batch', 'meta-batch-slot-1');
  const r = run(['--render', 'meta-batch-slot-1', handoff]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
  expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
});

function writeTempSkill(name: string, pageNumbers: number[]): string {
  const dir = path.join(copyRoot, '.claude/skills', name);
  fs.mkdirSync(dir, { recursive: true });
  const parts = pageNumbers.map(
    (n) =>
      '!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" ' +
      name +
      ' "$ARGUMENTS" --page ' +
      n +
      '`'
  );
  const injects = parts.join('\n');
  let md = '---\nname: ' + name + '\ndescription: Temp render test skill.\ncontext: fork\n';
  md = md + 'agent: general-purpose\nbackground: true\nallowed-tools: [Read, Write]\n';
  md = md + 'argument-hint: "[handoff-json-path]"\nargument-kind: handoff\noutput-type: log\n';
  md = md + 'batch:\n  parent: write-content\n  libraries: []\n  units:\n    buying-guide: units/buying-guide\n';
  md = md + '---\n\n# Temp ' + name + '\n\nHandoff path: $ARGUMENTS\n\n';
  if (parts.length > 0) md = md + injects + '\n';
  else md = md + 'No inject line here.\n';
  fs.writeFileSync(path.join(dir, 'SKILL.md'), md);
  return dir;
}

test('render fails when worker body has zero inject lines', () => {
  const skill = '_test-slot-zero';
  const dir = writeTempSkill(skill, []);
  try {
    const file = path.join(fixtureRoot, 'handoff-zero.json');
    fs.mkdirSync(fixtureRoot, { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', id: 't', skill: skill, mode: 'direct', inputs: {}, outputs: { log_path: '/.spec/x/log.md' }, work: { items: [{ unit_id: 'u1', unit_type: 'buying-guide' }] } }));
    const r = run(['--render', 'meta-batch-slot-1', file]);
    expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
    expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('render fails when worker body has two inject lines', () => {
  const skill = '_test-slot-two';
  const dir = writeTempSkill(skill, [1, 2]);
  try {
    const file = path.join(fixtureRoot, 'handoff-two.json');
    fs.mkdirSync(fixtureRoot, { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', id: 't', skill: skill, mode: 'direct', inputs: {}, outputs: { log_path: '/.spec/x/log.md' }, work: { items: [{ unit_id: 'u1', unit_type: 'buying-guide' }] } }));
    const r = run(['--render', 'meta-batch-slot-1', file]);
    expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
    expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('render fails when worker page lines are not 1..10 ascending', () => {
  const skill = '_test-slot-unordered';
  const dir = writeTempSkill(skill, [1, 2, 3, 4, 5, 6, 7, 8, 10, 9]);
  try {
    const file = path.join(fixtureRoot, 'handoff-unordered.json');
    fs.mkdirSync(fixtureRoot, { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', id: 't', skill: skill, mode: 'direct', inputs: {}, outputs: { log_path: '/.spec/x/log.md' }, work: { items: [{ unit_id: 'u1', unit_type: 'buying-guide' }] } }));
    const r = run(['--render', 'meta-batch-slot-1', file]);
    expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
    expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('render fails when handoff file is missing', () => {
  const r = run(['--render', 'meta-batch-slot-1', path.join(fixtureRoot, 'does-not-exist.json')]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
  expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
});

test('render fails when handoff file is malformed', () => {
  fs.mkdirSync(fixtureRoot, { recursive: true });
  const file = path.join(fixtureRoot, 'malformed.json');
  fs.writeFileSync(file, '{ not valid json');
  const r = run(['--render', 'meta-batch-slot-1', file]);
  expect(r.code === 1, 'expected exit 1, got ' + r.code).toBe(true);
  expect(r.stderr.startsWith('inject-context:'), 'bad prefix: ' + r.stderr).toBe(true);
});
