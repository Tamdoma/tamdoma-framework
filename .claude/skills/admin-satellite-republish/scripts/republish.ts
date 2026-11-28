import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { currentSnapshot, type SnapshotMeta } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { networkArtifactRoot, networkLedgerPath } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import {
  addOpenCycleSite,
  appendCycleIdeas,
  openUpdateCycle,
  type CycleSite,
  type UpdateCycle,
  type UpdateIdea
} from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { readNetworkLedger, updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { pageBodySha256 } from '../../write-satellite-content/scripts/content-weaver-contract';

export type RepublishOutcome =
  | { outcome: 'republished'; cycle_id: string }
  | { outcome: 'already_open'; cycle_id: string };

export interface RefreshPair { slug: string; angle: string }

const REFRESH_RATIONALE = 'Operator-requested rewrite through republish --refresh';

function halt(code: string, detail: string): never {
  throw new Error(`HALT: ${code}: ${detail}`);
}

function lastCycle(ledger: NetworkLedger): UpdateCycle | null {
  const list = (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  return list.length === 0 ? null : list[list.length - 1];
}

function assertRepublishable(ledger: NetworkLedger, networkId: string, siteId: string): void {
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (!site) halt('SATELLITE_SITE_NOT_FOUND', `[${siteId}]`);
  if (ledger._schema_version === '0.3.0') {
    halt('SATELLITE_REPUBLISH_REFUSED', `frozen ledger_version=0.3.0 network_id=${networkId} site_id=${siteId}`);
  }
  if (site.current_state !== 'live') {
    halt('SATELLITE_REPUBLISH_REFUSED', `[${site.current_state}] network_id=${networkId} site_id=${siteId}`);
  }
}

// The one placement check republishSite and the swap opener share, in
// republishSite's check order: republishable -> an open entry appends without
// needing a snapshot -> missing snapshot -> deployed baseline matches the last
// completed 09-deploy output -> a closed entry in an open cycle is busy ->
// where a new entry lands (add to the open cycle, or open/new cycle).
export function deployedEntryPlacement(
  ledger: NetworkLedger, networkId: string, siteId: string,
  snapshot: { meta: SnapshotMeta; tree_root: string } | null
):
  | { kind: 'append' }
  | { kind: 'add' }
  | { kind: 'open'; baseline: { revision: string; dist_tree_hash: string } }
  | { kind: 'new'; baseline: { revision: string; dist_tree_hash: string } } {
  assertRepublishable(ledger, networkId, siteId);
  const last = lastCycle(ledger);
  const held = last?.sites.find((entry) => entry.site_id === siteId);
  if (held?.state === 'open') return { kind: 'append' };
  if (snapshot === null) halt('REPUBLISH_BASELINE_MISSING', `network_id=${networkId} site_id=${siteId}`);
  const deployHash = ledger.phase_log
    .filter((log) => log.site_id === siteId && log.phase === '09-deploy' && log.status === 'completed')
    .at(-1)?.output_hash ?? null;
  if (deployHash === null || snapshot.meta.dist_tree_hash !== deployHash) {
    halt('REPUBLISH_BASELINE_MISMATCH', `network_id=${networkId} site_id=${siteId} snapshot_dist=${snapshot.meta.dist_tree_hash} deploy_output=${deployHash ?? 'none'}`);
  }
  const openIds = last === null ? [] : last.sites.filter((entry) => entry.state === 'open').map((entry) => entry.site_id);
  if (held !== undefined && openIds.length > 0) {
    halt('REPUBLISH_CYCLE_BUSY', `cycle=${last!.cycle_id} open_sites=${openIds.join(',')}`);
  }
  if (openIds.length > 0) return { kind: 'add' };
  const baseline = { revision: snapshot.meta.revision, dist_tree_hash: snapshot.meta.dist_tree_hash };
  return last === null ? { kind: 'open', baseline } : { kind: 'new', baseline };
}

// Validates and hashes one refresh pair against the site's woven artifacts:
// the slug needs a 04-content page file and a weave-manifest entry (a missing
// manifest counts as absent). Runs ahead of the ledger lock so the locked
// mutate callback only checks and assembles.
function refreshIdeaFor(networkId: string, siteId: string, pair: RefreshPair): UpdateIdea {
  const contentRoot = join(networkArtifactRoot(networkId), siteId, '04-content');
  const pagePath = join(contentRoot, 'pages', pair.slug + '.md');
  const manifestPath = join(contentRoot, 'weave-manifest.json');
  const manifested = existsSync(manifestPath) &&
    ((JSON.parse(readFileSync(manifestPath, 'utf8')) as { pages?: { slug: string }[] }).pages ?? []).some((page) => page.slug === pair.slug);
  if (!existsSync(pagePath) || !manifested) halt('REPUBLISH_REFRESH_SLUG_UNKNOWN', `slug=${pair.slug}`);
  return {
    kind: 'refresh',
    idea_id: 'refresh-' + pair.slug + '-' + randomUUID().slice(0, 8),
    slug: pair.slug,
    source_body_sha256: pageBodySha256(pagePath),
    angle: pair.angle,
    rationale: REFRESH_RATIONALE
  };
}

// Republish = the open-cycle redeploy lane for a live renderer site: it keeps
// the site live and adds an open entry carrying the deployed snapshot
// baseline. The entry is idea-less by default; each refresh pair appends one
// pending refresh idea to it, or to the entry already open (which the run
// then extends instead of returning write-free). Build/deploy then run the
// designed update path (affectedSites -> render -> run-network live branch)
// and close the entry.
export async function republishSite(networkId: string, siteId: string, nowIso = new Date().toISOString(), pairs: RefreshPair[] = []): Promise<RepublishOutcome> {
  for (const pair of pairs) {
    if (pair.angle.trim() === '') halt('REPUBLISH_REFRESH_ANGLE_BLANK', `slug=${pair.slug}`);
  }
  if (new Set(pairs.map((pair) => pair.slug)).size !== pairs.length) {
    halt('REPUBLISH_REFRESH_DUPLICATE', `slugs=${pairs.map((pair) => pair.slug).join(',')}`);
  }
  const refreshIdeas: UpdateIdea[] = pairs.map((pair) => refreshIdeaFor(networkId, siteId, pair));
  const ledger = await readNetworkLedger(networkId);
  // Read-only pass through the shared check with a null snapshot: refusals and
  // the 'append' early return run as before; REPUBLISH_BASELINE_MISSING is
  // raised exactly when a new entry would be needed, the signal to read the
  // snapshot (which keeps already_open ahead of the snapshot read).
  let openCycleId: string | null = null;
  try {
    deployedEntryPlacement(ledger, networkId, siteId, null);
    openCycleId = lastCycle(ledger)!.cycle_id;
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith('HALT: REPUBLISH_BASELINE_MISSING:')) throw error;
  }
  if (openCycleId !== null && refreshIdeas.length === 0) {
    return { outcome: 'already_open', cycle_id: openCycleId };
  }
  // The deployed snapshot is the baseline; unlike drip baselineFor the live
  // dist is not compared because the operator may already have rebuilt. An
  // already-open entry needs no snapshot: null stays and only the race in
  // which the entry closes before the lock turns it into a baseline halt.
  const snapshot = openCycleId === null ? await currentSnapshot(networkId, siteId) : null;
  if (openCycleId === null && snapshot === null) halt('REPUBLISH_BASELINE_MISSING', `network_id=${networkId} site_id=${siteId}`);
  const entry: CycleSite | null = snapshot === null ? null : {
    site_id: siteId,
    suggestions_sha256: sha256(stableJsonForHash({ republish: siteId, baseline_revision: snapshot.meta.revision })),
    baseline_revision: snapshot.meta.revision,
    baseline_dist_tree_hash: snapshot.meta.dist_tree_hash,
    ideas: refreshIdeas.map((idea) => ({ idea, outcome: { status: 'pending' as const }, planned_slug: null })),
    state: 'open'
  };
  let outcome: RepublishOutcome = { outcome: 'republished', cycle_id: '' };
  await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
    const placement = deployedEntryPlacement(current, networkId, siteId, snapshot);
    if (placement.kind === 'append') {
      const cycleId = lastCycle(current)!.cycle_id;
      outcome = { outcome: 'already_open', cycle_id: cycleId };
      if (refreshIdeas.length === 0) return current;
      const held = lastCycle(current)!.sites.find((site) => site.site_id === siteId)!;
      for (const idea of refreshIdeas) {
        if (idea.kind === 'refresh' && held.ideas.some((row) => row.idea.kind === 'refresh' && row.idea.slug === idea.slug && row.outcome.status === 'pending')) {
          halt('REPUBLISH_REFRESH_PENDING', `slug=${idea.slug}`);
        }
      }
      return appendCycleIdeas(current, cycleId, siteId, refreshIdeas);
    }
    let cycleId: string;
    let next: NetworkLedger;
    if (placement.kind === 'add') {
      cycleId = lastCycle(current)!.cycle_id;
      next = addOpenCycleSite(current, cycleId, entry!);
    } else {
      cycleId = `republish-${randomUUID()}`;
      next = openUpdateCycle(current, { cycle_id: cycleId, opened_at: nowIso, sites: [entry!], gate_intent: null });
    }
    outcome = { outcome: 'republished', cycle_id: cycleId };
    return {
      ...next,
      updated_at: nowIso,
      phase_log: [...next.phase_log, {
        phase: 'republish',
        site_id: siteId,
        started_at: nowIso,
        completed_at: nowIso,
        status: 'completed' as const,
        input_hash: 'republish',
        output_hash: '',
        deliverables: [],
        error: null,
        event_type: 'republish'
      }]
    };
  });
  return outcome;
}

if (require.main === module) {
  const [, , networkId, siteId, ...flags] = process.argv;
  if (!networkId) throw new Error('MISSING_INPUT: network_id');
  if (!siteId) throw new Error('MISSING_INPUT: site_id');
  let confirmed = false;
  const pairs: RefreshPair[] = [];
  for (let at = 0; at < flags.length; at += 1) {
    const token = flags[at];
    if (token === '--confirm') {
      confirmed = true;
    } else if (token === '--refresh') {
      const slug = flags[at + 1];
      if (slug === undefined || flags[at + 2] !== '--angle' || flags[at + 3] === undefined) {
        throw new Error('MISSING_INPUT: --refresh <slug> --angle <text>');
      }
      pairs.push({ slug, angle: flags[at + 3] });
      at += 3;
    } else if (token === '--angle') {
      throw new Error('MISSING_INPUT: --angle outside a --refresh pair');
    } else {
      throw new Error(`MISSING_INPUT: unexpected token ${token}`);
    }
  }
  if (!confirmed) throw new Error('MISSING_CONFIRM: --confirm');
  republishSite(networkId, siteId, undefined, pairs).then((result) => {
    const report = pairs.length === 0 ? '' : ` with ${pairs.length} refresh idea${pairs.length === 1 ? '' : 's'}`;
    process.stdout.write(result.outcome === 'already_open'
      ? `republish ${siteId}: already open in update cycle ${result.cycle_id}${report}\n`
      : `republished ${siteId} -> update cycle ${result.cycle_id}${report}\n`);
  });
}
