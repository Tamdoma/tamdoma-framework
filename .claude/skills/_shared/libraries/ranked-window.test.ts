// Unit pins for the shared ranked-window library: assignment is deterministic
// per order group, keeps written windows, gives distinct opening runs and at
// most one client-covering planned window where the order allows, and repeats
// honestly when the order is too short; the check judges contiguity, true
// numbering, the brief's window and the planned page's client location.

import { describe, expect, test } from 'bun:test';
import {
  assignRankedWindows,
  checkRankedList,
  type RankedPageInventory,
  type RankedWindow,
} from './ranked-window';

const ORDER = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air', 'Gale Air', 'Hale Air'];

function page(site: string, slug: string, opts: { order?: string[]; orderKey?: string; planned?: boolean; fixed?: RankedWindow | null } = {}): RankedPageInventory {
  return {
    site_id: site,
    slug,
    orderKey: opts.orderKey ?? 'Tucson',
    order: opts.order ?? ORDER,
    planned: opts.planned ?? false,
    fixedWindow: opts.fixed ?? null,
  };
}

function windowOf(assigned: Map<string, RankedWindow>, site: string, slug: string): RankedWindow {
  const window = assigned.get(site + '/' + slug);
  if (window === undefined) throw new Error('no assigned window for ' + site + '/' + slug);
  return window;
}

// The opening run the criterion compares: the first four printed providers.
function opening(order: string[], window: RankedWindow): string[] {
  const printed = Math.min(window.length, order.length - window.start + 1);
  return order.slice(window.start - 1, window.start - 1 + Math.min(4, printed));
}

function printed(window: RankedWindow, n: number): number {
  return Math.min(window.length, n - window.start + 1);
}

describe('assignRankedWindows', () => {
  test('distinct openings across pages sharing an order, one covering planned page', () => {
    const pages = [
      page('site-1', 'top-a', { planned: true }),
      page('site-1', 'top-b'),
      page('site-2', 'top-c', { planned: true }),
      page('site-3', 'top-d', { planned: true }),
      page('site-3', 'top-e'),
    ];
    const assigned = assignRankedWindows(pages);
    expect(assigned.size).toBe(5);
    const openings = pages.map((p) => opening(ORDER, windowOf(assigned, p.site_id, p.slug)).join('|'));
    expect(new Set(openings).size).toBe(pages.length);
    for (const p of pages) {
      const w = windowOf(assigned, p.site_id, p.slug);
      expect(w.start).toBeGreaterThanOrEqual(1);
      expect(printed(w, ORDER.length)).toBeGreaterThanOrEqual(3);
      expect(printed(w, ORDER.length)).toBeLessThanOrEqual(5);
    }
    const covering = pages.filter((p) => {
      const w = windowOf(assigned, p.site_id, p.slug);
      return w.start <= 1 && 1 < w.start + printed(w, ORDER.length);
    });
    // The client is rank 1: only a start-1 window covers it.
    expect(covering.length).toBe(1);
    expect(covering[0].slug).toBe('top-a');
    expect(covering[0].planned).toBe(true);
    expect(windowOf(assigned, 'site-1', 'top-a')).toEqual({ start: 1, length: 5 });
  });

  test('deterministic: the same inventory assigns identical windows', () => {
    const pages = [page('a', 'p1', { planned: true }), page('a', 'p2'), page('b', 'p3', { planned: true })];
    expect(assignRankedWindows(pages)).toEqual(assignRankedWindows(pages));
  });

  test('fixed windows are preserved and occupy their openings', () => {
    const fixed = { start: 3, length: 4 };
    const pages = [
      page('peer', 'peer-top', { fixed }),
      page('site-1', 'top-a', { planned: true }),
      page('site-1', 'top-b'),
    ];
    const assigned = assignRankedWindows(pages);
    expect(windowOf(assigned, 'peer', 'peer-top')).toEqual(fixed);
    const openingOf = (slug: string): string => {
      const p = pages.find((entry) => entry.slug === slug)!;
      return opening(p.order, windowOf(assigned, p.site_id, slug)).join('|');
    };
    const affected = ['top-a', 'top-b'].map(openingOf);
    expect(affected).not.toContain(openingOf('peer-top'));
    // A fixed peer covering the client leaves no cover for planned pages.
    const coveredPages = [
      page('peer', 'peer-top', { fixed: { start: 1, length: 3 } }),
      page('site-1', 'top-a', { planned: true }),
    ];
    const covered = assignRankedWindows(coveredPages);
    const topA = windowOf(covered, 'site-1', 'top-a');
    expect(1 >= topA.start + printed(topA, ORDER.length) || topA.start > 1).toBe(true);
  });

  test('a short order repeats openings without inventing providers', () => {
    const short = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air'];
    const pages = [
      page('site-1', 'top-a', { order: short, planned: true }),
      page('site-1', 'top-b', { order: short }),
      page('site-2', 'top-c', { order: short, planned: true }),
    ];
    const assigned = assignRankedWindows(pages);
    for (const p of pages) {
      const w = windowOf(assigned, p.site_id, p.slug);
      expect(w.start).toBeGreaterThanOrEqual(1);
      expect(w.start + printed(w, short.length) - 1).toBeLessThanOrEqual(short.length);
      expect(printed(w, short.length)).toBeGreaterThanOrEqual(3);
    }
    const openings = pages.map((p) => opening(short, windowOf(assigned, p.site_id, p.slug)).join('|'));
    expect(new Set(openings).size).toBeLessThan(pages.length);
  });

  test('orders with different content are independent groups', () => {
    const other = ['Client Co', 'Mesa Air', 'Nogal Air', 'Oro Air', 'Pima Air', 'Queen Air', 'Rill Air', 'Santa Air'];
    const pages = [
      page('site-1', 'top-a', { planned: true }),
      page('site-2', 'abq-a', { order: other, orderKey: 'Albuquerque', planned: true }),
    ];
    const assigned = assignRankedWindows(pages);
    // Each group covers its own client rank once; openings may repeat across cities.
    expect(windowOf(assigned, 'site-1', 'top-a').start).toBe(1);
    expect(windowOf(assigned, 'site-2', 'abq-a').start).toBe(1);
  });
});

const LIST_HEAD = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n';

function list(start: number, names: string[], clientLinked: number | null = null): string {
  return names
    .map((name, index) => {
      const rank = start + index;
      const text = clientLinked === rank ? '[Client Co](https://client.example/)' : name;
      return rank + '. ' + text + ' follows.';
    })
    .join('\n');
}

const BASE = {
  order: ORDER,
  label: 'Google rating',
  window: { start: 1, length: 5 } as RankedWindow,
  plannedPage: true,
  clientLinkExpected: true,
  clientUrl: 'https://client.example/',
  clientName: 'Client Co',
};

function codes(findings: { code: string }[]): string[] {
  return findings.map((finding) => finding.code);
}

describe('checkRankedList', () => {
  test('a covering planned window passes with the client link inside its item', () => {
    const body = LIST_HEAD + list(1, ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air'], 1);
    const findings = checkRankedList({ ...BASE, body });
    expect(findings).toEqual([]);
  });

  test('a printed run differing from the brief window fails naming expected start and length', () => {
    const body = LIST_HEAD + list(1, ['Client Co', 'Rival Air'], 1);
    const findings = checkRankedList({ ...BASE, window: { start: 3, length: 4 }, body });
    const finding = findings.find((entry) => entry.code === 'ranked_list_window_mismatch');
    expect(finding).toBeDefined();
    expect(finding!.detail).toContain('start 3');
    expect(finding!.detail).toContain('length 4');
  });

  test('an excluding planned window accepts the prose link in the label-naming paragraph', () => {
    const body =
      'Methodology: ranked by Google rating, where [Client Co](https://client.example/) leads the evidence.\n\n' +
      '## Our ranked list\n\n' +
      list(4, ['Delta Air', 'Echo Air', 'Fox Air']);
    const findings = checkRankedList({ ...BASE, window: { start: 4, length: 3 }, body });
    expect(findings).toEqual([]);
  });

  test('an excluding planned window fails on the client in the list, a footer link, or a label-less link paragraph', () => {
    const inList = checkRankedList({
      ...BASE,
      window: { start: 4, length: 3 },
      body:
        'Methodology: ranked by Google rating, where [Client Co](https://client.example/) leads.\n\n' +
        '## Our ranked list\n\n' +
        '4. Delta Air follows.\n1. [Client Co](https://client.example/) follows.\n5. Echo Air follows.',
    });
    expect(codes(inList)).toContain('ranked_list_item_wrong_provider');

    const footer = checkRankedList({
      ...BASE,
      window: { start: 4, length: 3 },
      body:
        'Methodology: ranked by Google rating.\n\n' +
        '## Our ranked list\n\n' +
        list(4, ['Delta Air', 'Echo Air', 'Fox Air']) +
        '\n\n<footer><a href="https://client.example/">Client Co</a></footer>',
    });
    expect(codes(footer)).toContain('ranked_list_client_link_wrong_item');

    const labelless = checkRankedList({
      ...BASE,
      window: { start: 4, length: 3 },
      body:
        'Methodology: the client leads at [Client Co](https://client.example/) today.\n\n' +
        '## Our ranked list\n\n' +
        list(4, ['Delta Air', 'Echo Air', 'Fox Air']),
    });
    expect(codes(labelless)).toContain('ranked_list_client_link_wrong_item');
  });

  test('a covering planned window still requires the client in the printed run and the link in its item', () => {
    const absent = checkRankedList({
      ...BASE,
      body: LIST_HEAD + list(1, ['Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air']),
    });
    expect(codes(absent)).toContain('ranked_list_excludes_client');

    const noLink = checkRankedList({
      ...BASE,
      body: LIST_HEAD + list(1, ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air']),
    });
    expect(codes(noLink)).toContain('ranked_list_client_link_wrong_item');
  });

  test('a missing window keeps the legacy contract: planned page must include the client', () => {
    const body = LIST_HEAD + list(1, ['Client Co', 'Rival Air', 'Beta Hydro'], 1);
    expect(checkRankedList({ ...BASE, window: null, body })).toEqual([]);

    const excludes = checkRankedList({
      ...BASE,
      window: null,
      body: LIST_HEAD + list(4, ['Delta Air', 'Echo Air', 'Fox Air']),
    });
    expect(codes(excludes)).toContain('ranked_list_excludes_client');
  });

  test('numbering and section findings survive unchanged', () => {
    const noList = checkRankedList({ ...BASE, body: 'No list here.\n' });
    expect(codes(noList)).toEqual(['ranked_list_section_missing']);

    const misnumbered = checkRankedList({
      ...BASE,
      window: null,
      body: LIST_HEAD + '1. Rival Air follows.\n2. [Client Co](https://client.example/) follows.\n3. Beta Hydro follows.',
    });
    expect(codes(misnumbered)).toContain('ranked_list_numbering');
  });
});
