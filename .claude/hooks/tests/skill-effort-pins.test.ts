import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

type Effort = 'high' | 'low' | 'medium';

const SONNET_HIGH: ReadonlySet<string> = new Set([
  'dev-extract-batch',
  'arch-create-analytics-config',
  'test-meta-tag-batch',
  'write-batch',
  'write-content',
  'write-draft-landing-copy',
  'write-draft-pitch-copy',
  'write-network-link-plan',
  'write-satellite-batch',
  'write-satellite-content',
  'write-satellite-publish-cadence',
  'meta-batch-slot-6',
  'meta-batch-slot-7',
  'meta-batch-slot-8',
  'meta-batch-slot-9',
  'meta-batch-slot-10'
]);

const SONNET_MEDIUM: ReadonlySet<string> = new Set([
  'test-audit-deliverable'
]);

const EXPECTED_HIGH: ReadonlySet<string> = new Set([
  'admin-design-mini-blueprint',
  'arch-create-ia',
  'arch-create-wireframe',
  'test-audit-journey-strategy',
  'test-audit-technical-seo'
]);

const EXPECTED_LOW: ReadonlySet<string> = new Set([
  'admin-satellite-help',
  'arch-define-entity',
  'test-content-quality',
  'arch-differentiate-satellite-anatomy'
]);

const EXPECTED_MODEL = 'claude-opus-5-5';
const EXPECTED_SONNET_MODEL = 'claude-sonnet-5-5';
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

interface SkillPin {
  name: string;
  model: string;
  effort: string | null;
}

function expectedModel(name: string): string {
  return SONNET_HIGH.has(name) || SONNET_MEDIUM.has(name) ? EXPECTED_SONNET_MODEL : EXPECTED_MODEL;
}

function expectedEffort(name: string): Effort {
  if (SONNET_HIGH.has(name) || EXPECTED_HIGH.has(name)) return 'high';
  if (EXPECTED_LOW.has(name)) return 'low';
  return 'medium';
}

function pinField(content: string, field: 'model'): string;
function pinField(content: string, field: 'effort'): string | null;
function pinField(content: string, field: 'model' | 'effort'): string | null {
  const line = content.split('\n').find((l) => l.startsWith(field + ':'));
  if (line === undefined) {
    if (field === 'model') throw new Error('missing ' + field + ' line');
    return null;
  }
  return line.slice(field.length + 1).replace(/#.*$/, '').trim();
}

function scanSkillPins(root: string): SkillPin[] {
  const skillsDir = path.join(root, '.claude', 'skills');
  return fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => {
      const content = fs.readFileSync(path.join(skillsDir, entry.name, 'SKILL.md'), 'utf8');
      return { name: entry.name, model: pinField(content, 'model'), effort: pinField(content, 'effort') };
    });
}

function assertSkillPins(root: string): SkillPin[] {
  const pins = scanSkillPins(root);
  for (const pin of pins) {
    const model = expectedModel(pin.name);
    if (pin.model !== model) {
      throw new Error(pin.name + ': model ' + pin.model + ', expected ' + model);
    }
    if (pin.effort !== null) {
      const expected = expectedEffort(pin.name);
      if (pin.effort !== expected) {
        throw new Error(pin.name + ': effort ' + pin.effort + ', expected ' + expected);
      }
    }
  }
  return pins;
}

test('assertion rejects a wrong pin in a fixture tree', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-fixture-'));
  cleanupPaths.push(fixture);
  const skillDir = path.join(fixture, '.claude', 'skills', 'write-satellite-content');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---',
    'name: write-satellite-content',
    'model: claude-sonnet-5-5',
    'effort: medium',
    '---',
    ''
  ].join('\n'));
  expect(() => assertSkillPins(fixture)).toThrow('write-satellite-content: effort medium, expected high');
});

test('assertion rejects a wrong model pin in a fixture tree', () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-fixture-'));
  cleanupPaths.push(fixture);
  const skillDir = path.join(fixture, '.claude', 'skills', 'write-satellite-content');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), [
    '---',
    'name: write-satellite-content',
    'model: claude-opus-5-5',
    'effort: high',
    '---',
    ''
  ].join('\n'));
  expect(() => assertSkillPins(fixture)).toThrow('write-satellite-content: model claude-opus-5-5, expected claude-sonnet-5-5');
});

test('live pins match the design table', () => {
  const pins = assertSkillPins(REPO_ROOT);
  expect(pins.length).toBe(93);
  const counts: Record<Effort, number> = { high: 0, low: 0, medium: 0 };
  for (const pin of pins) {
    if (pin.effort !== null) counts[pin.effort as Effort] += 1;
  }
  expect(counts).toEqual({ high: 21, low: 4, medium: 59 });
  const sonnet = pins
    .filter((pin) => pin.model === EXPECTED_SONNET_MODEL)
    .map((pin) => pin.name)
    .sort();
  expect(sonnet).toEqual([...SONNET_HIGH, ...SONNET_MEDIUM].sort());
  for (const name of [...SONNET_MEDIUM]) {
    const pin = pins.find((entry) => entry.name === name);
    expect(pin?.effort).toBe('medium');
  }
  for (const name of [...SONNET_HIGH]) {
    const pin = pins.find((entry) => entry.name === name);
    expect(pin?.effort).toBe('high');
  }
  for (const name of [
    'meta-batch-slot-6',
    'meta-batch-slot-7',
    'meta-batch-slot-8',
    'meta-batch-slot-9',
    'meta-batch-slot-10'
  ]) {
    const pin = pins.find((entry) => entry.name === name);
    expect(pin?.model).toBe(EXPECTED_SONNET_MODEL);
    expect(pin?.effort).toBe('high');
  }
  for (const name of [
    'meta-batch-slot-1',
    'meta-batch-slot-2',
    'meta-batch-slot-3',
    'meta-batch-slot-4',
    'meta-batch-slot-5'
  ]) {
    const pin = pins.find((entry) => entry.name === name);
    expect(pin?.model).toBe(EXPECTED_MODEL);
    expect(pin?.effort).toBe('medium');
  }
  const unpinned = pins.filter((pin) => pin.effort === null).map((pin) => pin.name).sort();
  expect(unpinned).toEqual([
    'admin-apply-framework-update',
    'admin-factory-update',
    'admin-project-init',
    'admin-project-status',
    'admin-schema-sync',
    'admin-select-blueprint',
    'admin-select-extensions',
    'dev-build-emdash',
    'dev-build-redirects'
  ]);
});

test('scan ignores nested SKILL.md files', () => {
  const nested = fs.globSync('.claude/skills/_shared/libraries/*/SKILL.md', { cwd: REPO_ROOT });
  expect(nested.length).toBeGreaterThan(0);
  const names = new Set(scanSkillPins(REPO_ROOT).map((pin) => pin.name));
  for (const nestedPath of nested) {
    const parent = path.basename(path.dirname(nestedPath));
    expect(names.has(parent)).toBe(false);
  }
});

test('make-batch-slots.sh regenerates the committed slots byte-identically', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-effort-pins-regen-'));
  cleanupPaths.push(temp);
  execFileSync('git', ['init'], { cwd: temp, stdio: 'pipe' });

  const scriptRel = '.claude/skills/_shared/scripts/make-batch-slots.sh';
  const poolRel = '.claude/skills/_shared/constants/batch-slot-pool.json';
  for (const rel of [scriptRel, poolRel]) {
    const target = path.join(temp, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, rel), target);
  }
  fs.chmodSync(path.join(temp, scriptRel), 0o755);

  const slotNames = Array.from({ length: 10 }, (_, i) => 'meta-batch-slot-' + (i + 1));
  for (const name of slotNames) {
    const dir = path.join(temp, '.claude', 'skills', name);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, '.claude', 'skills', name, 'SKILL.md'), path.join(dir, 'SKILL.md'));
  }

  execFileSync(path.join(temp, scriptRel), { cwd: temp, stdio: 'pipe' });

  for (const name of slotNames) {
    const rel = '.claude/skills/' + name + '/SKILL.md';
    const regenerated = fs.readFileSync(path.join(temp, rel));
    const committed = fs.readFileSync(path.join(REPO_ROOT, rel));
    const content = regenerated.toString('utf8');
    const sonnetGroup = SONNET_HIGH.has(name);
    expect(pinField(content, 'model')).toBe(sonnetGroup ? EXPECTED_SONNET_MODEL : EXPECTED_MODEL);
    expect(pinField(content, 'effort')).toBe(sonnetGroup ? 'high' : 'medium');
    expect(regenerated.equals(committed)).toBe(true);
  }
});
