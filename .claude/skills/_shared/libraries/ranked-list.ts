import { NodeType, type HTMLElement } from 'node-html-parser';

export interface RankedItem {
  el: HTMLElement;
  provider: string | null;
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

// The ranked list is the one <ol> not nested in an ol's <li> whose direct
// items name at least one provider of order; zero or several such lists mean
// the document has no identifiable ranked list, whatever their numbering.
// Numbering follows the ol's `start` so a window keeps its true ranks, and
// non-provider members keep their slot with provider null so callers flag
// them.
export function rankedListItems(root: HTMLElement, order: string[]): { items: RankedItem[]; start: number } | null {
  const candidates = root
    .querySelectorAll('ol')
    .filter((ol) => ol.closest('li ol') === null && listItems(ol).some((li) => itemProvider(li, order) !== null));
  if (candidates.length !== 1) return null;
  const [list] = candidates;
  const start = Number.parseInt(list.getAttribute('start') ?? '', 10);
  return { items: listItems(list).map((el) => ({ el, provider: itemProvider(el, order) })), start: Number.isNaN(start) ? 1 : start };
}
