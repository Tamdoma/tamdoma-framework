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
import assert from 'node:assert/strict';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import http from 'node:http';
import * as yaml from 'js-yaml';
import { parse, type HTMLElement } from 'node-html-parser';

const repoRoot: string = path.resolve(import.meta.dir, '../../../..');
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

const MEMBER_ROUTES = {
  'full-faq': '/services/full-faq/',
  'single-faq': '/services/single-faq/',
  'empty-faq': '/services/empty-faq/',
  'prose-faq': '/services/prose-faq/',
} as const;
type MemberSlug = keyof typeof MEMBER_ROUTES;
const MEMBER_SLUGS: readonly MemberSlug[] = Object.keys(MEMBER_ROUTES) as MemberSlug[];

const memberFrontmatter = (slug: MemberSlug): string => [
  '---',
  'page_type: service',
  `slug: ${slug}`,
  `route: ${MEMBER_ROUTES[slug]}`,
  '---',
  '',
  `# ${slug}`,
  '',
].join('\n');

const FAQ_HEAD = '<!-- section: faq -->\n\n## Common questions\n\n';
const FAQ_TAIL = '\n<!-- /section -->\n';

const MEMBERS: Record<MemberSlug, string> = {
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
    + '<!-- /section -->\n'
    + '\n<!-- section: note -->\n\n## Our promise\n\n'
    + 'Every treatment is documented and every visit ends with a written report.\n\n'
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

// The thin note form's shared inner markup is a <div> card, never a root and
// never named for the bindable comp-section-note component: comp-section-note
// is a standalone heading-plus-body section with its own root (the canonical
// library binds it for section-intro members), so the shared card lives in
// NoteCard.astro and the two coexist in one project. The collection component
// keeps its own literal data-section root in every form (verify-mockup-
// fidelity rejects duplicate keys, so each component renders exactly one
// literal root element), and decides prose-vs-card itself because the root's
// stacking utilities exist only on the note-form branch.
const NOTE_CARD = `---
import { md } from '../utils/markdown';

interface Props {
  copy: string;
}

const { copy } = Astro.props;
---

<div class="rounded-2xl border thin-note-card" set:html={md(copy)} />
`;

// comp-section-note: the standalone bindable note section — its own literal
// data-section="note" root, heading over body, no thin state of its own (it
// binds no collection prop).
const COMP_NOTE = `---
import { surfaceStyle } from '../utils/section-content';
import { md } from '../utils/markdown';

interface Props {
  sectionId: string;
  heading: string;
  body?: string;
}

const { sectionId, heading, body } = Astro.props;
---

<section data-section="note" id={sectionId} class="bg-surface-canvas py-10 lg:py-14" style={surfaceStyle('panel')}>
  <div class="wrap mx-auto max-w-[65ch]">
    <h2>{heading}</h2>
    <div class="note-body" set:html={md(body ?? '')} />
  </div>
</section>
`;

const COMP_FAQ = `---
import NoteCard from './NoteCard.astro';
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
const thinNoteClasses: string = ' [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]! [[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]! [[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]! [[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]! [[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]! [&:has(+[data-thin-form=note])]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:[--role-body:var(--surface-canvas-body)]! [&:has(+[data-thin-form=note])]:[--role-heading:var(--surface-canvas-heading)]! [&:has(+[data-thin-form=note])]:[--role-muted:var(--surface-canvas-muted)]! [&:has(+[data-thin-form=note])]:[--role-link:var(--surface-canvas-link)]! [&:has(+[data-thin-form=note])]:[--role-inverse:var(--surface-canvas-inverse)]!';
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
      ? (prose ? <div class="thin-copy" set:html={md(copy)} /> : <NoteCard copy={copy} />)
      : questions.map((entry) => (
          <details><summary>{entry.question}</summary><p>{entry.answer}</p></details>
        ))}
  </div>
</section>
`;

const COMP_FEATURES = `---
import NoteCard from './NoteCard.astro';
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
const thinNoteClasses: string = ' [[data-thin-form=note]+&]:pt-0 [[data-thin-form=note]+&]:bg-surface-canvas! [[data-thin-form=note]+&]:[--role-body:var(--surface-canvas-body)]! [[data-thin-form=note]+&]:[--role-heading:var(--surface-canvas-heading)]! [[data-thin-form=note]+&]:[--role-muted:var(--surface-canvas-muted)]! [[data-thin-form=note]+&]:[--role-link:var(--surface-canvas-link)]! [[data-thin-form=note]+&]:[--role-inverse:var(--surface-canvas-inverse)]! [&:has(+[data-thin-form=note])]:bg-surface-canvas! [&:has(+[data-thin-form=note])]:[--role-body:var(--surface-canvas-body)]! [&:has(+[data-thin-form=note])]:[--role-heading:var(--surface-canvas-heading)]! [&:has(+[data-thin-form=note])]:[--role-muted:var(--surface-canvas-muted)]! [&:has(+[data-thin-form=note])]:[--role-link:var(--surface-canvas-link)]! [&:has(+[data-thin-form=note])]:[--role-inverse:var(--surface-canvas-inverse)]!';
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
      ? (prose ? <div class="thin-copy" set:html={md(copy)} /> : <NoteCard copy={copy} />)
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
import CompNote from '../components/CompNote.astro';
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
    {sections.note && <CompNote sectionId="note" heading={sections.note.heading} body={sections.note.body} />}
  </body>
</html>
`;

const APP_CSS = `@import "tailwindcss";

@theme {
  --color-surface-canvas: #f4f4f0;
}

:root {
  --surface-canvas: #f4f4f0;
  --surface-canvas-body: #222222;
  --surface-canvas-heading: #111111;
  --surface-canvas-muted: #555555;
  --surface-canvas-link: #1144aa;
  --surface-canvas-inverse: #ffffff;
  --surface-panel: #334455;
  --surface-panel-body: #eeeeee;
  --surface-panel-heading: #ffffff;
  --surface-panel-muted: #bbbbbb;
  --surface-panel-link: #99bbff;
  --surface-panel-inverse: #222222;
}

/* The kit surfaceStyle sets role variables inline per composition surface;
 * thin copy consumes them, so a root whose variables are not remapped keeps
 * its old surface's foreground — the exact stacking defect the predecessor
 * overrides exist to prevent. */
.thin-copy, .thin-note-card { color: var(--role-body, inherit); }
.thin-copy h3, .thin-note-card h3 { color: var(--role-heading, inherit); }
.trust-thin-copy { color: var(--role-body, inherit); }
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

  fs.mkdirSync(writer, { recursive: true });
  fs.writeFileSync(path.join(writer, 'manifest.yaml'), yaml.dump({
    blueprint: 'thin-build-fixture',
    units: MEMBER_SLUGS.map((slug) => ({
      unit_id: slug,
      unit_type: 'service-page',
      path: `${slug}.md`,
      route: MEMBER_ROUTES[slug],
      status: 'complete',
    })),
  }));
  for (const slug of MEMBER_SLUGS) writeFile(writer, `${slug}.md`, MEMBERS[slug]);

  writeJson(compositions, 'templates/service.json', {
    $schema: 'template-composition-v1',
    templateType: 'service',
    pages: MEMBER_SLUGS,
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
          order: 4,
          component: 'comp-section-note',
          shape: 'section-intro',
          content_mapping: 'note',
          conditional: true,
          binding: {
            consumer_id: 'note',
            sources: ['note'],
            component: 'comp-section-note',
            props: {
              heading: { ref: 'note' },
              body: { ref: 'note' },
            },
            shown: ['heading', 'body'],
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
      'comp-section-note': { status: 'matched', astroComponent: 'CompNote.astro', source: 'variant', category: 'layout', consumes_shape: ['section-intro'] },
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
  writeFile(project, 'src/components/NoteCard.astro', NOTE_CARD);
  writeFile(project, 'src/components/CompNote.astro', COMP_NOTE);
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
  for (const slug of MEMBER_SLUGS) {
    const routePath: string = MEMBER_ROUTES[slug].replace(/^\/+|\/+$/g, '');
    distHtml[slug] = fs.readFileSync(path.join(s.project, 'dist', `${routePath}.html`), 'utf8');
  }
  const MIME: Record<string, string> = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
  server = http.createServer((req, res) => {
    const url: string = (req.url ?? '').split('?')[0];
    const file: string = url.startsWith('/_astro/')
      ? path.join(s.project, 'dist', url)
      : path.join(s.project, 'dist', `${url.replace(/^\/+|\/+$/g, '')}.html`);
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

function sectionRoot(page: HTMLElement, id: string): HTMLElement {
  const root: HTMLElement | null = page.querySelector(`#${id}`);
  assert.ok(root, `Missing section root #${id}`);
  expect(root.getAttribute('data-section')).toBe(id);
  return root;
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
    const page: HTMLElement = parse(distHtml['single-faq']);
    expect(page.querySelector('[data-section="note"]')).toBeNull();
    const faqRoot: HTMLElement = sectionRoot(page, 'faq');
    expect(faqRoot.getAttribute('data-state')).toBe('single');
    expect(faqRoot.getAttribute('data-thin-form')).toBe('note');
    expect(faqRoot.textContent).toContain('Are you licensed?');
    const featuresRoot: HTMLElement = sectionRoot(page, 'features');
    expect(featuresRoot.getAttribute('data-state')).toBe('single');
    expect(featuresRoot.getAttribute('data-thin-form')).toBe('note');
    const featuresCopy: string = featuresRoot.textContent;
    expect(featuresCopy).toContain('What is included');
    expect(featuresCopy).toContain('Every visit starts with a careful inspection of the property.');
    expect(featuresCopy).toContain('Inspection');
    expect(featuresCopy).toContain('full interior and exterior sweep');
  }, 300000);

  test('the empty member renders empty thin roots for faq, features and trust, each on its own data-section root', async () => {
    await ready();
    const page: HTMLElement = parse(distHtml['empty-faq']);
    expect(page.querySelectorAll('[data-state="empty"]')).toHaveLength(3);
    // the standalone comp-section-note coexists with the thin note forms: it
    // is the ONLY root carrying the note identity, and it carries no thin
    // state and no marker — thin roots never take its data-section
    const standaloneNote = page.querySelectorAll('[data-section="note"]');
    expect(standaloneNote).toHaveLength(1);
    expect(standaloneNote[0].getAttribute('data-state')).toBeUndefined();
    expect(standaloneNote[0].getAttribute('data-thin-form')).toBeUndefined();
    expect(standaloneNote[0].textContent).toContain('Our promise');
    expect(standaloneNote[0].textContent).toContain('written report');
    const faqRoot: HTMLElement = sectionRoot(page, 'faq');
    expect(faqRoot.getAttribute('data-state')).toBe('empty');
    expect(faqRoot.getAttribute('data-thin-form')).toBe('note');
    const featuresRoot: HTMLElement = sectionRoot(page, 'features');
    expect(featuresRoot.getAttribute('data-state')).toBe('empty');
    expect(featuresRoot.getAttribute('data-thin-form')).toBe('note');
    const trustRoot: HTMLElement = sectionRoot(page, 'trust');
    expect(trustRoot.getAttribute('data-state')).toBe('empty');
    expect(trustRoot.getAttribute('data-thin-form')).toBeUndefined();
    expect(page.querySelectorAll('[data-thin-form="note"]')).toHaveLength(2);
  }, 300000);

  test('the prose member keeps data-state but drops the note marker on the prose root', async () => {
    await ready();
    const page: HTMLElement = parse(distHtml['prose-faq']);
    const featuresRoot: HTMLElement = sectionRoot(page, 'features');
    expect(featuresRoot.getAttribute('data-state')).toBe('single');
    expect(featuresRoot.getAttribute('data-thin-form')).toBeUndefined();
    const featuresCopy: string = featuresRoot.textContent;
    expect(featuresCopy).toContain('Inspection');
    expect(featuresCopy).toContain('Every visit starts with a careful inspection of the property.');
    expect(featuresCopy).toContain('We check the attic, the basement and every entry point.');
  }, 300000);
});

// ---------------------------------------------------------------------------
// Chromium assertions: stacking surfaces and padding
// ---------------------------------------------------------------------------

describe('thin rendering: stacked notes share one surface', () => {
  test('adjacent note roots collapse padding and unify onto canvas; own-form trust keeps its surface', async () => {
    await ready();
    const { chromium } = await import('@playwright/test');
    const { launchTestBrowser } = await import('../../_shared/libraries/browser-owner/index.mjs');
    const browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
    try {
      const page = await browser.newPage();
      await page.goto(baseUrl + MEMBER_ROUTES['empty-faq'], { waitUntil: 'load' });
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
      // criterion 1's shared surface includes the foreground: the inline
      // surface sets role variables per composition surface, so without the
      // predecessor overrides the first note keeps its dark-surface text
      // color on the new light canvas. Both notes compute the canvas body
      // and heading colors; the own-form trust beside them keeps the panel's.
      const firstBody: string = await notes.nth(0).evaluate((el) => {
        const target = el.querySelector('.thin-note-card') ?? el;
        return getComputedStyle(target).color;
      });
      const secondBody: string = await notes.nth(1).evaluate((el) => {
        const target = el.querySelector('.thin-note-card') ?? el;
        return getComputedStyle(target).color;
      });
      expect(firstBody).toBe('rgb(34, 34, 34)');
      expect(secondBody).toBe(firstBody);
      // comp-trust's own-form thin is not pulled onto the note surface and
      // keeps the same positive rhythm as the first note
      const trust = page.locator('[data-section="trust"]');
      expect(await trust.count()).toBe(1);
      const trustBg: string = await trust.evaluate((el) => getComputedStyle(el).backgroundColor);
      const trustPad: string = await trust.evaluate((el) => getComputedStyle(el).paddingTop);
      expect(trustBg).toBe(PANEL);
      expect(trustPad).toBe(firstPad);
      const trustColor: string = await trust.evaluate((el) => {
        const target = el.querySelector('.trust-thin-copy') ?? el;
        return getComputedStyle(target).color;
      });
      expect(trustColor).toBe('rgb(238, 238, 238)');

      // the prose fallback never joins a note stack: on prose-faq the empty
      // faq note-form root immediately precedes the unmarked features prose
      // root, which keeps its inline panel surface and its full top padding
      await page.goto(baseUrl + MEMBER_ROUTES['prose-faq'], { waitUntil: 'load' });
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
