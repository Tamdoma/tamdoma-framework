/**
 * WALK RECEIPT
 *
 * Pure builders for the per-walk receipt written when a blueprint entry
 * supersedes a previous walk. `buildWalkReceipt` reads hook-state dispatch
 * records plus the leaving state.md snapshot and returns the receipt, or
 * null when no blueprint-mode dispatch records exist. `walkReceiptPath`
 * derives `walks/<blueprint>/<binding values joined by "+" in key order>/
 * <first opened_at>.json` under the orchestrator dir; every path segment
 * is sanitized so adversarial binding values cannot escape the directory
 * (normal slugs pass through byte-identical).
 */

import * as path from 'path';
import { parseHandoffFile } from './handoff';
import { sameBlueprintIdentity } from './blueprint-resolution';
import type { HookStateData, SkillDispatch } from './hook-state-core';
import type { WorkspaceStateSnapshot } from './phase-actor';
import type { ParsedHandoff } from '../types';

export interface WalkReceipt {
  schema: 'walk-receipt-v1';
  blueprint: string;
  bindings: Record<string, string>;
  phase: string;
  workflow_state: string;
  finished: boolean;
  dispatches: Array<{
    key: string;
    skill: string;
    handoff_path: string;
    log_path: string;
    opened_at: number;
    completed_at?: number;
  }>;
  step_commits: string[];
  written_at: string;
}

/** Blueprint-mode handoff for a dispatch record, or null for other modes. */
export function blueprintHandoffForRecord(record: SkillDispatch): ParsedHandoff | null {
  const parsed = parseHandoffFile(record.handoff_path);
  return parsed && parsed.handoff.mode === 'blueprint' ? parsed.handoff : null;
}

/** Latest completed dispatch for a blueprint phase, or null when none exists. */
export function latestCompletedPhaseDispatch(
  state: HookStateData,
  blueprint: string,
  phase: string
): { windowKey: string; handoff: ParsedHandoff } | null {
  let latest: { windowKey: string; handoff: ParsedHandoff; openedAt: number } | null = null;
  for (const [key, record] of Object.entries(state.skill_dispatches ?? {})) {
    if (record.completed_at === undefined) {
      continue;
    }
    const handoff = blueprintHandoffForRecord(record);
    if (handoff === null || handoff.blueprint === undefined || !sameBlueprintIdentity(handoff.blueprint, blueprint) || handoff.phase !== phase) {
      continue;
    }
    if (latest === null || record.opened_at > latest.openedAt) {
      latest = { windowKey: key, handoff, openedAt: record.opened_at };
    }
  }
  return latest === null ? null : { windowKey: latest.windowKey, handoff: latest.handoff };
}

/**
 * The leaving walk's receipt: bindings, phase and workflow state come from
 * the pre-entry snapshot; dispatches list every blueprint-mode record still
 * present. `finished` holds only when the leaving phase is `completed`.
 */
export function buildWalkReceipt(
  state: HookStateData,
  snapshot: WorkspaceStateSnapshot
): WalkReceipt | null {
  const dispatches = Object.entries(state.skill_dispatches ?? {})
    .filter(([, record]) => blueprintHandoffForRecord(record) !== null)
    .map(([key, record]) => ({
      key,
      skill: record.skill,
      handoff_path: record.handoff_path,
      log_path: record.log_path,
      opened_at: record.opened_at,
      ...(record.completed_at !== undefined ? { completed_at: record.completed_at } : {})
    }));
  if (dispatches.length === 0) {
    return null;
  }
  const phase = snapshot.phase ?? '';
  return {
    schema: 'walk-receipt-v1',
    blueprint: snapshot.blueprint ?? '',
    bindings: { ...snapshot.blueprintBindings },
    phase,
    workflow_state: snapshot.workflowState ?? '',
    finished: phase === 'completed',
    dispatches,
    step_commits: (state.step_commits ?? []).slice(),
    written_at: new Date().toISOString()
  };
}

/** Path-safe single segment: traversal and separators fold to '-'. */
function sanitizeSegment(value: string): string {
  const sanitized = value.replace(/[^A-Za-z0-9-]/g, '-');
  return sanitized === '' ? '-' : sanitized;
}

export function walkReceiptPath(
  orchestratorDir: string,
  blueprint: string,
  bindings: Record<string, string>,
  firstOpenedAt: number
): string {
  const values = Object.values(bindings).map(sanitizeSegment);
  const bindingsDir = values.length === 0 ? '-' : values.join('+');
  return path.join(
    orchestratorDir,
    'walks',
    sanitizeSegment(blueprint),
    bindingsDir,
    `${firstOpenedAt}.json`
  );
}
