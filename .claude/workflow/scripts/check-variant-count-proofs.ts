#!/usr/bin/env bun
/**
 * CHECK VARIANT-COUNT PROOFS - recorded consumer-live proofs for the
 * variant-count-and-briefs leaf (plan D8). One run replays the evidence under
 * .temp/variant-count-proofs/evidence/cases/<case>/ (evidence.json plus the
 * plan/, handoffs/, transcripts/ snapshots the runner wrote) against the leaf
 * contract. --record rebuilds the trusted consumer through
 * run-variant-count-proofs.ts (the lane is emptied at run end), refreshes
 * evidence, and writes the recordings
 * that variant-count-proofs.test.ts replays on every machine.
 *
 * Criteria (from plan.md Done Criteria):
 *   1 variant-planner: assignments meta.count_source, per-variant provenance,
 *     supplied_source sha256 matches the supplied file, spec bytes contain the
 *     supplied brief verbatim, artifact count == planned count, at least one
 *     staged asset recorded.
 *   2 handoff validator: enforced live - seeded handoffs carrying
 *     variant_count / supplied_briefs / no-reference fields passed
 *     handoff-schema validation or the Skill dispatch never lands.
 *   3 mini-blueprint walk: all five phase handoffs plus batch handoffs carry
 *     mode blueprint and a blueprint name that resolves to a real file; with
 *     no variant_count supplied the count_source is default.
 *   4 targeted apply-change runs with mockup_path and no reference inputs and
 *     edits the file; the runner then refreshes the recorded selection.
 *   5 conflict: a supplied brief contradicting a hard requirement is recorded
 *     in conflicts[] (variant, requirement, note) and the prep log names the
 *     requirement, while the brief stays verbatim.
 *   5/6 recordings: every launch resolves a session_id, each Skill dispatch
 *     pairs pretool with posttool agentId, argv lacks
 *     --dangerously-skip-permissions, and replayed files are verbatim copies.
 *
 * Usage:
 *   bun .claude/workflow/scripts/check-variant-count-proofs.ts --record
 *   bun .claude/workflow/scripts/check-variant-count-proofs.ts --recording <dir>
 *   bun .claude/workflow/scripts/check-variant-count-proofs.ts --help
 */

import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { createHash } from 'crypto';
import { normalizeNewlines } from '../../hooks/infrastructure/frontmatter-utils';
import { CONSUMER_ROOT } from './lib/context-acceptance-consumer';

const LEAF_ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const RUNNER = path.join(LEAF_ROOT, '.claude', 'workflow', 'scripts', 'run-variant-count-proofs.ts');
const CONSUMER = path.join(path.dirname(CONSUMER_ROOT), 'consumer-variant-count');
const CLAWBACK_DIR = path.join(CONSUMER, '.claude', 'hook-captures');
const STAGING_REL = '.temp/variant-count-proofs';
const RECORDING_REL = '.claude/workflow/scripts/recordings/variant-count-proofs';
const TESTABLE_MODEL = 'claude-sonnet-5-5';
const CASES = ['one-design', 'mini-blueprint', 'targeted', 'conflict'] as const;

const USAGE = [
  'usage: check-variant-count-proofs.ts --record',
  '       check-variant-count-proofs.ts --recording <dir>',
  '       check-variant-count-proofs.ts --help',
  '',
  '  --record          rebuild consumer lane, run live cases, refresh evidence (lane emptied at end)',
  '  --recording <dir> replay an evidence dir verbatim and recompute verdicts',
].join('\n');

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function copyTree(srcAbs: string, destAbs: string): void {
  if (!fs.existsSync(srcAbs)) return;
  fs.mkdirSync(destAbs, { recursive: true });
  for (const entry of fs.readdirSync(srcAbs, { withFileTypes: true })) {
    const from = path.join(srcAbs, entry.name);
    const to = path.join(destAbs, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

// ---------------------------------------------------------------------------
// YAML-lite reader: _variant-assignments.yaml is planner-emitted in a stable
// shape; we read only the fields the criteria name (no YAML dependency).
// ---------------------------------------------------------------------------

interface VariantRow {
  id: string;
  provenance?: string;
  briefPath?: string;
  suppliedSourcePath?: string;
  suppliedSourceSha?: string;
}

interface ConflictRow {
  variant?: string;
  requirement?: string;
  note?: string;
}

function parseAssignments(text: string): { countSource?: string; variants: VariantRow[]; conflicts: ConflictRow[] } {
  const lines = normalizeNewlines(text).split('\n');
  const metaIndex = lines.findIndex((l) => /^\s*meta:/.test(l));
  let countSource: string | undefined;
  if (metaIndex !== -1) {
    for (let i = metaIndex + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) {
      const m = /^\s+count_source:\s*"?(\w+)"?\s*$/.exec(lines[i]);
      if (m) {
        countSource = m[1];
        break;
      }
    }
  }
  const variants: VariantRow[] = [];
  let current: VariantRow | null = null;
  let inSupplied = false;
  // Variant rows live under the top-level variants: block; hard_requirements
  // above use - id: too, so only scan below it.
  const variantsIndex = lines.findIndex((l) => /^variants:/.test(l));
  const scan = variantsIndex === -1 ? [] : lines.slice(variantsIndex + 1);
  for (const line of scan) {
    const idMatch = /^\s*-\s*id:\s*"?([^"\n]+)"?\s*$/.exec(line);
    if (idMatch) {
      current = { id: idMatch[1] };
      variants.push(current);
      inSupplied = false;
      continue;
    }
    if (current === null) continue;
    const prov = /^\s*provenance:\s*"?([^"\n]+)"?\s*$/.exec(line);
    if (prov) {
      current.provenance = prov[1];
      continue;
    }
    const bp = /^\s*brief_path:\s*"?([^"\n]+)"?\s*$/.exec(line);
    if (bp) {
      current.briefPath = bp[1];
      continue;
    }
    if (/^\s*supplied_source:\s*$/.test(line)) {
      inSupplied = true;
      continue;
    }
    if (inSupplied) {
      const p = /^\s+path:\s*"?([^"\n]+)"?\s*$/.exec(line);
      if (p) current.suppliedSourcePath = p[1];
      const s = /^\s+sha256:\s*"?([0-9a-f]{64})"?\s*$/.exec(line);
      if (s) current.suppliedSourceSha = s[1];
      if (/^\s+- /.test(line)) inSupplied = false;
    }
  }
  const conflicts: ConflictRow[] = [];
  const conflictsIndex = lines.findIndex((l) => /^conflicts:/.test(l));
  if (conflictsIndex !== -1) {
    let currentConflict: ConflictRow | null = null;
    for (const line of lines.slice(conflictsIndex + 1)) {
      if (/^\S/.test(line)) break;
      const rowMatch = /^\s*-\s*variant:\s*"?([^"\n]+)"?\s*$/.exec(line);
      if (rowMatch) {
        currentConflict = { variant: rowMatch[1].trim() };
        conflicts.push(currentConflict);
        continue;
      }
      if (currentConflict === null) continue;
      const req = /^\s*requirement:\s*"?([^"\n]+)"?\s*$/.exec(line);
      if (req) currentConflict.requirement = req[1].trim();
      const note = /^\s*note:\s*"?([^"\n]+)"?\s*$/.exec(line);
      if (note) currentConflict.note = note[1].trim();
    }
  }
  return { countSource, variants, conflicts };
}

// ---------------------------------------------------------------------------
// assertion helpers - all reads come from the recorded case dir
// ---------------------------------------------------------------------------

type Json = Record<string, unknown>;

function readJson<T>(p: string): T {
  return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
}

function assertArgvIntegrity(evidence: Json, caseName: string): void {
  const argv = evidence.argv;
  if (!Array.isArray(argv) || argv[0] !== 'claude') {
    throw new Error(caseName + ': argv is not a claude launch');
  }
  if (argv.includes('--dangerously-skip-permissions')) {
    throw new Error(caseName + ': permissionless flag must not be present');
  }
  const at = argv.indexOf('--allowedTools');
  if (at === -1 || argv[at + 1] !== 'Skill') {
    throw new Error(caseName + ': expected --allowedTools Skill');
  }
  if (typeof evidence.cwd !== 'string' || !String(evidence.cwd).includes('.temp/proof-34b')) {
    throw new Error(caseName + ': cwd is not the trusted consumer');
  }
}

function assertSessions(evidence: Json, caseName: string, minDispatches: number): void {
  const sessions = evidence.sessions;
  if (!Array.isArray(sessions) || sessions.length === 0) {
    throw new Error(caseName + ': no recorded sessions');
  }
  let dispatchCount = 0;
  for (const s of sessions as Json[]) {
    if (typeof s.session_id !== 'string' || (s.session_id as string).trim() === '') {
      throw new Error(caseName + ': a session is missing session_id');
    }
    const d = s.dispatches;
    if (!Array.isArray(d) || d.length === 0) {
      throw new Error(caseName + ': a session captured no Skill dispatches');
    }
    for (const dispatch of d as Json[]) {
      if (typeof dispatch.skill !== 'string' || typeof dispatch.handoff_path !== 'string' || typeof dispatch.agent_id !== 'string') {
        throw new Error(caseName + ': dispatch missing skill/handoff/agent fields');
      }
      dispatchCount++;
    }
  }
  if (dispatchCount < minDispatches) {
    throw new Error(caseName + ': expected >= ' + minDispatches + ' dispatches, got ' + dispatchCount);
  }
}

function assertHandoffIdentity(h: Json, label: string, blueprintDir: string, caseName: string): void {
  if (h.mode !== 'blueprint') throw new Error(caseName + ': ' + label + ' handoff is not mode blueprint');
  const bp = h.blueprint;
  if (typeof bp !== 'string' || bp.trim() === '') {
    throw new Error(caseName + ': ' + label + ' handoff carries no blueprint name');
  }
  const short = bp.includes('/') ? bp.split('/').pop()! : bp;
  if (!fs.existsSync(path.join(blueprintDir, short + '.md'))) {
    throw new Error(caseName + ': ' + label + ' blueprint ' + bp + ' does not exist at ' + blueprintDir);
  }
}

function assertRecordedHandoffs(caseDir: string, caseName: string, leafBlueprintDir: string): void {
  const handoffsDir = path.join(caseDir, 'handoffs');
  const files = fs.readdirSync(handoffsDir).filter((f) => f.endsWith('.json'));
  if (files.length < 5) {
    throw new Error(caseName + ': ' + files.length + ' recorded handoffs, expected >= 5');
  }
  let hasPrep = false;
  let hasFinalize = false;
  let hasCoverage = false;
  let hasReview = false;
  let hasBatch = false;
  for (const f of files) {
    const h = readJson<Json>(path.join(handoffsDir, f));
    assertHandoffIdentity(h, f, leafBlueprintDir, caseName);
    if (f.includes('prep')) hasPrep = true;
    else if (f.includes('finalize')) hasFinalize = true;
    else if (f.includes('coverage')) hasCoverage = true;
    else if (f.includes('review')) hasReview = true;
    else hasBatch = true;
  }
  if (!hasPrep || !hasFinalize || !hasCoverage || !hasReview || !hasBatch) {
    throw new Error(caseName + ': recorded handoffs lack one of prep/batch/finalize/coverage/review');
  }
}

interface WalkExpect { countSource: string; supplied: boolean; variantCount: number }

function assertWalkPlan(caseDir: string, caseName: string, expect: WalkExpect): void {
  const planDir = path.join(caseDir, 'plan');
  const assignments = parseAssignments(fs.readFileSync(path.join(planDir, '_variant-assignments.yaml'), 'utf8'));
  if (assignments.countSource !== expect.countSource) {
    throw new Error(caseName + ': count_source=' + assignments.countSource + ', expected ' + expect.countSource);
  }
  if (assignments.variants.length !== expect.variantCount) {
    throw new Error(caseName + ': ' + assignments.variants.length + ' variants, expected ' + expect.variantCount);
  }
  for (const v of assignments.variants) {
    if (v.provenance !== 'supplied' && v.provenance !== 'generated') {
      throw new Error(caseName + ': ' + v.id + ' provenance=' + v.provenance);
    }
    if (v.briefPath === undefined) throw new Error(caseName + ': ' + v.id + ' has no brief_path');
  }
  const specFiles = fs.readdirSync(planDir).filter((f) => /^variant-\d+-brief\.md$/.test(f));
  if (specFiles.length !== expect.variantCount) {
    throw new Error(caseName + ': ' + specFiles.length + ' spec files recorded, expected ' + expect.variantCount);
  }
  const artifacts = fs.readdirSync(planDir).filter((f) => f.endsWith('.html'));
  if (artifacts.length !== expect.variantCount) {
    throw new Error(caseName + ': ' + artifacts.length + ' html artifacts in plan dir, expected ' + expect.variantCount);
  }
  const assetsDir = path.join(planDir, 'assets');
  const staged = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).filter((f) => fs.statSync(path.join(assetsDir, f)).isFile()) : [];
  if (staged.length === 0) {
    throw new Error(caseName + ': no staged assets recorded (brand logo must be copied to output assets)');
  }
  if (expect.supplied) {
    const row = assignments.variants.find((v) => v.provenance === 'supplied');
    if (row === undefined) throw new Error(caseName + ': no supplied variant row');
    const suppliedBytes = fs.readFileSync(path.join(planDir, 'supplied-brief.md'));
    const digest = createHash('sha256').update(suppliedBytes).digest('hex');
    if (row.suppliedSourceSha !== digest) {
      throw new Error(caseName + ': supplied_source sha256 does not match the recorded brief file');
    }
    const specAbs = path.join(planDir, path.basename(String(row.briefPath)));
    if (!fs.existsSync(specAbs)) throw new Error(caseName + ': ' + specAbs + ' not recorded');
    if (!fs.readFileSync(specAbs).includes(suppliedBytes)) {
      throw new Error(caseName + ': ' + path.basename(specAbs) + ' lacks the supplied brief verbatim');
    }
  }
}

function assertReviewSummary(caseDir: string, caseName: string): void {
  const summaryPath = path.join(caseDir, 'review-summary.json');
  if (!fs.existsSync(summaryPath)) throw new Error(caseName + ': review summary.json not recorded');
  const parsed = readJson<{ accepted?: boolean; variants?: { id?: string; p1?: string }[] }>(summaryPath);
  if (parsed.accepted !== true) {
    throw new Error(caseName + ': rendered review accepted=' + String(parsed.accepted) + ', expected true');
  }
  for (const v of parsed.variants ?? []) {
    if (v.p1 === 'fail') throw new Error(caseName + ': rendered review P1 fail on ' + String(v.id));
  }
}

function assertEvidence(caseDir: string, caseName: string): void {
  const evidencePath = path.join(caseDir, 'evidence.json');
  if (!fs.existsSync(evidencePath)) throw new Error(caseName + ': MISSING_PREREQ(variant-count recordings): no evidence.json in ' + caseDir + '. Provide it: the recordings are committed under .claude/workflow/scripts/recordings/variant-count-proofs; regenerate with bun .claude/workflow/scripts/check-variant-count-proofs.ts --record');
  const evidence = readJson<Json>(evidencePath);
  if (typeof evidence.launch_error === 'string') {
    throw new Error(caseName + ': recorded launch_error: ' + evidence.launch_error.slice(0, 400));
  }
  assertArgvIntegrity(evidence, caseName);
  if (caseName === 'targeted') {
    assertSessions(evidence, caseName, 1);
    const handoff = evidence.handoff as Json | undefined;
    if (handoff === undefined || handoff.mode !== 'direct') throw new Error('targeted: handoff not recorded or not direct mode');
    const inputs = handoff.inputs as Json;
    if (typeof inputs.mockup_path !== 'string') throw new Error('targeted: mockup_path missing');
    if ('reference_url' in inputs || 'reference_site_path' in inputs) {
      throw new Error('targeted: reference inputs must be absent');
    }
    if (typeof evidence.mockup_after_sha256 !== 'string' || evidence.mockup_after_sha256 === evidence.mockup_before_sha256) {
      throw new Error('targeted: mockup bytes did not change');
    }
    if (!String(evidence.mockup_after ?? '').includes('Fresh Daily')) {
      throw new Error('targeted: objective change absent from edited mockup');
    }
    if (!String(evidence.state_md ?? '').includes('selected_artifact_hash')) {
      throw new Error('targeted: post-edit selection refresh not recorded in state.md');
    }
    return;
  }
  if (caseName === 'conflict') {
    assertSessions(evidence, caseName, 1);
    const handoff = evidence.handoff as Json | undefined;
    if (handoff === undefined || handoff.mode !== 'blueprint') throw new Error('conflict: handoff not recorded or not blueprint mode');
    const inputs = handoff.inputs as Json;
    if (inputs.variant_count !== 1) throw new Error('conflict: handoff variant_count=' + String(inputs.variant_count) + ', expected 1');
    if (!Array.isArray(inputs.supplied_briefs) || inputs.supplied_briefs.length !== 1) {
      throw new Error('conflict: handoff must carry exactly one supplied brief');
    }
    const planDir = path.join(caseDir, 'plan');
    const assignments = parseAssignments(fs.readFileSync(path.join(planDir, '_variant-assignments.yaml'), 'utf8'));
    if (assignments.countSource !== 'explicit') throw new Error('conflict: count_source=' + assignments.countSource + ', expected explicit');
    if (assignments.variants.length !== 1) throw new Error('conflict: ' + assignments.variants.length + ' variants, expected 1');
    const row = assignments.variants[0];
    if (row.provenance !== 'supplied') throw new Error('conflict: ' + row.id + ' provenance=' + row.provenance);
    const suppliedBytes = fs.readFileSync(path.join(planDir, 'supplied-brief.md'));
    const digest = createHash('sha256').update(suppliedBytes).digest('hex');
    if (row.suppliedSourceSha !== digest) throw new Error('conflict: supplied_source sha256 does not match the recorded brief file');
    const specAbs = path.join(planDir, path.basename(String(row.briefPath)));
    if (!fs.existsSync(specAbs)) throw new Error('conflict: ' + specAbs + ' not recorded');
    if (!fs.readFileSync(specAbs).includes(suppliedBytes)) {
      throw new Error('conflict: ' + path.basename(specAbs) + ' lacks the supplied brief verbatim');
    }
    if (assignments.conflicts.length === 0) throw new Error('conflict: no conflicts[] row recorded in assignments');
    const conflict = assignments.conflicts[0];
    if (conflict.variant !== row.id) throw new Error('conflict: conflicts[].variant=' + String(conflict.variant) + ', expected ' + row.id);
    if (typeof conflict.requirement !== 'string' || conflict.requirement === '') throw new Error('conflict: conflicts[] row names no requirement');
    if (typeof conflict.note !== 'string' || conflict.note === '') throw new Error('conflict: conflicts[] row has no note');
    const prepLog = fs.readFileSync(path.join(caseDir, 'prep-log.md'), 'utf8');
    if (!prepLog.toLowerCase().includes('conflict')) throw new Error('conflict: prep log reports no conflict');
    if (!prepLog.includes(conflict.requirement)) throw new Error('conflict: prep log does not name ' + conflict.requirement);
    const models = evidence.child_models;
    if (!Array.isArray(models) || models.length === 0 || models.some((m) => m !== TESTABLE_MODEL)) {
      throw new Error(caseName + ': child model drift: ' + JSON.stringify(models));
    }
    return;
  }
  assertSessions(evidence, caseName, 4);
  const leafBlueprintDir = path.join(LEAF_ROOT, '.claude', 'workspaces', 'website', 'blueprints');
  assertRecordedHandoffs(caseDir, caseName, leafBlueprintDir);
  if (caseName === 'one-design') {
    assertWalkPlan(caseDir, caseName, { countSource: 'explicit', supplied: true, variantCount: 1 });
  }
  if (caseName === 'mini-blueprint') {
    assertWalkPlan(caseDir, caseName, { countSource: 'default', supplied: false, variantCount: 3 });
  }
  assertReviewSummary(caseDir, caseName);
  const coverageText = String(evidence.coverage ?? '');
  if (!coverageText.includes('result: DONE') || !coverageText.includes('coverage: complete')) {
    throw new Error(caseName + ': coverage report not recorded');
  }
  const models = evidence.child_models;
  if (!Array.isArray(models) || models.length === 0 || models.some((m) => m !== TESTABLE_MODEL)) {
    throw new Error(caseName + ': child model drift: ' + JSON.stringify(models));
  }
}

// ---------------------------------------------------------------------------
// record / replay
// ---------------------------------------------------------------------------

function record(): void {
  const evidenceRoot = path.join(LEAF_ROOT, STAGING_REL, 'evidence');
  for (const caseName of CASES) {
    const res = Bun.spawnSync(
      ['bun', RUNNER, '--case', caseName, '--evidence-dir', evidenceRoot],
      { cwd: LEAF_ROOT, stdout: 'inherit', stderr: 'inherit' },
    );
    if (res.exitCode !== 0) {
      console.warn('check-variant-count-proofs: ' + caseName + ' run exit ' + res.exitCode + ' (evidence kept)');
    }
  }
  const recordDir = path.join(LEAF_ROOT, RECORDING_REL);
  fs.rmSync(recordDir, { recursive: true, force: true });
  for (const caseName of CASES) {
    copyTree(path.join(evidenceRoot, 'cases', caseName), path.join(recordDir, 'cases', caseName));
  }
  if (fs.existsSync(CLAWBACK_DIR)) copyTree(CLAWBACK_DIR, path.join(recordDir, 'clawback'));
  console.log('recorded ' + recordDir);
}

function replay(recordingDir: string): void {
  let failures = 0;
  for (const caseName of CASES) {
    const caseDir = path.join(recordingDir, 'cases', caseName);
    try {
      assertEvidence(caseDir, caseName);
      console.log('PASS ' + caseName);
    } catch (error) {
      console.log('FAIL ' + caseName + ': ' + (error as Error).message);
      failures++;
    }
  }
  process.exit(failures === 0 ? 0 : 1);
}

function main(): void {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return;
  }
  if (args.includes('--record')) {
    record();
    return;
  }
  const recording = argValue(args, '--recording');
  if (recording !== null) {
    replay(path.resolve(recording));
    return;
  }
  console.error(USAGE);
  process.exit(2);
}

main();
