import { expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

type MetaRecord = {
  route: string;
  title: string;
  description: string;
  h1_count: number;
  h1_first_nonempty_text: string;
  robots_content: string;
};

type MetaMappingRecord = {
  route: string;
  title: string;
  description: string;
  h1: string;
  primary_keyword: string;
};

type FixturePage = {
  route: string;
  title: string;
  description: string;
  h1?: string;
  robots?: string;
};

const require = createRequire(import.meta.url);
const { parseMetaMapping } = require('../../_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, MetaMappingRecord>;
};

const extractorPath = join(__dirname, '..', 'scripts', 'extract-meta-slice.js');
const summaryPath = join(__dirname, '..', 'scripts', 'meta-plan-summary.js');

function html(page: FixturePage): string {
  const robots = page.robots ? `<meta name="robots" content="${page.robots}">` : '';
  const h1 = page.h1 === undefined ? '<h1>Heading</h1>' : page.h1;
  return `<!doctype html><html><head><title>${page.title}</title><meta name="description" content="${page.description}">${robots}</head><body>${h1}</body></html>`;
}

function pageFile(distPath: string, route: string): string {
  if (route === '/') return join(distPath, 'index.html');
  if (route.endsWith('.html')) return join(distPath, route.slice(1));
  return join(distPath, route.slice(1), 'index.html');
}

function writePage(distPath: string, page: FixturePage): void {
  const filePath = pageFile(distPath, page.route);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, html(page));
}

function plannedH1(row: FixturePage): string {
  return (row.h1 === undefined ? '<h1>Heading</h1>' : row.h1).replace(/<[^>]+>/g, '').trim();
}

function metaMapping(rows: FixturePage[]): string {
  const tableRows = rows.map(row => `| ${row.route} | ${row.title} | ${row.description} | ${plannedH1(row)} |`).join('\n');
  const detailRows = rows.map(row => `### ${row.route}

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | ${row.route} | - |
| **Target Keyword** | ${row.title.toLowerCase()} keyword | - |
| **Title Tag** | ${row.title} | ${row.title.length} |
| **Meta Description** | ${row.description} | ${row.description.length} |
| **H1** | ${plannedH1(row)} | - |
`).join('\n');
  return `# SEO Meta Mapping

## Quick Reference Table

| Page URL | Title Tag | Meta Description | H1 |
|----------|-----------|------------------|----|
${tableRows}

## Page-by-Page Mapping

${detailRows}
`;
}

test('extract-meta-slice JSONL carries parsed meta fields per built route', () => {
  const root = mkdtempSync(join(tmpdir(), 'meta-content-jsonl-'));
  try {
    const distPath = join(root, 'dist');
    mkdirSync(distPath, { recursive: true });
    writePage(distPath, {
      route: '/',
      title: 'Home',
      description: 'Home description',
      h1: '<h1>Home&nbsp;Heading</h1>',
      robots: 'index,follow'
    });
    writePage(distPath, {
      route: '/about/',
      title: 'About',
      description: 'About description',
      h1: '<h1>About</h1>'
    });

    const result = spawnSync('node', [extractorPath, distPath], { encoding: 'utf8' });
    expect(result.status).toBe(0);
    const records = result.stdout.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line) as MetaRecord);
    expect(records).toEqual([
      { route: '/about/', title: 'About', description: 'About description', h1_count: 1, h1_first_nonempty_text: 'About', robots_content: '' },
      { route: '/', title: 'Home', description: 'Home description', h1_count: 1, h1_first_nonempty_text: 'Home Heading', robots_content: 'index,follow' }
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('meta-mapping parser reads primary keyword overlay from page-by-page tables', () => {
  const mapping = parseMetaMapping(metaMapping([
    { route: '/about/', title: 'About', description: 'About description', h1: '<h1>About</h1>' }
  ]));
  const about = mapping.get('/about');
  expect(about).toBeDefined();
  expect(about?.primary_keyword).toBe('about keyword');
});

test('meta-mapping parser returns the H1 of each page and refuses a table with no H1 column', () => {
  const mapping = parseMetaMapping(metaMapping([
    { route: '/', title: 'Home', description: 'Home description', h1: '<h1>Home Heading</h1>' },
    { route: '/about/', title: 'About', description: 'About description', h1: '<h1>About \\| Us</h1>' }
  ]));
  expect(mapping.get('/')?.h1).toBe('Home Heading');
  expect(mapping.get('/about')?.h1).toBe('About | Us');

  const legacy = `# SEO Meta Mapping

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
| / | Home | Home description |
`;
  expect(() => parseMetaMapping(legacy)).toThrow(/META_MAPPING_H1_MISSING/);
});

test('meta-plan-summary emits plan rows, over-cap violations, and rendered rows', () => {
  const root = mkdtempSync(join(tmpdir(), 'meta-plan-summary-'));
  try {
    const distPath = join(root, 'dist');
    mkdirSync(distPath, { recursive: true });
    const pages: FixturePage[] = [
      { route: '/', title: 'Home', description: 'Home description', h1: '<h1>Home</h1>' },
      { route: '/about/', title: 'About', description: 'About description', h1: '<h1>About</h1>' }
    ];
    for (const page of pages) writePage(distPath, page);

    const mappingPath = join(root, 'meta-mapping.md');
    writeFileSync(mappingPath, metaMapping([
      { route: '/', title: 'Home', description: 'Home description' },
      { route: '/about/', title: 'A'.repeat(69), description: 'About description' }
    ]));

    const result = spawnSync('node', [summaryPath, '--mapping', mappingPath, '--dist', distPath], { encoding: 'utf8' });
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as {
      plan: MetaMappingRecord[];
      plan_violations: string[];
      rendered: MetaRecord[] | null;
    };
    expect(summary.plan.length).toBe(2);
    expect(summary.plan_violations).toContain('META_PLAN_TITLE_OVERCAP:/about/:69');
    expect(summary.rendered?.length).toBe(2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

const recordingsRoot = join(__dirname, '..', '..', '..', 'hooks', 'tests', 'fixtures', 'schema-spine', 'recordings');

test('meta-plan-summary emits one enriched plan row per summary row on recorded mappings', () => {
  const expected: Record<string, string[]> = {
    'producer-local': ['/', '/services/drain-cleaning/', '/contact/', '/thank-you/'],
    'producer-national': ['/', '/platform/', '/about/', '/contact/'],
    'producer-ecommerce': ['/', '/products/trail-pack/', '/collections/packs/', '/cart/']
  };
  for (const [name, routes] of Object.entries(expected)) {
    const mappingPath = join(recordingsRoot, name, 'output', 'meta-mapping.md');
    const result = spawnSync('node', [summaryPath, '--mapping', mappingPath], { encoding: 'utf8' });
    expect(result.status).toBe(0);
    const summary = JSON.parse(result.stdout) as {
      plan: MetaMappingRecord[];
      plan_violations: string[];
    };
    expect(summary.plan.map(record => record.route).sort()).toEqual(routes.slice().sort());
    for (const record of summary.plan) {
      expect(record.title.length).toBeGreaterThan(0);
      expect(record.description.length).toBeGreaterThan(0);
      expect(record.primary_keyword.length).toBeGreaterThan(0);
    }
    expect(summary.plan_violations.filter(code => code.includes('MISSING'))).toEqual([]);
    expect(summary.plan_violations.filter(code => code.includes('DUPLICATE'))).toEqual([]);
  }
});

const HAND_PAGES: FixturePage[] = [
  { route: '/', title: 'Plumber in Harrison - Spine Plumbing Co', description: 'Home description', h1: '<h1>Your Harrison Plumber</h1>' },
  { route: '/services/drain-cleaning/', title: 'Drain Cleaning Services - Harrison', description: 'Drain description', h1: '<h1>Drain Cleaning</h1>' },
  { route: '/contact/', title: 'Contact Your Plumber in Harrison', description: 'Contact description', h1: '<h1>Contact Us</h1>' },
  { route: '/thank-you/', title: 'Thank You - Spine Plumbing Co', description: 'Thank you description', h1: '<h1>Thank You</h1>' }
];

test('meta-mapping parser keeps escaped pipes as literal pipes in summary cells (synthetic)', () => {
  const markdown = metaMapping(HAND_PAGES.map(page =>
    page.route === '/services/drain-cleaning/' ? { ...page, title: 'Drain Cleaning \\| Repair Services - Harrison' } : page));
  const mapping = parseMetaMapping(markdown);
  expect(mapping.size).toBe(4);
  const drain = mapping.get('/services/drain-cleaning');
  expect(drain?.title).toBe('Drain Cleaning | Repair Services - Harrison');
  expect(drain?.primary_keyword).toBe('drain cleaning | repair services - harrison keyword');
});

test('meta-mapping parser ignores detail blocks for routes the summary table lacks (synthetic)', () => {
  const markdown = metaMapping(HAND_PAGES) + `\n### Orphan Page\n\n| Field | Value | Notes |\n|-------|-------|-------|\n| **URL** | /orphan/ | - |\n| **Target Keyword** | orphan keyword | - |\n| **Title Tag** | Orphan Title | - |\n| **Meta Description** | Orphan description | - |\n`;
  const mapping = parseMetaMapping(markdown);
  expect(mapping.size).toBe(4);
  expect(mapping.has('/orphan')).toBe(false);
});

test('meta-mapping parser matches backticked and plain routes to the same row (synthetic)', () => {
  const markdown = metaMapping(HAND_PAGES).replace(
    '| /contact/ | Contact Your Plumber',
    '| `/contact/` | Contact Your Plumber'
  );
  const mapping = parseMetaMapping(markdown);
  expect(mapping.size).toBe(4);
  const contact = mapping.get('/contact');
  expect(contact?.primary_keyword).toBe('contact your plumber in harrison keyword');
});

test('meta-mapping parser drops a page whose summary row is removed (synthetic)', () => {
  const markdown = metaMapping(HAND_PAGES).replace(
    '| /contact/ | Contact Your Plumber in Harrison | Contact description | Contact Us |\n',
    ''
  );
  const mapping = parseMetaMapping(markdown);
  expect(mapping.size).toBe(3);
  expect(mapping.has('/contact')).toBe(false);
});
