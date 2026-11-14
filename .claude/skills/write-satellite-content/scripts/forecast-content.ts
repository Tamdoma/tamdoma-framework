#!/usr/bin/env bun
// forecast-content.ts <network_id> [--plan-root <dir>]
//
// Read-only redo of the prepare-briefs content run: shares planRun with
// main's apply path, then answers per site which units the real run would
// emit and which files it would delete. Writes nothing — no briefs, no
// request record, no prunes, no ledger mutation. Exit 0 always prints the
// forecast JSON; usage errors exit 2; thrown errors exit 1.
import { join, relative } from 'node:path';
import { planRun, pruneTargets } from './prepare-briefs';
import { unfinishedUnits } from '../../_shared/scripts/unit-outcomes';
import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

export interface ForecastSite {
  site_id: string;
  covered: boolean;
  emit: { unit_id: string; path: string }[] | null;
  delete: string[] | null;
}

export interface ContentForecast {
  network_id: string;
  request_id: string;
  sites: ForecastSite[];
  refusal?: { kind: 'pool-smell'; failures: string[] };
}

export async function forecastContent(networkId: string, opts?: { planRoot?: string; ledger?: NetworkLedger }): Promise<ContentForecast> {
  // The read-only forecast also answers a site content-prep has not reached.
  const plan = await planRun(networkId, { ...opts, directionOptional: true });
  // siteGeos is keyed in config.sites order (planRun inserts per config site).
  const siteIds = [...plan.siteGeos.keys()];
  if (plan.smellFailures.length > 0) {
    return {
      network_id: networkId,
      request_id: plan.requestId,
      sites: siteIds.map((siteId) => ({ site_id: siteId, covered: false, emit: null, delete: null })),
      refusal: { kind: 'pool-smell', failures: plan.smellFailures },
    };
  }
  // The projected request feeds the outcome store the brief bytes the real
  // run would write, so an inputs-drift-only unit counts as unfinished even
  // before its brief lands on disk.
  const inputBytes = new Map(plan.briefWrites.map((write) => [write.specPath, Buffer.from(write.content, 'utf8')]));
  const unfinished = unfinishedUnits(plan.artifactRoot, {
    blueprint: 'satellite-network-v2',
    output_dir: '/' + plan.relBase,
    units: plan.requestUnits,
  }, { inputBytes });
  const sites: ForecastSite[] = siteIds.map((siteId) => {
    const site: ForecastSite = { site_id: siteId, covered: plan.covered.get(siteId) === true, emit: null, delete: null };
    if (!site.covered) return site;
    site.emit = plan.requestUnits
      .filter((unit) => unit.group === siteId && unfinished.has(unit.unit_id))
      .map((unit) => ({ unit_id: unit.unit_id, path: unit.path }));
    // keepSets covers every affected site; covered implies affected.
    const keepSet = plan.keepSets.get(siteId) as ReadonlySet<string>;
    site.delete = pruneTargets(join(plan.artifactRoot, siteId), keepSet)
      .map((target) => relative(plan.artifactRoot, target).split('\\').join('/'))
      .sort();
    return site;
  });
  return { network_id: networkId, request_id: plan.requestId, sites };
}

export async function main(args: string[]): Promise<number> {
  const networkId = args[0];
  const valid = networkId !== undefined && networkId !== ''
    && (args.length === 1 || (args.length === 3 && args[1] === '--plan-root' && args[2] !== ''));
  if (!valid) {
    process.stderr.write('usage: forecast-content.ts <network_id> [--plan-root <dir>]\n');
    return 2;
  }
  const forecast = await forecastContent(networkId, { planRoot: args[2] });
  process.stdout.write(JSON.stringify(forecast, null, 2) + '\n');
  return 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n');
      process.exitCode = 1;
    });
}
