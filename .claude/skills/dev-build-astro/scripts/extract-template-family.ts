#!/usr/bin/env bun
/**
 * extract-template-family.ts — page-data derivation for one template family.
 *
 * Usage:
 *   bun extract-template-family.ts --family <slug> --composition <templates/[type].json>
 *       --members <json> --writer-manifest <manifest.yaml> --writer <deliverables-dir>
 *       [--meta-mapping <path>] [--page-plan <path>]
 *       ( --out <project-root> --site-media-map <json> --component-map <json>
 *         [--assignment-manifest <json>] | --check )
 *
 * Write mode emits src/data/<family>/<unit_id>.json per member: writer
 * sections derive into typed props keyed by binding.props against the
 * unit inventory (plan D2-D11). --check runs the same derivation with no
 * writes and no fold reads. Copy/binding defects collect as misfits
 * (PAGE_DATA_MISFIT <code> <page> <file>:<line> <section> <detail>) and
 * exit non-zero; a member carrying any misfit writes no file. --page-plan
 * binds the stamped page plan projection-bound props build items from.
 * A value rooted at /.spec/ (the blueprint's stamped marker form)
 * resolves through _shared/libraries/repo-paths at the plan read; native
 * absolute and relative values keep their existing meaning.
 *
 * Non-template kinds:
 *   --composition <custom/*.json> with $schema "composition-v1" derives a
 *   custom page: same engine over top-level sections[], pageType CUSTOM,
 *   image alt from images[].alt.
 *   --kind secondary replaces --composition for legal units: the member
 *   writes {slug, route, pageType, meta?, content} verbatim.
 *   --kind status replaces --composition for status units (route must map
 *   through _shared/scripts/status-kind.js); writes the fixed archetype
 *   {meta, hero, block?, home, homeHref} and requires --meta-mapping.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import yaml from 'js-yaml';
import { loadWriterManifest, type WriterManifest } from '../../_shared/scripts/family-membership';
import { SECTION_SHAPE_BY_ROLE, type SectionRole } from '../../_shared/schemas/section-shape-contract';
import bindingResolution from '../../_shared/libraries/binding-resolution/index.js';
import contentAuthority from './lib/composition/content-authority.js';
import n1Source from './lib/composition/n1-source.js';
import sectionContract from './lib/composition/section-contract.js';
import { parseWriterSections, type WriterSection, type WriterUnit } from './lib/page-data/writer-units.ts';
import { deriveBoundEntry, shownErrors, valueBlank, type Misfit } from './lib/page-data/derive.ts';
import { foldSectionImages, type FoldReport } from './lib/page-data/images.ts';
import { deriveSecondaryPage, deriveStatusPage } from './lib/page-data/status.ts';
import metaSliceMapping from '../../_shared/libraries/meta-slice/meta-mapping.js';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { normalizeRoute, type PlanRouteEntry } from './lib/page-data/projections.ts';

const { valueBlank: isBlank, parseRef, propBinding } = bindingResolution as {
  valueBlank: (value: unknown) => boolean;
  parseRef: (ref: string) => { source: string; frag: string | null; headingOnly?: boolean };
  propBinding: (value: unknown) => { kind: 'ref'; refs: string[] } | { kind: 'literal'; value: unknown } | { kind: 'projection'; projection: string };
};

type ContentAuthority =
  | { kind: 'writer'; sources: string[] }
  | { kind: 'props-only' }
  | { kind: 'canonical'; dataset: Record<string, unknown> };

const { normalizeContentAuthority, consumerId } = contentAuthority as {
  normalizeContentAuthority: (section: CompositionSection) => ContentAuthority;
  consumerId: (section: CompositionSection, normalized: ContentAuthority) => string;
};

const { normalizeN1MatchText, customN1MatchHeadings, slugifyN1Heading } = n1Source as {
  normalizeN1MatchText: (value: string) => string;
  customN1MatchHeadings: (section: CompositionSection) => string[];
  slugifyN1Heading: (value: string) => string;
};

// parseMetaMapping: SEO plan markdown -> Map of normalized route to the
// plan row {route, title, description, h1, primary_keyword} (leaf
// h1-from-seo-plan). The row's h1 is the one home of the page H1.
const { parseMetaMapping } = metaSliceMapping as {
  parseMetaMapping: (markdown: string) => Map<string, { route: string; title: string; description: string; h1: string; primary_keyword: string }>;
};

const { propsOnlyFieldErrors, requiredSectionFieldErrors, thinFormKeyOf } = sectionContract as {
  propsOnlyFieldErrors: (section: CompositionSection, entry: Record<string, unknown>) => Array<{ role: string; field: string }>;
  requiredSectionFieldErrors: (section: CompositionSection, entry: Record<string, unknown>) => Array<{ role: string; field: string }>;
  thinFormKeyOf: (section: CompositionSection, components: Record<string, Record<string, unknown>>) => string | undefined;
};

interface CliArgs {
  family: string;
  composition?: string;
  kind?: 'secondary' | 'status';
  members: string;
  writerManifest: string;
  writer: string;
  out?: string;
  metaMapping?: string;
  check: boolean;
  pagePlan?: string;
  siteMediaMap?: string;
  componentMap?: string;
  assignmentManifest?: string;
}

interface CompositionSection {
  order?: number;
  component?: string;
  shape?: string;
  content_mapping?: string | string[];
  content_source?: string | string[];
  consumer?: string;
  conditional?: boolean;
  props?: Record<string, unknown>;
  image?: unknown;
  variant?: string;
  images?: unknown[];
  dataSource?: unknown;
  content_atoms?: Array<{ role?: string }>;
  binding?: {
    consumer_id?: string;
    sources?: string[];
    component?: string;
    props?: Record<string, unknown>;
    shown?: string[];
    outside?: Record<string, unknown>;
  };
}

interface TemplateComposition {
  $schema?: string;
  pageType?: string;
  contentArea?: { sections?: CompositionSection[] };
  // composition-v1 custom pages carry sections at the top level.
  sections?: CompositionSection[];
}

interface WriterPage {
  file: string;
  relFile: string;
  slug: string;
  route?: string;
  body: string;
  bodyOffset: number;
}

function halt(code: string, detail: string): never {
  console.error(`HALT: ${code}: ${detail}`);
  process.exit(1);
}

function parseArgs(argv: string[]): CliArgs {
  const args: Record<string, string> = {};
  const flags = new Set<string>();
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith('--')) halt('INVALID_INPUT', `expected --flag, got "${key}"`);
    const name = key.slice(2);
    if (name === 'check') {
      flags.add(name);
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      halt('INVALID_INPUT', `expected --flag value pairs, got "${argv.slice(i).join(' ')}"`);
    }
    args[name] = value;
    i += 1;
  }
  for (const required of ['family', 'members', 'writer-manifest', 'writer']) {
    if (!args[required]) halt('INVALID_INPUT', `missing required --${required}`);
  }
  const kind = args.kind;
  if (kind !== undefined && kind !== 'secondary' && kind !== 'status') {
    halt('INVALID_INPUT', `--kind must be secondary or status, got "${kind}"`);
  }
  if (kind !== undefined && args.composition !== undefined) {
    halt('INVALID_INPUT', '--kind and --composition are exclusive');
  }
  if (kind === undefined && args.composition === undefined) {
    halt('INVALID_INPUT', 'missing required --composition (or --kind)');
  }
  if (kind === 'status' && args['meta-mapping'] === undefined) {
    halt('INVALID_INPUT', '--kind status requires --meta-mapping');
  }
  const check = flags.has('check');
  if (!check && !args.out) halt('INVALID_INPUT', 'missing required --out (or pass --check)');
  if (!check && kind === undefined) {
    if (!args['site-media-map']) halt('INVALID_INPUT', 'missing required --site-media-map');
    if (!args['component-map']) halt('INVALID_INPUT', 'missing required --component-map');
  }
  return {
    family: args.family!,
    composition: args.composition,
    kind,
    members: args.members!,
    writerManifest: args['writer-manifest']!,
    writer: args.writer!,
    out: args.out,
    metaMapping: args['meta-mapping'],
    check,
    pagePlan: args['page-plan'],
    siteMediaMap: args['site-media-map'],
    componentMap: args['component-map'],
    assignmentManifest: args['assignment-manifest'],
  };
}

function parseFrontmatter(source: string): { frontmatter: Record<string, unknown>; body: string; bodyOffset: number } {
  const normalized = source.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines[0] !== '---') return { frontmatter: {}, body: normalized, bodyOffset: 0 };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return { frontmatter: {}, body: normalized, bodyOffset: 0 };
  const parsed = yaml.load(lines.slice(1, end).join('\n'));
  const frontmatter =
    parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  return { frontmatter, body: lines.slice(end + 1).join('\n'), bodyOffset: end + 1 };
}

const BOUNDARY = JSON.parse(
  readFileSync(join(import.meta.dir, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8')
) as { delimiter: string; fallback_headings: string[] };

function truncateAtMetadataBoundary(body: string): string {
  const lines = body.split('\n');
  const delimiterIndex = lines.findIndex((line) => line.includes(BOUNDARY.delimiter));
  if (delimiterIndex !== -1) return lines.slice(0, delimiterIndex).join('\n');
  const fallbackPatterns = BOUNDARY.fallback_headings.map((h) => new RegExp(h, 'i'));
  const fallbackIndex = lines.findIndex(
    (line) => /^##\s/.test(line.trim()) && fallbackPatterns.some((p) => p.test(line))
  );
  return fallbackIndex === -1 ? body : lines.slice(0, fallbackIndex).join('\n');
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Writer section ids a composition section declares, before
// normalization (content_source/content_mapping; the "props" token is not
// a source). Used to anchor member-scoped failures on sections whose
// authority fails to normalize.
function declaredSources(section: CompositionSection): string[] {
  const raw = section.content_source ?? section.content_mapping;
  const list = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
  return list.filter((item): item is string => typeof item === 'string' && item !== 'props');
}

function declaredRoles(section: CompositionSection): string[] {
  if (Array.isArray(section.content_atoms)) {
    return [
      ...new Set(
        section.content_atoms
          .map((atom) => atom?.role)
          .filter((role): role is string => typeof role === 'string' && role.length > 0)
      ),
    ];
  }
  return typeof section.shape === 'string' && section.shape.length > 0 ? [section.shape] : [];
}

const HERO_WRITER_DISPLAY_FIELDS = new Set(['subheadline', 'body']);
const IMAGE_PROP_KEYS = new Set(['image', 'images', 'media_path', 'thumbnail']);

function isWriterBoundProp(section: CompositionSection, key: string): boolean {
  const value = section.binding?.props?.[key];
  return isRecord(value) && typeof value.ref === 'string' || (isRecord(value) && Array.isArray(value.ref));
}

// Assignment manifest slots key '<member>|<consumer_id>|<slot>' -> assigned
// source_identity (image-slot-assignment).
function loadAssignments(compositionPath: string, explicit: string | undefined): Map<string, string> {
  const file = explicit !== undefined
    ? explicit
    : (() => {
        const parent = dirname(resolve(compositionPath));
        const compositionsDir = basename(parent) === 'templates' ? dirname(parent) : parent;
        return join(compositionsDir, 'assignment-manifest.json');
      })();
  const map = new Map<string, string>();
  if (!existsSync(file)) return map;
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as { slots?: unknown[] };
  for (const slot of Array.isArray(manifest.slots) ? manifest.slots : []) {
    if (typeof slot !== 'object' || slot === null) continue;
    const s = slot as { page?: unknown; section?: unknown; slot?: unknown; assigned?: unknown };
    const assigned = isRecord(s.assigned) ? s.assigned.source_identity : undefined;
    if (typeof s.page !== 'string' || typeof s.section !== 'string' || typeof s.slot !== 'string'
      || typeof assigned !== 'string' || assigned === '') continue;
    map.set(s.page + '|' + s.section + '|' + s.slot, assigned);
  }
  return map;
}

// section.props passthrough (D8): literal props land verbatim except image
// props (fold-only), props excluded as dual sources, and hero display props
// the binding already owns (HERO_DISPLAY_OVERRIDE_SKIPPED).
function applyPropsPassthrough(
  section: CompositionSection,
  entry: Record<string, unknown>,
  cid: string,
  slug: string,
  roles: string[],
  dualSource: Set<string>
): number {
  if (!isRecord(section.props)) return 0;
  let count = 0;
  for (const [key, value] of Object.entries(section.props)) {
    if (IMAGE_PROP_KEYS.has(key)) continue;
    if (
      roles.includes('hero')
      && HERO_WRITER_DISPLAY_FIELDS.has(key)
      && isWriterBoundProp(section, key)
      && isBlank(entry[key])
    ) {
      console.warn(`WARN: HERO_DISPLAY_OVERRIDE_SKIPPED:${slug}/${cid}:${key}`);
      continue;
    }
    if (dualSource.has(key)) continue;
    entry[key] = value;
    count += 1;
  }
  return count;
}

function dualSourceProps(section: CompositionSection): Set<string> {
  const out = new Set<string>();
  const props = section.binding?.props ?? {};
  for (const [key, raw] of Object.entries(props)) {
    if (!isRecord(raw) || raw.ref === undefined) continue;
    if (isRecord(section.props)
      && Object.prototype.hasOwnProperty.call(section.props, key)
      && !isBlank(section.props[key])) {
      out.add(key);
    }
  }
  return out;
}

interface FieldError {
  role: string;
  field: string;
}

// Emitted lines for one member's misfits: the machine-parsable
// PAGE_DATA_MISFIT form, and the SECTION_FIELD_EMPTY:<slug>/<cid>:<role>:<field>
// form for contract-level blank-field findings (check-review-edit consumes it).
function emitMisfits(slug: string, misfits: Misfit[], fieldErrors: Array<{ cid: string; error: FieldError }>): void {
  for (const misfit of misfits) {
    const detail = misfit.detail !== undefined ? ' ' + misfit.detail : '';
    console.error(`PAGE_DATA_MISFIT ${misfit.code} ${slug} ${misfit.file}:${misfit.line} ${misfit.section}${detail}`);
  }
  for (const { cid, error } of fieldErrors) {
    console.error(`SECTION_FIELD_EMPTY: ${slug}/${cid}:${error.role}:${error.field}`);
  }
}

// JSON.stringify(2) plus the golden's compact {url,width} candidate rows.
function serializeData(data: unknown): string {
  return JSON.stringify(data, null, 2).replace(
    /\{\s*"url": ("(?:[^"\\]|\\.)*"),\s*"width": (\d+)\s*\}/g,
    (_match, url: string, width: string) => '{ "url": ' + url + ', "width": ' + width + ' }'
  );
}

function resolveSharedSourceSlices(
  sourceConsumers: Map<CompositionSection, string[]>,
  sectionsById: Map<string, WriterSection>,
  page: WriterPage,
  misfits: Misfit[]
): Map<CompositionSection, Map<string, WriterUnit>> | null {
  const consumersBySource = new Map<string, CompositionSection[]>();
  const combinedSources = new Set<string>();
  for (const [section, sources] of sourceConsumers) {
    if (sources.length > 1) { for (const source of sources) combinedSources.add(source); }
    for (const source of sources) {
      if (!consumersBySource.has(source)) consumersBySource.set(source, []);
      consumersBySource.get(source)!.push(section);
    }
  }
  const bindings = new Map<CompositionSection, Map<string, WriterUnit>>();
  for (const [source, consumers] of consumersBySource) {
    if (consumers.length === 1 || !combinedSources.has(source) || !sectionsById.has(source)) continue;
    const units = (sectionsById.get(source)!.units ?? [])
      .filter((unit) => unit.kind === 'heading' && unit.level === 3);
    const claimed = new Set<string>();
    for (const section of consumers) {
      const matches = customN1MatchHeadings(section)
        .map((heading) => units.filter((unit) => normalizeN1MatchText(unit.text) === normalizeN1MatchText(heading)))
        .find((candidates) => candidates.length > 0) ?? [];
      if (matches.length !== 1 || claimed.has(slugifyN1Heading(matches[0].text))) {
        misfits.push({
          code: 'N1_SOURCE_UNRESOLVED',
          file: page.relFile,
          line: sectionsById.get(source)?.markerLine ?? 1,
          section: source,
          detail: `order=${section.order}; available H3 headings: ${units.map((unit) => unit.text).join(', ')}`,
        });
        return null;
      }
      const unit = matches[0];
      claimed.add(slugifyN1Heading(unit.text));
      if (!bindings.has(section)) bindings.set(section, new Map());
      bindings.get(section)!.set(source, unit);
    }
    console.log(`N1_SOURCE_SLICED: ${page.slug}/${source}: ${consumers.length} consumers`);
  }
  return bindings;
}

// The units of one H3 slice: the matched heading plus every unit whose
// container chain reaches it. A bare "<source>" ref claims the whole source,
// so a sliced consumer's whole-source refs rewrite to the slice's heading
// fragments; explicit "<source>#<frag>" refs stay verbatim.
function sliceRefTargets(slice: WriterUnit, units: WriterUnit[], source: string): string[] {
  const members = new Set<string>([slice.id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const unit of units) {
      if (unit.container !== undefined && members.has(unit.container) && !members.has(unit.id)) {
        members.add(unit.id);
        grew = true;
      }
    }
  }
  return units
    .filter((unit) => members.has(unit.id) && unit.kind === 'heading')
    .map((unit) => source + '#' + (unit.slug ?? unit.localId));
}

// binding.props as derive sees them for this section: image-named literals
// are fold-only (same ignore as section.props image keys) and a sliced
// consumer's whole-source refs resolve inside its slice only.
function effectiveBindingProps(
  section: CompositionSection,
  sliceMap: Map<string, WriterUnit> | undefined,
  sectionsById: Map<string, WriterSection>
): Record<string, unknown> | undefined {
  const rawProps = section.binding?.props;
  if (rawProps === undefined) return undefined;
  if (!isRecord(rawProps)) return rawProps as unknown as Record<string, unknown>;
  let changed = false;
  const out: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(rawProps)) {
    const parsed = propBinding(raw);
    if (parsed.kind !== 'ref' && IMAGE_PROP_KEYS.has(key)) {
      changed = true;
      continue;
    }
    if (parsed.kind === 'ref' && sliceMap !== undefined) {
      const refs = parsed.refs.flatMap((ref) => {
        const { source, frag } = parseRef(ref);
        if (frag !== null) return [ref];
        const slice = sliceMap.get(source);
        if (slice === undefined) return [ref];
        return sliceRefTargets(slice, sectionsById.get(source)?.units ?? [], source);
      });
      out[key] = { ...(isRecord(raw) ? raw : {}), ref: refs };
      changed = true;
      continue;
    }
    out[key] = raw;
  }
  return changed ? out : rawProps;
}

interface PageResult {
  data: Record<string, unknown> | null;
  misfits: Misfit[];
  fieldErrors: Array<{ cid: string; error: FieldError }>;
}

interface FoldInputs {
  assignments: Map<string, string>;
  mediaEntries: Record<string, Record<string, unknown>>;
  components: Record<string, Record<string, unknown>>;
}

function derivePage(
  page: WriterPage,
  sections: CompositionSection[],
  fold: FoldInputs,
  check: boolean,
  pageKind: 'template' | 'custom',
  planH1: string | null | undefined,
  pagePlan: PlanRouteEntry[] | undefined
): PageResult {
  const { sections: writerSections } = parseWriterSections(page.body, page.bodyOffset);
  const sectionById = new Map<string, WriterSection>(writerSections.map((s) => [s.id, s]));
  const firstMarkerLine = writerSections[0]?.markerLine ?? 1;
  // Anchor for member-scoped failures: the first present declared
  // source's marker, else the page's first section marker (line 1 when
  // unmarked).
  const sectionAnchor = (sources: string[]): number => {
    for (const source of sources) {
      const markerLine = sectionById.get(source)?.markerLine;
      if (markerLine !== undefined) return markerLine;
    }
    return firstMarkerLine;
  };
  const misfits: Misfit[] = [];
  const fieldErrors: Array<{ cid: string; error: FieldError }> = [];
  const reported = new Set<string>();
  const ctxReport = (code: string, file: string, line: number, cid: string, detail?: string): void => {
    const key = cid + '|' + code + '|' + file + '|' + line;
    if (reported.has(key)) return;
    reported.add(key);
    misfits.push({ code, file, line, section: cid, ...(detail !== undefined ? { detail } : {}) });
  };
  // Member-scoped structural failures degrade to one located misfit on the
  // member and end that member's derivation; the member loop continues so
  // later members still produce their outcomes.
  const memberFailed = (code: string, sources: string[], section: string, detail: string): PageResult => {
    misfits.push({ code, file: page.relFile, line: sectionAnchor(sources), section, detail });
    return { data: null, misfits, fieldErrors };
  };

  // The plan H1 is mandatory when a plan is bound (leaf h1-from-seo-plan
  // D3): a page whose route holds no row or an empty h1 cell fails before
  // any section work, anchored on the first composition-declared writer
  // source's marker. planH1 undefined means no plan is bound at all and
  // the writer `#` fallback stands.
  if (planH1 === null) {
    const declared = sections.flatMap((section) => declaredSources(section));
    return memberFailed(
      'H1_MISSING',
      declared,
      declared[0] ?? writerSections[0]?.id ?? '-',
      `route ${page.route === undefined ? '<absent>' : normalizeRoute(page.route)}`
    );
  }

  const authorityCache = new Map<CompositionSection, ContentAuthority>();
  const authorityOf = (section: CompositionSection): ContentAuthority => {
    let normalized = authorityCache.get(section);
    if (normalized === undefined) {
      normalized = normalizeContentAuthority(section);
      authorityCache.set(section, normalized);
    }
    return normalized;
  };

  const referenced = new Set<string>();
  const sourceConsumers = new Map<CompositionSection, string[]>();
  for (const section of sections) {
    let normalized: ContentAuthority;
    try {
      normalized = authorityOf(section);
    } catch (error) {
      const cause = error as Error & { code?: string };
      if (cause.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) continue;
      return memberFailed(cause.code ?? 'CONTENT_AUTHORITY_INVALID', declaredSources(section), declaredSources(section)[0] ?? '-', cause.message);
    }
    if (normalized.kind === 'writer') {
      for (const source of normalized.sources) referenced.add(source);
      sourceConsumers.set(section, normalized.sources);
    }
  }
  const sliceBindings = resolveSharedSourceSlices(sourceConsumers, sectionById, page, misfits);
  if (sliceBindings === null) return { data: null, misfits, fieldErrors };

  const entries: Record<string, unknown> = {};
  const claimedConsumers = new Set<string>();
  const pageClaims = new Set<string>();
  let structuredCount = 0;
  for (const section of sections) {
    let authority: ContentAuthority;
    try {
      authority = authorityOf(section);
    } catch (error) {
      const cause = error as Error & { code?: string };
      if (cause.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) {
        console.log(`INFO: conditional section (unmapped) absent on ${page.slug} - skipped`);
        continue;
      }
      return memberFailed(cause.code ?? 'CONTENT_AUTHORITY_INVALID', declaredSources(section), declaredSources(section)[0] ?? '-', cause.message);
    }
    if (authority.kind === 'canonical') continue;
    const writerSources = authority.kind === 'writer' ? authority.sources : [];
    const present = writerSources.filter((source) => sectionById.has(source));
    const absent = writerSources.filter((source) => !sectionById.has(source));
    if (authority.kind === 'writer' && absent.length > 0) {
      if (section.conditional && absent.length === writerSources.length) {
        console.log(`INFO: conditional section ${writerSources.join(', ')} absent on ${page.slug} - skipped`);
        continue;
      }
      return memberFailed('UNRESOLVED_CONTENT_SOURCE', writerSources, absent[0] ?? '-', `composition section order=${section.order} absent content source(s): ${absent.join(', ')}`);
    }

    let cid: string;
    try {
      const sliced = authority.kind === 'writer' && writerSources.length === 1
        ? sliceBindings.get(section)?.get(writerSources[0])
        : undefined;
      const withSlice = sliced !== undefined && section.consumer === undefined
        ? { ...section, consumer: writerSources[0] + '--' + slugifyN1Heading(sliced.text) }
        : section;
      cid = typeof section.binding?.consumer_id === 'string' && section.binding.consumer_id !== ''
        ? section.binding.consumer_id
        : consumerId(withSlice, authority);
    } catch (error) {
      const cause = error as Error & { code?: string };
      return memberFailed(cause.code ?? 'CONSUMER_ID_INVALID', writerSources, writerSources[0] ?? '-', cause.message);
    }
    if (claimedConsumers.has(cid)) {
      return memberFailed('CONSUMER_ID_COLLISION', writerSources, cid, `consumer ID "${cid}" resolves from more than one composition section`);
    }
    claimedConsumers.add(cid);
    if (typeof section.component !== 'string' || section.component.length === 0) {
      halt('INVALID_INPUT', `composition section order=${section.order} missing component ID`);
    }
    const roles = declaredRoles(section).filter((role): role is SectionRole => role in SECTION_SHAPE_BY_ROLE);
    const role = roles[0];
    const effectiveProps = effectiveBindingProps(section, sliceBindings.get(section), sectionById);
    const sectionEffective: CompositionSection = effectiveProps === section.binding?.props
      ? section
      : { ...section, binding: { ...(section.binding ?? {}), props: effectiveProps } };
    const dualSource = dualSourceProps(sectionEffective);
    const markerUnit = writerSources.length > 0 ? sectionById.get(writerSources[0]) : undefined;
    const markerLine = markerUnit?.markerLine ?? 1;

    const foldCtx = {
      member: page.slug,
      sectionCid: cid,
      check,
      customAlt: pageKind === 'custom',
      assignments: fold.assignments,
      mediaEntries: check ? null : fold.mediaEntries,
      componentMap: check ? null : fold.components,
      report: (m: FoldReport) => ctxReport(m.code, page.relFile, markerLine, cid, m.detail),
    };

    if (authority.kind === 'props-only') {
      const entry: Record<string, unknown> = {
        sectionId: cid,
        parseStatus: 'structured',
        component: section.component,
      };
      applyPropsPassthrough(sectionEffective, entry, cid, page.slug, roles, dualSource);
      foldSectionImages(section as unknown as Record<string, unknown>, entry, foldCtx);
      for (const error of propsOnlyFieldErrors(sectionEffective, entry)) {
        fieldErrors.push({ cid, error });
      }
      entries[cid] = entry;
      structuredCount += 1;
      continue;
    }

    const entry: Record<string, unknown> = {
      sectionId: cid,
      parseStatus: 'structured',
      component: section.component,
    };

    let thinValid = false;
    let thinDeclared = false;
    let sectionCollectionProps: Set<string> | null = null;
    const bound = isRecord(sectionEffective.binding) && isRecord(sectionEffective.binding.props) && Object.keys(sectionEffective.binding.props).length > 0;
    if (bound && role !== undefined) {
      const deriveCtx = {
        page: page.slug,
        pageKind,
        file: page.relFile,
        role,
        cid,
        sectionById,
        misfits: [] as Misfit[],
        reported: new Set<string>(),
        planH1,
        check,
        pagePlan,
        pageRoute: page.route !== undefined ? normalizeRoute(page.route) : undefined,
      };
      const { values, claims } = deriveBoundEntry(sectionEffective, role, cid, present, deriveCtx);
      misfits.push(...deriveCtx.misfits);
      for (const [key, value] of Object.entries(values)) {
        entry[key] = value;
      }
      for (const units of claims.values()) {
        for (const unit of units) pageClaims.add(unit.id);
      }
      const inventory = { units: writerSources.flatMap((source) => sectionById.get(source)?.units ?? []) };
      // Blank collection props are valid in write mode only when the
      // rendering entry declares the thin form: exactly
      // "comp-section-note" or exactly its own map key; any other value
      // counts as undeclared. The effective key comes from thinFormKeyOf
      // (section-contract.js — the canonical image-variant resolution one
      // rule for every lane). Check mode loads no map and judges no
      // collection prop (thinValid unconditionally true).
      const thinKey = thinFormKeyOf(section, fold.components);
      const thinForm = thinKey === undefined ? undefined : fold.components[thinKey]?.thin_form;
      thinDeclared = thinForm === 'comp-section-note' || thinForm === thinKey;
      thinValid = check === true || thinDeclared;
      sectionCollectionProps = new Set(Object.entries(SECTION_SHAPE_BY_ROLE[role].component_props)
        .filter(([, spec]) => typeof spec === 'object' && spec !== null)
        .map(([name]) => name));
      misfits.push(...shownErrors(sectionEffective, role, entry, claims, inventory, deriveCtx, { collectionProps: sectionCollectionProps, thinValid }));
    } else {
      for (const error of requiredSectionFieldErrors(sectionEffective, entry)) {
        fieldErrors.push({ cid, error });
      }
    }

    applyPropsPassthrough(sectionEffective, entry, cid, page.slug, roles, dualSource);
    for (const name of dualSource) {
      delete entry[name];
    }
    // A member whose collection count is 0 or 1 on a thin-declaring
    // component renders the thin form (the verify-thin-state count rule),
    // and the thin form carries no image — the implicit slot a bare
    // variant "image" would synthesize is moot. Explicitly declared
    // images[] slots still fold.
    const thinRendered = thinDeclared && sectionCollectionProps !== null &&
      [...sectionCollectionProps].reduce((count, prop) =>
        count + (Array.isArray(entry[prop]) ? (entry[prop] as unknown[]).length : 0), 0) <= 1;
    foldSectionImages(
      (thinRendered && section.variant === 'image' ? { ...section, variant: undefined } : section) as unknown as Record<string, unknown>,
      entry, foldCtx);
    const declaredImages = Array.isArray(section.images) ? section.images.length : 0;
    mergeGalleryPhotos(entry, roles, declaredImages, (code, detail) => ctxReport(code, page.relFile, markerLine, cid, detail));
    entries[cid] = entry;
    structuredCount += 1;
  }

  // Page-level orphan sweep: units of bound sources never claimed, and every
  // unit of a writer section no composition section references. Under a
  // bound plan the writer level-1 heading is inert (leaf h1-from-seo-plan
  // D4): the plan h1 is the H1, so the writer `#` unit is claimed by
  // nothing and never reported.
  const inertH1 = (unit: WriterUnit): boolean =>
    typeof planH1 === 'string' && unit.kind === 'heading' && unit.level === 1;
  for (const writerSection of writerSections) {
    const units = writerSection.units;
    if (!referenced.has(writerSection.id)) {
      for (const unit of units) {
        if (unit.kind === 'table-row-part') continue;
        if (inertH1(unit)) continue;
        ctxReport('ORPHAN_CONTENT', page.relFile, unit.line, writerSection.id, unit.text.slice(0, 60));
      }
      continue;
    }
    const claimedIds = new Set(pageClaims);
    for (const unit of units) {
      if (unit.kind === 'table-row-part') continue;
      if (inertH1(unit)) continue;
      if (claimedIds.has(unit.id)) continue;
      const parentClaimed = unit.container !== undefined && claimedIds.has(unit.container);
      if (parentClaimed) continue;
      ctxReport('ORPHAN_CONTENT', page.relFile, unit.line, writerSection.id, unit.text.slice(0, 60));
    }
  }

  if (structuredCount === 0 && sections.some((s) => s.dataSource === undefined)) {
    halt('COMPOSITION_IGNORED', `${page.slug}: composition produced zero structured entries`);
  }

  const data: Record<string, unknown> = {
    slug: page.slug,
    ...(page.route !== undefined ? { route: normalizeRoute(page.route) } : {}),
    pageType: pageKind === 'custom' ? 'CUSTOM' : 'TEMPLATE',
    sections: entries,
  };
  if (misfits.length > 0 || fieldErrors.length > 0) {
    return { data: null, misfits, fieldErrors };
  }
  return { data, misfits, fieldErrors };
}

// client-gallery merge (plan D4): after the fold writes entry.images and
// the grammar wrote entry.photos from the H3 units, each photo record
// takes the image fields of the folded image at the same position
// ({src, alt, width, height, candidates} — live data drops slot/treatment/
// source on photos). The photos must pair one-for-one with the declared
// composition images[]: a count mismatch reports GALLERY_IMAGE_COUNT.
function mergeGalleryPhotos(
  entry: Record<string, unknown>,
  roles: string[],
  declaredImages: number,
  report: (code: string, detail: string) => void
): void {
  if (!roles.includes('client-gallery')) return;
  const photos = entry.photos;
  const images = entry.images;
  if (!Array.isArray(photos)) return;
  if (photos.length !== declaredImages) {
    report('GALLERY_IMAGE_COUNT', `photos=${photos.length} images=${declaredImages}`);
    return;
  }
  if (!Array.isArray(images) || images.length === 0) return; // check mode
  entry.photos = photos.map((photo, index) => {
    if (!isRecord(photo)) return photo;
    const image = images[index];
    if (!isRecord(image)) return photo;
    const merged: Record<string, unknown> = { ...photo };
    for (const field of ['src', 'alt', 'width', 'height', 'candidates']) {
      if (image[field] !== undefined) merged[field] = image[field];
    }
    return merged;
  });
}

function loadMembers(file: string): string[] {
  if (!existsSync(file)) halt('INVALID_INPUT', `--members file not found: ${file}`);
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    halt('INVALID_INPUT', `${file}: members JSON failed to parse: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!Array.isArray(parsed) || parsed.some((m) => typeof m !== 'string' || m.length === 0)) {
    halt('INVALID_INPUT', `${file}: --members must be a JSON array of unit_id strings`);
  }
  return parsed as string[];
}

function discoverPages(args: CliArgs): WriterPage[] {
  const members = loadMembers(args.members);
  if (!existsSync(args.writerManifest)) {
    halt('INVALID_INPUT', `--writer-manifest file not found: ${args.writerManifest}`);
  }
  let manifest: WriterManifest;
  try {
    manifest = loadWriterManifest(args.writerManifest);
  } catch (e) {
    halt('INVALID_INPUT', `${args.writerManifest}: ${e instanceof Error ? e.message : String(e)}`);
  }
  const unitsById = new Map(manifest.units.map((u) => [u.unit_id, u]));
  const pages: WriterPage[] = [];
  for (const member of members) {
    const unit = unitsById.get(member);
    if (unit === undefined) {
      halt('INVALID_INPUT', `member ${member}: no unit in ${args.writerManifest}`);
    }
    if (unit.path === null) {
      halt('INVALID_INPUT', `member ${member}: manifest unit carries no path`);
    }
    const file = join(args.writer, unit.path);
    if (!existsSync(file)) {
      halt('INVALID_INPUT', `member ${member}: writer page not found at ${file}`);
    }
    const { frontmatter, body, bodyOffset } = parseFrontmatter(readFileSync(file, 'utf8'));
    const route =
      unit.route ?? (typeof frontmatter.route === 'string' ? frontmatter.route : undefined);
    pages.push({ file, relFile: unit.path, slug: member, route, body: truncateAtMetadataBoundary(body), bodyOffset });
  }
  return pages;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  let pagePlan: PlanRouteEntry[] | undefined;
  if (args.pagePlan !== undefined) {
    // A bound /.spec/ plan path is the blueprint's stamped repository
    // marker, never a native root path: resolve it once here through the
    // shared resolver. Native absolute and relative inputs pass through
    // untouched and keep their existing meaning.
    const pagePlanPath: string = args.pagePlan.startsWith('/.spec/') ? resolveRepoPathField(args.pagePlan) : args.pagePlan;
    if (!existsSync(pagePlanPath)) halt('INVALID_INPUT', '--page-plan file not found: ' + args.pagePlan);
    let parsedPlan: unknown;
    try {
      parsedPlan = yaml.load(readFileSync(pagePlanPath, 'utf8'));
    } catch (e) {
      halt('INVALID_INPUT', args.pagePlan + ': page plan failed to parse: ' + (e instanceof Error ? e.message : String(e)));
    }
    if (!isRecord(parsedPlan) || !Array.isArray(parsedPlan.routes)) {
      halt('INVALID_INPUT', args.pagePlan + ': page plan must be a YAML object with a routes array');
    }
    pagePlan = parsedPlan.routes as PlanRouteEntry[];
  }
  let sections: CompositionSection[] = [];
  let pageKind: 'template' | 'custom' = 'template';
  if (args.composition !== undefined) {
    const composition = JSON.parse(readFileSync(args.composition, 'utf8')) as TemplateComposition;
    if (composition.$schema === 'composition-v1' || composition.pageType === 'CUSTOM') {
      if (!Array.isArray(composition.sections) || composition.sections.length === 0) {
        halt('INVALID_INPUT', `${args.composition}: custom sections must be a non-empty array`);
      }
      pageKind = 'custom';
      sections = composition.sections;
    } else {
      if (composition.$schema !== 'template-composition-v1') {
        halt('INVALID_INPUT', `${args.composition}: $schema must be "template-composition-v1"`);
      }
      const contentSections = composition.contentArea?.sections;
      if (!Array.isArray(contentSections) || contentSections.length === 0) {
        halt('INVALID_INPUT', `${args.composition}: contentArea.sections must be a non-empty array`);
      }
      sections = contentSections;
    }
  }
  const metaMap =
    args.metaMapping !== undefined
      ? parseMetaMapping(readFileSync(args.metaMapping, 'utf8'))
      : null;

  const pages = discoverPages(args);
  // An empty member set is a valid no-op: nothing to extract, nothing to
  // report; exit 0 in both modes.
  pages.sort((a, b) => a.slug.localeCompare(b.slug));

  const mediaEntries = !args.check && args.siteMediaMap !== undefined
    ? ((JSON.parse(readFileSync(args.siteMediaMap, 'utf8')) as { entries?: Record<string, Record<string, unknown>> }).entries ?? {})
    : {};
  const components = !args.check && args.componentMap !== undefined
    ? ((JSON.parse(readFileSync(args.componentMap, 'utf8')) as { components?: Record<string, Record<string, unknown>> }).components ?? {})
    : {};
  const fold: FoldInputs = {
    assignments: args.check || args.composition === undefined ? new Map() : loadAssignments(args.composition, args.assignmentManifest),
    mediaEntries,
    components,
  };

  const outDir = args.out !== undefined ? join(args.out, 'src', 'data', args.family) : '';
  let failures = 0;
  for (const page of pages) {
    if (metaMap !== null && args.kind === undefined && page.route === undefined) {
      halt('INVALID_INPUT', `${page.file}: missing route frontmatter required for --meta-mapping`);
    }
    const route = page.route === undefined ? undefined : normalizeRoute(page.route);
    const planRow = metaMap !== null && route !== undefined ? metaMap.get(route) : undefined;
    const planH1 = metaMap !== null
      ? (typeof planRow?.h1 === 'string' && planRow.h1 !== '' ? planRow.h1 : null)
      : undefined;
    const result = args.kind === 'secondary'
      ? { ...deriveSecondaryPage(page, metaMap), fieldErrors: [] as Array<{ cid: string; error: FieldError }> }
      : args.kind === 'status'
        ? { ...deriveStatusPage(page, metaMap!), fieldErrors: [] as Array<{ cid: string; error: FieldError }> }
        : derivePage(page, sections, fold, args.check, pageKind, planH1, pagePlan);
    emitMisfits(page.slug, result.misfits, result.fieldErrors);
    if (result.data === null) {
      failures += 1;
      continue;
    }
    const data = result.data;
    if (metaMap !== null && args.kind === undefined && route !== undefined) {
      const hit = planRow;
      if (hit !== undefined) {
        const meta: Record<string, unknown> = {};
        for (const field of ['title', 'description'] as const) {
          const value = hit[field];
          if (typeof value === 'string' && value !== '') {
            meta[field] = value;
            console.warn(`WARN: META_PLAN_OVERRIDE:${route}`);
          }
        }
        if (Object.keys(meta).length > 0) {
          const { slug, route: r, pageType, ...rest } = data as { slug: string; route: string; pageType: string } & Record<string, unknown>;
          const rebuilt: Record<string, unknown> = { slug, route: r, pageType, meta, ...rest };
          for (const key of Object.keys(data)) delete data[key];
          Object.assign(data, rebuilt);
        }
      }
    }
    if (!args.check) {
      // The derivation-ownership marker (leaf page-data-build-entry): only
      // files carrying top-level "derived": true belong to the derivation
      // sweep; hand-authored, generator-seeded and shared files carry no
      // marker and are never deleted.
      (data as Record<string, unknown>).derived = true;
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, page.slug + '.json'), serializeData(data) + '\n');
      console.log(`EXTRACTED ${args.family}/${page.slug}`);
    } else {
      console.log(`DERIVED ${args.family}/${page.slug}`);
    }
  }
  // Check mode fails on any misfit; write mode still writes the clean
  // members but exits non-zero when any member produced a misfit.
  if (failures > 0) process.exit(1);
}

if (import.meta.main) main();
