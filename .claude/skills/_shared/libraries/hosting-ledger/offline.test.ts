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

// same-client-accounts: accounts held by unreleased rows of one same-repo
// network (<owner>/<repo>/<net>) block every other network of that repo, and
// caller-supplied excluded ids do the same. Foreign-repo rows and rows under
// repo ids that share only a prefix never block.

describe('same-client exclusion', () => {
  const a = (n: number): string => 'a' + n.toString(16).padStart(31, '0');
  const x = (n: number): string => 'x' + n.toString(16).padStart(31, '0');

  const seed = async (ledger: ReturnType<typeof memoryHostingLedger>, ids: string[], disabled?: string[]): Promise<void> => {
    const off = new Set(disabled ?? []);
    for (const id of ids) {
      const env = 'CF_' + id.slice(0, 8).toUpperCase();
      await ledger.query(
        `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
         VALUES (?, ?, ?, ?, 0, ?, 'seed', '2026-01-01T00:00:00Z')`,
        [id, 'acct-' + id.charAt(0) + id.slice(-2), env + '_ACCOUNT_ID', env + '_API_TOKEN', off.has(id) ? 0 : 1]
      );
    }
  };

  const insertRow = async (
    ledger: ReturnType<typeof memoryHostingLedger>,
    networkKey: string,
    siteId: string,
    accountId: string,
    released?: string
  ): Promise<void> => {
    if (released !== undefined) {
      await ledger.query(
        'INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at, released_at, release_ref) VALUES (?, ?, ?, 0, ?, ?, ?)',
        [networkKey, siteId, accountId, '2026-01-01T00:00:00Z', '2026-01-02T00:00:00Z', released]
      );
    } else {
      await ledger.query(
        'INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at) VALUES (?, ?, ?, 0, ?)',
        [networkKey, siteId, accountId, '2026-01-01T00:00:00Z']
      );
    }
  };

  test('a same-repo network blocks its unreleased accounts; foreign repos and prefix-sharing repo ids never block (c1, c5)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2), a(3), a(4), a(5), x(1)]);
    // net-b's spare accounts carry other_sites=5 so net-a's held accounts are
    // strictly least-used (usage 1) and the released hold on a(3) is cheapest:
    // a same-network-only exclusion takes a(3) plus one held account and this
    // case turns red. net-a sits on the two least-used accounts; net-rel's
    // row is released and must not count. x_repo/... and q/other/... are
    // foreign repos holding the remaining accounts; neither may block o/r.
    // o/r_xy shares only a string prefix with o/r — a prefix rule missing the
    // trailing '/' would wrongly read its hold on a(5) as same-repo.
    await ledger.query('UPDATE accounts SET other_sites = 5 WHERE account_id IN (?, ?, ?)', [a(4), a(5), x(1)]);
    await insertRow(ledger, 'o/r/net-a', 's-1', a(1));
    await insertRow(ledger, 'o/r/net-a', 's-2', a(2));
    await insertRow(ledger, 'o/r/net-rel', 's-1', a(3), 'ref:archive');
    await insertRow(ledger, 'x_repo/net-hold', 's-1', x(1));
    await insertRow(ledger, 'q/other/net', 's-1', a(4));
    await insertRow(ledger, 'o/r_xy/net-hold', 's-1', x(1));

    const assigned = await ledger.assign('o/r/net-b', [
      { site_id: 't-1', pinnedAccountId: null },
      { site_id: 't-2', pinnedAccountId: null }
    ]);
    const held = new Set([a(1), a(2)]);
    expect(assigned.rows.length).toBe(2);
    for (const row of assigned.rows) {
      expect(held.has(row.account_id), 'net-b must not reuse an account net-a holds: ' + row.account_id).toBe(false);
      expect(row.account_id === x(1), 'a foreign repo row must not hold its account: ' + row.account_id).toBe(false);
    }
    expect(new Set(assigned.rows.map((row) => row.account_id)).size).toBe(2);
    expect(assigned.rows.some((row) => row.account_id === a(3)), 'a released same-repo row must free its account').toBe(true);

    // A foreign-repo hold never blocks: x(1) sits under o/r_xy/net-hold and
    // x_repo/net-hold, yet a same-repo pin can still claim it. A prefix
    // missing its trailing '/' would wrongly read o/r_xy as same-repo.
    const foreignPin = await ledger.assign('o/r/net-c', [
      { site_id: 'p-1', pinnedAccountId: x(1), pinnedLabel: 'acct-x1' }
    ]);
    expect(foreignPin.rows[0].account_id, 'a foreign-repo account must stay assignable').toBe(x(1));

    // o/r_x is a different repo: o/r rows are foreign to it, so it may claim
    // an account o/r holds (assignment is repo-scoped, not global).
    const siblingRepo = await ledger.assign('o/r_x/net-a', [
      { site_id: 'u-1', pinnedAccountId: null }
    ]);
    expect(held.has(siblingRepo.rows[0].account_id), 'o/r_x ignores o/r holds and may claim the same account').toBe(true);
    const afterX = await ledger.assign('o/r_xy/net-a', [{ site_id: 'u-1', pinnedAccountId: null }]);
    expect(afterX.rows.length).toBe(1);
  });

  test('the excluded list blocks accounts by json_each without holding rows (c2 path)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2), a(3), a(4)]);
    const assigned = await ledger.assign('o/r/net-b', [
      { site_id: 't-1', pinnedAccountId: null },
      { site_id: 't-2', pinnedAccountId: null }
    ], [{ account_id: a(1), network_id: 'net-sibling' }, { account_id: a(2), network_id: 'net-sibling' }]);
    expect(assigned.rows.length).toBe(2);
    for (const row of assigned.rows) {
      expect(row.account_id === a(3) || row.account_id === a(4), 'excluded ids must be skipped: ' + row.account_id).toBe(true);
    }
  });

  test('no free accounts under a sibling hold halts INIT_HOSTING_CLIENT_COLLISION naming network and held accounts (c3)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2)]);
    await insertRow(ledger, 'o/r/net-a', 's-1', a(1));
    await insertRow(ledger, 'o/r/net-a', 's-2', a(2));
    const call = ledger.assign('o/r/net-b', [
      { site_id: 't-1', pinnedAccountId: null },
      { site_id: 't-2', pinnedAccountId: null }
    ]);
    await expect(call).rejects.toThrow(/INIT_HOSTING_CLIENT_COLLISION/);
    try {
      await ledger.assign('o/r/net-b', [{ site_id: 't-1', pinnedAccountId: null }]);
    } catch (error) {
      const message = (error as Error).message;
      expect(message.includes('o/r/net-b') || message.includes('net-b'), 'halt names the new network, got: ' + message).toBe(true);
      expect(message.includes('net-a'), 'halt names the sibling network, got: ' + message).toBe(true);
      expect(message.includes(a(1)) && message.includes(a(2)), 'halt names the held accounts, got: ' + message).toBe(true);
    }
    expect(await ledger.assignmentsFor('o/r/net-b')).toEqual([]);
  });

  test('an excluded-only hold also halts INIT_HOSTING_CLIENT_COLLISION naming the sibling network id (c3)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2)]);
    try {
      await ledger.assign('o/r/net-b', [
        { site_id: 't-1', pinnedAccountId: null },
        { site_id: 't-2', pinnedAccountId: null }
      ], [{ account_id: a(1), network_id: 'net-p' }, { account_id: a(2), network_id: 'net-p' }]);
    } catch (error) {
      const message = (error as Error).message;
      expect(message.includes('INIT_HOSTING_CLIENT_COLLISION'), 'expected client collision, got: ' + message).toBe(true);
      expect(message.includes('net-p'), 'halt names the config sibling, got: ' + message).toBe(true);
      expect(message.includes(a(1)) && message.includes(a(2)), 'halt names held accounts, got: ' + message).toBe(true);
    }
    expect(await ledger.assignmentsFor('o/r/net-b')).toEqual([]);
  });

  test('a pin to an account a sibling holds halts INIT_HOSTING_CLIENT_COLLISION naming site, label and sibling (c4)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2), a(3)]);
    await insertRow(ledger, 'o/r/net-p', 's-1', a(1));
    try {
      await ledger.assign('o/r/net-b', [
        { site_id: 't-1', pinnedAccountId: a(1), pinnedLabel: 'acct-a' },
        { site_id: 't-2', pinnedAccountId: null }
      ]);
    } catch (error) {
      const message = (error as Error).message;
      expect(message.includes('INIT_HOSTING_CLIENT_COLLISION'), 'expected client collision, got: ' + message).toBe(true);
      expect(message.includes('t-1'), 'halt names the pinned site, got: ' + message).toBe(true);
      expect(message.includes('acct-a'), 'halt names the pinned label, got: ' + message).toBe(true);
      expect(message.includes('net-p'), 'halt names the sibling network, got: ' + message).toBe(true);
    }
    expect(await ledger.assignmentsFor('o/r/net-b')).toEqual([]);
  });

  test('an undersized enabled pool with no sibling hold still halts INIT_HOSTING_POOL_EXHAUSTED (c3 contrast)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1), a(2)], [a(1), a(2)]);
    // net-a rows land on disabled accounts: held but unusable, so this is
    // exhaustion of the enabled pool, not a client collision.
    await insertRow(ledger, 'o/r/net-a', 's-1', a(1));
    await expect(
      ledger.assign('o/r/net-b', [{ site_id: 't-1', pinnedAccountId: null }])
    ).rejects.toThrow(/INIT_HOSTING_POOL_EXHAUSTED/);
    expect(await ledger.assignmentsFor('o/r/net-b')).toEqual([]);
  });

  test('a released same-repo row frees its account for a same-repo network (c6)', async () => {
    const ledger = memoryHostingLedger();
    await seed(ledger, [a(1)]);
    const first = await ledger.assign('o/r/net-a', [{ site_id: 's-1', pinnedAccountId: null }]);
    await ledger.release('o/r/net-a', 's-1', 'ref:free');
    const second = await ledger.assign('o/r/net-b', [{ site_id: 't-1', pinnedAccountId: null }]);
    expect(second.rows[0].account_id).toBe(first.rows[0].account_id);
  });
});
