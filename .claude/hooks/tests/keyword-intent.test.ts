/**
 * keyword-intent test
 *
 * Replays committed evidence only:
 * - criterion 1: the recorded real arch-create-ia e-commerce run under
 *   fixtures/keyword-intent/ on the ia-spine e-commerce phrases and reads (emitted IA and page plan)
 * - criterion 2: the schema-spine producer-ecommerce meta-mapping against the
 *   spine e-commerce IA fixture, read through parseMetaMapping
 * - criterion 3: removed keyword prescriptions stay out of the instruction files
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';

interface MetaRecord { route: string; title: string; description: string; primary_keyword: string }
const { parseMetaMapping, normalizeRouteKey } = require('../../skills/_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaRecord>;
  normalizeRouteKey: (route: string) => string;
};

interface TreeRow { name: string; url: string; type: string; pageType: string; keyword: string }
interface Phrases { homepage: { term: string }; pages: { page: string; queries: string[] }[] }
interface PlanEntry { route: string; pages?: string[] }

const ROOT: string = path.resolve(import.meta.dir, '..', '..');
const REC: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'keyword-intent');
const SPINE: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'schema-spine');
const IA_SKILL: string = path.join(ROOT, 'skills', 'arch-create-ia');
const SPINE_PHRASES: string = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'ia-spine', 'phrases', 'ecommerce', 'run', 'phrases.yaml');
const META_FILE: string = path.join(ROOT, 'skills', 'test-audit-technical-seo', 'subroutines', 'planning', 'ecommerce-meta-tag-generation.md');

const PAGE_TYPE_WORDS: ReadonlySet<string> = new Set([
  'shop', 'buy', 'guide', 'guides', 'store', 'collection', 'collections', 'category', 'categories', 'page', 'online',
]);

const read = (abs: string): string => fs.readFileSync(abs, 'utf8');

const segments = (route: string): string[] => route.split('/').filter((part: string): boolean => part !== '');

const routeKey = (route: string): string => '/' + segments(route).join('/');

const treeRows = (markdown: string): TreeRow[] =>
  markdown.split('\n')
    .map((line: string): string => line.replace(/^[\s│├└─\-*]+/u, '').replace(/^[^\p{L}\p{N}[]+\s*/u, ''))
    .map((line: string): string[] => line.split('|').map((cell: string): string => cell.trim()))
    .filter((cells: string[]): boolean => cells.length === 5 && cells[1].startsWith('/') && cells[2] !== '')
    .map((cells: string[]): TreeRow => ({
      name: cells[0],
      url: cells[1],
      type: cells[2],
      pageType: cells[3],
      keyword: cells[4].replace(/^"|"$/g, '').trim(),
    }));

const queryKey = (keyword: string): string =>
  keyword.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
    .filter((word: string): boolean => word !== '' && !PAGE_TYPE_WORDS.has(word))
    .join(' ');

const indexable = (rows: TreeRow[]): TreeRow[] => rows.filter((row: TreeRow): boolean => row.keyword !== '-');

const filesUnder = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry: fs.Dirent): string[] =>
    entry.isDirectory() ? filesUnder(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);

const linesMatching = (files: string[], pattern: RegExp): string[] =>
  files.flatMap((file: string): string[] => read(file).split('\n')
    .filter((line: string): boolean => pattern.test(line))
    .map((line: string): string => path.relative(ROOT, file) + ': ' + line.trim()));

const sectionBody = (markdown: string, heading: string): string => {
  const start: number = markdown.indexOf('## ' + heading);
  expect(start, 'missing section ' + heading).toBeGreaterThanOrEqual(0);
  const rest: string = markdown.slice(start + heading.length + 3);
  const next: number = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
};

describe('criterion 1: recorded arch-create-ia e-commerce run', () => {
  const ia = (): TreeRow[] => treeRows(read(path.join(REC, 'output', 'ia.md')));
  const phrases = (): Phrases => yaml.load(read(SPINE_PHRASES)) as Phrases;

  test('criterion 1: the recording holds handoff, revision, launch command, transcript path, IA and page plan', () => {
    for (const rel of ['handoff.json', 'meta.json', 'result.json', 'output/ia.md', 'output/page-plan.yaml']) {
      expect(fs.existsSync(path.join(REC, rel)), rel + ' missing').toBe(true);
    }
    const meta = JSON.parse(read(path.join(REC, 'meta.json'))) as {
      framework_revision: string; launch_command: string[]; transcript_path: { parent: string; child: string };
    };
    expect(meta.framework_revision).toMatch(/^[0-9a-f]{40}$/);
    expect(meta.launch_command).toContain('claude-opus-5-5');
    expect(meta.launch_command).toContain('medium');
    expect(meta.transcript_path.parent.length).toBeGreaterThan(0);
    expect(meta.transcript_path.child.length).toBeGreaterThan(0);
    expect(phrases().homepage.term.length).toBeGreaterThan(0);
  });

  test('ia-page-detail-drop criterion 4: the recording ran on the IA skill without Page Summary, Page Details or page sections', () => {
    const output: string = read(path.join(REC, 'output', 'ia.md'));
    expect(output, 'recorded IA document').not.toMatch(/^#{2,4}\s+Page (?:Summary|Details)\b/im);
    expect(output, 'recorded IA document').not.toMatch(/^\|[^\n]*\|\s*Sections\s*\|/im);
    expect(read(path.join(REC, 'transcript-child.jsonl')).includes('## Page Details'), 'the session loaded a template with Page Details').toBe(false);
  });

  test('criterion 1: the IA holds a SECONDARY row', () => {
    const rows: TreeRow[] = ia();
    expect(rows.some((row: TreeRow): boolean => row.type === 'SECONDARY'), 'no SECONDARY row').toBe(true);
  });

  test('criterion 1: indexable keywords are unique after removing page-type words', () => {
    const owners: Map<string, string[]> = new Map();
    for (const row of indexable(ia())) {
      const key: string = queryKey(row.keyword);
      owners.set(key, [...(owners.get(key) ?? []), row.url + ' "' + row.keyword + '"']);
    }
    const shared: string[][] = [...owners.values()].filter((urls: string[]): boolean => urls.length > 1);
    expect(shared, 'rows claiming the same query').toEqual([]);
  });

  test('criterion 1: the phrases head term sits on exactly one row, planned for home or the offering page queried by it', () => {
    const term: string = phrases().homepage.term;
    const head: string = queryKey(term);
    const holders: TreeRow[] = indexable(ia()).filter((row: TreeRow): boolean => queryKey(row.keyword) === head);
    expect(holders.map((row: TreeRow): string => row.url), 'rows holding head term ' + head).toHaveLength(1);
    const plan = yaml.load(read(path.join(REC, 'output', 'page-plan.yaml'))) as { routes: PlanEntry[] };
    const entry: PlanEntry | undefined = plan.routes.find((candidate: PlanEntry): boolean => routeKey(candidate.route) === routeKey(holders[0].url));
    expect(entry, 'no page-plan entry for ' + holders[0].url).toBeDefined();
    const allowed: string[] = ['home', ...phrases().pages.filter((page) => page.page.startsWith('offering/') && page.queries.includes(term)).map((page) => page.page)];
    expect((entry as PlanEntry).pages?.some((page: string): boolean => allowed.includes(page)), holders[0].url + ' pages').toBe(true);
  });
});

describe('url-rule criterion 7: the re-recorded e-commerce run follows the URL Rule', () => {
  const ia = (): TreeRow[] => treeRows(read(path.join(REC, 'output', 'ia.md')));

  test('url-rule criterion 7: the session loaded the URL Rule', () => {
    const transcript: string = read(path.join(REC, 'transcript-child.jsonl'));
    expect(transcript.includes('## URL Rule'), 'the session did not load the URL Rule').toBe(true);
    expect(transcript.includes('URL Depth Rules'), 'the session loaded the old URL Depth Rules').toBe(false);
  });

  test('url-rule criterion 7: every route has at most 2 segments', () => {
    expect(ia().filter((row: TreeRow): boolean => segments(row.url).length > 2).map((row: TreeRow): string => row.url)).toEqual([]);
  });

  test('url-rule criterion 7: products sit at /products/<slug> and taxonomy at /shop/<slug>', () => {
    const rows: TreeRow[] = ia();
    const off = (type: string, pattern: RegExp): string[] => rows.filter((row: TreeRow): boolean => row.type === type)
      .filter((row: TreeRow): boolean => !pattern.test(routeKey(row.url))).map((row: TreeRow): string => row.url);
    expect(rows.some((row: TreeRow): boolean => row.type === 'PRODUCT'), 'no PRODUCT row').toBe(true);
    expect(rows.some((row: TreeRow): boolean => row.type === 'CATEGORY'), 'no CATEGORY row').toBe(true);
    expect(off('PRODUCT', /^\/products\/[^/]+$/), 'PRODUCT rows off /products/<slug>').toEqual([]);
    expect(off('CATEGORY', /^\/shop\/[^/]+$/), 'CATEGORY rows off /shop/<slug>').toEqual([]);
  });
});

describe('criterion 2: producer-ecommerce meta-mapping copies the IA keyword', () => {
  const fixture = (): TreeRow[] => treeRows(sectionBody(read(path.join(SPINE, 'family', 'ia', 'ecommerce.md')), 'Site Tree'));
  const mapping = (): Map<string, MetaRecord> =>
    parseMetaMapping(read(path.join(SPINE, 'recordings', 'producer-ecommerce', 'output', 'meta-mapping.md')));
  const rowOfType = (type: string): TreeRow => {
    const row: TreeRow | undefined = fixture().find((r: TreeRow): boolean => r.type === type);
    expect(row, 'fixture tree has no ' + type + ' row').toBeDefined();
    return row as TreeRow;
  };
  // Criterion 2 was cut at the grant bound (operator, 2026-11-13): the producer-ecommerce
  // recording still predates this leaf. These cases run again once it is re-recorded.
  const preLeafRecording: boolean = (JSON.parse(read(path.join(SPINE, 'recordings', 'producer-ecommerce', 'meta.json'))) as
    { framework_revision: string }).framework_revision === '347afdf4da45bf6f476a7255f27b1c03b567b9db';

  test('criterion 2: the fixture tree and table hold CATEGORY and BUYING-GUIDE rows and Cart carries -', () => {
    rowOfType('CATEGORY');
    rowOfType('BUYING-GUIDE');
    const cart: TreeRow | undefined = fixture().find((r: TreeRow): boolean => r.url === '/cart/');
    expect(cart?.keyword).toBe('-');
    const table: string = sectionBody(read(path.join(SPINE, 'family', 'ia', 'ecommerce.md')), 'Page Inventory');
    const tableRows: string[][] = table.split('\n').filter((l: string): boolean => l.startsWith('|'))
      .map((l: string): string[] => l.split('|').map((c: string): string => c.trim()).slice(1, -1));
    const byRoute: Map<string, string[]> = new Map(tableRows.map((cells: string[]): [string, string[]] => [cells[1], cells]));
    for (const row of fixture()) {
      expect(byRoute.get(row.url)?.[5], 'table keyword for ' + row.url).toBe(row.keyword);
    }
  });

  test.skipIf(preLeafRecording)('criterion 2: every keyworded fixture route has Target Keyword equal to its fixture keyword', () => {
    const records: Map<string, MetaRecord> = mapping();
    for (const row of indexable(fixture())) {
      const record: MetaRecord | undefined = records.get(normalizeRouteKey(row.url));
      expect(record, 'meta-mapping has no route ' + row.url).toBeDefined();
      expect((record as MetaRecord).primary_keyword.toLowerCase(), 'Target Keyword on ' + row.url).toBe(row.keyword.toLowerCase());
    }
  });

  test.skipIf(preLeafRecording)('criterion 2: CATEGORY and BUYING-GUIDE descriptions name their own keyword and not the other\'s', () => {
    const records: Map<string, MetaRecord> = mapping();
    const category: TreeRow = rowOfType('CATEGORY');
    const guide: TreeRow = rowOfType('BUYING-GUIDE');
    const description = (row: TreeRow): string => {
      const record: MetaRecord | undefined = records.get(normalizeRouteKey(row.url));
      expect(record, 'meta-mapping has no route ' + row.url).toBeDefined();
      return (record as MetaRecord).description.toLowerCase();
    };
    expect(description(category)).toContain(category.keyword.toLowerCase());
    expect(description(category)).not.toContain(guide.keyword.toLowerCase());
    expect(description(guide)).toContain(guide.keyword.toLowerCase());
    expect(description(guide)).not.toContain(category.keyword.toLowerCase());
  });
});

describe('criterion 3: removed keyword prescriptions stay removed', () => {
  const iaFiles = (): string[] => filesUnder(IA_SKILL).filter((f: string): boolean => f.endsWith('.md'));

  test('criterion 3: no arch-create-ia file prescribes a minimum product count per category', () => {
    expect(linesMatching(iaFiles(), /at least \d+ products|single-product categories|Thin categories with 1-2 products|\(\d+-\d+ products\)/i)).toEqual([]);
  });

  test('criterion 3: no arch-create-ia file gives the Shop hub or a category a shop [...] keyword', () => {
    expect(linesMatching(iaFiles(), /`shop \[|\|\s*\/shop\/\s*\|.*"shop /i)).toEqual([]);
  });

  test('criterion 3: no product page targets its category query', () => {
    expect(linesMatching(iaFiles(), /\*\*Category\*\*\s*\|\s*`\[product type\]`/)).toEqual([]);
  });

  test('criterion 3: the quickref keyword formula table is gone', () => {
    expect(linesMatching(iaFiles(), /Keyword Format Cheat Sheet/)).toEqual([]);
  });

  test('criterion 3: SAB Service Area pages no longer take the [service] formula', () => {
    expect(linesMatching(iaFiles(), /Service Area pages: `\[service\]|SERVICE-AREA \| SERVICE-AREA \| "\[service\]|^`\[service\] \[county\]|Keyword Format:\*\* `\[service\] \[county\]/)).toEqual([]);
  });

  test('criterion 3: the national cannibalization section points to the contracts rule', () => {
    const body: string = sectionBody(read(path.join(IA_SKILL, 'libraries', 'national-keyword-guide.md')), 'Keyword Cannibalization Prevention');
    expect(body.includes('kit/contracts.md'), 'section does not point to kit/contracts.md').toBe(true);
    expect(body.includes('### Prevention Rules'), 'section still holds its own rules').toBe(false);
  });

  test('criterion 3: e-commerce meta planning lists the IA keyword and drops the old formats', () => {
    const md: string = read(META_FILE);
    expect(md.includes('Shop [category]'), 'old CATEGORY format Shop [category] present').toBe(false);
    expect(md.includes('Find the best [product type]'), 'old BUYING_GUIDE format Find the best [product type] present').toBe(false);
    expect(sectionBody(md, 'Input').includes('ia_keyword'), 'Input lists no ia_keyword').toBe(true);
    expect(md.includes('targeted/apply-change'), 'no route back to the IA targeted route').toBe(true);
  });
});
