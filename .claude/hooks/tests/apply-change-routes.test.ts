/**
 * apply-change-routes.test.ts
 *
 * Owner file for the apply-change route contract (plan U4/D6):
 * - apply-change handoffs for design-create-compositions, write-content, and
 *   dev-build-astro resolve targeted/apply-change and validate with only the
 *   route's own required inputs (done-criterion 1)
 * - the retired 'targeted' route key is refused by schema and injector
 *   (done-criterion 1)
 * - each retired-bundle repair kind resolves through its batch skill
 *   (done-criterion 2), and a repair unit missing a required read is refused
 * - recorded live-run artifacts replay: recorded handoff validates and the
 *   recorded diff touches only the named target (done-criterion 6)
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { rootSpecDir } from '../infrastructure/paths';
import type { InputManifest } from '../types/contracts';
import {
  createHandoffValidationContext,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';
import { loadSubroutineInputs, resolveRouteEntries, resolveSubroutinePath } from '../infrastructure/subroutine-registry';
import { getSkillRegistry } from '../infrastructure/skill-registry';
import { writeActiveWorkspaceState } from './harness/state-fixtures';
import { createScratchRepo } from './harness/scratch-repo';
import { resetRepoRootCache, setRepoRootOverride, TEST_SPEC_ROOT_ENV } from '../../skills/_shared/libraries/repo-paths';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const fixtureRoot = path.join(repoRoot, '.claude/hooks/tests/fixtures/apply-change-routes');
const recordingsRoot = path.join(fixtureRoot, 'recordings');
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-change-routes-'));

afterAll(() => fs.rmSync(tmpRoot, { recursive: true, force: true }));

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    cwd: repoRoot,
    env: { ...process.env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    code: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

function writeHandoff(body: Record<string, unknown>): string {
  const file = path.join(tmpRoot, `handoff-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', inputs: {}, outputs: {}, ...body }));
  return file;
}

// dev-build-astro apply-change declares output_path as path_class
// workspace-artifact-root, which validates against the workspace named in the
// active state file. Seed one into the sandboxed spec root.
writeActiveWorkspaceState(path.join(rootSpecDir(), 'orchestrator', 'state.md'), 'apply-change-test');

const requiredKeys = (manifest: InputManifest | null): string[] =>
  (manifest?.required ?? []).map((entry) => entry.key).sort();

interface ApplyChangeCase {
  skill: string;
  inputs: Record<string, unknown>;
  required: string[];
}

const applyChangeCases: ApplyChangeCase[] = [
  {
    skill: 'design-create-compositions',
    inputs: { composition_maps_path: '/.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps' },
    required: ['composition_maps_path'],
  },
  {
    skill: 'write-content',
    inputs: { content_path: '/.claude/hooks/tests/fixtures/apply-change-routes/writing/pages/drain-cleaning.md' },
    required: ['content_path'],
  },
  {
    skill: 'dev-build-astro',
    inputs: { output_path: 'apply-change-test', project_name: 'apply-change-test' },
    required: ['output_path', 'project_name'],
  },
  {
    skill: 'write-draft-landing-copy',
    inputs: { landing_copy_path: '/.claude/hooks/tests/fixtures/apply-change-routes/writing/landing/landing-page.md' },
    required: ['landing_copy_path'],
  },
];

function applyChangeHandoff(c: ApplyChangeCase, route: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `apply-change-${c.skill}`,
    skill: c.skill,
    mode: 'direct',
    route,
    objective: 'Change the variant prop of the order-2 section in custom/homepage.json from base to alt',
    inputs: c.inputs,
    outputs: {
      log_path: '/.temp/apply-change-routes/log.md',
      deliverable_dir: '/.temp/apply-change-routes/deliverables/',
    },
    verified_inputs: Object.keys(c.inputs),
  };
}

for (const c of applyChangeCases) {
  test(`apply-change route resolves targeted/apply-change and handoff validates: ${c.skill}`, () => {
    const resolved = resolveRouteEntries(c.skill, null, 'apply-change');
    expect(resolved.entries, `route entries for ${c.skill}`).toEqual(['targeted/apply-change']);
    const manifest = loadSubroutineInputs(c.skill, resolved.entries[0]);
    expect(requiredKeys(manifest), `required keys for ${c.skill}`).toEqual([...c.required].sort());
    const result = validateHandoffSchema(applyChangeHandoff(c, 'apply-change'), c.skill, createHandoffValidationContext());
    expect(result.valid, `handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  });

  test(`retired targeted route refused by schema and injector: ${c.skill}`, () => {
    const result = validateHandoffSchema(applyChangeHandoff(c, 'targeted'), c.skill, createHandoffValidationContext());
    expect(result.valid, 'targeted route should be rejected').toBe(false);
    expect(
      result.errors.some((error) => error.includes('phase-route-unknown') && error.includes('targeted')),
      `expected phase-route-unknown naming targeted: ${JSON.stringify(result.errors)}`
    ).toBe(true);
    const r = run([c.skill, writeHandoff(applyChangeHandoff(c, 'targeted')), 'targeted']);
    expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
    expect(r.stderr.includes('targeted'), `stderr should name the route: ${r.stderr}`).toBeTruthy();
  });
}

// A selected subroutine file naming the shared skeleton gets that skeleton as
// its own context section, once, after the wrapper section. Cases come from
// every skill's route map, keyed on the selected file's text.
const SHARED_SKELETON_PATH = '_shared/subroutines/targeted/apply-change.md';
const SHARED_SKELETON_TITLE = '## Shared subroutine: targeted/apply-change';
const WRAPPER_TITLE = '## Subroutine: targeted/apply-change';
const LOG_STEP = 'Step 6: Write the Standard Log';

interface WrapperRoute { skill: string; route: string; entry: string }

const wrapperRoutes: WrapperRoute[] = getSkillRegistry().skills.flatMap((skill) =>
  Object.entries(skill.routes ?? {}).flatMap(([route, entries]) =>
    entries
      .filter((entry) => {
        const file = resolveSubroutinePath(skill.name, entry);
        return fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(SHARED_SKELETON_PATH);
      })
      .map((entry) => ({ skill: skill.name, route, entry }))
  )
);

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

function renderRoute(skill: string, route: string): { full: RunResult; page1: RunResult } {
  const handoff = writeHandoff({
    id: `shared-skeleton-${skill}`,
    skill,
    route,
    objective: 'Change one heading',
    outputs: { log_path: '/.temp/apply-change-routes/log.md' },
  });
  return { full: run([skill, handoff]), page1: run([skill, handoff, '--page', '1']) };
}

test('route maps select at least one wrapper of the shared apply-change skeleton', () => {
  expect(wrapperRoutes.some((r) => r.skill === 'write-content'), JSON.stringify(wrapperRoutes)).toBe(true);
});

for (const r of wrapperRoutes) {
  test(`wrapper route renders the shared skeleton once under its own title: ${r.skill} ${r.route}`, () => {
    const { full, page1 } = renderRoute(r.skill, r.route);
    expect(full.code, full.stderr).toBe(0);
    expect(page1.code, page1.stderr).toBe(0);
    expect(countOf(full.stdout, LOG_STEP), 'log step count').toBe(1);
    expect(countOf(full.stdout, `${SHARED_SKELETON_TITLE}\n`), 'shared section title count').toBe(1);
    const wrapperAt = full.stdout.indexOf(`${WRAPPER_TITLE}\n`);
    const titleAt = full.stdout.indexOf(`${SHARED_SKELETON_TITLE}\n`);
    const stepAt = full.stdout.indexOf(LOG_STEP);
    expect(wrapperAt, 'wrapper section present').toBeGreaterThanOrEqual(0);
    expect(titleAt > wrapperAt, 'shared section follows the wrapper section').toBe(true);
    expect(stepAt > titleAt, 'log step sits under the shared section title').toBe(true);
  });
}

test('arch-research-keywords targeted route renders no shared skeleton section', () => {
  const { full } = renderRoute('arch-research-keywords', 'targeted');
  expect(full.code, full.stderr).toBe(0);
  expect(full.stdout.includes(`${WRAPPER_TITLE}\n`), 'own apply-change section present').toBe(true);
  expect(full.stdout.includes(SHARED_SKELETON_TITLE), 'shared section absent').toBe(false);
  expect(full.stdout.includes(LOG_STEP), 'shared log step absent').toBe(false);
});

interface RepairCase {
  batch: string;
  kind: string;
  subroutine: string;
  item: Record<string, unknown>;
}

const compositionMaps = '/.claude/hooks/tests/fixtures/apply-change-routes/compositions/composition-maps';
const drainPage = '/.claude/hooks/tests/fixtures/apply-change-routes/writing/pages/drain-cleaning.md';
const compositionMap = `${compositionMaps}/custom/homepage.json`;

const repairCases: RepairCase[] = [
  {
    batch: 'design-compose-batch',
    kind: 'missing_slots',
    subroutine: 'targeted/missing-slots',
    item: {
      unit_id: 'r1',
      path: compositionMap,
      spec_path: compositionMap,
      content_files: [drainPage],
      component_map_path: compositionMap,
      tokens_path: compositionMap,
      wireframe_path: compositionMap,
      mockup_path: compositionMap,
      photo_map_path: compositionMap,
      photo_notes_path: compositionMap,
      source_paths: [compositionMap],
      output_path: '/.temp/apply-change-routes/out/',
      repair: { kind: 'missing_slots', items: ['x'] },
    },
  },
  {
    batch: 'dev-extract-batch',
    kind: 'missing_fields',
    subroutine: 'targeted/missing-fields',
    item: {
      unit_id: 'r1',
      path: drainPage,
      spec_path: drainPage,
      context_paths: [compositionMap],
      output_path: '/.temp/apply-change-routes/out/',
      repair: { kind: 'missing_fields', items: ['x'] },
    },
  },
  {
    batch: 'dev-assemble-batch',
    kind: 'failing_checks',
    subroutine: 'targeted/failing-checks',
    item: {
      unit_id: 'r1',
      path: compositionMap,
      spec_path: compositionMap,
      output_path: '/.temp/apply-change-routes/out/',
      repair: { kind: 'failing_checks', items: ['x'] },
    },
  },
  {
    batch: 'write-batch',
    kind: 'missing_sections',
    subroutine: 'targeted/missing-sections',
    item: {
      unit_id: 'r1',
      path: drainPage,
      spec_path: drainPage,
      source_paths: [],
      output_path: '/.temp/apply-change-routes/out/',
      repair: { kind: 'missing_sections', items: ['x'] },
    },
  },
  {
    batch: 'write-batch',
    kind: 'violations',
    subroutine: 'targeted/violations',
    item: {
      unit_id: 'r1',
      path: drainPage,
      spec_path: drainPage,
      source_paths: [],
      output_path: '/.temp/apply-change-routes/out/',
      repair: { kind: 'violations', items: ['x'] },
    },
  },
];

function batchHandoff(c: RepairCase): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `repair-${c.batch}-${c.kind}`,
    skill: c.batch,
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: '/.temp/apply-change-routes/log.md',
      deliverable_dir: '/.temp/apply-change-routes/deliverables/',
    },
    work: { items: [c.item] },
  };
}

for (const c of repairCases) {
  test(`repair kind resolves subroutine and handoff validates: ${c.batch} ${c.kind}`, () => {
    const handoff = batchHandoff(c);
    const r = run([c.batch, writeHandoff(handoff)]);
    expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
    expect(
      r.stdout.includes(`## Subroutine: ${c.subroutine}`),
      `missing repair subroutine ${c.subroutine}`
    ).toBeTruthy();
    const result = validateHandoffSchema(handoff, c.batch, createHandoffValidationContext());
    expect(result.valid, `batch handoff should validate: ${JSON.stringify(result.errors)}`).toBe(true);
  });
}

test('repair unit missing spec_path refused naming batch-missing-read', () => {
  const writeCase = repairCases.find((c) => c.batch === 'write-batch' && c.kind === 'missing_sections') as RepairCase;
  const item = { ...writeCase.item } as Record<string, unknown>;
  delete item.spec_path;
  const handoff = { ...batchHandoff(writeCase), work: { items: [item] } };
  const r = run(['write-batch', writeHandoff(handoff)]);
  expect(r.code !== 0, `expected non-zero exit, got ${r.code}`).toBeTruthy();
  expect(r.stderr.includes('batch-missing-read'), `stderr should name the code: ${r.stderr}`).toBeTruthy();
  expect(r.stderr.includes('spec_path'), `stderr should name the key: ${r.stderr}`).toBeTruthy();
});

for (const caseName of ['compositions', 'write-content', 'write-content-no-change']) {
  test(`recorded worker log is retained: ${caseName}`, () => {
    const log: string = fs.readFileSync(path.join(recordingsRoot, caseName, 'worker.log.md'), 'utf8');
    expect(log.trim().length).toBeGreaterThan(0);
  });
}

test('recorded apply-change runs replay: handoff validates and diff touches only the target', async () => {
  if (!fs.existsSync(recordingsRoot)) {
    throw new Error(`recordings absent: ${recordingsRoot} — proof recordings are a required artifact`);
  }
  const cases = fs.readdirSync(recordingsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  expect(cases).toEqual(['compositions', 'write-content', 'write-content-no-change']);
  const { assertDiffTouchesOnlyTarget } = await import('../../workflow/scripts/lib/apply-change-diff') as {
    assertDiffTouchesOnlyTarget: (
      caseName: 'compositions' | 'write-content',
      changed: Record<string, { before: string; after: string }>
    ) => void;
  };
  // Recorded handoffs name consumer-relative .temp/apply-change-proof paths
  // verbatim; the validator resolves them against repoRoot(), so mount the
  // committed fixtures inside a scratch repo and pin it as the project dir
  // while validating. Nothing lands under this checkout's .temp.
  const proofScratch = createScratchRepo('apply-change-proof-');
  for (const dir of ['compositions', 'writing']) {
    fs.cpSync(path.join(fixtureRoot, dir), path.join(proofScratch.root, '.temp', 'apply-change-proof', dir), { recursive: true });
  }
  const savedSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
  process.env[TEST_SPEC_ROOT_ENV] = path.join(proofScratch.root, '.spec');
  writeActiveWorkspaceState(path.join(proofScratch.root, '.spec', 'orchestrator', 'state.md'), 'apply-change-test');
  resetRepoRootCache();
  setRepoRootOverride(proofScratch.root);
  try {
  for (const caseName of cases) {
    const dir = path.join(recordingsRoot, caseName);
    const handoff = JSON.parse(fs.readFileSync(path.join(dir, 'handoff.json'), 'utf8')) as Record<string, unknown>;
    const changedFiles = JSON.parse(fs.readFileSync(path.join(dir, 'changed-files.json'), 'utf8')) as Record<string, { before: string; after: string }>;
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')) as {
      model?: unknown; child_models?: unknown; argv?: unknown; captured_at?: unknown;
    };
    const result = validateHandoffSchema(handoff, typeof handoff.skill === 'string' ? handoff.skill : undefined, createHandoffValidationContext());
    expect(result.valid, `recorded handoff ${caseName} should validate: ${JSON.stringify(result.errors)}`).toBe(true);
    assertDiffTouchesOnlyTarget(caseName as 'compositions' | 'write-content', changedFiles);
    expect(typeof meta.model === 'string' && (meta.model as string).trim() !== '', `${caseName} meta.model`).toBe(true);
    expect(Array.isArray(meta.argv) && meta.argv.length > 0, `${caseName} meta.argv`).toBe(true);
    expect(typeof meta.captured_at === 'string' && (meta.captured_at as string).trim() !== '', `${caseName} meta.captured_at`).toBe(true);
    // The model claim is the child worker's, not the parent argv's: the
    // archived child transcript must carry assistant entries and every one
    // must report the pinned model.
    const childTranscript = fs.readFileSync(path.join(dir, 'child-transcript.jsonl'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '')
      .map((line) => JSON.parse(line) as { type?: string; message?: { model?: string } });
    const assistantModels = childTranscript
      .filter((entry) => entry.type === 'assistant')
      .map((entry) => entry.message?.model)
      .filter((model): model is string => typeof model === 'string');
    expect(assistantModels.length > 0, `${caseName} child transcript has no assistant models`).toBeTruthy();
    for (const model of assistantModels) {
      expect(model, `${caseName} child ran on ${model}, expected ${String(meta.model)}`).toBe(meta.model as string);
    }
    expect(
      Array.isArray(meta.child_models) && meta.child_models.every((model) => model === meta.model),
      `${caseName} meta.child_models must all equal meta.model`
    ).toBe(true);
  }
  } finally {
    if (savedSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
    else process.env[TEST_SPEC_ROOT_ENV] = savedSpecRoot;
    proofScratch.cleanup();
    resetRepoRootCache();
  }
});
