#!/usr/bin/env bun

export type HerdrEventTriggerKind = 'pane-detection' | 'pane-lifecycle' | 'pane-output' | 'pane-status';

const EVENT_KINDS = [
  'pane_agent_detected',
  'pane_agent_status_changed',
  'pane_closed',
  'pane_created',
  'pane_exited',
  'pane_output_changed',
  'pane_updated',
  'tab_closed',
  'tab_created',
  'tab_renamed'
] as const;

export const HERDR_SUBSCRIPTION_KINDS = [
  'pane.agent_detected',
  'pane.agent_status_changed',
  'pane.closed',
  'pane.created',
  'pane.exited',
  'pane.updated',
  'tab.closed',
  'tab.created',
  'tab.renamed'
] as const;

// The daemon accepts pane.agent_status_changed only with a concrete pane_id, so the global
// subscription omits it; status transitions still wake supervision through pane.updated.
export const HERDR_GLOBAL_SUBSCRIPTION_KINDS: readonly (typeof HERDR_SUBSCRIPTION_KINDS)[number][] =
  HERDR_SUBSCRIPTION_KINDS.filter((kind) => kind !== 'pane.agent_status_changed');

export class HerdrEventBoundaryError extends Error {
  constructor(source: string, raw: string, reason: string) {
    super(`Herdr event boundary error at ${source}: ${reason}; payload=${raw}`);
    this.name = 'HerdrEventBoundaryError';
  }
}

function eventRecord(raw: string, source: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new HerdrEventBoundaryError(source, raw, error.message);
    throw error;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new HerdrEventBoundaryError(source, raw, 'expected object');
  return parsed as Record<string, unknown>;
}

function parseAcknowledgement(record: Record<string, unknown>, raw: string, source: string): null {
  if (Object.keys(record).sort().join(',') !== 'id,result')
    throw new HerdrEventBoundaryError(source, raw, 'subscription response did not contain exact id,result keys');
  if (typeof record.result !== 'object' || record.result === null || Array.isArray(record.result))
    throw new HerdrEventBoundaryError(source, raw, 'expected subscription result object');
  return null;
}

function supportedEvent(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (EVENT_KINDS.includes(value as (typeof EVENT_KINDS)[number]) ||
      HERDR_SUBSCRIPTION_KINDS.includes(value as (typeof HERDR_SUBSCRIPTION_KINDS)[number]))
  );
}

function classifyEvent(event: string): HerdrEventTriggerKind {
  if (event === 'pane_agent_status_changed' || event === 'pane.agent_status_changed') return 'pane-status';
  if (event === 'pane_agent_detected' || event === 'pane.agent_detected') return 'pane-detection';
  if (event === 'pane_output_changed' || event === 'pane_updated' || event === 'pane.updated') return 'pane-output';
  return 'pane-lifecycle';
}

export function parseHerdrEventLine(raw: string, source: string): HerdrEventTriggerKind | null {
  const record = eventRecord(raw, source);
  if (typeof record.id === 'string') return parseAcknowledgement(record, raw, source);
  if (Object.keys(record).sort().join(',') !== 'data,event')
    throw new HerdrEventBoundaryError(source, raw, 'expected exact event envelope keys data,event');
  if (!supportedEvent(record.event))
    throw new HerdrEventBoundaryError(source, raw, `unsupported event ${JSON.stringify(record.event)}`);
  if (typeof record.data !== 'object' || record.data === null || Array.isArray(record.data))
    throw new HerdrEventBoundaryError(source, raw, 'expected event data object');
  return classifyEvent(record.event);
}
