/**
 * section-reader-walk-port criterion tests.
 *
 * The kit reader is a byte copy of Buffalo website/src/utils/section-content.ts
 * at 6159d9942 (last changed 71d43ef278), `Surface` widened to `string`. The
 * canonical fixture is the verbatim Buffalo file; the byte copies under
 * composition-spine and schema-spine fixtures must match the ported kit file,
 * while schema-spine's recorded worker output stays as recorded.
 *
 * Behavioral proofs run the walk API (normalizePage / unclaimedBlocks /
 * remainingBlocks / blocksMarkdown) over committed agent-shaped Buffalo page
 * data: the kenmore services-grid whose 12 pests sit in both `items` and a
 * `link-list` block (27035ebad), and quote + nested-blocks entries (ba79aa88e
 * kaisertown, 27035ebad mice).
 */
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, test } from 'bun:test';
import {
  type Block,
  type Item,
  blocksMarkdown,
  firstLink,
  isPlainProse,
  itemBody,
  itemText,
  itemTitle,
  normalizeBlock,
  normalizePage,
  normalizeText,
  remainingBlocks,
  sectionBody,
  sectionParts,
  sectionProse,
  unclaimedBlocks,
} from '../kit/section-content.ts';

const FIXTURES = path.join(import.meta.dir, 'section-reader');
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');
const KIT = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'kit', 'section-content.ts');
const STAGE11_COPY = path.join(
  REPO_ROOT,
  '.claude/hooks/tests/fixtures/composition-spine/stage11-site/src/utils/section-content.ts',
);
const SCHEMA_SPINE_COPY = path.join(
  REPO_ROOT,
  '.claude/hooks/tests/fixtures/schema-spine/fixture-site/src/utils/section-content.ts',
);
const RECORDED_COPY = path.join(
  REPO_ROOT,
  '.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/src/utils/section-content.ts',
);
const RECORDED_READER_SHA256: string = '4b189a378c0eabd34144241d921c6bc48d740b080a8fb25b7697861d83a4e550';

const loadJson = (name: string): Record<string, unknown> =>
  JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8')) as Record<string, unknown>;

const read = (p: string): string => fs.readFileSync(p, 'utf8');

const entry = (page: Record<string, unknown>, key: string): { [k: string]: unknown; blocks: Block[]; items?: Item[] } =>
  page[key] as { [k: string]: unknown; blocks: Block[]; items?: Item[] };

const itemShown = (items: Item[] | undefined): string[] =>
  (items ?? []).map((item) => `${itemTitle(item)} ${itemBody(item)}`);

const contains = (haystack: string, needle: string): boolean =>
  ` ${normalizeText(haystack)} `.includes(` ${normalizeText(needle)} `);

describe('byte port', () => {
  const SURFACE = "export type Surface = 'canvas' | 'mist' | 'brand' | 'deep';";
  const WIDENED = 'export type Surface = string;';

  test('kit file equals the canonical Buffalo reader with only Surface widened to string', () => {
    const canonical = read(path.join(FIXTURES, 'canonical-buffalo-section-content.ts'));
    expect(canonical.match(/export type Surface/g)?.length).toBe(1);
    expect(read(KIT)).toBe(canonical.replace(SURFACE, WIDENED));
  });

  test('composition-spine and schema-spine fixture copies match the kit file; the recorded copy stays as recorded', () => {
    const kit = read(KIT);
    expect(read(STAGE11_COPY)).toBe(kit);
    expect(read(SCHEMA_SPINE_COPY)).toBe(kit);
    expect(createHash('sha256').update(fs.readFileSync(RECORDED_COPY)).digest('hex')).toBe(RECORDED_READER_SHA256);
  });
});

describe('services-grid dedupe (criterion 2)', () => {
  const page = normalizePage(loadJson('buffalo-kenmore-services-grid.json'));
  const grid = entry(page, 'services-grid');
  const cards = itemShown(grid.items);
  const linkList = grid.blocks.find((block) => block.shape === 'link-list');
  const pests = [
    'Ants', 'Bed Bugs in Kenmore', 'Bees', 'Cockroaches in Kenmore', 'Fleas', 'Flies',
    'Mice', 'Mosquitoes', 'Rats', 'Rodents', 'Ticks', 'Wasps',
  ];

  test('fixture holds the double-listed input: 12 pests in items and in a link-list block', () => {
    expect(grid.items?.length).toBe(12);
    expect(linkList?.items?.length).toBe(12);
  });

  test('with items rendered, remainingBlocks drops the link-list and keeps intro and outro', () => {
    const rest = remainingBlocks(grid.blocks, cards);
    expect(rest.some((block) => block.shape === 'link-list')).toBe(false);
    const markdown = blocksMarkdown(rest);
    for (const pest of pests) {
      expect(markdown.includes(pest)).toBe(false);
    }
    expect(contains(markdown, 'Businesses, institutions and municipalities in Kenmore')).toBe(true);
    expect(contains(markdown, 'full list of our services')).toBe(true);
  });

  test('each pest text renders exactly once across typed items plus unclaimed blocks', () => {
    const allRendered = [...cards, blocksMarkdown(remainingBlocks(grid.blocks, cards))].join(' \n ');
    for (const item of grid.items ?? []) {
      const shown = `${itemTitle(item)} ${itemBody(item)}`;
      expect(contains(allRendered, shown)).toBe(true);
      const linkListCopy = `${itemTitle(item)} ${itemBody(item)}`;
      expect(unclaimedBlocks(grid.blocks, cards).some((block) => contains(blocksMarkdown([block]), linkListCopy))).toBe(false);
    }
  });

  test('without the items render the link-list still carries every pest (no-drop direction)', () => {
    const markdown = blocksMarkdown(grid.blocks);
    for (const pest of pests) {
      expect(contains(markdown, pest)).toBe(true);
    }
    for (const item of grid.items ?? []) {
      expect(contains(markdown, itemBody(item))).toBe(true);
    }
  });
});

describe('agent-shaped units survive (criterion 3)', () => {
  const page = normalizePage(loadJson('buffalo-agent-shaped.json'));

  test('a quote-keyed block keeps its text under content with attribution intact', () => {
    const grid = entry(page, 'services-grid');
    const quote = grid.blocks.find((block) => block.shape === 'quote');
    expect(quote).toBeDefined();
    expect(quote?.content).toBe(
      'Technician was great and knowledgeable and really help our tenants with their issues',
    );
    expect(quote?.attribution).toBe('Tonio Bennett, Google review');
    expect('quote' in (quote ?? {})).toBe(false);
    // the typed props show the pest items, not the quote: it stays unclaimed and serializes
    const unclaimed = unclaimedBlocks(grid.blocks, itemShown(grid.items));
    expect(unclaimed.some((block) => block.shape === 'quote')).toBe(true);
    const markdown = blocksMarkdown(unclaimed);
    expect(contains(markdown, 'Technician was great and knowledgeable')).toBe(true);
    expect(contains(markdown, 'Tonio Bennett, Google review')).toBe(true);
  });

  test('quote-keyed testimonial items normalize to content and never drop', () => {
    const testimonials = entry(page, 'testimonials');
    expect(testimonials.items?.length).toBe(2);
    const bodies = itemShown(testimonials.items).join(' \n ');
    expect(contains(bodies, 'Joshua was very professional, explained everything along the way')).toBe(true);
    expect(contains(bodies, 'recurrent mouse problem at my house')).toBe(true);
  });

  test('a nested list inside an h3-unit block keeps heading and items through normalization', () => {
    const intro = entry(page, 'service-intro');
    const nested = intro.blocks.find((block) => block.heading === 'Where mice get in');
    expect(nested).toBeDefined();
    expect(nested?.items?.length).toBe(5);
    expect(nested && 'blocks' in nested).toBe(false);
    const markdown = blocksMarkdown(intro.blocks);
    expect(contains(markdown, 'Where mice get in')).toBe(true);
    expect(contains(markdown, 'Gaps around pipes and utility lines')).toBe(true);
    expect(contains(markdown, 'Holes along rooflines and in soffits')).toBe(true);
    expect(contains(markdown, 'What closes them')).toBe(true);
    expect(contains(markdown, 'What mouse control cannot do')).toBe(true);
  });

  test('every unit reaches rendered text or unclaimed markdown: nothing is dropped', () => {
    const units: Array<{ blocks: Block[]; rendered: string[]; needles: string[] }> = [
      {
        blocks: entry(page, 'services-grid').blocks,
        rendered: itemShown(entry(page, 'services-grid').items),
        needles: [
          'covered for every pest we treat',
          'Technician was great and knowledgeable',
          'Tonio Bennett, Google review',
          'full list of our services',
        ],
      },
      {
        blocks: entry(page, 'service-intro').blocks,
        rendered: [entry(page, 'service-intro').heading as string],
        needles: [
          'Where mice get in',
          'Gaps around pipes and utility lines where they enter the house',
          'Cracks in the foundation and gaps along the sill',
          'Worn door sweeps and gaps under garage doors',
          'Vents, dryer exhausts and openings around chimneys and siding',
          'Holes along rooflines and in soffits',
          'What closes them',
          'What mouse control cannot do',
        ],
      },
    ];
    for (const { blocks, rendered, needles } of units) {
      const surface = [...rendered, blocksMarkdown(unclaimedBlocks(blocks, rendered))].join(' \n ');
      for (const needle of needles) {
        expect(contains(surface, needle)).toBe(true);
      }
    }
  });
});

describe('legacy helpers unchanged (criterion 4)', () => {
  test('sectionParts, sectionBody, sectionProse and friends keep their exported names and toBlock behavior', () => {
    const source = { blocks: [{ content: 'one\n\ntwo', shape: 'body-prose' }, { shape: 'quote', quote: 'kept only by the walk API' }] };
    const parts = sectionParts(source);
    expect(parts).toEqual([{ content: 'one\n\ntwo', shape: 'body-prose' }]);
    expect(sectionBody(source)).toBe('one\n\ntwo');
    expect(sectionProse(source)).toEqual(['one', 'two']);
    expect(itemText({ title: 'T' })).toBe('T');
    expect(firstLink({ cta: { text: 'Call', href: 'tel:+1' } })).toEqual({ text: 'Call', href: 'tel:+1' });
  });

  test('the walk helpers exist beside the legacy surface', () => {
    for (const fn of [normalizePage, normalizeBlock, unclaimedBlocks, remainingBlocks, blocksMarkdown, isPlainProse]) {
      expect(typeof fn).toBe('function');
    }
  });
});
