import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { networkControlRoot, networkLedgerPath } from '../lib/network-paths';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('ledger-cli-');
const networkId = 'ledger-cli-2026-q2';
const controlRoot = networkControlRoot(networkId);
const ledgerPath = networkLedgerPath(networkId);
const cliPath = resolve(import.meta.dir, '../scripts/satellite-ledger-cli.ts');

interface FixtureSite {
  site_id: string;
  current_state: string;
  site_type: string;
  artifact_root: string;
  domain: { mode: string; name: string; status: string } | null;
  drip_state: string;
  drip_last_run_ts: string | null;
  last_updated_at: string;
  halt_reason?: string;
  [key: string]: unknown;
}

interface FixtureLedger {
  _schema_version: string;
  network_id: string;
  current_state: string;
  sites: FixtureSite[];
  phase_log: Array<{ phase: string; site_id: string | null; status: string }>;
  teardown: unknown;
  [key: string]: unknown;
}

function fixtureSite(siteId: string, currentState: string): FixtureSite {
  return {
    site_id: siteId,
    current_state: currentState,
    site_type: 'info_or_blog',
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function writeFixture(version: '0.3.0' | '0.4.0', sites: FixtureSite[]): void {
  rmSync(controlRoot, { recursive: true, force: true });
  mkdirSync(dirname(ledgerPath), { recursive: true });
  writeFileSync(ledgerPath, stableJsonForHash({
    _schema_version: version,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites,
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  } as never), 'utf8');
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as FixtureLedger;
}

async function runCli(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  const child = Bun.spawn([process.execPath, cliPath, ...args], { stdout: 'pipe', stderr: 'pipe', env: { ...process.env } });
  const code = await child.exited;
  const stdout = await new Response(child.stdout).text();
  const stderr = await new Response(child.stderr).text();
  return { code, stdout: stdout.trim(), stderr: stderr.trim() };
}

test('every CLI command exits 0, prints the ledger path, and applies its mutation', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);

  const domain = await runCli(['write-site-domain', '--network', networkId, '--site', 'site-1', '--mode', 'new', '--name', 'site-1.example', '--status', 'planned']);
  expect(domain.code === 0 && domain.stdout === ledgerPath, 'write-site-domain should print the ledger path, got: ' + domain.code + ' ' + domain.stderr).toBe(true);
  let ledger = readLedger();
  expect(ledger.sites[0].domain !== null && ledger.sites[0].domain.name === 'site-1.example', 'write-site-domain should record the domain').toBe(true);

  const state = await runCli(['write-site-state', '--network', networkId, '--site', 'site-1', '--state', 'built']);
  expect(state.code === 0 && state.stdout === ledgerPath, 'write-site-state should print the ledger path').toBe(true);
  ledger = readLedger();
  expect(ledger.sites[0].current_state === 'built', 'write-site-state should set the site state').toBe(true);

  const halt = await runCli(['write-halt-reason', '--network', networkId, '--site', 'site-1', '--reason', 'operator rejected']);
  expect(halt.code === 0 && halt.stdout === ledgerPath, 'write-halt-reason should print the ledger path').toBe(true);
  ledger = readLedger();
  expect(ledger.sites[0].current_state === 'halted' && ledger.sites[0].halt_reason === 'operator rejected', 'write-halt-reason should halt the site').toBe(true);

  const network = await runCli(['write-network-state', '--network', networkId, '--state', 'deploying']);
  expect(network.code === 0 && network.stdout === ledgerPath, 'write-network-state should print the ledger path').toBe(true);
  expect(readLedger().current_state === 'deploying', 'write-network-state should set the network state').toBe(true);

  const entry = JSON.stringify({
    phase: 'network-init',
    site_id: null,
    started_at: '2026-05-11T00:00:00.000Z',
    completed_at: '2026-05-11T00:00:01.000Z',
    status: 'completed',
    input_hash: 'in',
    output_hash: 'out',
    deliverables: [],
    error: null
  });
  const log = await runCli(['append-phase-log', '--network', networkId, '--entry', entry]);
  expect(log.code === 0 && log.stdout === ledgerPath, 'append-phase-log should print the ledger path').toBe(true);
  expect(readLedger().phase_log.length === 1 && readLedger().phase_log[0].phase === 'network-init', 'append-phase-log should append the entry').toBe(true);

  const teardown = await runCli(['write-teardown', '--network', networkId, '--fields', '{"teardown":{"requested_at":"2026-05-11T00:00:00.000Z","requested_by":"operator","status":"requested","notes":"fixture"}}']);
  expect(teardown.code === 0 && teardown.stdout === ledgerPath, 'write-teardown should print the ledger path, got: ' + teardown.code + ' ' + teardown.stderr).toBe(true);
  const written = readLedger();
  expect((written.teardown as { status: string }).status === 'requested', 'write-teardown should apply the field patch').toBe(true);
}, { timeout: 60000 });

test('a halted helper exits 1 with the typed error and the arguments', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'built')]);
  const result = await runCli(['write-site-state', '--network', networkId, '--site', 'site-1', '--state', 'deploying']);
  expect(result.code === 1, 'illegal transition should exit 1, got: ' + result.code).toBe(true);
  expect(result.stderr.includes('SATELLITE_ILLEGAL_SITE_TRANSITION'), 'stderr should carry the typed error, got: ' + result.stderr).toBe(true);
  expect(result.stderr.includes('built'), 'stderr should carry the arguments, got: ' + result.stderr).toBe(true);
  expect(readLedger().sites[0].current_state === 'built', 'a failed command must not write').toBe(true);
}, { timeout: 30000 });

test('an unknown site exits 1 with the typed error', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);
  const result = await runCli(['write-site-state', '--network', networkId, '--site', 'site-9', '--state', 'built']);
  expect(result.code === 1 && result.stderr.includes('SATELLITE_SITE_NOT_FOUND'), 'unknown site should exit 1 with SATELLITE_SITE_NOT_FOUND, got: ' + result.stderr).toBe(true);
}, { timeout: 30000 });

test('--entry and --fields with malformed JSON exit 1 with LEDGER_CLI_INVALID_JSON naming the flag', async () => {
  writeFixture('0.4.0', [fixtureSite('site-1', 'building')]);
  const entry = await runCli(['append-phase-log', '--network', networkId, '--entry', '{not json']);
  expect(entry.code === 1, 'malformed --entry should exit 1, got: ' + entry.code).toBe(true);
  expect(entry.stderr.includes('LEDGER_CLI_INVALID_JSON'), 'stderr should carry the typed error, got: ' + entry.stderr).toBe(true);
  expect(entry.stderr.includes('--entry'), 'stderr should name the flag, got: ' + entry.stderr).toBe(true);
  const fields = await runCli(['write-teardown', '--network', networkId, '--fields', '[1,']);
  expect(fields.code === 1, 'malformed --fields should exit 1, got: ' + fields.code).toBe(true);
  expect(fields.stderr.includes('LEDGER_CLI_INVALID_JSON'), 'stderr should carry the typed error, got: ' + fields.stderr).toBe(true);
  expect(fields.stderr.includes('--fields'), 'stderr should name the flag, got: ' + fields.stderr).toBe(true);
}, { timeout: 30000 });

test('CLI commands preserve the recorded ledger version', async () => {
  for (const version of ['0.3.0', '0.4.0'] as const) {
    writeFixture(version, [fixtureSite('site-1', 'building')]);
    const state = await runCli(['write-site-state', '--network', networkId, '--site', 'site-1', '--state', 'built']);
    expect(state.code === 0, 'write-site-state should succeed on ' + version + ': ' + state.stderr).toBe(true);
    const network = await runCli(['write-network-state', '--network', networkId, '--state', 'live']);
    expect(network.code === 0, 'write-network-state should succeed on ' + version + ': ' + network.stderr).toBe(true);
    expect(readLedger()._schema_version === version, 'CLI writes must preserve ' + version).toBe(true);
  }
}, { timeout: 60000 });

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
