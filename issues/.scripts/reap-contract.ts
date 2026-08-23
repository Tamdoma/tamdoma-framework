#!/usr/bin/env bun

import type { ArtifactTarget } from './lifecycle';

export const TARGET_REAP_RETAINED_REASONS = [
  'no-registry-record',
  'existing-issue-artifact',
  'absent-terminal-proof',
  'non-contained-receipt',
  'working-or-inconclusive-agent',
  'unreadable-herdr-evidence',
  'unreadable-target-evidence',
  'foreign-workspace',
  'caller-self-reference',
  'drill-review-incomplete'
] as const;

export type TargetReapRetainedReason = (typeof TARGET_REAP_RETAINED_REASONS)[number];

export type TargetReapResult =
  | { outcome: 'closed'; target: ArtifactTarget }
  | { outcome: 'retained'; target: ArtifactTarget; reason: TargetReapRetainedReason };
