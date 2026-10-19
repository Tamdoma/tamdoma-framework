// Spawned-worker preload for delete-worker hosting tests. Substitutes an
// in-memory D1 executor for every Cloudflare /d1/.../query call and a
// scripted response for the Workers DELETE call, so run-delete-worker.ts
// exercises its real release logic with zero real requests. Environment:
//   LEDGER_ASSIGNMENTS  JSON array of {network_key,site_id,account_id}
//   LEDGER_STATE        path to a JSON file the preload reads its assignment
//                       rows from (instead of LEDGER_ASSIGNMENTS) and rewrites
//                       after every mutating /query, so a rerun sees the last
//                       process's committed rows
//   LEDGER_CALLS        path to a JSONL file every /query SQL is appended to,
//                       so tests can assert a release UPDATE was attempted
//   CF_DELETE_STATUS    DELETE response status (default 200)
//   CF_DELETE_ERRORS    JSON array of {code,message} for the DELETE payload
//   NEXT_QUERY_500      when "1", the next /query responds 500 *after* the
//                       in-memory executor already committed it
//   CRASH_BEFORE_LOG    when "1", the process exits just before the delete
//                       log write

import { mock } from 'bun:test';
import * as fsp from 'node:fs/promises';
import { memoryHostingLedger, type HostingLedger } from '../../_shared/libraries/hosting-ledger/index';

interface SeedAssignment {
  network_key: string;
  site_id: string;
  account_id: string;
  released_at?: string | null;
  release_ref?: string | null;
}

import { existsSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';

const statePath = process.env.LEDGER_STATE;
const callsPath = process.env.LEDGER_CALLS;

const ledger: HostingLedger = memoryHostingLedger();
await ledger.ensureSchema();
const assignments = statePath !== undefined && existsSync(statePath)
  ? JSON.parse(readFileSync(statePath, 'utf8')) as SeedAssignment[]
  : JSON.parse(process.env.LEDGER_ASSIGNMENTS ?? '[]') as SeedAssignment[];
for (const row of assignments) {
  await ledger.query(
    `INSERT OR IGNORE INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
     VALUES (?, ?, 'CF_A_ACCOUNT_ID', 'CF_A_API_TOKEN', 0, 1, 'seed', '2026-01-01T00:00:00Z')`,
    [row.account_id, 'acct-' + row.account_id.slice(0, 6)]
  );
  await ledger.query(
    `INSERT INTO assignments (network_key, site_id, account_id, legacy, assigned_at, released_at, release_ref)
     VALUES (?, ?, ?, 0, '2026-01-01T00:00:00Z', ?, ?)`,
    [row.network_key, row.site_id, row.account_id, row.released_at ?? null, row.release_ref ?? null]
  );
}

const originalFetch = globalThis.fetch;
const crashBeforeLog = process.env.CRASH_BEFORE_LOG === '1';
const nextQuery500 = { remaining: process.env.NEXT_QUERY_500 === '1' ? 1 : 0 };
const deleteFailures = { remaining: Number(process.env.CF_DELETE_TRANSIENT_FAILURES ?? 0) };

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (url.includes('/d1/database?') || url.includes('/d1/database?name=')) {
    return Response.json({ success: true, result: [{ name: 'tamdoma-hosting-ledger', uuid: 'preload-ledger-db' }] });
  }
  if (url.includes('/d1/database/') && url.endsWith('/query')) {
    const body = JSON.parse(String(init?.body ?? '{}')) as { sql?: string; params?: unknown[] };
    if (typeof body.sql !== 'string') return Response.json({ success: false, errors: [{ code: 7500, message: 'bad query body' }] }, { status: 400 });
    const rows = await ledger.query(body.sql, (body.params ?? []) as never[]);
    if (callsPath !== undefined) appendFileSync(callsPath, JSON.stringify({ sql: body.sql }) + '\n');
    if (statePath !== undefined && !body.sql.trimStart().toUpperCase().startsWith('SELECT')) {
      const stored = await ledger.query(
        'SELECT network_key, site_id, account_id, released_at, release_ref FROM assignments', []
      );
      writeFileSync(statePath, JSON.stringify(stored));
    }
    if (nextQuery500.remaining > 0 && body.sql.includes('UPDATE')) {
      nextQuery500.remaining -= 1;
      return new Response('simulated post-commit 500', { status: 500 });
    }
    return Response.json({ success: true, result: [{ results: rows, success: true, meta: {} }] });
  }
  if (url.includes('/workers/scripts/')) {
    const status = deleteFailures.remaining > 0 ? 500 : Number(process.env.CF_DELETE_STATUS ?? 200);
    deleteFailures.remaining -= 1;
    const errors = JSON.parse(process.env.CF_DELETE_ERRORS ?? '[]') as Array<{ code: number; message: string }>;
    return Response.json({ success: status < 400, errors }, { status, headers: { 'Retry-After': '0' } });
  }
  return originalFetch(input, init);
}) as typeof fetch;

if (crashBeforeLog) {
  const realWrite = fsp.writeFile;
  mock.module('node:fs/promises', () => ({
    ...fsp,
    writeFile: async (path: string, data: string, options?: unknown) => {
      if (String(path).endsWith('delete-log.json')) {
        process.stderr.write('CRASH_BEFORE_LOG: exiting before delete log\n');
        process.exit(7);
      }
      return realWrite(path, data, options as never);
    }
  }));
}
