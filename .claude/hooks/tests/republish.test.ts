
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { sha256, stableJsonForHash } from '../infrastructure/hash-canonical';
import { pageBodySha256, serializeMarkdownDocument } from '../../skills/write-satellite-content/scripts/content-weaver-contract';
import { networkArtifactRoot, networkControlRoot, networkLedgerPath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { publishSnapshot } from '../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { affectedSites } from '../../workspaces/seo/satellite-network/lib/update-cycle';
import { writeHandoffState, type SatelliteNetworkConfig } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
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

interface FixtureCycleSite {
  site_id: string;
  state: string;
  suggestions_sha256: string;
  baseline_revision?: string;
  baseline_dist_tree_hash?: string;
  baseline?: string;
  ideas: unknown[];
}

interface FixtureLedger {
  network_id: string;
  current_state: string;
  sites: FixtureSite[];
  phase_log: Array<{ phase: string; event_type?: string; [key: string]: unknown }>;
  update_cycles?: Array<{ cycle_id: string; sites: FixtureCycleSite[]; [key: string]: unknown }>;
  [key: string]: unknown;
}

const DEPLOYED_REVISION = 'b'.repeat(64);
const DEPLOYED_HASH = 'a'.repeat(64);

function deployLogEntry(siteId: string, outputHash = DEPLOYED_HASH): object {
  return {
    phase: '09-deploy',
    site_id: siteId,
    started_at: '2026-05-09T00:30:00.000Z',
    completed_at: '2026-05-09T00:30:00.000Z',
    status: 'completed',
    input_hash: '',
    output_hash: outputHash,
    deliverables: [],
    error: null
  };
}

async function seedDeployedSnapshot(siteId: string, opts: { revision?: string; distTreeHash?: string } = {}): Promise<void> {
  const siteRoot = join(project.root, 'sites', siteId);
  mkdirSync(join(siteRoot, '07-build', 'dist'), { recursive: true });
  writeFileSync(join(siteRoot, '07-build', 'dist', 'index.html'), `<title>${siteId}</title>`);
  await publishSnapshot(networkId, siteId, siteRoot, {
    revision: opts.revision ?? DEPLOYED_REVISION,
    dist_tree_hash: opts.distTreeHash ?? DEPLOYED_HASH,
    version_id: 'version-1',
    deployed_at: '2026-05-09T00:30:00.000Z'
  });
}

function fixtureConfig(siteIds: string[]): SatelliteNetworkConfig {
  return { sites: siteIds.map((site_id) => ({ site_id })) } as unknown as SatelliteNetworkConfig;
}

function validateLedger(ledger: FixtureLedger): void {
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const validate = ajv.compile(ledgerSchema);
  expect(validate(ledger), `written ledger must validate against ledger.schema.json: ${JSON.stringify(validate.errors)}`).toBe(true);
}

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function artifactSiteRoot(siteId: string): string {
  return join(networkArtifactRoot(networkId), siteId);
}

function writeContentPage(siteId: string, slug: string, body: string): void {
  const file = join(artifactSiteRoot(siteId), '04-content', 'pages', slug + '.md');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, serializeMarkdownDocument({
    slug,
    kind: 'article',
    _schema_version: '2.0.0',
    title: slug,
    meta_description: 'Description for ' + slug,
    schema_payload_path: '02-schema/schema.json',
    url_path: '/' + slug
  }, body), 'utf8');
}

function writeWeaveManifest(siteId: string, slugs: string[]): void {
  writeJson(join(artifactSiteRoot(siteId), '04-content', 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: slugs.map((slug) => ({ slug }))
  });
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

function writeFixture(
  sites: FixtureSite[],
  options: { schemaVersion?: '0.3.0' | '0.4.0'; phaseLog?: object[]; updateCycles?: object[] } = {}
): void {
  const schemaVersion = options.schemaVersion ?? '0.4.0';
  rmSync(controlRoot, { recursive: true, force: true });
  writeJson(ledgerPath, {
    _schema_version: schemaVersion,
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'live',
    created_at: '2026-05-09T00:00:00.000Z',
    updated_at: '2026-05-09T00:00:00.000Z',
    sites,
    phase_log: options.phaseLog ?? [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    ...(schemaVersion === '0.4.0' ? { update_cycles: options.updateCycles ?? [] } : {})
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

async function expectReject(name: string, action: () => Promise<unknown>, expected: string): Promise<void> {
  try {
    await action();
    throw new Error(`${name}: expected rejection`);
  } catch (error) {
    const message = (error as Error).message;
    if (!message.includes(expected)) throw new Error(`${name}: expected ${expected}, got ${message}`);
  }
}

test('republishSite keeps a live site live and opens a cycle entry at the deployed baseline', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  const result = await republishSite(networkId, 'site-1', '2026-05-11T00:00:00.000Z');
  expect(result.outcome).toBe('republished');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'live', 'republish should keep current_state live').toBe(true);
  const cycles = ledger.update_cycles ?? [];
  expect(cycles.length === 1, 'republish should open exactly one cycle').toBe(true);
  const entry = cycles[0].sites[0];
  expect(entry.site_id).toBe('site-1');
  expect(entry.state).toBe('open');
  expect(entry.ideas).toEqual([]);
  expect(entry.baseline_revision).toBe(DEPLOYED_REVISION);
  expect(entry.baseline_dist_tree_hash).toBe(DEPLOYED_HASH);
  expect(entry.suggestions_sha256).toBe(sha256(stableJsonForHash({ republish: 'site-1', baseline_revision: DEPLOYED_REVISION })));
  // D4: the republish digest never matches a drip proposal entry
  expect(entry.suggestions_sha256).not.toBe(sha256(stableJsonForHash({ site_id: 'site-1', new_articles: [] })));
  expect(affectedSites(ledger as never, fixtureConfig(['site-1']))).toEqual(['site-1']);
  expect(ledger.phase_log.at(-1)?.phase === 'republish', 'republish should append a republish phase-log event').toBe(true);
  expect(ledger.phase_log.at(-1)?.event_type === 'republish', 'republish event should record republish event_type').toBe(true);
  validateLedger(ledger);
});

test('republishSite joins the open cycle and reports already-open for a held entry', async () => {
  writeFixture(
    [fixtureSite('site-1', 'live'), fixtureSite('site-2', 'live')],
    { phaseLog: [deployLogEntry('site-1'), deployLogEntry('site-2')] }
  );
  await seedDeployedSnapshot('site-1');
  await seedDeployedSnapshot('site-2');
  await republishSite(networkId, 'site-1', '2026-05-11T00:00:00.000Z');
  await republishSite(networkId, 'site-2', '2026-05-11T00:01:00.000Z');
  const cycles = readLedger().update_cycles ?? [];
  expect(cycles.length === 1, 'both republishes should share one open cycle').toBe(true);
  expect(cycles[0].sites.map((site) => site.site_id).sort()).toEqual(['site-1', 'site-2']);
  expect(affectedSites(readLedger() as never, fixtureConfig(['site-1', 'site-2']))).toEqual(['site-1', 'site-2']);
  const before = readFileSync(ledgerPath, 'utf8');
  const again = await republishSite(networkId, 'site-1', '2026-05-11T00:02:00.000Z');
  expect(again.outcome).toBe('already_open');
  expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
});

test('republishSite halts REPUBLISH_CYCLE_BUSY when the open cycle holds a closed entry for the site', async () => {
  for (const state of ['deployed', 'discarded'] as const) {
    writeFixture(
      [fixtureSite('site-1', 'live'), fixtureSite('site-2', 'live')],
      {
        phaseLog: [deployLogEntry('site-1'), deployLogEntry('site-2')],
        updateCycles: [{
          cycle_id: 'cycle-1',
          opened_at: '2026-05-10T00:00:00.000Z',
          sites: [
            { site_id: 'site-1', suggestions_sha256: 'c'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [], state },
            { site_id: 'site-2', suggestions_sha256: 'd'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [], state: 'open' }
          ],
          gate_intent: null
        }]
      }
    );
    await seedDeployedSnapshot('site-1');
    const before = readFileSync(ledgerPath, 'utf8');
    let message = '';
    try {
      await republishSite(networkId, 'site-1');
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('REPUBLISH_CYCLE_BUSY'), `${state} entry should halt REPUBLISH_CYCLE_BUSY, got: ${message}`).toBe(true);
    expect(message.includes('cycle-1'), 'busy halt should name the cycle').toBe(true);
    expect(message.includes('site-2'), 'busy halt should name the cycle open sites').toBe(true);
    expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
  }
});

test('republishSite records the deployed snapshot baseline even after a rebuild, and halts when it is absent or disagrees', async () => {
  // Operator already rebuilt: the live dist may differ from the deployed snapshot;
  // the baseline still records the deployed pair.
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  await republishSite(networkId, 'site-1');
  const entry = (readLedger().update_cycles ?? [])[0].sites[0];
  expect(entry.baseline_dist_tree_hash).toBe(DEPLOYED_HASH);

  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  let missing = '';
  try {
    await republishSite(networkId, 'site-1');
  } catch (error) {
    missing = (error as Error).message;
  }
  expect(missing.includes('REPUBLISH_BASELINE_MISSING'), `no snapshot should halt REPUBLISH_BASELINE_MISSING, got: ${missing}`).toBe(true);
  expect(missing.includes('site-1'), 'missing halt should name the site').toBe(true);
  expect(readLedger().update_cycles ?? []).toEqual([]);

  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1', 'f'.repeat(64))] });
  await seedDeployedSnapshot('site-1');
  await expectReject('mismatched baseline', () => republishSite(networkId, 'site-1'), 'REPUBLISH_BASELINE_MISMATCH');
});

test('republishSite opens a new cycle when the last cycle is fully closed', async () => {
  writeFixture(
    [fixtureSite('site-1', 'live'), fixtureSite('site-2', 'live')],
    {
      phaseLog: [deployLogEntry('site-1'), deployLogEntry('site-2')],
      updateCycles: [{
        cycle_id: 'cycle-1',
        opened_at: '2026-05-10T00:00:00.000Z',
        sites: [
          { site_id: 'site-1', suggestions_sha256: 'c'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [], state: 'deployed' },
          { site_id: 'site-2', suggestions_sha256: 'd'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [], state: 'discarded' }
        ],
        gate_intent: null
      }]
    }
  );
  await seedDeployedSnapshot('site-1');
  await republishSite(networkId, 'site-1');
  const cycles = readLedger().update_cycles ?? [];
  expect(cycles.length === 2, 'republish should open a second cycle').toBe(true);
  expect(cycles[1].sites[0].site_id).toBe('site-1');
  expect(cycles[1].sites[0].state).toBe('open');
  expect(affectedSites(readLedger() as never, fixtureConfig(['site-1', 'site-2']))).toEqual(['site-1']);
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

test('republishSite refuses a handoff completed while it waits for the ledger lock', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  const lockPath: string = `${ledgerPath}.lock`;
  mkdirSync(lockPath);
  const pending: Promise<void> = expectReject('concurrent handoff', () => republishSite(networkId, 'site-1'), 'SATELLITE_REPUBLISH_REFUSED');
  try {
    await Bun.sleep(80);
    rmSync(lockPath, { recursive: true });
    await writeHandoffState(networkId, 'site-1');
    const before: string = readFileSync(ledgerPath, 'utf8');
    await pending;
    expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
  } finally {
    rmSync(lockPath, { recursive: true, force: true });
  }
});

test('republishSite refuses a frozen 0.3.0 ledger and leaves it unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { schemaVersion: '0.3.0' });
  await expectReject('0.3.0 refusal', () => republishSite(networkId, 'site-1'), 'SATELLITE_REPUBLISH_REFUSED');
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'live', '0.3.0 refusal should keep current_state').toBe(true);
  expect(ledger.phase_log.length === 0, '0.3.0 refusal should not append phase_log events').toBe(true);
});

test('republish CLI refuses a frozen 0.3.0 ledger', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { schemaVersion: '0.3.0' });
  const result = await runRepublishCli([networkId, 'site-1', '--confirm']);
  expect(result.code !== 0, 'CLI on a 0.3.0 ledger should exit nonzero').toBe(true);
  expect(result.stderr.includes('SATELLITE_REPUBLISH_REFUSED'), 'CLI should report SATELLITE_REPUBLISH_REFUSED').toBe(true);
  expect(readLedger().sites[0].current_state === 'live', 'refused CLI should leave the ledger unchanged').toBe(true);
}, { timeout: 30000 });

test('republish CLI opens the update cycle on a live 0.4.0 site', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  const result = await runRepublishCli([networkId, 'site-1', '--confirm']);
  expect(result.code === 0, 'CLI on a live 0.4.0 site should exit zero: ' + result.stderr).toBe(true);
  expect(result.stdout.includes('republished site-1'), 'CLI should print the republished line').toBe(true);
  const ledger = readLedger();
  expect(ledger.sites[0].current_state === 'live', 'CLI should keep current_state live').toBe(true);
  expect((ledger.update_cycles ?? [])[0].sites[0].state).toBe('open');
}, { timeout: 30000 });

test('republish CLI prints already-open when the site entry is open', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  await runRepublishCli([networkId, 'site-1', '--confirm']);
  const result = await runRepublishCli([networkId, 'site-1', '--confirm']);
  expect(result.code === 0, 'already-open CLI should exit zero: ' + result.stderr).toBe(true);
  expect(result.stdout.includes('already open'), 'CLI should report the entry is already open: ' + result.stdout).toBe(true);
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

test('republished site deploys back to live through the live cycle branch and deploy appendPhaseLog keeps event_type', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  const now = '2026-05-11T00:00:00.000Z';
  await republishSite(networkId, 'site-1', now);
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
  expect(ledger.sites[0].current_state === 'live', 'republished site should return to live through the deploy chain').toBe(true);
  const lastEntry = ledger.phase_log[ledger.phase_log.length - 1];
  expect(lastEntry.event_type === 'republish', 'deploy appendPhaseLog should persist event_type').toBe(true);
});

// deployed-dilutor-swap: the placement function republishSite and the swap
// opener share. A hand-built ledger object exercises every branch the swap
// reaches: append into an open entry needs no snapshot, the check order is
// refused -> append -> missing -> mismatch -> busy -> placement.

function ledgerFor(cycles: object[], state = 'live', deployHash: string | null = DEPLOYED_HASH): FixtureLedger {
  return {
    _schema_version: '0.4.0',
    network_id: networkId,
    current_state: 'live',
    sites: [fixtureSite('site-1', state)],
    phase_log: deployHash === null ? [] : [deployLogEntry('site-1', deployHash)],
    update_cycles: cycles as FixtureLedger['update_cycles']
  } as FixtureLedger;
}

const BASELINE_SNAPSHOT = { meta: { revision: DEPLOYED_REVISION, dist_tree_hash: DEPLOYED_HASH, tree_hash: 't', version_id: null, deployed_at: '2026-05-09T00:30:00.000Z' }, tree_root: '/nowhere' };

test('deployedEntryPlacement: append needs no snapshot and keeps the entry; non-append needs it', async () => {
  const { deployedEntryPlacement } = await import('../../skills/admin-satellite-republish/scripts/republish');
  const openEntry = { site_id: 'site-1', state: 'open', suggestions_sha256: 'c'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [] };
  const ledger = ledgerFor([{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: [openEntry], gate_intent: null }]);
  expect(deployedEntryPlacement(ledger as never, networkId, 'site-1', null)).toEqual({ kind: 'append' });
  const missing = (): unknown => deployedEntryPlacement(ledgerFor([], 'live', DEPLOYED_HASH) as never, networkId, 'site-1', null);
  expect(missing).toThrow('REPUBLISH_BASELINE_MISSING');
});

test('deployedEntryPlacement: a snapshot-only site with a closed entry hits MISMATCH before BUSY', async () => {
  const { deployedEntryPlacement } = await import('../../skills/admin-satellite-republish/scripts/republish');
  const closed = { site_id: 'site-1', state: 'deployed', suggestions_sha256: 'c'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [] };
  const open = { site_id: 'site-2', state: 'open', suggestions_sha256: 'd'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [] };
  const ledger = ledgerFor([{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: [closed, open], gate_intent: null }], 'live', null);
  expect(() => deployedEntryPlacement(ledger as never, networkId, 'site-1', BASELINE_SNAPSHOT)).toThrow('REPUBLISH_BASELINE_MISMATCH');
  const ledger2 = ledgerFor(
    [{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: [closed, open], gate_intent: null }],
    'live'
  );
  expect(() => deployedEntryPlacement(ledger2 as never, networkId, 'site-1', BASELINE_SNAPSHOT)).toThrow('REPUBLISH_CYCLE_BUSY');
});

test('deployedEntryPlacement: add to an open cycle and new on a closed one return the deployed baseline', async () => {
  const { deployedEntryPlacement } = await import('../../skills/admin-satellite-republish/scripts/republish');
  const open = { site_id: 'site-2', state: 'open', suggestions_sha256: 'd'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [] };
  const add = deployedEntryPlacement(
    ledgerFor([{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: [open], gate_intent: null }]) as never,
    networkId, 'site-1', BASELINE_SNAPSHOT
  );
  expect(add).toEqual({ kind: 'add' });
  const closed = { site_id: 'site-2', state: 'deployed', suggestions_sha256: 'd'.repeat(64), baseline_revision: DEPLOYED_REVISION, baseline_dist_tree_hash: DEPLOYED_HASH, ideas: [] };
  const open2 = deployedEntryPlacement(
    ledgerFor([{ cycle_id: 'cycle-1', opened_at: '2026-05-10T00:00:00.000Z', sites: [closed], gate_intent: null }]) as never,
    networkId, 'site-1', BASELINE_SNAPSHOT
  );
  expect(open2).toEqual({ kind: 'new', baseline: { revision: DEPLOYED_REVISION, dist_tree_hash: DEPLOYED_HASH } });
});

// republish-refresh-ideas: operator refresh pairs. C1: the pair lands as one
// pending refresh idea per pair carrying the operator angle and the
// pageBodySha256 hash prepare-briefs compares, on the entry the run opens or
// the one already open. C3: an unknown or unmanifested slug, a blank angle or
// a repeated pending refresh halts with a named code before any ledger write.

const REFRESH_BODY = 'Body the operator wants rewritten.\n';

function seedRefreshSite(slug = 'page-one', body = REFRESH_BODY, manifestSlugs: string[] | null = ['page-one']): void {
  writeContentPage('site-1', slug, body);
  if (manifestSlugs !== null) writeWeaveManifest('site-1', manifestSlugs);
}

test('republishSite with refresh pairs opens an entry holding one pending refresh idea per pair', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  seedRefreshSite();
  const result = await republishSite(networkId, 'site-1', '2026-05-11T00:00:00.000Z', [
    { slug: 'page-one', angle: 'seasonal pricing angle' }
  ]);
  expect(result.outcome).toBe('republished');
  const ledger = readLedger();
  const entry = (ledger.update_cycles ?? [])[0].sites[0];
  expect(entry.ideas.length).toBe(1);
  const row = entry.ideas[0] as {
    idea: { kind: string; idea_id: string; slug: string; source_body_sha256: string; angle: string; rationale: string };
    outcome: { status: string };
    planned_slug: string | null;
  };
  expect(row.idea.kind).toBe('refresh');
  expect(row.idea.slug).toBe('page-one');
  expect(row.idea.angle).toBe('seasonal pricing angle');
  expect(row.idea.rationale.length).toBeGreaterThan(0);
  expect(row.idea.idea_id).toMatch(/^refresh-page-one-[0-9a-f]{8}$/);
  const pageFile = join(artifactSiteRoot('site-1'), '04-content', 'pages', 'page-one.md');
  expect(row.idea.source_body_sha256).toBe(pageBodySha256(pageFile));
  expect(row.outcome).toEqual({ status: 'pending' });
  expect(row.planned_slug).toBeNull();
  validateLedger(ledger);
});

test('republishSite with refresh pairs appends ideas to the entry already open, in pair order', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  writeContentPage('site-1', 'page-one', REFRESH_BODY);
  writeContentPage('site-1', 'page-two', 'Second body.\n');
  writeWeaveManifest('site-1', ['page-one', 'page-two']);
  await republishSite(networkId, 'site-1', '2026-05-11T00:00:00.000Z');
  const before = readFileSync(ledgerPath, 'utf8');
  expect(JSON.parse(before).update_cycles[0].sites[0].ideas).toEqual([]);
  const result = await republishSite(networkId, 'site-1', '2026-05-11T00:01:00.000Z', [
    { slug: 'page-one', angle: 'first angle' },
    { slug: 'page-two', angle: 'second angle' }
  ]);
  expect(result.outcome).toBe('already_open');
  const ledger = readLedger();
  const entry = (ledger.update_cycles ?? [])[0].sites[0];
  expect(entry.ideas.length).toBe(2);
  const ideas = entry.ideas as { idea: { kind: string; slug: string; angle: string } }[];
  expect(ideas.map((row) => row.idea.slug)).toEqual(['page-one', 'page-two']);
  expect(ideas.map((row) => row.idea.angle)).toEqual(['first angle', 'second angle']);
  expect(ideas.every((row) => row.idea.kind === 'refresh')).toBe(true);
  const republishEvents = ledger.phase_log.filter((log) => log.event_type === 'republish');
  expect(republishEvents.length).toBe(1);
  validateLedger(ledger);
});

test('republishSite halts REPUBLISH_REFRESH_SLUG_UNKNOWN for a slug with no page or absent from the weave manifest, ledger bytes unchanged', async () => {
  for (const variant of ['no-page', 'not-in-manifest'] as const) {
    writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
    await seedDeployedSnapshot('site-1');
    if (variant === 'not-in-manifest') {
      writeContentPage('site-1', 'page-one', REFRESH_BODY);
      writeWeaveManifest('site-1', []);
    }
    const before = readFileSync(ledgerPath, 'utf8');
    // no-page uses a slug no test in this file ever writes: writeFixture
    // resets only the control root, so artifact files of an earlier test
    // would otherwise make the validation pass for a reused slug.
    const slug = variant === 'no-page' ? 'page-absent' : 'page-one';
    let message = '';
    try {
      await republishSite(networkId, 'site-1', undefined, [{ slug, angle: 'seasonal' }]);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('REPUBLISH_REFRESH_SLUG_UNKNOWN'), `${variant} should halt REPUBLISH_REFRESH_SLUG_UNKNOWN, got: ${message}`).toBe(true);
    expect(message.includes(slug), `${variant} halt should name the slug`).toBe(true);
    expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
  }
});

test('republishSite halts REPUBLISH_REFRESH_ANGLE_BLANK for a blank angle, ledger bytes unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  seedRefreshSite();
  const before = readFileSync(ledgerPath, 'utf8');
  let message = '';
  try {
    await republishSite(networkId, 'site-1', undefined, [{ slug: 'page-one', angle: '   ' }]);
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('REPUBLISH_REFRESH_ANGLE_BLANK'), `blank angle should halt REPUBLISH_REFRESH_ANGLE_BLANK, got: ${message}`).toBe(true);
  expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
});

test('republishSite halts REPUBLISH_REFRESH_PENDING for a slug already holding a pending refresh in the entry, ledger bytes unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  writeContentPage('site-1', 'page-one', REFRESH_BODY);
  writeContentPage('site-1', 'page-two', 'Second body.\n');
  writeWeaveManifest('site-1', ['page-one', 'page-two']);
  await republishSite(networkId, 'site-1', undefined, [{ slug: 'page-one', angle: 'seasonal' }]);
  const before = readFileSync(ledgerPath, 'utf8');
  await expectReject('repeated pending refresh', () =>
    republishSite(networkId, 'site-1', undefined, [{ slug: 'page-one', angle: 'another angle' }]), 'REPUBLISH_REFRESH_PENDING');
  expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
  const again = await republishSite(networkId, 'site-1', undefined, [{ slug: 'page-two', angle: 'different slug' }]);
  expect(again.outcome).toBe('already_open');
  const entry = (readLedger().update_cycles ?? [])[0].sites[0];
  expect(entry.ideas.length).toBe(2);
});

test('republishSite halts REPUBLISH_REFRESH_DUPLICATE for the same slug twice in one invocation, ledger bytes unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  seedRefreshSite();
  const before = readFileSync(ledgerPath, 'utf8');
  await expectReject('within-invocation duplicate', () => republishSite(networkId, 'site-1', undefined, [
    { slug: 'page-one', angle: 'one' },
    { slug: 'page-one', angle: 'two' }
  ]), 'REPUBLISH_REFRESH_DUPLICATE');
  expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
});

test('republish CLI with refresh pairs appends refresh ideas and reports them', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  seedRefreshSite();
  const result = await runRepublishCli([networkId, 'site-1', '--confirm', '--refresh', 'page-one', '--angle', 'seasonal pricing angle']);
  expect(result.code === 0, 'CLI with refresh pairs should exit zero: ' + result.stderr).toBe(true);
  expect(/refresh/.test(result.stdout), 'CLI should print the refresh report: ' + result.stdout).toBe(true);
  const entry = (readLedger().update_cycles ?? [])[0].sites[0];
  expect(entry.ideas.length).toBe(1);
}, { timeout: 30000 });

test('republish CLI with a blank angle exits nonzero naming REPUBLISH_REFRESH_ANGLE_BLANK, ledger bytes unchanged', async () => {
  writeFixture([fixtureSite('site-1', 'live')], { phaseLog: [deployLogEntry('site-1')] });
  await seedDeployedSnapshot('site-1');
  seedRefreshSite();
  const before = readFileSync(ledgerPath, 'utf8');
  const result = await runRepublishCli([networkId, 'site-1', '--confirm', '--refresh', 'page-one', '--angle', '   ']);
  expect(result.code !== 0, 'CLI with a blank angle should exit nonzero').toBe(true);
  expect(result.stderr.includes('REPUBLISH_REFRESH_ANGLE_BLANK'), 'CLI should report REPUBLISH_REFRESH_ANGLE_BLANK: ' + result.stderr).toBe(true);
  expect(readFileSync(ledgerPath, 'utf8')).toBe(before);
}, { timeout: 30000 });

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  project.cleanup();
});
