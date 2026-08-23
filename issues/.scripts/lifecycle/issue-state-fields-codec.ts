#!/usr/bin/env bun

// The optional per-issue `state.yaml` fields that outlive one phase: the merge-candidate evidence a
// reconciliation records, and the cross-issue ordering the board schedules against. They live
// together because every writer that rewrites an issue's state carries the same set forward — losing
// one at a transition silently stops enforcing it — and because keeping them out of
// `config-state-codec.ts` leaves that file the shape of the documents it parses.
//
// Fail-closed like every other state key: present in the shape stated here, or absent.

import type * as LifecycleModel from './lifecycle-model';
import type { ExecutionPacketContractGeneration } from './lifecycle-model';
import { EXECUTION_PACKET_CONTRACT_GENERATIONS } from './lifecycle-model';
import type { YamlMap, YamlNode } from './run-status-protocol';
import {
  asClosedString,
  asFullCommit,
  asMap,
  asPositiveInteger,
  asStringArray,
  assertExactKeys
} from './run-status-protocol';

export const ISSUE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SERIES_LEAF_STATE_KEYS = [
  'phase',
  'created',
  'phases',
  'inspector_2',
  'merge_hold',
  'merge_candidate',
  'drill',
  'packet_contract',
  'review_rounds'
];

export const ISSUE_STATE_KEYS = ['slug', ...SERIES_LEAF_STATE_KEYS, 'seed_path', 'depends_on'];

export function parseMergeCandidateEvidence(value: YamlNode, field: string): LifecycleModel.MergeCandidateEvidence {
  const record = asMap(value, field);
  const status = asClosedString(record.status, `${field}.status`, ['recorded', 'unverifiable'] as const);
  if (status === 'recorded') {
    assertExactKeys(record, ['status', 'commit'], field);
    return { status, commit: asFullCommit(record.commit, `${field}.commit`) };
  }
  assertExactKeys(record, ['status', 'reason'], field);
  return { status, reason: asClosedString(record.reason, `${field}.reason`, ['branch-ref-missing'] as const) };
}

export function mergeCandidateToYamlMap(evidence: LifecycleModel.MergeCandidateEvidence): YamlMap {
  return evidence.status === 'recorded'
    ? { status: evidence.status, commit: evidence.commit }
    : { status: evidence.status, reason: evidence.reason };
}

export function mergeCandidateYamlField(evidence: LifecycleModel.MergeCandidateEvidence | undefined): {
  merge_candidate?: YamlMap;
} {
  return evidence === undefined ? {} : { merge_candidate: mergeCandidateToYamlMap(evidence) };
}

// The cross-issue ordering declaration: open-issue slugs whose merge must precede this issue's
// implementation dispatch. An empty list is a refusal rather than "no dependency", because an author
// who wrote the key meant to name something.
export function parseDependsOn(value: YamlNode, field: string): readonly string[] {
  const slugs = asStringArray(value, field);
  if (slugs.length === 0) throw new Error(`Expected ${field} to name at least one open issue slug, or be absent`);
  const invalid = slugs.find((slug) => !ISSUE_SLUG_PATTERN.test(slug));
  if (invalid !== undefined)
    throw new Error(`Expected every ${field} entry to be a kebab-case issue slug, got ${invalid}`);
  return slugs;
}

export function parseDependsOnJson(raw: string, field: string): readonly string[] {
  const parsed: YamlNode = JSON.parse(raw) as YamlNode;
  if (!Array.isArray(parsed)) throw new Error(`Expected ${field} to be a JSON array of issue slugs`);
  return parsed.length === 0 ? [] : parseDependsOn(parsed, field);
}

export function dependsOnYamlField(state: { depends_on?: readonly string[] }): { depends_on?: string[] } {
  return state.depends_on === undefined ? {} : { depends_on: [...state.depends_on] };
}

export function parsePacketContractField(
  record: YamlMap,
  field: string
): { packet_contract?: ExecutionPacketContractGeneration } {
  return record.packet_contract === undefined
    ? {}
    : {
        packet_contract: asClosedString(
          record.packet_contract,
          `${field}.packet_contract`,
          EXECUTION_PACKET_CONTRACT_GENERATIONS
        )
      };
}

export function packetContractYamlField(state: { packet_contract?: ExecutionPacketContractGeneration }): {
  packet_contract?: ExecutionPacketContractGeneration;
} {
  return state.packet_contract === undefined ? {} : { packet_contract: state.packet_contract };
}

// The completed broad-review rounds that bounced the issue back to repair: the phase transition
// `C-ready -> C-fix` is this key's only incrementer. Absence means zero rounds, which is what every
// issue written before the key existed already meant.
export function parseReviewRoundsField(record: YamlMap, field: string): { review_rounds?: number } {
  return record.review_rounds === undefined
    ? {}
    : { review_rounds: asPositiveInteger(record.review_rounds, `${field}.review_rounds`) };
}

export function reviewRoundsYamlField(state: { review_rounds?: number }): { review_rounds?: number } {
  return state.review_rounds === undefined ? {} : { review_rounds: state.review_rounds };
}

// The one spread every issue-state writer ends with, so a writer cannot carry one of these fields
// forward and drop the other.
export function issueStateTailYamlFields(state: LifecycleModel.IssueState): YamlMap {
  return {
    ...mergeCandidateYamlField(state.merge_candidate),
    ...dependsOnYamlField(state),
    ...packetContractYamlField(state),
    ...reviewRoundsYamlField(state)
  };
}
