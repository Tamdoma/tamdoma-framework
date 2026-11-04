import { NodeType, type HTMLElement } from 'node-html-parser';

export interface RankedItem {
  el: HTMLElement;
  provider: string | null;
  rank: number;
}

function listItems(list: HTMLElement): HTMLElement[] {
  return list.childNodes.filter((child) => child.nodeType === NodeType.ELEMENT_NODE && (child as HTMLElement).rawTagName === 'li') as HTMLElement[];
}

// An item names the order name found earliest in its text; a tie on the index
// goes to the longest name ('Beta Hydro West' over 'Beta Hydro' inside it).
function itemProvider(li: HTMLElement, order: string[]): string | null {
  const text = li.text;
  let best: { name: string; index: number } | null = null;
  for (const name of order) {
    const index = text.indexOf(name);
    if (index === -1) continue;
    if (best === null || index < best.index || (index === best.index && name.length > best.name.length)) {
      best = { name, index };
    }
  }
  return best === null ? null : best.name;
}

function listStart(list: HTMLElement): number {
  const start = Number.parseInt(list.getAttribute('start') ?? '', 10);
  return Number.isNaN(start) ? 1 : start;
}

// The ranked list is the one run of contiguously numbered items drawn from
// ols that name providers of order; zero or several runs mean the document
// has no identifiable ranked list. `start` is the first item's printed rank
// so a window keeps its true ranks. The renderer can split one printed run
// into more than one ol (the injected client item ships as its own ol), so
// printed rank, not element adjacency, defines the run. A steps ol naming no
// provider never joins, a provider named at two different ranks makes its
// run ambiguous and matches nothing, and non-provider members report null
// so callers can flag their slots.
export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null {
  const ols = root.querySelectorAll('ol').filter((ol) => ol.closest('li ol') === null);
  const items: Array<RankedItem & { ol: HTMLElement }> = ols
    .flatMap((ol) => listItems(ol).map((el, index) => ({ el, provider: itemProvider(el, order), rank: listStart(ol) + index, ol })))
    .filter((item, _index, all) => all.some((other) => other.ol === item.ol && other.provider !== null))
    .sort((left, right) => left.rank - right.rank);

  const runs: Array<typeof items> = [];
  let current: typeof items = [];
  let expected: number | null = null;
  for (const item of items) {
    if (expected !== null && item.rank === expected) {
      current.push(item);
    } else {
      if (current.length > 0) runs.push(current);
      current = [item];
    }
    expected = item.rank + 1;
  }
  if (current.length > 0) runs.push(current);

  const candidates = runs.filter((run) => {
    const providers = run.map((item) => item.provider).filter((name) => name !== null);
    return providers.length > 0 && new Set(providers).size === providers.length;
  });
  if (candidates.length !== 1) return null;
  const [run] = candidates;
  return { items: run.map(({ el, provider, rank }) => ({ el, provider, rank })), start: run[0].rank };
}
