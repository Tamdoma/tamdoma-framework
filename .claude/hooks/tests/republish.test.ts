
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkControlRoot, networkLedgerPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { writeSiteState } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { appendPhaseLog as appendDeployPhaseLog, transitionSite, updateLedgerAtomic } from '../../skills/dev-cf-pages-deploy/scripts/libraries/ledger';
import { republishSite } from '../../skills/admin-satellite-republish/scripts/republish';
import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, test, expect } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import ledgerSchema from '../../workspaces/seo/satellite-network/schemas/ledger.schema.json';

const project = createTempProjectRoot('republish-');
const networkId = 'republish-fixture-2026-q2';
const controlRoot = networkControlRoot(networkId);
const ledgerPath = networkLedgerPath(networkId);

interface FixtureSite {
  site_id: string;
  current_state: string;
  [key: string]: unknown;
}

interface FixtureLedger {
  network_id: string;
  current_state: string;
  sites: FixtureSite[];
  phase_log: Array<{ phase: string; event_type?: string; [key: string]: unknown }>;
  [key: string]: unknown;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function fixtureSite(siteId: string, currentState: string): FixtureSite {
  return {
    site_id: siteId,
    current_state: currentState,
    site_type: 'partner_business',
    artifact_root: `seo/satellite-network/${networkId}/${siteId}`,
    domain: { mode: 'new', name: `${siteId}.example.test`, status: 'configured' },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-09T00:00:00.000Z'
  };
}

function writeFixture(sites: FixtureSite[], schemaVersion: '0.3.0' | '0.4.0' = '0.4.0'): void {
  rmSync(controlRoot, { recursive: true, force: true });
  writeJson(ledgerPath, {
    _schema_version: schemaVersion,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'live',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites,
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    ...(schemaVersion === '0.4.0' ? { update_cycles: [] } : {})
  });
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as FixtureLedger;
}

function runRepublishCli(args: string[]): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn('bun', [
      '.claude/skills/admin-satellite-republish/scripts/republish.ts',
      ...args
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
}

async function expectReject(name: string, action: () => Promise<void>, expected: string): Promise<void> {
  try {
    await action();
    throw new Error(`${name}: expected rejection`);
  } catch (error) {
    const message = (error as Error).message;
    if (!message.includes(expected)) throw new Error(`${name}: expected ${expected}, got ${message}`);
  }
}

test('republishSite moves a live site to built and records a republish phase-log event', async () => {
  writeFixture([fixtureSite('site-1', 'live')]);
  await republishSite(networkId, 'site-1', '2026-05-11T00:00:00.000Z');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'built', 'republish should set current_state to built').toBe(true);
  expect(ledger.phase_log.length === 1, 'republish should append one phase_log event').toBe(true);
  expect(ledger.phase_log[0].phase === 'republish', 'republish event should use phase republish').toBe(true);
  expect(ledger.phase_log[0].event_type === 'republish', 'republish event should record republish event_type').toBe(true);
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(ledgerSchema);
  expect(validate(ledger), `written ledger must validate against ledger.schema.json: ${JSON.stringify(validate.errors)}`).toBe(true);
});

test('republishSite refuses non-live sites and leaves the ledger unchanged', async () => {
  for (const state of ['built', 'halted', 'handed_off', 'archived']) {
    writeFixture([fixtureSite('site-1', state)]);
    await expectReject(`${state} refusal`, () => republishSite(networkId, 'site-1'), 'SATELLITE_REPUBLISH_REFUSED');
    const ledger = readLedger();
    expect(ledger.sites[0].current_state === state, `${state} refusal should keep current_state`).toBe(true);
    expect(ledger.phase_log.length === 0, `${state} refusal should not append phase_log events`).toBe(true);
  }
});

test('republishSite refuses a frozen 0.3.0 ledger and leaves it unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], '0.3.0');
  await expectReject('0.3.0 refusal', () => republishSite(networkId, 'site-1'), 'SATELLITE_REPUBLISH_REFUSED');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'live', '0.3.0 refusal should keep current_state').toBe(true);
  expect(ledger.phase_log.length === 0, '0.3.0 refusal should not append phase_log events').toBe(true);
});

test('republish CLI refuses a frozen 0.3.0 ledger', async () => {
  writeFixture([fixtureSite('site-1', 'live')], '0.3.0');
  const result = await runRepublishCli([networkId, 'site-1', '--confirm']);
  expect(result.code !== 0, 'CLI on a 0.3.0 ledger should exit nonzero').toBe(true);
  expect(result.stderr.includes('SATELLITE_REPUBLISH_REFUSED'), 'CLI should report SATELLITE_REPUBLISH_REFUSED').toBe(true);
  expect(readLedger().sites[0].current_state === 'live', 'refused CLI should leave the ledger unchanged').toBe(true);
}, { timeout: 30000 });

test('republish CLI moves a live 0.4.0 site to built', async () => {
  writeFixture([fixtureSite('site-1', 'live')], '0.4.0');
  const result = await runRepublishCli([networkId, 'site-1', '--confirm']);
  expect(result.code === 0, 'CLI on a live 0.4.0 site should exit zero: ' + result.stderr).toBe(true);
  expect(result.stdout.includes('republished site-1 -> built'), 'CLI should print the republished line').toBe(true);
  expect(readLedger().sites[0].current_state === 'built', 'CLI should set current_state to built').toBe(true);
}, { timeout: 30000 });

test('republishSite throws on an unknown site', async () => {
  writeFixture([fixtureSite('site-1', 'live')]);
  await expectReject('unknown site', () => republishSite(networkId, 'site-9'), 'SATELLITE_SITE_NOT_FOUND');
});

test('republish CLI without --confirm exits nonzero with MISSING_CONFIRM', async () => {
  writeFixture([fixtureSite('site-1', 'live')]);
  const result = await runRepublishCli([networkId, 'site-1']);
  expect(result.code !== 0, 'CLI without --confirm should exit nonzero').toBe(true);
  expect(result.stderr.includes('MISSING_CONFIRM'), 'CLI without --confirm should report MISSING_CONFIRM').toBe(true);
  expect(readLedger().sites[0].current_state === 'live', 'refused CLI should leave the ledger unchanged').toBe(true);
}, { timeout: 30000 });

test('republished site traverses the deploy chain back to live and deploy appendPhaseLog keeps event_type', async () => {
  writeFixture([fixtureSite('site-1', 'live')]);
  const now = '2026-05-11T00:00:00.000Z';
  await republishSite(networkId, 'site-1', now);
  for (const state of ['audited', 'awaiting_approval', 'approved', 'domain_ready'] as const) {
    await writeSiteState(networkId, 'site-1', state, now);
  }
  await updateLedgerAtomic(ledgerPath, (ledger) => transitionSite(ledger, 'site-1', 'deploying', now));
  await updateLedgerAtomic(ledgerPath, (ledger) =>
    appendDeployPhaseLog(transitionSite(ledger, 'site-1', 'live', now), {
      phase: 'republish',
      site_id: 'site-1',
      started_at: now,
      completed_at: now,
      status: 'completed',
      deliverables: [],
      error: null,
      event_type: 'republish'
    }, now));
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'live', 'republished site should reach live through the deploy chain').toBe(true);
  const lastEntry = ledger.phase_log[ledger.phase_log.length - 1];
  expect(lastEntry.event_type === 'republish', 'deploy appendPhaseLog should persist event_type').toBe(true);
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
