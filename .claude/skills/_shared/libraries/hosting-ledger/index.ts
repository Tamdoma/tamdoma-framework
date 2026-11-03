// Team hosting ledger on Cloudflare D1: one shared record of which
// Cloudflare accounts serve which satellite-network sites. All D1 traffic
// goes through the REST /query endpoint via requestCf; tokens never enter
// D1, rows store env var names only. memoryHostingLedger() is the offline
// double with identical semantics on bun:sqlite.

import { Database } from 'bun:sqlite';
import type { SQLQueryBindings } from 'bun:sqlite';
import { spawnSync } from 'node:child_process';
import { requestCf, CfTransportError, type CfTransportAuth } from '../cf-transport';
import { repoRoot } from '../repo-paths';
import { parseCsv } from '../parse-csv';

export type AccountRow = {
  account_id: string;
  label: string;
  account_id_env: string;
  api_token_env: string;
  other_sites: number;
  enabled: number;
  source: string;
  observed_at: string;
};

export type AssignmentRow = {
  network_key: string;
  site_id: string;
  account_id: string;
  legacy: number;
  assigned_at: string;
  released_at: string | null;
  release_ref: string | null;
};

export type ImportCounts = {
  accounts: number;
  enabledAccounts: number;
  legacyAssignments: number;
  networks: number;
  reportedRows: number;
};

// A single account row seeded into memoryHostingLedger() before its first
// call; used by tests that inject the ledger instead of reaching D1.
export type MemorySeed = {
  account_id: string;
  label?: string;
  enabled?: number;
  other_sites?: number;
  observed_at?: string;
};

export type DisposableDb = {
  uuid: string;
  name: string;
};

export type AssignSite = { site_id: string; pinnedAccountId: string | null; pinnedLabel?: string };
// An account a sibling of this repo's networks already holds (pre-ledger
// sibling config resolution feeds it); assign refuses to hand it out again.
export type ExcludedAccount = { account_id: string; network_id: string };
export type AssignResult = { rows: AssignmentRow[]; paramCounts: number[] };

export interface HostingLedger {
  ensureSchema(): Promise<void>;
  query(sql: string, params?: readonly unknown[]): Promise<unknown[]>;
  importSheet(csvText: string): Promise<ImportCounts>;
  assign(networkKey: string, sites: readonly AssignSite[], excluded?: readonly ExcludedAccount[]): Promise<AssignResult>;
  release(networkKey: string, siteId: string, ref: string): Promise<'released' | 'noop'>;
  assignmentsFor(networkKey: string): Promise<AssignmentRow[]>;
  listAccounts(): Promise<AccountRow[]>;
}

const ENV_ACCOUNT_ID = 'TAMDOMA_LEDGER_CF_ACCOUNT_ID';
const ENV_API_TOKEN = 'TAMDOMA_LEDGER_D1_TOKEN';
const LEDGER_DB_NAME = 'tamdoma-hosting-ledger';
const CF_API_BASE = 'https://api.cloudflare.com/client/v4';

type SqlValue = string | number | null;
type D1StatementResult = { success: boolean; results?: Array<Record<string, unknown>> };
type D1DatabaseInfo = { uuid: string; name: string };

const ACCOUNT_COLUMNS = 'account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at';
const ASSIGNMENT_COLUMNS = 'network_key, site_id, account_id, legacy, assigned_at, released_at, release_ref';

const asAccounts = (rows: unknown[]): AccountRow[] => rows as AccountRow[];
const asAssignments = (rows: unknown[]): AssignmentRow[] => rows as AssignmentRow[];

// One executor abstracts the backend: /query over HTTP for D1, bun:sqlite
// in memory for tests.
type Executor = {
  query(sql: string, params: readonly SqlValue[], opts?: { retries?: number }): Promise<unknown[]>;
  batch(statements: ReadonlyArray<{ sql: string; params: readonly SqlValue[] }>): Promise<void>;
};

const nowIso = (): string => new Date().toISOString();

const ledgerAuth = (accountId?: string, apiToken?: string): { accountId: string; auth: CfTransportAuth } => {
  const acct = (accountId ?? process.env[ENV_ACCOUNT_ID] ?? '').trim();
  const token = (apiToken ?? process.env[ENV_API_TOKEN] ?? '').trim();
  if (acct === '') throw new Error(`HALT: INIT_HOSTING_LEDGER_ENV: ${ENV_ACCOUNT_ID}`);
  if (token === '') throw new Error(`HALT: INIT_HOSTING_LEDGER_ENV: ${ENV_API_TOKEN}`);
  return { accountId: acct, auth: { apiToken: token, baseUrl: CF_API_BASE } };
};

// '<owner/repo>/<network_id>' from a git origin URL, normalizing
// https://host/owner/repo[.git], ssh://user@host/owner/repo and
// git@host:owner/repo.
export const networkKeyForOrigin = (originUrl: string, networkId: string): string => {
  const trimmed = originUrl.trim().replace(/\.git\/?$/, '').replace(/\/+$/, '');
  const scpLike = trimmed.match(/^[\w.-]+@[\w.-]+:(.+)$/);
  let pathPart: string;
  if (scpLike) {
    pathPart = scpLike[1];
  } else {
    const withoutScheme = trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
    const slash = withoutScheme.indexOf('/');
    pathPart = slash >= 0 ? withoutScheme.slice(slash + 1) : withoutScheme;
  }
  const segments = pathPart.split('/').filter((segment) => segment.length > 0);
  if (segments.length < 2) {
    throw new Error(`HALT: INIT_HOSTING_ORIGIN: cannot derive owner/repo from origin '${originUrl}'`);
  }
  return `${segments[segments.length - 2]}/${segments[segments.length - 1]}/${networkId}`;
};

export const resolveConsumerOrigin = (): string => {
  const result = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: repoRoot(), encoding: 'utf8' });
  const origin = (result.stdout ?? '').trim();
  if (result.status !== 0 || origin === '') {
    throw new Error('HALT: INIT_HOSTING_ORIGIN: the repository has no origin remote');
  }
  return origin;
};

const createLedger = (exec: Executor, seed?: readonly MemorySeed[]): HostingLedger => {
  let schemaReady: Promise<void> | null = null;
  const ensure = (): Promise<void> => {
    schemaReady ??= (async () => {
      await exec.query(`CREATE TABLE IF NOT EXISTS accounts (
        account_id TEXT NOT NULL PRIMARY KEY,
        label TEXT NOT NULL UNIQUE,
        account_id_env TEXT NOT NULL,
        api_token_env TEXT NOT NULL,
        other_sites INTEGER NOT NULL CHECK (other_sites >= 0),
        enabled INTEGER NOT NULL CHECK (enabled IN (0,1)),
        source TEXT NOT NULL,
        observed_at TEXT NOT NULL
      )`, []);
      await exec.query(`CREATE TABLE IF NOT EXISTS assignments (
        network_key TEXT NOT NULL,
        site_id TEXT NOT NULL,
        account_id TEXT NOT NULL REFERENCES accounts(account_id),
        legacy INTEGER NOT NULL CHECK (legacy IN (0,1)),
        assigned_at TEXT NOT NULL,
        released_at TEXT,
        release_ref TEXT,
        PRIMARY KEY (network_key, site_id)
      )`, []);
      await exec.query(
        'CREATE UNIQUE INDEX IF NOT EXISTS assignments_fresh_unique ON assignments(network_key, account_id) WHERE legacy = 0',
        []
      );
      for (const row of seed ?? []) {
        const env = 'CF_' + row.account_id.slice(0, 8).toUpperCase();
        await exec.query(
          `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
           VALUES (?, ?, ?, ?, ?, ?, 'seed', ?)`,
          [
            row.account_id,
            row.label ?? 'acct-' + row.account_id.slice(0, 6),
            env + '_ACCOUNT_ID',
            env + '_API_TOKEN',
            row.other_sites ?? 0,
            row.enabled ?? 1,
            row.observed_at ?? '2026-01-01T00:00:00Z'
          ]
        );
      }
    })();
    return schemaReady;
  };

  const selectAssignments = async (networkKey: string): Promise<AssignmentRow[]> =>
    asAssignments(
      await exec.query(`SELECT ${ASSIGNMENT_COLUMNS} FROM assignments WHERE network_key = ? ORDER BY site_id`, [networkKey])
    );

  const importSheet = async (csvText: string): Promise<ImportCounts> => {
    await ensure();
    const parsed = parseCsv(csvText);
    const header = parsed[0];
    if (header === undefined) throw new Error('HALT: HOSTING_SHEET_EMPTY: the sheet has no header row');
    const column = (name: string): number => header.indexOf(name);
    const expected = 'account_id,account_name,website,network_label,status';
    for (const name of expected.split(',')) {
      if (column(name) < 0) throw new Error(`HALT: HOSTING_SHEET_COLUMNS: expected header '${expected}'`);
    }
    const rows = parsed.slice(1).map((fields) => ({
      accountId: (fields[column('account_id')] ?? '').trim(),
      label: (fields[column('account_name')] ?? '').trim(),
      website: (fields[column('website')] ?? '').trim(),
      networkLabel: (fields[column('network_label')] ?? '').trim(),
      status: (fields[column('status')] ?? '').trim()
    }));

    const storedAccounts = new Map(
      asAccounts(await exec.query(`SELECT ${ACCOUNT_COLUMNS} FROM accounts`, [])).map((row) => [row.account_id, row])
    );
    const networkKeys = [...new Set(rows.filter((row) => row.networkLabel !== '').map((row) => `legacy/${row.networkLabel}`))];
    const storedAssignments = networkKeys.length === 0
      ? []
      : asAssignments(
          await exec.query(
            `SELECT ${ASSIGNMENT_COLUMNS} FROM assignments WHERE network_key IN (${networkKeys.map(() => '?').join(',')})`,
            networkKeys
          )
        );

    const byAccount = new Map<string, typeof rows>();
    for (const row of rows) {
      const group = byAccount.get(row.accountId) ?? [];
      group.push(row);
      byAccount.set(row.accountId, group);
    }

    const statements: Array<{ sql: string; params: SqlValue[] }> = [];
    let enabledAccounts = 0;

    // Validate everything before any write so a conflicting row leaves the
    // ledger untouched.
    const seen = new Set<string>();
    for (const row of rows) {
      if (row.networkLabel === '') continue;
      const key = `${row.networkLabel}|${row.website}`;
      if (seen.has(key)) throw new Error(`HALT: HOSTING_IMPORT_CONFLICT: duplicate row ${row.website} in legacy/${row.networkLabel}`);
      seen.add(key);
    }

    for (const [accountId, accountRows] of byAccount) {
      const label = accountRows[0].label;
      if (accountRows.some((row) => row.label !== label)) {
        throw new Error(`HALT: HOSTING_IMPORT_CONFLICT: rows for account ${accountId} disagree on the label`);
      }
      const stored = storedAccounts.get(accountId);
      if (stored !== undefined && stored.label !== label) {
        throw new Error(
          `HALT: HOSTING_IMPORT_CONFLICT: row ${accountRows[0].website} names account ${accountId} as '${label}' but the stored label is '${stored.label}'`
        );
      }
      // Brief: enabled 1 for `active` rows and 0 otherwise; an unlabelled row
      // disables the account too. A reimport never raises a stored 0 back to 1.
      const desired = accountRows.every((row) => row.status === 'active' && row.networkLabel !== '') ? 1 : 0;
      const enabled = stored !== undefined && stored.enabled === 0 ? 0 : desired;
      if (enabled === 1) enabledAccounts += 1;
      const envPrefix = `CF_${accountId.slice(0, 8).toUpperCase()}`;
      const observedAt = nowIso();
      if (stored === undefined) {
        statements.push({
          sql: `INSERT INTO accounts (${ACCOUNT_COLUMNS}) VALUES (?, ?, ?, ?, 0, ?, 'sheet', ?)`,
          params: [accountId, label, `${envPrefix}_ACCOUNT_ID`, `${envPrefix}_API_TOKEN`, enabled, observedAt]
        });
      } else if (
        stored.account_id_env !== `${envPrefix}_ACCOUNT_ID` ||
        stored.api_token_env !== `${envPrefix}_API_TOKEN` ||
        stored.enabled !== enabled
      ) {
        statements.push({
          sql: 'UPDATE accounts SET label = ?, account_id_env = ?, api_token_env = ?, enabled = ?, observed_at = ? WHERE account_id = ?',
          params: [label, `${envPrefix}_ACCOUNT_ID`, `${envPrefix}_API_TOKEN`, enabled, observedAt, accountId]
        });
      }
    }

    const labelled = rows.filter((row) => row.networkLabel !== '');
    for (const row of labelled) {
      const key = `legacy/${row.networkLabel}`;
      const storedForSite = storedAssignments.find(
        (assignment) => assignment.network_key === key && assignment.site_id === row.website
      );
      if (storedForSite !== undefined) {
        if (storedForSite.legacy !== 1 || storedForSite.account_id !== row.accountId) {
          throw new Error(
            `HALT: HOSTING_IMPORT_CONFLICT: row ${row.website} conflicts with the stored assignment on ${key}`
          );
        }
        if (storedForSite.released_at !== null) {
          throw new Error(
            `HALT: HOSTING_IMPORT_CONFLICT: row ${row.website} was released on ${key} (ref ${storedForSite.release_ref})`
          );
        }
        continue;
      }
      if (storedAssignments.some((assignment) => assignment.network_key === key && assignment.legacy === 0)) {
        throw new Error(
          `HALT: HOSTING_IMPORT_CONFLICT: row ${row.website} targets ${key} which holds fresh assignments`
        );
      }
      statements.push({
        sql: 'INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at) VALUES (?, ?, ?, 1, ?)',
        params: [key, row.website, row.accountId, nowIso()]
      });
    }

    if (statements.length > 0) await exec.batch(statements);
    return {
      accounts: byAccount.size,
      enabledAccounts,
      legacyAssignments: labelled.length,
      networks: networkKeys.length,
      reportedRows: rows.length - labelled.length
    };
  };

  // One atomic batch, pinned statements first (a pinned insert binds the
  // resolved account id gated on enabled=1), then unpinned statements that
  // pick the least-used enabled account in SQL. Statement 0 carries the
  // whole-network guard so a second request fails NOT NULL and rolls back.
  // Both value expressions refuse accounts an unreleased same-repo row or a
  // caller-supplied excluded id holds: the repo is the '<owner>/<repo>/'
  // prefix of networkKey (substr + =, never LIKE) and excluded ids travel as
  // one json_each parameter so the bound-parameter count stays constant.
  const assign = async (
    networkKey: string,
    sites: readonly AssignSite[],
    excluded: readonly ExcludedAccount[] = []
  ): Promise<AssignResult> => {
    await ensure();
    if (sites.length === 0) return { rows: [], paramCounts: [] };
    const repoPrefix = networkKey.slice(0, networkKey.lastIndexOf('/') + 1);
    const excludedJson = JSON.stringify(excluded.map((entry) => entry.account_id));
    const ordered = [
      ...sites.filter((site) => site.pinnedAccountId !== null),
      ...sites.filter((site) => site.pinnedAccountId === null)
    ];
    const guard = 'CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE network_key = ?) THEN NULL ELSE ';
    const heldSubquery =
      'SELECT account_id FROM assignments WHERE released_at IS NULL AND substr(network_key, 1, length(?)) = ?';
    const pinnedValue =
      `(SELECT account_id FROM accounts WHERE account_id = ? AND enabled = 1` +
      ` AND ? NOT IN (SELECT value FROM json_each(?))` +
      ` AND ? NOT IN (${heldSubquery}))`;
    const candidateValue =
      `(SELECT a.account_id FROM accounts a WHERE a.enabled = 1` +
      ` AND a.account_id NOT IN (SELECT value FROM json_each(?))` +
      ` AND a.account_id NOT IN (${heldSubquery})` +
      ` ORDER BY a.other_sites + (SELECT COUNT(*) FROM assignments x WHERE x.account_id = a.account_id AND x.released_at IS NULL), a.account_id LIMIT 1)`;
    const assignedAt = nowIso();
    const statements = ordered.map((site, index) => {
      const isFirst = index === 0;
      if (site.pinnedAccountId !== null) {
        return {
          sql: `INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at) VALUES (?, ?, ${isFirst ? guard + pinnedValue + ' END' : pinnedValue}, 0, ?)`,
          params: isFirst
            ? [networkKey, site.site_id, networkKey, site.pinnedAccountId, site.pinnedAccountId, excludedJson, site.pinnedAccountId, repoPrefix, repoPrefix, assignedAt]
            : [networkKey, site.site_id, site.pinnedAccountId, site.pinnedAccountId, excludedJson, site.pinnedAccountId, repoPrefix, repoPrefix, assignedAt]
        };
      }
      return {
        sql: `INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at) VALUES (?, ?, ${isFirst ? guard + candidateValue + ' END' : candidateValue}, 0, ?)`,
        params: isFirst
          ? [networkKey, site.site_id, networkKey, excludedJson, repoPrefix, repoPrefix, assignedAt]
          : [networkKey, site.site_id, excludedJson, repoPrefix, repoPrefix, assignedAt]
      };
    });
    const paramCounts = statements.map((statement) => statement.params.length);
    try {
      await exec.batch(statements);
    } catch (error) {
      // Adopt-on-conflict: the stored rows are ours only when the site set
      // matches, every pin resolves to the same stored account and nothing
      // is released.
      const stored = await selectAssignments(networkKey);
      const requested = new Set(sites.map((site) => site.site_id));
      const adoptable =
        stored.length === sites.length &&
        stored.every((row) => requested.has(row.site_id)) &&
        sites.every(
          (site) =>
            site.pinnedAccountId === null ||
            stored.find((row) => row.site_id === site.site_id)?.account_id === site.pinnedAccountId
        ) &&
        stored.every((row) => row.released_at === null);
      if (adoptable) return { rows: stored, paramCounts };
      const reason = error instanceof Error ? error.message : String(error);
      if (stored.length === 0) {
        // A sibling holds an enabled account this network could otherwise
        // use when either an unreleased same-repo row or an excluded entry
        // lands on an enabled account. That is a client collision; every
        // other failure stays pool exhaustion.
        const siblingRows = asAssignments(
          await exec.query(
            `SELECT ${ASSIGNMENT_COLUMNS} FROM assignments WHERE released_at IS NULL AND substr(network_key, 1, length(?)) = ?`,
            [repoPrefix, repoPrefix]
          )
        );
        const enabledIds = new Set(
          asAccounts(await exec.query('SELECT account_id, enabled FROM accounts WHERE enabled = 1', [])).map(
            (account) => account.account_id
          )
        );
        const heldBy = new Map<string, Set<string>>();
        const hold = (networkId: string, accountId: string): void => {
          if (!enabledIds.has(accountId)) return;
          const set = heldBy.get(networkId) ?? new Set<string>();
          set.add(accountId);
          heldBy.set(networkId, set);
        };
        for (const row of siblingRows) hold(row.network_key.slice(repoPrefix.length), row.account_id);
        for (const entry of excluded) hold(entry.network_id, entry.account_id);
        if (heldBy.size > 0) {
          const parts = [...heldBy.entries()].map(
            ([networkId, ids]) => `${networkId} holds ${[...ids].sort().join(', ')}`
          );
          const pinned = sites
            .filter((site) => site.pinnedAccountId !== null && enabledIds.has(site.pinnedAccountId))
            .map((site) => `${site.site_id} (${site.pinnedLabel ?? site.pinnedAccountId})`);
          const pinText = pinned.length > 0 ? ` pinned: ${pinned.join(', ')}` : '';
          throw new Error(
            `HALT: INIT_HOSTING_CLIENT_COLLISION: ${networkKey} requested ${sites.length} sites; ${parts.join('; ')}${pinText}`
          );
        }
        throw new Error(`HALT: INIT_HOSTING_POOL_EXHAUSTED: ${networkKey} requested ${sites.length} sites (${reason})`);
      }
      throw new Error(`HALT: INIT_HOSTING_ASSIGN_CONFLICT: ${networkKey} stored rows do not match the request (${reason})`);
    }
    const rows = await selectAssignments(networkKey);
    if (rows.length !== sites.length || !sites.every((site) => rows.some((row) => row.site_id === site.site_id))) {
      throw new Error(`HALT: INIT_HOSTING_ASSIGN_VERIFY: ${networkKey} committed rows do not match the request`);
    }
    return { rows, paramCounts };
  };

  const release = async (networkKey: string, siteId: string, ref: string): Promise<'released' | 'noop'> => {
    await ensure();
    const rowFor = async (): Promise<AssignmentRow | undefined> =>
      (await selectAssignments(networkKey)).find((row) => row.site_id === siteId);
    const unknown = (): Error =>
      new Error(`HALT: INIT_HOSTING_RELEASE_UNKNOWN: no assignment row for ${networkKey}/${siteId}`);
    const refConflict = (row: AssignmentRow): Error =>
      new Error(
        `HALT: INIT_HOSTING_RELEASE_REF: ${networkKey}/${siteId} is released with ref '${row.release_ref}', not '${ref}'`
      );
    const reconcile = async (cause: string): Promise<'released' | 'noop'> => {
      const row = await rowFor();
      if (row === undefined) throw unknown();
      if (row.released_at === null) {
        throw new Error(`HALT: INIT_HOSTING_RELEASE: release of ${networkKey}/${siteId} did not commit (${cause})`);
      }
      if (row.release_ref !== ref) throw refConflict(row);
      return 'noop';
    };
    const before = await rowFor();
    if (before !== undefined && before.released_at !== null && before.release_ref !== ref) {
      throw refConflict(before);
    }
    try {
      await exec.query(
        'UPDATE assignments SET released_at = ?, release_ref = ? WHERE network_key = ? AND site_id = ? AND released_at IS NULL',
        [nowIso(), ref, networkKey, siteId],
        { retries: 0 }
      );
    } catch (error) {
      return reconcile(error instanceof Error ? error.message : String(error));
    }
    const after = await rowFor();
    if (after === undefined) throw unknown();
    if (after.released_at === null) {
      throw new Error(`HALT: INIT_HOSTING_RELEASE: release of ${networkKey}/${siteId} did not commit`);
    }
    if (after.release_ref !== ref) throw refConflict(after);
    return before !== undefined && before.released_at !== null ? 'noop' : 'released';
  };

  return {
    ensureSchema: ensure,
    query: async (sql, params = []) => {
      await ensure();
      return exec.query(sql, params as readonly SqlValue[]);
    },
    importSheet,
    assign,
    release,
    assignmentsFor: async (networkKey) => {
      await ensure();
      return selectAssignments(networkKey);
    },
    listAccounts: async () => {
      await ensure();
      return asAccounts(await exec.query(`SELECT ${ACCOUNT_COLUMNS} FROM accounts ORDER BY label`, []));
    }
  };
};

const d1Executor = (credentials: () => { accountId: string; auth: CfTransportAuth }, databaseId: string): Executor => ({
  query: async (sql, params, opts) => {
    const { accountId, auth } = credentials();
    const envelope = await requestCf<D1StatementResult[]>({
      auth,
      path: `/accounts/${accountId}/d1/database/${databaseId}/query`,
      init: { method: 'POST', body: JSON.stringify({ sql, params: [...params] }) },
      operation: 'd1-query',
      dryRun: false,
      dryRunResult: [],
      retries: opts?.retries
    });
    return envelope.result[0]?.results ?? [];
  },
  batch: async (statements) => {
    const { accountId, auth } = credentials();
    await requestCf<D1StatementResult[]>({
      auth,
      path: `/accounts/${accountId}/d1/database/${databaseId}/query`,
      init: {
        method: 'POST',
        body: JSON.stringify({ batch: statements.map((statement) => ({ sql: statement.sql, params: [...statement.params] })) })
      },
      operation: 'd1-batch',
      dryRun: false,
      dryRunResult: []
    });
  }
});

export const createHostingLedger = async (opts?: {
  accountId?: string;
  apiToken?: string;
  databaseId?: string;
}): Promise<HostingLedger> => {
  let credentials: { accountId: string; auth: CfTransportAuth } | null = null;
  const auth = (): { accountId: string; auth: CfTransportAuth } => {
    credentials ??= ledgerAuth(opts?.accountId, opts?.apiToken);
    return credentials;
  };
  let databaseId = opts?.databaseId;
  if (databaseId === undefined) {
    const { accountId, auth: transport } = auth();
    const envelope = await requestCf<D1DatabaseInfo[]>({
      auth: transport,
      path: `/accounts/${accountId}/d1/database?name=${encodeURIComponent(LEDGER_DB_NAME)}`,
      init: { method: 'GET' },
      operation: 'd1-list-databases',
      dryRun: false,
      dryRunResult: []
    });
    const match = envelope.result.find((database) => database.name === LEDGER_DB_NAME);
    if (match === undefined) {
      throw new Error(`HALT: INIT_HOSTING_LEDGER_DB: database '${LEDGER_DB_NAME}' not found`);
    }
    databaseId = match.uuid;
  }
  return createLedger(d1Executor(auth, databaseId));
};

export const memoryHostingLedger = (seed?: readonly MemorySeed[]): HostingLedger => {
  const db = new Database(':memory:', { strict: true });
  return createLedger({
    query: async (sql, params) => db.query(sql).all(...(params as SQLQueryBindings[])) as unknown[],
    batch: async (statements) => {
      const run = db.transaction(() => {
        for (const statement of statements) {
          db.query(statement.sql).run(...(statement.params as SQLQueryBindings[]));
        }
      });
      run();
    }
  }, seed);
};

export const createDisposableLedgerDb = async (): Promise<DisposableDb> => {
  const { accountId, auth } = ledgerAuth();
  const name = `probe-${nowIso().slice(0, 10).replaceAll('-', '')}-ledger-${Math.floor(Math.random() * 0xffff).toString(16)}`;
  const envelope = await requestCf<D1DatabaseInfo>({
    auth,
    path: `/accounts/${accountId}/d1/database`,
    init: { method: 'POST', body: JSON.stringify({ name }) },
    operation: 'd1-create-database',
    dryRun: false,
    dryRunResult: { uuid: '', name }
  });
  return { uuid: envelope.result.uuid, name: envelope.result.name ?? name };
};

export const dropLedgerDb = async (uuid: string): Promise<void> => {
  const { accountId, auth } = ledgerAuth();
  await requestCf<null>({
    auth,
    path: `/accounts/${accountId}/d1/database/${uuid}`,
    init: { method: 'DELETE' },
    operation: 'd1-delete-database',
    dryRun: false,
    dryRunResult: null
  });
};

export const getLedgerDb = async (uuid: string): Promise<DisposableDb | null> => {
  const { accountId, auth } = ledgerAuth();
  try {
    const envelope = await requestCf<D1DatabaseInfo>({
      auth,
      path: `/accounts/${accountId}/d1/database/${uuid}`,
      init: { method: 'GET' },
      operation: 'd1-get-database',
      dryRun: false,
      dryRunResult: { uuid: '', name: '' }
    });
    return { uuid: envelope.result.uuid, name: envelope.result.name };
  } catch (error) {
    if (error instanceof CfTransportError && error.status === 404) {
      try {
        const body = JSON.parse(error.body) as { errors?: Array<{ code?: number }> };
        if ((body.errors ?? []).some((entry) => entry.code === 7404)) return null;
      } catch {
        // Body was not parseable; the error below carries it.
      }
    }
    throw error;
  }
};
