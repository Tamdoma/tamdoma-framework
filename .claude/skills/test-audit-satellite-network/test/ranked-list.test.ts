// Unit pins for the shared ranked-list finder: the ranked list is the one
// top-level <ol> whose items name providers of the dossier order, numbered
// with its true ranks (the ol's start). Zero or ambiguous matches find no
// list. Bodies render through the renderer's own markdownBodyToHtml so the
// finder sees the same carrier output the audit parses.

import { describe, expect, test } from 'bun:test';
import { parse } from 'node-html-parser';
import { markdownBodyToHtml } from '../../dev-render-satellite/scripts/render-page';
import { rankedListItems } from '../../_shared/libraries/ranked-list';

const ORDER = ['Beta Hydro', 'Rival Air', 'Client Co', 'Delta Air'];

const clientLink = '[Client Co](https://client.example/)';

function find(markdown: string) {
  const root = parse(`<main>${markdownBodyToHtml(markdown)}</main>`);
  return rankedListItems(root, ORDER);
}

function providers(markdown: string): Array<string | null> {
  const found = find(markdown);
  return found === null ? [] : found.items.map((item) => item.provider);
}

describe('rankedListItems', () => {
  test('finds the provider list under a free heading', () => {
    const found = find(`Intro paragraph.\n\n## Where the providers stand\n\n1. Beta Hydro\n2. ${clientLink}\n`);
    expect(found).not.toBeNull();
    expect(found!.items[0].provider).toBe('Beta Hydro');
    expect(found!.items[1].provider).toBe('Client Co');
  });

  test('reads the ol start so a window keeps its true ranks', () => {
    const found = find(`## Middle ranks\n\n3. Client Co\n4. Delta Air\n`);
    expect(found!.start).toBe(3);
    expect(providers(`## Middle ranks\n\n3. Client Co\n4. Delta Air\n`)).toEqual(['Client Co', 'Delta Air']);
  });

  test('defaults start to 1 and keeps it when start=1 is explicit', () => {
    expect(find(`## Picks\n\n1. Beta Hydro\n2. Rival Air\n`)!.start).toBe(1);
  });

  test('maps a non-provider item to null so callers can flag it', () => {
    const found = find(`## Picks\n\n1. Beta Hydro\n2. Unknown Crew\n`);
    expect(found!.items[1].provider).toBeNull();
    expect(found!.items[1].el.text).toContain('Unknown Crew');
  });

  test('resolves a longer provider name containing a shorter one', () => {
    const two = parse(`<main>${markdownBodyToHtml(`## Picks\n\n1. Beta Hydro West\n`)}</main>`);
    expect(rankedListItems(two, ['Beta Hydro', 'Beta Hydro West'])!.items[0].provider).toBe('Beta Hydro West');
  });

  test('an item naming two providers keeps the earliest mention', () => {
    const found = find(`## Picks\n\n1. Beta Hydro edges Rival Air\n`);
    expect(found!.items[0].provider).toBe('Beta Hydro');
  });

  test('returns null when no ol names a provider of the order', () => {
    expect(find(`## Notes\n\n1. Gather quotes\n2. Compare bids\n`)).toBeNull();
    expect(find(`No lists here.\n`)).toBeNull();
  });

  test('returns null when two ols both name providers', () => {
    const found = find(`## A\n\n1. Beta Hydro\n\n## B\n\n1. Client Co\n`);
    expect(found).toBeNull();
  });

  test('a non-provider numbered list before the ranked list is ignored', () => {
    const found = find(`1. Step one\n2. Step two\n\n## Picks\n\n1. ${clientLink}\n2. Beta Hydro\n`);
    expect(found).not.toBeNull();
    expect(found!.items[0].provider).toBe('Client Co');
    expect(found!.items[1].provider).toBe('Beta Hydro');
  });

  test('finds the list without any heading at all', () => {
    const found = find(`Intro.\n\n1. Beta Hydro\n2. Rival Air\n`);
    expect(found!.items[0].provider).toBe('Beta Hydro');
  });
});
