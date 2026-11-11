import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import {
  ChromeCopyHalt,
  MAX_LABEL_LENGTH,
  chromeStrings,
  normalizeChromeString,
  parseChromeJson,
  sectionRoots,
} from './chrome-copy';

const SCHEMA_PATH = join(
  process.cwd(),
  '.claude',
  'skills',
  'write-satellite-content',
  'data',
  'chrome.schema.json',
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateChrome = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, 'utf8')) as object);

const PARTNER_PAGES = [
  { url_path: '/', page_kind: 'home', parent_url_path: null },
  { url_path: '/about/', page_kind: 'about', parent_url_path: '/' },
  { url_path: '/contact/', page_kind: 'contact', parent_url_path: '/' },
  { url_path: '/hvac-repair/', page_kind: 'service', parent_url_path: '/' },
  { url_path: '/ac-install/', page_kind: 'service', parent_url_path: '/' },
  { url_path: '/ac-install-phoenix/', page_kind: 'service_city', parent_url_path: '/hvac-repair/' },
  { url_path: '/summer-tips/', page_kind: 'blog_post', parent_url_path: '/' },
  { url_path: '/hidden-service/', page_kind: 'service', parent_url_path: '/', noindex: true },
  { url_path: '/orphan-service/', page_kind: 'service', parent_url_path: '/hvac-repair/' },
];

const ROOTS = ['/hvac-repair/', '/ac-install/', '/about/'];

const VALID_CHROME = {
  _schema_version: '1.0.0',
  site_id: 'site-7',
  nav_labels: {
    '/hvac-repair/': 'HVAC Repair',
    '/ac-install/': 'AC Installation',
    '/about/': 'About',
  },
  menu_label: 'Menu',
  not_found: {
    heading: 'Page not found',
    body: 'That page does not exist.',
    return_link: 'Return to the front page',
  },
  footer_line: 'Independent reviews site.',
} as const;

const expectChromeHalt = (fn: () => unknown, field: string, route: string): ChromeCopyHalt => {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ChromeCopyHalt);
    const halt = error as ChromeCopyHalt;
    expect(halt.siteId).toBe('site-7');
    expect(halt.route).toBe(route);
    expect(halt.field).toBe(field);
    expect(halt.message).toContain('site-7');
    expect(halt.message).toContain(route);
    expect(halt.message).toContain(field);
    return halt;
  }
  throw new Error('expected ChromeCopyHalt');
};

test('sectionRoots returns section pages in sitemap order with about last', () => {
  expect(sectionRoots(PARTNER_PAGES, 'partner_business')).toEqual([
    { route: '/hvac-repair/', kind: 'service' },
    { route: '/ac-install/', kind: 'service' },
    { route: '/about/', kind: 'about' },
  ]);
});

test('sectionRoots uses the per-site-type section kinds', () => {
  const localPages = [
    { url_path: '/about/', page_kind: 'about', parent_url_path: '/' },
    { url_path: '/phoenix-hvac/', page_kind: 'geo_cluster', parent_url_path: '/' },
    { url_path: '/hvac-cost/', page_kind: 'topic_cluster', parent_url_path: '/' },
    { url_path: '/hvac-cost/q1/', page_kind: 'question_detail', parent_url_path: '/hvac-cost/' },
  ];
  expect(sectionRoots(localPages, 'local_qa')).toEqual([
    { route: '/phoenix-hvac/', kind: 'geo_cluster' },
    { route: '/hvac-cost/', kind: 'topic_cluster' },
    { route: '/about/', kind: 'about' },
  ]);
  expect(sectionRoots(PARTNER_PAGES, 'info_or_blog')).toEqual([{ route: '/about/', kind: 'about' }]);
  const noindexAbout = [{ url_path: '/about/', page_kind: 'about', parent_url_path: '/', noindex: true }];
  expect(sectionRoots(noindexAbout, 'partner_business')).toEqual([]);
});

test('normalizeChromeString folds case, strips punctuation, collapses spacing', () => {
  expect(normalizeChromeString('  Return   to the FRONT page! ')).toBe('return to the front page');
  expect(normalizeChromeString('Return to the front page')).toBe('return to the front page');
  expect(normalizeChromeString('Menu')).toBe('menu');
});

test('parseChromeJson accepts a valid file with and without strapline', () => {
  expect(parseChromeJson(VALID_CHROME, 'site-7', ROOTS)).toEqual(VALID_CHROME);
  const withStrapline = { ...VALID_CHROME, strapline: 'Honest HVAC comparisons.' };
  expect(parseChromeJson(withStrapline, 'site-7', ROOTS)).toEqual(withStrapline);
});

test('parseChromeJson halts on wrong shape', () => {
  expectChromeHalt(() => parseChromeJson('not an object', 'site-7', ROOTS), 'root', '-');
  expectChromeHalt(() => parseChromeJson({ ...VALID_CHROME, _schema_version: '9.9.9' }, 'site-7', ROOTS), '_schema_version', '-');
  expectChromeHalt(() => parseChromeJson({ ...VALID_CHROME, nav_labels: ['x'] }, 'site-7', ROOTS), 'nav_labels', '-');
});

test('parseChromeJson halts on blank required fields', () => {
  expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, footer_line: '   ' }, 'site-7', ROOTS),
    'footer_line',
    '-',
  );
  expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, not_found: { ...VALID_CHROME.not_found, heading: '' } }, 'site-7', ROOTS),
    'heading',
    '-',
  );
});

test('parseChromeJson accepts a four-word label inside the length cap', () => {
  // The label rule is a character limit only: a label of four or more words
  // passes while it fits (chrome-label-owner leaf; the word rule was deleted).
  const fourWords = 'x'.repeat(MAX_LABEL_LENGTH - 4).replace(/^(.{5})(.{5})(.{5})/, '$1 $2 $3 ');
  expect(fourWords.trim().length, 'four-word fixture inside cap').toBeLessThanOrEqual(MAX_LABEL_LENGTH);
  expect(fourWords.trim().split(/\s+/).length, 'four-word fixture').toBe(4);
  expect(parseChromeJson({ ...VALID_CHROME, menu_label: fourWords }, 'site-7', ROOTS).menu_label).toBe(fourWords);
  expect(
    parseChromeJson(
      { ...VALID_CHROME, nav_labels: { ...VALID_CHROME.nav_labels, '/hvac-repair/': fourWords } },
      'site-7',
      ROOTS,
    ).nav_labels['/hvac-repair/'],
  ).toBe(fourWords);
});

test('parseChromeJson accepts a label at exactly the length cap and halts one char over', () => {
  const atCap = 'x'.repeat(MAX_LABEL_LENGTH);
  expect(parseChromeJson({ ...VALID_CHROME, menu_label: atCap }, 'site-7', ROOTS).menu_label).toBe(atCap);
  const halt = expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, menu_label: 'x'.repeat(MAX_LABEL_LENGTH + 1) }, 'site-7', ROOTS),
    'menu_label',
    '-',
  );
  expect(halt.code).toBe('CHROME_COPY_INVALID');
});

test('parseChromeJson halts on a blank label', () => {
  const halt = expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, menu_label: '   ' }, 'site-7', ROOTS),
    'menu_label',
    '-',
  );
  expect(halt.code).toBe('CHROME_COPY_INVALID');
});

test('parseChromeJson halts on labels over the length cap', () => {
  const longLabel = 'x'.repeat(MAX_LABEL_LENGTH + 1);
  expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, menu_label: longLabel }, 'site-7', ROOTS),
    'menu_label',
    '-',
  );
  expectChromeHalt(
    () => parseChromeJson(
      { ...VALID_CHROME, nav_labels: { ...VALID_CHROME.nav_labels, '/hvac-repair/': longLabel } },
      'site-7',
      ROOTS,
    ),
    'nav_labels:/hvac-repair/',
    '/hvac-repair/',
  );
});

test('parseChromeJson halts on blank strapline when present', () => {
  expectChromeHalt(
    () => parseChromeJson({ ...VALID_CHROME, strapline: '  ' }, 'site-7', ROOTS),
    'strapline',
    '-',
  );
});

test('parseChromeJson halts on missing label for a passed root', () => {
  const missing = { ...VALID_CHROME, nav_labels: { '/hvac-repair/': 'HVAC Repair', '/ac-install/': 'AC Installation' } };
  expectChromeHalt(() => parseChromeJson(missing, 'site-7', ROOTS), 'nav_labels:/about/', '/about/');
});

test('parseChromeJson halts on label for a non-root route', () => {
  const extra = { ...VALID_CHROME, nav_labels: { ...VALID_CHROME.nav_labels, '/contact/': 'Contact' } };
  expectChromeHalt(() => parseChromeJson(extra, 'site-7', ROOTS), 'nav_labels:/contact/', '/contact/');
});

test('chromeStrings lists every copy field with its path', () => {
  expect(chromeStrings(parseChromeJson(VALID_CHROME, 'site-7', ROOTS))).toEqual([
    { field: 'nav_labels:/hvac-repair/', value: 'HVAC Repair' },
    { field: 'nav_labels:/ac-install/', value: 'AC Installation' },
    { field: 'nav_labels:/about/', value: 'About' },
    { field: 'menu_label', value: 'Menu' },
    { field: 'not_found.heading', value: 'Page not found' },
    { field: 'not_found.body', value: 'That page does not exist.' },
    { field: 'not_found.return_link', value: 'Return to the front page' },
    { field: 'footer_line', value: 'Independent reviews site.' },
  ]);
  const withStrapline = { ...VALID_CHROME, strapline: 'Honest HVAC comparisons.' };
  const strings = chromeStrings(parseChromeJson(withStrapline, 'site-7', ROOTS));
  expect(strings[strings.length - 1]).toEqual({ field: 'strapline', value: 'Honest HVAC comparisons.' });
});

test('chrome schema accepts the valid fixture', () => {
  expect(validateChrome(VALID_CHROME), JSON.stringify(validateChrome.errors)).toBe(true);
  const withStrapline = { ...VALID_CHROME, strapline: 'Honest HVAC comparisons.' };
  expect(validateChrome(withStrapline), JSON.stringify(validateChrome.errors)).toBe(true);
});

test('chrome schema rejects a blank footer_line', () => {
  expect(validateChrome({ ...VALID_CHROME, footer_line: '' })).toBe(false);
  expect(validateChrome({ ...VALID_CHROME, footer_line: '   ' })).toBe(false);
});
