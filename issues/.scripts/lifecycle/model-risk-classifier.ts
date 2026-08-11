#!/usr/bin/env bun

// Recommends a capability class for the next action from facts the issue already records. Pure: it
// reads the run-status records and the recorded merge verdicts and nothing else, so the same target
// always classifies the same way and the recommendation can be logged in shadow mode without any
// risk that logging it and acting on it disagree.

import type { RunStatusMergeVerdicts, RunStatusRecords } from './run-status-model';

// W6 names ten candidate features. Three are derivable from the plan, state, and run-status surfaces
// this repository actually maintains, and they are the three encoded below. The rest —
// security/auth surface, schema or data migration, concurrency and locking, state-machine and
// lifecycle transitions, filesystem/git/process control, and public CLI/API/data-format
// compatibility — name properties of a code change that no observable in this repository declares,
// so they stay future signals rather than guesses. Diff-shaped signals (contract surfaces touched,
// declared scopes crossed, change footprint) are representable, but only in the context-packet path
// that reads the worktree; `delta-verifier-packet.ts` already computes them there. The driver
// classifies from run status alone, which is what it holds at dispatch. Supplying fewer features can
// only withhold a promotion, never cause a spurious one.
//
// W15's footprint store makes cross-package architecture and change size representable to the driver
// at last, and neither is encoded, for a measured reason: the three live issues span 2, 7 and 2
// capability clusters, so a `spans more than one cluster` feature promotes every implementation and
// repair pass to `critical` and cancels the tier flip W6 exists to enable. Change size has the same
// shape with no non-arbitrary cut — those footprints hold 10, 20 and 22 production surfaces, and
// nothing yet says which of them is large. Both stay future signals until chunk 28's ledger can
// price a promotion (`findings/w15-cluster-granularity-vs-saturated-risk-triggers.md`).
export const MODEL_CLASS_RISK_FEATURES = [
  'prior-pass-incomplete',
  'fidelity-drift-recorded',
  'reviewer-disagreement'
] as const;

export type ModelClassRiskFeature = (typeof MODEL_CLASS_RISK_FEATURES)[number];

export interface ModelClassRiskSignals {
  records: RunStatusRecords;
  mergeVerdicts?: RunStatusMergeVerdicts;
}

// A promotion is always to `critical`: every encoded feature says a previous pass on this target
// already produced a wrong or contested result, and the class vocabulary has no intermediate answer
// to that. `none` leaves the configured class standing.
export type ModelClassPromotion =
  { kind: 'promote'; to: 'critical'; features: readonly ModelClassRiskFeature[] } | { kind: 'none' };

export function modelClassRiskFeatures(signals: ModelClassRiskSignals): readonly ModelClassRiskFeature[] {
  const verdicts = signals.mergeVerdicts;
  const fired: readonly (readonly [ModelClassRiskFeature, boolean])[] = [
    [
      'prior-pass-incomplete',
      signals.records['implementation.execute'] === 'incomplete' || signals.records['repair.execute'] === 'incomplete'
    ],
    ['fidelity-drift-recorded', signals.records['fidelity.audit'] === 'drift'],
    ['reviewer-disagreement', verdicts?.a !== undefined && verdicts.b !== undefined && verdicts.a !== verdicts.b]
  ];
  return fired.filter(([, triggered]) => triggered).map(([feature]) => feature);
}

export function classifyModelClassRisk(signals: ModelClassRiskSignals): ModelClassPromotion {
  const features = modelClassRiskFeatures(signals);
  return features.length === 0 ? { kind: 'none' } : { kind: 'promote', to: 'critical', features };
}
