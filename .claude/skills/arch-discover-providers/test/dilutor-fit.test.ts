// dilutor-fit.test.ts: the research finalize fit script on a sandboxed
// plumbing fixture. Proves the criterion-6 producer half: --check names the
// absent or stale eligibility artifact so pools frozen without it resume at
// the fit step, and --preview/--freeze round-trip a bound artifact.
// The --check exit code is 0 only when the artifact is present and current.

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stableJsonForHash, sha256 } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { boundFitInput, main as dilutorFitMain } from '../scripts/dilutor-fit';
import { siteSeed } from '../../arch-plan-satellite-network/scripts/init';
import { frozenBinding, wholeKindRows, writeBoundOwnership, writeRawOwnership } from './ownership-helpers';
import { seedDrawnAboutTitles } from './about-titles-helpers';

const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');
const NOW = '2026-10-18T00:00:00.000Z';

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so the fixture tree stages inside a
// temp project root the env binds for the in-process runs.
const project = createTempProjectRoot('dilutor-fit-');
resetRepoRootCache();
const root = project.root;
const controlRoot = join(root, 'control');
const net00 = join(root, '00-network');
const configPath = join(controlRoot, 'satellite-network-config.json');
const fitInputPath = join(root, 'fit-input.json');
const judgmentsPath = join(root, 'fit-judgments.json');
const artifactPath = join(net00, 'dilutor-eligibility.json');

async function runCliAsync(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await dilutorFitMain([...argv, '--pages', 'plan'], (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

cpSync(join(FIXTURE_ROOT, 'control'), controlRoot, { recursive: true });
for (const rel of ['provider-observations.json', 'pool-observations.json', 'operator-ranking.json']) {
  cpSync(join(FIXTURE_ROOT, '00-network', rel), join(net00, rel));
}
{
  let stderr = '';
  const providers = buildProviders(
    JSON.parse(readFileSync(join(net00, 'provider-observations.json'), 'utf8')),
    JSON.parse(readFileSync(configPath, 'utf8')),
    { minProviders: 8, operatorRanking: JSON.parse(readFileSync(join(net00, 'operator-ranking.json'), 'utf8')) }
  );
  writeFileSync(join(net00, 'providers.json'), stableJsonForHash(providers as never), 'utf8');
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00],
    () => undefined,
    (chunk) => { stderr += chunk; }
  );
  if (code !== 0) throw new Error('build-pools exit ' + code + ': ' + stderr);
  writeBoundOwnership(configPath, net00);
  await seedDrawnAboutTitles(configPath, net00);
  // build-pools regenerates citations from observations; the fixture's frozen
  // 260-entry file is the recorded citation set the artifact binds.
  cpSync(join(FIXTURE_ROOT, '00-network', 'citations.json'), join(net00, 'citations.json'));
}

interface FitInput {
  binding: { config_sha256: string; pages_sha256: string; citations_sha256: string };
  pages: Array<{ site_id: string; slug: string; display_title: string; page_kind: string; subject?: string; count: number }>;
  citations: Array<{ url: string; title: string }>;
  client_name?: string;
  client_link_sites?: Array<{ site_id: string; about: string; anchor_type: string; placement: string }>;
}

function wordsFor(input: FitInput): Array<{ site_id: string; anchor_text: string; reason: string }> {
  return (input.client_link_sites ?? []).map((site) => ({
    site_id: site.site_id,
    anchor_text: 'Words for ' + site.site_id,
    reason: 'Fixture reason for ' + site.site_id
  }));
}

test('criterion 6: --check names the absent artifact, --freeze binds it, and a backing mutation names the stale axis', async () => {
  const missing = await runCliAsync(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(missing.code, '--check on pools without the artifact should fail').not.toBe(0);
  expect(missing.stdout + missing.stderr, '--check should name the missing artifact, got: ' + missing.stdout + missing.stderr).toMatch(/MISSING/);

  const preview = await runCliAsync(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', fitInputPath]);
  expect(preview.code, '--preview failed: ' + preview.stderr).toBe(0);
  const input = JSON.parse(readFileSync(fitInputPath, 'utf8')) as FitInput;
  expect(input.binding.config_sha256.length === 64 && input.binding.pages_sha256.length === 64 && input.binding.citations_sha256.length === 64, '--preview should emit the three binding hashes').toBe(true);
  expect(input.pages.length, '--preview should emit every planned page').toBeGreaterThan(0);
  expect(input.citations.length, '--preview should emit every citation').toBe(260);
  const configDoc = JSON.parse(readFileSync(configPath, 'utf8')) as { client: { name: string }; sites: Array<{ site_id: string; persona_angle: string }> };
  expect(input.client_name, '--preview should carry the client name once').toBe(configDoc.client.name);
  expect(input.client_link_sites?.length, '--preview should list the client-link sites').toBeGreaterThan(0);
  const aboutBySite = new Map(configDoc.sites.map((site) => [site.site_id, site.persona_angle]));
  for (const listed of input.client_link_sites ?? []) {
    expect(['branded', 'partial_match'].includes(listed.anchor_type), listed.site_id + ' listed with a chosen-words type').toBe(true);
    expect(['footer', 'home'].includes(listed.placement), listed.site_id + ' listed with footer/home placement').toBe(true);
    expect(listed.about, listed.site_id + ' listed with its about line').toBe(aboutBySite.get(listed.site_id));
  }

  const urls = input.citations.map((citation) => citation.url);
  const words = wordsFor(input);
  writeFileSync(judgmentsPath, JSON.stringify({
    pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls })),
    client_links: words
  }, null, 2) + '\n');
  const freeze = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, '--freeze failed: ' + freeze.stderr).toBe(0);
  expect(existsSync(artifactPath), '--freeze should write the eligibility artifact').toBe(true);
  const artifact = JSON.parse(readFileSync(artifactPath, 'utf8')) as { binding: FitInput['binding']; pages: FitInput['pages']; client_links?: Array<{ site_id: string; anchor_text: string; reason: string }> };
  expect(artifact.binding).toEqual(input.binding);
  expect(artifact.client_links, '--freeze should keep the judged client-link words verbatim').toEqual(words);

  const ok = await runCliAsync(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(ok.code, '--check on a current artifact should pass: ' + ok.stderr).toBe(0);
  expect(ok.stdout, '--check should print OK: ' + ok.stdout).toMatch(/OK/);

  const citationsDoc = JSON.parse(readFileSync(join(net00, 'citations.json'), 'utf8')) as { citations: unknown[] };
  citationsDoc.citations = citationsDoc.citations.slice(1);
  writeFileSync(join(net00, 'citations.json'), JSON.stringify(citationsDoc, null, 2) + '\n');
  const stale = await runCliAsync(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(stale.code, '--check on a stale artifact should fail').not.toBe(0);
  expect(stale.stdout + stale.stderr, '--check should name the stale axis, got: ' + stale.stdout + stale.stderr).toMatch(/STALE.*citations|citations.*STALE/);
});

test('--freeze refuses a judgment citing a URL outside the citation pool and one covering no planned page', async () => {
  cpSync(join(FIXTURE_ROOT, '00-network', 'citations.json'), join(net00, 'citations.json'));
  const input = JSON.parse(readFileSync(fitInputPath, 'utf8')) as FitInput;
  const urls = input.citations.map((citation) => citation.url);
  writeFileSync(judgmentsPath, JSON.stringify({
    pages: input.pages.map((page, index) => ({
      site_id: page.site_id,
      slug: page.slug,
      eligible: index === 0 ? [...urls.slice(0, page.count), 'https://outside.example/not-a-citation'] : urls
    }))
  }, null, 2) + '\n');
  const outside = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(outside.code, '--freeze should refuse an out-of-pool URL').not.toBe(0);
  expect(outside.stderr, 'the refusal should name the URL, got: ' + outside.stderr).toContain('outside.example');

  writeFileSync(judgmentsPath, JSON.stringify({ pages: [] }, null, 2) + '\n');
  const empty = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(empty.code, '--freeze should refuse coverage gaps').not.toBe(0);
});

test('criterion 2/4: --freeze refuses missing words, a blank reason and an unlisted site naming the site; --check names a word-less bound file', async () => {
  cpSync(join(FIXTURE_ROOT, '00-network', 'citations.json'), join(net00, 'citations.json'));
  const preview = await runCliAsync(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', fitInputPath]);
  expect(preview.code, '--preview failed: ' + preview.stderr).toBe(0);
  const input = JSON.parse(readFileSync(fitInputPath, 'utf8')) as FitInput;
  const words = wordsFor(input);
  expect(words.length, 'the fixture preview lists client-link sites').toBeGreaterThan(0);
  const judge = (clientLinks: unknown): void => {
    writeFileSync(judgmentsPath, JSON.stringify({
      pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: input.citations.map((citation) => citation.url) })),
      client_links: clientLinks
    }, null, 2) + '\n');
  };
  const freeze = async (): Promise<{ code: number; stdout: string; stderr: string }> =>
    runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);

  judge(words.slice(1));
  const missing = await freeze();
  expect(missing.code, '--freeze should refuse a listed site with no words').not.toBe(0);
  expect(missing.stderr).toContain(words[0].site_id + ' has no client link words');

  judge(words.map((entry, index) => index === 0 ? { ...entry, reason: '  ' } : entry));
  const blankReason = await freeze();
  expect(blankReason.code, '--freeze should refuse a blank reason').not.toBe(0);
  expect(blankReason.stderr).toContain(words[0].site_id + ' has no reason');

  judge([...words, { site_id: 'site-not-listed', anchor_text: 'Words', reason: 'Reason' }]);
  const unlisted = await freeze();
  expect(unlisted.code, '--freeze should refuse words for an unlisted site').not.toBe(0);
  expect(unlisted.stderr).toContain('site-not-listed is not a listed client-link site');

  judge(words);
  const ok = await freeze();
  expect(ok.code, '--freeze with words failed: ' + ok.stderr).toBe(0);
  const artifact = JSON.parse(readFileSync(artifactPath, 'utf8')) as { client_links?: unknown };
  delete artifact.client_links;
  writeFileSync(artifactPath, JSON.stringify(artifact, null, 2) + '\n');
  const check = await runCliAsync(['--check', '--network-config', configPath, '--output-dir', net00]);
  expect(check.code, '--check should refuse a bound file with no link words').not.toBe(0);
  expect(check.stdout + check.stderr).toContain('MISSING_WORDS');
  expect(check.stdout + check.stderr).toContain(words[0].site_id);
});

// update-cycle-seed criterion 1: boundFitInput must seed the update preview
// from the ledger's recorded config_hash once cycle history exists, never the
// live config bytes. A synthetic cycled ledger whose config_hash does not match
// the fixture config proves the seed source through each drawn site's seed.
test('boundFitInput seeds the update preview from the ledger config_hash', async () => {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string; sites: Array<{ site_id: string }> };
  const staleHash = sha256(stableJsonForHash({ ...config, update_cycle_seed_marker: 'drifted' } as never));
  const ledgerPath = join(controlRoot, 'ledger.json');
  writeFileSync(ledgerPath, stableJsonForHash({
    _schema_version: '0.4.0',
    network_id: config.network_id,
    config_hash: staleHash,
    current_state: 'building',
    sites: config.sites.map((site) => ({ site_id: site.site_id, current_state: 'building' })),
    phase_log: [],
    update_cycles: [{
      cycle_id: 'cycle-1',
      opened_at: NOW,
      sites: config.sites.map((site) => ({
        site_id: site.site_id,
        suggestions_sha256: 'a'.repeat(64),
        baseline_revision: 'b'.repeat(64),
        baseline_dist_tree_hash: 'c'.repeat(64),
        ideas: [],
        state: 'open'
      })),
      gate_intent: null
    }]
  } as never), 'utf8');
  // The ownership record binds the same seed hash the update preview draws under.
  writeRawOwnership(net00, { _schema_version: '1.0.0', binding: { ...frozenBinding(configPath, net00), config_sha256: staleHash }, sites: wholeKindRows(configPath, net00) });
  try {
    const bound = await boundFitInput(configPath, net00, ledgerPath, 'plan');
    const seeded = bound.preview.sites.filter((site) => site.seed !== undefined);
    expect(seeded.length, 'the update preview should draw at least one affected site').toBeGreaterThan(0);
    for (const site of seeded) {
      expect(site.seed, site.site_id + ' must draw under the ledger seed').toBe(siteSeed(staleHash, site.site_id));
    }
  } finally {
    rmSync(ledgerPath, { force: true });
  }
});

// update-skips-link-word-fit: on a live network with update-cycle history
// the plan preview lists no client-link sites, so no words are judged that
// network-plan never reads on an update run; stray judgments still refuse.
test('update cycle preview lists no client-link sites and refuses judged words', async () => {
  cpSync(join(FIXTURE_ROOT, '00-network', 'citations.json'), join(net00, 'citations.json'));
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as { network_id: string; sites: Array<{ site_id: string }> };
  const staleHash = sha256(stableJsonForHash({ ...config, update_cycle_seed_marker: 'drifted' } as never));
  const ledgerPath = join(controlRoot, 'ledger.json');
  writeFileSync(ledgerPath, stableJsonForHash({
    _schema_version: '0.4.0',
    network_id: config.network_id,
    config_hash: staleHash,
    current_state: 'building',
    sites: config.sites.map((site) => ({ site_id: site.site_id, current_state: 'building' })),
    phase_log: config.sites.map((site) => ({ phase: '09-deploy', site_id: site.site_id, status: 'completed' })),
    update_cycles: [{
      cycle_id: 'cycle-1',
      opened_at: NOW,
      sites: config.sites.map((site) => ({
        site_id: site.site_id,
        suggestions_sha256: 'a'.repeat(64),
        baseline_revision: 'b'.repeat(64),
        baseline_dist_tree_hash: 'c'.repeat(64),
        ideas: [],
        state: 'open'
      })),
      gate_intent: null
    }]
  } as never), 'utf8');
  try {
    const preview = await runCliAsync(['--preview', '--network-config', configPath, '--output-dir', net00, '--out', fitInputPath]);
    expect(preview.code, '--preview on the update cycle failed: ' + preview.stderr).toBe(0);
    const input = JSON.parse(readFileSync(fitInputPath, 'utf8')) as FitInput;
    expect(input.client_link_sites, 'update preview should list no client-link sites').toEqual([]);

    const pages = input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: input.citations.map((citation) => citation.url) }));
    writeFileSync(judgmentsPath, JSON.stringify({
      pages,
      client_links: [{ site_id: config.sites[0].site_id, anchor_text: 'Stray words', reason: 'Stray reason' }]
    }, null, 2) + '\n');
    const stray = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(stray.code, '--freeze should refuse judged words on an update cycle').not.toBe(0);
    expect(stray.stderr).toContain(config.sites[0].site_id + ' is not a listed client-link site');

    writeFileSync(judgmentsPath, JSON.stringify({ pages }, null, 2) + '\n');
    const freeze = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(freeze.code, '--freeze with no client words failed: ' + freeze.stderr).toBe(0);
    const artifact = JSON.parse(readFileSync(artifactPath, 'utf8')) as { client_links?: unknown };
    expect(artifact.client_links, 'update freeze should write no client_links key').toBeUndefined();

    writeFileSync(judgmentsPath, JSON.stringify({ pages, client_links: [] }, null, 2) + '\n');
    const emptyFreeze = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
    expect(emptyFreeze.code, '--freeze with an empty client_links list failed: ' + emptyFreeze.stderr).toBe(0);
    const emptyArtifact = JSON.parse(readFileSync(artifactPath, 'utf8')) as { client_links?: unknown };
    expect(emptyArtifact.client_links, 'an empty judgments list freezes to an empty client_links').toEqual([]);

    const check = await runCliAsync(['--check', '--network-config', configPath, '--output-dir', net00]);
    expect(check.code, '--check on the word-less update artifact should pass: ' + check.stdout + check.stderr).toBe(0);
    expect(check.stdout).toMatch(/OK/);
  } finally {
    rmSync(ledgerPath, { force: true });
  }
});

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});
