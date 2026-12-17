/**
 * gate-repairs-adapter Test
 *
 * Covers the findings-to-envelope adapter (gate-repairs.ts emit) and the
 * repair gate check in batch-lane.ts repair:
 * - one adapter block per recorded findings route: a failing fixture yields
 *   the exact envelope, a passing fixture yields repairs: [], a halt fixture
 *   writes nothing (pre-existing target untouched), and a failed unit whose
 *   output file already exists is still listed
 * - an unmappable finding kind exits 1 naming route, code and unit, no file
 * - repair refusals against the real CLIs: stale envelope vs a newer gate
 *   handoff (old round's own log complete and valid), missing gate log,
 *   halted gate log, missing gate_handoff_id (boundary rejection), a receipt
 *   staged outside its gate run dir, plus the matching empty-repairs
 *   acceptance (exit 0, zero handoffs)
 * - envelope boundary via parseRepairsEnvelope: an extra top-level key is
 *   accepted by repair with raw byte-identical for a failed envelope and
 *   for repairs: [], and non-array repairs, missing gate_handoff_id and a
 *   kind-less entry are rejected naming the field, including one
 *   end-to-end repair-CLI rejection
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { parseRepairsEnvelope } from '../../skills/_shared/scripts/repairs-envelope';
import { gateRunDir, gateReceiptDirs, type GateHandoffLike } from '../../skills/_shared/scripts/gate-repairs';
import { resetRepoRootCache, setRepoRootOverride } from '../../skills/_shared/libraries/repo-paths/index';
import { createScratchRepo } from './harness/scratch-repo';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const gateRepairs = path.join(scriptsDir, 'gate-repairs.ts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');

const scratch = createScratchRepo('gate-repairs-adapter-');
const fixtureRoot = path.join(scratch.root, '.temp/gate-repairs-adapter-test');
const OBJECTIVE = 'Repair the failed units.\n';
const SKILL = 'write-batch';

// run-dir's criterion-1 route-table case needs a blueprint that declares
// development-render-verify without repairs_with (the _template shape).
// An isolated repo root keeps the fixture out of the checkout entirely:
// its .claude/workspaces/global carries only this blueprint's manifest and
// file, so run-dir resolves test-vfb-gate with CLAUDE_PROJECT_DIR bound to
// the temp root instead of the symlinked source tree.
const vfbRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-repairs-vfb-'));
const VFB_BP_DIR = path.join(vfbRoot, '.claude', 'workspaces', 'global');
fs.mkdirSync(path.join(VFB_BP_DIR, 'blueprints'), { recursive: true });
fs.writeFileSync(path.join(VFB_BP_DIR, 'manifest.yaml'),
  'name: global\nscope: global\ndefault_artifact_root: null\ndefault_planning_root: .spec/workspaces/global/\n');
fs.writeFileSync(path.join(VFB_BP_DIR, 'blueprints', 'test-vfb-gate.md'), '---\n' + [
  'blueprint: test-vfb-gate',
  'workspace_package: global',
  'workspace_scope: global',
  'artifact_root: testing/',
  'planning_root: /testing/plans/',
  'phases:',
  '  - name: development-render-verify',
  '    skill: test-verify',
  '    route: render',
  '  - name: done',
  '    skill: test-verify',
  ''
].join('\n') + '---\n# body\n');
execFileSync('git', ['init', '-q', vfbRoot]);
const PHASE = 'test-phase';
const LOG_DIR = '.spec/testing/logs/write-batch';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: scratch.root, TAMDOMA_TEST_SPEC_ROOT: path.join(scratch.root, '.spec') };
  const proc = Bun.spawnSync(cmd, { cwd: scratch.root, stdout: 'pipe', stderr: 'pipe', env });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

// run-dir resolves the handoff's effective phase against live orchestrator
// state, so every run-dir test walks in blueprint mode on this blueprint.
// The state.phase value is irrelevant to resolution (name-membership only).
const GATE_BP = 'website/local-business-website';
function blueprintState(phase: string, blueprint: string = GATE_BP, root: string = scratch.root): void {
  const dir = path.join(root, '.spec', 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + blueprint + '\nphase: ' + phase + '\ncurrent_phase_index: 0\nphase_entered_at: ' + Date.now() + '\n---\n# state\n');
}

// Blueprint-mode gate handoff shape run-dir resolves: id, mode, blueprint,
// skill, phase plus the declared outputs. skill: test-verify matches the
// blueprint phases' own skill; a phase whose repairs_with named the worker
// skill would still resolve, since phaseAdmitsSkill covers both.
function gateHandoffDoc(id: string, phase: string, outputs: Record<string, unknown>, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'test-verify',
    blueprint: GATE_BP, phase,
    objective: 'verify ' + phase,
    inputs: {}, outputs,
    ...extra,
  };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const rel = (p: string): string => path.relative(scratch.root, p);
const rootRef = (relPath: string): string => '/' + path.relative(scratch.root, path.join(fixtureRoot, relPath));

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('objective.txt', OBJECTIVE);
writeFixture('parent.json', JSON.stringify({
  '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
  blueprint: GATE_BP, phase: PHASE,
  inputs: {}, outputs: { log_path: '/.temp/gate-repairs-adapter-test/parent.md' },
}, null, 2) + '\n');
writeFixture('logs/complete-old.md', '---\nskill: write-batch\nstatus: success\n---\n\n# gate run (old round)\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
writeFixture('logs/complete-new.md', '---\nskill: write-batch\nstatus: success\n---\n\n# gate run (new round)\n\n## Summary\n\nAll units checked.\n\nCoverage: complete\n');
writeFixture('logs/halted.md', '# gate run\n\n## Summary\nHALT: worker aborted\n');
writeFixture('specs/stale1.md', '# spec stale1\n');

let envSeq = 0;
function writeJson(prefix: string, doc: Record<string, unknown>): string {
  envSeq += 1;
  return writeFixture(prefix + '-' + envSeq + '.json', JSON.stringify(doc, null, 2) + '\n');
}

function runEmit(doc: Record<string, unknown>, tag: string): { r: RunResult; outAbs: string } {
  const findingsFile = writeJson('findings-' + tag, doc);
  const outAbs = path.join(fixtureRoot, 'repairs-' + tag + '.json');
  const r = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(outAbs)]);
  return { r, outAbs };
}

function gateHandoff(id: string, logPath: string, phase = 'content-writing-verify'): string {
  return writeJson('gate-handoff', gateHandoffDoc(id, phase, { log_path: logPath }));
}

function runRepair(envFile: string, handoffFile: string, dir: string): RunResult {
  return run(['bun', batchLane, 'repair',
    rel(envFile),
    rel(dir),
    'grapfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    LOG_DIR, rel(path.join(fixtureRoot, 'parent.json')), SKILL,
    rel(handoffFile)]);
}

// Repair reads a receipt only from the directory bound to its gate handoff;
// writeJson would leave it at the fixture root where repair must refuse it.
function boundRepairs(handoffFile: string, doc: Record<string, unknown>): string {
  envSeq += 1;
  const handoff = JSON.parse(fs.readFileSync(handoffFile, 'utf8')) as GateHandoffLike;
  // gateRunDir resolves the handoff's '/.temp/...' refs through repo-paths:
  // pin the scratch root in-process so the receipt lands where the spawned
  // repair (CLAUDE_PROJECT_DIR=scratch.root) will look for it.
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let dir: string;
  try {
    dir = gateRunDir(handoff);
  } finally {
    resetRepoRootCache();
  }
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'repairs-' + envSeq + '.json');
  fs.writeFileSync(file, JSON.stringify(doc, null, 2) + '\n');
  return file;
}

const ROUTES: { route: string; kinds: string[] }[] = [
  { route: 'content-writing-verify', kinds: ['missing_sections', 'violations'] },
  { route: 'development-foundation-verify', kinds: ['missing_fields'] },
  { route: 'development-foundation-data-verify', kinds: ['missing_fields'] },
  { route: 'development-foundation-component-verify', kinds: ['component'] },
  { route: 'development-render-verify', kinds: ['failing_checks', 'rendered_review'] },
  { route: 'mockups-impeccable-audit', kinds: ['functional', 'distinctness'] },
  { route: 'composition-maps-impeccable-audit', kinds: ['missing_slots'] },
];

for (const { route, kinds } of ROUTES) {
  test('adapter: ' + route, () => {
    const dir = 'route-' + route;
    const outputDir = rootRef(dir + '/out');

    // Fail verdict: exact envelope; first unit's output file pre-exists on
    // disk and the unit is still listed.
    const findings = kinds.map((kind, i) => ({
      unit_id: route + '-' + i,
      kind,
      path: 'u' + i + '.md',
      items: [kind + ' item ' + i],
      ...(i === 0 ? { severity: 'high' } : {}),
      // rendered_review entries carry the cause contract fields.
      ...(kind === 'rendered_review'
        ? { cause: 'generic-' + route + '-' + i, judgment: 'colors', routes: ['/u' + i] }
        : {}),
    }));
    writeFixture(dir + '/out/u0.md', '# already on disk\n');
    const failDoc = {
      route,
      verdict: 'fail',
      blueprint: 'bp-' + route,
      output_dir: outputDir,
      units_per_batch: 2,
      gate_handoff_id: 'gate-' + route,
      findings,
    };
    const failRun = runEmit(failDoc, route + '-fail');
    expect(failRun.r.code === 0, 'emit fail exited ' + failRun.r.code + ': ' + failRun.r.stderr).toBe(true);
    expect(failRun.r.stdout === 'WRITTEN ' + failRun.outAbs + ' ' + findings.length + '\n', 'stdout: ' + failRun.r.stdout).toBe(true);
    const envelope = JSON.parse(fs.readFileSync(failRun.outAbs, 'utf8'));
    expect(envelope).toEqual({
      blueprint: 'bp-' + route,
      output_dir: outputDir,
      units_per_batch: 2,
      gate_handoff_id: 'gate-' + route,
      repairs: findings,
    });

    // Pass verdict: findings are dropped, envelope carries repairs: [].
    const passDoc = {
      route,
      verdict: 'pass',
      blueprint: 'bp-' + route,
      output_dir: outputDir,
      units_per_batch: 2,
      gate_handoff_id: 'gate-' + route,
      findings: [{ unit_id: route + '-pass', kind: kinds[0], path: 'clean.md' }],
    };
    const passRun = runEmit(passDoc, route + '-pass');
    expect(passRun.r.code === 0, 'emit pass exited ' + passRun.r.code + ': ' + passRun.r.stderr).toBe(true);
    expect(JSON.parse(fs.readFileSync(passRun.outAbs, 'utf8'))).toEqual({
      blueprint: 'bp-' + route,
      output_dir: outputDir,
      units_per_batch: 2,
      gate_handoff_id: 'gate-' + route,
      repairs: [],
    });

    // Halt verdict: no write; a pre-existing target is untouched.
    const haltRun = runEmit({ route, verdict: 'halt' }, route + '-halt');
    const sentinel = 'SENTINEL ' + route + '\n';
    fs.mkdirSync(path.dirname(haltRun.outAbs), { recursive: true });
    fs.writeFileSync(haltRun.outAbs, sentinel);
    const haltRun2 = runEmit({ route, verdict: 'halt' }, route + '-halt');
    expect(haltRun2.r.code === 0, 'emit halt exited ' + haltRun2.r.code + ': ' + haltRun2.r.stderr).toBe(true);
    expect(haltRun2.r.stdout === 'HALT_NOOP\n', 'halt stdout: ' + haltRun2.r.stdout).toBe(true);
    expect(fs.readFileSync(haltRun.outAbs, 'utf8') === sentinel, 'halt must not touch existing target').toBe(true);
    fs.rmSync(haltRun.outAbs, { force: true });
    const haltFresh = runEmit({ route, verdict: 'halt' }, route + '-halt2');
    expect(haltFresh.r.code === 0 && haltFresh.r.stdout === 'HALT_NOOP\n', 'halt on fresh target: ' + haltFresh.r.stdout).toBe(true);
    expect(fs.existsSync(haltFresh.outAbs), 'halt must not create a file').toBe(false);
  });
}

test('emit routes a producer: operator rendered_review finding to operator_dispositions, never repairs', () => {
  // upstream-findings-to-operator criterion 3: an upstream finding the
  // reviewer redirected (write-batch/design-compose-batch -> operator) keeps
  // kind rendered_review and must never appear in repairs[], whose entries
  // the development-render-verify phase guard cannot dispatch.
  const upstream = {
    unit_id: 'core-pages/pricing.md',
    kind: 'rendered_review',
    path: 'core-pages/pricing.md',
    items: ['shape-fit: writer flattened a price list into prose'],
    producer: 'operator',
    judgment: 'shape-fit',
    cause: 'pricing-shape-flattened',
    routes: ['/pricing'],
    spec_path: 'core-pages/pricing.spec.md',
    producer_output_dir: rootRef('upstream/writer'),
  };
  const base = {
    route: 'development-render-verify',
    blueprint: 'bp-upstream',
    output_dir: rootRef('upstream/out'),
    gate_handoff_id: 'gate-upstream',
  };

  // Pass verdict: the upstream-only findings file emits repairs: [] with one
  // operator disposition carrying the finding verbatim.
  const passRun = runEmit({ ...base, verdict: 'pass', findings: [upstream] }, 'upstream-pass');
  expect(passRun.r.code === 0, 'emit pass exited ' + passRun.r.code + ': ' + passRun.r.stderr).toBe(true);
  const passEnv = JSON.parse(fs.readFileSync(passRun.outAbs, 'utf8'));
  expect(passEnv.repairs).toEqual([]);
  expect(passEnv.operator_dispositions).toEqual([upstream]);

  // Fail verdict with a batch finding beside it: only the batch producer
  // enters repairs[]; the disposition still lands verbatim.
  const batch = {
    unit_id: 'src-pages-contact',
    kind: 'rendered_review',
    path: 'src/pages/contact.astro',
    items: ['colors: hero uses the wrong surface pair'],
    producer: 'dev-assemble-batch',
    judgment: 'colors',
    cause: 'hero-surface-pair',
    routes: ['/contact'],
  };
  const failRun = runEmit({ ...base, verdict: 'fail', findings: [upstream, batch] }, 'upstream-fail');
  expect(failRun.r.code === 0, 'emit fail exited ' + failRun.r.code + ': ' + failRun.r.stderr).toBe(true);
  const failEnv = JSON.parse(fs.readFileSync(failRun.outAbs, 'utf8'));
  expect(failEnv.repairs).toEqual([batch]);
  expect(failEnv.operator_dispositions).toEqual([upstream]);
});

test('unmappable finding exits 1 naming route, code and unit, and writes no file', () => {
  const doc = {
    route: 'content-writing-verify',
    verdict: 'fail',
    blueprint: 'bp-cq',
    output_dir: rootRef('unmappable/out'),
    gate_handoff_id: 'gate-cq',
    findings: [{ unit_id: 'umap1', kind: 'not-a-kind', path: 'u.md', items: ['x'] }],
  };
  const { r, outAbs } = runEmit(doc, 'unmappable');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('UNMAPPABLE_FINDING:content-writing-verify:not-a-kind:umap1'), 'stderr must name route/code/unit: ' + r.stderr).toBe(true);
  expect(fs.existsSync(outAbs), 'no repairs file may be written').toBe(false);
});

test('split foundation checks refuse each other\'s kind with no file', () => {
  const cases = [
    { route: 'development-foundation-data-verify', kind: 'component', unit: 'Header' },
    { route: 'development-foundation-component-verify', kind: 'missing_fields', unit: 'u-data' },
  ];
  for (const { route, kind, unit } of cases) {
    const doc = {
      route,
      verdict: 'fail',
      blueprint: 'bp-split',
      output_dir: rootRef('split-cross/out'),
      gate_handoff_id: 'gate-split-cross',
      findings: [{ unit_id: unit, kind, path: 'u.md', items: ['x'] }],
    };
    const { r, outAbs } = runEmit(doc, 'split-cross-' + route);
    expect(r.code === 1, route + ': expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    expect(r.stderr.includes('UNMAPPABLE_FINDING:' + route + ':' + kind + ':' + unit), route + ' stderr must name route/code/unit: ' + r.stderr).toBe(true);
    expect(fs.existsSync(outAbs), route + ': no repairs file may be written').toBe(false);
  }
});

test('data check emits a script-producer finding that names its producer, not unmappable', () => {
  const script = '/.claude/skills/dev-build-astro/scripts/extract-template-family.ts';
  writeFixture('split-script/source/braunfels.md', '# Braunfels\n\n<!-- section: hero -->\nBraunfels services\n<!-- /section -->\n');
  writeFixture('split-script/source/services.json', '{"contentArea":{"sections":[]}}\n');
  const findings = [{
    unit_id: 'script:services/braunfels',
    kind: 'missing_fields',
    path: 'services/braunfels.json',
    items: ['services.hero.title'],
    producer: script,
    spec_path: script,
    context_paths: [rootRef('split-script/source/braunfels.md'), rootRef('split-script/source/services.json')],
  }];
  const doc = {
    route: 'development-foundation-data-verify',
    verdict: 'fail',
    blueprint: 'bp-split',
    output_dir: rootRef('split-script/out'),
    gate_handoff_id: 'gate-split-script',
    findings,
  };
  const { r, outAbs } = runEmit(doc, 'split-script');
  expect(r.code === 0, 'emit exited ' + r.code + ': ' + r.stderr).toBe(true);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual(findings);
  expect(JSON.stringify(envelope).includes('unmappable'), 'envelope must not mention unmappable').toBe(false);
  writeFixture('split-script/out/services/braunfels.json', '{"services":{}}\n');
  const handoff = gateHandoff(doc.gate_handoff_id, rootRef('logs/complete-new.md'));
  const receipt = boundRepairs(handoff, envelope);
  const dir = path.join(fixtureRoot, 'handoffs-script');
  const repaired = run(['bun', batchLane, 'repair', rel(receipt), rel(dir),
    'script', '2', rel(path.join(fixtureRoot, 'objective.txt')),
    '.spec/testing/logs/dev-extract-batch', rel(path.join(fixtureRoot, 'parent.json')), 'dev-extract-batch', rel(handoff)]);
  expect(repaired.code, repaired.stderr).toBe(0);
  const handoffs = emittedIn(dir);
  expect(handoffs.length).toBe(1);
  const repairHandoff = path.join(dir, handoffs[0]);
  const dispatched = JSON.parse(fs.readFileSync(repairHandoff, 'utf8'));
  expect(dispatched.work.items[0].context_paths).toEqual(findings[0].context_paths);
  expect(dispatched.work.items[0].producer).toBe(script);
  expect(dispatched.work.items[0].spec_path).toBe(script);
  // inject-context anchors repo-relative args at its physical checkout, so
  // pass the scratch-rooted handoff path absolutely.
  const injected = run(['bun', path.join(scriptsDir, 'inject-context.ts'), 'dev-extract-batch', repairHandoff]);
  expect(injected.code, injected.stderr).toBe(0);
  expect(injected.stdout).toContain('## Subroutine: targeted/missing-fields');
});

test('repair refuses a stale envelope against a newer gate handoff even though the old log is valid', () => {
  const oldLog = rootRef('logs/complete-old.md');
  const newLog = rootRef('logs/complete-new.md');
  const oldHandoff = gateHandoff('gate-old', oldLog);
  const newHandoff = gateHandoff('gate-new', newLog);
  writeFixture('repair-out/u.md', '# stale1 on disk\n');
  const env = boundRepairs(oldHandoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-old',
    repairs: [{ unit_id: 'stale1', source_paths: [], path: 'u.md', spec_path: rootRef('specs/stale1.md'), kind: 'violations', items: [{ rule: 'no-fluff' }] }],
  });
  const dir = path.join(fixtureRoot, 'handoffs-stale');
  const r = runRepair(env, newHandoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_HANDOFF_ID_MISMATCH:gate-old:gate-new'), 'stderr must carry both ids: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
  // Control: matching handoff id plus that same complete log passes the gate.
  const dirOk = path.join(fixtureRoot, 'handoffs-stale-ok');
  const ok = runRepair(env, oldHandoff, dirOk);
  expect(ok.code === 0, 'same envelope with matching handoff must pass, got ' + ok.code + ': ' + ok.stderr).toBe(true);
  expect(emittedIn(dirOk).length === 1, 'matching handoff should emit one handoff, got: ' + emittedIn(dirOk).join(', ')).toBe(true);
});

test('repair refuses when the gate log is missing', () => {
  const handoff = gateHandoff('gate-nolog', rootRef('logs/missing.md'));
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-nolog',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-nolog');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_MISSING:' + rootRef('logs/missing.md')), 'stderr must name the log path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair refuses when the gate log is halted', () => {
  const haltedLog = rootRef('logs/halted.md');
  const handoff = gateHandoff('gate-halted', haltedLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-halted',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-halted');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_HALTED:' + haltedLog), 'stderr must name the log path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair refuses a gate log whose last line is status: failed (halt-line-signal criterion 3)', () => {
  writeFixture('logs/status-failed.md', '---\nskill: write-batch\nstatus: success\n---\n\n# gate run\n\nCoverage: complete\n\nstatus: failed\n');
  const failedLog = rootRef('logs/status-failed.md');
  const handoff = gateHandoff('gate-status-failed', failedLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-status-failed',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-status-failed');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_HALTED:' + failedLog), 'stderr must name the log path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair proceeds past the gate-log rule for a DONE, complete log whose only halt text is prose (halt-line-signal criterion 3)', () => {
  writeFixture('logs/prose-complete.md', '---\nskill: write-batch\nresult: DONE\nstatus: success\ncoverage: complete\n---\n\n# gate run\n\nThe rendered-review gate passed with no halt: the repairs envelope is empty.\n');
  const proseLog = rootRef('logs/prose-complete.md');
  const handoff = gateHandoff('gate-prose', proseLog);
  writeFixture('repair-out-prose/u.md', '# unit on disk\n');
  writeFixture('specs/prose1.md', '# spec\n');
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out-prose'),
    gate_handoff_id: 'gate-prose',
    repairs: [{ unit_id: 'prose1', source_paths: [], path: 'u.md', spec_path: rootRef('specs/prose1.md'), kind: 'violations', items: [{ rule: 'no-fluff' }] }],
  });
  const dir = path.join(fixtureRoot, 'handoffs-prose');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 0, 'prose halt text must pass the gate-log rule, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 1, 'one repair handoff should be emitted, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair refuses an envelope without gate_handoff_id', () => {
  const handoff = gateHandoff('gate-any', rootRef('logs/complete-old.md'));
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-noid');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('REPAIRS_ENVELOPE_INVALID:gate_handoff_id'), 'stderr must name the field: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair accepts a matching empty-repairs envelope and emits zero handoffs', () => {
  const handoff = gateHandoff('gate-ok', rootRef('logs/complete-old.md'));
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-ok',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-ok');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 0, 'expected exit 0, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'empty repairs must emit no handoffs, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair refuses a receipt outside its gate run dir even when the id matches', () => {
  const logRef = rootRef('logs/complete-old.md');
  const handoff = gateHandoff('gate-unbound', logRef);
  const doc = {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-unbound',
    repairs: [],
  };
  // A receipt staged at bare dirname(log_path) or under a foreign run's dir
  // must not be accepted as this gate's own.
  const cases = [
    { file: writeFixture('logs/repairs-unbound.json', JSON.stringify(doc, null, 2) + '\n'), dir: 'handoffs-unbound-bare' },
    { file: writeFixture('logs/gate-foreign/repairs.json', JSON.stringify(doc, null, 2) + '\n'), dir: 'handoffs-unbound-foreign' },
  ];
  for (const { file, dir } of cases) {
    const out = path.join(fixtureRoot, dir);
    const r = runRepair(file, handoff, out);
    expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    expect(
      r.stderr.includes('GATE_RECEIPT_UNBOUND:' + path.dirname(file) + ':' + path.join(fixtureRoot, 'logs/gate-unbound')),
      'stderr must name the receipt dir and the bound dir: ' + r.stderr,
    ).toBe(true);
    expect(emittedIn(out).length === 0, 'no handoff may exist, got: ' + emittedIn(out).join(', ')).toBe(true);
  }
});

test('an extra top-level envelope key survives repair with raw byte-identical (failed envelope)', () => {
  writeFixture('repair-out/x.md', '# x on disk');
  writeFixture('specs/x.md', '# spec x');
  const handoff = gateHandoff('gate-xtra', rootRef('logs/complete-old.md'));
  const envDoc = {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-xtra',
    repairs: [{ unit_id: 'x1', source_paths: [], path: 'x.md', spec_path: rootRef('specs/x.md'), kind: 'violations', items: [{ rule: 'no-fluff' }] }],
    review_results: { summary: 'kept', counts: { failed: 1 }, nested: ['a', 'b'] },
  };
  const env = boundRepairs(handoff, envDoc);
  const dir = path.join(fixtureRoot, 'handoffs-xtra');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 0, 'extra top-level key must be accepted, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 1, 'expected one handoff, got: ' + emittedIn(dir).join(', ')).toBe(true);
  const parsed = parseRepairsEnvelope(env);
  expect(JSON.stringify(parsed.raw) === JSON.stringify(envDoc), 'raw must keep every top-level key byte-identical').toBe(true);
  expect(parsed.envelope.repairs[0].group === null, 'group normalizes from absent: ' + JSON.stringify(parsed.envelope.repairs[0])).toBe(true);
  expect(fs.readFileSync(env, 'utf8') === JSON.stringify(envDoc, null, 2) + '\n', 'repair must not rewrite the envelope file').toBe(true);
});

test('an extra top-level envelope key survives repair with raw byte-identical (empty repairs)', () => {
  const handoff = gateHandoff('gate-xtra-empty', rootRef('logs/complete-old.md'));
  const envDoc = {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-xtra-empty',
    repairs: [],
    review_results: { summary: 'kept' },
  };
  const env = boundRepairs(handoff, envDoc);
  const dir = path.join(fixtureRoot, 'handoffs-xtra-empty');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 0, 'extra top-level key must be accepted, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'empty repairs must emit no handoffs, got: ' + emittedIn(dir).join(', ')).toBe(true);
  const parsed = parseRepairsEnvelope(env);
  expect(JSON.stringify(parsed.raw) === JSON.stringify(envDoc), 'raw must keep every top-level key byte-identical').toBe(true);
});

test('the envelope boundary rejects non-array repairs, missing gate_handoff_id and kind-less entries', () => {
  const base = { blueprint: 'bp', output_dir: rootRef('repair-out'), gate_handoff_id: 'g' };
  const cases: { doc: Record<string, unknown>; field: string }[] = [
    { doc: { ...base, repairs: 'not-an-array' }, field: 'repairs' },
    { doc: { blueprint: 'bp', output_dir: rootRef('repair-out'), repairs: [] }, field: 'gate_handoff_id' },
    { doc: { ...base, repairs: [{ unit_id: 'u', path: 'u.md', items: [] }] }, field: 'repairs[0].kind' },
  ];
  for (const { doc, field } of cases) {
    const f = writeJson('boundary', doc);
    let caught = '';
    try {
      parseRepairsEnvelope(f);
    } catch (err) {
      caught = err instanceof Error ? err.message : String(err);
    }
    expect(caught === 'REPAIRS_ENVELOPE_INVALID:' + field, 'expected REPAIRS_ENVELOPE_INVALID:' + field + ', got: ' + caught).toBe(true);
  }
  // End-to-end: a non-array repairs used to be coerced to []; the CLI must refuse it.
  const handoff = gateHandoff('gate-coerce', rootRef('logs/complete-old.md'));
  const env = boundRepairs(handoff, { ...base, gate_handoff_id: 'gate-coerce', repairs: { u1: { path: 'u.md' } } });
  const dir = path.join(fixtureRoot, 'handoffs-coerce');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(/REPAIRS_ENVELOPE_INVALID:repairs[^\w\[]/.test(r.stderr), 'stderr must reject the repairs field: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

for (const [format, content] of [
  ['facts', '---\nskill: write-batch\nresult: FAILED\ncoverage: complete\n---\nThe gate failed.\n'],
  ['json', JSON.stringify({ status: 'failed', halt_code: 'BROWSER_UNAVAILABLE' })]
]) {
  test('repair refuses FAILED outcome in ' + format + ' gate log', () => {
    writeFixture('logs/failed-' + format + '.md', content);
    const log = rootRef('logs/failed-' + format + '.md');
    const id = 'gate-failed-' + format;
    const handoff = gateHandoff(id, log);
    const env = boundRepairs(handoff, {
      blueprint: 'bp', output_dir: rootRef('repair-out'), gate_handoff_id: id, repairs: []
    });
    const dir = path.join(fixtureRoot, 'handoffs-failed-' + format);
    const r = runRepair(env, handoff, dir);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('GATE_LOG_HALTED:' + log);
    expect(emittedIn(dir)).toEqual([]);
  });
}
test('run-dir resolves each declared-output branch and falls back to <log_dir>/<id>', () => {
  blueprintState('content-writing-verify');
  // run_dir wins over every other declared dir.
  const runDirHandoff = writeJson('run-dir', gateHandoffDoc('gate-run-dir', 'content-writing-verify', {
    run_dir: rootRef('runs/a'), report_dir: rootRef('reports/a'), log_path: rootRef('logs/run-dir.md'),
  }));
  const runDir = run(['bun', gateRepairs, 'run-dir', rel(runDirHandoff)]);
  expect(runDir.code === 0, 'run_dir branch exited ' + runDir.code + ': ' + runDir.stderr).toBe(true);
  expect(runDir.stdout === path.join(fixtureRoot, 'runs/a') + '\n', 'run_dir stdout: ' + runDir.stdout).toBe(true);

  // report_dir is next when run_dir is absent.
  const reportHandoff = writeJson('run-dir', gateHandoffDoc('gate-report', 'content-writing-verify', {
    report_dir: rootRef('reports/b'), log_path: rootRef('logs/report.md'),
  }));
  const reportDir = run(['bun', gateRepairs, 'run-dir', rel(reportHandoff)]);
  expect(reportDir.code === 0, 'report_dir branch exited ' + reportDir.code + ': ' + reportDir.stderr).toBe(true);
  expect(reportDir.stdout === path.join(fixtureRoot, 'reports/b') + '\n', 'report_dir stdout: ' + reportDir.stdout).toBe(true);

  // deliverable_dir yields <deliverable_dir>/_variant-review.
  const deliverableHandoff = writeJson('run-dir', gateHandoffDoc('gate-deliv', 'content-writing-verify', {
    deliverable_dir: rootRef('deliv/c'), log_path: rootRef('logs/deliv.md'),
  }));
  const delivDir = run(['bun', gateRepairs, 'run-dir', rel(deliverableHandoff)]);
  expect(delivDir.code === 0, 'deliverable_dir branch exited ' + delivDir.code + ': ' + delivDir.stderr).toBe(true);
  expect(delivDir.stdout === path.join(fixtureRoot, 'deliv/c/_variant-review') + '\n', 'deliverable stdout: ' + delivDir.stdout).toBe(true);

  // log_path alone falls back to dirname(log_path)/<id>.
  const logHandoff = writeJson('run-dir', gateHandoffDoc('gate-log-1', 'content-writing-verify', { log_path: rootRef('logs/shared/run-1.md') }));
  const logDir = run(['bun', gateRepairs, 'run-dir', rel(logHandoff)]);
  expect(logDir.code === 0, 'log_path branch exited ' + logDir.code + ': ' + logDir.stderr).toBe(true);
  expect(logDir.stdout === path.join(fixtureRoot, 'logs/shared/gate-log-1') + '\n', 'log_path stdout: ' + logDir.stdout).toBe(true);
});

test('emit passes phase, scope and artifact_revision through to the envelope verbatim', () => {
  const base = {
    route: 'content-writing-verify',
    blueprint: 'bp-cq',
    output_dir: rootRef('pass-through/out'),
    phase: 'content-writing-verify',
    scope: 'prep',
    artifact_revision: 'rev-001',
  };
  const failRun = runEmit({
    ...base,
    verdict: 'fail',
    gate_handoff_id: 'gate-pt-fail',
    findings: [{ unit_id: 'pt1', kind: 'violations', path: 'u.md', items: ['x'] }],
  }, 'pt-fail');
  expect(failRun.r.code === 0, 'emit fail exited ' + failRun.r.code + ': ' + failRun.r.stderr).toBe(true);
  const failEnv = JSON.parse(fs.readFileSync(failRun.outAbs, 'utf8'));
  expect(failEnv.phase === 'content-writing-verify', 'phase passthrough: ' + JSON.stringify(failEnv)).toBe(true);
  expect(failEnv.scope === 'prep', 'scope passthrough: ' + JSON.stringify(failEnv)).toBe(true);
  expect(failEnv.artifact_revision === 'rev-001', 'artifact_revision passthrough: ' + JSON.stringify(failEnv)).toBe(true);

  const passRun = runEmit({
    ...base,
    verdict: 'pass',
    gate_handoff_id: 'gate-pt-pass',
    scope: null,
    artifact_revision: null,
    findings: [],
  }, 'pt-pass');
  expect(passRun.r.code === 0, 'emit pass exited ' + passRun.r.code + ': ' + passRun.r.stderr).toBe(true);
  expect(JSON.parse(fs.readFileSync(passRun.outAbs, 'utf8'))).toEqual({
    blueprint: 'bp-cq',
    output_dir: base.output_dir,
    gate_handoff_id: 'gate-pt-pass',
    phase: 'content-writing-verify',
    scope: null,
    artifact_revision: null,
    repairs: [],
  });

  // Absent keys stay absent: the envelope gains none of the three fields.
  const bareRun = runEmit({
    route: 'content-writing-verify',
    verdict: 'pass',
    blueprint: 'bp-cq',
    output_dir: base.output_dir,
    gate_handoff_id: 'gate-pt-bare',
    findings: [],
  }, 'pt-bare');
  expect(bareRun.r.code === 0, 'emit absent-fields exited ' + bareRun.r.code + ': ' + bareRun.r.stderr).toBe(true);
  const bareEnv = JSON.parse(fs.readFileSync(bareRun.outAbs, 'utf8'));
  expect('phase' in bareEnv, 'absent phase must stay absent: ' + JSON.stringify(bareEnv)).toBe(false);
  expect('scope' in bareEnv, 'absent scope must stay absent: ' + JSON.stringify(bareEnv)).toBe(false);
  expect('artifact_revision' in bareEnv, 'absent artifact_revision must stay absent: ' + JSON.stringify(bareEnv)).toBe(false);
});

test('emit refuses a phase that differs from route and a non-string scope', () => {
  const base = {
    route: 'content-writing-verify',
    verdict: 'pass',
    blueprint: 'bp-cq',
    output_dir: rootRef('pass-through/out'),
    gate_handoff_id: 'gate-pt-mismatch',
  };
  const wrongPhase = runEmit({ ...base, phase: 'development-render-verify' }, 'pt-mismatch');
  expect(wrongPhase.r.code === 1, 'phase mismatch must exit 1, got ' + wrongPhase.r.code).toBe(true);
  expect(wrongPhase.r.stderr.includes('gate-repairs: phase mismatch'), 'stderr must name phase mismatch: ' + wrongPhase.r.stderr).toBe(true);
  expect(fs.existsSync(wrongPhase.outAbs), 'no repairs file may be written on phase mismatch').toBe(false);

  const badScope = runEmit({ ...base, gate_handoff_id: 'gate-pt-scope', scope: 7 }, 'pt-badscope');
  expect(badScope.r.code === 1, 'non-string scope must exit 1, got ' + badScope.r.code).toBe(true);
  expect(badScope.r.stderr.includes('scope'), 'stderr must name scope: ' + badScope.r.stderr).toBe(true);
  expect(fs.existsSync(badScope.outAbs), 'no repairs file may be written on bad scope').toBe(false);
});

test('two gate runs sharing one logs dir keep both findings.json and repairs.json', () => {
  blueprintState('content-writing-verify');
  const shared = 'two-run/shared';
  const handoffA = writeJson('run-dir', gateHandoffDoc('gate-run-a', 'content-writing-verify', { log_path: rootRef(shared + '/a.md') }));
  const handoffB = writeJson('run-dir', gateHandoffDoc('gate-run-b', 'content-writing-verify', { log_path: rootRef(shared + '/b.md') }));
  const dirA = run(['bun', gateRepairs, 'run-dir', rel(handoffA)]);
  const dirB = run(['bun', gateRepairs, 'run-dir', rel(handoffB)]);
  expect(dirA.code === 0 && dirB.code === 0, 'run-dir must resolve both: ' + dirA.stderr + ' ' + dirB.stderr).toBe(true);
  expect(dirA.stdout === path.join(fixtureRoot, shared, 'gate-run-a') + '\n', 'run A dir: ' + dirA.stdout).toBe(true);
  expect(dirB.stdout === path.join(fixtureRoot, shared, 'gate-run-b') + '\n', 'run B dir: ' + dirB.stdout).toBe(true);

  const doc = (id: string): Record<string, unknown> => ({
    route: 'content-writing-verify',
    verdict: 'fail',
    blueprint: 'bp',
    output_dir: rootRef('two-run/out'),
    gate_handoff_id: id,
    findings: [{ unit_id: id + '-u', kind: 'violations', path: 'u.md', items: ['x'] }],
  });
  for (const id of ['gate-run-a', 'gate-run-b']) {
    const runDirAbs = path.join(fixtureRoot, shared, id);
    const findingsFile = writeFixture(shared + '/' + id + '/findings.json', JSON.stringify(doc(id), null, 2) + '\n');
    const emitRun = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(path.join(runDirAbs, 'repairs.json'))]);
    expect(emitRun.code === 0, 'emit ' + id + ' exited ' + emitRun.code + ': ' + emitRun.stderr).toBe(true);
  }
  for (const id of ['gate-run-a', 'gate-run-b']) {
    const runDirAbs = path.join(fixtureRoot, shared, id);
    expect(fs.existsSync(path.join(runDirAbs, 'findings.json')), 'findings.json kept for ' + id).toBe(true);
    const env = JSON.parse(fs.readFileSync(path.join(runDirAbs, 'repairs.json'), 'utf8'));
    expect(env.gate_handoff_id === id, 'envelope gate id for ' + id + ': ' + JSON.stringify(env)).toBe(true);
    expect(env.repairs.length === 1, 'one repair for ' + id).toBe(true);
  }
});
test('run-dir prints NOT_REPAIRS_GATE for a non-repairs phase, and the run dir for a repairs_with gate (verify-fail-blocks criterion 1)', () => {
  // The route-table decoy: development-render-verify is a ROUTE_KINDS key,
  // and a blueprint that declares it without repairs_with (the _template
  // shape) must still print the sentinel. The fixture blueprint mirrors
  // _template's declaration.
  blueprintState('development-render-verify', 'test-vfb-gate', vfbRoot);
  const tplHandoffAbs = path.join(vfbRoot, '.temp', 'h-tpl.json');
  fs.mkdirSync(path.dirname(tplHandoffAbs), { recursive: true });
  fs.writeFileSync(tplHandoffAbs, JSON.stringify({
    $schema: 'handoff-v1', id: 'gate-tpl-render', mode: 'blueprint',
    skill: 'test-verify', blueprint: 'test-vfb-gate', phase: 'development-render-verify',
    objective: 'verify render', inputs: {}, outputs: { log_path: '/.spec/testing/logs/write-batch/2026-11-12-tpl.md' },
  }));
  const tplEnv = { ...process.env, CLAUDE_PROJECT_DIR: vfbRoot, TAMDOMA_TEST_SPEC_ROOT: path.join(vfbRoot, '.spec') };
  const tplProc = Bun.spawnSync(['bun', gateRepairs, 'run-dir', '.temp/h-tpl.json'], { cwd: vfbRoot, stdout: 'pipe', stderr: 'pipe', env: tplEnv });
  const tpl = { code: tplProc.exitCode, stdout: tplProc.stdout.toString(), stderr: tplProc.stderr.toString() };
  expect(tpl.code === 0, 'template run-dir exited ' + tpl.code + ': ' + tpl.stderr).toBe(true);
  expect(tpl.stdout === 'NOT_REPAIRS_GATE\n', 'route-table phase without repairs_with must print NOT_REPAIRS_GATE: ' + tpl.stdout).toBe(true);

  // A real blueprint verify phase that never declared repairs_with.
  blueprintState('mockups-content-verify');
  const mockupHandoff = writeJson('run-dir', gateHandoffDoc('gate-mockup', 'mockups-content-verify', { log_path: rootRef('logs/mcv.md') }));
  const mcv = run(['bun', gateRepairs, 'run-dir', rel(mockupHandoff)]);
  expect(mcv.code === 0, 'mockup run-dir exited ' + mcv.code + ': ' + mcv.stderr).toBe(true);
  expect(mcv.stdout === 'NOT_REPAIRS_GATE\n', 'mockups-content-verify must print NOT_REPAIRS_GATE: ' + mcv.stdout).toBe(true);

  // Repairs gates still print the resolved run dir: content-writing-verify
  // (repairs_with: write-batch) and development-render-verify
  // (repairs_with: dev-assemble-batch) under the same blueprint.
  blueprintState('content-writing-verify');
  const cwHandoff = writeJson('run-dir', gateHandoffDoc('gate-cw', 'content-writing-verify', { log_path: rootRef('logs/cw.md') }));
  const cw = run(['bun', gateRepairs, 'run-dir', rel(cwHandoff)]);
  expect(cw.code === 0, 'content-writing run-dir exited ' + cw.code + ': ' + cw.stderr).toBe(true);
  expect(cw.stdout === path.join(fixtureRoot, 'logs', 'gate-cw') + '\n', 'content-writing-verify must print the bound dir: ' + cw.stdout).toBe(true);

  const drvHandoff = writeJson('run-dir', gateHandoffDoc('gate-drv', 'development-render-verify', { log_path: rootRef('logs/drv.md') }));
  const drv = run(['bun', gateRepairs, 'run-dir', rel(drvHandoff)]);
  expect(drv.code === 0, 'render run-dir exited ' + drv.code + ': ' + drv.stderr).toBe(true);
  expect(drv.stdout === path.join(fixtureRoot, 'logs', 'gate-drv') + '\n', 'development-render-verify with repairs_with must print the bound dir: ' + drv.stdout).toBe(true);
});

test('run-dir refuses loudly when the phase cannot be resolved, never NOT_REPAIRS_GATE (verify-fail-blocks criterion 1)', () => {
  blueprintState('content-writing-verify');
  const foreignPhase = writeJson('run-dir', gateHandoffDoc('gate-foreign', 'not-a-phase', { log_path: rootRef('logs/f.md') }));
  const notFound = run(['bun', gateRepairs, 'run-dir', rel(foreignPhase)]);
  expect(notFound.code === 1, 'unknown phase must exit 1, got ' + notFound.code + ': ' + notFound.stdout).toBe(true);
  expect(notFound.stderr.includes('gate-repairs:'), 'stderr must carry the gate-repairs error: ' + notFound.stderr).toBe(true);
  expect(notFound.stdout === '', 'no NOT_REPAIRS_GATE on refusal: ' + notFound.stdout).toBe(true);

  const noBp = writeJson('run-dir', {
    $schema: 'handoff-v1', id: 'gate-nobp', mode: 'blueprint', skill: 'test-verify',
    phase: 'content-writing-verify', inputs: {}, outputs: { log_path: rootRef('logs/nobp.md') },
  });
  const missing = run(['bun', gateRepairs, 'run-dir', rel(noBp)]);
  expect(missing.code === 1, 'missing blueprint must exit 1, got ' + missing.code + ': ' + missing.stdout).toBe(true);
  expect(missing.stderr.includes('gate-repairs:'), 'stderr must carry the gate-repairs error: ' + missing.stderr).toBe(true);
  expect(missing.stdout === '', 'no NOT_REPAIRS_GATE on refusal: ' + missing.stdout).toBe(true);
});

// envelope-one-path criterion 5: network-review-verify receipt dirs gain the
// canonical 08-review dir first when inputs.network_id binds, add nothing and
// never throw on an unbound id, and other gates' candidates are unchanged.
test('gateReceiptDirs puts the canonical 08-review dir first for a bound network-review-verify handoff', () => {
  const handoff = {
    id: 'gate-nid',
    phase: 'network-review-verify',
    inputs: { network_id: 'net-review' },
    outputs: { log_path: rootRef('logs/nid.md'), deliverable_dir: rootRef('deliverable') },
  } as GateHandoffLike;
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let dirs: string[];
  try {
    dirs = gateReceiptDirs(handoff);
  } finally {
    resetRepoRootCache();
  }
  const canonical = path.join(scratch.root, 'seo', 'satellite-network', 'net-review', '08-review');
  expect(dirs[0], 'canonical envelope dir must come first: ' + JSON.stringify(dirs)).toBe(canonical);
  // A non-08-review deliverable_dir still yields its _variant-review
  // candidate behind the canonical dir (signpost 6a, fix forward).
  expect(dirs).toContain(path.join(fixtureRoot, 'deliverable', '_variant-review'));
});

test('gateReceiptDirs adds no candidate and never throws on an unbound network_id', () => {
  const canonical = path.join(scratch.root, 'seo', 'satellite-network', 'net-review', '08-review');
  for (const inputs of [undefined, {}, { network_id: 7 }, { network_id: '' }]) {
    const handoff = {
      id: 'gate-noid',
      phase: 'network-review-verify',
      ...(inputs === undefined ? {} : { inputs }),
      outputs: { log_path: rootRef('logs/noid.md') },
    } as GateHandoffLike;
    resetRepoRootCache();
    setRepoRootOverride(scratch.root);
    let dirs: string[];
    try {
      dirs = gateReceiptDirs(handoff);
    } finally {
      resetRepoRootCache();
    }
    expect(dirs.includes(canonical), 'unbound network_id must not add the canonical dir: ' + JSON.stringify(dirs)).toBe(false);
  }
});

test('gateReceiptDirs leaves other gates identical before and after the verify rule', () => {
  const make = (phase: string): GateHandoffLike => ({
    id: 'gate-other',
    phase,
    outputs: { log_path: rootRef('logs/other.md') },
  });
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let contentDirs: string[];
  let phaselessDirs: string[];
  try {
    contentDirs = gateReceiptDirs(make('content-verify'));
    phaselessDirs = gateReceiptDirs({ id: 'gate-other', outputs: { log_path: rootRef('logs/other.md') } });
  } finally {
    resetRepoRootCache();
  }
  expect(contentDirs).toEqual([path.join(fixtureRoot, 'logs', 'gate-other')]);
  expect(phaselessDirs).toEqual([path.join(fixtureRoot, 'logs', 'gate-other')]);
});

// ============================================================================
// repair-round-bound: emit counts consecutive same-gate envelopes staging one
// unit for one kind and halts the third consecutive failing run.
// ============================================================================

// A staged earlier gate run: <parent>/<id>/findings.json + repairs.json with a
// pinned envelope mtime, keyed to the same gate by its findings doc.
function stageGateRun(parent: string, id: string, atMs: number, opts: {
  route?: string;
  blueprint?: string;
  findings?: Record<string, unknown>[];
  repairs?: Record<string, unknown>[];
  noRepairs?: boolean;
}): string {
  const route = opts.route ?? 'development-render-verify';
  const blueprint = opts.blueprint ?? 'bp-bound';
  const dir = path.join(parent, id);
  fs.mkdirSync(dir, { recursive: true });
  const doc: Record<string, unknown> = {
    gate_handoff_id: id, blueprint, route,
    output_dir: rootRef('round-bound/' + id + '-out'),
    verdict: 'fail',
    findings: opts.findings ?? [],
  };
  fs.writeFileSync(path.join(dir, 'findings.json'), JSON.stringify(doc, null, 2) + '\n');
  if (opts.noRepairs !== true) {
    const env = {
      blueprint, output_dir: doc.output_dir, gate_handoff_id: id,
      repairs: opts.repairs ?? [],
    };
    const envFile = path.join(dir, 'repairs.json');
    fs.writeFileSync(envFile, JSON.stringify(env, null, 2) + '\n');
    const at = new Date(atMs);
    fs.utimesSync(envFile, at, at);
  }
  return dir;
}

// Emit a current run whose findings live inside its own run dir
// <parent>/<id>/, the log-path form the bound counts.
function emitInRunDir(parent: string, id: string, doc: Record<string, unknown>): { r: RunResult; outAbs: string; runDirAbs: string } {
  const runDirAbs = path.join(parent, id);
  fs.mkdirSync(runDirAbs, { recursive: true });
  const findingsFile = path.join(runDirAbs, 'findings.json');
  fs.writeFileSync(findingsFile, JSON.stringify(doc, null, 2) + '\n');
  const outAbs = path.join(runDirAbs, 'repairs.json');
  const r = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(outAbs)]);
  return { r, outAbs, runDirAbs };
}

const BOUND_DOC = {
  route: 'development-render-verify',
  verdict: 'fail',
  blueprint: 'bp-bound',
  output_dir: rootRef('round-bound/out'),
};

test('emit excludes its own receipt when the CLI paths start with ./', () => {
  const parent: string = path.join(fixtureRoot, 'round-bound-relative-path');
  const findings = [{ unit_id: 'home', kind: 'rendered_review', path: 'index.astro', items: ['Color mismatch'], cause: 'hero-colors', judgment: 'colors', routes: ['/'] }];
  expect(emitInRunDir(parent, 'gate-first', { ...BOUND_DOC, gate_handoff_id: 'gate-first', findings }).r.code).toBe(0);

  const secondDir: string = stageGateRun(parent, 'gate-second', 2_000, { findings, noRepairs: true });
  const secondPath: string = './' + rel(secondDir);
  const second: RunResult = run(['bun', gateRepairs, 'emit', secondPath + '/findings.json', secondPath + '/repairs.json']);
  expect(second.code, second.stderr).toBe(0);
});

test('emit halts the third consecutive same-gate run staging one unit for one kind', () => {
  const parent = path.join(fixtureRoot, 'round-bound-t1');
  stageGateRun(parent, 'gate-zz-first', 1_000, {
    repairs: [
      { unit_id: 'u-halt', kind: 'rendered_review', path: 'u.md', items: ['r1 item'] },
      { unit_id: 'u-halt-b', kind: 'rendered_review', path: 'ub.md', items: ['rb1 item'] },
    ],
  });
  stageGateRun(parent, 'gate-aa-second', 2_000, {
    repairs: [
      { unit_id: 'u-halt', kind: 'rendered_review', path: 'u.md', items: ['r2 item'] },
      { unit_id: 'u-halt-b', kind: 'rendered_review', path: 'ub.md', items: ['rb2 item'] },
    ],
  });
  stageGateRun(parent, 'gate-mm-third', 3_000, {
    repairs: [{ unit_id: 'u-halt-b', kind: 'rendered_review', path: 'ub.md', items: ['rb3 item'] }],
  });

  // The current run stages u-halt and u-halt-b for rendered_review.
  // u-halt-b has two consecutive earlier stagings and exhausts here; u-halt's
  // chain ends at gate-mm-third, the newest envelope, which did not stage it.
  // Its operator finding lands in operator_dispositions verbatim. Envelope
  // mtimes run opposite the id sort order, pinning mtime as the ordering
  // source.
  const currentDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-current-halt',
    findings: [
      { unit_id: 'u-halt', kind: 'rendered_review', path: 'u.md', items: ['current item A', 'current item B'], cause: 'color-drift', judgment: 'colors', routes: ['/u'] },
      { unit_id: 'u-halt-b', kind: 'rendered_review', path: 'ub.md', items: ['current item C'], cause: 'missing-cta', judgment: 'missing-action', routes: ['/ub'] },
      { unit_id: 'u-op', kind: 'rendered_review', path: 'uop.md', items: ['operator nit'], producer: 'operator', cause: 'cosmetic-spacing', judgment: 'rhythm', routes: ['/uop'] },
    ],
  };
  const { r, outAbs } = emitInRunDir(parent, 'gate-current-halt', currentDoc);
  expect(r.code !== 0, 'third consecutive staging run must exit non-zero, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.code, 'halt exit is 1: ' + r.stderr).toBe(1);
  expect(r.stdout.startsWith('WRITTEN ' + outAbs + ' '), 'the envelope is written before the halt exit: ' + r.stdout).toBe(true);
  expect(r.stderr.includes('HALT: INCOMPLETE'), 'stderr carries HALT: INCOMPLETE: ' + r.stderr).toBe(true);
  expect(r.stderr.includes('u-halt-b'), 'halt names the exhausted unit: ' + r.stderr).toBe(true);
  expect(/HALT: INCOMPLETE:u-halt-b:rendered_review:[^\n]*current item C/.test(r.stderr), 'halt names unit, kind and items: ' + r.stderr).toBe(true);
  // u-halt's newest sibling envelope did not stage it, so the chain is one
  // and it is not named in any HALT line.
  expect(/HALT: INCOMPLETE:u-halt:/.test(r.stderr), 'u-halt must not halt: ' + r.stderr).toBe(false);

  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual([currentDoc.findings[0], currentDoc.findings[1]]);
  expect(envelope.operator_dispositions).toEqual([currentDoc.findings[2]]);
});

test('emit prints all findings for an exhausted unit and kind on one halt line', () => {
  const parent: string = path.join(fixtureRoot, 'round-bound-halt-items');
  const color = { unit_id: 'home', kind: 'rendered_review', path: 'index.astro', items: ['Color mismatch'], judgment: 'colors', cause: 'color-mismatch', routes: ['/'], producer: 'dev-assemble-batch' };
  const rhythm = { ...color, items: ['Missing section gap'], judgment: 'rhythm', cause: 'section-gap' };
  const checks = { unit_id: 'home', kind: 'failing_checks', path: 'index.astro', items: ['Missing image'] };
  stageGateRun(parent, 'gate-first', 1_000, { repairs: [color, checks] });
  stageGateRun(parent, 'gate-second', 2_000, { repairs: [color, checks] });

  const findings = [color, checks, rhythm];
  const { r, outAbs } = emitInRunDir(parent, 'gate-third', { ...BOUND_DOC, gate_handoff_id: 'gate-third', findings });
  expect(r.code, r.stderr).toBe(1);
  expect(r.stderr.trimEnd().split('\n')).toEqual([
    'HALT: INCOMPLETE:home:rendered_review:Color mismatch; Missing section gap',
    'HALT: INCOMPLETE:home:failing_checks:Missing image',
  ]);
  expect(JSON.parse(fs.readFileSync(outAbs, 'utf8')).repairs).toEqual(findings);
});

test('emit reports operator dispositions on a halted mixed review', () => {
  const parent: string = path.join(fixtureRoot, 'round-bound-halt-dispositions');
  const repair = { unit_id: 'home', kind: 'rendered_review', path: 'index.astro', items: ['Color mismatch'], judgment: 'colors', cause: 'color-mismatch', routes: ['/'], producer: 'dev-assemble-batch' };
  const operator = { unit_id: 'site-review:missing-heading', kind: 'rendered_review', path: '/404.html', items: ['Missing heading'], judgment: 'status-page', cause: 'missing-heading', routes: ['/404.html'], producer: 'operator' };
  stageGateRun(parent, 'gate-first', 1_000, { repairs: [repair] });
  stageGateRun(parent, 'gate-second', 2_000, { repairs: [repair] });

  const { r, outAbs } = emitInRunDir(parent, 'gate-third', {
    ...BOUND_DOC, gate_handoff_id: 'gate-third', findings: [repair, operator],
  });
  expect(r.code, r.stderr).toBe(1);
  expect(r.stdout.trimEnd().split('\n')).toContain('OPERATOR_DISPOSITION:' + operator.unit_id + ':' + operator.judgment);
  expect(parseRepairsEnvelope(outAbs).raw.operator_dispositions).toEqual([operator]);
});

test('emit does not halt across kinds or operator-produced stagings', () => {
  // Kind isolation (C2): the two newest same-gate envelopes stage u2 for
  // failing_checks with non-operator producers, so counting without the kind
  // predicate halts while the rendered_review run correctly passes.
  const parent = path.join(fixtureRoot, 'round-bound-t2');
  // An operator-routed rendered_review finding never enters repairs[], so its
  // envelope does not stage u2 even though the finding named it.
  stageGateRun(parent, 'gate-op-1', 1_000, {
    findings: [{ unit_id: 'u2', kind: 'rendered_review', path: 'u2.md', items: ['nit1'], producer: 'operator', cause: 'nit-one', judgment: 'rhythm', routes: ['/u2'] }],
  });
  stageGateRun(parent, 'gate-op-2', 2_000, {
    findings: [{ unit_id: 'u2', kind: 'rendered_review', path: 'u2.md', items: ['nit2'], producer: 'operator', cause: 'nit-two', judgment: 'rhythm', routes: ['/u2'] }],
  });
  stageGateRun(parent, 'gate-fc-1', 3_000, {
    repairs: [{ unit_id: 'u2', kind: 'failing_checks', path: 'u2.md', items: ['fc1'] }],
  });
  stageGateRun(parent, 'gate-fc-2', 4_000, {
    repairs: [{ unit_id: 'u2', kind: 'failing_checks', path: 'u2.md', items: ['fc2'] }],
  });

  const currentDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-current-t2',
    findings: [{ unit_id: 'u2', kind: 'rendered_review', path: 'u2.md', items: ['still failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u2'] }],
  };
  const { r, outAbs } = emitInRunDir(parent, 'gate-current-t2', currentDoc);
  expect(r.code === 0, 'rendered_review has zero consecutive stagings, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(r.stderr.includes('HALT'), 'no halt: ' + r.stderr).toBe(false);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual(currentDoc.findings);

  // Producer isolation: a legacy or hand-staged envelope can carry
  // producer: 'operator' inside repairs[]; the two newest stagings of u2b
  // being operator entries, dropping only the producer predicate halts a
  // rendered_review run that correctly passes.
  const parentP = path.join(fixtureRoot, 'round-bound-t2p');
  stageGateRun(parentP, 'gate-legacy-op-1', 1_000, {
    repairs: [{ unit_id: 'u2b', kind: 'rendered_review', path: 'u2b.md', items: ['x'], producer: 'operator' }],
  });
  stageGateRun(parentP, 'gate-legacy-op-2', 2_000, {
    repairs: [{ unit_id: 'u2b', kind: 'rendered_review', path: 'u2b.md', items: ['y'], producer: 'operator' }],
  });
  const docP = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-current-t2p',
    findings: [{ unit_id: 'u2b', kind: 'rendered_review', path: 'u2b.md', items: ['still failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u2b'] }],
  };
  const rp = emitInRunDir(parentP, 'gate-current-t2p', docP).r;
  expect(rp.code === 0, 'operator-produced stagings never charge a round, got ' + rp.code + ': ' + rp.stderr).toBe(true);
  expect(rp.stderr.includes('HALT'), 'no halt: ' + rp.stderr).toBe(false);
});

test('an envelope that did not stage the unit ends the consecutive chain', () => {
  const parent = path.join(fixtureRoot, 'round-bound-t3');
  stageGateRun(parent, 'gate-b1', 1_000, {
    repairs: [{ unit_id: 'u3', kind: 'rendered_review', path: 'u3.md', items: ['x'] }],
  });
  // A pass envelope: the run existed but did not stage u3 — chain ends here.
  stageGateRun(parent, 'gate-b2', 2_000, { repairs: [] });
  stageGateRun(parent, 'gate-b3', 3_000, {
    repairs: [{ unit_id: 'u3', kind: 'rendered_review', path: 'u3.md', items: ['y'] }],
  });
  // A dir holding findings.json but no repairs.json is skipped, not a chain
  // break: gate-b3 and gate-b5 stay consecutive.
  stageGateRun(parent, 'gate-b4', 4_000, { noRepairs: true });

  const firstDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-b5',
    findings: [{ unit_id: 'u3', kind: 'rendered_review', path: 'u3.md', items: ['still failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u3'] }],
  };
  const first = emitInRunDir(parent, 'gate-b5', firstDoc);
  expect(first.r.code === 0, 'only gate-b3 is consecutive, got ' + first.r.code + ': ' + first.r.stderr).toBe(true);
  expect(first.r.stderr.includes('HALT'), 'no halt on a chain of one: ' + first.r.stderr).toBe(false);

  // The run just emitted makes two consecutive stagings (gate-b3, gate-b5),
  // so the next failing run on u3 is the third and halts.
  const secondDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-b6',
    findings: [{ unit_id: 'u3', kind: 'rendered_review', path: 'u3.md', items: ['still failing again'], cause: 'still-failing', judgment: 'colors', routes: ['/u3'] }],
  };
  const second = emitInRunDir(parent, 'gate-b6', secondDoc);
  expect(second.r.code, 'two consecutive stagings make the third run halt: ' + second.r.stderr).toBe(1);
  expect(second.r.stderr.includes('HALT: INCOMPLETE') && second.r.stderr.includes('u3'), 'halt names u3: ' + second.r.stderr).toBe(true);
});

test('envelopes of another route or blueprint are not counted', () => {
  // Blueprint isolation: same unit and kind, different blueprint — a
  // different gate, never counted.
  const parentBp = path.join(fixtureRoot, 'round-bound-t4bp');
  stageGateRun(parentBp, 'gate-other-bp-1', 1_000, {
    blueprint: 'bp-other',
    repairs: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['x'] }],
  });
  stageGateRun(parentBp, 'gate-other-bp-2', 2_000, {
    blueprint: 'bp-other',
    repairs: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['y'] }],
  });
  const docBp = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-current-t4bp',
    findings: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u4'] }],
  };
  const rBp = emitInRunDir(parentBp, 'gate-current-t4bp', docBp).r;
  expect(rBp.code === 0, 'foreign-blueprint envelopes never count, got ' + rBp.code + ': ' + rBp.stderr).toBe(true);
  expect(rBp.stderr.includes('HALT'), 'no halt: ' + rBp.stderr).toBe(false);

  // Route isolation (C4): two render stagings of u4 bracket a real
  // content-writing-verify receipt for violations — the pair its gate can
  // emit — so skipping it keeps the chain intact and this third render
  // failure halts; retaining it as an empty run would end the chain and
  // wrongly pass.
  const parent = path.join(fixtureRoot, 'round-bound-t4');
  stageGateRun(parent, 'gate-rr-1', 1_000, {
    repairs: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['x'] }],
  });
  stageGateRun(parent, 'gate-foreign-cw', 2_000, {
    route: 'content-writing-verify',
    findings: [{ unit_id: 'u4', kind: 'violations', path: 'u4.md', items: ['v1'] }],
    repairs: [{ unit_id: 'u4', kind: 'violations', path: 'u4.md', items: ['v1'] }],
  });
  stageGateRun(parent, 'gate-rr-2', 3_000, {
    repairs: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['y'] }],
  });

  const currentDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-current-t4',
    findings: [{ unit_id: 'u4', kind: 'rendered_review', path: 'u4.md', items: ['failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u4'] }],
  };
  const { r, outAbs } = emitInRunDir(parent, 'gate-current-t4', currentDoc);
  expect(r.code, 'the foreign-route receipt must not break the render chain, got ' + r.code + ': ' + r.stderr).toBe(1);
  expect(/HALT: INCOMPLETE:u4:rendered_review/.test(r.stderr), 'halt names u4 rendered_review: ' + r.stderr).toBe(true);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual(currentDoc.findings);
});

test('a reused run dir whose envelope names another gate handoff is refused', () => {
  const parent = path.join(fixtureRoot, 'round-bound-t5');
  const runDirAbs = stageGateRun(parent, 'gate-occupied', 1_000, {
    repairs: [{ unit_id: 'u5', kind: 'rendered_review', path: 'u5.md', items: ['x'] }],
  });
  const before = fs.readFileSync(path.join(runDirAbs, 'repairs.json'), 'utf8');

  // A different gate handoff id landing on the same log-form dir would
  // silently merge two runs' histories into one envelope: refuse it.
  const currentDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-other-id',
    findings: [{ unit_id: 'u5', kind: 'rendered_review', path: 'u5.md', items: ['failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u5'] }],
  };
  const findingsFile = path.join(runDirAbs, 'findings.json');
  fs.writeFileSync(findingsFile, JSON.stringify(currentDoc, null, 2) + '\n');
  const outAbs = path.join(runDirAbs, 'repairs.json');
  const r = run(['bun', gateRepairs, 'emit', rel(findingsFile), rel(outAbs)]);
  expect(r.code === 1, 'a foreign-id overwrite must exit 1, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(r.stderr.includes('gate-occupied'), 'stderr names the existing gate id: ' + r.stderr).toBe(true);
  expect(fs.readFileSync(outAbs, 'utf8') === before, 'the refused emit leaves the envelope untouched').toBe(true);
});

test('a run dir not named by the gate handoff id is never counted or refused', () => {
  const parent = path.join(fixtureRoot, 'round-bound-t5b');
  stageGateRun(parent, 'gate-sib-1', 1_000, {
    repairs: [{ unit_id: 'u6', kind: 'rendered_review', path: 'u6.md', items: ['x'] }],
  });
  stageGateRun(parent, 'gate-sib-2', 2_000, {
    repairs: [{ unit_id: 'u6', kind: 'rendered_review', path: 'u6.md', items: ['y'] }],
  });
  // A shared canonical dir (the _variant-review shape) is not the <id> form:
  // siblings are not scanned and an existing envelope from another gate id
  // still overwrites.
  const runDirAbs = path.join(parent, '_variant-review');
  fs.mkdirSync(runDirAbs, { recursive: true });
  const outAbs = path.join(runDirAbs, 'repairs.json');
  fs.writeFileSync(outAbs, JSON.stringify({ blueprint: 'bp-bound', output_dir: 'x', gate_handoff_id: 'gate-sib-1', repairs: [] }, null, 2) + '\n');
  const currentDoc = {
    ...BOUND_DOC,
    gate_handoff_id: 'gate-any-id',
    findings: [{ unit_id: 'u6', kind: 'rendered_review', path: 'u6.md', items: ['failing'], cause: 'still-failing', judgment: 'colors', routes: ['/u6'] }],
  };
  const { r } = emitInRunDir(parent, '_variant-review', currentDoc);
  expect(r.code === 0, 'non-id-form run dir exits 0, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(r.stderr.includes('HALT'), 'no halt outside the log-form dir: ' + r.stderr).toBe(false);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.gate_handoff_id, 'the overwrite stands on non-id-form dirs').toBe('gate-any-id');
});

afterAll(() => {
  scratch.cleanup();
  fs.rmSync(vfbRoot, { recursive: true, force: true });
});

// ============================================================================
// gate-rerun-supersede criterion 5: repair stages each call from a frozen
// per-call copy of the validated envelope, never from the live source file.
// ============================================================================

const { resolveRepoPathField } = require('../../skills/_shared/libraries/repo-paths/index');

// The complete parsed envelope of the file at a handoff's manifest_path,
// compared field-for-field against the source document that call validated.
function expectFullEnvelope(manifestPath: string, doc: Record<string, any>): void {
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let parsed: ReturnType<typeof parseRepairsEnvelope>;
  try {
    parsed = parseRepairsEnvelope(resolveRepoPathField(manifestPath));
  } finally {
    resetRepoRootCache();
  }
  expect(parsed.envelope.blueprint).toBe(doc.blueprint);
  expect(parsed.envelope.output_dir).toBe(doc.output_dir);
  expect(parsed.envelope.units_per_batch).toBe(doc.units_per_batch);
  expect(parsed.envelope.gate_handoff_id).toBe(doc.gate_handoff_id);
  // parseRepairsEnvelope normalizes each entry with group: null.
  expect(parsed.envelope.repairs).toEqual((doc.repairs as any[]).map((r) => ({ group: null, ...r })));
  expect(parsed.envelope.operator_dispositions).toEqual(doc.operator_dispositions ?? []);
}

test('repair stages each call from a frozen per-call envelope copy', () => {
  blueprintState('review');
  writeFixture('frozen-out/u-a.md', '# a\n');
  writeFixture('frozen-out/u-b.md', '# b\n');
  writeFixture('frozen-out/u-c.md', '# c\n');
  const handoff = gateHandoff('gate-frozen-1', rootRef('logs/complete-new.md'));
  const docA = {
    blueprint: 'bp', output_dir: rootRef('frozen-out'), units_per_batch: 2,
    gate_handoff_id: 'gate-frozen-1',
    repairs: [{ unit_id: 'u-a', source_paths: [], path: 'u-a.md', kind: 'violations', items: ['x'], spec_path: rootRef('specs/stale1.md') }],
  };
  const receiptA = boundRepairs(handoff, docA);
  const bytesSourceA = fs.readFileSync(receiptA);
  const dirA = path.join(fixtureRoot, 'handoffs-frozen-a');
  const runA = runRepair(receiptA, handoff, dirA);
  expect(runA.code === 0, runA.stderr).toBe(true);
  const receiptDir = path.dirname(receiptA);
  const frozenA = path.join(receiptDir, 'gate-frozen-1.' + path.basename(receiptA));
  expect(fs.existsSync(frozenA), 'the frozen copy sits beside its source in the bound receipt dir').toBe(true);
  const bytesA = fs.readFileSync(frozenA);
  const emittedA = emittedIn(dirA).map((f) => path.join(dirA, f));
  expect(emittedA.length).toBe(1);
  const handA = JSON.parse(fs.readFileSync(emittedA[0], 'utf8'));
  expect(path.basename(handA.inputs.manifest_path).startsWith('gate-frozen-1.'), handA.inputs.manifest_path).toBe(true);

  // A second call on a differently-named source freezes under its own
  // basename: the round-two overwrite class cannot clobber round one.
  const docB = {
    blueprint: 'bp', output_dir: rootRef('frozen-out'), units_per_batch: 2,
    gate_handoff_id: 'gate-frozen-1',
    repairs: [{ unit_id: 'u-b', source_paths: [], path: 'u-b.md', kind: 'violations', items: ['y'], producer: 'prod-a', spec_path: rootRef('specs/stale1.md') }],
  };
  const receiptB = path.join(receiptDir, 'repairs.prod-a.json');
  fs.writeFileSync(receiptB, JSON.stringify(docB, null, 2) + '\n');
  const bytesSourceB = fs.readFileSync(receiptB);
  const dirB = path.join(fixtureRoot, 'handoffs-frozen-b');
  const runB = runRepair(receiptB, handoff, dirB);
  expect(runB.code === 0, runB.stderr).toBe(true);
  const frozenB = path.join(receiptDir, 'gate-frozen-1.repairs.prod-a.json');
  const bytesB = fs.existsSync(frozenB) ? fs.readFileSync(frozenB) : null;
  const emittedB = emittedIn(dirB).map((f) => path.join(dirB, f));
  expect(emittedB.length).toBe(1);
  const handB = JSON.parse(fs.readFileSync(emittedB[0], 'utf8'));
  expect(path.basename(handB.inputs.manifest_path)).toBe('gate-frozen-1.repairs.prod-a.json');
  expect(fs.existsSync(frozenA), 'the second call must not clobber the first frozen copy').toBe(true);
  expect(bytesB !== null && (bytesB as Buffer).equals(bytesSourceB), 'the frozen copy is the validated source\'s bytes').toBe(true);
  expect(fs.readFileSync(frozenA).equals(bytesA), 'the second call leaves the first copy byte-identical').toBe(true);
  expect(fs.readFileSync(receiptB).equals(bytesSourceB),
    'the source file is never rewritten by the call that read it').toBe(true);

  // Second repair round: a new gate whose bound receipt dir is this same
  // folder (the shared canonical dir live for gates like
  // network-review-verify) restages a previously used filtered basename.
  const handoff2 = writeJson('gate-handoff', gateHandoffDoc('gate-frozen-2', 'content-writing-verify', {
    log_path: rootRef('logs/complete-old.md'),
    report_dir: rootRef(path.relative(fixtureRoot, receiptDir)),
  }));
  const docC = {
    blueprint: 'bp', output_dir: rootRef('frozen-out'), units_per_batch: 2,
    gate_handoff_id: 'gate-frozen-2',
    repairs: [{ unit_id: 'u-c', source_paths: [], path: 'u-c.md', kind: 'violations', items: ['z'], producer: 'prod-a', spec_path: rootRef('specs/stale1.md') }],
  };
  const receiptC = path.join(receiptDir, 'repairs.prod-a.json');
  fs.writeFileSync(receiptC, JSON.stringify(docC, null, 2) + '\n');
  const dirC = path.join(fixtureRoot, 'handoffs-frozen-c');
  const runC = runRepair(receiptC, handoff2, dirC);
  expect(runC.code === 0, runC.stderr).toBe(true);
  const frozenC = path.join(receiptDir, 'gate-frozen-2.repairs.prod-a.json');
  expect(fs.existsSync(frozenC), 'the round-two copy freezes under the new gate id').toBe(true);
  const emittedC = emittedIn(dirC).map((f) => path.join(dirC, f));
  expect(emittedC.length).toBe(1);
  const handC = JSON.parse(fs.readFileSync(emittedC[0], 'utf8'));
  expect(path.basename(handC.inputs.manifest_path)).toBe('gate-frozen-2.repairs.prod-a.json');
  expect(fs.readFileSync(frozenA).equals(bytesA), 'round two must not touch round one\'s first copy').toBe(true);
  expect(fs.readFileSync(frozenB).equals(bytesB as Buffer), 'round two must not touch the shared-basename copy').toBe(true);

  // Each emitted handoff's manifest_path parses to the complete envelope its
  // call validated — read back after every source file has been overwritten
  // by a later call, so only a frozen copy can supply these bytes.
  fs.writeFileSync(receiptA, '{"overwritten": true}\n');
  fs.writeFileSync(receiptC, '{"overwritten": true}\n');
  expectFullEnvelope(handA.inputs.manifest_path, docA);
  expectFullEnvelope(handB.inputs.manifest_path, docB);
  expectFullEnvelope(handC.inputs.manifest_path, docC);
  expect(handA.inputs.manifest_path, 'the emitted handoff names the frozen copy, not the live source').not.toBe('/' + rel(receiptA));
});

test('a repair unit staged from a frozen copy reads complete at close', () => {
  blueprintState('review');
  writeFixture('close-out/u1.md', '# fixed\n');
  const handoff = gateHandoff('gate-frozen-close', rootRef('logs/complete-new.md'));
  const receipt = boundRepairs(handoff, {
    blueprint: 'bp', output_dir: rootRef('close-out'), units_per_batch: 2,
    gate_handoff_id: 'gate-frozen-close',
    repairs: [{ unit_id: 'u1', source_paths: [], path: 'u1.md', kind: 'violations', items: ['x'], spec_path: rootRef('specs/stale1.md') }],
  });
  const dir = path.join(fixtureRoot, 'handoffs-frozen-close');
  const closeRun = runRepair(receipt, handoff, dir);
  expect(closeRun.code === 0, closeRun.stderr).toBe(true);
  const emitted = emittedIn(dir).map((f) => path.join(dir, f));
  expect(emitted.length).toBe(1);
  const repairHandoff = JSON.parse(fs.readFileSync(emitted[0], 'utf8'));
  expect(path.basename(repairHandoff.inputs.manifest_path).startsWith('gate-frozen-close.'),
    'the close store must be read off the frozen copy, not the live source').toBe(true);
  const logRel = repairHandoff.outputs.log_path;
  resetRepoRootCache();
  setRepoRootOverride(scratch.root);
  let logAbs: string;
  try {
    logAbs = resolveRepoPathField(logRel);
    fs.mkdirSync(path.dirname(logAbs), { recursive: true });
    fs.writeFileSync(logAbs, [
      '---', 'skill: ' + SKILL, 'result: DONE', 'status: success', 'coverage: complete',
      'units:', '  - unit_id: u1', '    result: done', '---', '', '# repair log', ''
    ].join('\n'));
    const outcomes = require('../../skills/_shared/scripts/unit-outcomes').evaluateAttempt(emitted[0], logRel);
    expect(outcomes.map((o: { unit_id: string }) => o.unit_id)).toEqual(['u1']);
    const { unitStatus } = require('../../skills/_shared/scripts/unit-outcomes');
    const frozenDir = path.dirname(resolveRepoPathField(repairHandoff.inputs.manifest_path));
    expect(unitStatus(frozenDir, { unit_id: 'u1' }), 'the close store lives at the frozen copy\'s receipt dir').toBe('complete');
  } finally {
    resetRepoRootCache();
  }
});

// ============================================================================
// review-findings-by-cause: rendered_review entry contract + sanctions-by-cause
// ============================================================================

const RENDER_BASE = {
  route: 'development-render-verify',
  blueprint: 'bp-cause',
  output_dir: rootRef('cause/out'),
  gate_handoff_id: 'gate-cause',
};

const VALID_RENDERED = {
  unit_id: 'index',
  kind: 'rendered_review',
  path: 'index.astro',
  items: ['hero-colors: colors on /'],
  judgment: 'colors',
  cause: 'hero-colors',
  routes: ['/'],
  producer: 'dev-assemble-batch',
};

test('a rendered_review finding carrying cause, a listed judgment and routes is accepted', () => {
  const checks = {
    unit_id: 'index',
    kind: 'failing_checks',
    path: 'index.astro',
    items: ['script check item'],
  };
  const { r, outAbs } = runEmit(
    { ...RENDER_BASE, verdict: 'fail', findings: [VALID_RENDERED, checks] },
    'cause-accept',
  );
  expect(r.code === 0, 'a valid cause-shaped entry must emit: ' + r.stderr).toBe(true);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual([VALID_RENDERED, checks]);
  // Other kinds on the same route stay validated as before.
  expect(envelope.repairs[1].kind).toBe('failing_checks');
});

test('emit refuses rendered_review findings missing cause, empty routes or an unlisted judgment, naming the entry', () => {
  const cases: { name: string; mutate: (f: Record<string, unknown>) => Record<string, unknown>; needle: RegExp }[] = [
    {
      name: 'missing cause',
      mutate: (f) => {
        const m = { ...f };
        delete m.cause;
        return m;
      },
      needle: /finding\[0\].*cause/,
    },
    {
      name: 'empty routes',
      mutate: (f) => ({ ...f, routes: [] }),
      needle: /finding\[0\].*routes/,
    },
    {
      name: 'judgment outside the exported list',
      mutate: (f) => ({ ...f, judgment: 'not-a-judgment' }),
      needle: /finding\[0\].*judgment/,
    },
  ];
  for (const { name, mutate, needle } of cases) {
    const { r, outAbs } = runEmit(
      { ...RENDER_BASE, verdict: 'fail', findings: [mutate(VALID_RENDERED)] },
      'cause-refuse-' + name.replace(/\W+/g, '-'),
    );
    expect(r.code === 1, name + ': expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
    expect(needle.test(r.stderr), name + ': stderr must name the entry index and field: ' + r.stderr).toBe(true);
    expect(fs.existsSync(outAbs), name + ': no envelope may be written').toBe(false);
  }
});

const SANCTIONS_FILE = path.join(scratch.root, '.spec', 'sanctions.yaml');
function writeSanctions(entries: Record<string, unknown>[]): void {
  fs.mkdirSync(path.dirname(SANCTIONS_FILE), { recursive: true });
  const rows = entries
    .map((e) =>
      '  - rule_id: ' + String(e.rule_id) + '\n' +
      '    scope: "' + String(e.scope) + '"\n' +
      '    authority: "' + String(e.authority) + '"\n' +
      '    justification: "' + String(e.justification) + '"\n' +
      '    date: "' + String(e.date) + '"')
    .join('\n');
  fs.writeFileSync(SANCTIONS_FILE, '$schema: sanctions-v1\nsanctions:\n' + rows + '\n');
}
function clearSanctions(): void {
  fs.rmSync(SANCTIONS_FILE, { force: true });
}

const REVIEW_RULE_ID = 'verify/finished-site-review';
const SANCTIONED_OP = {
  unit_id: 'site-review:kept-layout',
  kind: 'rendered_review',
  path: '/404.html',
  items: ['kept-layout: status-page on /404.html'],
  judgment: 'status-page',
  cause: 'kept-layout',
  routes: ['/404.html'],
  producer: 'operator',
};
const UNSANCTIONED_OP = {
  unit_id: 'core-pages/pricing.md',
  kind: 'rendered_review',
  path: 'core-pages/pricing.md',
  items: ['nit-copy: rhythm on /pricing, /about'],
  judgment: 'rhythm',
  cause: 'nit-copy',
  routes: ['/pricing', '/about'],
  producer: 'operator',
};

test('a passing review reports its sanctioned batch cause once', () => {
  writeSanctions([{
    rule_id: REVIEW_RULE_ID,
    scope: VALID_RENDERED.cause,
    authority: 'operator',
    justification: 'Keep the approved layout.',
    date: '2026-11-23',
  }]);
  try {
    const { r, outAbs } = runEmit(
      { ...RENDER_BASE, verdict: 'pass', findings: [VALID_RENDERED] },
      'cause-sanction-batch-pass',
    );
    expect(r.code, r.stderr).toBe(0);
    const sanctionLines = r.stdout.split('\n').filter((line) =>
      line.startsWith('WARN:') || line.startsWith('UNUSED_SANCTION:'));
    expect(sanctionLines).toEqual([`WARN:${REVIEW_RULE_ID}:${VALID_RENDERED.cause}`]);
    const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
    expect(envelope.repairs).toEqual([]);
    expect(envelope.operator_dispositions).toBeUndefined();
  } finally {
    clearSanctions();
  }
});

test('a sanctioned cause prints one WARN line and enters no envelope list; unsanctioned causes print a commented register entry', () => {
  writeSanctions([
    { rule_id: REVIEW_RULE_ID, scope: 'kept-layout', authority: 'operator 2026-11-23', justification: 'Kept on purpose', date: '2026-11-23' },
    { rule_id: REVIEW_RULE_ID, scope: 'retired-cause', authority: 'operator 2026-11-23', justification: 'Nothing refers to it', date: '2026-11-23' },
    { rule_id: 'other-rule', scope: 'nit-copy', authority: 'other gate', justification: 'Foreign rule, must not match', date: '2026-11-23' },
  ]);
  try {
    // A batch entry for the sanctioned cause leaves repairs[] too.
    const batchSanctioned = { ...VALID_RENDERED, cause: 'kept-layout' };
    const { r, outAbs } = runEmit(
      { ...RENDER_BASE, verdict: 'fail', findings: [SANCTIONED_OP, UNSANCTIONED_OP, batchSanctioned] },
      'cause-sanctions',
    );
    expect(r.code === 0, 'emit must succeed: ' + r.stderr).toBe(true);
    const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
    expect(envelope.repairs).toEqual([]);
    expect(envelope.operator_dispositions ?? []).toEqual([UNSANCTIONED_OP]);

    const out = r.stdout;
    const warnLines = out.split('\n').filter((l) => l.startsWith('WARN:') && l.includes('kept-layout'));
    expect(warnLines.length, 'exactly one WARN for the sanctioned cause: ' + out).toBe(1);
    // One decision block per unsanctioned operator cause, printed once even
    // though that cause could bind several units; page count is the union of
    // the cause's routes.
    const decisionLines = out.split('\n').filter((l) => l.includes('OPERATOR_DECISION:'));
    expect(decisionLines.length, 'one per-cause decision line: ' + out).toBe(1);
    expect(decisionLines[0]).toContain('nit-copy');
    expect(decisionLines[0], 'page count is the cause route union: ' + decisionLines[0]).toContain('2');
    // No decision line for the sanctioned cause.
    expect(decisionLines.some((l) => l.includes('kept-layout'))).toBe(false);
    // The paste-ready entry: every REQUIRED_FIELDS key present as a
    // commented YAML line, rule_id and scope prefilled.
    const commented = out.split('\n').filter((l) => l.trimStart().startsWith('#'));
    const fields = ['rule_id', 'scope', 'authority', 'justification', 'date'];
    const entry = fields.map((f) => commented.find((l) => l.includes(f + ':')));
    for (const [i, field] of fields.entries()) {
      expect(entry[i], 'commented entry carries ' + field + ': ' + out).toBeTruthy();
    }
    expect(entry[1]!.includes('nit-copy'), 'scope prefilled with the cause: ' + out).toBe(true);
    expect(entry[0]!.includes(REVIEW_RULE_ID), 'rule_id prefilled: ' + out).toBe(true);
    // Uncommented-and-unfilled, the pasted entry still loads: non-empty
    // placeholders satisfy loadSanctions for every register consumer.
    const paste = (entry as string[])
      .map((l) => l.trimStart().replace(/^# ?/, ''))
      .map((l) => (l.startsWith(' ') ? l : '  ' + l))
      .join('\n');
    fs.writeFileSync(SANCTIONS_FILE, '$schema: sanctions-v1\nsanctions:\n' + paste + '\n');
    const check = run(['node', path.join(scriptsDir, '../libraries/sanctions-register/index.js'), 'check',
      '--rule-id', REVIEW_RULE_ID, '--scope', 'nit-copy']);
    expect(check.code, 'the pasted unfilled entry loads and matches: ' + check.stderr).toBe(0);
    expect(check.stderr.includes('SANCTIONS_REGISTER_INVALID'), 'unfilled paste never invalidates the register: ' + check.stderr).toBe(false);
    // A sanction no finding refers to is printed unused.
    expect(out.split('\n').some((l) => l.startsWith('UNUSED_SANCTION:') && l.includes('retired-cause')),
      'unused sanction printed: ' + out).toBe(true);
    expect(out.split('\n').some((l) => l.startsWith('UNUSED_SANCTION:') && l.includes('kept-layout')),
      'a matched sanction is not unused: ' + out).toBe(false);
    // The foreign rule is never touched.
    expect(out.includes('other-rule'), 'foreign rule_id never referenced: ' + out).toBe(false);
  } finally {
    clearSanctions();
  }
});

test('an open operator cause counts distinct routes across assembly and operator entries', () => {
  const assembly = {
    ...VALID_RENDERED,
    items: ['hero-colors: colors on /, /services'],
    routes: ['/', '/services'],
  };
  const finalize = {
    ...SANCTIONED_OP,
    unit_id: 'site-review:hero-colors',
    cause: assembly.cause,
    judgment: assembly.judgment,
    items: ['hero-colors: colors on /404.html'],
  };
  const composition = {
    ...UNSANCTIONED_OP,
    unit_id: 'services',
    path: 'templates/services.json',
    cause: assembly.cause,
    judgment: assembly.judgment,
    items: ['hero-colors: colors on /services, /pricing'],
    routes: ['/services', '/pricing'],
  };
  const { r, outAbs } = runEmit(
    { ...RENDER_BASE, verdict: 'fail', findings: [assembly, finalize, composition] },
    'mixed-binding-cause',
  );
  expect(r.code, r.stderr).toBe(0);
  expect(r.stdout.split('\n').filter((line) => line.startsWith('OPERATOR_DECISION:')))
    .toEqual(['OPERATOR_DECISION:hero-colors:4 pages']);
  const envelope = JSON.parse(fs.readFileSync(outAbs, 'utf8'));
  expect(envelope.repairs).toEqual([assembly]);
  expect(envelope.operator_dispositions).toEqual([finalize, composition]);
});

test('a malformed register fails the rendered-review emit with no envelope; other routes never load it', () => {
  fs.mkdirSync(path.dirname(SANCTIONS_FILE), { recursive: true });
  fs.writeFileSync(SANCTIONS_FILE, '$schema: sanctions-v1\nsanctions:\n  - rule_id: x\n    scope: y\n');
  try {
    const render = runEmit(
      { ...RENDER_BASE, verdict: 'fail', findings: [VALID_RENDERED] },
      'cause-bad-register',
    );
    expect(render.r.code === 1, 'a malformed register must fail emit, got ' + render.r.code + ': ' + render.r.stderr).toBe(true);
    expect(render.r.stderr.includes('SANCTIONS_REGISTER_INVALID'), 'stderr names the register error: ' + render.r.stderr).toBe(true);
    expect(fs.existsSync(render.outAbs), 'no envelope on a malformed register').toBe(false);
    const other = runEmit(
      { route: 'content-verify', verdict: 'pass', blueprint: 'bp-cq', output_dir: rootRef('cause/cq-out'), gate_handoff_id: 'gate-cq-other', findings: [] },
      'cause-bad-register-other',
    );
    expect(other.r.code === 0, 'other routes never load the register: ' + other.r.stderr).toBe(true);
  } finally {
    clearSanctions();
  }
});

// script-outcome-sidecar: the repair lane reads the gate outcome through the
// sidecar when one exists. Helpers mirror the writeLogFacts output shape: a
// free-body log plus <log>.facts.yaml stamped with the gate handoff id.
function writeSidecarLog(relPath: string, body: string, facts: Record<string, unknown>): void {
  writeFixture(relPath, body);
  const yamlLines = Object.entries(facts).map(([key, value]) => key + ': ' + String(value));
  writeFixture(relPath + '.facts.yaml', yamlLines.join('\n') + '\n');
}

test('sidecar: a DONE sidecar lets repair dispatch although the log body carries residue text and a HALT line', () => {
  const sideLog = rootRef('logs/script-done.md');
  writeFixture('repair-out-sidecar/u.md', '# unit on disk\n');
  writeFixture('specs/sidecar1.md', '# spec\n');
  writeSidecarLog('logs/script-done.md',
    '# content-verify\n\n## Summary\n\nverdict: fail\n\ncoverage:\n  residue: [agent residue note]\nHALT: AGENT_PROSE_LINE\n',
    { skill: 'test-verify', result: 'DONE', coverage: 'complete', handoff_id: 'gate-sidecar' });
  const handoff = gateHandoff('gate-sidecar', sideLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out-sidecar'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-sidecar',
    repairs: [{ unit_id: 'sidecar1', path: 'u.md', spec_path: rootRef('specs/sidecar1.md'), source_paths: [], kind: 'violations', items: [{ rule: 'no-fluff' }] }],
  });
  const dir = path.join(fixtureRoot, 'handoffs-sidecar');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 0, 'sidecar DONE must dispatch despite body residue/HALT text, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 1, 'one repair handoff should be emitted, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('sidecar: deleting the sidecar re-blocks the same edit with GATE_LOG_HALTED', () => {
  const sideLog = rootRef('logs/script-done-nosidecar.md');
  writeFixture('repair-out-sidecar2/u.md', '# unit on disk\n');
  writeFixture('specs/sidecar2.md', '# spec\n');
  writeSidecarLog('logs/script-done-nosidecar.md',
    '# content-verify\n\nHALT: AGENT_PROSE_LINE\n',
    { skill: 'test-verify', result: 'DONE', coverage: 'complete', handoff_id: 'gate-nosidecar' });
  fs.rmSync(path.join(fixtureRoot, 'logs/script-done-nosidecar.md.facts.yaml'), { force: true });
  const handoff = gateHandoff('gate-nosidecar', sideLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out-sidecar2'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-nosidecar',
    repairs: [{ unit_id: 'sidecar2', path: 'u.md', spec_path: rootRef('specs/sidecar2.md'), kind: 'violations', items: [{ rule: 'no-fluff' }] }],
  });
  const dir = path.join(fixtureRoot, 'handoffs-nosidecar');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'without the sidecar the HALT body line must refuse, got ' + r.code + ': ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_HALTED:' + sideLog), 'stderr names the log: ' + r.stderr).toBe(true);
});

test('sidecar: a FAILED sidecar refuses repair with GATE_LOG_HALTED even though the body is clean prose', () => {
  const sideLog = rootRef('logs/script-failed.md');
  writeSidecarLog('logs/script-failed.md',
    '# content-verify\n\n## Summary\n\nhalt_detail: VERIFY_INPUT_FAILURE: site-1\n',
    { skill: 'test-verify', result: 'FAILED', coverage: 'complete', handoff_id: 'gate-sfailed' });
  const handoff = gateHandoff('gate-sfailed', sideLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-sfailed',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-sfailed');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_HALTED:' + sideLog), 'stderr must name the log path: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('sidecar: a residue sidecar refuses repair with GATE_LOG_HALTED', () => {
  const sideLog = rootRef('logs/script-residue.md');
  writeSidecarLog('logs/script-residue.md',
    '# content-verify\n',
    { skill: 'test-verify', result: 'PARTIAL', coverage: '{ residue: [uncovered obligation] }', handoff_id: 'gate-sresidue' });
  const handoff = gateHandoff('gate-sresidue', sideLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-sresidue',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-sresidue');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_LOG_HALTED:' + sideLog), 'stderr must name the log path: ' + r.stderr).toBe(true);
});

test('write-review refuses a capture_id mismatch and a missing manifest, leaving the earlier review untouched', () => {
  const runWriteReview = (handoffFile: string, review: Record<string, unknown>): { code: number; out: string } => {
    const r = spawnSync('bun', [gateRepairs, 'write-review', rel(handoffFile)], {
      cwd: scratch.root, encoding: 'utf8', input: JSON.stringify(review),
      env: { ...process.env, CLAUDE_PROJECT_DIR: scratch.root, TAMDOMA_TEST_SPEC_ROOT: path.join(scratch.root, '.spec') },
    });
    return { code: r.status ?? 1, out: (r.stdout?.toString() ?? '') + (r.stderr?.toString() ?? '') };
  };
  const seedReview = (logRel: string, manifestId: string | null, sentinel: string | null): string => {
    const reviewPath = path.join(fixtureRoot, path.dirname(logRel), 'site-review', 'site-review.json');
    fs.mkdirSync(path.dirname(reviewPath), { recursive: true });
    if (sentinel !== null) fs.writeFileSync(reviewPath, sentinel);
    if (manifestId !== null) {
      const manifestPath = path.join(path.dirname(reviewPath), 'capture', 'capture-manifest.json');
      fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
      fs.writeFileSync(manifestPath, JSON.stringify({ capture_id: manifestId }) + '\n');
    }
    return reviewPath;
  };
  const sentinel = 'EARLIER-REVIEW\n';
  const mismatchLog = 'write-review/mismatch/run.md';
  const mismatchPath = seedReview(mismatchLog, 'capture-a', sentinel);
  const mismatch = runWriteReview(gateHandoff('gate-wr-mismatch', rootRef(mismatchLog)), { capture_id: 'capture-b', result: 'pass' });
  expect(mismatch.code !== 0, 'mismatched capture_id must exit non-zero, got 0: ' + mismatch.out).toBe(true);
  expect(mismatch.out.includes('capture-a'), 'refusal names the manifest capture_id: ' + mismatch.out).toBe(true);
  expect(mismatch.out.includes('capture-b'), 'refusal names the review capture_id: ' + mismatch.out).toBe(true);
  expect(fs.readFileSync(mismatchPath, 'utf8') === sentinel, 'earlier review untouched on mismatch').toBe(true);

  const missingLog = 'write-review/missing/run.md';
  const missingPath = seedReview(missingLog, null, sentinel);
  const missing = runWriteReview(gateHandoff('gate-wr-missing', rootRef(missingLog)), { capture_id: 'capture-a', result: 'pass' });
  expect(missing.code !== 0, 'missing manifest must exit non-zero, got 0: ' + missing.out).toBe(true);
  expect(missing.out.includes(path.join('capture', 'capture-manifest.json')), 'refusal names the missing manifest path: ' + missing.out).toBe(true);
  expect(fs.readFileSync(missingPath, 'utf8') === sentinel, 'earlier review untouched on missing manifest').toBe(true);
});

test('sidecar: a handoff-id-mismatched sidecar refuses the read naming both ids', () => {
  const sideLog = rootRef('logs/script-mismatched.md');
  writeSidecarLog('logs/script-mismatched.md',
    '# content-verify\n',
    { skill: 'test-verify', result: 'DONE', coverage: 'complete', handoff_id: 'gate-OLD-attempt' });
  const handoff = gateHandoff('gate-mismatched', sideLog);
  const env = boundRepairs(handoff, {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    gate_handoff_id: 'gate-mismatched',
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-mismatched');
  const r = runRepair(env, handoff, dir);
  expect(r.code !== 0, 'mismatched sidecar must not dispatch, got exit 0').toBe(true);
  const out = r.stderr + r.stdout;
  expect(out.includes('gate-OLD-attempt'), 'output names the sidecar id: ' + out).toBe(true);
  expect(out.includes('gate-mismatched'), 'output names the dispatch id: ' + out).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});
