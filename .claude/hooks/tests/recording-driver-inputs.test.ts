import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { stage10Inputs, seedStage10Consumer, seedFamilyConsumer, seedStage6Consumer } from './fixtures/composition-spine/scripts/capture';

const REC_REL = '.claude/hooks/tests/fixtures/composition-spine/recordings';
const FAMILY_REL = '.claude/hooks/tests/fixtures/composition-spine/family';
const LIVE_REL = '.claude/hooks/tests/fixtures/composition-spine/live';

const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'recording-driver-inputs-'));
afterAll((): void => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

function writeFile(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function listFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(p));
    else if (entry.isFile()) out.push(p);
  }
  return out;
}

// Scratch stand-in for the committed tree the helper reads: the recorded
// stage-2/stage-6 outputs plus the family assembly files.
function fakeRoot(name: string): string {
  const root: string = path.join(scratch, name);
  writeFile(path.join(root, REC_REL, 'stage-2', 'output', 'templates', 'service.json'), '{"template":"service"}\n');
  writeFile(path.join(root, REC_REL, 'stage-6', 'output', 'page-data', 'services', 'plumbing.json'), '{"page":"plumbing"}\n');
  writeFile(path.join(root, REC_REL, 'stage-6', 'output', 'page-data', 'services', 'drain-cleaning.json'), '{"page":"drain"}\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'manifest.yaml'), 'units: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', '_batch-assignments.yaml'), 'batches: []\n');
  writeFile(path.join(root, FAMILY_REL, 'assembly', 'unit-specs', 'service-template.yaml'), 'unit_id: service-template\n');
  writeFile(path.join(root, FAMILY_REL, 'component-library', '_component-map.json'), '{}\n');
  writeFile(path.join(root, FAMILY_REL, 'content', 'manifest.yaml'), 'writer: []\n');
  writeFile(path.join(root, FAMILY_REL, 'design-system', 'tokens.yaml'), 'tokens: {}\n');
  writeFile(path.join(root, FAMILY_REL, 'ia', 'architecture.md'), '# IA\n');
  return root;
}

test('stage10Inputs resolves every staged input under the worktree recordings dir', (): void => {
  const root: string = fakeRoot('staging');
  const before: Set<string> = new Set(listFiles(root));
  stage10Inputs(root);
  const inputs: string = path.join(root, REC_REL, 'stage-10', 'inputs');
  const created: string[] = listFiles(root).filter((f) => !before.has(f));
  expect(created.length).toBeGreaterThan(0);
  for (const file of created) {
    expect(file.startsWith(inputs + path.sep), file).toBe(true);
  }
  expect(fs.readFileSync(path.join(inputs, 'composition.json'), 'utf8')).toBe('{"template":"service"}\n');
  expect(fs.readFileSync(path.join(inputs, 'page-data', 'services', 'plumbing.json'), 'utf8')).toBe('{"page":"plumbing"}\n');
  expect(fs.readFileSync(path.join(inputs, 'page-data', 'services', 'drain-cleaning.json'), 'utf8')).toBe('{"page":"drain"}\n');
  expect(fs.readFileSync(path.join(inputs, 'manifest.yaml'), 'utf8')).toBe('units: []\n');
  expect(fs.readFileSync(path.join(inputs, '_batch-assignments.yaml'), 'utf8')).toBe('batches: []\n');
  expect(fs.readFileSync(path.join(inputs, 'service-template.spec.yaml'), 'utf8')).toBe('unit_id: service-template\n');
});

test('seedStage10Consumer copies the staged inputs to consumer REC_REL/stage-10/inputs', (): void => {
  const root: string = fakeRoot('seeded');
  const consumer: string = path.join(scratch, 'seeded-consumer');
  stage10Inputs(root);
  seedStage10Consumer(root, consumer);
  const target: string = path.join(consumer, REC_REL, 'stage-10', 'inputs');
  expect(fs.existsSync(target)).toBe(true);
  expect(fs.readFileSync(path.join(target, 'composition.json'), 'utf8')).toBe('{"template":"service"}\n');
  expect(fs.readFileSync(path.join(target, 'page-data', 'services', 'plumbing.json'), 'utf8')).toBe('{"page":"plumbing"}\n');
  expect(fs.readFileSync(path.join(target, 'page-data', 'services', 'drain-cleaning.json'), 'utf8')).toBe('{"page":"drain"}\n');
  expect(fs.readFileSync(path.join(target, 'manifest.yaml'), 'utf8')).toBe('units: []\n');
  expect(fs.readFileSync(path.join(target, '_batch-assignments.yaml'), 'utf8')).toBe('batches: []\n');
  expect(fs.readFileSync(path.join(target, 'service-template.spec.yaml'), 'utf8')).toBe('unit_id: service-template\n');
});

// The consumer's fixture tree is excluded at build time; the stages' handoff
// inputs land under the same consumer-relative paths as before, copied from
// the driver checkout after the build.
test('seedFamilyConsumer lands the family tree under the consumer fixture path', (): void => {
  const root: string = fakeRoot('family-seed');
  const consumer: string = path.join(scratch, 'family-consumer');
  seedFamilyConsumer(root, consumer);
  for (const rel of [
    'assembly/manifest.yaml',
    'assembly/_batch-assignments.yaml',
    'assembly/unit-specs/service-template.yaml',
    'component-library/_component-map.json',
    'content/manifest.yaml',
    'design-system/tokens.yaml',
    'ia/architecture.md',
  ]) {
    expect(fs.existsSync(path.join(consumer, FAMILY_REL, rel)), 'missing staged family input: ' + rel).toBe(true);
  }
  expect(fs.readFileSync(path.join(consumer, FAMILY_REL, 'assembly', 'manifest.yaml'), 'utf8')).toBe('units: []\n');
});

test('seedStage6Consumer lands the stage-2 composition beside the family tree', (): void => {
  const root: string = fakeRoot('stage6-seed');
  const consumer: string = path.join(scratch, 'stage6-consumer');
  seedStage6Consumer(root, consumer);
  expect(fs.existsSync(path.join(consumer, FAMILY_REL, 'ia', 'architecture.md'))).toBe(true);
  expect(fs.readFileSync(
    path.join(consumer, REC_REL, 'stage-2', 'output', 'templates', 'service.json'), 'utf8',
  )).toBe('{"template":"service"}\n');
});

test('composition capture inputs supply stamped plans for the live and family seeds', (): void => {
  const root: string = path.resolve(import.meta.dir, '../../..');
  const consumer: string = path.join(scratch, 'composition-plans-consumer');
  seedFamilyConsumer(root, consumer);
  const mapper: string = path.join(root, '.claude/skills/write-content/scripts/map-unit-types.ts');
  const plans: string[] = [
    path.join(root, LIVE_REL, 'page-plan.yaml'),
    path.join(consumer, FAMILY_REL, 'ia', 'page-plan.yaml'),
  ];
  const results = plans.map((plan: string) => Bun.spawnSync(['bun', mapper, plan, 'LOCAL']));
  expect(results.map((result) => result.exitCode), results.map((result) => result.stderr.toString()).join('')).toEqual([0, 0]);
});
