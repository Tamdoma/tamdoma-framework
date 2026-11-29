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
import { CONTACT_FIELD_PROFILES, CONTACT_LAYOUTS, contactPairs, type ContactPair } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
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

// contact-forms-take-a-message: the oracle is computed from the catalog's
// fields here, independent of the product's drawable-pair helper, in
// catalog order x layouts (contactPairs order).
const MESSAGE_PROFILES: ReadonlySet<string> = new Set(
	CONTACT_FIELD_PROFILES
		.filter((profile) => profile.fields.some((field) => field.id === 'message'))
		.map((profile) => profile.id)
);
const MESSAGE_PAIRS: readonly ContactPair[] = contactPairs().filter((pair) => MESSAGE_PROFILES.has(pair.field_profile));
const pairKey = (pair: ContactPair): string => pair.field_profile + ':' + pair.layout;
const otherLayout = (layout: string): string => CONTACT_LAYOUTS.find((entry) => entry !== layout) as string;

type ContactSitemap = { pages: Array<{ page_kind: string; contact_pair?: ContactPair }> };

function contactSitemapPath(siteId: string): string {
	return join(artifactRoot, siteId, '03-ia', 'sitemap.json');
}

function setRecordedPair(siteId: string, pair: ContactPair): void {
	const sitemap = JSON.parse(readFileSync(contactSitemapPath(siteId), 'utf8')) as ContactSitemap;
	for (const page of sitemap.pages) {
		if (page.page_kind === 'contact') page.contact_pair = { ...pair };
	}
	writeFileSync(contactSitemapPath(siteId), JSON.stringify(sitemap, null, 2) + '\n');
}

async function openCycleFor(siteId: string): Promise<void> {
	await markDeployed(siteId);
	await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
		cycle_id: 'cycle-1',
		opened_at: NOW,
		sites: [{ site_id: siteId, suggestions_sha256: 'a'.repeat(64), baseline_revision: 'b'.repeat(64), baseline_dist_tree_hash: 'c'.repeat(64), ideas: [], state: 'open' }],
		gate_intent: null
	}));
}

async function previewClones(count: number): Promise<DrawPreview> {
	await stageFitted();
	cloneSites(count);
	writeBoundOwnership(configPath, join(artifactRoot, '00-network'));
	await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'), { config: configRaw() as never, config_hash: configHash(), artifact_root: artifactRoot, ledger: null });
	return preview(null);
}

function expectMessagePairs(label: string, drawn: Array<{ site_id: string; pair: ContactPair | undefined }>, count: number): void {
	expect(drawn.length, label + ' site count').toBe(count);
	for (const entry of drawn) {
		expect(entry.pair, label + ' ' + entry.site_id + ' should carry a contact pair').toBeDefined();
		expect(
			MESSAGE_PROFILES.has(entry.pair!.field_profile),
			label + ' ' + entry.site_id + ' drew ' + JSON.stringify(entry.pair) + ', a profile with no message field'
		).toBe(true);
	}
	const pairs = drawn.map((entry) => entry.pair!);
	expect(new Set(pairs.map(pairKey)).size, label + ' no two sites share a pair: ' + JSON.stringify(pairs)).toBe(count);
	expect(
		new Set(pairs.map((pair) => pair.field_profile)).size,
		label + ' profiles stay unique while an unused message profile remains: ' + JSON.stringify(pairs)
	).toBe(Math.min(count, MESSAGE_PROFILES.size));
}

function padAllPools(length: number): void {
	const walkPools = (dir: string): void => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = join(dir, entry.name);
			if (entry.isDirectory()) {
				walkPools(full);
				continue;
			}
			const doc = JSON.parse(readFileSync(full, 'utf8')) as { slugs?: string[]; neighborhoods?: string[] };
			const list = doc.slugs ?? doc.neighborhoods ?? [];
			if (list.length >= length) continue;
			const stem = relative(join(artifactRoot, '00-network', 'pools'), full).replace(/\.json$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
			const padded = [...list, ...Array.from({ length: length - list.length }, (_v, i) =>
				doc.neighborhoods !== undefined ? 'Fixture Neighborhood ' + stem + ' ' + String(i) : stem + '-fixture-' + String(i))];
			writeFileSync(full, JSON.stringify(doc.neighborhoods !== undefined ? { ...doc, neighborhoods: padded } : { ...doc, slugs: padded }, null, 2) + '\n');
		}
	};
	walkPools(join(artifactRoot, '00-network', 'pools', 'slug-pools'));
	walkPools(join(artifactRoot, '00-network', 'pools', 'neighborhoods'));
}

for (const size of [5, 10, 15]) {
	test('contact-forms-take-a-message criterion 1: a ' + String(size) + '-site draw gives every site a message pair, profiles unique until all are used, pairs unique', async () => {
		const result = await previewClones(size);
		expectMessagePairs(size + '-site preview', result.sites.map((entry) => ({ site_id: entry.site_id, pair: entry.contact_pair })), size);
	});
}

test('contact-forms-take-a-message criteria 1-2: CONTACT_PAIRS_EXHAUSTED fires exactly above the drawable pair count', async () => {
	const exact = await previewClones(MESSAGE_PAIRS.length);
	expect(
		exact.run_failures.some((failure) => failure.code === 'CONTACT_PAIRS_EXHAUSTED'),
		MESSAGE_PAIRS.length + ' sites fit the drawable pairs, got ' + JSON.stringify(exact.run_failures.map((failure) => failure.code))
	).toBe(false);
	expectMessagePairs(MESSAGE_PAIRS.length + '-site preview', exact.sites.map((entry) => ({ site_id: entry.site_id, pair: entry.contact_pair })), MESSAGE_PAIRS.length);
	const over = await previewClones(MESSAGE_PAIRS.length + 1);
	expect(
		over.run_failures.some((failure) => failure.code === 'CONTACT_PAIRS_EXHAUSTED'),
		(MESSAGE_PAIRS.length + 1) + ' sites exceed the drawable pairs, got ' + JSON.stringify(over.run_failures.map((failure) => failure.code))
	).toBe(true);
});

// The planner checks contact capacity before identity capacity. Planning at
// the smaller of those two limits shows that site count fits both pools.
const IDENTITY_POOL_SIZE: number = (JSON.parse(readFileSync(resolve(import.meta.dir, '../../arch-define-entity/data/editorial-identities.json'), 'utf8')) as { records: unknown[] }).records.length;

for (const size of [15, Math.min(IDENTITY_POOL_SIZE, MESSAGE_PAIRS.length)]) {
test('contact-forms-take-a-message criteria 1-2: a ' + String(size) + '-site network plans without CONTACT_PAIRS_EXHAUSTED and writes message pairs', async () => {
	stage();
	cloneDistinctSites(size);
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	// Clones share site-1's geography and archetype pools, so a sizing pass
	// stops at the first exhausted file; pad every slug and neighborhood file
	// past every site's need instead.
	padAllPools(size * 10);
	await own();
	await writeAllEligible(configPath, join(artifactRoot, '00-network'), ledgerPath, NOW);
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const siteIds = Array.from({ length: size }, (_v, i) => 'site-' + String(i + 1));
	expectMessagePairs(size + '-site plan', siteIds.map((siteId) => ({
		site_id: siteId,
		pair: (JSON.parse(readFileSync(contactSitemapPath(siteId), 'utf8')) as ContactSitemap).pages.find((page) => page.page_kind === 'contact')?.contact_pair
	})), size);
});
}

test('contact-forms-take-a-message criterion 2: a network one site over the drawable pairs halts the plan with CONTACT_PAIRS_EXHAUSTED', async () => {
	stage();
	cloneDistinctSites(MESSAGE_PAIRS.length + 1);
	await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, config_hash: configHash() }));
	await own();
	const thrown = await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW }).then(
		() => null,
		(error: unknown) => error
	);
	expect(thrown, (MESSAGE_PAIRS.length + 1) + ' sites should halt the plan').not.toBeNull();
	expect(String((thrown as Error).message)).toContain('CONTACT_PAIRS_EXHAUSTED');
});

test('contact-forms-take-a-message criterion 3: a trailing peer holding (p, layout) blocks profile p through the reservation path while unused profiles remain', async () => {
	// site-1 draws before its peers, so a trailing peer holding site-1's
	// first-pick profile under the other layout must push the pick off that
	// profile, not only off the exact pair.
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const first = MESSAGE_PAIRS[hashIndex(MESSAGE_PAIRS.length, siteSeed(configHash(), 'site-1'), 'contact-pair')];
	const fillers = MESSAGE_PAIRS.filter((pair) => pair.field_profile !== first.field_profile && pair.layout === 'stacked');
	const trailing: Record<string, ContactPair> = {
		'site-2': { field_profile: first.field_profile, layout: otherLayout(first.layout) },
		'site-3': fillers[0],
		'site-4': fillers[1]
	};
	for (const [siteId, pair] of Object.entries(trailing)) setRecordedPair(siteId, pair);
	rmSync(contactSitemapPath('site-1'));
	await openCycleFor('site-1');
	const reserved = siteEntry(await preview(readLedger()), 'site-1').contact_pair;
	expect(reserved, 'site-1 should draw a pair').toBeDefined();
	expect(
		Object.values(trailing).some((pair) => pair.field_profile === reserved!.field_profile),
		'site-1 drew ' + JSON.stringify(reserved) + ', a profile a trailing peer holds: ' + JSON.stringify(trailing)
	).toBe(false);
});

test('contact-forms-take-a-message criterion 3: a preceding peer holding (p, layout) blocks profile p through the blacklist path while unused profiles remain', async () => {
	// site-4 draws after its peers. The peers are chosen so a pair-only
	// exclusion would land site-4 on a preceding peer's profile.
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const seed4 = siteSeed(configHash(), 'site-4');
	let preceding: ContactPair[] | undefined;
	search: for (const a of MESSAGE_PAIRS) {
		for (const b of MESSAGE_PAIRS) {
			for (const c of MESSAGE_PAIRS) {
				const peers = [a, b, c];
				if (new Set(peers.map((peer) => peer.field_profile)).size !== peers.length) continue;
				const keys = new Set(peers.map(pairKey));
				const pairOnly = MESSAGE_PAIRS.filter((pair) => !keys.has(pairKey(pair)));
				const pick = pairOnly[hashIndex(pairOnly.length, seed4, 'contact-pair')];
				if (peers.some((peer) => peer.field_profile === pick.field_profile)) {
					preceding = peers;
					break search;
				}
			}
		}
	}
	expect(preceding, 'no peer set makes a pair-only exclusion collide on a profile').toBeDefined();
	for (const [index, siteId] of ['site-1', 'site-2', 'site-3'].entries()) setRecordedPair(siteId, preceding![index]);
	rmSync(contactSitemapPath('site-4'));
	await openCycleFor('site-4');
	const blacklisted = siteEntry(await preview(readLedger()), 'site-4').contact_pair;
	expect(blacklisted, 'site-4 should draw a pair').toBeDefined();
	expect(
		preceding!.some((pair) => pair.field_profile === blacklisted!.field_profile),
		'site-4 drew ' + JSON.stringify(blacklisted) + ', a profile a preceding peer holds: ' + JSON.stringify(preceding)
	).toBe(false);
});

test('contact-forms-take-a-message criterion 3: once peers hold every message profile, a peer blocks only its exact pair', async () => {
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	const profiles = [...MESSAGE_PROFILES];
	const peerCount = profiles.length;
	cloneSites(peerCount + 1);
	// Cloned peers copy site-2's persona and sitemap under their own name and
	// about title, the identity fields peers may not share.
	for (let n = 5; n <= peerCount + 1; n += 1) {
		const siteId = 'site-' + String(n);
		for (const dir of ['01-persona', '03-ia']) {
			cpSync(join(artifactRoot, 'site-2', dir), join(artifactRoot, siteId, dir), { recursive: true });
		}
		const personaPath = join(artifactRoot, siteId, '01-persona', 'persona.json');
		const persona = JSON.parse(readFileSync(personaPath, 'utf8')) as { business_name: string; editorial_identity?: { about_title?: string } };
		persona.business_name = 'Clone Fixture Business ' + String(n);
		if (persona.editorial_identity !== undefined) persona.editorial_identity.about_title = 'Clone fixture about title ' + String(n);
		writeFileSync(personaPath, JSON.stringify(persona, null, 2) + '\n');
	}
	for (const [affected, peerIds] of [
		['site-1', Array.from({ length: peerCount }, (_v, i) => 'site-' + String(i + 2))],
		['site-' + String(peerCount + 1), Array.from({ length: peerCount }, (_v, i) => 'site-' + String(i + 1))]
	] as Array<[string, string[]]>) {
		const held = new Map<string, ContactPair>(peerIds.map((siteId, index) => [siteId, { field_profile: profiles[index], layout: 'stacked' }]));
		for (const [siteId, pair] of held) setRecordedPair(siteId, pair);
		const affectedSitemap = contactSitemapPath(affected);
		const keptSitemap = readFileSync(affectedSitemap, 'utf8');
		rmSync(affectedSitemap);
		await updateNetworkLedger(ledgerPath, (ledger) => ({ ...ledger, update_cycles: [] }));
		await openCycleFor(affected);
		// A fresh affected site needs a title on file; seeding keeps peers' titles.
		await seedDrawnAboutTitles(configPath, join(artifactRoot, '00-network'), { config: configRaw() as never, config_hash: configHash(), artifact_root: artifactRoot, ledger: readLedger() });
		const drawn = siteEntry(await preview(readLedger()), affected).contact_pair;
		expect(drawn, affected + ' should draw a pair once every message profile is held').toBeDefined();
		const heldKeys = new Set([...held.values()].map(pairKey));
		expect(heldKeys.has(pairKey(drawn!)), affected + ' drew ' + JSON.stringify(drawn) + ', a pair a peer holds').toBe(false);
		expect(MESSAGE_PROFILES.has(drawn!.field_profile), affected + ' drew ' + JSON.stringify(drawn) + ', a profile with no message field').toBe(true);
		writeFileSync(affectedSitemap, keptSitemap);
	}
});

test('contact-forms-take-a-message criterion 4: a recorded no-message pair replays unchanged and still resolves by id', async () => {
	// fixture-network site-4 recorded callback/stacked before this leaf.
	const recorded: ContactPair = { field_profile: 'callback', layout: 'stacked' };
	await stageFitted();
	await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
	setRecordedPair('site-1', recorded);
	await openCycleFor('site-1');
	const entry = siteEntry(await preview(readLedger()), 'site-1');
	expect(entry.contact_pair, 'the recorded no-message pair should replay verbatim').toEqual(recorded);
	const profile = CONTACT_FIELD_PROFILES.find((candidate) => candidate.id === recorded.field_profile);
	expect(profile, 'the catalog should still resolve ' + recorded.field_profile).toBeDefined();
	expect(MESSAGE_PROFILES.has(recorded.field_profile), recorded.field_profile + ' is a no-message profile').toBe(false);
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
    const contactPool = join(artifactRoot, '00-network', 'pools', 'slug-pools', 'contact', 'default.json');
    if (mode === 'present') {
      mkdirSync(dirname(contactPool), { recursive: true });
      writeFileSync(contactPool, JSON.stringify({
        _schema_version: '0.1.0',
        niche: 'plumbing',
        page_kind: 'contact',
        route_key: 'default',
        slugs: ['contact-us'],
        sources: ['https://plumbersserviceinc.org/contact-us/']
      }));
    } else {
      rmSync(contactPool, { force: true });
    }
    expect(existsSync(contactPool), 'contact pool state: ' + mode).toBe(mode === 'present');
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
