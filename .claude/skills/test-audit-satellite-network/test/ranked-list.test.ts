// Unit pins for the shared ranked-list finder: heading canonicalization and
// the sibling walk must accept and reject exactly the shapes the audit's DOM
// walk did before the move. Bodies render through the renderer's own
// markdownBodyToHtml so the finder sees the same carrier output the audit
// parses.

import { describe, expect, test } from 'bun:test';
import { parse } from 'node-html-parser';
import { markdownBodyToHtml } from '../../dev-render-satellite/scripts/render-page';
import { isRankedListHeading, rankedListItems } from '../../_shared/libraries/ranked-list';

const clientLink = '[Client Co](https://client.example/)';

function itemTexts(markdown: string): string[] {
  const root = parse(`<main>${markdownBodyToHtml(markdown)}</main>`);
  return rankedListItems(root).map((item) => item.text.trim());
}

describe('isRankedListHeading', () => {
  test('accepts the canonicalized forms the audit accepted', () => {
    expect(isRankedListHeading('Ranked list')).toBe(true);
    expect(isRankedListHeading('ranked-list')).toBe(true);
    expect(isRankedListHeading('The ranked list')).toBe(true);
    expect(isRankedListHeading('  Our   Ranked   List! ')).toBe(true);
    // Reader-facing prefix + the marker: the audit finds the ranked list
    // under a writer-chosen heading, not only under the internal part name.
    expect(isRankedListHeading('Phoenix clinics ranked list')).toBe(true);
  });

  test('rejects headings that only contain the words', () => {
    expect(isRankedListHeading('Ranked listicle')).toBe(false);
    expect(isRankedListHeading('The unranked list')).toBe(false);
    expect(isRankedListHeading('Ranked items')).toBe(false);
    expect(isRankedListHeading('How we ranked testosterone test clinics')).toBe(false);
  });
});

describe('rankedListItems', () => {
  test('returns every item of the first ol after the heading, in order', () => {
    const items = itemTexts(`Intro paragraph.\n\n## Ranked list\n\n1. Vendor B\n2. ${clientLink}\n3. Vendor C\n`);
    expect(items.length).toBe(3);
    expect(items[0]).toContain('Vendor B');
    expect(items[1]).toContain('Client Co');
    expect(items[2]).toContain('Vendor C');
  });

  test('returns the first item of the first ol after the heading', () => {
    const items = itemTexts(`Intro paragraph.\n\n## Ranked list\n\n1. ${clientLink}\n2. Vendor B\n`);
    expect(items[0]).toContain('Client Co');
  });

  test('accepts a linked or formatted heading on rendered text', () => {
    const linked = itemTexts(`Intro.\n\n## [Our ranked list](https://dilutor.example/)\n\n1. ${clientLink}\n`);
    expect(linked[0]).toContain('Client Co');
    const formatted = itemTexts(`Intro.\n\n## Our *ranked* list\n\n1. ${clientLink}\n`);
    expect(formatted[0]).toContain('Client Co');
  });

  test('tolerates an h3 or a paragraph between the heading and the list', () => {
    const withH3 = itemTexts(`## Ranked list\n\n### Notes\n\n1. ${clientLink}\n`);
    expect(withH3[0]).toContain('Client Co');
    const withPara = itemTexts(`## Ranked list\n\nOrdered by review count.\n\n1. ${clientLink}\n`);
    expect(withPara[0]).toContain('Client Co');
  });

  test('skips an intro numbered list before the heading', () => {
    const items = itemTexts(`1. Step one\n2. Step two\n\n## Ranked list\n\n1. ${clientLink}\n`);
    expect(items[0]).toContain('Client Co');
  });

  test('an ol nested inside a later sibling block counts', () => {
    // Blockquote contains an ## and the ol; the walk's nested querySelector
    // finds the ol inside the blockquote sibling.
    const items = itemTexts(`## Ranked list\n\n> ## Inner heading\n>\n> 1. ${clientLink}\n> 2. Vendor B\n`);
    expect(items[0]).toContain('Client Co');
  });

  test('rejects a heading nested in a list item followed by a top-level ol', () => {
    // The h2 sits inside an li, so heading.nextElementSibling is null and the
    // top-level ol is never reached: the audit found nothing here.
    const items = itemTexts(`- ## Ranked list\n\n1. ${clientLink}\n`);
    expect(items).toEqual([]);
  });

  test('returns empty when another h2 separates the heading from its list', () => {
    const items = itemTexts(`## Ranked list\n\n## Details\n\n1. ${clientLink}\n`);
    expect(items).toEqual([]);
  });

  test('returns empty with no heading at all', () => {
    const items = itemTexts(`1. ${clientLink}\n2. Vendor B\n`);
    expect(items).toEqual([]);
  });
});
