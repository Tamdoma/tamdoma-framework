// Pure pins for evaluateClientLinkPlan's rank placement under assigned
// windows: a rendered ordered list that excludes the client's rank accepts
// the client anchor in prose outside every ol and footer; a list covering
// the rank keeps the in-item rule. No I/O — the audit adapter's decision is
// judged on parsed html strings.

import { describe, expect, test } from 'bun:test';
import { evaluateClientLinkPlan, evaluateSiteReachability, type LinkPlan } from '../scripts/link-payload-core';

const CLIENT_URL = 'https://client.example/';
const ORDER = ['Vendor A', 'Vendor B', 'Client Co', 'Vendor D', 'Vendor E'];

const PLAN: LinkPlan = {
  site_placement: 'rank',
  rank_topn_slug: 'top-n',
  client_url: CLIENT_URL,
  pages: [
    { slug: 'home', page_kind: 'home' },
    {
      slug: 'top-n',
      page_kind: 'topn_list',
      client_link: { url: CLIENT_URL, anchor_type: 'branded', anchor_text: 'Client Co', position: 'body' },
    },
  ],
};

const SITEMAP = {
  pages: [
    { slug: 'home', url_path: '/' },
    { slug: 'top-n', url_path: '/top-n', providers: ORDER },
  ],
};

function html(main: string): string {
  return `<html><body>${main}<footer class="site-footer">contact us</footer></body></html>`;
}

function rankViolations(main: string): { slug: string; reason: string }[] {
  const htmlByRoute = new Map<string, string>([
    ['/', html('<main><p>Home fixture paragraph.</p></main>')],
    ['/top-n', html(main)],
  ]);
  const result = evaluateClientLinkPlan({ plan: PLAN, sitemap: SITEMAP, htmlByRoute });
  return result.violations.map((violation) => ({ slug: violation.slug, reason: violation.reason }));
}

describe('evaluateClientLinkPlan rank placement', () => {
  test('a covering rendered list requires the anchor inside the client item', () => {
    const covering = `<main><p>Intro text.</p><ol start="3"><li><a href="${CLIENT_URL}">Client Co</a></li><li>Vendor D</li><li>Vendor E</li></ol></main>`;
    expect(rankViolations(covering)).toEqual([]);

    const wrongItem = `<main><ol start="3"><li>Client Co</li><li><a href="${CLIENT_URL}">Client Co</a></li><li>Vendor E</li></ol></main>`;
    expect(rankViolations(wrongItem)).toEqual([{ slug: 'top-n', reason: 'position_mismatch' }]);
  });

  test('an excluding rendered list accepts the prose anchor outside ol and footer', () => {
    const prose = `<main><p>Methodology: ranked by Google rating, where <a href="${CLIENT_URL}">Client Co</a> leads.</p><ol start="4"><li>Vendor D</li><li>Vendor E</li></ol></main>`;
    expect(rankViolations(prose)).toEqual([]);
  });

  test('an excluding rendered list refuses an anchor inside the ol or the footer', () => {
    const inList = `<main><ol start="4"><li><a href="${CLIENT_URL}">Client Co</a></li><li>Vendor E</li></ol></main>`;
    expect(rankViolations(inList)).toEqual([{ slug: 'top-n', reason: 'position_mismatch' }]);

    const inFooter = `<main><ol start="4"><li>Vendor D</li><li>Vendor E</li></ol></main><footer><a href="${CLIENT_URL}">Client Co</a></footer>`;
    expect(rankViolations(inFooter)).toEqual([{ slug: 'top-n', reason: 'position_mismatch' }]);
  });

  test('an excluding rendered list requires a body paragraph and no client entry', () => {
    const invalidBodies: string[] = [
      `<header><a href="${CLIENT_URL}">Client Co</a></header><main><ol start="4"><li>Vendor D</li><li>Vendor E</li></ol></main>`,
      `<main><p>Methodology: ranked by Google rating, where <a href="${CLIENT_URL}">Client Co</a> leads.</p><ol start="4"><li>Client Co</li><li>Vendor E</li></ol></main>`,
    ];
    for (const body of invalidBodies) {
      expect(rankViolations(body)).toEqual([{ slug: 'top-n', reason: 'position_mismatch' }]);
    }
  });
});

// satellite-body-routes criterion 6: a body link reaches a sitemap route only
// when the recorded link path equals the route's url_path. The htmlByRoute
// projection key keeps folding (contact.html maps to /contact); link targets
// no longer do — /contact/ and /contact/index.html leave /contact unreached.
describe('evaluateSiteReachability route membership', () => {
  const sitemap = {
    pages: [
      { slug: 'home', url_path: '/', page_kind: 'home' },
      { slug: 'contact', url_path: '/contact', page_kind: 'contact' },
    ],
  };

  const reach = (link: string): string[] => {
    const htmlByRoute = new Map<string, string>([
      ['/', `<main><a href="${link}">go</a></main>`],
      ['/contact', '<main></main>'],
    ]);
    return evaluateSiteReachability({
      baseUrl: 'https://site-1.fixture.test',
      sitemap,
      htmlByRoute,
    }).unreached;
  };

  test('the exact route spelling reaches it', () => {
    expect(reach('/contact')).toEqual([]);
  });

  test('a trailing-slash link does not reach the route', () => {
    expect(reach('/contact/')).toEqual(['/contact']);
  });

  test('an index.html link does not reach the route', () => {
    expect(reach('/contact/index.html')).toEqual(['/contact']);
  });
});
