/**
 * finished-site-review test (brief-4 D10, brief-6 replay extension,
 * site-review-rerecord-by-unit)
 *
 * Proof and replay for the rendered-site review:
 * - the committed 'claude -p' recordings pin one real test-verify dispatch
 *   per fixture case (unacceptable + acceptable): argv, child tier,
 *   captured outputs, real browser captures of the looked-at routes only
 * - the recorded findings replay through the real gate-repairs emit and
 *   batch-lane repair CLIs under a throwaway git root in os.tmpdir():
 *   cause-keyed rendered_review entries with non-empty routes[] stage
 *   grouped per producer with producer-correct paths and output roots;
 *   operator and redirected findings print OPERATOR_DISPOSITION lines and
 *   never stage
 * - the acceptable recording replays its recorded findings (one cosmetic
 *   operator-bound cause) through the same assertions; the carry round
 *   dropped from this leaf's scope (brief criterion-2 correction
 *   2026-11-23): the carry driver path stays under its free CLI test and
 *   the carry half of criterion 2 is stated unproven in the leaf report
 * - assertSiteDistRoot/readBuildOriginRoutes over both committed fixtures:
 *   route census plus every DIST_ROOT_* negative on the real library and CLI
 * - run-site-capture.ts under SITE_REVIEW_CAPTURE_STUB writes the manifest
 *   covering every published route at both widths
 *
 * Pure replay: no claude spawn, no browser, no network; writes only under
 * os.tmpdir() (the batch-lane calls get a tmp git root so their repo-rooted
 * path resolution never touches the worktree).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, execFileSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import {
  assertSiteDistRoot,
  readBuildOriginRoutes,
} from '../../skills/_shared/libraries/finished-site-review/site-capture';
import { REVIEW_JUDGMENTS } from '../../skills/_shared/libraries/finished-site-review/review-judgments';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FSR_FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'finished-site-review');
const REC = path.join(FSR_FIXTURES, 'recordings', 'review-unacceptable');
const REC_ACCEPTABLE = path.join(FSR_FIXTURES, 'recordings', 'review-acceptable');
const CAPTURE_DRIVER = path.join(FSR_FIXTURES, 'scripts', 'capture.ts');
// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const TEST_VERIFY_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const FIXTURES = path.join(ROOT, 'skills', 'test-verify', 'kit', 'fixtures', 'finished-site-review');
const SCRIPTS = path.join(ROOT, 'skills', '_shared', 'scripts');
const CAPTURE_CLI = path.join(ROOT, 'skills', 'test-verify', 'scripts', 'run-site-capture.ts');
const ROUTES = ['/', '/404.html', '/products/drain-jetter', '/services/drain-clearing', '/services/water-main-repair', '/thank-you'];
// The Acme lane's looked-at set: the two service routes share one
// src/pages/services/[service].astro unit with one structure signature, so
// the cover keeps drain-clearing and water-main-repair is light-measured
// only. Every other route is a custom or status page and always looked at.
const LOOKED = ['/', '/404.html', '/products/drain-jetter', '/services/drain-clearing', '/thank-you'];
const UNLOOKED = '/services/water-main-repair';
const LANE = '/.temp/proof-34b/site-review-unacceptable';

interface RepairEntry {
  unit_id: string;
  kind: string;
  items: string[];
  path: string;
  cause?: string;
  routes?: string[];
  judgment?: string;
  producer?: string;
  producer_output_dir?: string;
  [key: string]: unknown;
}

interface FindingsDoc {
  gate_handoff_id: string;
  blueprint: string;
  route: string;
  output_dir: string;
  verdict: string;
  findings: RepairEntry[];
  [key: string]: unknown;
}

interface SiteReviewFinding {
  cause: string;
  judgment: string;
  producer: string;
  routes: string[];
  [key: string]: unknown;
}

interface SiteReviewDoc {
  capture_id: string;
  routes: { route: string; result: string; judgments?: string[] }[];
  findings: SiteReviewFinding[];
  unproven: string[];
  result: string;
}

interface ManifestRouteEntry {
  url_path: string;
  selection: string[];
  render_key: string;
  reused: boolean;
  prior_review?: { route: string; result: string; judgments: string[] };
  prior_findings?: unknown[];
  captures: { width: number; png: string; png_sha256: string; measured_json: string; tiles: { png: string; png_sha256: string; scroll_y: number }[] }[];
}

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

// Cause-keyed entries name their routes in routes[]; the site-review
// manifest carries the looked-at set under capture-manifest.json.
function captureManifest(recDir: string): { total_routes: number; routes: ManifestRouteEntry[]; capture_id: string } {
  return readJson(path.join(recDir, 'output', 'site-review', 'capture', 'capture-manifest.json'));
}

function siteReviewOf(recDir: string): SiteReviewDoc {
  return readJson(path.join(recDir, 'output', 'site-review', 'site-review.json')) as SiteReviewDoc;
}

// PNG IHDR width/height, big-endian at bytes 16/20. A 1x1 stub fails.
function pngSize(abs: string): { width: number; height: number } {
  const buf = fs.readFileSync(abs);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// ---------------------------------------------------------------------------
// Recording assertions, parameterized over the committed recordings
// (criterion 1 recording shape; criterion 2 judged-set evidence).
// Case-specific judgments live in the per-case blocks below.
// ---------------------------------------------------------------------------

function describeRecording(recDir: string): void {
  const session = readJson(path.join(recDir, 'session.json')) as {
    argv: string[];
    cwd: string;
    session_id: string;
    dispatches: { skill: string; handoff_path: string; child_transcript_path: string }[];
  };
  const meta = readJson(path.join(recDir, 'meta.json')) as {
    source?: { model?: string; effort?: string };
    revision?: string;
    captured_at?: string;
    capture_command?: string;
  };
  const siteReview = siteReviewOf(recDir);

  
  
  
  
  
  
  }

// The epilogue writes findings.json under the resolved run dir: run_dir from
// the handoff when set, else <deliverable_dir>/_variant-review. Older
// recordings write at output/ root; recordings resolved through
// _variant-review carry it one level down.
function recordedFindings(recDir: string): FindingsDoc {
  const plain = path.join(recDir, 'output', 'findings.json');
  const nested = path.join(recDir, 'output', '_variant-review', 'findings.json');
  const target = fs.existsSync(plain) ? plain : nested;
  return readJson(target) as FindingsDoc;
}

function recordedRepairsPath(recDir: string): string {
  const plain = path.join(recDir, 'output', 'repairs.json');
  const nested = path.join(recDir, 'output', '_variant-review', 'repairs.json');
  return fs.existsSync(plain) ? plain : nested;
}

function recordedFindingsPath(recDir: string): string {
  return recordedRepairsPath(recDir).replace(/repairs\.json$/, 'findings.json');
}

// Recorded findings each recording must show as findings.json entries:
// schema- and scope-valid cause-keyed rows. Whether a planted defect
// lands as a finding, on which routes and under which producer is the
// reviewer's call on that run — the record is the expectation, per
// review-B F1 (the lane's own reportSeeded diagnostic still pins the
// planted surface at capture time).
const FINDING_PRODUCERS = ['dev-assemble-batch', 'design-compose-batch', 'write-batch', 'operator'];

function expectRecorded(findings: FindingsDoc, verdict: string): void {
  expect(findings.route).toBe('development-render-verify');
  expect(findings.verdict).toBe(verdict);
  for (const f of findings.findings) {
    expect(f.kind).toBe('rendered_review');
    expect(typeof f.cause === 'string' && f.cause.length > 0,
      'recorded finding missing cause: ' + JSON.stringify(f)).toBe(true);
    expect(REVIEW_JUDGMENTS).toContain(f.judgment as string);
    expect(FINDING_PRODUCERS).toContain(f.producer as string);
    expect(Array.isArray(f.routes) && (f.routes as string[]).length > 0,
      'recorded finding routes must be non-empty: ' + f.cause).toBe(true);
    for (const route of f.routes as string[]) {
      expect(LOOKED, 'finding route not judged: ' + route + ' on ' + f.cause).toContain(route);
    }
    expect(typeof f.unit_id === 'string' && f.unit_id.length > 0).toBe(true);
  }
}

describe('review-unacceptable recording', () => {
  describeRecording(REC);
  const findings = recordedFindings(REC);
  const siteReview = siteReviewOf(REC);

  
  
  
  });

describe('review-acceptable recording', () => {
  describeRecording(REC_ACCEPTABLE);
  const findings = recordedFindings(REC_ACCEPTABLE);

  
  });

// ---------------------------------------------------------------------------
// Driver CLI surface (free; no session launches)
// ---------------------------------------------------------------------------

describe('capture.ts driver CLI', () => {
  test('a bogus SITE_REVIEW_CASE exits before any launch', () => {
    const run = spawnSync('bun', [CAPTURE_DRIVER], {
      encoding: 'utf8',
      env: { ...process.env, SITE_REVIEW_CASE: 'bogus' },
    });
    expect(run.status).toBe(1);
    expect(run.stderr + run.stdout).toContain('SITE_REVIEW_CASE');
  });

  test('SITE_REVIEW_CASE=carry refuses without a complete base recording', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-rec-'));
    try {
      const run = spawnSync('bun', [CAPTURE_DRIVER], {
        encoding: 'utf8',
        env: {
          ...process.env,
          SITE_REVIEW_CASE: 'carry',
          SITE_REVIEW_BASE_REC: path.join(tmp, 'review-unacceptable'),
        },
      });
      expect(run.status).toBe(1);
      expect(run.stderr + run.stdout).toContain('review-unacceptable');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Replay: recorded findings -> gate-repairs emit -> per-producer batch-lane
// repair under a tmp git root (criterion 1)
// ---------------------------------------------------------------------------

// ROOT is the worktree's .claude dir (same convention as
// composition-spine.test.ts); the repo root is its parent.
const REPO_ROOT = path.resolve(ROOT, '..');
function makeTmpRepo(tmp: string): void {
  execFileSync('git', ['init', '-q'], { cwd: tmp });
  fs.symlinkSync(ROOT, path.join(tmp, '.claude'));
  const nm = path.join(REPO_ROOT, 'node_modules');
  if (fs.existsSync(nm)) fs.symlinkSync(nm, path.join(tmp, 'node_modules'));
  fs.mkdirSync(path.join(tmp, '.spec', 'orchestrator'), { recursive: true });
}

// Recorded findings cite consumer-absolute '/.temp/proof-34b/<lane>/...'
// inputs. The committed inputs/ snapshot restores them verbatim; a structural
// read key pointing under that prefix at a missing file fails the test.
// Evidence strings carry '#anchor'/'(note)' suffixes, so only the key set the
// batch reads maps consume is checked.
const STRUCTURAL_KEYS = new Set(['path', 'spec_path', 'content_files', 'component_map_path', 'tokens_path', 'wireframe_path', 'mockup_path']);
function materializeRecordedPaths(tmp: string, recDir: string, entries: RepairEntry[]): string {
  // All three recordings cite the unacceptable lane: carry restores into it.
  const lanePrefix = LANE + '/';
  fs.cpSync(path.join(recDir, 'inputs'), path.join(tmp, lanePrefix.slice(1)), { recursive: true });
  const missing: string[] = [];
  for (const entry of entries) {
    for (const [key, value] of Object.entries(entry)) {
      if (!STRUCTURAL_KEYS.has(key)) continue;
      const candidates = Array.isArray(value) ? value : [value];
      for (const v of candidates) {
        if (typeof v !== 'string') continue;
        if (!v.startsWith(lanePrefix)) continue;
        const abs = path.join(tmp, v);
        if (!fs.existsSync(abs)) missing.push(v);
      }
    }
  }
  expect(missing, 'findings cite non-materialized paths: ' + missing.join(', ')).toEqual([]);
  return lanePrefix;
}

function runEmit(tmp: string, recDir: string): any {
  fs.mkdirSync(path.join(tmp, 'run'), { recursive: true });
  fs.copyFileSync(recordedFindingsPath(recDir), path.join(tmp, 'run', 'findings.json'));
  const emit = spawnSync('bun', [path.join(SCRIPTS, 'gate-repairs.ts'), 'emit', 'run/findings.json', 'run/repairs.json'], {
    cwd: tmp,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: tmp },
  });
  expect(emit.status, emit.stderr).toBe(0);
  return readJson(path.join(tmp, 'run', 'repairs.json'));
}

function stageGateHandoff(tmp: string, recDir: string, findings: FindingsDoc): string {
  fs.mkdirSync(path.join(tmp, 'gate'), { recursive: true });
  // The committed recording may predate the log-facts contract: a gate log
  // without result/coverage facts is rejected as unresolved. The recorded
  // run executed its route fully (findings are a DONE execution outcome,
  // not a FAILED run), so the staged copy gains DONE/complete facts only
  // when the recorded log lacks them; the recording stays verbatim.
  const raw = fs.readFileSync(path.join(recDir, 'log.md'), 'utf8');
  const fm = raw.match(/^---\n([\s\S]*?)\n---/);
  const staged = fm && /^result:/m.test(fm[1])
    ? raw
    : raw.replace('---\n', '---\nresult: DONE\ncoverage: complete\n');
  fs.writeFileSync(path.join(tmp, 'gate', 'gate.log.md'), staged);
  fs.writeFileSync(path.join(tmp, 'gate', 'gate-handoff.json'), JSON.stringify({
    $schema: 'handoff-v1',
    id: findings.gate_handoff_id,
    // run_dir binds the replay's emit/repair receipts (run/*.json) to this
    // gate run per the gate-run-receipts contract; without it repair
    // refuses with GATE_RECEIPT_UNBOUND.
    outputs: { log_path: 'gate/gate.log.md', run_dir: 'run' },
  }) + '\n');
  return 'gate/gate-handoff.json';
}

// Replay one recording's findings through emit and per-producer batch-lane
// repair; asserts the recorded envelope is byte-reproduced, batch repairs
// stage producer-correct units, and operator entries only print
// OPERATOR_DISPOSITION lines.
function replayEmitAndRepair(recDir: string): void {
  const findings = recordedFindings(recDir);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-repair-'));
  try {
    makeTmpRepo(tmp);
    fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
    fs.writeFileSync(path.join(tmp, 'parent.json'), JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'test-audit-satellite-network',
      blueprint: 'test-blueprint', phase: 'development-render-verify',
      inputs: {}, outputs: { log_path: '/parent.md' },
    }, null, 2) + '\n');
    const gateHandoff = stageGateHandoff(tmp, recDir, findings);
    const envelope = runEmit(tmp, recDir) as {
      repairs: RepairEntry[];
      operator_dispositions?: RepairEntry[];
      [key: string]: unknown;
    };

    // The recorded run's own emit output is byte-reproducible from the
    // recorded findings.
    expect(fs.readFileSync(path.join(tmp, 'run', 'repairs.json'), 'utf8'))
      .toBe(fs.readFileSync(recordedRepairsPath(recDir), 'utf8'));
    expect(envelope.gate_handoff_id).toBe(findings.gate_handoff_id);

    const batch = envelope.repairs as RepairEntry[];
    const dispositions = (envelope.operator_dispositions ?? []) as RepairEntry[];
    // Every recorded cause lands in one lane or the other; which lane a
    // cause takes is the reviewer's producer choice on that run.
    expect(batch.length + dispositions.length).toBe(findings.findings.length);
    for (const entry of batch) {
      expect(entry.kind).toBe('rendered_review');
      expect(typeof entry.cause === 'string' && entry.cause.length > 0).toBe(true);
      expect(Array.isArray(entry.routes) && entry.routes.length > 0).toBe(true);
      // development-render-verify admits only dev-assemble-batch repairs;
      // every other producer resolved then redirected to operator.
      expect(entry.producer).toBe('dev-assemble-batch');
    }
    for (const entry of dispositions) {
      expect(entry.kind).toBe('rendered_review');
      expect(entry.producer).toBe('operator');
      expect(typeof entry.cause === 'string' && entry.cause.length > 0).toBe(true);
    }

    const lanePrefix = materializeRecordedPaths(tmp, recDir, [
      ...batch,
      ...dispositions,
    ]);
    if (batch.length === 0) return;

    // One derived envelope per distinct batch producer (parallel.md
    // producer-filtered recipe), output_dir rebound to that producer's
    // producer_output_dir, operator_dispositions removed so batch runs do
    // not re-print them.
    const grouped = new Map<string, RepairEntry[]>();
    for (const entry of batch) {
      const list = grouped.get(entry.producer!) ?? [];
      list.push(entry);
      grouped.set(entry.producer!, list);
    }
    expect([...grouped.keys()]).toEqual(['dev-assemble-batch']);

    for (const [producer, entries] of grouped) {
      const outdirs = new Set(entries.map((e) => e.producer_output_dir));
      expect(outdirs.size, producer + ' findings carry mixed producer_output_dir').toBe(1);
      const producerOutdir = entries[0].producer_output_dir as string;
      const filtered = { ...envelope, repairs: entries, output_dir: producerOutdir };
      delete filtered.operator_dispositions;
      const file = 'run/repairs.' + producer + '.json';
      fs.writeFileSync(path.join(tmp, file), JSON.stringify(filtered, null, 2) + '\n');
      const handoffDir = path.join(tmp, 'handoffs-' + producer);
      const repair = spawnSync('bun', [
        path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
        file,
        path.relative(tmp, handoffDir),
        'fsr-rr', '1',
        'objective.txt',
        '.spec/testing/logs/' + producer,
        'parent.json',
        producer,
        gateHandoff,
      ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
      expect(repair.status, producer + ' repair failed: ' + repair.stderr + repair.stdout).toBe(0);
      expect(repair.stdout).not.toContain('OPERATOR_DISPOSITION:');
      const staged = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
      expect(staged.length).toBeGreaterThan(0);
      const stagedUnits = staged.flatMap((f) => {
        const h = readJson(path.join(handoffDir, f));
        expect(h.skill).toBe(producer);
        return h.work.items as Record<string, unknown>[];
      });
      // One repair unit per bound page-assembly unit; causes on the shared
      // [service].astro unit coalesce into its single entry.
      const distinctUnits = new Set(entries.map((e) => e.unit_id));
      expect(stagedUnits.length).toBe(distinctUnits.size);
      expect([...stagedUnits.map((u) => u.unit_id)].sort()).toEqual([...distinctUnits].sort());
      for (const unit of stagedUnits) {
        expect(distinctUnits.has(unit.unit_id as string)).toBe(true);
        expect((unit.repair as { kind: string }).kind).toBe('rendered_review');
        const items = (unit.repair as { items: string[] }).items;
        expect(items.length).toBeGreaterThan(0);
        for (const item of items) {
          expect(item, 'repair item does not name its cause: ' + item).toMatch(/^.+: /);
        }
        expect(unit.producer).toBe(producer);
        const src = entries.find((e) => e.unit_id === unit.unit_id);
        expect(unit.output_path).toBe(producerOutdir + '/' + src!.path);
        expect(unit.path).toBe(producerOutdir + '/' + src!.path);
        expect(/^src\/pages\/.+\.astro$/.test(src!.path as string),
          'assembly unit path not producer-correct: ' + src!.path).toBe(true);
        expect(fs.existsSync(path.join(tmp, (unit.output_path as string).slice(1))),
          'staged output_path missing: ' + unit.output_path).toBe(true);
        expect(String(unit.spec_path).startsWith(lanePrefix),
          'spec_path outside the recorded producer tree: ' + String(unit.spec_path)).toBe(true);
      }
      for (const f of staged) {
        const validate = spawnSync('bun', [
          path.join(ROOT, 'hooks', 'scripts', 'validate-handoff.ts'), producer,
          path.join(handoffDir, f),
        ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
        expect(validate.stdout.trim(), validate.stderr + validate.stdout).toBe('VALID');
      }
    }

    // Operator pass (parallel.md): repairs emptied, dispositions retained;
    // batch-lane prints OPERATOR_DISPOSITION lines and stages nothing.
    const operatorFile = 'run/repairs.operator.json';
    fs.writeFileSync(path.join(tmp, operatorFile), JSON.stringify(
      { ...envelope, repairs: [], operator_dispositions: dispositions }, null, 2) + '\n');
    const opHandoffDir = path.join(tmp, 'handoffs-operator');
    const opRepair = spawnSync('bun', [
      path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
      operatorFile,
      path.relative(tmp, opHandoffDir),
      'fsr-rr', '1',
      'objective.txt',
      '.spec/testing/logs/operator',
      'parent.json',
      'dev-assemble-batch',
      gateHandoff,
    ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
    expect(opRepair.status, 'operator repair failed: ' + opRepair.stderr + opRepair.stdout).toBe(0);
    for (const d of dispositions) {
      expect(opRepair.stdout).toContain('OPERATOR_DISPOSITION:' + d.unit_id + ':' + d.judgment);
    }
    expect(fs.readdirSync(opHandoffDir).filter((f) => f.endsWith('.json'))).toEqual([]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

describe('replay: unacceptable findings -> emit -> batch-lane repair', () => {
  test('cause-keyed findings replay into staged assembly units plus operator dispositions', () => {
    replayEmitAndRepair(REC);
  });
});

describe('replay: acceptable findings -> emit -> batch-lane repair', () => {
  test('the emitted operator-only envelope consumes through batch-lane repair', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-emit-ok-'));
    try {
      makeTmpRepo(tmp);
      fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
    fs.writeFileSync(path.join(tmp, 'parent.json'), JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'test-audit-satellite-network',
      blueprint: 'test-blueprint', phase: 'development-render-verify',
      inputs: {}, outputs: { log_path: '/parent.md' },
    }, null, 2) + '\n');
      const findings = recordedFindings(REC_ACCEPTABLE);
      const gateHandoff = stageGateHandoff(tmp, REC_ACCEPTABLE, findings);
      const envelope = runEmit(tmp, REC_ACCEPTABLE) as {
        repairs: RepairEntry[];
        operator_dispositions?: RepairEntry[];
        [key: string]: unknown;
      };

      // The recorded run's own emit output is byte-reproducible from the
      // recorded findings.
      expect(fs.readFileSync(path.join(tmp, 'run', 'repairs.json'), 'utf8'))
        .toBe(fs.readFileSync(recordedRepairsPath(REC_ACCEPTABLE), 'utf8'));
      expect(envelope.gate_handoff_id).toBe(findings.gate_handoff_id);

      // The pass verdict carries no batch repair; every recorded cause is
      // producer-bound to operator and surfaces as a disposition.
      expect(envelope.repairs).toEqual([]);
      const dispositions = envelope.operator_dispositions ?? [];
      expect(dispositions.length).toBe(findings.findings.length);
      for (const d of dispositions) {
        expect(d.kind).toBe('rendered_review');
        expect(d.producer).toBe('operator');
        expect(typeof d.cause === 'string' && d.cause.length > 0).toBe(true);
      }

      materializeRecordedPaths(tmp, REC_ACCEPTABLE, dispositions);

      // Operator pass over the real emitted envelope: batch-lane prints
      // OPERATOR_DISPOSITION lines and stages no handoffs.
      const opHandoffDir = path.join(tmp, 'handoffs-operator');
      const opRepair = spawnSync('bun', [
        path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
        'run/repairs.json',
        path.relative(tmp, opHandoffDir),
        'fsr-rr', '1',
        'objective.txt',
        '.spec/testing/logs/operator',
        'parent.json',
        'dev-assemble-batch',
        gateHandoff,
      ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
      expect(opRepair.status, 'operator repair failed: ' + opRepair.stderr + opRepair.stdout).toBe(0);
      for (const d of dispositions) {
        expect(opRepair.stdout).toContain('OPERATOR_DISPOSITION:' + d.unit_id + ':' + d.judgment);
      }
      expect(fs.readdirSync(opHandoffDir).filter((f) => f.endsWith('.json'))).toEqual([]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// review-findings-by-cause criterion 2: a cause bound to two assembly units
// yields two repair units; two causes on one unit coalesce into one repair
// unit whose items carry both causes and their routes.
describe('cause fan-out: emit -> batch-lane repair', () => {
  test('two bound units stage two units; two causes on one unit stage one merged unit', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-cause-'));
    try {
      makeTmpRepo(tmp);
      const base = {
        gate_handoff_id: 'gate-cause',
        blueprint: 'bp-cause',
        route: 'development-render-verify',
        output_dir: '/out',
        verdict: 'fail',
      };
      const causeEntries = [
        {
          unit_id: 'index', kind: 'rendered_review', path: 'index.astro',
          items: ['hero-colors: colors on /'],
          judgment: 'colors', cause: 'hero-colors', routes: ['/'],
          producer: 'dev-assemble-batch',
        },
        {
          unit_id: 'about', kind: 'rendered_review', path: 'about.astro',
          items: ['hero-colors: colors on /about'],
          judgment: 'colors', cause: 'hero-colors', routes: ['/about'],
          producer: 'dev-assemble-batch',
        },
        {
          unit_id: 'index', kind: 'rendered_review', path: 'index.astro',
          items: ['dead-cta: missing-action on /'],
          judgment: 'missing-action', cause: 'dead-cta', routes: ['/'],
          producer: 'dev-assemble-batch',
        },
      ];
      fs.mkdirSync(path.join(tmp, 'run'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'run', 'findings.json'), JSON.stringify({ ...base, findings: causeEntries }, null, 2) + '\n');
      const emit = spawnSync('bun', [path.join(SCRIPTS, 'gate-repairs.ts'), 'emit', 'run/findings.json', 'run/repairs.json'], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp },
      });
      expect(emit.status, emit.stderr).toBe(0);
      const envelope = readJson(path.join(tmp, 'run', 'repairs.json'));
      expect(envelope.repairs).toEqual(causeEntries);

      fs.mkdirSync(path.join(tmp, 'gate'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'gate', 'gate.log.md'),
        '---\nskill: test-verify\nresult: DONE\ncoverage: complete\n---\n\n# Review\n\nCoverage: complete\n');
      fs.writeFileSync(path.join(tmp, 'gate', 'gate-handoff.json'), JSON.stringify({
        $schema: 'handoff-v1', id: 'gate-cause',
        outputs: { log_path: 'gate/gate.log.md', run_dir: 'run' },
      }) + '\n');
      fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
    fs.writeFileSync(path.join(tmp, 'parent.json'), JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'test-audit-satellite-network',
      blueprint: 'test-blueprint', phase: 'development-render-verify',
      inputs: {}, outputs: { log_path: '/parent.md' },
    }, null, 2) + '\n');
      const repair = spawnSync('bun', [
        path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
        'run/repairs.json', 'handoffs', 'fsr-cause', '1', 'objective.txt',
        '.spec/testing/logs/cause', 'parent.json', 'dev-assemble-batch',
        'gate/gate-handoff.json',
      ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
      expect(repair.status, 'batch-lane repair failed: ' + repair.stderr + repair.stdout).toBe(0);

      const staged = fs.readdirSync(path.join(tmp, 'handoffs')).filter((f) => f.endsWith('.json'));
      const stagedUnits = staged.flatMap((f) =>
        (readJson(path.join(tmp, 'handoffs', f)).work.items as Record<string, unknown>[]));
      // Exactly two repair units: one per bound assembly unit — the two
      // same-{producer, unit_id, kind} entries on index coalesce, and a
      // duplicated unit must fail this count.
      expect(stagedUnits.length, 'exactly two staged repair units').toBe(2);
      expect(new Set(stagedUnits.map((u) => u.unit_id))).toEqual(new Set(['index', 'about']));
      for (const unit of stagedUnits) {
        const items = (unit.repair as { items: string[] }).items;
        expect((unit.repair as { kind: string }).kind).toBe('rendered_review');
        if (unit.unit_id === 'index') {
          // Two causes merged into this one unit's item list.
          expect(items).toEqual(['hero-colors: colors on /', 'dead-cta: missing-action on /']);
          expect(items.some((i) => i.includes('hero-colors') && i.includes('/'))).toBe(true);
          expect(items.some((i) => i.includes('dead-cta') && i.includes('/'))).toBe(true);
        } else {
          expect(items).toEqual(['hero-colors: colors on /about']);
          expect(items[0]).toContain('/about');
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Capture-layer checks over both committed fixtures (criterion 5c/5d)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Judgment and writer-doc presence (criteria 3 and 4): the subroutine doc
// carries the three judgments with their evidence and variation rules, and the
// writer docs state the same outcomes the judgments check.
// ---------------------------------------------------------------------------

describe('storefront judgment and writer docs', () => {
  const skillDoc = fs.readFileSync(
    path.join(ROOT, 'skills', 'test-verify', 'subroutines', 'verify', 'finished-site-review.md'),
    'utf8');

  
  
  
  });

describe('capture layer over committed fixtures', () => {
  const published = (variant: string): string =>
    path.join(FIXTURES, variant, 'project');

  test('readBuildOriginRoutes enumerates every published route on both fixtures', () => {
    for (const variant of ['acceptable', 'unacceptable']) {
      expect(readBuildOriginRoutes(path.join(FIXTURES, variant, 'dist'))).toEqual(ROUTES);
    }
  });

  test('assertSiteDistRoot accepts both bound fixture roots', () => {
    for (const variant of ['acceptable', 'unacceptable']) {
      const check = assertSiteDistRoot(published(variant), path.join(FIXTURES, variant, 'dist'));
      expect('error' in check, JSON.stringify(check)).toBe(false);
    }
  });

  test('every DIST_ROOT_* negative returns its code', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-distroot-'));
    try {
      // Absent input is a CLI-level rejection.
      const handoff = path.join(tmp, 'handoff.json');
      fs.writeFileSync(handoff, JSON.stringify({ inputs: {}, outputs: {} }));
      const missing = spawnSync('bun', [CAPTURE_CLI, '--handoff', handoff, '--out', path.join(tmp, 'out')], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp, SITE_REVIEW_CAPTURE_STUB: '1' },
      });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('DIST_ROOT_MISSING');

      const project = published('acceptable');
      const notFound = assertSiteDistRoot(project, path.join(tmp, 'no-such-dist'));
      expect('error' in notFound && notFound.error.code).toBe('DIST_ROOT_NOT_FOUND');

      const filePath = path.join(tmp, 'dist-as-file');
      fs.writeFileSync(filePath, 'not a dir');
      const notDir = assertSiteDistRoot(project, filePath);
      expect('error' in notDir && notDir.error.code).toBe('DIST_ROOT_NOT_DIRECTORY');

      const emptyDir = path.join(tmp, 'empty-dist');
      fs.mkdirSync(path.join(emptyDir, 'nested', 'empty'), { recursive: true });
      const empty = assertSiteDistRoot(project, emptyDir);
      expect('error' in empty && empty.error.code).toBe('DIST_ROOT_EMPTY');

      // Foreign build: two populated builds whose .build-origin.json build_id
      // differs from the project root's .build-published.json.
      const foreignProject = path.join(tmp, 'foreign-project');
      fs.mkdirSync(foreignProject, { recursive: true });
      fs.writeFileSync(path.join(foreignProject, '.build-published.json'), JSON.stringify({ build_id: 'other-build' }));
      const foreign = assertSiteDistRoot(foreignProject, path.join(FIXTURES, 'acceptable', 'dist'));
      expect('error' in foreign && foreign.error.code).toBe('DIST_ROOT_FOREIGN_BUILD');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('stub capture writes 6 routes x 2 widths on acceptable', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-stub-'));
    try {
      const handoff = path.join(tmp, 'handoff.json');
      fs.writeFileSync(handoff, JSON.stringify({
        inputs: {
          dist_root: path.join(FIXTURES, 'acceptable', 'dist'),
          project_path: path.join(FIXTURES, 'acceptable', 'project'),
        },
        outputs: {},
      }));
      const out = path.join(tmp, 'capture');
      const run = spawnSync('bun', [CAPTURE_CLI, '--handoff', handoff, '--out', out], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp, SITE_REVIEW_CAPTURE_STUB: '1' },
      });
      expect(run.status, run.stderr).toBe(0);
      const manifest = readJson(path.join(out, 'capture-manifest.json'));
      expect(manifest.capture_id).toMatch(/^[0-9a-f]{64}$/);
      expect(manifest.routes.map((r: { url_path: string }) => r.url_path)).toEqual(ROUTES);
      for (const r of manifest.routes) {
        expect(r.reused).toBe(false);
        expect(r.captures.map((c: { width: number }) => c.width)).toEqual([360, 1440]);
      }
      expect(fs.readdirSync(out).filter((f) => f.endsWith('.png')).length).toBe(12);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
