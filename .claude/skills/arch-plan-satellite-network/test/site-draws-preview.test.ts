// site-draws-preview.test.ts: leaf page-draw-preview done-criteria.
// Proves the shared preview calculation (site-draws.ts) against the real
// plumbing fixture network (pilot-trials snapshot revision fcdfb5ae) and the
// planner's written outputs. Staging copies the snapshot's ledger/pool trees
// into a temp project root; every artifact path is normalized to ROOT before
// hashing because persona-log.json embeds the absolute artifact root.

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { PageRecord } from '../../../workspaces/seo/satellite-network/lib/page-records';
import { runPlan } from '../scripts/network-plan';
import { writeAllEligible } from '../../arch-discover-providers/test/fit-helpers';
import { writeBoundOwnership } from '../../arch-discover-providers/test/ownership-helpers';
import { seedDrawnAboutTitles, seedPilotAboutTitles } from '../../arch-discover-providers/test/about-titles-helpers';
import {
  previewSiteDraws,
  type DrawPreview,
  type SiteDrawResult
} from '../../_shared/scripts/site-draws';
import { CONTACT_FIELD_PROFILES, contactPairs } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { siteSeed } from '../scripts/init';
import { hashIndex } from '../../arch-define-entity/scripts/generate-persona';

const NETWORK_ID = 'fixture-network-2026-q1';
const NOW = '2026-10-17T00:00:00.000Z';
const SNAPSHOT_FILES = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files');
const BASELINE_PATH = resolve(import.meta.dir, 'fixtures/plumbing-plan-baseline.json');

const project = createTempProjectRoot('site-draws-preview-');
const controlRoot = join(project.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
const artifactRoot = join(project.root, 'seo/satellite-network', NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');

function stage(): void {
  // Bun shares one process across test files; each file's temp root rebinding
  // these vars and the cached repo root. Re-assert ours per stage.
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
  seedPilotAboutTitles(join(artifactRoot, '00-network'));
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'));
}

// The not-live plan draws only from a bound ownership record: rebind it after
// every config or pool write.
async function own(): Promise<void> {
  writeBoundOwnership(configPath, join(artifactRoot, '00-network'));
  await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'));
}

function configRaw(): Record<string, unknown> {
  return JSON.parse(readFileSync(configPath, 'utf8')) as Record<string, unknown>;
}

function configHash(): string {
  return sha256(stableJsonForHash(configRaw() as never));
}

function readLedger(): NetworkLedger {
  return JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
}

function artifactHashes(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (statSync(full).isFile()) {
        const rel = relative(root, full).split(sep).join('/');
        const normalized = readFileSync(full).toString('utf8').split(artifactRoot).join('ROOT').split(controlRoot).join('ROOT');
        out.set(rel, sha256(normalized));
      }
    }
  };
  walk(root);
  return out;
}

async function preview(ledger: NetworkLedger | null): Promise<DrawPreview> {
  return previewSiteDraws({
    config: configRaw() as never,
    config_hash: configHash(),
    artifact_root: artifactRoot,
    ledger
  });
}

// predeploy-replan-route: the replan routes on deploy evidence; a completed
// 09-deploy phase entry anchors a network as live without a snapshot.
async function markDeployed(siteId: string): Promise<void> {
  await updateNetworkLedger(ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [...ledger.phase_log, {
      phase: '09-deploy',
      site_id: siteId,
      started_at: NOW,
      completed_at: NOW,
      status: 'completed',
      input_hash: 'e'.repeat(64),
      output_hash: 'f'.repeat(64),
      deliverables: [],
      error: null
    }]
  }));
}

function siteEntry(result: DrawPreview, siteId: string): SiteDrawResult {
  const entry = result.sites.find((site) => site.site_id === siteId);
  if (entry === undefined) throw new Error('preview missing site ' + siteId);
  return entry;
}

type WrittenPersona = SiteDrawResult['persona_cell'];
interface WrittenSitemap { pages: Array<{ slug: string; display_title: string; record_id?: string }> }
interface WrittenDilutors { pages: Array<{ slug: string; dilutors: unknown[] }> }

function written<T>(siteId: string, rel: string): T {
  return JSON.parse(readFileSync(join(artifactRoot, siteId, rel), 'utf8')) as T;
}

// stageFitted restages the snapshot and seeds the eligibility artifact fresh
// plans require; updates skip the artifact, so seeding covers every run.
async function stageFitted(): Promise<void> {
  stage();
  await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
}

test('criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline', async () => {
  await stageFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as { hashes: Record<string, string> };
  const actual = artifactHashes(artifactRoot);
  const expectedKeys = Object.keys(baseline.hashes).sort();
  const actualKeys = [...actual.keys()].sort();
  expect(actualKeys, 'the written file set should match the baseline file set').toEqual(expectedKeys);
  for (const rel of expectedKeys) {
    expect(actual.get(rel), rel + ' should be byte-identical to the recorded baseline').toBe(baseline.hashes[rel]);
  }
  const entries = (readLedger().phase_log as Array<{ phase: string; status: string; site_id: string | null; deliverables: string[] }>)
    .filter((entry) => entry.phase === 'network-plan');
  // status-facts: one completed entry per covered site, each carrying only
  // its own site's deliverables.
  expect(entries.length === 4 && entries.every((entry) => entry.status === 'completed'), 'the run should append one completed network-plan entry per covered site').toBe(true);
  expect(new Set(entries.map((entry) => entry.site_id)).size === 4, 'each covered site records its own entry').toBe(true);
  for (const entry of entries) {
    const delivRel = entry.deliverables.map((path) => relative(artifactRoot, path).split(sep).join('/'));
    expect(delivRel.every((rel) => rel.startsWith(String(entry.site_id) + '/')), String(entry.site_id) + ' deliverables must name its own site').toBe(true);
    for (const rel of delivRel) {
      expect(baseline.hashes[rel] !== undefined, rel + ' should be a recorded plan output').toBe(true);
    }
  }
  const delivRel = entries.flatMap((entry) => entry.deliverables.map((path) => relative(artifactRoot, path).split(sep).join('/')));
  expect(new Set(delivRel).size === delivRel.length && delivRel.length > 0, 'deliverables should be a unique non-empty set').toBe(true);
});

test('criterion 2: preview draws equal the draws written by network-plan for the same inputs', async () => {
  await stageFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  const result = await preview(null);
  expect(result.status).toBe('certified');
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    const entry = siteEntry(result, siteId);
    expect(entry.status, siteId + ' should be drawn').toBe('drawn');
    const persona = written<NonNullable<WrittenPersona>>(siteId, '01-persona/persona.json');
    expect(entry.persona_cell, siteId + ' persona cell').toEqual({
      persona_id: persona.persona_id,
      brand_archetype: persona.brand_archetype,
      temperament: persona.temperament
    });
    expect(
      entry.business_name,
      siteId + ' preview business_name should equal the written persona business_name'
    ).toBe((persona as { business_name: string }).business_name);
    const sitemap = written<WrittenSitemap>(siteId, '03-ia/sitemap.json');
    // planSites retitles the drawn sitemap after the preview (snapshot carry
    // plus home business_name); apply the same rule to the preview sitemap,
    // then everything else must be byte-equal.
    const retitled = {
      ...entry.sitemap,
      pages: entry.sitemap!.pages.map((page) => ({
        ...page,
        display_title: page.slug === 'home' ? persona.business_name : page.display_title
      }))
    };
    expect(
      stableJsonForHash(retitled as never),
      siteId + ' drawn sitemap should equal the written sitemap modulo the plan-side retitle'
    ).toBe(stableJsonForHash(sitemap as never));
    const recordIds = sitemap.pages.map((page) => page.record_id).filter((id): id is string => id !== undefined);
    expect(
      entry.record_draws?.map((draw) => draw.record_id),
      siteId + ' record draws should equal the written sitemap record_ids'
    ).toEqual(recordIds);
    const dilutors = written<WrittenDilutors>(siteId, '04-content/dilutors.json');
    for (const page of dilutors.pages) {
      expect(
        entry.dilutor_counts?.[page.slug],
        siteId + ' page ' + page.slug + ' dilutor count should equal the written allocation'
      ).toBe(page.dilutors.length);
    }
  }
});

test('criterion 3: a pool too small for the second site fails with need/have, later sites blocked, network-plan still halts', async () => {
  stage();
  // Leave the total comparison count at or above the need so the failure is
  // group capacity, not pool size: one topn_list group keeps a single
  // comparison and every other comparison moves to a group no topn_list
  // record names, so no section combination can match two children.
  const poolPath = join(artifactRoot, '00-network', 'pools', 'page-records.json');
  const pool = JSON.parse(readFileSync(poolPath, 'utf8')) as { records: PageRecord[] };
  const topnGroups = new Set(pool.records.filter((record) => record.page_kind === 'topn_list').map((record) => record.group));
  let kept = false;
  pool.records = pool.records.map((record) => {
    if (record.page_kind !== 'comparison' || !topnGroups.has(record.group)) return record;
    if (!kept) {
      kept = true;
      return record;
    }
    return { ...record, group: 'spill-' + record.group };
  });
  writeFileSync(poolPath, JSON.stringify(pool, null, 2) + '\n');
  await own();

  const result = await preview(null);
  expect(siteEntry(result, 'site-1').status).toBe('drawn');
  const site2 = siteEntry(result, 'site-2');
  expect(site2.status).toBe('failed');
  expect(site2.failure?.code).toBe('PAGE_RECORD_GROUP_CAPACITY');
  expect(
    typeof site2.failure?.need === 'number' && typeof site2.failure.have === 'number' && (site2.failure.have as number) < (site2.failure.need as number),
    'the failure should carry need and have with have below need, got ' + JSON.stringify(site2.failure)
  ).toBe(true);
  for (const siteId of ['site-3', 'site-4']) {
    const entry = siteEntry(result, siteId);
    expect(entry.status, siteId + ' should be blocked, got ' + JSON.stringify(entry)).toBe('blocked');
    expect(entry.sitemap, siteId + ' blocked must not hold a computed sitemap').toBeUndefined();
  }

  let message = '';
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message.includes('PAGE_RECORD_GROUP_CAPACITY'), 'network-plan should still halt PAGE_RECORD_GROUP_CAPACITY, got: ' + message).toBe(true);
  const last = (readLedger().phase_log as Array<{ phase: string; status: string; site_id: string | null }>).at(-1);
  expect(last?.status === 'failed' && last.site_id === 'site-2', 'the failed entry should name site-2').toBe(true);
});

// network-distinct-slugs criterion 1 at real size: ten sites sharing the
// about slug pool emit ten distinct slugs per URL-slug kind — every held
// pick replaced by an unheld draw — and the written sitemaps match the
// preview verbatim. The about pool is cut to the summed need so the property
// can only hold through exclusion; other drawn pools are padded to their
// summed needs so no unrelated file halts the run.
test('network-distinct-slugs criterion 1: 10 cloned sites draw every URL-slug kind distinct across sites', async () => {
	stage();
	cloneDistinctSites(10);
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	// First pass sizes the pools to the summed needs the exclusion consumes.
	const sized = await preview(null);
	expect(sized.run_failures, 'sizing pass should certify, got ' + JSON.stringify(sized.run_failures)).toEqual([]);
	padDrawnPools(sized);
	writeFileSync(
		join(artifactRoot, '00-network', 'pools', 'slug-pools', 'about', 'default.json'),
		JSON.stringify({ slugs: Array.from({ length: 10 }, (_v, i) => 'about-clone-' + String(i)) }, null, 2) + '\n'
	);
	await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

	const holder = new Map<string, string>();
	for (const siteId of Array.from({ length: 10 }, (_v, i) => 'site-' + String(i + 1))) {
		const sitemap = written<WrittenSitemap>(siteId, '03-ia/sitemap.json');
		for (const page of sitemap.pages) {
			if (!URL_SLUG_KINDS.has(page.page_kind)) continue;
			const key = page.page_kind + '/' + page.slug;
			expect(
				holder.get(key),
				key + ' should be held by ' + siteId + ' alone; also held by ' + (holder.get(key) ?? 'nobody')
			).toBeUndefined();
			holder.set(key, siteId);
		}
	}

	// Preview and plan agree for the same inputs: a second preview over the
	// recorded artifacts emits the same (page_kind, slug) sequence per site.
	const result = await preview(readLedger());
	for (const siteId of Array.from({ length: 10 }, (_v, i) => 'site-' + String(i + 1))) {
		const entry = siteEntry(result, siteId);
		const sitemap = written<WrittenSitemap>(siteId, '03-ia/sitemap.json');
		const emitted = (entry.sitemap?.pages ?? []).map((page) => page.page_kind + '/' + page.slug);
		const committed = sitemap.pages.map((page) => page.page_kind + '/' + page.slug);
		expect(emitted, siteId + ' preview page sequence should equal the committed sitemap').toEqual(committed);
	}
});

// network-distinct-slugs criterion 3, slug-pool half: with ten sites drawing
// from a nine-slug about pool, the tenth site finds no unheld value and fails
// SLUG_POOL_TOO_SMALL naming the file; network-plan halts on the same site.
test('network-distinct-slugs criterion 3: a slug pool one short of the summed need halts naming the file', async () => {
	stage();
	cloneDistinctSites(10);
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	const sized = await preview(null);
	expect(sized.run_failures).toEqual([]);
	padDrawnPools(sized);
	writeFileSync(
		join(artifactRoot, '00-network', 'pools', 'slug-pools', 'about', 'default.json'),
		JSON.stringify({ slugs: Array.from({ length: 9 }, (_v, i) => 'about-clone-' + String(i)) }, null, 2) + '\n'
	);

	const result = await preview(null);
	const failed = result.sites.find((site) => site.status === 'failed');
	expect(failed?.site_id, 'exactly the tenth site should fail, got ' + JSON.stringify(failed)).toBe('site-10');
	expect(failed?.failure?.code).toBe('SLUG_POOL_TOO_SMALL');
	expect(
		failed?.failure?.detail,
		'the failure detail should name the pool file, got ' + JSON.stringify(failed?.failure)
	).toContain('slug-pools/about/default.json');
	expect(result.sites.filter((site) => site.status === 'failed').length).toBe(1);

	let message = '';
	try {
		await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	} catch (error) {
		message = (error as Error).message;
	}
	expect(message.includes('SLUG_POOL_TOO_SMALL'), 'network-plan should still halt SLUG_POOL_TOO_SMALL, got: ' + message).toBe(true);
});

// network-distinct-slugs criterion 3, neighborhoods half: site-1's recorded
// neighborhoods exhaust the shrunken tucson file, so the cloned partner's
// service_city picks have nothing unheld and fail NEIGHBORHOOD_POOL_TOO_SMALL
// naming the file.
test('network-distinct-slugs criterion 3: a neighborhoods file holding only peer-held names halts naming the file', async () => {
	stage();
	cloneSites(5);
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	const first = await preview(null);
	expect(first.run_failures).toEqual([]);
	const site1 = siteEntry(first, 'site-1');
	const drawn1 = (site1.sitemap?.pages ?? []).filter((page) => page.page_kind === 'service_city').length;
	expect(drawn1, 'site-1 should draw at least one service_city page').toBeGreaterThan(0);
	writeFileSync(
		join(artifactRoot, '00-network', 'pools', 'neighborhoods', 'tucson-az.json'),
		JSON.stringify({ neighborhoods: Array.from({ length: drawn1 }, (_v, i) => 'Fixture Neighborhood ' + String(i)) }, null, 2) + '\n'
	);

	const result = await preview(null);
	expect(siteEntry(result, 'site-1').status, 'site-1 should still draw under exclusion').toBe('drawn');
	const site5 = siteEntry(result, 'site-5');
	expect(site5.status, 'site-5 should fail, got ' + JSON.stringify(site5)).toBe('failed');
	expect(site5.failure?.code).toBe('NEIGHBORHOOD_POOL_TOO_SMALL');
	expect(
		site5.failure?.detail,
		'the failure detail should name the neighborhoods file, got ' + JSON.stringify(site5.failure)
	).toContain('neighborhoods/tucson-az.json');
});

test('criterion 4: the preview writes no file', async () => {
  stage();
  const before = new Map([
    ...[...artifactHashes(controlRoot).entries()].map(([rel, hash]) => ['control/' + rel, hash] as const),
    ...[...artifactHashes(artifactRoot).entries()].map(([rel, hash]) => ['artifact/' + rel, hash] as const)
  ]);
  await preview(null);
  const after = new Map([
    ...[...artifactHashes(controlRoot).entries()].map(([rel, hash]) => ['control/' + rel, hash] as const),
    ...[...artifactHashes(artifactRoot).entries()].map(([rel, hash]) => ['artifact/' + rel, hash] as const)
  ]);
  expect([...after.keys()].sort()).toEqual([...before.keys()].sort());
  for (const [rel, hash] of before) {
    expect(after.get(rel), rel + ' should be unchanged by the preview').toBe(hash);
  }
});

test('criterion 5: an update without its state inputs returns uncertified naming the missing input', async () => {
  await stageFitted();
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await markDeployed('site-1');
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: NOW,
    sites: [{ site_id: 'site-1', suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: [], state: 'open' }],
    gate_intent: null
  }));
  const certified = await preview(readLedger());
  expect(certified.status, 'an update with every state input present should be certified').toBe('certified');

  const peerPersona = join(artifactRoot, 'site-4', '01-persona', 'persona.json');
  rmSync(peerPersona);
  const result = await preview(readLedger());
  expect(result.status).toBe('uncertified');
  expect(
    result.missing_inputs.includes(peerPersona),
    'the uncertified result should name the missing peer persona, got ' + JSON.stringify(result.missing_inputs)
  ).toBe(true);
});

test('contact-form-profiles criterion 4: the catalog holds at least 16 profiles with unique field-name sets', () => {
	expect(CONTACT_FIELD_PROFILES.length).toBeGreaterThanOrEqual(16);
	const fieldSets = CONTACT_FIELD_PROFILES.map((profile) =>
		profile.fields.map((field) => field.id).sort().join(',')
	);
	expect(new Set(fieldSets).size).toBe(CONTACT_FIELD_PROFILES.length);
});

// Criterion 5 clone helper: config-shaped copies of site-1 named site-N with
// a unique name override so the business-name draw never exhausts at 16.
function cloneSites(count: number): void {
	const config = configRaw();
	const sites = config.sites as Array<Record<string, unknown>>;
	const template = sites[0];
	while (sites.length < count) {
		const n = sites.length + 1;
		sites.push({
			...template,
			site_id: 'site-' + String(n),
			business_name_override: 'Clone Fixture Business ' + String(n)
		});
	}
	writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}

// network-distinct-slugs clone helper: like cloneSites but with names the
// clash rule keeps apart — businessNamesClash flags pairs sharing prefix +
// suffix with <= 2 distinct words, so each name varies two word slots.
function cloneDistinctSites(count: number): void {
	const config = configRaw();
	const sites = config.sites as Array<Record<string, unknown>>;
	const template = sites[0];
	const first = ['Anchor', 'Basin', 'Copper', 'Dove', 'Ember', 'Fossil'];
	const last = ['Plumbing', 'Repairs', 'Services', 'Contracting', 'Supply', 'Works'];
	while (sites.length < count) {
		const n = sites.length + 1;
		sites.push({
			...template,
			site_id: 'site-' + String(n),
			business_name_override: first[n % first.length] + ' ' + last[Math.floor(n / first.length) % last.length] + ' ' + String(n)
		});
	}
	writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}

// Slugs whose pool value becomes the page's URL slug (the generator's
// URL_SLUG_POOL_KINDS) plus service_city neighborhoods: the sets a
// cross-site exclusion may not repeat.
const URL_SLUG_KINDS = new Set(['service', 'service_city', 'about', 'blog_post']);

// Summed-pool sizing for a cloned network: the exclusion consumes each pool
// file across sites, so a drawn file must cover every site's need. Sizes are
// read back from the first preview's emitted pages, never hand-computed.
function padDrawnPools(result: DrawPreview): void {
	const sums = new Map<string, number>();
	for (const site of result.sites) {
		if (site.status !== 'drawn' || site.sitemap === undefined) continue;
		const archetype = site.persona_cell?.brand_archetype;
		for (const page of site.sitemap.pages) {
			if (!URL_SLUG_KINDS.has(page.page_kind)) continue;
			const key = page.page_kind === 'service_city'
				? 'neighborhoods/' + (site.geography as { city: string; region: string }).city.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' + (site.geography as { region: string }).region.toLowerCase()
				: 'slug-pools/' + page.page_kind + '/' + (page.page_kind === 'about' ? 'default' : (archetype ?? 'default'));
			sums.set(key, (sums.get(key) ?? 0) + 1);
		}
	}
	const poolsDir = join(artifactRoot, '00-network', 'pools');
	for (const [rel, count] of sums) {
		const file = join(poolsDir, rel + '.json');
		const doc = JSON.parse(readFileSync(file, 'utf8')) as { slugs?: string[]; neighborhoods?: string[] };
		const list = doc.slugs ?? doc.neighborhoods ?? [];
		if (list.length >= count) continue;
		const stem = rel.split('/').slice(1).join('-');
		const padded = Array.from({ length: count }, (_v, i) =>
			doc.neighborhoods !== undefined ? 'Fixture Neighborhood ' + stem + ' ' + String(i) : stem + '-fixture-' + String(i));
		writeFileSync(file, JSON.stringify(doc.neighborhoods !== undefined ? { ...doc, neighborhoods: padded } : { ...doc, slugs: padded }, null, 2) + '\n');
	}
}

test('contact-form-profiles criterion 5: a network at the catalog ceiling draws every profile distinct', async () => {
	await stageFitted();
	cloneSites(CONTACT_FIELD_PROFILES.length);
	writeBoundOwnership(configPath, join(artifactRoot, '00-network'));
	await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'), { config: configRaw() as never, config_hash: configHash(), artifact_root: artifactRoot, ledger: null });
	const result = await preview(null);
	const drawn = result.sites.filter((entry) => entry.contact_pair !== undefined);
	expect(drawn.length).toBe(CONTACT_FIELD_PROFILES.length);
	const profiles = drawn.map((entry) => entry.contact_pair!.field_profile);
	expect(new Set(profiles).size).toBe(CONTACT_FIELD_PROFILES.length);
});

test('contact-form-profiles criterion 5: a network one site over the catalog refuses the draw and halts the plan', async () => {
	await stageFitted();
	cloneSites(CONTACT_FIELD_PROFILES.length + 1);
	// The cloned config is the planned network, so the staged ledger must
	// bind its hash: the config-drift guard runs before the capacity check.
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	const result = await preview(null);
	expect(
		result.run_failures.some((failure) => failure.code === 'CONTACT_PAIRS_EXHAUSTED'),
		'the preview should refuse the oversized network, got ' + JSON.stringify(result.run_failures)
	).toBe(true);
	const thrown = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW }).then(
		() => null,
		(error: unknown) => error
	);
	expect(thrown).not.toBeNull();
	expect(String((thrown as Error).message)).toContain('CONTACT_PAIRS_EXHAUSTED');
	expect(String((thrown as Error).message)).toContain('contact field profiles');
});

test('contact-form-profiles criterion 5: an affected site replays its recorded pair and a fresh pick avoids peer profiles', async () => {
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const sitemapOf = (siteId: string): {
		pages: Array<{ page_kind: string; contact_pair?: { field_profile: string; layout: string } }>;
	} => JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8'));
	const pairOf = (siteId: string): { field_profile: string; layout: string } =>
		sitemapOf(siteId).pages.find((page) => page.page_kind === 'contact')!.contact_pair!;
	// Reserve a profile under a different layout, chosen so the pair-keyed
	// base pick provably collides: peer keys enter the exclusion set, so the
	// pick is recomputed verbatim until a candidate exclusion lands it on the
	// peer's profile via the sibling layout.
	const pairs = contactPairs();
	const pairKey = (pair: { field_profile: string; layout: string }): string => pair.field_profile + ':' + pair.layout;
	const seed = siteSeed(configHash(), 'site-1');
	let choice: { peer2: { field_profile: string; layout: string }; peers34: { field_profile: string; layout: string } } | undefined;
	outer: for (const peers34 of pairs) {
		for (const peer2 of pairs) {
			if (pairKey(peer2) === pairKey(peers34)) continue;
			const excluded = new Set([pairKey(peer2), pairKey(peers34)]);
			const available = pairs.filter((pair) => !excluded.has(pairKey(pair)));
			const pick = available[hashIndex(available.length, seed, 'contact-pair')];
			if (pick !== undefined && pick.field_profile === peer2.field_profile) {
				choice = { peer2, peers34 };
				break outer;
			}
		}
	}
	expect(choice, 'no peer-pair combination makes the base pick collide on a profile').toBeDefined();
	const peerPairs: Record<string, { field_profile: string; layout: string }> = {
		'site-2': choice!.peer2,
		'site-3': choice!.peers34,
		'site-4': choice!.peers34
	};
	for (const siteId of ['site-2', 'site-3', 'site-4']) {
		const sitemap = sitemapOf(siteId);
		for (const page of sitemap.pages) {
			if (page.page_kind === 'contact') page.contact_pair = { ...peerPairs[siteId] };
		}
		writeFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), JSON.stringify(sitemap, null, 2) + '\n');
	}
	// site-1 has no recorded sitemap: its update-cycle pick must be fresh and
	// different from every peer's recorded profile.
	rmSync(join(artifactRoot, 'site-1', '03-ia', 'sitemap.json'));
	await markDeployed('site-1');
	await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
		cycle_id: 'cycle-1',
		opened_at: NOW,
		sites: [{ site_id: 'site-1', suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: [], state: 'open' }],
		gate_intent: null
	}));
	const before = readFileSync(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json'), 'utf8');
	const result = await preview(readLedger());
	const entry = siteEntry(result, 'site-1');
	const peerProfiles = new Set(['site-2', 'site-3', 'site-4'].map((siteId) => pairOf(siteId).field_profile));
	expect(
		peerProfiles.has(entry.contact_pair!.field_profile),
		'site-1 should not draw a profile a peer records, got ' + JSON.stringify(entry.contact_pair)
	).toBe(false);
	expect(
		readFileSync(join(artifactRoot, 'site-2', '03-ia', 'sitemap.json'), 'utf8'),
		"peers' recorded profiles must not change"
	).toBe(before);
});

test('contact-form-profiles: an affected site with a recorded contact pair replays it verbatim', async () => {
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const sitemapPath = join(artifactRoot, 'site-1', '03-ia', 'sitemap.json');
	const sitemap = JSON.parse(readFileSync(sitemapPath, 'utf8')) as {
		pages: Array<{ page_kind: string; contact_pair?: { field_profile: string; layout: string } }>;
	};
	const recorded = sitemap.pages.find((page) => page.page_kind === 'contact')!.contact_pair!;
	const other = contactPairs().find(
		(pair) => pair.field_profile !== recorded.field_profile && pair.layout !== recorded.layout
	)!;
	for (const page of sitemap.pages) {
		if (page.page_kind === 'contact') page.contact_pair = { ...other };
	}
	writeFileSync(sitemapPath, JSON.stringify(sitemap, null, 2) + '\n');
	await markDeployed('site-1');
	await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
		cycle_id: 'cycle-1',
		opened_at: NOW,
		sites: [{ site_id: 'site-1', suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: [], state: 'open' }],
		gate_intent: null
	}));
	const result = await preview(readLedger());
	const entry = siteEntry(result, 'site-1');
	expect(
		entry.contact_pair,
		'the recorded contact pair should be replayed, not redrawn'
	).toEqual(other);
});

test('F1: every new site draws the contact page at /contact and a missing contact pool blocks nothing', async () => {
  for (const mode of ['present', 'missing'] as const) {
    stage();
    if (mode === 'missing') {
      rmSync(join(artifactRoot, '00-network', 'pools', 'slug-pools', 'contact', 'default.json'));
    }
    const result = await preview(null);
    expect(result.status).toBe('certified');
    expect(result.run_failures).toEqual([]);
    for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
      const entry = siteEntry(result, siteId);
      expect(entry.status, siteId + ' should draw, got ' + JSON.stringify(entry.failure)).toBe('drawn');
      const contact = entry.sitemap!.pages.find((page) => page.page_kind === 'contact');
      expect(contact, siteId + ' should draw a contact page').toBeDefined();
      expect(contact!.slug, siteId + ' contact slug').toBe('contact');
      expect(contact!.url_path, siteId + ' contact route').toBe('/contact');
      expect(contact!.display_title, siteId + ' contact title').toBe('Contact');
    }
  }
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
