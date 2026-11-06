// Working-title names (working-title-name criterion 1 on the fixture network):
// every fixture site sets no business_name_override, so the real plan names
// each site after its config working_title. The planned persona, the planned
// sitemap home title and the checked-in rendered home page (the 07-build dist
// the recorded-build step ships) all carry that title.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/working-title-test.ts

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  fail,
  freshCtx,
  readJson,
  runSteps,
  siteRoot,
  stepsThrough,
  FIXTURE_ROOT,
  type Ctx
} from './phase-lib';

interface TitledSite {
  site_id: string;
  working_title: string;
  business_name_override?: string;
}

const htmlEscape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const titledSites = (): TitledSite[] =>
  readJson<{ sites: TitledSite[] }>(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json')).sites;

const assertTitleNames = (ctx: Ctx): number => {
  const sites = titledSites();
  for (const site of sites) {
    if (site.business_name_override !== undefined) fail('WTN_C1', site.site_id + ' fixture site carries an override');
    const persona = readJson<{ business_name: string }>(join(siteRoot(ctx, site.site_id), '01-persona', 'persona.json'));
    if (persona.business_name !== site.working_title) {
      fail('WTN_C1', site.site_id + ' persona business_name ' + JSON.stringify(persona.business_name) + ' != working_title ' + JSON.stringify(site.working_title));
    }
    const sitemap = readJson<{ pages: Array<{ slug: string; display_title: string }> }>(join(siteRoot(ctx, site.site_id), '03-ia', 'sitemap.json'));
    const home = sitemap.pages.find((page) => page.slug === 'home')?.display_title;
    if (home !== site.working_title) {
      fail('WTN_C1', site.site_id + ' sitemap home title ' + JSON.stringify(home) + ' != working_title ' + JSON.stringify(site.working_title));
    }
    const html = readFileSync(join(FIXTURE_ROOT, 'sites', site.site_id, '07-build', 'dist', 'index.html'), 'utf8');
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    if (!title.includes(htmlEscape(site.working_title))) {
      fail('WTN_C1', site.site_id + ' rendered home <title> ' + JSON.stringify(title) + ' lacks working_title ' + JSON.stringify(site.working_title));
    }
  }
  return sites.length;
};

export async function runPhase(): Promise<void> {
  const ctx = freshCtx('working-title-test');
  await runSteps(ctx, stepsThrough('per-site-ia'));
  const checked = assertTitleNames(ctx);
  console.log('WORKING_TITLE_TEST PASS sites=' + checked);
}

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('WORKING_TITLE_TEST FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
