import { expect, test } from 'bun:test';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import yaml from 'js-yaml';
import path from 'node:path';
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const FIX = path.join(HERE, 'fixture');
const LAND = path.join(HERE, 'landing');
const BLOCK_MAP_PATH = path.join(HERE, '..', '..', 'dev-build-astro', 'kit', 'emdash', 'block-map.json');
const REDIRECT_SCHEMA_PATH = path.join(HERE, '..', '..', 'dev-build-redirects', 'schemas', 'approved-redirect-map.schema.json');

function walkJsonFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, {withFileTypes: true})) {
      const full: string = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && (entry.name.endsWith('.json') || entry.name.endsWith('.jsonc'))) {
        out.push(full);
      }
    }
  };
  walk(root);
  return out.sort();
}

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, out);
    }
  } else if (value !== null && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectStrings(v, out);
    }
  }
}

function collectBooleans(value: unknown, out: boolean[]): void {
  if (typeof value === 'boolean') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) {
      collectBooleans(item, out);
    }
  } else if (value !== null && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectBooleans(v, out);
    }
  }
}

test('all fixture JSON parses', () => {
  const files: string[] = [...walkJsonFiles(FIX), ...walkJsonFiles(LAND)];
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    const raw: string = readFileSync(file, 'utf8');
    JSON.parse(raw);
  }
});

test('C1 fixture is a coherent static project', () => {
  const required: string[] = [
    'package.json', 'astro.config.mjs', 'site-url.cjs', 'page-map-writer.cjs',
    'src/data/pages/home.json', 'src/data/pages/about.json',
    'src/data/locations/north-town.json', 'src/data/locations/south-ville.json',
    'src/data/products/widget-a.json', 'src/data/categories/widgets.json',
    'src/data/shared/site-chrome.json', 'src/data/shared/navigation.json',
    'src/pages/index.astro', 'src/pages/about.astro',
    'src/pages/locations/[slug].astro', 'src/pages/products/[slug].astro', 'src/pages/categories/[slug].astro',
    'src/components/Header.astro', 'src/components/MobileNav.astro', 'src/components/Footer.astro',
    'src/layouts/BaseLayout.astro',
    'public/images/brand/logo.svg', 'public/images/brand/favicon.svg',
    'public/images/gallery-1.jpg', 'public/images/hero-home.jpg',
    'dist/.page-map.json', '.gitignore', 'wrangler.jsonc',
    '.page-bindings.json', '.page-map.json'
  ];
  for (const rel of required) {
    expect(existsSync(path.join(FIX, rel))).toBe(true);
  }
  expect(existsSync(path.join(FIX, 'src', 'emdash'))).toBe(false);
  const astroConfig: string = readFileSync(path.join(FIX, 'astro.config.mjs'), 'utf8');
  expect(astroConfig.includes('writePageMap')).toBe(true);
  expect(astroConfig.includes('static')).toBe(true);
  const layout: string = readFileSync(path.join(FIX, 'src', 'layouts', 'BaseLayout.astro'), 'utf8');
  expect(layout.includes('<html lang="hr"')).toBe(true);
  expect(layout.includes('siteTitle')).toBe(true);
  // Approved deny-first GTM build: consent defaults denied, CMP grant path,
  // standard gtm.start loader, and the local stub the script gate needs.
  expect(layout.includes("'analytics_storage': 'denied'")).toBe(true);
  expect(layout.includes("'analytics_storage': 'granted'")).toBe(false);
  expect(layout.includes("gtag('consent', 'update'")).toBe(true);
  expect(layout.includes('gtm.start')).toBe(true);
  const nav = JSON.parse(readFileSync(path.join(FIX, 'src', 'data', 'shared', 'navigation.json'), 'utf8')) as {desktop?: {items?: unknown[]}};
  expect(Array.isArray(nav.desktop?.items)).toBe(true);
  const chrome = JSON.parse(readFileSync(path.join(FIX, 'src', 'data', 'shared', 'site-chrome.json'), 'utf8')) as Record<string, unknown>;
  expect(Object.keys(chrome).sort()).toEqual(['contact', 'footer', 'header', 'logo']);
  const header: string = readFileSync(path.join(FIX, 'src', 'components', 'Header.astro'), 'utf8');
  expect(header.includes('shared/navigation.json')).toBe(true);
  const footer: string = readFileSync(path.join(FIX, 'src', 'components', 'Footer.astro'), 'utf8');
  expect(footer.includes('shared/site-chrome.json')).toBe(true);
  const pkg = JSON.parse(readFileSync(path.join(FIX, 'package.json'), 'utf8')) as {dependencies?: Record<string, string>};
  expect(pkg.dependencies?.['astro']).toBe('7.3.3');
  expect('emdash' in (pkg.dependencies ?? {})).toBe(false);
  const wrangler = JSON.parse(readFileSync(path.join(FIX, 'wrangler.jsonc'), 'utf8')) as {assets?: {directory?: string}};
  expect(wrangler.assets?.directory).toBe('./dist');
});

test('C2 src/data includes check-5 field shapes', () => {
  const dataFiles: string[] = [
    'src/data/pages/home.json', 'src/data/pages/about.json',
    'src/data/locations/north-town.json', 'src/data/locations/south-ville.json'
  ].map((rel) => path.join(FIX, rel));
  const docs: unknown[] = dataFiles.map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const strings: string[] = [];
  const bools: boolean[] = [];
  for (const doc of docs) {
    collectStrings(doc, strings);
    collectBooleans(doc, bools);
  }
  expect(bools.includes(true)).toBe(true);
  expect(bools.includes(false)).toBe(true);
  const home = docs[0] as Record<string, unknown>;
  const about = docs[1] as Record<string, unknown>;
  expect(typeof home['publish_date']).toBe('string');
  expect('publish_date' in about).toBe(false);
  expect(strings.some((s) => /[\u010D\u0107\u017E\u0161\u0111]/i.test(s))).toBe(true);
  expect(strings.some((s) => s.includes('\n\n'))).toBe(true);
  expect(strings.some((s) => s.includes('|') && s.includes('---'))).toBe(true);
  expect(strings.some((s) => s.includes('\n  -'))).toBe(true);
  expect(strings.some((s) => s.includes(']('))).toBe(true);
});

test('C3 inputs are present and shaped', () => {
  const deployRaw: string = readFileSync(path.join(FIX, 'inputs', 'deploy.yaml'), 'utf8');
  const deploy = yaml.load(deployRaw) as {account_label?: string};
  expect(typeof deploy.account_label).toBe('string');
  const registry = JSON.parse(readFileSync(path.join(FIX, 'inputs', 'deploy-registry.json'), 'utf8')) as {_schema_version?: string; accounts?: Array<{label?: string; emdash?: {footer_label_env?: string; email_sender_domain_env?: string}}>};
  expect(registry._schema_version).toBe('1.0.0');
  const entry = registry.accounts?.[0];
  expect(typeof entry?.emdash?.footer_label_env).toBe('string');
  expect(typeof entry?.emdash?.email_sender_domain_env).toBe('string');
  expect(entry?.emdash?.footer_label_env?.startsWith('TEST_')).toBe(true);
  expect(entry?.emdash?.email_sender_domain_env?.startsWith('TEST_')).toBe(true);
  expect(entry?.label).toBe(deploy.account_label);
  const analyticsRaw: string = readFileSync(path.join(FIX, 'inputs', 'analytics-config.yaml'), 'utf8');
  const analytics = yaml.load(analyticsRaw) as {security?: {csp_contributions?: Array<{directive?: string; source?: string}>}; privacy?: {consent?: {mode?: string; default?: string; regions?: string[]}}};
  expect(Array.isArray(analytics.security?.csp_contributions)).toBe(true);
  expect((analytics.security?.csp_contributions ?? []).every((c) => typeof c.directive === 'string' && typeof c.source === 'string')).toBe(true);
  expect(analytics.privacy?.consent?.mode).toBe('external_cmp');
  expect(analytics.privacy?.consent?.default).toBe('denied');
  expect(analytics.privacy?.consent?.regions).toEqual(['eu']);
  const blockMap = JSON.parse(readFileSync(BLOCK_MAP_PATH, 'utf8')) as Array<{role?: string}>;
  const roles = new Set(blockMap.map((r) => r.role));
  const compFiles: string[] = [
    path.join(FIX, 'inputs', 'composition-maps', 'custom', 'homepage.json'),
    path.join(FIX, 'inputs', 'composition-maps', 'custom', 'about.json'),
    path.join(FIX, 'inputs', 'composition-maps', 'templates', 'locations.json')
  ];
  const compRe = /^comp-[a-z0-9]+(-[a-z0-9]+)*$/;
  for (const file of compFiles) {
    const comp = JSON.parse(readFileSync(file, 'utf8')) as {sections?: Array<{component?: string; shape?: string; content_atoms?: Array<{role?: string}>}>; contentArea?: {sections?: Array<{component?: string; shape?: string; content_atoms?: Array<{role?: string}>}>}};
    const sections = comp.sections ?? comp.contentArea?.sections ?? [];
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      expect(compRe.test(section.component ?? '')).toBe(true);
      const sectionRoles: string[] = [];
      if (typeof section.shape === 'string') {
        sectionRoles.push(section.shape);
      }
      for (const atom of section.content_atoms ?? []) {
        if (typeof atom.role === 'string') {
          sectionRoles.push(atom.role);
        }
      }
      expect(sectionRoles.length).toBeGreaterThan(0);
      for (const role of sectionRoles) {
        expect(roles.has(role)).toBe(true);
      }
    }
  }
  const schema = JSON.parse(readFileSync(REDIRECT_SCHEMA_PATH, 'utf8'));
  const redirectMap = JSON.parse(readFileSync(path.join(FIX, 'inputs', 'approved-redirect-map.json'), 'utf8'));
  const ajv = new Ajv({strict: false});
  addFormats(ajv);
  const validate = ajv.compile(schema);
  expect(validate(redirectMap)).toBe(true);
  const entries = (redirectMap as {entries?: Array<{source?: string; disposition?: string; target?: string}>}).entries ?? [];
  expect(entries.some((e) => e.disposition === 'redirect' && (e.target ?? '').startsWith('/'))).toBe(true);
  expect(entries.some((e) => e.disposition === 'merged')).toBe(true);
  expect(entries.some((e) => /\.\w{1,10}$/.test(e.source ?? ''))).toBe(true);
  expect(entries.some((e) => (e.target ?? '').startsWith('https://'))).toBe(true);
  expect(entries.some((e) => e.disposition === 'live-route')).toBe(true);
  expect(entries.some((e) => e.disposition === 'excluded')).toBe(true);
});

test('C4 landing fixture has spring-sale offer', () => {
  expect(existsSync(path.join(LAND, 'src', 'offers', 'spring-sale', 'variants.ts'))).toBe(true);
  expect(existsSync(path.join(LAND, 'src', 'offers', 'spring-sale', 'data', 'pages', 'spring-sale.json'))).toBe(true);
  expect(existsSync(path.join(LAND, 'public', 'offers', 'spring-sale', 'hero.jpg'))).toBe(true);
  expect(existsSync(path.join(LAND, 'src', 'pages', 'spring-sale.astro'))).toBe(true);
  expect(existsSync(path.join(LAND, 'src', 'pages', 'spring-sale', 'v', '[variant].astro'))).toBe(true);
  const comp = JSON.parse(readFileSync(path.join(LAND, 'composition-maps', 'custom', 'spring-sale.json'), 'utf8')) as {sections?: Array<{shape?: string}>};
  expect((comp.sections ?? []).some((s) => s.shape === 'body-prose')).toBe(true);
});

test('C6 page-map routes match src/pages', () => {
  const pageMap = JSON.parse(readFileSync(path.join(FIX, 'dist', '.page-map.json'), 'utf8')) as Array<{route?: string; data_file?: string | null; template?: string | null; sources?: string[]}>;
  const routes: string[] = pageMap.map((e) => e.route ?? '').sort();
  expect(routes).toEqual(['/', '/404', '/about', '/categories/widgets', '/locations/north-town', '/locations/south-ville', '/products/widget-a']);
  for (const entry of pageMap) {
    expect(typeof entry.route).toBe('string');
    if (entry.data_file === null) continue;
    expect(typeof entry.data_file).toBe('string');
    expect(existsSync(path.join(FIX, entry.data_file as string))).toBe(true);
  }
  const rootMap = JSON.parse(readFileSync(path.join(FIX, '.page-map.json'), 'utf8'));
  expect(rootMap).toEqual(JSON.parse(readFileSync(path.join(FIX, 'dist', '.page-map.json'), 'utf8')));
});

test('U10 fixture comp-* components are static-shaped and used by pages', () => {
  const comps: string[] = [
    'comp-hero.astro', 'comp-hero-location.astro', 'comp-section-intro.astro',
    'comp-section-body.astro', 'comp-section-gallery.astro', 'comp-section-faq.astro',
    'comp-contact-form.astro', 'comp-section-cta.astro'
  ];
  for (const file of comps) {
    const abs: string = path.join(FIX, 'src', 'components', file);
    expect(existsSync(abs)).toBe(true);
    const source: string = readFileSync(abs, 'utf8');
    expect(source.toLowerCase().includes('emdash')).toBe(false);
    expect(source.includes('/data/')).toBe(false);
    expect(source.includes('src/data')).toBe(false);
    expect(source.includes('Astro.props')).toBe(true);
  }
  const index: string = readFileSync(path.join(FIX, 'src', 'pages', 'index.astro'), 'utf8');
  for (const comp of ['comp-hero', 'comp-section-intro', 'comp-section-body', 'comp-section-gallery', 'comp-section-faq', 'comp-contact-form']) {
    expect(index.includes(comp)).toBe(true);
  }
  expect(index.includes('../data/pages/home.json')).toBe(true);
  const about: string = readFileSync(path.join(FIX, 'src', 'pages', 'about.astro'), 'utf8');
  for (const comp of ['comp-hero', 'comp-section-body', 'comp-section-cta']) {
    expect(about.includes(comp)).toBe(true);
  }
  expect(about.includes('../data/pages/about.json')).toBe(true);
  const loc: string = readFileSync(path.join(FIX, 'src', 'pages', 'locations', '[slug].astro'), 'utf8');
  for (const comp of ['comp-hero-location', 'comp-section-body', 'comp-section-faq']) {
    expect(loc.includes(comp)).toBe(true);
  }
  expect(loc.includes('../../data/locations/')).toBe(true);
});

test('U10 landing comp-* components used by offer routes', () => {
  for (const file of ['comp-hero.astro', 'comp-section-body.astro']) {
    const abs: string = path.join(LAND, 'src', 'components', file);
    expect(existsSync(abs)).toBe(true);
    const source: string = readFileSync(abs, 'utf8');
    expect(source.toLowerCase().includes('emdash')).toBe(false);
    expect(source.includes('/data/')).toBe(false);
    expect(source.includes('src/data')).toBe(false);
  }
  const offer: string = readFileSync(path.join(LAND, 'src', 'pages', 'spring-sale.astro'), 'utf8');
  expect(offer.includes('comp-hero')).toBe(true);
  expect(offer.includes('comp-section-body')).toBe(true);
  const variant: string = readFileSync(path.join(LAND, 'src', 'pages', 'spring-sale', 'v', '[variant].astro'), 'utf8');
  expect(variant.includes('comp-hero')).toBe(true);
  expect(variant.includes('comp-section-body')).toBe(true);
});

test('U10 dist is a real build from components', () => {
  const config: string = readFileSync(path.join(FIX, 'astro.config.mjs'), 'utf8');
  expect(config.includes("format: 'file'")).toBe(true);
  expect(config.includes("trailingSlash: 'never'")).toBe(true);
  const index: string = readFileSync(path.join(FIX, 'dist', 'index.html'), 'utf8');
  expect(index.includes('Frozen home output')).toBe(false);
  // dist matches the layout's approved deny-first markup
  expect(index.includes("'analytics_storage': 'denied'")).toBe(true);
  expect(index.includes("'analytics_storage': 'granted'")).toBe(false);
  expect(index.includes('consent_update')).toBe(true);
  for (const heading of ['Home hero heading', 'Intro heading', 'Story heading', 'Project one', 'FAQ heading', 'Contact us', 'CTA headline']) {
    expect(index.includes(heading)).toBe(true);
  }
  const about: string = readFileSync(path.join(FIX, 'dist', 'about.html'), 'utf8');
  expect(about.includes('About hero heading')).toBe(true);
  expect(existsSync(path.join(FIX, 'dist', '.page-map.json'))).toBe(true);
  expect(existsSync(path.join(FIX, 'dist', '.build-origin.json'))).toBe(true);
});
