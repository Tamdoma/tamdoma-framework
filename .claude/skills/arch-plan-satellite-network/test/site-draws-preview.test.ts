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
import {
  previewSiteDraws,
  type DrawPreview,
  type SiteDrawResult
} from '../../_shared/scripts/site-draws';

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
  const entries = (readLedger().phase_log as Array<{ phase: string; status: string; deliverables: string[] }>)
    .filter((entry) => entry.phase === 'network-plan');
  expect(entries.length === 1 && entries[0].status === 'completed', 'the run should append one completed network-plan entry').toBe(true);
  const delivRel = entries[0].deliverables.map((path) => relative(artifactRoot, path).split(sep).join('/'));
  expect(new Set(delivRel).size === delivRel.length && delivRel.length > 0, 'deliverables should be a unique non-empty set').toBe(true);
  for (const rel of delivRel) {
    expect(baseline.hashes[rel] !== undefined, rel + ' should be a recorded plan output').toBe(true);
  }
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

test('F1: contact pool failures return diagnostics and block dependent draws', async () => {
  for (const mode of ['undersized', 'missing'] as const) {
    stage();
    const contactPath = join(artifactRoot, '00-network', 'pools', 'slug-pools', 'contact', 'default.json');
    if (mode === 'missing') {
      rmSync(contactPath);
    } else {
      const pool = JSON.parse(readFileSync(contactPath, 'utf8')) as { slugs: string[] };
      writeFileSync(contactPath, JSON.stringify({ ...pool, slugs: pool.slugs.slice(0, 1) }));
    }
    const code = mode === 'missing' ? 'CONTACT_POOL_MISSING' : 'CONTACT_POOL_TOO_SMALL';
    const result = await preview(null);
    expect(result.run_failures.map((failure) => failure.code)).toEqual([code]);
    for (const site of result.sites) {
      expect(site.status).toBe('blocked');
      expect(site.persona_cell).toBeUndefined();
      expect(site.sitemap).toBeUndefined();
    }

    const qaPath = join(artifactRoot, '00-network', 'pools', 'qa-questions.json');
    rmSync(qaPath);
    const incomplete = await preview(null);
    expect(incomplete.run_failures.map((failure) => failure.code)).toEqual([code]);
    for (const site of incomplete.sites) {
      expect(site.status).toBe('blocked');
      expect(site.independent_failures).toContainEqual({ code: 'POOL_PATH_MISSING', detail: qaPath });
    }
  }
});

afterAll(() => {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  project.cleanup();
});
