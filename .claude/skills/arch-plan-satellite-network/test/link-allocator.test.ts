import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {
  allocateSiteLinks,
  applyDilutorSwaps,
  LinkAllocatorError
} from '../scripts/link-allocator';
import type {
  AllocateSiteLinksArgs,
  AnchorSummary,
  AnchorType,
  DilutorsFile,
  FrozenCitation,
  LinkPlanFile
} from '../scripts/link-allocator';
import type { Sitemap, SitemapPage } from '../scripts/schema-mapper';
import type { PageKind, SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { SITE_TYPES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const linkSkillDir = path.join(skillRoot, '..', 'write-network-link-plan');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateLinkPlan = ajv.compile(readJson<Record<string, unknown>>(path.join(linkSkillDir, 'link-plan.schema.json')));
const validateDilutors = ajv.compile(readJson<Record<string, unknown>>(path.join(linkSkillDir, 'dilutors.schema.json')));

const sha = (value: string): string => createHash('sha256').update(value).digest('hex');
const ANCHOR_ORDER: readonly AnchorType[] = ['branded', 'partial_match', 'naked', 'exact_match'];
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
    anchorDistribution: { branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05 },
    dilutorRange: { min: 2, max: 4 },
    plannedNetworkClientLinkTotal: sitemaps[siteType].pages.length,
    networkAnchorUsedSoFar: { branded: 0, partial_match: 0, naked: 0, exact_match: 0 },
    linkPayloadConfig: { bodyLinkRatePerSite: 0.4, bodyLinkExcludedKinds: ['home', 'about', 'contact'], qaClientCtaDensity: 0.3 },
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

// Largest-remainder over anchor_distribution[type] * planned_total with remainder ties
// ordered branded, partial_match, naked, exact_match; deficits are desired minus used,
// then the site total is allocated proportionally from positive deficits.
describe('anchor quota math (criterion 3)', () => {
  test('worked example: desired {6,3,1,0} minus used {4,1,1,0} assigns {2,2,0,0}', () => {
    // planned_total 10 * {0.6, 0.25, 0.1, 0.05} = raw {6, 2.5, 1, 0.5}: floors sum 9,
    // partial_match and exact_match tie at remainder 0.5, canonical order gives
    // partial_match the leftover -> desired {6, 3, 1, 0}; deficits {2, 2, 0, 0} cover
    // the whole 4-page site proportionally.
    const sitemap = sitemaps.info_or_blog;
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', {
      plannedNetworkClientLinkTotal: 10,
      networkAnchorUsedSoFar: { branded: 4, partial_match: 1, naked: 1, exact_match: 0 }
    }));
    expect(linkPlan.total_pages).toBe(sitemap.pages.length);
    expect(linkPlan.anchor_summary).toEqual({ branded: 2, partial_match: 2, naked: 0, exact_match: 0 });
  });

  test('remainder tie between naked and exact_match resolves to naked', () => {
    // planned_total 5 * {0.4, 0.4, 0.1, 0.1} = raw {2, 2, 0.5, 0.5}: the leftover goes
    // to naked over exact_match by canonical order -> desired {2, 2, 1, 0}. The 4-page
    // site then allocates proportionally over deficits {2, 2, 1, 0}: raw {1.6, 1.6,
    // 0.8, 0} -> largest-remainder bumps naked (0.8) and branded (0.6 over partial's
    // tied 0.6 by canonical order) -> {2, 1, 1, 0}.
    const { linkPlan } = allocateSiteLinks(argsFor('info_or_blog', {
      anchorDistribution: { branded: 0.4, partial_match: 0.4, naked: 0.1, exact_match: 0.1 },
      plannedNetworkClientLinkTotal: 5
    }));
    expect(linkPlan.anchor_summary).toEqual({ branded: 2, partial_match: 1, naked: 1, exact_match: 0 });
  });

  test('anchor types land on pages by sha256(link_id|seed) shuffle order', () => {
    const sitemap = sitemaps.info_or_blog;
    const args = argsFor('info_or_blog', {
      plannedNetworkClientLinkTotal: 10,
      networkAnchorUsedSoFar: { branded: 4, partial_match: 1, naked: 1, exact_match: 0 }
    });
    const { linkPlan } = allocateSiteLinks(args);
    const linkIds = sitemap.pages.map((p) => sitemap.site_id + ':' + p.slug);
    const ordered = [...linkIds].sort((a, b) => {
      const left = sha(a + '|' + SEED);
      const right = sha(b + '|' + SEED);
      return left < right ? -1 : left > right ? 1 : 0;
    });
    const multiset = ANCHOR_ORDER.flatMap((type) =>
      Array.from({ length: linkPlan.anchor_summary[type] }, () => type)
    );
    const expected = new Map(ordered.map((id, index) => [id.split(':')[1], multiset[index]]));
    for (const entry of linkPlan.pages) {
      expect(entry.client_link.anchor_type).toBe(expected.get(entry.slug));
    }
  });

  test('anchor text: branded is client name, naked is client host, partial/exact are page titles', () => {
    const { linkPlan } = allocateSiteLinks(argsFor('partner_business'));
    const titles = new Map(sitemaps.partner_business.pages.map((p) => [p.slug, p.display_title]));
    for (const entry of linkPlan.pages) {
      const link = entry.client_link;
      if (link.anchor_type === 'branded') expect(link.anchor_text).toBe(CLIENT_NAME);
      if (link.anchor_type === 'naked') expect(link.anchor_text).toBe('cottonwood-plumbing.example');
      if (link.anchor_type === 'partial_match' || link.anchor_type === 'exact_match') {
        expect(link.anchor_text).toBe(titles.get(entry.slug));
      }
    }
  });
});

describe('dilutor counts and placement (criteria 2, 4-7)', () => {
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

  test('non-local_qa body picks are the first round(rate*total) by sha256(slug|seed|body-position)', () => {
    const sitemap = sitemaps.partner_business;
    const { linkPlan } = allocateSiteLinks(argsFor('partner_business'));
    const excluded = new Set(['home', 'about', 'contact']);
    const eligible = sitemap.pages.filter((p) => !excluded.has(p.page_kind));
    const expectedBody = [...eligible]
      .sort((a, b) => {
        const left = sha(a.slug + '|' + SEED + '|body-position');
        const right = sha(b.slug + '|' + SEED + '|body-position');
        return left < right ? -1 : left > right ? 1 : 0;
      })
      .slice(0, Math.round(0.4 * sitemap.pages.length))
      .map((p) => p.slug);
    const body = linkPlan.pages.filter((p) => p.client_link.position === 'body').map((p) => p.slug);
    expect(body.sort()).toEqual([...expectedBody].sort());
    for (const entry of linkPlan.pages) {
      if (entry.client_link.position === 'body') {
        expect(entry.client_link.body_link_planning?.target_slug).toBe(entry.slug);
      }
    }
  });

  test('local_qa: round(density * question_count) question pages get qa_client_cta + body', () => {
    const sitemap = sitemaps.local_qa;
    const { linkPlan } = allocateSiteLinks(argsFor('local_qa'));
    const questions = sitemap.pages.filter((p) => p.page_kind === 'question_detail');
    const expectedCta = [...questions]
      .sort((a, b) => {
        const left = sha(a.slug + '|' + SEED + '|qa-client-cta');
        const right = sha(b.slug + '|' + SEED + '|qa-client-cta');
        return left < right ? -1 : left > right ? 1 : 0;
      })
      .slice(0, Math.round(0.3 * questions.length))
      .map((p) => p.slug);
    expect(expectedCta.length).toBe(1);
    for (const entry of linkPlan.pages) {
      const cta = expectedCta.includes(entry.slug);
      expect(entry.qa_client_cta).toBe(cta);
      expect(entry.client_link.position).toBe(cta ? 'body' : 'footer');
    }
  });

  test('local_qa without qaClientCtaDensity halts MISSING_REQUIRED_INPUT', () => {
    const error = errorOf(() => allocateSiteLinks(argsFor('local_qa', {
      linkPayloadConfig: { bodyLinkRatePerSite: 0.4, bodyLinkExcludedKinds: [] }
    })));
    expect(error.code).toBe('MISSING_REQUIRED_INPUT');
  });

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

  test('cross_links is [] on every page (criterion 7)', () => {
    for (const siteType of SITE_TYPES) {
      const { linkPlan } = allocateSiteLinks(argsFor(siteType));
      for (const entry of linkPlan.pages) {
        expect(entry.cross_links).toEqual([]);
      }
    }
  });
});

describe('applyDilutorSwaps (criterion 8)', () => {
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

describe('schema validation and client referral (criteria 1-2)', () => {
  for (const siteType of SITE_TYPES) {
    test(siteType + ': both artifacts validate their schemas in production mode', () => {
      const { linkPlan, dilutors } = allocateSiteLinks(argsFor(siteType));
      expect(validateLinkPlan(linkPlan)).toBe(true);
      expect(validateDilutors(dilutors)).toBe(true);
      expect(linkPlan.mode).toBe('production');
      expect(dilutors.mode).toBe('production');
      expect(linkPlan.pages.length).toBe(sitemaps[siteType].pages.length);
      for (const entry of linkPlan.pages) {
        expect(entry.client_link.url).toBe(CLIENT_URL);
        expect(['footer', 'body']).toContain(entry.client_link.position);
        expect(entry.client_link.anchor_text.length).toBeGreaterThan(0);
      }
    });
  }

  test('siteId arg is the file identity even when it differs from sitemap.site_id', () => {
    // B-F1: link-plan.json and dilutors.json carry the config site_id; link ids
    // and allocation math still key on the derived sitemap.site_id.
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
