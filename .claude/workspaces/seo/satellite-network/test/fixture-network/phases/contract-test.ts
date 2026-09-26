// D7 contract test: validates every recorded weave page and manifest against the
// page + manifest contract (plan D7, design "Page and manifest contract"). Runs a
// seeded sub-run through per-site-content-weave so personas and sitemaps are the
// real generated artifacts, then checks each sitemap page's recorded markdown and
// manifest entry. The body-mutation negative copies one page, flips one body byte,
// recomputes generation.body_sha256, keeps the stale anchor hash, and must fail
// naming the slug.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import { load as loadYaml } from 'js-yaml';
import { pageRoute } from '../../../lib/satellite-vocabulary';
import {
  configSites,
  fail,
  freshCtx,
  readJson,
  runSteps,
  siteRoot,
  stepsThrough,
  writeJson,
  REPO,
  type Ctx,
  type FixtureSite
} from './phase-lib';

const sha256 = (input: string): string => createHash('sha256').update(input).digest('hex');

const FRONTMATTER_SCHEMA = readJson<object>(
  join(REPO, '.claude', 'skills', 'write-satellite-content', 'data', 'page-frontmatter.schema.json')
);
const validateFrontMatter = new Ajv2020({ allErrors: true, strict: false }).compile(FRONTMATTER_SCHEMA);

const FRONT_MATTER_RE = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
const FOOTER_RE = /<footer><a href="[^"]+">[^<]*<\/a><\/footer>$/;
const TAG_RE = /<\/?[a-zA-Z][^>]*>/;

interface FrontMatter {
  slug: string;
  kind: string;
  url_path: string;
  [key: string]: unknown;
}

interface ManifestPage {
  slug: string;
  kind: string;
  generation: { body_sha256: string };
  anchor_judgments_body_sha256: string;
}

interface Manifest {
  site_id: string;
  pages: ManifestPage[];
}

interface SitemapPage {
  url_path: string;
  slug: string;
}

const splitPage = (raw: string, label: string): { frontMatter: FrontMatter; body: string } => {
  const match = raw.match(FRONT_MATTER_RE);
  if (match === null) {
    return fail('CONTRACT_FRONT_MATTER', label + ': page does not open with a --- front matter block');
  }
  const parsed = loadYaml(match[1]);
  if (!validateFrontMatter(parsed)) {
    return fail('CONTRACT_FRONT_MATTER', label + ': front matter failed page-frontmatter.schema.json 2.0.0: ' + JSON.stringify(validateFrontMatter.errors));
  }
  return { frontMatter: parsed as FrontMatter, body: match[2] };
};

const checkBody = (body: string, label: string): void => {
  const trimmed = body.trimEnd();
  let scanned = trimmed;
  if (FOOTER_RE.test(trimmed)) {
    scanned = trimmed.replace(FOOTER_RE, '');
  } else if (trimmed.includes('<footer>')) {
    fail('RAW_HTML_VIOLATION', label + ': footer client link is not the single trailing raw HTML block');
  }
  const tag = scanned.match(TAG_RE);
  if (tag !== null) fail('RAW_HTML_VIOLATION', label + ': raw HTML in body: ' + tag[0]);
};

export function assertSiteContract(siteRootPath: string, configSiteId: string): void {
  const manifestPath = join(siteRootPath, '04-content', 'weave-manifest.json');
  const manifest = readJson<Manifest>(manifestPath);
  if (manifest.site_id !== configSiteId) {
    fail('MANIFEST_SITE_MISMATCH', 'manifest.site_id=' + manifest.site_id + ' config.site_id=' + configSiteId + ' at ' + manifestPath);
  }
  const sitemapPath = join(siteRootPath, '03-ia', 'sitemap.json');
  if (!existsSync(sitemapPath)) fail('CONTRACT_SITEMAP_MISSING', sitemapPath);
  const sitemap = readJson<{ pages: SitemapPage[] }>(sitemapPath);
  const manifestBySlug = new Map(manifest.pages.map((page) => [page.slug, page]));

  for (const page of sitemap.pages) {
    const route = pageRoute(page);
    const label = configSiteId + '/' + page.slug;
    const entry = manifestBySlug.get(page.slug);
    if (entry === undefined) {
      fail('CONTRACT_PAGE_MISSING', label + ': sitemap slug has no manifest page');
      continue;
    }
    const mdPath = join(siteRootPath, '04-content', 'pages', page.slug + '.md');
    if (!existsSync(mdPath)) fail('CONTRACT_PAGE_MISSING', label + ': no recorded page file at ' + mdPath);
    const { frontMatter, body } = splitPage(readFileSync(mdPath, 'utf8'), label);
    if (frontMatter.url_path !== route) {
      fail('CONTRACT_URL_PATH', label + ': url_path ' + frontMatter.url_path + ' != sitemap route ' + route);
    }
    checkBody(body, label);
    const bodyHash = sha256(body);
    if (entry.generation.body_sha256 !== bodyHash) {
      fail('CONTRACT_BODY_HASH', label + ': generation.body_sha256 != sha256(final body)');
    }
    if (entry.anchor_judgments_body_sha256 !== bodyHash) {
      fail('CONTRACT_ANCHOR_HASH', label + ': anchor_judgments_body_sha256 != sha256(final body)');
    }
  }
}

// Mutates one body byte in the first sitemap page of the given site's run output,
// recomputes generation.body_sha256 so only the anchor judgment hash is stale, then
// re-runs the contract check. Must fail naming the slug.
const bodyMutationNegative = (ctx: Ctx, site: FixtureSite): string => {
  const root = siteRoot(ctx, site.site_id);
  const sitemap = readJson<{ pages: SitemapPage[] }>(join(root, '03-ia', 'sitemap.json'));
  const slug = sitemap.pages[0].slug;
  const label = site.site_id + '/' + slug;
  const mdPath = join(root, '04-content', 'pages', slug + '.md');
  const raw = readFileSync(mdPath, 'utf8');
  const match = raw.match(FRONT_MATTER_RE);
  if (match === null) {
    return fail('NEGATIVE_SETUP', label + ': no front matter block');
  }
  const mutated = match[2].replace('a', 'X');
  if (mutated === match[2]) {
    return fail('NEGATIVE_SETUP', label + ': body has no mutable byte');
  }
  writeFileSync(mdPath, raw.slice(0, match[0].length - match[2].length) + mutated);
  const manifestPath = join(root, '04-content', 'weave-manifest.json');
  const manifest = readJson<Manifest>(manifestPath);
  const entry = manifest.pages.find((page) => page.slug === slug);
  if (entry === undefined) {
    return fail('NEGATIVE_SETUP', label + ': no manifest entry');
  }
  entry.generation.body_sha256 = sha256(mutated);
  writeJson(manifestPath, manifest);
  try {
    assertSiteContract(root, site.site_id);
  } catch (error) {
    const message = (error as Error).message;
    if (message.startsWith('CONTRACT_ANCHOR_HASH') && message.includes(label)) return slug;
    fail('NEGATIVE_ASSERTION', label + ': unexpected failure ' + message);
  }
  fail('NEGATIVE_ASSERTION', label + ': tampered page passed the contract check');
  return slug;
};

export async function runPhase(): Promise<void> {
  const ctx = freshCtx('contract-test');
  await runSteps(ctx, stepsThrough('per-site-content-weave'));
  const sites = configSites();
  let pages = 0;
  for (const site of sites) {
    const root = siteRoot(ctx, site.site_id);
    assertSiteContract(root, site.site_id);
    pages += readJson<{ pages: SitemapPage[] }>(join(root, '03-ia', 'sitemap.json')).pages.length;
  }
  const negSlug = bodyMutationNegative(ctx, sites[0]);
  console.log('CONTRACT_TEST PASS sites=' + sites.length + ' pages=' + pages + ' negative=body-mutation:' + negSlug);
}

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('CONTRACT_TEST FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
