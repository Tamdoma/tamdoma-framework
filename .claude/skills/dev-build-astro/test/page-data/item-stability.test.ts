/**
 * item-stability.test.ts — the normalizeItem-stability gate (plan D5).
 * assertItemStable(item) passes exactly when
 * JSON.stringify(normalizeItem(item)) === JSON.stringify(item); any other item
 * throws an ITEM_NOT_NORMALIZED error naming what the writer must fix.
 *
 * scripts/lib/page-data/item-grammar.ts is planned (U2); the import failing is
 * the expected red until that leaf lands.
 */
import { describe, expect, test } from 'bun:test';
import { normalizeItem, type Item } from '../../kit/section-content.ts';
import { assertItemStable } from '../../scripts/lib/page-data/item-grammar.ts';
import {
  deriveBoundEntry,
  type CompositionSectionShape,
  type DeriveContext,
  type Misfit,
} from '../../scripts/lib/page-data/derive.ts';
import { parseWriterSections } from '../../scripts/lib/page-data/writer-units.ts';

const STABLE: Item[] = [
  { title: 'T', content: 'c' },
  { label: 'Phone', value: '555' },
  { title: 'T', href: '/x' },
  'plain text',
];

describe('assertItemStable', () => {
  for (const item of STABLE) {
    test('stable item passes: ' + JSON.stringify(item), () => {
      expect(() => assertItemStable(item)).not.toThrow();
      expect(JSON.stringify(normalizeItem(item))).toBe(JSON.stringify(item));
    });
  }

  test('a link-led content item throws ITEM_NOT_NORMALIZED', () => {
    expect(() => assertItemStable({ title: 'T', content: '[a](x)' }))
      .toThrow(/ITEM_NOT_NORMALIZED/);
  });

  test('a link-led string item throws ITEM_NOT_NORMALIZED', () => {
    expect(() => assertItemStable('[a](x)')).toThrow(/ITEM_NOT_NORMALIZED/);
  });
});

// The gate at deriveBoundEntry's output boundary: items the production path
// writes report ITEM_NOT_NORMALIZED when normalizeItem would rewrite them.
const deriveCtxFor = (sourceId: string, units: ReturnType<typeof parseWriterSections>['sections'][number]['units']): DeriveContext => ({
  page: 'plumbing',
  file: 'service-pages/plumbing.md',
  role: 'body-prose',
  cid: 'details',
  sectionById: new Map([[sourceId, { id: sourceId, markerLine: 1, units }]]),
  misfits: [] as Misfit[],
  reported: new Set<string>(),
});

const boundSection = (sourceId: string): CompositionSectionShape => ({
  component: 'comp-section-details',
  binding: {
    consumer_id: 'details',
    sources: [sourceId],
    props: { heading: { ref: sourceId }, items: { ref: sourceId } },
  },
});

const unitsOf = (body: string, sourceId: string) =>
  parseWriterSections(body).sections.find((section) => section.id === sourceId)?.units ?? [];

describe('deriveBoundEntry item gate', () => {
  test('a link-only H3 body writes content + href, not a lone-link content', () => {
    const units = unitsOf(
      '<!-- section: details -->\n## Service Details\n\n### Repairs\n[Drain cleaning](/services/drain-cleaning/)\n',
      'details'
    );
    const ctx = deriveCtxFor('details', units);
    const { values } = deriveBoundEntry(boundSection('details'), 'body-prose', 'details', ['details'], ctx);
    expect(values.items).toEqual([
      { heading: 'Repairs', content: 'Drain cleaning', href: '/services/drain-cleaning/' },
    ]);
    expect(ctx.misfits).toEqual([]);
  });

  test('eyebrow/body hero keeps the same values in both binding key orders', () => {
    const body = '<!-- section: src -->\nJavite nam se\n\nPišite nam ili nazovite.\n';
    const units = unitsOf(body, 'src');
    const run = (order: string[]) => {
      const ctx: DeriveContext = {
        page: 'kontakt',
        pageKind: 'custom',
        file: 'kontakt.md',
        role: 'hero',
        cid: 'hero',
        sectionById: new Map([['src', { id: 'src', markerLine: 1, units }]]),
        misfits: [] as Misfit[],
        reported: new Set<string>(),
        planH1: 'Kontakt',
      };
      const section: CompositionSectionShape = {
        component: 'comp-hero',
        binding: {
          consumer_id: 'hero',
          sources: ['src'],
          props: Object.fromEntries(order.map((name) => [name, { ref: 'src' }])),
          shown: ['heading', 'eyebrow', 'body'],
        },
      };
      const { values } = deriveBoundEntry(section, 'hero', 'hero', ['src'], ctx);
      expect(ctx.misfits).toEqual([]);
      return values;
    };
    const expected = { heading: 'Kontakt', eyebrow: 'Javite nam se', body: 'Pišite nam ili nazovite.' };
    expect(run(['eyebrow', 'body', 'heading'])).toEqual(expected);
    expect(run(['body', 'eyebrow', 'heading'])).toEqual(expected);
  });

  test('an unstable produced item surfaces ITEM_NOT_NORMALIZED', () => {
    const units = unitsOf(
      '<!-- section: details -->\n## Service Details\n\n### Repairs\n[Drain cleaning](/services/drain-cleaning/) more text\n',
      'details'
    );
    const ctx = deriveCtxFor('details', units);
    deriveBoundEntry(boundSection('details'), 'body-prose', 'details', ['details'], ctx);
    expect(ctx.misfits.some((misfit) => misfit.code === 'LINK_LED_BODY')).toBe(true);
    expect(ctx.misfits.some((misfit) => misfit.code === 'ITEM_NOT_NORMALIZED')).toBe(true);
  });
});
