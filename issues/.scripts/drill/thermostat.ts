#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { IssuesConfig, IssuesOrchestratorDrill, RunStatusSlot } from '../lifecycle';
import { notifyOnce } from '../pair-orchestrator/adoption-evidence';
import type { HerdrConnector, HostEffects, OperationalState } from '../pair-orchestrator/connector-contract';
import type { DrillResultEvent } from './drill-model';
import { allDrillEvents, DRILL_RUN_DIRECTORY_SEGMENTS, drillDirectory } from './drill-store';

export const DRILL_THERMOSTAT_PROTOCOL = 'drill-thermostat/v1' as const;
export const DRILL_THERMOSTAT_FILE_NAME = 'thermostat.json';
export const DRILL_CONFIDENCE_THRESHOLD = 100;

export const DEFAULT_DRILL_CONFIG = {
  enabled: false,
  window: 20,
  floor: 0.8
} as const;

export interface ResolvedDrillConfig {
  enabled: boolean;
  window: number;
  floor: number;
}

export interface RollingOutcomeSummary {
  total: number;
  catches: number;
  misses: number;
  rate: number;
  confidence: 'low' | 'measured';
}

export interface ThermostatReport {
  overall: RollingOutcomeSummary;
  bySeat: Readonly<Record<string, RollingOutcomeSummary>>;
  byRole: Readonly<Record<string, RollingOutcomeSummary>>;
  byModel: Readonly<Record<string, RollingOutcomeSummary>>;
}

export interface DrillThermostatState {
  protocol: typeof DRILL_THERMOSTAT_PROTOCOL;
  enabled: boolean;
  window: number;
  floor: number;
  total: number;
  catches: number;
  misses: number;
  catchRate: number;
  sampleCount: number;
  confidence: 'low' | 'measured';
  forcedInspector2: boolean;
  flip: number;
  notifiedFlip: number;
}

export interface ThermostatUpdate {
  state: DrillThermostatState;
  narration?: string;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };

function statePath(controlRoot: string): string {
  return path.join(drillDirectory(controlRoot), DRILL_THERMOSTAT_FILE_NAME);
}

function jsonValue(value: unknown, field: string): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value;
  if (Array.isArray(value)) return value.map((entry, index) => jsonValue(entry, `${field}[${index}]`));
  if (typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, jsonValue(entry, `${field}.${key}`)]));
  throw new Error(`Expected ${field} JSON value`);
}

function object(value: JsonValue, field: string): JsonObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`Expected ${field} object`);
  return value;
}

function exactKeys(record: JsonObject, allowed: readonly string[], field: string): void {
  const unexpected = Object.keys(record).filter((key) => !allowed.includes(key));
  const missing = allowed.filter((key) => record[key] === undefined);
  if (unexpected.length > 0 || missing.length > 0)
    throw new Error(`Malformed ${field}: ${JSON.stringify({ unexpected, missing })}`);
}

function boolean(value: JsonValue | undefined, field: string): boolean {
  if (typeof value !== 'boolean') throw new Error(`Expected ${field} boolean`);
  return value;
}

function integer(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0)
    throw new Error(`Expected ${field} non-negative integer`);
  return value;
}

function fraction(value: JsonValue | undefined, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
    throw new Error(`Expected ${field} between 0 and 1`);
  return value;
}

function text(value: JsonValue | undefined, field: string): string {
  if (typeof value !== 'string') throw new Error(`Expected ${field} string`);
  return value;
}

function parseState(raw: string, filePath: string): DrillThermostatState {
  const parsed: unknown = JSON.parse(raw);
  const record = object(jsonValue(parsed, filePath), filePath);
  exactKeys(
    record,
    [
      'protocol',
      'enabled',
      'window',
      'floor',
      'total',
      'catches',
      'misses',
      'catchRate',
      'sampleCount',
      'confidence',
      'forcedInspector2',
      'flip',
      'notifiedFlip'
    ],
    filePath
  );
  const protocol = text(record.protocol, `${filePath}.protocol`);
  if (protocol !== DRILL_THERMOSTAT_PROTOCOL)
    throw new Error(`Expected ${filePath}.protocol ${DRILL_THERMOSTAT_PROTOCOL}`);
  const confidence = text(record.confidence, `${filePath}.confidence`);
  if (confidence !== 'low' && confidence !== 'measured')
    throw new Error(`Expected ${filePath}.confidence low or measured`);
  const total = integer(record.total, `${filePath}.total`);
  const catches = integer(record.catches, `${filePath}.catches`);
  const misses = integer(record.misses, `${filePath}.misses`);
  if (catches + misses !== total) throw new Error(`Expected ${filePath} catches plus misses to equal total`);
  return {
    protocol,
    enabled: boolean(record.enabled, `${filePath}.enabled`),
    window: integer(record.window, `${filePath}.window`),
    floor: fraction(record.floor, `${filePath}.floor`),
    total,
    catches,
    misses,
    catchRate: fraction(record.catchRate, `${filePath}.catchRate`),
    sampleCount: integer(record.sampleCount, `${filePath}.sampleCount`),
    confidence,
    forcedInspector2: boolean(record.forcedInspector2, `${filePath}.forcedInspector2`),
    flip: integer(record.flip, `${filePath}.flip`),
    notifiedFlip: integer(record.notifiedFlip, `${filePath}.notifiedFlip`)
  };
}

export function resolveDrillConfig(config: Pick<IssuesConfig, 'orchestrator'>): ResolvedDrillConfig {
  const configured: IssuesOrchestratorDrill = config.orchestrator?.drill ?? {};
  return {
    enabled: configured.enabled ?? DEFAULT_DRILL_CONFIG.enabled,
    window: configured.window ?? DEFAULT_DRILL_CONFIG.window,
    floor: configured.floor ?? DEFAULT_DRILL_CONFIG.floor
  };
}

export function readThermostatState(controlRoot: string): DrillThermostatState | undefined {
  const filePath = statePath(controlRoot);
  return fs.existsSync(filePath) ? parseState(fs.readFileSync(filePath, 'utf8'), filePath) : undefined;
}

function allEvents(controlRoot: string): readonly DrillResultEvent[] {
  return allDrillEvents(controlRoot);
}

function measured(events: readonly DrillResultEvent[]): readonly DrillResultEvent[] {
  return events.filter((event) => event.class === 'catch' || event.class === 'miss');
}

function summary(events: readonly DrillResultEvent[]): RollingOutcomeSummary {
  const catches = events.filter((event) => event.class === 'catch').length;
  const misses = events.filter((event) => event.class === 'miss').length;
  const total = catches + misses;
  return {
    total,
    catches,
    misses,
    rate: total === 0 ? 1 : catches / total,
    confidence: total < DRILL_CONFIDENCE_THRESHOLD ? 'low' : 'measured'
  };
}

function grouped(
  events: readonly DrillResultEvent[],
  key: 'seat' | 'role' | 'boundModel'
): Readonly<Record<string, RollingOutcomeSummary>> {
  const measuredEvents = measured(events);
  const groups = new Map<string, DrillResultEvent[]>();
  measuredEvents.forEach((event) => groups.set(event[key], [...(groups.get(event[key]) ?? []), event]));
  return Object.fromEntries(
    [...groups.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, entries]) => [name, summary(entries)])
  );
}

interface MeasuredRound {
  targetKey: string;
  events: readonly DrillResultEvent[];
  completedAt: string;
}

function measuredRounds(events: readonly DrillResultEvent[]): readonly MeasuredRound[] {
  const rounds = new Map<string, DrillResultEvent[]>();
  measured(events).forEach((event) => rounds.set(event.targetKey, [...(rounds.get(event.targetKey) ?? []), event]));
  return [...rounds.entries()]
    .map(([targetKey, entries]) => ({
      targetKey,
      events: entries.sort(
        (left, right) => left.recordedAt.localeCompare(right.recordedAt) || left.eventId.localeCompare(right.eventId)
      ),
      completedAt: entries.reduce(
        (latest, event) => (event.recordedAt.localeCompare(latest) > 0 ? event.recordedAt : latest),
        entries[0].recordedAt
      )
    }))
    .sort(
      (left, right) =>
        left.completedAt.localeCompare(right.completedAt) || left.targetKey.localeCompare(right.targetKey)
    );
}

function rollingSample(events: readonly DrillResultEvent[], window: number): readonly DrillResultEvent[] {
  return measuredRounds(events)
    .slice(-window)
    .flatMap((round) => round.events);
}

function reportForSample(sample: readonly DrillResultEvent[]): ThermostatReport {
  return {
    overall: summary(sample),
    bySeat: grouped(sample, 'seat'),
    byRole: grouped(sample, 'role'),
    byModel: grouped(sample, 'boundModel')
  };
}

export function thermostatReport(events: readonly DrillResultEvent[], window: number): ThermostatReport {
  const promotionSample = rollingSample(events, window).filter((event) => event.seat === 'inspector-2');
  return reportForSample(promotionSample);
}

export function reportWindow(events: readonly DrillResultEvent[], window: number): ThermostatReport {
  return reportForSample(rollingSample(events, window));
}

function writeState(controlRoot: string, state: DrillThermostatState): void {
  const filePath = statePath(controlRoot);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
}

function priorForced(previous: DrillThermostatState | undefined): boolean {
  return previous === undefined ? false : previous.forcedInspector2;
}

function priorFlip(previous: DrillThermostatState | undefined): number {
  return previous === undefined ? 0 : previous.flip;
}

function priorNotifiedFlip(previous: DrillThermostatState | undefined): number {
  return previous === undefined ? 0 : previous.notifiedFlip;
}

function flipFor(forced: boolean, previous: DrillThermostatState | undefined): number {
  const prior = priorForced(previous);
  return forced === prior ? priorFlip(previous) : priorFlip(previous) + 1;
}

function flipNarration(forced: boolean, previous: DrillThermostatState | undefined, rate: number): string | undefined {
  const flip = flipFor(forced, previous);
  return priorNotifiedFlip(previous) >= flip
    ? undefined
    : `drill thermostat ${forced ? 'forced inspector_2 judge' : 'recovered declared inspector_2 posture'} at catch rate ${rate.toFixed(3)}`;
}

function stateFor(
  config: ResolvedDrillConfig,
  report: ThermostatReport,
  previous: DrillThermostatState | undefined
): ThermostatUpdate {
  const forced = config.enabled && report.overall.total > 0 && report.overall.rate < config.floor;
  const state: DrillThermostatState = {
    protocol: DRILL_THERMOSTAT_PROTOCOL,
    enabled: config.enabled,
    window: config.window,
    floor: config.floor,
    total: report.overall.total,
    catches: report.overall.catches,
    misses: report.overall.misses,
    catchRate: report.overall.rate,
    sampleCount: report.overall.total,
    confidence: report.overall.confidence,
    forcedInspector2: forced,
    flip: flipFor(forced, previous),
    notifiedFlip: priorNotifiedFlip(previous)
  };
  const narration = flipNarration(forced, previous, report.overall.rate);
  return narration === undefined ? { state } : { state, narration };
}

export function updateThermostat(
  config: ResolvedDrillConfig,
  events: readonly DrillResultEvent[],
  previous?: DrillThermostatState
): ThermostatUpdate {
  return stateFor(config, thermostatReport(events, config.window), previous);
}

export function refreshThermostat(controlRoot: string, config: ResolvedDrillConfig): ThermostatUpdate {
  const update = updateThermostat(config, allEvents(controlRoot), readThermostatState(controlRoot));
  writeState(controlRoot, update.state);
  return update;
}

export async function refreshThermostatAtDispatch(request: {
  controlRoot: string;
  config: ResolvedDrillConfig;
  operational: OperationalState;
  connector: HerdrConnector;
  effects: Pick<HostEffects, 'log' | 'warn'>;
  pairLabel: string;
}): Promise<ThermostatUpdate> {
  const update = refreshThermostat(request.controlRoot, request.config);
  if (update.narration === undefined) return update;
  const notified = await notifyOnce(request.operational, request.connector, request.effects, {
    key: `${DRILL_THERMOSTAT_PROTOCOL}|flip|${update.state.flip}`,
    title: 'Drill thermostat',
    body: update.narration,
    pair: request.pairLabel,
    event: { channel: 'log', kind: 'state', target: request.pairLabel, reason: update.narration }
  });
  if (!notified) return update;
  writeState(request.controlRoot, { ...update.state, notifiedFlip: update.state.flip });
  return { state: { ...update.state, notifiedFlip: update.state.flip }, narration: update.narration };
}

export function thermostatPromotion(request: {
  config: ResolvedDrillConfig;
  state: DrillThermostatState | undefined;
  semanticKey: string;
  slot: RunStatusSlot;
  inspector2Slot: RunStatusSlot;
}): 'judge' | undefined {
  return request.semanticKey === 'check_review' &&
    request.slot === request.inspector2Slot &&
    request.config.enabled &&
    request.state?.forcedInspector2 === true
    ? 'judge'
    : undefined;
}

export function thermostatPromotionForDispatch(request: {
  config: Pick<IssuesConfig, 'orchestrator'>;
  controlRoot: string;
  semanticKey: string;
  slot: RunStatusSlot;
  inspector2Slot: RunStatusSlot;
}): 'judge' | undefined {
  return thermostatPromotion({
    config: resolveDrillConfig(request.config),
    state: readThermostatState(request.controlRoot),
    semanticKey: request.semanticKey,
    slot: request.slot,
    inspector2Slot: request.inspector2Slot
  });
}

export function drillResultsForReport(controlRoot: string): readonly DrillResultEvent[] {
  return allEvents(controlRoot);
}

export const DRILL_THERMOSTAT_STORE_PATH = `${DRILL_RUN_DIRECTORY_SEGMENTS.join('/')}/${DRILL_THERMOSTAT_FILE_NAME}`;
