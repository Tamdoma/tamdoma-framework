#!/usr/bin/env bun
/**
 * CHECK BATCH LANE TRACE - verifies a batch-lane trace receipt against the D7
 * condition set: live HEAD match, receipt shape, recorded slot overlap, manifest
 * coverage across initial handoffs, write-batch worker skill, gate verdicts
 * (clean accepted, mutation-scoped failure, rerun accepted), repairs-envelope
 * evidence freshness, repair handoff scope, slot-group membership (each slot
 * dispatch names a member of its worker's declared-pin group), per-dispatch
 * declared-pin child transcripts (slot dispatches map to the handoff's worker
 * pin, direct dispatches to their own skill pin), and recorded artifact
 * hashes. First failure wins; the failure name is stable kebab-case. Prints
 * {"pass":bool,"failure":name|null}; exit 0 only when all conditions hold.
 * No artifact file: stdout is the contract.
 *
 * Usage: bun .claude/workflow/scripts/check-batch-lane-trace.ts --receipt <path>
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import {
  checkChildTier,
  type SkillDispatchRecord,
  type TierCheck,
  type TraceReceipt,
  type TranscriptEntry,
} from './lib/session-trace';
import { defaultRoot } from './shared-utils';

export interface BatchLaneTraceExtension {
  workspace: string;
  manifest_path: string;
  assignments_path: string;
  units: string[];
  batches: { batch_id: string; handoff_path: string; unit_ids: string[]; slot: string }[];
  slot_events: { slot: string; session_id: string; agent_id: string; dispatched_at: string; stopped_at: string }[];
  overlap: { overlap_start: string; overlap_end: string };
  declared_pins: Record<string, { model: string; effort: string; source: string }>;
  mutation: { unit_id: string; path: string; description: string; before_sha256: string; after_sha256: string };
  repair_handoff_path: string;
  artifact_sha256: Record<string, string>;
}

export interface CheckResult {
  pass: boolean;
  failure: string | null;
}

type Receipt = TraceReceipt<BatchLaneTraceExtension>;

interface HandoffWorkItem { unit_id?: unknown }
interface Handoff { skill?: unknown; work?: { items?: HandoffWorkItem[] } }
interface GateEnvelope { gate_handoff_id?: unknown; repairs?: { unit_id?: unknown }[] }
interface Manifest { units?: { unit_id?: unknown }[] }
interface SlotPoolGroup { model?: unknown; effort?: unknown; members?: unknown }
interface SlotPool { groups?: SlotPoolGroup[] }

const PASS: CheckResult = { pass: true, failure: null };

function fail(failure: string): CheckResult {
  return { pass: false, failure };
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function readHandoff(filePath: string): Handoff {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Handoff;
}

function handoffUnitIds(handoff: Handoff): string[] {
  return (handoff.work?.items ?? [])
    .map((item) => item.unit_id)
    .filter((id): id is string => typeof id === 'string');
}

function liveHead(): string {
  const proc = Bun.spawnSync(['git', '-C', defaultRoot(), 'rev-parse', 'HEAD'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (proc.exitCode !== 0) {
    console.error('check-batch-lane-trace: git rev-parse HEAD failed: ' + proc.stderr.toString().trim());
    process.exit(2);
  }
  return proc.stdout.toString().trim();
}

function checkShape(receipt: Receipt): CheckResult | null {
  const ext = receipt.extension;
  if (!receipt.sessions || !receipt.gates || !ext) return fail('shape-invalid');
  if (receipt.gates.length !== 3) return fail('shape-invalid');
  if (ext.batches.length !== 5) return fail('shape-invalid');
  if (ext.slot_events.length !== 5) return fail('shape-invalid');
  if (!ext.units.includes(ext.mutation.unit_id)) return fail('shape-invalid');
  return null;
}

// The committed pool in this checkout defines slot group membership; the
// trace's consumer copy is hash-bound in artifact_sha256.
function slotPool(): SlotPool {
  const file = path.join(defaultRoot(), '.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')) as SlotPool;
}

function groupMembersForPin(pool: SlotPool, pin: { model: string; effort: string }): string[] | null {
  const group = (pool.groups ?? []).find((g) => g.model === pin.model && g.effort === pin.effort);
  if (group === undefined || !Array.isArray(group.members)) return null;
  return group.members.filter((m): m is string => typeof m === 'string');
}

function checkSlotOverlap(receipt: Receipt): CheckResult | null {
  const events = receipt.extension.slot_events;
  const maxDispatch = Math.max(...events.map((event) => Date.parse(event.dispatched_at)));
  const minStop = Math.min(...events.map((event) => Date.parse(event.stopped_at)));
  const recorded = receipt.extension.overlap;
  // Sequential slot sessions may leave an empty overlap interval; recorded
  // must still equal measured. Overlap itself is no longer required.
  if (Date.parse(recorded.overlap_start) !== maxDispatch || Date.parse(recorded.overlap_end) !== minStop) {
    return fail('overlap-mismatch');
  }
  return null;
}

function checkCoverage(receipt: Receipt, handoffs: Handoff[]): CheckResult | null {
  const covered = handoffs.flatMap(handoffUnitIds);
  if (new Set(covered).size !== covered.length) return fail('coverage-duplicate');
  const manifest = yaml.load(fs.readFileSync(receipt.extension.manifest_path, 'utf8')) as Manifest;
  const manifestUnits = new Set(
    (manifest.units ?? [])
      .map((unit) => unit.unit_id)
      .filter((id): id is string => typeof id === 'string'),
  );
  const coveredSet = new Set(covered);
  if (coveredSet.size !== manifestUnits.size || [...coveredSet].some((id) => !manifestUnits.has(id))) {
    return fail('coverage-missing');
  }
  return null;
}

function checkGates(receipt: Receipt): CheckResult | null {
  const mutationUnit = receipt.extension.mutation.unit_id;
  const [clean, mutated, rerun] = receipt.gates;
  if (!clean.accepted) return fail('clean-gate-rejected');
  if (mutated.accepted) return fail('failing-gate-scope');
  if (mutated.repair_unit_ids.length !== 1 || mutated.repair_unit_ids[0] !== mutationUnit) {
    return fail('failing-gate-scope');
  }
  if (!rerun.accepted) return fail('rerun-rejected');
  for (const gate of [clean, mutated, rerun]) {
    const envelope = JSON.parse(fs.readFileSync(gate.repairs_path, 'utf8')) as GateEnvelope;
    if (envelope.gate_handoff_id !== gate.gate_handoff_id) return fail('stale-gate-evidence');
    if (gate === mutated) {
      const repairUnits = (envelope.repairs ?? []).map((repair) => repair.unit_id);
      if (repairUnits.length !== 1 || repairUnits[0] !== mutationUnit) return fail('failing-gate-scope');
    }
  }
  return null;
}

function checkRepairScope(receipt: Receipt): CheckResult | null {
  const units = handoffUnitIds(readHandoff(receipt.extension.repair_handoff_path));
  return units.length === 1 && units[0] === receipt.extension.mutation.unit_id ? null : fail('repair-scope');
}

// Same mapping as buildGuardContext in pretool-skill.ts: a slot dispatch
// (meta-batch-slot-N) checks against the handoff's worker skill pin; a direct
// dispatch checks against its own skill pin. The dispatch's repo-relative
// handoff_path resolves to the receipt's absolute batch/repair handoff path.
const SLOT_SKILL_PATTERN = /^meta-batch-slot-\d+$/;

function dispatchWorkerSkill(receipt: Receipt, dispatch: SkillDispatchRecord): string | null {
  if (dispatch.handoff_path === '') return null;
  const candidates = [
    ...receipt.extension.batches.map((batch) => batch.handoff_path),
    receipt.extension.repair_handoff_path,
  ];
  const handoffPath = candidates.find((candidate) => candidate.endsWith(dispatch.handoff_path));
  if (handoffPath === undefined) return null;
  const skill = readHandoff(handoffPath).skill;
  return typeof skill === 'string' ? skill : null;
}

// Every slot dispatch must name a member of its worker's pool group: the
// handoff's worker skill resolves to a declared pin, the pin resolves to a
// group, and the dispatch skill must be one of that group's members.
function checkSlotGroup(receipt: Receipt, pool: SlotPool): CheckResult | null {
  for (const session of receipt.sessions) {
    for (const dispatch of session.dispatches) {
      if (!SLOT_SKILL_PATTERN.test(dispatch.skill)) continue;
      const workerSkill = dispatchWorkerSkill(receipt, dispatch);
      if (workerSkill === null) return fail('shape-invalid');
      const pin = receipt.extension.declared_pins[workerSkill];
      if (pin === undefined) return fail('shape-invalid');
      const members = groupMembersForPin(pool, pin);
      if (members === null || !members.includes(dispatch.skill)) return fail('slot-group-mismatch');
    }
  }
  return null;
}

function expectedPin(receipt: Receipt, dispatch: SkillDispatchRecord): { model: string; effort: string } | null {
  const skill = SLOT_SKILL_PATTERN.test(dispatch.skill)
    ? dispatchWorkerSkill(receipt, dispatch)
    : dispatch.skill;
  const pin = skill !== null ? receipt.extension.declared_pins[skill] : undefined;
  return pin !== undefined ? { model: pin.model, effort: pin.effort } : null;
}

function checkTier(receipt: Receipt): CheckResult | null {
  for (const session of receipt.sessions) {
    for (const dispatch of session.dispatches) {
      const expected = expectedPin(receipt, dispatch);
      if (expected === null) return fail('shape-invalid');
      const tier: TierCheck = checkChildTier(
        dispatch,
        { path: dispatch.child_transcript_path, entries: parseJsonl(dispatch.child_transcript_path) },
        expected,
      );
      if (!tier.pass) return tier;
    }
  }
  return null;
}

function checkArtifacts(receipt: Receipt): CheckResult | null {
  for (const [filePath, expected] of Object.entries(receipt.extension.artifact_sha256)) {
    if (!fs.existsSync(filePath) || sha256File(filePath) !== expected) return fail('artifact-changed');
  }
  return null;
}

export function checkBatchLaneTrace(receipt: Receipt): CheckResult {
  if (receipt.source_revision !== liveHead()) return fail('revision-mismatch');

  const shape = checkShape(receipt);
  if (shape) return shape;

  const overlap = checkSlotOverlap(receipt);
  if (overlap) return overlap;

  const handoffs = receipt.extension.batches.map((batch) => readHandoff(batch.handoff_path));
  const coverage = checkCoverage(receipt, handoffs);
  if (coverage) return coverage;

  if (handoffs.some((handoff) => handoff.skill !== 'write-batch')) return fail('slot-worker-mismatch');

  const slotGroup = checkSlotGroup(receipt, slotPool());
  if (slotGroup) return slotGroup;

  const gates = checkGates(receipt);
  if (gates) return gates;

  const repair = checkRepairScope(receipt);
  if (repair) return repair;

  const tier = checkTier(receipt);
  if (tier) return tier;

  return checkArtifacts(receipt) ?? PASS;
}

function argValue(args: string[], flag: string): string {
  const index = args.indexOf(flag);
  if (index < 0 || index + 1 >= args.length) {
    console.error(`check-batch-lane-trace: missing ${flag} <path>`);
    process.exit(2);
  }
  return args[index + 1];
}

export function main(): void {
  const receiptPath = argValue(process.argv.slice(2), '--receipt');
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as Receipt;
  const result = checkBatchLaneTrace(receipt);
  console.log(JSON.stringify(result));
  process.exit(result.pass ? 0 : 1);
}

if (import.meta.main) {
  main();
}
