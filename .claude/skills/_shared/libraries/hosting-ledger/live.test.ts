// Live criterion tests for the hosting ledger against disposable D1
// databases in the ledger-only Cloudflare account. Requires
// TAMDOMA_LEDGER_CF_ACCOUNT_ID and TAMDOMA_LEDGER_D1_TOKEN (run with
// `bun --env-file=<framework>/.env test ...`). Every disposable database is
// deleted in afterAll and its absence read back (404 code 7404): criterion 9.
// At most one disposable database is alive at a time (grant bound).

import { afterAll, describe, expect, test } from 'bun:test';
import { requestCf } from '../cf-transport';
import {
  createDisposableLedgerDb,
  dropLedgerDb,
  getLedgerDb,
  createHostingLedger,
  type HostingLedger,
  type DisposableDb
} from './index';

const HAS_ENV = Boolean(process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID) && Boolean(process.env.TAMDOMA_LEDGER_D1_TOKEN);
const live = test.if(HAS_ENV);

// Fixture CSV (criterion 1): K1 two rows of one network, K2 two rows of
// another, K3 and K4 one row each, K5 on a row with an empty network_label.
const idOf = (n: number): string => n.toString(16).padStart(32, '0').slice(0, 32);
const K1 = idOf(1); const K2 = idOf(2); const K3 = idOf(3); const K4 = idOf(4); const K5 = idOf(5);
const FIXTURE_CSV = [
  'account_id,account_name,website,network_label,status',
  `${K1},acct-one,site-a.example,alpha,active`,
  `${K1},acct-one,site-b.example,alpha,active`,
  `${K2},acct-two,site-c.example,beta,active`,
  `${K2},acct-two,site-d.example,beta,active`,
  `${K3},acct-three,site-e.example,gamma,active`,
  `${K4},acct-four,site-f.example,delta,active`,
  `${K5},acct-five,site-g.example,,active`
].join('\n') + '\n';

let activeDatabase: DisposableDb | null = null;
let importedDatabase: Promise<{ db: DisposableDb; ledger: HostingLedger }> | null = null;

const closeDisposable = async (): Promise<void> => {
  if (activeDatabase === null) return;
  const db: DisposableDb = activeDatabase;
  await dropLedgerDb(db.uuid);
  expect(await getLedgerDb(db.uuid)).toBeNull();
  const listed = await requestCf<DisposableDb[]>({
    auth: { apiToken: process.env.TAMDOMA_LEDGER_D1_TOKEN!, baseUrl: 'https://api.cloudflare.com/client/v4' },
    path: `/accounts/${process.env.TAMDOMA_LEDGER_CF_ACCOUNT_ID!}/d1/database?name=${encodeURIComponent(db.name)}`,
    init: { method: 'GET' },
    operation: 'd1-test-absence-list',
    dryRun: false,
    dryRunResult: []
  });
  expect(listed.result.filter((row) => row.name === db.name)).toEqual([]);
  activeDatabase = null;
  console.log(JSON.stringify({ event: 'ledger-fixture-absent', uuid: db.uuid, name: db.name, get: '404/7404', listMatches: 0 }));
};

const openDisposable = async (): Promise<{ db: DisposableDb; ledger: HostingLedger }> => {
  await closeDisposable();
  const db = await createDisposableLedgerDb();
  activeDatabase = db;
  console.log(JSON.stringify({ event: 'ledger-fixture-created', uuid: db.uuid, name: db.name }));
  const ledger = await createHostingLedger({ databaseId: db.uuid });
  return { db, ledger };
};

const openImportedDisposable = (): Promise<{ db: DisposableDb; ledger: HostingLedger }> =>
  importedDatabase ??= openDisposable();

afterAll(closeDisposable);

const accountIds = (rows: Array<{ site_id: string; account_id: string }>): Set<string> =>
  new Set(rows.map((row) => row.account_id));
const accountFor = (rows: Array<{ site_id: string; account_id: string }>, siteId: string): string | undefined =>
  rows.find((row) => row.site_id === siteId)?.account_id;

live('import fixture CSV upserts accounts, records legacy rows, disables the empty-label account (c1)', async () => {
  const { ledger } = await openImportedDisposable();
  const counts = await ledger.importSheet(FIXTURE_CSV);
  expect(counts.accounts).toBe(5);
  expect(counts.enabledAccounts).toBe(4);
  expect(counts.legacyAssignments).toBe(6);
  expect(counts.networks).toBe(4);
  expect(counts.reportedRows).toBe(1);

  const accounts = await ledger.listAccounts();
  const byId = new Map(accounts.map((account) => [account.account_id, account]));
  expect(byId.get(K1)?.account_id_env).toBe('CF_' + K1.slice(0, 8).toUpperCase() + '_ACCOUNT_ID');
  expect(byId.get(K1)?.api_token_env).toBe('CF_' + K1.slice(0, 8).toUpperCase() + '_API_TOKEN');
  expect(byId.get(K5)?.enabled).toBe(0);
  for (const key of [K1, K2, K3, K4]) expect(byId.get(key)?.enabled).toBe(1);

  const alpha = await ledger.assignmentsFor('legacy/alpha');
  expect(alpha.length).toBe(2);
  expect(new Set(alpha.map((row) => row.site_id))).toEqual(new Set(['site-a.example', 'site-b.example']));
  expect(alpha.every((row) => row.legacy === 1 && row.account_id === K1)).toBe(true);

  const second = await ledger.importSheet(FIXTURE_CSV);
  expect(second.legacyAssignments).toBe(6);
  const alphaAgain = await ledger.assignmentsFor('legacy/alpha');
  expect(alphaAgain).toEqual(alpha);

  const changed = FIXTURE_CSV.replace('acct-one', 'acct-one-renamed');
  await expect(ledger.importSheet(changed)).rejects.toThrow(/acct-one-renamed|row/i);

  const accountsAfter = await ledger.listAccounts();
  expect(accountsAfter.find((account) => account.account_id === K5)?.enabled).toBe(0);
});

live('assign on the imported ledger: pin order, retry adopt, halts, race, exhaustion, index (c2)', async () => {
  const { ledger } = await openImportedDisposable();
  await ledger.importSheet(FIXTURE_CSV);
  const networkKey = 'fixture/repo/net-2026-q2';
  const sites = [
    { site_id: 's1', pinnedAccountId: null as string | null },
    { site_id: 's2', pinnedAccountId: null as string | null },
    { site_id: 's3', pinnedAccountId: K1 }
  ];

  const first = await ledger.assign(networkKey, sites);
  expect(accountFor(first.rows, 's3')).toBe(K1);
  expect(accountIds(first.rows)).toEqual(new Set([K1, K3, K4]));

  const retry = await ledger.assign(networkKey, sites);
  const pairOf = (rows: Array<{ site_id: string; account_id: string }>) =>
    rows.map((row) => row.site_id + '=' + row.account_id).sort();
  expect(pairOf(retry.rows)).toEqual(pairOf(first.rows));

  const changedPin = [
    { site_id: 's1', pinnedAccountId: K2 as string | null },
    { site_id: 's2', pinnedAccountId: null as string | null },
    { site_id: 's3', pinnedAccountId: K1 as string | null }
  ];
  await expect(ledger.assign(networkKey, changedPin)).rejects.toThrow();
  const differentSites = [
    { site_id: 's1', pinnedAccountId: null as string | null },
    { site_id: 's9', pinnedAccountId: null as string | null }
  ];
  await expect(ledger.assign(networkKey, differentSites)).rejects.toThrow();

  const raceKey = 'fixture/repo/net-race';
  const requestA = [{ site_id: 'a1', pinnedAccountId: null as string | null }];
  const requestB = [{ site_id: 'b1', pinnedAccountId: null as string | null }];
  const [resultA, resultB] = await Promise.allSettled([
    ledger.assign(raceKey, requestA),
    ledger.assign(raceKey, requestB)
  ]);
  const survivors = await ledger.assignmentsFor(raceKey);
  const oneNetworkRows = survivors.length === 1;
  expect(oneNetworkRows).toBe(true);
  const winner = survivors[0].site_id === 'a1' ? resultA : resultB;
  const loser = survivors[0].site_id === 'a1' ? resultB : resultA;
  expect(winner.status).toBe('fulfilled');
  expect(loser.status === 'rejected' || (loser.status === 'fulfilled' && loser.value.rows.every((row) => row.site_id === survivors[0].site_id))).toBe(true);

  const exhaustedKey = 'fixture/repo/net-exhausted';
  const fiveSites = ['e1', 'e2', 'e3', 'e4', 'e5'].map((site_id) => ({ site_id, pinnedAccountId: null as string | null }));
  await expect(ledger.assign(exhaustedKey, fiveSites)).rejects.toThrow();
  expect(await ledger.assignmentsFor(exhaustedKey)).toEqual([]);

  const disabledPin = [
    { site_id: 'p1', pinnedAccountId: K5 as string | null },
    { site_id: 'p2', pinnedAccountId: null as string | null }
  ];
  await expect(ledger.assign('fixture/repo/net-disabled-pin', disabledPin)).rejects.toThrow();
  expect(await ledger.assignmentsFor('fixture/repo/net-disabled-pin')).toEqual([]);

  const freshKey = 'fixture/repo/net-index';
  let duplicateError: unknown = null;
  try {
    await ledger.query(
      `INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at)
       VALUES (?, 'i1', ?, 0, '2026-10-19T00:00:00Z'), (?, 'i2', ?, 0, '2026-10-19T00:00:00Z')`,
      [freshKey, K3, freshKey, K3]
    );
  } catch (error) {
    duplicateError = error;
  }
  expect(duplicateError).not.toBeNull();
  expect(await ledger.assignmentsFor(freshKey)).toEqual([]);
});

live('release marks a row, frees it for assign, and enforces ref semantics (c6)', async () => {
  const { ledger } = await openImportedDisposable();
  await ledger.importSheet(FIXTURE_CSV);
  const key = 'fixture/repo/net-release';
  const sites = [
    { site_id: 'r1', pinnedAccountId: null as string | null },
    { site_id: 'r2', pinnedAccountId: null as string | null }
  ];
  const assigned = await ledger.assign(key, sites);
  const releasedSite = assigned.rows[0].site_id;
  const releasedAccount = assigned.rows[0].account_id;

  await ledger.release(key, releasedSite, 'operator-release:cancelled');
  const rows = await ledger.assignmentsFor(key);
  const releasedRow = rows.find((row) => row.site_id === releasedSite);
  expect(releasedRow?.released_at).not.toBeNull();
  expect(releasedRow?.release_ref).toBe('operator-release:cancelled');

  const reassigned = await ledger.assign('fixture/repo/net-after-release', [
    { site_id: 'n1', pinnedAccountId: null as string | null },
    { site_id: 'n2', pinnedAccountId: null as string | null }
  ]);
  expect(accountIds(reassigned.rows).has(releasedAccount)).toBe(true);

  const again = await ledger.release(key, releasedSite, 'operator-release:cancelled');
  expect(again).toBe('noop');
  await expect(ledger.release(key, releasedSite, 'operator-release:different')).rejects.toThrow();
  await expect(ledger.release(key, 'no-such-site', 'operator-release:x')).rejects.toThrow();
});

live('pin-last ordering: the pinned account wins even when it would be taken earlier (c2a)', async () => {
  const { ledger } = await openDisposable();
  const KA = idOf(10); const KB = idOf(11); const KC = idOf(12);
  const now = '2026-10-19T00:00:00Z';
  await ledger.query(
    `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
     VALUES (?, 'ka', 'CF_KA_ACCOUNT_ID', 'CF_KA_API_TOKEN', 0, 1, 'seed', ?)`,
    [KA, now]
  );
  await ledger.query(
    `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
     VALUES (?, 'kb', 'CF_KB_ACCOUNT_ID', 'CF_KB_API_TOKEN', 1, 1, 'seed', ?)`,
    [KB, now]
  );
  await ledger.query(
    `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
     VALUES (?, 'kc', 'CF_KC_ACCOUNT_ID', 'CF_KC_API_TOKEN', 2, 1, 'seed', ?)`,
    [KC, now]
  );

  const sites = [
    { site_id: 'unpinned', pinnedAccountId: null as string | null },
    { site_id: 'pinned', pinnedAccountId: KA as string | null }
  ];
  const result = await ledger.assign('fixture/repo/net-pin-last', sites);
  expect(accountFor(result.rows, 'pinned')).toBe(KA);
  expect(accountFor(result.rows, 'unpinned')).toBe(KB);
});

live('bound parameters: a 30-site batch exceeds 100 total while each statement stays under (c3)', async () => {
  const { ledger } = await openDisposable();
  const now = '2026-10-19T00:00:00Z';
  for (let n = 0; n < 30; n += 1) {
    const id = idOf(100 + n);
    await ledger.query(
      `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
       VALUES (?, 'acct-${n}', 'CF_${n}_ACCOUNT_ID', 'CF_${n}_API_TOKEN', 0, 1, 'seed', ?)`,
      [id, now]
    );
  }
  const sites = Array.from({ length: 30 }, (_, n) => ({ site_id: 's' + n, pinnedAccountId: null as string | null }));
  const result = await ledger.assign('fixture/repo/net-30', sites);
  const total = result.paramCounts.reduce((sum, count) => sum + count, 0);
  expect(total).toBeGreaterThan(100);
  expect(Math.max(...result.paramCounts)).toBeLessThanOrEqual(100);
  expect(accountIds(result.rows).size).toBe(30);
}, 30000);

