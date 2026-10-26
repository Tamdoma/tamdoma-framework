// Contact page e2e (plan D13, criterion 8): the real pool build, planner,
// brief preparation, session writes, assemble-page, frozen renderer and
// network build run against a five-site fixture network under the OS temp
// dir — one site per type plus site-5, a second local_qa ordered last whose
// contact slug and pair become read-only peer reservations under an update
// cycle on sites 1-4.
//
//   bun test .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInit, type InitDeps } from '../../arch-plan-satellite-network/scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';
import { ensureDilutorLivenessStub } from '../../test-audit-satellite-network/test/dilutor-liveness-stub';
import * as vocabulary from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { updateNetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import { treeHash } from '../../_shared/libraries/tree-hash';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import {
  AFFECTED,
  ASSEMBLE,
  buildNetworkInputs,
  buildPreHaltInputs,
  CONTACT_POOL_REL,
  distFile,
  finalBody,
  FROZEN,
  METHODOLOGY,
  NETWORK_ID,
  NETWORK_ID_MISS,
  NETWORK_ID_PAIRS,
  NETWORK_ID_SHORT,
  PEER,
  PREP,
  readJson,
  REVIEW_KINDS,
  runScript,
  seedEligible,
  seedRoot,
  sessionBody,
  treeBytes,
  writeEvidence,
  writeFile,
  writeJson,
  writeManifest,
  writeToolEvidence,
  assertByteIdentical,
  WORKTREE,
  type BriefDoc,
  type RunNet,
} from './contact-page-e2e.fixtures';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';

let runRoot: string | null = null;
let savedCwd: string | null = null;
const savedEnv: Record<string, string | undefined> = {};

// The temp root doubles as the evidence path the worker report records; the
// suite keeps it and prints it instead of deleting it.
function ensureRunRoot(): string {
  if (runRoot === null) {
    runRoot = realpathSync(mkdtempSync(join(tmpdir(), 'contact-page-e2e-')));
    for (const name of ['CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'AUDIT_SATELLITE_LIGHTHOUSE_VERSION', 'AUDIT_SATELLITE_EXIFTOOL_VERSION']) savedEnv[name] = process.env[name];
    process.env.CLAUDE_PROJECT_DIR = runRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(runRoot, '.spec');
    resetRepoRootCache();
    process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = '12.4.0';
    process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
    // seedRoot git-inits runRoot; cwd must resolve to the same checkout so the
    // env/cwd repo-root guard accepts in-process calls while env is pinned.
    savedCwd = process.cwd();
    process.chdir(runRoot);
  }
  return runRoot;
}

afterAll(() => {
  if (savedCwd !== null) process.chdir(savedCwd);
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

interface ContactPair {
  field_profile: string;
  layout: string;
}

interface SitemapPage {
  slug: string;
  page_kind: string;
  url_path: string;
  display_title: string;
  parent_url_path: string | null;
  depth: number;
  noindex?: boolean;
  contact_pair?: ContactPair;
}

function sitemapPages(net: RunNet, siteId: string): SitemapPage[] {
  return readJson<{ pages: SitemapPage[] }>(join(net.artifactRoot, siteId, '03-ia/sitemap.json')).pages;
}

function contactEntry(net: RunNet, siteId: string): SitemapPage {
  const page = sitemapPages(net, siteId).find((entry) => entry.page_kind === 'contact');
  expect(page, siteId + ' should draw a contact page').toBeDefined();
  return page!;
}

function briefAt(net: RunNet, siteId: string, slug: string): BriefDoc & { contact_pair?: ContactPair } {
  return readJson<BriefDoc & { contact_pair?: ContactPair }>(join(net.artifactRoot, siteId, '04-content/briefs', slug + '.json'));
}

function siteTree(net: RunNet, siteId: string): Map<string, Buffer> {
  return treeBytes(join(net.artifactRoot, siteId));
}

function pairKey(pair: ContactPair | undefined): string {
  expect(pair, 'contact entry should carry contact_pair').toBeDefined();
  return pair!.field_profile + ':' + pair!.layout;
}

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
  return { hosting, networkKey: 'test/repo/' + config.network_id };
}

async function planAndPrep(net: RunNet): Promise<void> {
  await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
  await seedEligible(net);
  await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
  // Prep's direction step, played by the hand-written fixture file.
  const siteIds = (readJson<{ sites: { site_id: string }[] }>(net.configPath)).sites.map((site) => site.site_id);
  for (const siteId of siteIds) writeDirectionForSite(net.artifactRoot, siteId);
  const prep = runScript(net.root, PREP, [net.networkId]);
  expect(prep.code, 'prepare-briefs exit ' + prep.code + ': ' + prep.stderr + prep.stdout).toBe(0);
}

describe('contact page end-to-end', () => {
  // dilutor-liveness: the real per-site audit probes manifest dilutor URLs
  // over HTTP; the fixture config rebases the probe origin onto this loopback
  // stub, so it must answer inside this test process.
  ensureDilutorLivenessStub();
  test('pool build, plan, write, assemble, render and build over a five-site network', async () => {
    const root = ensureRunRoot();
    const net = seedRoot(root, NETWORK_ID);
    await buildNetworkInputs(net);
    await planAndPrep(net);

    // Recorded draws before the update marks site-5 read-only.
    const firstDraw = new Map<string, { slug: string; pairKey: string; urlPath: string }>();
    for (const siteId of [...AFFECTED, PEER]) {
      const entry = contactEntry(net, siteId);
      firstDraw.set(siteId, { slug: entry.slug, pairKey: pairKey(entry.contact_pair), urlPath: entry.url_path });
    }
    const drawnSlugs = [...firstDraw.values()].map((entry) => entry.slug);
    const drawnPairs = [...firstDraw.values()].map((entry) => entry.pairKey);
    expect(new Set(drawnSlugs).size, 'contact slugs must draw without replacement').toBe(5);
    expect(new Set(drawnPairs).size, 'contact pairs must draw without replacement').toBe(5);

    // Write + assemble: every sitemap page on the four affected sites gets a
    // session body, an evidence draft, and a real assemble-page run; site-2
    // review pages carry the methodology note their kind requires.
    const scopeWord: Record<string, string> = { 'site-1': 'desert', 'site-2': 'tucson', 'site-3': 'river', 'site-4': 'answers' };
    for (const siteId of AFFECTED) {
      for (const page of sitemapPages(net, siteId)) {
        const brief = briefAt(net, siteId, page.slug);
        const session = sessionBody(scopeWord[siteId], brief, {
          methodology: siteId === 'site-2' && REVIEW_KINDS.has(page.page_kind)
        });
        const final = finalBody(session, brief);
        writeEvidence(net, siteId, page.slug, { body: final });
        const bodyPath = join(net.artifactRoot, siteId, '04-content', 'bodies', page.slug + '.body.md');
        writeFile(bodyPath, session);
        const result = runScript(net.root, ASSEMBLE, [
          join(net.artifactRoot, siteId, '04-content/briefs', page.slug + '.json'),
          bodyPath
        ]);
        expect(result.code, 'assemble ' + siteId + '/' + page.slug + ': ' + result.stderr + result.stdout).toBe(0);
        expect(result.stdout.startsWith('ASSEMBLY_OK ' + page.slug)).toBe(true);
      }
      writeManifest(net, siteId, sitemapPages(net, siteId).map((page) => ({
        slug: page.slug,
        kind: page.page_kind,
        clientLink: briefAt(net, siteId, page.slug).client_link,
        dilutors: briefAt(net, siteId, page.slug).dilutors
      })));
      // The audit's dilutor provenance check requires every manifest dilutor
      // link to appear under placed_dilutor_urls.
      const manifestPath = join(net.artifactRoot, siteId, '04-content', 'weave-manifest.json');
      const manifest = readJson<{ placed_dilutor_urls: unknown[]; pages: { slug: string }[] }>(manifestPath);
      manifest.placed_dilutor_urls = sitemapPages(net, siteId).flatMap((page) =>
        briefAt(net, siteId, page.slug).dilutors.map((dilutor) => ({
          site_id: siteId,
          page_slug: page.slug,
          url: dilutor.url,
          iso_timestamp: FROZEN
        }))
      );
      writeJson(manifestPath, manifest);
    }

    const affectedBeforeUpdate = new Map(AFFECTED.map((id) => [id, siteTree(net, id)] as const));

    // The update cycle opens sites 1-4 and marks the fifth site deployed, so
    // the update plan treats it as read-only and its draws stay reserved.
    const ledgerPath = join(net.controlRoot, 'ledger.json');
    await updateNetworkLedger(ledgerPath, (ledger) => {
      const updated = openUpdateCycle(ledger, {
        cycle_id: 'cycle-1',
        opened_at: FROZEN,
        sites: [
          ...AFFECTED.map((site_id) => ({ site_id, state: 'open' as const })),
          { site_id: PEER, state: 'deployed' as const }
        ].map((site) => ({
          site_id: site.site_id,
          state: site.state,
          suggestions_sha256: 'a'.repeat(64),
          baseline_revision: 'b'.repeat(64),
          baseline_dist_tree_hash: 'c'.repeat(64),
          ideas: []
        })),
        gate_intent: null
      });
      // favicon-audit: PEER never renders in this run, so it must not sit in
      // the audit's held set; mark it archived alongside its deployed cycle
      // entry (cycle state and site lifecycle are independent fields).
      updated.sites = updated.sites.map((site) =>
        site.site_id === PEER ? { ...site, current_state: 'archived' } : site
      );
      return updated;
    });

    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });

    // Update stability: every affected dir is byte-identical, contact slugs
    // and pairs reproduce, the peer's reserved pair and slug stay untouched,
    // and no site gains a second contact or thank-you page.
    for (const siteId of AFFECTED) {
      const entry = contactEntry(net, siteId);
      const before = firstDraw.get(siteId)!;
      expect(entry.slug, siteId + ' contact slug should reproduce under the update plan').toBe(before.slug);
      expect(pairKey(entry.contact_pair), siteId + ' contact pair should reproduce under the update plan').toBe(before.pairKey);
      expect(entry.url_path).toBe(before.urlPath);
      const pages = sitemapPages(net, siteId);
      expect(pages.filter((page) => page.page_kind === 'contact').length, siteId + ' update plan must not add a contact page').toBe(1);
      expect(pages.filter((page) => page.page_kind === 'thank_you').length, siteId + ' update plan must not add a thank-you page').toBe(1);
      // 0.2.0 link plans are re-derived under the update: a deployed peer's
      // recorded anchor spend shifts the deficit, so link-plan.json may
      // legitimately differ while every other byte is stable.
      const stripPlan = (tree: Map<string, Buffer>): Map<string, Buffer> => {
        const next = new Map(tree);
        next.delete('04-content/link-plan.json');
        return next;
      };
      assertByteIdentical(siteId + ' under the update plan', stripPlan(affectedBeforeUpdate.get(siteId)!), stripPlan(siteTree(net, siteId)));
    }
    const peerPair = firstDraw.get(PEER)!.pairKey;
    const peerSlug = firstDraw.get(PEER)!.slug;
    for (const siteId of AFFECTED) {
      const entry = contactEntry(net, siteId);
      expect(pairKey(entry.contact_pair) === peerPair, siteId + ' must not draw the reserved peer pair ' + peerPair).toBe(false);
      expect(entry.slug === peerSlug, siteId + ' must not draw the reserved peer slug ' + peerSlug).toBe(false);
    }

    // Rerun determinism: same inputs, byte-identical trees and the same draws.
    const affectedBeforeRerun = new Map(AFFECTED.map((id) => [id, siteTree(net, id)] as const));
    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    for (const siteId of AFFECTED) {
      assertByteIdentical(siteId + ' across rerun', affectedBeforeRerun.get(siteId)!, siteTree(net, siteId));
      const entry = contactEntry(net, siteId);
      expect(entry.slug).toBe(firstDraw.get(siteId)!.slug);
      expect(pairKey(entry.contact_pair)).toBe(firstDraw.get(siteId)!.pairKey);
    }

    // Render + build: frozen bundle, real audit (fabricated tool
    // evidence), build record and network comparison per affected site.
    const tokenGen = await import(join(WORKTREE, '.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts'));
    const { canChrome } = await import('./fixture-ctx');
    canChrome(net, AFFECTED);
    const config = readJson<Record<string, unknown>>(net.configPath);
    for (const siteId of AFFECTED) {
      const persona = readJson<Record<string, unknown>>(join(net.artifactRoot, siteId, '01-persona/persona.json'));
      writeFile(join(net.artifactRoot, siteId, '05-design-system', 'tokens.yaml'), tokenGen.generateSatelliteTokens(persona));
      await writeToolEvidence(net, siteId, config);
    }
    const render = await import('../scripts/render-sites');
    const summary = await render.renderSites(NETWORK_ID, [...AFFECTED], {
      audit_evidence_dir: join(net.root, '.fixture-evidence'),
      frozen_time_iso: FROZEN
    });
    expect(summary.sites.length).toBe(AFFECTED.length);
    for (const site of summary.sites) {
      expect(site.auditStatus, site.siteId + ' audit status').toBe('pass');
      expect(site.distHash).toMatch(/^[a-f0-9]{64}$/);
    }
    expect(['pass', 'skipped'].includes(summary.comparisonStatus), 'comparison status ' + summary.comparisonStatus).toBe(true);

    // Bounded rerender: only site-1 re-renders, its dist tree reproduces the
    // first render, and the read-only peer site-5 stays untouched.
    const firstDist = new Map<string, string>();
    for (const siteId of AFFECTED) {
      firstDist.set(siteId, await treeHash(join(net.artifactRoot, siteId, '07-build', 'dist'), []));
    }
    const peerDist = join(net.artifactRoot, PEER, '07-build', 'dist');
    const peerTreeBefore = existsSync(peerDist) ? null : siteTree(net, PEER);
    if (peerTreeBefore === null) firstDist.set(PEER, await treeHash(peerDist, []));
    const second = await render.renderSites(NETWORK_ID, ['site-1'], {
      audit_evidence_dir: join(net.root, '.fixture-evidence'),
      frozen_time_iso: FROZEN
    });
    expect(second.sites.map((site) => site.siteId)).toEqual(['site-1']);
    expect(second.sites[0].distHash, 'site-1 dist hash should be identical across the bounded rerender').toBe(firstDist.get('site-1') ?? '');
    if (peerTreeBefore === null) {
      expect(await treeHash(peerDist, []), 'site-5 dist tree must be unchanged by the bounded rerender').toBe(firstDist.get(PEER)!);
    } else {
      assertByteIdentical('site-5 under the bounded rerender', peerTreeBefore, siteTree(net, PEER));
    }

    // Page-level assertions on the built dist: a rendered contact page with
    // no form element, a noindex thank-you page absent from sitemap.xml, and a
    // footer contact link on every page.
    for (const siteId of AFFECTED) {
      const contact = contactEntry(net, siteId);
      const thankYou = sitemapPages(net, siteId).find((page) => page.page_kind === 'thank_you');
      expect(thankYou, siteId + ' should draw a thank-you page').toBeDefined();
      expect(thankYou!.url_path).toBe(contact.url_path + '/thank-you');
      expect(thankYou!.noindex, siteId + ' thank-you sitemap entry should be noindex').toBe(true);
      expect(briefAt(net, siteId, contact.slug).contact_pair).toEqual(contact.contact_pair);

      const html = readFileSync(distFile(net, siteId, contact.url_path), 'utf8');
      expect(html.includes('<form'), siteId + ' contact page must emit no form').toBe(false);
      expect(html.includes('<input'), siteId + ' contact page must emit no inputs').toBe(false);
      expect(html.includes('<textarea'), siteId + ' contact page must emit no textarea').toBe(false);

      const thankYouHtml = readFileSync(distFile(net, siteId, thankYou!.url_path), 'utf8');
      expect(thankYouHtml.includes('<meta name="robots" content="noindex">'), siteId + ' thank-you page should be noindex').toBe(true);
      const sitemapXml = readFileSync(join(net.artifactRoot, siteId, '07-build', 'dist', 'sitemap.xml'), 'utf8');
      expect(sitemapXml.includes(thankYou!.url_path), siteId + ' thank-you route must stay out of sitemap.xml').toBe(false);
      expect(sitemapXml.includes(contact.url_path), siteId + ' contact route should be in sitemap.xml').toBe(true);

      const dist = join(net.artifactRoot, siteId, '07-build', 'dist');
      const htmlFiles = readdirSync(dist, { recursive: true })
        .map(String)
        .filter((name) => name.endsWith('.html'));
      const footerLink = 'href="' + contact.url_path + '"';
      for (const file of htmlFiles) {
        const pageHtml = readFileSync(join(dist, file), 'utf8');
        expect(pageHtml.includes(footerLink), siteId + '/' + file + ' should carry the footer contact link').toBe(true);
        expect(pageHtml.includes('<form'), siteId + '/' + file + ' must emit no form').toBe(false);
      }
    }

    process.stdout.write('E2E_TEMP_ROOT ' + net.root + '\n');
  }, 240000);

  test('missing contact pool halts CONTACT_POOL_MISSING before any site write', async () => {
    const root = ensureRunRoot();
    const net = seedRoot(root, NETWORK_ID_MISS);
    await buildNetworkInputs(net);
    rmSync(join(net.artifactRoot, CONTACT_POOL_REL));
    await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
    let message = '';
    try {
      await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('CONTACT_POOL_MISSING'), 'missing pool should halt CONTACT_POOL_MISSING, got: ' + message).toBe(true);
    expect(message.includes('required'), 'the halt should name required and available counts, got: ' + message).toBe(true);
    expect(existsSync(join(net.artifactRoot, 'site-1', '01-persona/persona.json')), 'no persona may be written before the halt').toBe(false);
  });

  test('a contact pool smaller than the network halts CONTACT_POOL_TOO_SMALL at plan', async () => {
    const root = ensureRunRoot();
    const net = seedRoot(root, NETWORK_ID_SHORT);
    await buildNetworkInputs(net);
    const poolPath = join(net.artifactRoot, CONTACT_POOL_REL);
    const pool = readJson<{ slugs: string[] }>(poolPath);
    pool.slugs = pool.slugs.slice(0, 4);
    writeJson(poolPath, pool);
    await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
    let message = '';
    try {
      await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('CONTACT_POOL_TOO_SMALL'), 'short pool should halt CONTACT_POOL_TOO_SMALL, got: ' + message).toBe(true);
    expect(message.includes('5') && message.includes('4'), 'the halt should name required and available counts, got: ' + message).toBe(true);
    expect(existsSync(join(net.artifactRoot, 'site-1', '01-persona/persona.json')), 'no persona may be written before the halt').toBe(false);
  });

  test('a network larger than the contact pair count halts naming both counts', async () => {
    const root = ensureRunRoot();
    // Sixteen pairs exist; seventeen sites can never allocate. Seventeen
    // sites exceed the local_qa persona cell space (12), so the pair-cap
    // halt must fire before pool consumption — only the pre-halt inputs
    // (providers, citations) are provisioned.
    const net = seedRoot(root, NETWORK_ID_PAIRS, 12);
    await buildPreHaltInputs(net);
    await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
    let message = '';
    try {
      await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('CONTACT_PAIRS_EXHAUSTED'), 'oversized network should halt CONTACT_PAIRS_EXHAUSTED, got: ' + message).toBe(true);
    expect(message.includes('17') && message.includes('16'), 'the halt should name site and pair counts, got: ' + message).toBe(true);
    expect(existsSync(join(net.artifactRoot, 'site-1', '01-persona/persona.json')), 'no persona may be written before the halt').toBe(false);
  });

  test('a 15-site network halts with 14 contact pairs and draws 15 distinct pairs with the real pool', async () => {
    const root = ensureRunRoot();
    const net = seedRoot(root, 'contact-page-e2e-15-2026-q1', 10);
    await buildNetworkInputs(net);
    await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
    await seedEligible(net);
    const shortPool: vocabulary.ContactPair[] = vocabulary.contactPairs().slice(0, 14);
    const poolSpy = spyOn(vocabulary, 'contactPairs').mockReturnValue(shortPool);
    try {
      await expect(runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }))
        .rejects.toThrow('CONTACT_PAIRS_EXHAUSTED: ' + net.networkId + ': 15 sites > 14 contact pairs');
    } finally {
      poolSpy.mockRestore();
    }
    const config = readJson<{ sites: { site_id: string }[] }>(net.configPath);
    for (const site of config.sites) {
      expect(existsSync(join(net.artifactRoot, site.site_id, '01-persona/persona.json'))).toBe(false);
    }
    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    const keys = config.sites.map((site) => pairKey(contactEntry(net, site.site_id).contact_pair));
    expect(keys.length).toBe(15);
    expect(new Set(keys).size, 'all 15 contact pairs must draw without replacement').toBe(15);
  }, 180000);
});
