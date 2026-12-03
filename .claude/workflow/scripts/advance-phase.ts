#!/usr/bin/env bun
/**
 * advance-phase.ts - checked close for the phase categories the hook cannot
 * finish: parallelizable execution phases close on --manifest coverage, and
 * repairs_with gates close on --gate-handoff acceptance evidence.
 *
 *   advance-phase.ts --from <phase> [--manifest <path>] [--gate-handoff <path>]
 *
 * Exit 0 on advance, cohort-wait, or the just-left no-op; exit 1 naming the
 * refused reason; exit 2 on usage. Evidence is hook state, each admitted
 * record's stored work identity first and the handoff file it names second,
 * the passed manifest plus unit outputs, and the gate run's repairs file: no
 * directory scan, no log reparse, no session identity.
 * A bare `advance-phase.ts --from` runs no route-bound verification gates
 * and no shared promotion; after an accepted residue the close is the
 * printed `recheck_command`: the `recheck-completion.ts` replay that runs
 * those gates, promotion and the step commit.
 */

import * as fs from 'fs';
import * as path from 'path';
import { load as loadYaml } from 'js-yaml';
import {
  advanceFromChecked,
  applyPendingCheckpointToStateContent,
  armManualCheckpointGate,
  collectClosingRoots,
  deleteBlueprintPhaseRecords,
  handoffWritePaths,
  isNeverForked,
  collectDeniedDispatches,
  readLiveHeldFiles,
  reconcileDeniedDispatchesInState,
  recordNeedsPositionReconcile,
  renderHeldPrint,
  TRANSCRIPT_RECONCILE_COMMAND,
  replayCommand,
  signalOriginRetired,
  terminationBlocking,
  terminationForAttempt,
  withProgression
} from '../../hooks/infrastructure/hook-state';
import type {
  DeniedCollect,
  HookStateData,
  ProgressionOutcome,
  SignalOrigin,
  SkillDispatch,
  WorkIdentity
} from '../../hooks/infrastructure/hook-state';
import type { FrozenStepFile } from '../../hooks/infrastructure/hook-state-core';
import { parseHandoffFile } from '../../hooks/infrastructure/handoff';
import { normalizeRepoRelative, resolveRepoPathField } from '../../hooks/infrastructure/paths';
import { buildCurrent, gateInputsCurrent, runArtifactsCurrent } from '../../hooks/infrastructure/residue-triage';
import { commitPhaseClose, commitStepOutputs, resolveStepOutputs } from '../../hooks/infrastructure/step-commit';
import { commitSourcesFor } from '../../hooks/infrastructure/step-baseline';
import { readRetiredPathSet, readRetiredSet } from '../../skills/_shared/scripts/active-set';
import { sameBlueprintIdentity } from '../../hooks/infrastructure/blueprint-resolution';
import {
  computePhaseSlots,
  formatInvalidSelection,
  getSlotForPhaseIndex,
  parseEffectivePhases
} from '../../hooks/infrastructure/phase-actor';
import type {
  ParsedPhase,
  WorkspaceStateSnapshot
} from '../../hooks/infrastructure/phase-actor';
import type { ParsedHandoff } from '../../hooks/types';
import { withLeaseLock } from '../../hooks/infrastructure/session-lease';
import { getSkillByName } from '../../hooks/infrastructure/skill-registry';
import { attemptEvidenceClear, candidateClear, checkerProblemId, effortProblemId, gateFindingId, hardBreakReplaced, residueDisposition, type Disposition } from '../../hooks/infrastructure/residue-triage';
import { parseRepairsEnvelope } from '../../skills/_shared/scripts/repairs-envelope';
import type { RepairsEnvelope } from '../../skills/_shared/scripts/repairs-envelope';
import { gateReceiptDirs, type GateHandoffLike } from '../../skills/_shared/scripts/gate-repairs';

const USAGE =
  'usage: advance-phase.ts --from <phase> [--manifest <path>] [--gate-handoff <path>]';

// Untyped require: unit-outcomes sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set (same precedent as residue-triage).
// The evaluator is required for close: a missing module refuses the close.
type OutcomesApi = {
  isUnitDispatch: (handoff: Record<string, unknown> | null | undefined) => boolean;
  unfinishedUnits: (manifestDir: string, manifest: { units: unknown[]; blueprint?: unknown; output_dir?: unknown; request_manifest_path?: string }) => Set<string>;
  unitStatus: (manifestDir: string, unit: { unit_id: string }) => 'complete' | 'pending';
  resolveOutputDir: (envelopeDir: string, outputDir: unknown) => string;
  readOutcomes: (manifestDir: string) => {
    requests: Record<string, { units: Record<string, {
      disposition: 'complete' | 'failed' | 'pending' | 'unresolved';
      current?: boolean;
      attempt_id: string;
    }> }>;
  };
};
let outcomesApi: OutcomesApi | null | undefined;
function unitOutcomes(): OutcomesApi {
  if (outcomesApi !== undefined) {
    if (outcomesApi === null) throw new Error('unit-outcome evaluator unavailable');
    return outcomesApi;
  }
  try {
    outcomesApi = require('../../skills/_shared/scripts/unit-outcomes') as OutcomesApi;
  } catch {
    outcomesApi = null;
    throw new Error('unit-outcome evaluator unavailable');
  }
  return outcomesApi;
}

export type AdvanceDecision =
  | { status: 'advanced'; from: string; to: string; blueprint: string; skill: string; commitIndex: number; commitTotal: number; commitFiles: FrozenStepFile[]; commitUnproven: { roots: string[]; reason: string }[]; commitKey: string; closingRoots: string[]; commitPhaseEnteredAt: number }
  | { status: 'already-left'; from: string; current: string }
  | { status: 'cohort-waiting'; from: string; waitingOn: string[] }
  | { status: 'refused'; message: string };

export interface CliArgs {
  from: string;
  manifest: string | null;
  gateHandoff: string | null;
}

interface PhaseRecord {
  key: string;
  record: SkillDispatch;
  handoff: ParsedHandoff | null;
  view: HandoffView | null;
}

// The handoff facts one dispatch record resolves to for the close: stored
// work_identity fields when the record carries the new shape (mode present),
// else the same facts parsed off the record's handoff file. Skill and
// worker_skill are the handoff's worker, never the stored launcher name, so a
// meta-batch-slot record still matches its worker on supersede reads.
// manifest_path null means no string manifest came from anywhere; a null
// repairs_envelope marks a generation record.
interface HandoffView {
  mode: string | undefined;
  skill: string;
  blueprint: string | null;
  phase: string | null;
  units: string[];
  manifest_path: string | null;
  manifest_resolved: boolean;
  unit_dispatch: boolean;
  worker_skill: string;
  route: string | null;
  handoff_id: string | null;
  step_outputs: string[];
  repairs_envelope: RepairsEnvelope | null;
  resolvable: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  let from: string | null = null;
  let manifest: string | null = null;
  let gateHandoff: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from') {
      from = argv[++i] ?? null;
    } else if (arg === '--manifest') {
      manifest = argv[++i] ?? null;
    } else if (arg === '--gate-handoff') {
      gateHandoff = argv[++i] ?? null;
    } else {
      throw new Error(USAGE);
    }
  }
  if (!from) {
    throw new Error(USAGE);
  }
  return { from, manifest, gateHandoff };
}

// A record whose manifest path parses as a repairs envelope is a repair
// record (batch-lane repair writes manifestRel to the repairs file) and adds
// no generation inventory. The view caches the parsed envelope so repair
// reads never re-touch the file.
function repairsEnvelopeFor(manifestPath: string | null): RepairsEnvelope | null {
  if (manifestPath === null) return null;
  try {
    return parseRepairsEnvelope(resolveRepoPathField(manifestPath)).envelope;
  } catch {
    return null;
  }
}

// One record's resolved handoff view. Stored work_identity wins when the
// record carries the new shape (mode is the marker), the parsed handoff file
// is the fallback, and neither yields a null view the caller must guard.
function viewFor(
  record: { handoff_path: string; work_identity?: WorkIdentity },
  handoff?: ParsedHandoff | null
): HandoffView | null {
  const wi = record.work_identity;
  if (wi !== undefined && wi.mode !== undefined) {
    const manifestPath = typeof wi.manifest_path === 'string' && wi.manifest_path !== '' ? wi.manifest_path : null;
    const workerSkill = wi.worker_skill ?? wi.skill;
    return {
      mode: wi.mode,
      skill: workerSkill,
      blueprint: typeof wi.blueprint === 'string' ? wi.blueprint : null,
      phase: typeof wi.phase === 'string' ? wi.phase : null,
      units: wi.units,
      manifest_path: manifestPath,
      manifest_resolved: manifestPath !== null,
      unit_dispatch: wi.unit_dispatch === true,
      worker_skill: workerSkill,
      route: typeof wi.route === 'string' ? wi.route : null,
      handoff_id: typeof wi.handoff_id === 'string' && wi.handoff_id !== '' ? wi.handoff_id : null,
      step_outputs: wi.step_outputs ?? [],
      repairs_envelope: repairsEnvelopeFor(manifestPath),
      resolvable: true
    };
  }
  const parsed = handoff !== undefined ? handoff : parseHandoffFile(record.handoff_path)?.handoff ?? null;
  if (parsed === null) return null;
  const rawManifest = parsed.inputs?.manifest_path;
  const manifestPath = typeof rawManifest === 'string' && rawManifest !== '' ? rawManifest : null;
  const rawRoute = parsed.route;
  return {
    mode: parsed.mode,
    skill: parsed.skill,
    blueprint: typeof parsed.blueprint === 'string' ? parsed.blueprint : null,
    phase: typeof parsed.phase === 'string' ? parsed.phase : null,
    units: handoffUnitIds(parsed),
    manifest_path: manifestPath,
    manifest_resolved: manifestPath !== null,
    unit_dispatch: unitOutcomes().isUnitDispatch(parsed),
    worker_skill: parsed.skill,
    route: typeof rawRoute === 'string' ? rawRoute : null,
    handoff_id: typeof parsed.id === 'string' && parsed.id !== '' ? parsed.id : null,
    step_outputs: resolveStepOutputs(parsed),
    repairs_envelope: repairsEnvelopeFor(manifestPath),
    resolvable: true
  };
}

// Admitted dispatch records whose resolved view is blueprint-mode for this
// blueprint and phase. The stored work identity is evidence first, the
// handoff file a record names second; an old-shape work identity (no mode)
// whose file is already gone still joins on its stored blueprint and phase
// with a null view. Blueprint identity is canonical, not textual: a
// qualified package/name handoff matches the bare workspace name when both
// resolve to the same file, and a missing or non-string blueprint never
// matches.
function handoffRecords(
  state: HookStateData,
  blueprint: string,
  phase: string
): PhaseRecord[] {
  const records: PhaseRecord[] = [];
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    const handoff = parseHandoffFile(record.handoff_path)?.handoff ?? null;
    const view = viewFor(record, handoff);
    if (view !== null
      && view.mode === 'blueprint'
      && typeof view.blueprint === 'string'
      && sameBlueprintIdentity(view.blueprint, blueprint)
      && view.phase === phase) {
      records.push({ key, record, handoff, view });
      continue;
    }
    const identity = record.work_identity;
    if (view === null
      && identity !== undefined
      && typeof identity.blueprint === 'string'
      && sameBlueprintIdentity(identity.blueprint, blueprint)
      && identity.phase === phase) {
      records.push({ key, record, handoff, view });
    }
  }
  return records;
}

function handoffPhase(handoffPath: string): { blueprint: string; phase: string } | null {
  const handoff = parseHandoffFile(handoffPath)?.handoff ?? null;
  if (
    handoff === null ||
    handoff.mode !== 'blueprint' ||
    typeof handoff.blueprint !== 'string' ||
    typeof handoff.phase !== 'string'
  ) {
    return null;
  }
  return { blueprint: handoff.blueprint, phase: handoff.phase };
}

// Unit list of a handoff: work.items[].unit_id, falling back to a bare
// unit_id (top-level, then inputs) where a fixture shape differs.
export function handoffUnitIds(handoff: ParsedHandoff): string[] {
  const work = handoff.work;
  if (work && typeof work === 'object' && !Array.isArray(work)) {
    const items = (work as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      const ids = items.flatMap((item): string[] => {
        const unitId =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>).unit_id
            : undefined;
        return typeof unitId === 'string' && unitId !== '' ? [unitId] : [];
      });
      if (ids.length > 0) {
        return ids;
      }
    }
  }
  const topLevel = handoff.unit_id;
  if (typeof topLevel === 'string' && topLevel !== '') {
    return [topLevel];
  }
  const inputUnit = handoff.inputs?.unit_id;
  return typeof inputUnit === 'string' && inputUnit !== '' ? [inputUnit] : [];
}

// The record's resolved view, derived on first read so a PhaseRecord
// literal carrying only record+handoff (test fixtures) resolves the same
// way a handoffRecords entry does.
function viewOf(entry: PhaseRecord): HandoffView | null {
  if (entry.view === undefined) {
    entry.view = viewFor(entry.record, entry.handoff);
  }
  return entry.view;
}

// A record whose resolved manifest path parses as a repairs envelope is a
// repair record and adds no generation inventory. The view already holds the
// parsed envelope; an unresolvable record is not a repair record.
function isRepairRecord(view: HandoffView | null | undefined): view is HandoffView & { repairs_envelope: RepairsEnvelope } {
  return view !== null && view !== undefined && view.repairs_envelope !== null;
}

// A failed record is excused by its live accepted evidence; retired findings
// and earlier attempts' breaks are history. Failures with no live problem
// stay on the supersede path. coverageMissingUnits reads evaluator output;
// acceptedCoverageUnits subtracts accepted units before checking what is missing.
function recordExcusedByAcceptance(state: HookStateData, record: SkillDispatch, key: string, fresh: { phaseEnteredAt: number }): boolean {
  return record.failure_evidence !== undefined
    && attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, fresh);
}

// A failed record is superseded by a later clean completion of the same
// worker — matched by the handoffs' skill, never the stored launcher name,
// so a meta-batch-slot-N record is superseded by a rerun through any slot —
// opened after the failed record closed. A different worker's success never
// supersedes. The scan covers the live dispatch records plus preserved
// attempt history.
function recordSuperseded(entry: PhaseRecord, records: PhaseRecord[], state: HookStateData, fresh?: { phaseEnteredAt: number }, reviewsWith?: string): boolean {
  const view = viewOf(entry);
  if (view === null || typeof view.blueprint !== 'string') return false;
  const blueprint = view.blueprint;
  const closedAt = entry.record.completed_at;
  if (closedAt === undefined) return false;
  const liveHit = records.some((other) => {
    const otherView = viewOf(other);
    return otherView !== null
      && otherView.skill === view.skill
      && typeof otherView.blueprint === 'string'
      && sameBlueprintIdentity(otherView.blueprint, blueprint)
      && otherView.phase === view.phase
      && other.record.opened_at > closedAt
      && candidateClear(state, { key: other.key, log_path: other.record.log_path, opened_at: other.record.opened_at, completed_at: other.record.completed_at, failure_evidence: other.record.failure_evidence, completion_outcome: other.record.completion_outcome }, fresh);
  });
  if (liveHit) return true;
  if (repairAcceptedByGateRerun(entry, records, state, fresh, reviewsWith)) return true;
  return Object.values(state.attempt_records ?? {}).some((attempt) => {
    if (attempt.opened_at <= closedAt) return false;
    if (!candidateClear(state, { key: attempt.dispatch_id, log_path: attempt.log_path ?? null, opened_at: attempt.opened_at, completed_at: attempt.completed_at, failure_evidence: attempt.failure_evidence, completion_outcome: attempt.completion_outcome }, fresh)) return false;
    const attemptView = viewFor(attempt);
    if (attemptView === null) return false;
    return attemptView.skill === view.skill
      && typeof attemptView.blueprint === 'string'
      && sameBlueprintIdentity(attemptView.blueprint, blueprint)
      && attemptView.phase === view.phase;
  });
}

// The repairs.json bound to one gate handoff: the first receipt-dir
// candidate that parses with gate_handoff_id equal to the handoff's id.
// A repairs file that cannot parse is not this run's acceptance record.
function boundGateRepairs(handoff: ParsedHandoff): {
  found: { path: string; envelope: RepairsEnvelope } | null;
  tried: string[];
} {
  let found: { path: string; envelope: RepairsEnvelope } | null = null;
  const tried: string[] = [];
  const phaseHandoffPath = handoff.inputs?.phase_handoff_path;
  const phaseOutputs: Record<string, unknown> | null = typeof phaseHandoffPath === 'string'
    ? ((parseHandoffFile(phaseHandoffPath)?.handoff.outputs ?? null) as unknown as Record<string, unknown> | null)
    : null;
  for (const dir of gateReceiptDirs(handoff as unknown as GateHandoffLike, phaseOutputs)) {
    const candidate = path.join(dir, 'repairs.json');
    if (!fs.existsSync(candidate)) {
      continue;
    }
    tried.push(candidate);
    try {
      const { envelope } = parseRepairsEnvelope(candidate);
      if (envelope.gate_handoff_id === handoff.id) {
        found = { path: candidate, envelope };
        break;
      }
    } catch {
      // A repairs file that cannot parse is not this run's acceptance record.
    }
  }
  return { found, tried };
}

// A failed repair-lane record is superseded by the clean rerun of the gate
// that issued its repairs: the frozen manifest copy ties the record to the
// envelope, the envelope names the issuing gate, and a later clean record
// of the same skill over the same scope and route whose own bound
// repairs.json lists no repairs is the acceptance that closes the lane.
// Every tie fails closed: no frozen basename, no parsed repair handoff, no
// origin gate, or no clean rerun leaves the failed record blocking.
function repairAcceptedByGateRerun(
  entry: PhaseRecord,
  records: PhaseRecord[],
  state: HookStateData,
  fresh?: { phaseEnteredAt: number },
  reviewsWith?: string
): boolean {
  const view = viewOf(entry);
  if (!isRepairRecord(view)) return false;
  const closedAt = entry.record.completed_at;
  if (closedAt === undefined) return false;
  const envelope = view.repairs_envelope;
  if (view.manifest_path === null) return false;
  if (!path.basename(view.manifest_path).startsWith(envelope.gate_handoff_id + '.')) return false;
  if (entry.handoff === null) return false;
  const origin = records.find((other) => other.handoff?.id === envelope.gate_handoff_id)?.handoff
    ?? Object.values(state.attempt_records ?? {})
      .map((attempt) => parseHandoffFile(attempt.handoff_path)?.handoff ?? null)
      .find((handoff) => handoff?.id === envelope.gate_handoff_id)
    ?? null;
  if (origin === null) return false;
  const originSkill = origin.skill;
  const matchesOrigin = (candidateHandoff: ParsedHandoff | null, candidateView: HandoffView | null): candidateHandoff is ParsedHandoff =>
    candidateHandoff !== null
    && candidateView?.skill === originSkill
    && candidateHandoff.scope === origin.scope
    && candidateHandoff.route === origin.route;
  const hasEmptyReceipt = (handoff: ParsedHandoff): boolean =>
    boundGateRepairs(handoff).found?.envelope.repairs.length === 0;
  // The live window must resolve to the issuing gate's identity. One clear
  // rerun supplies acceptance even when earlier reruns reported findings.
  // The phase's declared reviewer sits outside the gate lane.
  const postClose = records.filter((other) =>
    other.record.opened_at > closedAt
    && !isRepairRecord(viewOf(other))
    && (reviewsWith === undefined || viewOf(other)?.skill.toLowerCase() !== reviewsWith));
  if (postClose.every((other): other is PhaseRecord & { handoff: ParsedHandoff } => matchesOrigin(other.handoff, viewOf(other)))
    && postClose.some((other) => hasEmptyReceipt(other.handoff)
      && candidateClear(state, { key: other.key, log_path: other.record.log_path, opened_at: other.record.opened_at, completed_at: other.record.completed_at, failure_evidence: other.record.failure_evidence, completion_outcome: other.record.completion_outcome }, fresh))) {
    return true;
  }
  return Object.values(state.attempt_records ?? {}).some((attempt) => {
    if (attempt.opened_at <= closedAt) return false;
    const parsed = parseHandoffFile(attempt.handoff_path)?.handoff ?? null;
    const attemptView = viewFor(attempt, parsed);
    if (attemptView === null || !matchesOrigin(parsed, attemptView) || !hasEmptyReceipt(parsed)) return false;
    if (attemptView.phase !== view.phase) return false;
    if (typeof attemptView.blueprint !== 'string' || typeof view.blueprint !== 'string' || !sameBlueprintIdentity(attemptView.blueprint, view.blueprint)) return false;
    return candidateClear(state, { key: attempt.dispatch_id, log_path: attempt.log_path ?? null, opened_at: attempt.opened_at, completed_at: attempt.completed_at, failure_evidence: attempt.failure_evidence, completion_outcome: attempt.completion_outcome }, fresh);
  });
}

// A failed units-path record is superseded by a clean completion of the same
// worker, matched by the handoffs' skill, opened after the failed record
// opened. The current-revision unit proof guards what the closed-after rule
// protected on the other paths; a rerun through a different dispatch name
// (meta-batch-slot-N vs a direct skill) still matches on worker identity.
function recordSupersededByRerun(entry: PhaseRecord, records: PhaseRecord[], state: HookStateData, fresh?: { phaseEnteredAt: number }): boolean {
  const view = viewOf(entry);
  if (view === null || typeof view.blueprint !== 'string') return false;
  const blueprint = view.blueprint;
  const liveHit = records.some((other) => {
    const otherView = viewOf(other);
    return otherView !== null
      && otherView.skill === view.skill
      && typeof otherView.blueprint === 'string'
      && sameBlueprintIdentity(otherView.blueprint, blueprint)
      && otherView.phase === view.phase
      && other.record.opened_at > entry.record.opened_at
      && candidateClear(state, { key: other.key, log_path: other.record.log_path, opened_at: other.record.opened_at, completed_at: other.record.completed_at, failure_evidence: other.record.failure_evidence, completion_outcome: other.record.completion_outcome }, fresh);
  });
  if (liveHit) return true;
  return Object.values(state.attempt_records ?? {}).some((attempt) => {
    if (attempt.opened_at <= entry.record.opened_at) return false;
    if (!candidateClear(state, { key: attempt.dispatch_id, log_path: attempt.log_path ?? null, opened_at: attempt.opened_at, completed_at: attempt.completed_at, failure_evidence: attempt.failure_evidence, completion_outcome: attempt.completion_outcome }, fresh)) return false;
    const attemptView = viewFor(attempt);
    if (attemptView === null) return false;
    return attemptView.skill === view.skill
      && typeof attemptView.blueprint === 'string'
      && sameBlueprintIdentity(attemptView.blueprint, blueprint)
      && attemptView.phase === view.phase;
  });
}

// A manifest whose units array is present and empty (the website
// derived-page lane) needs no generation record and no coverage pass: no
// record can match it and coverage over zero units is empty. The
// unfinished/failed record loop in checkManifestRule still runs. A
// manifest that cannot be parsed reads as non-empty and falls through to
// the checks that report the file's own errors.
function manifestUnitsEmpty(manifestAbs: string): boolean {
  try {
    const parsed: unknown = loadYaml(fs.readFileSync(manifestAbs, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    const units = (parsed as Record<string, unknown>).units;
    return Array.isArray(units) && units.length === 0;
  } catch {
    return false;
  }
}

// Close coverage comes from the shared unit-outcome evaluator, never from
// file presence: a unit is done only with a complete, current disposition
// on the live request. Returns the missing unit ids or a refusal string.
function coverageMissingUnits(manifestArg: string): { missing: string[] } | { error: string } {
  const manifestAbs = resolveRepoPathField(manifestArg);
  let manifest: Record<string, unknown>;
  try {
    const parsed: unknown = loadYaml(fs.readFileSync(manifestAbs, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: `manifest is not a mapping: ${manifestArg}` };
    }
    manifest = parsed as Record<string, unknown>;
  } catch (error) {
    return { error: `manifest unreadable: ${manifestArg} (${error instanceof Error ? error.message : String(error)})` };
  }
  try {
    const missing = unitOutcomes().unfinishedUnits(path.dirname(manifestAbs), manifest as { units: unknown[] });
    return { missing: [...missing].sort() };
  } catch (error) {
    return { error: `unit-outcome evaluator failed for ${manifestArg} (${error instanceof Error ? error.message : String(error)})` };
  }
}

// The replay hint a close refusal carries: the canonical recheck command for
// the record it names, or '' when no live dispatch resolves (a record-less
// signal never gets an invented selector). A dispatch id is
// `session_id:tool_use_id ?? window_key`.
function replayHint(state: HookStateData, key: string): string {
  const [session, id] = key.split(':');
  const record = Object.values(state.skill_dispatches ?? {}).find((dispatch) =>
    dispatch.session_id === session && (dispatch.tool_use_id ?? dispatch.window_key) === id)
    ?? Object.values(state.skill_dispatches ?? {}).find((dispatch) => dispatch.window_key === key)
    ?? Object.values(state.skill_dispatches ?? {}).find((dispatch) =>
      dispatch.session_id === session && (dispatch.tool_use_id === id || dispatch.window_key === id));
  return record === undefined ? '' : `; recheck with ${replayCommand(record)}`;
}

function recordReplayHint(record: SkillDispatch): string {
  return `; recheck with ${replayCommand(record)}`;
}

// A suspended record is an unfinished record whose worker is still running
// under the terminal rule; the refusal names the worker as such.
function runningWorker(record: SkillDispatch): string {
  return record.suspended_stop !== undefined
    ? ` (worker ${record.agent_id ?? 'unknown'} still running)`
    : '';
}

// The close-time form of the scoped refusal: an unfinished record whose
// position cannot decide it is named with the reconcile command, the only
// path that reconstructs it.
function recordPositionHint(record: SkillDispatch): string {
  return recordNeedsPositionReconcile(record, {})
    ? `; transcript position unresolved: run ${TRANSCRIPT_RECONCILE_COMMAND}`
    : '';
}

// Units whose obligation an accepted-current triage problem covers for this
// manifest: accepted residue is a terminal outcome for the named obligation,
// so those units are not missing. Freshness rides on the disposition.
function acceptedCoverageUnits(state: HookStateData, from: string, fresh: { phaseEnteredAt: number }, manifestArg: string): Set<string> {
  const out = new Set<string>();
  const want = normalizeRepoRelative(manifestArg);
  for (const problem of Object.values(state.triage_problems ?? {})) {
    if (problem.phase !== from) continue;
    if (problem.kind !== 'leftover' && problem.kind !== 'checker') continue;
    const scope = problem.bindings?.evaluator;
    const unitIds = scope?.unit_ids ?? [];
    if (scope === undefined || scope.manifest_path !== want || unitIds.length === 0) continue;
    const disposition = residueDisposition(state, problem.problem_id, fresh);
    if (disposition.status === 'accepted' && disposition.current) {
      for (const id of unitIds) out.add(id);
    }
  }
  return out;
}

// Manifest dir for evaluator reads, from the first generation record naming
// one; null when no record carries a manifest (gate-only phases).
function manifestDirForRecords(records: PhaseRecord[]): string | null {
  for (const entry of records) {
    const view = viewOf(entry);
    if (view === null) continue;
    if (isRepairRecord(view)) continue;
    if (!view.unit_dispatch) continue;
    if (view.manifest_path !== null) {
      return path.dirname(resolveRepoPathField(view.manifest_path));
    }
  }
  return null;
}

// A killed run as recorded by completeDispatch: terminal return with no log
// on disk, so the worker's end was never cleanly observed. halt-record (D8):
// the retired prefix (kept only for dead-session closes now) and the current
// returned-without-log record both count.
function isKilledRecord(record: SkillDispatch): boolean {
  return record.completed_at !== undefined
    && typeof record.failure_evidence === 'string'
    && /^(killed run:|NO_LOG:)/.test(record.failure_evidence);
}

// The dispatch carries a still-blocking hard break: an execution or
// context-delivery fact no later completed attempt replaced.
function dispatchBreakBlocking(state: HookStateData, key: string, fresh: { phaseEnteredAt: number }): boolean {
  return Object.values(state.hard_breaks ?? {}).some((fact) =>
    fact.dispatch === key
    && (fact.boundary === 'execution' || fact.boundary === 'context-delivery')
    && !hardBreakReplaced(state, fact, fresh));
}

// The dispatch finished with its own evidence passed or accepted and no
// still-blocking break: the replacement test for supersede and hard-break
// reads alike.
function dispatchClear(state: HookStateData, record: SkillDispatch, key: string, fresh: { phaseEnteredAt: number }): boolean {
  return !dispatchBreakBlocking(state, key, fresh)
    && attemptEvidenceClear(state, { key, log_path: record.log_path, opened_at: record.opened_at, failure_evidence: record.failure_evidence, completion_outcome: record.completion_outcome }, fresh);
}

// The replacement proof a failed dispatch's units and a deferred
// progression's units share (deferral-unit-supersede D1): every named unit
// carries a complete, current outcome whose winning attempt is one of the
// handoff ids of a later clear dispatch of the same skill, opened after
// openedAt. Proof alone never counts the superseded attempt's own outcome:
// the membership test is the whole point, so an unproven unit, a rewrite of
// other units, the deferred record itself, and a vacuous empty unit list
// all fail it.
function unitsProvenByReplacement(
  state: HookStateData,
  units: string[],
  skill: string,
  openedAt: number,
  records: PhaseRecord[],
  manifestDir: string,
  fresh: { phaseEnteredAt: number }
): boolean {
  const replacementIds = records
    .filter((other) => {
      const otherView = viewOf(other);
      return otherView !== null
        && otherView.skill === skill
        && other.record.opened_at > openedAt
        && other.record.completed_at !== undefined
        && dispatchClear(state, other.record, other.key, fresh);
    })
    .flatMap((other): string[] => {
      const id = viewOf(other)?.handoff_id;
      return typeof id === 'string' ? [id] : [];
    });
  const replacements: Set<string> = new Set(replacementIds);
  const requests: ReturnType<OutcomesApi['readOutcomes']>['requests'] = unitOutcomes().readOutcomes(manifestDir).requests;
  return units.length > 0 && units.every((id) => Object.values(requests).some((request) => {
    const proof: (typeof request.units)[string] | undefined = request.units[id];
    return proof !== undefined && proof.disposition === 'complete' && proof.current === true
      && replacements.has(proof.attempt_id);
  }));
}

function unitsProvenComplete(state: HookStateData, entry: PhaseRecord, records: PhaseRecord[], manifestDir: string, fresh: { phaseEnteredAt: number }): boolean {
  const view = viewOf(entry);
  if (view === null) return false;
  const units: string[] = view.units;
  if (!units.every((id) => unitOutcomes().unitStatus(manifestDir, { unit_id: id }) === 'complete')) return false;
  if (entry.record.failure_evidence !== undefined && !recordExcusedByAcceptance(state, entry.record, entry.key, fresh) && !recordSupersededByRerun(entry, records, state, fresh)) return false;
  if (!dispatchBreakBlocking(state, entry.key, fresh)) return true;
  return unitsProvenByReplacement(state, units, view.skill, entry.record.opened_at, records, manifestDir, fresh);
}

// A failed or unfinished record stops blocking only when every unit in its
// handoff is proven complete at the current revision. Proof alone suffices
// when clean completion was observed (a residue or failed verdict means the
// worker finished and reported). A killed or still-unfinished forked record
// additionally needs confirmed termination: something may still be writing.
// Records that never forked ran nothing and need no termination.
function recordExcusedByProof(state: HookStateData, entry: PhaseRecord, records: PhaseRecord[], manifestDir: string | null, fresh: { phaseEnteredAt: number }): boolean {
  if (manifestDir === null) return false;
  const view = viewOf(entry);
  if (view === null) return false;
  const units = view.units;
  if (units.length === 0) return false;
  if (!unitsProvenComplete(state, entry, records, manifestDir, fresh)) return false;
  if (isNeverForked(entry.record)) return true;
  if (entry.record.completed_at !== undefined && !isKilledRecord(entry.record)) return true;
  return terminationForAttempt(state, entry.key, entry.record) !== null;
}

// Units a signal origin attributes: the single unit when known, else every
// unit of the origin dispatch's resolved view. The dispatch id resolves
// through skill_dispatches first; the stored work identity covers a record
// whose handoff file is gone, and ids not in state keep the file read. Null
// means unknown scope, which keeps the whole-phase refusal.
function originUnitIds(state: HookStateData, origin: SignalOrigin | null | undefined): string[] | null {
  if (!origin || origin.dispatch_id === '') return null;
  if (origin.unit_id !== '') return [origin.unit_id];
  const dispatch = state.skill_dispatches?.[origin.dispatch_id];
  const view = dispatch !== undefined
    ? viewFor(dispatch)
    : viewFor({ handoff_path: origin.dispatch_id });
  if (view === null) return null;
  return view.units.length > 0 ? view.units : null;
}

// A refused record key, marked when the denied-dispatch reconcile kept it: the
// record is both denied and receipted, so the operator must clear it by hand.
function recordKeyMention(key: string, conflicts: ReadonlySet<string>): string {
  return conflicts.has(key) ? `${key} (denial-conflict)` : key;
}

// Manifest rule: the passed path must equal inputs.manifest_path of at least
// one admitted record opened after phase_entered_at, no generation record may
// name a different manifest, coverage must hold per the evaluator, and every
// unfinished or failure-marked record must be excused by acceptance or by
// proof (all its units complete at the current revision, plus confirmed
// termination when the worker's end was never cleanly observed). Attempt
// history never forces a proven unit to rerun.
export function checkManifestRule(
  manifestArg: string,
  from: string,
  records: PhaseRecord[],
  enteredAt: number,
  state: HookStateData,
  conflicts: ReadonlySet<string> = new Set<string>()
): string | null {
  const manifestAbs = resolveRepoPathField(manifestArg);
  const zeroUnit = manifestUnitsEmpty(manifestAbs);
  const admitted = records.filter((entry) => entry.record.opened_at > enteredAt);
  const generation = admitted.filter((entry) => !isRepairRecord(viewOf(entry)));
  // A review record naming inputs.unit_ids plus a domain manifest is not a
  // unit dispatch: its manifest counts for neither comparison (#652), while
  // the record stays in the unfinished/failed-dispatch loop below.
  const recordManifest = (entry: PhaseRecord): string | null => {
    const view = viewOf(entry);
    if (view === null || !view.unit_dispatch || view.manifest_path === null) return null;
    return resolveRepoPathField(view.manifest_path);
  };
  if (!zeroUnit && !generation.some((entry) => recordManifest(entry) === manifestAbs)) {
    return `--manifest ${manifestArg} matches no admitted record's inputs.manifest_path for phase ${from}`;
  }
  const different = generation.filter((entry) => {
    const value = recordManifest(entry);
    return value !== null && value !== manifestAbs;
  });
  if (different.length > 0) {
    return `record ${different[0].key} names manifest ${viewOf(different[0])!.manifest_path}, not ${manifestArg}`;
  }
  if (!zeroUnit) {
    const coverage = coverageMissingUnits(manifestArg);
    if ('error' in coverage) {
      return coverage.error;
    }
    const accepted = acceptedCoverageUnits(state, from, { phaseEnteredAt: enteredAt }, manifestArg);
    const missing = coverage.missing.filter((id) => !accepted.has(id));
    if (missing.length > 0) {
      return `manifest coverage incomplete for phase ${from}: missing unit outputs: ${missing.join(', ')}`;
    }
  }
  const manifestDir = path.dirname(manifestAbs);
  for (const entry of records.filter((entry) => entry.record.completed_at === undefined || entry.record.failure_evidence !== undefined)) {
    const entryView = viewOf(entry);
    if (entryView === null) continue;
    if (recordExcusedByAcceptance(state, entry.record, entry.key, { phaseEnteredAt: enteredAt })) continue;
    const units = entryView.units;
    if (units.length === 0) {
      // No unit obligations on the record (the test-adv-par units phase
      // exercises this branch without repairs_with): a later same-skill clean
      // completion supersedes a failure, while an unfinished forked record
      // still holds the live-writer lock.
      if (entry.record.completed_at === undefined) {
        // A record the denied-dispatch reconcile kept as a conflict blocks too:
        // its stamp says the call never ran, its receipt says it did.
        if (conflicts.has(entry.key)
          || (!isNeverForked(entry.record) && terminationForAttempt(state, entry.key, entry.record) === null)) {
          return `unfinished dispatch records for phase ${from}: ${recordKeyMention(entry.key, conflicts)}${runningWorker(entry.record)}${recordPositionHint(entry.record)}${recordReplayHint(entry.record)}`;
        }
        continue;
      }
      if (!recordSuperseded(entry, records, state, { phaseEnteredAt: enteredAt })) {
        return `failed record ${entry.key} for phase ${from} has no superseding completion${recordReplayHint(entry.record)}`;
      }
      continue;
    }
    if (recordExcusedByProof(state, entry, records, manifestDir, { phaseEnteredAt: enteredAt })) continue;
    const unproven = units.filter((id) => unitOutcomes().unitStatus(manifestDir, { unit_id: id }) !== 'complete');
    const named = (unproven.length > 0 ? unproven : units).join(', ');
    if (entry.record.completed_at === undefined) {
      return `unfinished dispatch records for phase ${from}: ${recordKeyMention(entry.key, conflicts)}${runningWorker(entry.record)}${recordPositionHint(entry.record)}${recordReplayHint(entry.record)} (unproven units: ${named})`;
    }
    return `failed record ${entry.key} is not superseded for phase ${from}: uncovered units: ${named}${recordReplayHint(entry.record)}`;
  }
  return null;
}

// Gate rule (criterion 4): --gate-handoff must be the latest-opened admitted
// record for this blueprint and phase, opened after phase_entered_at,
// completed, without failure_evidence, and its repairs file must parse via
// parseRepairsEnvelope with gate_handoff_id equal to the handoff id and
// repairs: [].
function checkGateRule(
  gateArg: string,
  from: string,
  records: PhaseRecord[],
  enteredAt: number,
  state: HookStateData,
  reviewsWith: string | undefined
): string | null {
  const gateAbs = resolveRepoPathField(gateArg);
  const latest = records.reduce<PhaseRecord | null>(
    (best, entry) => (best === null || entry.record.opened_at > best.record.opened_at ? entry : best),
    null
  );
  if (latest === null) {
    return `no admitted dispatch record for phase ${from}`;
  }
  if (resolveRepoPathField(latest.record.handoff_path) !== gateAbs) {
    return `--gate-handoff ${gateArg} is not the latest-opened record for phase ${from} (latest is ${latest.record.handoff_path})`;
  }
  if (latest.record.opened_at <= enteredAt) {
    return `gate record ${latest.record.handoff_path} opened at ${latest.record.opened_at}, not after phase_entered_at ${enteredAt}`;
  }
  if (latest.record.completed_at === undefined) {
    return `gate record ${latest.record.handoff_path} is unfinished${runningWorker(latest.record)}${recordPositionHint(latest.record)}${recordReplayHint(latest.record)}`;
  }
  if (reviewsWith !== undefined) {
    const unfinishedReviews = records.filter((entry) => {
      const entryView = viewOf(entry);
      return entryView !== null
        && entryView.skill.toLowerCase() === reviewsWith.toLowerCase()
        && entry.record.opened_at > enteredAt
        && entry.record.completed_at === undefined;
    });
    if (unfinishedReviews.length > 0) {
      return unfinishedReviews.map((entry) =>
        `review record ${entry.record.handoff_path} for phase ${from} is unfinished${runningWorker(entry.record)}${recordPositionHint(entry.record)}${recordReplayHint(entry.record)}`
      ).join(', ');
    }
  }
  for (const entry of records.filter((entry) => entry.record.failure_evidence !== undefined)) {
    if (viewOf(entry) === null) continue;
    if (!recordSuperseded(entry, records, state, { phaseEnteredAt: enteredAt }, reviewsWith)
      && !recordExcusedByAcceptance(state, entry.record, entry.key, { phaseEnteredAt: enteredAt })) {
      return `gate record ${entry.record.handoff_path} carries failure_evidence and is neither superseded nor accepted${recordReplayHint(entry.record)}`;
    }
  }
  if (latest.handoff === null) {
    return `gate record ${latest.record.handoff_path} cannot resolve its gate-only fields (handoff file gone; handoff id: ${viewOf(latest)?.handoff_id ?? 'unknown'})`;
  }
  const { found, tried } = boundGateRepairs(latest.handoff);
  if (found === null) {
    return `no repairs.json bound to gate handoff ${latest.handoff.id} for phase ${from}${tried.length > 0 ? ` (tried: ${tried.join(', ')})` : ''}`;
  }
  const receipt = found;
  const accept = (): null => {
    for (const d of receipt.envelope.operator_dispositions) {
      process.stdout.write('OPERATOR_DISPOSITION:' + d.unit_id + ':' + d.judgment + ':' + receipt.path + '\n');
    }
    return null;
  };
  // Gate envelope over the active scope: a failed run that covered now-retired
  // designs refuses until a post-selection rerun passes. Dropping the retired
  // repairs without that rerun never passes.
  const retired = readRetiredSet();
  if (retired.length > 0) {
    const retiredPaths = new Set(retired.map((row) => normalizeRepoRelative(row.path)));
    const covered = new Set([
      ...handoffWritePaths(latest.handoff).map(normalizeRepoRelative),
      ...found.envelope.repairs.map((repair) => normalizeRepoRelative(repair.path))
    ]);
    const hit = retired.filter((row) => covered.has(normalizeRepoRelative(row.path)));
    if (hit.length > 0) {
      const newest = Math.max(...hit.map((row) => Date.parse(row.retired_at)));
      if (!Number.isFinite(newest) || latest.record.opened_at < newest) {
        return `gate ${from} covered retired designs and predates the selection; rerun against the active scope (retired: ${hit.map((row) => row.path).join(', ')})`;
      }
    }
    const live = found.envelope.repairs.filter((repair) => !retiredPaths.has(normalizeRepoRelative(repair.path)));
    if (live.length > 0) {
      return `gate ${from} did not accept: ${found.path} lists ${live.length} repair unit(s); exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`;
    }
    return accept();
  }
  if (found.envelope.repairs.length > 0) {
    return `gate ${from} did not accept: ${found.path} lists ${found.envelope.repairs.length} repair unit(s); exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`;
  }
  return accept();
}

// Failed windows whose units are all proven complete at the current
// revision, mirroring checkManifestRule's proof rule. Their breaks and
// leftovers are history, not blockers.
function supersededWindows(state: HookStateData, records: PhaseRecord[], fresh: { phaseEnteredAt: number }): Set<string> {
  const out = new Set<string>();
  const manifestDir = manifestDirForRecords(records);
  if (manifestDir === null) return out;
  for (const failed of records.filter((entry) => entry.record.failure_evidence !== undefined)) {
    const failedView = viewOf(failed);
    if (failedView === null) continue;
    const units = failedView.units;
    if (units.length === 0) continue;
    if (unitsProvenComplete(state, failed, records, manifestDir, fresh)) out.add(failed.key);
  }
  return out;
}

// A leftover problem is stale once no live failed dispatch references its log.
function isStaleLeftover(state: HookStateData, location: string, superseded: Set<string>): boolean {
  const norm = normalizeRepoRelative(location);
  return !Object.entries(state.skill_dispatches ?? {}).some(([key, dispatch]) =>
    normalizeRepoRelative(dispatch.log_path) === norm
    && dispatch.failure_evidence !== undefined
    && !superseded.has(key));
}

// Required gates for the phase skill that never ran in this entry. Blocking
// gates with no binding or a matching phases/phase binding count; routes-
// bound gates are enforced at completion time by the runner's fail-closed
// resolve and stay out of close coverage. Unknown skills and unreadable
// gate files yield no requirements (the runner is their enforcement point).
function uncoveredRequiredGates(state: HookStateData, skillName: string, from: string, enteredAt: number): string[] {
  try {
    const skill = getSkillByName(skillName);
    if (!skill) return [];
    const gatesFile = path.join(path.dirname(skill.path), 'verification-gates.json');
    if (!fs.existsSync(gatesFile)) return [];
    const config: unknown = JSON.parse(fs.readFileSync(gatesFile, 'utf8'));
    const gates = Array.isArray((config as { gates?: unknown }).gates)
      ? (config as { gates: Array<Record<string, unknown>> }).gates
      : [];
    const missing: string[] = [];
    for (const gate of gates) {
      if (gate.enabled === false || gate.blocking !== true) continue;
      if (Array.isArray(gate.routes)) continue;
      if (Array.isArray(gate.phases)) {
        if (!gate.phases.includes(from) && !gate.phases.includes('*')) continue;
      } else if (typeof gate.phase === 'string') {
        if (gate.phase !== from && gate.phase !== '*') continue;
      }
      if (typeof gate.id !== 'string') continue;
      // Runs recorded before residue-verdicts carry no entered_at: they
      // count by execution time like before. Newer records count only in
      // the entry they executed under.
      const covered: boolean = Object.values(state.gate_runs ?? {}).some((run) => {
        const current: boolean = run.skill.toLowerCase() === skillName.toLowerCase() && run.gateId === gate.id && run.phase === from
          && (run.entered_at === undefined ? run.at > enteredAt : run.entered_at === enteredAt)
          && gateInputsCurrent(run)
          && runArtifactsCurrent(run.artifacts ?? {}) && (run.build === undefined || buildCurrent(run.build));
        if (!current || run.outcome?.kind !== 'failed') return current;
        const findingId: string = gateFindingId(run.skill, run.phase, run.entered_at ?? null, run.unit_ids ?? null, run.outcome.output);
        const disposition: Disposition = residueDisposition(state, checkerProblemId(run.gateId, findingId, run.phase), { phaseEnteredAt: enteredAt });
        return disposition.status === 'accepted' && disposition.current;
      });
      if (!covered) missing.push(gate.id);
    }
    return missing;
  } catch {
    return [];
  }
}

// A deferral entry stops listing once every unit of its handoff is proven
// complete and current by later clear dispatches of the same skill
// (deferral-unit-supersede D2): the shared replacement predicate, with the
// entry's own opening time as the cutoff so the deferred dispatch never
// proves itself, and candidates scoped to the entry handoff's own
// blueprint. Legacy entries without opened_at, handoffs yielding no units
// or no manifest path, and entries whose handoff file is gone (handoffPhase
// already returned null) keep blocking or skipping exactly as before.
function deferralProvenByRewrite(
  state: HookStateData,
  deferred: { opened_at?: number; handoff_path: string | null },
  deferredHandoff: ParsedHandoff,
  phase: { blueprint: string; phase: string },
  records: PhaseRecord[] | undefined,
  fresh: { phaseEnteredAt: number }
): boolean {
  if (typeof deferred.opened_at !== 'number') return false;
  const units = handoffUnitIds(deferredHandoff);
  if (units.length === 0) return false;
  const rawManifest = deferredHandoff.inputs?.manifest_path;
  if (typeof rawManifest !== 'string' || rawManifest === '') return false;
  const manifestDir = path.dirname(resolveRepoPathField(rawManifest));
  const candidates = (records ?? handoffRecords(state, phase.blueprint, phase.phase)).filter((entry) => {
    const view = viewOf(entry);
    return view !== null
      && typeof view.blueprint === 'string'
      && sameBlueprintIdentity(view.blueprint, phase.blueprint);
  });
  return unitsProvenByReplacement(state, units, deferredHandoff.skill, deferred.opened_at, candidates, manifestDir, fresh);
}

// Pending-signal refusals for the closing categories (criterion 5), each named.
// Every triage-backed signal reads the one disposition: accepted-current
// admits, everything else refuses.
export function pendingRefusals(state: HookStateData, from: string, entry: { enteredAt: number }, records?: PhaseRecord[]): string[] {
  const names: string[] = [];
  const retired = readRetiredPathSet({});
  names.push(...terminationBlocking(state, retired));
  const fresh = { phaseEnteredAt: entry.enteredAt };
  for (const finding of Object.values(state.pending_verification_gates ?? {})) {
    if (finding.phase !== from || signalOriginRetired(finding.origin, retired)) continue;
    const problemId = checkerProblemId(finding.gateId, finding.finding_id, finding.phase);
    const disposition = residueDisposition(state, problemId, fresh);
    if (disposition.status === 'accepted' && disposition.current) continue;
    names.push(`pending_verification_gate ${finding.gateId} finding ${finding.finding_id} for phase ${from} (disposition: ${disposition.status})`);
  }
  for (const [key, failure] of Object.entries(state.effort_failures ?? {})) {
    if (failure.phase !== from || signalOriginRetired(failure.origin, retired)) continue;
    const problemId = effortProblemId(key, failure);
    const disposition = residueDisposition(state, problemId, fresh);
    if (disposition.status === 'accepted' && disposition.current) continue;
    const units = originUnitIds(state, failure.origin);
    names.push(`effort_failures ${key} (${failure.record_id}) for phase ${from} (disposition: ${disposition.status}${units === null ? '' : `; units: ${units.join(', ')}`})${replayHint(state, key)}`);
  }
  for (const [key, deferred] of Object.entries(state.deferred_progressions ?? {})) {
    if (deferred.handoff_path === null) {
      continue;
    }
    const phase = handoffPhase(deferred.handoff_path);
    if (phase !== null && phase.phase === from && !signalOriginRetired(deferred.origin, retired)) {
      const deferredHandoff = parseHandoffFile(deferred.handoff_path)?.handoff ?? null;
      const units = originUnitIds(state, deferred.origin) ?? (deferredHandoff === null ? [] : handoffUnitIds(deferredHandoff));
      if (deferredHandoff !== null && deferralProvenByRewrite(state, deferred, deferredHandoff, phase, records, fresh)) continue;
      names.push(`deferred_progressions ${key} for phase ${from}${units.length === 0 ? '' : ` (units: ${units.join(', ')})`}${replayHint(state, key)}`);
    }
  }
  return names;
}

// Triage backstop, evaluated after the manifest/gate rules pass: orphan
// checker problems, live hard-break and leftover problems, and required
// gates with no run against the accepted revision. Runs after the rules so
// established refusal precedence is unchanged.
export function triageRefusals(
  state: HookStateData,
  from: string,
  entry: { enteredAt: number; skill: string; reviewsWith?: string },
  records: PhaseRecord[]
): string[] {
  const names: string[] = [];
  const fresh = { phaseEnteredAt: entry.enteredAt };
  const superseded = supersededWindows(state, records, fresh);
  // A later same-skill clean completion makes a failed window's leftovers
  // history; its hard breaks still need unit proof.
  const replaced = new Set([...superseded, ...records
    .filter((record) => record.record.failure_evidence !== undefined && recordSuperseded(record, records, state, fresh, entry.reviewsWith))
    .map((record) => record.key)]);
  const liveFindings = new Set(
    Object.values(state.pending_verification_gates ?? {})
      .filter((finding) => finding.phase === from)
      .map((finding) => checkerProblemId(finding.gateId, finding.finding_id, finding.phase))
  );
  for (const problem of Object.values(state.triage_problems ?? {})) {
    if (problem.phase !== from) continue;
    if (problem.retired_at !== undefined) continue;
    if (problem.kind === 'checker' && liveFindings.has(problem.problem_id)) continue;
    if (problem.kind === 'unknown') continue;
    if (problem.kind === 'hard-break') {
      const fact = state.hard_breaks?.[problem.evidence_revision];
      if (fact?.boundary === 'effort' || fact?.boundary === 'contract-input') continue;
      // A window whose units all prove complete replaced its break the same
      // way a clear completion did.
      if (fact !== undefined && (hardBreakReplaced(state, fact, fresh)
        || (fact.dispatch !== null && superseded.has(fact.dispatch)))) continue;
    }
    if (problem.kind === 'leftover' && isStaleLeftover(state, problem.location, replaced)) continue;
    const disposition = residueDisposition(state, problem.problem_id, fresh);
    if (disposition.status === 'accepted' && disposition.current) continue;
    // Dispatch-attributed problems name the dispatch's units: a
    // context-delivery failure blocks every unit in that dispatch.
    let scope = '';
    if ((problem.kind === 'hard-break' || problem.kind === 'leftover') && problem.dispatch !== undefined && problem.dispatch !== null) {
      const dispatch = state.skill_dispatches?.[problem.dispatch];
      const view = dispatch !== undefined
        ? viewFor(dispatch)
        : viewFor({ handoff_path: problem.dispatch });
      const ids = view === null ? [] : view.units;
      if (ids.length > 0) scope = `; units: ${ids.join(', ')}`;
    }
    names.push(`triage ${problem.kind} ${problem.problem_id} (${problem.obligation}) for phase ${from} (disposition: ${disposition.status}${scope})`);
  }
  for (const gateId of uncoveredRequiredGates(state, entry.skill, from, entry.enteredAt)) {
    names.push(`required gate ${gateId} for phase ${from} has no run record in this entry`);
  }
  return names;
}

// The D4 named-recovery refusal. A record with no usable view blocks the
// close only when it is tied to this phase entry: its stored work identity
// names the closing phase under the same phase_entered_at, or the dispatch
// ran under the closing phase's skill after the entry opened. Tied records
// get the operator recovery command (re-enter the dispatch through
// enter-blueprint.ts rebound at the next phase); untied records are skipped
// and block nothing.
function unresolvableTiedRecords(
  state: HookStateData,
  from: string,
  enteredAt: number,
  closingSkill: string,
  blueprint: string,
  bindings: Record<string, string>,
  nextPhase: string
): string[] {
  const names: string[] = [];
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    if (viewFor(record) !== null) continue;
    const identity = record.work_identity;
    const tied = (identity !== undefined && identity.phase === from && identity.phase_entered_at === enteredAt)
      || (record.skill === closingSkill && record.opened_at > enteredAt);
    if (!tied) continue;
    const bindArg = Object.entries(identity?.bindings ?? bindings).map(([k, v]) => ` --bind ${k}=${v}`).join('');
    const recordBlueprint = typeof identity?.blueprint === 'string' ? identity.blueprint : blueprint;
    names.push(`record ${key} cannot be resolved (handoff file gone and no stored fields); enter that record's dispatch through .claude/workflow/scripts/enter-blueprint.ts ${recordBlueprint}${bindArg} --at ${nextPhase}`);
  }
  return names;
}

export function decide(
  args: CliArgs,
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot,
  content: string,
  collected: DeniedCollect
): ProgressionOutcome<AdvanceDecision> {
  const refuse = (message: string): ProgressionOutcome<AdvanceDecision> => ({
    result: { status: 'refused', message },
    write: null
  });

  const resolution = parseEffectivePhases(snapshot);
  if (resolution.status === 'invalid-selection') {
    return refuse(formatInvalidSelection(resolution));
  }
  if (resolution.status === 'unavailable') {
    return refuse(`no active blueprint phase sequence (${resolution.reason})`);
  }
  const phases = resolution.phases;
  const blueprint = resolution.blueprint;

  const advancement = advanceFromChecked(args.from, phases, snapshot, content);
  if (advancement.status === 'missing-entry-time') {
    return refuse(advancement.message);
  }

  // The saved tuple is the authority: a phase name that does not sit at the
  // saved index is stale, and closing on it would advance the wrong slot.
  const indexedPhase = snapshot.currentPhaseIndex === null ? undefined : phases[snapshot.currentPhaseIndex];
  if (indexedPhase?.name !== snapshot.phase) {
    return refuse(`phase ${args.from} is not current: saved phase ${snapshot.phase === null ? 'none' : `"${snapshot.phase}"`} sits at a different index in the effective blueprint; run .claude/workflow/scripts/reconcile-phase.ts`);
  }

  const slots = computePhaseSlots(phases);
  const currentSlot = snapshot.currentPhaseIndex === null
    ? null
    : getSlotForPhaseIndex(slots, snapshot.currentPhaseIndex);
  if (advancement.status !== 'advanced' || !advancement.write) {
    if (currentSlot === null || !snapshot.phase) {
      return refuse(`phase ${args.from} is not current: no current phase in ${snapshot.path}`);
    }
    const fromSlot = slots.find((slot) => slot.phases.some((phase) => phase.name === args.from)) ?? null;
    if (fromSlot !== null && fromSlot.index === currentSlot.index - 1) {
      return {
        result: { status: 'already-left', from: args.from, current: snapshot.phase },
        write: null
      };
    }
    return refuse(`phase ${args.from} is not current: current phase is ${snapshot.phase}`);
  }

  const fromPhase = currentSlot!.phases.find((phase) => phase.name === args.from) as ParsedPhase;
  const enteredAt = snapshot.phaseEnteredAt as number;

  if (fromPhase.checkpoint) {
    // Still-open dispatch records close through their own recheck command;
    // name it so the refusal line is executable.
    const openCheckpointRecords = handoffRecords(state, blueprint, args.from)
      .filter((entry) => entry.record.completed_at === undefined)
      .map((entry) => recordReplayHint(entry.record));
    return refuse(`phase ${args.from} is a checkpoint phase: it advances on the operator approval path (checkpoint approve), not advance-phase.ts${openCheckpointRecords.join('')}`);
  }

  const needsManifest = fromPhase.parallelizable === true;
  const needsGate = fromPhase.repairs_with !== undefined;
  if (needsGate && args.gateHandoff === null) {
    return refuse(`phase ${args.from} repairs with ${fromPhase.repairs_with}: pass --gate-handoff <path>`);
  }
  if (!needsGate && needsManifest && args.manifest === null) {
    return refuse(`phase ${args.from} is parallelizable: pass --manifest <path>`);
  }
  // Denied dispatches retire here, in this mutation, so the refusals below
  // read the state the close will persist.
  const deniedConflicts = new Set(reconcileDeniedDispatchesInState(state, collected).conflicts.map((conflict) => conflict.key));

  const records = handoffRecords(state, blueprint, args.from);
  const pending = pendingRefusals(state, args.from, { enteredAt }, records);
  if (pending.length > 0) {
    return refuse(`phase ${args.from} close refused: ${pending.join('; ')}`);
  }

  const unresolvable = unresolvableTiedRecords(state, args.from, enteredAt, fromPhase.skill, blueprint, snapshot.blueprintBindings, advancement.to);
  if (unresolvable.length > 0) {
    return refuse(unresolvable.join('; '));
  }
  if (!needsGate && !needsManifest) {
    const completed = records.filter((entry) =>
      viewOf(entry) !== null && entry.record.completed_at !== undefined && entry.record.opened_at > enteredAt);
    if (completed.length === 0) {
      // Open records are the reason nothing completed; name each one's
      // executable recheck instead of leaving the operator to find it.
      const openRecords = records
        .filter((entry) => viewOf(entry) !== null && entry.record.completed_at === undefined)
        .map((entry) => recordReplayHint(entry.record));
      return refuse(`this phase advances from its completion${openRecords.join('')}`);
    }
    const unfinished = records.filter((entry) => viewOf(entry) !== null && entry.record.completed_at === undefined);
    if (unfinished.length > 0) {
      return refuse(`unfinished dispatch records for phase ${args.from}: ${unfinished.map((entry) => `${recordKeyMention(entry.key, deniedConflicts)}${runningWorker(entry.record)}${recordPositionHint(entry.record)}${recordReplayHint(entry.record)}`).join(', ')}`);
    }
    for (const entry of records.filter((entry) => entry.record.failure_evidence !== undefined)) {
      if (viewOf(entry) === null) continue;
      if (!recordSuperseded(entry, records, state, { phaseEnteredAt: enteredAt })
        && !recordExcusedByAcceptance(state, entry.record, entry.key, { phaseEnteredAt: enteredAt })) {
        return refuse(`failed record ${entry.key} for phase ${args.from} is neither superseded nor accepted${recordReplayHint(entry.record)}`);
      }
    }
  }
  if (args.manifest !== null) {
    const refusal = checkManifestRule(args.manifest, args.from, records, enteredAt, state, deniedConflicts);
    if (refusal !== null) {
      return refuse(refusal);
    }
  }
  if (args.gateHandoff !== null) {
    const refusal = checkGateRule(args.gateHandoff, args.from, records, enteredAt, state, fromPhase.reviews_with);
    if (refusal !== null) {
      return refuse(refusal);
    }
  }

  const triage = triageRefusals(state, args.from, { enteredAt, skill: fromPhase.skill, reviewsWith: fromPhase.reviews_with }, records);
  if (triage.length > 0) {
    return refuse(`phase ${args.from} close refused: ${triage.join('; ')}`);
  }

  if (currentSlot!.phases.length > 1) {
    const tracker = !state.cohort_tracker || state.cohort_tracker.slotIndex !== currentSlot!.index
      ? {
          slotIndex: currentSlot!.index,
          phases: currentSlot!.phases.map((phase) => phase.name),
          completed: [] as string[],
          blueprint,
          set_at: Date.now()
        }
      : state.cohort_tracker;
    state.cohort_tracker = tracker;
    if (!tracker.phases.includes(args.from)) {
      return refuse(`phase ${args.from} is not a member of cohort slot ${currentSlot!.index}`);
    }
    if (!tracker.completed.includes(args.from)) {
      tracker.completed.push(args.from);
    }
    if (tracker.completed.length < tracker.phases.length) {
      return {
        result: {
          status: 'cohort-waiting',
          from: args.from,
          waitingOn: tracker.phases.filter((name) => !tracker.completed.includes(name))
        },
        write: null
      };
    }
    delete state.cohort_tracker;
  }

  // 'completed' keeps the records for the walk receipt; the roots still
  // collect so the close commits under them.
  const closingRoots = advancement.to === 'completed'
    ? collectClosingRoots(state, blueprint, phases, advancement.to)
    : deleteBlueprintPhaseRecords(state, blueprint, phases, advancement.to, { sweepDeferred: true });
  if (args.manifest !== null) {
    const manifestAbs = resolveRepoPathField(args.manifest);
    const parsed: unknown = loadYaml(fs.readFileSync(manifestAbs, 'utf8'));
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const outputDir = (parsed as Record<string, unknown>).output_dir;
      if (typeof outputDir === 'string' && outputDir !== '') {
        closingRoots.push(normalizeRepoRelative(unitOutcomes().resolveOutputDir(path.dirname(manifestAbs), outputDir)));
      }
    }
  }

  // Commit context for the closing phase, captured before the write
  // applies: every completed record's frozen list is the candidacy source,
  // with unproven holds when no frozen list proves ownership. Covers
  // manifest, gate-handoff, and plain closes alike.
  const commitFiles: FrozenStepFile[] = [];
  const commitUnproven: { roots: string[]; reason: string }[] = [];
  for (const entry of records) {
    if (entry.record.completed_at === undefined) continue;
    const sources = commitSourcesFor(entry.record, viewOf(entry)?.step_outputs ?? []);
    commitFiles.push(...sources.files);
    commitUnproven.push(...sources.unproven);
  }
  const enteredIndex = phases.findIndex((phase) => phase.name === advancement.to);
  const armed = enteredIndex < 0
    ? null
    : armManualCheckpointGate(state, blueprint, phases, enteredIndex, advancement.enteredAt);
  return {
    result: {
      status: 'advanced',
      from: advancement.from,
      to: advancement.to,
      blueprint,
      skill: fromPhase.skill,
      commitIndex: phases.indexOf(fromPhase) + 1,
      commitTotal: phases.length,
      commitFiles,
      commitUnproven,
      commitKey: `phase:${blueprint}:${advancement.from}:${enteredAt}`,
      closingRoots,
      commitPhaseEnteredAt: enteredAt
    },
    write: (c: string) => {
      const next = advancement.write!(c);
      if (next === null) return null;
      return armed ? applyPendingCheckpointToStateContent(next, armed) : next;
    }
  };
}

function main(): void {
  let args: CliArgs;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
    process.exit(2);
  }

  let decision: AdvanceDecision;
  try {
    decision = withLeaseLock(null, () => {
      const collected = collectDeniedDispatches();
      return withProgression<AdvanceDecision>((state, snapshot, content) =>
        decide(args, state, snapshot, content, collected));
    });
  } catch (error) {
    process.stderr.write(`advance-phase: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }

  switch (decision.status) {
    case 'advanced':
      process.stdout.write(`advance-phase: ${decision.from} -> ${decision.to}\n`);
      try {
        commitStepOutputs({
          blueprint: decision.blueprint,
          skill: decision.skill,
          step: decision.from,
          index: decision.commitIndex,
          total: decision.commitTotal,
          files: decision.commitFiles,
          unproven: decision.commitUnproven,
          commitKey: decision.commitKey
        });
      } catch (error) {
        process.stdout.write(`advance-phase: step commit warning: ${error instanceof Error ? error.message : String(error)}\n`);
      }
      try {
        commitPhaseClose({
          blueprint: decision.blueprint,
          step: decision.from,
          index: decision.commitIndex,
          total: decision.commitTotal,
          roots: decision.closingRoots,
          commitKey: `phase-close:${decision.blueprint}:${decision.from}:${decision.commitPhaseEnteredAt}`
        });
      } catch (error) {
        process.stdout.write(`advance-phase: phase close commit warning: ${error instanceof Error ? error.message : String(error)}\n`);
      }
      for (const line of renderHeldPrint(readLiveHeldFiles().entries)) {
        process.stdout.write(line + '\n');
      }
      process.exit(0);
      break;
    case 'already-left':
      process.stdout.write(`advance-phase: phase ${decision.from} already left; current phase is ${decision.current}\n`);
      process.exit(0);
      break;
    case 'cohort-waiting':
      process.stdout.write(`advance-phase: recorded ${decision.from}; cohort slot waiting on ${decision.waitingOn.join(', ')}\n`);
      process.exit(0);
      break;
    case 'refused':
      process.stderr.write(`advance-phase: refused: ${decision.message}\n`);
      process.exit(1);
  }
}

if (import.meta.main) {
  main();
}
