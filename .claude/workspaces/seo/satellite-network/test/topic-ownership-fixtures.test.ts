// topic-ownership-fixtures.test.ts: theme-owned-research-plan done-criterion 3.
// The main test network and the pilot-trials snapshot each carry a
// hand-written ownership record in which every site owns its whole kind,
// frozen by the real build-pools.ts. The main network plans through the
// fixture runner's own steps with the same selected pages as before the leaf
// (PAGES_BEFORE_LEAF_SHA256, recorded by this test's projection at the leaf
// base 033322bc19 with the plan of that revision); the snapshot restores
// through restoreSnapshot's hash check and plans through network-plan.

import { afterAll, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { sha256 } from '../../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../../../skills/_shared/libraries/repo-paths';
import { restoreSnapshot } from '../../../../workflow/scripts/lib/satellite-trial';
import { runPlan } from '../../../../skills/arch-plan-satellite-network/scripts/network-plan';
import { writeAllEligible } from '../../../../skills/arch-discover-providers/test/fit-helpers';
import { PILOT_ABOUT_TITLES_RESEARCH } from '../../../../skills/arch-discover-providers/test/about-titles-helpers';
import { main as buildPoolsMain } from '../../../../skills/arch-discover-providers/scripts/build-pools';
import { execNetworkInit, execNetworkPlan, execPoolBuild, execProviderBuild, NETWORK_ID, seedRun, type Ctx } from './run-fixture-network';

const PAGES_BEFORE_LEAF_SHA256 = '1a58e3b560277276c5f1d66243fcfff17c4587ce4206a33fb105fd5fbeab268e';
const SITES = ['site-1', 'site-2', 'site-3', 'site-4'];
const TOPIC_KINDS = new Set(['topic_hub', 'article', 'topn_list', 'comparison', 'topic_cluster', 'question_detail']);
const FIXTURE_ROOT = resolve(import.meta.dir, 'fixture-network');
const SNAPSHOT_DIR = resolve(import.meta.dir, '../../../../workflow/scripts/fixtures/pilot-trials/snapshot');
const OWNERSHIP_REL = 'seo/satellite-network/' + NETWORK_ID + '/00-network/pools/topic-ownership.json';
const NOW = '2026-11-13T00:00:00.000Z';

interface Row { site_id: string; record_ids: string[]; qa_topics: string[]; qa_question_slugs: string[] }
interface Page { slug: string; page_kind: string; record_id?: string; group?: string }

const cleanups: Array<() => void> = [];
afterAll(() => { for (const cleanup of cleanups) cleanup(); });

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function sitemapPages(artifactRoot: string, siteId: string): Page[] {
  return readJson<{ pages: Page[] }>(join(artifactRoot, siteId, '03-ia', 'sitemap.json')).pages;
}

function topicalOutsideOwned(artifactRoot: string, rows: Row[]): string[] {
  return rows.flatMap((row) => sitemapPages(artifactRoot, row.site_id).filter((page) => TOPIC_KINDS.has(page.page_kind)).flatMap((page) => {
    const owned = page.page_kind === 'topic_cluster'
      ? row.qa_topics.includes(page.group as string)
      : page.page_kind === 'question_detail' ? row.qa_question_slugs.includes(page.slug) : row.record_ids.includes(page.record_id as string);
    return owned ? [] : [row.site_id + ' ' + page.page_kind + ' ' + page.slug];
  }));
}

function membership(rows: Row[]): Record<string, string[]> {
  return Object.fromEntries(rows.map((row) => [row.site_id, [...row.record_ids, ...row.qa_topics, ...row.qa_question_slugs].sort()]));
}

test('criterion 3: the main test network plans with its hand-written ownership and selects the same pages as before the leaf', async () => {
  const judgmentsPath = join(FIXTURE_ROOT, '00-network', 'topic-ownership-judgments.json');
  expect(existsSync(judgmentsPath), 'the main test network carries a hand-written ownership record').toBe(true);
  expect(readFileSync(join(FIXTURE_ROOT, 'README.md'), 'utf8')).toContain('topic-ownership-judgments.json');
  const project = createTempProjectRoot('topic-ownership-fixture-network-');
  cleanups.push(() => project.cleanup());
  const ctx: Ctx = {
    runRoot: project.root,
    artifactRoot: join(project.root, 'seo/satellite-network', NETWORK_ID),
    controlRoot: join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID),
    report: []
  };
  resetRepoRootCache();
  seedRun(ctx);
  await execNetworkInit(ctx);
  await execProviderBuild(ctx);
  await execPoolBuild(ctx);
  const frozen = join(ctx.artifactRoot, '00-network', 'pools', 'topic-ownership.json');
  expect(existsSync(frozen), 'the real pool build freezes the hand-written record').toBe(true);
  expect(membership(readJson<{ sites: Row[] }>(frozen).sites)).toEqual(membership(readJson<{ sites: Row[] }>(judgmentsPath).sites));
  await execNetworkPlan(ctx);
  const selected = SITES.map((siteId) => ({
    site_id: siteId,
    pages: sitemapPages(ctx.artifactRoot, siteId).map((page) => ({ slug: page.slug, page_kind: page.page_kind, record_id: page.record_id ?? null, group: page.group ?? null }))
  }));
  expect(sha256(JSON.stringify(selected))).toBe(PAGES_BEFORE_LEAF_SHA256);
  expect(topicalOutsideOwned(ctx.artifactRoot, readJson<{ sites: Row[] }>(frozen).sites)).toEqual([]);
}, 120000);

test('criterion 3: the pilot-trials snapshot restores through its hash check and plans through network-plan with its hand-written ownership', async () => {
  const manifest = readJson<{ files: Array<{ path: string }> }>(join(SNAPSHOT_DIR, 'manifest.json'));
  expect(manifest.files.map((entry) => entry.path), 'the manifest lists the frozen ownership record').toContain(OWNERSHIP_REL);
  expect(readFileSync(join(SNAPSHOT_DIR, 'README.md'), 'utf8')).toContain('topic-ownership');
  const consumer = mkdtempSync(join(tmpdir(), 'topic-ownership-snapshot-'));
  cleanups.push(() => rmSync(consumer, { recursive: true, force: true }));
  restoreSnapshot(consumer, SNAPSHOT_DIR);
  process.env.CLAUDE_PROJECT_DIR = consumer;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(consumer, '.spec');
  resetRepoRootCache();
  const controlRoot = join(consumer, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifactRoot = join(consumer, 'seo/satellite-network', NETWORK_ID);
  const configPath = join(controlRoot, 'satellite-network-config.json');
  // research-worker-commands cutover: the script refuses path arguments
  // outside the consumer root, so the research input is staged inside it.
  const titlesInput = join(artifactRoot, '00-network', 'about-titles-research.json');
  mkdirSync(join(artifactRoot, '00-network'), { recursive: true });
  copyFileSync(PILOT_ABOUT_TITLES_RESEARCH, titlesInput);
  const freezeErr: string[] = [];
  const freeze = await buildPoolsMain(['--about-titles', titlesInput, '--network-config', configPath, '--output-dir', join(artifactRoot, '00-network')], () => undefined, (chunk) => freezeErr.push(chunk));
  expect(freeze, 'title freeze: ' + freezeErr.join('')).toBe(0);
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), join(controlRoot, 'ledger.json'), NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const ledger = readJson<{ phase_log: Array<{ phase: string; status: string }> }>(join(controlRoot, 'ledger.json'));
  expect(ledger.phase_log.some((entry) => entry.phase === 'network-plan' && entry.status === 'completed')).toBe(true);
  expect(topicalOutsideOwned(artifactRoot, readJson<{ sites: Row[] }>(join(consumer, OWNERSHIP_REL)).sites)).toEqual([]);
}, 120000);
