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

function metaMapping(rows: FixturePage[]): string {
  const tableRows = rows.map(row => `| ${row.route} | ${row.title} | ${row.description} |`).join('\n');
  const detailRows = rows.map(row => `### ${row.route}

| Field | Value | Notes |
|-------|-------|-------|
| **URL** | ${row.route} | - |
| **Target Keyword** | ${row.title.toLowerCase()} keyword | - |
| **Title Tag** | ${row.title} | ${row.title.length} |
| **Meta Description** | ${row.description} | ${row.description.length} |
`).join('\n');
  return `# SEO Meta Mapping

## Quick Reference Table

| Page URL | Title Tag | Meta Description |
|----------|-----------|------------------|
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
