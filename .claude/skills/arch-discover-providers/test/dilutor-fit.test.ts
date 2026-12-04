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

  const urls = input.citations.map((citation) => citation.url);
  writeFileSync(judgmentsPath, JSON.stringify({
    pages: input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible: urls }))
  }, null, 2) + '\n');
  const freeze = await runCliAsync(['--freeze', '--network-config', configPath, '--output-dir', net00, '--judgments', judgmentsPath, '--now', NOW]);
  expect(freeze.code, '--freeze failed: ' + freeze.stderr).toBe(0);
  expect(existsSync(artifactPath), '--freeze should write the eligibility artifact').toBe(true);
  const artifact = JSON.parse(readFileSync(artifactPath, 'utf8')) as { binding: FitInput['binding']; pages: FitInput['pages'] };
  expect(artifact.binding).toEqual(input.binding);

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

afterAll(() => {
  project.cleanup();
  resetRepoRootCache();
});
