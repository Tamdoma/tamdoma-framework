#!/usr/bin/env bun

import type { ArtifactBudgetReport } from '../lifecycle';
import { checkArtifactBudgets } from '../lifecycle';
import type { HostEffects } from './connector-contract';
import type { TargetRef } from './lifecycle-boundary-model';
import { targetKey } from './lifecycle-boundary-codec';

export interface ArtifactBudgetWarningRequest {
  execRoot: string;
  target: TargetRef;
  step: string;
  effects: Pick<HostEffects, 'warn'>;
}

function locatorFor(
  target: TargetRef
): { target: 'issue'; slug: string } | { target: 'series'; series: string; leaf: string } {
  return target.target === 'issue'
    ? { target: 'issue', slug: target.slug }
    : { target: 'series', series: target.series, leaf: target.leaf };
}

// A declared overflow is a legal outcome and says nothing here; only an undeclared one is named, so
// the next pass repairs it instead of the growth becoming the new normal. Both units warn on the
// same terms, and the named units say which cap the section actually crossed.
export function artifactBudgetOverflowWarning(report: ArtifactBudgetReport, step: string): string | null {
  const undeclared = report.measurements.flatMap((entry) => {
    const units = [
      ...(entry.outcome === 'undeclared-overflow' ? ['lines'] : []),
      ...(entry.byteOutcome === 'undeclared-overflow' ? ['bytes'] : [])
    ];
    return units.length === 0
      ? []
      : [
          {
            path: entry.path,
            section: entry.section,
            units,
            lines: entry.lines,
            budget: entry.budget,
            bytes: entry.bytes,
            byteBudget: entry.byteBudget
          }
        ];
  });
  if (undeclared.length === 0) return null;
  return JSON.stringify({
    event: 'pair-orchestrator-artifact-budget-overflow',
    targetKey: report.targetKey,
    step,
    overflows: undeclared
  });
}

// Report-don't-fail, at the moment the artifact was just written. Like the token ledger, this
// observes a verified dispatch and can never turn one into a failure.
export function warnUndeclaredArtifactBudgetOverflows(request: ArtifactBudgetWarningRequest): void {
  try {
    const warning = artifactBudgetOverflowWarning(
      checkArtifactBudgets({ execRoot: request.execRoot, locator: locatorFor(request.target) }),
      request.step
    );
    if (warning !== null) request.effects.warn(warning);
  } catch (error) {
    request.effects.warn(
      JSON.stringify({
        event: 'pair-orchestrator-artifact-budget-check-failed',
        targetKey: targetKey(request.target),
        step: request.step,
        message: error instanceof Error ? error.message : String(error)
      })
    );
  }
}
