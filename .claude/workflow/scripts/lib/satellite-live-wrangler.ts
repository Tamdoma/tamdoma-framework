#!/usr/bin/env bun
/**
 * SATELLITE LIVE WRANGLER - runs one real wrangler command for the update
 * replay's live step with the account resolved by dev-cf-pages-deploy's own
 * path: the named cf_hosting_pool[] entry, readSecret over its
 * account_id_env/api_token_env names (bun loads them from the consumer's
 * gitignored .env), and the deploy wrangler runner. Secret values never
 * reach stdout: the runner registers them and output passes through redact.
 *
 * Usage: bun satellite-live-wrangler.ts <network-config.json> <hosting-label> <wrangler args...>
 */

import * as fs from 'fs';
import { resolveAccount } from '../../../skills/dev-cf-pages-deploy/scripts/libraries/env-resolver';
import { createWranglerRunner } from '../../../skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner';
import type { NetworkConfig } from '../../../skills/dev-cf-pages-deploy/scripts/libraries/contracts';
import { redact } from '../../../skills/_shared/libraries/secret-env';

async function main(): Promise<void> {
  const [configPath, label, ...wranglerArgs] = process.argv.slice(2);
  if (configPath === undefined || label === undefined || wranglerArgs.length === 0) {
    throw new Error('usage: satellite-live-wrangler.ts <network-config.json> <hosting-label> <wrangler args...>');
  }
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as NetworkConfig;
  const entry = config.infrastructure.cf_hosting_pool.find((candidate) => candidate.cf_hosting_label === label);
  if (entry === undefined) {
    throw new Error('no cf_hosting_pool entry labelled ' + label + ' in ' + configPath);
  }
  const runner = createWranglerRunner(resolveAccount(entry), false);
  const stdout = await runner.text(wranglerArgs, 'update-replay/live');
  process.stdout.write(redact(stdout));
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error('[satellite-live-wrangler] ' + redact(error instanceof Error ? error.message : String(error)));
    process.exit(1);
  });
}
