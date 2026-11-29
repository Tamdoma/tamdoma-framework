// about-titles-stage.ts: the pilot-trials network staged in a temp project
// root for the network-about-titles criterion tests. The snapshot is a
// pre-plan, not-live network with frozen pools and a topic ownership record;
// every site draws fresh on its first plan.

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { writeAllEligible } from './fit-helpers';
import { writeBoundOwnership } from './ownership-helpers';

export const NETWORK_ID = 'fixture-network-2026-q1';
export const NOW = '2026-10-17T00:00:00.000Z';
export const SITE_IDS = ['site-1', 'site-2', 'site-3', 'site-4'] as const;
// Hand-written network titles, none equal to a catalog about_title after
// normalization, so a draw that still reads the catalog shows up.
export const NETWORK_TITLES: Record<string, string> = {
  'site-1': 'Field Notes From The Repair Bench',
  'site-2': 'What We Check Before We Recommend',
  'site-3': 'Questions Our Readers Keep Bringing',
  'site-4': 'Where Our Comparisons Come From'
};

const SNAPSHOT_FILES = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files');

export interface StagedNetwork {
  root: string;
  controlRoot: string;
  artifactRoot: string;
  configPath: string;
  ledgerPath: string;
  net00: string;
  titlesPath: string;
}

export function createStage(prefix: string): StagedNetwork & { cleanup: () => void } {
  const project = createTempProjectRoot(prefix);
  const controlRoot = join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifactRoot = join(project.root, 'seo/satellite-network', NETWORK_ID);
  const net00 = join(artifactRoot, '00-network');
  return {
    root: project.root,
    controlRoot,
    artifactRoot,
    configPath: join(controlRoot, 'satellite-network-config.json'),
    ledgerPath: join(controlRoot, 'ledger.json'),
    net00,
    titlesPath: join(net00, 'pools', 'about-titles.json'),
    cleanup: project.cleanup
  };
}

// Restages the snapshot and binds topic ownership. Bun shares one process
// across test files, so the project root env is re-asserted per stage.
export function stage(net: StagedNetwork): void {
  process.env.CLAUDE_PROJECT_DIR = net.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(net.root, '.spec');
  resetRepoRootCache();
  if (networkControlRoot(NETWORK_ID) !== net.controlRoot || networkArtifactRoot(NETWORK_ID) !== net.artifactRoot) {
    throw new Error('temp project root does not host the resolved network roots: ' + networkControlRoot(NETWORK_ID));
  }
  rmSync(net.controlRoot, { recursive: true, force: true });
  rmSync(net.artifactRoot, { recursive: true, force: true });
  cpSync(join(SNAPSHOT_FILES, '.spec/workspaces/seo/satellite-network', NETWORK_ID), net.controlRoot, { recursive: true });
  cpSync(join(SNAPSHOT_FILES, 'seo/satellite-network', NETWORK_ID), net.artifactRoot, { recursive: true });
  // research-sourced-facts: the re-recorded snapshot ships the session's own
  // frozen about-titles.json; the stage must start without the file so the
  // missing-file verdicts and the refusal tests' writes-nothing assertions
  // mean what they did before the re-record. Tests write the file themselves.
  rmSync(join(net.net00, 'pools', 'about-titles.json'), { force: true });
  writeBoundOwnership(net.configPath, net.net00);
}

export function writeTitles(path: string, titles: Record<string, string>): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stableJsonForHash({ titles } as never), 'utf8');
}

// Fresh plans need fit evidence bound to the drawn pages, so titles go in
// before the eligibility seed.
export async function seedEligible(net: StagedNetwork): Promise<void> {
  await writeAllEligible(net.configPath, net.net00, net.ledgerPath, NOW);
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export function configHash(net: StagedNetwork): string {
  return sha256(stableJsonForHash(readJson<unknown>(net.configPath) as never));
}

export function readLedger(net: StagedNetwork): NetworkLedger {
  return readJson<NetworkLedger>(net.ledgerPath);
}

// Turns a planned network live with one open update cycle over `members`.
// `keep` sites get a deployed snapshot of their planned tree, so the next
// plan keeps their recorded persona; members without one draw fresh.
export async function goLive(net: StagedNetwork, members: string[], keep: string[]): Promise<void> {
  for (const siteId of keep) {
    await publishSnapshot(NETWORK_ID, siteId, join(net.artifactRoot, siteId), {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(net.ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [...ledger.phase_log, {
      phase: '09-deploy',
      site_id: members[0],
      started_at: NOW,
      completed_at: NOW,
      status: 'completed',
      input_hash: 'e'.repeat(64),
      output_hash: 'f'.repeat(64),
      deliverables: [],
      error: null
    }]
  }));
  await updateNetworkLedger(net.ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: NOW,
    sites: members.map((siteId) => ({
      site_id: siteId,
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open' as const
    })),
    gate_intent: null
  }));
}
