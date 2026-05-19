#!/usr/bin/env bun

import { mkdirSync, rmSync, writeFileSync, existsSync, copyFileSync, unlinkSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import checkpointGateRule from '../infrastructure/enforcement/rules/checkpoint-gate';
import { setCheckpointGate, getCheckpointGate, readHookState } from '../infrastructure/hook-state';
import { approvePbnGate } from '../../skills/admin-pbn-approve/scripts/resolve-gate';
import { rejectPbnGate } from '../../skills/admin-pbn-reject/scripts/resolve-gate';
import { stableJsonForHash } from '../infrastructure/hash-canonical';

const rootStateMdPath = join('.spec', 'orchestrator', 'state.md');
const statePath = join('.spec', 'workspaces', 'seo', 'orchestrator', '.hook-state.json');
const stateMdPath = join('.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
const backupStatePath = `${statePath}.pbn-backup`;
const backupStateMdPath = `${stateMdPath}.pbn-backup`;
const backupRootStateMdPath = `${rootStateMdPath}.pbn-backup`;
const networkId = 'fixture-network-2026-q2';
const networkRoot = join('.spec', 'workspaces', 'seo', 'deliverables', 'seo', 'satellite-network', networkId);

let passed = 0;
let failed = 0;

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

function writeStateMd(): void {
  mkdirSync(dirname(rootStateMdPath), { recursive: true });
  writeFileSync(rootStateMdPath, `---
mode: direct
workspace: seo
---

# Root State
`, 'utf8');
  mkdirSync(dirname(stateMdPath), { recursive: true });
  writeFileSync(stateMdPath, `---
mode: blueprint
blueprint: satellite-network
phase: network-human-gate
current_phase_index: 14
active_skill:
---

# State
`, 'utf8');
  require('../infrastructure/paths').resetWorkspaceCache();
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

function backup(): void {
  if (existsSync(statePath)) copyFileSync(statePath, backupStatePath);
  if (existsSync(stateMdPath)) copyFileSync(stateMdPath, backupStateMdPath);
  if (existsSync(rootStateMdPath)) copyFileSync(rootStateMdPath, backupRootStateMdPath);
}

function restore(): void {
  rmSync(networkRoot, { recursive: true, force: true });
  if (existsSync(backupStatePath)) {
    copyFileSync(backupStatePath, statePath);
    unlinkSync(backupStatePath);
  } else {
    rmSync(statePath, { force: true });
  }
  if (existsSync(backupStateMdPath)) {
    copyFileSync(backupStateMdPath, stateMdPath);
    unlinkSync(backupStateMdPath);
  } else {
    rmSync(stateMdPath, { force: true });
  }
  if (existsSync(backupRootStateMdPath)) {
    copyFileSync(backupRootStateMdPath, rootStateMdPath);
    unlinkSync(backupRootStateMdPath);
  } else {
    rmSync(rootStateMdPath, { force: true });
  }
  rmSync(`${statePath}.lock`, { force: true });
  require('../infrastructure/paths').resetWorkspaceCache();
}

async function test(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    restore();
    writeFixture();
    writeStateMd();
    await fn();
    passed += 1;
    console.log(`  PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}`);
    console.log(`    ${(error as Error).message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

console.log('\nPBN Approve Trust Boundary Tests\n');
backup();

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

restore();
console.log(`\nResults: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
