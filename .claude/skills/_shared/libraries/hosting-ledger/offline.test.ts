// Offline tests for the hosting-ledger library over the in-memory
// bun:sqlite double. Proves schema idempotence, import semantics, release
// semantics and the in-memory double itself without any Cloudflare request.

import { describe, expect, test } from 'bun:test';
import { memoryHostingLedger, networkKeyForOrigin } from './index';

const idOf = (n: number): string => n.toString(16).padStart(32, '0').slice(0, 32);

const CSV = [
  'account_id,account_name,website,network_label,status',
  `${idOf(1)},one,a.example,alpha,active`,
  `${idOf(2)},two,b.example,beta,active`,
  `${idOf(3)},three,c.example,,active`
].join('\n') + '\n';

describe('memory ledger', () => {
  test('ensureSchema is idempotent and enforces the partial index', async () => {
    const ledger = memoryHostingLedger();
    await ledger.ensureSchema();
    await ledger.ensureSchema();
    await ledger.importSheet(CSV);
    const accounts = await ledger.listAccounts();
    expect(accounts.length).toBe(3);
    expect(accounts.find((a) => a.account_id === idOf(3))?.enabled).toBe(0);
  });

  test('import counts and reimport invariance', async () => {
    const ledger = memoryHostingLedger();
    const first = await ledger.importSheet(CSV);
    expect(first).toEqual({ accounts: 3, enabledAccounts: 2, legacyAssignments: 2, networks: 2, reportedRows: 1 });
    const second = await ledger.importSheet(CSV);
    expect(second).toEqual(first);
    const alpha = await ledger.assignmentsFor('legacy/alpha');
    expect(alpha.length).toBe(1);
    expect(alpha[0].legacy).toBe(1);
  });

  test('identical sheet reimport preserves stored account and assignment rows', async () => {
    const ledger = memoryHostingLedger();
    await ledger.importSheet(CSV);
    const accounts = await ledger.listAccounts();
    const assignments = await ledger.query('SELECT * FROM assignments ORDER BY network_key, site_id');
    await Bun.sleep(10);
    await ledger.importSheet(CSV);
    expect(await ledger.listAccounts()).toEqual(accounts);
    expect(await ledger.query('SELECT * FROM assignments ORDER BY network_key, site_id')).toEqual(assignments);
  });

  test('an inactive status keeps the account disabled for assign', async () => {
    const ledger = memoryHostingLedger();
    const inactive = CSV.replace(',two,b.example,beta,active', ',two,b.example,beta,inactive');
    const counts = await ledger.importSheet(inactive);
    expect(counts.enabledAccounts).toBe(1);
    await expect(ledger.assign('o/r/net', [
      { site_id: 's1', pinnedAccountId: null },
      { site_id: 's2', pinnedAccountId: null }
    ])).rejects.toThrow();
  });

  test('a conflicting row halts naming the row', async () => {
    const ledger = memoryHostingLedger();
    await ledger.importSheet(CSV);
    const changed = CSV.replace('one,a.example', 'one-renamed,a.example');
    await expect(ledger.importSheet(changed)).rejects.toThrow(/a\.example|one-renamed/);
  });

  test('release semantics: mark, same-ref noop, different-ref halt, unknown halt', async () => {
    const ledger = memoryHostingLedger();
    await ledger.importSheet(CSV);
    const result = await ledger.assign('o/r/net', [
      { site_id: 's1', pinnedAccountId: null },
      { site_id: 's2', pinnedAccountId: null }
    ]);
    const site = result.rows[0].site_id;
    await ledger.release('o/r/net', site, 'ref:a');
    expect(await ledger.release('o/r/net', site, 'ref:a')).toBe('noop');
    await expect(ledger.release('o/r/net', site, 'ref:b')).rejects.toThrow();
    await expect(ledger.release('o/r/net', 'ghost', 'ref:c')).rejects.toThrow();
  });

  test('a released row frees its account for the next assign', async () => {
    const ledger = memoryHostingLedger();
    await ledger.importSheet(CSV);
    const first = await ledger.assign('o/r/net', [{ site_id: 's1', pinnedAccountId: null }]);
    const account = first.rows[0].account_id;
    await ledger.release('o/r/net', first.rows[0].site_id, 'ref:free');
    const second = await ledger.assign('o/r/net2', [{ site_id: 't1', pinnedAccountId: null }]);
    expect(second.rows[0].account_id).toBe(account);
  });
});

describe('networkKeyForOrigin', () => {
  test('normalizes https and ssh origins to owner/repo', () => {
    expect(networkKeyForOrigin('https://github.com/team/consumer.git', 'net-2026-q2')).toBe('team/consumer/net-2026-q2');
    expect(networkKeyForOrigin('git@github.com:team/consumer.git', 'net-2026-q2')).toBe('team/consumer/net-2026-q2');
    expect(networkKeyForOrigin('https://github.com/team/consumer', 'net-2026-q2')).toBe('team/consumer/net-2026-q2');
  });
});
