/**
 * direct-variant-route.test.ts
 *
 * Builds direct-mode handoffs from the design-create-mockup batch fixture and
 * proves the isolated-variant-worker route end to end:
 * - planner handoff (route: variant-planner) passes validateParallelExecution
 *   in the allowed prep lane
 * - slot handoffs (skill: design-variant-batch) pass validateParallelExecution
 *   for both the slot skill and the worker skill
 * - planner/finalize/rendered-variants stages render via inject-context.ts
 *   <skill> <handoff> <route>
 * - slot stages render via inject-context.ts --render <slot> <handoff> with
 *   per-unit brief isolation (own marker present, sibling markers absent)
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { load } from 'js-yaml';
import { validateParallelExecution } from '../validation/validate-parallel-execution';
import { resolveHandoffRouteEntries } from '../infrastructure/handoff-route';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const fixtureRoot = path.join(repoRoot, '.claude/skills/design-create-mockup/test/batch-fixtures');
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'direct-variant-route-'));
const handoffDir = path.join(specRoot, 'handoffs');
fs.mkdirSync(handoffDir, { recursive: true });

afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }));

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot }
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeHandoff(name: string, body: Record<string, unknown>): string {
  const file = path.join(handoffDir, name + '.json');
  fs.writeFileSync(file, JSON.stringify({
    $schema: 'handoff-v1',
    mode: 'direct',
    inputs: {},
    outputs: {},
    ...body
  }, null, 2) + '\n');
  return file;
}

const manifest = load(fs.readFileSync(path.join(fixtureRoot, 'manifest.yaml'), 'utf8')) as {
  units: Array<Record<string, unknown> & { unit_id: string; spec_path: string }>;
};
const units = manifest.units;
expect(units.length, 'fixture unit count').toBe(3);

const plannerHandoff = writeHandoff('planner', {
  id: 'direct-variant-planner',
  skill: 'design-create-mockup',
  route: 'variant-planner',
  objective: 'Plan three homepage variants from the fixture',
  inputs: { master_handoff_path: '.claude/skills/design-create-mockup/test/batch-fixtures/manifest.yaml' },
  outputs: { log_path: '.spec/design/logs/design-create-mockup/2026-11-12-planner.md' }
});

const slotHandoffs = units.map((unit, index) => {
  const item = { ...unit, output_path: '/.claude/skills/design-create-mockup/test/batch-fixtures/mockups/' + unit.path };
  return writeHandoff('slot-' + unit.unit_id, {
    id: 'direct-variant-' + unit.unit_id,
    skill: 'design-variant-batch',
    objective: 'Build fixture variant ' + unit.unit_id,
    inputs: { batch_id: index + 1, manifest_path: '.claude/skills/design-create-mockup/test/batch-fixtures/manifest.yaml' },
    outputs: { log_path: '.spec/design/logs/design-variant-batch/2026-11-12-' + unit.unit_id + '.md' },
    work: { batchId: 'b' + (index + 1), items: [item] }
  });
});

const finalizeHandoff = writeHandoff('finalize', {
  id: 'direct-variant-finalize',
  skill: 'design-create-mockup',
  route: 'variant-finalize',
  objective: 'Assemble fixture variant outputs',
  inputs: { output_path: '/.claude/skills/design-create-mockup/test/batch-fixtures/mockups/' },
  outputs: { log_path: '.spec/design/logs/design-create-mockup/2026-11-12-finalize.md' }
});

const reviewHandoff = writeHandoff('rendered-variants', {
  id: 'direct-variant-review',
  skill: 'test-audit-design-impeccable',
  route: 'rendered-variants',
  objective: 'Review rendered fixture variants',
  inputs: { variants_dir: '/.claude/skills/design-create-mockup/test/batch-fixtures/mockups/' },
  outputs: { log_path: '.spec/testing/logs/test-audit-design-impeccable/2026-11-12-review.md' }
});

const skillPath = (skill: string): string => path.join(repoRoot, '.claude/skills', skill, 'SKILL.md');

test('validateParallelExecution accepts the planner prep lane', () => {
  const result = validateParallelExecution({
    taskContent: '',
    fullSkillPath: skillPath('design-create-mockup'),
    skillName: 'design-create-mockup',
    handoffSubroutines: resolveHandoffRouteEntries({ mode: 'direct', skill: 'design-create-mockup', route: 'variant-planner' }, 'design-create-mockup').entries,
    handoffInputs: { master_handoff_path: '.claude/skills/design-create-mockup/test/batch-fixtures/manifest.yaml' }
  });
  expect(result.allowed, 'planner dispatch: ' + (result.message || '')).toBe(true);
});

test('validateParallelExecution accepts slot and worker batch dispatches', () => {
  for (const [index, unit] of units.entries()) {
    for (const skill of ['meta-batch-slot-' + (index + 1), 'design-variant-batch']) {
      const result = validateParallelExecution({
        taskContent: '',
        fullSkillPath: skillPath(skill),
        skillName: skill,
        workItems: [],
        handoffSubroutines: [],
        handoffInputs: { batch_id: index + 1 }
      });
      expect(result.allowed, skill + ' dispatch for ' + unit.unit_id + ': ' + (result.message || '')).toBe(true);
    }
  }
});

test('planner stage renders prep/variant-planner', () => {
  const r = run(['design-create-mockup', plannerHandoff, 'variant-planner']);
  expect(r.code, 'planner render exit: ' + r.stderr).toBe(0);
  expect(r.stdout.includes('## Subroutine: prep/variant-planner'), 'planner subroutine missing').toBe(true);
});

test('each slot stage renders its own unit brief and variant-builder', () => {
  const markers = ['ISOLATED-MARKER-ALPHA-01', 'ISOLATED-MARKER-ALPHA-02', 'ISOLATED-MARKER-ALPHA-03'];
  for (const [index, handoff] of slotHandoffs.entries()) {
    const r = run(['--render', 'meta-batch-slot-' + (index + 1), handoff]);
    expect(r.code, 'slot ' + (index + 1) + ' render exit: ' + r.stderr).toBe(0);
    expect(r.stdout.includes('## Unit brief: ' + units[index].unit_id), 'unit brief missing').toBe(true);
    expect(r.stdout.includes('## Subroutine: build/variant-builder'), 'variant-builder subroutine missing').toBe(true);
    expect(r.stdout.includes(markers[index]), 'own marker missing').toBe(true);
    for (const [otherIndex, marker] of markers.entries()) {
      if (otherIndex !== index) {
        expect(!r.stdout.includes(marker), 'sibling marker ' + marker + ' leaked').toBe(true);
      }
    }
  }
});

test('finalize stage renders finalize/variant-assembler', () => {
  const r = run(['design-create-mockup', finalizeHandoff, 'variant-finalize']);
  expect(r.code, 'finalize render exit: ' + r.stderr).toBe(0);
  expect(r.stdout.includes('## Subroutine: finalize/variant-assembler'), 'assembler subroutine missing').toBe(true);
});

test('rendered-variants stage renders the route that exists today', () => {
  const r = run(['test-audit-design-impeccable', reviewHandoff, 'rendered-variants']);
  expect(r.code, 'review render exit: ' + r.stderr).toBe(0);
  expect(r.stdout.includes('## Subroutine: phases/rendered-variant-review'), 'rendered-variants subroutine missing').toBe(true);
});
