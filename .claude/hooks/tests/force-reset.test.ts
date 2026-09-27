
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { stableJsonForHash } from '../infrastructure/hash-canonical';
import { networkArtifactRoot, networkControlRoot, networkLedgerPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { forceResetSite } from '../../skills/admin-satellite-resume/scripts/force-reset';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('force-reset-');
const networkId = 'satellite-resume-2026-q2';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);

interface FixtureLedger {
  network_id: string;
  current_state: string;
  sites: Array<{ site_id: string; current_state: string; handed_off?: boolean }>;
  phase_log: Array<{ event_type?: string; deliverables: string[] }>;
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeAudit(siteId: string): void {
  writeJson(join(siteArtifactRoot(networkId, siteId), '08-audit', 'deploy-readiness.json'), {
    overall_status: 'fail'
  });
}

function fixtureSite(siteId: string, currentState: string, handedOff = false) {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    current_state: currentState,
    artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
    domain: null,
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-10T00:00:00.000Z',
    ...(handedOff ? { handed_off: true } : {})
  };
}

function writeFixture(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'building',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [
      fixtureSite('site-1', 'halted'),
      fixtureSite('site-2', 'halted'),
      fixtureSite('site-3', 'live'),
      fixtureSite('site-4', 'handed_off', true),
      fixtureSite('site-5', 'archived')
    ],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
  writeAudit('site-1');
  writeAudit('site-2');
  writeAudit('site-3');
  writeAudit('site-4');
  writeAudit('site-5');
}

function readLedger(): FixtureLedger {
  return JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as FixtureLedger;
}


function runForceResetCli(siteId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn('bun', [
      '.claude/skills/admin-satellite-resume/scripts/force-reset.ts',
      networkId,
      siteId,
      'per-site-audit'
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
      if (code === 0) resolve(stdout.trim());
      else reject(new Error(`force-reset CLI exited ${code}: ${stderr}`));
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

test('single-site reset archives audit evidence and records force_reset', async () => {
  writeFixture();
  const archivePath = await forceResetSite(networkId, 'site-1', 'per-site-audit', '2026-05-11T00:00:00.000Z');
  expect(archivePath.endsWith('08-audit.failed.event-1'), 'single-site reset should use event index 1').toBe(true);
  expect(existsSync(archivePath), 'single-site reset should archive audit evidence').toBe(true);
  const ledger = readLedger();
  expect(ledger.phase_log.length === 1, 'single-site reset should append one phase_log event').toBe(true);
  expect(ledger.phase_log[0].event_type === 'force_reset', 'single-site reset should record force_reset event_type').toBe(true);
});

test('simultaneous resets allocate distinct event indexes', async () => {
  writeFixture();
  const [leftArchive, rightArchive] = await Promise.all([
    forceResetSite(networkId, 'site-1', 'per-site-audit', '2026-05-11T00:00:00.000Z'),
    forceResetSite(networkId, 'site-2', 'per-site-audit', '2026-05-11T00:00:01.000Z')
  ]);
  expect(leftArchive.endsWith('08-audit.failed.event-1'), 'first simultaneous reset should use event index 1').toBe(true);
  expect(rightArchive.endsWith('08-audit.failed.event-2'), 'second simultaneous reset should use event index 2').toBe(true);
  expect(existsSync(leftArchive) && existsSync(rightArchive), 'simultaneous reset archives should both exist').toBe(true);
  const ledger = readLedger();
  expect(ledger.phase_log.length === 2, 'simultaneous resets should append two events').toBe(true);
  expect(ledger.phase_log.every((entry) => entry.event_type === 'force_reset'), 'simultaneous resets should both record force_reset').toBe(true);
});

test('separate CLI resets allocate distinct event indexes', async () => {
  writeFixture();
  const cliArchives = await Promise.all([
    runForceResetCli('site-1'),
    runForceResetCli('site-2')
  ]);
  expect(cliArchives.some((archive) => archive.endsWith('08-audit.failed.event-1')), 'one CLI reset should use event index 1').toBe(true);
  expect(cliArchives.some((archive) => archive.endsWith('08-audit.failed.event-2')), 'one CLI reset should use event index 2').toBe(true);
  const ledger = readLedger();
  expect(ledger.phase_log.length === 2, 'separate CLI resets should append two events').toBe(true);
  expect(ledger.phase_log.every((entry) => entry.event_type === 'force_reset'), 'separate CLI resets should both record force_reset').toBe(true);
}, { timeout: 30000 });

test('live, handed-off, and unknown-phase resets are refused', async () => {
  writeFixture();
  await expectReject('live-state refusal', () => forceResetSite(networkId, 'site-3', 'per-site-audit').then(() => undefined), 'SATELLITE_FORCE_RESET_REFUSED');
  await expectReject('handed-off refusal', () => forceResetSite(networkId, 'site-4', 'per-site-audit').then(() => undefined), 'SATELLITE_FORCE_RESET_REFUSED');
  await expectReject('archived refusal', () => forceResetSite(networkId, 'site-5', 'per-site-audit').then(() => undefined), 'SATELLITE_FORCE_RESET_REFUSED');
  await expectReject('unknown phase refusal', () => forceResetSite(networkId, 'site-1', 'invented-phase').then(() => undefined), 'SATELLITE_FORCE_RESET_PHASE_UNKNOWN');
  await expectReject('per-site-deploy phase refusal', () => forceResetSite(networkId, 'site-1', 'per-site-deploy').then(() => undefined), 'SATELLITE_FORCE_RESET_PHASE_UNKNOWN');
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
