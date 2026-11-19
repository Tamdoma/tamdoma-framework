// Editorial identity e2e (plan D14): the real generator, planner, brief
// preparation, and verify-network repeat pass run against a five-site fixture
// network under the OS temp dir. Sites 4 and 5 are read-only peers — persona
// schema 1.0.0 and 1.1.0 respectively, with the 1.1.0 peer ordered after
// affected site-3 in config so its identity must be pre-reserved.
//
//   bun test ./.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, realpathSync, readdirSync } from 'node:fs';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { runInit, type InitDeps } from '../../arch-plan-satellite-network/scripts/init';
import { memoryHostingLedger } from '../../_shared/libraries/hosting-ledger/index';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';
import { updateNetworkLedger, type NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { openUpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';
import type { Persona } from '../scripts/generate-persona';
import {
  AFFECTED,
  ASSEMBLE,
  AUTHOR,
  buildConfig,
  buildNetworkInputs,
  DISCLAIMER,
  METHODOLOGY,
  REVIEW_KINDS,
  FROZEN,
  finalBody,
  seedEligible,
  NETWORK_ID,
  NETWORK_ID_POOL,
  ONE_PERSON,
  PEER_LEGACY,
  PEER_MODERN,
  PREP,
  readJson,
  runScript,
  seedRoot,
  sessionBody,
  treeBytes,
  VERIFY,
  writeChrome,
  writeEvidence,
  writeFile,
  writeJson,
  writeManifest,
  writePageFile,
  writePeerContent,
  type BriefDoc,
  type RunNet,
} from './editorial-identity-e2e.fixtures';
import { writeDirectionForSite } from '../../write-satellite-content/test/direction-fixture';

let runRoot: string | null = null;
let savedCwd: string | null = null;
const savedEnv: Record<string, string | undefined> = {};

// The temp root doubles as the evidence path the worker report records; the
// suite keeps it and prints it instead of deleting it.
function ensureRunRoot(): string {
  if (runRoot === null) {
    runRoot = realpathSync(mkdtempSync(join(tmpdir(), 'editorial-identity-e2e-')));
    for (const name of ['CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT']) savedEnv[name] = process.env[name];
    process.env.CLAUDE_PROJECT_DIR = runRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(runRoot, '.spec');
    resetRepoRootCache();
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
  resetRepoRootCache();
});

interface SitemapPage {
  slug: string;
  page_kind: string;
  url_path: string;
  display_title: string;
}

function sitemapPages(net: RunNet, siteId: string): SitemapPage[] {
  return readJson<{ pages: SitemapPage[] }>(join(net.artifactRoot, siteId, '03-ia/sitemap.json')).pages;
}

function aboutSlug(net: RunNet, siteId: string): string {
  const page = sitemapPages(net, siteId).find((entry) => entry.page_kind === 'about');
  expect(page, siteId + ' should draw an about page').toBeDefined();
  return page!.slug;
}

function disclaimerSlug(net: RunNet, siteId: string): string {
  const page = sitemapPages(net, siteId).find((entry) => entry.page_kind !== 'about');
  return page!.slug;
}

function personaAt(net: RunNet, siteId: string): Persona {
  return readJson<Persona>(join(net.artifactRoot, siteId, '01-persona/persona.json'));
}

function briefAt(net: RunNet, siteId: string, slug: string): BriefDoc {
  return readJson<BriefDoc>(join(net.artifactRoot, siteId, '04-content/briefs', slug + '.json'));
}

function briefSlugs(net: RunNet, siteId: string): string[] {
  return readdirSync(join(net.artifactRoot, siteId, '04-content/briefs'))
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.slice(0, -'.json'.length))
    .sort();
}

// Fresh-path runInit calls inject a memory ledger mirroring the config's
// cf_hosting_pool: the pool's labels and env names survive the published
// bytes unchanged so the seeded draws match production, and the seed keeps
// one enabled account per site plus headroom — seven spare, enough that an
// earlier same-repo sibling holding five seeded ids still leaves one free
// account per site plus two. Tests never touch D1.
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
  for (let index = pool.length; index < config.sites.length + 7; index += 1) {
    const env = 'CF_ACCT_' + String(index + 1);
    await hosting.query(
      "INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at) VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')",
      ['0'.repeat(30) + String(index + 1).padStart(2, '0'), 'acct-' + String(index + 1), env + '_ACCOUNT_ID', env + '_API_TOKEN']
    );
  }
  return { hosting, networkKey: 'test/repo/' + config.network_id, earlyCheck: async () => ({ ok: true, verified: [], problems: [] }) };
}

describe('editorial identity end-to-end', () => {
  beforeAll(() => { ensureRunRoot(); });

  test('real generator, planner, prep and repeat check over a mixed peer network', async () => {
    const root = ensureRunRoot();
    const net = seedRoot(root, NETWORK_ID);
    await buildNetworkInputs(net);
    await runInit({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN }, await hostingDeps(net.configPath));
    await seedEligible(net);
    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });

    // Prep's direction step, played by the hand-written fixture files.
    for (const siteId of (readJson<{ sites: { site_id: string }[] }>(net.configPath)).sites.map((site) => site.site_id)) {
      writeDirectionForSite(net.artifactRoot, siteId);
    }
    // Brief preparation on the post-deploy ledger covers all five sites while
    // every persona is still 1.1.0.
    const prep = runScript(net.root, PREP, [NETWORK_ID]);
    expect(prep.code, 'prepare-briefs exit ' + prep.code + ': ' + prep.stderr + prep.stdout).toBe(0);

    // Affected-site content: every sitemap page gets a session body, the real
    // injection helpers produce the final body, and the record writes match
    // what assemble-page would emit. site-2's About page runs through the real
    // assemble-page CLI so the supplied author name passes assembly.
    const site2About = aboutSlug(net, 'site-2');
    const scopeWord: Record<string, string> = { 'site-1': 'desert', 'site-2': 'tucson', 'site-3': 'river' };
    let assembledSlug: string | null = null;
    for (const siteId of AFFECTED) {
      const about = aboutSlug(net, siteId);
      const disclaimerAt = (siteId === 'site-2' || siteId === 'site-3') ? disclaimerSlug(net, siteId) : null;
      for (const page of sitemapPages(net, siteId)) {
        const brief = briefAt(net, siteId, page.slug);
        const session = sessionBody(scopeWord[siteId], brief, {
          onePerson: page.slug === about && (siteId === 'site-1' || siteId === 'site-2'),
          disclaimer: page.slug === disclaimerAt ? DISCLAIMER : undefined,
          extra: siteId === 'site-2' && page.slug === about
            ? AUTHOR + ' edits every field note before it ships.'
            : siteId === 'site-2' && REVIEW_KINDS.has(page.page_kind)
              ? METHODOLOGY
              : undefined
        });
        const final = finalBody(session, brief);
        if (siteId === 'site-2' && page.slug === site2About) {
          writeEvidence(net, siteId, page.slug, { body: final });
          const bodyPath = join(net.root, 'session-bodies', siteId + '-' + page.slug + '.md');
          writeFile(bodyPath, session);
          const result = runScript(net.root, ASSEMBLE, [
            join(net.artifactRoot, siteId, '04-content/briefs', page.slug + '.json'),
            bodyPath
          ]);
          expect(result.code, 'assemble site-2/' + page.slug + ': ' + result.stderr + result.stdout).toBe(0);
          expect(result.stdout.startsWith('ASSEMBLY_OK ' + page.slug)).toBe(true);
          assembledSlug = page.slug;
          continue;
        }
        writePageFile(net, siteId, page.slug, page.page_kind, page.url_path, page.display_title, final);
        writeEvidence(net, siteId, page.slug, {
          disclaimerSentence: page.slug === disclaimerAt ? DISCLAIMER : undefined,
          sessionHashForDisclaimer: page.slug === disclaimerAt ? sha256(session) : undefined
        });
      }
      writeChrome(net, siteId);
      writeManifest(net, siteId, sitemapPages(net, siteId).map((page) => ({
        slug: page.slug,
        kind: page.page_kind,
        clientLink: briefAt(net, siteId, page.slug).client_link,
        dilutors: briefAt(net, siteId, page.slug).dilutors
      })));
    }
    expect(assembledSlug, 'the author-name page should have assembled').toBe(site2About);

    // Peers contribute About sentences to the repeat pass; site-5 carries the
    // planted sentence so the affected-to-peer match lands.
    writePeerContent(net, PEER_LEGACY, 'this desk answers one question at a time.');
    writePeerContent(net, PEER_MODERN, ONE_PERSON);

    // Age site-4's persona to schema 1.0.0 (no editorial_identity key) like a
    // deploy from before the identity column existed, then freeze both peers.
    const legacyPersonaPath = join(net.artifactRoot, PEER_LEGACY, '01-persona/persona.json');
    const legacy = readJson<Record<string, unknown>>(legacyPersonaPath);
    delete legacy.editorial_identity;
    legacy._schema_version = '1.0.0';
    writeJson(legacyPersonaPath, legacy);
    const peerModernIdentity = personaAt(net, PEER_MODERN).editorial_identity.identity_id;

    const peersBefore = new Map([PEER_LEGACY, PEER_MODERN].map((id) => [id, treeBytes(join(net.artifactRoot, id))] as const));
    const affectedBeforeUpdate = new Map(AFFECTED.map((id) => [id, treeBytes(join(net.artifactRoot, id))] as const));

    // The update cycle opens sites 1-3 and marks both peers deployed, so the
    // update plan on the original config and recorded config hash treats them
    // as read-only.
    const ledgerPath = join(net.controlRoot, 'ledger.json');
    // predeploy-replan-route: an open cycle is not deployment evidence.
    // Completed 09-deploy entries anchor all five sites as live — including
    // the peers the cycle already marks deployed — so the update plan takes
    // the live route and leaves the peers read-only.
    await updateNetworkLedger(ledgerPath, (ledger) => ({
      ...ledger,
      phase_log: [
        ...ledger.phase_log,
        ...[...AFFECTED, PEER_LEGACY, PEER_MODERN].map((site_id) => ({
          phase: '09-deploy',
          site_id,
          started_at: FROZEN,
          completed_at: FROZEN,
          status: 'completed',
          input_hash: 'e'.repeat(64),
          output_hash: 'f'.repeat(64),
          deliverables: [] as string[],
          error: null
        }))
      ]
    }));
    await updateNetworkLedger(ledgerPath, (ledger) => openUpdateCycle(ledger, {
      cycle_id: 'cycle-1',
      opened_at: FROZEN,
      sites: [
        ...AFFECTED.map((site_id) => ({ site_id, state: 'open' as const })),
        { site_id: PEER_LEGACY, state: 'deployed' as const },
        { site_id: PEER_MODERN, state: 'deployed' as const }
      ].map((site) => ({
        site_id: site.site_id,
        state: site.state,
        suggestions_sha256: 'a'.repeat(64),
        baseline_revision: 'b'.repeat(64),
        baseline_dist_tree_hash: 'c'.repeat(64),
        ideas: []
      })),
      gate_intent: null
    }));

    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });

    // UC2/UC3: distinct identities on affected sites, the trailing 1.1.0
    // peer's id reserved, and every byte of the affected dirs unchanged by
    // the update plan (personas included).
    const ids = new Map(AFFECTED.map((id) => [id, personaAt(net, id).editorial_identity.identity_id] as const));
    expect(new Set(ids.values()).size, 'affected sites must draw distinct identity ids').toBe(AFFECTED.length);
    expect([...ids.values()].includes(peerModernIdentity), 'no affected site may draw the reserved peer id ' + peerModernIdentity).toBe(false);
    for (const [siteId, before] of affectedBeforeUpdate) {
      const after = treeBytes(join(net.artifactRoot, siteId));
      // 0.2.0 link plans are re-derived under the update: deployed peers'
      // recorded anchor spend shifts the deficit, so link-plan.json may
      // legitimately differ while every other byte is stable.
      after.delete('04-content/link-plan.json');
      const beforeSansPlan = new Map(before);
      beforeSansPlan.delete('04-content/link-plan.json');
      expect(after.size, siteId + ' file set should be stable under the update plan').toBe(beforeSansPlan.size);
      for (const [rel, bytes] of beforeSansPlan) {
        expect(after.get(rel)?.equals(bytes) === true, siteId + '/' + rel + ' should be byte-identical under the update plan').toBe(true);
      }
    }

    // UC2: editorial_identity in every affected brief; site-2 briefs carry the
    // supplied author name.
    let briefCount = 0;
    for (const siteId of AFFECTED) {
      for (const slug of briefSlugs(net, siteId)) {
        const brief = readJson<{ editorial_identity?: { identity_id?: string }; supplied_facts?: { author_name?: string } }>(join(net.artifactRoot, siteId, '04-content/briefs', slug + '.json'));
        expect(brief.editorial_identity?.identity_id, siteId + '/' + slug + ' brief identity').toBe(ids.get(siteId));
        briefCount += 1;
      }
    }
    expect(briefCount).toBeGreaterThan(0);
    expect(briefAt(net, 'site-2', site2About).supplied_facts?.author_name).toBe(AUTHOR);

    // Verify-network repeat pass over the assembled content.
    writeFile(join(net.root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: seo\n---\n');
    writeFile(join(net.root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md'),
      '---\nmode: blueprint\nblueprint: satellite-network-v2\nphase: content-verify\n' +
      'current_phase_index: 7\nphase_entered_at: 1000\nblueprint_bindings: {"network_id":"' + NETWORK_ID + '"}\nselected_extension_ids: []\n---\n');
    const handoffPath = join(net.controlRoot, 'verify', 'handoff.json');
    writeJson(handoffPath, {
      $schema: 'handoff-v1',
      id: 'e2e-content-verify',
      phase: 'content-verify',
      blueprint: 'satellite-network-v2',
      outputs: { report_dir: join(net.controlRoot, 'verify'), log_path: join(net.controlRoot, 'verify', 'verify.log') }
    });
    const verify = runScript(net.root, VERIFY, [NETWORK_ID, handoffPath]);
    expect(verify.code, 'verify-network exit ' + verify.code + ': ' + verify.stderr + verify.stdout).toBe(0);

    const findingsDoc = readJson<{ verdict: string; findings: { unit_id: string; kind: string; items: string[] }[] }>(join(net.controlRoot, 'verify', 'findings.json'));
    expect(findingsDoc.verdict).toBe('fail');
    const repairs = readJson<{ repairs: { unit_id: string; items: string[]; spec_path: string }[] }>(join(net.controlRoot, 'verify', 'repairs.json')).repairs;
    const repeats = repairs.filter((entry) => entry.items.some((item) => item.startsWith('cross_site_sentence_repeat:')));

    // The planted "One person." on two About pages, with the trailing peer's
    // copy joining the same repeat group.
    const site1AboutRepair = repeats.find((entry) => entry.unit_id === 'site-1/' + aboutSlug(net, 'site-1'));
    const site2AboutRepair = repeats.find((entry) => entry.unit_id === 'site-2/' + site2About);
    expect(site1AboutRepair, 'site-1 About should carry the planted repeat').toBeDefined();
    expect(site2AboutRepair, 'site-2 About should carry the planted repeat').toBeDefined();
    expect(site1AboutRepair!.items.some((item) => item.includes('One person') && item.includes('site-2') && item.includes(PEER_MODERN))).toBe(true);
    expect(site2AboutRepair!.items.some((item) => item.includes('One person') && item.includes(PEER_MODERN))).toBe(true);
    const repairBrief = readJson<{ supplied_facts?: { author_name?: string }; editorial_identity?: { identity_id?: string } }>(join(net.root, site2AboutRepair!.spec_path));
    expect(repairBrief.supplied_facts?.author_name).toBe(AUTHOR);
    expect(repairBrief.editorial_identity?.identity_id).toBe(ids.get('site-2'));

    // The repeated marked disclaimer sits on non-About pages only.
    const disclaimerRepairs = repeats.filter((entry) => entry.items.some((item) => item.includes('general explainer')));
    expect(disclaimerRepairs.map((entry) => entry.unit_id).sort()).toEqual([
      'site-2/' + disclaimerSlug(net, 'site-2'),
      'site-3/' + disclaimerSlug(net, 'site-3')
    ].sort());

    // Peers never receive a repair unit or a written file under their dirs.
    expect(repairs.some((entry) => entry.unit_id.startsWith(PEER_LEGACY + '/') || entry.unit_id.startsWith(PEER_MODERN + '/'))).toBe(false);
    for (const peerId of [PEER_LEGACY, PEER_MODERN]) {
      expect(existsSync(join(net.artifactRoot, peerId, '04-content/briefs/repairs')), peerId + ' repairs dir should not exist').toBe(false);
      expect(existsSync(join(net.artifactRoot, peerId, '04-content/evidence')), peerId + ' evidence dir should not exist').toBe(false);
      const after = treeBytes(join(net.artifactRoot, peerId));
      const before = peersBefore.get(peerId)!;
      expect(after.size, peerId + ' file set should be unchanged').toBe(before.size);
      for (const [rel, bytes] of before) {
        expect(after.get(rel)?.equals(bytes) === true, peerId + '/' + rel + ' should be byte-identical').toBe(true);
      }
    }

    // UC2/UC3 rerun: same inputs, same identities and bytes.
    const affectedBeforeRerun = new Map(AFFECTED.map((id) => [id, treeBytes(join(net.artifactRoot, id))] as const));
    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: FROZEN });
    for (const [siteId, before] of affectedBeforeRerun) {
      const after = treeBytes(join(net.artifactRoot, siteId));
      expect(after.size, siteId + ' file set should be stable across rerun').toBe(before.size);
      for (const [rel, bytes] of before) {
        expect(after.get(rel)?.equals(bytes) === true, siteId + '/' + rel + ' should be byte-identical across rerun').toBe(true);
      }
      expect(personaAt(net, siteId).editorial_identity.identity_id).toBe(ids.get(siteId));
    }

    process.stdout.write('E2E_TEMP_ROOT ' + net.root + '\n');
  }, 240000);

  test('a network larger than the identity pool halts identity_pool_exhausted naming both counts', async () => {
    const root = ensureRunRoot();
    const controlRoot = join(root, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID_POOL);
    const artifactRoot = join(root, 'seo', 'satellite-network', NETWORK_ID_POOL);
    const config = buildConfig(NETWORK_ID_POOL);
    const blogSite = (config.sites as Record<string, unknown>[]).find((site) => site.site_id === 'site-3')!;
    config.sites = Array.from({ length: 21 }, (_v, i) => ({
      ...blogSite,
      site_id: 'site-' + String(i + 1),
      working_title: 'Poolsite ' + String(i + 1),
      domain: { mode: 'new', preferred_name: 'poolsite' + String(i + 1) + '.example' }
    }));
    const configPath = join(controlRoot, 'satellite-network-config.json');
    writeJson(configPath, config);
    writeJson(join(artifactRoot, '00-network/providers.json'), {
      _schema_version: '1.0.0', network_id: NETWORK_ID_POOL, active: true,
      client: { name: 'Fixture Client', website: 'https://client.example/' },
      geographies: []
    });
    writeJson(join(artifactRoot, '00-network/citations.json'), { citations: [] });
    await runInit({ config: configPath, controlRoot, artifactRoot, now: FROZEN }, await hostingDeps(configPath));
    let message = '';
    try {
      await runPlan({ config: configPath, controlRoot, artifactRoot, now: FROZEN });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message.includes('identity_pool_exhausted'), 'oversized network should halt on the pool fit check, got: ' + message).toBe(true);
    expect(message.includes('20') && message.includes('21'), 'the halt should name pool size and site count, got: ' + message).toBe(true);
    expect(existsSync(join(artifactRoot, 'site-1', '01-persona/persona.json')), 'no persona may be written before the halt').toBe(false);
    const ledger = readJson<{ phase_log: { status: string; error: string | null }[] }>(join(controlRoot, 'ledger.json'));
    const last = ledger.phase_log[ledger.phase_log.length - 1];
    expect(last.status === 'failed' && last.error !== null && last.error.includes('identity_pool_exhausted')).toBe(true);
  });
});
