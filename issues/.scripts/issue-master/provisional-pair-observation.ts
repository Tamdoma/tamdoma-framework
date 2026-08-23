import { readConfig, resolveBootstrapIdentity, type BootstrapIdentity, type IssuesOrchestrator } from '../lifecycle';
import {
  BoundaryParseError,
  OrchestratorRefusalError,
  renderBootstrapPrompt,
  type DiscoveredPair
} from '../pair-orchestrator';
import type { DriverObservation, ProvisionalPairObservation } from './liveness-model';
import { sha256 } from './liveness-policy';

function seedOnlyIdentity(controlRoot: string, slug: string): BootstrapIdentity | null {
  try {
    return resolveBootstrapIdentity(controlRoot, controlRoot, readConfig(controlRoot), slug);
  } catch (error) {
    if (
      error instanceof Error &&
      /^(?:Expected (?:exactly one candidate|.+ at .+ or as a leaf)|Series root .+ is a consult container)/.test(
        error.message
      )
    )
      return null;
    throw error;
  }
}

export function groupPairsByLabel(
  livePairs: readonly DiscoveredPair[]
): ReadonlyMap<string, readonly DiscoveredPair[]> {
  const pairsByLabel = new Map<string, readonly DiscoveredPair[]>();
  livePairs.forEach((pair) => pairsByLabel.set(pair.label, [...(pairsByLabel.get(pair.label) ?? []), pair]));
  return pairsByLabel;
}

function renderProvisionalPrompt(
  runtime: DiscoveredPair['slots']['a']['runtime'],
  config: IssuesOrchestrator | undefined,
  seedPath: string
): string {
  try {
    return renderBootstrapPrompt(runtime, config ?? {}, seedPath);
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError || error instanceof BoundaryParseError)) throw error;
    return '';
  }
}

function provisionalQuietReason(prompt: string, driverBenched: boolean, working: boolean): string | null {
  if (prompt.length === 0) return 'degraded:template-render';
  if (driverBenched) return 'degraded:bootstrap-benched';
  return working ? 'bootstrap-working' : null;
}

function observeProvisionalPair(request: {
  activeLabels: ReadonlySet<string>;
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  driver: DriverObservation;
  pair: DiscoveredPair;
  pairCount: number;
}): readonly ProvisionalPairObservation[] {
  if (request.activeLabels.has(request.pair.label) || request.pairCount !== 1) return [];
  const identity = seedOnlyIdentity(request.controlRoot, request.pair.label);
  if (identity?.kind !== 'seed-only') return [];
  const prompt = renderProvisionalPrompt(request.pair.slots.a.runtime, request.config, identity.seedPath);
  const driverBenched = request.driver.coverage.some((coverage) => coverage.targetKey === `seed:${identity.slug}`);
  const observation = {
    actionId: 'seed-import' as const,
    pairIdentity: [
      request.pair.tabId,
      request.pair.slots.a.paneId,
      request.pair.slots.a.sessionId,
      request.pair.slots.b.paneId,
      request.pair.slots.b.sessionId
    ].join('|'),
    prompt,
    quietReason: provisionalQuietReason(prompt, driverBenched, request.pair.slots.a.status === 'working'),
    semanticKey: 'seed_import' as const,
    slot: 'a' as const,
    targetFingerprint: '',
    targetKey: `seed:${identity.slug}`,
    targetPath: identity.slug
  };
  return [{ ...observation, targetFingerprint: sha256(observation) }];
}

export function observeProvisionalPairs(request: {
  config: IssuesOrchestrator | undefined;
  controlRoot: string;
  driver: DriverObservation;
  livePairs: readonly DiscoveredPair[];
  targetPaths: readonly string[];
}): readonly ProvisionalPairObservation[] {
  const activeLabels = new Set(request.targetPaths);
  const pairCounts = new Map<string, number>();
  request.livePairs.forEach((pair) => pairCounts.set(pair.label, (pairCounts.get(pair.label) ?? 0) + 1));
  return request.livePairs.flatMap((pair) =>
    observeProvisionalPair({
      activeLabels,
      config: request.config,
      controlRoot: request.controlRoot,
      driver: request.driver,
      pair,
      pairCount: pairCounts.get(pair.label) ?? 0
    })
  );
}
