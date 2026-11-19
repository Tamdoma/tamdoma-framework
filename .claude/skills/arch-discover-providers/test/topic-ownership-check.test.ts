// topic-ownership-check.test.ts: theme-owned-research-plan done-criterion 2
// at the build-pools.ts CLI. On a not-live network `--check --pages plan`
// answers exit 4 (a resume request) while the frozen ownership record is
// missing or bound to other stock, and passes the ownership check once a
// matching record is frozen. A live network's --check is not asked.
// Staged from the pilot-trials plumbing snapshot (init-only ledger, frozen
// pools, bound eligibility and facts).

import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { writeBoundOwnership, writeRawOwnership } from './ownership-helpers';
import { seedPilotAboutTitles } from './about-titles-helpers';

const NETWORK_ID = 'fixture-network-2026-q1';
const NOW = '2026-11-13T00:00:00.000Z';
const SNAPSHOT_FILES = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files');
const BUILD_POOLS = resolve(import.meta.dir, '../scripts/build-pools.ts');

const project = createTempProjectRoot('topic-ownership-check-');
afterAll(() => project.cleanup());
const controlRoot = join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
const artifactRoot = join(project.root, 'seo/satellite-network', NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const net00 = join(artifactRoot, '00-network');

function stage(): void {
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  if (networkControlRoot(NETWORK_ID) !== controlRoot || networkArtifactRoot(NETWORK_ID) !== artifactRoot) {
    throw new Error('temp project root does not host the resolved network roots: ' + networkControlRoot(NETWORK_ID));
  }
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  cpSync(join(SNAPSHOT_FILES, '.spec/workspaces/seo/satellite-network', NETWORK_ID), controlRoot, { recursive: true });
  cpSync(join(SNAPSHOT_FILES, 'seo/satellite-network', NETWORK_ID), artifactRoot, { recursive: true });
  seedPilotAboutTitles(net00);
  rmSync(join(net00, 'pools', 'topic-ownership.json'), { force: true });
}

function check(): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [BUILD_POOLS, '--network-config', configPath, '--output-dir', net00, '--check', '--pages', 'plan'], {
    encoding: 'utf8',
    env: { ...process.env }
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

async function markDeployed(siteId: string): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [...ledger.phase_log, {
      phase: '09-deploy', site_id: siteId, started_at: NOW, completed_at: NOW, status: 'completed',
      input_hash: 'e'.repeat(64), output_hash: 'f'.repeat(64), deliverables: [], error: null
    }]
  }));
}

test('criterion 2: a not-live --check with no frozen ownership record answers exit 4 MISSING topic-ownership.json', () => {
  stage();
  const result = check();
  expect(result.status, 'stdout: ' + result.stdout + ' stderr: ' + result.stderr).toBe(4);
  expect(result.stdout).toContain('MISSING topic-ownership.json');
});

test('criterion 2: a not-live --check with an ownership record bound to other stock answers exit 4 STALE topic-ownership.json', () => {
  stage();
  const bound = writeBoundOwnership(configPath, net00);
  writeRawOwnership(net00, { ...bound, binding: { ...bound.binding, qa_questions_sha256: sha256('other stock') } });
  const result = check();
  expect(result.status, 'stdout: ' + result.stdout + ' stderr: ' + result.stderr).toBe(4);
  expect(result.stdout).toContain('STALE topic-ownership.json');
});

test('criterion 2: a not-live --check passes the ownership check once a matching record is frozen', () => {
  stage();
  writeBoundOwnership(configPath, net00);
  const result = check();
  expect(result.stdout + result.stderr).not.toContain('topic-ownership');
  expect(result.stderr).not.toContain('TOPIC_OWNERSHIP');
  // Whole-kind ownership draws the snapshot's pages, so the remaining
  // verdicts are the snapshot's own (bound eligibility and facts or their
  // resume lines), never an ownership refusal.
  expect([0, 4]).toContain(result.status as number);
});

test('criterion 2: a live network --check is not asked for ownership and answers as it does with the record present', async () => {
  stage();
  await markDeployed('site-1');
  const without = check();
  expect(without.stdout + without.stderr).not.toContain('topic-ownership');
  expect(without.stderr).not.toContain('TOPIC_OWNERSHIP');
  writeBoundOwnership(configPath, net00);
  const withRecord = check();
  expect({ status: without.status, stdout: without.stdout }).toEqual({ status: withRecord.status, stdout: withRecord.stdout });
  expect(readFileSync(ledgerPath, 'utf8')).toContain('09-deploy');
});
