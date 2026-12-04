// three-theme-network.test.ts: theme-owned-research-plan done-criterion 4.
//
// The three-theme test network (three-theme-network/) holds three info sites
// on competing narrow themes, one planted short, with hand-planted sourced
// observations and a test-authored record-to-theme map (theme-map.json,
// design B13). The recording under three-theme-network/recording/ was made by
// .claude/workflow/scripts/record-topic-ownership.ts (one paid session that
// followed discovery/topic-ownership); this test replays it with no model
// call through the real build-pools.ts and network-plan.
//
// Map rule: a core or sibling-only record passes only on its listed site
// (and the judgment must give it to that site); a no-site record passes only
// unowned; an `either` record passes on any of its listed sites or unowned.
// Records the session found are not in the map; recording/accepted-records.json
// lists each with the site it was accepted for, read for meaning at review.

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sha256, stableJsonForHash } from '../../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../../../skills/_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../lib/network-paths';
import { main as buildPoolsMain } from '../../../../skills/arch-discover-providers/scripts/build-pools';
import { buildProviders } from '../../../../skills/arch-discover-providers/scripts/build-providers';
import { runInit } from '../../../../skills/arch-plan-satellite-network/scripts/init';
import { runPlan } from '../../../../skills/arch-plan-satellite-network/scripts/network-plan';
import { memoryHostingLedger } from '../../../../skills/_shared/libraries/hosting-ledger/index';
import { previewSiteDraws, type PreviewArgs } from '../../../../skills/_shared/scripts/site-draws';
import { writeAllEligible } from '../../../../skills/arch-discover-providers/test/fit-helpers';
import { frozenBinding } from '../../../../skills/arch-discover-providers/test/ownership-helpers';

const NETWORK_ROOT = resolve(import.meta.dir, 'three-theme-network');
const RECORDING = join(NETWORK_ROOT, 'recording');
const NOW = '2026-11-13T00:00:00.000Z';
const RECORD_KINDS = new Set(['topic_hub', 'article', 'topn_list', 'comparison']);

type MapClass = 'core' | 'sibling' | 'either' | 'none';
interface MapEntry { record_id: string; class: MapClass; sites: string[]; filler_candidate?: boolean }
interface ThemeMap { short_site: string; records: MapEntry[] }
interface Row { site_id: string; record_ids: string[]; qa_topics: string[]; qa_question_slugs: string[] }
interface Ownership { _schema_version: '1.0.0'; binding: Record<string, string>; sites: Row[] }
interface Observations { network_id: string; page_records: Array<{ slug: string; page_kind: string; group: string }>; [key: string]: unknown }

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

const config = readJson<{ network_id: string; sites: Array<{ site_id: string; site_type: string }> }>(join(NETWORK_ROOT, 'control', 'satellite-network-config.json'));
const NETWORK_ID = config.network_id;
const themeMap = readJson<ThemeMap>(join(NETWORK_ROOT, 'theme-map.json'));
const planted = readJson<Observations>(join(NETWORK_ROOT, '00-network', 'pool-observations.json'));

const project = createTempProjectRoot('three-theme-network-');
afterAll(() => project.cleanup());
const controlRoot = join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
const artifactRoot = join(project.root, 'seo/satellite-network', NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const net00 = join(artifactRoot, '00-network');

// Stages the network with the given observations; nothing is built yet.
function stage(observations: Observations): void {
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  if (networkControlRoot(NETWORK_ID) !== controlRoot || networkArtifactRoot(NETWORK_ID) !== artifactRoot) {
    throw new Error('temp project root does not host the resolved network roots');
  }
  cpSync(join(NETWORK_ROOT, 'control'), controlRoot, { recursive: true, force: true });
  mkdirSync(net00, { recursive: true });
  writeFileSync(join(net00, 'pool-observations.json'), JSON.stringify(observations, null, 2) + '\n');
  const providerObservations = readJson<unknown>(join(NETWORK_ROOT, '00-network', 'provider-observations.json'));
  writeFileSync(join(net00, 'provider-observations.json'), JSON.stringify(providerObservations, null, 2) + '\n');
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(buildProviders(providerObservations as never, readJson(configPath) as never, { minProviders: 8 }) as never), 'utf8');
}

async function build(ownership?: string): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00, ...(ownership === undefined ? [] : ['--ownership', ownership])],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

// The hand-written About titles freeze after the plain build, as
// discovery/about-titles does.
async function freezeTitles(): Promise<void> {
  let stderr = '';
  // research-worker-commands cutover: the script refuses path arguments
  // outside the project root, so the research input is staged inside net00.
  const titlesInput = join(net00, 'about-titles-research.json');
  cpSync(join(NETWORK_ROOT, '00-network', 'about-titles-research.json'), titlesInput);
  const code = await buildPoolsMain(['--about-titles', titlesInput, '--network-config', configPath, '--output-dir', net00], () => undefined, (chunk) => { stderr += chunk; });
  expect(code, 'title freeze: ' + stderr).toBe(0);
}

function replayObservations(): Observations {
  const appended = readJson<Record<string, unknown[]>>(join(RECORDING, 'appended-observations.json'));
  const merged: Observations = { ...planted };
  for (const [key, entries] of Object.entries(appended)) {
    if (key === 'network_id') continue;
    merged[key] = [...(planted[key] as unknown[]), ...entries];
  }
  return merged;
}

// Every place a record sits that the map does not allow.
function mapViolations(placement: Map<string, string[]>): string[] {
  const out: string[] = [];
  for (const entry of themeMap.records) {
    const holders = placement.get(entry.record_id) ?? [];
    for (const site of holders) {
      if (entry.class === 'none') out.push(entry.record_id + ' (no-site) sits on ' + site);
      else if (!entry.sites.includes(site)) out.push(entry.record_id + ' (' + entry.class + ' of ' + entry.sites.join('/') + ') sits on ' + site);
    }
  }
  return out;
}

function ownedPlacement(ownership: Ownership): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const row of ownership.sites) for (const id of row.record_ids) out.set(id, [...(out.get(id) ?? []), row.site_id]);
  return out;
}

test('criterion 4 setup: the map covers every planted record, holds each class, and the planted short theme stays short under the group fill test', async () => {
  const plantedIds = planted.page_records.map((entry) => entry.slug);
  expect(themeMap.records.map((entry) => entry.record_id).sort()).toEqual([...plantedIds].sort());
  for (const site of config.sites) {
    expect(themeMap.records.some((entry) => entry.class === 'core' && entry.sites[0] === site.site_id), 'a core record for ' + site.site_id).toBe(true);
  }
  expect(themeMap.records.some((entry) => entry.class === 'sibling')).toBe(true);
  expect(themeMap.records.some((entry) => entry.class === 'either' && entry.sites.length === 2)).toBe(true);
  expect(themeMap.records.some((entry) => entry.class === 'none' && entry.filler_candidate === true), 'a nearest-related filler candidate for the short theme').toBe(true);

  // Group fill test: the short site owns every planted record the map lets it
  // own; the others own the rest of what the map lets them own. The real
  // owned build must still name the short site short.
  stage(planted);
  const plain = await build();
  expect(plain.code, 'the planted stock builds without ownership: ' + plain.stderr).toBe(0);
  await freezeTitles();
  const short = themeMap.short_site;
  const allowed = (entry: MapEntry, site: string): boolean => entry.class !== 'none' && entry.sites.includes(site);
  const rows: Row[] = config.sites.map((site) => ({
    site_id: site.site_id,
    record_ids: themeMap.records.filter((entry) => site.site_id === short ? allowed(entry, short) : allowed(entry, site.site_id) && !allowed(entry, short)).map((entry) => entry.record_id),
    qa_topics: [],
    qa_question_slugs: []
  }));
  const path = join(net00, 'planting-check-ownership.json');
  writeFileSync(path, JSON.stringify({ _schema_version: '1.0.0', binding: frozenBinding(configPath, net00), sites: rows }, null, 2) + '\n');
  const owned = await build(path);
  expect(owned.code, 'the short theme must stay short: ' + owned.stdout + owned.stderr).toBe(1);
  expect(owned.stderr).toContain('POOL_DRAWS_FAILED');
  expect(owned.stderr).toContain(short + ':');
});

// Skipped by operator decision (2026-11-14): the committed recording is bound to the pre-6c95d9205d config, so this replay
// needs a new paid capture. The paid re-record is deferred and the operator will check it live.
test.skip('criterion 4: the recording replayed through the real pool build and network-plan plans only owned topic pages and meets the record-to-theme map', async () => {
  for (const file of ['appended-observations.json', 'topic-ownership-judgments.json', 'accepted-records.json', 'receipt.json', 'meta.json']) {
    expect(existsSync(join(RECORDING, file)), 'recording/' + file).toBe(true);
  }
  stage(replayObservations());
  const plain = await build();
  expect(plain.code, 'the replayed stock builds: ' + plain.stderr).toBe(0);
  await freezeTitles();
  const judgmentsPath = join(RECORDING, 'topic-ownership-judgments.json');
  const owned = await build(judgmentsPath);
  expect(owned.code, 'the owned build and its prospective draw pass: ' + owned.stderr).toBe(0);
  const ownership = readJson<Ownership>(join(net00, 'pools', 'topic-ownership.json'));

  expect(mapViolations(ownedPlacement(ownership))).toEqual([]);
  const placement = ownedPlacement(ownership);
  const unownedCore = themeMap.records.filter((entry) => (entry.class === 'core' || entry.class === 'sibling') && !(placement.get(entry.record_id) ?? []).includes(entry.sites[0]));
  expect(unownedCore.map((entry) => entry.record_id), 'core and sibling-only records belong to their site').toEqual([]);

  const plantedIds = new Set(planted.page_records.map((entry) => entry.slug));
  const shortRow = ownership.sites.find((row) => row.site_id === themeMap.short_site) as Row;
  expect(shortRow.record_ids.filter((id) => !plantedIds.has(id)).length, 'the short site owns at least one record that was not planted').toBeGreaterThan(0);
  const accepted = readJson<Array<{ record_id: string; site_id: string | null }>>(join(RECORDING, 'accepted-records.json'));
  const found = replayObservations().page_records.map((entry) => entry.slug).filter((id) => !plantedIds.has(id));
  expect(accepted.map((entry) => entry.record_id).sort()).toEqual([...found].sort());
  for (const entry of accepted) {
    expect(placement.get(entry.record_id) ?? [], entry.record_id + ' sits where it was accepted').toEqual(entry.site_id === null ? [] : [entry.site_id]);
  }

  const hosting = memoryHostingLedger();
  await hosting.ensureSchema();
  const infra = readJson<{ infrastructure?: { cf_hosting_pool?: Array<{ cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }> } }>(configPath);
  for (const entry of infra.infrastructure?.cf_hosting_pool ?? []) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'fixture', ?)",
      [entry.account_id, entry.cf_hosting_label, entry.account_id_env, entry.api_token_env, NOW]
    );
  }
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, { hosting, networkKey: 'fixture/repo/' + NETWORK_ID, earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) });
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  for (const row of ownership.sites) {
    const pages = readJson<{ pages: Array<{ page_kind: string; record_id?: string }> }>(join(artifactRoot, row.site_id, '03-ia', 'sitemap.json')).pages;
    const outside = pages.filter((page) => RECORD_KINDS.has(page.page_kind) && !row.record_ids.includes(page.record_id as string)).map((page) => page.record_id);
    expect(outside, row.site_id + ' planned topic pages outside its owned set').toEqual([]);
  }
}, 120000);

test("criterion 4 break: today's theme-blind generator over the same stock fails the same map", async () => {
  stage(replayObservations());
  expect((await build()).code).toBe(0);
  await freezeTitles();
  const raw = readJson<PreviewArgs['config']>(configPath);
  // live: true is the path a live network keeps: the draw with no ownership.
  const preview = await previewSiteDraws({
    config: { ...raw, dilutor_count_range: raw.dilutor_count_range ?? { min: 0, max: 0 }, per_site_overrides: raw.per_site_overrides ?? [] },
    config_hash: sha256(stableJsonForHash(readJson(configPath) as never)),
    artifact_root: artifactRoot,
    ledger: null,
    live: true
  });
  const placement = new Map<string, string[]>();
  for (const site of preview.sites) {
    expect(site.status, site.site_id + ' draws').toBe('drawn');
    for (const page of site.sitemap?.pages ?? []) {
      if (RECORD_KINDS.has(page.page_kind)) placement.set(page.record_id as string, [...(placement.get(page.record_id as string) ?? []), site.site_id]);
    }
  }
  expect(mapViolations(placement).length, 'the theme-blind draw must break the map').toBeGreaterThan(0);
});
