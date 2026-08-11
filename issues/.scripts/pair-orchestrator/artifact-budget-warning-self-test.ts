#!/usr/bin/env bun

import type { ArtifactBudgetMeasurement, ArtifactBudgetReport } from '../lifecycle';
import type { TargetRef } from './lifecycle-boundary-model';
import { assert } from './test-harness';
import { artifactBudgetOverflowWarning, warnUndeclaredArtifactBudgetOverflows } from './artifact-budget-warning';

const TARGET: TargetRef = {
  target: 'issue',
  slug: 'sample',
  phase: 'P-draft',
  stateFilePath: 'issues/open/sample/state.yaml'
};

function measurement(
  path: string,
  outcome: ArtifactBudgetMeasurement['outcome'],
  byteOutcome: ArtifactBudgetMeasurement['byteOutcome'] = 'within-budget'
): ArtifactBudgetMeasurement {
  return {
    path,
    kind: 'position',
    section: '# Position',
    lines: 210,
    bytes: 30_000,
    exemptLines: 0,
    budget: 150,
    byteBudget: 22_000,
    outcome,
    byteOutcome
  };
}

function counts(outcomes: readonly ArtifactBudgetMeasurement['outcome'][]): { declared: number; undeclared: number } {
  return {
    declared: outcomes.filter((outcome) => outcome === 'declared-overflow').length,
    undeclared: outcomes.filter((outcome) => outcome === 'undeclared-overflow').length
  };
}

function report(measurements: readonly ArtifactBudgetMeasurement[]): ArtifactBudgetReport {
  return {
    targetKey: 'issue:sample',
    measurements,
    overflows: {
      lines: counts(measurements.map((entry) => entry.outcome)),
      bytes: counts(measurements.map((entry) => entry.byteOutcome))
    }
  };
}

export function runArtifactBudgetWarningSelfTests(): void {
  assert(artifactBudgetOverflowWarning(report([]), 'planning-position-a') === null, 'expected silence with no data');
  assert(
    artifactBudgetOverflowWarning(
      report([measurement('issues/open/sample/planning/b.md', 'declared-overflow')]),
      'planning-position-b'
    ) === null,
    'expected the declared overflow valve to stay silent at dispatch-verify'
  );
  const warning = artifactBudgetOverflowWarning(
    report([
      measurement('issues/open/sample/planning/a.md', 'undeclared-overflow'),
      measurement('issues/open/sample/planning/b.md', 'declared-overflow'),
      measurement('issues/open/sample/implementation/a.md', 'within-budget')
    ]),
    'planning-position-a'
  );
  assert(
    warning !== null &&
      warning.includes('pair-orchestrator-artifact-budget-overflow') &&
      warning.includes('issues/open/sample/planning/a.md') &&
      warning.includes('"units":["lines"]') &&
      !warning.includes('planning/b.md') &&
      !warning.includes('implementation/a.md'),
    `expected exactly the undeclared overflow named, got ${JSON.stringify(warning)}`
  );

  // The second unit warns on its own terms: a section inside its line cap and outside its byte cap
  // is the case the byte unit exists for, and a declared span stays silent in both units.
  const byteOnly = artifactBudgetOverflowWarning(
    report([
      measurement('issues/open/sample/planning/a.md', 'within-budget', 'undeclared-overflow'),
      measurement('issues/open/sample/planning/b.md', 'within-budget', 'declared-overflow')
    ]),
    'planning-position-a'
  );
  assert(
    byteOnly !== null && byteOnly.includes('"units":["bytes"]') && !byteOnly.includes('planning/b.md'),
    `expected a byte-only overflow named as such, got ${JSON.stringify(byteOnly)}`
  );
  assert(
    (
      artifactBudgetOverflowWarning(
        report([measurement('issues/open/sample/planning/a.md', 'undeclared-overflow', 'undeclared-overflow')]),
        'planning-position-a'
      ) ?? ''
    ).includes('"units":["lines","bytes"]'),
    'expected a section over both caps to name both units once'
  );

  // Instrumentation never fails a verified dispatch: an unreadable repository degrades to a warning.
  const failures: string[] = [];
  warnUndeclaredArtifactBudgetOverflows({
    execRoot: 'no-such-repository-root',
    target: TARGET,
    step: 'planning-position-a',
    effects: { warn: (message: string): void => void failures.push(message) }
  });
  assert(
    failures.length === 1 && failures[0].includes('pair-orchestrator-artifact-budget-check-failed'),
    `expected a structured non-fatal warning, got ${JSON.stringify(failures)}`
  );
}
