// dilutor-site-cap.test.ts: leaf dilutor-site-cap done-criteria proven at the
// shared-rule and allocator boundary. The fresh-plan draw loop runs each
// site's pages through allocateEligibleDilutors with the takeable check,
// admits the drawn URLs into the projected tally and moves to the next site
// in config order, mirroring network-plan's threading.
//
// Proves: the fixture-network-2026-q1 judged pool fills every page at 2 per
// page with no URL on more than 3 sites (criterion 3, fill arm); a fourth
// site cannot newly take a URL 3 earlier draws admitted (criterion 4, fresh
// arm); pending dilutor_refresh candidates reserve their sites (criterion
// 5); keepers order deployed carriers first then config order (criterion 6).

import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allocateEligibleDilutors, hashOrder } from '../scripts/link-allocator';
import type { FrozenCitation } from '../scripts/link-allocator';
import type { SitemapPage } from '../scripts/schema-mapper';
import {
  admitDilutorUrls,
  DILUTOR_MAX_SITES_PER_URL,
  dilutorKeepers,
  dilutorsUrlSet,
  maySiteTakeUrl,
  projectedDilutorTally,
  type DilutorTallyInput
} from '../scripts/dilutor-contract';
import type { DilutorsFile } from '../scripts/link-allocator';
import type { UpdateCycle } from '../../../workspaces/seo/satellite-network/lib/update-cycle';

const FIXTURE_00 = join(
  import.meta.dir,
  '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files/seo/satellite-network/fixture-network-2026-q1/00-network'
);

interface FixtureEligibility {
  pages: Array<{ site_id: string; slug: string; eligible: string[] }>;
}

const eligibility: FixtureEligibility = JSON.parse(
  readFileSync(join(FIXTURE_00, 'dilutor-eligibility.json'), 'utf8')
) as FixtureEligibility;
const citationsDoc = JSON.parse(readFileSync(join(FIXTURE_00, 'citations.json'), 'utf8')) as {
  citations: FrozenCitation[];
};
const citations: FrozenCitation[] = citationsDoc.citations;
// Synthetic URLs crash the allocator's citation lookup (eligible ⊆ citations
// is a caller invariant), so cases draw their URLs from the fixture pool.
const U = (index: number): string => citations[index].url;
const SEED = 'site-cap-test-seed';
const NOW = '2026-10-29T00:00:00.000Z';
const CONFIG_ORDER = ['site-1', 'site-2', 'site-3', 'site-4'];

function sitemapPage(slug: string): SitemapPage {
  return {
    url_path: '/' + slug,
    slug,
    page_kind: 'article',
    parent_url_path: '/',
    display_title: slug,
    depth: 1
  };
}

// The plan's per-site threading: takeable check, draw, admit. The
// allocator itself unions each drawn URL into a per-site set so a URL the
// site takes on an earlier page stays reusable on a later one (K1).
function drawSite(
  siteId: string,
  pages: SitemapPage[],
  eligibleBySlug: Map<string, string[]>,
  tally: Map<string, Set<string>>,
  range: { min: number; max: number }
): DilutorsFile {
  const file = allocateEligibleDilutors(pages, siteId, citations, range, SEED, NOW, eligibleBySlug, (url) =>
    maySiteTakeUrl(tally, siteId, url)
  );
  admitDilutorUrls(tally, siteId, file.pages.flatMap((page) => page.dilutors.map((entry) => entry.url)));
  return file;
}

test('criterion 3 fill: the fixture-network-2026-q1 judged pool fills every page at 2 dilutors with no URL on more than 3 sites', () => {
  const eligibleBySite = new Map<string, Map<string, string[]>>();
  const pagesBySite = new Map<string, SitemapPage[]>();
  for (const page of eligibility.pages) {
    if (!eligibleBySite.has(page.site_id)) eligibleBySite.set(page.site_id, new Map());
    if (!pagesBySite.has(page.site_id)) pagesBySite.set(page.site_id, []);
    eligibleBySite.get(page.site_id)!.set(page.slug, page.eligible);
    pagesBySite.get(page.site_id)!.push(sitemapPage(page.slug));
  }
  const tally = projectedDilutorTally({ savedFiles: [], cycles: [] });
  const files = new Map<string, DilutorsFile>();
  for (const siteId of CONFIG_ORDER) {
    files.set(siteId, drawSite(siteId, pagesBySite.get(siteId)!, eligibleBySite.get(siteId)!, tally, { min: 2, max: 2 }));
  }
  expect(files.size).toBe(4);
  for (const [url, sites] of tally) {
    expect(sites.size, url + ' is carried by more than the cap').toBeLessThanOrEqual(DILUTOR_MAX_SITES_PER_URL);
  }
});

test('criterion 4 fresh arm: a site cannot newly take a URL that three earlier sites admitted in the same draw order', () => {
  const pages = [sitemapPage('p1')];
  const tally = projectedDilutorTally({ savedFiles: [], cycles: [] });
  admitDilutorUrls(tally, 'site-1', [U(0), U(1)]);
  admitDilutorUrls(tally, 'site-2', [U(0)]);
  admitDilutorUrls(tally, 'site-3', [U(0)]);
  // site-4's eligible set is the at-cap URL plus two free ones; the at-cap
  // URL is skipped and the page keeps its count from its own set.
  const lateEligible = new Map([['p1', [U(0), U(2), U(3)]]]);
  const late = drawSite('site-4', pages, lateEligible, tally, { min: 2, max: 2 });
  const drawn = late.pages[0].dilutors.map((entry) => entry.url);
  expect(drawn).not.toContain(U(0));
  expect(drawn).toHaveLength(2);
});

test('criterion 4 fresh-arm refusal detail: a page whose eligible URLs are all at cap names the skipped URLs', () => {
  const pages = [sitemapPage('p1')];
  const tally = projectedDilutorTally({ savedFiles: [], cycles: [] });
  admitDilutorUrls(tally, 'site-1', [U(0), U(1)]);
  admitDilutorUrls(tally, 'site-2', [U(0), U(1)]);
  admitDilutorUrls(tally, 'site-3', [U(0), U(1)]);
  const eligible = new Map([['p1', [U(0), U(1)]]]);
  let error: Error & { details?: Record<string, unknown> } | null = null;
  try {
    drawSite('site-4', pages, eligible, tally, { min: 2, max: 2 });
  } catch (caught) {
    error = caught as Error & { details?: Record<string, unknown> };
  }
  expect(error, 'a page with every eligible URL at cap refuses').not.toBeNull();
  expect((error as { code?: string }).code).toBe('INSUFFICIENT_AUTHORITIES');
  const details = error!.details ?? {};
  expect(details.site_id).toBe('site-4');
  expect(details.page).toBe('p1');
  expect(details.need).toBe(2);
  expect(details.candidates).toBe(0);
  expect(details.at_cap).toEqual([U(0), U(1)]);
});

test('criterion 1 reuse arm: a site reuses a URL it already carries even at the cap', () => {
  // site-3 carries https://a.example in its saved file while sites 1 and 2
  // also carry it: at cap for everyone else, freely reusable by site-3 on
  // any of its pages.
  const tally = projectedDilutorTally({
    savedFiles: [
      { site_id: 'site-1', urls: new Set([U(0), U(1)]) },
      { site_id: 'site-2', urls: new Set([U(0), U(1)]) },
      { site_id: 'site-3', urls: new Set([U(0)]) }
    ],
    cycles: []
  });
  const eligible = new Map([
    ['p1', [U(0), U(1)]],
    ['p2', [U(0)]]
  ]);
  const pages = [sitemapPage('p1'), sitemapPage('p2')];
  const file = drawSite('site-3', pages, eligible, tally, { min: 1, max: 1 });
  const drawn = file.pages.map((page) => page.dilutors.map((entry) => entry.url));
  expect(drawn[1]).toEqual([U(0)]);
  // A site that does not carry the URL cannot newly take it.
  expect(maySiteTakeUrl(tally, 'site-4', U(0))).toBe(false);
});

test('criterion 5: a site with no saved dilutors.json seeds the tally with nothing', () => {
  const tally = projectedDilutorTally({ savedFiles: [{ site_id: 'site-1', urls: new Set(['https://x.example']) }], cycles: [] });
  expect(tally.get('https://x.example')).toEqual(new Set(['site-1']));
  // A configured site whose file is absent contributes no carriers, so no
  // URL is reserved on its behalf.
  expect(maySiteTakeUrl(tally, 'site-2', 'https://y.example')).toBe(true);
});

test('criterion 5: pending dilutor_refresh candidates reserve their sites in the projected tally', () => {
  const cycles: UpdateCycle[] = [
    {
      cycle_id: 'cycle-1',
      opened_at: '2026-10-01T00:00:00Z',
      gate_intent: null,
      sites: [
        {
          site_id: 'site-1',
          suggestions_sha256: 'a'.repeat(64),
          baseline_revision: 'b'.repeat(64),
          baseline_dist_tree_hash: 'c'.repeat(64),
          state: 'open',
          ideas: [
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'i1', replace_url: 'https://old.example', candidate_urls: ['https://w.example'] },
              outcome: { status: 'pending' },
              planned_slug: null
            },
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'i2', replace_url: 'https://other.example', candidate_urls: ['https://free.example'] },
              outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'none' },
              planned_slug: null
            }
          ]
        },
        {
          site_id: 'site-2',
          suggestions_sha256: 'a'.repeat(64),
          baseline_revision: 'b'.repeat(64),
          baseline_dist_tree_hash: 'c'.repeat(64),
          state: 'open',
          ideas: [
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'i3', replace_url: 'https://old2.example', candidate_urls: ['https://w.example'] },
              outcome: { status: 'pending' },
              planned_slug: null
            }
          ]
        },
        {
          site_id: 'site-3',
          suggestions_sha256: 'a'.repeat(64),
          baseline_revision: 'b'.repeat(64),
          baseline_dist_tree_hash: 'c'.repeat(64),
          state: 'deployed',
          ideas: [
            {
              idea: { kind: 'dilutor_refresh', idea_id: 'i4', replace_url: 'https://old3.example', candidate_urls: ['https://w.example'] },
              outcome: { status: 'pending' },
              planned_slug: null
            }
          ]
        }
      ]
    }
  ];
  const tally = projectedDilutorTally({ savedFiles: [], cycles });
  admitDilutorUrls(tally, 'site-3', ['https://w.example']);
  expect(tally.get('https://w.example')).toEqual(new Set(['site-1', 'site-2', 'site-3']));
  expect(tally.get('https://free.example')).toBeUndefined();
  // site-3 is open in no cycle, so its pending idea in the deployed entry is
  // not a reservation; its carrier above came from the same-run admission.
  expect(maySiteTakeUrl(tally, 'site-4', 'https://w.example')).toBe(false);
  expect(maySiteTakeUrl(tally, 'site-1', 'https://w.example')).toBe(true);
});

test('criterion 6: keepers are deployed carriers first, then config order, first 3', () => {
  const carriers = ['site-3', 'site-1', 'site-4', 'site-2'];
  const keepers = dilutorKeepers(carriers, new Set(['site-2']), CONFIG_ORDER);
  expect(keepers).toEqual(['site-2', 'site-1', 'site-3']);
  // More carriers than the cap keeps only the first three in that order.
  const allDeployed = dilutorKeepers(carriers, new Set(carriers), CONFIG_ORDER);
  expect(allDeployed).toEqual(['site-1', 'site-2', 'site-3']);
  expect(dilutorKeepers(['site-1'], new Set(), CONFIG_ORDER)).toEqual(['site-1']);
});

test('dilutorsUrlSet collects the URLs a file records', () => {
  const file = {
    pages: [
      { slug: 'a', dilutors: [{ url: 'https://x.example' }, { url: 'https://y.example' }] },
      { slug: 'b', dilutors: [{ url: 'https://x.example' }] }
    ]
  };
  expect(dilutorsUrlSet(file as DilutorsFile)).toEqual(new Set(['https://x.example', 'https://y.example']));
});
