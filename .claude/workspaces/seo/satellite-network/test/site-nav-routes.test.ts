// site-nav-routes criterion 1 (amended by grouped-site-nav criterion 1):
// the committed homepage-chain seed sites carry hand-written chrome.json
// files naming an ordered nav_routes selection; the package renderer emits
// that selection — labels and grouped parent/child order — on every page's
// site-menu on both sites, inside the real audited chain run.

import { describe, expect } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseHtml } from 'node-html-parser';
import { createTempProjectRoot } from '../../../../hooks/tests/harness/temp-project-root';
import { chainTest, SITE_NAV_ROUTES_LIMIT_MS } from './chain-test';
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

interface SitemapRoute {
  url_path: string;
  parent_url_path: string | null;
  depth: number;
}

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

const seedSitemap = (siteId: string): SitemapRoute[] =>
  (
    JSON.parse(
      readFileSync(
        join(
          HERE,
          'fixture-network',
          'homepage-chain',
          'seed',
          'sites',
          siteId,
          '03-ia',
          'sitemap.json'
        ),
        'utf8'
      )
    ) as { pages: SitemapRoute[] }
  ).pages;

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
  const selected = new Set(chrome.nav_routes);
  const pages = seedSitemap(siteId);
  const pageByPath = new Map(pages.map((p) => [p.url_path, p]));
  // grouped-site-nav: the renderer anchors each selected route at its
  // farthest selected non-home sitemap ancestor (one level) and emits the
  // tree in nav_routes order; flatten the expected selection the same way.
  const anchorOf = (route: string): string | null => {
    const chain: SitemapRoute[] = [];
    let cursor = pageByPath.get(route)?.parent_url_path ?? null;
    while (cursor !== null) {
      const page = pageByPath.get(cursor);
      if (page === undefined) break;
      chain.push(page);
      cursor = page.parent_url_path;
    }
    const candidates = chain.filter(
      (p) =>
        p.url_path !== '/' &&
        selected.has(p.url_path) &&
        (p.depth > 0 || p.parent_url_path === null)
    );
    return candidates.length === 0 ? null : (candidates[candidates.length - 1] as SitemapRoute).url_path;
  };
  const childrenOf = new Map<string, string[]>();
  const topLevel: string[] = [];
  for (const route of chrome.nav_routes) {
    const anchor = anchorOf(route);
    if (anchor === null) topLevel.push(route);
    else childrenOf.set(anchor, [...(childrenOf.get(anchor) ?? []), route]);
  }
  const order = topLevel.flatMap((route) => [route, ...(childrenOf.get(route) ?? [])]);
  return order.map((route) => ({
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
  }, SITE_NAV_ROUTES_LIMIT_MS);
});
