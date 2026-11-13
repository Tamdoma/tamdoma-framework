// pool-parity.test.ts: leaf pool-parity done-criteria on the sandboxed
// plumbing fixture network. build-pools --check must fail exactly when
// network-plan's draws would fail on the same frozen inputs, and build mode
// must refuse a candidate that fails the shared preview before any write.
//
// Proves: fitted frozen pools pass the check and the real plan (criterion 1,
// 4); a group-capacity draw failure fails the check naming site, need and
// have with later sites blocked, and the plan rejects the same draw
// (criterion 2, 4); page fit shortages fail the check naming page, subject,
// need and candidates with every shortage listed and the plan refusing
// INSUFFICIENT_AUTHORITIES (criterion 3, 4); a candidate failing the parity
// gate in build mode writes nothing (criterion 5); EMPTY stays (criterion 6).

import { afterAll, describe, expect, test } from 'bun:test';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stableJsonForHash, sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { main as dilutorFitMain } from '../scripts/dilutor-fit';
import { main as topicFactsMain, boundFactsInput, TOPIC_PAGE_KINDS, captureFileName, buildCaptureRecord } from '../scripts/topic-facts';
import { loadSwapContext } from '../../write-satellite-content/scripts/dilutor-opener';
import { previewFitInput, writeAllEligible, writeEligibility, writeEligibilityOnly, type FitJudgments } from './fit-helpers';
import { frozenBinding, wholeKindRows, writeBoundOwnership } from './ownership-helpers';
import type { FitPageSource } from '../../_shared/scripts/site-draws';
import { runInit, siteSeed, type InitDeps } from '../../arch-plan-satellite-network/scripts/init';
import { assignPersonaCell } from '../../arch-define-entity/scripts/generate-persona';
import { networkPoolPaths, siteGeography, slugify } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import type { SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';

const NETWORK_ID = 'pool-parity-2026-q1';
const NOW = '2026-10-18T00:00:00.000Z';
const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');

const project = createTempProjectRoot('pool-parity-');
afterAll(() => project.cleanup());
resetRepoRootCache();
const controlRoot = networkControlRoot(NETWORK_ID);
const artifactRoot = networkArtifactRoot(NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const ledgerPath = join(controlRoot, 'ledger.json');
const net00 = join(artifactRoot, '00-network');
const eligibilityPath = join(net00, 'dilutor-eligibility.json');

function stage(): void {
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, '.spec');
  resetRepoRootCache();
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
  cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string };
  config.network_id = NETWORK_ID;
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
  }
  for (const rel of ['provider-observations.json', 'pool-observations.json']) {
    const path = join(net00, rel);
    const doc = JSON.parse(readFileSync(path, 'utf8')) as { network_id?: string };
    doc.network_id = NETWORK_ID;
    writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
  }
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(FIXTURE_ROOT, '00-network', 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
}

interface CliResult { code: number; stdout: string; stderr: string }

// Fresh-path runInit calls inject a memory ledger mirroring the config's
// cf_hosting_pool: the pool's labels and env names survive the published
// bytes unchanged so the seeded draws match production, and the seed keeps
// one enabled account per site plus headroom. Tests never touch D1.
async function hostingDeps(configPath: string): Promise<InitDeps> {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
    network_id: string;
    sites: unknown[];
    infrastructure?: { cf_hosting_pool?: Array<{ cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }> };
  };
  const hosting = memoryHostingLedger();
  await hosting.ensureSchema();
  const pool = config.infrastructure?.cf_hosting_pool ?? [];
  for (const entry of pool) {
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      [entry.account_id, entry.cf_hosting_label, entry.account_id_env, entry.api_token_env]
    );
  }
  for (let index = pool.length; index < config.sites.length + 2; index += 1) {
    const env = 'CF_ACCT_' + String(index + 1);
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      ['0'.repeat(30) + String(index + 1).padStart(2, '0'), 'acct-' + String(index + 1), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
  return { hosting, networkKey: 'test/repo/' + config.network_id, earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) };
}

// replan-fit-selection: the page source is caller-stated — 'plan' before the
// plan commits, 'recorded' once the maintenance verdict reads recorded
// sitemaps.
async function checkPools(pages: FitPageSource = 'plan'): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--output-dir', net00, '--check', '--pages', pages],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

async function buildPools(observationsPath?: string): Promise<CliResult> {
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', observationsPath ?? join(net00, 'pool-observations.json'), '--output-dir', net00],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

// Path+byte snapshot of every file under root; equal snapshot means zero bytes moved.
function treeBytes(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string, rel: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const key = rel === '' ? entry.name : rel + '/' + entry.name;
      if (entry.isDirectory()) walk(path, key);
      else out.set(key, readFileSync(path, 'utf8'));
    }
  };
  walk(root, '');
  return out;
}

function artifactTreeBytes(): Map<string, string> {
  const out = new Map<string, string>();
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    for (const [key, bytes] of treeBytes(join(artifactRoot, siteId))) out.set(siteId + '/' + key, bytes);
  }
  return out;
}

// A recorded-build observations file: every pool array empty, only the given
// citations present.
function writeCitationsOnlyObservations(path: string, citations: unknown[]): void {
  const doc = {
    network_id: NETWORK_ID,
    name_topics: [],
    slug_pools: [],
    qa_questions: [],
    qa_topics: [],
    neighborhoods: [],
    qa_geo_scopes: [],
    page_records: [],
    citations
  };
  writeFileSync(path, JSON.stringify(doc, null, 2) + '\n');
}

const NEW_CITATION = {
  url: 'https://fresh.example.com/plumbing-research-note',
  title: 'Fresh research note',
  publisher: 'Example Research',
  source_url: 'https://fresh.example.com/plumbing-research-note',
  observed_at: '2026-10-20',
  probe: {
    http_status: 200,
    final_url: 'https://fresh.example.com/plumbing-research-note',
    fetched_title: 'Fresh research note',
    probed_at: '2026-10-20'
  }
};

async function planError(): Promise<Error | null> {
  try {
    await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
    return null;
  } catch (error) {
    return error as Error;
  }
}

test('criterion 1+4: frozen pools the plan accepts pass the check; absent fit evidence reports it without failing the pools', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);
  writeBoundOwnership(configPath, net00);

  const missing = await checkPools();
  expect(missing.code, 'check without eligibility should report MISSING evidence, got: ' + missing.stderr + missing.stdout).toBe(4);
  expect(missing.stdout).toContain('MISSING dilutor-eligibility.json');
  expect(missing.stderr).toBe('');

  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  const fitted = await checkPools();
  expect(fitted.code, 'check on fitted pools: ' + fitted.stderr + fitted.stdout).toBe(0);
  expect(await planError(), 'network-plan must accept the pools the check passed').toBeNull();
});

test('criterion 2+4: a group-capacity draw failure fails the check naming site, need and have, later sites blocked, and the plan rejects the same draw', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  // Labelled synthetic: every comparison record joins a group no topn_list
  // record declares, so the site-2 joint draw matches zero children.
  const recordsPath = join(net00, 'pools', 'page-records.json');
  const records = JSON.parse(readFileSync(recordsPath, 'utf8')) as { records: Array<{ page_kind: string; group: string }> };
  for (const record of records.records) {
    if (record.page_kind === 'comparison') record.group = 'Unmatched Synthetic Group';
  }
  writeFileSync(recordsPath, stableJsonForHash(records as never), 'utf8');
  writeBoundOwnership(configPath, net00);

  const plan = await planError();
  expect(plan, 'the plan must refuse the corrupted record pool').not.toBeNull();
  expect(plan!.message).toContain('PAGE_RECORD_GROUP_CAPACITY');

  const result = await checkPools();
  expect(result.code, 'check must refuse the same pool: ' + result.stdout).toBe(1);
  expect(result.stderr).toContain('site-2');
  expect(result.stderr).toContain('PAGE_RECORD_GROUP_CAPACITY');
  expect(result.stderr).toMatch(/need[=: ]+\d+/);
  expect(result.stderr).toMatch(/have[=: ]+0/);
  expect(result.stderr).toContain('site-3');
  expect(result.stderr).toContain('site-4');
  expect(result.stderr).toContain('blocked');
});

test('criterion 3+4: page fit shortages fail the check naming page, subject, need and candidates, every shortage listed, and the plan refuses', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);

  const input = await previewFitInput(configPath, net00);
  const urls = input.citations.map((citation) => citation.url);
  const shortPages = input.pages.filter((page) => page.count >= 2).slice(0, 2);
  expect(shortPages.length, 'fixture must draw at least two pages needing 2+ dilutors').toBe(2);
  const shortKeys = new Set(shortPages.map((page) => page.site_id + '/' + page.slug));
  const judgments: FitJudgments = {
    pages: input.pages.map((page) => ({
      site_id: page.site_id,
      slug: page.slug,
      eligible: shortKeys.has(page.site_id + '/' + page.slug) ? urls.slice(0, 1) : urls
    }))
  };
  await writeEligibility(configPath, net00, ledgerPath, judgments, NOW);

  const plan = await planError();
  expect(plan, 'the plan must refuse the short eligible set').not.toBeNull();
  expect(plan!.message).toContain('INSUFFICIENT_AUTHORITIES');

  const result = await checkPools();
  expect(result.code, 'check must refuse the same shortages: ' + result.stdout).toBe(1);
  for (const page of shortPages) {
    const site = page.site_id;
    expect(result.stderr).toContain(site + '/' + page.slug);
    expect(result.stderr).toContain(String(page.count));
    const subject = page.subject ?? page.display_title;
    expect(result.stderr).toContain(subject);
  }
  expect(result.stderr).toMatch(/candidates[=: ]+1/);
});

test('criterion 5: a candidate pool that fails the parity gate in build mode writes nothing', async () => {
  stage();
  // Labelled synthetic: two citations cannot cover the drawn dilutor counts.
  const obsPath = join(net00, 'pool-observations.json');
  const obs = JSON.parse(readFileSync(obsPath, 'utf8')) as { citations: unknown[] };
  obs.citations = obs.citations.slice(0, 2);
  writeFileSync(obsPath, JSON.stringify(obs, null, 2) + '\n');

  // Plan D4: the plain build is the stock freeze and skips the gate; the gate
  // runs on the --ownership build, which must then write nothing.
  expect((await buildPools()).code, 'the plain build freezes the stock').toBe(0);
  const judgmentsPath = join(net00, 'topic-ownership-judgments.json');
  writeFileSync(judgmentsPath, JSON.stringify({ _schema_version: '1.0.0', binding: frozenBinding(configPath, net00), sites: wholeKindRows(configPath, net00) }, null, 2) + '\n');
  const before = treeBytes(net00);
  let stdout = '';
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', obsPath, '--output-dir', net00, '--ownership', judgmentsPath],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  expect(code, 'build must halt on the shortage: ' + stdout).toBe(1);
  expect(stderr).toContain('HALT:');
  expect(existsSync(join(net00, 'pools', 'topic-ownership.json')), 'the ownership record must not be written').toBe(false);
  expect(treeBytes(net00), 'candidate pools and citations must not be written').toEqual(before);
});

test('criterion 6: EMPTY output stays on an empty output directory', async () => {
  stage();
  rmSync(net00, { recursive: true, force: true });
  const result = await checkPools();
  expect(result.code).toBe(3);
  expect(result.stdout).toBe('EMPTY\n');
});

// recorded-citation-refresh criterion 1: on a recorded network the check
// validates citations.json and the evidence verdicts only — a frozen QA pool
// file truncated below today's drawn need must not fail it.
test('a recorded network with undersized frozen pools passes --check on citations and evidence', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  // The plan gates on the eligibility artifact, so the pre-plan
  // (draw-bound) evidence seeds first; the recorded reseed follows below.
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps;
  // the pre-plan artifact is draw-bound, so the recorded refit reseeds.
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');

  const questionsPath = join(net00, 'pools', 'qa-questions.json');
  const questions = JSON.parse(readFileSync(questionsPath, 'utf8')) as { questions: unknown[] };
  questions.questions = [];
  writeFileSync(questionsPath, stableJsonForHash(questions as never), 'utf8');

  const result = await checkPools('recorded');
  expect(result.code, 'recorded check must not consult pool sizes: ' + result.stderr + result.stdout).toBe(0);
  expect(result.stderr).not.toContain('FROZEN_POOLS_INVALID');
  expect(result.stderr).not.toContain('POOL_DRAWS_FAILED');
});

// recorded-citation-refresh criterion 2+4: build on a recorded network
// appends accepted new citations deduped case-insensitively against the
// frozen file, writes citations.json and nothing else, and the follow-up
// check names the fit step then the facts step through the verdicts.
test('a recorded build appends only new citations, then --check names fit then facts', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  // The plan gates on the eligibility artifact, so the pre-plan
  // (draw-bound) evidence seeds first; the recorded reseed follows below.
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps;
  // the pre-plan artifact is draw-bound, so the recorded refit reseeds.
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  expect((await checkPools('recorded')).code, 'bound baseline must pass').toBe(0);

  const frozen = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as {
    citations: Array<{ url: string }>;
    sources: string[];
    item_sources: Record<string, { source_url: string; observed_at: string }>;
  };
  const duplicate = {
    ...NEW_CITATION,
    url: frozen.citations[0].url.toUpperCase(),
    title: 'Duplicate in shouting case',
    source_url: frozen.citations[0].url,
    probe: { ...NEW_CITATION.probe, final_url: frozen.citations[0].url }
  };
  const poolsBefore = treeBytes(join(net00, 'pools'));
  const artifactsBefore = artifactTreeBytes();

  const obsPath = join(net00, 'refresh-observations.json');
  writeCitationsOnlyObservations(obsPath, [NEW_CITATION, duplicate]);
  const built = await buildPools(obsPath);
  expect(built.code, 'recorded build must pass: ' + built.stderr).toBe(0);

  const merged = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as typeof frozen;
  expect(merged.citations.length).toBe(frozen.citations.length + 1);
  const appended = merged.citations[frozen.citations.length];
  expect(appended.url).toBe(NEW_CITATION.url);
  expect(appended.source_url).toBe(NEW_CITATION.url);
  expect(merged.citations.slice(0, frozen.citations.length).map((entry) => entry.url))
    .toEqual(frozen.citations.map((entry) => entry.url));
  for (const url of Object.keys(frozen.item_sources ?? {})) {
    expect((merged.item_sources ?? {})[url], 'frozen item_sources entry ' + url + ' must survive').toEqual(frozen.item_sources[url]);
  }
  expect(treeBytes(join(net00, 'pools')), 'pools/ must stay byte-identical').toEqual(poolsBefore);
  expect(artifactsBefore).toEqual(artifactTreeBytes());

  const afterAppend = await checkPools('recorded');
  expect(afterAppend.code, 'an append must stale the fit on citations: ' + afterAppend.stdout + afterAppend.stderr).toBe(4);
  expect(afterAppend.stdout).toContain('STALE citations');

  // Rebind only the fit artifact: the facts verdict now names the stale step.
  await writeEligibilityOnly(configPath, net00, ledgerPath, NOW, undefined, 'recorded');
  const factsStale = await checkPools('recorded');
  expect(factsStale.code, 'with fit rebound the facts verdict must name the step: ' + factsStale.stdout + factsStale.stderr).toBe(4);
  expect(factsStale.stdout).toContain('STALE citations');

  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  const settled = await checkPools('recorded');
  expect(settled.code, 'rebound facts must settle the check: ' + settled.stderr + settled.stdout).toBe(0);
});

// recorded-citation-refresh criterion 3: the probe gate judges the accepted
// new URLs — a frozen URL re-observed with a failing probe is skipped before
// the gate, a new URL failing the gate halts with POOLS_SOURCE_REJECTED and
// nothing is written.
test('a recorded build gates probes on new urls only and writes nothing on reject', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');

  const frozen = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as { citations: Array<{ url: string }> };
  const badFrozen = {
    ...NEW_CITATION,
    url: frozen.citations[0].url.toUpperCase(),
    source_url: frozen.citations[0].url,
    probe: { http_status: 404, final_url: frozen.citations[0].url, fetched_title: 'Not Found', probed_at: '2026-10-20' }
  };
  const badNew = {
    ...NEW_CITATION,
    url: 'https://walled.example.com/dead-research',
    source_url: 'https://walled.example.com/dead-research',
    probe: { http_status: 200, final_url: 'https://walled.example.com/dead-research', fetched_title: 'Just a moment...', probed_at: '2026-10-20' }
  };
  const citationsBefore = readFileSync(join(net00, 'citations.json'), 'utf8');

  const obsPath = join(net00, 'refresh-observations.json');
  writeCitationsOnlyObservations(obsPath, [badFrozen, badNew]);
  const rejected = await buildPools(obsPath);
  expect(rejected.code, 'a probe-failing new observation must halt: ' + rejected.stderr).toBe(1);
  expect(rejected.stderr).toContain('POOLS_SOURCE_REJECTED');
  expect(rejected.stderr).toContain('walled.example.com/dead-research');
  expect(rejected.stderr).not.toContain(frozen.citations[0].url.toUpperCase());
  expect(readFileSync(join(net00, 'citations.json'), 'utf8'), 'the halt must write nothing').toBe(citationsBefore);

  writeCitationsOnlyObservations(obsPath, [badFrozen]);
  const skipped = await buildPools(obsPath);
  expect(skipped.code, 'a duplicate whose probe fails must be skipped, not gated: ' + skipped.stderr).toBe(0);
  expect(readFileSync(join(net00, 'citations.json'), 'utf8'), 'a skipped duplicate must not rewrite the file').toBe(citationsBefore);
});

test('a recorded build halts on malformed frozen citations before writing', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });

  const citationsPath: string = join(net00, 'citations.json');
  const frozen: { citations: Array<{ url: string }>; sources: string[] } = JSON.parse(readFileSync(citationsPath, 'utf8'));
  const malformedBodies: string[] = [
    JSON.stringify({ ...frozen, citations: 'not-an-array' }),
    JSON.stringify({ ...frozen, sources: null })
  ];
  const obsPath: string = join(net00, 'refresh-observations.json');
  writeCitationsOnlyObservations(obsPath, [NEW_CITATION]);

  for (const body of malformedBodies) {
    writeFileSync(citationsPath, body);
    const before: Map<string, string> = treeBytes(net00);
    const result: CliResult = await buildPools(obsPath);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('HALT: FROZEN_POOLS_INVALID: citations.json:');
    expect(treeBytes(net00)).toEqual(before);
  }
});

// recorded-citation-refresh criteria 2+5: under an open update cycle on a
// recorded network, --check reports the evidence verdicts (the cycles early
// return is gone) and build appends new citations instead of rebuilding
// pools; pools and peer artifacts stay byte-identical.
test('a recorded network under an open cycle reports the fit verdict and appends citations without touching pools or peers', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  // The plan gates on the eligibility artifact, so the pre-plan
  // (draw-bound) evidence seeds first; the recorded reseed follows below.
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // recorded-fit-pages: once planned the fit binds the recorded sitemaps;
  // the pre-plan artifact is draw-bound, so the recorded refit reseeds.
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, siteId, join(artifactRoot, siteId), {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: '2026-10-19T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open'
    }],
    gate_intent: null
  }));
  const checked: CliResult = await checkPools('recorded');
  expect(checked.code, 'recorded preflight must pass: ' + checked.stderr + checked.stdout).toBe(0);

  const poolsBefore = treeBytes(join(net00, 'pools'));
  const peersBefore = artifactTreeBytes();
  const citationsBefore = readFileSync(join(net00, 'citations.json'), 'utf8');

  const obsPath = join(net00, 'refresh-observations.json');
  writeCitationsOnlyObservations(obsPath, [NEW_CITATION]);
  const built = await buildPools(obsPath);
  expect(built.code, 'recorded build must append the citation: ' + built.stderr).toBe(0);
  expect(built.stdout).toContain('wrote');
  expect(built.stdout).toContain('citations.json');
  expect(built.stdout).not.toContain('pools');
  expect(treeBytes(join(net00, 'pools')), 'pools/ must stay byte-identical under cycles').toEqual(poolsBefore);
  expect(artifactTreeBytes(), 'peer artifacts must stay byte-identical').toEqual(peersBefore);
  const citationsAfter = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as { citations: Array<{ url: string }> };
  expect(citationsAfter.citations.length).toBe((JSON.parse(citationsBefore) as { citations: unknown[] }).citations.length + 1);
  expect(citationsAfter.citations.some((entry) => entry.url === NEW_CITATION.url)).toBe(true);

  const stale = await checkPools('recorded');
  expect(stale.code, 'cycles must not bypass the verdict: ' + stale.stdout + stale.stderr).toBe(4);
  expect(stale.stdout).toContain('STALE citations');

  rmSync(eligibilityPath);
  const missing = await checkPools('recorded');
  expect(missing.code, 'a deleted fit under cycles must be reported: ' + missing.stdout + missing.stderr).toBe(4);
  expect(missing.stdout).toContain('MISSING dilutor-eligibility.json');

  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  const settled = await checkPools('recorded');
  expect(settled.code, 'rebound artifacts must settle the check: ' + settled.stderr + settled.stdout).toBe(0);
});

// update-cycle-seed criterion 1: after a non-identity config edit, the parity
// gate seeds its preview from the ledger config_hash, not the live bytes. The
// probe picks an edit that flips a site's persona archetype to one the frozen
// pools never built; on a recorded network those starved pool files are never
// read — the check instead reports the bound artifacts' config staleness and
// the recorded refresh (append, then refit) resolves it, proving the
// producers' live-config binding is what the gate compares.
test('an update --check after a non-identity edit still sizes pools from the ledger seed', async () => {
  stage();
  expect((await buildPools()).code).toBe(0);
  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  writeBoundOwnership(configPath, net00);
  await writeAllEligible(configPath, net00, ledgerPath, NOW);
  await runPlan({ config: configPath, controlRoot, artifactRoot, now: NOW });
  // recorded-fit-pages: a fit frozen before planning binds the drawn pages;
  // once planned the gate reads the recorded sitemap set, so the recorded
  // refit reseeds before the drift probe.
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    await publishSnapshot(NETWORK_ID, siteId, join(artifactRoot, siteId), {
      revision: 'rev-1-' + siteId,
      dist_tree_hash: 'd'.repeat(64),
      version_id: null,
      deployed_at: NOW
    });
  }
  await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
    cycle_id: 'cycle-1',
    opened_at: '2026-10-19T00:00:00.000Z',
    sites: [{
      site_id: 'site-1',
      suggestions_sha256: 'a'.repeat(64),
      baseline_revision: 'b'.repeat(64),
      baseline_dist_tree_hash: 'c'.repeat(64),
      ideas: [],
      state: 'open'
    }],
    gate_intent: null
  }));
  const ledgerHash = (JSON.parse(readFileSync(ledgerPath, 'utf8')) as { config_hash: string }).config_hash;

  type ParityConfig = {
    strategy: { audit_evidence_ttl_days: number };
    client: { industry: string };
    geography: { country: string; region: string; service_area: string[] };
    sites: Array<{ site_id: string; site_type: string; target_city: string; region?: string }>;
  };
  const savedConfig = readFileSync(configPath, 'utf8');
  const ledgerConfig = JSON.parse(savedConfig) as ParityConfig;
  // Mirror build-pools planSites: cells draw in config order with the
  // archetype/temperament blacklist accumulating across sites.
  const cellsFor = (config: ParityConfig, seedHash: string): Map<string, { persona_id: string; brand_archetype: string }> => {
    const blacklist: Array<{ brand_archetype: string; temperament: string }> = [];
    const cells = new Map<string, { persona_id: string; brand_archetype: string }>();
    for (const site of config.sites) {
      const geo = siteGeography(config, site);
      const cell = assignPersonaCell({
        niche: config.client.industry,
        geography: geo.city + ', ' + geo.region,
        site_type: site.site_type as SiteType,
        seed: siteSeed(seedHash, site.site_id),
        archetype_blacklist: blacklist,
        identity_blacklist: [],
        pool_paths: networkPoolPaths(artifactRoot, geo)
      });
      cells.set(site.site_id, cell);
      blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
    }
    return cells;
  };
  const ledgerCells = cellsFor(ledgerConfig, ledgerHash);
  // The fixture ships every archetype's slug pool with headroom, so a
  // live-seeded redraw cannot fail by itself. Starve the pools the ledger
  // seed never draws: every by_archetype slug file whose archetype no site
  // drew under the ledger seed keeps its entry but loses its slugs. A
  // live-seeded rerun then provably demands an undersized pool while the
  // ledger-seeded needs still match the full pools.
  const mixTables = JSON.parse(
    readFileSync(join(FIXTURE_ROOT, '../../../../../skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json'), 'utf8')
  ) as { site_types: Record<string, { page_kinds: Array<{ page_kind: string; route: string }> }> };
  const keep = new Map<string, Set<string>>();
  for (const site of ledgerConfig.sites) {
    const mix = mixTables.site_types[site.site_type];
    const archetype = ledgerCells.get(site.site_id)?.brand_archetype;
    if (mix === undefined || archetype === undefined) continue;
    for (const entry of mix.page_kinds.filter((kind) => kind.route === 'by_archetype')) {
      const set = keep.get(entry.page_kind) ?? new Set<string>();
      set.add(archetype);
      keep.set(entry.page_kind, set);
    }
  }
  const slugPoolsRoot = join(net00, 'pools', 'slug-pools');
  for (const [pageKind, archetypes] of keep) {
    const dir = join(slugPoolsRoot, pageKind);
    // provider_review routes by_archetype but needsFromCounts emits no slug
    // need for it, so no file exists to starve.
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir)) {
      if (archetypes.has(file.replace(/\.json$/, ''))) continue;
      const path = join(dir, file);
      const body = JSON.parse(readFileSync(path, 'utf8')) as { slugs: unknown[] };
      body.slugs = [];
      writeFileSync(path, stableJsonForHash(body as never), 'utf8');
    }
  }
  // site-1 is the open-cycle site: a live-seeded flip there moves both the
  // check's expected needs and the preview draw onto a starved pool file.
  let drifted: ParityConfig | null = null;
  let driftedArchetype: string | null = null;
  for (let value = 1; value <= 3000 && drifted === null; value += 1) {
    const candidate: ParityConfig = {
      ...ledgerConfig,
      strategy: { ...ledgerConfig.strategy, audit_evidence_ttl_days: value }
    };
    const liveCells = cellsFor(candidate, sha256(stableJsonForHash(candidate as never)));
    const archetype = liveCells.get('site-1')?.brand_archetype;
    if (archetype !== undefined && archetype !== ledgerCells.get('site-1')?.brand_archetype) {
      drifted = candidate;
      driftedArchetype = archetype;
    }
  }
  expect(drifted, 'no audit_evidence_ttl_days value in 1-3000 flips site-1 under the live seed; extend the range').not.toBeNull();
  writeFileSync(configPath, stableJsonForHash(drifted as never), 'utf8');
  // Guard the probe: the drifted config really moves site-1's draw under
  // the live seed, so the post-edit surface differs from the recorded one.
  expect(
    driftedArchetype,
    'site-1 must draw ' + driftedArchetype + ' under the live seed, off the ledger archetype ' + ledgerCells.get('site-1')?.brand_archetype
  ).not.toBe(ledgerCells.get('site-1')?.brand_archetype);
  // check.fix B/F1: the evidence/facts producers stamp config_sha256 from
  // the live config bytes, so after a non-identity edit every bound
  // artifact reports STALE config — the verdict the refresh route then
  // repairs. Comparing the verdict against the ledger seed would hide the
  // drift and make the post-edit refreeze unresolvable.
  const drifted1 = await checkPools('recorded');
  expect(drifted1.code, 'post-edit check must report the config staleness: ' + drifted1.stdout + drifted1.stderr).toBe(4);
  expect(drifted1.stdout).toContain('STALE config');
  const obsPath = join(net00, 'refresh-observations.json');
  writeCitationsOnlyObservations(obsPath, [NEW_CITATION]);
  expect((await buildPools(obsPath)).code, 'the recorded append must still run post-edit').toBe(0);
  const drifted2 = await checkPools('recorded');
  expect(drifted2.code, 'the append cannot clear the config staleness: ' + drifted2.stdout + drifted2.stderr).toBe(4);
  expect(drifted2.stdout).toContain('STALE config');
  await writeAllEligible(configPath, net00, ledgerPath, NOW, 'recorded');
  const resolved = await checkPools('recorded');
  expect(resolved.code, 'the refit rebinding to the live config must settle the check: ' + resolved.stderr + resolved.stdout).toBe(0);
  writeFileSync(configPath, savedConfig);
});

// sibling-name-distinct criterion 7: a name failure is a draw failure — the
// plan halts before any per-site artifact write, the phase log records the
// failure, and --check refuses the same pools with the same need/have.
test('criterion 7: clashing business_name overrides halt the plan and fail the check with need/have', async () => {
  stage();
  const built = await buildPools();
  expect(built.code, 'build exit ' + built.code + ': ' + built.stderr).toBe(0);

  // Two configured overrides share 'Metric Anchor' with one-word remainders:
  // a binding clash under the locked rule. Reserved before any automatic
  // draw, so the first config site fails naming both.
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { sites: Array<{ site_id: string; business_name_override?: string }> };
  for (const site of config.sites) {
    if (site.site_id === 'site-1') site.business_name_override = 'Metric Anchor Journal';
    if (site.site_id === 'site-2') site.business_name_override = 'Metric Anchor Notes';
  }
  writeFileSync(configPath, stableJsonForHash(config as never), 'utf8');

  await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
  await writeAllEligible(configPath, net00, ledgerPath, NOW);

  const plan = await planError();
  expect(plan, 'the plan must refuse two clashing configured names').not.toBeNull();
  expect(plan!.message).toContain('BUSINESS_NAME');
  expect(plan!.message).toContain('site-1');
  expect(plan!.message).toContain('site-2');

  const phaseLog = JSON.parse(readFileSync(ledgerPath, 'utf8')) as { phase_log: Array<{ phase: string; status: string; site_id: string | null }> };
  const last = phaseLog.phase_log[phaseLog.phase_log.length - 1];
  expect(last.status, 'the failed draw must stay recorded on the phase log').toBe('failed');

  for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
    expect(existsSync(join(artifactRoot, siteId, '01-persona', 'persona.json')), siteId + ' must hold no persona artifact').toBe(false);
    expect(existsSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json')), siteId + ' must hold no sitemap artifact').toBe(false);
  }

  const result = await checkPools();
  expect(result.code, 'check must refuse the same names: ' + result.stdout + result.stderr).toBe(1);
  expect(result.stderr).toContain('BUSINESS_NAME');
  expect(result.stderr).toContain('site-1');
  expect(result.stderr).toContain('site-2');
  expect(result.stderr).toMatch(/need[=: ]+1/);
  expect(result.stderr).toMatch(/have[=: ]+0/);
});

// replan-fit-selection done-criteria: on a recorded network whose prospective
// draw diverged from the recorded sitemaps, a caller-stated page source
// decides which page set dilutor-fit, topic-facts and the pools preflight
// bind. --pages plan binds the pages network-plan will emit with its final
// titles (the emitted-title projection); the default recorded selection keeps
// the recorded sitemaps; a failed prospective draw halts naming the site;
// recorded consumers refuse prospective-only evidence as PLAN_FIT_STALE; an
// abandoned replan regenerates recorded evidence through the default modes.
describe('replan-fit-selection', () => {
  const SitemapPage = { slug: '', display_title: '', page_kind: '' };
  type SitemapEntry = typeof SitemapPage;

  interface FitPreviewDoc {
    binding: { pages_sha256: string };
    pages: Array<{ site_id: string; slug: string; display_title: string; page_kind: string }>;
    citations: Array<{ url: string }>;
  }

  async function runFitPages(argv: string[]): Promise<CliResult> {
    let stdout = '';
    let stderr = '';
    const code = await dilutorFitMain(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
    return { code, stdout, stderr };
  }

  async function runFactsPages(argv: string[]): Promise<CliResult> {
    let stdout = '';
    let stderr = '';
    const code = await topicFactsMain(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
    return { code, stdout, stderr };
  }

  async function checkPoolsPages(source: 'plan' | 'recorded'): Promise<CliResult> {
    let stdout = '';
    let stderr = '';
    const code = await buildPoolsMain(
      ['--network-config', configPath, '--output-dir', net00, '--check', '--pages', source],
      (chunk) => { stdout += chunk; },
      (chunk) => { stderr += chunk; }
    );
    return { code, stdout, stderr };
  }

  const FACTS_EXCERPT = 'Plan-bound fixture fact text.';

  const sitemapPageList = (): Array<{ site_id: string; slug: string; display_title: string; page_kind: string }> =>
    ['site-1', 'site-2', 'site-3', 'site-4'].flatMap((siteId) =>
      (JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: SitemapEntry[] }).pages
        .map((page) => ({ site_id: siteId, slug: page.slug, display_title: page.display_title, page_kind: page.page_kind })));

  // The recorded build writes judgments over a just-previewed fit input.
  function writeJudgments(input: FitPreviewDoc): string {
    const urls = input.citations.map((citation) => citation.url);
    const judgmentsPath = join(project.root, 'replan-fit-judgments.json');
    writeFileSync(judgmentsPath, JSON.stringify({
      pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls }))
    }, null, 2) + '\n');
    return judgmentsPath;
  }

  // Renaming the first non-client provider of the review site's geography
  // moves its provider_review page slug and title: the prospective draw
  // diverges from the recorded sitemap exactly like the #574 provider change.
  function renameTopReviewProvider(): { oldName: string; newName: string } {
    const providersPath = join(net00, 'providers.json');
    const doc = JSON.parse(readFileSync(providersPath, 'utf8')) as {
      client: { name: string };
      geographies: Array<{ target_city: string; providers: Array<{ name: string }>; ranking: { order: string[]; evidence: Array<{ provider: string }> } }>;
    };
    const geo = doc.geographies.find((entry) => entry.target_city === 'Tucson');
    expect(geo, 'a Tucson geography should exist for the review site').toBeDefined();
    const victim = geo!.providers.find((provider) => provider.name !== doc.client.name);
    expect(victim, 'a non-client provider should exist').toBeDefined();
    const oldName = victim!.name;
    const newName = oldName + ' Revisited';
    victim!.name = newName;
    geo!.ranking.order = geo!.ranking.order.map((name) => (name === oldName ? newName : name));
    for (const entry of geo!.ranking.evidence) {
      if (entry.provider === oldName) entry.provider = newName;
    }
    writeFileSync(providersPath, stableJsonForHash(doc as never), 'utf8');
    return { oldName, newName };
  }

  // Stages a fully planned recorded network: build, init, fitted freeze and
  // plan, so the ledger records completed network-plan and every site holds
  // the artifacts the recorded draw and maintenance consumers read.
  async function stagePlanned(): Promise<void> {
    stage();
    expect((await buildPools()).code, 'pool build must succeed').toBe(0);
      await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, await hostingDeps(configPath));
      writeBoundOwnership(configPath, net00);
    await writeAllEligible(configPath, net00, ledgerPath, NOW);
    expect(await planError(), 'the recorded plan must commit').toBeNull();
  }

  test('criterion 1+5: plan selection binds emitted pages with final titles, the gate accepts them and refuses recorded-only evidence on the pages axis', async () => {
    await stagePlanned();
    const recordedPages = sitemapPageList();
    renameTopReviewProvider();

    // Maintenance-bound evidence is stale on pages for the prospective draw:
    // the plan-selection preflight reports it and the gate refuses by name.
    await writeEligibility(configPath, net00, ledgerPath, NOW, undefined, 'recorded');
    const preflight = await checkPoolsPages('plan');
    expect(preflight.code, 'preflight should report the recorded-only fit stale, got: ' + preflight.stdout + preflight.stderr).toBe(4);
    expect(preflight.stdout).toContain('STALE');
    expect(preflight.stdout).toContain('pages');

    const rejected = await planError();
    expect(rejected, 'the fit gate should refuse the recorded-bound fit').not.toBeNull();
    expect(rejected!.message).toContain('PLAN_FIT_STALE');
    expect(rejected!.message).toContain('pages');

    const preview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-plan.json')]);
    expect(preview.code, 'plan preview stderr: ' + preview.stderr).toBe(0);
    const planInput = JSON.parse(readFileSync(join(project.root, 'fit-input-plan.json'), 'utf8')) as FitPreviewDoc;
    expect(planInput.pages.map((page) => page.site_id + '/' + page.slug), 'the prospective set should differ from the recorded sitemaps').not.toEqual(recordedPages.map((page) => page.site_id + '/' + page.slug));

    const freeze = await runFitPages(['--freeze', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--judgments', writeJudgments(planInput), '--now', NOW]);
    expect(freeze.code, 'plan freeze stderr: ' + freeze.stderr).toBe(0);
    const check = await runFitPages(['--check', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00]);
    expect(check.code, 'plan check stderr: ' + check.stderr).toBe(0);
    expect(check.stdout).toContain('OK');

    // Criterion 1's facts leg: the seeded facts still bind the recorded
    // pages, so the plan preflight reports them stale on the same axis even
    // with a current prospective fit, and the facts producer must bind the
    // same final projection to clear it.
    const factsStale = await checkPoolsPages('plan');
    expect(factsStale.code, 'recorded-only facts must read stale on pages: ' + factsStale.stdout + factsStale.stderr).toBe(4);
    expect(factsStale.stdout).toContain('STALE');
    expect(factsStale.stdout).toContain('pages');

    const factsPreview = await runFactsPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'facts-input-plan.json')]);
    expect(factsPreview.code, 'plan facts preview stderr: ' + factsPreview.stderr).toBe(0);
    const factsInput = JSON.parse(readFileSync(join(project.root, 'facts-input-plan.json'), 'utf8')) as {
      binding: { pages_sha256: string };
      topic_pages: Array<{ site_id: string; slug: string; page_kind: string; display_title: string }>;
      citations: Array<{ url: string }>;
    };
    expect(factsInput.binding.pages_sha256, 'the facts preview binds the same prospective page set as the fit').toBe(planInput.binding.pages_sha256);

    const sourceUrl = factsInput.citations[0].url;
    mkdirSync(join(net00, 'captures'), { recursive: true });
    writeFileSync(
      join(net00, 'captures', captureFileName(sourceUrl)),
      JSON.stringify(buildCaptureRecord({ url: sourceUrl, final_url: sourceUrl, status: 200, captured_at: NOW, text: (FACTS_EXCERPT + ' ').repeat(80) }), null, 2) + '\n'
    );
    const factsJudgmentsPath = join(project.root, 'replan-facts-judgments.json');
    writeFileSync(factsJudgmentsPath, JSON.stringify({
      pages: factsInput.topic_pages.map((page) => ({ site_id: page.site_id, slug: page.slug, facts: [{ excerpt: FACTS_EXCERPT, source_url: sourceUrl }] }))
    }, null, 2) + '\n');
    const factsFreeze = await runFactsPages(['--freeze', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--judgments', factsJudgmentsPath, '--now', NOW]);
    expect(factsFreeze.code, 'plan facts freeze stderr: ' + factsFreeze.stderr).toBe(0);
    const factsCheck = await runFactsPages(['--check', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00]);
    expect(factsCheck.code, 'plan facts check should pass: ' + factsCheck.stdout + factsCheck.stderr).toBe(0);
    expect(factsCheck.stdout).toContain('OK');

    const factsFile = JSON.parse(readFileSync(join(net00, 'topic-facts.json'), 'utf8')) as {
      binding: { pages_sha256: string };
      pages: Array<{ site_id: string; slug: string; page_kind: string; display_title: string }>;
    };
    expect(factsFile.binding.pages_sha256, 'the frozen facts bind the prospective fit binding, not the recorded pages').toBe(planInput.binding.pages_sha256);
    expect(
      factsFile.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, page_kind: page.page_kind, display_title: page.display_title })),
      'the frozen facts project exactly the prospective topic pages with their final titles'
    ).toEqual(factsInput.topic_pages.map((page) => ({ site_id: page.site_id, slug: page.slug, page_kind: page.page_kind, display_title: page.display_title })));
    const settled = await checkPoolsPages('plan');
    expect(settled.code, 'the preflight accepts once facts bind the prospective projection: ' + settled.stdout + settled.stderr).toBe(0);

    expect(await planError(), 'the gate must accept the fit bound to the pages it will emit').toBeNull();
    const emitted = sitemapPageList();
    expect(
      planInput.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, display_title: page.display_title, page_kind: page.page_kind })),
      'the plan preview must list exactly the pages network-plan emitted, with its final titles'
    ).toEqual(emitted);
    const persona = JSON.parse(readFileSync(join(artifactRoot, 'site-1', '01-persona', 'persona.json'), 'utf8')) as { business_name: string };
    expect(planInput.pages.find((page) => page.site_id === 'site-1' && page.slug === 'home')?.display_title, 'the emitted home title is the business name projection').toBe(persona.business_name);

    // Criterion 5: the artifact frozen before the committed replan stays
    // current under the maintenance selection without a second fit.
    const postCheck = await runFitPages(['--check', '--network-config', configPath, '--output-dir', net00]);
    expect(postCheck.code, 'the post-commit maintenance check should pass, got: ' + postCheck.stdout + postCheck.stderr).toBe(0);
    expect(postCheck.stdout).toContain('OK');
  });

  test('criterion 2: the default selection binds the recorded pages, loadSwapContext accepts recorded evidence and refuses the prospective binding', async () => {
    await stagePlanned();
    renameTopReviewProvider();

    const recordedPreview = await runFitPages(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-recorded.json')]);
    expect(recordedPreview.code, 'default preview stderr: ' + recordedPreview.stderr).toBe(0);
    const recordedInput = JSON.parse(readFileSync(join(project.root, 'fit-input-recorded.json'), 'utf8')) as FitPreviewDoc;
    expect(
      recordedInput.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, display_title: page.display_title, page_kind: page.page_kind })),
      'the default selection must list the recorded sitemap pages'
    ).toEqual(sitemapPageList());

    const freeze = await runFitPages(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', writeJudgments(recordedInput), '--now', NOW]);
    expect(freeze.code, 'recorded freeze stderr: ' + freeze.stderr).toBe(0);
    await expect(loadSwapContext(NETWORK_ID), 'the opener must accept evidence bound to the recorded pages').resolves.toMatchObject({ networkId: NETWORK_ID });

    const planPreview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-plan.json')]);
    expect(planPreview.code, 'plan preview stderr: ' + planPreview.stderr).toBe(0);
    const planInput = JSON.parse(readFileSync(join(project.root, 'fit-input-plan.json'), 'utf8')) as FitPreviewDoc;
    const planFreeze = await runFitPages(['--freeze', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--judgments', writeJudgments(planInput), '--now', NOW]);
    expect(planFreeze.code, 'plan freeze stderr: ' + planFreeze.stderr).toBe(0);
    await expect(loadSwapContext(NETWORK_ID)).rejects.toThrow('PLAN_FIT_STALE');

    const factsBound = await boundFactsInput(configPath, net00, ledgerPath, 'recorded');
    const recordedSet = new Set(recordedInput.pages.map((page) => page.site_id + '/' + page.slug));
    expect(factsBound.binding.pages_sha256, 'recorded topic-facts binds the recorded pages').toBe(recordedInput.binding.pages_sha256);
    for (const page of factsBound.topic_pages) {
      expect(recordedSet.has(page.site_id + '/' + page.slug), page.site_id + '/' + page.slug + ' must be a recorded page').toBe(true);
      expect(TOPIC_PAGE_KINDS, 'topic pages stay on the topic kinds').toContain(page.page_kind);
    }
  });

  test('criterion 3: unchanged prospective pages equal the recorded binding and the plan-selection checks pass without rewriting evidence', async () => {
    await stagePlanned();
    const eligibilityBefore = readFileSync(eligibilityPath, 'utf8');

    const planPreview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-plan.json')]);
    expect(planPreview.code, 'plan preview stderr: ' + planPreview.stderr).toBe(0);
    const planInput = JSON.parse(readFileSync(join(project.root, 'fit-input-plan.json'), 'utf8')) as FitPreviewDoc;
    const recordedPreview = await runFitPages(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-recorded.json')]);
    const recordedInput = JSON.parse(readFileSync(join(project.root, 'fit-input-recorded.json'), 'utf8')) as FitPreviewDoc;
    expect(planInput.binding.pages_sha256, 'equal draws share one pages hash').toBe(recordedInput.binding.pages_sha256);
    expect(
      planInput.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, display_title: page.display_title, page_kind: page.page_kind })),
      'plan and maintenance selections produce the same fit input'
    ).toEqual(recordedInput.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, display_title: page.display_title, page_kind: page.page_kind })));

    const check = await runFitPages(['--check', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00]);
    expect(check.code, 'plan check should pass on the unchanged network: ' + check.stdout + check.stderr).toBe(0);
    expect(check.stdout).toContain('OK');
    const factsCheck = await runFactsPages(['--check', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00]);
    expect(factsCheck.code, 'plan facts check should pass: ' + factsCheck.stdout + factsCheck.stderr).toBe(0);
    const poolsCheck = await checkPoolsPages('plan');
    expect(poolsCheck.code, 'plan preflight should pass on unchanged pages: ' + poolsCheck.stdout + poolsCheck.stderr).toBe(0);
    const planFacts = await boundFactsInput(configPath, net00, ledgerPath, 'plan');
    const recordedFacts = await boundFactsInput(configPath, net00, ledgerPath, 'recorded');
    expect(planFacts.binding.pages_sha256, 'topic-facts binds the same final page projection under both selections').toBe(recordedFacts.binding.pages_sha256);
    expect(readFileSync(eligibilityPath, 'utf8'), 'no check rewrote the bound evidence').toBe(eligibilityBefore);
  });

  test('criterion 4: a failed prospective draw halts the plan-selection preview and check naming the site, while the default preview keeps the recorded pages', async () => {
    await stagePlanned();
    const questionsPath = join(net00, 'pools', 'qa-questions.json');
    const questions = JSON.parse(readFileSync(questionsPath, 'utf8')) as { questions: unknown[] };
    questions.questions = [];
    writeFileSync(questionsPath, stableJsonForHash(questions as never), 'utf8');
    writeBoundOwnership(configPath, net00);

    const preview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-plan.json')]);
    expect(preview.code, 'a failed draw must halt the plan preview').not.toBe(0);
    expect(preview.stderr).toContain('HALT');
    expect(preview.stderr).toContain('site-4');

    const check = await runFitPages(['--check', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00]);
    expect(check.code, 'a failed draw must halt the plan check').not.toBe(0);
    expect(check.stderr).toContain('HALT');
    expect(check.stderr).toContain('site-4');
    expect(check.stdout + check.stderr).not.toContain('OK');

    const poolsCheck = await checkPoolsPages('plan');
    expect(poolsCheck.code, 'the plan preflight must halt on the failed draw').toBe(1);
    expect(poolsCheck.stderr).toContain('site-4');

    const recordedPreview = await runFitPages(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-recorded.json')]);
    expect(recordedPreview.code, 'the default preview still previews the recorded pages: ' + recordedPreview.stderr).toBe(0);
    const recordedInput = JSON.parse(readFileSync(join(project.root, 'fit-input-recorded.json'), 'utf8')) as FitPreviewDoc;
    expect(recordedInput.pages.length, 'the recorded page set stays readable under a failed draw').toBeGreaterThan(0);
  });

  test('criterion 6: an abandoned replan regenerates recorded evidence the recorded consumers accept, without touching the saved sitemaps', async () => {
    await stagePlanned();
    renameTopReviewProvider();
    const sitemapBytes = new Map(sitemapPageList().map((page) => [page.site_id + '/' + page.slug, page.display_title]));

    const planPreview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'fit-input-plan.json')]);
    expect(planPreview.code, 'plan preview stderr: ' + planPreview.stderr).toBe(0);
    const planInput = JSON.parse(readFileSync(join(project.root, 'fit-input-plan.json'), 'utf8')) as FitPreviewDoc;
    const planFreeze = await runFitPages(['--freeze', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--judgments', writeJudgments(planInput), '--now', NOW]);
    expect(planFreeze.code, 'prospective freeze stderr: ' + planFreeze.stderr).toBe(0);

    // The replan is abandoned: the existing maintenance producer rebinding
    // restores recorded evidence; the prospective hash is never accepted.
    await writeEligibility(configPath, net00, ledgerPath, NOW, undefined, 'recorded');
    const check = await runFitPages(['--check', '--network-config', configPath, '--output-dir', net00]);
    expect(check.code, 'the recorded refit must pass the default check: ' + check.stdout + check.stderr).toBe(0);
    expect(check.stdout).toContain('OK');
    const factsCheck = await runFactsPages(['--check', '--network-config', configPath, '--output-dir', net00]);
    expect(factsCheck.code, 'the recorded facts reseed must pass the default check: ' + factsCheck.stdout + factsCheck.stderr).toBe(0);
    await expect(loadSwapContext(NETWORK_ID), 'the recorded consumer accepts the regenerated evidence').resolves.toMatchObject({ networkId: NETWORK_ID });

    for (const page of sitemapPageList()) {
      expect(page.display_title, 'the saved sitemap stays untouched: ' + page.site_id + '/' + page.slug).toBe(sitemapBytes.get(page.site_id + '/' + page.slug));
    }
    const artifact = JSON.parse(readFileSync(eligibilityPath, 'utf8')) as { binding: { pages_sha256: string } };
    expect(artifact.binding.pages_sha256, 'the recorded binding is restored, not the prospective hash').not.toBe(planInput.binding.pages_sha256);
  });

  // recorded-pair-rederive criterion 5: after a provider change, the real
  // dilutor-fit producer's plan-selection freeze followed by network-plan
  // succeeds in one pass — the fit binds the prospective pages before any
  // sitemap is rewritten, and the final link-plan/dilutors pairs cover the
  // emitted review-site sitemap pages.
  test('recorded-pair-rederive criterion 5: a plan-selection dilutor-fit freeze then network-plan rebuilds pairs over the emitted review-site sitemaps', async () => {
    await stagePlanned();
    const { oldName, newName } = renameTopReviewProvider();
    const oldSlug = slugify(oldName);
    const newSlug = slugify(newName);
    const slugsOf = (siteId: string): string[] =>
      (JSON.parse(readFileSync(join(artifactRoot, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: Array<{ slug: string }> }).pages
        .map((page) => page.slug);
    const recordedSitemap2 = slugsOf('site-2');
    expect(recordedSitemap2).toContain(oldSlug);

    const preview = await runFitPages(['--preview', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--out', join(project.root, 'rederive-fit-input.json')]);
    expect(preview.code, 'plan preview stderr: ' + preview.stderr).toBe(0);
    const planInput = JSON.parse(readFileSync(join(project.root, 'rederive-fit-input.json'), 'utf8')) as FitPreviewDoc;

    const freeze = await runFitPages(['--freeze', '--pages', 'plan', '--network-config', configPath, '--output-dir', net00, '--judgments', writeJudgments(planInput), '--now', NOW]);
    expect(freeze.code, 'plan freeze stderr: ' + freeze.stderr).toBe(0);
    // No intermediate sitemap write: the recorded sitemap still names the
    // retired provider page while the frozen fit already binds the renamed
    // prospective page — the prospective binding, not a rewritten sitemap,
    // is what lets network-plan proceed.
    expect(slugsOf('site-2'), 'the fit step must not rewrite the recorded sitemap').toEqual(recordedSitemap2);

    expect(await planError(), 'network-plan accepts the prospective freeze without a second fit').toBeNull();
    const emitted2 = slugsOf('site-2');
    expect(emitted2, 'the emitted review sitemap carries the renamed provider page').toContain(newSlug);
    expect(emitted2, 'the retired provider page is gone').not.toContain(oldSlug);
    const pairPages = (rel: string): string[] =>
      (JSON.parse(readFileSync(join(artifactRoot, 'site-2', rel), 'utf8')) as { pages: Array<{ slug: string }> }).pages.map((page) => page.slug);
    expect(pairPages('04-content/link-plan.json'), 'the rebuilt link-plan covers the emitted sitemap in order').toEqual(emitted2);
    expect(pairPages('04-content/dilutors.json'), 'the rebuilt dilutors cover the emitted sitemap in order').toEqual(emitted2);
  });
});
