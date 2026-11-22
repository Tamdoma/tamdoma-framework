/**
 * composition-page-map proofs (issue #483, brief criteria 1-2)
 *
 * Criterion 1: a project whose IA nests custom pages under a hub, serves two
 * template families through one [hub]/[slug].astro, renders a hero through its
 * component-map imageVariant under a relative import alias, and splits an
 * overflow body inside the component reports no finding from checks 16, 17,
 * 18 and verify-composition-coverage.js — while check 16 prints a [WARN] line
 * naming the shared route file's unchecked order.
 *
 * Criterion 2: each deliberate break of the same project produces its own
 * named finding.
 *
 * Projects are materialized in tmp dirs and both scripts run at their CLI.
 */
import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..', '..', '..');
const SCRIPTS = join(import.meta.dir, '..', 'scripts');
const ARCH = join(SCRIPTS, 'verify-astro-architecture.js');
const COVERAGE = join(SCRIPTS, 'verify-composition-coverage.js');

const roots: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'composition-page-map-'));
  roots.push(dir);
  return dir;
}
afterAll(() => {
  for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function write(root: string, rel: string, content: string): string {
  const abs = join(root, rel);
  mkdirSync(join(abs, '..'), { recursive: true });
  writeFileSync(abs, content);
  return abs;
}

function writeJson(root: string, rel: string, value: unknown): string {
  return write(root, rel, JSON.stringify(value, null, 2) + '\n');
}

/** The component map the #483-shaped project carries. */
const COMPONENT_MAP = {
  $schema: 'component-map-v1',
  components: {
    'comp-hero': {
      status: 'matched',
      astroComponent: 'sections/SectionHero.astro',
      imageVariant: 'comp-hero-image',
    },
    'comp-hero-image': {
      status: 'matched',
      astroComponent: 'heroes/HeroPhoto.astro',
    },
    'comp-body': {
      status: 'matched',
      astroComponent: 'sections/SectionBody.astro',
    },
    'comp-prose': {
      status: 'matched',
      astroComponent: 'sections/SectionProse.astro',
      contentArea: { maxParagraphs: 6 },
    },
    'comp-family-hero': {
      status: 'matched',
      astroComponent: 'sections/FamilyHero.astro',
    },
    'comp-family-body': {
      status: 'matched',
      astroComponent: 'sections/FamilyBody.astro',
    },
    'comp-family-faq': {
      status: 'matched',
      astroComponent: 'sections/FamilyFaq.astro',
    },
    'comp-alt-hero': {
      status: 'matched',
      astroComponent: 'sections/AltHero.astro',
    },
    'comp-alt-list': {
      status: 'matched',
      astroComponent: 'sections/AltList.astro',
    },
  },
};

/** One-page custom composition served under the gljive hub. */
const GLJIVA_A = {
  $schema: 'composition-v1',
  slug: 'gljiva-a',
  page: '/gljive/gljiva-a/',
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-hero', shape: 'hero', content_source: 'hero' },
    { order: 2, component: 'comp-prose', shape: 'body-prose', content_source: 'prose', overflow: true },
  ],
};

const GLJIVA_B = {
  $schema: 'composition-v1',
  slug: 'gljiva-b',
  page: '/gljive/gljiva-b/',
  pageType: 'CUSTOM',
  sections: [
    // variant image resolves through comp-hero's imageVariant component,
    // imported under a local alias from a different folder depth.
    { order: 1, component: 'comp-hero', shape: 'hero', variant: 'image', content_source: 'hero' },
    { order: 2, component: 'comp-body', shape: 'body-prose', content_source: 'body' },
  ],
};

/** Two template families sharing one [hub]/[slug].astro route file. */
const GLJIVA_FAMILY = {
  $schema: 'template-composition-v1',
  templateType: 'gljiva',
  pages: ['gljiva-c', 'gljiva-d'],
  contentArea: {
    sections: [
      { order: 1, component: 'comp-family-hero', shape: 'hero', content_mapping: 'hero' },
      { order: 2, component: 'comp-family-faq', shape: 'faq', content_mapping: 'faq' },
    ],
  },
};
const LOKACIJA_FAMILY = {
  $schema: 'template-composition-v1',
  templateType: 'lokacija',
  pages: ['lokacija-x'],
  contentArea: {
    sections: [
      { order: 1, component: 'comp-family-hero', shape: 'hero', content_mapping: 'hero' },
      { order: 2, component: 'comp-family-body', shape: 'body-prose', content_mapping: 'body' },
    ],
  },
};
/** A second template type with its own route file, for single-family order checks. */
const USLUGA_FAMILY = {
  $schema: 'template-composition-v1',
  templateType: 'usluga',
  pages: ['usluga-m'],
  contentArea: {
    sections: [
      { order: 1, component: 'comp-alt-hero', shape: 'hero', content_mapping: 'hero' },
      { order: 2, component: 'comp-alt-list', shape: 'list-items', content_mapping: 'list' },
    ],
  },
};

const GLJIVA_A_DATA = {
  meta: { title: 'Gljiva A' },
  sections: {
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    prose: { sectionId: 'prose', parseStatus: 'structured', component: 'comp-prose', blocks: [{ shape: 'body-prose', intro: 'i', items: [], heading: '', content: 'c' }] },
  },
};
const GLJIVA_B_DATA = {
  meta: { title: 'Gljiva B' },
  sections: {
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    body: { sectionId: 'body', parseStatus: 'structured', component: 'comp-body', blocks: [] },
  },
};
const MEMBER_DATA = (component: string, key: string) => ({
  meta: { title: 'member' },
  [key]: { sectionId: key, parseStatus: 'structured', component, eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
});

/** The shared [hub] route renders both families' sections; order between families is not defined. */
const HUB_ROUTE = `---
import FamilyHero from '../../components/sections/FamilyHero.astro';
import FamilyFaq from '../../components/sections/FamilyFaq.astro';
import FamilyBody from '../../components/sections/FamilyBody.astro';
---
<html><body><FamilyHero {...Astro.props.hero} /><FamilyFaq {...Astro.props.faq} /><FamilyBody {...Astro.props.body} /></body></html>
`;

const USLUGA_ROUTE = `---
import AltHero from '../../components/sections/AltHero.astro';
import AltList from '../../components/sections/AltList.astro';
---
<html><body><AltHero {...Astro.props.hero} /><AltList {...Astro.props.list} /></body></html>
`;

/** gljiva-a page: imports under a relative specifier; the overflow body split lives in SectionProse. */
const GLJIVA_A_PAGE = `---
import SectionHero from '../../components/sections/SectionHero.astro';
import ProseBlock from '../../components/sections/SectionProse.astro';
import data from '../../data/pages/gljiva-a.json';
---
<html><body><SectionHero {...data.sections.hero} /><ProseBlock {...data.sections.prose} /></body></html>
`;

const SECTION_PROSE = `---
const paragraphs = Astro.props.body ? Astro.props.body.split(/\\n\\n/) : [];
---
<section>{paragraphs.map((p: string) => <p>{p}</p>)}</section>
`;

const GLJIVA_B_PAGE = `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import SectionBody from '../../components/sections/SectionBody.astro';
import data from '../../data/pages/gljiva-b.json';
---
<html><body><PhotoHero {...data.sections.hero} /><SectionBody {...data.sections.body} /></body></html>
`;

// ---------------------------------------------------------------------------
// #749 item 8: used-import accounting. A base entry and its imageVariant share
// one .astro file (Buffalo layout/* entries), and a declared wrapper names a
// map component ("sheet" -> comp-sheet). Both must count as used.
// ---------------------------------------------------------------------------

/** Map additions: comp-shared + comp-shared-image share one file; comp-sheet is the wrapper. */
const SHARED_MAP = {
  ...COMPONENT_MAP,
  components: {
    ...COMPONENT_MAP.components,
    'comp-shared': {
      status: 'matched',
      astroComponent: 'sections/SectionShared.astro',
      imageVariant: 'comp-shared-image',
    },
    'comp-shared-image': {
      status: 'matched',
      astroComponent: 'sections/SectionShared.astro',
    },
    'comp-sheet': {
      status: 'matched',
      astroComponent: 'layout/Sheet.astro',
    },
  },
};

/** Variant page: comp-shared's image variant backs the shared file the page imports. */
const SHARED_VARIANT_COMPOSITION = {
  $schema: 'composition-v1',
  slug: 'shared-variant',
  page: '/shared-variant/',
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-shared', shape: 'body-prose', variant: 'image', content_source: 'body' },
  ],
};
const SHARED_VARIANT_PAGE = `---
import SharedSplit from '../components/sections/SectionShared.astro';
import data from '../data/pages/shared-variant.json';
---
<html><body><SharedSplit {...data.sections.body} /></body></html>
`;

/** Wrapper page: the composition declares wrapper "sheet" (comp-sheet) and the page imports Sheet. */
const WRAPPER_COMPOSITION = {
  $schema: 'composition-v1',
  slug: 'wrapped-page',
  page: '/wrapped-page/',
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-body', shape: 'body-prose', wrapper: 'sheet', content_source: 'body' },
  ],
};
const WRAPPER_PAGE = `---
import SectionBody from '../components/sections/SectionBody.astro';
import Sheet from '../components/layout/Sheet.astro';
import data from '../data/pages/wrapped-page.json';
---
<html><body><Sheet><SectionBody {...data.sections.body} /></Sheet></body></html>
`;

/** Negative: a page importing the shared file its composition does not use. */
const BARE_COMPOSITION = {
  $schema: 'composition-v1',
  slug: 'bare-page',
  page: '/bare-page/',
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-body', shape: 'body-prose', content_source: 'body' },
  ],
};
const BARE_PAGE = `---
import SectionBody from '../components/sections/SectionBody.astro';
import UnusedSplit from '../components/sections/SectionShared.astro';
import data from '../data/pages/bare-page.json';
---
<html><body><SectionBody {...data.sections.body} /></body></html>
`;

/** Extends the materialized project with the #749 item 8 units (appends .page-map.json entries). */
function materializeShared(extraCustoms: Record<string, unknown>, extraPages: Record<string, string>, extraData: Record<string, unknown>) {
  const customs: Record<string, unknown> = { 'gljiva-a': GLJIVA_A, 'gljiva-b': GLJIVA_B, ...extraCustoms };
  const pages: Record<string, string> = {
    'src/pages/gljive/gljiva-a.astro': GLJIVA_A_PAGE,
    'src/pages/gljive/gljiva-b.astro': GLJIVA_B_PAGE,
    'src/pages/[hub]/[slug].astro': HUB_ROUTE,
    'src/pages/usluge/[slug].astro': USLUGA_ROUTE,
    ...extraPages,
  };
  const m = materialize({ componentMap: SHARED_MAP, compositionsCustom: customs, pages });
  write(m.project, 'src/components/sections/SectionShared.astro', '<section />');
  write(m.project, 'src/components/layout/Sheet.astro', '<div><slot /></div>');
  for (const [slug, content] of Object.entries(extraData)) {
    writeJson(m.project, `src/data/pages/${slug}.json`, content);
  }
  const pageMap = JSON.parse(readFileSync(join(m.project, '.page-map.json'), 'utf8')) as Array<Record<string, unknown>>;
  for (const slug of Object.keys(extraCustoms)) {
    pageMap.push({
      route: `/${slug}/`,
      unit_id: slug,
      data_file: `src/data/pages/${slug}.json`,
      template: null,
      sources: [`src/pages/${slug}.astro`],
    });
  }
  writeJson(m.project, '.page-map.json', pageMap);
  return m;
}

/** The check-16 block of one architecture run. */
function check16Block(output: string): string {
  const idx = output.indexOf('--- Check 16');
  expect(idx, `Check 16 header missing:\n${output}`).toBeGreaterThan(-1);
  const tail = output.slice(idx);
  const end = tail.indexOf('\n--- Check');
  return end > 0 ? tail.slice(0, end) : tail;
}

const PAGE_BODY_DATA = (slug: string) => ({
  meta: { title: slug },
  sections: { body: { sectionId: 'body', parseStatus: 'structured', component: 'comp-body', blocks: [] } },
});

const COMPONENT_FILES: Record<string, string> = {
  'src/components/sections/SectionHero.astro': '<section />',
  'src/components/heroes/HeroPhoto.astro': '<section />',
  'src/components/sections/SectionBody.astro': '<section />',
  'src/components/sections/SectionProse.astro': SECTION_PROSE,
  'src/components/sections/FamilyHero.astro': '<section />',
  'src/components/sections/FamilyFaq.astro': '<section />',
  'src/components/sections/FamilyBody.astro': '<section />',
  'src/components/sections/AltHero.astro': '<section />',
  'src/components/sections/AltList.astro': '<section />',
};

// ---------------------------------------------------------------------------
// #758: a template-family member page that renders one local .astro layout
// counts that layout's section imports as the page's own scope. The layout's
// imports and render order scope the sections it renders; page-local import
// diagnostics stay reported, and check 17 reads the section file from the
// same scope.
// ---------------------------------------------------------------------------

const DEFAULT_PAGES: Record<string, string> = {
  'src/pages/gljive/gljiva-a.astro': GLJIVA_A_PAGE,
  'src/pages/gljive/gljiva-b.astro': GLJIVA_B_PAGE,
  'src/pages/[hub]/[slug].astro': HUB_ROUTE,
  'src/pages/usluge/[slug].astro': USLUGA_ROUTE,
};

const DEFAULT_PAGE_MAP = [
  { route: '/gljive/gljiva-a/', unit_id: 'gljiva-a', data_file: 'src/data/pages/gljiva-a.json', template: null, sources: ['src/pages/gljive/gljiva-a.astro'] },
  { route: '/gljive/gljiva-b/', unit_id: 'gljiva-b', data_file: 'src/data/pages/gljiva-b.json', template: null, sources: ['src/pages/gljive/gljiva-b.astro'] },
  { route: '/gljive/gljiva-c/', unit_id: 'gljiva-c', data_file: 'src/data/members/gljiva-c.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
  { route: '/gljive/gljiva-d/', unit_id: 'gljiva-d', data_file: 'src/data/members/gljiva-d.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
  { route: '/lokacije/lokacija-x/', unit_id: 'lokacija-x', data_file: 'src/data/members/lokacija-x.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
  { route: '/usluge/usluga-m/', unit_id: 'usluga-m', data_file: 'src/data/members/usluga-m.json', template: null, sources: ['src/pages/usluge/[slug].astro'] },
];

/** gljiva family plus member gljiva-e, served by its own layout-rendering page. */
const GLJIVA_FAMILY_E = {
  $schema: 'template-composition-v1',
  templateType: 'gljiva',
  pages: ['gljiva-c', 'gljiva-d', 'gljiva-e'],
  contentArea: {
    sections: [
      { order: 1, component: 'comp-family-hero', shape: 'hero', content_mapping: 'hero' },
      { order: 2, component: 'comp-family-faq', shape: 'faq', content_mapping: 'faq' },
    ],
  },
};

const GLJIVA_E_DATA = {
  meta: { title: 'E' },
  hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-family-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  faq: { sectionId: 'faq', parseStatus: 'structured', component: 'comp-family-faq', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
};

const MEMBER_LAYOUT = `---
import FamilyHero from '../components/sections/FamilyHero.astro';
import FamilyFaq from '../components/sections/FamilyFaq.astro';
---
<html><body><FamilyHero {...Astro.props.hero} /><FamilyFaq {...Astro.props.faq} /></body></html>
`;

const MEMBER_PAGE = `---
import MemberLayout from '../../layouts/MemberLayout.astro';
import data from '../../data/members/gljiva-e.json';
---
<MemberLayout {...data} />
`;

/** A project where member gljiva-e renders MemberLayout carrying the family's sections. */
function memberProject(layout: string, page: string = MEMBER_PAGE): { project: string; maps: string; library: string } {
  const m = materialize({
    compositionsTemplates: { gljiva: GLJIVA_FAMILY_E, lokacija: LOKACIJA_FAMILY, usluga: USLUGA_FAMILY },
    pages: { ...DEFAULT_PAGES, 'src/pages/gljive/gljiva-e.astro': page },
    pageMap: [
      ...DEFAULT_PAGE_MAP,
      { route: '/gljive/gljiva-e/', unit_id: 'gljiva-e', data_file: 'src/data/members/gljiva-e.json', template: 'src/layouts/MemberLayout.astro', sources: ['src/pages/gljive/gljiva-e.astro', 'src/data/members/gljiva-e.json', 'src/layouts/MemberLayout.astro'] },
    ],
  });
  write(m.project, 'src/layouts/MemberLayout.astro', layout);
  writeJson(m.project, 'src/data/members/gljiva-e.json', GLJIVA_E_DATA);
  return m;
}

/** The `--- Check N` block of one architecture run, for per-check assertions. */
function checkBlock(output: string, name: string): string {
  const idx = output.indexOf(`--- ${name}`);
  expect(idx, `${name} header missing:\n${output}`).toBeGreaterThan(-1);
  const tail = output.slice(idx);
  const blockEnd = tail.indexOf('\n--- Check');
  return blockEnd > 0 ? tail.slice(0, blockEnd) : tail;
}

interface ProjectOverrides {
  pageMap?: unknown[];
  skipPageMap?: boolean;
  pages?: Record<string, string>;
  compositionsCustom?: Record<string, unknown>;
  compositionsTemplates?: Record<string, unknown>;
  componentMap?: unknown;
}

function materialize(overrides: ProjectOverrides = {}): { project: string; maps: string; library: string } {
  const root = tmp();
  const project = join(root, 'project');
  const maps = join(root, 'composition-maps');
  const library = join(root, 'component-library');

  const customs = overrides.compositionsCustom ?? { 'gljiva-a': GLJIVA_A, 'gljiva-b': GLJIVA_B };
  for (const [name, comp] of Object.entries(customs)) writeJson(maps, `custom/${name}.json`, comp);
  const templates = overrides.compositionsTemplates ?? {
    gljiva: GLJIVA_FAMILY,
    lokacija: LOKACIJA_FAMILY,
    usluga: USLUGA_FAMILY,
  };
  for (const [name, comp] of Object.entries(templates)) writeJson(maps, `templates/${name}.json`, comp);

  writeJson(library, '_component-map.json', overrides.componentMap ?? COMPONENT_MAP);

  const pages = overrides.pages ?? {
    'src/pages/gljive/gljiva-a.astro': GLJIVA_A_PAGE,
    'src/pages/gljive/gljiva-b.astro': GLJIVA_B_PAGE,
    'src/pages/[hub]/[slug].astro': HUB_ROUTE,
    'src/pages/usluge/[slug].astro': USLUGA_ROUTE,
  };
  for (const [rel, content] of Object.entries(pages)) write(project, rel, content);
  for (const [rel, content] of Object.entries(COMPONENT_FILES)) write(project, rel, content);

  writeJson(project, 'src/data/pages/gljiva-a.json', GLJIVA_A_DATA);
  writeJson(project, 'src/data/pages/gljiva-b.json', GLJIVA_B_DATA);
  writeJson(project, 'src/data/members/gljiva-c.json', {
    meta: { title: 'C' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-family-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    faq: { sectionId: 'faq', parseStatus: 'structured', component: 'comp-family-faq', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  });
  writeJson(project, 'src/data/members/gljiva-d.json', {
    meta: { title: 'D' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-family-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    faq: { sectionId: 'faq', parseStatus: 'structured', component: 'comp-family-faq', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  });
  writeJson(project, 'src/data/members/lokacija-x.json', {
    meta: { title: 'X' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-family-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    body: { sectionId: 'body', parseStatus: 'structured', component: 'comp-family-body', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  });
  writeJson(project, 'src/data/members/usluga-m.json', {
    meta: { title: 'M' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-alt-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    list: { sectionId: 'list', parseStatus: 'structured', component: 'comp-alt-list', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  });

  // checks 16-18 run inside the architecture CLI, whose --dist-root needs a
  // dist carrying a .build-origin.json matching the published build record.
  writeJson(project, '.build-published.json', { build_id: 'composition-page-map-test', built_root: 'dist' });
  writeJson(project, 'dist/.build-origin.json', { build_id: 'composition-page-map-test', built_root: 'dist' });
  write(project, 'dist/index.html', '<!doctype html><html></html>\n');

  if (!overrides.skipPageMap) {
    writeJson(project, '.page-map.json', overrides.pageMap ?? [
      { route: '/gljive/gljiva-a/', unit_id: 'gljiva-a', data_file: 'src/data/pages/gljiva-a.json', template: null, sources: ['src/pages/gljive/gljiva-a.astro'] },
      { route: '/gljive/gljiva-b/', unit_id: 'gljiva-b', data_file: 'src/data/pages/gljiva-b.json', template: null, sources: ['src/pages/gljive/gljiva-b.astro'] },
      { route: '/gljive/gljiva-c/', unit_id: 'gljiva-c', data_file: 'src/data/members/gljiva-c.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
      { route: '/gljive/gljiva-d/', unit_id: 'gljiva-d', data_file: 'src/data/members/gljiva-d.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
      { route: '/lokacije/lokacija-x/', unit_id: 'lokacija-x', data_file: 'src/data/members/lokacija-x.json', template: null, sources: ['src/pages/[hub]/[slug].astro'] },
      { route: '/usluge/usluga-m/', unit_id: 'usluga-m', data_file: 'src/data/members/usluga-m.json', template: null, sources: ['src/pages/usluge/[slug].astro'] },
    ]);
  }

  return { project, maps, library };
}

interface RunResult { status: number; output: string }

function runArchitecture(project: string, maps: string, library: string): RunResult {
  const result = spawnSync('node', [
    ARCH, project,
    '--composition-maps-path', maps,
    '--component-library-path', library,
    '--strict',
    '--dist-root', join(project, 'dist'),
  ], { encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

function runCoverage(project: string, maps: string, library: string): RunResult {
  const result = spawnSync('node', [
    COVERAGE,
    '--project-path', project,
    '--composition-maps-path', maps,
    '--component-library-path', library,
  ], { encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

// ---------------------------------------------------------------------------
// Criterion 1: the #483-shaped project reports no finding and check 16 warns
// on the shared route file's unchecked order.
// ---------------------------------------------------------------------------

test('criterion 1: #483-shaped project passes checks 16-18 and coverage; shared route order warned unchecked', () => {
  const { project, maps, library } = materialize();
  const arch = runArchitecture(project, maps, library);
  const checks = ['Check 16', 'Check 17', 'Check 18'];
  for (const name of checks) {
    const idx = arch.output.indexOf(`--- ${name}`);
    expect(idx, `${name} header missing:\n${arch.output}`).toBeGreaterThan(-1);
    const tail = arch.output.slice(idx);
    const blockEnd = tail.indexOf('\n--- Check');
    const block = blockEnd > 0 ? tail.slice(0, blockEnd) : tail;
    expect(block, `${name} reported a finding:\n${block}`).not.toContain('[FAIL]');
  }
  expect(arch.output).toContain('[WARN]');
  // The shared [hub]/[slug].astro file serves two families; its order is
  // reported unchecked, naming the route file and the families.
  expect(arch.output).toMatch(/\[hub\]\/\[slug\]\.astro/);

  const cov = runCoverage(project, maps, library);
  expect(cov.status, `coverage findings:\n${cov.output}`).toBe(0);
});

// ---------------------------------------------------------------------------
// #654: frontmatter holding '---' inside a string followed by a <Decoy /> tag
// is not body — Check 16 must see only the body's real component order. The
// usluga composition declares comp-decoy first; the page renders it nowhere,
// so parity must report a count mismatch, never pass on a frontmatter decoy.
// ---------------------------------------------------------------------------

test('#654: a decoy component tag inside frontmatter is not counted in render order', () => {
  const componentMap = JSON.parse(JSON.stringify(COMPONENT_MAP)) as typeof COMPONENT_MAP;
  (componentMap.components as Record<string, unknown>)['comp-decoy'] = {
    status: 'matched',
    astroComponent: 'decoys/Decoy.astro',
  };
  const uslugaWithDecoy = {
    $schema: 'template-composition-v1',
    templateType: 'usluga',
    pages: ['usluga-m'],
    contentArea: {
      sections: [
        { order: 1, component: 'comp-decoy', shape: 'hero', content_mapping: 'decoy' },
        { order: 2, component: 'comp-alt-hero', shape: 'hero', content_mapping: 'hero' },
        { order: 3, component: 'comp-alt-list', shape: 'list-items', content_mapping: 'list' },
      ],
    },
  };
  const uslugaDecoyRoute = `---
import AltHero from '../../components/sections/AltHero.astro';
import AltList from '../../components/sections/AltList.astro';
import Decoy from '../../components/decoys/Decoy.astro';
const summary = "a --- b";
const draft = "<Decoy />";
---
<html><body><AltHero {...Astro.props.hero} /><AltList {...Astro.props.list} /></body></html>
`;
  const { project, maps, library } = materialize({
    componentMap,
    compositionsTemplates: {
      gljiva: GLJIVA_FAMILY,
      lokacija: LOKACIJA_FAMILY,
      usluga: uslugaWithDecoy,
    },
    pages: {
      'src/pages/gljive/gljiva-a.astro': GLJIVA_A_PAGE,
      'src/pages/gljive/gljiva-b.astro': GLJIVA_B_PAGE,
      'src/pages/[hub]/[slug].astro': HUB_ROUTE,
      'src/pages/usluge/[slug].astro': uslugaDecoyRoute,
    },
  });
  write(project, 'src/components/decoys/Decoy.astro', '<aside />');

  const arch = runArchitecture(project, maps, library);
  const idx = arch.output.indexOf('--- Check 16');
  expect(idx, `Check 16 header missing:\n${arch.output}`).toBeGreaterThan(-1);
  const tail = arch.output.slice(idx);
  const blockEnd = tail.indexOf('\n--- Check');
  const block = blockEnd > 0 ? tail.slice(0, blockEnd) : tail;
  expect(block, `Check 16 must fail on the missing Decoy:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/usluga.*Render count mismatch|Render count mismatch.*usluga|usluga-m/);
});

// ---------------------------------------------------------------------------
// Criterion 2: deliberate breaks each produce their own named finding.
// ---------------------------------------------------------------------------

test('break: custom composition page with no page-map entry is a named finding', () => {
  const { project, maps, library } = materialize();
  const map = JSON.parse(readFileSync(join(project, '.page-map.json'), 'utf8')) as unknown[];
  writeJson(project, '.page-map.json', (map as Array<{ route: string }>).filter((e) => e.route !== '/gljive/gljiva-a/'));
  const arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-a.*page.?map|page.?map.*gljiva-a/i);

  const cov = runCoverage(project, maps, library);
  expect(cov.status).toBe(1);
  expect(cov.output).toMatch(/gljiva-a.*page.?map|page.?map.*gljiva-a/i);
});

test('break: page-map entry with zero or two src/pages sources is a named finding', () => {
  const { project, maps, library } = materialize();

  const zero = JSON.parse(readFileSync(join(project, '.page-map.json'), 'utf8')) as Array<Record<string, unknown>>;
  zero[0] = { ...zero[0], sources: ['src/data/pages/gljiva-a.json'] };
  writeJson(project, '.page-map.json', zero);
  let arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-a/);

  const two = JSON.parse(readFileSync(join(project, '.page-map.json'), 'utf8')) as Array<Record<string, unknown>>;
  two[0] = { ...two[0], sources: ['src/pages/gljive/gljiva-a.astro', 'src/pages/gljive/gljiva-b.astro'] };
  writeJson(project, '.page-map.json', two);
  arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-a/);
});

test('break: swapped section order on a custom page and a single-family route file is a named finding', () => {
  const { project, maps, library } = materialize();

  write(project, 'src/pages/gljive/gljiva-b.astro', `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import SectionBody from '../../components/sections/SectionBody.astro';
import data from '../../data/pages/gljiva-b.json';
---
<html><body><SectionBody {...data.sections.body} /><PhotoHero {...data.sections.hero} /></body></html>
`);
  let arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-b.*order|order.*gljiva-b/i);

  write(project, 'src/pages/gljive/gljiva-b.astro', GLJIVA_B_PAGE);
  write(project, 'src/pages/usluge/[slug].astro', `---
import AltHero from '../../components/sections/AltHero.astro';
import AltList from '../../components/sections/AltList.astro';
---
<html><body><AltList {...Astro.props.list} /><AltHero {...Astro.props.hero} /></body></html>
`);
  arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/usluga.*order|order.*usluga/i);
});

test('#749 item 8: an image-variant section on a shared file and a declared wrapper pass check 16', () => {
  const m = materializeShared(
    { 'shared-variant': SHARED_VARIANT_COMPOSITION, 'wrapped-page': WRAPPER_COMPOSITION },
    { 'src/pages/shared-variant.astro': SHARED_VARIANT_PAGE, 'src/pages/wrapped-page.astro': WRAPPER_PAGE },
    {
      'shared-variant': {
        meta: { title: 'Shared Variant' },
        sections: { body: { sectionId: 'body', parseStatus: 'structured', component: 'comp-shared', blocks: [] } },
      },
      'wrapped-page': PAGE_BODY_DATA('wrapped-page'),
    },
  );
  const arch = runArchitecture(m.project, m.maps, m.library);
  const block = check16Block(arch.output);
  expect(block, `Check 16 must not flag the shared-file variant import:\n${block}`).not.toContain('SharedSplit');
  expect(block, `Check 16 must not flag the declared wrapper import:\n${block}`).not.toContain('Sheet');
  expect(block, `Check 16 must pass for the variant and wrapper pages:\n${block}`).not.toMatch(/shared-variant|wrapped-page/);
});

test('#749 item 8: an import whose file has only unused map entries still reports extra', () => {
  const m = materializeShared(
    { 'bare-page': BARE_COMPOSITION },
    { 'src/pages/bare-page.astro': BARE_PAGE },
    { 'bare-page': PAGE_BODY_DATA('bare-page') },
  );
  const arch = runArchitecture(m.project, m.maps, m.library);
  const block = check16Block(arch.output);
  expect(block, `Check 16 must still flag a genuinely extra import:\n${block}`).toMatch(/extra imported component UnusedSplit/);
  expect(block).toMatch(/bare-page/);
});

test('break: extra section component imported in a page is a named finding', () => {
  const { project, maps, library } = materialize();
  write(project, 'src/pages/gljive/gljiva-b.astro', `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import SectionBody from '../../components/sections/SectionBody.astro';
import FamilyFaq from '../../components/sections/FamilyFaq.astro';
import data from '../../data/pages/gljiva-b.json';
---
<html><body><PhotoHero {...data.sections.hero} /><SectionBody {...data.sections.body} /><FamilyFaq {...data.sections.faq} /></body></html>
`);
  const arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-b.*(extra|FamilyFaq)|(extra|FamilyFaq).*gljiva-b/i);
});

test('break: custom page served only by a [param] route file is a named finding', () => {
  const { project, maps, library } = materialize();
  const map = JSON.parse(readFileSync(join(project, '.page-map.json'), 'utf8')) as Array<Record<string, unknown>>;
  map[0] = { ...map[0], sources: ['src/pages/[hub]/[slug].astro'] };
  writeJson(project, '.page-map.json', map);
  const arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  const idx = arch.output.indexOf('--- Check 18');
  expect(idx).toBeGreaterThan(-1);
  expect(arch.output.slice(idx)).toContain('[FAIL]');
  expect(arch.output.slice(idx)).toMatch(/gljiva-a/);
});

test('break: template member unit id with no page-map entry is a named finding', () => {
  const { project, maps, library } = materialize();
  const map = JSON.parse(readFileSync(join(project, '.page-map.json'), 'utf8')) as Array<Record<string, unknown>>;
  writeJson(project, '.page-map.json', map.filter((e) => e.unit_id !== 'lokacija-x'));
  const cov = runCoverage(project, maps, library);
  expect(cov.status).toBe(1);
  expect(cov.output).toMatch(/lokacija-x/);
});

test('break: import resolving to a same-named file in another folder, or to no file, is a named finding', () => {
  const { project, maps, library } = materialize();

  // Decoy: same file name, different folder — the endsWith folder match must reject it.
  write(project, 'src/pages/decoys/SectionBody.astro', '<section />');
  write(project, 'src/pages/gljive/gljiva-b.astro', `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import SectionBody from '../decoys/SectionBody.astro';
import data from '../../data/pages/gljiva-b.json';
---
<html><body><PhotoHero {...data.sections.hero} /><SectionBody {...data.sections.body} /></body></html>
`);
  let arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/gljiva-b.*comp-body|comp-body.*gljiva-b|gljiva-b.*SectionBody|SectionBody.*gljiva-b/i);

  write(project, 'src/pages/gljive/gljiva-b.astro', `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import SectionBody from '../missing/SectionBody.astro';
import data from '../../data/pages/gljiva-b.json';
---
<html><body><PhotoHero {...data.sections.hero} /><SectionBody {...data.sections.body} /></body></html>
`);
  arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/resolv/i);
});

test('break: section component needs-creation or absent from the component map is a named finding', () => {
  const needsCreation = JSON.parse(JSON.stringify(COMPONENT_MAP)) as typeof COMPONENT_MAP;
  (needsCreation.components as Record<string, { status: string }>)['comp-body'].status = 'needs-creation';
  let m = materialize({ componentMap: needsCreation });
  let arch = runArchitecture(m.project, m.maps, m.library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/comp-body/);

  const absent = JSON.parse(JSON.stringify(COMPONENT_MAP)) as typeof COMPONENT_MAP;
  delete (absent.components as Record<string, unknown>)['comp-body'];
  m = materialize({ componentMap: absent });
  arch = runArchitecture(m.project, m.maps, m.library);
  expect(arch.status).toBe(1);
  expect(arch.output).toMatch(/comp-body/);
});

// ---------------------------------------------------------------------------
// #758: member pages rendering a layout that imports the sections.
// ---------------------------------------------------------------------------

test('#758: a member page rendering a layout that imports the family sections passes checks 16-18', () => {
  const { project, maps, library } = memberProject(MEMBER_LAYOUT);
  const arch = runArchitecture(project, maps, library);
  for (const name of ['Check 16', 'Check 17', 'Check 18']) {
    const block = checkBlock(arch.output, name);
    expect(block, `${name} reported a finding:\n${block}`).not.toContain('[FAIL]');
  }
});

function mixedProject(): { project: string; maps: string; library: string; mixedPage: string; mixedLayout: string } {
  const mixedCustom = {
    $schema: 'composition-v1',
    slug: 'gljiva-f',
    page: '/gljive/gljiva-f/',
    pageType: 'CUSTOM',
    sections: [
      { order: 1, component: 'comp-hero', shape: 'hero', variant: 'image', content_source: 'hero' },
      { order: 2, component: 'comp-family-faq', shape: 'faq', content_source: 'faq' },
    ],
  };
  const mixedPage = `---
import PhotoHero from '../../components/heroes/HeroPhoto.astro';
import MixedLayout from '../../layouts/MixedLayout.astro';
import data from '../../data/pages/gljiva-f.json';
---
<html><body><PhotoHero {...data.hero} /><MixedLayout {...data} /></body></html>
`;
  const mixedData = {
    meta: { title: 'F' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    faq: { sectionId: 'faq', parseStatus: 'structured', component: 'comp-family-faq', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  };
  const mixedLayout = `---
import FamilyFaq from '../components/sections/FamilyFaq.astro';
---
<div><slot /><FamilyFaq {...Astro.props.faq} /></div>
`;
  const m = materialize({
    compositionsCustom: { 'gljiva-a': GLJIVA_A, 'gljiva-b': GLJIVA_B, 'gljiva-f': mixedCustom },
    pages: { ...DEFAULT_PAGES, 'src/pages/gljive/gljiva-f.astro': mixedPage },
    pageMap: [
      ...DEFAULT_PAGE_MAP,
      { route: '/gljive/gljiva-f/', unit_id: 'gljiva-f', data_file: 'src/data/pages/gljiva-f.json', template: 'src/layouts/MixedLayout.astro', sources: ['src/pages/gljive/gljiva-f.astro', 'src/data/pages/gljiva-f.json', 'src/layouts/MixedLayout.astro'] },
    ],
  });
  write(m.project, 'src/layouts/MixedLayout.astro', mixedLayout);
  writeJson(m.project, 'src/data/pages/gljiva-f.json', mixedData);
  return { ...m, mixedPage, mixedLayout };
}

test('#758: a mixed page with a direct section and a layout-owned section passes check 16', () => {
  const m = mixedProject();
  const arch = runArchitecture(m.project, m.maps, m.library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 reported a finding:\n${block}`).not.toContain('[FAIL]');
});

test('break #758: a mixed page rendering the layout FAQ before the direct hero fails check 16', () => {
  const { project, maps, library, mixedPage, mixedLayout } = mixedProject();
  const hero = '<PhotoHero {...data.hero} />';
  const layout = '<MixedLayout {...data} />';
  const faq = '<FamilyFaq {...Astro.props.faq} />';
  const wrappedPage = mixedPage.replace(`${hero}${layout}`, `<MixedLayout {...data}>${hero}</MixedLayout>`);
  const pageFile = 'src/pages/gljive/gljiva-f.astro';
  const layoutFile = 'src/layouts/MixedLayout.astro';

  write(project, pageFile, wrappedPage);
  expect(checkBlock(runArchitecture(project, maps, library).output, 'Check 16')).toContain('[PASS]');

  const reversedOrders = [
    { page: mixedPage.replace(`${hero}${layout}`, `${layout}${hero}`), layout: mixedLayout },
    { page: wrappedPage, layout: mixedLayout.replace(`<slot />${faq}`, `${faq}<slot />`) },
  ];
  for (const reversed of reversedOrders) {
    write(project, pageFile, reversed.page);
    write(project, layoutFile, reversed.layout);
    const block = checkBlock(runArchitecture(project, maps, library).output, 'Check 16');
    expect(block).toMatch(/gljiva-f: Order mismatch at position 1.*comp-hero.*FamilyFaq/);
  }
});

// A dedicated family holds the overflow section so the shared [hub] route
// keeps its own unmodified gljiva sections.
const OVERFLOW_FAMILY = {
  $schema: 'template-composition-v1',
  templateType: 'famoverflow',
  pages: ['gljiva-e'],
  contentArea: {
    sections: [
      { order: 1, component: 'comp-family-hero', shape: 'hero', content_mapping: 'hero' },
      { order: 2, component: 'comp-prose', shape: 'body-prose', content_mapping: 'prose', overflow: true, overflowStrategy: 'readmore' },
    ],
  },
};

/** Member gljiva-e renders MemberLayout importing FamilyHero and ProseBlock. */
function famOverflowProject(layout: string): { project: string; maps: string; library: string } {
  const m = materialize({
    compositionsTemplates: { gljiva: GLJIVA_FAMILY, lokacija: LOKACIJA_FAMILY, usluga: USLUGA_FAMILY, famoverflow: OVERFLOW_FAMILY },
    pages: { ...DEFAULT_PAGES, 'src/pages/gljive/gljiva-e.astro': MEMBER_PAGE },
    pageMap: [
      ...DEFAULT_PAGE_MAP,
      { route: '/gljive/gljiva-e/', unit_id: 'gljiva-e', data_file: 'src/data/members/gljiva-e.json', template: 'src/layouts/MemberLayout.astro', sources: ['src/pages/gljive/gljiva-e.astro', 'src/data/members/gljiva-e.json', 'src/layouts/MemberLayout.astro'] },
    ],
  });
  write(m.project, 'src/layouts/MemberLayout.astro', layout);
  writeJson(m.project, 'src/data/members/gljiva-e.json', {
    meta: { title: 'E' },
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-family-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
    prose: { sectionId: 'prose', parseStatus: 'structured', component: 'comp-prose', blocks: [{ shape: 'body-prose', intro: 'i', items: [], heading: '', content: 'c' }] },
  });
  return m;
}

const OVERFLOW_LAYOUT = `---
import FamilyHero from '../components/sections/FamilyHero.astro';
import ProseBlock from '../components/sections/SectionProse.astro';
---
<html><body><FamilyHero {...Astro.props.hero} /><ProseBlock {...Astro.props.prose} /></body></html>
`;

test('#758: a layout-owned overflow section passes check 17 through the layout scope, and missing markup fails it', () => {
  // The overflow markup lives in the layout body, which owns the section.
  const { project, maps, library } = famOverflowProject(OVERFLOW_LAYOUT.replace(
    '<ProseBlock {...Astro.props.prose} />',
    '<ProseBlock {...Astro.props.prose} /><div aria-expanded="false" aria-controls="prose-body">more</div>',
  ));

  let arch = runArchitecture(project, maps, library);
  let block = checkBlock(arch.output, 'Check 17');
  expect(block, `Check 17 reported a finding:\n${block}`).not.toContain('[FAIL]');

  // Without the markup anywhere in the section's scope, check 17 must report it.
  write(project, 'src/layouts/MemberLayout.astro', OVERFLOW_LAYOUT);
  arch = runArchitecture(project, maps, library);
  expect(checkBlock(arch.output, 'Check 16'), 'Check 16 must pass on the correct layout').not.toContain('[FAIL]');
  block = checkBlock(arch.output, 'Check 17');
  expect(block, `Check 17 must fail on the missing markup:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/comp-prose.*aria-expanded|aria-expanded.*comp-prose/);
});

test('#758: check 17 reads the section file the layout imports — markup only inside SectionProse.astro', () => {
  // The readmore markup lives only in the resolved section component file.
  const { project, maps, library } = famOverflowProject(OVERFLOW_LAYOUT);
  write(project, 'src/components/sections/SectionProse.astro', `---
const paragraphs = Astro.props.body ? Astro.props.body.split(/\\n\\n/) : [];
---
<section>{paragraphs.map((p: string) => <p>{p}</p>)}<button aria-expanded="false" aria-controls="prose-body">more</button></section>
`);

  let arch = runArchitecture(project, maps, library);
  let block = checkBlock(arch.output, 'Check 17');
  expect(block, `Check 17 must read markup from the section file the layout imports:\n${block}`).not.toContain('[FAIL]');

  // Removing the markup from the component file leaves none in scope.
  write(project, 'src/components/sections/SectionProse.astro', SECTION_PROSE);
  arch = runArchitecture(project, maps, library);
  expect(checkBlock(arch.output, 'Check 16'), 'Check 16 must pass on the correct layout').not.toContain('[FAIL]');
  block = checkBlock(arch.output, 'Check 17');
  expect(block, `Check 17 must fail on the missing markup:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/comp-prose.*aria-expanded|aria-expanded.*comp-prose/);
});

test('break #758: a layout missing a section import is a named finding', () => {
  const { project, maps, library } = memberProject(`---
import FamilyHero from '../components/sections/FamilyHero.astro';
---
<html><body><FamilyHero {...Astro.props.hero} /><FamilyFaq {...Astro.props.faq} /></body></html>
`);
  const arch = runArchitecture(project, maps, library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  // The hero is imported by the rendered layout; only the faq may be reported.
  expect(block).not.toContain('missing import for comp-family-hero');
  expect(block).toMatch(/gljiva.*missing import for comp-family-faq|missing import for comp-family-faq.*gljiva/i);
});

test('break #758: a layout rendering sections out of order is a named finding', () => {
  const { project, maps, library } = memberProject(`---
import FamilyHero from '../components/sections/FamilyHero.astro';
import FamilyFaq from '../components/sections/FamilyFaq.astro';
---
<html><body><FamilyFaq {...Astro.props.faq} /><FamilyHero {...Astro.props.hero} /></body></html>
`);
  const arch = runArchitecture(project, maps, library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/gljiva: (Order mismatch|Render count mismatch)/);
});

test('break #758: a layout imported but not rendered does not count as the page scope', () => {
  const { project, maps, library } = memberProject(MEMBER_LAYOUT, `---
import MemberLayout from '../../layouts/MemberLayout.astro';
import data from '../../data/members/gljiva-e.json';
---
<html><body><h1>gljiva-e</h1></body></html>
`);
  const arch = runArchitecture(project, maps, library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/missing import for comp-family-hero/);
});

test('break #758: a commented-out member layout does not supply section imports', () => {
  const page = MEMBER_PAGE.replace('<MemberLayout {...data} />', '<!-- <MemberLayout {...data} /> -->');
  const { project, maps, library } = memberProject(MEMBER_LAYOUT, page);
  const block = checkBlock(runArchitecture(project, maps, library).output, 'Check 16');
  expect(block).toContain('[FAIL]');
  expect(block).toContain('missing import for comp-family-hero');
  expect(block).toContain('missing import for comp-family-faq');
});

test('break #758: a layout with an extra section import is a named finding', () => {
  const { project, maps, library } = memberProject(`---
import FamilyHero from '../components/sections/FamilyHero.astro';
import FamilyFaq from '../components/sections/FamilyFaq.astro';
import FamilyBody from '../components/sections/FamilyBody.astro';
---
<html><body><FamilyHero {...Astro.props.hero} /><FamilyFaq {...Astro.props.faq} /></body></html>
`);
  const arch = runArchitecture(project, maps, library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/extra imported component FamilyBody|extra.*FamilyBody/i);
});

test('break #758: a correct layout with an unresolved page import still reports that import', () => {
  const { project, maps, library } = memberProject(MEMBER_LAYOUT, `---
import MemberLayout from '../../layouts/MemberLayout.astro';
import Broken from './missing/Broken.astro';
import data from '../../data/members/gljiva-e.json';
---
<MemberLayout {...data} />
`);
  const arch = runArchitecture(project, maps, library);
  const block = checkBlock(arch.output, 'Check 16');
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  // The broken page import is the only finding; the correct layout satisfies every section.
  expect(block).not.toContain('missing import');
  expect(block).toMatch(/import source not resolvable.*Broken\.astro|not resolvable/i);
});

test('break: composition maps path with no .page-map.json reports PAGE_MAP_MISSING from each check and coverage', () => {
  const { project, maps, library } = materialize({ skipPageMap: true });

  const arch = runArchitecture(project, maps, library);
  expect(arch.status).toBe(1);
  for (const name of ['Check 16', 'Check 17', 'Check 18']) {
    const idx = arch.output.indexOf(`--- ${name}`);
    expect(idx, `${name} header missing:\n${arch.output}`).toBeGreaterThan(-1);
    const tail = arch.output.slice(idx);
    const end = tail.indexOf('\n--- Check');
    const block = end > 0 ? tail.slice(0, end) : tail;
    expect(block, `${name} must report PAGE_MAP_MISSING:\n${block}`).toContain('PAGE_MAP_MISSING');
  }

  const cov = runCoverage(project, maps, library);
  expect(cov.status).toBe(1);
  expect(cov.output).toContain('PAGE_MAP_MISSING');
});

// ---------------------------------------------------------------------------
// #813: Check 16 reads real import declarations in the frontmatter. A default
// import and `{ default as X }` bind local X; `import * as X` binds local
// X.default; `import type` declarations and `type` specifiers bind nothing.
// A given composition maps path that does not exist fails checks 16 and 17
// instead of silently skipping.
// ---------------------------------------------------------------------------

/** Custom composition pinning the hero through its imageVariant (HeroPhoto.astro). */
const HERO_FORM_COMPOSITION = (slug: string) => ({
  $schema: 'composition-v1',
  slug,
  page: `/${slug}/`,
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-hero', shape: 'hero', variant: 'image', content_source: 'hero' },
  ],
});

const HERO_FORM_DATA = (slug: string) => ({
  meta: { title: slug },
  sections: {
    hero: { sectionId: 'hero', parseStatus: 'structured', component: 'comp-hero', eyebrow: 'E', heading: 'H', subheadline: 'S', blocks: [] },
  },
});

/** Custom composition pinning comp-body (SectionBody.astro). */
const BODY_FORM_COMPOSITION = (slug: string) => ({
  $schema: 'composition-v1',
  slug,
  page: `/${slug}/`,
  pageType: 'CUSTOM',
  sections: [
    { order: 1, component: 'comp-body', shape: 'body-prose', content_source: 'body' },
  ],
});

/** Page templates for the #813 forms; the hero is imported in a different shape each time. */
const FORM_PAGES: Record<string, string> = {
  'src/pages/form-mixed.astro': `---
import HeroPhoto, { type HeroVariant } from '../components/heroes/HeroPhoto.astro';
import { type AltListProps } from '../components/sections/AltList.astro';
import data from '../data/pages/form-mixed.json';
---
<html><body><HeroPhoto {...data.sections.hero} /></body></html>
`,
  'src/pages/form-multiline.astro': `---
import PhotoHero,
  { type HeroProps }
from '../components/heroes/HeroPhoto.astro';
import data from '../data/pages/form-multiline.json';
---
<html><body><PhotoHero {...data.sections.hero} /></body></html>
`,
  'src/pages/form-ns.astro': `---
import * as Ns from '../components/heroes/HeroPhoto.astro';
import data from '../data/pages/form-ns.json';
---
<html><body><Ns.default {...data.sections.hero} /></body></html>
`,
  'src/pages/form-named.astro': `---
import { default as RenamedBody } from '../components/sections/SectionBody.astro';
import data from '../data/pages/form-named.json';
---
<html><body><RenamedBody {...data.sections.body} /></body></html>
`,
  'src/pages/form-type-only.astro': `---
import type { BodyProps } from '../components/sections/SectionBody.astro';
import data from '../data/pages/form-type-only.json';
---
<html><body><BodyTag {...data.sections.body} /></body></html>
`,
  'src/pages/form-no-import.astro': `---
import data from '../data/pages/form-no-import.json';
---
<html><body><BodyTag {...data.sections.body} /></body></html>
`,
  'src/pages/form-broken-multi.astro': `---
import { default as Gone, AlsoGone } from '../components/sections/Nope.astro';
import data from '../data/pages/form-broken-multi.json';
---
<html><body><Gone {...data.sections.body} /></body></html>
`,
};

/** The #813 form pages appended onto the shared-file project shape. */
function formsProject(slugs: string[], pages: Record<string, string>) {
  const customs: Record<string, unknown> = {};
  const data: Record<string, unknown> = {};
  for (const slug of slugs) {
    const composition = slug === 'form-named' || slug.startsWith('form-type') || slug.startsWith('form-no') || slug.startsWith('form-broken')
      ? BODY_FORM_COMPOSITION(slug)
      : HERO_FORM_COMPOSITION(slug);
    customs[slug] = composition;
    data[slug] = composition.sections[0].component === 'comp-body' ? PAGE_BODY_DATA(slug) : HERO_FORM_DATA(slug);
  }
  return materializeShared(customs, pages, data);
}

test('#813: pages importing the component through mixed, multiline, namespace, and named-default forms pass check 16', () => {
  const slugs = ['form-mixed', 'form-multiline', 'form-ns', 'form-named'];
  const pages: Record<string, string> = {};
  for (const slug of slugs) pages[`src/pages/${slug}.astro`] = FORM_PAGES[`src/pages/${slug}.astro`];
  const m = formsProject(slugs, pages);

  const arch = runArchitecture(m.project, m.maps, m.library);
  const block = check16Block(arch.output);
  // The heading prints before the checker runs, so an absent slug alone cannot
  // prove the check completed — require its verdict line.
  expect(block, `Check 16 must complete with a verdict:\n${block}`).toMatch(/\[(PASS|FAIL)\]/);
  expect(block, `Check 16 must pass on the accepted forms:\n${block}`).toContain('[PASS]');
  for (const slug of slugs) {
    expect(block, `Check 16 must accept the import form on ${slug}:\n${block}`).not.toContain(slug);
  }
  expect(block, `Check 16 must not flag a type specifier as a component import:\n${block}`).not.toContain('AltListProps');
  expect(block, `Check 16 must not flag the namespace binding itself:\n${block}`).not.toContain('extra imported component Ns');
});

test('#813: a type-only component import, no component import, and a shared broken multi-binding fail check 16', () => {
  const slugs = ['form-type-only', 'form-no-import', 'form-broken-multi'];
  const pages: Record<string, string> = {};
  for (const slug of slugs) pages[`src/pages/${slug}.astro`] = FORM_PAGES[`src/pages/${slug}.astro`];
  const m = formsProject(slugs, pages);

  const arch = runArchitecture(m.project, m.maps, m.library);
  const block = check16Block(arch.output);
  expect(block, `Check 16 must fail:\n${block}`).toContain('[FAIL]');
  expect(block).toMatch(/form-type-only: missing import for comp-body/);
  expect(block).toMatch(/form-no-import: missing import for comp-body/);
  expect(block).toMatch(/form-broken-multi: missing import for comp-body/);
  // One unresolvable declaration binds two locals but reports its specifier once.
  expect((block.match(/Nope\.astro/g) ?? []).length, `Nope.astro must be reported exactly once:\n${block}`).toBe(1);
});

test('#813: a composition maps path that does not exist fails checks 16 and 17 naming the path; an absent flag still skips', () => {
  const { project, library } = materialize();
  const missingMaps = join(project, 'no-such-maps');

  const arch = runArchitecture(project, missingMaps, library);
  expect(arch.status, `run must fail:\n${arch.output}`).toBe(1);
  for (const name of ['Check 16', 'Check 17']) {
    const block = checkBlock(arch.output, name);
    expect(block, `${name} must fail:\n${block}`).toContain('[FAIL]');
    expect(block, `${name} must name the missing maps path:\n${block}`).toContain(missingMaps);
  }

  const skipped = spawnSync('node', [
    ARCH, project,
    '--component-library-path', library,
    '--strict',
    '--dist-root', join(project, 'dist'),
  ], { encoding: 'utf8' });
  const skippedOutput = `${skipped.stdout ?? ''}${skipped.stderr ?? ''}`;
  const block16 = checkBlock(skippedOutput, 'Check 16');
  expect(block16, `Check 16 without --composition-maps-path must skip:\n${block16}`).toContain('skipped');
  expect(block16).not.toContain('[FAIL]');
});

test('#813: typescript-resolve falls back to the site copy and throws when nothing carries typescript', () => {
  // A helper copied outside the framework has no framework node_modules in its
  // ancestors; the project's own install is the only resolvable copy. The
  // spawned bun script is the real gate runtime (verification-gates.ts uses
  // process.execPath): bun's require.resolve('typescript', {paths}) reaches
  // the install cache before the site copy, so the site copy must be selected
  // by the walk itself.
  const root = tmp();
  write(
    root,
    'architecture/typescript-resolve.js',
    readFileSync(join(import.meta.dir, '..', 'scripts', 'lib', 'architecture', 'typescript-resolve.js'), 'utf8'),
  );
  const site = join(root, 'site');
  write(site, 'node_modules/typescript/package.json', '{ "name": "typescript", "version": "6.0.3", "main": "./index.js" }\n');
  write(site, 'node_modules/typescript/index.js', 'module.exports = { version: "6.0.3-site" };\n');
  const probe = write(root, 'probe.cjs', `const h = require(process.argv[2] + '/architecture/typescript-resolve.js');
console.log('RESOLVED:' + h.resolveTypeScriptPath(process.argv[2] + '/site'));
console.log('VERSION:' + h.loadTypeScript(process.argv[2] + '/site').version);
try { h.resolveTypeScriptPath(process.argv[2] + '/bare'); console.log('NOTHREW'); } catch (e) { console.log('THREW'); }
`);

  const run = spawnSync(process.execPath, [probe, root], { encoding: 'utf8' });
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
  expect(output).toContain(`RESOLVED:${join(site, 'node_modules', 'typescript', 'index.js')}`);
  expect(output).toContain('VERSION:6.0.3-site');
  expect(output).toContain('THREW');
});

test('#813: typescript-resolve prefers the framework copy over the project copy', () => {
  const { resolveTypeScriptPath } = require('../scripts/lib/architecture/typescript-resolve.js') as {
    resolveTypeScriptPath: (projectPath: string) => string;
  };
  const { project } = materialize();
  // A site copy exists but the framework's own node_modules must win (paths: [__dirname, projectPath]).
  write(project, 'node_modules/typescript/package.json', '{ "name": "typescript", "version": "6.0.3", "main": "./index.js" }\n');
  write(project, 'node_modules/typescript/index.js', 'module.exports = {};\n');

  const resolved = resolveTypeScriptPath(project);
  expect(resolved.startsWith(project), `resolveTypeScriptPath must return the framework copy, got ${resolved}`).toBe(false);
  expect(resolved).toContain(join('node_modules', 'typescript'));
});
