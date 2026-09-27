import { mkdirSync, rmSync, writeFileSync, readFileSync, cpSync, symlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { afterAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';

const sourceRoot = resolve(__dirname, '../../..');
const nodeModulesRoot = dirname(dirname(require.resolve('js-yaml/package.json')));
const project = createTempProjectRoot('resolve-gate-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'seo'],
  ['extensions'],
  ['schemas'],
  ['skills', 'admin-satellite-approve'],
  ['skills', 'admin-satellite-reject']
]) {
  cpSync(
    join(sourceRoot, '.claude', ...subtree),
    join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}
symlinkSync(
  nodeModulesRoot,
  join(tempRoot, 'node_modules'),
  'junction'
);

const checkpointGateRule = require('../infrastructure/enforcement/rules/checkpoint-gate').default as typeof import('../infrastructure/enforcement/rules/checkpoint-gate').default;
const { setCheckpointGate, getCheckpointGate, readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { approveSatelliteGate } = require('../../skills/admin-satellite-approve/scripts/resolve-gate') as typeof import('../../skills/admin-satellite-approve/scripts/resolve-gate');
const { rejectSatelliteGate } = require('../../skills/admin-satellite-reject/scripts/resolve-gate') as typeof import('../../skills/admin-satellite-reject/scripts/resolve-gate');
const { stableJsonForHash } = require('../infrastructure/hash-canonical') as typeof import('../infrastructure/hash-canonical');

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
blueprint: satellite-network
phase: network-human-gate
current_phase_index: 15
phase_entered_at: 1750000000000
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
      blueprint: 'satellite-network',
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

test('approve clears gate and advances to domain purchase', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await approveSatelliteGate(networkId, '2026-05-11T00:00:00.000Z');
  expect(getCheckpointGate() === null, 'checkpoint gate should be cleared').toBe(true);
  const stateMd = readFileSync(stateMdPath, 'utf8');
  expect(stateMd.includes('phase: per-site-domain-purchase'), 'state should advance to domain purchase').toBe(true);
});

test('pending gate blocks domain purchase spawn', () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);
  expect(result.blocks.some((block) => block.code === 'checkpoint-gate'), 'expected checkpoint-gate block').toBe(true);
});

test('invalid extension selection blocks before checkpoint warning demotion', () => {
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: satellite-network
phase: network-human-gate
current_phase_index: 15
selected_extension_ids:
  - missing-extension
---

# State
`);
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });

  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);

  expect(result.blocks.some((block) => block.code === 'checkpoint-gate' && block.message.includes('Invalid extension selection')), 'expected invalid selection checkpoint block').toBe(true);
  expect(!result.warnings.some((warning) => warning.code === 'checkpoint-check-warning'), 'invalid selection must not enter checkpoint warning catch').toBe(true);
});

test('reject all leaves stopped gate active', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 15,
    skill: 'manual'
  });
  await rejectSatelliteGate(networkId, [], 'operator rejected network');
  expect(readHookState(true).checkpoint_gate?.status === 'stopped', 'gate should be stopped').toBe(true);
  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);
  expect(result.blocks.some((block) => block.code === 'checkpoint-stopped'), 'expected checkpoint-stopped block').toBe(true);
});
