// Spawned-CLI preload for init tests. mock.module intercepts the real
// hosting-ledger module before init.ts imports it, so the spawned CLI runs
// against a seeded in-memory ledger with no Cloudflare request. Seeds come
// from HOSTING_LEDGER_SEED (JSON array of {account_id,label?,enabled,
// other_sites}); the consumer origin comes from the spawned repo's git
// remote or, when absent, HOSTING_LEDGER_ORIGIN.

import { mock } from 'bun:test';
import { join } from 'node:path';
import * as ledger from '../../_shared/libraries/hosting-ledger/index';
import * as realTransport from '../../_shared/libraries/cf-transport/index';
import { repliesMapFetcher, loadRepliesMap } from '../../dev-cf-domain-purchase/test/replies-stub';

interface SeedAccount {
  account_id: string;
  label?: string;
  enabled?: number;
  other_sites?: number;
  account_id_env?: string;
  api_token_env?: string;
}

const seedAccounts = (): Array<SeedAccount> => {
  const raw = process.env.HOSTING_LEDGER_SEED;
  if (raw === undefined) return [];
  return JSON.parse(raw) as Array<SeedAccount>;
};

const seed = async (): Promise<ledger.HostingLedger> => {
  const client = ledger.memoryHostingLedger();
  await client.ensureSchema();
  for (const account of seedAccounts()) {
    const env = 'CF_' + account.account_id.slice(0, 8).toUpperCase();
    await client.query(
      `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
       VALUES (?, ?, ?, ?, ?, ?, 'seed', '2026-01-01T00:00:00Z')`,
      [
        account.account_id,
        account.label ?? ('acct-' + account.account_id.slice(0, 6)),
        account.account_id_env ?? (env + '_ACCOUNT_ID'),
        account.api_token_env ?? (env + '_API_TOKEN'),
        account.other_sites ?? 0,
        account.enabled ?? 1
      ]
    );
  }
  return client;
};

const seeded = await seed();
const origin = process.env.HOSTING_LEDGER_ORIGIN;

mock.module(join(import.meta.dir, '../../_shared/libraries/hosting-ledger/index.ts'), () => ({
  ...ledger,
  createHostingLedger: async () => seeded,
  resolveConsumerOrigin: () => {
    if (origin !== undefined) return origin;
    return ledger.resolveConsumerOrigin();
  }
}));

// INIT_CHECK_FIXTURE steers the spawned CLI's early check: 'ok' swaps the
// check module for a pass (replay and existing-test spawns carry no token
// envs); 'replies:<file>' mocks the transport so the real checkEarlyDomains
// runs the real token step and parser against the replies map the file
// names (see dev-cf-domain-purchase/test/replies-stub.ts for the map shape).
const checkFixture = process.env.INIT_CHECK_FIXTURE;
if (checkFixture === 'ok') {
  mock.module(join(import.meta.dir, '../../dev-cf-domain-purchase/libraries/early-check.ts'), () => ({
    checkEarlyDomains: async () => ({ ok: true, verified: [], problems: [] }),
    earlyCheckProblemLines: () => []
  }));
} else if (checkFixture !== undefined && checkFixture.startsWith('replies:')) {
  const stub = repliesMapFetcher(loadRepliesMap(checkFixture.slice('replies:'.length)));
  const realCloudflareTransport = realTransport.cloudflareTransport;
  mock.module(join(import.meta.dir, '../../_shared/libraries/cf-transport/index.ts'), () => ({
    ...realTransport,
    cloudflareTransport: () => ({ ...realCloudflareTransport(), fetch: stub.fetcher })
  }));
}
