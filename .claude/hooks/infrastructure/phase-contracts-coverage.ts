import * as path from 'path';

export type CoverageFindingKind =
  // Prevents a blueprint or extension phase on a routed skill with no `route:`,
  // which inject-context refuses at dispatch, so the run halts at that phase.
  // Accepts no route on a batch skill or on a skill without a routes map.
  | 'phase-route-missing'
  // Prevents a phase `route:` that is not a key of the skill's routes map,
  // which context-build refuses at dispatch. Accepts any declared key, in a
  // blueprint or an extension.yaml manifest.
  | 'phase-route-unknown'
  // Prevents the mockup lens-client-review phase from naming a route without
  // connectors/publish, as e9e8fa5df did with site-review, so no mockup reaches
  // the client review link. Accepts route default, and pull or resolve set as a
  // handoff override.
  | 'phase-mockup-route-missing-publish';

export interface CoverageFinding {
  kind: CoverageFindingKind;
  message: string;
  path: string;
  line: number | null;
}

export function normalizePathForReport(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

export function makeCoverageFinding(
  root: string,
  filePath: string,
  kind: CoverageFindingKind,
  message: string,
  line: number | null
): CoverageFinding {
  return {
    kind,
    message,
    path: normalizePathForReport(root, filePath),
    line
  };
}
