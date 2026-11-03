import { NodeType, type HTMLElement } from 'node-html-parser';

export function isRankedListHeading(text: string): boolean {
  return /(^|-)ranked-list$/.test(text.trim().toLowerCase().match(/[a-z0-9]+/g)?.join('-') ?? '');
}

function listItems(list: HTMLElement): HTMLElement[] {
  return list.childNodes.filter((child) => child.nodeType === NodeType.ELEMENT_NODE && (child as HTMLElement).rawTagName === 'li') as HTMLElement[];
}

// The numbered ranked-list is the first <ol> after the h2 naming the
// ranked-list section, before the next h1/h2; the sitemap's providers order
// picks which <li> is the client item. Headings canonicalize the same way the
// renderer derives section ids (lowercase alnum runs joined by '-'), so
// `Ranked list`, `ranked-list` and `The ranked list` match alike.
export function rankedListItems(root: HTMLElement): HTMLElement[] {
  const heading = root.querySelectorAll('h2').find((element) => isRankedListHeading(element.text));
  if (heading === undefined) return [];
  let node = heading.nextElementSibling;
  while (node !== null) {
    const tag = node.rawTagName;
    if (tag === 'h1' || tag === 'h2') return [];
    if (tag === 'ol') return listItems(node);
    const nested = node.querySelector('ol');
    if (nested !== null) return listItems(nested);
    node = node.nextElementSibling;
  }
  return [];
}
