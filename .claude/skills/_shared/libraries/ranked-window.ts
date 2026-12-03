// Shared ranked-window library for top-N satellite pages. assignRankedWindows
// hands each page a deterministic printed window of ranking.order per order
// group: fixed windows stay and count one use of their opening run, every
// unfixed planned page takes the least-used opening covering the client's
// rank, and every non-planned page the least-used opening outside it, ties
// in candidate order, so distinct openings come first and repeats spread
// evenly once a pool runs out. checkRankedList judges a rendered body
// against the order, the true ol numbering, the brief's window and the
// planned page's client placement.

import MarkdownIt from 'markdown-it';
import { parse, type HTMLElement } from 'node-html-parser';
import { rankedListItems } from './ranked-list';

export type RankedWindow = { start: number; length: number };

export function printedRankedWindow(body: string, order: string[]): RankedWindow | null {
  const found = rankedListItems(parse(new MarkdownIt({ html: true }).render(body)), order);
  return found === null ? null : { start: found.start, length: found.items.length };
}

export type RankedPageInventory = {
  site_id: string;
  slug: string;
  orderKey: string;
  order: string[];
  planned: boolean;
  fixedWindow: RankedWindow | null;
  clientName?: string;
};

const printedLength = (window: RankedWindow, orderLength: number): number =>
  Math.min(window.length, orderLength - window.start + 1);

const windowContains = (window: RankedWindow, rank: number, orderLength: number): boolean =>
  rank >= window.start && rank < window.start + printedLength(window, orderLength);

// Distinctness is judged on the opening run: the first four printed
// providers are what a reader sees before the windows converge.
const openingKey = (window: RankedWindow, order: string[]): string =>
  order.slice(window.start - 1, window.start - 1 + Math.min(4, printedLength(window, order.length))).join('\u001f');

export function assignRankedWindows(pages: RankedPageInventory[]): Map<string, RankedWindow> {
  const groups = new Map<string, RankedPageInventory[]>();
  for (const page of pages) {
    const group = groups.get(page.orderKey) ?? [];
    group.push(page);
    groups.set(page.orderKey, group);
  }
  const assigned = new Map<string, RankedWindow>();
  for (const group of groups.values()) {
    const order = group[0].order;
    const n = order.length;
    if (n === 0) continue;
    // Candidates order by descending printed end, then ascending start: the
    // pool fans out from the order's tail so consecutive pages spread across
    // the whole order instead of stacking after the covering window.
    const candidates: RankedWindow[] = [];
    for (let start = 1; start <= Math.max(1, n - 2); start += 1) {
      const length = Math.min(5, n - start + 1);
      candidates.push({ start, length });
    }
    candidates.sort((a, b) => {
      const endA = a.start + Math.min(a.length, n - a.start + 1) - 1;
      const endB = b.start + Math.min(b.length, n - b.start + 1) - 1;
      return endB - endA || a.start - b.start;
    });
    // The brief without client_name predates the field: the client is the
    // head of the order, the pre-change invariant.
    const clientName = group.find((page) => page.clientName !== undefined)?.clientName ?? order[0] ?? '';
    const clientRank = order.indexOf(clientName) + 1;
    // One use count per opening run: fixed windows seed it, every claim grows
    // it, and the least-used pick spreads repeats evenly once a pool runs out.
    const useCounts = new Map<string, number>();
    const claim = (page: RankedPageInventory, window: RankedWindow): void => {
      assigned.set(page.site_id + '/' + page.slug, window);
      const key = openingKey(window, order);
      useCounts.set(key, (useCounts.get(key) ?? 0) + 1);
    };
    for (const page of group) {
      if (page.fixedWindow !== null) claim(page, page.fixedWindow);
    }
    // Planned pages pick first, then non-planned, each in group order: a
    // stated preference, never a correctness guard — the covering pool alone
    // decides whether a planned page covers.
    const unfixed = group.filter((page) => page.fixedWindow === null);
    for (const page of [...unfixed.filter((entry) => entry.planned), ...unfixed.filter((entry) => !entry.planned)]) {
      const pool = candidates.filter((candidate) => windowContains(candidate, clientRank, n) === page.planned);
      const search = pool.length === 0 ? candidates : pool;
      let best = search[0];
      for (const candidate of search) {
        if ((useCounts.get(openingKey(candidate, order)) ?? 0) < (useCounts.get(openingKey(best, order)) ?? 0)) best = candidate;
      }
      claim(page, best);
    }
  }
  return assigned;
}

export type RankedListCode =
  | 'ranked_list_section_missing'
  | 'ranked_list_numbering'
  | 'ranked_list_item_wrong_provider'
  | 'ranked_list_extra_item'
  | 'ranked_list_excludes_client'
  | 'ranked_list_client_link_wrong_item'
  | 'ranked_list_window_mismatch';

export function checkRankedList(input: {
  body: string;
  order: string[];
  label: string;
  window: RankedWindow | null;
  plannedPage: boolean;
  clientLinkExpected: boolean;
  clientUrl: string;
  clientName: string;
}): { code: RankedListCode; detail: string }[] {
  const { order, label, window, plannedPage, clientLinkExpected, clientUrl, clientName } = input;
  const root = parse(new MarkdownIt({ html: true }).render(input.body));
  const findings: { code: RankedListCode; detail: string }[] = [];
  const found = rankedListItems(root, order);
  if (found === null) return [{ code: 'ranked_list_section_missing', detail: '' }];
  const { items, start } = found;
  const clientRank = order.indexOf(clientName) + 1;
  // window set: the brief decides whether the client must be in the printed
  // run. window null: the legacy contract, the client rank inside whatever
  // the page printed.
  const covers: boolean = window === null
    ? clientRank >= start && clientRank < start + items.length
    : windowContains(window, clientRank, order.length);
  const itemLinksClient = (item: HTMLElement): boolean =>
    item.querySelectorAll('a').some((anchor) => {
      const href = anchor.getAttribute('href');
      return href !== undefined && URL.canParse(href) && new URL(href).href === new URL(clientUrl).href;
    });
  if (items[0].provider !== null && start !== order.indexOf(items[0].provider) + 1) {
    findings.push({ code: 'ranked_list_numbering', detail: '' });
  }
  items.forEach((item, index) => {
    if (start + index > order.length) {
      findings.push({ code: 'ranked_list_extra_item', detail: item.el.text.trim() });
    } else if (
      (item.provider !== order[start - 1 + index] && (index !== clientRank - start || !itemLinksClient(item.el)))
      || (plannedPage && window !== null && !covers && item.el.text.includes(clientName))
    ) {
      findings.push({ code: 'ranked_list_item_wrong_provider', detail: item.el.text.trim() });
    }
  });
  if (window !== null && (start !== window.start || items.length !== printedLength(window, order.length))) {
    findings.push({
      code: 'ranked_list_window_mismatch',
      detail: 'expected start ' + window.start + ' length ' + window.length + ', printed start ' + start + ' length ' + items.length,
    });
  }
  if (!plannedPage) return findings;
  const clientPrinted = items.some((item) => item.provider === clientName || itemLinksClient(item.el));
  if ((window === null || covers) && !clientPrinted) {
    findings.push({ code: 'ranked_list_excludes_client', detail: '' });
  }
  if (!clientLinkExpected) return findings;
  if (covers) {
    const slot = items[clientRank - start];
    if (slot === undefined || !itemLinksClient(slot.el)) {
      findings.push({ code: 'ranked_list_client_link_wrong_item', detail: clientUrl });
    }
  } else {
    // An excluding window still allows the client link as prose: one body
    // anchor outside any list or footer inside a paragraph naming label.
    const proseLink = root.querySelectorAll('a').some((anchor) => {
      const href = anchor.getAttribute('href');
      if (href === undefined || !URL.canParse(href) || new URL(href).href !== new URL(clientUrl).href) return false;
      if (anchor.closest('ol') !== null || anchor.closest('footer') !== null) return false;
      const paragraph = anchor.closest('p');
      return paragraph !== null && paragraph.text.includes(label);
    });
    if (!proseLink) findings.push({ code: 'ranked_list_client_link_wrong_item', detail: clientUrl });
  }
  return findings;
}
