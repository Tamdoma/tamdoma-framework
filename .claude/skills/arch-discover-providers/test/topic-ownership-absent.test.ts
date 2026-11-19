// topic-ownership-absent.test.ts: done-criterion 5 of topic-stock-contract.
// Without a supplied ownership record the real pool build writes no ownership
// file, and the live path (the only one that draws with no record, plan D1/D9)
// draws exactly what it drew before the leaf.
// BASE_PREVIEW_SHA256 was recorded from this test's own preview at
// cafcde718c (the leaf's base), on the unchanged plumbing fixture network.

import { afterAll, expect, test } from 'bun:test';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, stableJsonForHash } from '../../../hooks/infrastructure/hash-canonical';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { main as buildPoolsMain } from '../scripts/build-pools';
import { buildProviders } from '../scripts/build-providers';
import { configHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { previewSiteDraws, type PreviewArgs } from '../../_shared/scripts/site-draws';
import { seedDrawnAboutTitles } from './about-titles-helpers';

const BASE_PREVIEW_SHA256 = 'be02707b845597a0883a2792d50288de8793731e00091dd7aaad3de4a9ad0660';
const NETWORK_ID = 'topic-ownership-absent-2026-q4';
const FIXTURE_ROOT = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network');

const project = createTempProjectRoot('topic-ownership-absent-');
afterAll(() => project.cleanup());
resetRepoRootCache();
const controlRoot = networkControlRoot(NETWORK_ID);
const artifactRoot = networkArtifactRoot(NETWORK_ID);
const configPath = join(controlRoot, 'satellite-network-config.json');
const net00 = join(artifactRoot, '00-network');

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

test('criterion 5: without ownership the pool build writes no ownership file and the live preview draws what it drew before the leaf', async () => {
  stage();
  let stderr = '';
  const code = await buildPoolsMain(
    ['--network-config', configPath, '--observations', join(net00, 'pool-observations.json'), '--output-dir', net00],
    () => {},
    (chunk) => { stderr += chunk; }
  );
  expect(code, 'build without ownership: ' + stderr).toBe(0);
  expect(existsSync(join(net00, 'pools', 'topic-ownership.json'))).toBe(false);

  const config = JSON.parse(readFileSync(configPath, 'utf8')) as PreviewArgs['config'];
  const args: PreviewArgs = {
    config: { ...config, dilutor_count_range: config.dilutor_count_range ?? { min: 0, max: 0 }, per_site_overrides: config.per_site_overrides ?? [] },
    config_hash: configHash(config),
    artifact_root: artifactRoot,
    ledger: null,
    live: true
  };
  await seedDrawnAboutTitles(configPath, net00, args);
  const preview = await previewSiteDraws(args);
  const bytes = JSON.stringify(preview.sites.map((site) => ({
    site_id: site.site_id,
    status: site.status,
    sitemap: site.sitemap,
    record_draws: site.record_draws,
    dilutor_counts: site.dilutor_counts
  })));
  expect(preview.sites.every((site) => site.status === 'drawn'), bytes.slice(0, 400)).toBe(true);
  expect(sha256(bytes)).toBe(BASE_PREVIEW_SHA256);
});
