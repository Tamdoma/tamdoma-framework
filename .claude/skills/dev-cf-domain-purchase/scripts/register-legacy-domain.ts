// CLI for the legacy 0.3.0 recorded-approval registration gate. The
// orchestrator passes one handoff JSON; the script halts, emits the approval
// matrix for the operator gate, or registers the one site and reports DONE.

import { readFileSync } from 'node:fs';
import { cloudflareTransport } from '../../_shared/libraries/cf-transport';
import { resolveSecret } from '../../_shared/libraries/secret-env';
import type { CfHostingPoolEntry } from '../../dev-cf-pages-deploy/scripts/libraries/contracts';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { AvailabilityResult } from '../src/generated/domain-purchase-types';
import { DomainPurchaseHalt, writeAtomic } from '../libraries/domain-purchase-core';
import { assignedHostingAccounts, checkAvailabilityRequest } from '../libraries/purchase-approval';
import { buildLegacyApprovalMatrix, runLegacyRegistration, writeLegacyPurchaseApproval } from '../libraries/legacy-purchase-approval';

interface RegisterLegacyInput {
  config_path: string;
  ledger_path: string;
  site_id: string;
  pending_new_site_ids?: string[];
  approval_path?: string;
  log_path: string;
  emit_matrix_path?: string;
}

async function run(input: RegisterLegacyInput): Promise<number> {
  const config = JSON.parse(readFileSync(input.config_path, 'utf8')) as SatelliteNetworkConfig;
  const ledger = JSON.parse(readFileSync(input.ledger_path, 'utf8')) as NetworkLedger;
  const fetcher = cloudflareTransport().fetch;
  const resolveToken = (account: CfHostingPoolEntry): string => resolveSecret(account.api_token_env);

  if (input.emit_matrix_path !== undefined) {
    const pending = input.pending_new_site_ids ?? [input.site_id];
    const accounts = assignedHostingAccounts(config, ledger, pending);
    const fresh = new Map<string, AvailabilityResult>();
    for (const siteId of pending) {
      const account = accounts.get(siteId);
      if (account === undefined) {
        throw new DomainPurchaseHalt('PURCHASE_ACCOUNT_UNASSIGNED', 'No Cloudflare hosting pool entry is assigned to the site.', { site_id: siteId });
      }
      const site = ledger.sites.find((entry) => entry.site_id === siteId);
      if (site === undefined || site.domain === null) {
        throw new DomainPurchaseHalt('PURCHASE_APPROVAL_STALE', 'Legacy approval matrix names a site with no planned domain in the ledger.', { site_id: siteId });
      }
      const checked = await checkAvailabilityRequest(fetcher, resolveToken(account), account, site.domain.name);
      if (!checked.ok) throw checked.error;
      const priced = checked.value.find((entry) => entry.name === site.domain?.name);
      if (priced === undefined) {
        throw new DomainPurchaseHalt('PLANNED_DOMAIN_UNAVAILABLE', 'Registrar availability response omitted the planned domain.', { site_id: siteId, domain: site.domain.name });
      }
      fresh.set(siteId, priced);
    }
    const record = buildLegacyApprovalMatrix(config, ledger, pending, accounts, (siteId) => {
      const priced = fresh.get(siteId);
      if (priced === undefined) {
        throw new DomainPurchaseHalt('PLANNED_DOMAIN_UNAVAILABLE', 'No fresh availability for the site.', { site_id: siteId });
      }
      return priced;
    });
    await writeLegacyPurchaseApproval(input.emit_matrix_path, record);
    return 2;
  }

  const outcome = await runLegacyRegistration({
    config,
    ledger,
    siteId: input.site_id,
    ledgerPath: input.ledger_path,
    pendingNewSiteIds: input.pending_new_site_ids,
    approvalPath: input.approval_path,
    fetcher,
    resolveToken
  });
  writeAtomic(input.log_path, `DONE\n${JSON.stringify(outcome)}\n`);
  return 0;
}

async function main(): Promise<number> {
  const inputPath = process.argv[2];
  if (inputPath === undefined) throw new Error('usage: register-legacy-domain.ts <input-json-path>');
  const input = JSON.parse(readFileSync(inputPath, 'utf8')) as RegisterLegacyInput;
  try {
    return await run(input);
  } catch (error) {
    if (!(error instanceof DomainPurchaseHalt)) throw error;
    writeAtomic(input.log_path, `HALT: ${error.code}: ${error.message}\n${JSON.stringify(error.context)}\n`);
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main());
}
