import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { stage10Inputs, seedStage10Consumer } from './fixtures/composition-spine/scripts/capture';

const REC_REL = '.claude/hooks/tests/fixtures/composition-spine/recordings';
const FAMILY_REL = '.claude/hooks/tests/fixtures/composition-spine/family';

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
