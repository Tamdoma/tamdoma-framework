#!/usr/bin/env bun

// D11: prints the engine-derived binding and recency context the producer cites
// before it writes drip-proposal.json. Classification, recency and domain rules
// live in proposal-inputs.ts, shared with the engine, so the producer never
// re-derives them.

import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { networkArtifactRoot, networkConfigPath, networkLedgerPath } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import {
  DripCadenceError,
  assert,
  bannedOutboundDomains,
  classifySite,
  configHashOf,
  dilutorCapContext,
  ledgerSiblingDomains,
  readCitations,
  recencyForSite,
  runTimestamp,
  withinWindow
} from "./proposal-inputs";
import type { Ledger, NetworkConfig, SiteRecency } from "./proposal-inputs";

const parseNetworkId = (argv: readonly string[]): string => {
  const index = argv.indexOf("--network-id");
  if (index < 0) throw new DripCadenceError("MISSING_INPUT", "--network-id is required");
  const networkId = argv[index + 1];
  if (networkId === undefined) throw new DripCadenceError("MISSING_INPUT", "--network-id value is required");
  return networkId;
};

const readJson = <T>(path: string, label: string): T => {
  assert(existsSync(path), "MISSING_INPUT", `${label}: ${path}`);
  return JSON.parse(readFileSync(path, "utf8")) as T;
};

const recencyKeys = (recency: SiteRecency, now: string, refreshDays: number, internalLinkDays: number, dilutorDays: number) => ({
  refresh_page_ids: [...withinWindow(recency.refresh, now, refreshDays)].sort(),
  internal_link_pairs: [...withinWindow(recency.internal_link, now, internalLinkDays)].sort(),
  dilutor_replace_urls: [...withinWindow(recency.dilutor_refresh, now, dilutorDays)].sort()
});

const main = async (): Promise<void> => {
  const networkId = parseNetworkId(process.argv.slice(2));
  const now = runTimestamp();
  const config = readJson<NetworkConfig>(networkConfigPath(networkId), "network config");
  assert(config.network_id === networkId, "NETWORK_ID_MISMATCH", `config network_id ${config.network_id} != --network-id ${networkId}`);
  const ledger = readJson<Ledger>(networkLedgerPath(networkId), "ledger");
  assert(ledger.network_id === networkId, "NETWORK_ID_MISMATCH", `ledger network_id ${ledger.network_id} != --network-id ${networkId}`);
  const cadence = config.drip_cadence;
  // Same rule the engine validates with: carried URLs, non-keeper over-cap
  // targets and remaining admissions per URL.
  const dilutors = await dilutorCapContext(networkId, ledger);
  const context = {
    network_id: networkId,
    generated_at: now,
    config_hash: configHashOf(config),
    ledger_updated_at: ledger.updated_at,
    dilutor_count_range: config.dilutor_count_range,
    drip_cadence: cadence,
    banned_domains: bannedOutboundDomains(cadence),
    sibling_domains: ledgerSiblingDomains(ledger),
    citations: readCitations(resolve(networkArtifactRoot(networkId), "00-network", "citations.json")),
    dilutor_url_remaining_admissions: Object.fromEntries([...dilutors.remainingAdmissions].sort(([left], [right]) => left.localeCompare(right))),
    sites: ledger.sites.map((site) => ({
      site_id: site.site_id,
      site_type: site.site_type,
      current_state: site.current_state,
      drip_state: site.drip_state,
      classification: classifySite(site),
      dilutor_urls: [...(dilutors.carriedBySite.get(site.site_id) ?? [])],
      over_cap_dilutor_targets: dilutors.overCapTargetsBySite.get(site.site_id) ?? [],
      recency: recencyKeys(
        recencyForSite(ledger, site.site_id),
        now,
        cadence.refresh_cap_per_page_days,
        cadence.internal_link_recency_window_days,
        cadence.dilutor_refresh_quarter_days
      )
    }))
  };
  console.log(JSON.stringify(context, null, 2));
};

await main();
