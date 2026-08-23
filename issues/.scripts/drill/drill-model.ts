#!/usr/bin/env bun

import type { ModelEffort, ModelRole, RunStatusSlot } from '../lifecycle';

export const DRILL_RESULT_PROTOCOL = 'drill-results/v1' as const;
export const DRILL_MUTATIONS = [
  'inverted conditional',
  'dropped error propagation',
  'off-by-one boundary',
  'deleted guard clause',
  'swapped arguments'
] as const;
export type DrillMutation = (typeof DRILL_MUTATIONS)[number];

export const DRILL_SEATS = ['inspector-1', 'inspector-2'] as const;
export type DrillSeat = (typeof DRILL_SEATS)[number];

export const DRILL_RESULT_CLASSES = ['designed-control', 'catch', 'miss'] as const;
export type DrillResultClass = (typeof DRILL_RESULT_CLASSES)[number];

export interface DrillResultEvent {
  eventId: string;
  targetKey: string;
  mutation: DrillMutation;
  actionId: string;
  slot: RunStatusSlot;
  seat: DrillSeat;
  role: ModelRole;
  class: DrillResultClass;
  model: string;
  boundModel: string;
  effort: ModelEffort;
  dispatchContextTokens: number;
  verdict: 'merge-ready' | 'not-yet-merge-ready';
  findingCount: number;
  recordedAt: string;
}

export interface DrillResultsDocument {
  protocol: typeof DRILL_RESULT_PROTOCOL;
  targetKey: string;
  events: readonly DrillResultEvent[];
}
