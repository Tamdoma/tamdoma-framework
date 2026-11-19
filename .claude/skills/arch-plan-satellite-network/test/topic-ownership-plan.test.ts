// topic-ownership-plan.test.ts: theme-owned-research-plan done-criteria 1
// and 6 at the network-plan CLI, on the pilot-trials plumbing snapshot (an
// init-only, not-live network whose pools hold no ownership record).
//
// Criterion 1: a not-live plan without a bound record stops before any plan
// file is written, with its own code per outcome, and names the research
// invocation (or, on a recorded plan, the route that has not arrived); a
// network with a deployed site or an unresolved deploy attempt is not asked.
// Criterion 6: the same frozen ownership with its id lists reordered gives a
// byte-identical plan for the same seed and --now.

import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { TopicOwnership, TopicOwnershipRow } from '../../../workspaces/seo/satellite-network/lib/topic-ownership';
import { previewSiteDraws } from '../../_shared/scripts/site-draws';
import { runPlan } from '../scripts/network-plan';
import { writeAllEligible } from '../../arch-discover-providers/test/fit-helpers';
import { frozenBinding, readFrozenStock, wholeKindRows, writeBoundOwnership, writeRawOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { seedPilotAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';

const NETWORK_ID = 'fixture-network-2026-q1';
const NOW = '2026-11-13T00:00:00.000Z';
const SNAPSHOT_FILES = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files');
const PLAN_CLI = resolve(import.meta.dir, '../scripts/network-plan.ts');
const TOPIC_KINDS = new Set(['topic_hub', 'article', 'topn_list', 'comparison', 'topic_cluster', 'question_detail']);

const project = createTempProjectRoot('topic-ownership-plan-');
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
  // The committed snapshot may carry its own frozen ownership (criterion 3);
  // these cases start from a network without one.
  rmSync(join(net00, 'pools', 'topic-ownership.json'), { force: true });
}

function treeHashes(root: string, skip: (rel: string) => boolean = () => false): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      const rel = relative(root, full).split(sep).join('/');
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile() && !skip(rel)) {
        out.set(rel, sha256(readFileSync(full).toString('utf8').split(artifactRoot).join('ROOT').split(controlRoot).join('ROOT')));
      }
    }
  };
  walk(root);
  return out;
}

function planCli(): { status: number | null; stderr: string } {
  const result = spawnSync(process.execPath, [PLAN_CLI, '--config', configPath, '--control-root', controlRoot, '--artifact-root', artifactRoot, '--now', NOW], {
    encoding: 'utf8',
    env: { ...process.env }
  });
  return { status: result.status, stderr: result.stderr };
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

function readLedger(): NetworkLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
}

// Runs the refused plan and checks the refusal names its code and that the
// artifact tree holds exactly the bytes it held before the run.
function expectRefusedBeforeWrite(code: string, mention: string): string {
  const before = treeHashes(artifactRoot);
  const result = planCli();
  expect(result.status, 'the plan must exit 1, stderr: ' + result.stderr).toBe(1);
  expect(result.stderr).toContain(code);
  expect(result.stderr).toContain(mention);
  const after = treeHashes(artifactRoot);
  expect([...after.entries()], 'no plan file may be written before the refusal').toEqual([...before.entries()]);
  return result.stderr;
}

test('criterion 1: a not-live network with no recorded plan and no ownership record stops with TOPIC_OWNERSHIP_MISSING naming the research invocation', () => {
  stage();
  const stderr = expectRefusedBeforeWrite('TOPIC_OWNERSHIP_MISSING', 'arch-discover-providers');
  expect(stderr).toContain('topic-ownership');
});

test('criterion 1: a stale ownership record stops with TOPIC_OWNERSHIP_STALE before any plan file', () => {
  stage();
  const bound = writeBoundOwnership(configPath, net00);
  writeRawOwnership(net00, { ...bound, binding: { ...bound.binding, page_records_sha256: sha256('other stock') } });
  expectRefusedBeforeWrite('TOPIC_OWNERSHIP_STALE', 'page_records');
});

test('criterion 1: an unreadable ownership record stops with TOPIC_OWNERSHIP_UNREADABLE before any plan file', () => {
  stage();
  mkdirSync(join(net00, 'pools'), { recursive: true });
  writeFileSync(join(net00, 'pools', 'topic-ownership.json'), '{ not json', 'utf8');
  expectRefusedBeforeWrite('TOPIC_OWNERSHIP_UNREADABLE', 'topic-ownership.json');
});

test('criterion 1: an invalid ownership record (a config site without a row) stops with TOPIC_OWNERSHIP_INVALID before any plan file', () => {
  stage();
  const bound = writeBoundOwnership(configPath, net00);
  writeRawOwnership(net00, { ...bound, sites: bound.sites.filter((row) => row.site_id !== 'site-3') });
  expectRefusedBeforeWrite('TOPIC_OWNERSHIP_INVALID', 'site-3');
});

test('criterion 1: a not-live network with a recorded plan and no ownership record stops naming the planned-network research invocation', async () => {
  stage();
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  expect(readLedger().phase_log.some((entry) => entry.phase === 'network-plan' && entry.status === 'completed')).toBe(true);
  rmSync(join(net00, 'pools', 'topic-ownership.json'));
  const stderr = expectRefusedBeforeWrite('TOPIC_OWNERSHIP_MISSING', 'build-pools.ts --pages plan');
  expect(stderr).toContain('discovery/topic-ownership');
  expect(stderr).not.toContain('predeploy-topic-stock-refresh');
});

test('criterion 1: a network with a deployed site is never asked for ownership; the plan halts as before (PLAN_NETWORK_LIVE)', async () => {
  stage();
  await markDeployed('site-1');
  const result = planCli();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('PLAN_NETWORK_LIVE');
  expect(result.stderr).not.toContain('TOPIC_OWNERSHIP');
});

test('criterion 1: a network with an unresolved deploy attempt is never asked for ownership; the plan halts as before (PLAN_NETWORK_LIVE)', () => {
  stage();
  mkdirSync(join(artifactRoot, 'site-2', '09-deploy'), { recursive: true });
  writeFileSync(join(artifactRoot, 'site-2', '09-deploy', 'deploy_pending.json'), '{}\n');
  const result = planCli();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('PLAN_NETWORK_LIVE');
  expect(result.stderr).not.toContain('TOPIC_OWNERSHIP');
});

test('criterion 1: the shared preview of a live network draws without an ownership record', async () => {
  stage();
  await markDeployed('site-1');
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as Parameters<typeof previewSiteDraws>[0]['config'];
  const preview = await previewSiteDraws({
    config: { ...config, dilutor_count_range: config.dilutor_count_range ?? { min: 0, max: 0 }, per_site_overrides: config.per_site_overrides ?? [] },
    config_hash: sha256(stableJsonForHash(JSON.parse(readFileSync(configPath, 'utf8')) as never)),
    artifact_root: artifactRoot,
    ledger: readLedger()
  });
  expect(preview.sites.map((site) => [site.site_id, site.status])).toEqual(preview.sites.map((site) => [site.site_id, 'drawn']));
});

// Criterion 6 support: whole-kind ownership minus one article the
// unconstrained plan selects from a group with surplus stock, so the owned
// plan must differ from a plan that ignores ownership.
async function ownershipWithoutOneSelectedArticle(): Promise<{ rows: TopicOwnershipRow[]; dropped: string }> {
  stage();
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const pages = (JSON.parse(readFileSync(join(artifactRoot, 'site-3', '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ page_kind: string; record_id?: string; group?: string }> }).pages;
  const stock = readFrozenStock(net00);
  const articles = pages.filter((page) => page.page_kind === 'article');
  const dropped = articles.find((page) => {
    const inGroup = stock.records.filter((entry) => entry.page_kind === 'article' && entry.group === page.group).length;
    return inGroup > articles.filter((other) => other.group === page.group).length + 2;
  })?.record_id;
  if (dropped === undefined) throw new Error('no selected article sits in a group with surplus stock');
  stage();
  const rows = wholeKindRows(configPath, net00).map((row) => ({ ...row, record_ids: row.record_ids.filter((id) => id !== dropped) }));
  return { rows, dropped };
}

async function ownedPlan(record: TopicOwnership): Promise<{ files: Map<string, string>; outputHashes: string[]; topical: Map<string, string[]> }> {
  stage();
  writeRawOwnership(net00, record);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const files = treeHashes(artifactRoot, (rel) => rel.startsWith('00-network/'));
  const outputHashes = readLedger().phase_log.filter((entry) => entry.phase === 'network-plan' && entry.status === 'completed').map((entry) => entry.output_hash);
  const topical = new Map<string, string[]>(['site-1', 'site-2', 'site-3', 'site-4'].map((siteId) => [
    siteId,
    (JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ page_kind: string; slug: string; record_id?: string; group?: string }> }).pages
      .filter((page) => TOPIC_KINDS.has(page.page_kind))
      .map((page) => page.page_kind === 'topic_cluster' ? 'qa_topic:' + page.group : page.page_kind === 'question_detail' ? 'qa_question:' + page.slug : 'record:' + page.record_id)
  ]));
  return { files, outputHashes, topical };
}

function ownedKeys(row: TopicOwnershipRow): Set<string> {
  return new Set([
    ...row.record_ids.map((id) => 'record:' + id),
    ...row.qa_topics.map((id) => 'qa_topic:' + id),
    ...row.qa_question_slugs.map((id) => 'qa_question:' + id)
  ]);
}

test('criterion 6: the same frozen ownership with its id lists reordered gives a byte-identical plan for the same seed and --now', async () => {
  const { rows, dropped } = await ownershipWithoutOneSelectedArticle();
  const binding = frozenBinding(configPath, net00);
  const ordered: TopicOwnership = { _schema_version: '1.0.0', binding, sites: rows };
  const reordered: TopicOwnership = {
    _schema_version: '1.0.0',
    binding,
    sites: [...rows].reverse().map((row) => ({
      site_id: row.site_id,
      record_ids: [...row.record_ids].reverse(),
      qa_topics: [...row.qa_topics].reverse(),
      qa_question_slugs: [...row.qa_question_slugs].reverse()
    }))
  };
  const first = await ownedPlan(ordered);
  for (const row of rows) {
    const owned = ownedKeys(row);
    const outside = (first.topical.get(row.site_id) ?? []).filter((key) => !owned.has(key));
    expect(outside, row.site_id + ' planned topic pages outside its owned set').toEqual([]);
  }
  expect(first.topical.get('site-3') ?? [], 'the dropped article must not be planned').not.toContain('record:' + dropped);
  const second = await ownedPlan(reordered);
  expect([...second.files.entries()]).toEqual([...first.files.entries()]);
  expect(second.outputHashes).toEqual(first.outputHashes);
});
