#!/usr/bin/env bun

import * as path from 'path';
import { MODEL_ROLE_DEFAULT_EFFORT } from '../lifecycle';
import type { ActivePairTarget, IssuesOrchestrator } from '../lifecycle';
import type { BoundPairObservation } from './adoption-evidence';
import {
  notifyOnce,
  queuePairFileOperation,
  readInstalledSkills,
  readPairFile,
  readSlotMarkers,
  readTranscriptUsage,
  requireBoundPairRecord
} from './adoption-evidence';
import {
  REQUIRED_SKILLS,
  evaluateAdoption,
  placeholderModel,
  refuseUnprovenSlotIdentity,
  renderPairFile
} from './adoption-lock-policy';
import type { RefusalClass } from './command-boundaries';
import { BoundaryParseError, OrchestratorRefusalError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, OperationalState } from './connector-contract';
import { emitNarration, refuseNonCurrentStatus } from './diagnostics-rendering';
import type { NarrationEvent, RuntimeKind, Slot } from './driver-model';
import { isNonCurrentStatusRead, targetKey } from './lifecycle-boundary-codec';
import { emitOperationalNarration } from './narration';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import { mergeDriverPairFileUpdate, pairFileReleased } from './pair-file-codec';
import type { AdoptedPair, BoundPairRecord, PairFile, PairRecord } from './postcondition-policy';
import { pairRecordLocation, pairRecordSessionId } from './postcondition-policy';
import type { TranscriptUsage } from './prompt-templates';
import { slotGrammarOffenders } from './prompt-templates';
import { bindTarget, parseTranscript, readTargetStatus, refuseMalformedStatus } from './session-lock';
import type { TranscriptTurnEvidence } from './transcript-policy';
import { parseTranscriptTurnEvidence } from './transcript-policy';

export function writePairFileQueued<T extends PairFile>(
  pairPath: string,
  effects: Pick<HostEffects, 'fileExists' | 'readText' | 'writeTextAtomic'>,
  operational: OperationalState,
  update: (current: PairFile) => T
): Promise<T> {
  return Promise.resolve().then(() => {
    return queuePairFileOperation(pairPath, operational, async (): Promise<T> => {
      const current = await readPairFile(pairPath, effects);
      const next = update(current);
      const content = renderPairFile(next);
      if (!(await effects.fileExists(pairPath)) || (await effects.readText(pairPath)) !== content) {
        await effects.writeTextAtomic(pairPath, content);
      }
      return next;
    });
  });
}

export async function sessionVerifiedUsage(
  runtime: RuntimeKind,
  sessionId: string,
  effects: HostEffects
): Promise<TranscriptUsage | undefined> {
  const source = await effects.findTranscript(runtime, sessionId);
  if (source === undefined) return undefined;
  try {
    const usage = parseTranscript(runtime, source, sessionId);
    return placeholderModel(usage.model) ? undefined : usage;
  } catch (error) {
    if (
      error instanceof BoundaryParseError &&
      /(missing .* transcript| assistant usage |does not identify session)/.test(error.message)
    )
      return undefined;
    if (error instanceof BoundaryParseError) {
      refuse(
        'malformed-boundary',
        `Malformed ${runtime} transcript boundary for session ${sessionId} at ${source.sourcePath}: ${error.message}`,
        {
          sessionId,
          source: source.sourcePath
        }
      );
    }
    throw error;
  }
}

export async function transcriptTurnEvidenceForPane(
  pane: PairPane,
  effects: HostEffects
): Promise<TranscriptTurnEvidence> {
  const source = await effects.findTranscript(pane.runtime, pane.sessionId);
  if (source === undefined) return { state: 'absent', sequence: 0 };
  try {
    return parseTranscriptTurnEvidence({
      runtime: pane.runtime,
      raw: source.raw,
      sessionId: pane.sessionId,
      sourcePath: source.sourcePath
    });
  } catch (error) {
    if (error instanceof BoundaryParseError) {
      refuse(
        'malformed-boundary',
        `Malformed ${pane.runtime} transcript turn boundary for session ${pane.sessionId} at ${source.sourcePath}: ${error.message}`,
        {
          sessionId: pane.sessionId,
          source: source.sourcePath
        }
      );
    }
    throw error;
  }
}

export function refreshRecordSession(
  record: BoundPairRecord,
  sessionId: string,
  usage: TranscriptUsage | undefined
): BoundPairRecord {
  if (usage !== undefined) {
    return {
      runtime: record.runtime,
      ...(record.launch_model === undefined || record.launch_effort === undefined
        ? {}
        : { launch_model: record.launch_model, launch_effort: record.launch_effort }),
      tab_id: record.tab_id,
      workspace_id: record.workspace_id,
      pane_id: record.pane_id,
      session_id: sessionId,
      model: usage.model,
      role: record.role,
      ...(record.released === true ? { released: true as const } : {})
    };
  }
  if ('model' in record) return { ...record, session_id: sessionId };
  return sessionId === record.session_id
    ? record
    : { ...record, session_id: sessionId, context_skip_consumed: undefined };
}

// Operator ruling 2026-08-21: hosts always carry the implementer seat, so recorded launch staffing
// names the implementer binding — any recovery that replays it must land the host on the seat the
// host is pinned to, never on a judge model that belongs only to subagent spawns.
function recordLaunchStaffing(record: PairRecord, config: IssuesOrchestrator): PairRecord {
  const binding = config.model_roles?.[record.runtime]?.implementer;
  if (binding === undefined) throw new Error(`Expected orchestrator.model_roles.${record.runtime}.implementer`);
  return {
    ...record,
    launch_model: binding.model,
    launch_effort: binding.effort ?? MODEL_ROLE_DEFAULT_EFFORT.implementer
  };
}

function pairLaunchStaffing(pair: Required<PairFile>, config: IssuesOrchestrator): Required<PairFile> {
  return {
    a: recordLaunchStaffing(pair.a, config),
    b: recordLaunchStaffing(pair.b, config)
  };
}

export interface MergePairSessionRequest {
  effects: Pick<HostEffects, 'fileExists' | 'readText' | 'writeTextAtomic'>;
  operational: OperationalState;
  pairFile: Required<PairFile>;
  pairPath: string;
  sessionId: string;
  slot: Slot;
}

export function mergePairSession(request: MergePairSessionRequest): Promise<Required<PairFile>> {
  return Promise.resolve().then(() => {
    const record = requireBoundPairRecord(request.pairFile[request.slot], request.slot, request.pairPath);
    const proposed = {
      ...request.pairFile,
      [request.slot]: refreshRecordSession(record, request.sessionId, undefined)
    } as Required<PairFile>;
    return writePairFileQueued(request.pairPath, request.effects, request.operational, (current) =>
      mergeDriverPairFileUpdate(current, request.pairFile, proposed)
    );
  });
}

interface RefreshPairEvidenceRequest {
  target: ActivePairTarget;
  pairPath: string;
  pairFile: Required<PairFile>;
  observation: BoundPairObservation;
  effects: HostEffects;
  operational: OperationalState;
}

function sessionNeedsCorroboration(
  usage: TranscriptUsage | undefined,
  prior: { sessionId: string; observations: number } | undefined,
  observedSession: string
): boolean {
  return usage === undefined && (prior === undefined || prior.sessionId !== observedSession || prior.observations < 1);
}

async function refreshSlotEvidence(
  request: RefreshPairEvidenceRequest,
  slot: Slot
): Promise<readonly [Slot, BoundPairRecord]> {
  const record = requireBoundPairRecord(request.pairFile[slot], slot, request.target.pairFilePath);
  const observedSession = request.observation.observedSessions[slot] ?? record.session_id;
  const candidateKey = targetSlotKey(request.pairPath, slot);
  if (observedSession === record.session_id) {
    request.operational.sessionCandidates.delete(candidateKey);
    if (request.operational.pendingClears.get(candidateKey) === record.session_id)
      refuse(
        'pair-evidence-absent',
        `Recorded pane ${record.pane_id} is waiting for accepted post-clear session evidence`,
        { slot }
      );
  }
  const usage = await sessionVerifiedUsage(record.runtime, observedSession, request.effects);
  if (observedSession === record.session_id)
    return [slot, refreshRecordSession(record, record.session_id, usage)] as const;
  const prior = request.operational.sessionCandidates.get(candidateKey);
  const corroborationPending = sessionNeedsCorroboration(usage, prior, observedSession);
  if (corroborationPending) {
    request.operational.sessionCandidates.set(candidateKey, {
      sessionId: observedSession,
      observations: prior?.sessionId === observedSession ? prior.observations + 1 : 1
    });
    refuse(
      'pair-evidence-absent',
      `Recorded pane ${record.pane_id} reported a new session without corroborating transcript evidence`,
      { slot }
    );
  }
  request.operational.sessionCandidates.delete(candidateKey);
  request.operational.pendingClears.delete(candidateKey);
  return [slot, refreshRecordSession(record, observedSession, usage)] as const;
}

export async function refreshPairRecordEvidence(
  request: RefreshPairEvidenceRequest
): Promise<Required<PairFile> | { kind: 'hold'; reason: RefusalClass; message: string }> {
  const updates = await Promise.all((['a', 'b'] as const).map((slot) => refreshSlotEvidence(request, slot)));
  const refreshed = { ...request.pairFile, ...Object.fromEntries(updates) } as Required<PairFile>;
  if (JSON.stringify(refreshed) === JSON.stringify(request.pairFile)) return request.pairFile;
  return await writePairFileQueued(request.pairPath, request.effects, request.operational, (current) =>
    mergeDriverPairFileUpdate(current, request.pairFile, refreshed)
  );
}

export interface AdoptionRequirements {
  grammarRuntimes: Set<string>;
  installedSkills: Awaited<ReturnType<typeof readInstalledSkills>>;
  slotMarkers: Awaited<ReturnType<typeof readSlotMarkers>>;
  offenders: ReturnType<typeof slotGrammarOffenders>;
}

export async function readAdoptionRequirements(
  pair: DiscoveredPair,
  config: IssuesOrchestrator,
  effects: HostEffects
): Promise<AdoptionRequirements> {
  const grammarRuntimes = new Set(Object.keys(config.grammar ?? {}));
  for (const slot of ['a', 'b'] as const) {
    const runtime = pair.slots[slot].runtime;
    if (!grammarRuntimes.has(runtime))
      refuse('grammar-missing', `Missing orchestrator.grammar.${runtime}`, { slot, runtime });
  }
  const installedSkills = await readInstalledSkills(pair, effects);
  for (const slot of ['a', 'b'] as const) {
    const missing = REQUIRED_SKILLS[slot].find((skill) => !installedSkills[slot].has(skill));
    if (missing !== undefined) refuse('skill-missing', `Missing ${missing} for slot ${slot}`, { slot, skill: missing });
  }
  const slotMarkers = await readSlotMarkers(pair, effects);
  const offenders = slotGrammarOffenders(config, pair.slots.a.runtime);
  refuseUnprovenSlotIdentity(pair, slotMarkers, offenders);
  return { grammarRuntimes, installedSkills, slotMarkers, offenders };
}

function emitModelRefreshes(request: {
  pair: DiscoveredPair;
  before: PairFile;
  after: Required<PairFile>;
  effects: HostEffects;
  operational: OperationalState;
}): void {
  for (const slot of ['a', 'b'] as const) {
    const previous = request.before[slot];
    const current = request.after[slot];
    if (previous === undefined || !('model' in previous) || !('model' in current) || previous.model === current.model)
      continue;
    const event: NarrationEvent = {
      channel: 'log',
      kind: 'state',
      target: request.pair.label,
      reason: `slot ${slot} model ${previous.model} -> ${current.model} (pair.yaml refreshed)`
    };
    if (request.operational === undefined) emitNarration(request.effects, event);
    else emitOperationalNarration(request.operational, request.effects, request.pair.label, event);
  }
}

export async function adoptPair(
  ...[pair, config, execRoot, effects, operational, releasedMode = 'preserve-released']: [
    DiscoveredPair,
    IssuesOrchestrator,
    string,
    HostEffects,
    OperationalState,
    ('preserve-released' | 'clear-released')?
  ]
): Promise<AdoptedPair> {
  const target = await bindTarget(execRoot, pair.label, effects);
  const { grammarRuntimes, installedSkills, slotMarkers, offenders } = await readAdoptionRequirements(
    pair,
    config,
    effects
  );
  const statusBoundary = await readTargetStatus(execRoot, target, effects);
  if (statusBoundary.kind === 'malformed') refuseMalformedStatus(statusBoundary.error, target);
  if (isNonCurrentStatusRead(statusBoundary.value)) refuseNonCurrentStatus(statusBoundary.value, target);
  if (statusBoundary.value.statusState === 'absent')
    refuse('run-status-absent', `Run status is absent for ${targetKey(target)}`);
  const status = statusBoundary.value;
  const pairPath = path.join(execRoot, path.dirname(status.runStatusFilePath), 'pair.yaml');
  const existingPair = await readPairFile(pairPath, effects);
  const reconciled = await reconcileDeclaredPiSessions(pair, existingPair, effects);
  const usage = await readTranscriptUsage(reconciled, existingPair, effects);
  const proposed = pairLaunchStaffing(
    evaluateAdoption({
      pair: reconciled,
      grammarRuntimes,
      installedSkills,
      slotMarkers,
      slotGrammarOffenders: offenders,
      statusState: 'present',
      transcriptUsage: usage,
      existingPair,
      releasedMode
    }),
    config
  );
  const written = await writePairFileQueued(pairPath, effects, operational, (current) =>
    mergeDriverPairFileUpdate(current, existingPair, proposed)
  );
  emitModelRefreshes({ pair: reconciled, before: existingPair, after: written, effects, operational });
  return {
    pair: reconciled,
    target,
    status,
    pairPath,
    released: pairFileReleased(written),
    identitySource: 'snapshot'
  };
}

// pi session identity is transcript-owned: pi self-registration with Herdr can fail after a
// session rotation, leaving the registry (and therefore the discovered pair) pointing at a dead
// session. A declared pair record whose session still has a readable transcript outranks the
// snapshot claim; without a readable declared transcript the snapshot value is adopted as-is.
async function reconcileDeclaredPiSessions(
  pair: DiscoveredPair,
  existingPair: PairFile,
  effects: HostEffects
): Promise<DiscoveredPair> {
  let slots = pair.slots;
  for (const slot of ['a', 'b'] as const) {
    const pane = slots[slot];
    const record = existingPair[slot];
    if (pane.runtime !== 'pi' || record === undefined) continue;
    const declared = pairRecordSessionId(record);
    if (declared === undefined || declared === pane.sessionId) continue;
    if ((await effects.findTranscript('pi', declared)) === undefined) continue;
    slots = { ...slots, [slot]: { ...pane, sessionId: declared } };
  }
  return slots === pair.slots ? pair : { ...pair, slots };
}

export function requiredPairFile(pairFile: PairFile, pairPath: string): Required<PairFile> {
  if (pairFile.a === undefined || pairFile.b === undefined)
    refuse('pair-unbound', `Pair file ${pairPath} must contain both slots`);
  return pairFile as Required<PairFile>;
}

export function autoHoldReason(reason: RefusalClass): boolean {
  return (
    reason === 'pair-structure' ||
    reason === 'pair-evidence-absent' ||
    reason === 'pair-unbound' ||
    reason === 'pair-duplicate-claim'
  );
}

export async function notifyAutoHold(request: {
  operational: OperationalState;
  connector: HerdrConnector;
  effects: HostEffects;
  key: string;
  label: string;
  reason: string;
}): Promise<'idle'> {
  await notifyOnce(request.operational, request.connector, request.effects, {
    key: request.key,
    title: `Pair hold: ${request.label}`,
    body: request.reason,
    pair: request.label,
    event: {
      channel: 'log',
      kind: 'bench',
      target: request.label,
      reason: `pair hold (${request.reason})`
    }
  });
  return 'idle';
}

export type DeclaredPairFileRead =
  | { kind: 'pair'; target: ActivePairTarget; pairPath: string; pairFile: PairFile }
  | { kind: 'error'; target: ActivePairTarget; pairPath: string; error: OrchestratorRefusalError };

export function readDeclaredPairFiles(
  targets: readonly ActivePairTarget[],
  effects: HostEffects
): Promise<readonly DeclaredPairFileRead[]> {
  return Promise.resolve().then(() => {
    return Promise.all(
      targets.map(async (target) => {
        const pairPath = path.join(target.controlRoot, target.pairFilePath);
        try {
          return { kind: 'pair', target, pairPath, pairFile: await readPairFile(pairPath, effects) };
        } catch (error) {
          if (!(error instanceof OrchestratorRefusalError)) throw error;
          return { kind: 'error', target, pairPath, error };
        }
      })
    );
  });
}

export type DeclaredPairEntry = Extract<DeclaredPairFileRead, { kind: 'pair' }>;

export type CompleteBoundDeclaredPair = { target: ActivePairTarget; pair: Required<PairFile> };

export function declaredHasUnbound(pairFiles: readonly DeclaredPairEntry[]): boolean {
  return pairFiles.some(
    (entry) =>
      !pairFileReleased(entry.pairFile) &&
      (entry.pairFile.a === undefined ||
        entry.pairFile.b === undefined ||
        pairRecordLocation(entry.pairFile.a) === undefined ||
        pairRecordLocation(entry.pairFile.b) === undefined)
  );
}

export function declaredBoundTabIds(pairFiles: readonly DeclaredPairEntry[]): ReadonlySet<string> {
  return new Set(
    pairFiles.flatMap((entry) =>
      (['a', 'b'] as const).flatMap((slot) => {
        const record = entry.pairFile[slot];
        const location = record === undefined ? undefined : pairRecordLocation(record);
        return location === undefined ? [] : [location.tab_id];
      })
    )
  );
}

export function completeBoundDeclaredPairs(
  pairFiles: readonly DeclaredPairEntry[]
): readonly CompleteBoundDeclaredPair[] {
  return pairFiles.flatMap((entry) => {
    if (pairFileReleased(entry.pairFile) || entry.pairFile.a === undefined || entry.pairFile.b === undefined) return [];
    if (pairRecordLocation(entry.pairFile.a) === undefined || pairRecordLocation(entry.pairFile.b) === undefined)
      return [];
    return [{ target: entry.target, pair: entry.pairFile as Required<PairFile> }];
  });
}

// The binding tier is scoped to exactly one claude slot plus one pi slot: the pi pane is
// registry-invisible (the herdr server discards pi session attach), so pane assignment
// anchors on the claude slot's registry-visible pane and a pi+pi declaration has no anchor.
export function bindableDeclaredPairs(pairFiles: readonly DeclaredPairEntry[]): readonly DeclaredPairEntry[] {
  return pairFiles.filter((entry) => {
    const { a, b } = entry.pairFile;
    if (pairFileReleased(entry.pairFile) || a === undefined || b === undefined) return false;
    if (pairRecordSessionId(a) === undefined || pairRecordSessionId(b) === undefined) return false;
    if (pairRecordLocation(a) !== undefined && pairRecordLocation(b) !== undefined) return false;
    const runtimes = [a.runtime, b.runtime];
    return runtimes.includes('claude') && runtimes.includes('pi');
  });
}

export function targetSlotKey(pairPath: string, slot: Slot): string {
  return `${pairPath}:${slot}`;
}
