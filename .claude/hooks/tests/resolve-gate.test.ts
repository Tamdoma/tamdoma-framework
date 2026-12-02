import { mkdirSync, rmSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import type { RuleResult } from '../types';
import type { GateApprovalProof } from '../infrastructure/hook-state';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';

const sourceRoot = resolve(__dirname, '../../..');
const nodeModulesRoot = dirname(dirname(require.resolve('js-yaml/package.json')));
const project = createTempProjectRoot('resolve-gate-');
const tempRoot = project.root;
// An installed project symlinks the whole .claude to the framework; the
// temp root mirrors that so spawned scripts resolve their relative imports.
symlinkSync(join(sourceRoot, '.claude'), join(tempRoot, '.claude'), 'junction');
symlinkSync(
  nodeModulesRoot,
  join(tempRoot, 'node_modules'),
  'junction'
);

const checkpointGateRule = require('../infrastructure/enforcement/rules/checkpoint-gate').default as typeof import('../infrastructure/enforcement/rules/checkpoint-gate').default;
const { setCheckpointGate, getCheckpointGate, readHookState, resolveCheckpointGate } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const RECORDED_INTENT = { kind: 'recorded_intent', recordedAt: '2026-05-11T00:00:00.000Z' } as const;
const { approveSatelliteGate, approveSatelliteGateFromIntent } = require('../../skills/admin-satellite-approve/scripts/resolve-gate') as typeof import('../../skills/admin-satellite-approve/scripts/resolve-gate');
const { rejectSatelliteGate } = require('../../skills/admin-satellite-reject/scripts/resolve-gate') as typeof import('../../skills/admin-satellite-reject/scripts/resolve-gate');
const { stableJsonForHash } = require('../infrastructure/hash-canonical') as typeof import('../infrastructure/hash-canonical');
const { parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const phaseIndex = (name: string): number => parseBlueprintPhases('seo/satellite-network-v2')!.findIndex((phase) => phase?.name === name);

const rootStateMdPath = join(tempRoot, '.spec', 'orchestrator', 'state.md');
const stateMdPath = join(tempRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
const networkId = 'fixture-network-2026-q2';
const { networkConfigPath, networkDeployReadinessPath, networkLedgerPath } = require('../../workspaces/seo/satellite-network/lib/network-paths') as typeof import('../../workspaces/seo/satellite-network/lib/network-paths');

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(): void {
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30
  }));
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.3.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'awaiting_approval',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + networkId + '/site-1',
      domain: null,
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
}

function writeWorkspaceStateMd(content: string): void {
  mkdirSync(dirname(stateMdPath), { recursive: true });
  writeFileSync(stateMdPath, content, 'utf8');
  require('../infrastructure/paths').resetWorkspaceCache();
}

function writeStateMd(): void {
  mkdirSync(dirname(rootStateMdPath), { recursive: true });
  writeFileSync(join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  writeFileSync(rootStateMdPath, `---
workspace: seo
---

# Root State
`, 'utf8');
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: satellite-network-v2
phase: network-human-gate
current_phase_index: ${phaseIndex('network-human-gate')}
phase_entered_at: 1750000000000
blueprint_bindings: {network_id: "${networkId}"}
active_skill:
---

# State
`);
}

function invocationForDomainPurchase(): Record<string, unknown> {
  return {
    tool: 'Agent',
    skillName: 'dev-cf-domain-purchase',
    taskPrompt: 'Phase: per-site-domain-purchase',
    handoff: {
      blueprint: 'satellite-network-v2',
      phase: 'per-site-domain-purchase',
      skill: 'dev-cf-domain-purchase'
    }
  };
}

function resetFixture(): void {
  rmSync(join(tempRoot, '.spec'), { recursive: true, force: true });
  require('../infrastructure/paths').resetWorkspaceCache();
}

beforeEach(() => {
  resetFixture();
  writeFixture();
  writeStateMd();
});

afterAll(() => {
  require('../infrastructure/paths').resetWorkspaceCache();
  project.cleanup();
});

// ---------- renderer-contract approval (brief-5) ----------
// A 0.4.0 ledger routes approveSatelliteGate through the reviewed-bytes
// branch: staged sites carry audited payload, build record, capture manifest,
// fresh schema-valid site reviews and the envelope before the gate is called.

const { networkArtifactRoot } = require('../../workspaces/seo/satellite-network/lib/network-paths') as typeof import('../../workspaces/seo/satellite-network/lib/network-paths');
const { buildRecordPath, buildRecordFileHash, currentBuildInputHashes, writeBuildRecord } = require('../../skills/_shared/libraries/build-record') as typeof import('../../skills/_shared/libraries/build-record');
const { treeHash } = require('../../skills/_shared/libraries/tree-hash') as typeof import('../../skills/_shared/libraries/tree-hash');
const { writeSiteReview } = require('../../skills/_shared/libraries/satellite-review-records') as typeof import('../../skills/_shared/libraries/satellite-review-records');
const { createHash } = require('node:crypto') as typeof import('node:crypto');

const sha256File = (p: string): string =>
  createHash('sha256').update(require('node:fs').existsSync(p) ? readFileSync(p) : Buffer.from('')).digest('hex');

const RENDERER_SITES = ['site-1', 'site-2'];
const REVIEW_REGIONS = ['chrome', 'main'] as const;

async function writeRendererSite(siteId: string): Promise<string> {
  const siteRoot = join(networkArtifactRoot(networkId), siteId);
  const dist = join(siteRoot, '07-build', 'dist');
  writeJson(join(siteRoot, '01-persona', 'persona.json'), { business_name: siteId });
  writeJson(join(siteRoot, '03-ia', 'sitemap.json'), {
    site_id: siteId,
    pages: [{ url_path: '/', page_kind: 'home' }]
  });
  writeJson(join(siteRoot, '02-schema', 'schema.json'), {});
  writeJson(join(siteRoot, '04-content', 'link-plan.json'), {});
  writeJson(join(siteRoot, '04-content', 'dilutors.json'), {});
  writeJson(join(siteRoot, '04-content', 'weave-manifest.json'), {});
  writeJson(join(siteRoot, '04-content', 'pages', 'home.json'), { url_path: '/' });
  writeJson(join(siteRoot, '05-design-system', 'tokens.yaml'), {});
  writeJson(join(siteRoot, '06-images', 'image-manifest.json'), {});
  writeJson(join(siteRoot, '07-build', 'variant-assignment.json'), {});
  require('node:fs').mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'index.html'), '<html><body>' + siteId + '</body></html>', 'utf8');
  const distHash = await treeHash(dist, []);
  await writeBuildRecord(siteRoot, {
    _schema_version: '1.0.0',
    site_id: siteId,
    renderer_version: '1.0.0',
    site_url: 'https://' + siteId + '.renderer.example',
    dist_tree_hash: distHash,
    input_hashes: await currentBuildInputHashes(siteRoot),
  });
  writeJson(join(siteRoot, '08-audit', 'per-site-comparison-payload.json'), {
    _schema_version: '3.1.0',
    source_artifact_hashes: { dist_tree_hash: distHash }
  });
  writeJson(join(siteRoot, '08-review', 'capture', 'manifest.json'), { site_id: siteId });
  return siteRoot;
}

async function writeRendererNetwork(domainModes: Record<string, 'new' | 'existing'> = {}): Promise<void> {
  rmSync(networkArtifactRoot(networkId), { recursive: true, force: true });
  const distHashes: Record<string, string> = {};
  for (const siteId of RENDERER_SITES) distHashes[siteId] = await treeHash(join(await writeRendererSite(siteId), '07-build', 'dist'), []);
  writeJson(networkLedgerPath(networkId), {
    _schema_version: '0.4.0',
    network_id: networkId,
    config_hash: 'hash',
    current_state: 'awaiting_approval',
    created_at: '2026-05-10T00:00:00.000Z',
    updated_at: '2026-05-10T00:00:00.000Z',
    sites: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog',
      current_state: 'audited',
      artifact_root: 'seo/satellite-network/' + networkId + '/' + siteId,
      domain: { mode: domainModes[siteId] ?? 'new', name: siteId + '.renderer.example', status: 'planned' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-05-10T00:00:00.000Z'
    })),
    phase_log: RENDERER_SITES.map((siteId) => ({
      phase: 'site-render',
      site_id: siteId,
      started_at: '2026-05-10T00:00:00.000Z',
      completed_at: '2026-05-10T00:00:00.000Z',
      status: 'completed',
      input_hash: 'recorded',
      output_hash: distHashes[siteId],
      deliverables: [],
      error: null
    })),
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
    update_cycles: []
  });
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30,
    sites: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      site_type: 'info_or_blog' as const,
      working_title: siteId,
      persona_angle: 'fixture',
      target_city: 'Tucson',
      region: 'AZ',
      target_keywords: ['fixture'],
      domain: { mode: domainModes[siteId] ?? ('new' as const), preferred_name: siteId + '.renderer.example' }
    }))
  }));
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: '2026-05-10T00:00:00.000Z'
  });
}

async function writeRendererReviews(overrides: { omitCoverageRegion?: string } = {}): Promise<void> {
  const roots: Record<string, string> = {};
  for (const siteId of RENDERER_SITES) roots[siteId] = join(networkArtifactRoot(networkId), siteId);
  const manifestHash = (siteId: string) => sha256File(join(roots[siteId], '08-review', 'capture', 'manifest.json'));
  for (const siteId of RENDERER_SITES) {
    await writeSiteReview(roots[siteId], {
      _schema_version: '1.0.0',
      site_id: siteId,
      build_record_hash: sha256File(buildRecordPath(roots[siteId])),
      dist_tree_hash: await treeHash(join(roots[siteId], '07-build', 'dist'), []),
      capture_manifest_hash: manifestHash(siteId),
      review_session_id: 'renderer-' + siteId,
      p1: [{ url_path: '/', width: 360, state: 'default', result: 'pass', evidence: [] }],
      result: 'pass',
      findings: []
    });
  }
  writeJson(join(networkArtifactRoot(networkId), '08-review', 'repairs.json'), {
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + networkId,
    units_per_batch: 10,
    gate_handoff_id: 'gate',
    repairs: [],
    review_results: RENDERER_SITES.map((siteId) => ({
      site_id: siteId,
      result: 'pass',
      evidence_path: siteId + '/08-review/site-review.json',
      build_record_hash: sha256File(buildRecordPath(roots[siteId])),
      dist_tree_hash: JSON.parse(readFileSync(join(roots[siteId], '08-review', 'site-review.json'), 'utf8')).dist_tree_hash as string,
      capture_manifest_hash: manifestHash(siteId)
    })),
    p2_coverage: REVIEW_REGIONS.filter((region) => region !== overrides.omitCoverageRegion).map((region) => ({
      sites: RENDERER_SITES,
      page_kind: 'home',
      region,
      covered_by: RENDERER_SITES[0]
    }))
  });
}

test('approve refuses a frozen 0.3.0 ledger and keeps the gate pending', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_REFUSED');
  expect(getCheckpointGate() !== null, 'checkpoint gate should stay pending on a refused ledger').toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { current_state: string };
  expect(ledger.current_state === 'awaiting_approval', 'refused approval must not change current_state').toBe(true);
});

async function runGateRule(): Promise<RuleResult> {
  const result = await checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);
  if (result === null) throw new Error('checkpoint-gate rule returned null');
  return result;
}

test('pending gate blocks domain purchase spawn', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  const result = await runGateRule();
  expect(result.blocks.some((block) => block.code === 'checkpoint-gate'), 'expected checkpoint-gate block').toBe(true);
});

test('invalid extension selection blocks before checkpoint warning demotion', async () => {
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: satellite-network-v2
phase: network-human-gate
current_phase_index: ${phaseIndex('network-human-gate')}
selected_extension_ids:
  - missing-extension
---

# State
`);
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });

  const result = await runGateRule();

  expect(result.blocks.some((block) => block.code === 'checkpoint-gate' && block.message.includes('Invalid extension selection')), 'expected invalid selection checkpoint block').toBe(true);
  expect(!result.warnings.some((warning) => warning.code === 'checkpoint-check-warning'), 'invalid selection must not enter checkpoint warning catch').toBe(true);
});

test('reject all leaves stopped gate active', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await rejectSatelliteGate(networkId, [], 'operator rejected network');
  expect(readHookState(true).checkpoint_gate?.status === 'stopped', 'gate should be stopped').toBe(true);
  const result = await runGateRule();
  expect(result.blocks.some((block) => block.code === 'checkpoint-stopped'), 'expected checkpoint-stopped block').toBe(true);
});

test('renderer approval binds to reviewed bytes and approves when fresh', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
  expect(getCheckpointGate() === null).toBe(true);
});

test('renderer approval records purchase_approval with planned names, accounts and caps', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as {
    purchase_approval?: {
      gate_handoff_id: string;
      max_network_spend: number;
      max_account_spend: number;
      sites: { site_id: string; name: string; mode: string; account_id: string }[];
    };
    gate_opened_at?: string;
  };
  expect(ledger.gate_opened_at === '2026-05-11T00:00:00.000Z', 'gate_opened_at written in the same update').toBe(true);
  const approval = ledger.purchase_approval;
  expect(approval !== undefined, 'purchase_approval recorded').toBe(true);
  expect(approval?.gate_handoff_id).toBe('gate');
  expect(approval?.max_network_spend).toBe(500);
  expect(approval?.max_account_spend).toBe(200);
  expect(approval?.sites.map((site) => site.site_id)).toEqual(RENDERER_SITES);
  expect(approval?.sites.map((site) => site.name)).toEqual(RENDERER_SITES.map((siteId) => siteId + '.renderer.example'));
  expect(approval?.sites.every((site) => site.mode === 'new' && site.account_id !== '')).toBe(true);
});

test('renderer approval halts PURCHASE_CAPS_MISSING when a new affected site is unready and no caps are passed', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT, { earlyCheck: alwaysOkEarlyCheck })).rejects.toThrow('PURCHASE_CAPS_MISSING');
  expect(getCheckpointGate() !== null, 'gate stays pending').toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { purchase_approval?: unknown; current_state: string };
  expect(ledger.purchase_approval === undefined, 'no approval written').toBe(true);
  expect(ledger.current_state === 'awaiting_approval', 'network state untouched').toBe(true);
});

test('renderer approval with every affected domain ready approves without caps and writes no purchase_approval', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { sites: { current_state: string; domain: { status: string } | null }[] };
  for (const site of ledger.sites) {
    site.current_state = 'domain_ready';
    if (site.domain !== null) site.domain.status = 'purchased';
  }
  writeJson(ledgerPath, ledger);
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, stampedApprovalProof());
  expect(getCheckpointGate() === null).toBe(true);
  const after = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { purchase_approval?: unknown; current_state: string };
  expect(after.purchase_approval === undefined, 'no purchase_approval when nothing needs purchasing').toBe(true);
  expect(after.current_state === 'approved').toBe(true);
});

test('frozen 0.3.0 approval refuses before caps handling and never writes purchase_approval', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_REFUSED');
  expect(getCheckpointGate() !== null).toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { purchase_approval?: unknown; current_state: string };
  expect(ledger.purchase_approval === undefined, 'refused approval writes no purchase_approval').toBe(true);
  expect(ledger.current_state === 'awaiting_approval').toBe(true);
});

test('renderer approval refuses when a dist byte changed after the envelope', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  const distFile = join(networkArtifactRoot(networkId), 'site-1', '07-build', 'dist', 'index.html');
  writeFileSync(distFile, readFileSync(distFile, 'utf8') + '<!-- post-review edit -->', 'utf8');
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_DIST_STALE');
  expect(getCheckpointGate() !== null).toBe(true);
});

test('renderer approval refuses when a build input changed after the review', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  const personaPath = join(networkArtifactRoot(networkId), 'site-1', '01-persona', 'persona.json');
  writeJson(personaPath, { edited: true });
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_BUILD_INPUTS_STALE');
  expect(getCheckpointGate() !== null).toBe(true);
});

test('renderer approval refusal of a blocked readiness names its halt code', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'blocked',
    halt_code: 'BUILD_INPUTS_STALE',
    network_audit_completed_at: '2026-05-11T00:00:00.000Z'
  });
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  try {
    await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT);
    throw new Error('approval accepted a blocked readiness');
  } catch (error) {
    const message = (error as Error).message;
    expect(message).toContain('SATELLITE_APPROVAL_BLOCKED');
    expect(message).toContain('BUILD_INPUTS_STALE');
  }
  expect(getCheckpointGate() !== null).toBe(true);
});

// ---------- audit-ttl-reader: the schema-default TTL resolves when the config omits it ----------

// Criterion 1: the shipped example config omits strategy.audit_evidence_ttl_days,
// so the gate must resolve the schema default (30) instead of multiplying
// undefined into NaN and passing every audit age. audit_completed is the
// fixture readiness stamp; each now is computed from it so the offsets stay
// exact whenever the file is edited.
const AUDIT_COMPLETED = '2026-05-10T00:00:00.000Z';
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAfterAudit = (days: number): string => new Date(Date.parse(AUDIT_COMPLETED) + days * DAY_MS).toISOString();

async function writeRendererNetworkWithoutTtl(): Promise<void> {
  await writeRendererNetwork();
  const configPath = networkConfigPath(networkId);
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { strategy: Record<string, unknown> };
  delete config.strategy.audit_evidence_ttl_days;
  writeJson(configPath, config);
}

test('an audit 31 days old with no configured TTL is refused naming 30 days; 29 days passes the TTL check', async () => {
  await writeRendererNetworkWithoutTtl();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  try {
    await approveSatelliteGate(networkId, daysAfterAudit(31), { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
    throw new Error('approval accepted an audit 31 days old under the 30-day schema default');
  } catch (error) {
    const message = (error as Error).message;
    expect(message).toContain('SATELLITE_APPROVAL_STALE_AUDIT');
    expect(message).toContain('ttl_days=30');
  }
  expect(getCheckpointGate() !== null, 'gate stays pending after the stale refusal').toBe(true);
  const ledgerAfterRefusal = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { current_state: string };
  expect(ledgerAfterRefusal.current_state, 'refusal never advances the network').toBe('awaiting_approval');

  await approveSatelliteGate(networkId, daysAfterAudit(29), { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
  expect(getCheckpointGate() === null, 'audit 29 days old passes the TTL check and the approval resolves').toBe(true);
});

test('a readiness whose network_audit_completed_at does not parse is refused, never passed', async () => {
  await writeRendererNetworkWithoutTtl();
  await writeRendererReviews();
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: 'not-a-timestamp'
  });
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  try {
    await approveSatelliteGate(networkId, daysAfterAudit(1), { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
    throw new Error('approval accepted an unparseable network_audit_completed_at');
  } catch (error) {
    expect((error as Error).message).toContain('SATELLITE_APPROVAL_STALE_AUDIT');
  }
  expect(getCheckpointGate() !== null, 'gate stays pending after the unparseable-timestamp refusal').toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { current_state: string };
  expect(ledger.current_state, 'refusal never advances the network').toBe('awaiting_approval');
});

test('renderer approval refuses without a review envelope', async () => {
  await writeRendererNetwork();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_REVIEW_ENVELOPE_INVALID');
});

test('renderer approval refuses on missing pair coverage', async () => {
  await writeRendererNetwork();
  await writeRendererReviews({ omitCoverageRegion: 'main' });
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT)).rejects.toThrow('SATELLITE_APPROVAL_P2_COVERAGE_MISSING');
});

// ---------- check.fix r1: pending-surface approval + caps validation ----------

function openGate(): void {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual'
  });
}

test('renderer approval writes purchase_approval without caps when only existing sites are pending', async () => {
  await writeRendererNetwork({ 'site-1': 'existing', 'site-2': 'existing' });
  await writeRendererReviews();
  openGate();
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, stampedApprovalProof());
  expect(getCheckpointGate() === null).toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as {
    purchase_approval?: { max_network_spend?: number; max_account_spend?: number; sites: { site_id: string; mode: string }[] };
  };
  const approval = ledger.purchase_approval;
  expect(approval !== undefined, 'approval written for pending existing sites').toBe(true);
  expect(approval?.sites.map((site) => site.site_id)).toEqual(RENDERER_SITES);
  expect(approval?.sites.every((site) => site.mode === 'existing')).toBe(true);
  expect(approval && !('max_network_spend' in approval) && !('max_account_spend' in approval), 'no caps fields on an existing-only approval').toBe(true);
});

test('renderer approval on a mixed surface with only existing pending still writes the approval without caps', async () => {
  await writeRendererNetwork({ 'site-1': 'existing' });
  await writeRendererReviews();
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { sites: { site_id: string; current_state: string; domain: { status: string } | null }[] };
  for (const site of ledger.sites) {
    if (site.site_id === 'site-2' && site.domain !== null) {
      site.current_state = 'domain_ready';
      site.domain.status = 'purchased';
    }
  }
  writeJson(ledgerPath, ledger);
  openGate();
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, stampedApprovalProof());
  const after = JSON.parse(readFileSync(ledgerPath, 'utf8')) as {
    purchase_approval?: { max_network_spend?: number; sites: { site_id: string; mode: string }[] };
  };
  expect(after.purchase_approval?.sites.map((site) => site.site_id), 'approval covers all needing sites, ready ones included').toEqual(RENDERER_SITES);
  expect(after.purchase_approval && !('max_network_spend' in after.purchase_approval), 'no caps when no pending site is new-mode').toBe(true);
});

test('renderer approval records operator-supplied caps on an existing-only surface', async () => {
  await writeRendererNetwork({ 'site-1': 'existing', 'site-2': 'existing' });
  await writeRendererReviews();
  openGate();
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 40, max_account_spend: 20 }, stampedApprovalProof());
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { purchase_approval?: { max_network_spend?: number; max_account_spend?: number } };
  expect(ledger.purchase_approval?.max_network_spend).toBe(40);
  expect(ledger.purchase_approval?.max_account_spend).toBe(20);
});

test('renderer approval rejects invalid caps programmatically without touching the ledger', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  for (const caps of [
    { max_network_spend: NaN, max_account_spend: 200 },
    { max_network_spend: 500, max_account_spend: -1 },
    { max_network_spend: 0, max_account_spend: 200 },
    { max_network_spend: Infinity, max_account_spend: 200 },
    { max_network_spend: 500 },
    {}
  ] as never[]) {
    openGate();
    await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', caps, RECORDED_INTENT)).rejects.toThrow('PURCHASE_CAPS_MISSING');
    const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { purchase_approval?: unknown; current_state: string };
    expect(ledger.purchase_approval === undefined, 'no approval written for ' + JSON.stringify(caps)).toBe(true);
    expect(ledger.current_state === 'awaiting_approval', 'network state untouched').toBe(true);
  }
});

// ---------- gate-approval-skill leaf: owning skill still resolves (criterion 3) ----------

test('approveSatelliteGate resolves an armed approval_skill gate, records caps, advances the phase, and records the owner as outcome origin', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual',
    approvalSkill: 'admin-satellite-approve'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, stampedApprovalProof(), { earlyCheck: alwaysOkEarlyCheck });
  expect(getCheckpointGate() === null, 'approval_skill gate resolved by the owning skill').toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as {
    purchase_approval?: { max_network_spend?: number; max_account_spend?: number };
    current_state: string;
  };
  expect(ledger.purchase_approval?.max_network_spend, 'caps recorded').toBe(500);
  expect(ledger.purchase_approval?.max_account_spend, 'caps recorded').toBe(200);
  expect(ledger.current_state).toBe('approved');
  const state = readFileSync(stateMdPath, 'utf8');
  expect(state.includes('phase: per-site-domain-purchase'), 'phase advanced past the gate').toBe(true);
  const outcomes = (readHookState(true).checkpoint_outcomes ?? {}) as Record<string, { outcome: string; origin: string; phase: string }>;
  const outcome = Object.values(outcomes).find((entry) => entry.phase === 'network-human-gate');
  expect(outcome?.outcome, 'approved outcome recorded').toBe('approved');
  expect(outcome?.origin, 'outcome names the owning skill as origin').toBe('admin-satellite-approve');
});

// ---------- renewal-at-approval: pre-caps quote print, totals caps, intent halt ----------

// Existing approvals with a pending new site pass an always-ok early check:
// the quote read stays a stub, exactly like run-fixture-network's runInit
// seam, so no test reaches Cloudflare.
const alwaysOkEarlyCheck = async () => ({ ok: true as const, verified: [], problems: [] as [] });

// Verified names mirror the recorded domain-check-available.json envelope
// (registration/renewal "11.17" USD, hand-written renewal variants stay
// hand-written per the fixture README). The seam returns these rows for
// every name the gate asks about.
type EarlyCall = { input: import('../../skills/dev-cf-domain-purchase/libraries/early-check').EarlyCheckInput };
const verifiedFor = (siteIds: string[], renewalCost = '11.17'): Array<{
  site_ids: string[];
  name: string;
  registration_cost: number;
  registration_cost_cents: number;
  renewal_cost: number;
  renewal_cost_cents: number;
  currency: string;
}> => siteIds.map((siteId) => {
  const registrationCents = Math.round(Number('11.17') * 100);
  const renewalCents = Math.round(Number(renewalCost) * 100);
  return {
    site_ids: [siteId],
    name: siteId + '.renderer.example',
    registration_cost: registrationCents / 100,
    registration_cost_cents: registrationCents,
    renewal_cost: renewalCents / 100,
    renewal_cost_cents: renewalCents,
    currency: 'USD'
  };
});
const earlyCheckStub = (result: {
  ok: true;
  verified: ReturnType<typeof verifiedFor>;
} | {
  ok: false;
  problems: Array<import('../../skills/dev-cf-domain-purchase/libraries/early-check').EarlyCheckProblem>;
}) => {
  const calls: EarlyCall[] = [];
  const earlyCheck = async (input: EarlyCall['input']) => {
    calls.push({ input });
    return result.ok
      ? { ok: true as const, verified: result.verified, problems: [] as [] }
      : { ok: false as const, verified: [], problems: result.problems };
  };
  return { earlyCheck, calls };
};

const captureStdout = async (run: () => Promise<unknown>): Promise<string> => {
  const original = process.stdout.write.bind(process.stdout);
  let text = '';
  process.stdout.write = ((chunk: unknown) => { text += String(chunk); return true; }) as typeof process.stdout.write;
  try {
    await run();
  } finally {
    process.stdout.write = original;
  }
  return text;
};

// A ledger site that is not on the config surface: affectedSites never names
// it, the review loop only iterates config.sites, and its purchase log still
// counts toward prior spend over all ledger site ids. (site-3 sits off the
// config's two-site list but matches the ledger's site id pattern.)
async function addPriorRegisteredSite(cost = '45'): Promise<void> {
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { sites: Record<string, unknown>[] };
  ledger.sites.push({
    site_id: 'site-3',
    site_type: 'info_or_blog',
    current_state: 'domain_ready',
    artifact_root: 'seo/satellite-network/' + networkId + '/site-3',
    domain: { mode: 'new', name: 'site-3.renderer.example', status: 'purchased' },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: '2026-05-10T00:00:00.000Z'
  });
  writeJson(ledgerPath, ledger);
  const dir = join(networkArtifactRoot(networkId), 'site-3', '08-domain');
  mkdirSync(dir, { recursive: true });
  writeJson(join(dir, 'purchase_log.json'), {
    _schema_version: '1.0.0',
    _purchase_run_id: 'run-prior-1',
    network_id: networkId,
    site_id: 'site-3',
    domain: 'site-3.renderer.example',
    cf_assigned_hosting_account_id: '00000000000000000000000000000001',
    slug_type: 'operator-supplied',
    status: 'registered',
    approval: { approved_at: '2026-05-01T00:00:00.000Z', approved_by: 'gate:prior', registration_cost: Number(cost), currency: 'USD' },
    phase_log: [{ phase: 'register', status: 'completed', timestamp: '2026-05-01T00:00:00.000Z' }]
  });
}

function writeLivePurchaseLogFile(siteId: string): void {
  const dir = join(networkArtifactRoot(networkId), siteId, '08-domain');
  mkdirSync(dir, { recursive: true });
  writeJson(join(dir, 'purchase_log.json'), {
    _schema_version: '1.0.0',
    _purchase_run_id: 'run-live-1',
    network_id: networkId,
    site_id: siteId,
    domain: siteId + '.renderer.example',
    cf_assigned_hosting_account_id: '00000000000000000000000000000001',
    slug_type: 'operator-supplied',
    status: 'registering',
    approval: { approved_at: '2026-05-01T00:00:00.000Z', approved_by: 'gate:x', registration_cost: 11.17, currency: 'USD' },
    phase_log: [{ phase: 'register', status: 'started', timestamp: '2026-05-10T00:00:00.000Z' }]
  });
}

test('a gate run without caps prints renewal quotes, prior spend and totals before halting PURCHASE_CAPS_MISSING', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  await addPriorRegisteredSite('45');
  openGate();
  const stub = earlyCheckStub({ ok: true, verified: verifiedFor(RENDERER_SITES, '25.00') });
  let thrown: Error | null = null;
  const text = await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT, { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error as Error;
    }
  });
  expect(thrown !== null && (thrown as Error).message.includes('PURCHASE_CAPS_MISSING'), 'expected PURCHASE_CAPS_MISSING, got: ' + String(thrown)).toBe(true);
  expect(getCheckpointGate() !== null, 'the gate stays unresolved').toBe(true);
  expect(stub.calls.length, 'the quote read ran once').toBe(1);
  const lines: string[] = text.split('\n');
  const accounts: Array<{ siteId: string; accountId: string; registrationTotal: number }> = [
    { siteId: 'site-1', accountId: '00000000000000000000000000000001', registrationTotal: 56.17 },
    { siteId: 'site-2', accountId: '00000000000000000000000000000002', registrationTotal: 11.17 }
  ];
  for (const { siteId, accountId, registrationTotal } of accounts) {
    const quote: string | undefined = lines.find((line) => line.startsWith(`quote: site_id=${siteId} `));
    expect(quote).toContain(`name=${siteId}.renderer.example `);
    expect(quote).toContain(`/${accountId} registration 11.17 renewal 25 USD`);
    const total: string | undefined = lines.find((line) => line.startsWith(`account ${accountId}:`));
    expect(total).toContain(`registration ${registrationTotal} USD, yearly renewal 25 USD`);
  }
  expect(text).toContain('prior registration spend: 45 USD');
  expect(text).toContain('registration total (prior spend included): 67.34 USD');
  expect(text).toContain('yearly renewal total: 50 USD');
  expect(text).toContain('auto-renew on');
  expect(text).toContain("today's registry quote");
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { purchase_approval?: unknown; current_state: string };
  expect(ledger.purchase_approval === undefined, 'no approval written').toBe(true);
  expect(ledger.current_state === 'awaiting_approval').toBe(true);
});

test('a pending new site with a live purchase log stays out of the gate quote read', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  writeLivePurchaseLogFile('site-1');
  openGate();
  const stub = earlyCheckStub({ ok: true, verified: verifiedFor(['site-2']) });
  let thrown: Error | null = null;
  await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT, { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error as Error;
    }
  });
  expect(thrown !== null && (thrown as Error).message.includes('PURCHASE_CAPS_MISSING'), 'caps are still required for the pending new set, got: ' + String(thrown)).toBe(true);
  const liveLogSet = stub.calls[0]?.input.liveLogSiteIds;
  expect(liveLogSet?.has('site-1'), 'the logged site id rides the live-log set').toBe(true);
  expect(liveLogSet?.has('site-2'), 'the unlogged pending site is not in the live-log set').toBe(false);
});

// B-F1 (mixed networks): an existing-mode site rides the same pending work
// set as a new one but must never cost a token read — adoption makes no
// Registrar call. The real checkEarlyDomains is wired in with a token
// reader that serves only account A and a fetcher that records the posted
// names, so the gate's pending-new narrowing is exercised end to end.
// site-2 carries no live purchase log, so before the fix it landed in the
// reader's account pass and failed the whole read on CF_PAGES_B_API_TOKEN;
// after the fix site-1's quote is read on account A and the adoption stays
// pending with no problem.
const { checkEarlyDomains } = require('../../skills/dev-cf-domain-purchase/libraries/early-check') as typeof import('../../skills/dev-cf-domain-purchase/libraries/early-check');
type SecretRead = import('../../skills/_shared/libraries/secret-env').SecretRead;
type StubResponse = import('../../skills/dev-cf-domain-purchase/libraries/domain-purchase-core').FetchLikeResponse;

test('a mixed network reads only the pending-new account token; a pending adoption costs no token', async () => {
  await writeRendererNetwork({ 'site-2': 'existing' });
  await writeRendererReviews();
  // Bind site-2 to account B on the ledger row so the pre-fix reader picks
  // B for it (unlabelled sites round-robin onto A and would hide the bug).
  const ledgerPath = networkLedgerPath(networkId);
  const bound = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { sites: Array<{ site_id: string; cf_hosting_label?: string; cf_account_id?: string }> };
  const existing = bound.sites.find((site) => site.site_id === 'site-2');
  if (existing === undefined) throw new Error('fixture site-2 missing');
  existing.cf_hosting_label = 'cf-pages-b';
  existing.cf_account_id = '00000000000000000000000000000002';
  writeJson(ledgerPath, bound);
  openGate();
  const tokensRead: string[] = [];
  const postedDomains: string[][] = [];
  const readToken = (envVar: string): SecretRead => {
    tokensRead.push(envVar);
    return envVar === 'CF_PAGES_A_API_TOKEN'
      ? { ok: true, value: 'token-a' }
      : { ok: false, envVar, remediation: '.env' };
  };
  const stubResponse = (status: number, body: unknown): StubResponse => ({
    status,
    ok: status >= 200 && status < 300,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    json: async () => body,
    headers: { get: () => null }
  });
  const fetcher = async (url: string, init: RequestInit): Promise<StubResponse> => {
    if (!url.includes('/registrar/domain-check')) {
      return stubResponse(404, { success: false, errors: [{ code: 404, message: 'no route' }] });
    }
    postedDomains.push((JSON.parse(String(init.body)) as { domains: string[] }).domains);
    return stubResponse(200, {
      result: {
        domains: [{
          name: 'site-1.renderer.example',
          registrable: true,
          tier: 'standard',
          pricing: { currency: 'USD', registration_cost: '11.17', renewal_cost: '25.00' }
        }]
      },
      success: true
    });
  };
  let thrown: Error | null = null;
  const text = await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', undefined, RECORDED_INTENT, {
        earlyCheck: (input) => checkEarlyDomains(input, { fetcher, readToken })
      });
    } catch (error) {
      thrown = error as Error;
    }
  });
  const halt = thrown as { message?: string } | null;
  expect(halt !== null && String(halt.message).includes('PURCHASE_CAPS_MISSING'), 'the quote read passes and caps are asked, got: ' + String(thrown)).toBe(true);
  expect(String(halt!.message).includes('CF_PAGES_B_API_TOKEN'), 'no token is demanded of the adoption-only account').toBe(false);
  expect(tokensRead, 'only the pending-new account token is read').toEqual(['CF_PAGES_A_API_TOKEN']);
  expect(postedDomains, 'only the pending new name is quoted').toEqual([['site-1.renderer.example']]);
  const quoted = text.split('\n').filter((line) => line.startsWith('quote: site_id='));
  expect(quoted, 'one quote line prints').toHaveLength(1);
  expect(quoted[0]).toContain('name=site-1.renderer.example ');
});

test('an early-check problem halts EARLY_CHECK_FAILED with no totals printed', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  openGate();
  const stub = earlyCheckStub({
    ok: false,
    problems: [{
      kind: 'missing_token',
      site_ids: ['site-1'],
      account_label: 'cf-pages-a',
      env_var: 'CF_PAGES_A_API_TOKEN',
      detail: 'env var CF_PAGES_A_API_TOKEN is unset or empty for account cf-pages-a'
    }]
  });
  let thrown: Error | null = null;
  const text = await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, RECORDED_INTENT, { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error as Error;
    }
  });
  const halt = thrown as { message?: string } | null;
  expect(halt !== null && String(halt.message).includes('EARLY_CHECK_FAILED'), 'expected EARLY_CHECK_FAILED, got: ' + String(thrown)).toBe(true);
  expect(String(halt!.message).includes('CF_PAGES_A_API_TOKEN'), 'the problem lines ride the halt').toBe(true);
  expect(getCheckpointGate() !== null, 'the gate stays unresolved').toBe(true);
  expect(!text.includes('registration') && !text.includes('renewal'), 'no totals print after an early-check problem, got: ' + text).toBe(true);
});

test('supplied but invalid caps halt PURCHASE_CAPS_MISSING before any quote read', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  const stub = earlyCheckStub({ ok: true, verified: verifiedFor(RENDERER_SITES) });
  for (const caps of [
    { max_network_spend: NaN, max_account_spend: 200 },
    { max_network_spend: 500, max_account_spend: -1 }
  ] as never[]) {
    openGate();
    await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', caps, RECORDED_INTENT, { earlyCheck: stub.earlyCheck })).rejects.toThrow('PURCHASE_CAPS_MISSING');
  }
  expect(stub.calls.length, 'the quote read never ran for invalid caps').toBe(0);
});

test('caps below the yearly renewal total halt NETWORK_TOTAL_SPEND_CAP_EXCEEDED naming yearly renewal; equal caps record approval', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  openGate();
  const stub = earlyCheckStub({ ok: true, verified: verifiedFor(RENDERER_SITES, '25.00') });
  let thrown: unknown = null;
  await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 30, max_account_spend: 30 }, RECORDED_INTENT, { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error;
    }
  });
  const halt = thrown as { message?: string; context?: Record<string, unknown> } | null;
  expect(halt !== null && String(halt.message).includes('NETWORK_TOTAL_SPEND_CAP_EXCEEDED'), 'expected NETWORK_TOTAL_SPEND_CAP_EXCEEDED, got: ' + String(thrown)).toBe(true);
  expect(String(halt!.message).includes('yearly renewal'), 'the renewal halt names yearly renewal').toBe(true);
  expect(halt!.context?.total_cost, 'the renewal total is named').toBeCloseTo(50, 2);
  expect(getCheckpointGate() !== null, 'the gate stays unresolved').toBe(true);

  const equal = earlyCheckStub({ ok: true, verified: verifiedFor(RENDERER_SITES, '25.00') });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 50, max_account_spend: 25 }, stampedApprovalProof(), { earlyCheck: equal.earlyCheck });
  expect(getCheckpointGate() === null, 'caps equal to the printed totals approve').toBe(true);
});

test('caps below the registration total including prior spend halt naming the registration total', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  await addPriorRegisteredSite('45');
  openGate();
  const stub = earlyCheckStub({ ok: true, verified: verifiedFor(RENDERER_SITES) });
  let thrown: unknown = null;
  await captureStdout(async () => {
    try {
      await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 60, max_account_spend: 500 }, RECORDED_INTENT, { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error;
    }
  });
  const halt = thrown as { message?: string; context?: Record<string, unknown> } | null;
  expect(halt !== null && String(halt.message).includes('NETWORK_TOTAL_SPEND_CAP_EXCEEDED'), 'expected NETWORK_TOTAL_SPEND_CAP_EXCEEDED, got: ' + String(thrown)).toBe(true);
  expect(halt!.context?.total_cost, 'the registration total (45 prior + 22.34) is named').toBeCloseTo(67.34, 2);
  expect(getCheckpointGate() !== null, 'the gate stays unresolved').toBe(true);
});

test('intent approval of a cycle with a pending new site halts PURCHASE_CAPS_MISSING naming the normal run, and the early check is never called', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  const networkRoot = networkArtifactRoot(networkId);
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { update_cycles: unknown[] };
  const intentSites = [] as Array<{ site_id: string; build_record_hash: string; dist_tree_hash: string }>;
  for (const siteId of RENDERER_SITES) {
    const siteRoot = join(networkRoot, siteId);
    intentSites.push({
      site_id: siteId,
      build_record_hash: await buildRecordFileHash(siteRoot),
      dist_tree_hash: await treeHash(join(siteRoot, '07-build', 'dist'), [])
    });
  }
  ledger.update_cycles = [{
    cycle_id: 'cycle-1',
    opened_at: '2026-05-11T00:00:00.000Z',
    sites: RENDERER_SITES.map((siteId) => ({ site_id: siteId, suggestions_sha256: 's', ideas: [], state: 'open', baseline: 'none' })),
    gate_intent: {
      recorded_at: '2026-05-11T00:00:00.000Z',
      reason: 'reject recorded',
      discard_sites: [],
      halt_sites: [],
      sites: intentSites
    }
  }];
  writeJson(ledgerPath, ledger);
  openGate();
  const stub = earlyCheckStub({ ok: true, verified: [] });
  let thrown: Error | null = null;
  await captureStdout(async () => {
    try {
      await approveSatelliteGateFromIntent(networkId, '2026-05-11T00:00:00.000Z', { earlyCheck: stub.earlyCheck });
    } catch (error) {
      thrown = error as Error;
    }
  });
  const halt = thrown as { message?: string } | null;
  expect(halt !== null && String(halt.message).includes('PURCHASE_CAPS_MISSING'), 'expected PURCHASE_CAPS_MISSING, got: ' + String(thrown)).toBe(true);
  expect(String(halt!.message).includes('normal run'), 'the halt names the normal run').toBe(true);
  expect(stub.calls.length, 'the early check is never called on the intent path').toBe(0);
  expect(getCheckpointGate() !== null, 'the gate stays unresolved').toBe(true);
});

test('a resolver refusal on an approval_skill gate leaves the gate and the ledger unchanged', async () => {
  await writeRendererNetwork();
  await writeRendererReviews();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual',
    approvalSkill: 'a-different-owner'
  });
  const before = readFileSync(networkLedgerPath(networkId), 'utf8');
  await expect(approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z', { max_network_spend: 500, max_account_spend: 200 }, RECORDED_INTENT, { earlyCheck: alwaysOkEarlyCheck })).rejects.toThrow('SATELLITE_APPROVAL_RESOLVE_REFUSED');
  expect(getCheckpointGate()?.status, 'refused gate stays awaiting').toBe('awaiting_user');
  expect(readFileSync(networkLedgerPath(networkId), 'utf8'), 'ledger untouched by a refused resolution').toBe(before);
  expect(Object.keys((readHookState(true).checkpoint_outcomes ?? {}) as Record<string, unknown>), 'refusal records no outcome').toHaveLength(0);
});

test('the legacy reject approve path resolves an armed approval_skill gate and records the rejecting script as origin', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual',
    approvalSkill: 'admin-satellite-approve'
  });
  runPrompt('approve with site-1 halted');
  readHookState(true);
  await rejectSatelliteGate(networkId, ['site-1'], 'operator rejected site-1');
  expect(getCheckpointGate() === null, 'legacy reject approve resolves the gate').toBe(true);
  const ledger = JSON.parse(readFileSync(networkLedgerPath(networkId), 'utf8')) as { sites: { site_id: string; current_state: string }[] };
  expect(ledger.sites.find((site) => site.site_id === 'site-1')?.current_state, 'named site halted').toBe('halted');
  const outcomes = (readHookState(true).checkpoint_outcomes ?? {}) as Record<string, { outcome: string; origin: string; phase: string }>;
  const outcome = Object.values(outcomes).find((entry) => entry.phase === 'network-human-gate');
  expect(outcome?.outcome, 'approved outcome recorded').toBe('approved');
  expect(outcome?.origin, 'outcome names the rejecting script as origin').toBe('admin-satellite-reject');
});

// ---------- gate-approval-one-rule: proof-required approval ----------

const PROMPT_HOOK = join(sourceRoot, '.claude', 'hooks', 'userprompt', 'userprompt-controls.ts');

function runPrompt(prompt: string): void {
  const reply = spawnSync('bun', [PROMPT_HOOK], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', session_id: 'resolve-gate-test', prompt }),
    env: { ...process.env },
    cwd: tempRoot,
    encoding: 'utf8',
    timeout: 30000
  });
  if (reply.status !== 0) throw new Error('prompt hook failed: ' + String(reply.stderr));
}

function stampedApprovalProof(): GateApprovalProof {
  runPrompt('approve the network');
  const gate = readHookState(true).checkpoint_gate;
  if (!gate?.prompt_stamp) {
    throw new Error('Expected the prompt hook to stamp the approval fixture');
  }
  return { kind: 'stamp', stampedGate: { ...gate, prompt_stamp: gate.prompt_stamp } };
}

// The CLI entry approves with the real wall clock, so the audit timestamp
// must sit inside the fixture's 30-day freshness window.
function refreshAuditNow(): void {
  writeJson(networkDeployReadinessPath(networkId), {
    overall_status: 'pass',
    network_audit_completed_at: new Date().toISOString()
  });
}

function markDomainsReady(): void {
  const ledgerPath = networkLedgerPath(networkId);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { sites: { current_state: string; domain: { status: string } | null }[] };
  for (const site of ledger.sites) {
    site.current_state = 'domain_ready';
    if (site.domain !== null) site.domain.status = 'purchased';
  }
  writeJson(ledgerPath, ledger);
}

test('the approve script refuses an unstamped gate and approves a stamped one', async () => {
  await writeRendererNetwork();
  markDomainsReady();
  await writeRendererReviews();
  refreshAuditNow();
  openGate();

  const unstamped = runGateCli([networkId]);
  expect(unstamped.exitCode === 0, 'unstamped approve must refuse').toBe(false);
  expect(readHookState(true).checkpoint_gate?.status, 'gate stays awaiting after the refusal').toBe('awaiting_user');

  runPrompt('approve the network');
  const stamped = runGateCli([networkId]);
  expect(stamped.exitCode, 'stamped approve resolves: ' + stamped.stderr).toBe(0);
  expect((readHookState(true).checkpoint_gate ?? null) === null, 'stamped approve clears the gate').toBe(true);
});

test('the reject script partial approve refuses an unstamped gate and approves a stamped one', () => {
  openGate();

  const unstamped = runRejectCli([networkId, 'operator rejected site-1', 'site-1']);
  expect(unstamped.exitCode === 0, 'unstamped partial approve must refuse').toBe(false);
  expect(readHookState(true).checkpoint_gate?.status, 'gate stays awaiting after the refusal').toBe('awaiting_user');

  runPrompt('approve with site-1 halted');
  const stamped = runRejectCli([networkId, 'operator rejected site-1', 'site-1']);
  expect(stamped.exitCode, 'stamped partial approve resolves: ' + stamped.stderr).toBe(0);
  expect((readHookState(true).checkpoint_gate ?? null) === null, 'stamped partial approve clears the gate').toBe(true);
});

test('the resolve refusal prints a runnable approve command, which resolves the stamped gate when run', async () => {
  await writeRendererNetwork();
  markDomainsReady();
  await writeRendererReviews();
  refreshAuditNow();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual',
    approvalSkill: 'admin-satellite-approve'
  });
  runPrompt('approve the network');

  const refusal = resolveCheckpointGate({
    action: 'approve',
    phase: 'network-human-gate',
    owner: 'a-different-owner',
    proof: { kind: 'recorded_intent', recordedAt: '2026-05-11T00:00:00.000Z' }
  });
  expect(refusal.status).toBe('invalid-gate');
  const message = refusal.status === 'invalid-gate' ? refusal.message : '';
  const line = message.split('\n').find((candidate) => candidate.startsWith('bun '));
  expect(line, 'the refusal prints the runnable command on its own line: ' + message).toBeDefined();
  expect(line!.includes('--max-'), 'the command line itself carries no caps placeholders').toBe(false);
  expect(line!.includes(`--env-file="${sourceRoot}/.env"`), 'the command carries the resolved framework env-file flag, quoted as one shell argument').toBe(true);
  expect(line!.includes('--env-file=.env '), 'the command carries the checkout env-file flag').toBe(true);
  expect(line!.includes('--env-file=.env.local'), 'the command carries the local env-file flag').toBe(true);
  expect(message.includes('--max-network-spend'), 'the refusal names the caps flags in prose').toBe(true);
  expect(message.includes('no caps first'), 'the refusal sends the operator through the quote read first').toBe(true);

  const ran = spawnSync(line!, { shell: true, env: { ...process.env }, cwd: tempRoot, encoding: 'utf8', timeout: 30000 });
  expect(ran.status, 'the printed command resolves the gate when run: ' + ran.stderr).toBe(0);
  expect((readHookState(true).checkpoint_gate ?? null) === null, 'the command cleared the stamped gate').toBe(true);
});

// F6: the formatter interpolates the framework checkout's absolute path into
// the emitted command, so a clone under a parent directory with spaces must
// still run as one shell argument. Loading the module through a symlinked
// root whose name contains a space with --preserve-symlinks puts the spaced
// path in import.meta.dir, mirroring a real consumer checkout.
test('the printed approve command runs when the framework checkout path contains a space', async () => {
  await writeRendererNetwork();
  markDomainsReady();
  await writeRendererReviews();
  refreshAuditNow();
  setCheckpointGate({
    blueprint: 'satellite-network-v2',
    phase: 'network-human-gate',
    phaseIndex: phaseIndex('network-human-gate'),
    skill: 'manual',
    approvalSkill: 'admin-satellite-approve'
  });
  runPrompt('approve the network');

  const spaced = join(tempRoot, 'framework with space');
  symlinkSync(sourceRoot, spaced, 'junction');
  const gateLiteral = { blueprint: 'satellite-network-v2', phase: 'network-human-gate', approval_skill: 'admin-satellite-approve' };
  const formatter = spawnSync('bun', [
    '--preserve-symlinks',
    '-e',
    `const m = await import(${JSON.stringify(join(spaced, '.claude', 'hooks', 'infrastructure', 'hook-state-checkpoint.ts'))}); console.log(m.formatCheckpointApprovalCommand(${JSON.stringify(gateLiteral)}, ${JSON.stringify({ network_id: networkId })}));`
  ], { env: { ...process.env }, cwd: tempRoot, encoding: 'utf8', timeout: 30000 });
  expect(formatter.status, 'the formatter loads through the spaced path: ' + formatter.stderr).toBe(0);
  const line = formatter.stdout.split('\n').find((candidate) => candidate.startsWith('bun '));
  expect(line, 'the formatter prints the runnable command on its own line: ' + formatter.stdout).toBeDefined();
  expect(line!.includes(`--env-file="${spaced}/.env"`), 'the spaced env-file path is one shell argument: ' + line).toBe(true);

  const ran = spawnSync(line!, { shell: true, env: { ...process.env }, cwd: tempRoot, encoding: 'utf8', timeout: 30000 });
  expect(ran.status, 'the printed command resolves the gate from a spaced framework path: ' + ran.stderr).toBe(0);
  expect((readHookState(true).checkpoint_gate ?? null) === null, 'the command cleared the stamped gate').toBe(true);
});

// CLI-level caps parsing (B-F1): bad flag shapes halt before any approval work.
const resolveGateScript = join(sourceRoot, '.claude', 'skills', 'admin-satellite-approve', 'scripts', 'resolve-gate.ts');
const runGateCli = (args: string[]): { exitCode: number; stderr: string } => {
  const proc = Bun.spawnSync(['bun', resolveGateScript, ...args], {
    cwd: sourceRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env }
  });
  return { exitCode: proc.exitCode, stderr: proc.stderr.toString() };
};

const rejectGateScript = join(sourceRoot, '.claude', 'skills', 'admin-satellite-reject', 'scripts', 'resolve-gate.ts');
const runRejectCli = (args: string[]): { exitCode: number; stderr: string } => {
  const proc = Bun.spawnSync(['bun', rejectGateScript, ...args], {
    cwd: sourceRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env }
  });
  return { exitCode: proc.exitCode, stderr: proc.stderr.toString() };
};

for (const [label, args] of [
  ['one flag alone', ['--max-network-spend', '100']],
  ['non-numeric value', ['--max-network-spend', 'abc', '--max-account-spend', '20']],
  ['lone flag without value', ['--max-network-spend']],
  ['lone account flag without value', ['--max-account-spend']],
  ['trailing flag without value', ['--max-network-spend', '100', '--max-account-spend']],
  ['negative value', ['--max-network-spend', '-5', '--max-account-spend', '20']],
  ['zero value', ['--max-network-spend', '0', '--max-account-spend', '20']]
] as const) {
  test('gate CLI halts PURCHASE_CAPS_MISSING on ' + label, () => {
    const proc = runGateCli([networkId, ...args]);
    expect(proc.exitCode === 0, 'expected non-zero exit').toBe(false);
    expect(proc.stderr.includes('PURCHASE_CAPS_MISSING'), 'stderr names the halt code').toBe(true);
  });
}
