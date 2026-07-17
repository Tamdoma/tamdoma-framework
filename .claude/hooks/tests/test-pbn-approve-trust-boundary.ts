#!/usr/bin/env bun

import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, cpSync, symlinkSync } from 'node:fs';
import * as os from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test as runTest, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

const sourceRoot = resolve(__dirname, '../../..');
const nodeModulesRoot = dirname(dirname(require.resolve('js-yaml/package.json')));
const originalCwd = process.cwd();
const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = mkdtempSync(join(os.tmpdir(), 'pbn-approve-trust-boundary-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
for (const subtree of [
  ['workspaces', 'seo'],
  ['extensions'],
  ['schemas'],
  ['skills', 'admin-pbn-approve'],
  ['skills', 'admin-pbn-reject']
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
process.chdir(tempRoot);

const checkpointGateRule = require('../infrastructure/enforcement/rules/checkpoint-gate').default as typeof import('../infrastructure/enforcement/rules/checkpoint-gate').default;
const { setCheckpointGate, getCheckpointGate, readHookState } = require('../infrastructure/hook-state') as typeof import('../infrastructure/hook-state');
const { approvePbnGate } = require('../../skills/admin-pbn-approve/scripts/resolve-gate') as typeof import('../../skills/admin-pbn-approve/scripts/resolve-gate');
const { rejectPbnGate } = require('../../skills/admin-pbn-reject/scripts/resolve-gate') as typeof import('../../skills/admin-pbn-reject/scripts/resolve-gate');
const { stableJsonForHash } = require('../infrastructure/hash-canonical') as typeof import('../infrastructure/hash-canonical');

const rootStateMdPath = join(tempRoot, '.spec', 'orchestrator', 'state.md');
const statePath = join(tempRoot, '.spec', 'workspaces', 'seo', 'orchestrator', '.hook-state.json');
const stateMdPath = join(tempRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
const networkId = 'fixture-network-2026-q2';
const networkRoot = join(tempRoot, '.spec', 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId);

function writeJson(path: string, value: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash(value as never), 'utf8');
}

function writeFixture(): void {
  writeJson(join(networkRoot, 'pbn-network-config.json'), {
    network_id: networkId,
    network_concurrency_cap: 3,
    strategy: {
      audit_evidence_ttl_days: 30
    }
  });
  writeJson(join(networkRoot, 'ledger.json'), {
    network_id: networkId,
    current_state: 'awaiting_approval',
    sites: [{ site_id: 'site-1', current_state: 'audited' }],
    phase_log: []
  });
  writeJson(join(networkRoot, '09-network', 'network-deploy-readiness.json'), {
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
current_phase_index: 14
active_skill:
---

# State
`);
}

function invocationForDomainPurchase(): Record<string, unknown> {
  return {
    tool: 'Task',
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

function cleanupFixture(): void {
  require('../infrastructure/paths').resetWorkspaceCache();
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }
  process.chdir(originalCwd);
  rmSync(tempRoot, { recursive: true });
}

async function test(name: string, fn: () => Promise<void> | void): Promise<void> {
  await runTest(name, async () => {
    resetFixture();
    writeFixture();
    writeStateMd();
    await fn();
  });
}

console.log('\nPBN Approve Trust Boundary Tests\n');

await test('approve clears gate and advances to domain purchase', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 14,
    skill: 'manual'
  });
  await approvePbnGate(networkId, '2026-05-11T00:00:00.000Z');
  assert(getCheckpointGate() === null, 'checkpoint gate should be cleared');
  const stateMd = readFileSync(stateMdPath, 'utf8');
  assert(stateMd.includes('phase: per-site-domain-purchase'), 'state should advance to domain purchase');
});

await test('pending gate blocks domain purchase spawn', () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 14,
    skill: 'manual'
  });
  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);
  assert(result.blocks.some((block) => block.code === 'checkpoint-gate'), 'expected checkpoint-gate block');
});

await test('invalid extension selection blocks before checkpoint warning demotion', () => {
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: satellite-network
phase: network-human-gate
current_phase_index: 14
selected_extension_ids:
  - missing-extension
---

# State
`);
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 14,
    skill: 'manual'
  });

  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);

  assert(result.blocks.some((block) => block.code === 'checkpoint-gate' && block.message.includes('Invalid extension selection')), 'expected invalid selection checkpoint block');
  assert(!result.warnings.some((warning) => warning.code === 'checkpoint-check-warning'), 'invalid selection must not enter checkpoint warning catch');
});

await test('reject all leaves stopped gate active', async () => {
  setCheckpointGate({
    blueprint: 'satellite-network',
    phase: 'network-human-gate',
    phaseIndex: 14,
    skill: 'manual'
  });
  await rejectPbnGate(networkId, [], 'operator rejected network');
  assert(readHookState(true).checkpoint_gate?.status === 'stopped', 'gate should be stopped');
  const result = checkpointGateRule.run(invocationForDomainPurchase() as never, { phase: 'pre' } as never);
  assert(result.blocks.some((block) => block.code === 'checkpoint-stopped'), 'expected checkpoint-stopped block');
});

cleanupFixture();
finish();
