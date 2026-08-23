#!/usr/bin/env bun

import * as yaml from 'js-yaml';
import { MODEL_EFFORTS } from '../lifecycle';
import {
  BoundaryParseError,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  refuse,
  required
} from './command-boundaries';
import type { JsonValue, Slot } from './driver-model';
import type { PairFile, PairRecord } from './postcondition-policy';
import { pairRecordLocation, pairRecordSessionId, parsePairLocation } from './postcondition-policy';

function parsePairRole(record: Record<string, JsonValue>, slot: Slot, field: string): PairRecord['role'] {
  const expectedRole = slot === 'a' ? 'strategist' : 'implementer';
  const role = asString(required(record, 'role', field), `${field}.role`);
  if (role !== expectedRole)
    refuse('pair-record-incompatible', `Expected ${field}.role to be ${expectedRole}, got ${role}`);
  return expectedRole;
}

function parseReleased(record: Record<string, JsonValue>, field: string): true | undefined {
  const released = optional(record, 'released');
  if (released !== undefined && released !== true)
    refuse('pair-record-incompatible', `Expected ${field}.released to be true when present`);
  return released;
}

interface PairRecordParseRequest {
  record: Record<string, JsonValue>;
  field: string;
  runtime: PairRecord['runtime'];
  role: PairRecord['role'];
  released: true | undefined;
  location: ReturnType<typeof parsePairLocation>;
  launch: { launch_model: string; launch_effort: NonNullable<PairRecord['launch_effort']> } | undefined;
}

function parseLaunchStaffing(record: Record<string, JsonValue>, field: string): PairRecordParseRequest['launch'] {
  const model = optional(record, 'launch_model');
  const effort = optional(record, 'launch_effort');
  if (model === undefined && effort === undefined) return undefined;
  if (model === undefined || effort === undefined)
    refuse('pair-record-incompatible', `Expected ${field}.launch_model and ${field}.launch_effort together`);
  return {
    launch_model: asString(model, `${field}.launch_model`),
    launch_effort: assertOneOf(asString(effort, `${field}.launch_effort`), MODEL_EFFORTS, `${field}.launch_effort`)
  };
}

function launchRecordKeys(launch: PairRecordParseRequest['launch']): readonly string[] {
  return launch === undefined ? [] : ['launch_model', 'launch_effort'];
}

function launchRecordFields(launch: PairRecordParseRequest['launch']): Record<string, JsonValue> {
  return launch === undefined ? {} : launch;
}

function parseBootstrapPairRecord(request: PairRecordParseRequest): PairRecord {
  const { record, field, runtime, role, released, location, launch } = request;
  const contextSkipConsumed = optional(record, 'context_skip_consumed');
  assertExactKeys(
    record,
    [
      'runtime',
      ...launchRecordKeys(launch),
      ...(location === undefined ? ['session_id'] : ['tab_id', 'workspace_id', 'pane_id', 'session_id']),
      'bootstrap_pending',
      ...(contextSkipConsumed === undefined ? [] : ['context_skip_consumed']),
      'role',
      ...(released === undefined ? [] : ['released'])
    ],
    field
  );
  if (required(record, 'bootstrap_pending', field) !== true)
    refuse('pair-record-incompatible', `Expected ${field}.bootstrap_pending to be true`);
  if (contextSkipConsumed !== undefined && contextSkipConsumed !== true)
    refuse('pair-record-incompatible', `Expected ${field}.context_skip_consumed to be true when present`);
  return {
    runtime,
    ...launchRecordFields(launch),
    ...(location === undefined
      ? {}
      : { tab_id: location.tab_id, workspace_id: location.workspace_id, pane_id: location.pane_id }),
    session_id: asString(required(record, 'session_id', field), `${field}.session_id`),
    bootstrap_pending: true,
    ...(contextSkipConsumed === true ? { context_skip_consumed: true as const } : {}),
    role,
    ...(released === true ? { released: true as const } : {})
  };
}

function parseCompletePairRecord(request: PairRecordParseRequest): PairRecord {
  const { record, field, runtime, role, released, location, launch } = request;
  if (location === undefined)
    refuse(
      'pair-record-incompatible',
      `Complete pair record at ${field} is missing tab_id, workspace_id, pane_id, session_id; only bootstrap enrollment records may be unbound`
    );
  assertExactKeys(
    record,
    [
      'runtime',
      ...launchRecordKeys(launch),
      'tab_id',
      'workspace_id',
      'pane_id',
      'session_id',
      'model',
      'role',
      ...(released ? ['released'] : [])
    ],
    field
  );
  return {
    runtime,
    ...launchRecordFields(launch),
    ...location,
    model: asString(required(record, 'model', field), `${field}.model`),
    role,
    ...(released ? { released: true as const } : {})
  };
}

export function parsePairRecord(value: JsonValue, slot: Slot, source: string): PairRecord {
  const field = `${source}.${slot}`;
  const record = asObject(value, field);
  const role = parsePairRole(record, slot, field);
  const runtime = assertOneOf(
    asString(required(record, 'runtime', field), `${field}.runtime`),
    ['claude', 'pi'] as const,
    `${field}.runtime`
  );
  const released = parseReleased(record, field);
  const bootstrap = optional(record, 'bootstrap_pending') !== undefined;
  const location = parsePairLocation(record, field, bootstrap);
  const launch = parseLaunchStaffing(record, field);
  const request = { record, field, runtime, role, released, location, launch };
  return bootstrap ? parseBootstrapPairRecord(request) : parseCompletePairRecord(request);
}

export function parsePairFile(raw: string, source = 'pair.yaml'): PairFile {
  try {
    const value = yaml.load(raw) as JsonValue;
    const record = asObject(value, source);
    assertExactKeys(record, ['a', 'b'], source);
    const a = optional(record, 'a');
    const b = optional(record, 'b');
    return {
      ...(a === undefined ? {} : { a: parsePairRecord(a, 'a', source) }),
      ...(b === undefined ? {} : { b: parsePairRecord(b, 'b', source) })
    };
  } catch (error) {
    if (error instanceof yaml.YAMLException)
      refuse('pair-record-incompatible', `Malformed ${source}: ${error.message}`);
    if (error instanceof BoundaryParseError) refuse('pair-record-incompatible', error.message);
    throw error;
  }
}

function pairSessionEqual(left: PairRecord, right: PairRecord): boolean {
  if ('model' in left)
    return 'model' in right && left.model === right.model && pairRecordSessionId(left) === pairRecordSessionId(right);
  return (
    'bootstrap_pending' in right &&
    left.session_id === right.session_id &&
    left.context_skip_consumed === right.context_skip_consumed
  );
}

export function pairRecordEqual(left: PairRecord, right: PairRecord): boolean {
  return (
    left.runtime === right.runtime &&
    left.launch_model === right.launch_model &&
    left.launch_effort === right.launch_effort &&
    left.role === right.role &&
    left.released === right.released &&
    JSON.stringify(pairRecordLocation(left) ?? null) === JSON.stringify(pairRecordLocation(right) ?? null) &&
    pairSessionEqual(left, right)
  );
}

export interface PairBindingState {
  tab_id: string;
  workspace_id: string;
  pane_id: string;
}

export interface PairCompleteState {
  kind: 'complete';
  session_id?: string;
  model: string;
}

export interface PairBootstrapState {
  kind: 'bootstrap';
  session_id: string;
  context_skip_consumed?: true;
}

export type PairSessionState = PairCompleteState | PairBootstrapState;

export function pairBindingState(record: PairRecord): PairBindingState | undefined {
  return 'tab_id' in record
    ? { tab_id: record.tab_id, workspace_id: record.workspace_id, pane_id: record.pane_id }
    : undefined;
}

export function pairSessionState(record: PairRecord): PairSessionState {
  const sessionId = pairRecordSessionId(record);
  return 'model' in record
    ? { kind: 'complete', ...(sessionId === undefined ? {} : { session_id: sessionId }), model: record.model }
    : {
        kind: 'bootstrap',
        session_id: record.session_id,
        ...(record.context_skip_consumed === true ? { context_skip_consumed: true as const } : {})
      };
}

export function samePairState<T>(left: T, right: T): boolean {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

export function chooseFreshPairState<T>(
  base: T | undefined,
  current: T | undefined,
  next: T | undefined
): T | undefined {
  if (next === undefined) return current ?? base;
  if (current === undefined) return next;
  if (samePairState(next, base)) return current;
  if (samePairState(current, base) || samePairState(current, next)) return next;
  return current;
}

export function pairAcceptedSessionState(
  record: PairRecord,
  sessionId: string | undefined
): PairSessionState | undefined {
  const state = pairSessionState(record);
  return state.session_id === sessionId || (state.kind === 'complete' && state.session_id === undefined)
    ? state
    : undefined;
}

export function mergeAcceptedSessionState(
  base: PairSessionState | undefined,
  current: PairSessionState | undefined,
  next: PairSessionState | undefined
): PairSessionState {
  if (current?.kind === 'complete' && next?.kind === 'bootstrap') return current;
  if (current?.kind === 'bootstrap' && next?.kind === 'complete') return next;
  const merged = chooseFreshPairState(base, current, next);
  if (merged === undefined)
    refuse('pair-record-incompatible', 'Concurrent pair.yaml update has no accepted session state');
  return merged;
}

interface DriverPairRecordMerge {
  base: PairRecord | undefined;
  current: PairRecord | undefined;
  next: PairRecord;
  slot: Slot;
}

function assertDriverPairIdentity(request: DriverPairRecordMerge): void {
  const runtime = request.current?.runtime ?? request.next.runtime;
  const role = request.current?.role ?? request.next.role;
  const baseChanged = request.base !== undefined && (runtime !== request.base.runtime || role !== request.base.role);
  if (runtime !== request.next.runtime || role !== request.next.role || baseChanged)
    refuse('pair-record-incompatible', `Concurrent pair.yaml ${request.slot} record changed immutable slot identity`, {
      slot: request.slot
    });
}

function optionalBinding(record: PairRecord | undefined): PairBindingState | undefined {
  return record === undefined ? undefined : pairBindingState(record);
}

function optionalSessionId(record: PairRecord | undefined): string | undefined {
  return record === undefined ? undefined : pairRecordSessionId(record);
}

function acceptedSession(record: PairRecord | undefined, sessionId: string | undefined): PairSessionState | undefined {
  return record === undefined ? undefined : pairAcceptedSessionState(record, sessionId);
}

function pairSessionFields(session: PairSessionState): Record<string, JsonValue> {
  return session.kind === 'complete'
    ? { model: session.model }
    : {
        bootstrap_pending: true,
        ...(session.context_skip_consumed === true ? { context_skip_consumed: true as const } : {})
      };
}

function acceptedSessionIdField(
  sessionId: string | undefined,
  binding: PairBindingState | undefined,
  session: PairSessionState
): Record<string, JsonValue> {
  return sessionId !== undefined && (binding !== undefined || session.kind === 'bootstrap')
    ? { session_id: sessionId }
    : {};
}

function releasedField(released: boolean): Record<string, JsonValue> {
  return released ? { released: true } : {};
}

function launchStaffing(record: PairRecord | undefined): Record<string, JsonValue> | undefined {
  return record?.launch_model === undefined || record.launch_effort === undefined
    ? undefined
    : { launch_model: record.launch_model, launch_effort: record.launch_effort };
}

function preservedLaunchStaffing(
  current: PairRecord | undefined,
  base: PairRecord | undefined,
  next: PairRecord
): Record<string, JsonValue> | undefined {
  const currentLaunch = launchStaffing(current);
  if (currentLaunch !== undefined) return currentLaunch;
  const baseLaunch = launchStaffing(base);
  return baseLaunch === undefined ? launchStaffing(next) : baseLaunch;
}

export function mergeDriverPairRecord(request: DriverPairRecordMerge): PairRecord {
  const { base, current, next, slot } = request;
  assertDriverPairIdentity(request);
  const runtime = current?.runtime ?? next.runtime;
  const role = current?.role ?? next.role;
  const launch = preservedLaunchStaffing(current, base, next);
  const binding = chooseFreshPairState(optionalBinding(base), optionalBinding(current), pairBindingState(next));
  const acceptedSessionId = chooseFreshPairState(
    optionalSessionId(base),
    optionalSessionId(current),
    pairRecordSessionId(next)
  );
  const session = mergeAcceptedSessionState(
    acceptedSession(base, acceptedSessionId),
    acceptedSession(current, acceptedSessionId),
    pairAcceptedSessionState(next, acceptedSessionId)
  );
  const released =
    chooseFreshPairState(base?.released === true, current?.released === true, next.released === true) === true;
  return parsePairRecord(
    {
      runtime,
      ...(launch === undefined ? {} : launch),
      ...(binding === undefined ? {} : binding),
      ...acceptedSessionIdField(acceptedSessionId, binding, session),
      ...pairSessionFields(session),
      role,
      ...releasedField(released)
    },
    slot,
    `queued driver merge ${slot}`
  );
}

export function mergeDriverPairFileUpdate(
  current: PairFile,
  base: PairFile,
  next: Required<PairFile>
): Required<PairFile> {
  return Object.fromEntries(
    (['a', 'b'] as const).map((slot) => [
      slot,
      mergeDriverPairRecord({ base: base[slot], current: current[slot], next: next[slot], slot })
    ])
  ) as Required<PairFile>;
}

export function releasedPairRecord(record: PairRecord): PairRecord {
  return { ...record, released: true };
}

export function adoptedPairRecord(record: PairRecord): PairRecord {
  return Object.fromEntries(Object.entries(record).filter(([key]) => key !== 'released')) as PairRecord;
}

export function pairFileReleased(pair: PairFile): boolean {
  return (['a', 'b'] as const).some((slot) => pair[slot]?.released === true);
}

export function releasePairFile(pair: PairFile): PairFile {
  return Object.fromEntries(
    (['a', 'b'] as const).flatMap((slot) => {
      const record = pair[slot];
      return record === undefined ? [] : [[slot, releasedPairRecord(record)]];
    })
  );
}

function mergeAdoptedPairSlot(
  current: PairRecord | undefined,
  next: PairRecord,
  releasedMode: 'preserve-released' | 'clear-released'
): PairRecord {
  if (current?.released === true && releasedMode === 'preserve-released') return current;
  const clearedNext = adoptedPairRecord(next);
  const merged = { ...clearedNext, ...preservedBootstrapFields(current, clearedNext) };
  return current !== undefined && pairRecordEqual(adoptedPairRecord(current), merged)
    ? adoptedPairRecord(current)
    : merged;
}

function preservedBootstrapFields(current: PairRecord | undefined, clearedNext: PairRecord): Record<string, JsonValue> {
  return current !== undefined &&
    'bootstrap_pending' in current &&
    'bootstrap_pending' in clearedNext &&
    current.session_id === clearedNext.session_id &&
    current.context_skip_consumed === true
    ? { context_skip_consumed: true as const }
    : {};
}

export function mergePairFile(
  existing: PairFile,
  adopted: Required<PairFile>,
  releasedMode: 'preserve-released' | 'clear-released' = 'preserve-released'
): Required<PairFile> {
  for (const slot of ['a', 'b'] as const) {
    const current = existing[slot];
    const next = adopted[slot];
    // Model drift within a slot is normal (capacity fallback, /model switch): the adopted
    // record refreshes pair.yaml. Runtime or role contradictions still mean a foreign pane.
    if (
      current !== undefined &&
      next !== undefined &&
      (current.runtime !== next.runtime || current.role !== next.role)
    ) {
      refuse('pair-record-incompatible', `Existing pair.yaml ${slot} record contradicts the adopted pane`, { slot });
    }
  }
  return Object.fromEntries(
    (['a', 'b'] as const).map((slot) => [slot, mergeAdoptedPairSlot(existing[slot], adopted[slot], releasedMode)])
  ) as Required<PairFile>;
}

export function yamlString(value: string): string {
  return JSON.stringify(value);
}
