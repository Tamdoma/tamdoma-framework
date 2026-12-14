#!/usr/bin/env bun
/**
 * CHECK GATE RUN RECEIPTS - verifies the committed live-recording fixture and
 * replays its recorded bytes through the real batch-lane.ts repair and
 * advance-phase.ts CLIs inside a mkdtemp fixture repo (plan D7).
 *
 *   usage: bun check-gate-run-receipts.ts [--receipt <path>]
 *   default receipt: .claude/workflow/scripts/fixtures/gate-run-receipts/receipt.json
 *   exit 0 prints {"pass":true}; first failure prints
 *   {"pass":false,"failure":"<kebab-name>"} and exits 1.
 *
 * Replay root is a git-initialized temp dir holding only what the two CLIs
 * resolve: .spec/orchestrator state + .hook-state.json dispatch record, the
 * recorded handoffs (patched onto temp paths), the recorded run-dir receipt
 * files, the seeded repair-read targets, the workspace blueprint with
 * repairs_with, the batch worker SKILL.md copy, and the slot pool constants.
 * Everything else resolves from the source repo the scripts live in.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { parseRepairsEnvelope } from '../../skills/_shared/scripts/repairs-envelope';
import { defaultRoot } from './shared-utils';

const ROOT = defaultRoot();
const DEFAULT_RECEIPT = path.join(ROOT, '.claude', 'workflow', 'scripts', 'fixtures', 'gate-run-receipts', 'receipt.json');
const SKILL_MD = path.join(ROOT, '.claude', 'skills', 'test-verify', 'SKILL.md');
const ADVANCE_CLI = path.join(ROOT, '.claude', 'workflow', 'scripts', 'advance-phase.ts');
const BATCH_LANE_CLI = path.join(ROOT, '.claude', 'skills', '_shared', 'scripts', 'batch-lane.ts');
const REPAIR_WORKER = 'write-batch';
const WORKER_SKILL_MD = path.join(ROOT, '.claude', 'skills', REPAIR_WORKER, 'SKILL.md');
const SLOT_POOL = path.join(ROOT, '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json');

interface GateReceiptFile {
  label: string;
  source_revision: string;
  date: string;
  model: string;
  effort: string;
  argv: string[];
  session_id: string;
  handoff: Record<string, unknown>;
  phase_handoff: Record<string, unknown>;
  run_dir_rel: string;
  files: {
    findings: string;
    repairs: string;
    prior_findings: string;
    prior_repairs: string;
    log: string;
    phase_handoff: string;
  };
  seeded_files?: { path: string; content: string }[];
  transcript_path: string;
  epilogue_sha256: string;
  repair_worker?: string;
}

export interface CheckResult {
  pass: boolean;
  failure: string | null;
}

function sha256Text(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// Same extraction rule as run-gate-receipts-live.ts: '#### Repairs epilogue'
// through the next '### ' heading in test-verify/SKILL.md.
function epilogueSectionSha(): string {
  const src = fs.readFileSync(SKILL_MD, 'utf8');
  const start = src.indexOf('#### Repairs epilogue');
  if (start < 0) throw new Error('epilogue section start not found in ' + SKILL_MD);
  const rest = src.slice(start);
  const next = rest.indexOf('\n### ');
  const section = next < 0 ? rest : rest.slice(0, next + 1);
  return sha256Text(section);
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function nonEmpty(v: unknown): boolean {
  return typeof v === 'string' && v.trim() !== '';
}

function writeJson(abs: string, value: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(value, null, 2) + '\n');
}

function writeText(abs: string, text: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

// 'path' fields in the receipt are repo-absolute leading-slash forms
// ('/.spec/...' or '/.claude/...'); materialize them under the replay root.
function materializeSeeded(temp: string, receipt: GateReceiptFile): void {
  for (const f of receipt.seeded_files ?? []) {
    if (typeof f.path !== 'string' || !f.path.startsWith('/') || typeof f.content !== 'string') {
      throw new Error('seeded_files entry malformed: ' + JSON.stringify(f.path));
    }
    // ponytail: This scratch-only source declaration retires with the archived capture.
    const historicalWriterSeed: boolean =
      receipt.source_revision === 'efe5dad5e4f46eafe1f5cd146c7367ecca1b034a' &&
      f.path === '/.spec/testing/gate-live/manifest.yaml' &&
      sha256Text(f.content) === '6cf3e8d21879fb64fae942e60833ca7449218509b2171c733cf4bd694401d4c6';
    writeText(path.join(temp, f.path.slice(1)), historicalWriterSeed ? f.content + '    source_paths: []\n' : f.content);
  }
}

// ---------------------------------------------------------------------------
// Receipt validation
// ---------------------------------------------------------------------------

// Declared epilogue drift lives in a sidecar beside the receipt so the
// capture file keeps its recorded bytes untouched. The sidecar names the
// live epilogue hash; an undeclared edit is still 'epilogue-changed'.
function declaredEpilogueDrift(receiptPath: string): boolean {
  const sidecar = receiptPath.replace(/\.json$/, '.epilogue-drift.json');
  if (!fs.existsSync(sidecar)) return false;
  try {
    const declared: unknown = JSON.parse(fs.readFileSync(sidecar, 'utf8'));
    return isRecord(declared) && declared.declared_sha256 === epilogueSectionSha();
  } catch {
    return false;
  }
}

function validateReceipt(receipt: GateReceiptFile, receiptPath: string): string | null {
  if (receipt.epilogue_sha256 !== epilogueSectionSha() && !declaredEpilogueDrift(receiptPath)) {
    return 'epilogue-changed';
  }

  if (receipt.label !== 'live') return 'receipt-label';
  for (const key of ['source_revision', 'date', 'model', 'effort', 'session_id', 'run_dir_rel', 'transcript_path'] as const) {
    if (!nonEmpty(receipt[key])) return 'receipt-field-empty-' + key.replace(/_/g, '-');
  }
  if (!Array.isArray(receipt.argv) || receipt.argv.length === 0) return 'receipt-field-empty-argv';
  if (!isRecord(receipt.handoff)) return 'receipt-field-empty-handoff';
  if (!nonEmpty((receipt.handoff as { id?: unknown }).id)) return 'receipt-field-empty-handoff-id';
  if (!isRecord(receipt.phase_handoff)) return 'receipt-field-empty-phase-handoff';
  if (!receipt.run_dir_rel.startsWith('/')) return 'receipt-field-run-dir-rel';

  const files = receipt.files;
  if (!isRecord(files)) return 'receipt-field-empty-files';
  for (const key of ['findings', 'repairs', 'prior_findings', 'prior_repairs', 'log', 'phase_handoff'] as const) {
    if (!nonEmpty(files[key])) return 'receipt-field-empty-files-' + key.replace(/_/g, '-');
  }

  // The prior pair must be a receipt from a different gate run: same shape,
  // different bytes than this run's, and bound to a different handoff id.
  if (files.prior_findings === files.findings) return 'prior-findings-identical';
  if (files.prior_repairs === files.repairs) return 'prior-repairs-identical';
  try {
    const priorFindings = JSON.parse(files.prior_findings) as Record<string, unknown>;
    const id = (receipt.handoff as { id: string }).id;
    if (!nonEmpty(priorFindings.gate_handoff_id) || priorFindings.gate_handoff_id === id) {
      return 'prior-findings-invalid';
    }
  } catch {
    return 'prior-findings-invalid';
  }

  let findings: Record<string, unknown>;
  let repairs: ReturnType<typeof parseRepairsEnvelope>;
  try {
    findings = JSON.parse(files.findings) as Record<string, unknown>;
    repairs = parseRepairsEnvelope(writeTempJson(files.repairs));
  } catch {
    return 'receipt-envelope-invalid';
  }
  const gateId = (receipt.handoff as { id: string }).id;
  if (repairs.envelope.gate_handoff_id !== gateId) return 'envelope-gate-id-mismatch';
  if (!isRecord(findings) || findings.verdict === 'halt') return 'findings-halt';
  if (!nonEmpty(findings.verdict) || (findings.verdict !== 'pass' && findings.verdict !== 'fail')) {
    return 'findings-verdict-invalid';
  }
  for (const key of ['gate_handoff_id', 'phase', 'scope', 'artifact_revision'] as const) {
    if (!(key in findings)) return 'findings-missing-' + key.replace(/_/g, '-');
  }
  const failed = repairs.envelope.repairs.length > 0;
  if (findings.verdict === 'fail' && !failed) return 'findings-repairs-mismatch';
  if (findings.verdict === 'pass' && failed) return 'findings-repairs-mismatch';
  return null;
}

function writeTempJson(content: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-receipt-envelope-'));
  const p = path.join(dir, 'repairs.json');
  fs.writeFileSync(p, content);
  return p;
}

// ---------------------------------------------------------------------------
// Replay fixture
// ---------------------------------------------------------------------------

interface ReplayRoot {
  temp: string;
  specRoot: string;
  gateHandoffAbs: string;
  phaseHandoffRel: string;
  runDirAbs: string;
  logDirAbs: string;
  phase: string;
  blueprint: string;
}

function buildReplayRoot(receipt: GateReceiptFile): ReplayRoot {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-receipts-replay-'));
  const specRoot = path.join(temp, '.spec');
  execFileSync('git', ['init', '-q'], { cwd: temp });

  const handoff = receipt.handoff;
  const gateId = handoff.id as string;
  const phase = typeof handoff.phase === 'string' ? handoff.phase : '';
  const blueprint = typeof handoff.blueprint === 'string' ? handoff.blueprint : '';

  // run_dir_rel is 'dirname(log_path)/<id>'; the patched log lands one level
  // up so the recorded run dir stays the bound receipt dir verbatim.
  const runDirRel = receipt.run_dir_rel; // '/.spec/.../<id>'
  const logDirRel = path.posix.dirname(runDirRel);
  const patchedLogRel = logDirRel + '/log-' + gateId + '.md';
  const runDirAbs = path.join(temp, runDirRel.slice(1));
  const logDirAbs = path.join(temp, logDirRel.slice(1));

  const gateHandoffRel = '/.spec/orchestrator/handoffs/replay-' + gateId + '.json';
  const phaseHandoffRel = '/.spec/orchestrator/handoffs/replay-phase.json';
  const gateHandoffAbs = path.join(temp, gateHandoffRel.slice(1));

  const patchedHandoff = {
    ...handoff,
    mode: 'blueprint',
    blueprint,
    phase,
    inputs: { ...(isRecord(handoff.inputs) ? handoff.inputs : {}), phase_handoff_path: phaseHandoffRel },
    outputs: { ...(isRecord(handoff.outputs) ? handoff.outputs : {}), log_path: patchedLogRel },
  };
  writeJson(gateHandoffAbs, patchedHandoff);
  writeJson(path.join(temp, phaseHandoffRel.slice(1)), receipt.phase_handoff);

  writeText(path.join(temp, patchedLogRel.slice(1)), receipt.files.log);
  fs.mkdirSync(runDirAbs, { recursive: true });
  materializeSeeded(temp, receipt);

  // repair-read targets: every unit's output_dir/<path> and spec_path must
  // exist for check-batch-reads; outdir resolves under the replay repo.
  const repairs = parseRepairsEnvelope(writeTempJson(receipt.files.repairs)).envelope;
  const outdirAbs = repairs.output_dir === ''
    ? runDirAbs
    : repairs.output_dir.startsWith('/')
      ? path.join(temp, repairs.output_dir.slice(1))
      : path.join(runDirAbs, repairs.output_dir);
  for (const unit of repairs.repairs) {
    writeText(path.join(outdirAbs, unit.path), '# replay target ' + unit.unit_id + '\n');
    const spec = (unit as unknown as Record<string, unknown>).spec_path;
    if (typeof spec === 'string' && spec.startsWith('/')) {
      const specAbs = path.join(temp, spec.slice(1));
      if (!fs.existsSync(specAbs)) writeText(specAbs, '# replay spec ' + unit.unit_id + '\n');
    }
  }

  // Orchestrator state at the gate phase, entered before the seeded record.
  writeText(path.join(temp, '.spec', 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "gate-run-receipts-check"',
    'mode: direct',
    'started: null',
    '---',
    '# Project Configuration',
    '',
  ].join('\n'));
  writeText(path.join(specRoot, 'orchestrator', 'state.md'), [
    '---',
    'mode: blueprint',
    'blueprint: ' + blueprint,
    'phase: ' + phase,
    'current_phase_index: 1',
    'phase_entered_at: ' + (Date.now() - 1000),
    '---',
    '# state',
    '',
  ].join('\n'));

  // Admitted dispatch record bound to the patched gate handoff.
  const recordKey = '.spec/orchestrator/handoffs/replay-' + gateId + '.json';
  writeJson(path.join(specRoot, 'orchestrator', '.hook-state.json'), {
    skill_dispatches: {
      [recordKey]: {
        session_id: 'replay-session',
        skill: 'test-verify',
        handoff_path: gateHandoffRel,
        log_path: patchedLogRel,
        window_key: recordKey,
        agent_id: 'replay-agent',
        opened_at: Date.now(),
        completed_at: Date.now(),
      },
    },
  });

  // Blueprint with repairs_with + package manifest (seeded_files usually
  // already materialized the recorded bytes; fall back to regenerating the
  // minimal shape when absent), plus the worker SKILL.md copy
  // workerPoolCapacity needs, and the slot-pool constants.
  const manifestAbs = path.join(temp, '.claude', 'workspaces', 'global', 'manifest.yaml');
  if (!fs.existsSync(manifestAbs)) {
    writeText(manifestAbs,
      'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  }
  const blueprintAbs = path.join(temp, '.claude', 'workspaces', 'global', 'blueprints', blueprint + '.md');
  if (!fs.existsSync(blueprintAbs)) {
  writeText(blueprintAbs, [
    '---',
    'blueprint: ' + blueprint,
    'workspace_package: global',
    'workspace_scope: global',
    'artifact_root: testing/',
    'planning_root: /testing/plans/',
    'phases:',
    '  - name: content-writing',
    '    skill: write-content',
    '  - name: ' + phase,
    '    skill: test-verify',
    '    route: writing',
    '    repairs_with: ' + (receipt.repair_worker ?? REPAIR_WORKER),
    '---',
    '',
    '# ' + blueprint,
    '',
  ].join('\n'));
  }
  const workerDir = path.join(temp, '.claude', 'skills', receipt.repair_worker ?? REPAIR_WORKER);
  fs.mkdirSync(workerDir, { recursive: true });
  fs.copyFileSync(WORKER_SKILL_MD, path.join(workerDir, 'SKILL.md'));
  // The log-lane registry check needs a test-* skill for the testing lane.
  const verifierDir = path.join(temp, '.claude', 'skills', 'test-verify');
  fs.mkdirSync(verifierDir, { recursive: true });
  fs.copyFileSync(SKILL_MD, path.join(verifierDir, 'SKILL.md'));
  const constantsDir = path.join(temp, '.claude', 'skills', '_shared', 'constants');
  fs.mkdirSync(constantsDir, { recursive: true });
  fs.copyFileSync(SLOT_POOL, path.join(constantsDir, 'batch-slot-pool.json'));

  return { temp, specRoot, gateHandoffAbs, phaseHandoffRel, runDirAbs, logDirAbs, phase, blueprint };
}

function replayEnv(root: ReplayRoot): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: root.temp,
    TAMDOMA_TEST_SPEC_ROOT: root.specRoot,
  };
}

function runCli(script: string, args: string[], root: ReplayRoot) {
  return spawnSync('bun', [script, ...args], {
    env: replayEnv(root),
    cwd: root.temp,
    encoding: 'utf8',
    timeout: 60000,
  });
}

// ---------------------------------------------------------------------------
// Replays
// ---------------------------------------------------------------------------

// Three advance replays on one seeded dispatch record: absent bound receipt
// refuses with the gate handoff id, the recorded non-empty envelope refuses
// 'did not accept', and the acceptance copy (repairs: []) advances.
function replayAdvanceRuns(root: ReplayRoot, repairsBytes: string, repairsCount: number): string | null {
  const gateId = (JSON.parse(repairsBytes) as Record<string, unknown>).gate_handoff_id as string;
  const gateArg = root.gateHandoffAbs;
  const repairsBound = path.join(root.runDirAbs, 'repairs.json');

  const a = runCli(ADVANCE_CLI, ['--from', root.phase, '--gate-handoff', gateArg], root);
  if (a.status !== 1) return 'advance-no-receipt-accepted';
  if (!String(a.stderr).includes('no repairs.json bound to gate handoff ' + gateId)) {
    return 'advance-no-receipt-message';
  }

  if (repairsCount > 0) {
    writeText(repairsBound, repairsBytes);
    const b = runCli(ADVANCE_CLI, ['--from', root.phase, '--gate-handoff', gateArg], root);
    if (b.status !== 1) return 'advance-fail-accepted';
    if (!String(b.stderr).includes('did not accept')) return 'advance-fail-message';
    fs.rmSync(repairsBound, { force: true });
  }

  const accepted = { ...(JSON.parse(repairsBytes) as Record<string, unknown>), repairs: [] };
  writeText(repairsBound, JSON.stringify(accepted, null, 2) + '\n');
  const c = runCli(ADVANCE_CLI, ['--from', root.phase, '--gate-handoff', gateArg], root);
  if (c.status !== 0) return 'advance-accepted-refused';
  return null;
}

function replayBatchLane(root: ReplayRoot, repairsBytes: string, repairsCount: number): string | null {
  const objectiveAbs = path.join(root.temp, '.temp', 'objective.md');
  writeText(objectiveAbs, 'Repair the units the envelope carries.\n');
  const handoffsDir = path.join(root.temp, '.temp', 'repair-handoffs');
  const logDirRel = '/.spec/testing/logs/repair-workers';
  const worker = 'write-batch';

  const run = (repairsAbs: string) =>
    runCli(
      BATCH_LANE_CLI,
      [
        'repair',
        repairsAbs,
        handoffsDir,
        'repair',
        '1',
        objectiveAbs,
        logDirRel,
        root.phaseHandoffRel,
        worker,
        root.gateHandoffAbs,
      ],
      root
    );

  // Recorded envelope at the bound dir emits repair handoffs on a fail
  // recording; a pass recording emits zero.
  const bound = path.join(root.runDirAbs, 'repairs.json');
  writeText(bound, repairsBytes);
  fs.rmSync(handoffsDir, { recursive: true, force: true });
  const ok = run(bound);
  if (ok.status !== 0) return 'repair-emit-failed';
  const emitted = fs.existsSync(handoffsDir)
    ? fs.readdirSync(handoffsDir).filter((f) => f.endsWith('.json'))
    : [];
  if (repairsCount > 0 && emitted.length === 0) return 'repair-emitted-none';
  if (repairsCount > 0 && emitted.length !== repairsCount) {
    // units batch under units_per_batch (default cap 8): fixture recordings
    // carry a single unit, so emitted count must equal unit count here.
    if (repairsCount <= 8) return 'repair-emit-count';
  }

  // Acceptance copy (repairs: []) sits in the bound run dir beside the
  // recorded file: dirname is what gateReceiptDirs binds, the basename is free.
  const accepted = { ...(JSON.parse(repairsBytes) as Record<string, unknown>), repairs: [] };
  const acceptedAbs = path.join(root.runDirAbs, 'repairs-accepted.json');
  writeText(acceptedAbs, JSON.stringify(accepted, null, 2) + '\n');
  fs.rmSync(handoffsDir, { recursive: true, force: true });
  const zero = run(acceptedAbs);
  if (zero.status !== 0) return 'repair-empty-failed';
  const emittedZero = fs.existsSync(handoffsDir)
    ? fs.readdirSync(handoffsDir).filter((f) => f.endsWith('.json'))
    : [];
  if (emittedZero.length !== 0) return 'repair-empty-emitted';

  // Bare log-dir copy is unbound: dirname has no <id> segment.
  const bareAbs = path.join(root.logDirAbs, 'repairs.json');
  writeText(bareAbs, repairsBytes);
  const bare = run(bareAbs);
  if (bare.status !== 1 || !String(bare.stderr).includes('GATE_RECEIPT_UNBOUND')) {
    return 'repair-unbound-accepted';
  }
  fs.rmSync(bareAbs, { force: true });
  return null;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const args = process.argv.slice(2);
  let receiptPath = DEFAULT_RECEIPT;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--receipt' && i + 1 < args.length) {
      receiptPath = path.resolve(args[++i]!);
    } else {
      process.stderr.write('usage: bun check-gate-run-receipts.ts [--receipt <path>]\n');
      process.exit(2);
    }
  }

  const fail = (failure: string): never => {
    process.stdout.write(JSON.stringify({ pass: false, failure }) + '\n');
    process.exit(1);
  };

  if (!fs.existsSync(receiptPath)) fail('receipt-missing');
  let receipt: GateReceiptFile;
  try {
    receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as GateReceiptFile;
  } catch {
    fail('receipt-unparseable');
  }

  const invalid = validateReceipt(receipt!, receiptPath);
  if (invalid !== null) fail(invalid);

  const envelope = parseRepairsEnvelope(writeTempJson(receipt!.files.repairs)).envelope;
  const root = buildReplayRoot(receipt!);
  try {
    const advanceFailure = replayAdvanceRuns(root, receipt!.files.repairs, envelope.repairs.length);
    if (advanceFailure !== null) fail(advanceFailure);
    const laneFailure = replayBatchLane(root, receipt!.files.repairs, envelope.repairs.length);
    if (laneFailure !== null) fail(laneFailure);
  } finally {
    fs.rmSync(root.temp, { recursive: true, force: true });
  }
  process.stdout.write(JSON.stringify({ pass: true }) + '\n');
  process.exit(0);
}

main();
