import { NodeType, type HTMLElement } from 'node-html-parser';

export function isRankedListHeading(text: string): boolean {
  return /(^|-)ranked-list$/.test(text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-') ?? '');
}

function firstListItem(list: HTMLElement): HTMLElement | null {
  return (list.childNodes.find((child) => child.nodeType === NodeType.ELEMENT_NODE && (child as HTMLElement).rawTagName === 'li') as HTMLElement | undefined) ?? null;
}

// The numbered ranked-list is the first <ol> after the h2 naming the
// ranked-list section, before the next h1/h2; its first <li> is the client
// item. Headings canonicalize the same way the renderer derives section ids
// (lowercase alnum runs joined by '-'), so `Ranked list`, `ranked-list` and
// `The ranked list` match alike.
export function firstRankedListItem(root: HTMLElement): HTMLElement | null {
  const heading = root.querySelectorAll('h2').find((element) => isRankedListHeading(element.text));
  if (heading === undefined) return null;
  let node = heading.nextElementSibling;
  while (node !== null) {
    const tag = node.rawTagName;
    if (tag === 'h1' || tag === 'h2') return null;
    if (tag === 'ol') return firstListItem(node);
    const nested = node.querySelector('ol');
    if (nested !== null) return firstListItem(nested);
    node = node.nextElementSibling;
  }
  return null;
}
