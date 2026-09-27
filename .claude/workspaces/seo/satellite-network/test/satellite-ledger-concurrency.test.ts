import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { networkLedgerPath } from '../lib/network-paths';
import { updateLedgerAtomic } from '../../../../skills/dev-cf-pages-deploy/scripts/libraries/ledger';
import type { Ledger } from '../../../../skills/dev-cf-pages-deploy/scripts/libraries/contracts';

const networkId = 'concurrency-network-2026-q2';
const project = createTempProjectRoot('ledger-concurrency-');
const ledgerPath = networkLedgerPath(networkId);
const cliPath = resolve(import.meta.dir, '../scripts/satellite-ledger-cli.ts');
const ledgerModule = resolve(import.meta.dir, '../scripts/satellite-ledger.ts');

const seedLedger = (version: string): void => {
  mkdirSync(dirname(ledgerPath), { recursive: true });
  const ledger = {
    _schema_version: version,
    network_id: networkId,
    config_hash: 'seed',
    current_state: 'building',
    created_at: '2026-05-08T00:00:00.000Z',
    updated_at: '2026-05-08T00:00:00.000Z',
    sites: [{
      site_id: 'site-1', site_type: 'partner_business', current_state: 'built',
      artifact_root: 'seo/satellite-network/' + networkId + '/site-1',
      domain: null, drip_state: 'pending', drip_last_run_ts: null,
      last_updated_at: '2026-05-08T00:00:00.000Z'
    }],
    phase_log: [], drip_history: [], teardown: null, indexing: [], operator_intents: []
  };
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");
};

const readLedger = () => JSON.parse(readFileSync(ledgerPath, 'utf8'));

const spawnLedgerWriter = (body: string) =>
  Bun.spawn(
    ['bun', '-e', 'import { updateNetworkLedger } from "' + ledgerModule + '"; ' + body],
    { stdout: 'ignore', stderr: 'inherit', env: { ...process.env } }
  ).exited;

const phaseEntry = (run: number) => JSON.stringify({
  phase: 'concurrency-check',
  site_id: null,
  started_at: '2026-05-11T00:00:00.000Z',
  completed_at: '2026-05-11T00:00:01.000Z',
  status: 'completed',
  input_hash: 'in-' + run,
  output_hash: 'out-' + run,
  deliverables: [],
  error: null
});

afterAll(() => project.cleanup());

test('writeNetworkState interleaved with locked writes and a phase append from real processes keeps both', { timeout: 120000 }, async () => {
  const { writeNetworkState } = await import('../scripts/satellite-ledger');
  for (let run = 0; run < 50; run += 1) {
    // Round one: two spawned ledger writers plus in-process writeNetworkState contend.
    seedLedger('0.4.0');
    const bump = spawnLedgerWriter(
      'await updateNetworkLedger("' + ledgerPath + '", (l) => { l.gate_opened_at = "2026-05-11T00:00:0' + (run % 10) + '.000Z"; return l; });'
    );
    const phase = spawnLedgerWriter(
      'await updateNetworkLedger("' + ledgerPath + '", (l) => { l.sites[0].drip_state = "active"; return l; });'
    );
    const state = writeNetworkState(networkId, run % 2 === 0 ? 'deploying' : 'approved');
    const [bumpExit, phaseExit] = await Promise.all([bump, phase, state]);
    if (bumpExit !== 0 || phaseExit !== 0) throw new Error('contending writer exited nonzero');
    const merged = readLedger();
    expect(merged.current_state).toBe(run % 2 === 0 ? 'deploying' : 'approved');
    expect(merged.gate_opened_at).toBe('2026-05-11T00:00:0' + (run % 10) + '.000Z');
    expect(merged.sites[0].drip_state).toBe('active');

    // Round two: phase append from a real CLI process vs writeNetworkState.
    seedLedger('0.4.0');
    const append = Bun.spawn(
      ['bun', cliPath, 'append-phase-log', '--network', networkId, '--entry', phaseEntry(run)],
      { stdout: 'ignore', stderr: 'inherit', env: { ...process.env } }
    ).exited;
    const [appendExit] = await Promise.all([append, writeNetworkState(networkId, 'live')]);
    if (appendExit !== 0) throw new Error('append-phase-log exited nonzero');
    const ledger = readLedger();
    expect(ledger.current_state).toBe('live');
    expect(ledger.phase_log).toHaveLength(1);
    expect(ledger.phase_log[0].input_hash).toBe('in-' + run);
  }
});

test('cli write-site-domain interleaved with a deploy-style in-process ledger write keeps both writes', { timeout: 120000 }, async () => {
  for (let run = 0; run < 50; run += 1) {
    seedLedger('0.4.0');
    const domainWrite = Bun.spawn(
      ['bun', cliPath, 'write-site-domain', '--network', networkId, '--site', 'site-1',
        '--mode', 'new', '--name', 'domain-' + run + '.com', '--status', 'purchased'],
      { stdout: 'ignore', stderr: 'inherit', env: { ...process.env } }
    ).exited;
    const operatorWrite = updateLedgerAtomic(ledgerPath, (ledger: Ledger) => {
      const sites = ledger.sites.map((site) =>
        site.site_id === 'site-1' ? { ...site, current_state: 'deploying' } : site
      );
      const deadline = Date.now() + 25;
      while (Date.now() < deadline) { /* hold the lock so the CLI write overlaps */ }
      return { ...ledger, sites };
    });
    const [domainExit] = await Promise.all([domainWrite, operatorWrite]);
    if (domainExit !== 0) throw new Error('write-site-domain exited nonzero');
    const ledger = readLedger();
    expect(ledger.sites[0].domain.name).toBe('domain-' + run + '.com');
    expect(ledger.sites[0].current_state).toBe('deploying');
  }
});

test('deploy-style write preserves the ledger schema version verbatim', async () => {
  for (const version of ['0.3.0', '0.4.0']) {
    seedLedger(version);
    await updateLedgerAtomic(ledgerPath, (ledger: Ledger) => ({
      ...ledger,
      updated_at: '2026-05-11T12:00:00.000Z'
    }));
    expect(readLedger()._schema_version).toBe(version);
  }
});
