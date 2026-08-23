#!/usr/bin/env bun

// W4 — the creation-time operator gate, in one module: the two per-issue risk-posture fields the
// grill locks, and the closed house-rule table that decides a block no automatic recovery covers.
// Pure: parsing, defaulting, and rendering only. No filesystem, no process, no clock.
//
// Legacy readers may omit these fields, but every new state writer records their strict resolution.

import type * as LifecycleModel from './lifecycle-model';
import {
  ISSUE_INSPECTOR_ROLES,
  ISSUE_MERGE_HOLDS,
  ORCHESTRATOR_HOUSE_RULE_ACTIONS,
  RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS
} from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asClosedString, asMap, assertExactKeys } from './run-status-protocol';

type IssuePosture = Pick<LifecycleModel.IssueState, 'inspector_2' | 'merge_hold' | 'drill'>;

export interface IssueCreationPosture {
  readonly inspector_2: LifecycleModel.IssueInspectorRole;
  readonly merge_hold: LifecycleModel.IssueMergeHold;
}

export const DEFAULT_ISSUE_POSTURE: IssueCreationPosture = {
  inspector_2: 'judge',
  merge_hold: 'no'
};

export function parseIssuePosture(record: YamlMap, field: string): IssuePosture {
  return {
    ...(record.inspector_2 === undefined
      ? {}
      : { inspector_2: asClosedString(record.inspector_2, `${field}.inspector_2`, ISSUE_INSPECTOR_ROLES) }),
    ...(record.merge_hold === undefined
      ? {}
      : { merge_hold: asClosedString(record.merge_hold, `${field}.merge_hold`, ISSUE_MERGE_HOLDS) })
  };
}

// The posture fields as a YAML fragment, so every state writer emits them the same way and none
// silently drops one on the next phase transition. Legacy states remain representable when fields
// are absent; creation writers pass the resolved posture explicitly.
export function issuePhasePostureFields(
  state: Pick<LifecycleModel.IssueState, 'inspector_2' | 'drill'>
): Pick<LifecycleModel.IssuePhaseRead, 'inspector_2' | 'drill'> {
  return {
    ...(state.inspector_2 === undefined ? {} : { inspector_2: state.inspector_2 }),
    ...(state.drill === undefined ? {} : { drill: state.drill })
  };
}

export function issuePostureYamlFields(state: IssuePosture, drill = state.drill): YamlMap {
  return {
    ...issuePhasePostureFields(state),
    ...(state.merge_hold === undefined ? {} : { merge_hold: state.merge_hold }),
    ...(drill === undefined ? {} : { drill })
  };
}

// Fail-closed both ways: absence is the strict posture, never the loose one, so a legacy issue and a
// short-circuited grill resolve identically. The check phase does not consume `inspector_2` until W5;
// until then it parses, defaults, and round-trips, and nothing reads it.
export function resolveIssueInspectorRole(
  posture: LifecycleModel.IssueInspectorRole | undefined
): LifecycleModel.IssueInspectorRole {
  return posture ?? 'judge';
}

export function resolveIssueMergeHold(
  posture: LifecycleModel.IssueMergeHold | undefined
): LifecycleModel.IssueMergeHold {
  return posture ?? 'no';
}

// The closed house-rule table. Keys are exactly the block-route kinds that have no automatic
// recovery, values exactly the two actions; there is no wildcard entry and no free-text action.
export function parseOrchestratorHouseRules(
  value: YamlNode,
  field: string
): LifecycleModel.IssuesOrchestratorHouseRules {
  const record = asMap(value, field);
  assertExactKeys(record, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, field);
  return Object.fromEntries(
    RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS.filter((kind) => record[kind] !== undefined).map((kind) => [
      kind,
      asClosedString(record[kind], `${field}.${kind}`, ORCHESTRATOR_HOUSE_RULE_ACTIONS)
    ])
  );
}

export function parseHouseRuleFields(record: YamlMap, field: string): Partial<LifecycleModel.IssuesOrchestrator> {
  return record.house_rules === undefined
    ? {}
    : { house_rules: parseOrchestratorHouseRules(record.house_rules, `${field}.house_rules`) };
}

// The table's one reader. An unlisted route kind parks: absence is an answer, not a gap, which is
// what makes the table closed in both directions.
export function houseRuleForBlockRoute(
  config: LifecycleModel.IssuesConfig,
  routeKind: LifecycleModel.RunStatusBlockHouseRuleRouteKind
): LifecycleModel.OrchestratorHouseRuleAction {
  return config.orchestrator?.house_rules?.[routeKind] ?? 'park';
}
