/**
 * composition-spine test (section-content-authority brief-4, extended by
 * candidate-binding-check stages 2/3/5/10 and agent-content-extraction 6/7/11/12)
 *
 * End-to-end spine replay for consumer-keyed page-data over the 12-stage
 * page-content pipeline. The test owns stages 2 (composition), 3 (authority
 * normalization), 5 (design-time function check), 6 (page-data derivation),
 * 7 (derivation check), 10 (page assembly), 11 (fixture site
 * build) and 12 (rendered typed-payload coverage); every other stage
 * appears in the committed stages.json table as a labelled stand-in.
 *
 * - stage 3 runs the real dev-build-astro normalizer over the recorded
 *   stage-2 composition sections: authority unions, consumer IDs, per-edge
 *   consumer counts, consumer-required and collision failures
 * - stage 5 runs the real candidate-binding check (buildInventory +
 *   checkBinding) over the recorded composition for every pages[] member,
 *   plus in-test mutated-binding negative cases for each finding rule
 * - stage 2 replays the committed 'claude -p' recording of a real
 *   design-create-compositions run over the fixture family: dispatch,
 *   child tier pin, session argv
 * - stage 6 runs the real extract-template-family.ts derivation over the
 *   recorded stage-2 composition (binding vocabulary migrated to typed
 *   props on a tmp copy) and the fixture writer copy; the derived page data
 *   byte-equals the committed recordings/stage-10/inputs/page-data
 * - stage 7 runs the same script's --check mode: zero PAGE_DATA_MISFIT
 * - stage 10 replays the committed 'claude -p' recording of a real
 *   dev-assemble-batch run over the derived page data: output page
 *   normalizes the TEMPLATE envelope, reads each entry through
 *   sections[consumerId], gates the conditional section, and renders every
 *   typed-prop field
 * - stage 11 builds a fixture Astro site from the recorded stage-10 pages
 *   with the pinned repo Astro and publishes the dist through
 *   dist-root-binding's record contract
 * - stage 12 runs the real typed render-paragraph-coverage over the stage-11
 *   dist through inputs.dist_root, plus a mutated-build negative that drops
 *   one scalar
 * - pure replay: no network, no claude spawn, writes only under os.tmpdir
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { checkChildTier, type SessionRecord, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import { parseLogFacts } from '../infrastructure/log-facts';
import { loadWriterManifest } from '../../skills/_shared/scripts/family-membership';
import contentAuthority from '../../skills/dev-build-astro/scripts/lib/composition/content-authority.js';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';
import actionCheck from '../../skills/design-create-compositions/scripts/lib/action-check.js';
import distDir from '../../skills/dev-build-astro/scripts/lib/dist-dir.js';
import { runCoverage } from '../../skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core';
import * as yaml from 'js-yaml';

const { normalizeContentAuthority, consumerId } = contentAuthority as {
  normalizeContentAuthority: (section: Record<string, unknown>) => { kind: string; sources?: string[] };
  consumerId: (section: Record<string, unknown>, normalized: { kind: string; sources?: string[] }) => string;
};

const { checkActionSection } = actionCheck as {
  checkActionSection: (args: {
    section: Record<string, unknown>;
    binding: Binding;
    inventory: { units: unknown[] };
    page: { slug: string; routes?: string[]; route?: string | null };
    formsConfig?: { entries: Array<Record<string, unknown>>; intakeRoot?: string } | null;
    conditionResolved?: boolean;
    producer?: string;
  }) => { findings: Finding[]; unverified: Array<{ page: string; consumerId: string; action: string }> };
};

interface InventoryUnit {
  id: string;
  kind: string;
  source_ref: string;
  localId?: string;
  slug?: string;
  text?: string;
  href?: string;
  src?: string;
  cells?: string[];
  caption?: boolean;
  container?: string;
}

interface Binding {
  consumer_id?: string;
  sources?: string[];
  component?: string;
  props?: Record<string, { ref?: string | string[]; literal?: unknown } | unknown>;
  shown?: string[];
  outside?: Record<string, string>;
  shared_with?: (string | Binding)[];
}

interface Finding {
  page: string;
  consumerId: string;
  target: string;
  rule: string;
  producer: string;
}

type ComponentPropSpec = { required?: boolean; shape?: string; tsType?: string | null; itemFields?: string[] };
type ComponentProps = Record<string, ComponentPropSpec>;

const { buildInventory, checkBinding, loadComponentProps } = candidateBinding as {
  buildInventory: (normalizedSources: { id: string; markdown: string }[]) => {
    sources: string[];
    units: InventoryUnit[];
    relations: { kind: string; from: string; to: string }[];
  };
  checkBinding: (
    binding: Binding,
    inventory: { sources: string[]; units: InventoryUnit[]; relations: { kind: string; from: string; to: string }[] },
    componentProps: Record<string, ComponentPropSpec>,
    page: { slug: string; routes: string[] },
    options: {
      producer?: string;
      siblings?: Binding[];
      authority?: { consumerId?: string; component?: string; sources?: string[] };
      assetRoot?: string;
      assetExists?: (p: string) => boolean;
    },
  ) => Finding[];
  loadComponentProps: (astroSource: string) => ComponentProps | null;
};

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'composition-spine');
const STAGE2 = path.join(FIXTURES, 'recordings', 'stage-2');
const STAGE10 = path.join(FIXTURES, 'recordings', 'stage-10');
const STAGE10_DATA = path.join(STAGE10, 'inputs', 'page-data', 'services');
const FINALIZE = path.join(FIXTURES, 'recordings', 'finalize');
// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const STAGE2_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const STAGE10_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const WRITER_DIR = path.join(FIXTURES, 'family', 'content', 'writer');
const SERVICE_PAGES_DIR = path.join(WRITER_DIR, 'service-pages');
const BINDING_PRODUCER = 'design-create-compositions';

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function loadSession(recDir: string): SessionRecord {
  return readJson(path.join(recDir, 'session.json'));
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

function compositionSections(): Record<string, unknown>[] {
  const composition = readJson(path.join(STAGE2, 'output', 'templates', 'service.json'));
  return composition.contentArea.sections as Record<string, unknown>[];
}

// Stage-5 plumbing mirrors check-candidate-bindings.js: writer pages split on
// <!-- section: id --> markers, the <!-- METADATA --> tail and content before
// the first marker excluded; a page's inventory covers every writer source in
// the file; routes = writer frontmatter routes + member slug.
const SECTION_START = /^<!-- section: ([a-z0-9-]+) -->$/;
const SECTION_END = /^<!-- \/section -->$/;
const METADATA_BOUNDARY = '<!-- METADATA -->';

function walkMarkdown(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function writerPageSections(slug: string): Map<string, string> {
  const source = fs.readFileSync(path.join(SERVICE_PAGES_DIR, slug + '.md'), 'utf8').replace(/\r\n/g, '\n');
  const body = source.replace(/^---\n[\s\S]*?\n---\n/, '').split(METADATA_BOUNDARY)[0];
  const sections = new Map<string, string>();
  let currentId: string | null = null;
  let buffer: string[] = [];
  const flush = (): void => {
    if (currentId !== null) sections.set(currentId, buffer.join('\n'));
    buffer = [];
  };
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    const start = trimmed.match(SECTION_START);
    if (start) {
      flush();
      currentId = start[1] as string;
      continue;
    }
    if (SECTION_END.test(trimmed)) {
      flush();
      currentId = null;
      continue;
    }
    if (currentId !== null) buffer.push(line);
  }
  flush();
  return sections;
}

function writerPageRoute(slug: string): string | undefined {
  const file = path.join(SERVICE_PAGES_DIR, slug + '.md');
  if (!fs.existsSync(file)) return undefined;
  const fm = extractFrontmatter(fs.readFileSync(file, 'utf8')) as { route?: string };
  return typeof fm.route === 'string' && fm.route.length > 0 ? fm.route : undefined;
}

// Mirrors check-candidate-bindings.js iaRoutes: site-tree routes from the
// fixture architecture.md join writer frontmatter routes as the known set.
const IA_PATH = path.join(FIXTURES, 'family', 'ia', 'architecture.md');
function iaRoutes(iaPath: string): string[] {
  if (!fs.existsSync(iaPath)) return [];
  const source = fs.readFileSync(iaPath, 'utf8');
  const out = new Set<string>();
  for (const match of source.matchAll(/(?<![\w.])(\/[a-z0-9\-\/]*\/)\s*[|\)]/gi)) out.add(match[1]);
  for (const match of source.matchAll(/(?<![\w.])\/(?=[|\s])/g)) out.add('/');
  return [...out];
}

const KNOWN_ROUTES: string[] = [
  ...walkMarkdown(WRITER_DIR)
    .map((file) => (extractFrontmatter(fs.readFileSync(file, 'utf8')) as { route?: string }).route)
    .filter((route): route is string => typeof route === 'string' && route.length > 0),
  ...iaRoutes(IA_PATH),
];

function pageArg(slug: string): { slug: string; routes: string[] } {
  const routes = [...KNOWN_ROUTES, slug];
  const own = writerPageRoute(slug);
  if (own !== undefined) routes.push(own);
  return { slug, routes };
}

// The fixture component library ships real stub .astro components whose
// frontmatter Props interfaces are the contract the check validates against —
// the same files the Gate 12 CLI resolves through _component-map.json.
const FAMILY_DIR = path.join(FIXTURES, 'family');
const COMPONENT_MAP_PATH = path.join(FAMILY_DIR, 'component-library', '_component-map.json');
const COMPONENT_PROPS: Record<string, ComponentProps> = (() => {
  const map = readJson(COMPONENT_MAP_PATH) as { components: Record<string, { astroComponent?: string }> };
  const props: Record<string, ComponentProps> = {};
  for (const [id, entry] of Object.entries(map.components)) {
    if (typeof entry.astroComponent !== 'string') continue;
    const file = path.join(path.dirname(COMPONENT_MAP_PATH), entry.astroComponent);
    const loaded = fs.existsSync(file) ? loadComponentProps(fs.readFileSync(file, 'utf8')) : null;
    props[id] = loaded ?? {};
  }
  return props;
})();

function sectionConsumerId(section: Record<string, unknown>): string {
  return consumerId(section, normalizeContentAuthority(section) as { kind: string; sources?: string[] });
}

function sectionBinding(section: Record<string, unknown>): Binding | undefined {
  const binding = section.binding;
  return binding && typeof binding === 'object' && !Array.isArray(binding) ? (binding as Binding) : undefined;
}

function sectionActiveOnPage(section: Record<string, unknown>, pageSections: Map<string, string>): boolean {
  const normalized = normalizeContentAuthority(section) as { kind: string; sources?: string[] };
  if (normalized.kind !== 'writer') return true;
  if (section.conditional !== true) return true;
  return (normalized.sources as string[]).some((source) => pageSections.has(source));
}

// Mirrors check-candidate-bindings.js: siblings come from active sections
// sharing normalized writer sources (never self-reported shared_with), and
// every section passes its normalized authority (expected consumer, component
// and ordered sources) plus the family dir as the media asset root.
function checkPage(
  slug: string,
  options?: { sections?: Record<string, unknown>[]; pageSections?: Map<string, string> },
): Finding[] {
  const sections = options?.sections ?? compositionSections();
  const pageSections = options?.pageSections ?? writerPageSections(slug);
  const inventory = buildInventory(
    [...pageSections.entries()].map(([id, markdown]) => ({ id, markdown })),
  );
  const active = sections
    .filter((section) => sectionActiveOnPage(section, pageSections))
    .map((section) => {
      let normalized: { kind: string; sources?: string[] } | null = null;
      let consumer = 'unknown';
      try {
        normalized = normalizeContentAuthority(section) as { kind: string; sources?: string[] };
        consumer = consumerId(section, normalized);
      } catch { /* normalized stays null; consumer falls back to 'unknown' */ }
      return { section, normalized, consumer, binding: sectionBinding(section) };
    });
  const findings: Finding[] = [];
  for (const entry of active) {
    const binding = entry.binding;
    const consumer = binding?.consumer_id ?? entry.consumer;
    if (!binding) {
      findings.push({
        page: slug,
        consumerId: consumer,
        target: typeof entry.section.component === 'string' ? entry.section.component : 'section',
        rule: 'binding-missing',
        producer: BINDING_PRODUCER,
      });
      continue;
    }
    const siblings = active
      .filter((other) =>
        other !== entry &&
        entry.normalized !== null && entry.normalized.kind === 'writer' &&
        other.normalized !== null && other.normalized.kind === 'writer' &&
        (entry.normalized.sources as string[]).some((source) =>
          (other.normalized as { sources: string[] }).sources.includes(source)))
      .map((other) => other.binding)
      .filter((other): other is Binding => other !== undefined);
    findings.push(...checkBinding(
      binding,
      inventory,
      COMPONENT_PROPS[binding.component ?? ''] ?? {},
      pageArg(slug),
      {
        producer: BINDING_PRODUCER,
        siblings,
        authority: {
          consumerId: entry.consumer,
          component: typeof entry.section.component === 'string' ? entry.section.component : undefined,
          sources: entry.normalized && entry.normalized.kind === 'writer'
            ? entry.normalized.sources as string[]
            : [],
        },
        assetRoot: FAMILY_DIR,
      },
    ));
  }
  return findings;
}

function withSection(
  sections: Record<string, unknown>[],
  consumer: string,
  mutate: (section: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown>[] {
  return sections.map((section) => (sectionConsumerId(section) === consumer ? mutate(section) : section));
}

function mutatedSection(
  section: Record<string, unknown>,
  props: Record<string, unknown>,
): Record<string, unknown> {
  return { ...section, binding: { ...(section.binding as Binding), props } };
}

function hasFinding(findings: Finding[], match: Partial<Finding>): boolean {
  return findings.some((finding) =>
    (match.page === undefined || finding.page === match.page) &&
    (match.consumerId === undefined || finding.consumerId === match.consumerId) &&
    (match.rule === undefined || finding.rule === match.rule) &&
    (match.target === undefined || finding.target === match.target));
}

// Labelled stand-in coverage for the stages this test does not own (plan
// criterion 5): stages.json names every pipeline stage, its mode and its
// provenance. Stages 2, 3 and 10 are the asserted surfaces.
describe('stage table', () => {
  const stages = readJson(path.join(FIXTURES, 'stages.json')) as {
    pipeline: string;
    stages: { n: number; name: string; mode: string; provenance: string }[];
  };

  test('lists all 12 stages exactly once', () => {
    expect(stages.stages.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  test('owned stages are real, unowned stages are labelled stand-ins', () => {
    for (const s of stages.stages) {
      if ([2, 3, 5, 6, 7, 9, 10, 11, 12].includes(s.n)) {
        expect(['recording', 'real']).toContain(s.mode);
      } else {
        expect(s.mode).toBe('stand-in');
      }
      expect(typeof s.name).toBe('string');
      expect(s.name.length).toBeGreaterThan(0);
      expect(typeof s.provenance).toBe('string');
      expect(s.provenance.length).toBeGreaterThan(0);
    }
  });
});

// Stage 2 (composition) replay: one real design-create-compositions session
// recorded over the fixture family.
describe('stage 2: design-create-compositions recording', () => {
  const session = loadSession(STAGE2);

  test('records exactly one design-create-compositions dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('design-create-compositions');
    expect(fs.existsSync(path.join(STAGE2, 'handoff.json'))).toBe(true);
    expect(readJson(path.join(STAGE2, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('parent launch used the recorded model/effort with Skill allowlist', () => {
    expect(session.argv).toContain('claude-sonnet-5-5');
    expect(session.argv).toContain('medium');
    expect(session.argv).toContain('--allowedTools');
    expect(session.argv).toContain('Skill');
    expect(/consumer(-[a-z0-9]+)*$/.test(session.cwd)).toBe(true);
  });

  test('child transcript matches the pin it was recorded at', () => {
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(STAGE2) },
      STAGE2_PIN,
    );
    expect(tier.pass).toBe(true);
  });

  test('produced composition is template-composition-v1 service', () => {
    const composition = readJson(path.join(STAGE2, 'output', 'templates', 'service.json'));
    expect(composition.$schema).toBe('template-composition-v1');
    expect(composition.templateType).toBe('service');
    expect(composition.pages).toEqual(['plumbing', 'drain-cleaning']);
  });

  test('the recorded Stage 2 composition finishes successfully', () => {
    const log = fs.readFileSync(path.join(STAGE2, 'log.md'), 'utf8');
    expect(parseLogFacts(log, null).outcome).toBe('DONE');
  });

  test('every recorded section carries a contract-shaped binding', () => {
    const sections = compositionSections();
    for (const section of sections) {
      const binding = sectionBinding(section);
      expect(binding, 'section missing binding: ' + JSON.stringify(section)).toBeDefined();
      const normalized = normalizeContentAuthority(section) as { kind: string; sources?: string[] };
      expect(binding?.consumer_id).toBe(sectionConsumerId(section));
      expect(binding?.sources).toEqual(normalized.kind === 'writer' ? normalized.sources : []);
      expect(binding?.component).toBe(typeof section.component === 'string' ? section.component : undefined);
      expect(Array.isArray(binding?.shown)).toBe(true);
      // One props key per real rendered prop — no phantom source-claim props.
      const componentProps = COMPONENT_PROPS[typeof section.component === 'string' ? section.component : ''] ?? {};
      expect(Object.keys(componentProps).length, 'component props missing for ' + String(section.component))
        .toBeGreaterThan(0);
      for (const prop of Object.keys(binding?.props ?? {})) {
        expect(componentProps, 'phantom binding prop: ' + prop).toHaveProperty(prop);
      }
      const sources = new Set(binding?.sources ?? []);
      for (const value of Object.values(binding?.props ?? {})) {
        const isRef = !!value && typeof value === 'object' && (
          typeof (value as { ref?: unknown }).ref === 'string' ||
          (Array.isArray((value as { ref?: unknown }).ref) &&
            (value as { ref: unknown[] }).ref.every((entry) => typeof entry === 'string')));
        const isLiteral = !!value && typeof value === 'object' &&
          Object.prototype.hasOwnProperty.call(value, 'literal');
        expect(isRef || isLiteral).toBe(true);
        if (isRef) {
          const refs = (value as { ref: string | string[] }).ref;
          for (const ref of Array.isArray(refs) ? refs : [refs]) {
            expect(sources.has(ref.split('#')[0])).toBe(true);
          }
        }
      }
    }
    // Multi-source sections consume their sources through an ordered ref list
    // on a real prop.
    const serviceBody = sections.find((s) => sectionConsumerId(s) === 'service-body');
    const bodyProps = (serviceBody?.binding as Binding | undefined)?.props ?? {};
    expect(bodyProps.blocks).toEqual({ ref: ['intro', 'detail'] });
  });

  test('recorded vocabulary manifest is keyed by consumer IDs', () => {
    const manifest = readJson(path.join(STAGE2, 'output', '_vocabulary-manifest.json')) as {
      sections: Record<string, { canonicalDataKey?: string; source?: string }>;
    };
    const sections = compositionSections();
    const expected = sections.map((s) =>
      consumerId(s, normalizeContentAuthority(s) as { kind: string; sources?: string[] }),
    );
    for (const id of expected) {
      expect(manifest.sections[id]?.canonicalDataKey).toBe(id);
    }
    // No row may be keyed by a bare listed source of a multi-source or props-only section.
    const bareSources = new Set(
      sections.flatMap((s) => {
        const n = normalizeContentAuthority(s);
        return n.kind === 'writer' && (n.sources as string[]).length > 1
          ? (n.sources as string[])
          : [];
      }),
    );
    for (const key of Object.keys(manifest.sections)) {
      expect(bareSources.has(key)).toBe(false);
    }
  });
});

// Stage 3 (authority normalization): real normalizer over the recorded
// composition sections.
describe('stage 3: content-authority normalization', () => {
  const sections = compositionSections();
  const normalized = sections.map((s) => normalizeContentAuthority(s));
  const consumers = sections.map((s, i) => consumerId(s, normalized[i]));

  test('authority unions match the four declaration forms', () => {
    expect(normalized).toEqual([
      { kind: 'writer', sources: ['intro', 'detail'] },
      { kind: 'props-only' },
      { kind: 'writer', sources: ['extras', 'promise'] },
      { kind: 'writer', sources: ['cta'] },
    ]);
  });

  test('every section resolves a unique consumer ID', () => {
    expect(consumers).toEqual(['service-body', 'trust-stats', 'service-extras', 'cta']);
    expect(new Set(consumers).size).toBe(consumers.length);
  });

  test('per-edge consumer counts: writer edges 2+0+2+1, props-only edge zero', () => {
    const edgeCounts = sections.map((s, i) => {
      const n = normalized[i];
      return n.kind === 'writer' ? (n.sources as string[]).length : 0;
    });
    expect(edgeCounts).toEqual([2, 0, 2, 1]);
  });

  test('conditional combined section carries conditional: true', () => {
    const conditional = sections.filter((s) => s.conditional === true);
    expect(conditional.length).toBe(1);
    expect(consumerId(conditional[0], normalized[2])).toBe('service-extras');
  });

  test('multi-source and props-only sections require an explicit consumer', () => {
    const codeOf = (fn: () => unknown): string | undefined => {
      try { fn(); } catch (error) { return (error as { code?: string }).code; }
      return undefined;
    };
    const multiSource = { order: 9, content_mapping: ['a', 'b'] };
    const propsOnly = { order: 10, content_mapping: 'props' };
    expect(codeOf(() => consumerId(multiSource, normalizeContentAuthority(multiSource)))).toBe('CONSUMER_ID_REQUIRED');
    expect(codeOf(() => consumerId(propsOnly, normalizeContentAuthority(propsOnly)))).toBe('CONSUMER_ID_REQUIRED');
  });

  test('duplicate consumer across sections is detectable', () => {
    const first = { order: 11, content_mapping: 'x', consumer: 'dup' };
    const second = { order: 12, content_mapping: 'y', consumer: 'dup' };
    const ids = [
      consumerId(first, normalizeContentAuthority(first)),
      consumerId(second, normalizeContentAuthority(second)),
    ];
    expect(new Set(ids).size).toBeLessThan(ids.length);
  });
});

// Stage 5 (design-time function check): buildInventory + checkBinding over
// the recorded composition for every pages[] member, plus mutated-binding
// negative cases covering each finding rule. Call shape mirrors
// check-candidate-bindings.js (Gate 12): per-page inventory over all writer
// sources, siblings filtered by shared_with, fixture componentProps literal.
describe('stage 5: candidate-binding function check', () => {
  const PAGES = ['plumbing', 'drain-cleaning'];

  test('unmodified recording produces zero findings on every member page', () => {
    for (const slug of PAGES) {
      const findings = checkPage(slug);
      expect(findings, JSON.stringify(findings)).toEqual([]);
    }
  });

  test('crossed suffixed caption/image props bind nothing to document order (V11 P18)', () => {
    // The removed suffix pairing made caption1<->image1 pair on the name.
    // Cross-suffix claims now take the unclaimed-end arm only: every unit is
    // claimed here, so no finding.
    const inventory = buildInventory([{ id: 'gallery', markdown:
      '![First](/public/first.png)\n*First caption*\n![Second](/public/second.png)\n*Second caption*' }]);
    const crossed: Binding = {
      consumer_id: 'gallery', sources: ['gallery'], component: 'Gallery',
      props: {
        image1: { ref: 'gallery#image-ref-1' }, caption1: { ref: 'gallery#paragraph-2' },
        image2: { ref: 'gallery#image-ref-2' }, caption2: { ref: 'gallery#paragraph-1' },
      }, shown: ['image1', 'caption1', 'image2', 'caption2'],
    };
    expect(checkBinding(crossed, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('literal values are judged by shape, not prop name (#643)', () => {
    const inventory = buildInventory([]);
    const props: ComponentProps = { action: { shape: 'scalar' }, heading: { shape: 'scalar' } };
    // A component hook string on an action prop is not a declared link.
    const hook: Binding = {
      consumer_id: 'form', sources: [], component: 'Form',
      props: { action: { literal: 'shopify-cart-add' } }, shown: ['action'],
    };
    expect(checkBinding(hook, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    // A link-shaped literal on the same prop is a declared link target.
    const link: Binding = {
      consumer_id: 'form', sources: [], component: 'Form',
      props: { action: { literal: '/cart/add' } }, shown: ['action'],
    };
    const linkFindings: Finding[] = checkBinding(link, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(linkFindings.some((finding: Finding) =>
      finding.rule === 'unresolved-ref' && finding.target === 'action=/cart/add')).toBe(true);
    // A placeholder-shaped literal still fails on a non-action prop.
    const placeholder: Binding = {
      consumer_id: 'prose', sources: [], component: 'Prose',
      props: { heading: { literal: 'todo' } }, shown: ['heading'],
    };
    const placeholderFindings: Finding[] = checkBinding(placeholder, inventory, props,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(placeholderFindings.some((finding: Finding) => finding.rule === 'placeholder-target')).toBe(true);
  });

  test('an outside-source declaration covers an empty shown prop (criterion 4)', () => {
    const inventory = buildInventory([]);
    const props: ComponentProps = {
      heading: { shape: 'scalar' }, items: { shape: 'array' },
    };
    const declared: Binding = {
      consumer_id: 'catalog', sources: [], component: 'Catalog',
      props: { heading: { literal: 'Shop' }, items: { literal: [] } },
      shown: ['heading', 'items'],
      outside: { items: 'shopify-storefront' },
    };
    expect(checkBinding(declared, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    const undeclared: Binding = {
      consumer_id: 'catalog', sources: [], component: 'Catalog',
      props: { heading: { literal: 'Shop' }, items: { literal: [] } },
      shown: ['heading', 'items'],
    };
    expect(checkBinding(undeclared, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })
      .some((finding: Finding) => finding.rule === 'blank-shown' && finding.target === 'items')).toBe(true);
    const malformed: Binding = {
      consumer_id: 'catalog', sources: [], component: 'Catalog',
      props: { heading: { literal: 'Shop' }, items: { literal: [] } },
      shown: ['heading', 'items'],
      outside: { items: '' },
    };
    expect(checkBinding(malformed, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })
      .some((finding: Finding) => finding.rule === 'binding-invalid')).toBe(true);
  });

  test('dropping a price row leaves its units unbound', () => {
    const inventory = buildInventory([{ id: 'prices', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
    const binding: Binding = {
      consumer_id: 'prices', sources: ['prices'], component: 'Prices',
      props: { header: { ref: 'prices#table-row-1' }, first: { ref: 'prices#table-row-2' } },
      shown: ['header', 'first'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.some((finding: Finding) =>
      finding.rule === 'unbound-unit' && finding.target === 'prices#table-row-3')).toBe(true);
  });

  test('crossed service/price claims across props are claimed units (V11 P18)', () => {
    const inventory = buildInventory([{ id: 'pricing', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
    const binding: Binding = {
      consumer_id: 'pricing', sources: ['pricing'], component: 'Prices',
      props: {
        svc1: { ref: 'pricing#table-row-2.service' },
        price1: { ref: 'pricing#table-row-3.price' },
        svc2: { ref: 'pricing#table-row-3.service' },
        price2: { ref: 'pricing#table-row-2.price' },
      },
      shown: ['svc1', 'price1', 'svc2', 'price2'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.filter((finding: Finding) => finding.rule === 'broken-relation'),
      JSON.stringify(findings)).toEqual([]);
  });

  test('crossed full-row claims across suffixed props are claimed units (V11 P18)', () => {
    const inventory = buildInventory([{ id: 'prices', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
    const props: ComponentProps = loadComponentProps(
      'interface Props { header:string; service1:string; price1:string; service2:string; price2:string; }',
    ) as ComponentProps;
    const crossed: Binding = {
      consumer_id: 'prices', sources: ['prices'], component: 'Prices',
      props: {
        header: { ref: 'prices#table-row-1' },
        service1: { ref: 'prices#table-row-2' }, price1: { ref: 'prices#table-row-3' },
        service2: { ref: 'prices#table-row-3' }, price2: { ref: 'prices#table-row-2' },
      }, shown: ['service1', 'price1', 'service2', 'price2'],
    };
    expect(checkBinding(crossed, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] }), JSON.stringify(
      checkBinding(crossed, inventory, props, pageArg('plumbing'),
        { producer: BINDING_PRODUCER, siblings: [] }))).toEqual([]);
    const paired: Binding = { ...crossed, props: {
      header: { ref: 'prices#table-row-1' },
      service1: { ref: 'prices#table-row-2.service' }, price1: { ref: 'prices#table-row-2.price' },
      service2: { ref: 'prices#table-row-3.service' }, price2: { ref: 'prices#table-row-3.price' },
    } };
    expect(checkBinding(paired, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('separate unnumbered price destinations claim their units (V11 P18)', () => {
    const inventory = buildInventory([{ id: 'prices', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
    const binding: Binding = {
      consumer_id: 'prices', sources: ['prices'], component: 'Prices',
      props: {
        header: { ref: 'prices#table-row-1' },
        repair: { ref: 'prices#table-row-2.service' }, repairPrice: { ref: 'prices#table-row-3.price' },
        replace: { ref: 'prices#table-row-3.service' }, replacePrice: { ref: 'prices#table-row-2.price' },
      }, shown: ['repair', 'repairPrice', 'replace', 'replacePrice'],
    };
    expect(checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    expect(checkBinding({ consumer_id: 'prices', sources: ['prices'], component: 'Prices',
      props: { table: { ref: 'prices' } }, shown: ['table'] }, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('separate step props across props claim their units (V11 P18)', () => {
    const inventory = buildInventory([{ id: 'steps', markdown: '1. Isolate power\n2. Replace fuse' }]);
    const props: ComponentProps = loadComponentProps('interface Props { first:string; second:string; }') as ComponentProps;
    const reversed: Binding = {
      consumer_id: 'steps', sources: ['steps'], component: 'Steps',
      props: { first: { ref: 'steps#ordered-step-2' }, second: { ref: 'steps#ordered-step-1' } },
      shown: ['first', 'second'],
    };
    expect(checkBinding(reversed, inventory, props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    const ordered: Binding = {
      consumer_id: 'steps', sources: ['steps'], component: 'Steps',
      props: { steps: { ref: ['steps#ordered-step-1', 'steps#ordered-step-2'] } }, shown: ['steps'],
    };
    expect(checkBinding(ordered, inventory, { steps: { shape: 'array' } }, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('matching service/price prop suffixes pass', () => {
    const inventory = buildInventory([{ id: 'pricing', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | $50 |\n| Replace | $100 |' }]);
    const binding: Binding = {
      consumer_id: 'pricing', sources: ['pricing'], component: 'Prices',
      props: {
        header: { ref: 'pricing#table-row-1' },
        svc1: { ref: 'pricing#table-row-2.service' },
        price1: { ref: 'pricing#table-row-2.price' },
        svc2: { ref: 'pricing#table-row-3.service' },
        price2: { ref: 'pricing#table-row-3.price' },
      },
      shown: ['header', 'svc1', 'price1', 'svc2', 'price2'],
    };
    expect(checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  // price-cell-evidence: a row splits into service/price parts only when a
  // non-label cell holds digits directly beside a currency symbol or code
  // (leaf brief AC1-AC4, design 2a). Digits alone — dimensions, steel
  // grades, model codes — never create price parts.

  test('unpriced spec-table rows produce no price parts or price findings', () => {
    const inventory = buildInventory([{ id: 'specs', markdown:
      '| Property | Value |\n| --- | --- |\n| Length | 20,5 cm |\n| Steel | 1.4116 |\n' +
      '| Model | B5S |\n| Rating | 80 mm EUR certified |\n| $50 | Repair |\n| B5S |' }]);
    expect(inventory.units.some((unit: InventoryUnit) => unit.kind === 'table-row-part')).toBe(false);
    expect(inventory.relations.some((relation) => relation.kind === 'price-of')).toBe(false);
    const findings: Finding[] = checkBinding({
      consumer_id: 'specs', sources: ['specs'], component: 'Specs',
      props: { table: { ref: 'specs' } }, shown: ['table'],
    }, inventory, {}, pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings, JSON.stringify(findings)).toEqual([]);
  });

  test('currency-code and symbol-adjacent rows yield service and price parts', () => {
    const inventory = buildInventory([{ id: 'pricing', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | 50 EUR |\n| Replace | $100 |\n| Plan | 75 USD |' }]);
    const part = (row: number, part: string) =>
      inventory.units.find((unit: InventoryUnit) => unit.id === 'pricing#table-row-' + row + '.' + part);
    expect(part(2, 'service')?.text).toBe('Repair');
    expect(part(2, 'price')?.text).toBe('50 EUR');
    expect(part(3, 'service')?.text).toBe('Replace');
    expect(part(3, 'price')?.text).toBe('$100');
    expect(part(4, 'service')?.text).toBe('Plan');
    expect(part(4, 'price')?.text).toBe('75 USD');
    for (const row of [2, 3, 4]) {
      expect(inventory.relations.some((relation) => relation.kind === 'price-of' &&
        relation.from === 'pricing#table-row-' + row + '.service' &&
        relation.to === 'pricing#table-row-' + row + '.price')).toBe(true);
    }
  });

  test('crossed bindings over code-priced rows are claimed units (V11 P18)', () => {
    const inventory = buildInventory([{ id: 'pricing', markdown:
      '| Service | Price |\n| --- | --- |\n| Repair | 50 EUR |\n| Replace | 100 USD |' }]);
    const binding: Binding = {
      consumer_id: 'pricing', sources: ['pricing'], component: 'Prices',
      props: {
        svc1: { ref: 'pricing#table-row-2.service' },
        price1: { ref: 'pricing#table-row-3.price' },
        svc2: { ref: 'pricing#table-row-3.service' },
        price2: { ref: 'pricing#table-row-2.price' },
      },
      shown: ['svc1', 'price1', 'svc2', 'price2'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.filter((finding: Finding) => finding.rule === 'broken-relation'),
      JSON.stringify(findings)).toEqual([]);
  });

  test('a price ref on an unpriced row fails unresolved-ref', () => {
    const inventory = buildInventory([{ id: 'specs', markdown:
      '| Property | Value |\n| --- | --- |\n| Length | 20,5 cm |\n| Steel | 1.4116 |' }]);
    const binding: Binding = {
      consumer_id: 'specs', sources: ['specs'], component: 'Specs',
      props: { label: { ref: 'specs#table-row-1' }, price: { ref: 'specs#table-row-2.price' } },
      shown: ['label', 'price'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.some((finding: Finding) =>
      finding.rule === 'unresolved-ref' && finding.target === 'specs#table-row-2.price')).toBe(true);
  });

  test('a price ref on an unpriced row fails n1-unresolved when the source is shared', () => {
    const inventory = buildInventory([{ id: 'specs', markdown:
      '| Property | Value |\n| --- | --- |\n| Length | 20,5 cm |\n| Steel | 1.4116 |' }]);
    const sibling: Binding = {
      consumer_id: 'specs-sib', sources: ['specs'], component: 'SpecsSibling',
      props: { s: { ref: 'specs#table-row-1' } }, shown: ['s'],
    };
    const binding: Binding = {
      consumer_id: 'specs', sources: ['specs'], component: 'Specs',
      props: { label: { ref: 'specs#table-row-1' }, price: { ref: 'specs#table-row-2.price' } },
      shown: ['label', 'price'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [sibling] });
    // Shared source + dangling ref: n1-unresolved, never unresolved-ref. The
    // ref dangling (not the H3-slice check) is what fires it — proven by the
    // row staying unbound because no price part exists to claim.
    expect(findings.some((finding: Finding) =>
      finding.rule === 'n1-unresolved' && finding.target === 'specs#table-row-2.price')).toBe(true);
    expect(findings.some((finding: Finding) =>
      finding.rule === 'unresolved-ref' && finding.target === 'specs#table-row-2.price')).toBe(false);
    expect(findings.some((finding: Finding) =>
      finding.rule === 'unbound-unit' && finding.target === 'specs#table-row-2')).toBe(true);
  });

  test('reversed ordered steps fail broken-relation', () => {
    const inventory = buildInventory([{ id: 'steps', markdown:
      '1. Open the valve\n2. Tighten the joint\n3. Test the line' }]);
    // Distinct suffixed props claiming steps out of document order.
    const reversedProps: Binding = {
      consumer_id: 'steps', sources: ['steps'], component: 'Steps',
      props: {
        step1: { ref: 'steps#ordered-step-2' },
        step2: { ref: 'steps#ordered-step-1' },
        step3: { ref: 'steps#ordered-step-3' },
      },
      shown: ['step1', 'step2', 'step3'],
    };
    const reversedFindings: Finding[] = checkBinding(reversedProps, inventory, {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(reversedFindings, JSON.stringify(reversedFindings)).toEqual([]);
    // A single prop consuming a ref list in reversed order.
    const reversedList: Binding = {
      consumer_id: 'steps', sources: ['steps'], component: 'Steps',
      props: { steps: { ref: ['steps#ordered-step-3', 'steps#ordered-step-2', 'steps#ordered-step-1'] } },
      shown: ['steps'],
    };
    const listFindings: Finding[] = checkBinding(reversedList, inventory, {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(listFindings.some((finding: Finding) =>
      finding.rule === 'broken-relation' && finding.target === 'steps#ordered-step-2')).toBe(true);
    // Document order passes clean.
    const ordered: Binding = {
      consumer_id: 'steps', sources: ['steps'], component: 'Steps',
      props: { steps: { ref: ['steps#ordered-step-1', 'steps#ordered-step-2', 'steps#ordered-step-3'] } },
      shown: ['steps'],
    };
    expect(checkBinding(ordered, inventory, {}, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('a link CTA target without its label fails', () => {
    const binding: Binding = {
      consumer_id: 'cta', sources: [], component: 'Cta',
      props: { ctaHref: { literal: '/contact/' } }, shown: ['ctaHref'],
    };
    const findings: Finding[] = checkBinding(binding, buildInventory([]),
      { ctaHref: { required: true, shape: 'scalar' }, ctaText: { shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'blank-shown', consumerId: 'cta', target: 'ctaText' })).toBe(true);
  });

  test('negative: a dropped bound unit reports unbound-unit naming page and consumer', () => {
    const sections = withSection(compositionSections(), 'service-body', (section) => {
      const binding = section.binding as Binding;
      const kept = Object.fromEntries(
        Object.entries(binding.props ?? {}).flatMap(([prop, value]) => {
          const ref = (value as { ref?: string | string[] }).ref;
          const refs = Array.isArray(ref) ? ref : typeof ref === 'string' ? [ref] : [];
          const remaining = refs.filter((entry) => !entry.split('#')[0].includes('detail'));
          if (refs.length === remaining.length) return [[prop, value]];
          if (remaining.length === 0) return [];
          return [[prop, { ref: remaining.length === 1 ? remaining[0] : remaining }]];
        }),
      );
      return mutatedSection(section, kept);
    });
    const findings = checkPage('plumbing', { sections });
    expect(findings.some((f) =>
      f.rule === 'unbound-unit' && f.page === 'plumbing' && f.consumerId === 'service-body' &&
      f.target.startsWith('detail#'))).toBe(true);
  });

  test('negative: an emptied source reports blank-shown on that member page only', () => {
    // Pick the first shown prop bound by {ref} on a section active on
    // drain-cleaning, then empty that page's copy of the referenced source.
    const sections = compositionSections();
    const drainSections = writerPageSections('drain-cleaning');
    let mutated: { consumer: string; prop: string; source: string } | null = null;
    for (const section of sections) {
      if (!sectionActiveOnPage(section, drainSections)) continue;
      const binding = sectionBinding(section);
      if (!binding) continue;
      for (const prop of binding.shown ?? []) {
        const value = (binding.props ?? {})[prop];
        const ref = value && typeof value === 'object' ? (value as { ref?: string }).ref : undefined;
        if (typeof ref === 'string') {
          mutated = { consumer: binding.consumer_id ?? '', prop, source: ref.split('#')[0] };
          break;
        }
      }
      if (mutated) break;
    }
    expect(mutated, 'no shown prop bound by ref on the recording').not.toBeNull();
    drainSections.set((mutated as { source: string }).source, '');
    const drainFindings = checkPage('drain-cleaning', { pageSections: drainSections });
    expect(drainFindings.some((f) =>
      f.rule === 'blank-shown' && f.page === 'drain-cleaning' &&
      f.consumerId === (mutated as { consumer: string }).consumer &&
      f.target === (mutated as { prop: string }).prop)).toBe(true);
    expect(checkPage('plumbing')).toEqual([]);
  });

  test('CLI derives shared-source consumers without shared_with metadata', () => {
    const composition: { contentArea: { sections: Record<string, unknown>[] } } = readJson(
      path.join(STAGE2, 'output', 'templates', 'service.json'),
    );
    const sibling: Record<string, unknown> = structuredClone(composition.contentArea.sections[0]);
    const siblingBinding: Binding = sibling.binding as Binding;
    sibling.order = 5;
    sibling.consumer = 'duplicate-body';
    siblingBinding.consumer_id = 'duplicate-body';
    composition.contentArea.sections.push(sibling);
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-shared-source-'));
    try {
      const compositionPath: string = path.join(tmp, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath,
        WRITER_DIR,
        COMPONENT_MAP_PATH,
        FAMILY_DIR,
        IA_PATH,
        '--component-root', path.join(FAMILY_DIR, 'component-library'),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(1);
      expect(result.stdout).toContain('n1-unresolved');
      expect(result.stdout).toContain('service-body');
      expect(result.stdout).toContain('duplicate-body');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('negative: two bindings sharing a source without unique slices report n1-unresolved', () => {
    const sections = withSection(compositionSections(), 'service-body', (section) => {
      const binding = section.binding as Binding;
      const props = Object.fromEntries(
        Object.entries(binding.props ?? {}).filter(([, value]) => {
          const ref = (value as { ref?: string }).ref;
          return typeof ref !== 'string' || !ref.split('#')[0].includes('detail');
        }),
      );
      return {
        ...section,
        binding: {
          ...binding,
          props,
          shared_with: ['service-intro-sibling'],
        },
      };
    });
    const sibling: Binding = {
      consumer_id: 'service-intro-sibling',
      sources: ['intro'],
      component: 'comp-section-content',
      props: { content: { ref: 'intro' } },
      shown: ['content'],
    };
    const augmented = [...sections, { order: 99, component: 'comp-section-content', content_mapping: 'intro', consumer: 'service-intro-sibling', binding: sibling }];
    const findings = checkPage('plumbing', { sections: augmented });
    expect(findings.some((f) =>
      f.rule === 'n1-unresolved' && f.page === 'plumbing' && f.consumerId === 'service-body')).toBe(true);
  });

  test('negative: a non-array stats prop reports props-misfit', () => {
    const sections = withSection(compositionSections(), 'trust-stats', (section) => {
      const binding = section.binding as Binding;
      return mutatedSection(section, { ...binding.props, stats: { literal: 'not-an-array' } });
    });
    const findings = checkPage('plumbing', { sections });
    expect(hasFinding(findings, { rule: 'props-misfit', consumerId: 'trust-stats', target: 'stats' })).toBe(true);
  });

  test('writer links and CTA literals accept supported external destinations', () => {
    const destinations: string[] = [
      'tel:+12025551234', 'mailto:office@spine-plumbing.test', 'sms:+12025551234',
      'https://supplier-directory.test/reference', 'http://supplier-directory.test/reference',
    ];
    for (const destination of destinations) {
      const inventory = buildInventory([{ id: 'cta', markdown: `[Contact](${destination})` }]);
      const binding: Binding = {
        consumer_id: 'cta', sources: ['cta'], component: 'comp-section-cta',
        props: { body: { ref: 'cta' }, ctaText: { literal: 'Contact' }, ctaHref: { literal: destination } },
        shown: ['body', 'ctaText', 'ctaHref'],
      };
      expect(checkBinding(binding, inventory,
        { body: { shape: 'scalar' }, ctaHref: { required: true, shape: 'scalar' }, ctaText: { shape: 'scalar' } },
        pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] }), destination).toEqual([]);
    }
  });

  test('unsafe links and external media remain unresolved', () => {
    const destinations: string[] = ['javascript:alert(1)', 'data:text/plain,hello', '//example.com', '/../secret', 'tel:'];
    for (const destination of destinations) {
      const binding: Binding = {
        consumer_id: 'cta', sources: [], component: 'comp-section-cta',
        props: { ctaText: { literal: 'Contact' }, ctaHref: { literal: destination } },
        shown: ['ctaText', 'ctaHref'],
      };
      expect(checkBinding(binding, buildInventory([]),
        { ctaHref: { required: true, shape: 'scalar' }, ctaText: { shape: 'scalar' } },
        pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })
        .some((finding: Finding) => finding.rule === 'unresolved-ref'), destination).toBe(true);
    }
    expect(checkBinding({ consumer_id: 'image', sources: [], component: 'Photo',
      props: { src: { literal: 'https://example.com/photo.png' } }, shown: ['src'] },
      buildInventory([]), { src: { shape: 'scalar' } }, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })
      .some((finding: Finding) => finding.rule === 'unresolved-ref')).toBe(true);
  });

  test('negative: a non-route ctaHref literal reports unresolved-ref', () => {
    const sections = withSection(compositionSections(), 'cta', (section) => {
      const binding = section.binding as Binding;
      return mutatedSection(section, { ...binding.props, ctaHref: { literal: '/no-such-route/' } });
    });
    const findings = checkPage('plumbing', { sections });
    expect(hasFinding(findings, { rule: 'unresolved-ref', consumerId: 'cta', target: 'ctaHref=/no-such-route/' })).toBe(true);
  });

  test('negative: a literal ctaHref on a form-shaped CTA reports the fake-href unresolved-ref', () => {
    const ctaSection = compositionSections().find((section) => sectionConsumerId(section) === 'cta') as Record<string, unknown>;
    const binding = structuredClone(sectionBinding(ctaSection)) as Binding;
    binding.props = { ...(binding.props ?? {}), ctaHref: { literal: 'form-action' } };
    const inventory = buildInventory(
      [...writerPageSections('plumbing').entries()].map(([id, markdown]) => ({ id, markdown })),
    );
    const findings = checkBinding(
      binding,
      inventory,
      { ctaHref: {}, ctaText: {}, action: {}, submitLabel: {} },
      pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] },
    );
    expect(hasFinding(findings, { rule: 'unresolved-ref', consumerId: 'cta', target: 'ctaHref=form-action' })).toBe(true);
  });

  test('negative: a form CTA missing submit/action props reports blank-shown', () => {
    const binding: Binding = {
      consumer_id: 'cta', sources: [], component: 'Form',
      props: { heading: { literal: 'Contact us' } }, shown: ['heading'],
    };
    const findings = checkBinding(binding, buildInventory([]),
      {
        heading: { required: true, shape: 'scalar' },
        action: { required: true, shape: 'scalar' },
        submitLabel: { required: true, shape: 'scalar' },
      },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'blank-shown', target: 'action' })).toBe(true);
    expect(hasFinding(findings, { rule: 'blank-shown', target: 'submitLabel' })).toBe(true);
  });

  test('shown optional CTA label requires its optional target', () => {
    const props: ComponentProps = loadComponentProps('interface Props { ctaText?: string; ctaHref?: string; }') as ComponentProps;
    const labelOnly: Binding = {
      consumer_id: 'cta', sources: [], component: 'Cta',
      props: { ctaText: { literal: 'Book' } }, shown: ['ctaText'],
    };
    const findings: Finding[] = checkBinding(labelOnly, buildInventory([]), props,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'blank-shown', target: 'ctaHref' })).toBe(true);
    expect(checkBinding({ ...labelOnly, props: {
      ctaText: { literal: 'Book' }, ctaHref: { literal: '/contact/' },
    } }, buildInventory([]), props, pageArg('plumbing'),
    { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    expect(checkBinding({ ...labelOnly, props: {}, shown: [] }, buildInventory([]),
      props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('negative: a bare unresolvable ctaHref literal reports unresolved-ref', () => {
    const binding: Binding = {
      consumer_id: 'cta', sources: [], component: 'Cta',
      props: { ctaText: { literal: 'Book now' }, ctaHref: { literal: 'book-now' } },
      shown: ['ctaText', 'ctaHref'],
    };
    const findings = checkBinding(binding, buildInventory([]),
      { ctaText: { shape: 'scalar' }, ctaHref: { shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'unresolved-ref', target: 'ctaHref=book-now' })).toBe(true);
  });

  test('negative: a bound link CTA label without its href reports on the href', () => {
    const binding: Binding = {
      consumer_id: 'cta', sources: [], component: 'Cta',
      props: { ctaText: { literal: 'Book now' } }, shown: ['ctaText'],
    };
    const findings = checkBinding(binding, buildInventory([]),
      { ctaText: { shape: 'scalar' }, ctaHref: { required: true, shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.some((finding: Finding) =>
      finding.target === 'ctaHref' &&
      (finding.rule === 'blank-shown' || finding.rule === 'unresolved-ref'))).toBe(true);
  });

  test('ref-bound ctaHref resolves through the claimed link or text href', () => {
    const inventory = buildInventory([
      { id: 'cta', markdown: '## Book\n[Book now](/contact/)' },
      { id: 'dead', markdown: '## Dead end\n[Missing page](/no-such-route/)' },
    ]);
    // Claimed link unit whose href resolves.
    const good: Binding = {
      consumer_id: 'cta', sources: ['cta'], component: 'comp-section-cta',
      props: { headline: { ref: 'cta#book' }, ctaText: { literal: 'Book now' }, ctaHref: { ref: 'cta' } },
      shown: ['headline', 'ctaText', 'ctaHref'],
    };
    expect(checkBinding(good, inventory, COMPONENT_PROPS['comp-section-cta'] ?? {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
    // Claimed link unit whose href does not resolve.
    const bad: Binding = {
      consumer_id: 'dead', sources: ['dead'], component: 'comp-section-cta',
      props: { headline: { ref: 'dead#dead-end' }, ctaText: { literal: 'Missing' }, ctaHref: { ref: 'dead' } },
      shown: ['headline', 'ctaText', 'ctaHref'],
    };
    const findings = checkBinding(bad, inventory, COMPONENT_PROPS['comp-section-cta'] ?? {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.some((finding: Finding) => finding.rule === 'unresolved-ref')).toBe(true);
  });

  test('a ref list consumes multiple sources in order', () => {
    const inventory = buildInventory([
      { id: 'intro', markdown: '## Intro\nFirst copy.' },
      { id: 'detail', markdown: '## Detail\nSecond copy.' },
    ]);
    const binding: Binding = {
      consumer_id: 'body', sources: ['intro', 'detail'], component: 'comp-section-content',
      props: { blocks: { ref: ['intro', 'detail'] } }, shown: ['blocks'],
    };
    expect(checkBinding(binding, inventory, COMPONENT_PROPS['comp-section-content'] ?? {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('negative: binding identity, sources and ref membership report binding-invalid', () => {
    const inventory = buildInventory([{ id: 'intro', markdown: '## Intro\nCopy.' }]);
    const binding: Binding = {
      consumer_id: 'wrong', sources: [], component: 'not-the-component',
      props: { blocks: { ref: 'intro' } }, shown: ['blocks'],
    };
    const findings = checkBinding(binding, inventory,
      COMPONENT_PROPS['comp-section-content'] ?? {},
      pageArg('plumbing'), {
        producer: BINDING_PRODUCER,
        siblings: [],
        authority: { consumerId: 'body', component: 'comp-section-content', sources: ['intro'] },
      });
    expect(hasFinding(findings, { rule: 'binding-invalid', target: 'consumer_id=wrong' })).toBe(true);
    expect(hasFinding(findings, { rule: 'binding-invalid', target: 'component=not-the-component' })).toBe(true);
    expect(hasFinding(findings, { rule: 'binding-invalid', target: 'sources=[]' })).toBe(true);
    expect(hasFinding(findings, { rule: 'binding-invalid', target: 'ref=intro' })).toBe(true);
  });

  test('negative: a prop outside the component Props map reports props-misfit', () => {
    const inventory = buildInventory([
      { id: 'intro', markdown: '## Intro\nFirst copy.' },
      { id: 'detail', markdown: '## Detail\nSecond copy.' },
    ]);
    const binding: Binding = {
      consumer_id: 'body', sources: ['intro', 'detail'], component: 'comp-section-content',
      props: { blocks: { ref: 'intro' }, detail: { ref: 'detail' } }, shown: ['blocks'],
    };
    const findings = checkBinding(binding, inventory,
      COMPONENT_PROPS['comp-section-content'] ?? {},
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'props-misfit', target: 'detail' })).toBe(true);
  });

  test('negative: scalar Props types reject mismatched literals and values', () => {
    const misfitProps: Record<string, ComponentPropSpec> = {
      count: { shape: 'scalar', tsType: 'number' },
      label: { shape: 'scalar', tsType: 'string' },
      flag: { shape: 'scalar', tsType: 'boolean' },
    };
    const bad: Binding = {
      consumer_id: 'panel', sources: [], component: 'Panel',
      props: { count: { literal: 'many' }, label: { literal: { nested: true } }, flag: { literal: 'yes' } },
      shown: [],
    };
    const findings = checkBinding(bad, buildInventory([]), misfitProps,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(findings, { rule: 'props-misfit', target: 'count' })).toBe(true);
    expect(hasFinding(findings, { rule: 'props-misfit', target: 'label' })).toBe(true);
    expect(hasFinding(findings, { rule: 'props-misfit', target: 'flag' })).toBe(true);
    const good: Binding = {
      consumer_id: 'panel', sources: [], component: 'Panel',
      props: { count: { literal: 4 }, label: { literal: 'Weekend rate' }, flag: { literal: false } },
      shown: [],
    };
    expect(checkBinding(good, buildInventory([]), misfitProps,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('literal primitive types must match Props without coercion', () => {
    const props: ComponentProps = loadComponentProps(
      'interface Props { heading:string; count:number; enabled:boolean; }',
    ) as ComponentProps;
    const invalid: Binding = {
      consumer_id: 'scalar', sources: [], component: 'Scalar',
      props: { heading: { literal: 123 }, count: { literal: '42' }, enabled: { literal: 'false' } },
      shown: ['heading', 'count', 'enabled'],
    };
    const findings: Finding[] = checkBinding(invalid, buildInventory([]), props, pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    for (const prop of ['heading', 'count', 'enabled']) {
      expect(hasFinding(findings, { rule: 'props-misfit', target: prop })).toBe(true);
    }
    expect(checkBinding({ ...invalid, props: {
      heading: { literal: 'Ready' }, count: { literal: 0 }, enabled: { literal: false },
    } }, buildInventory([]), props, pageArg('plumbing'),
    { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('a literal "Word: text" heading or label is prose, never an unresolved ref', () => {
    const binding: Binding = {
      consumer_id: 'prose', sources: [], component: 'Prose',
      props: { heading: { literal: 'Dvojnica: muhara' }, label: { literal: 'Essential: $9/mo' } },
      shown: ['heading', 'label'],
    };
    expect(checkBinding(binding, buildInventory([]),
      { heading: { shape: 'scalar' }, label: { shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('prose and bad targets stay apart on the scheme boundary', () => {
    const proseLink = checkBinding({
      consumer_id: 'cta', sources: [], component: 'Cta',
      props: { ctaText: { literal: 'Contact' }, ctaHref: { literal: 'Dvojnica: muhara' } },
      shown: ['ctaText', 'ctaHref'],
    }, buildInventory([]),
      { ctaHref: { required: true, shape: 'scalar' }, ctaText: { shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(proseLink, { rule: 'unresolved-ref', target: 'ctaHref=Dvojnica: muhara' })).toBe(true);
    const bad = checkBinding({
      consumer_id: 'prose', sources: [], component: 'Prose',
      props: { heading: { literal: 'ftp:files' } }, shown: ['heading'],
    }, buildInventory([]),
      { heading: { shape: 'scalar' } },
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(bad, { rule: 'unresolved-ref', target: 'heading=ftp:files' })).toBe(true);
  });

  test('ref bindings skip literal shape judgment but keep real findings', () => {
    const props: ComponentProps = loadComponentProps(
      'interface Props { heading:string; season:Fact; items:Array<{name:string}>; count:number; ok:boolean; }',
    ) as ComponentProps;
    const inventory = buildInventory([
      { id: 'intro', markdown: '## Intro\nBody copy.' },
      { id: 'offers', markdown: '## Offers\nWinter plan.' },
    ]);
    const binding: Binding = {
      consumer_id: 'shape', sources: ['intro', 'offers'], component: 'Shape',
      props: {
        heading: { ref: 'intro' },
        season: { ref: 'intro' },
        items: { ref: 'offers' },
        count: { ref: 'offers' },
        ok: { ref: 'offers' },
      },
      shown: [],
    };
    const findings = checkBinding(binding, inventory, props,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings).toEqual([]);
    const dangling = checkBinding({
      consumer_id: 'shape', sources: ['intro', 'nosuch'], component: 'Shape',
      props: { season: { ref: 'nosuch' } }, shown: [],
    }, inventory, props, pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    expect(hasFinding(dangling, { rule: 'unresolved-ref', target: 'nosuch' })).toBe(true);
    expect(hasFinding(dangling, { rule: 'props-misfit', target: 'season' })).toBe(false);
  });

  test('literal wrong shapes still report props-misfit', () => {
    const props: ComponentProps = loadComponentProps(
      'interface Props { season:{name:string}; items:Array<{name:string}>; count:number; }',
    ) as ComponentProps;
    const bad: Binding = {
      consumer_id: 'shape', sources: [], component: 'Shape',
      props: {
        season: { literal: 'just text' },
        items: { literal: [{ name: '' }] },
        count: { literal: 'many' },
      },
      shown: [],
    };
    const findings = checkBinding(bad, buildInventory([]), props,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] });
    for (const prop of ['season', 'items', 'count']) {
      expect(hasFinding(findings, { rule: 'props-misfit', target: prop })).toBe(true);
    }
    const good: Binding = {
      consumer_id: 'shape', sources: [], component: 'Shape',
      props: {
        season: { literal: { name: 'Winter' } },
        items: { literal: [{ name: 'Sledding' }] },
        count: { literal: 3 },
      },
      shown: [],
    };
    expect(checkBinding(good, buildInventory([]), props,
      pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [] })).toEqual([]);
  });

  test('CLI rejects a numeric literal in the real stats heading string prop', () => {
    const composition: { contentArea: { sections: Record<string, unknown>[] } } = readJson(
      path.join(STAGE2, 'output', 'templates', 'service.json'),
    );
    const stats: Binding = composition.contentArea.sections[1].binding as Binding;
    stats.props = { ...stats.props, heading: { literal: 99 } };
    stats.shown = [...(stats.shown as string[]), 'heading'];
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-scalar-type-'));
    try {
      const compositionPath: string = path.join(tmp, 'service.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath, WRITER_DIR,
        path.join(FIXTURES, 'family', 'component-library', '_component-map.json'),
        path.join(FIXTURES, 'family'), IA_PATH,
        '--component-root', path.join(FAMILY_DIR, 'component-library'),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(1);
      expect(result.stdout).toContain('plumbing trust-stats props-misfit heading');
      expect(result.stdout).toContain('drain-cleaning trust-stats props-misfit heading');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('loadComponentProps parses real stubs and fails closed on unparseable source', () => {
    const sectionsDir = path.join(FAMILY_DIR, 'component-library', 'sections');
    const stats = loadComponentProps(fs.readFileSync(path.join(sectionsDir, 'SectionStats.astro'), 'utf8'));
    expect(stats).toEqual({
      heading: { required: false, shape: 'scalar', tsType: 'string' },
      stats: { required: true, shape: 'array', itemFields: ['value', 'label'], tsType: null },
      blocks: { required: false, shape: 'array', tsType: null },
    });
    const cta = loadComponentProps(fs.readFileSync(path.join(sectionsDir, 'SectionCta.astro'), 'utf8'));
    expect(cta).toEqual({
      headline: { required: true, shape: 'scalar', tsType: 'string' },
      body: { required: true, shape: 'scalar', tsType: 'string' },
      ctaText: { required: true, shape: 'scalar', tsType: 'string' },
      ctaHref: { required: true, shape: 'scalar', tsType: 'string' },
      blocks: { required: false, shape: 'array', tsType: null },
    });
    expect(loadComponentProps('---\nconst broken = {{{\n---\n')).toBeNull();
    expect(loadComponentProps('---\nconst x = 1;\n---\n<div/>')).toEqual({});
  });

  test('media values must exist beneath assetRoot after the prefix gate', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-assets-'));
    try {
      fs.mkdirSync(path.join(tmp, '.spec', 'shared'), { recursive: true });
      fs.writeFileSync(path.join(tmp, '.spec', 'shared', 'ok.png'), 'x');
      const missing: Binding = {
        consumer_id: 'hero', sources: [], component: 'Photo',
        props: { src: { literal: '/.spec/shared/missing.png' } }, shown: ['src'],
      };
      const missingFindings = checkBinding(missing, buildInventory([]), {},
        pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [], assetRoot: tmp });
      expect(hasFinding(missingFindings, {
        rule: 'unresolved-ref', target: 'src=/.spec/shared/missing.png',
      })).toBe(true);
      const present: Binding = {
        consumer_id: 'hero', sources: [], component: 'Photo',
        props: { src: { literal: '/.spec/shared/ok.png' } }, shown: ['src'],
      };
      expect(checkBinding(present, buildInventory([]), {},
        pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [], assetRoot: tmp })).toEqual([]);
      // Claimed image-ref units check their src the same way.
      const inventory = buildInventory([{ id: 'hero', markdown: '![Hero](/public/hero.png)' }]);
      const imageBinding: Binding = {
        consumer_id: 'hero', sources: ['hero'], component: 'Photo',
        props: { src: { ref: 'hero' } }, shown: ['src'],
      };
      const imageFindings = checkBinding(imageBinding, inventory, {},
        pageArg('plumbing'), { producer: BINDING_PRODUCER, siblings: [], assetRoot: tmp });
      expect(imageFindings.some((finding: Finding) =>
        finding.rule === 'unresolved-ref' && finding.target.includes('/public/hero.png'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('CLI reports props-unavailable for a missing astroComponent file', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-props-unavailable-'));
    try {
      fs.mkdirSync(path.join(tmp, 'components'), { recursive: true });
      const mapPath: string = path.join(tmp, 'components', '_component-map.json');
      fs.writeFileSync(mapPath, JSON.stringify({
        components: { 'comp-section-content': { status: 'matched', astroComponent: 'sections/NotThere.astro' } },
      }));
      const composition = {
        $schema: 'composition-v1',
        page: '/services/plumbing/',
        sections: [{
          order: 1,
          component: 'comp-section-content',
          content_source: 'intro',
          binding: {
            consumer_id: 'intro', sources: ['intro'], component: 'comp-section-content',
            props: { blocks: { ref: 'intro' } }, shown: ['blocks'],
          },
        }],
      };
      const compositionPath: string = path.join(tmp, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath, WRITER_DIR, mapPath, FAMILY_DIR, IA_PATH,
        '--component-root', path.dirname(mapPath),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(1);
      expect(result.stdout).toContain('props-unavailable');
      expect(result.stdout).toContain('comp-section-content:unreadable');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('CLI reports binding-invalid when binding identity disagrees with the section', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-binding-invalid-'));
    try {
      const composition = {
        $schema: 'composition-v1',
        page: '/services/plumbing/',
        sections: [{
          order: 1,
          component: 'comp-section-content',
          content_source: 'intro',
          binding: {
            consumer_id: 'wrong-consumer', sources: ['intro'], component: 'comp-section-content',
            props: { blocks: { ref: 'intro' } }, shown: ['blocks'],
          },
        }],
      };
      const compositionPath: string = path.join(tmp, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath, WRITER_DIR, COMPONENT_MAP_PATH, FAMILY_DIR, IA_PATH,
        '--component-root', path.join(FAMILY_DIR, 'component-library'),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(1);
      expect(result.stdout).toContain('binding-invalid');
      expect(result.stdout).toContain('consumer_id=wrong-consumer');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('CLI reports unresolved-ref for media absent beneath the asset root', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-asset-missing-'));
    try {
      const composition = {
        $schema: 'composition-v1',
        page: '/services/plumbing/',
        sections: [{
          order: 1,
          component: 'comp-section-content',
          content_source: 'intro',
          binding: {
            consumer_id: 'intro', sources: ['intro'], component: 'comp-section-content',
            props: { blocks: { ref: 'intro' }, image: { literal: '/public/no-such-image.png' } },
            shown: ['blocks', 'image'],
          },
        }],
      };
      const compositionPath: string = path.join(tmp, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify(composition));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath, WRITER_DIR, COMPONENT_MAP_PATH, FAMILY_DIR, IA_PATH,
        '--component-root', path.join(FAMILY_DIR, 'component-library'),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(1);
      expect(result.stdout).toContain('unresolved-ref');
      expect(result.stdout).toContain('/public/no-such-image.png');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('CLI prints an unmatched writer unit as EVIDENCE and exits clean (criterion 2)', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-evidence-'));
    try {
      const writerDir: string = path.join(tmp, 'writer');
      fs.mkdirSync(writerDir, { recursive: true });
      fs.writeFileSync(path.join(writerDir, 'plumbing.md'),
        '---\nslug: plumbing\nroute: /services/plumbing/\n---\n\n# Plumbing\n\n' +
        '<!-- section: intro -->\n## Intro\n\nKept line.\n\nDropped line.\n\n<!-- /section -->\n');
      const componentsDir: string = path.join(tmp, 'components');
      fs.mkdirSync(componentsDir, { recursive: true });
      fs.writeFileSync(path.join(componentsDir, 'CompSectionBody.astro'),
        'interface Props { heading: string; body: string; }');
      const mapPath: string = path.join(tmp, 'component-map.json');
      fs.writeFileSync(mapPath, JSON.stringify({
        components: { 'comp-section-body': { status: 'matched', astroComponent: 'components/CompSectionBody.astro' } },
      }));
      const compositionPath: string = path.join(tmp, 'composition.json');
      fs.writeFileSync(compositionPath, JSON.stringify({
        $schema: 'composition-v1',
        page: '/services/plumbing/',
        sections: [{
          order: 1,
          component: 'comp-section-body',
          content_source: 'intro',
          binding: {
            consumer_id: 'intro', sources: ['intro'], component: 'comp-section-body',
            props: {
              heading: { ref: 'intro#intro@heading' },
              body: { ref: 'intro#paragraph-2' },
            },
            shown: ['heading', 'body'],
          },
        }],
      }));
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
        compositionPath, writerDir, mapPath, tmp, '-', '--component-root', tmp,
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr + result.stdout).toBe(0);
      expect(result.stdout).toContain('EVIDENCE services/plumbing intro unbound-unit intro#paragraph-1');
      expect(result.stdout).not.toMatch(/^services\/plumbing /m);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// Stage 6 (page-data derivation): the real extract-template-family.ts runs
// over a tmp copy of the recorded stage-2 composition (binding vocabulary
// migrated to typed props on the copy; the committed recording stays
// untouched) plus the fixture writer copy. --members is a JSON array of
// unit_id strings; routes come from the writer manifest unit or frontmatter.
const EXTRACT_SCRIPT = path.join(ROOT, 'skills', 'dev-build-astro', 'scripts', 'extract-template-family.ts');
const DERIVED_PAGES = ['plumbing', 'drain-cleaning'];
const DERIVATION_WRITER = path.join(FIXTURES, 'family', 'content');

interface CompositionBindingSection {
  binding?: { props?: Record<string, unknown>; shown?: string[] };
}

// Committed typed-prop composition the recorded stage-10 handoff names:
// the stage-2 recording migrated (blocks -> items, headline -> heading).
// Stage 6 derives page data from these bytes and the byte-equality proof
// below keeps the committed file equal to the migration of the recording,
// so the captured assembly handoff and the derivation consume one
// composition.
const STAGE10_COMPOSITION = path.join(STAGE10, 'inputs', 'composition.json');

// Same migration as extract-template-family-spine.test.ts: the recorded
// stage-2 composition pins the pre-derivation binding vocabulary
// (blocks/headline props); the derivation consumes the typed-prop
// vocabulary (blocks -> items, headline -> heading).
function migratedServiceComposition(dir: string): string {
  const doc = readJson(path.join(STAGE2, 'output', 'templates', 'service.json')) as {
    contentArea?: { sections?: CompositionBindingSection[] };
  };
  for (const section of doc.contentArea?.sections ?? []) {
    const props = section.binding?.props;
    if (props === undefined) continue;
    for (const [from, to] of [['blocks', 'items'], ['headline', 'heading']] as const) {
      if (props[from] === undefined) continue;
      props[to] = props[from];
      delete props[from];
      if (Array.isArray(section.binding?.shown)) {
        section.binding.shown = section.binding.shown.map((name) => (name === from ? to : name));
      }
    }
  }
  const out = path.join(dir, 'migrated-service.json');
  fs.writeFileSync(out, JSON.stringify(doc, null, 2));
  return out;
}

// The derive script's fixed flag set minus mode: --check skips media-map
// and component-map reads; write mode needs both (sections without
// images[] declarations fold no media, so an empty media map is legal).
function extractionArgs(root: string, writer: string): string[] {
  const members = path.join(root, 'members.json');
  fs.writeFileSync(members, JSON.stringify(DERIVED_PAGES));
  return [
    EXTRACT_SCRIPT,
    '--family', 'services',
    '--composition', STAGE10_COMPOSITION,
    '--members', members,
    '--writer-manifest', path.join(writer, 'manifest.yaml'),
    '--writer', writer,
  ];
}

describe('stage 6: extract-template-family derivation', () => {
  test('committed stage-10 composition byte-equals the migrated stage-2 recording', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-composition-'));
    try {
      const committed: string = fs.readFileSync(STAGE10_COMPOSITION, 'utf8');
      const migrated: string = fs.readFileSync(migratedServiceComposition(tmp), 'utf8');
      expect(committed).toBe(migrated);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('derived page data byte-equals the committed stage-10 inputs', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-derive-'));
    try {
      const siteMediaMap = path.join(tmp, 'site-media-map.json');
      fs.writeFileSync(siteMediaMap, JSON.stringify({
        $schema: 'site-media-map-v1', entries: {}, video_groups: {}, files: {},
      }));
      const result = spawnSync('bun', [
        ...extractionArgs(tmp, DERIVATION_WRITER),
        '--site-media-map', siteMediaMap,
        '--component-map', COMPONENT_MAP_PATH,
        '--out', path.join(tmp, 'project'),
      ], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);
      for (const slug of DERIVED_PAGES) {
        const produced: string = fs.readFileSync(path.join(tmp, 'project', 'src', 'data', 'services', slug + '.json'), 'utf8');
        const committed: string = fs.readFileSync(path.join(STAGE10_DATA, slug + '.json'), 'utf8');
        expect(produced, slug + '.json').toBe(committed);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('committed inputs key entries by consumer ID under sections, conditional on plumbing only', () => {
    const plumbing = readJson(path.join(STAGE10_DATA, 'plumbing.json'));
    const drain = readJson(path.join(STAGE10_DATA, 'drain-cleaning.json'));
    for (const data of [plumbing, drain]) {
      expect(data.pageType).toBe('TEMPLATE');
      expect(typeof data.slug).toBe('string');
      expect(typeof data.route).toBe('string');
    }
    expect(Object.keys(plumbing.sections).sort()).toEqual(['cta', 'service-body', 'service-extras', 'trust-stats']);
    expect(Object.keys(drain.sections).sort()).toEqual(['cta', 'service-body', 'trust-stats']);
    for (const entry of [...Object.values(plumbing.sections), ...Object.values(drain.sections)]) {
      const record = entry as Record<string, unknown>;
      expect(typeof record.sectionId).toBe('string');
      expect(record.parseStatus).toBe('structured');
      expect(typeof record.component).toBe('string');
    }
    expect((plumbing.sections['service-body'].items as unknown[]).length).toBeGreaterThan(0);
    expect((drain.sections['service-body'].items as unknown[]).length).toBeGreaterThan(0);
    expect((plumbing.sections['trust-stats'].stats as unknown[]).length).toBeGreaterThan(0);
  });
});

// Stage 7 (derivation check): the same script's --check mode over the
// migrated composition and writer copy — no writes, no fold reads, zero
// PAGE_DATA_MISFIT.
describe('stage 7: extract-template-family --check', () => {
  test('the derivation re-runs clean in check mode', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-derive-check-'));
    try {
      const result = spawnSync('bun', [...extractionArgs(tmp, DERIVATION_WRITER), '--check'], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, (result.stderr ?? '') + (result.stdout ?? '')).toBe(0);
      expect(result.stderr ?? '').not.toContain('PAGE_DATA_MISFIT');
      expect(result.stdout ?? '').not.toContain('PAGE_DATA_MISFIT');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('check mode rejects a missing bound writer section', () => {
    const tmp: string = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-derive-misfit-'));
    try {
      const writer: string = path.join(tmp, 'content');
      fs.cpSync(DERIVATION_WRITER, writer, { recursive: true });
      const plumbing: string = path.join(writer, 'writer', 'service-pages', 'plumbing.md');
      const original: string = fs.readFileSync(plumbing, 'utf8');
      const marker = '<!-- section: intro -->';
      expect(original).toContain(marker);
      fs.writeFileSync(plumbing, original.replace(marker, '<!-- section: unbound-intro -->'));

      const result = spawnSync('bun', [...extractionArgs(tmp, writer), '--check'], { cwd: path.dirname(ROOT), encoding: 'utf8' });
      expect(result.status, result.stderr).toBe(1);
      expect(result.stderr).toMatch(/PAGE_DATA_MISFIT UNRESOLVED_CONTENT_SOURCE plumbing .*service-pages\/plumbing\.md:\d+ intro/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// Stage 10 (assembly) replay: one real dev-assemble-batch session; the
// produced template route joins page-data entries by consumer ID.
describe('stage 10: dev-assemble-batch recording', () => {
  const session = loadSession(STAGE10);
  // Route file per family (build-routes Q1): the SERVICE family's root rest
  // route file emits each member at its writer-manifest route.
  const page = fs.readFileSync(path.join(STAGE10, 'output', 'site', 'src', 'pages', '[...service].astro'), 'utf8');

  test('records exactly one dev-assemble-batch dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('dev-assemble-batch');
    expect(readJson(path.join(STAGE10, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('child transcript matches the pin it was recorded at', () => {
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(STAGE10) },
      STAGE10_PIN,
    );
    expect(tier.pass).toBe(true);
  });

  test('output page reads derived data through normalizePage and renders the scaffold components', () => {
    const normalizations: string = fs.readFileSync(path.join(spineBuild().project, NORMALIZE_TRACE), 'utf8');
    expect(normalizations.trim().split('\n').sort()).toEqual([...DERIVED_PAGES].sort());
    expect(page).toContain('../data/services/');
    expect(page).not.toContain('_approved');
    expect(page).toContain('../components/sections/');
    for (const component of ['SectionContent', 'SectionStats', 'SectionCta']) {
      expect(page).toContain(component);
    }
  });

  test('handoff names the root rest route file for the service family', () => {
    const handoff = readJson(path.join(STAGE10, 'handoff.json'));
    expect(handoff.work.items[0].output_path).toMatch(/\/site\/src\/pages\/\[\.\.\.service\]\.astro$/);
  });

  test('staged spec carries per-member writer routes', () => {
    const spec = yaml.load(fs.readFileSync(path.join(STAGE10, 'inputs', 'service-template.spec.yaml'), 'utf8')) as { members: Array<{ unit_id: string; route: string }> };
    expect(spec.members).toEqual([
      { unit_id: 'plumbing', route: '/services/plumbing' },
      { unit_id: 'drain-cleaning', route: '/services/drain-cleaning' },
    ]);
  });

  test('output route file uses getStaticPaths at the project-relative data depth', () => {
    // getStaticPaths is the Astro contract for a dynamic route; the data
    // import depth stays project-relative. Params construction, route
    // strings and member iteration stay model-chosen.
    expect(page).toMatch(/getStaticPaths/);
    expect(page).not.toContain('../../data/');
  });

  test('recorded inputs carry the derived TEMPLATE envelope for both pages', () => {
    const plumbing = readJson(path.join(STAGE10, 'inputs', 'page-data', 'services', 'plumbing.json'));
    const drain = readJson(path.join(STAGE10, 'inputs', 'page-data', 'services', 'drain-cleaning.json'));
    for (const data of [plumbing, drain]) {
      expect(data.pageType).toBe('TEMPLATE');
      expect(typeof data.sections).toBe('object');
    }
    expect(Object.keys(plumbing.sections).sort()).toEqual(['cta', 'service-body', 'service-extras', 'trust-stats']);
    expect(Object.keys(drain.sections).sort()).toEqual(['cta', 'service-body', 'trust-stats']);
    expect(plumbing.sections['trust-stats'].stats.length).toBeGreaterThan(0);
  });
});

// Finalize recording (receiving-contract-draft leaf, done-criterion 5): one
// real design-create-compositions finalize session captured through
// phase-capture (captureStage) on local-business-website's
// composition-maps-finalize phase. The handoff is the resolver draft's own,
// so the IA input is bound under ia_path and the run's Gate 0/Gate 12 IA
// reads prove the renamed input end to end. The criterion requires the
// recorded run to finish with the gates passing.
describe('finalize recording: receiving-contract run', () => {
  const recDir = FINALIZE;
  const content = path.join(FIXTURES, 'finalize-inputs', 'content');
  const componentRoot = path.dirname(COMPONENT_MAP_PATH);

  interface BashCall {
    type: 'tool_use';
    id: string;
    name: string;
    input: { command: string };
  }

  interface BashResult {
    type: 'tool_result';
    tool_use_id: string;
    is_error: boolean;
    content: string;
  }

  interface FinalizeEntry extends TranscriptEntry {
    message?: { model?: string; content?: (BashCall | BashResult)[] | string };
  }

  function recordedIaRead(iaPath: string): string {
    const relativeIaPath = iaPath.split('/deliverables/')[1];
    const entries: FinalizeEntry[] = transcriptEntries(recDir);
    const blocks: (BashCall | BashResult)[] = entries.flatMap((entry) =>
      Array.isArray(entry.message?.content) ? entry.message.content : [],
    );
    const call = blocks.find((block): block is BashCall =>
      block.type === 'tool_use' && block.name === 'Bash' &&
      block.input.command.includes('cat ') && block.input.command.includes(relativeIaPath),
    );
    if (!call) throw new Error('finalize transcript is missing the bound IA read: ' + iaPath);
    const result = blocks.find((block): block is BashResult =>
      block.type === 'tool_result' && block.tool_use_id === call.id,
    );
    if (!result) throw new Error('finalize transcript is missing the result for ' + call.id);
    expect(result.is_error, call.input.command).toBe(false);
    return result.content;
  }

  function withCompositions(check: (out: string) => void): void {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-finalize-'));
    try {
      fs.cpSync(path.join(STAGE2, 'output', 'templates'), path.join(out, 'templates'), { recursive: true });
      fs.cpSync(path.join(FIXTURES, 'finalize-inputs', 'custom'), path.join(out, 'custom'), { recursive: true });
      check(out);
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  }

  test('resolver draft resolved and wrote the dispatch handoff', () => {
    expect(fs.existsSync(path.join(recDir, 'draft-report.json'))).toBe(true);
    const report = readJson(path.join(recDir, 'draft-report.json'));
    expect(report.status).toBe('RESOLVED');
    expect(fs.existsSync(path.join(recDir, 'handoff.json'))).toBe(true);
  });

  test('drafted handoff binds ia_path, never the removed ia_pages alias', () => {
    const handoff = readJson(path.join(recDir, 'handoff.json'));
    expect(handoff.skill).toBe('design-create-compositions');
    expect(handoff.phase).toBe('composition-maps-finalize');
    expect(handoff.route).toBe('finalize');
    expect(handoff.inputs.ia_path).toMatch(/ia\/spine\.md$/);
    expect(handoff.inputs.ia_pages, 'the parsed-page alias must not be drafted').toBeUndefined();
    expect(handoff.inputs.component_map).toMatch(/_component-map\.json$/);
    expect(handoff.inputs.content_path).toBeDefined();
    expect(handoff.inputs.output_path).toBeDefined();
  });

  test('records exactly one design-create-compositions dispatch at the pin it was recorded at', () => {
    const session = loadSession(recDir);
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('design-create-compositions');
    const tier = checkChildTier(
      session.dispatches[0],
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(recDir) },
      readJson(path.join(recDir, 'meta.json')).session.expected_child,
    );
    expect(tier.pass).toBe(true);
  });

  test('Gate 0 read the IA file bound as ia_path and passed its assignment check', () => {
    const iaPath: string = readJson(path.join(recDir, 'handoff.json')).inputs.ia_path;
    expect(recordedIaRead(iaPath)).toMatch(/\| \/contact\/ \| CONTACT \| SECONDARY \|/);
    const manifest = path.join(content, 'manifest.yaml');
    expect(loadWriterManifest(manifest).units.map((unit) => unit.unit_id)).not.toContain('contact');
    withCompositions((out) => {
      const secondary = path.join(out, '_secondary-units.txt');
      fs.writeFileSync(secondary, '');
      const result = spawnSync('bun', [
        path.join(ROOT, 'skills', '_shared', 'scripts', 'family-membership.ts'),
        'check', '--compositions', out, '--writer-manifest', manifest, '--secondary', secondary,
      ], { encoding: 'utf8' });
      expect(result.status, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual({
        families: { service: ['drain-cleaning', 'plumbing'] },
        custom: ['home'],
        secondary: [],
        status: [],
      });
    });
  });

  test('the recorded run finishes with the gates passing', () => {
    const log = fs.readFileSync(path.join(recDir, 'output', 'log.md'), 'utf8');
    expect(parseLogFacts(log, null).outcome).toBe('DONE');
    withCompositions((out) => {
      for (const [file, flags] of [
        ['custom/home.json', []],
        ['templates/service.json', ['--component-library', path.join(componentRoot, '_component-library.html')]],
      ] as const) {
        const result = spawnSync('bun', [
          path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
          path.join(out, file), content, COMPONENT_MAP_PATH, FAMILY_DIR, IA_PATH,
          '--component-root', componentRoot, '--compositions', out,
          '--coverage-log', path.join(recDir, 'output', '_composition-notes.md'),
          '--business', path.join(FIXTURES, 'live', 'business'), ...flags,
        ], { encoding: 'utf8' });
        expect(result.status, result.stdout + result.stderr).toBe(0);
      }
    });
    expect(fs.existsSync(path.join(recDir, 'output', '_vocabulary-manifest.json'))).toBe(true);
  });
});

// Landing composition run (landing-composition leaf, done-criterion 2):
// one real composition walk (prep → batch compose → finalize) captured
// through phase-capture on the recorded landing copy. The recording names
// the copy recording it consumed, plans the base page CUSTOM and the legal
// pages SECONDARY on the offer routes, and Gates 0 + 12 pass on the output.
describe('landing recording: composition walk on recorded copy', () => {
  const recDir = path.join(FIXTURES, 'recordings', 'landing');

  test('the recording names the copy recording it consumed', () => {
    const meta = readJson(path.join(recDir, 'meta.json'));
    expect(meta.consumed_copy_recording).toBe('client-voice-spine/landing/happy');
    expect(meta.blueprint).toBe('landing-pages/advertising-landing-page');
    expect(meta.workspace).toBe('landing-pages');
  });

  test('prep resolved and planned the base page CUSTOM on the offer route', () => {
    const prepReport = readJson(path.join(recDir, 'prep', 'draft-report.json'));
    expect(prepReport.status).toBe('RESOLVED');
    const plan = fs.readFileSync(path.join(recDir, 'prep', 'output', '_composition-plan.yaml'), 'utf8');
    const parsed = yaml.load(plan) as {
      plan?: {
        custom_pages?: { pages?: { slug: string; url: string; content_file?: string }[] };
        template_types?: { count?: number };
        secondary_pages?: { pages?: string[] };
      };
    };
    const body = parsed.plan ?? {};
    const custom = body.custom_pages?.pages ?? [];
    expect(custom).toHaveLength(1);
    expect(custom[0]).toMatchObject({
      slug: 'landing-page',
      url: '/offer-a',
      content_file: 'landing-page.md',
    });
    expect(body.template_types?.count ?? 0).toBe(0);
    expect((body.secondary_pages?.pages ?? []).sort()).toEqual(['disclaimer', 'privacy-policy']);
  });

  test('the composed page is custom/landing-page.json on the offer route', () => {
    const composition = readJson(path.join(recDir, 'compose', 'output', 'custom', 'landing-page.json'));
    expect(composition.page).toBe('/offer-a');
    expect(composition.$schema).toBe('composition-v1');
    expect(Array.isArray(composition.sections) && composition.sections.length > 0).toBe(true);
  });

  test('landing components exist in the recorded producer map', () => {
    const producerMap = readJson(path.join(FIXTURES, '..', 'declared-surfaces', 'recordings', 'components', 'output', '_component-map.json'));
    const componentIds: Set<string> = new Set<string>(Object.keys(producerMap.components));
    const composition: { sections: { component: string }[] } = readJson(path.join(recDir, 'compose', 'output', 'custom', 'landing-page.json'));
    const missing: string[] = composition.sections.map((section) => section.component).filter((component) => !componentIds.has(component));
    expect(missing).toEqual([]);
  });

  test('finalize resolved and Gates 0 + 12 passed on the composition', () => {
    const report = readJson(path.join(recDir, 'finalize', 'draft-report.json'));
    expect(report.status).toBe('RESOLVED');
    expect(report.draft_handoff.inputs.landing_copy_path).toBeDefined();
    expect(report.draft_handoff.inputs.ia_path, 'landing runs draft no IA path').toBeUndefined();
    const notes = fs.readFileSync(path.join(recDir, 'finalize', 'output', '_composition-notes.md'), 'utf8');
    expect(notes).toContain('Family Assignment');
    expect(notes).toMatch(/Assignment check passed: YES/);
    expect(notes).toContain('Candidate Bindings');
    expect(notes).toMatch(/All candidate bindings pass: YES/);
    expect(notes).toMatch(/All action checks pass: YES/);
    expect(fs.existsSync(path.join(recDir, 'finalize', 'output', '_vocabulary-manifest.json'))).toBe(true);
  });

  test('each stage records one dispatch at the pin it was recorded at', () => {
    const meta: { sessions: { label: string; expected_child: { model: string; effort: string } }[] } = readJson(path.join(recDir, 'meta.json'));
    for (const [stage, skill] of [['prep', 'design-create-compositions'], ['compose', 'design-compose-batch'], ['finalize', 'design-create-compositions']] as const) {
      const stageDir = path.join(recDir, stage);
      const session = loadSession(stageDir);
      expect(session.dispatches.length).toBe(1);
      expect(session.dispatches[0].skill).toBe(skill);
      const tier = checkChildTier(
        session.dispatches[0],
        { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(stageDir) },
        meta.sessions.find((entry) => entry.label === stage)!.expected_child,
      );
      expect(tier.pass).toBe(true);
    }
  });
});

// Stage 9 (action-function check): the action-check layer over the same
// recorded stage-2 composition plus the flagged Gate 12/13 CLI. Mirrors
// check-candidate-bindings.js: the per-page inventory feeds
// checkActionSection per active section, and fragments come from the writer
// page's own heading slugs under its frontmatter route.
describe('stage 9: action-function check', () => {
  const PAGES = ['plumbing', 'drain-cleaning'];

  function checkActions(slug: string, sections?: Record<string, unknown>[]): {
    findings: Finding[];
    unverified: Array<{ page: string; consumerId: string; action: string }>;
  } {
    const pageSections = writerPageSections(slug);
    const inventory = buildInventory(
      [...pageSections.entries()].map(([id, markdown]) => ({ id, markdown })),
    );
    const findings: Finding[] = [];
    const unverified: Array<{ page: string; consumerId: string; action: string }> = [];
    for (const section of sections ?? compositionSections()) {
      const normalized = normalizeContentAuthority(section) as { kind: string; sources?: string[] };
      if (!sectionActiveOnPage(section, pageSections)) continue;
      const binding = sectionBinding(section);
      if (!binding) continue;
      const conditionResolved = section.conditional === true && normalized.kind === 'writer'
        ? (normalized.sources as string[]).some((source) => pageSections.has(source))
        : true;
      const result = checkActionSection({
        section,
        binding,
        inventory: inventory as { units: unknown[] },
        page: { ...pageArg(slug), route: writerPageRoute(slug) ?? null },
        conditionResolved,
        producer: BINDING_PRODUCER,
      });
      findings.push(...result.findings);
      unverified.push(...result.unverified);
    }
    return { findings, unverified };
  }

  test('unmodified recording produces no action findings and no UNVERIFIED records', () => {
    for (const slug of PAGES) {
      const result = checkActions(slug);
      expect(result.findings, JSON.stringify(result.findings)).toEqual([]);
      expect(result.unverified).toEqual([]);
    }
  });

  test('a cta-role section showing no action prop reports action-missing', () => {
    const sections = compositionSections().map((section) =>
      section.component === 'comp-section-cta'
        ? {
            ...section,
            binding: {
              ...(sectionBinding(section) as Binding),
              props: { headline: { ref: 'cta' } },
              shown: ['headline'],
            },
          }
        : section);
    const result = checkActions('plumbing', sections);
    expect(result.findings.some((finding) =>
      finding.rule === 'action-missing' && finding.consumerId === 'cta')).toBe(true);
  });

  test('a conditional cta-role section whose sources are present reports condition-resolved', () => {
    const sections = compositionSections().map((section) =>
      section.component === 'comp-section-cta'
        ? {
            ...section,
            conditional: true,
            content_mapping: 'cta',
            binding: {
              ...(sectionBinding(section) as Binding),
              props: { headline: { ref: 'cta' } },
              shown: ['headline'],
            },
          }
        : section);
    const result = checkActions('plumbing', sections);
    const finding = result.findings.find((entry) => entry.rule === 'action-missing');
    expect(finding?.target).toBe('cta-action condition-resolved');
  });

  test('a placeholder ctaHref literal fails placeholder-target', () => {
    const pageSections = writerPageSections('plumbing');
    const inventory = buildInventory(
      [...pageSections.entries()].map(([id, markdown]) => ({ id, markdown })),
    );
    const binding: Binding = {
      consumer_id: 'cta', sources: ['cta'], component: 'comp-section-cta',
      props: {
        headline: { ref: 'cta' },
        ctaText: { literal: 'Book' },
        ctaHref: { literal: 'TODO' },
      },
      shown: ['headline', 'ctaText', 'ctaHref'],
    };
    const findings: Finding[] = checkBinding(binding, inventory, COMPONENT_PROPS['comp-section-cta'],
      pageArg('plumbing'),
      { producer: BINDING_PRODUCER, siblings: [] });
    expect(findings.some((finding) => finding.rule === 'placeholder-target')).toBe(true);
  });

  test('flagged Gate 12/13 CLI emits no findings or UNVERIFIED on the recording', () => {
    const result = spawnSync('bun', [
      path.join(ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js'),
      path.join(STAGE2, 'output', 'templates', 'service.json'),
      path.join(FIXTURES, 'family', 'content'),
      path.join(FAMILY_DIR, 'component-library', '_component-map.json'),
      FAMILY_DIR,
      path.join(FAMILY_DIR, 'ia', 'architecture.md'),
      '--phone', '+1-555-0100',
      '--email', 'hello@spine-plumbing.test',
      '--component-root', path.join(FAMILY_DIR, 'component-library'),
    ], { encoding: 'utf8' });
    expect(result.status, result.stderr + result.stdout).toBe(0);
    expect(result.stdout.trim()).toBe('');
  });
});

// Stage 11 (fixture site build) + stage 12 (rendered typed-payload coverage)
// share one scaffold builder: a tmp Astro project from the committed
// stage11-site scaffold plus the recorded stage-10 pages and derived page-data,
// built with the pinned repo Astro and published through dist-root-binding.
// The real astro build runs once per process; the red lane mutates a copy of
// the built dist instead of compiling a second project.
const STAGE11_SCAFFOLD = path.join(FIXTURES, 'stage11-site');
const REPO_NODE_MODULES = path.resolve(ROOT, '..', 'node_modules');
const ASTRO_MJS = path.join(REPO_NODE_MODULES, 'astro', 'bin', 'astro.mjs');
const PAGE_MAP_WRITER = path.join(ROOT, 'skills', 'dev-build-astro', 'kit', 'pattern-page-map-writer.cjs');
const NORMALIZE_TRACE = 'normalized-pages.log';

interface SpineBuild {
  project: string;
  dist: string;
}

let spineBuildCache: SpineBuild | undefined;

function spineBuild(): SpineBuild {
  if (spineBuildCache !== undefined) return spineBuildCache;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage11-'));
  fs.cpSync(STAGE11_SCAFFOLD, tmp, { recursive: true });
  const readerDir: string = path.join(tmp, 'src', 'utils');
  const reader: string = path.join(readerDir, 'section-content.ts');
  const trace: string = path.join(tmp, NORMALIZE_TRACE);
  fs.writeFileSync(trace, '');
  // Record calls to the reader in the temporary build and preserve its result.
  fs.renameSync(reader, path.join(readerDir, 'section-content-original.ts'));
  fs.writeFileSync(reader, `
import { appendFileSync } from 'node:fs';
import { normalizePage as normalize, type Normalized } from './section-content-original';
export * from './section-content-original';

export function normalizePage<T extends object>(page: T): Normalized<T> {
  const normalized: Normalized<T> = normalize(page);
  appendFileSync(${JSON.stringify(trace)}, (page as T & { slug: string }).slug + '\\n');
  return normalized;
}
`);
  fs.mkdirSync(path.join(tmp, 'src', 'data', 'services'), { recursive: true });
  for (const slug of ['plumbing', 'drain-cleaning']) {
    const dataDest = path.join(tmp, 'src', 'data', 'services', slug + '.json');
    fs.mkdirSync(path.dirname(dataDest), { recursive: true });
    fs.copyFileSync(
      path.join(STAGE10, 'inputs', 'page-data', 'services', slug + '.json'),
      dataDest,
    );
  }
  // Route file per family (build-routes Q1): the recorded root rest file.
  const pageDest = path.join(tmp, 'src', 'pages', '[...service].astro');
  fs.mkdirSync(path.dirname(pageDest), { recursive: true });
  fs.copyFileSync(
    path.join(STAGE10, 'output', 'site', 'src', 'pages', '[...service].astro'),
    pageDest,
  );
  fs.symlinkSync(REPO_NODE_MODULES, path.join(tmp, 'node_modules'));
  const writer = Bun.spawnSync([process.execPath, PAGE_MAP_WRITER, tmp]);
  if (writer.exitCode !== 0) {
    throw new Error('page-map-writer failed: ' + writer.stderr.toString().trim());
  }
  const build = spawnSync('bun', [ASTRO_MJS, 'build', '--root', tmp], { cwd: tmp, encoding: 'utf8' });
  if (build.status !== 0) {
    throw new Error('astro build failed: ' + (build.stderr ?? '') + (build.stdout ?? ''));
  }
  // The build's recorded composition maps are an input to render coverage
  // (composition_maps_path); stage 12 reads binding.shown/consumer keys from
  // them, never from a filesystem search.
  const mapsDir = path.join(tmp, 'composition-maps', 'templates');
  fs.mkdirSync(mapsDir, { recursive: true });
  fs.copyFileSync(path.join(STAGE10, 'inputs', 'composition.json'), path.join(mapsDir, 'service.json'));
  const buildRecord = {
    site: 'https://example.com',
    base: '/',
    format: 'file',
    trailing_slash: 'never',
    built_root: 'dist',
    build_id: 'composition-spine-stage-11',
    built_at: new Date().toISOString(),
    routes: ['/services/plumbing/', '/services/drain-cleaning/'],
  };
  fs.writeFileSync(path.join(tmp, '.build-published.json'), JSON.stringify(buildRecord, null, 2) + '\n');
  fs.writeFileSync(path.join(tmp, 'dist', '.build-origin.json'), JSON.stringify(buildRecord, null, 2) + '\n');
  spineBuildCache = { project: tmp, dist: path.join(tmp, 'dist') };
  return spineBuildCache;
}

// The red lane's dropped scalar without a second compile: the rendered
// <dd>stat label</dd> elements are stripped from a copy of the built dist,
// producing the same dist bytes a mutated page source would build.
function droppedScalarBuild(): SpineBuild {
  const build = spineBuild();
  const dist = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage12-dist-')), 'dist');
  fs.cpSync(build.dist, dist, { recursive: true });
  for (const slug of ['plumbing', 'drain-cleaning']) {
    const htmlPath = path.join(dist, 'services', slug, 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');
    const stripped = html.replace(/<dd>[^<]*<\/dd>/g, '');
    if (stripped === html) {
      throw new Error('dropped-scalar build: rendered stat label markup not found in ' + htmlPath);
    }
    fs.writeFileSync(htmlPath, stripped);
  }
  return { project: build.project, dist };
}

interface SpineCoverageReport {
  status: string;
  checked_routes: string[];
  failed_routes: string[];
  skipped: Array<{ text: string; status: string }>;
  unclassified: string[];
  reports: Array<{
    route: string;
    status: string;
    missing_count: number;
    unclassified: string[];
    paragraphs: Array<{ text: string; status: string }>;
  }>;
}

function spineCoverage(build: SpineBuild): SpineCoverageReport {
  const producerHandoffPath = path.join(build.project, '.tmp', 'producer-handoff.json');
  const testVerifyHandoffPath = path.join(build.project, '.tmp', 'test-verify-handoff.json');
  const logPath = path.join(build.project, '.tmp', 'coverage-report.json');
  fs.mkdirSync(path.join(build.project, '.tmp'), { recursive: true });
  fs.writeFileSync(producerHandoffPath, JSON.stringify({
    inputs: { project_path: build.project, dist_root: build.dist },
    outputs: {},
  }));
  fs.writeFileSync(testVerifyHandoffPath, JSON.stringify({
    inputs: {
      phase_handoff_path: producerHandoffPath,
      dist_root: build.dist,
      composition_maps_path: path.join(build.project, 'composition-maps'),
    },
    outputs: { log_path: logPath },
  }));
  return runCoverage(testVerifyHandoffPath) as unknown as SpineCoverageReport;
}

// Synthetic labelled variations of the recorded spine: mutate a copy of the
// built project (page-data, composition map, page-map) and a copy of dist so
// the rendered bytes match the mutated producer output. No second astro
// build — the same overlay mechanism as droppedScalarBuild.
function spineVariant(mutate: (project: string, dist: string) => void): SpineBuild {
  const build = spineBuild();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spine-stage12-variant-'));
  const project = path.join(root, 'project');
  const dist = path.join(root, 'dist');
  fs.cpSync(build.project, project, { recursive: true });
  fs.cpSync(build.dist, dist, { recursive: true });
  mutate(project, dist);
  return { project, dist };
}

function plumbingDataPath(project: string): string {
  return path.join(project, 'src', 'data', 'services', 'plumbing.json');
}

function plumbingHtmlPath(dist: string): string {
  return path.join(dist, 'services', 'plumbing', 'index.html');
}

function readJsonFile<T = Record<string, unknown>>(file: string): T {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJsonFile(target: string, value: unknown): void {
  fs.writeFileSync(target, JSON.stringify(value, null, 2) + '\n');
}

function insertBeforeBodyEnd(htmlPath: string, fragment: string): void {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const index = html.lastIndexOf('</body>');
  if (index === -1) throw new Error('variant insert: no </body> in ' + htmlPath);
  fs.writeFileSync(htmlPath, html.slice(0, index) + fragment + html.slice(index));
}

describe('stage 11: fixture site build', () => {
  test('real astro build emits both service pages', () => {
    const build = spineBuild();
    for (const slug of ['plumbing', 'drain-cleaning']) {
      const html = path.join(build.dist, 'services', slug, 'index.html');
      expect(fs.existsSync(html), 'missing built page: ' + html).toBe(true);
      expect(fs.readFileSync(html, 'utf8').length).toBeGreaterThan(500);
    }
  }, 300000);

  test('dist publishes through the dist-root-binding record contract', () => {
    const build = spineBuild();
    const published = JSON.parse(fs.readFileSync(path.join(build.project, '.build-published.json'), 'utf8'));
    const origin = JSON.parse(fs.readFileSync(path.join(build.dist, '.build-origin.json'), 'utf8'));
    expect(published.build_id).toBe('composition-spine-stage-11');
    expect(origin.build_id).toBe(published.build_id);
    const { assertDistRoot } = distDir as {
      assertDistRoot: (projectPath: string, distRoot: string) => { distRoot?: string; error?: { code: string; message: string } };
    };
    const result = assertDistRoot(build.project, build.dist);
    expect(result.error, JSON.stringify(result.error)).toBeUndefined();
    expect(result.distRoot).toBe(build.dist);
  }, 300000);
});

describe('stage 12: rendered typed-payload coverage', () => {
  function statLabels(slug: string): string[] {
    const data = readJsonFile<{ sections: { 'trust-stats': { stats: { label: string }[] } } }>(
      path.join(STAGE10_DATA, slug + '.json'),
    );
    return data.sections['trust-stats'].stats.map(({ label }) => label).filter((label) => label.length >= 12);
  }

  test('typed payloads verify from built HTML through inputs.dist_root', () => {
    const report = spineCoverage(spineBuild());
    expect(report.status).toBe('pass');
    expect([...report.checked_routes].sort()).toEqual(['/services/drain-cleaning/', '/services/plumbing/']);
    expect(report.failed_routes).toEqual([]);
    // Derived item scalars under the prose floor legitimately skip.
    expect(report.skipped.every((s) => s.status === 'SKIPPED:BELOW_MIN_PROSE_CHARS' && s.text.length < 12)).toBe(true);
    const matched = report.reports.flatMap((route) =>
      route.paragraphs.filter((paragraph) => paragraph.status === 'MATCHED').map((paragraph) => paragraph.text));
    const labels: string[] = statLabels('plumbing');
    expect(labels.length).toBeGreaterThan(0);
    for (const text of ['Through roof', 'Replaced water heater New 50-gallon heater in a Harrison basement', ...labels]) {
      expect(matched, 'typed value missing from built HTML: ' + text).toContain(text);
    }
  }, 300000);

  test('a scalar the page drops turns the spine red', () => {
    const report = spineCoverage(droppedScalarBuild());
    expect(report.status).toBe('fail');
    expect([...report.failed_routes].sort()).toEqual(['/services/drain-cleaning/', '/services/plumbing/']);
    for (const route of ['/services/plumbing/', '/services/drain-cleaning/']) {
      const routeReport = report.reports.find((candidate) => candidate.route === route);
      const missing = (routeReport?.paragraphs ?? []).filter((paragraph) => paragraph.status === 'MISSING').map((paragraph) => paragraph.text);
      const labels: string[] = statLabels(route.split('/')[2]);
      expect(labels.some((label) => missing.includes(label)), 'missing stat label on ' + route).toBe(true);
    }
  }, 300000);

  // Synthetic variation (criterion 1): canonical SectionImage metadata
  // (slot, src, alt, source, treatment.*) classed asset — none of it is
  // expected copy, so no metadata field surfaces as a finding.
  test('synthetic: canonical image metadata reads as asset, not missing copy', () => {
    const report = spineCoverage(spineVariant((project) => {
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile<{ sections: Record<string, unknown> }>(dataFile);
      const extras = data.sections['service-extras'] as { images: unknown[] };
      extras.images = [{
        slot: 'gallery',
        src: '/public/heater.png',
        alt: 'Replaced water heater',
        source: 'composition',
        treatment: { objectFit: 'cover', aspectRatio: '4:3' },
        caption: 'New 50-gallon heater in a Harrison basement',
      }];
      writeJsonFile(dataFile, data);
    }));
    expect(report.status).toBe('pass');
    expect(report.failed_routes).toEqual([]);
    const findings = report.reports.flatMap((route) =>
      route.paragraphs.filter((paragraph) => paragraph.status !== 'MATCHED').map((paragraph) => paragraph.text));
    expect(report.unclassified).toEqual([]);
    expect(findings.some((text) => /composition|objectFit|aspectRatio/.test(text))).toBe(false);
  }, 300000);

  // Synthetic variation (criterion 2): a 'Label: body' typed value the
  // producer renders as two elements passes when both pieces are rendered,
  // and still fails when the body side is deleted — the relation is kept.
  test('synthetic: a label-body value rendered as two elements passes', () => {
    const report = spineCoverage(spineVariant((project, dist) => {
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile<{ sections: Record<string, unknown> }>(dataFile);
      const body = data.sections['service-body'] as { items: Array<Record<string, string>> };
      body.items.push({ service: 'Same-day service', price: 'Within 2 hours: parts stocked' });
      writeJsonFile(dataFile, data);
      insertBeforeBodyEnd(plumbingHtmlPath(dist),
        '<ul><li><span>Same-day service</span><span><span>Within 2 hours</span><span>parts stocked</span></span></li></ul>');
    }));
    expect(report.status).toBe('pass');
    expect(report.failed_routes).toEqual([]);
  }, 300000);

  test('synthetic: deleting the label-body body side still fails', () => {
    const report = spineCoverage(spineVariant((project, dist) => {
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile<{ sections: Record<string, unknown> }>(dataFile);
      const body = data.sections['service-body'] as { items: Array<Record<string, string>> };
      body.items.push({ service: 'Same-day service', price: 'Within 2 hours: parts stocked' });
      writeJsonFile(dataFile, data);
      insertBeforeBodyEnd(plumbingHtmlPath(dist),
        '<ul><li><span>Same-day service</span><span><span>Within 2 hours</span></span></li></ul>');
    }));
    expect(report.status).toBe('fail');
    const missing = report.reports.flatMap((route) =>
      route.paragraphs.filter((paragraph) => paragraph.status === 'MISSING').map((paragraph) => paragraph.text));
    expect(missing.some((text) => text.includes('parts stocked'))).toBe(true);
  }, 300000);

  // Synthetic variation (criterion 4): a component-specific prop the
  // composition records as shown under a noncanonical name is expected copy
  // through the composition layer even though no vocabulary path names it.
  test('synthetic: shown props under noncanonical names pass rendered and fail deleted', () => {
    const passReport = spineCoverage(spineVariant((project, dist) => {
      const mapFile = path.join(project, 'composition-maps', 'templates', 'service.json');
      const map = readJsonFile(mapFile);
      const sections = (map.contentArea as { sections: Array<Record<string, unknown>> }).sections;
      const extras = sections.find((section) => section.consumer === 'service-extras') as {
        binding: { shown: string[]; props: Record<string, unknown> };
      };
      extras.binding.shown.push('categoryLabel');
      extras.binding.props['categoryLabel'] = { literal: 'Fixture category label' };
      writeJsonFile(mapFile, map);
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile<{ sections: Record<string, unknown> }>(dataFile);
      (data.sections['service-extras'] as Record<string, unknown>)['categoryLabel'] = 'Fixture category label';
      writeJsonFile(dataFile, data);
      insertBeforeBodyEnd(plumbingHtmlPath(dist), '<div><span>Fixture category label</span></div>');
    }));
    expect(passReport.status).toBe('pass');
    expect(passReport.failed_routes).toEqual([]);

    const failReport = spineCoverage(spineVariant((project) => {
      const mapFile = path.join(project, 'composition-maps', 'templates', 'service.json');
      const map = readJsonFile(mapFile);
      const sections = (map.contentArea as { sections: Array<Record<string, unknown>> }).sections;
      const extras = sections.find((section) => section.consumer === 'service-extras') as {
        binding: { shown: string[]; props: Record<string, unknown> };
      };
      extras.binding.shown.push('categoryLabel');
      extras.binding.props['categoryLabel'] = { literal: 'Fixture category label' };
      writeJsonFile(mapFile, map);
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile<{ sections: Record<string, unknown> }>(dataFile);
      (data.sections['service-extras'] as Record<string, unknown>)['categoryLabel'] = 'Fixture category label';
      writeJsonFile(dataFile, data);
    }));
    expect(failReport.status).toBe('fail');
    const missing = failReport.reports.flatMap((route) =>
      route.paragraphs.filter((paragraph) => paragraph.status === 'MISSING').map((paragraph) => paragraph.text));
    expect(missing.some((text) => text.includes('Fixture category label'))).toBe(true);
  }, 300000);

  // Synthetic variation (criterion 5): secondary archetype prose — deleting
  // the rendered body of a nonindexable page fails through the same
  // projection, no composition needed for its prose keys.
  test('synthetic: deleted secondary archetype prose fails', () => {
    const variant = spineVariant((project, dist) => {
      const dataFile = path.join(project, 'src', 'data', 'pages', 'thank-you.json');
      fs.mkdirSync(path.dirname(dataFile), { recursive: true });
      writeJsonFile(dataFile, {
        meta: { title: 'Thank you' },
        hero: {
          eyebrow: 'Request received',
          title: 'Thank you for reaching out to our team.',
          lead: 'A specialist will contact you within one business day.',
        },
        block: {
          heading: 'What happens next after your request.',
          body: 'We review every message personally and respond as soon as possible.',
        },
      });
      const pageMap = readJsonFile<Array<Record<string, unknown>>>(path.join(project, '.page-map.json'));
      pageMap.push({
        route: '/thank-you/',
        unit_id: null,
        data_file: 'src/data/pages/thank-you.json',
        template: 'src/pages/thank-you.astro',
        sources: ['src/data/pages/thank-you.json', 'src/pages/thank-you.astro'],
      });
      writeJsonFile(path.join(project, '.page-map.json'), pageMap);
      fs.mkdirSync(path.join(dist, 'thank-you'), { recursive: true });
      fs.writeFileSync(path.join(dist, 'thank-you', 'index.html'),
        '<html><body><span>Request received</span>' +
        '<p>Thank you for reaching out to our team.</p>' +
        '<p>A specialist will contact you within one business day.</p>' +
        '<h2>What happens next after your request.</h2>' +
        '<p>We review every message personally and respond as soon as possible.</p></body></html>');
    });
    const passReport = spineCoverage(variant);
    expect(passReport.status).toBe('pass');

    const html = path.join(variant.dist, 'thank-you', 'index.html');
    fs.writeFileSync(html,
      '<html><body><span>Request received</span>' +
      '<p>Thank you for reaching out to our team.</p>' +
      '<p>A specialist will contact you within one business day.</p>' +
      '<h2>What happens next after your request.</h2></body></html>');
    const failReport = spineCoverage(variant);
    expect(failReport.status).toBe('fail');
    expect(failReport.failed_routes).toContain('/thank-you/');
  }, 300000);

  // Synthetic variation (criterion 6): a data field outside the copy
  // projection and classed as neither link, asset nor structure is reported
  // unclassified by path and fails the route — never silently dropped.
  test('synthetic: a field outside the copy projection reports unclassified by path', () => {
    const report = spineCoverage(spineVariant((project) => {
      const dataFile = plumbingDataPath(project);
      const data = readJsonFile(dataFile);
      data['slogan'] = 'Fixture-only unbound slogan';
      writeJsonFile(dataFile, data);
    }));
    expect(report.status).toBe('fail');
    const plumbingReport = report.reports.find((route) => route.route === '/services/plumbing/');
    expect(plumbingReport?.unclassified).toContain('slogan');
  }, 300000);

  test('synthetic: an unknown root object reports its nested unclassified field', () => {
    const report: SpineCoverageReport = spineCoverage(spineVariant((project: string) => {
      const dataFile: string = plumbingDataPath(project);
      const data: Record<string, unknown> = readJsonFile(dataFile);
      data.unmapped = { slogan: 'Unclassified nested copy' };
      writeJsonFile(dataFile, data);
    }));
    expect(report.status).toBe('fail');
    expect(report.unclassified).toContain('unmapped.slogan');
    expect(report.failed_routes).toContain('/services/plumbing/');
  }, 300000);

  test('synthetic: a shown literal CTA target stays a link rather than visible copy', () => {
    const report: SpineCoverageReport = spineCoverage(spineVariant((project: string) => {
      const mapFile: string = path.join(project, 'composition-maps', 'templates', 'service.json');
      const map: Record<string, unknown> = readJsonFile(mapFile);
      const sections: Array<{ binding: { consumer_id: string; props: Record<string, unknown> } }> =
        (map.contentArea as { sections: Array<{ binding: { consumer_id: string; props: Record<string, unknown> } }> }).sections;
      const cta: { binding: { consumer_id: string; props: Record<string, unknown> } } =
        sections.find((section) => section.binding.consumer_id === 'cta')!;
      cta.binding.props.ctaHref = { literal: '/contact/' };
      writeJsonFile(mapFile, map);
    }));
    expect(report.status).toBe('pass');
    expect(report.reports.flatMap((route) => route.paragraphs).some((paragraph) => paragraph.text === '/contact/')).toBe(false);
  }, 300000);
});

// ---------------------------------------------------------------------------
// component-loader (check-accuracy leaf): one state- and root-aware loader
// serves Gate 12 and the extracted-entries check. Entries resolve only when
// status is 'matched', under the component root the caller binds, never the
// map's folder. Every unreadable matched entry is a named props-unavailable
// finding, never a crash (#276).
// ---------------------------------------------------------------------------

const CHECK_BINDINGS_CLI = path.join(
  ROOT, 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js');
const COMPONENT_LIB_ROOT = path.join(FAMILY_DIR, 'component-library');
const REAL_COMPONENT_MAP = path.join(
  ROOT, 'hooks', 'tests', 'fixtures', 'declared-surfaces', 'recordings',
  'components', 'output', '_component-map.json');

interface CliRun { status: number | null; stdout: string; stderr: string }

function runCheckBindings(compositionPath: string, mapPath: string, componentRoot: string | null): CliRun {
  const args = [CHECK_BINDINGS_CLI, compositionPath, WRITER_DIR, mapPath, FAMILY_DIR, IA_PATH];
  if (componentRoot !== null) args.push('--component-root', componentRoot);
  const result = spawnSync('bun', args, { cwd: path.dirname(ROOT), encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

// Minimal custom composition binding one writer source to `componentId`.
// `bindingProps`/`shown` default to blocks, matching the `comp-*` stubs the
// other loader tests use; bound-root tests pass the stub's real prop names.
function writeLoaderComposition(
  dir: string,
  componentId: string,
  bindingProps: Record<string, unknown> = { blocks: { ref: 'intro' } },
  shown: string[] = ['blocks'],
): string {
  const composition = {
    $schema: 'composition-v1',
    page: '/services/plumbing/',
    sections: [{
      order: 1,
      component: componentId,
      content_source: 'intro',
      binding: {
        consumer_id: 'intro',
        sources: ['intro'],
        component: componentId,
        props: bindingProps,
        shown,
      },
    }],
  };
  const compositionPath = path.join(dir, 'composition.json');
  fs.writeFileSync(compositionPath, JSON.stringify(composition));
  return compositionPath;
}

let loaderMapSerial = 0;
function writeLoaderMap(dir: string, entries: Record<string, Record<string, unknown>>): string {
  loaderMapSerial += 1;
  const mapPath = path.join(dir, `_component-map-${loaderMapSerial}.json`);
  fs.writeFileSync(mapPath, JSON.stringify({ $schema: 'component-map-v1', components: entries }));
  return mapPath;
}

describe('component loader: state- and root-aware Props reads', () => {
  test('real producer map: needs-creation entries read no file (Gate 12 reaches verdict)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loader-real-map-'));
    try {
      // The recorded design-create-components map: every entry is
      // status needs-creation with astroComponent "" — the shape that
      // crashed Gate 12 with EISDIR in #276.
      const map = readJson(REAL_COMPONENT_MAP) as { components: Record<string, { status?: string; astroComponent?: string }> };
      for (const entry of Object.values(map.components)) {
        expect(entry.status).toBe('needs-creation');
        expect(entry.astroComponent).toBe('');
      }
      const compositionPath = writeLoaderComposition(tmp, 'comp-section-content');
      const run = runCheckBindings(compositionPath, REAL_COMPONENT_MAP, tmp);
      expect(run.stderr).toBe('');
      expect(run.status, run.stdout + run.stderr).toBe(0);
      expect(run.stdout.trim()).toBe('');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('inline entry with no separate file passes (no file read)', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loader-inline-'));
    try {
      // A nonexistent astroComponent value proves nothing is read for inline:
      // any read would be a missing file under the bound root.
      const mapPath = writeLoaderMap(tmp, {
        'comp-section-content': { status: 'inline', astroComponent: 'sections/NeverWritten.astro' },
      });
      const compositionPath = writeLoaderComposition(tmp, 'comp-section-content');
      const run = runCheckBindings(compositionPath, mapPath, tmp);
      expect(run.stderr).toBe('');
      expect(run.status, run.stdout + run.stderr).toBe(0);
      expect(run.stdout).not.toContain('props-unavailable');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('matched unreadable entries are named findings, never crashes', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loader-matched-bad-'));
    try {
      fs.mkdirSync(path.join(tmp, 'components', 'DirEntry.astro'), { recursive: true });
      const cases: { name: string; entry: Record<string, unknown> }[] = [
        { name: 'empty', entry: { status: 'matched', astroComponent: '' } },
        { name: 'directory', entry: { status: 'matched', astroComponent: 'DirEntry.astro' } },
        { name: 'missing', entry: { status: 'matched', astroComponent: 'sections/Gone.astro' } },
      ];
      for (const { name, entry } of cases) {
        const mapPath = writeLoaderMap(tmp, { 'comp-loader-target': entry });
        const compositionPath = writeLoaderComposition(tmp, 'comp-loader-target');
        const run = runCheckBindings(compositionPath, mapPath, path.join(tmp, 'components'));
        expect(run.status, name + ': ' + run.stdout + run.stderr).toBe(1);
        expect(run.stderr, name + ': a crash leaks to stderr').toBe('');
        expect(run.stdout, name).toContain('props-unavailable');
        expect(run.stdout, name).toContain('comp-loader-target:unreadable');
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('matched entries resolve flat and category-relative under the bound root', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loader-roots-'));
    try {
      const sharedRoot = path.join(tmp, 'src', 'components');
      const offerRoot = path.join(tmp, 'src', 'offers', 'spring', 'components');
      fs.mkdirSync(sharedRoot, { recursive: true });
      fs.mkdirSync(path.join(offerRoot, 'sections'), { recursive: true });
      fs.writeFileSync(path.join(sharedRoot, 'FlatCta.astro'),
        '---\ninterface Props { headline: string }\n---\n<div>{Astro.props.headline}</div>\n');
      fs.writeFileSync(path.join(offerRoot, 'sections', 'SectionStats.astro'),
        '---\ninterface Props { headline: string; stats: { value: string; label: string }[] }\n---\n<div />\n');

      // Flat form under the shared root: a phantom bound prop can only be
      // flagged when Props were actually read from the resolved file.
      const flatMap = writeLoaderMap(tmp, {
        'comp-flat': { status: 'matched', astroComponent: 'FlatCta.astro' },
      });
      const phantom = writeLoaderComposition(tmp, 'comp-flat',
        { headline: { ref: 'intro' }, nope: { ref: 'intro' } }, ['headline', 'nope']);
      let run = runCheckBindings(phantom, flatMap, sharedRoot);
      expect(run.status, run.stdout + run.stderr).toBe(1);
      expect(run.stdout).toContain('props-misfit');
      expect(run.stdout).toContain('nope');
      run = runCheckBindings(writeLoaderComposition(tmp, 'comp-flat',
        { headline: { ref: 'intro' } }, ['headline']), flatMap, sharedRoot);
      expect(run.status, run.stdout + run.stderr).toBe(0);

      // Category-relative form under the offer root.
      const offerMap = writeLoaderMap(tmp, {
        'comp-offer': { status: 'matched', astroComponent: 'sections/SectionStats.astro' },
      });
      run = runCheckBindings(writeLoaderComposition(tmp, 'comp-offer',
        { headline: { ref: 'intro' }, stats: { literal: [{ value: 'A', label: 'B' }] }, nope: { ref: 'intro' } },
        ['headline', 'stats', 'nope']), offerMap, offerRoot);
      expect(run.status, run.stdout + run.stderr).toBe(1);
      expect(run.stdout).toContain('props-misfit');
      expect(run.stdout).toContain('nope');
      run = runCheckBindings(writeLoaderComposition(tmp, 'comp-offer',
        { headline: { ref: 'intro' }, stats: { literal: [{ value: 'A', label: 'B' }] } },
        ['headline', 'stats']), offerMap, offerRoot);
      expect(run.status, run.stdout + run.stderr).toBe(0);

      // The same flat entry with no bound root is a named finding, never a
      // guess at the map's folder.
      run = runCheckBindings(writeLoaderComposition(tmp, 'comp-flat',
        { headline: { ref: 'intro' } }, ['headline']), flatMap, null);
      expect(run.status, run.stdout + run.stderr).toBe(1);
      expect(run.stderr).toBe('');
      expect(run.stdout).toContain('props-unavailable');
      expect(run.stdout).toContain('comp-flat:unreadable');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
