/**
 * composer-photo-reads test (composer-picks-photos criterion 2)
 *
 * The composer picks images from the client photo pool, so every
 * design-compose-batch unit carries the photo map path, the photo notes path
 * when that file exists, and both inside `source_paths` — create units from
 * the page planner's manifest contract, `missing_slots` repair units from the
 * slot audit's derivation — and `design-compose-batch` batch.reads declares
 * them where `assignment_manifest_path` used to sit.
 *
 * - P2 pins the written contract: page-planner.md's manifest template +
 *   legend + checklist, design-compose-batch's frontmatter reads lists, and
 *   composition-slot-audit.md's mapped-finding fields name photo_map_path /
 *   photo_notes_path / source_paths, with no assignment_manifest_path repair
 *   copy left.
 * - P3 runs the real batch-lane create and repair in a scratch repo: emitted
 *   work.items carry the photo keys, and the real check-batch-reads passes on
 *   them and refuses a unit missing a declared photo key.
 * - P4 opens the declared-output window on the emitted handoff and runs the
 *   real pretool-read hook as a subagent: reads of the map and notes pass,
 *   an undeclared business read is still refused.
 *
 * Pure replay-free: writes only under a scratch repo in os.tmpdir.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { createScratchRepo } from './harness/scratch-repo';
import { runCliHook } from './harness/run-hook';
import { normalizeRepoRelative, resetWorkspaceCache } from '../infrastructure/paths';
import {
  buildDeclaredOutputAuthority,
  closeDeclaredOutputWindow,
  openDeclaredOutputWindow,
} from '../infrastructure/hook-state-tracking';
import {
  resetRepoRootCache,
  setRepoRootOverride,
} from '../../skills/_shared/libraries/repo-paths/index';
import { gateRunDir, type GateHandoffLike } from '../../skills/_shared/scripts/gate-repairs';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');
const checkBatchReads = path.join(scriptsDir, 'check-batch-reads.ts');
const gateRepairs = path.join(scriptsDir, 'gate-repairs.ts');

const PHOTO_MAP = '/.spec/shared/business/media/web/photo-map.json';
const PHOTO_NOTES = '/.spec/shared/business/media/photos/README.md';

const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

// ---------------------------------------------------------------------------
// P2: the written contract names the photo inputs
// ---------------------------------------------------------------------------

describe('P2: planner, batch reads and audit contracts name the photo inputs', () => {
  const planner = '.claude/skills/design-create-compositions/subroutines/prep/page-planner.md';
  const audit = '.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md';
  const worker = '.claude/skills/design-compose-batch/SKILL.md';

  test('page-planner.md writes the photo keys on every unit', () => {
    const text = read(planner);
    for (const key of ['photo_map_path', 'photo_notes_path', 'source_paths']) {
      expect(text.includes(key), planner + ' names ' + key).toBe(true);
    }
    expect(text).toContain('.spec/shared/business/media/web/photo-map.json');
    expect(text).toContain('media/photos/README.md');
    // The create-time unit fields replace the manifest handoff: the planner
    // no longer pins an assignment_manifest_path field on units.
    expect(text).not.toContain('assignment_manifest_path');
  });

  test('design-compose-batch reads lists declare photo paths and source_paths', () => {
    const src = read(worker);
    const m = /^---\n([\s\S]*?)\n---/.exec(src);
    expect(m, worker + ' frontmatter').not.toBeNull();
    const fm = yaml.load(m![1]!) as {
      batch: { reads: Record<string, string[]> };
    };
    for (const mode of ['create', 'repair'] as const) {
      const keys = fm.batch.reads[mode];
      expect(Array.isArray(keys), mode + ' reads list').toBe(true);
      for (const key of ['photo_map_path', 'photo_notes_path', 'source_paths']) {
        expect(keys, mode + ' declares ' + key).toContain(key);
      }
      expect(keys, mode + ' drops assignment_manifest_path').not.toContain('assignment_manifest_path');
    }
  });

  test('composition-slot-audit.md attaches photo paths to missing_slots findings', () => {
    const text = read(audit);
    for (const key of ['photo_map_path', 'photo_notes_path', 'source_paths']) {
      expect(text.includes(key), audit + ' names ' + key).toBe(true);
    }
    // The repair derivation no longer attaches the assignment manifest —
    // bound between '## Unit Derivation' and the next section, since the
    // audit's own assign step legitimately names the manifest later.
    const start = text.indexOf('## Unit Derivation');
    const end = text.indexOf('## ', start + 10);
    const derivation = text.slice(start, end);
    expect(derivation).not.toContain('assignment_manifest_path');
  });
});

// ---------------------------------------------------------------------------
// P3 + P4: real batch-lane create/repair, check-batch-reads, read guard
// ---------------------------------------------------------------------------

const scratch = createScratchRepo('composer-photo-reads-');
const fixtureRoot = path.join(scratch.root, '.temp/composer-photo-reads');
const compositionOut = 'out/compositions';

afterAll(() => {
  resetWorkspaceCache();
  scratch.cleanup();
});

interface RunResult { code: number; stdout: string; stderr: string }
const run = (cmd: string[]): RunResult => {
  const proc = Bun.spawnSync(cmd, {
    cwd: scratch.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root, TAMDOMA_TEST_SPEC_ROOT: path.join(scratch.root, '.spec') },
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};
const writeFixture = (rel: string, content: string): string => {
  const file = path.join(scratch.root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
};
const rel = (p: string): string => path.relative(scratch.root, p);
const rootRef = (relPath: string): string => '/' + path.relative(scratch.root, path.join(scratch.root, relPath));

// Stub pool + composition read files the new reads keys point at.
writeFixture('.spec/shared/business/media/web/photo-map.json', '{"revision":"r1","entries":[],"excluded":[]}\n');
writeFixture('.spec/shared/business/media/photos/README.md', '# photo notes\n');
for (const stub of ['in/component-map.json', 'in/tokens.yaml', 'in/wireframe.md', 'in/evidence.html', 'in/home.md']) {
  writeFixture(stub, '# stub\n');
}
// The repair units' `path` (existing composition) must resolve under
// output_dir — reads.repair existence-checks it.
writeFixture('out/compositions/custom/home.json', '{"$schema":"composition-v1","sections":[]}\n');
writeFixture('out/compositions/custom/landing.json', '{"$schema":"composition-v1","sections":[]}\n');
writeFixture('objective.txt', 'Compose the planned units.\n');
// The planner manifest the repair join resolves at <output_dir>/manifest.yaml
// is deliberately stale (F4): the README landed after prep, so `home` carries
// only the map, and `landing`'s row carries a deleted notes path. The audit
// derives photo keys at audit time and its declaration must survive the join.
writeFixture('out/compositions/manifest.yaml', yaml.dump({
  blueprint: 'fixture',
  units: [
    {
      unit_id: 'home',
      source_paths: [PHOTO_MAP],
    },
    {
      unit_id: 'landing',
      source_paths: [PHOTO_MAP, '/.spec/shared/business/media/photos/NOTES-GONE.md'],
    },
  ],
}));

const createUnit = (unitId: string): Record<string, unknown> => ({
  unit_id: unitId,
  unit_type: 'custom',
  path: 'custom/' + unitId + '.json',
  content_files: [rootRef('in/home.md')],
  members: null,
  component_map_path: rootRef('in/component-map.json'),
  tokens_path: rootRef('in/tokens.yaml'),
  wireframe_path: rootRef('in/wireframe.md'),
  mockup_path: null,
  design_evidence_path: rootRef('in/evidence.html'),
  // assignment_manifest_path is null-compat in the fixture so the lane runs
  // on either reads declaration; the emitted item must carry the photo keys.
  assignment_manifest_path: null,
  photo_map_path: PHOTO_MAP,
  photo_notes_path: PHOTO_NOTES,
  source_paths: [PHOTO_MAP, PHOTO_NOTES],
  status: 'pending',
});

writeFixture('create/manifest.yaml',
  yaml.dump({
    blueprint: 'fixture',
    skill: 'design-create-compositions',
    output_dir: compositionOut,
    units: [createUnit('home')],
  }));
writeFixture('create/assignments.yaml', 'batches:\n- batch_id: 1\n  unit_ids: [home]\n');
writeFixture('parent.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'design-create-compositions',
  blueprint: 'fixture', phase: 'composition-maps',
  inputs: {}, outputs: { log_path: '/.temp/parent.md' },
}, null, 2) + '\n');

interface WorkItem { unit_id?: string; repair?: { kind?: string }; [k: string]: unknown }
interface BatchHandoff { work?: { items?: WorkItem[] } }

const emittedItems = (dir: string): WorkItem[] =>
  fs.readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      const h = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as BatchHandoff;
      return h.work?.items ?? [];
    });

const checkReads = (items: readonly WorkItem[]): RunResult => {
  const itemsFile = path.join(scratch.root, '.temp', 'items-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.json');
  fs.mkdirSync(path.dirname(itemsFile), { recursive: true });
  fs.writeFileSync(itemsFile, JSON.stringify(items));
  return run(['bun', checkBatchReads, 'design-compose-batch', rel(itemsFile)]);
};

// ---------------------------------------------------------------------------
// P3: the real lanes carry and enforce the declared photo reads
// ---------------------------------------------------------------------------

describe('P3: batch lanes emit the photo keys and check-batch-reads enforces them', () => {
  const handoffDir = path.join(scratch.root, 'handoffs-create');

  const created: RunResult = run([
    'bun', batchLane, 'create',
    'create/manifest.yaml', 'create/assignments.yaml', 'handoffs-create',
    'cpr', '1', 'objective.txt', '.spec/testing/logs/design-compose-batch', 'parent.json', 'design-compose-batch',
  ]);

  test('batch-lane create emits work.items carrying the photo keys', () => {
    expect(created.code, 'create exited ' + created.code + ': ' + created.stderr + created.stdout).toBe(0);
    const items = emittedItems(handoffDir);
    expect(items.length).toBe(1);
    const item = items[0]!;
    expect(item.photo_map_path).toBe(PHOTO_MAP);
    expect(item.photo_notes_path).toBe(PHOTO_NOTES);
    expect(item.source_paths).toEqual([PHOTO_MAP, PHOTO_NOTES]);
  });

  test('check-batch-reads passes on emitted items and refuses a missing photo key', () => {
    const items = emittedItems(handoffDir);
    expect(items.length, 'create must emit items: ' + created.stderr + created.stdout).toBeGreaterThan(0);
    expect(checkReads(items).code).toBe(0);
    const dropped = items.map((item) => ({ ...item, photo_map_path: undefined }));
    const refused = checkReads(dropped);
    expect(refused.code).toBe(1);
    expect(refused.stderr + refused.stdout).toContain('photo_map_path');
  });

  test('a unit without photo inputs can open its declared read window', () => {
    const manifest = 'create/no-photos.yaml';
    const handoffs = 'handoffs-no-photos';
    writeFixture(manifest, yaml.dump({
      blueprint: 'fixture',
      skill: 'design-create-compositions',
      output_dir: compositionOut,
      units: [{
        ...createUnit('home'),
        photo_map_path: null,
        photo_notes_path: null,
        source_paths: [],
      }],
    }));
    const result = run([
      'bun', batchLane, 'create', manifest, 'create/assignments.yaml', handoffs,
      'cpr', '1', 'objective.txt', '.spec/testing/logs/design-compose-batch', 'parent.json', 'design-compose-batch',
    ]);
    expect(result.code, result.stderr + result.stdout).toBe(0);

    const dir = path.join(scratch.root, handoffs);
    const files = fs.readdirSync(dir).filter((file) => file.endsWith('.json'));
    expect(files).toHaveLength(1);
    const file = path.join(dir, files[0]!);
    const handoff = JSON.parse(fs.readFileSync(file, 'utf8')) as Parameters<typeof buildDeclaredOutputAuthority>[1];
    expect(buildDeclaredOutputAuthority(rel(file), handoff).read_business_paths).toEqual([]);
  });

  test('a missing_slots repair unit carries the photo keys through batch-lane repair', () => {
    const gateId = 'gate-cpr-1';
    writeFixture('.temp/composer-photo-reads/gate/gate.log.md',
      '---\nskill: test-audit-design-impeccable\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n\nVALIDATION_FAIL: anti-ai-design-smell\n\n- findings.json\n- repairs.json\n');
    const handoffFile = writeFixture('gate/gate-handoff.json', JSON.stringify({
      id: gateId,
      outputs: { log_path: '/.temp/composer-photo-reads/gate/gate.log.md' },
    }));
    resetRepoRootCache();
    setRepoRootOverride(scratch.root);
    let runDir: string;
    try {
      runDir = gateRunDir(JSON.parse(fs.readFileSync(handoffFile, 'utf8')) as GateHandoffLike);
    } finally {
      resetRepoRootCache();
    }
    fs.mkdirSync(runDir, { recursive: true });
    const findingsFile = path.join(runDir, 'findings.json');
    fs.writeFileSync(findingsFile, JSON.stringify({
      gate_handoff_id: gateId,
      blueprint: 'fixture',
      route: 'composition-maps-impeccable-audit',
      output_dir: '/' + path.relative(scratch.root, path.join(scratch.root, compositionOut)),
      units_per_batch: 1,
      verdict: 'fail',
      findings: [{
        unit_id: 'home',
        kind: 'missing_slots',
        path: 'custom/home.json',
        spec_path: rootRef('in/wireframe.md'),
        items: ['page home section hero slot image: missing'],
        content_files: [rootRef('in/home.md')],
        component_map_path: rootRef('in/component-map.json'),
        tokens_path: rootRef('in/tokens.yaml'),
        wireframe_path: rootRef('in/wireframe.md'),
        photo_map_path: PHOTO_MAP,
        photo_notes_path: PHOTO_NOTES,
        source_paths: [PHOTO_MAP, PHOTO_NOTES],
      }, {
        unit_id: 'landing',
        kind: 'missing_slots',
        path: 'custom/landing.json',
        spec_path: rootRef('in/wireframe.md'),
        items: ['page landing section hero slot image: missing'],
        content_files: [rootRef('in/home.md')],
        component_map_path: rootRef('in/component-map.json'),
        tokens_path: rootRef('in/tokens.yaml'),
        wireframe_path: rootRef('in/wireframe.md'),
        photo_map_path: null,
        photo_notes_path: null,
        source_paths: [],
      }],
    }, null, 2) + '\n');
    const emit = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(path.join(runDir, 'repairs.json'))]);
    expect(emit.code, 'emit exited ' + emit.code + ': ' + emit.stderr).toBe(0);

    const repairDir = 'handoffs-repair';
    const repaired = run([
      'bun', batchLane, 'repair',
      rel(path.join(runDir, 'repairs.json')), repairDir, 'cpr', '1',
      'objective.txt', '.spec/testing/logs/design-compose-batch', 'parent.json', 'design-compose-batch',
      rel(handoffFile),
    ]);
    expect(repaired.code, 'repair exited ' + repaired.code + ': ' + repaired.stderr + repaired.stdout).toBe(0);
    const items = emittedItems(path.join(scratch.root, repairDir));
    expect(items.length).toBe(2);
    const item = items.find((i) => i.unit_id === 'home')!;
    const landingItem = items.find((i) => i.unit_id === 'landing')!;
    expect(item.repair?.kind).toBe('missing_slots');
    expect(item.photo_map_path).toBe(PHOTO_MAP);
    expect(item.photo_notes_path).toBe(PHOTO_NOTES);
    // The audit-derived list survives the planner-manifest join: prep declared
    // only the map, the README landed after prep and the audit declares both.
    expect(item.source_paths).toEqual([PHOTO_MAP, PHOTO_NOTES]);
    // An explicit empty audit list owns the declaration too: the planner's
    // stale notes path does not resurrect.
    expect(landingItem.source_paths).toEqual([]);
    expect(checkReads(items).code).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// P4: the business-read guard admits the declared photo reads
// ---------------------------------------------------------------------------

describe('P4: the declared photo paths pass the business-read guard', () => {
  test('a subagent reads the map and notes and is refused an undeclared business path', () => {
    const createdHandoffs = emittedItems(path.join(scratch.root, 'handoffs-create'));
    expect(createdHandoffs.length, 'create emitted items').toBeGreaterThan(0);
    const handoffFile = fs.readdirSync(path.join(scratch.root, 'handoffs-create'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => path.join(scratch.root, 'handoffs-create', f))[0]!;
    const handoff = JSON.parse(fs.readFileSync(handoffFile, 'utf8')) as Parameters<typeof buildDeclaredOutputAuthority>[1];
    const handoffRel = '/' + path.relative(scratch.root, handoffFile);
    const priorSpec = process.env.TAMDOMA_TEST_SPEC_ROOT;
    const priorCwd = process.cwd();
    process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(scratch.root, '.spec');
    process.chdir(scratch.root);
    resetRepoRootCache();
    const env = { CLAUDE_PROJECT_DIR: scratch.root, TAMDOMA_TEST_SPEC_ROOT: path.join(scratch.root, '.spec') };
    try {
      openDeclaredOutputWindow(normalizeRepoRelative(handoffRel), buildDeclaredOutputAuthority(handoffRel, handoff));
      try {
        for (const declared of [PHOTO_MAP, PHOTO_NOTES]) {
          const allowed = runCliHook('pretool/pretool-read.ts',
            { tool_name: 'Read', tool_input: { file_path: declared.slice(1) }, cwd: scratch.root, agent_id: 'composer-photo-reads-agent' },
            { cwd: scratch.root, env });
          expect(allowed.exitCode, declared + ' read stderr=' + allowed.stderr.slice(0, 400)).toBe(0);
        }
        const refused = runCliHook('pretool/pretool-read.ts',
          { tool_name: 'Read', tool_input: { file_path: '.spec/shared/business/brand/logo.svg' }, cwd: scratch.root, agent_id: 'composer-photo-reads-agent' },
          { cwd: scratch.root, env });
        expect(refused.exitCode).toBe(2);
        expect(refused.stdout + '\n' + refused.stderr).toContain('business-read-undeclared');
      } finally {
        closeDeclaredOutputWindow(normalizeRepoRelative(handoffRel));
      }
      // The repair handoff's window alone admits the README the audit declared
      // after prep, carried through the manifest join on source_paths.
      const repairFile = fs.readdirSync(path.join(scratch.root, 'handoffs-repair'))
        .filter((f) => f.endsWith('.json'))
        .map((f) => path.join(scratch.root, 'handoffs-repair', f))
        .find((f) => (JSON.parse(fs.readFileSync(f, 'utf8')) as BatchHandoff).work?.items?.[0]?.unit_id === 'home')!;
      const repairHandoff = JSON.parse(fs.readFileSync(repairFile, 'utf8')) as Parameters<typeof buildDeclaredOutputAuthority>[1];
      const repairRel = '/' + path.relative(scratch.root, repairFile);
      openDeclaredOutputWindow(normalizeRepoRelative(repairRel), buildDeclaredOutputAuthority(repairRel, repairHandoff));
      try {
        const notes = runCliHook('pretool/pretool-read.ts',
          { tool_name: 'Read', tool_input: { file_path: PHOTO_NOTES.slice(1) }, cwd: scratch.root, agent_id: 'composer-photo-reads-agent' },
          { cwd: scratch.root, env });
        expect(notes.exitCode, 'repair-unit notes read stderr=' + notes.stderr.slice(0, 400)).toBe(0);
      } finally {
        closeDeclaredOutputWindow(normalizeRepoRelative(repairRel));
      }
    } finally {
      resetRepoRootCache();
      process.chdir(priorCwd);
      if (priorSpec === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      else process.env.TAMDOMA_TEST_SPEC_ROOT = priorSpec;
    }
  });
});
