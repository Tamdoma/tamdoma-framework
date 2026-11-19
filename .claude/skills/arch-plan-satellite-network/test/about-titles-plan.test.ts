// network-about-titles criteria 1 and 2: a fresh site's About title comes
// from the network file 00-network/pools/about-titles.json, through
// previewSiteDraws and network-plan alike; a fresh site with no title halts
// the plan naming the file and the discovery/about-titles route.
import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';
import { previewSiteDraws, type DrawPreview } from '../../_shared/scripts/site-draws';
import { runPlan } from '../scripts/network-plan';
import {
  NETWORK_TITLES,
  NOW,
  SITE_IDS,
  configHash,
  createStage,
  readJson,
  readLedger,
  seedEligible,
  stage,
  writeTitles
} from '../../arch-discover-providers/test/about-titles-stage';

const net = createStage('about-titles-plan-');
afterAll(() => net.cleanup());

interface PageTitle { page_kind: string; display_title: string }

function aboutTitleOf(pages: PageTitle[], label: string): string {
  const about = pages.filter((page) => page.page_kind === 'about');
  expect(about.length, label + ' should carry exactly one about page').toBe(1);
  return about[0].display_title;
}

async function preview(): Promise<DrawPreview> {
  return previewSiteDraws({
    config: readJson<never>(net.configPath),
    config_hash: configHash(net),
    artifact_root: net.artifactRoot,
    ledger: readLedger(net)
  });
}

test('criterion 1: every fresh site takes its network title through the preview and the plan', async () => {
  stage(net);
  writeTitles(net.titlesPath, NETWORK_TITLES);
  await seedEligible(net);

  const drawn = await preview();
  for (const siteId of SITE_IDS) {
    const site = drawn.sites.find((entry) => entry.site_id === siteId);
    expect(site?.status, siteId + ' should draw').toBe('drawn');
    expect(site?.about_title, siteId + ' preview about_title').toBe(NETWORK_TITLES[siteId]);
    expect(aboutTitleOf(site?.sitemap?.pages ?? [], siteId + ' preview sitemap'), siteId + ' preview about display_title').toBe(NETWORK_TITLES[siteId]);
  }

  await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: NOW });
  for (const siteId of SITE_IDS) {
    const persona = readJson<{ editorial_identity: { about_title?: string } }>(join(net.artifactRoot, siteId, '01-persona', 'persona.json'));
    expect(persona.editorial_identity.about_title, siteId + ' persona about_title').toBe(NETWORK_TITLES[siteId]);
    const sitemap = readJson<{ pages: PageTitle[] }>(join(net.artifactRoot, siteId, '03-ia', 'sitemap.json'));
    expect(aboutTitleOf(sitemap.pages, siteId + ' planned sitemap'), siteId + ' planned about display_title').toBe(NETWORK_TITLES[siteId]);
  }
}, 120_000);

test('criterion 2: a fresh site with no title halts the plan naming the file and the route', async () => {
  stage(net);
  const partial = { ...NETWORK_TITLES };
  delete partial['site-3'];
  // No fit evidence: the title halt comes from the draw preview, which runs
  // before the plan's fit gate.
  writeTitles(net.titlesPath, partial);

  let message = '';
  try {
    await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: NOW });
  } catch (error) {
    message = (error as Error).message;
  }
  expect(message, 'the plan should halt').toStartWith('HALT: ');
  expect(message, 'the halt should name the file').toContain('pools/about-titles.json');
  expect(message, 'the halt should name the route').toContain('discovery/about-titles');
  expect(message, 'the halt should name the untitled site').toContain('site-3');
}, 120_000);
