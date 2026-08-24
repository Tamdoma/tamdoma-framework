#!/usr/bin/env bun

import {
  parseArtifactTargetKey,
  readConfig,
  readIssuePhase,
  readSeriesLeafPhase,
  resolveControlRoot
} from '../lifecycle';
import type { IssuePhase } from '../lifecycle';
import {
  AUTHORIZATION_LEDGER_PROTOCOL,
  type AuthorizationPrimitive,
  type AuthorizationScope,
  DEFAULT_AUTHORIZATION_SCOPE,
  appendRenderedAuthorizationEventSync,
  asAuthorizationScope,
  renderAuthorizationEvent
} from './authorization-scope';
import {
  listImplementationFootprints,
  readImplementationFootprint,
  releaseImplementationFootprint,
  revokeImplementationFootprint
} from './implementation-footprint-store';
import { detectMergeWriteCollisions, readControlRootUncommittedPaths } from './merge-collision';
import { parseTaskRecoveryTarget } from '../task-recovery';
import { wipReleaseEffects } from './wip-policy';

export const BLOCK_CAP_USAGE =
  'Usage: pair-orchestrator.ts block-cap release <issue <slug>|series <series> <leaf>> [--scope once|phase|standing] OR pair-orchestrator.ts block-cap revoke <target> (default once: spent by the first action it permits, then the cap re-arms)';

export const FOOTPRINT_USAGE =
  'Usage: pair-orchestrator.ts footprint <refresh|revoke|clear|show> <issue <slug>|series <series> <leaf>> | footprint release <target> [--scope once|phase|standing] | footprint board (refresh observes the current working tree; board takes no target)';

export const MERGE_COLLISIONS_USAGE =
  'Usage: pair-orchestrator.ts merge-collisions <issue <slug>|series <series> <leaf>>';

// The granter states how long the release lasts. Omitting `--scope` takes the narrowest one, so a
// release meant for one ruled action cannot authorize the next.
export function parseGrantScope(rest: readonly string[], usage: string): AuthorizationScope {
  if (rest.length === 0) return DEFAULT_AUTHORIZATION_SCOPE;
  if (rest.length !== 2 || rest[0] !== '--scope') throw new Error(usage);
  return asAuthorizationScope(rest[1], '--scope');
}

export function renderGrantedEvent(request: {
  primitive: AuthorizationPrimitive;
  targetKey: string;
  scope: AuthorizationScope;
  phase?: IssuePhase;
  recordedAt: string;
}): string {
  return renderAuthorizationEvent({
    protocol: AUTHORIZATION_LEDGER_PROTOCOL,
    event: 'granted',
    primitive: request.primitive,
    targetKey: request.targetKey,
    scope: request.scope,
    ...(request.phase === undefined ? {} : { phase: request.phase }),
    recordedAt: request.recordedAt
  });
}

// The footprint verbs run outside the driver process, so they append to the same ledger directly
// rather than through the host effects the driver-side release uses.
export function appendGrantedEventSync(controlRoot: string, rendered: string): void {
  appendRenderedAuthorizationEventSync(controlRoot, rendered);
}

export function runFootprintRelease(argv: readonly string[], controlRoot: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  const scope = parseGrantScope(rest, FOOTPRINT_USAGE);
  const now = new Date().toISOString();
  const result = releaseImplementationFootprint({ controlRoot, targetKey, scope, now });
  if (result.outcome !== 'released') {
    console.log(JSON.stringify({ ...result, scope }));
    return;
  }
  appendGrantedEventSync(
    controlRoot,
    renderGrantedEvent({
      primitive: 'footprint-override',
      targetKey,
      scope,
      ...(scope === 'phase' ? { phase: result.footprint.phase } : {}),
      recordedAt: now
    })
  );
  console.log(
    JSON.stringify({
      outcome: result.outcome,
      footprint: result.footprint,
      scope,
      // Fired at a queued lane this verb clears that lane's own claim and reports `released` while
      // the queue has not moved. An empty `unblocked` is what tells the operator that happened.
      unblocked: wipReleaseEffects({ previous: result.previous, board: listImplementationFootprints(controlRoot) })
    })
  );
}

export function runFootprintRevoke(argv: readonly string[], controlRoot: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(`revoke takes a target only\n${FOOTPRINT_USAGE}`);
  console.log(JSON.stringify(revokeImplementationFootprint({ controlRoot, targetKey, now: new Date().toISOString() })));
}

export function phaseForTarget(controlRoot: string, targetKey: string): IssuePhase {
  const target = parseArtifactTargetKey(targetKey);
  if (target === undefined) throw new Error(`Malformed authorization target ${JSON.stringify(targetKey)}`);
  return target.target === 'issue'
    ? readIssuePhase(controlRoot, target.slug).phase
    : readSeriesLeafPhase(controlRoot, target.series, target.leaf).phase;
}

// Asked at D-merge entry, before the merger is invoked: does this candidate's write set overlap
// anything left uncommitted in the control root. Remediation stays manual and logged — the verb
// names the offending path and, where a live footprint claims it, the owning issue.
export function runMergeCollisionsCli(argv: readonly string[], execRoot: string): Promise<number> {
  return Promise.resolve().then(() => {
    const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
    const { targetKey, rest } = parseTaskRecoveryTarget(argv);
    if (rest.length !== 0) throw new Error(MERGE_COLLISIONS_USAGE);
    const candidate = readImplementationFootprint({ controlRoot, targetKey });
    if (candidate === undefined)
      throw new Error(`No implementation footprint is recorded for ${targetKey}
${MERGE_COLLISIONS_USAGE}`);
    console.log(
      JSON.stringify(
        detectMergeWriteCollisions({
          candidateTargetKey: targetKey,
          candidatePaths: candidate.paths,
          uncommittedPaths: readControlRootUncommittedPaths(controlRoot),
          footprints: listImplementationFootprints(controlRoot)
        })
      )
    );
    return 0;
  });
}
