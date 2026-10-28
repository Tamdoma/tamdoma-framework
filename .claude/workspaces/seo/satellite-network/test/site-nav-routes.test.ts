// site-nav-routes criterion 1: the committed homepage-chain seed sites carry
// hand-written chrome.json files naming an ordered nav_routes selection; the
// 1.12.0 renderer emits that selection — order and labels — on every page's
// site-menu on both sites, inside the real audited chain run.

import { describe, expect } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { chainTest } from './chain-test';
import {
  CHAIN_NETWORK_ID,
  chainRoot,
  executeSteps,
  runPhases,
  type Ctx,
  type FixtureStep
} from './run-fixture-network';

interface ChromeSelection {
  nav_routes: string[];
  nav_labels: Record<string, string>;
}

const HERE = dirname(fileURLToPath(import.meta.url));

const seedChrome = (siteId: string): ChromeSelection =>
  JSON.parse(
    readFileSync(
      join(
        HERE,
        'fixture-network',
        'homepage-chain',
        'seed',
        'sites',
        siteId,
        '04-content',
        'chrome.json'
      ),
      'utf8'
    )
  ) as ChromeSelection;

const distHtmlFiles = (dir: string): string[] => {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory() && entry !== 'assets') out.push(...distHtmlFiles(path));
    else if (stat.isFile() && entry.endsWith('.html')) out.push(path);
  }
  return out;
};

const navSequence = (html: string): Array<{ href: string; label: string }> => {
  const menu = parseHtml(html).querySelector('details.site-menu');
  expect(menu, 'site-menu present in dist html').not.toBeNull();
  return (menu as NonNullable<typeof menu>)
    .querySelectorAll('a')
    .map((a) => ({ href: a.getAttribute('href') ?? '', label: a.text.trim() }));
};

const expectedSequence = (siteId: string): Array<{ href: string; label: string }> => {
  const chrome = seedChrome(siteId);
  return chrome.nav_routes.map((route) => ({
    href: route,
    label: chrome.nav_labels[route] as string
  }));
};

const ctxFor = (root: string): Ctx => ({
  runRoot: root,
  artifactRoot: join(root, 'seo/satellite-network', CHAIN_NETWORK_ID),
  controlRoot: join(root, '.spec/workspaces/seo/satellite-network', CHAIN_NETWORK_ID),
  report: []
});

describe('site nav routes', () => {
  chainTest(import.meta.path, 'every dist page emits the chrome.json nav_routes selection in order', async () => {
    const project = createTempProjectRoot('site-nav-routes-');
    try {
      const ctx = ctxFor(project.root);
      const steps: FixtureStep[] = runPhases('design').filter(
        (step) => step.name !== 'chain-network-variety-review'
      );
      await executeSteps(steps, ctx);
      for (const siteId of ['site-1', 'site-2']) {
        const dist = join(chainRoot(ctx), siteId, '07-build', 'dist');
        const expected = expectedSequence(siteId);
        const files = distHtmlFiles(dist);
        expect(files.length).toBeGreaterThan(1);
        for (const file of files) {
          expect(navSequence(readFileSync(file, 'utf8')), file).toEqual(expected);
        }
      }
    } finally {
      project.cleanup();
    }
  }, 12_000);
});
