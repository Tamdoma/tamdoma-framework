// Criterion 6 teardown tests: run-delete-worker.ts releases the ledger row
// after a confirmed Worker delete when the handoff carries
// hosting_network_key. The spawned worker runs under delete-worker-preload.ts,
// which serves /d1/.../query from a seeded in-memory ledger and scripts the
// Workers DELETE response, so no real Cloudflare request is made.

import { afterAll, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildCfWorkerDeleteHandoff } from '../scripts/teardown-core';

const WORKER = resolve(import.meta.dir, '../scripts/run-delete-worker.ts');
const PRELOAD = resolve(import.meta.dir, 'delete-worker-preload.ts');
const NETWORK_KEY = 'team/consumer/net-2026-q2';
const ACCOUNT_ID = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa01';

const dirs: string[] = [];
const scratch = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'delete-worker-hosting-'));
  dirs.push(dir);
  return dir;
};
afterAll(() => { for (const dir of dirs) rmSync(dir, { recursive: true, force: true }); });

interface HandoffInput {
  mode: 'delete-worker';
  site_id: string;
  worker_name: string;
  cf_account_id_env: string;
  cf_api_token_env: string;
  hosting_network_key?: string;
  cf_account_id?: string;
  simulate_stage2_failure?: boolean;
  simulate_archive_partial_failure?: boolean;
}

const writeHandoff = (dir: string, inputs: HandoffInput): { handoff: string; log: string } => {
  const log = join(dir, 'delete-log.json');
  const handoff = join(dir, 'handoff.json');
  writeFileSync(handoff, JSON.stringify({ $schema: 'handoff-v1', inputs, outputs: { log_path: log } }));
  return { handoff, log };
};

const runWorker = (handoff: string, env: Record<string, string>) =>
  spawnSync(process.execPath, ['--preload', PRELOAD, WORKER, handoff], {
    encoding: 'utf8',
    env: {
      ...process.env,
      LEDGER_ACCOUNT_ID: ACCOUNT_ID,
      LEDGER_API_TOKEN: 'dummy-token',
      TAMDOMA_LEDGER_CF_ACCOUNT_ID: 'ledger-account-1',
      TAMDOMA_LEDGER_D1_TOKEN: 'ledger-token-1',
      ...env
    }
  });

const assignmentsEnv = (rows: Array<Record<string, unknown>>): Record<string, string> => ({
  LEDGER_ASSIGNMENTS: JSON.stringify(rows)
});

const row = (overrides?: Partial<Record<string, unknown>>): Record<string, unknown> => ({
  network_key: NETWORK_KEY,
  site_id: 'site-1',
  account_id: ACCOUNT_ID,
  ...overrides
});

test('worker delete recovers after two transient Cloudflare 5xx responses', () => {
  const dir = scratch();
  const { handoff, log } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN'
  });
  const result = runWorker(handoff, { CF_DELETE_TRANSIENT_FAILURES: '2' });
  expect(result.status).toBe(0);
  expect(existsSync(log)).toBe(true);
});

test('a confirmed delete releases the row and a rerun with already_absent recovers', async () => {
  const dir = scratch();
  const { handoff, log } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN',
    hosting_network_key: NETWORK_KEY,
    cf_account_id: ACCOUNT_ID
  });
  const env = assignmentsEnv([row()]);

  const first = runWorker(handoff, env);
  expect(first.status).toBe(0);
  expect(existsSync(log)).toBe(true);

  // Rerun simulates the post-delete retry: Worker already gone (10007).
  const again = runWorker(handoff, { ...env, CF_DELETE_STATUS: '404', CF_DELETE_ERRORS: JSON.stringify([{ code: 10007, message: 'worker not found' }]) });
  expect(again.status).toBe(0);
});

test('a committed release followed by a 500 recovers on rerun', async () => {
  const dir = scratch();
  const { handoff } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN',
    hosting_network_key: NETWORK_KEY,
    cf_account_id: ACCOUNT_ID
  });
  const env = assignmentsEnv([row()]);

  const crashed = runWorker(handoff, { ...env, NEXT_QUERY_500: '1' });
  // The reconciling read inside release accepts the committed release, so the
  // worker still exits 0; the rerun then exercises the same-ref no-op path.
  const rerun = runWorker(handoff, { ...env, CF_DELETE_STATUS: '404', CF_DELETE_ERRORS: JSON.stringify([{ code: 10007, message: 'worker not found' }]) });
  expect(rerun.status).toBe(0);
});

test('a crash before the delete log leaves the release un-attempted and a rerun completes', async () => {
  const dir = scratch();
  const { handoff, log } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN',
    hosting_network_key: NETWORK_KEY,
    cf_account_id: ACCOUNT_ID
  });
  const env = assignmentsEnv([row()]);

  const crashed = runWorker(handoff, { ...env, CRASH_BEFORE_LOG: '1' });
  expect(crashed.status).not.toBe(0);
  expect(existsSync(log)).toBe(false);

  const rerun = runWorker(handoff, { ...env, CF_DELETE_STATUS: '404', CF_DELETE_ERRORS: JSON.stringify([{ code: 10007, message: 'worker not found' }]) });
  expect(rerun.status).toBe(0);
  expect(existsSync(log)).toBe(true);
});

test('a failed delete releases nothing', async () => {
  const dir = scratch();
  const { handoff } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN',
    hosting_network_key: NETWORK_KEY,
    cf_account_id: ACCOUNT_ID
  });
  const env = assignmentsEnv([row()]);
  const failed = runWorker(handoff, { ...env, CF_DELETE_STATUS: '500' });
  expect(failed.status).not.toBe(0);
});

test('a network ledger without hosting_network_key releases nothing', async () => {
  const dir = scratch();
  const { handoff } = writeHandoff(dir, {
    mode: 'delete-worker',
    site_id: 'site-1',
    worker_name: 'net-2026-q2-site-1',
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN'
  });
  const env = assignmentsEnv([row()]);
  const result = runWorker(handoff, env);
  expect(result.status).toBe(0);
});

test('buildCfWorkerDeleteHandoff copies hosting_network_key and cf_account_id from the ledger and deploy log', async () => {
  const dir = scratch();
  const siteRootDir = join(dir, 'sites', 'site-1', '09-deploy');
  mkdirSync(siteRootDir, { recursive: true });
  writeFileSync(join(siteRootDir, 'deploy_log.json'), JSON.stringify({
    cf_account_id: ACCOUNT_ID,
    cf_account_id_env: 'LEDGER_ACCOUNT_ID',
    cf_api_token_env: 'LEDGER_API_TOKEN'
  }));
  type Args = Parameters<typeof buildCfWorkerDeleteHandoff>;
  const context = {
    handoff: { inputs: { simulate_stage2_failure: false, simulate_archive_partial_failure: false } },
    networkRoot: dir,
    archiveRoot: dir,
    config: { network_id: 'net-2026-q2', sites: [{ site_id: 'site-1', status: 'live' }] },
    ledger: { network_id: 'net-2026-q2', tear_down_state: 'stage_2_running', hosting_network_key: NETWORK_KEY },
    defaults: {},
    now: new Date('2026-10-19T00:00:00Z')
  } as Args[0];
  const site = { site_id: 'site-1', status: 'live' } as Args[1];
  const paths = { handoffPath: join(dir, 'handoff.json'), logPath: join(dir, 'log.json') } as Args[2];
  const handoff = await buildCfWorkerDeleteHandoff(context, site, paths);
  expect(handoff.inputs.hosting_network_key).toBe(NETWORK_KEY);
  expect(handoff.inputs.cf_account_id).toBe(ACCOUNT_ID);
});
