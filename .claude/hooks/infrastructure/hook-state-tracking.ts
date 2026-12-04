/**
 * HOOK STATE TRACKING
 *
 * Cohort trackers and verification gates.
 * Private module behind the './hook-state' facade.
 */

import * as fs from 'fs';
import * as path from 'path';
import { normalizeRepoRelative, resolveInRepo } from './paths';
import {
  createLedgerHint,
  ledgerAgentDir,
  ledgerFilePositions,
  ledgerHintExists,
  ledgerModeInState,
  ledgerPositionFileName,
  ledgerSessionDir,
  maybeCleanupTurn,
  mkdirLedgerDir,
  encLedgerId,
  publishLedgerFile,
  readLedgerFilesEntry,
  readLedgerMap,
  withLedgerAppendLock
} from './agent-ledger';
import { emit } from './hook-logger';
import { parseHandoffFile } from './handoff';
import {
  computePhaseSlots,
  getSlotForPhaseIndex,
  readEffectivePhaseSnapshot
} from './phase-actor';
import { checkerProblemGate, findingUnitIds, gateRunCurrent, runCoversFinding, unitScopeCovered } from './residue-triage';
import { getSkillByName } from './skill-registry';
import { applyTriageProblems, appendRetiredSignal, BUSINESS_RECORD_AMEND_SKILL, BUSINESS_RECORD_LANE_SKILL, DEFAULT_FINDING_ID, effortProblemId, gateRunKey, hardBreakKey, hardBreakProblem, mutateHookStateStrict, readHookState, readHookStateFromDisk, verificationGateKey, writeHardBreakFact } from './hook-state-core';
import type {
  AgentLifecycleEntry,
  AgentLifecycleEvent,
  AttemptRecord,
  CompletionNoticeState,
  DeclaredOutputWindow,
  ConfirmedTermination,
  DeferredProgression,
  EffortFailure,
  ExpectedPin,
  FindingGate,
  GateAttempt,
  GateInput,
  GateRun,
  HookStateData,
  PendingInlineCompletion,
  CohortTracker,
  PendingSkillStop,
  PendingVerificationGateState,
  RecoveredChildProof,
  RetiredSignal,
  SignalOrigin,

  SkillDispatch,
  SlotDispatch,
  StepBaseline,
  StopCondition,
  SuspendedStop,
  BackgroundTaskSnapshot,
  TerminalOutputSnapshot,
  TriageBuildBinding,
  TriageProblem,
  WorkIdentity
} from './hook-state-core';

// The outside-hooks command that reconstructs positions for records and
// claims stamped before this leaf: every refusal that cannot decide an
// admission because its state lacks a valid position names it.
export const TRANSCRIPT_RECONCILE_COMMAND = 'bun .claude/hooks/scripts/reconcile-transcript-positions.ts';
import { intersectRoots, resolveStepOutputs } from './step-baseline';
import { readTranscriptLinesBackward } from './effort-evidence';
import type { ParsedHandoff } from '../types';
import {
  positionHolds,
  sameTranscriptPosition,
  readTranscriptTail,
  stampAdmissionPosition,
  stampTranscriptPosition
} from './transcript-position';
import type { TranscriptLine, TranscriptPosition, TranscriptTail } from './transcript-position';

export const DECLARED_OUTPUT_WINDOW_TTL_MS = 3_600_000;

// The worker transcript lives under the main transcript's directory:
// <dirname(transcript_path)>/<session_id>/subagents/agent-<agent_id>.jsonl
export function deriveAgentTranscriptPath(transcriptPath: string | null, sessionId: string, agentId: string): string | null {
  if (transcriptPath === null) return null;
  return path.join(path.dirname(transcriptPath), sessionId, 'subagents', 'agent-' + agentId + '.jsonl');
}

// Claude Code keeps every subagent transcript of a session flat in the
// session's subagents/ directory, so one subagent's transcript is the
// sibling of another's: <dirname(worker_transcript)>/agent-<agent_id>.jsonl
export function deriveSiblingAgentTranscriptPath(workerTranscriptPath: string | null, agentId: string): string | null {
  if (workerTranscriptPath === null) return null;
  return path.join(path.dirname(workerTranscriptPath), 'agent-' + agentId + '.jsonl');
}

// Host stamps that mean the call was denied before the tool ran. Any other
// stamp (interrupted, cancelled) or none keeps today's behavior.
export const DENIED_DISPATCH_KINDS = [
  'permission-rule',
  'user-rejected',
  'automode-blocked',
  'automode-unavailable',
  'automode-parsing-error'
] as const;

export type DenialKind = typeof DENIED_DISPATCH_KINDS[number];

function isDenialKind(kind: string): kind is DenialKind {
  return (DENIED_DISPATCH_KINDS as readonly string[]).includes(kind);
}

function firstNonEmpty(...values: (string | null | undefined)[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }
  return null;
}

export function parseTranscriptLine(line: string): Record<string, unknown> | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    return null;
  }
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed as Record<string, unknown>
    : null;
}

export function hasToolResultFor(entry: Record<string, unknown>, toolUseId: string): boolean {
  const message = entry.message;
  if (message === null || typeof message !== 'object') return false;
  const content = (message as { content?: unknown }).content;
  if (!Array.isArray(content)) return false;
  return content.some((block) => block !== null && typeof block === 'object'
    && (block as Record<string, unknown>).type === 'tool_result'
    && (block as Record<string, unknown>).tool_use_id === toolUseId);
}

export interface DenialHit {
  kind: string | null;
  line: TranscriptLine;
}

// The host's denial stamps for already-buffered transcript lines: the first
// line for a session whose tool_result block carries a wanted id decides
// that id — a non-empty toolDenialKind is the stamp, anything else resolves
// null. A resolved id is never revisited.
export function denialHits(
  lines: TranscriptLine[],
  wanted: Map<string, Set<string>>
): Map<string, Map<string, DenialHit>> {
  const resolved = new Map<string, Map<string, DenialHit>>();
  for (const line of lines) {
    const entry = parseTranscriptLine(line.text);
    if (entry === null || typeof entry.sessionId !== 'string') continue;
    const ids = wanted.get(entry.sessionId);
    if (ids === undefined || ids.size === 0) continue;
    for (const id of [...ids]) {
      if (!hasToolResultFor(entry, id)) continue;
      const kind = entry.toolDenialKind;
      let bySession = resolved.get(entry.sessionId);
      if (bySession === undefined) {
        bySession = new Map();
        resolved.set(entry.sessionId, bySession);
      }
      bySession.set(id, { kind: typeof kind === 'string' && kind !== '' ? kind : null, line });
      ids.delete(id);
    }
    if ([...wanted.values()].every((sessionIds) => sessionIds.size === 0)) break;
  }
  return resolved;
}

type DeclaredOutputAuthority = Pick<DeclaredOutputWindow, 'handoff_path' | 'exact_paths' | 'directory_roots' | 'business_paths' | 'create_only_business_paths' | 'amend_business_paths' | 'read_business_paths'>;

function normalizeDirectoryRoot(filePath: string): string {
  return normalizeRepoRelative(filePath).replace(/\/+$/, '');
}

export function buildDeclaredOutputAuthority(
  handoffPath: string,
  handoff: ParsedHandoff
): DeclaredOutputAuthority {
  const exactPaths = [handoff.outputs.log_path]
    .filter((value): value is string => typeof value === 'string')
    .map(normalizeRepoRelative);
  const directoryRoots = typeof handoff.outputs.deliverable_dir === 'string'
    ? [normalizeDirectoryRoot(handoff.outputs.deliverable_dir)]
    : [];
  const sourcePathLists: string[][] = (handoff.work?.items ?? [])
    .flatMap((item) => item.source_paths === undefined ? [] : [item.source_paths]);

  const businessPaths: string[] = (handoff.outputs.business_paths ?? []).map(normalizeRepoRelative);
  const createOnly: boolean = handoff.skill === BUSINESS_RECORD_LANE_SKILL;
  const amend: boolean = handoff.skill === BUSINESS_RECORD_AMEND_SKILL;
  return {
    handoff_path: handoffPath,
    exact_paths: exactPaths,
    directory_roots: directoryRoots,
    business_paths: createOnly || amend ? [] : businessPaths,
    ...(createOnly ? { create_only_business_paths: businessPaths, claimed_business_paths: [] } : {}),
    ...(amend ? { amend_business_paths: businessPaths } : {}),
    ...(sourcePathLists.length === 0
      ? {}
      : { read_business_paths: [...new Set(sourcePathLists.flat().map(normalizeRepoRelative))] })
  };
}

export interface DispatchIdentity {
  session_id: string;
  tool_use_id?: string;
  skill: string;
  log_path: string;
  // Admission baseline captured by the pretool caller (git automation only);
  // stored verbatim on the new record. Absent for callers without capture.
  baseline?: StepBaseline;
  // The calling lane of this Skill call, apart from agent_id (the worker the
  // receipt binds). Stored verbatim; the denial reconcile reads them.
  caller_agent_id?: string;
  caller_transcript_path?: string;
  // Transcript positions fixed by the caller at admission: the resolved
  // transcript this call's tool_result lands in, its admission stamp (null
  // when unreadable), and unavailable marking the record's pre-position
  // verdicts when no transcript could be resolved at all.
  transcript_path?: string | null;
  admission_position?: TranscriptPosition | null;
  transcript_unavailable?: boolean;
  // Work identity fixed by the caller at admission; stored verbatim.
  work_identity?: WorkIdentity;
}

// Whether the recorded session's transcript ended: `claude -p` always writes
// a `cost-state` entry as the transcript's final line on exit, clean or
// crashed; a transcript without it is a live session. Unreadable paths stay
// unended so the admission guard refuses rather than guessing.
function sessionTranscriptEnded(transcriptPath: string | undefined): boolean {
  if (typeof transcriptPath !== 'string' || transcriptPath === '') return false;
  try {
    let lastLine = '';
    for (const line of readTranscriptLinesBackward(transcriptPath)) {
      if (line.trim() === '') continue;
      lastLine = line;
      break;
    }
    if (lastLine === '') return false;
    return (JSON.parse(lastLine) as { type?: unknown }).type === 'cost-state';
  } catch {
    return false;
  }
}

export function openDeclaredOutputWindow(
  normalizedHandoffPath: string,
  authority: DeclaredOutputAuthority,
  now: number = Date.now(),
  dispatch?: DispatchIdentity
): void {
  const candidate: SkillDispatch | null = dispatch ? resolveDispatchByWindowKey(normalizedHandoffPath) : null;
  const endedDispatch: SkillDispatch | null = candidate !== null
    && candidate.completed_at === undefined
    && blueprintDispatchMode(candidate)
    && sessionTranscriptEnded(candidate.caller_transcript_path)
    ? candidate : null;
  mutateHookStateStrict((state) => {
    state.active_declared_output_windows = state.active_declared_output_windows || {};
    state.active_declared_output_windows[normalizedHandoffPath] = {
      ...authority,
      opened_at: now,
      expires_at: now + DECLARED_OUTPUT_WINDOW_TTL_MS
    };
    if (dispatch) {
      pruneSkillDispatches(state, now);
      const existing = state.skill_dispatches?.[normalizedHandoffPath];
      if (existing && existing.completed_at === undefined) {
        // A dead session's unfinished record is reclaimable: the caller
        // transcript ends on the session-exit marker (cost-state), so the
        // Skill call can never return a completion for that claim.
        if (endedDispatch !== null
          && existing.session_id === endedDispatch.session_id
          && existing.opened_at === endedDispatch.opened_at
          && existing.handoff_path === endedDispatch.handoff_path
          && existing.tool_use_id === endedDispatch.tool_use_id
          && existing.caller_transcript_path === endedDispatch.caller_transcript_path) {
          preserveAttemptRecord(state, normalizedHandoffPath, existing);
          delete state.skill_dispatches![normalizedHandoffPath];
        } else if (recordNeedsPositionReconcile(existing, {})) {
        // The held record's transcript is resolvable but its position cannot
        // decide it: the retry blocks until the reconcile command
        // reconstructs the position once, blueprint mode or not.
        throw new Error(
          `Dispatch admission refused: handoff ${normalizedHandoffPath} ` +
          `has an unreconciled dispatch record whose transcript position is stale or missing ` +
          `(skill ${existing.skill}, session ${existing.session_id}); run ${TRANSCRIPT_RECONCILE_COMMAND}`
        );
        } else if (blueprintDispatchMode(existing)) {
        // Refuse overlapping admission for the same blueprint handoff while
        // its record is unfinished; a completed record is replaced below.
        throw new Error(
          `Blueprint dispatch admission refused: handoff ${normalizedHandoffPath} ` +
          `has an unfinished dispatch record (skill ${existing.skill}, session ${existing.session_id})`
        );
        }
      }
      state.skill_dispatches = state.skill_dispatches || {};
      const record: SkillDispatch = {
        session_id: dispatch.session_id,
        skill: dispatch.skill,
        handoff_path: authority.handoff_path,
        log_path: dispatch.log_path,
        window_key: normalizedHandoffPath,
        opened_at: now
      };
      if (dispatch.tool_use_id !== undefined) {
        record.tool_use_id = dispatch.tool_use_id;
      }
      if (dispatch.baseline !== undefined) {
        record.baseline = dispatch.baseline;
      }
      if (dispatch.caller_agent_id !== undefined) {
        record.caller_agent_id = dispatch.caller_agent_id;
      }
      if (dispatch.caller_transcript_path !== undefined) {
        record.caller_transcript_path = dispatch.caller_transcript_path;
      }
      if (dispatch.transcript_path !== undefined) {
        record.transcript_path = dispatch.transcript_path;
      }
      if (dispatch.admission_position != null) {
        record.admission_position = dispatch.admission_position;
        // The denial reconcile resumes at the admission stamp until a tail
        // scan advances it.
        record.scan_position = dispatch.admission_position;
      }
      if (dispatch.transcript_unavailable === true) {
        record.transcript_unavailable = true;
      }
      if (dispatch.work_identity !== undefined) {
        record.work_identity = dispatch.work_identity;
      }
      if (existing !== undefined) preserveAttemptRecord(state, normalizedHandoffPath, existing);
      state.skill_dispatches[normalizedHandoffPath] = record;
      stampOverlapRoots(state, record);
    }
  });
}

// Declared roots for overlap evidence: the record's baseline when captured,
// else best-effort from its handoff (records that bypassed capture).
export function recordDeclaredRoots(record: SkillDispatch): string[] {
  if (record.baseline !== undefined) {
    return record.baseline.roots;
  }
  if (record.handoff_path === '') {
    return [];
  }
  return resolveStepOutputs(parseHandoffFile(record.handoff_path)?.handoff ?? null);
}

function appendUnique(list: string[] | undefined, additions: string[]): string[] | undefined {
  if (additions.length === 0) {
    return list;
  }
  const merged = [...(list ?? [])];
  for (const root of additions) {
    if (!merged.includes(root)) {
      merged.push(root);
    }
  }
  return merged;
}

// Stamp intersection roots on the new record and on every other uncompleted
// record whose declared roots intersect (equal, ancestor, descendant). Runs
// inside the admission mutation so the evidence survives record expiry.
function stampOverlapRoots(state: HookStateData, record: SkillDispatch): void {
  const newRoots = recordDeclaredRoots(record);
  for (const [key, other] of Object.entries(state.skill_dispatches ?? {})) {
    if (key === record.window_key || other.completed_at !== undefined) {
      continue;
    }
    const intersections = intersectRoots(newRoots, recordDeclaredRoots(other));
    if (intersections.length === 0) {
      continue;
    }
    other.overlap_roots = appendUnique(other.overlap_roots, intersections);
    record.overlap_roots = appendUnique(record.overlap_roots, intersections);
  }
}

// Whether the record's handoff parses as blueprint-mode.
function blueprintDispatchMode(record: SkillDispatch): boolean {
  return record.handoff_path !== '' && parseHandoffFile(record.handoff_path)?.handoff.mode === 'blueprint';
}

// Phase of a blueprint-mode handoff record, or null when the record's
// handoff is missing, unparsable, not blueprint-mode, or has no phase.
export function blueprintHandoffPhase(record: { handoff_path: string }): string | null {
  if (record.handoff_path === '') {
    return null;
  }
  const handoff = parseHandoffFile(record.handoff_path)?.handoff ?? null;
  if (handoff === null || handoff.mode !== 'blueprint' || typeof handoff.phase !== 'string') {
    return null;
  }
  return handoff.phase;
}

// Phase names of the current execution slot, null when the current blueprint
// phase cannot be determined (missing state, unreadable blueprint, invalid
// selection, or no current index). Empty set means definitively not in
// blueprint mode.
function currentSlotPhaseNames(): ReadonlySet<string> | null {
  const read = readEffectivePhaseSnapshot();
  if (read.resolution.status !== 'resolved') {
    return read.resolution.status === 'unavailable' && read.resolution.reason === 'non-blueprint-mode'
      ? new Set()
      : null;
  }
  if (read.kind !== 'snapshot') {
    return null;
  }
  const index = read.snapshot.currentPhaseIndex;
  if (index === null) {
    return null;
  }
  const slot = getSlotForPhaseIndex(computePhaseSlots(read.resolution.phases), index);
  return slot === null ? null : new Set(slot.phases.map((phase) => phase.name));
}

// Copy a dispatch record into append-only attempt_records before the hot
// registry deletes it, including the proofs a later retry checks: admission
// baseline, terminal output snapshot, work identity, completion outcome.
// Records preserved before those fields existed carry only the original
// shape, which reads as an attempt with no terminal snapshot. Idempotent
// per `window_key:opened_at`: a second call for the same record keeps the
// first copy.
export function preserveAttemptRecord(
  state: HookStateData,
  key: string,
  record: SkillDispatch,
  extra?: { not_started: 'denied'; denial_kind: string }
): void {
  const attemptKey = `${key}:${record.opened_at}`;
  if (record.notice_line !== undefined) {
    preserveCompletionNotice(state, record);
  }
  state.attempt_records = state.attempt_records || {};
  if (state.attempt_records[attemptKey] !== undefined) {
    return;
  }
  const handoff = record.handoff_path === '' ? null : parseHandoffFile(record.handoff_path)?.handoff ?? null;
  const preserved: AttemptRecord = {
    dispatch_id: key,
    handoff_path: record.handoff_path,
    units: record.work_identity?.units ?? handoffUnitIds(handoff),
    opened_at: record.opened_at,
    termination: terminationForAttempt(state, key, record),
    preserved_at: Date.now(),
    skill: record.skill,
    log_path: record.log_path
  };
  if (record.completed_at !== undefined) {
    preserved.completed_at = record.completed_at;
  }
  if (record.failure_evidence !== undefined) {
    preserved.failure_evidence = record.failure_evidence;
  }
  if (extra !== undefined) {
    preserved.not_started = extra.not_started;
    preserved.denial_kind = extra.denial_kind;
  }
  if (record.baseline !== undefined) {
    preserved.baseline = record.baseline;
  }
  if (record.terminal_snapshot !== undefined) {
    preserved.terminal_snapshot = record.terminal_snapshot;
  }
  if (record.work_identity !== undefined) {
    preserved.work_identity = record.work_identity;
  }
  if (record.completion_outcome !== undefined) {
    preserved.completion_outcome = record.completion_outcome;
  }
  state.attempt_records[attemptKey] = preserved;
}

function skillDispatchExpired(dispatch: SkillDispatch, now: number, slotPhases: ReadonlySet<string> | null): boolean {
  if (slotPhases === null || slotPhases.size > 0) {
    const phase: string | null = blueprintHandoffPhase(dispatch);
    if (phase !== null && (slotPhases === null || slotPhases.has(phase))) {
      return false;
    }
  }
  const horizon: number = dispatch.completed_at !== undefined
    ? dispatch.completed_at + DECLARED_OUTPUT_WINDOW_TTL_MS
    : dispatch.opened_at + DECLARED_OUTPUT_WINDOW_TTL_MS;
  return horizon <= now;
}

function pruneSkillDispatches(state: HookStateData, now: number): void {
  // Blueprint-mode records for the current phase or current slot are exempt
  // from the TTL; withProgression deletes them when an advance leaves their
  // phase. An indeterminable current phase exempts every blueprint record.
  const slotPhases = currentSlotPhaseNames();
  for (const [key, dispatch] of Object.entries(state.skill_dispatches ?? {})) {
    if (skillDispatchExpired(dispatch, now, slotPhases)) {
      preserveAttemptRecord(state, key, dispatch);
      delete state.skill_dispatches![key];
    }
  }
  if (state.skill_dispatches && Object.keys(state.skill_dispatches).length === 0) {
    delete state.skill_dispatches;
  }
  // Attempt evidence past one TTL drops unless something still attributes it:
  // a blueprint-mode handoff phase (the walk's own sweep owns it), a live
  // same-window dispatch, or a standing hard-break fact naming its dispatch.
  for (const [key, attempt] of Object.entries(state.attempt_records ?? {})) {
    if (attempt.preserved_at + DECLARED_OUTPUT_WINDOW_TTL_MS > now) {
      continue;
    }
    if (blueprintHandoffPhase(attempt) !== null) {
      continue;
    }
    if (state.skill_dispatches?.[attempt.dispatch_id] !== undefined) {
      continue;
    }
    if (Object.values(state.hard_breaks ?? {}).some((fact) => fact.dispatch === attempt.dispatch_id)) {
      continue;
    }
    delete state.attempt_records![key];
  }
  if (state.attempt_records && Object.keys(state.attempt_records).length === 0) {
    delete state.attempt_records;
  }
  for (const [key, notice] of Object.entries(state.retired_completion_notices ?? {})) {
    if (!notice.notice_pending && (notice.completed_at ?? notice.opened_at) + DECLARED_OUTPUT_WINDOW_TTL_MS <= now) {
      delete state.retired_completion_notices![key];
    }
  }
}

function prunePendingSkillStops(state: HookStateData, now: number): void {
  if (!state.pending_skill_stops) return;
  for (const [key, stop] of Object.entries(state.pending_skill_stops)) {
    if (stop.received_at + DECLARED_OUTPUT_WINDOW_TTL_MS <= now) {
      delete state.pending_skill_stops[key];
    }
  }
  if (Object.keys(state.pending_skill_stops).length === 0) {
    delete state.pending_skill_stops;
  }
}

export const SLOT_SKILL_PATTERN = /^meta-batch-slot-\d+$/;

export function isSlotSkillName(name: string): boolean {
  return SLOT_SKILL_PATTERN.test(name);
}

function pruneSlotDispatches(state: HookStateData, now: number): void {
  if (!state.slot_dispatches) return;
  for (const [key, dispatch] of Object.entries(state.slot_dispatches)) {
    if (dispatch.claimed_at + DECLARED_OUTPUT_WINDOW_TTL_MS <= now) {
      delete state.slot_dispatches[key];
    }
  }
  if (Object.keys(state.slot_dispatches).length === 0) {
    delete state.slot_dispatches;
  }
}

// Session claim ceiling from the slot pool; 5 when the pool is unreadable.
function sessionMaxClaims(): number {
  try {
    const raw = fs.readFileSync(resolveInRepo('.claude', 'skills', '_shared', 'constants', 'batch-slot-pool.json'), 'utf8');
    const cap = (JSON.parse(raw) as { session_max_claims?: unknown }).session_max_claims;
    return typeof cap === 'number' && Number.isFinite(cap) ? cap : 5;
  } catch {
    return 5;
  }
}

export function claimSlotDispatch(input: { session_id: string; slot: string; handoff_path: string; tool_use_id?: string; transcript_path?: string; agent_id?: string }, now: number = Date.now()): void {
  const key = input.session_id + ':' + input.slot;
  // The claim's transcript is this call's resolved calling lane: an agent
  // call's tool_result lands in its derived agent transcript.
  const claimTranscript = input.transcript_path !== undefined && input.agent_id !== undefined
    ? deriveAgentTranscriptPath(input.transcript_path, input.session_id, input.agent_id) ?? input.transcript_path
    : input.transcript_path;
  // Collision inspection outside the strict lock: a held claim whose own
  // call already holds a tool_result in its stored transcript ended with
  // that call and is reclaimable. Any tool_result resolves it — success or
  // error — so presence in the resolved map answers, never the denial kind.
  // The read is bounded by the claim's stored scan position; a claim whose
  // position cannot decide it refuses naming the reconcile command, a claim
  // stamped transcript_path: null keeps the pre-position occupied verdict.
  let endedClaim: { toolUseId: string; position: TranscriptPosition } | null = null;
  const existing = readHookState(true).slot_dispatches?.[key];
  if (existing?.tool_use_id !== undefined && existing.claimed_at + DECLARED_OUTPUT_WINDOW_TTL_MS > now) {
    const claimPath = typeof existing.transcript_path === 'string' ? existing.transcript_path : null;
    if (claimPath !== null) {
      const heldPosition = existing.scan_position !== undefined
        && existing.scan_position.path === claimPath
        && positionHolds(existing.scan_position);
      if (!heldPosition) {
        throw new Error(`slot ${input.slot} collision unresolved: the held claim's transcript position is stale or missing; run ${TRANSCRIPT_RECONCILE_COMMAND}`);
      }
      const tail = readTranscriptTail(claimPath, existing.scan_position!.byte);
      if (tail !== null && tail.dev === existing.scan_position!.dev && tail.ino === existing.scan_position!.ino) {
        const hits = denialHits(tail.lines, new Map([[existing.session_id, new Set([existing.tool_use_id])]]));
        const hit: DenialHit | undefined = hits.get(existing.session_id)?.get(existing.tool_use_id);
        if (hit !== undefined) {
          endedClaim = { toolUseId: existing.tool_use_id,
            position: { path: claimPath, byte: hit.line.endByte, dev: tail.dev, ino: tail.ino } };
        }
      }
    }
  }
  mutateHookStateStrict((state) => {
    pruneSlotDispatches(state, now);
    state.slot_dispatches = state.slot_dispatches || {};
    const held = state.slot_dispatches[key];
    if (held) {
      // Re-verify inside the lock: only the exact claim the scan proved
      // ended may be replaced; a claim swapped in since — or one carrying
      // no id — stays held and the new claim is refused.
      if (endedClaim === null || held.tool_use_id !== endedClaim.toolUseId
        || existing === undefined || !slotDispatchMatchesSnapshot(held, existing) || !positionHolds(endedClaim.position)) {
        throw new Error('slot ' + input.slot + ' occupied');
      }
      delete state.slot_dispatches[key];
    }
    const cap = sessionMaxClaims();
    const liveClaims = Object.values(state.slot_dispatches).filter((d) => d.session_id === input.session_id);
    if (liveClaims.length >= cap) {
      const unpositioned = liveClaims.some((claim) =>
        claim.tool_use_id !== undefined
        && typeof claim.transcript_path === 'string'
        && !(claim.scan_position !== undefined && claim.scan_position.path === claim.transcript_path && positionHolds(claim.scan_position)));
      throw new Error(
        'session ' + input.session_id + ' reached the slot claim cap of ' + cap
        + (unpositioned ? `; a counted claim's transcript position is stale or missing: run ${TRANSCRIPT_RECONCILE_COMMAND}` : '')
      );
    }
    const record: SlotDispatch = {
      session_id: input.session_id,
      slot: input.slot,
      handoff_path: input.handoff_path,
      claimed_at: now,
      // The claim records its claim-time resolved transcript: null means no
      // lane transcript was reported, absent (claims predating this leaf)
      // means never recorded — bootstrap touches only the recorded-with-path
      // case.
      transcript_path: claimTranscript ?? null
    };
    if (input.tool_use_id !== undefined) {
      record.tool_use_id = input.tool_use_id;
    }
    // The resume stamp sits at the end of this call's tool_use line, so a
    // result already appended (canned transcripts) or still to land is
    // always inside the window; without an id only EOF is honest.
    const stamp = claimTranscript !== undefined
      ? (input.tool_use_id !== undefined
          ? stampAdmissionPosition(claimTranscript, input.tool_use_id)
          : stampTranscriptPosition(claimTranscript))
      : null;
    if (stamp !== null) {
      record.scan_position = stamp;
    }
    state.slot_dispatches[key] = record;
  });
}

function releaseSlotDispatchInState(state: HookStateData, sessionId: string, slot: string, toolUseId?: string, now: number = Date.now()): void {
  pruneSlotDispatches(state, now);
  if (!state.slot_dispatches) return;
  const key = sessionId + ':' + slot;
  // Only the call that made this claim releases it: a release carrying no
  // tool_use_id, or naming a different call, deletes nothing, so a newer
  // claim on the same slot survives an older call's late completion.
  if (toolUseId === undefined || state.slot_dispatches[key]?.tool_use_id !== toolUseId) return;
  delete state.slot_dispatches[key];
  if (Object.keys(state.slot_dispatches).length === 0) {
    delete state.slot_dispatches;
  }
}

export function releaseSlotDispatch(sessionId: string, slot: string, toolUseId?: string, now: number = Date.now()): void {
  mutateHookStateStrict((state) => {
    releaseSlotDispatchInState(state, sessionId, slot, toolUseId, now);
  });
}

// A slot dispatch's worker is its handoff's skill — the same durable source
// the slot claim and the log-route gate read, never the releaseable claim
// record. A slot call whose handoff cannot name the worker keeps the slot
// name (pretool refuses that dispatch before it ever runs).
export function resolveDispatchIdentity(invokedSkill: string, source: ParsedHandoff | string | null): string {
  if (!isSlotSkillName(invokedSkill) || source === null) {
    return invokedSkill;
  }
  const handoff = typeof source === 'string'
    ? parseHandoffFile(source)?.handoff ?? null
    : source;
  return typeof handoff?.skill === 'string' && handoff.skill !== '' ? handoff.skill : invokedSkill;
}

export type BindResult =
  | { status: 'bound'; record: SkillDispatch }
  | { status: 'rejected'; reason: 'missing' | 'claimed' | 'identity-mismatch' };

export function bindDispatchAgentInState(
  state: HookStateData,
  windowKey: string,
  binding: { agent_id: string; task_id?: string; session_id?: string; skill?: string; tool_use_id?: string; expected_pin?: ExpectedPin },
  now: number = Date.now()
): BindResult {
    const recorded: SkillDispatch | undefined = state.skill_dispatches?.[windowKey];
    const existing: SkillDispatch | undefined = recorded !== undefined && !skillDispatchExpired(recorded, now, currentSlotPhaseNames())
      ? recorded
      : undefined;
    const blueprintMode = parseHandoffFile(windowKey)?.handoff.mode === 'blueprint';
    if (blueprintMode) {
      // Blueprint dispatches bind only to their admission record: it must
      // exist, be unclaimed, and carry the receipt's session and tool_use_id.
      // Binding sets agent identity only; opened_at never moves.
      if (!existing) {
        return { status: 'rejected', reason: 'missing' };
      }
      if (existing.claimed_at !== undefined) {
        return { status: 'rejected', reason: 'claimed' };
      }
      if (existing.session_id !== binding.session_id || existing.tool_use_id !== binding.tool_use_id) {
        return { status: 'rejected', reason: 'identity-mismatch' };
      }
      existing.agent_id = binding.agent_id;
      if (binding.task_id !== undefined) {
        existing.task_id = binding.task_id;
      }
      return { status: 'bound', record: existing };
    }
    state.skill_dispatches = state.skill_dispatches || {};
    const target = existing;
    if (target && target.claimed_at !== undefined) {
      // The prior dispatch on this window already completed; a same-args
      // re-dispatch gets a fresh record so its stop is not swallowed.
      const replacement: SkillDispatch = {
        session_id: binding.session_id !== undefined && binding.session_id !== '' ? binding.session_id : target.session_id,
        skill: binding.skill ?? target.skill,
        handoff_path: target.handoff_path,
        log_path: target.log_path,
        window_key: target.window_key,
        agent_id: binding.agent_id,
        opened_at: now
      };
      if (binding.task_id !== undefined) {
        replacement.task_id = binding.task_id;
      }
      if (binding.tool_use_id !== undefined) {
        replacement.tool_use_id = binding.tool_use_id;
      }
      const pin = binding.expected_pin ?? target.expected_pin;
      if (pin !== undefined) {
        replacement.expected_pin = pin;
      }
      if (target.work_identity !== undefined) {
        replacement.work_identity = target.work_identity;
      }
      preserveAttemptRecord(state, windowKey, target);
      state.skill_dispatches[windowKey] = replacement;
      return { status: 'bound', record: replacement };
    }
    if (target) {
      target.agent_id = binding.agent_id;
      if (binding.task_id !== undefined) {
        target.task_id = binding.task_id;
      }
      if (binding.session_id !== undefined && binding.session_id !== '') {
        target.session_id = binding.session_id;
      }
      if (binding.skill !== undefined) {
        target.skill = binding.skill;
      }
      if (binding.tool_use_id !== undefined) {
        target.tool_use_id = binding.tool_use_id;
      }
      if (binding.expected_pin !== undefined) {
        target.expected_pin = binding.expected_pin;
      }
      return { status: 'bound', record: target };
    }
    const created: SkillDispatch = {
      session_id: binding.session_id ?? '',
      skill: binding.skill ?? '',
      handoff_path: windowKey,
      log_path: '',
      window_key: windowKey,
      agent_id: binding.agent_id,
      opened_at: now
    };
    if (binding.task_id !== undefined) {
      created.task_id = binding.task_id;
    }
    if (binding.tool_use_id !== undefined) {
      created.tool_use_id = binding.tool_use_id;
    }
    if (binding.expected_pin !== undefined) {
      created.expected_pin = binding.expected_pin;
    }
    if (recorded !== undefined) {
      preserveAttemptRecord(state, windowKey, recorded);
    }
    state.skill_dispatches[windowKey] = created;
    return { status: 'bound', record: created };
}

export function bindDispatchAgent(
  windowKey: string,
  binding: { agent_id: string; task_id?: string; session_id?: string; skill?: string; tool_use_id?: string; expected_pin?: ExpectedPin },
  now: number = Date.now()
): BindResult {
  const result = mutateHookStateStrict((state): BindResult => {
    const bound: BindResult = bindDispatchAgentInState(state, windowKey, binding, now);
    pruneSkillDispatches(state, now);
    return bound;
  });
  if (result.status === 'rejected') {
    emit('WARN', 'dispatch-bind-rejected', `Blueprint dispatch bind rejected (${result.reason})`, {
      handoff: windowKey,
      reason: result.reason,
      agent_id: binding.agent_id
    });
  }
  return result;
}

export function claimDispatch(windowKey: string, now: number = Date.now()): boolean {
  return mutateHookStateStrict((state) => {
    pruneSkillDispatches(state, now);
    const dispatch = state.skill_dispatches?.[windowKey];
    if (!dispatch || dispatch.claimed_at !== undefined) {
      return false;
    }
    dispatch.claimed_at = now;
    return true;
  });
}

// Test-and-set for the exit-refusal cap: increments the record's refusal
// count inside the strict mutation only while the dispatch is unclaimed,
// uncompleted and below the cap of two, returning whether it incremented.
// The increment is the refusal itself — a print without it is impossible.
// A failed write (the strict mutation throws) refuses nothing.
export function tryIncrementExitRefusal(windowKey: string): boolean {
  try {
    return mutateHookStateStrict((state) => {
      const dispatch = state.skill_dispatches?.[windowKey];
      if (dispatch === undefined
        || dispatch.claimed_at !== undefined
        || dispatch.completed_at !== undefined
        || (dispatch.exit_refusals ?? 0) >= 2) {
        return false;
      }
      dispatch.exit_refusals = (dispatch.exit_refusals ?? 0) + 1;
      return true;
    });
  } catch {
    return false;
  }
}

export type BindClaimResult =
  | { status: 'bound-claimed'; record: SkillDispatch }
  | { status: 'rejected'; reason: string };

// The recheck route's one write for an unclaimed record: recheck the exact
// attempt inside the mutation (a claim or completion landed since the
// judged read keeps that completer's work — recheck adds nothing), refuse
// when a different agent bound or the worker's ledger advanced past the
// judged event, then bind a never-bound record through the shared helper
// and take the claim. A bound record (for example suspended) claims when
// its agent_id equals the judged worker. Pruning runs only after the
// bind, so the worker's ledger entry is rooted before retention sweeps.
// judged_latest_event_index is the position the terminal read judged: a
// stop's own position when the latest event was a stop, the entry's last
// event position for the transcript rule (a start-only or event-less
// entry), -1 when the worker has no ledger entry at all. The ledger
// append lock covers the judged read through the state persist inside
// the state lock, so no fact lands between them and the published claim
// is never stale (#865 F1/F6).

// Test seams mirroring setLedgerProcessLister: bindClaimProbe runs inside
// the claim mutation after the position check (a ledger append may not
// run there — it would wait on the append lock this call holds), and
// claimVisibleProbe runs once the mutation and the append lock are
// released, at the first point an independent process can observe the
// written claim.
let bindClaimProbe: (() => void) | null = null;
export function setBindClaimProbe(probe: (() => void) | null): () => void {
  const previous = bindClaimProbe;
  bindClaimProbe = probe;
  return () => { bindClaimProbe = previous; };
}
let claimVisibleProbe: (() => void) | null = null;
export function setClaimVisibleProbe(probe: (() => void) | null): () => void {
  const previous = claimVisibleProbe;
  claimVisibleProbe = probe;
  return () => { claimVisibleProbe = previous; };
}

export function bindAndClaimDispatchAttempt(
  windowKey: string,
  expected: {
    session_id: string;
    opened_at: number;
    tool_use_id?: string;
    agent_id: string;
    task_id?: string;
    judged_latest_event_index: number;
    claimed_at?: number;
    completed_at?: number;
  },
  now: number = Date.now()
): BindClaimResult {
  // The append lock is taken inside the state lock (the hold wrapper),
  // so a claimant blocked on the state lock never keeps a resumed
  // worker's SubagentStart from publishing — its 3 s deadline is shorter
  // than the state lock wait (#865 F1 live contention).
  const write = mutateHookStateStrict((state): BindClaimResult => {
    const record: SkillDispatch | undefined = state.skill_dispatches?.[windowKey];
    if (record === undefined) {
      return { status: 'rejected', reason: `attempt ${windowKey} no longer has a live record` };
    }
    if (record.session_id !== expected.session_id || record.opened_at !== expected.opened_at
      || record.tool_use_id !== expected.tool_use_id) {
      return { status: 'rejected', reason: `attempt ${windowKey} was replaced since the judged read` };
    }
    if ((record.claimed_at ?? null) !== (expected.claimed_at ?? null)
      || (record.completed_at ?? null) !== (expected.completed_at ?? null)) {
      return { status: 'rejected', reason: `attempt ${windowKey} was claimed or completed after the judged read` };
    }
    if (record.agent_id !== undefined && record.agent_id !== expected.agent_id) {
      return { status: 'rejected', reason: `another agent ${record.agent_id} is bound to attempt ${windowKey}` };
    }
    if (skillDispatchExpired(record, now, currentSlotPhaseNames())) {
      return { status: 'rejected', reason: `attempt ${windowKey} expired before replay could bind and claim it` };
    }
    const entry = readLedgerEntry(state, record.session_id, expected.agent_id);
    const lastPosition = lifecycleEventPosition(entry, (entry?.events.length ?? 0) - 1);
    if (lastPosition !== expected.judged_latest_event_index) {
      return { status: 'rejected', reason: `worker ${expected.agent_id} ledger advanced past the judged event` };
    }
    let bound = record;
    if (record.agent_id === undefined) {
      const bind = bindDispatchAgentInState(state, windowKey, {
        agent_id: expected.agent_id,
        task_id: expected.task_id,
        session_id: record.session_id,
        skill: record.skill,
        tool_use_id: record.tool_use_id
      }, now);
      if (bind.status !== 'bound') {
        return { status: 'rejected', reason: `bind rejected (${bind.reason}) for attempt ${windowKey}` };
      }
      bound = bind.record;
      bound.forked = true;
    }
    bound.claimed_at = now;
    pruneSkillDispatches(state, now);
    bindClaimProbe?.();
    return { status: 'bound-claimed', record: bound };
  }, withLedgerAppendLock);
  claimVisibleProbe?.();
  return write;
}

export function finalizeDispatch(
  windowKey: string,
  notice?: { notice_line: string; dispatch: SkillDispatch },
  now: number = Date.now(),
  outcome?: 'passed' | 'blocked',
  extras?: { terminal_snapshot?: TerminalOutputSnapshot; verified_units?: string[] }
): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (!dispatch) {
      if (notice) {
        preserveCompletionNotice(state, { ...notice.dispatch, completed_at: now, notice_pending: true, notice_line: notice.notice_line });
      }
      return;
    }
    if (dispatch.completed_at === undefined || (outcome !== undefined && dispatch.completion_outcome !== outcome)) {
      dispatch.completed_at = now;
    }
    if (outcome !== undefined) {
      dispatch.completion_outcome = outcome;
    }
    if (extras?.terminal_snapshot !== undefined) {
      dispatch.terminal_snapshot = extras.terminal_snapshot;
    }
    if (extras?.verified_units !== undefined) {
      dispatch.verified_units = extras.verified_units;
    }
    if (notice) {
      dispatch.notice_pending = true;
      dispatch.notice_line = notice.notice_line;
    }
    // The window already carries a termination record: journal this
    // completion now so attempt history shows which attempt the
    // termination bound to before the record ever departs — a
    // phase-exempt record may live indefinitely.
    if (state.termination_records?.[windowKey] !== undefined) {
      preserveAttemptRecord(state, windowKey, dispatch);
    }
    pruneSkillDispatches(state, now);
  });
}

function preserveCompletionNotice(state: HookStateData, record: CompletionNoticeState): void {
  state.retired_completion_notices = state.retired_completion_notices || {};
  state.retired_completion_notices[`${record.window_key}:${record.opened_at}`] = {
    session_id: record.session_id,
    window_key: record.window_key,
    log_path: record.log_path,
    opened_at: record.opened_at,
    completed_at: record.completed_at,
    notice_pending: record.notice_pending,
    notice_line: record.notice_line,
    notice_emitted: record.notice_emitted
  };
}

export function completionNoticeRecords(state: HookStateData): CompletionNoticeState[] {
  return [...Object.values(state.skill_dispatches ?? {}), ...Object.values(state.retired_completion_notices ?? {})];
}

// Takes every pending completion notice of one session, oldest first:
// clears notice_pending and sets notice_emitted under the lock, so each
// line is delivered once across all channels.
export function takeCompletionNotices(sessionId: string): string[] {
  const lines = mutateHookStateStrict((state): string[] => {
    const pending: CompletionNoticeState[] = completionNoticeRecords(state)
      .filter((record) => record.session_id === sessionId && record.notice_pending && typeof record.notice_line === 'string' && record.notice_line !== '')
      .sort((a, b) => (a.completed_at ?? a.opened_at) - (b.completed_at ?? b.opened_at));
    return pending.map((record) => {
      delete record.notice_pending;
      record.notice_emitted = true;
      return record.notice_line!;
    });
  });
  // The live held list rides a real drain only: a bare call stays [] so
  // notices-only routing is untouched. Lazy require: step-commit already
  // imports this module, so a static import would close a cycle. Called
  // outside the mutation because the reader takes its own state locks.
  if (lines.length === 0) {
    return lines;
  }
  const { readLiveHeldFiles, renderHeldPrint } = require('./step-commit') as typeof import('./step-commit');
  return [...lines, ...renderHeldPrint(readLiveHeldFiles().entries)];
}

export function recordDispatchFailure(windowKey: string, evidence: string, now: number = Date.now(), hardBreak = true): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (!dispatch) return;
    dispatch.failure_evidence = evidence;
    if (hardBreak) {
      const parsed = parseHandoffFile(dispatch.handoff_path);
      const phase = typeof parsed?.handoff.phase === 'string' ? parsed.handoff.phase : 'unknown';
      const fact = { category: 'execution-failure', detail: evidence, phase, dispatch: windowKey };
      const factKey = writeHardBreakFact(state, 'execution', fact);
      state.triage_problems = state.triage_problems || {};
      const problem = hardBreakProblem('execution', fact, factKey);
      state.triage_problems[problem.problem_id] = problem;
    }
    pruneSkillDispatches(state, now);
  });
}

export function resolveDispatchByWindowKey(windowKey: string): SkillDispatch | null {
  return readHookState(true).skill_dispatches?.[windowKey] ?? null;
}

export function resolveDispatchByAgent(sessionId: string, agentId: string, state: HookStateData = readHookState(true)): SkillDispatch | null {
  const dispatches = state.skill_dispatches || {};
  for (const dispatch of Object.values(dispatches)) {
    if (dispatch.session_id === sessionId && dispatch.agent_id === agentId) {
      return dispatch;
    }
  }
  return null;
}

export function resolveDispatchByToolUse(toolUseId: string, sessionId: string | null): SkillDispatch | null {
  const dispatches = readHookState(true).skill_dispatches || {};
  for (const dispatch of Object.values(dispatches)) {
    if (dispatch.tool_use_id !== toolUseId) continue;
    if (sessionId !== null && dispatch.session_id !== sessionId) continue;
    return dispatch;
  }
  return null;
}

// ============================================================================
// DENIED DISPATCH RECONCILE
// ============================================================================

export interface DeniedDispatchInput {
  sessionId?: string | null;
  transcriptPath?: string | null;
  agentId?: string | null;
}

export interface DeniedDispatchReport {
  retired: number;
  conflicts: { key: string; kind: string }[];
}

// The transcript that holds this attempt's tool_result: its own caller field,
// else the admission call's transcript for records written before the field
// existed. A nested caller resolves through its own agent transcript.
export function callingTranscriptPath(record: SkillDispatch, input: DeniedDispatchInput): string | null {
  const transcript = firstNonEmpty(record.caller_transcript_path, input.transcriptPath);
  if (transcript === null) {
    return null;
  }
  const agentId = record.caller_transcript_path === undefined
    ? firstNonEmpty(record.caller_agent_id, input.agentId)
    : record.caller_agent_id ?? null;
  return agentId === null ? transcript : deriveAgentTranscriptPath(transcript, record.session_id, agentId);
}

// The resolved transcript for a record under collect/apply: the stamp
// recorded at admission when present, else the legacy derivation.
export function recordTranscriptPath(record: SkillDispatch, input: DeniedDispatchInput): string | null {
  return typeof record.transcript_path === 'string' && record.transcript_path !== ''
    ? record.transcript_path
    : callingTranscriptPath(record, input);
}

// Recover the worker id a lost PostToolUse:Skill receipt never bound: the
// caller transcript's user entry whose tool_result block names the record's
// tool_use_id and whose toolUseResult is a forked receipt (status 'forked'
// plus a non-empty agentId), read from the admission stamp when it still
// holds and from the file head otherwise — the result only ever lands
// after the stamped call. The record's own tool_use_id and a resolvable
// caller transcript are required; anything else refuses naming what was
// checked.
export function recoverForkedReceipt(record: SkillDispatch):
  | { receipt: { agentId: string; taskId?: string } }
  | { refused: string } {
  if (record.tool_use_id === undefined || record.tool_use_id === '') {
    return { refused: 'no tool_use_id on record' };
  }
  const transcript = recordTranscriptPath(record, {});
  if (transcript === null) {
    return { refused: 'no caller transcript on record' };
  }
  const stamp = record.admission_position;
  const fromByte = stamp !== undefined && stamp.path === transcript && positionHolds(stamp) ? stamp.byte : 0;
  const tail = readTranscriptTail(transcript, fromByte);
  if (tail === null) {
    return { refused: `caller transcript unreadable: ${transcript}` };
  }
  let otherSession: string | null = null;
  for (const line of tail.lines) {
    const entry = parseTranscriptLine(line.text);
    if (entry === null || !hasToolResultFor(entry, record.tool_use_id)) continue;
    const entrySession = entry.sessionId;
    if (entrySession !== record.session_id) {
      otherSession = typeof entrySession === 'string' ? entrySession : 'unknown';
      continue;
    }
    const result = entry.toolUseResult;
    if (result === null || typeof result !== 'object' || Array.isArray(result)) {
      return { refused: `tool_result for ${record.tool_use_id} is not a forked receipt` };
    }
    const receipt = result as Record<string, unknown>;
    if (receipt.status !== 'forked' || typeof receipt.agentId !== 'string' || receipt.agentId === '') {
      return { refused: `tool_result for ${record.tool_use_id} is not a forked receipt` };
    }
    const taskId = typeof receipt.taskId === 'string' && receipt.taskId !== ''
      ? receipt.taskId
      : typeof receipt.task_id === 'string' && receipt.task_id !== ''
        ? receipt.task_id
        : undefined;
    return { receipt: { agentId: receipt.agentId, taskId } };
  }
  if (otherSession !== null) {
    return { refused: `tool_result for ${record.tool_use_id} belongs to session ${otherSession}, not ${record.session_id}` };
  }
  return { refused: `no tool_result for tool_use_id ${record.tool_use_id} in caller transcript` };
}

// A record or claim whose transcript is resolvable but whose position cannot
// decide it: reconcile skips it, and the admissions it gates refuse naming
// the reconcile command. Records stamped transcript_unavailable and
// transcript_path: null keep the pre-position verdicts forever.
export function recordNeedsPositionReconcile(record: SkillDispatch, input: DeniedDispatchInput): boolean {
  if (record.transcript_unavailable === true) return false;
  const resolved = recordTranscriptPath(record, input);
  if (resolved === null) return false;
  return !(record.scan_position !== undefined
    && record.scan_position.path === resolved
    && positionHolds(record.scan_position));
}

// The pure transcript IO of a denied-dispatch reconcile, run outside the
// state lock. Each scannable record contributes its stored scan position to
// its transcript's read start; the scan consumes the appended tail only.
export interface DeniedCollect {
  input: DeniedDispatchInput;
  tails: Map<string, TranscriptTail>;
  hits: Map<string, Map<string, DenialHit>>;
  records: Map<string, { record: SkillDispatch; position: TranscriptPosition }>;
}

export function dispatchMatchesSnapshot(record: SkillDispatch, snapshot: SkillDispatch): boolean {
  return record.session_id === snapshot.session_id && record.tool_use_id === snapshot.tool_use_id
    && record.opened_at === snapshot.opened_at && record.transcript_path === snapshot.transcript_path
    && record.caller_transcript_path === snapshot.caller_transcript_path && record.caller_agent_id === snapshot.caller_agent_id
    && record.transcript_unavailable === snapshot.transcript_unavailable
    && sameTranscriptPosition(record.scan_position, snapshot.scan_position);
}

export function slotDispatchMatchesSnapshot(record: SlotDispatch, snapshot: SlotDispatch): boolean {
  return record.session_id === snapshot.session_id && record.tool_use_id === snapshot.tool_use_id
    && record.claimed_at === snapshot.claimed_at && record.transcript_path === snapshot.transcript_path
    && sameTranscriptPosition(record.scan_position, snapshot.scan_position);
}

export function collectDeniedDispatches(input: DeniedDispatchInput = {}): DeniedCollect {
  const collected: DeniedCollect = { input, tails: new Map(), hits: new Map(), records: new Map() };
  const dispatches = readHookState(true).skill_dispatches;
  if (dispatches === undefined) {
    return collected;
  }
  const sessionId = input.sessionId === undefined ? null : input.sessionId;
  // Wanted ids per resolved transcript and each record's read start. A
  // record without a valid position is never read here — it blocks only the
  // admissions its unreconciled state gates, until the reconcile command
  // reconstructs it once.
  const wanted = new Map<string, Map<string, Set<string>>>();
  const starts = new Map<string, number>();
  const seenPairs = new Set<string>();
  for (const [key, record] of Object.entries(dispatches)) {
    if (record.tool_use_id === undefined) continue;
    if (sessionId !== null && record.session_id !== sessionId) continue;
    const transcript = recordTranscriptPath(record, input);
    if (transcript === null) continue;
    if (record.transcript_unavailable === true || record.scan_position === undefined) continue;
    const position: TranscriptPosition = record.scan_position;
    if (position.path !== transcript || !positionHolds(position)) continue;
    const fromByte: number = position.byte;
    collected.records.set(key, { record, position });
    starts.set(transcript, Math.min(starts.get(transcript) ?? Number.MAX_SAFE_INTEGER, fromByte));
    const pair = record.session_id + '\u0000' + record.tool_use_id;
    if (seenPairs.has(pair)) continue;
    seenPairs.add(pair);
    let bySession = wanted.get(transcript);
    if (bySession === undefined) {
      bySession = new Map();
      wanted.set(transcript, bySession);
    }
    let ids = bySession.get(record.session_id);
    if (ids === undefined) {
      ids = new Set();
      bySession.set(record.session_id, ids);
    }
    ids.add(record.tool_use_id);
  }
  for (const [transcript, fromByte] of starts) {
    const tail = readTranscriptTail(transcript, fromByte);
    if (tail === null) continue;
    collected.tails.set(transcript, tail);
    const fileWanted = wanted.get(transcript)!;
    for (const [sid, byId] of denialHits(tail.lines, fileWanted)) {
      let bySession = collected.hits.get(sid);
      if (bySession === undefined) {
        bySession = new Map();
        collected.hits.set(sid, bySession);
      }
      for (const [id, hit] of byId) bySession.set(id, hit);
    }
  }
  return collected;
}

// A stamped record that also holds a receipt, a claim or a completion ran:
// the stamp contradicts the record, so it is kept and reported, never retired.
function denialConflict(record: SkillDispatch): boolean {
  return record.forked !== undefined
    || record.agent_id !== undefined
    || record.task_id !== undefined
    || record.claimed_at !== undefined
    || record.completed_at !== undefined;
}

// Release the slot claim this attempt made, identified by its tool_use_id so a
// later attempt's claim on the same slot is never released.
function releaseAttemptSlotClaim(state: HookStateData, record: SkillDispatch): void {
  if (!state.slot_dispatches || record.tool_use_id === undefined) return;
  for (const [key, claim] of Object.entries(state.slot_dispatches)) {
    if (claim.session_id === record.session_id && claim.tool_use_id === record.tool_use_id) {
      delete state.slot_dispatches[key];
    }
  }
  if (Object.keys(state.slot_dispatches).length === 0) {
    delete state.slot_dispatches;
  }
}

/**
 * Retire the session's host-denied dispatches in one state mutation from an
 * already-collected tail scan: a denied attempt becomes `not_started`
 * evidence and releases its window and claim, so the next admission of the
 * same handoff is not refused. A resolved id advances its record's
 * denied_position and scan_position to the deciding line; an unresolved
 * record advances to the last complete line its tail scan consumed — never
 * past an incomplete trailing line. Runs inside a caller's mutation (phase
 * close); returns the report for its refusals.
 */
export function reconcileDeniedDispatchesInState(
  state: HookStateData,
  collected: DeniedCollect
): DeniedDispatchReport {
  const conflicts: { key: string; kind: string }[] = [];
  const dispatches = state.skill_dispatches;
  if (dispatches === undefined) {
    return { retired: 0, conflicts };
  }
  const sessionId = collected.input.sessionId === undefined ? null : collected.input.sessionId;
  let retired = 0;
  for (const [key, record] of Object.entries(dispatches)) {
    if (record.tool_use_id === undefined) continue;
    if (sessionId !== null && record.session_id !== sessionId) continue;
    const candidate = collected.records.get(key);
    if (candidate === undefined || !dispatchMatchesSnapshot(record, candidate.record) || !positionHolds(candidate.position)) continue;
    const transcript = candidate.position.path;
    const tail = collected.tails.get(transcript);
    if (tail === undefined || tail.dev !== candidate.position.dev || tail.ino !== candidate.position.ino) continue;
    if (!positionHolds({ ...candidate.position, byte: tail.nextByte })) continue;
    // The stored position stays bound to the same file the tail was read
    // from; a replaced transcript is never resolved by a stale offset.
    const position = { dev: tail.dev, ino: tail.ino, path: transcript, byte: 0 };
    const floor = record.scan_position?.byte ?? 0;
    const observed = collected.hits.get(record.session_id)?.get(record.tool_use_id) ?? null;
    const hit = observed !== null && observed.line.endByte > candidate.position.byte ? observed : null;
    if (hit !== null) {
      record.denied_position = { ...position, byte: hit.line.byte };
      record.scan_position = { ...position, byte: Math.max(floor, hit.line.endByte) };
    } else {
      record.scan_position = { ...position, byte: Math.max(floor, tail.nextByte) };
    }
    if (hit !== null && isDenialKind(hit.kind ?? '')) record.denial_kind = hit.kind!;
  }
  for (const [key, record] of Object.entries(dispatches)) {
    if (sessionId !== null && record.session_id !== sessionId) continue;
    const kind: string | undefined = record.denial_kind;
    if (kind === undefined) continue;
    if (denialConflict(record)) {
      conflicts.push({ key, kind });
      emit('WARN', 'denied-dispatch-conflict', 'Denied dispatch kept: the record also holds a receipt, claim or completion', {
        handoff: key,
        skill: record.skill,
        kind
      });
      continue;
    }
    preserveAttemptRecord(state, key, record, { not_started: 'denied', denial_kind: kind });
    releaseAttemptSlotClaim(state, record);
    delete dispatches[key];
    if (state.active_declared_output_windows) {
      delete state.active_declared_output_windows[key];
      if (Object.keys(state.active_declared_output_windows).length === 0) {
        delete state.active_declared_output_windows;
      }
    }
    retired += 1;
  }
  if (Object.keys(dispatches).length === 0) {
    delete state.skill_dispatches;
  }
  return { retired, conflicts };
}

/**
 * Admission-time reconcile: the bounded transcript collection runs outside
 * the strict lock, then one mutation applies it. A null session reconciles
 * nothing.
 */
export function reconcileDeniedDispatches(
  sessionId: string | null,
  input: { transcriptPath: string | null; agentId: string | null }
): DeniedDispatchReport {
  if (sessionId === null) {
    return { retired: 0, conflicts: [] };
  }
  const collected = collectDeniedDispatches({
    sessionId,
    transcriptPath: input.transcriptPath,
    agentId: input.agentId
  });
  return mutateHookStateStrict((state) => reconcileDeniedDispatchesInState(state, collected));
}

export function resolveDispatchByTaskId(taskId: string, sessionId?: string | null): SkillDispatch | null {
  const dispatches: Record<string, SkillDispatch> = readHookState(true).skill_dispatches || {};
  for (const dispatch of Object.values(dispatches)) {
    if (dispatch.task_id !== taskId && dispatch.agent_id !== taskId
      && dispatch.unbound_task_id !== taskId && dispatch.unbound_agent_id !== taskId) {
      continue;
    }
    // Never complete another session's dispatch; records without a session
    // (self-healed binding) match any session.
    if (!sessionId || dispatch.session_id === sessionId || dispatch.session_id === '') {
      return dispatch;
    }
  }
  return null;
}

// Stamp the fork outcome from the Skill response. Skips unknown window
// keys: a response for an unadmitted dispatch stamps nothing.
function stampDispatchForkedInState(
  state: HookStateData,
  windowKey: string,
  forked: boolean,
  unbound?: { agent_id: string; task_id?: string }
): void {
  const dispatch = state.skill_dispatches?.[windowKey];
  if (!dispatch) {
    return;
  }
  // Monotonic: one call yields one response, so a recorded fork is never
  // downgraded by a duplicate delivery.
  if (dispatch.forked === true && forked === false) {
    return;
  }
  dispatch.forked = forked;
  if (unbound !== undefined) {
    dispatch.unbound_agent_id = unbound.agent_id;
    if (unbound.task_id !== undefined) {
      dispatch.unbound_task_id = unbound.task_id;
    }
  }
}

export function stampDispatchForked(
  windowKey: string,
  forked: boolean,
  unbound?: { agent_id: string; task_id?: string }
): void {
  mutateHookStateStrict((state) => {
    stampDispatchForkedInState(state, windowKey, forked, unbound);
  });
}

// True when the harness response itself proves no worker was forked: no
// receipt arrived and no identity was ever bound. Anything else (forked,
// unknown, or carrying an id) keeps the termination barrier.
export function isNeverForked(dispatch: SkillDispatch): boolean {
  return dispatch.forked === false
    && dispatch.task_id === undefined
    && dispatch.agent_id === undefined;
}

// Design paths a handoff writes: batch work items carry output_path (create)
// and path (repair). deliverable_dir is deliberately excluded: it names a
// shared dir, not one design.
export function handoffWritePaths(handoff: ParsedHandoff | null): string[] {
  if (handoff === null) {
    return [];
  }
  const work = (handoff as unknown as { work?: unknown }).work;
  if (work === null || typeof work !== 'object' || Array.isArray(work)) {
    return [];
  }
  const items = (work as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return [];
  }
  const paths: string[] = [];
  for (const item of items) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }
    const record = item as Record<string, unknown>;
    for (const key of ['output_path', 'path']) {
      const value = record[key];
      if (typeof value === 'string' && value !== '') {
        paths.push(value);
      }
    }
  }
  return paths;
}

export function handoffUnitIds(handoff: ParsedHandoff | null): string[] {
  if (handoff === null) {
    return [];
  }
  const work = (handoff as unknown as { work?: unknown }).work;
  if (work === null || typeof work !== 'object' || Array.isArray(work)) {
    return [];
  }
  const items = (work as { items?: unknown }).items;
  if (!Array.isArray(items)) {
    return [];
  }
  const ids: string[] = [];
  for (const item of items) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) {
      continue;
    }
    const value = (item as Record<string, unknown>).unit_id;
    if (typeof value === 'string' && value !== '') {
      ids.push(value);
    }
  }
  return ids;
}

export function buildSignalOrigin(dispatch: SkillDispatch | null, handoff: ParsedHandoff | null, argsPath: string): SignalOrigin | null {
  const dispatchId = dispatch?.window_key ?? (argsPath !== '' ? normalizeRepoRelative(argsPath) : '');
  if (dispatchId === '') {
    return null;
  }
  const ids = handoffUnitIds(handoff);
  return { dispatch_id: dispatchId, unit_id: ids.length === 1 ? ids[0] : '' };
}

// True when the origin attributes work that is entirely retired: at least
// one written path and every written path in the retired set. Missing
// origin, unresolvable handoff, and empty path lists all keep blocking.
export function signalOriginRetired(origin: SignalOrigin | null | undefined, retiredPaths: Set<string>): boolean {
  if (!origin || origin.dispatch_id === '' || retiredPaths.size === 0) {
    return false;
  }
  const handoff = parseHandoffFile(origin.dispatch_id)?.handoff ?? null;
  if (handoff === null) {
    return false;
  }
  const paths = handoffWritePaths(handoff);
  return paths.length > 0 && paths.every((written) => retiredPaths.has(normalizeRepoRelative(written)));
}

export function dispatchWritesRetired(dispatch: SkillDispatch, retiredPaths: Set<string>): boolean {
  if (retiredPaths.size === 0 || dispatch.handoff_path === '') {
    return false;
  }
  const handoff = parseHandoffFile(dispatch.handoff_path)?.handoff ?? null;
  return handoffWritePaths(handoff).some((written) => retiredPaths.has(normalizeRepoRelative(written)));
}

// Whether the window's stored termination was confirmed against this
// exact attempt: an explicit `attempt` binding must equal the record's
// {session_id, opened_at, tool_use_id}; a legacy record with no binding
// covers attempts opened at or before the recorded stop. Anything else
// means the termination belongs to an earlier attempt and must not excuse
// this one.
export function terminationForAttempt(
  state: HookStateData,
  windowKey: string,
  record: SkillDispatch
): ConfirmedTermination | null {
  const termination = state.termination_records?.[windowKey];
  if (termination === undefined) {
    return null;
  }
  if (termination.attempt !== undefined) {
    const attempt = termination.attempt;
    return attempt.session_id === record.session_id
      && attempt.opened_at === record.opened_at
      && attempt.tool_use_id === record.tool_use_id
      ? termination
      : null;
  }
  return record.opened_at <= Date.parse(termination.stopped_at) ? termination : null;
}

export function recordTermination(windowKey: string, record: ConfirmedTermination): boolean {
  return mutateHookStateStrict((state): boolean => {
    const live: SkillDispatch | undefined = state.skill_dispatches?.[windowKey];
    const attempt: ConfirmedTermination['attempt'] = record.attempt;
    if (attempt !== undefined && (live === undefined
      || live.session_id !== attempt.session_id || live.opened_at !== attempt.opened_at
      || live.tool_use_id !== attempt.tool_use_id)) {
      return false;
    }
    state.termination_records = state.termination_records || {};
    // Bind the termination to the live attempt when the caller left it
    // unset so a retry never inherits it (U1/D9).
    if (record.attempt === undefined) {
      if (live !== undefined) {
        record = {
          ...record,
          attempt: {
            session_id: live.session_id,
            opened_at: live.opened_at,
            ...(live.tool_use_id !== undefined ? { tool_use_id: live.tool_use_id } : {})
          }
        };
      }
    }
    state.termination_records[windowKey] = record;
    return true;
  });
}

export function getTerminationRecord(windowKey: string): ConfirmedTermination | null {
  return readHookState(true).termination_records?.[windowKey] ?? null;
}

// Every retired-attributed dispatch still lacking a termination record,
// finished or not: completion is not confirmation, and a finished excluded
// dispatch confirms trivially through the stop script's stillness check.
export function terminationBlocking(state: HookStateData, retiredPaths: Set<string>): string[] {
  if (retiredPaths.size === 0) {
    return [];
  }
  const names: string[] = [];
  for (const [key, dispatch] of Object.entries(state.skill_dispatches ?? {})) {
    if (terminationForAttempt(state, key, dispatch) !== null) {
      continue;
    }
    if (isNeverForked(dispatch)) {
      continue;
    }
    if (!dispatchWritesRetired(dispatch, retiredPaths)) {
      continue;
    }
    names.push(`unconfirmed-termination ${key} (task ${dispatch.task_id ?? dispatch.agent_id ?? 'unknown'})`);
  }
  return names;
}

export function terminationBlockForPath(normalizedPath: string, retiredPaths: Set<string>): string | null {
  if (retiredPaths.size === 0) {
    return null;
  }
  const state = readHookState(true);
  const dispatches = state.skill_dispatches ?? {};
  for (const [key, dispatch] of Object.entries(dispatches)) {
    if (terminationForAttempt(state, key, dispatch) !== null) {
      continue;
    }
    if (isNeverForked(dispatch)) {
      continue;
    }
    if (!dispatchWritesRetired(dispatch, retiredPaths)) {
      continue;
    }
    const handoff = parseHandoffFile(dispatch.handoff_path)?.handoff ?? null;
    if (handoff !== null && windowCoversPath(buildDeclaredOutputAuthority(dispatch.handoff_path, handoff), normalizedPath)) {
      return `unconfirmed-termination ${key} (task ${dispatch.task_id ?? dispatch.agent_id ?? 'unknown'})`;
    }
  }
  return null;
}

export type SessionEndedCloseResult =
  | { status: 'closed'; record: SkillDispatch }
  | { status: 'rejected'; reason: string };

// The one write for a proven-dead session's unfinished attempt (D5): the
// identity guard re-checks the exact record the proofs ran against —
// session/opened/tool_use plus the claim and completion stamps — so a
// replaced, claimed or mid-window-completed record is never overwritten.
// On match the attempt is stamped blocked with the killed-run evidence,
// the execution hard-break fact + triage problem (same shape as
// recordDispatchFailure), and a termination record bound to the attempt.
export function closeSessionEndedAttempt(
  windowKey: string,
  expected: {
    session_id: string;
    opened_at: number;
    tool_use_id?: string;
    claimed_at?: number;
    completed_at?: number;
  },
  extras: { task_id: string; terminal_snapshot?: TerminalOutputSnapshot },
  now: number = Date.now()
): SessionEndedCloseResult {
  return mutateHookStateStrict((state): SessionEndedCloseResult => {
    const record: SkillDispatch | undefined = state.skill_dispatches?.[windowKey];
    if (record === undefined) {
      return { status: 'rejected', reason: `attempt ${windowKey} no longer has a live record` };
    }
    if (record.session_id !== expected.session_id || record.opened_at !== expected.opened_at
      || record.tool_use_id !== expected.tool_use_id) {
      return { status: 'rejected', reason: `attempt ${windowKey} was replaced since the proofs ran` };
    }
    if ((record.claimed_at ?? null) !== (expected.claimed_at ?? null)
      || (record.completed_at ?? null) !== (expected.completed_at ?? null)) {
      return { status: 'rejected', reason: `attempt ${windowKey} was claimed or completed after the proofs ran` };
    }
    const evidence = `killed run: session ${record.session_id} ended`;
    record.completed_at = now;
    record.completion_outcome = 'blocked';
    record.failure_evidence = evidence;
    record.verified_units = [];
    if (extras.terminal_snapshot !== undefined) {
      record.terminal_snapshot = extras.terminal_snapshot;
    }
    const parsed = parseHandoffFile(record.handoff_path);
    const phase = typeof parsed?.handoff.phase === 'string' ? parsed.handoff.phase : 'unknown';
    const fact = { category: 'execution-failure', detail: evidence, phase, dispatch: windowKey };
    const factKey = writeHardBreakFact(state, 'execution', fact);
    state.triage_problems = state.triage_problems || {};
    const problem = hardBreakProblem('execution', fact, factKey);
    state.triage_problems[problem.problem_id] = problem;
    state.termination_records = state.termination_records || {};
    state.termination_records[windowKey] = {
      dispatch_id: windowKey,
      task_id: extras.task_id,
      stopped_at: new Date(now).toISOString(),
      confirmed: true,
      attempt: {
        session_id: record.session_id,
        opened_at: record.opened_at,
        ...(record.tool_use_id !== undefined ? { tool_use_id: record.tool_use_id } : {})
      }
    };
    pruneSkillDispatches(state, now);
    return { status: 'closed', record };
  });
}

export function pendingSkillStopKey(sessionId: string, agentId: string): string {
  return `${sessionId}:${agentId}`;
}

export function lifecycleKey(sessionId: string, agentId: string): string {
  return `${sessionId}:${agentId}`;
}

function ledgerFilesActive(): boolean {
  if (ledgerHintExists()) return true;
  // A caller checking the ledger during a mutation may already own the state lock.
  if (readHookStateFromDisk().state.agent_ledger_converted !== true) return false;
  createLedgerHint();
  return true;
}

export function ledgerView(state: HookStateData, sessionId: string): Record<string, AgentLifecycleEntry> {
  return ledgerFilesActive() ? readLedgerMap(sessionId) : state.agent_lifecycle ?? {};
}

export function readLedgerEntry(state: HookStateData, sessionId: string, agentId: string): AgentLifecycleEntry | undefined {
  return ledgerFilesActive()
    ? readLedgerFilesEntry(sessionId, agentId)
    : state.agent_lifecycle?.[lifecycleKey(sessionId, agentId)];
}

function lifecycleEntry(state: HookStateData, sessionId: string, agentId: string, now: number): AgentLifecycleEntry {
  state.agent_lifecycle = state.agent_lifecycle || {};
  const key = lifecycleKey(sessionId, agentId);
  const entry = state.agent_lifecycle[key] ?? {
    session_id: sessionId,
    agent_id: agentId,
    launched_agents: [],
    launched_shells: [],
    events: [],
    updated_at: now
  };
  state.agent_lifecycle[key] = entry;
  entry.updated_at = now;
  return entry;
}

// A ledger write's mode for this call: the lock-free hint short-circuits
// to files; otherwise the decision runs inside the locked mutation on the
// state just read (the legacy body executes inside that same mutation so
// its write order under the lock is unchanged). The first call returning
// 'files' creates the hint after the lock releases, so later recorders
// skip the lock entirely.
function withLedgerWrite<Result>(files: () => Result, legacy: (state: HookStateData) => Result): Result {
  // File-mode appends hold the ledger append lock — never the state
  // lock, which recorders must not touch — so no fact can publish
  // between the judged position read and the persisted claim inside
  // bindAndClaimDispatchAttempt (#865 F1/F6).
  if (ledgerFilesActive()) return withLedgerAppendLock(files);
  const result = mutateHookStateStrict((state) => ledgerModeInState(state) === 'files'
    ? { mode: 'files' as const }
    : { mode: 'legacy' as const, value: legacy(state) });
  if (result.mode === 'legacy') return result.value;
  return withLedgerAppendLock(() => {
    createLedgerHint();
    return files();
  });
}

// The file-mode shape shared by the recorders: mkdirs mark the agent
// known and answer whether this call created the session folder — the
// cleanup turn a new session earns runs last, after the fact is saved.
function beginFileRecord(sessionId: string, agentId: string): { cleanupTurn: boolean; eventsDir: string } {
  const cleanupTurn = mkdirLedgerDir(ledgerSessionDir(sessionId));
  const dir = ledgerAgentDir(sessionId, agentId);
  mkdirLedgerDir(dir);
  mkdirLedgerDir(path.join(dir, 'events'));
  mkdirLedgerDir(path.join(dir, 'children'));
  mkdirLedgerDir(path.join(dir, 'shells'));
  return { cleanupTurn, eventsDir: path.join(dir, 'events') };
}

// PostToolUse Agent receipt: an async launch binds the child id to the
// launcher's entry; `status: "completed"` and missing agent ids record nothing.
export function recordAgentLaunch(sessionId: string, launcherAgentId: string, childAgentId: string, now: number = Date.now()): void {
  withLedgerWrite(() => {
    const { cleanupTurn } = beginFileRecord(sessionId, launcherAgentId);
    // The child's folder makes the agent known even when no receipt for it
    // ever arrives; an existing child fact is already recorded.
    mkdirLedgerDir(ledgerAgentDir(sessionId, childAgentId));
    publishLedgerFile(
      path.join(ledgerAgentDir(sessionId, launcherAgentId), 'children'),
      encLedgerId(childAgentId) + '.json',
      JSON.stringify({ at: now })
    );
    if (cleanupTurn) maybeCleanupTurn(sessionId);
  }, (state) => {
    const entry = lifecycleEntry(state, sessionId, launcherAgentId, now);
    if (!entry.launched_agents.includes(childAgentId)) {
      entry.launched_agents.push(childAgentId);
    }
    // The child's own entry is created on demand so its events land even if
    // no receipt for it ever arrives.
    lifecycleEntry(state, sessionId, childAgentId, now);
  });
}

// PostToolUse Bash receipt: `tool_response.backgroundTaskId` marks a
// background shell; foreground responses carry none and never reach here.
export function recordShellLaunch(sessionId: string, launcherAgentId: string, backgroundTaskId: string, now: number = Date.now()): void {
  withLedgerWrite(() => {
    const { cleanupTurn } = beginFileRecord(sessionId, launcherAgentId);
    publishLedgerFile(
      path.join(ledgerAgentDir(sessionId, launcherAgentId), 'shells'),
      encLedgerId(backgroundTaskId) + '.json',
      JSON.stringify({ at: now })
    );
    if (cleanupTurn) maybeCleanupTurn(sessionId);
  }, (state) => {
    const entry = lifecycleEntry(state, sessionId, launcherAgentId, now);
    if (!entry.launched_shells.includes(backgroundTaskId)) {
      entry.launched_shells.push(backgroundTaskId);
    }
  });
}

// PostToolUse SubagentHandback receipt: the first success stores the
// worker's report; refused and repeat successes never replace it.
export function recordHandback(sessionId: string, agentId: string, toolUseId: string, message: string, now: number = Date.now()): void {
  withLedgerWrite(() => {
    const { cleanupTurn } = beginFileRecord(sessionId, agentId);
    publishLedgerFile(
      ledgerAgentDir(sessionId, agentId),
      'handback.json',
      JSON.stringify({ tool_use_id: toolUseId, message, at: now })
    );
    if (cleanupTurn) maybeCleanupTurn(sessionId);
  }, (state) => {
    const entry = lifecycleEntry(state, sessionId, agentId, now);
    if (entry.handback === undefined) {
      entry.handback = { tool_use_id: toolUseId, message, at: now };
    }
  });
}

export function recordAgentStart(sessionId: string, agentId: string, now: number = Date.now()): void {
  withLedgerWrite(() => {
    const { cleanupTurn, eventsDir } = beginFileRecord(sessionId, agentId);
    const event: AgentLifecycleEvent = { kind: 'start', at: now };
    // A taken position is another writer's fact, never ours: retry at the
    // next free position.
    let position = (ledgerFilePositions(eventsDir).pop() ?? -1) + 1;
    while (publishLedgerFile(eventsDir, ledgerPositionFileName(position), JSON.stringify(event)) === 'kept') {
      position += 1;
    }
    if (cleanupTurn) maybeCleanupTurn(sessionId);
  }, (state) => {
    lifecycleEntry(state, sessionId, agentId, now).events.push({ kind: 'start', at: now });
  });
}

export interface AgentStopInput {
  // The handback-offer resolution for this stop, judged from the worker's
  // own transcript before the rule runs. Absent resolution (pre-leaf
  // callers) is unreadable evidence, so it suspends as offer-unknown.
  offer?: { state: 'offered' | 'not-offered' | 'unknown'; detail: string | null };
  last_assistant_message?: string;
  background_tasks?: BackgroundTaskSnapshot[];
}

export interface AgentStopVerdict {
  outcome: 'terminal' | 'suspended';
  conditions: StopCondition[];
  // Transcript proofs for launched children the ledger cannot prove
  // terminal, populated only when a caller supplies the child judge
  // (replay recovery). Live callers pass none and the field stays absent.
  recovered_children?: RecoveredChildProof[];
}

// What the child judge answers for one launched child the ledger cannot
// prove terminal: its transcript proof, or the refusal reason the
// child-not-terminal condition carries.
export type AbsentChildJudgment =
  | { proof: RecoveredChildProof }
  | { reason: string };

// The one terminal-stop rule, evaluated inside `recordAgentStop`'s lock and
// consumed identically by the stop handler, the held-stop drain and
// completion-replay. A worker owes a handback when its own transcript's
// latest offer state is offered (Q2); unreadable offer evidence suspends as
// offer-unknown even when a handback is already on the ledger — a delivered
// handback never rescues unreadable evidence (criterion 6); own shells must
// not be listed running; every launched child must hold a terminal latest
// stop with no later SubagentStart. `evaluateAgentStopBefore` re-judges a
// recorded stop by ledger order: the worker's own events before the stop's
// position and each child's events through the stop's frozen child cut
// count, so a child's later terminal stop never makes an earlier worker
// stop terminal and a child resume the stop counted is never dropped, even
// when timestamps coincide. A stop recorded before stops froze their child
// cut falls back to child events stamped before its instant. Callers may
// pass `childJudge`: for a launched child the ledger cannot prove terminal
// — no entry at all, or a retained entry whose latest counted event is not
// a terminal stop — it supplies the verdict (a transcript proof or a
// refusal detail), receiving the child's counted events so it can
// reconcile transcript order; a retained entry whose latest counted event
// is a terminal stop keeps judging by the ledger alone. Live callers pass
// no judge.
export function evaluateAgentStopBefore(state: HookStateData, sessionId: string, agentId: string, stop: AgentStopInput, judged: JudgedStop, childJudge?: (childAgentId: string, childEventsBefore: AgentLifecycleEvent[]) => AbsentChildJudgment): AgentStopVerdict {
  // The mode-aware session map: the passed key on a legacy snapshot, a
  // fresh file listing after conversion.
  return evaluateAgentStopOnMap(ledgerView(state, sessionId), sessionId, agentId, stop, judged, childJudge);
}

// The recorded stop a re-judgment replays: its ledger position, instant
// and frozen child cut (absent on stops recorded before the cut existed).
export interface JudgedStop {
  position: number;
  at: number;
  child_positions?: Record<string, number>;
}

// The position of each launched child's last event in the map a stop is
// judged on: the cut the stop freezes for its re-judgment.
function childPositionsOf(sessionMap: Record<string, AgentLifecycleEntry>, sessionId: string, entry: AgentLifecycleEntry | undefined): Record<string, number> {
  return Object.fromEntries((entry?.launched_agents ?? []).map((child): [string, number] => {
    const childEntry = sessionMap[lifecycleKey(sessionId, child)];
    return [child, lifecycleEventPosition(childEntry, (childEntry?.events.length ?? 0) - 1)];
  }));
}

// The child events a judgment counts: every one for a live stop, those
// through the recorded stop's frozen cut (none for a child launched after
// it), or those stamped before its instant on a stop with no frozen cut.
function countedChildEvents(childEntry: AgentLifecycleEntry | undefined, child: string, judged: JudgedStop | undefined): AgentLifecycleEvent[] {
  const events = childEntry?.events ?? [];
  if (judged === undefined) return events;
  const cut = judged.child_positions;
  if (cut === undefined) return events.filter((event) => event.at < judged.at);
  const last = cut[child] ?? -1;
  return events.filter((_event, index) => lifecycleEventPosition(childEntry, index) <= last);
}

// The rule body on an already-bound session map: the file-mode stop
// judges the listing it is about to publish after, so its verdict counts
// every event prior in that listing. `judged` is undefined for a live
// stop, which counts every event in the map.
function evaluateAgentStopOnMap(sessionMap: Record<string, AgentLifecycleEntry>, sessionId: string, agentId: string, stop: AgentStopInput, judged: JudgedStop | undefined, childJudge?: (childAgentId: string, childEventsBefore: AgentLifecycleEvent[]) => AbsentChildJudgment): AgentStopVerdict {
  const recovered: RecoveredChildProof[] = [];
  let judgedChildren = false;
  const entry = sessionMap[lifecycleKey(sessionId, agentId)];
  const conditions: StopCondition[] = [];
  // A worker whose ledger already holds a terminal stop without a later
  // SubagentStart does not re-judge the obligation on a duplicated stop.
  let lastTerminalStopAt = 0;
  let lastStartAt = 0;
  for (const event of (entry?.events ?? []).filter((_event, index) => judged === undefined || lifecycleEventPosition(entry, index) < judged.position)) {
    if (event.kind === 'stop' && event.outcome === 'terminal') {
      lastTerminalStopAt = Math.max(lastTerminalStopAt, event.at);
    } else if (event.kind === 'start') {
      lastStartAt = Math.max(lastStartAt, event.at);
    }
  }
  const alreadyTerminal = lastTerminalStopAt > 0 && lastStartAt < lastTerminalStopAt;
  if (!alreadyTerminal) {
    const offer = stop.offer;
    if (offer === undefined || offer.state === 'unknown') {
      conditions.push({ kind: 'offer-unknown', detail: offer?.detail ?? 'handback offer evidence unreadable (no offer resolution on the stop event)' });
    } else if (offer.state === 'offered' && entry?.handback === undefined) {
      conditions.push({ kind: 'missing-handback', detail: 'worker was offered SubagentHandback and has not handed back' });
    }
  }
  const tasks = stop.background_tasks ?? [];
  for (const shell of entry?.launched_shells ?? []) {
    const task = tasks.find((t) => t.id === shell);
    if (task !== undefined && task.status === 'running') {
      conditions.push({ kind: 'shell-running', id: shell, detail: `background shell ${shell} still running` });
    }
  }
  for (const child of entry?.launched_agents ?? []) {
    const childEntry = sessionMap[lifecycleKey(sessionId, child)];
    const before = countedChildEvents(childEntry, child, judged);
    const latest = before[before.length - 1];
    const ledgerTerminal = latest !== undefined && latest.kind === 'stop' && latest.outcome === 'terminal';
    if (ledgerTerminal) continue;
    if (childJudge !== undefined) {
      judgedChildren = true;
      const judgment = childJudge(child, before);
      if ('proof' in judgment) {
        recovered.push(judgment.proof);
      } else {
        conditions.push({ kind: 'child-not-terminal', id: child, detail: judgment.reason });
      }
      continue;
    }
    conditions.push({ kind: 'child-not-terminal', id: child, detail: `background child ${child} not yet terminal` });
  }
  const verdict: AgentStopVerdict = { outcome: conditions.length === 0 ? 'terminal' : 'suspended', conditions };
  if (judgedChildren) verdict.recovered_children = recovered;
  return verdict;
}

export function evaluateAgentStop(state: HookStateData, sessionId: string, agentId: string, stop: AgentStopInput): AgentStopVerdict {
  return evaluateAgentStopOnMap(ledgerView(state, sessionId), sessionId, agentId, stop, undefined);
}

// The canonical replay command naming one exact attempt. Every refusal that
// can resolve a record prints this string so the parent agent or the
// operator replays that attempt, never a later one in the same session.
export function replayCommand(record: SkillDispatch): string {
  const handoff = parseHandoffFile(record.handoff_path)?.handoff ?? null;
  const step = typeof handoff?.phase === 'string' && handoff.phase !== '' ? handoff.phase : record.skill;
  return `bun .claude/hooks/scripts/recheck-completion.ts --step ${step} --session ${record.session_id} --window ${record.window_key} --opened_at ${record.opened_at}`;
}

export interface RecordedStop extends AgentStopVerdict {
  at: number;
  stop_event_index: number;
  child_positions: Record<string, number>;
  handback: string | null;
}

// Evaluate then append the stop on the agent's ledger entry — under the
// state lock in legacy mode so write order is event order, and in file
// mode by judging the fresh session map and publishing at the position
// after its last event; a loser of the position race re-reads and
// re-judges, so a saved stop always counts every prior event of its own
// agent. The stop event freezes its offer resolution, last message and
// child cut for the replay and the held-stop drain.
export function recordAgentStop(sessionId: string, agentId: string, stop: AgentStopInput, now: number = Date.now()): RecordedStop {
  const eventOf = (verdict: AgentStopVerdict, childPositions: Record<string, number>): AgentLifecycleEvent => {
    const event: AgentLifecycleEvent = { kind: 'stop', at: now, outcome: verdict.outcome, child_positions: childPositions };
    if (stop.offer !== undefined) {
      event.offer = stop.offer;
    }
    if (stop.last_assistant_message !== undefined) {
      event.message = stop.last_assistant_message;
    }
    return event;
  };
  return withLedgerWrite(() => {
    const { cleanupTurn, eventsDir } = beginFileRecord(sessionId, agentId);
    for (;;) {
      const sessionMap = readLedgerMap(sessionId);
      const entry = sessionMap[lifecycleKey(sessionId, agentId)];
      const verdict = evaluateAgentStopOnMap(sessionMap, sessionId, agentId, stop, undefined);
      const childPositions = childPositionsOf(sessionMap, sessionId, entry);
      const position = lifecycleEventPosition(entry, (entry?.events.length ?? 0) - 1) + 1;
      if (publishLedgerFile(eventsDir, ledgerPositionFileName(position), JSON.stringify(eventOf(verdict, childPositions))) === 'kept') {
        continue; // another writer took the position: re-read and re-judge
      }
      if (cleanupTurn) maybeCleanupTurn(sessionId);
      return { ...verdict, at: now, stop_event_index: position, child_positions: childPositions, handback: entry?.handback?.message ?? null };
    }
  }, (state) => {
    const verdict = evaluateAgentStop(state, sessionId, agentId, stop);
    const entry = lifecycleEntry(state, sessionId, agentId, now);
    const childPositions = childPositionsOf(ledgerView(state, sessionId), sessionId, entry);
    const stopEventIndex: number = entry.events.length;
    entry.events.push(eventOf(verdict, childPositions));
    return { ...verdict, at: now, stop_event_index: stopEventIndex, child_positions: childPositions, handback: entry.handback?.message ?? null };
  });
}

// Ledger position preserves write order even when timestamps coincide or
// the worker resumes before its stop is held for the receipt.
export function lifecycleEventPosition(entry: AgentLifecycleEntry | undefined, eventIndex: number): number {
  return entry?.event_positions?.[eventIndex] ?? eventIndex;
}

export function noStartAfterStop(state: HookStateData, sessionId: string, agentId: string, stopEventIndex: number | undefined): boolean {
  const entry = readLedgerEntry(state, sessionId, agentId);
  const events = entry?.events ?? [];
  const index = events.findIndex((_event, offset) => lifecycleEventPosition(entry, offset) === stopEventIndex);
  return index !== -1 && events[index].kind === 'stop'
    && !events.slice(index + 1).some((event) => event.kind === 'start');
}

// Store a suspended stop's evidence on the bound dispatch record: the stop's
// own fields plus every failed condition. The record stays open; the latest
// suspended stop wins. Completed records keep their first record, since a
// later stop never reopens them (idempotent completer).
export function recordSuspendedStop(windowKey: string, suspended: SuspendedStop, now: number = Date.now()): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (!dispatch || dispatch.completed_at !== undefined) return;
    dispatch.suspended_stop = suspended;
  });
}

// Queues the one suspension notice of a handed-back worker's stop that
// still owns running background shells: the stop handler and the held-stop
// drain share this branch, outside the child-not-terminal re-judge. The
// line names each running shell by id and its task description; the caller
// decides handed-back from the stop's own judged instant and gates on the
// judged conditions, so a superseded held stop queues nothing.
export function queueShellStallNotice(
  dispatch: SkillDispatch,
  conditions: StopCondition[],
  tasks: BackgroundTaskSnapshot[] | undefined
): void {
  const shells = conditions.filter((condition) => condition.kind === 'shell-running');
  if (shells.length === 0) return;
  const names = shells.map((condition) => {
    const task = (tasks ?? []).find((entry) => entry.id === condition.id);
    const description = task?.description !== undefined && task.description !== '' ? ` (${task.description})` : '';
    return `shell ${condition.id ?? 'unknown'}${description}`;
  });
  queueSuspensionNotice(
    dispatch.window_key,
    `Skill ${dispatch.skill} suspended on background shells: ${names.join('; ')}. Replay: ${replayCommand(dispatch)}`,
    JSON.stringify(shells.map((condition) => [condition.kind, condition.id ?? '', condition.detail]))
  );
}

// Queues a suspension notice line on the open dispatch without completing
// it: the completion publisher still owns completed_at. The key dedups
// requeues of an unchanged condition set; a completed or missing record is
// left untouched.
export function queueSuspensionNotice(windowKey: string, line: string, key: string): void {
  mutateHookStateStrict((state) => {
    const dispatch = state.skill_dispatches?.[windowKey];
    if (!dispatch || dispatch.completed_at !== undefined || dispatch.suspension_notice_key === key) return;
    dispatch.notice_pending = true;
    dispatch.notice_line = line;
    dispatch.suspension_notice_key = key;
  });
}

export function holdPendingStop(
  sessionId: string,
  agentId: string,
  lastAssistantMessage?: string,
  fields?: Pick<PendingSkillStop, 'agent_transcript_path' | 'rule_outcome' | 'stop_event_index' | 'conditions' | 'handed_back' | 'permission_mode' | 'background_tasks'>,
  now: number = Date.now()
): void {
  mutateHookStateStrict((state) => {
    prunePendingSkillStops(state, now);
    state.pending_skill_stops = state.pending_skill_stops || {};
    const stop: PendingSkillStop = {
      session_id: sessionId,
      agent_id: agentId,
      received_at: now
    };
    if (lastAssistantMessage !== undefined) {
      stop.last_assistant_message = lastAssistantMessage;
    }
    if (fields?.agent_transcript_path !== undefined) {
      stop.agent_transcript_path = fields.agent_transcript_path;
    }
    if (fields?.rule_outcome !== undefined) {
      stop.rule_outcome = fields.rule_outcome;
    }
    if (fields?.stop_event_index !== undefined) {
      stop.stop_event_index = fields.stop_event_index;
    }
    if (fields?.conditions !== undefined) {
      stop.conditions = fields.conditions;
    }
    if (fields?.handed_back !== undefined) {
      stop.handed_back = fields.handed_back;
    }
    if (fields?.permission_mode !== undefined) {
      stop.permission_mode = fields.permission_mode;
    }
    if (fields?.background_tasks !== undefined) {
      stop.background_tasks = fields.background_tasks;
    }
    state.pending_skill_stops[pendingSkillStopKey(sessionId, agentId)] = stop;
  });
}

function drainPendingStopInState(
  state: HookStateData,
  sessionId: string,
  agentId: string,
  now: number = Date.now()
): PendingSkillStop | null {
  prunePendingSkillStops(state, now);
  const key = pendingSkillStopKey(sessionId, agentId);
  const stop = state.pending_skill_stops?.[key] ?? null;
  if (stop && state.pending_skill_stops) {
    delete state.pending_skill_stops[key];
    if (Object.keys(state.pending_skill_stops).length === 0) {
      delete state.pending_skill_stops;
    }
  }
  return stop;
}

export function drainPendingStop(
  sessionId: string,
  agentId: string,
  now: number = Date.now()
): PendingSkillStop | null {
  return mutateHookStateStrict((state) => drainPendingStopInState(state, sessionId, agentId, now));
}

export interface ForkedReceiptWrite {
  bind: BindResult | null;
  held: PendingSkillStop | null;
}

// One strict write per forked Skill receipt: the slot claim is released
// first on every bind outcome, then the bind runs or the real ids stay as
// unbound ids, the fork stamp lands, and a held stop drains only when the
// bind succeeded. bind_permitted covers the paths that never attempt a bind
// (a lease refusal without admission proof, or no receipt session); the
// caller's lease check stays outside this hook-state write.
export function persistForkedSkillReceipt(
  windowKey: string,
  input: {
    agent_id: string;
    task_id?: string;
    session_id?: string;
    skill?: string;
    tool_use_id?: string;
    expected_pin?: ExpectedPin;
    slot?: string;
    bind_permitted: boolean;
  },
  now: number = Date.now()
): ForkedReceiptWrite {
  const write = mutateHookStateStrict((state): ForkedReceiptWrite => {
    if (input.slot !== undefined && input.session_id !== undefined && input.tool_use_id !== undefined) {
      releaseSlotDispatchInState(state, input.session_id, input.slot, input.tool_use_id, now);
    }
    const bind = input.bind_permitted
      ? bindDispatchAgentInState(state, windowKey, {
          agent_id: input.agent_id,
          task_id: input.task_id,
          session_id: input.session_id,
          skill: input.skill,
          tool_use_id: input.tool_use_id,
          expected_pin: input.expected_pin
        }, now)
      : null;
    if (bind !== null) {
      pruneSkillDispatches(state, now);
    }
    if (bind !== null && bind.status === 'bound') {
      stampDispatchForkedInState(state, windowKey, true);
    } else {
      stampDispatchForkedInState(state, windowKey, true, { agent_id: input.agent_id, task_id: input.task_id });
    }
    const drainSession = bind !== null && bind.status === 'bound'
      ? (input.session_id ?? bind.record.session_id ?? null)
      : null;
    const held = drainSession !== null
      ? drainPendingStopInState(state, drainSession, input.agent_id, now)
      : null;
    return { bind, held };
  });
  if (write.bind !== null && write.bind.status === 'rejected') {
    emit('WARN', 'dispatch-bind-rejected', `Blueprint dispatch bind rejected (${write.bind.reason})`, {
      handoff: windowKey,
      reason: write.bind.reason,
      agent_id: input.agent_id
    });
  }
  return write;
}

// ============================================================================
// EFFORT DISPATCH STATE (inline completions, failures, deferred progressions)
// ============================================================================

export function openPendingInlineCompletion(dispatchId: string, entry: PendingInlineCompletion): void {
  mutateHookStateStrict((state) => {
    state.pending_inline_completions = state.pending_inline_completions || {};
    state.pending_inline_completions[dispatchId] = entry;
  });
}

export function takePendingInlineCompletion(dispatchId: string): PendingInlineCompletion | null {
  return mutateHookStateStrict((state) => {
    const entry = state.pending_inline_completions?.[dispatchId] ?? null;
    if (entry && state.pending_inline_completions) {
      delete state.pending_inline_completions[dispatchId];
      if (Object.keys(state.pending_inline_completions).length === 0) {
        delete state.pending_inline_completions;
      }
    }
    return entry;
  });
}

export interface SignalWriteOptions {
  origin?: SignalOrigin | null;
  // Invoked inside the state mutation: true retires the signal instead of
  // writing the blocking entry. The callback reads the retired set fresh so
  // a concurrent selection lands on one side, never lost.
  isRetired?: () => boolean;
}

export function setEffortFailure(dispatchId: string, failure: EffortFailure, opts?: SignalWriteOptions): void {
  mutateHookStateStrict((state) => {
    if (opts?.isRetired?.() === true) {
      appendRetiredSignal(state, {
        kind: 'effort',
        skill: failure.skill,
        reason: 'effort ' + failure.status + ': ' + failure.record_id,
        origin: opts?.origin ?? null,
        retired_at: new Date().toISOString()
      });
      return;
    }
    state.effort_failures = state.effort_failures || {};
    state.effort_failures[dispatchId] = opts?.origin ? { ...failure, origin: opts.origin } : failure;
    if (failure.status === 'mismatch') {
      const fact = {
        category: 'effort-veto',
        detail: `${failure.skill} ${failure.phase}`,
        phase: failure.phase,
        dispatch: dispatchId
      };
      const factKey = writeHardBreakFact(state, 'effort', fact);
      state.triage_problems = state.triage_problems || {};
      const problem = hardBreakProblem('effort', fact, factKey);
      state.triage_problems[problem.problem_id] = problem;
    }
  });
}

export function clearEffortFailure(dispatchId: string): void {
  mutateHookStateStrict((state) => {
    const failure = state.effort_failures?.[dispatchId];
    if (!state.effort_failures) return;
    delete state.effort_failures[dispatchId];
    if (Object.keys(state.effort_failures).length === 0) {
      delete state.effort_failures;
    }
    // Genuine resolution supersedes the break: drop its fact and open
    // problem, keying the fact exactly as setEffortFailure wrote it.
    if (failure !== undefined) {
      delete state.hard_breaks?.[hardBreakKey('effort', failure.phase, dispatchId, `${failure.skill} ${failure.phase}`)];
      delete state.triage_problems?.[effortProblemId(dispatchId, failure)];
      delete state.residue_acceptances?.[effortProblemId(dispatchId, failure)];
    }
  });
}

/**
 * Record one gate execution for close coverage and consume. Latest run
 * wins per key; the key and record carry the unit scope, phase entry and
 * attempt identity the run executed under. This function writes run
 * records only: unknown-problem clearing and same-work finding retirement
 * are consume side effects owned by consumeGateRunSideEffects.
 */
export interface GateRunWork {
  entered_at: number | null;
  unit_ids: string[] | null;
  // The executor's verdict for this run.
  outcome?: GateRun['outcome'];
  // Finding keys (`gateId::finding_id`) this same run produced; carried for
  // interface compatibility, never read by the writer.
  produced?: string[];
  expected_claim?: number | null;
  inputs?: GateInput[];
}

export class GateAttemptInvalidated extends Error {}

export function assertGateAttempt(state: HookStateData, attempt: GateAttempt, expectedClaim: number | null): void {
  const record: SkillDispatch | undefined = state.skill_dispatches?.[attempt.window_key];
  if (record === undefined || record.session_id !== attempt.session
    || record.window_key !== attempt.window_key || record.opened_at !== attempt.opened_at
    || (record.claimed_at ?? null) !== expectedClaim) {
    throw new GateAttemptInvalidated(`Gate attempt invalidated: ${attempt.session}/${attempt.window_key}/${attempt.opened_at}`);
  }
}

export function recordGateRun(
  skill: string,
  gateId: string,
  phase: string,
  now: number = Date.now(),
  artifacts: Record<string, string> = {},
  build?: TriageBuildBinding,
  work?: GateRunWork,
  attempt?: GateAttempt
): void {
  mutateHookStateStrict((state) => {
    if (attempt !== undefined && work?.expected_claim !== undefined) {
      assertGateAttempt(state, attempt, work.expected_claim);
    }
    state.gate_runs = state.gate_runs || {};
    const run: GateRun = { skill, gateId, phase, at: now, artifacts };
    if (build !== undefined) run.build = build;
    if (work !== undefined) {
      run.entered_at = work.entered_at;
      run.unit_ids = work.unit_ids;
      if (work.outcome !== undefined) run.outcome = work.outcome;
      if (work.inputs !== undefined) run.inputs = work.inputs;
    }
    if (attempt !== undefined) {
      run.session = attempt.session;
      run.window_key = attempt.window_key;
      run.opened_at = attempt.opened_at;
    }
    state.gate_runs[gateRunKey(skill, gateId, phase, work?.unit_ids ?? null, attempt)] = run;
  });
}

/**
 * Consume-time side effects of this attempt's recorded runs: every current
 * attempt-bound run clears its unknown problem and retires same-work
 * findings — pass or fail — except the findings this same consume just
 * produced (producedKeys). Retired findings leave the pending map, their
 * checker problems are stamped retired_at and stay readable in
 * triage_problems and retired_signals as history.
 */
export function consumeGateRunSideEffects(attempt: GateAttempt, producedKeys: string[]): { retired: string[] } {
  const produced = new Set(producedKeys);
  return mutateHookStateStrict((state) => {
    const retired: string[] = [];
    const retiredAt = new Date().toISOString();
    const now = Date.now();
    for (const run of Object.values(state.gate_runs ?? {})) {
      if (!gateRunCurrent(run, attempt)) continue;
      const { skill, gateId, phase } = run;
      const runRetired: string[] = [];
      for (const [id, problem] of Object.entries(state.triage_problems ?? {})) {
        if (problem.kind === 'unknown'
          && (problem.location === `unknown:${skill}:${gateId}:${phase}`
            || problem.location === `unknown:${skill}:runner:${phase}`)) {
          delete state.triage_problems![id];
          if (state.residue_acceptances) delete state.residue_acceptances[id];
        }
      }
      for (const [id, problem] of Object.entries(state.triage_problems ?? {})) {
        if (problem.kind !== 'checker' || problem.retired_at !== undefined) continue;
        const owner = checkerProblemGate(problem);
        if (owner === null || owner.gateId !== gateId || problem.phase !== phase) continue;
        if (problem.skill !== undefined && problem.skill !== skill) continue;
        const pendingKey = `${gateId}::${owner.findingId}`;
        if (produced.has(pendingKey)) continue;
        const pending = state.pending_verification_gates?.[pendingKey];
        // The pending finding carries the authoritative scope; an orphan
        // problem falls back to its evaluator binding.
        const scopeUnits = pending !== undefined
          ? findingUnitIds(pending)
          : problem.bindings?.evaluator?.unit_ids ?? null;
        // accepted-complaints-survive-edits: an orphan (no pending record)
        // carries no entry window — a current completed run covering its
        // unit scope retires it whenever the run entered. The pending path
        // keeps runCoversFinding's entry-window clause unchanged.
        const covered = pending !== undefined
          ? runCoversFinding(run, scopeUnits, pending.set_at ?? null)
          : unitScopeCovered(run.unit_ids ?? null, scopeUnits);
        if (!covered) continue;
        problem.retired_at = now;
        if (state.residue_acceptances) delete state.residue_acceptances[id];
        if (state.pending_verification_gates !== undefined) {
          delete state.pending_verification_gates[pendingKey];
          if (Object.keys(state.pending_verification_gates).length === 0) {
            delete state.pending_verification_gates;
          }
        }
        runRetired.push(pendingKey);
      }
      // Pending findings whose checker problem never existed (or was
      // already retired) still retire under the same-work rule.
      for (const [key, finding] of Object.entries(state.pending_verification_gates ?? {})) {
        if (produced.has(key)) continue;
        if (finding.skill !== skill || finding.gateId !== gateId || finding.phase !== phase) continue;
        if (!runCoversFinding(run, findingUnitIds(finding), finding.set_at)) continue;
        delete state.pending_verification_gates![key];
        runRetired.push(key);
      }
      if (state.pending_verification_gates !== undefined && Object.keys(state.pending_verification_gates).length === 0) {
        delete state.pending_verification_gates;
      }
      if (runRetired.length > 0) {
        retired.push(...runRetired);
        appendRetiredSignal(state, {
          kind: 'verification',
          skill,
          reason: `gate run ${gateId} for ${phase} retired ${runRetired.length} finding(s)`,
          origin: null,
          retired_at: retiredAt,
          gate_id: gateId,
          finding_ids: runRetired
        });
      }
    }
    if (state.triage_problems && Object.keys(state.triage_problems).length === 0) {
      delete state.triage_problems;
    }
    if (state.residue_acceptances && Object.keys(state.residue_acceptances).length === 0) {
      delete state.residue_acceptances;
    }
    return { retired };
  });
}

export function listEffortFailures(): Record<string, EffortFailure> {
  return readHookState(true).effort_failures ?? {};
}

// Shared rerun identity: a stored effort failure is the same run when the
// skill matches case-insensitively and the phase matches. Handoff-kind
// skills also compare handoff paths (a null stored path matches any rerun
// path); positional, null and registry-absent skills skip the path arm.
// Used by admission and every verified-evidence clear.
export function effortFailureRerunMatch(
  failure: EffortFailure, skill: string, phase: string, handoffPath: string | null
): boolean {
  if (failure.skill.toLowerCase() !== skill.toLowerCase()) return false;
  if (failure.phase !== phase) return false;
  if (getSkillByName(failure.skill.toLowerCase())?.argumentKind !== 'handoff') return true;
  if (failure.handoff_path === null) return true;
  return handoffPath !== null
    && normalizeRepoRelative(handoffPath) === normalizeRepoRelative(failure.handoff_path);
}

export function clearMatchingEffortFailures(
  dispatchId: string, skill: string, phase: string, handoffPath: string | null
): void {
  clearEffortFailure(dispatchId);
  for (const [id, failure] of Object.entries(listEffortFailures())) {
    if (effortFailureRerunMatch(failure, skill, phase, handoffPath)) {
      clearEffortFailure(id);
    }
  }
}

export function putDeferredProgression(dispatchId: string, progression: DeferredProgression, opts?: SignalWriteOptions): void {
  mutateHookStateStrict((state) => {
    if (opts?.isRetired?.() === true) {
      appendRetiredSignal(state, {
        kind: 'deferred',
        skill: progression.skillName,
        reason: 'deferred progression for ' + progression.skillName,
        origin: opts?.origin ?? null,
        retired_at: new Date().toISOString()
      });
      return;
    }
    state.deferred_progressions = state.deferred_progressions || {};
    const stored: DeferredProgression = progression.session_id === undefined
      ? { ...progression, session_id: dispatchId.split(':')[0] }
      : progression;
    state.deferred_progressions[dispatchId] = opts?.origin ? { ...stored, origin: opts.origin } : stored;
  });
}

export function takeDeferredProgression(dispatchId: string): DeferredProgression | null {
  return mutateHookStateStrict((state) => {
    const progression = state.deferred_progressions?.[dispatchId] ?? null;
    if (progression && state.deferred_progressions) {
      delete state.deferred_progressions[dispatchId];
      if (Object.keys(state.deferred_progressions).length === 0) {
        delete state.deferred_progressions;
      }
    }
    return progression;
  });
}

// A verified re-run retires without applying older deferred progressions for
// the same skill (case-insensitive), phase (resolved per entry from its
// handoff file, direct-mode when absent) and handoff path. Returns the count
// retired; the current dispatch's own entry is never retired here.
export function takeDeferredProgressionsForRerun(
  skill: string,
  phase: string,
  handoffPath: string | null,
  exceptDispatchId: string
): number {
  return mutateHookStateStrict((state) => {
    const progressions = state.deferred_progressions;
    if (!progressions) return 0;
    let retired = 0;
    for (const [dispatchId, progression] of Object.entries(progressions)) {
      if (dispatchId === exceptDispatchId
        || progression.skillName.toLowerCase() !== skill.toLowerCase()) {
        continue;
      }
      const entryPhase = progression.handoff_path !== null
        ? parseHandoffFile(progression.handoff_path)?.handoff.phase ?? 'direct-mode'
        : 'direct-mode';
      if (entryPhase !== phase) {
        continue;
      }
      const entryHandoff = progression.handoff_path !== null
        ? normalizeRepoRelative(progression.handoff_path)
        : null;
      const runHandoff = handoffPath !== null ? normalizeRepoRelative(handoffPath) : null;
      if (entryHandoff !== runHandoff) {
        continue;
      }
      delete progressions[dispatchId];
      retired += 1;
    }
    if (Object.keys(progressions).length === 0) {
      delete state.deferred_progressions;
    }
    return retired;
  });
}

export function closeDeclaredOutputWindow(normalizedHandoffPath: string): void {
  mutateHookStateStrict((state) => {
    if (!state.active_declared_output_windows) return;
    delete state.active_declared_output_windows[normalizedHandoffPath];
    if (Object.keys(state.active_declared_output_windows).length === 0) {
      delete state.active_declared_output_windows;
    }
  });
}

export function abandonDeclaredOutputWindow(normalizedHandoffPath: string): void {
  mutateHookStateStrict((state) => {
    if (state.active_declared_output_windows) {
      delete state.active_declared_output_windows[normalizedHandoffPath];
      if (Object.keys(state.active_declared_output_windows).length === 0) {
        delete state.active_declared_output_windows;
      }
    }
    if (state.skill_dispatches) {
      delete state.skill_dispatches[normalizedHandoffPath];
      if (Object.keys(state.skill_dispatches).length === 0) {
        delete state.skill_dispatches;
      }
    }
  });
}

export function pruneExpiredDeclaredOutputWindows(observedKeys: string[], now: number): void {
  mutateHookStateStrict((state) => {
    if (!state.active_declared_output_windows) return;
    for (const key of observedKeys) {
      const current = state.active_declared_output_windows[key];
      if (current && current.expires_at <= now) {
        delete state.active_declared_output_windows[key];
      }
    }
    if (Object.keys(state.active_declared_output_windows).length === 0) {
      delete state.active_declared_output_windows;
    }
  });
}

export function windowCoversPath(window: DeclaredOutputAuthority, normalizedPath: string): boolean {
  return window.exact_paths.includes(normalizedPath)
    || window.directory_roots.some(
      (root) => normalizedPath === root || normalizedPath.startsWith(`${root}/`)
    );
}

function liveDeclaredOutputWindowKeys(
  covers: (window: DeclaredOutputWindow) => boolean,
  now: number
): string[] {
  const windows = readHookState(true).active_declared_output_windows || {};
  const expiredKeys: string[] = [];
  const matchedKeys: string[] = [];

  for (const [key, window] of Object.entries(windows)) {
    if (window.expires_at <= now) {
      expiredKeys.push(key);
      continue;
    }
    if (covers(window)) {
      matchedKeys.push(key);
    }
  }

  if (expiredKeys.length > 0) {
    pruneExpiredDeclaredOutputWindows(expiredKeys, now);
  }
  return matchedKeys;
}

function anyLiveDeclaredOutputWindow(
  covers: (window: DeclaredOutputWindow) => boolean,
  now: number
): boolean {
  return liveDeclaredOutputWindowKeys(covers, now).length > 0;
}

export function matchDeclaredOutputWindow(normalizedPath: string, now: number = Date.now()): boolean {
  return anyLiveDeclaredOutputWindow((window) => windowCoversPath(window, normalizedPath), now);
}

export function declaredOutputWindowKeysForPath(normalizedPath: string, now: number = Date.now()): string[] {
  return liveDeclaredOutputWindowKeys((window) => windowCoversPath(window, normalizedPath), now);
}

export function matchDeclaredBusinessOutput(normalizedPath: string, now: number = Date.now()): boolean {
  return anyLiveDeclaredOutputWindow((window) => window.business_paths?.includes(normalizedPath) === true, now);
}

export function matchCreateOnlyBusinessOutput(normalizedPath: string, now: number = Date.now()): boolean {
  return anyLiveDeclaredOutputWindow((window) => window.create_only_business_paths?.includes(normalizedPath) === true, now);
}

export function matchAmendBusinessOutput(normalizedPath: string, now: number = Date.now()): boolean {
  return anyLiveDeclaredOutputWindow((window) => window.amend_business_paths?.includes(normalizedPath) === true, now);
}

// Stamps the create an admitted lane Write stands for: the pretool allows the
// write but nothing materializes the file, so the window records the claim and
// a repeat Write to the still-absent path denies as an overwrite. Returns
// false when no live window declared the path or a claim already stands.
export function claimCreateOnlyBusinessOutput(normalizedPath: string, now: number = Date.now()): boolean {
  let claimed: boolean = false;
  mutateHookStateStrict((state) => {
    const windows: Record<string, DeclaredOutputWindow> = state.active_declared_output_windows ?? {};
    for (const window of Object.values(windows)) {
      if (window.expires_at <= now || window.create_only_business_paths?.includes(normalizedPath) !== true) {
        continue;
      }
      if (window.claimed_business_paths?.includes(normalizedPath) === true) {
        return;
      }
      window.claimed_business_paths = [...(window.claimed_business_paths ?? []), normalizedPath];
      claimed = true;
      return;
    }
  });
  return claimed;
}

export type BusinessReadDecision = 'unrestricted' | 'declared' | 'undeclared';

export function businessReadDecision(normalizedPath: string, now: number = Date.now()): BusinessReadDecision {
  if (!anyLiveDeclaredOutputWindow((window) => window.read_business_paths !== undefined, now)) {
    return 'unrestricted';
  }
  return anyLiveDeclaredOutputWindow((window) => window.read_business_paths?.includes(normalizedPath) === true, now)
    ? 'declared'
    : 'undeclared';
}

export function listDeclaredOutputWindowHandoffPaths(now: number = Date.now()): string[] {
  const windows = readHookState(true).active_declared_output_windows || {};
  const expiredKeys: string[] = [];
  const paths: string[] = [];
  for (const [key, window] of Object.entries(windows)) {
    if (window.expires_at <= now) { expiredKeys.push(key); continue; }
    paths.push(window.handoff_path);
  }
  if (expiredKeys.length > 0) pruneExpiredDeclaredOutputWindows(expiredKeys, now);
  return paths.sort();
}

// ============================================================================
// COHORT TRACKER (parallel-with phase groups)
// ============================================================================

/**
 * Initialize a cohort tracker for a parallel-with phase group.
 * Called when the first phase in a cohort completes.
 */
export function initCohortTracker(slotIndex: number, phaseNames: string[], blueprint: string): void {
  mutateHookStateStrict((state) => {
    state.cohort_tracker = {
      slotIndex,
      phases: phaseNames,
      completed: [],
      blueprint,
      set_at: Date.now()
    };
  });
}

/**
 * Record a cohort member phase completion. Returns true if all cohort members are done.
 * FAIL-CLOSED: If no cohort tracker exists for this phase, returns false.
 */
export function recordCohortPhaseCompletion(phaseName: string): boolean {
  const result = mutateHookStateStrict((state) => {
    if (!state.cohort_tracker || !state.cohort_tracker.phases.includes(phaseName)) {
      return { status: 'missing' } as const;
    }

    if (!state.cohort_tracker.completed.includes(phaseName)) {
      state.cohort_tracker.completed.push(phaseName);
    }

    const allDone = state.cohort_tracker.completed.length >= state.cohort_tracker.phases.length;
    if (allDone) {
      delete state.cohort_tracker;
    }
    return { status: 'recorded', allDone } as const;
  });
  if (result.status === 'missing') {
    emit('WARN', 'cohort-no-tracker',
      `No cohort tracker for "${phaseName}" — refusing to auto-advance.`);
    return false;
  }
  return result.allDone;
}

/**
 * Get the active cohort tracker (if any).
 */
export function getCohortTracker(): CohortTracker | null {
  const state = readHookState();
  return state.cohort_tracker || null;
}

// ============================================================================
// VERIFICATION GATE STATE
// ============================================================================

/**
 * Set a pending verification gate finding. One entry per finding; findings
 * under one gate coexist. Without finding_id the call keeps the old
 * singleton behavior against the default finding.
 */
export function setPendingVerificationGate(gate: {
  skill: string;
  gateId: string;
  script: string;
  phase: string;
  output: string;
  origin?: SignalOrigin | null;
  isRetired?: () => boolean;
  finding_id?: string;
  unit_ids?: string[] | null;
}, problems: TriageProblem[] = []): 'retired' | 'recorded' {
  return mutateHookStateStrict((state) => {
    if (gate.isRetired?.() === true) {
      appendRetiredSignal(state, {
        kind: 'verification',
        skill: gate.skill,
        reason: 'verification gate failed: ' + gate.gateId,
        origin: gate.origin ?? null,
        retired_at: new Date().toISOString()
      });
      return 'retired' as const;
    }
    state.pending_verification_gates = state.pending_verification_gates || {};
    const finding_id = gate.finding_id ?? DEFAULT_FINDING_ID;
    state.pending_verification_gates[verificationGateKey(gate.gateId, finding_id)] = {
      skill: gate.skill,
      gateId: gate.gateId,
      finding_id,
      script: gate.script,
      phase: gate.phase,
      output: gate.output,
      ...(gate.origin ? { origin: gate.origin } : {}),
      ...(gate.unit_ids !== undefined ? { unit_ids: gate.unit_ids } : {}),
      set_at: Date.now()
    };
    if (problems.length > 0) applyTriageProblems(state, problems);
    return 'recorded' as const;
  });
}

/**
 * List every pending verification gate finding by key.
 */
export function listPendingVerificationGates(): Record<string, FindingGate> {
  return { ...(readHookState().pending_verification_gates ?? {}) };
}

/**
 * Get the most recently set pending finding, or null. Singleton-compatible
 * reader over the per-finding map.
 */
export function getPendingVerificationGate(): FindingGate | null {
  const entries = Object.entries(readHookState().pending_verification_gates ?? {});
  return entries.length === 0 ? null : entries[entries.length - 1][1];
}

/**
 * Resolve one finding by key, or every finding when no key is given.
 */
export function resolveVerificationGate(findingKey?: string): void {
  mutateHookStateStrict((state) => {
    if (findingKey === undefined) {
      delete state.pending_verification_gates;
      return;
    }
    if (state.pending_verification_gates) {
      delete state.pending_verification_gates[findingKey];
      if (Object.keys(state.pending_verification_gates).length === 0) {
        delete state.pending_verification_gates;
      }
    }
  });
}

// ============================================================================
// STEP COMMITS (idempotency set)
// ============================================================================

/**
 * Atomically check-and-mark a step commit key in one strict mutation.
 * Returns false when the key is already committed; otherwise appends it to
 * step_commits and returns true.
 */
export function tryMarkStepCommitted(key: string): boolean {
  return mutateHookStateStrict((state) => {
    const commits = state.step_commits || [];
    if (commits.includes(key)) {
      return false;
    }
    state.step_commits = [...commits, key];
    return true;
  });
}
