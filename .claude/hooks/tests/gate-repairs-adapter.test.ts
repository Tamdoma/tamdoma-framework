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
 *   halted gate log, missing gate_handoff_id, plus the matching
 *   empty-repairs acceptance (exit 0, zero handoffs)
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';

const repoRoot = path.resolve(__dirname, '../../..');
const scriptsDir = path.join(repoRoot, '.claude/skills/_shared/scripts');
const gateRepairs = path.join(scriptsDir, 'gate-repairs.ts');
const batchLane = path.join(scriptsDir, 'batch-lane.ts');

const fixtureRoot = path.join(repoRoot, '.temp/gate-repairs-adapter-test');
const OBJECTIVE = 'Repair the failed units.\n';
const SKILL = 'write-batch';
const PHASE = 'test-phase';
const LOG_DIR = '.spec/testing/logs/write-batch';

interface RunResult { code: number; stdout: string; stderr: string }

function run(cmd: string[]): RunResult {
  const proc = Bun.spawnSync(cmd, { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function writeFixture(rel: string, content: string): string {
  const file = path.join(fixtureRoot, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

const rel = (p: string): string => path.relative(repoRoot, p);
const rootRef = (relPath: string): string => '/' + path.relative(repoRoot, path.join(fixtureRoot, relPath));

function emittedIn(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

fs.rmSync(fixtureRoot, { recursive: true, force: true });
fs.mkdirSync(fixtureRoot, { recursive: true });
writeFixture('objective.txt', OBJECTIVE);
writeFixture('logs/complete-old.md', '# gate run (old round)\n\n## Summary\nAll units checked.\n');
writeFixture('logs/complete-new.md', '# gate run (new round)\n\n## Summary\nAll units checked.\n');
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

function gateHandoff(id: string, logPath: string): string {
  return writeJson('gate-handoff', { id, outputs: { log_path: logPath } });
}

function runRepair(envFile: string, handoffFile: string, dir: string): RunResult {
  return run(['bun', batchLane, 'repair',
    rel(envFile),
    rel(dir),
    'grapfx', '2',
    rel(path.join(fixtureRoot, 'objective.txt')),
    LOG_DIR, PHASE, SKILL,
    rel(handoffFile)]);
}

const ROUTES: { route: string; kinds: string[] }[] = [
  { route: 'content-writing-verify', kinds: ['missing_sections', 'violations'] },
  { route: 'content-quality-check', kinds: ['violations'] },
  { route: 'development-foundation-verify', kinds: ['missing_fields'] },
  { route: 'development-render-verify', kinds: ['failing_checks'] },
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

test('unmappable finding exits 1 naming route, code and unit, and writes no file', () => {
  const doc = {
    route: 'content-quality-check',
    verdict: 'fail',
    blueprint: 'bp-cq',
    output_dir: rootRef('unmappable/out'),
    gate_handoff_id: 'gate-cq',
    findings: [{ unit_id: 'umap1', kind: 'not-a-kind', path: 'u.md', items: ['x'] }],
  };
  const { r, outAbs } = runEmit(doc, 'unmappable');
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('UNMAPPABLE_FINDING:content-quality-check:not-a-kind:umap1'), 'stderr must name route/code/unit: ' + r.stderr).toBe(true);
  expect(fs.existsSync(outAbs), 'no repairs file may be written').toBe(false);
});

test('repair refuses a stale envelope against a newer gate handoff even though the old log is valid', () => {
  const oldLog = rootRef('logs/complete-old.md');
  const newLog = rootRef('logs/complete-new.md');
  const oldHandoff = gateHandoff('gate-old', oldLog);
  const newHandoff = gateHandoff('gate-new', newLog);
  writeFixture('repair-out/u.md', '# stale1 on disk\n');
  const env = writeJson('repairs-env', {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    units_per_batch: 2,
    gate_handoff_id: 'gate-old',
    repairs: [{ unit_id: 'stale1', path: 'u.md', spec_path: rootRef('specs/stale1.md'), kind: 'violations', items: [{ rule: 'no-fluff' }] }],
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
  const env = writeJson('repairs-env', {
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
  const env = writeJson('repairs-env', {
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

test('repair refuses an envelope without gate_handoff_id', () => {
  const handoff = gateHandoff('gate-any', rootRef('logs/complete-old.md'));
  const env = writeJson('repairs-env', {
    blueprint: 'bp',
    output_dir: rootRef('repair-out'),
    repairs: [],
  });
  const dir = path.join(fixtureRoot, 'handoffs-noid');
  const r = runRepair(env, handoff, dir);
  expect(r.code === 1, 'expected exit 1, got ' + r.code + ': ' + r.stdout + ' ' + r.stderr).toBe(true);
  expect(r.stderr.includes('GATE_HANDOFF_ID_MISSING'), 'stderr must carry the refusal code: ' + r.stderr).toBe(true);
  expect(emittedIn(dir).length === 0, 'no handoff may exist, got: ' + emittedIn(dir).join(', ')).toBe(true);
});

test('repair accepts a matching empty-repairs envelope and emits zero handoffs', () => {
  const handoff = gateHandoff('gate-ok', rootRef('logs/complete-old.md'));
  const env = writeJson('repairs-env', {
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
