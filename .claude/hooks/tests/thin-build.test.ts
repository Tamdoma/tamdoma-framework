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
    + FAQ_TAIL
    + '\n<!-- section: features -->\n\n## What is included\n\n'
    + 'Every visit starts with a careful inspection of the property.\n\n'
    + '- Inspection: full interior and exterior sweep\n\n'
    + '<!-- /section -->\n',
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
    + 'Every visit starts with a careful inspection of the property.\n\n'
    + 'We check the attic, the basement and every entry point.\n\n'
    + '- Inspection: full interior and exterior sweep\n\n'
    + '<!-- /section -->\n',
};

// ---------------------------------------------------------------------------
// Fixture components — authored the way kit/pattern-thin-note.md instructs
// ---------------------------------------------------------------------------

const MARKDOWN_UTIL = `
/** Fixture-scale markdown: ### headings and paragraphs only. */
export const md = (markdown: string): string =>
  markdown.split(/\\n\\s*\\n/).map((part) => part.trim()).filter((part) => part !== '')
    .map((part) => part.startsWith('### ')
      ? '<h3>' + part.slice(4).trim() + '</h3>'
      : '<p>' + part.replace(/\\n/g, ' ') + '</p>')
    .join('');
`;

// The note form is inner markup only — never a root-owning component. The
// collection component keeps its own literal data-section root in every form
// (verify-mockup-fidelity rejects duplicate keys, so each component renders
// exactly one literal root element), and decides prose-vs-card itself because
// the root's stacking utilities exist only on the note-form branch.
const SECTION_NOTE = `---
import { md } from '../utils/markdown';

interface Props {
  copy: string;
}

const { copy } = Astro.props;
---

<div class="rounded-2xl border thin-note-card" set:html={md(copy)} />
`;

const COMP_FAQ = `---
import SectionNote from './SectionNote.astro';
import { paragraphGroups, surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';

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
const thin: boolean = count <= 1;
const copy: string = [
  ...questions.map((entry) => '### ' + entry.question + '\\n\\n' + entry.answer),
  outro ?? '',
].filter((part) => part.trim() !== '').join('\\n\\n');
const prose: boolean = thin && paragraphGroups(copy).length > 1;
// The stacking utilities exist only on the note form: a note-form root
// preceded by a note-form root drops its top padding, and adjacent notes
// unify onto the canvas surface over any inline background.
const thinNoteClasses: string = ' [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]! [[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]! [[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]! [[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]! [[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]! [&:has(+[data-thin-form=note])]:bg-surface-canvas!';
---

<section
  data-section="faq"
  id={sectionId}
  data-state={thin ? (count === 0 ? 'empty' : 'single') : undefined}
  data-thin-form={thin && !prose ? 'note' : undefined}
  class={'bg-surface-canvas py-10 lg:py-14' + (thin && !prose ? thinNoteClasses : '')}
  style={surfaceStyle('panel')}
>
  <div class="wrap mx-auto max-w-[65ch]">
    <h2>{heading}</h2>
    {thin
      ? (prose ? <div class="thin-copy" set:html={md(copy)} /> : <SectionNote copy={copy} />)
      : questions.map((entry) => (
          <details><summary>{entry.question}</summary><p>{entry.answer}</p></details>
        ))}
  </div>
</section>
`;

const COMP_FEATURES = `---
import SectionNote from './SectionNote.astro';
import { paragraphGroups, surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';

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
const thin: boolean = count <= 1;
const copy: string = [
  intro ?? '',
  ...features.map((entry) => '### ' + entry.label + '\\n\\n' + entry.value),
  content ?? '',
].filter((part) => part.trim() !== '').join('\\n\\n');
const prose: boolean = thin && paragraphGroups(copy).length > 1;
const thinNoteClasses: string = ' [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]! [[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]! [[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]! [[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]! [[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]! [&:has(+[data-thin-form=note])]:bg-surface-canvas!';
---

<section
  data-section="features"
  id={sectionId}
  data-state={thin ? (count === 0 ? 'empty' : 'single') : undefined}
  data-thin-form={thin && !prose ? 'note' : undefined}
  class={'bg-surface-canvas py-10 lg:py-14' + (thin && !prose ? thinNoteClasses : '')}
  style={surfaceStyle('panel')}
>
  <div class="wrap mx-auto max-w-[65ch]">
    <h2>{heading}</h2>
    {thin
      ? (prose ? <div class="thin-copy" set:html={md(copy)} /> : <SectionNote copy={copy} />)
      : (
          <>
            {intro && <p>{intro}</p>}
            <ul>{features.map((entry) => <li><strong>{entry.label}</strong> {entry.value}</li>)}</ul>
          </>
        )}
  </div>
</section>
`;

// comp-trust declares its own component id as thin_form: the thin state
// renders inside its own surface with no note marker and no stacking
// utilities — adjacent notes never pull it onto theirs.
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
const thin: boolean = count <= 1;
const copy: string = [
  intro ?? '',
  ...signals.map((entry) => '### ' + entry.label + '\\n\\n' + entry.value),
].filter((part) => part.trim() !== '').join('\\n\\n');
---

<section
  data-section="trust"
  id={sectionId}
  data-state={thin ? (count === 0 ? 'empty' : 'single') : undefined}
  class="py-10 lg:py-14"
  style={surfaceStyle('panel')}
>
  <div class="wrap mx-auto max-w-[65ch]">
    <h2>{heading}</h2>
    {thin
      ? <div class="trust-thin-copy" set:html={md(copy)} />
      : <ul>{signals.map((entry) => <li><strong>{entry.label}</strong> {entry.value}</li>)}</ul>}
  </div>
</section>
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
  writeFile(project, 'src/utils/section-content.ts', fs.readFileSync(path.join(repoRoot, '.claude/skills/dev-build-astro/kit/section-content.ts'), 'utf8'));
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

// A window around the first occurrence of needle, clamped at the document
// start — a negative slice start in JS counts from the end and silently
// empties the window when the root sits near the top of the document.
function rootWindow(html: string, needle: string, before: number, after: number): string {
  const index: number = html.indexOf(needle);
  return html.slice(Math.max(0, index - before), index + after);
}

describe('thin rendering: static dist HTML', () => {
  test('the full member renders no thin root at all', async () => {
    await ready();
    expect(distHtml['full-faq']).toContain('data-section="faq"');
    expect(distHtml['full-faq']).toContain('data-section="features"');
    expect(distHtml['full-faq']).not.toContain('data-state');
    expect(distHtml['full-faq']).not.toContain('data-thin-form="note"');
    expect(distHtml['full-faq']).not.toContain('data-section="note"');
  }, 300000);

  test('the single member collapses its faq into the note form on the faq root, and its features thin root holds heading, intro and item text', async () => {
    await ready();
    const html: string = distHtml['single-faq'];
    expect(html).not.toContain('data-section="note"');
    const faqRoot: string = rootWindow(html, 'data-section="faq"', 100, 1600);
    // the thin root keeps the component's own data-section and carries the
    // state and the note-form marker on that same root
    expect(faqRoot).toContain('data-state="single"');
    expect(faqRoot).toContain('data-thin-form="note"');
    // the one question renders inside the note card on the faq root
    expect(faqRoot).toContain('Are you licensed?');
    const featuresRoot: string = rootWindow(html, 'id="features"', 200, 1600);
    expect(featuresRoot).toContain('data-section="features"');
    expect(featuresRoot).toContain('data-state="single"');
    expect(featuresRoot).toContain('data-thin-form="note"');
    // criterion 1: heading, intro and the single item's text inside the one-item root
    expect(featuresRoot).toContain('What is included');
    expect(featuresRoot).toContain('Every visit starts with a careful inspection of the property.');
    expect(featuresRoot).toContain('Inspection');
    expect(featuresRoot).toContain('full interior and exterior sweep');
  }, 300000);

  test('the empty member renders empty thin roots for faq, features and trust, each on its own data-section root', async () => {
    await ready();
    const html: string = distHtml['empty-faq'];
    const states: number = (html.match(/data-state="empty"/g) ?? []).length;
    expect(states).toBe(3);
    // no root ever takes the note identity: the note form is inner markup
    expect(html).not.toContain('data-section="note"');
    // faq and features render the note form on their own roots; trust keeps
    // its own-form root
    const faqRoot: string = rootWindow(html, 'data-section="faq"', 100, 400);
    expect(faqRoot).toContain('data-state="empty"');
    expect(faqRoot).toContain('data-thin-form="note"');
    const featuresRoot: string = rootWindow(html, 'data-section="features"', 100, 400);
    expect(featuresRoot).toContain('data-state="empty"');
    expect(featuresRoot).toContain('data-thin-form="note"');
    expect(html).toContain('data-section="trust"');
    // the own-form thin never carries the note marker
    const trustRoot: string = rootWindow(html, 'data-section="trust"', 200, 400);
    expect(trustRoot).not.toContain('data-thin-form="note"');
    expect((html.match(/data-thin-form="note"/g) ?? []).length).toBe(2);
  }, 300000);

  test('the prose member keeps data-state but drops the note marker on the prose root', async () => {
    await ready();
    const html: string = distHtml['prose-faq'];
    // the features copy — one item plus two paragraphs of prose content —
    // assembles more than one paragraph group, so its thin root renders as
    // prose: data-state present, data-thin-form absent, the copy complete.
    const featuresRoot: string = rootWindow(html, 'id="features"', 300, 1600);
    expect(featuresRoot).toContain('data-section="features"');
    expect(featuresRoot).toContain('data-state="single"');
    expect(featuresRoot).not.toContain('data-thin-form="note"');
    expect(featuresRoot).toContain('Inspection');
    expect(featuresRoot).toContain('Every visit starts with a careful inspection of the property.');
    expect(featuresRoot).toContain('We check the attic, the basement and every entry point.');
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
      const notes = page.locator('[data-thin-form="note"]');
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

      // the prose fallback never joins a note stack: on prose-faq the empty
      // faq note-form root immediately precedes the unmarked features prose
      // root, which keeps its inline panel surface and its full top padding
      await page.goto(`${baseUrl}/services/prose-faq`, { waitUntil: 'load' });
      const proseRoot = page.locator('[data-section="features"]');
      expect(await proseRoot.count()).toBe(1);
      const proseBg: string = await proseRoot.evaluate((el) => getComputedStyle(el).backgroundColor);
      const prosePad: string = await proseRoot.evaluate((el) => getComputedStyle(el).paddingTop);
      const proseMarker: string | null = await proseRoot.evaluate((el) => el.getAttribute('data-thin-form'));
      expect(proseMarker).toBeNull();
      expect(proseBg).toBe(PANEL);
      expect(parseFloat(prosePad)).toBeGreaterThan(0);
      const faqNote = page.locator('[data-thin-form="note"]');
      expect(await faqNote.count()).toBe(1);
    } finally {
      await browser.close();
    }
  }, 300000);
});
