/**
 * thin-build test (thin-states-declared criterion 1)
 *
 * One heavy scratch workspace: a service template family of four members
 * driven through scripts/build-entry.ts, with a component library whose
 * comp-section-note, comp-faq and comp-features declare thin_form
 * "comp-section-note" and comp-trust declares thin_form "comp-trust"
 * (its own form). The fixture components are written the way
 * kit/pattern-thin-note.md instructs, so the built dist is the proof:
 *
 * - full-faq: 3 faq items and 3 feature items render the full components;
 *   no thin root anywhere on the page
 * - single-faq: exactly one question collapses the section into the note
 *   form (data-section="note" on the component's literal root,
 *   data-state="single", data-thin-form="note")
 * - empty-faq: heading-only faq/features/trust sources render the thin form
 *   with data-state="empty"; comp-trust keeps its own-form root
 *   (data-section="trust", no data-thin-form)
 * - prose-faq: one features item plus two paragraphs of scalar prose
 *   content assembles more than one paragraph group, so the copy falls
 *   back to prose inside the note root — data-state present,
 *   data-thin-form absent (a faq thin copy can never reach two groups:
 *   question, answer and outro merge into one under the kit's
 *   heading-attached paragraphGroups)
 *
 * Chromium assertions (browser-owner discipline): adjacent note-form roots
 * of empty-faq collapse onto one surface — the second note's padding-top is
 * zero and every note root computes the canvas background over the inline
 * panel surface the components carry — while comp-trust's own-form thin
 * keeps its padding and its own surface.
 *
 * RED before implementation: derivation halts SECTION_FIELD_EMPTY on the
 * blank collection props, so the build never runs; after implementation
 * the blank props are valid through the declared thin forms.
 */

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import http from 'node:http';
import * as yaml from 'js-yaml';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const BUILD_ENTRY: string = path.join(repoRoot, '.claude', 'skills', 'dev-build-astro', 'scripts', 'build-entry.ts');

const tmpDirs: string[] = [];
afterAll(() => {
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

const writeFile = (root: string, rel: string, content: string): void => {
  const abs: string = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeJson = (root: string, rel: string, data: unknown): void => {
  writeFile(root, rel, JSON.stringify(data, null, 2) + '\n');
};

// ---------------------------------------------------------------------------
// Fixture writer members
// ---------------------------------------------------------------------------

const memberFrontmatter = (slug: string): string => [
  '---',
  'page_type: service',
  `slug: ${slug}`,
  `route: /services/${slug}/`,
  '---',
  '',
  `# ${slug}`,
  '',
].join('\n');

const FAQ_HEAD = '<!-- section: faq -->\n\n## Common questions\n\n';
const FAQ_TAIL = '\n<!-- /section -->\n';

const MEMBERS: Record<string, string> = {
  'full-faq': memberFrontmatter('full-faq')
    + FAQ_HEAD
    + '### Are you licensed?\n\nYes, licensed and insured in Pennsylvania.\n\n'
    + '### Do you guarantee the work?\n\nEvery treatment carries a thirty day guarantee.\n\n'
    + '### How fast can you come?\n\nSame week, often the same day.\n'
    + FAQ_TAIL
    + '\n<!-- section: features -->\n\n## What is included\n\n'
    + '- Inspection: full interior and exterior sweep\n'
    + '- Treatment: targeted application\n'
    + '- Follow-up: a scheduled return visit\n\n'
    + '<!-- /section -->\n',
  'single-faq': memberFrontmatter('single-faq')
    + FAQ_HEAD
    + '### Are you licensed?\n\nYes, licensed and insured in Pennsylvania.\n'
    + FAQ_TAIL,
  'empty-faq': memberFrontmatter('empty-faq')
    + FAQ_HEAD
    + FAQ_TAIL
    + '\n<!-- section: features -->\n\n## What is included\n\n'
    + 'Every visit starts with a careful inspection of the property.\n\n'
    + '<!-- /section -->\n'
    + '\n<!-- section: trust -->\n\n## Why homeowners call us\n\n'
    + 'We answer on the first ring and arrive when we say we will.\n\n'
    + '<!-- /section -->\n',
  'prose-faq': memberFrontmatter('prose-faq')
    + FAQ_HEAD
    + FAQ_TAIL
    + '\n<!-- section: features -->\n\n## What is included\n\n'
    + '- Inspection: full interior and exterior sweep\n\n'
    + 'Every visit ends with a written report.\n\n'
    + 'Prevention advice for the season ahead comes with it.\n\n'
    + '<!-- /section -->\n',
};

// ---------------------------------------------------------------------------
// Fixture components — authored the way kit/pattern-thin-note.md instructs
// ---------------------------------------------------------------------------

const SECTION_CONTENT_UTIL = `
export type Block = { heading?: string; content?: string };
/** Paragraph groups of a markdown copy, copied from kit/section-content.ts:
 * lists, tables and quotes stay with the paragraph before them; a heading
 * starts a group and keeps the paragraphs under it, and the first heading
 * also joins a single plain intro line before it. */
const continuationLine = /^(\\s*[-*+>|]|\\s*\\d+\\.)/;
const headingStart = /^\\s*#+\\s/;
const isPlainProse = (unit: string): boolean => !continuationLine.test(unit) && !headingStart.test(unit);
export const paragraphGroups = (markdown: string): string[] =>
  markdown.split(/\\n\\n+/).filter((unit) => unit.trim() !== '')
    .reduce<string[]>((groups, unit) =>
      groups.length > 0 && (
        continuationLine.test(unit)
        || (/^\\s*#+\\s/m.test(groups[groups.length - 1]) && !headingStart.test(unit))
        || (groups.length === 1 && headingStart.test(unit) && isPlainProse(groups[0]))
      )
        ? [...groups.slice(0, -1), groups[groups.length - 1] + '\\n\\n' + unit]
        : [...groups, unit],
    []);
/** Inline surface for a composition background that differs from the
 * library default bg class. */
export const surfaceStyle = (background: string | undefined): string | undefined =>
  background !== undefined && background !== ''
    ? 'background-color: var(--surface-' + background + ')'
    : undefined;
`;

const MARKDOWN_UTIL = `
/** Fixture-scale markdown: ### headings and paragraphs only. */
export const md = (markdown: string): string =>
  markdown.split(/\\n\\s*\\n/).map((part) => part.trim()).filter((part) => part !== '')
    .map((part) => part.startsWith('### ')
      ? '<h3>' + part.slice(4).trim() + '</h3>'
      : '<p>' + part.replace(/\\n/g, ' ') + '</p>')
    .join('');
`;

// The note pattern: one literal data-section root carrying data-state, the
// surface-unification utilities, and the paragraph-groups prose fallback.
const SECTION_NOTE = `---
import { paragraphGroups, surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';

interface Props {
  sectionId: string;
  heading: string;
  copy: string;
  state: 'empty' | 'single';
  background?: string;
}

const { sectionId, heading, copy, state, background } = Astro.props;
const prose: boolean = paragraphGroups(copy).length > 1;
---

{prose ? (
  <section data-section="note" data-state={state} id={sectionId} class="bg-surface-canvas py-10 lg:py-14 [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:bg-surface-canvas!" style={surfaceStyle(background)}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      <div class="thin-copy" set:html={md(copy)} />
    </div>
  </section>
) : (
  <section data-section="note" data-state={state} data-thin-form="note" id={sectionId} class="bg-surface-canvas py-10 lg:py-14 [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:bg-surface-canvas!" style={surfaceStyle(background)}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      <div class="rounded-2xl border thin-note-card" set:html={md(copy)} />
    </div>
  </section>
)}
`;

const COMP_FAQ = `---
import SectionNote from './SectionNote.astro';
import { surfaceStyle } from '../utils/section-content';

interface Question { question: string; answer: string }
interface Props {
  sectionId: string;
  heading: string;
  items?: Question[];
  outro?: string;
}

const { sectionId, heading, items, outro } = Astro.props;
const questions: Question[] = items ?? [];
const count: number = questions.length;
const copy: string = [
  ...questions.map((entry) => '### ' + entry.question + '\\n\\n' + entry.answer),
  outro ?? '',
].filter((part) => part.trim() !== '').join('\\n\\n');
---

{count <= 1 ? (
  <SectionNote sectionId={sectionId} heading={heading} copy={copy} state={count === 0 ? 'empty' : 'single'} background="panel" />
) : (
  <section data-section="faq" id={sectionId} class="bg-surface-canvas py-10 lg:py-14" style={surfaceStyle('panel')}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      {questions.map((entry) => (
        <details><summary>{entry.question}</summary><p>{entry.answer}</p></details>
      ))}
    </div>
  </section>
)}
`;

const COMP_FEATURES = `---
import SectionNote from './SectionNote.astro';
import { surfaceStyle } from '../utils/section-content';

interface Feature { label: string; value: string }
interface Props {
  sectionId: string;
  heading: string;
  intro?: string;
  items?: Feature[];
  content?: string;
}

const { sectionId, heading, intro, items, content } = Astro.props;
const features: Feature[] = items ?? [];
const count: number = features.length;
const copy: string = [
  intro ?? '',
  ...features.map((entry) => entry.label + ': ' + entry.value),
  content ?? '',
].filter((part) => part.trim() !== '').join('\\n\\n');
---

{count <= 1 ? (
  <SectionNote sectionId={sectionId} heading={heading} copy={copy} state={count === 0 ? 'empty' : 'single'} background="panel" />
) : (
  <section data-section="features" id={sectionId} class="bg-surface-canvas py-10 lg:py-14" style={surfaceStyle('panel')}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      {intro && <p>{intro}</p>}
      <ul>{features.map((entry) => <li><strong>{entry.label}</strong> {entry.value}</li>)}</ul>
    </div>
  </section>
)}
`;

// comp-trust declares its own component id as thin_form: the thin state
// renders inside its own surface with no note marker and no surface
// unification — adjacent notes never pull it onto theirs.
const COMP_TRUST = `---
import { surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';

interface Signal { label: string; value: string }
interface Props {
  sectionId: string;
  heading: string;
  intro?: string;
  items?: Signal[];
}

const { sectionId, heading, intro, items } = Astro.props;
const signals: Signal[] = items ?? [];
const count: number = signals.length;
const copy: string = [
  intro ?? '',
  ...signals.map((entry) => entry.label + ': ' + entry.value),
].filter((part) => part.trim() !== '').join('\\n\\n');
---

{count <= 1 ? (
  <section data-section="trust" data-state={count === 0 ? 'empty' : 'single'} id={sectionId} class="py-10 lg:py-14" style={surfaceStyle('panel')}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      <div class="trust-thin-copy" set:html={md(copy)} />
    </div>
  </section>
) : (
  <section data-section="trust" id={sectionId} class="py-10 lg:py-14" style={surfaceStyle('panel')}>
    <div class="wrap mx-auto max-w-[65ch]">
      <h2>{heading}</h2>
      <ul>{signals.map((entry) => <li><strong>{entry.label}</strong> {entry.value}</li>)}</ul>
    </div>
  </section>
)}
`;

const ROUTE = `---
import CompFaq from '../components/CompFaq.astro';
import CompFeatures from '../components/CompFeatures.astro';
import CompTrust from '../components/CompTrust.astro';
import '../styles/app.css';

export function getStaticPaths() {
  const files = import.meta.glob('../data/service/*.json', { eager: true });
  return Object.values(files).map((mod) => {
    const data = mod.default ?? mod;
    return { params: { service: data.route.replace(/^\\/+|\\/+$/g, '') }, props: { data } };
  });
}

const { data } = Astro.props;
const sections = data.sections;
---

<html>
  <body>
    <CompFaq sectionId="faq" heading={sections.faq.heading} items={sections.faq.items} outro={sections.faq.outro} />
    {sections.features && <CompFeatures sectionId="features" heading={sections.features.heading} intro={sections.features.intro} items={sections.features.items} content={sections.features.content} />}
    {sections.trust && <CompTrust sectionId="trust" heading={sections.trust.heading} intro={sections.trust.intro} items={sections.trust.items} />}
  </body>
</html>
`;

const APP_CSS = `@import "tailwindcss";

@theme {
  --color-surface-canvas: #f4f4f0;
}

:root {
  --surface-canvas: #f4f4f0;
  --surface-panel: #334455;
}
`;

// ---------------------------------------------------------------------------
// Scenario assembly
// ---------------------------------------------------------------------------

interface Scenario {
  root: string;
  writer: string;
  compositions: string;
  project: string;
  componentMap: string;
}

async function makeScenario(): Promise<Scenario> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'thin-build-'));
  tmpDirs.push(root);
  const writer: string = path.join(root, 'writer');
  const compositions: string = path.join(root, 'compositions');
  const project: string = path.join(root, 'project');

  const slugs: string[] = Object.keys(MEMBERS);
  fs.mkdirSync(writer, { recursive: true });
  fs.writeFileSync(path.join(writer, 'manifest.yaml'), yaml.dump({
    blueprint: 'thin-build-fixture',
    units: slugs.map((slug) => ({
      unit_id: slug,
      unit_type: 'service-page',
      path: `${slug}.md`,
      route: `/services/${slug}/`,
      status: 'complete',
    })),
  }));
  for (const slug of slugs) writeFile(writer, `${slug}.md`, MEMBERS[slug]);

  writeJson(compositions, 'templates/service.json', {
    $schema: 'template-composition-v1',
    templateType: 'service',
    pages: slugs,
    contentArea: {
      sections: [
        {
          order: 1,
          component: 'comp-faq',
          shape: 'faq',
          content_mapping: 'faq',
          binding: {
            consumer_id: 'faq',
            sources: ['faq'],
            component: 'comp-faq',
            props: {
              heading: { ref: 'faq' },
              items: { ref: 'faq' },
              outro: { ref: 'faq' },
            },
            shown: ['heading', 'items'],
          },
        },
        {
          order: 2,
          component: 'comp-features',
          shape: 'list-items',
          content_mapping: 'features',
          conditional: true,
          binding: {
            consumer_id: 'features',
            sources: ['features'],
            component: 'comp-features',
            props: {
              heading: { ref: 'features' },
              intro: { ref: 'features' },
              items: { ref: 'features' },
              content: { ref: 'features' },
            },
            shown: ['heading', 'items'],
          },
        },
        {
          order: 3,
          component: 'comp-trust',
          shape: 'list-items',
          content_mapping: 'trust',
          conditional: true,
          binding: {
            consumer_id: 'trust',
            sources: ['trust'],
            component: 'comp-trust',
            props: {
              heading: { ref: 'trust' },
              intro: { ref: 'trust' },
              items: { ref: 'trust' },
            },
            shown: ['heading', 'items'],
          },
        },
      ],
    },
  });

  const componentMap: string = path.join(root, 'design', 'components', '_component-map.json');
  writeJson(root, 'design/components/_component-map.json', {
    $schema: 'component-map-v1',
    components: {
      'comp-section-note': { status: 'matched', astroComponent: 'SectionNote.astro', source: 'variant', category: 'layout' },
      'comp-faq': { status: 'matched', astroComponent: 'CompFaq.astro', source: 'variant', category: 'content', thin_form: 'comp-section-note' },
      'comp-features': { status: 'matched', astroComponent: 'CompFeatures.astro', source: 'variant', category: 'content', thin_form: 'comp-section-note' },
      'comp-trust': { status: 'matched', astroComponent: 'CompTrust.astro', source: 'variant', category: 'content', thin_form: 'comp-trust' },
    },
  });

  // Astro project with real tailwind so the pattern's utilities compile.
  writeFile(project, 'astro.config.mjs', [
    "import { defineConfig } from 'astro/config';",
    "import tailwindcss from '@tailwindcss/vite';",
    'export default defineConfig({',
    "  trailingSlash: 'never',",
    '  build: { format: \'file\' },',
    '  vite: { plugins: [tailwindcss()] },',
    '});',
    '',
  ].join('\n'));
  writeJson(project, 'package.json', {
    name: 'thin-build-fixture',
    private: true,
    type: 'module',
    scripts: { build: 'node node_modules/astro/bin/astro.mjs build' },
    dependencies: {
      astro: '7.3.3',
      tailwindcss: '4.3.3',
      '@tailwindcss/vite': '4.3.3',
    },
  });
  writeFile(project, 'src/utils/section-content.ts', SECTION_CONTENT_UTIL);
  writeFile(project, 'src/utils/markdown.ts', MARKDOWN_UTIL);
  writeFile(project, 'src/components/SectionNote.astro', SECTION_NOTE);
  writeFile(project, 'src/components/CompFaq.astro', COMP_FAQ);
  writeFile(project, 'src/components/CompFeatures.astro', COMP_FEATURES);
  writeFile(project, 'src/components/CompTrust.astro', COMP_TRUST);
  writeFile(project, 'src/pages/[...service].astro', ROUTE);
  writeFile(project, 'src/styles/app.css', APP_CSS);

  const install: SpawnSyncReturns<string> = spawnSync('bun', ['install'], { cwd: project, encoding: 'utf8', timeout: 240000 });
  if (install.status !== 0) throw new Error('fixture bun install failed: ' + install.stderr + install.stdout);

  return { root, writer, compositions, project, componentMap };
}

// ---------------------------------------------------------------------------
// Build + browser lane
// ---------------------------------------------------------------------------

const CANVAS = 'rgb(244, 244, 240)';
const PANEL = 'rgb(51, 68, 85)';

let scenario: Scenario | undefined;
let server: http.Server | undefined;
let baseUrl = '';
const distHtml: Record<string, string> = {};

async function ready(): Promise<Scenario> {
  if (scenario !== undefined) return scenario;
  const s: Scenario = await makeScenario();
  const run: SpawnSyncReturns<string> = spawnSync('bun', [
    BUILD_ENTRY,
    '--project', s.project,
    '--writer-content', s.writer,
    '--compositions', s.compositions,
    '--component-map', s.componentMap,
  ], { cwd: repoRoot, encoding: 'utf8', timeout: 280000 });
  if ((run.status ?? 1) !== 0) {
    throw new Error('build-entry failed:\n' + run.stdout + '\n' + run.stderr);
  }
  for (const slug of Object.keys(MEMBERS)) {
    distHtml[slug] = fs.readFileSync(path.join(s.project, 'dist', 'services', `${slug}.html`), 'utf8');
  }
  const MIME: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  server = http.createServer((req, res) => {
    const url: string = (req.url ?? '').split('?')[0];
    const file: string = url.startsWith('/_astro/')
      ? path.join(s.project, 'dist', url)
      : path.join(s.project, 'dist', 'services', `${url.replace(/^\/+|\/+$/g, '').replace('services/', '')}.html`);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.statusCode = 404;
      res.end('not found');
      return;
    }
    res.setHeader('content-type', MIME[path.extname(file)] ?? 'text/plain');
    res.end(fs.readFileSync(file));
  });
  await new Promise<void>((resolveListen) => server!.listen(0, '127.0.0.1', resolveListen));
  const address = server.address();
  baseUrl = 'http://127.0.0.1:' + (typeof address === 'object' && address !== null ? address.port : 0);
  scenario = s;
  return s;
}

afterAll(() => {
  server?.close();
});

// ---------------------------------------------------------------------------
// Static HTML assertions
// ---------------------------------------------------------------------------

describe('thin rendering: static dist HTML', () => {
  test('the full member renders no thin root at all', async () => {
    await ready();
    expect(distHtml['full-faq']).toContain('data-section="faq"');
    expect(distHtml['full-faq']).toContain('data-section="features"');
    expect(distHtml['full-faq']).not.toContain('data-state');
    expect(distHtml['full-faq']).not.toContain('data-thin-form="note"');
    expect(distHtml['full-faq']).not.toContain('data-section="note"');
  }, 300000);

  test('the single member collapses its faq into the note form', async () => {
    await ready();
    const html: string = distHtml['single-faq'];
    expect(html).toContain('data-section="note"');
    expect(html).toContain('data-state="single"');
    expect(html).toContain('data-thin-form="note"');
    // the one question renders as a heading inside the note card
    expect(html).toContain('Are you licensed?');
  }, 300000);

  test('the empty member renders empty thin roots for faq, features and trust', async () => {
    await ready();
    const html: string = distHtml['empty-faq'];
    const states: number = (html.match(/data-state="empty"/g) ?? []).length;
    expect(states).toBe(3);
    // faq and features render the note form; trust keeps its own-form root
    expect((html.match(/data-section="note"/g) ?? []).length).toBe(2);
    expect(html).toContain('data-section="trust"');
    // the own-form thin never carries the note marker
    const trustRoot: string = html.slice(html.indexOf('data-section="trust"') - 200, html.indexOf('data-section="trust"') + 200);
    expect(trustRoot).not.toContain('data-thin-form="note"');
    expect((html.match(/data-thin-form="note"/g) ?? []).length).toBe(2);
  }, 300000);

  test('the prose member keeps data-state but drops the note marker on the prose root', async () => {
    await ready();
    const html: string = distHtml['prose-faq'];
    // the features copy — one item plus two paragraphs of prose content —
    // assembles more than one paragraph group, so its thin root renders as
    // prose: data-state present, data-thin-form absent, the copy complete.
    const featuresRoot: string = html.slice(html.indexOf('id="features"') - 300, html.indexOf('id="features"') + 1200);
    expect(featuresRoot).toContain('data-section="note"');
    expect(featuresRoot).toContain('data-state="single"');
    expect(featuresRoot).not.toContain('data-thin-form="note"');
    expect(html).toContain('Inspection');
    expect(html).toContain('Every visit ends with a written report.');
    expect(html).toContain('Prevention advice for the season ahead comes with it.');
  }, 300000);
});

// ---------------------------------------------------------------------------
// Chromium assertions: stacking surfaces and padding
// ---------------------------------------------------------------------------

describe('thin rendering: stacked notes share one surface', () => {
  test('adjacent note roots collapse padding and unify onto canvas; own-form trust keeps its surface', async () => {
    await ready();
    const { chromium } = await import('@playwright/test');
    const { launchTestBrowser } = await import('../../skills/_shared/libraries/browser-owner/index.mjs');
    const browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
    try {
      const page = await browser.newPage();
      await page.goto(`${baseUrl}/services/empty-faq`, { waitUntil: 'load' });
      const notes = page.locator('[data-section="note"]');
      expect(await notes.count()).toBe(2);
      // every note-form root computes the canvas surface over the inline panel
      for (let index = 0; index < 2; index += 1) {
        const bg: string = await notes.nth(index).evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(bg).toBe(CANVAS);
      }
      // the first note keeps its vertical rhythm (py-10, or py-14 at the lg
      // breakpoint — the exact value is viewport-dependent); the second
      // collapses its top padding onto it
      const firstPad: string = await notes.nth(0).evaluate((el) => getComputedStyle(el).paddingTop);
      const secondPad: string = await notes.nth(1).evaluate((el) => getComputedStyle(el).paddingTop);
      expect(parseFloat(firstPad)).toBeGreaterThan(0);
      expect(secondPad).toBe('0px');
      // comp-trust's own-form thin is not pulled onto the note surface and
      // keeps the same positive rhythm as the first note
      const trust = page.locator('[data-section="trust"]');
      expect(await trust.count()).toBe(1);
      const trustBg: string = await trust.evaluate((el) => getComputedStyle(el).backgroundColor);
      const trustPad: string = await trust.evaluate((el) => getComputedStyle(el).paddingTop);
      expect(trustBg).toBe(PANEL);
      expect(trustPad).toBe(firstPad);
    } finally {
      await browser.close();
    }
  }, 300000);
});
