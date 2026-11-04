import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {
  allocateDilutors,
  allocateSiteLinks,
  applyDilutorSwaps,
  LinkAllocatorError
} from '../scripts/link-allocator';
import type {
  AllocateSiteLinksArgs,
  DilutorsFile,
  FrozenCitation,
  LinkPlanFile,
  SitePlacement
} from '../scripts/link-allocator';
import type { Sitemap, SitemapPage } from '../scripts/schema-mapper';
import type { PageKind, SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { SITE_TYPES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dilutorSkillDir = path.join(skillRoot, '..', 'write-network-link-plan');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateLinkPlan = ajv.compile(readJson<Record<string, unknown>>(path.join(skillRoot, 'schemas', 'link-plan.schema.json')));
const validateDilutors = ajv.compile(readJson<Record<string, unknown>>(path.join(dilutorSkillDir, 'dilutors.schema.json')));

const sha = (value: string): string => createHash('sha256').update(value).digest('hex');
const NOW = '2026-01-01T00:00:00.000Z';
const CLIENT_URL = 'https://cottonwood-plumbing.example/';
const CLIENT_NAME = 'Cottonwood Plumbing & Drain';
const SEED = 'test-seed-1';

function page(kind: PageKind, slug: string, overrides: Partial<SitemapPage> = {}): SitemapPage {
  return {
    url_path: '/' + slug,
    slug,
    page_kind: kind,
    parent_url_path: '/',
    display_title: slug.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join(' '),
    depth: 1,
    ...overrides
  };
}

function home(): SitemapPage {
  return page('home', 'home', { parent_url_path: null, depth: 0 });
}

const sitemaps: Record<SiteType, Sitemap> = {
  partner_business: {
    _schema_version: '0.1.0',
    site_id: 'site-1',
    site_type: 'partner_business',
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: SEED,
    pages: [
      home(),
      page('service', 'drain-repair'),
      page('service_city', 'drain-repair-glendale', { city: 'Glendale' }),
      page('blog_post', 'winterize-pipes'),
      page('about', 'about'),
      page('contact', 'contact')
    ]
  },
  review_or_comparison: {
    _schema_version: '0.1.0',
    site_id: 'site-2',
    site_type: 'review_or_comparison',
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: SEED,
    pages: [
      home(),
      page('topn_list', 'best-plumbers-tucson', { providers: ['Copper State Rooter'] }),
      page('topn_list', 'best-drain-cleaners-tucson', { providers: ['Copper State Rooter'] }),
      page('provider_review', 'copper-state-review', { provider_name: 'Copper State Rooter' }),
      page('comparison', 'rooter-vs-flowright'),
      page('about', 'about')
    ]
  },
  info_or_blog: {
    _schema_version: '0.1.0',
    site_id: 'site-3',
    site_type: 'info_or_blog',
    niche: 'plumbing',
    geography: { city: 'Albuquerque', region: 'NM', country: 'US' },
    seed: SEED,
    pages: [
      home(),
      page('article', 'signs-of-a-slab-leak'),
      page('topic_hub', 'drain-guides'),
      page('about', 'about')
    ]
  },
  local_qa: {
    _schema_version: '0.1.0',
    site_id: 'site-4',
    site_type: 'local_qa',
    niche: 'plumbing',
    geography: { city: 'Albuquerque', region: 'NM', country: 'US' },
    seed: SEED,
    pages: [
      home(),
      page('question_detail', 'why-short-cycling', { question_text: 'Why does short cycling matter?' }),
      page('question_detail', 'when-to-repipe', { question_text: 'When should a home be repiped?' }),
      page('question_detail', 'low-pressure-causes', { question_text: 'What causes low pressure?' }),
      page('question_detail', 'water-heater-size', { question_text: 'What size water heater do I need?' }),
      page('topic_cluster', 'drain-basics', { topic_slug: 'drain-basics' }),
      page('geo_cluster', 'albuquerque-metro', { geo_scope: 'Albuquerque metro' }),
      page('about', 'about')
    ]
  }
};

function citations(count: number): FrozenCitation[] {
  return Array.from({ length: count }, (_, index) => ({
    url: 'https://authority-pool-' + String(index) + '.example.org/source',
    title: 'Marked Pool Authority ' + String(index)
  }));
}

function argsFor(siteType: SiteType, overrides: Partial<AllocateSiteLinksArgs> = {}): AllocateSiteLinksArgs {
  return {
    sitemap: sitemaps[siteType],
    siteId: sitemaps[siteType].site_id,
    citations: citations(200),
    clientUrl: CLIENT_URL,
    clientName: CLIENT_NAME,
    seed: SEED,
    dilutorRange: { min: 2, max: 4 },
    placement: 'home',
    anchorType: 'partial_match',
    homeSlug: 'home',
    now: NOW,
    ...overrides
  };
}

function errorOf(run: () => void): LinkAllocatorError {
  try {
    run();
  } catch (error) {
    if (error instanceof LinkAllocatorError) return error;
    throw error;
  }
  throw new Error('Expected LinkAllocatorError');
}

// One client link per site (anchor-allocation.md): footer sites carry the
// identical footer link on every page, rank sites one branded body link on the
// picked top-N page, home sites one body link on the homepage; anchor_summary
// sums to 1.
describe('placement emission (0.2.0)', () => {
  test('footer: every page carries the identical position footer link', () => {
    const { linkPlan } = allocateSiteLinks(argsFor('partner_business', { placement: 'footer', anchorType: 'naked', homeSlug: undefined }));
    const sitemap = sitemaps.partner_business;
    expect(linkPlan.site_placement).toBe('footer');
    expect(linkPlan.rank_topn_slug).toBeUndefined();
    expect(linkPlan.anchor_summary).toEqual({ branded: 0, partial_match: 0, naked: 1, exact_match: 0 });
    expect(linkPlan.pages.length).toBe(sitemap.pages.length);
    const links = linkPlan.pages.map((entry) => entry.client_link);
    for (const link of links) {
      expect(link).toEqual({ url: CLIENT_URL, anchor_type: 'naked', anchor_text: 'cottonwood-plumbing.example', position: 'footer' });
    }
  });

  test('rank: only the picked top-N page carries the branded body link', () => {
    const { linkPlan } = allocateSiteLinks(argsFor('review_or_comparison', { placement: 'rank', anchorType: 'branded', rankSlug: 'best-drain-cleaners-tucson', homeSlug: undefined }));
    expect(linkPlan.site_placement).toBe('rank');
    expect(linkPlan.rank_topn_slug).toBe('best-drain-cleaners-tucson');
    expect(linkPlan.anchor_summary).toEqual({ branded: 1, partial_match: 0, naked: 0, exact_match: 0 });
    const linked = linkPlan.pages.filter((entry) => entry.client_link !== undefined);
    expect(linked.length).toBe(1);
    expect(linked[0].slug).toBe('best-drain-cleaners-tucson');
    expect(linked[0].client_link).toEqual({
      url: CLIENT_URL,
      anchor_type: 'branded',
      anchor_text: CLIENT_NAME,
      position: 'body',
      body_link_planning: {
        target_slug: 'best-drain-cleaners-tucson',
        suggested_anchor: CLIENT_NAME,
        suggested_anchor_type: 'branded',
        context_hint: 'Place on the client item in the ranked list only.'
      }
    });
  });

  test('home: only the homepage carries a body link', () => {
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', { placement: 'home', anchorType: 'branded' }));
    const linked = linkPlan.pages.filter((entry) => entry.client_link !== undefined);
    expect(linked.length).toBe(1);
    expect(linked[0].slug).toBe('home');
    expect(linked[0].client_link?.position).toBe('body');
    expect(linked[0].client_link?.body_link_planning?.target_slug).toBe('home');
  });

  test('anchor text: branded is client name, naked is host, partial is the niche (not the page title)', () => {
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', { anchorType: 'partial_match' }));
    const homeEntry = linkPlan.pages.find((entry) => entry.client_link !== undefined)!;
    const homePage = sitemaps.info_or_blog.pages.find((entry) => entry.slug === 'home')!;
    expect(homeEntry.client_link?.anchor_type).toBe('partial_match');
    expect(homeEntry.client_link?.anchor_text.length).toBeGreaterThan(0);
    expect(homeEntry.client_link?.anchor_text).not.toBe(homePage.display_title);
    expect(homeEntry.client_link?.anchor_text).not.toBe(CLIENT_NAME);
    const { linkPlan: naked } = allocateSiteLinks(argsFor('info_or_blog', { anchorType: 'naked' }));
    expect(naked.pages.find((entry) => entry.client_link !== undefined)!.client_link?.anchor_text).toBe('cottonwood-plumbing.example');
  });

  test('exact_match anchor text is the sourced home display_title, not a titleized slug', () => {
    const named = 'Rio Grande Pipe Notes';
    const sitemap: Sitemap = {
      ...sitemaps.info_or_blog,
      pages: sitemaps.info_or_blog.pages.map((entry) =>
        entry.page_kind === 'home' ? { ...entry, display_title: named } : entry
      )
    };
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', { sitemap, anchorType: 'exact_match' }));
    const homeEntry = linkPlan.pages.find((entry) => entry.client_link !== undefined)!;
    expect(homeEntry.slug).toBe('home');
    expect(homeEntry.client_link?.anchor_type).toBe('exact_match');
    expect(homeEntry.client_link?.anchor_text).toBe(named);
    expect(homeEntry.client_link?.anchor_text).not.toBe('Home');
  });

  // about-identity-title criterion 1: exact_match anchor text reads the
  // about page's display_title, which now carries the identity about_title;
  // branded, naked and partial_match texts are unchanged.
  test('exact_match anchor text is the about page\'s identity title', () => {
    const identityTitle = 'Why We Fix What Others Won\'t';
    const sitemap: Sitemap = {
      ...sitemaps.info_or_blog,
      pages: sitemaps.info_or_blog.pages.map((entry) =>
        entry.page_kind === 'about' ? { ...entry, display_title: identityTitle } : entry
      )
    };
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', { sitemap, anchorType: 'exact_match', placement: 'footer', homeSlug: undefined }));
    const aboutEntry = linkPlan.pages.find((entry) => entry.slug === 'about')!;
    expect(aboutEntry.client_link?.anchor_type).toBe('exact_match');
    expect(aboutEntry.client_link?.anchor_text).toBe(identityTitle);
    // The other anchor kinds keep their existing text under the same sitemap.
    const branded = allocateSiteLinks(argsFor('info_or_blog', { sitemap, anchorType: 'branded', placement: 'footer', homeSlug: undefined })).linkPlan;
    expect(branded.pages.find((entry) => entry.slug === 'about')!.client_link?.anchor_text).toBe(CLIENT_NAME);
    const naked = allocateSiteLinks(argsFor('info_or_blog', { sitemap, anchorType: 'naked', placement: 'footer', homeSlug: undefined })).linkPlan;
    expect(naked.pages.find((entry) => entry.slug === 'about')!.client_link?.anchor_text).toBe('cottonwood-plumbing.example');
  });

  test('a branded link without client_name halts MISSING_REQUIRED_INPUT', () => {
    const error = errorOf(() => allocateSiteLinks(argsFor('info_or_blog', { anchorType: 'branded', clientName: undefined })));
    expect(error.code).toBe('MISSING_REQUIRED_INPUT');
  });

  test('rank placement without rankSlug halts MISSING_REQUIRED_INPUT', () => {
    const error = errorOf(() => allocateSiteLinks(argsFor('review_or_comparison', { placement: 'rank', anchorType: 'branded', homeSlug: undefined })));
    expect(error.code).toBe('MISSING_REQUIRED_INPUT');
    expect(error.details).toEqual({ input: 'rank_topn_slug' });
  });

  test('no page emits qa_client_cta or a body link outside the placement', () => {
    for (const siteType of SITE_TYPES) {
      for (const placement of ['footer', 'rank', 'home'] as SitePlacement[]) {
        if (placement === 'rank' && siteType !== 'review_or_comparison') continue;
        const { linkPlan } = allocateSiteLinks(argsFor(siteType, {
          placement,
          anchorType: 'branded',
          rankSlug: placement === 'rank' ? 'best-plumbers-tucson' : undefined,
          homeSlug: placement === 'home' ? 'home' : undefined
        }));
        for (const entry of linkPlan.pages) {
          expect('qa_client_cta' in entry).toBe(false);
        }
      }
    }
  });
});

describe('dilutor counts and draw (unchanged semantics)', () => {
  for (const siteType of SITE_TYPES) {
    test(siteType + ': every page has sha256(slug|seed) mod (max-min+1) + min dilutors', () => {
      const { dilutors } = allocateSiteLinks(argsFor(siteType));
      const sitemap = sitemaps[siteType];
      expect(dilutors.dilutor_count_range).toEqual({ min: 2, max: 4 });
      expect(dilutors.pages.map((p) => p.slug)).toEqual(sitemap.pages.map((p) => p.slug));
      for (const pageEntry of dilutors.pages) {
        const expected = Number(BigInt('0x' + sha(pageEntry.slug + '|' + SEED)) % BigInt(3)) + 2;
        expect(pageEntry.dilutors.length).toBe(expected);
        for (const entry of pageEntry.dilutors) {
          expect(entry.source).toBe('fresh');
          expect(entry.verified_at).toBe(NOW);
        }
      }
    });
  }

  test('every emitted dilutor URL is a member of the marked citation pool (frozen only)', () => {
    const pool = citations(50);
    const { dilutors } = allocateSiteLinks(argsFor('review_or_comparison', { citations: pool }));
    const members = new Set(pool.map((c) => c.url));
    const emitted = dilutors.pages.flatMap((p) => p.dilutors.map((d) => d.url));
    expect(emitted.length).toBeGreaterThan(0);
    for (const url of emitted) {
      expect(url.startsWith('https://authority-pool-')).toBe(true);
      expect(members.has(url)).toBe(true);
    }
  });

  test('a citation pool too small halts naming needed and available', () => {
    const sitemap = sitemaps.info_or_blog;
    const needed = sitemap.pages.reduce(
      (sum, p) => sum + Number(BigInt('0x' + sha(p.slug + '|' + SEED)) % BigInt(3)) + 2,
      0
    );
    const error = errorOf(() => allocateSiteLinks(argsFor('info_or_blog', { citations: citations(needed - 1) })));
    expect(error.code).toBe('INSUFFICIENT_AUTHORITIES');
    expect(error.details).toEqual({ needed, available: needed - 1 });
  });

  test('allocateDilutors excludes already-drawn URLs for appended pages', () => {
    const pool = citations(200);
    const { dilutors: drawn } = allocateSiteLinks(argsFor('partner_business', { citations: pool }));
    const usedUrls = new Set(drawn.pages.flatMap((entry) => entry.dilutors.map((d) => d.url)));
    const appended = [page('blog_post', 'appended-article')];
    const extra = allocateDilutors(appended, 'site-1', pool, { min: 2, max: 4 }, SEED, NOW, usedUrls);
    expect(validateDilutors(extra)).toBe(true);
    const extraUrls = extra.pages[0].dilutors.map((d) => d.url);
    expect(extraUrls.length).toBeGreaterThan(0);
    for (const url of extraUrls) expect(usedUrls.has(url)).toBe(false);
  });

  test('cross_links is [] on every page', () => {
    for (const siteType of SITE_TYPES) {
      const { linkPlan } = allocateSiteLinks(argsFor(siteType));
      for (const entry of linkPlan.pages) {
        expect(entry.cross_links).toEqual([]);
      }
    }
  });
});

describe('applyDilutorSwaps', () => {
  function fixture(): { linkPlan: LinkPlanFile; dilutors: DilutorsFile } {
    return allocateSiteLinks(argsFor('info_or_blog'));
  }

  test('replaces the named entry url and keeps the rest of the entry', () => {
    const { linkPlan, dilutors } = fixture();
    const slug = dilutors.pages[0].slug;
    const original = dilutors.pages[0].dilutors[0];
    const result = applyDilutorSwaps(linkPlan, dilutors, [
      { page_slugs: [slug], replace_url: original.url, dilutor_url: 'https://fresh.example.net/new' }
    ]);
    const swapped = result.dilutors.pages[0].dilutors[0];
    expect(swapped.url).toBe('https://fresh.example.net/new');
    expect(swapped.title).toBe(original.title);
    expect(swapped.source).toBe('fresh');
    expect(result.linkPlan).toBe(linkPlan);
    expect(dilutors.pages[0].dilutors[0].url).toBe(original.url); // inputs untouched
  });

  test('idempotent: an entry already at dilutor_url is left as is', () => {
    const { linkPlan, dilutors } = fixture();
    const slug = dilutors.pages[0].slug;
    const original = dilutors.pages[0].dilutors[0];
    const swap = { page_slugs: [slug], replace_url: original.url, dilutor_url: 'https://fresh.example.net/new' };
    const once = applyDilutorSwaps(linkPlan, dilutors, [swap]);
    const twice = applyDilutorSwaps(once.linkPlan, once.dilutors, [swap]);
    expect(twice.dilutors).toEqual(once.dilutors);
  });

  test('halts DILUTOR_SWAP_SOURCE_MISSING naming the page when neither url is held', () => {
    const { linkPlan, dilutors } = fixture();
    const slug = dilutors.pages[1].slug;
    const error = errorOf(() => applyDilutorSwaps(linkPlan, dilutors, [
      { page_slugs: [slug], replace_url: 'https://absent.example.org/', dilutor_url: 'https://fresh.example.net/new' }
    ]));
    expect(error.code).toBe('DILUTOR_SWAP_SOURCE_MISSING');
    expect(error.details).toEqual({ page_slug: slug });
  });
});

describe('schema validation and client referral', () => {
  for (const siteType of SITE_TYPES) {
    test(siteType + ': both artifacts validate their schemas in production mode', () => {
      const { linkPlan, dilutors } = allocateSiteLinks(argsFor(siteType, { placement: 'footer', anchorType: 'branded', homeSlug: undefined }));
      expect(validateLinkPlan(linkPlan)).toBe(true);
      expect(validateDilutors(dilutors)).toBe(true);
      expect(linkPlan.schema_version).toBe('0.2.0');
      expect(linkPlan.mode).toBe('production');
      expect(dilutors.mode).toBe('production');
      expect(linkPlan.pages.length).toBe(sitemaps[siteType].pages.length);
      const summary = Object.values(linkPlan.anchor_summary).reduce((sum, count) => sum + count, 0);
      expect(summary).toBe(1);
    });
  }

  test('rank emission without rank_topn_slug fails schema validation', () => {
    // rank sites must carry the picked slug per the 0.2.0 if/then.
    const plan = allocateSiteLinks(argsFor('review_or_comparison', { placement: 'rank', anchorType: 'branded', rankSlug: 'best-plumbers-tucson', homeSlug: undefined })).linkPlan;
    expect(validateLinkPlan(plan)).toBe(true);
    const stripped = { ...plan } as Record<string, unknown>;
    delete stripped['rank_topn_slug'];
    expect(validateLinkPlan(stripped)).toBe(false);
  });

  test('siteId arg is the file identity even when it differs from sitemap.site_id', () => {
    const { linkPlan, dilutors } = allocateSiteLinks(argsFor('info_or_blog', { siteId: 'site-1' }));
    expect(sitemaps.info_or_blog.site_id).toBe('site-3');
    expect(linkPlan.site_id).toBe('site-1');
    expect(dilutors.site_id).toBe('site-1');
  });

  test('same inputs give identical outputs (determinism)', () => {
    const first = allocateSiteLinks(argsFor('partner_business'));
    const second = allocateSiteLinks(argsFor('partner_business'));
    expect(second).toEqual(first);
  });
});
