#!/usr/bin/env bun
/**
 * extract-template-family.ts — deterministic Mode A extraction for one template family.
 *
 * Usage:
 *   bun extract-template-family.ts --family <slug> --composition <templates/[type].json>
 *       --members <json> --writer-manifest <manifest.yaml>
 *       --writer <deliverables-dir> --out <project-root> [--meta-lookup <path>]
 *
 * Writes src/data/<family>/<unit_id>.json for every resolved family member in
 * --members (the families[family] list emitted by family-membership.ts check),
 * located via the writer manifest's units[].path join — never by page_type or
 * folder scan. Implements the template branch
 * of phases/content-extraction.md Step 3 Mode A: metadata-boundary truncation,
 * section-marker parsing, content_mapping resolution, shape_kind projection,
 * composition props/images merge, required-field validation, meta-lookup override.
 * CUSTOM N:1 slicing is out of scope.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import yaml from 'js-yaml';
import { loadWriterManifest, type WriterManifest } from '../../_shared/scripts/family-membership';
import {
  SECTION_SHAPE_BY_ROLE,
  type SectionRole,
  type SectionShapeEntry,
  type ShapeKind,
} from '../../_shared/schemas/section-shape-contract';
import contentAuthority from './lib/composition/content-authority.js';
import n1Source from './lib/composition/n1-source.js';
import sectionContract from './lib/composition/section-contract.js';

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

interface Evidence {
  sourceHeadings: Map<string, string[]> | null;
  bodyTexts: Map<string, string[]> | null;
  entry: Record<string, unknown>;
}

const { propsOnlyFieldErrors, requiredSectionFieldErrors } = sectionContract as {
  propsOnlyFieldErrors: (section: CompositionSection, entry: Record<string, unknown>) => Array<{ role: string; field: string }>;
  requiredSectionFieldErrors: (section: CompositionSection, entry: Record<string, unknown>, evidence?: Evidence | null) => Array<{ role: string; field: string }>;
};

interface ParsedGroup {
  markdown: string;
  units: ContentUnit[];
  blocks: Record<string, unknown>[];
  projected: Record<string, unknown>;
}

const PROJECTION_COLLECTION_FIELDS = new Set([
  'items',
  'stats',
  'steps',
  'links',
]);

const SCRIPT_DIR = import.meta.dir;
const MARKERS = JSON.parse(
  readFileSync(join(SCRIPT_DIR, '..', '..', '_shared', 'constants', 'section-markers.json'), 'utf8')
) as { pattern_regex: string };
const BOUNDARY = JSON.parse(
  readFileSync(join(SCRIPT_DIR, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8')
) as { delimiter: string; fallback_headings: string[] };

const SECTION_START = new RegExp(MARKERS.pattern_regex);
const SECTION_END = /^<!-- \/section -->$/;
const APPROVED_MARKER = /^<!-- (approved: .*|\/approved) -->$/;
const INLINE_APPROVED_MARKER = /<!-- (?:approved: [^\n]*?|\/approved) -->/g;
const TABLE_SEPARATOR = /^\s*\|?[\s:|-]*-{3,}[\s:|-]*(\|[\s:|-]*-{3,}[\s:|-]*)+\|?\s*$/m;
const UNORDERED_ITEM = /^\s*[-*]\s+\S/m;
const ORDERED_ITEM = /^\s*\d+\.\s+\S/m;
const BLOCKQUOTE = /^\s*>\s*\S/m;
const MD_LINK = /\[([^\]]+)\]\(([^)]+)\)/;

const BLOCK_SHAPE_BY_KIND: Record<ShapeKind, string> = {
  paragraphs: 'body-prose',
  bullets: 'bullets',
  'quote-attribution': 'quote-attribution',
  'qa-pairs': 'faq-list',
  'card-grid': 'card-grid',
  'process-steps': 'process-steps',
  cards: 'cards',
};

interface CliArgs {
  family: string;
  composition: string;
  members: string;
  writerManifest: string;
  writer: string;
  out: string;
  metaLookup?: string;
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
  binding?: { shown?: string[]; props?: Record<string, unknown> };
}

interface TemplateComposition {
  $schema?: string;
  contentArea?: { sections?: CompositionSection[] };
}

interface WriterPage {
  file: string;
  slug: string;
  route?: string;
  body: string;
}

interface ContentUnit {
  heading: string;
  body: string;
  h3: boolean;
}

function halt(code: string, detail: string): never {
  console.error(`HALT: ${code}: ${detail}`);
  process.exit(1);
}

function parseArgs(argv: string[]): CliArgs {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key.startsWith('--') || value === undefined || value.startsWith('--')) {
      halt('INVALID_INPUT', `expected --flag value pairs, got "${argv.slice(i).join(' ')}"`);
    }
    args[key.slice(2)] = value;
  }
  for (const required of ['family', 'composition', 'members', 'writer-manifest', 'writer', 'out']) {
    if (!args[required]) halt('INVALID_INPUT', `missing required --${required}`);
  }
  return {
    family: args.family!,
    composition: args.composition!,
    members: args.members!,
    writerManifest: args['writer-manifest']!,
    writer: args.writer!,
    out: args.out!,
    metaLookup: args['meta-lookup'],
  };
}

function parseFrontmatter(source: string): { frontmatter: Record<string, unknown>; body: string } {
  const normalized = source.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines[0] !== '---') return { frontmatter: {}, body: normalized };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return { frontmatter: {}, body: normalized };
  const parsed = yaml.load(lines.slice(1, end).join('\n'));
  const frontmatter =
    parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  return { frontmatter, body: lines.slice(end + 1).join('\n') };
}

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

export function parseSections(body: string, page: string): Map<string, string> {
  const sections = new Map<string, string>();
  let currentId: string | null = null;
  let buffer: string[] = [];
  const flush = (): void => {
    if (currentId !== null) {
      if (sections.has(currentId)) {
        halt('INVALID_INPUT', `${page}: duplicate section marker "${currentId}"`);
      }
      sections.set(currentId, buffer.join('\n'));
    }
    buffer = [];
  };
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    const start = trimmed.match(SECTION_START);
    if (start) {
      flush();
      currentId = start[1];
      continue;
    }
    if (SECTION_END.test(trimmed)) {
      flush();
      currentId = null;
      continue;
    }
    if (APPROVED_MARKER.test(trimmed)) continue;
    if (currentId !== null) buffer.push(line.replace(INLINE_APPROVED_MARKER, ''));
  }
  flush();
  return sections;
}

function splitUnits(sectionMarkdown: string): { sectionHeading: string; units: ContentUnit[] } {
  let sectionHeading = '';
  const units: ContentUnit[] = [];
  const lead: string[] = [];
  let current: ContentUnit | null = null;
  let bodyLines: string[] = [];
  const flush = (): void => {
    if (current === null) return;
    current.body = bodyLines.join('\n').trim();
    units.push(current);
    current = null;
    bodyLines = [];
  };
  for (const line of sectionMarkdown.split('\n')) {
    const trimmed = line.trim();
    const h3 = trimmed.match(/^###\s+(.+)$/);
    if (h3) {
      flush();
      current = { heading: h3[1].trim(), body: '', h3: true };
      continue;
    }
    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      if (!sectionHeading) sectionHeading = h2[1].trim();
      continue;
    }
    if (/^#\s+/.test(trimmed)) continue;
    if (/^-{3,}$/.test(trimmed)) continue;
    if (current === null) lead.push(line);
    else bodyLines.push(line);
  }
  flush();
  const leadBody = lead.join('\n').trim();
  if (leadBody.length > 0) {
    units.unshift({ heading: sectionHeading, body: leadBody, h3: false });
  }
  return { sectionHeading, units };
}

function detectShapeKind(sectionMarkdown: string, units: ContentUnit[]): ShapeKind {
  const h3Units = units.filter((u) => u.h3);
  if (TABLE_SEPARATOR.test(sectionMarkdown)) return 'card-grid';
  if (BLOCKQUOTE.test(sectionMarkdown)) return 'quote-attribution';
  if (h3Units.length >= 1 && h3Units.every((u) => u.heading.endsWith('?'))) return 'qa-pairs';
  if (ORDERED_ITEM.test(sectionMarkdown)) return 'process-steps';
  if (UNORDERED_ITEM.test(sectionMarkdown)) return 'bullets';
  if (h3Units.length >= 1 && h3Units.every((u) => MD_LINK.test(u.body))) return 'cards';
  return 'paragraphs';
}

function unorderedItems(sectionMarkdown: string): string[] {
  return sectionMarkdown
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+\S/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, '').trim());
}

function orderedItems(sectionMarkdown: string): string[] {
  return sectionMarkdown
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s+\S/.test(line))
    .map((line) => line.replace(/^\d+\.\s+/, '').trim());
}

function tableRows(sectionMarkdown: string): string[][] {
  const rows: string[][] = [];
  for (const line of sectionMarkdown.split('\n').map((l) => l.trim())) {
    if (!/^\|.*\|$/.test(line)) continue;
    if (/^\|[\s:|-]*-{3,}/.test(line)) continue;
    rows.push(line.slice(1, -1).split('|').map((cell) => cell.trim()));
  }
  return rows.slice(1);
}

function splitTitleDescription(text: string): { title: string; description: string } {
  const leadIn = text.trim().match(/^\*\*([^*]+)\*\*\s+(.+)$/);
  if (leadIn) {
    return {
      title: leadIn[1].trim(),
      description: leadIn[2].replace(/\*\*/g, '').trim(),
    };
  }
  const clean = text.replace(/\*\*/g, '').trim();
  const match = clean.match(/^([^:—]+)[:—]\s*(.+)$/);
  if (match) return { title: match[1].trim(), description: match[2].trim() };
  return { title: clean, description: '' };
}

function parseLink(text: string): { label: string; href: string } {
  const match = text.match(MD_LINK);
  if (match) return { label: match[1].trim(), href: match[2].trim() };
  return { label: text.replace(/\*\*/g, '').trim(), href: '' };
}

function parseCallout(sectionMarkdown: string): { quote: string; attribution: string } {
  const lines = sectionMarkdown.split('\n').map((l) => l.trim());
  const quoteLines: string[] = [];
  let attribution = '';
  let quoteEnded = false;
  for (const line of lines) {
    if (/^>\s?/.test(line)) {
      if (!quoteEnded) quoteLines.push(line.replace(/^>\s?/, ''));
      continue;
    }
    if (quoteLines.length > 0 && line.length === 0) {
      quoteEnded = true;
      continue;
    }
    if (quoteEnded && line.length > 0 && attribution.length === 0) {
      attribution = line.replace(/^[-—–]\s*/, '').replace(/\*\*/g, '').trim();
    }
  }
  const last = quoteLines[quoteLines.length - 1];
  if (attribution.length === 0 && last !== undefined && /^[-—–]\s*\S/.test(last)) {
    attribution = quoteLines.pop()!.replace(/^[-—–]\s*/, '').replace(/\*\*/g, '').trim();
  }
  return { quote: quoteLines.join(' ').trim(), attribution };
}

function shapeEntry(role: string): SectionShapeEntry | null {
  return role in SECTION_SHAPE_BY_ROLE ? SECTION_SHAPE_BY_ROLE[role as SectionRole] : null;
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

function applyRoleProjection(
  entry: Record<string, unknown>,
  role: SectionRole,
  sectionMarkdown: string,
  units: ContentUnit[],
  sectionHeading: string,
  heroHeading: string,
  headingWanted: boolean
): void {
  const h3Units = units.filter((u) => u.h3);
  const lead = units.find((u) => !u.h3);
  switch (role) {
    case 'hero': {
      const paragraphs = (lead?.body ?? '')
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      entry.heading = heroHeading;
      entry.subheadline = paragraphs[0] ?? '';
      entry.body = paragraphs.slice(1).join('\n\n');
      entry.blocks = [
        ...paragraphs.slice(1).map((content) => ({ content, shape: 'body-prose' })),
        ...h3Units.map((u) => ({
          ...(u.heading.length > 0 ? { heading: u.heading } : {}),
          content: u.body,
          shape: 'body-prose',
        })),
      ];
      break;
    }
    case 'section-intro':
      entry.heading = sectionHeading;
      entry.body = lead?.body ?? '';
      break;
    case 'faq':
      entry.heading = sectionHeading;
      entry.items = h3Units.map((u) => ({ question: u.heading, answer: u.body }));
      break;
    case 'stats':
      entry.stats = tableRows(sectionMarkdown).map((row) => ({
        value: row[0] ?? '',
        label: row[1] ?? '',
      }));
      break;
    case 'process-steps':
      if (headingWanted && sectionHeading.length > 0) entry.heading = sectionHeading;
      entry.steps = orderedItems(sectionMarkdown).map((text, index) => ({
        step: index + 1,
        ...splitTitleDescription(text),
      }));
      break;
    case 'list-items':
      entry.items = unorderedItems(sectionMarkdown).map(splitTitleDescription);
      break;
    case 'related-links':
      entry.links = unorderedItems(sectionMarkdown).map(parseLink);
      break;
    case 'cta': {
      const link = sectionMarkdown.match(MD_LINK);
      entry.headline = h3Units[0]?.heading ?? sectionHeading;
      entry.body = lead?.body ?? h3Units[0]?.body ?? '';
      if (link) {
        entry.ctaText = link[1].trim();
        entry.ctaHref = link[2].trim();
      }
      break;
    }
    case 'callout': {
      const { quote, attribution } = parseCallout(sectionMarkdown);
      entry.quote = quote;
      entry.attribution = attribution;
      break;
    }
    case 'child-listing':
      entry.items = tableRows(sectionMarkdown).map((row) => {
        const link = parseLink(row[0] ?? '');
        return { title: link.label, href: link.href, description: row[1] ?? '' };
      });
      break;
    case 'body-prose':
    case 'client-gallery':
    case 'service-area-grid':
      break;
  }
}

function normalizeFieldValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(normalizeFieldValue).join('').trim();
  return String(value).trim();
}

function normalizeRoute(route: string): string {
  let normalized = route.toLowerCase().split('#')[0];
  if (!normalized.startsWith('/')) normalized = `/${normalized}`;
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '');
  return normalized.length === 0 ? '/' : normalized;
}

function unitBlocks(units: ContentUnit[], kind: ShapeKind): Record<string, unknown>[] {
  return units.map((u) => ({
    ...(u.heading.length > 0 ? { heading: u.heading } : {}),
    content: u.body,
    shape: BLOCK_SHAPE_BY_KIND[kind],
  }));
}

function mergeProjectedGroup(
  entry: Record<string, unknown>,
  group: ParsedGroup,
  cid: string,
  slug: string
): void {
  for (const [field, value] of Object.entries(group.projected)) {
    if (field === 'blocks') continue;
    if (PROJECTION_COLLECTION_FIELDS.has(field)) {
      if (!Array.isArray(value)) continue;
      const existing = entry[field];
      if (!Array.isArray(existing)) {
        entry[field] = value;
      } else {
        existing.push(...value);
      }
      continue;
    }
    if (!Object.prototype.hasOwnProperty.call(entry, field)) {
      entry[field] = value;
      continue;
    }
    const existingNorm = normalizeFieldValue(entry[field]);
    const valueNorm = normalizeFieldValue(value);
    if (existingNorm.length === 0 || valueNorm.length === 0 || existingNorm === valueNorm) continue;
    console.warn(`WARN: CONTENT_GROUP_CONFLICT:${slug}/${cid}:${field}`);
  }
}

const HERO_WRITER_DISPLAY_FIELDS = new Set(['subheadline', 'body']);

function isWriterBoundProp(section: CompositionSection, key: string): boolean {
  const props = section.binding?.props;
  if (!props || typeof props !== 'object') return false;
  const value = props[key] as Record<string, unknown> | null | undefined;
  return !!value && typeof value === 'object' && 'ref' in value && !('literal' in value);
}

// Assignment manifest slots key '<member>|<consumer>|<slot>' -> assigned
// source_identity. A template section's own media_path is an inert shared
// placeholder (image-slot-assignment: no sample fans out across members), so
// media_path enters member data only through the manifest binding.
function loadAssignments(compositionPath: string): Map<string, string> {
  const parent = dirname(resolve(compositionPath));
  const compositionsDir = basename(parent) === 'templates' ? dirname(parent) : parent;
  const file = join(compositionsDir, 'assignment-manifest.json');
  const map = new Map<string, string>();
  if (!existsSync(file)) return map;
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as { slots?: unknown[] };
  for (const slot of Array.isArray(manifest.slots) ? manifest.slots : []) {
    if (typeof slot !== 'object' || slot === null) continue;
    const s = slot as { page?: unknown; section?: unknown; slot?: unknown; assigned?: unknown };
    const assigned = typeof s.assigned === 'object' && s.assigned !== null
      ? (s.assigned as { source_identity?: unknown }).source_identity
      : undefined;
    if (typeof s.page !== 'string' || typeof s.section !== 'string' || typeof s.slot !== 'string'
      || typeof assigned !== 'string' || assigned === '') continue;
    map.set(`${s.page}|${s.section}|${s.slot}`, assigned);
  }
  return map;
}

function applyCompositionExtras(
  section: CompositionSection,
  entry: Record<string, unknown>,
  cid: string,
  slug: string,
  roles: string[],
  assignments: Map<string, string>
): void {
  const imageCount = Array.isArray(section.images) ? section.images.length : 0;
  let propCount = 0;
  if (section.props) {
    for (const [key, value] of Object.entries(section.props)) {
      if (
        roles.includes('hero')
        && HERO_WRITER_DISPLAY_FIELDS.has(key)
        && isWriterBoundProp(section, key)
        && normalizeFieldValue(entry[key]).length === 0
      ) {
        console.warn(`WARN: HERO_DISPLAY_OVERRIDE_SKIPPED:${slug}/${cid}:${key}`);
        continue;
      }
      entry[key] = value;
      propCount += 1;
    }
  }
  const declared: Record<string, unknown>[] = Array.isArray(section.images)
    ? section.images.flatMap((item) => {
        if (typeof item !== 'object' || item === null) return [];
        const image = { ...(item as Record<string, unknown>) };
        delete image.media_path;
        const member = isRecord(image.by_page) ? image.by_page[slug] : undefined;
        delete image.by_page;
        if (isRecord(member) && typeof member.alt === 'string' && member.alt !== '') {
          image.alt = member.alt;
        }
        return [image];
      })
    : isRecord(section.image) || section.variant === 'image'
      ? [{ slot: 'image' }]
      : [];
  for (const image of declared) {
    const slot = typeof image.slot === 'string' && image.slot !== '' ? image.slot : 'image';
    image.slot = slot;
    const bound = assignments.get(`${slug}|${cid}|${slot}`);
    if (bound !== undefined) image.media_path = bound;
  }
  if (Array.isArray(section.images) || declared.length > 0) entry.images = declared;
  if (propCount > 0 || imageCount > 0) {
    console.log(
      `COMPOSITION_OVERRIDE: Section ${cid} on ${slug} - ${propCount} prop overrides, ${imageCount} image slots preserved.`
    );
  }
}

function checkRequiredFields(
  section: CompositionSection,
  entry: Record<string, unknown>,
  cid: string,
  slug: string,
  evidence?: Evidence | null
): void {
  const errors = requiredSectionFieldErrors(section, entry, evidence);
  if (errors.length > 0) halt('SECTION_FIELD_EMPTY', `${slug}/${cid}:${errors.map(({ role, field }) => `${role}:${field}`).join(', ')}`);
}

function resolveSharedSourceSlices(
  sourceConsumers: Map<string, CompositionSection[]>,
  parsed: Map<string, string>,
  combinedSources: Set<string>,
  slug: string
): Map<CompositionSection, Map<string, ContentUnit>> {
  const bindings: Map<CompositionSection, Map<string, ContentUnit>> = new Map();
  for (const [source, consumers] of sourceConsumers) {
    if (consumers.length === 1 || !combinedSources.has(source) || !parsed.has(source)) continue;
    const units: ContentUnit[] = splitUnits(parsed.get(source)!).units.filter((unit) => unit.h3);
    const claimed: Set<string> = new Set();
    for (const section of consumers) {
      const matches: ContentUnit[] = customN1MatchHeadings(section)
        .map((heading) => units.filter((unit) => normalizeN1MatchText(unit.heading) === normalizeN1MatchText(heading)))
        .find((candidates) => candidates.length > 0) ?? [];
      if (matches.length !== 1 || claimed.has(slugifyN1Heading(matches[0].heading))) {
        halt('N1_SOURCE_UNRESOLVED', `${slug}/${source}: order=${section.order}; available H3 headings: ${units.map((unit) => unit.heading).join(', ')}`);
      }
      const unit: ContentUnit = matches[0];
      claimed.add(slugifyN1Heading(unit.heading));
      if (!bindings.has(section)) bindings.set(section, new Map());
      bindings.get(section)!.set(source, unit);
    }
    for (const unit of units) {
      if (!claimed.has(slugifyN1Heading(unit.heading))) console.warn(`WARN: ORPHAN_CONTENT:${slug}:${source}:${unit.heading}`);
    }
    console.log(`N1_SOURCE_SLICED: ${slug}/${source}: ${consumers.length} consumers`);
  }
  return bindings;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function extractPage(
  page: WriterPage,
  sections: CompositionSection[],
  metaLookup: Record<string, unknown> | null,
  assignments: Map<string, string>
): Record<string, unknown> {
  const parsed = parseSections(page.body, page.slug);
  const heroHeading = page.body.match(/^#\s+(.+)$/m)?.[1].trim() ?? '';
  const referenced = new Set<string>();
  const sourceConsumers: Map<string, CompositionSection[]> = new Map();
  const combinedSources: Set<string> = new Set();
  const authorityCache = new Map<CompositionSection, ContentAuthority>();
  const authorityOf = (section: CompositionSection): ContentAuthority => {
    let normalized = authorityCache.get(section);
    if (!normalized) {
      normalized = normalizeContentAuthority(section);
      authorityCache.set(section, normalized);
    }
    return normalized;
  };
  for (const section of sections) {
    try {
      const normalized = authorityOf(section);
      if (normalized.kind === 'writer') {
        const absent: string[] = normalized.sources.filter((source) => !parsed.has(source));
        if (absent.length > 0 && !(section.conditional && absent.length === normalized.sources.length)) {
          halt('UNRESOLVED_CONTENT_SOURCE', `${page.slug}: composition section order=${section.order} absent content source(s): ${absent.join(', ')}`);
        }
        for (const source of normalized.sources) {
          referenced.add(source);
          if (normalized.sources.length > 1) combinedSources.add(source);
          if (section.conditional && normalized.sources.every((id) => !parsed.has(id))) continue;
          if (!sourceConsumers.has(source)) sourceConsumers.set(source, []);
          sourceConsumers.get(source)!.push(section);
        }
      }
    } catch (error) {
      const cause = error as Error & { code?: string };
      if (cause.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) continue;
      halt(cause.code ?? 'CONTENT_AUTHORITY_INVALID', `${page.slug}: ${cause.message}`);
    }
  }
  for (const id of parsed.keys()) {
    if (!referenced.has(id)) console.warn(`WARN: ORPHAN_CONTENT:${page.slug}:${id}`);
  }

  const sliceBindings: Map<CompositionSection, Map<string, ContentUnit>> = resolveSharedSourceSlices(sourceConsumers, parsed, combinedSources, page.slug);
  const entries: Record<string, unknown> = {};
  const claimedConsumers = new Set<string>();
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
      halt(cause.code ?? 'CONTENT_AUTHORITY_INVALID', `${page.slug}: ${cause.message}`);
    }
    if (authority.kind === 'canonical') continue;

    if (authority.kind === 'writer' && section.conditional && authority.sources.every((source) => !parsed.has(source))) {
      console.log(`INFO: conditional section ${authority.sources.join(', ')} absent on ${page.slug} - skipped`);
      continue;
    }

    let cid: string;
    try {
      const slicedConsumer: string | undefined = authority.kind === 'writer' && authority.sources.length === 1 && sliceBindings.get(section)?.has(authority.sources[0])
        ? `${authority.sources[0]}--${slugifyN1Heading(sliceBindings.get(section)!.get(authority.sources[0])!.heading)}` : undefined;
      cid = consumerId(section.consumer === undefined && slicedConsumer !== undefined
        ? { ...section, consumer: slicedConsumer } : section, authority);
    } catch (error) {
      const cause = error as Error & { code?: string };
      halt(cause.code ?? 'CONSUMER_ID_INVALID', `${page.slug}: ${cause.message}`);
    }
    if (claimedConsumers.has(cid)) {
      halt(
        'CONSUMER_ID_COLLISION',
        `${page.slug}: consumer ID "${cid}" resolves from more than one composition section`
      );
    }
    claimedConsumers.add(cid);
    if (typeof section.component !== 'string' || section.component.length === 0) {
      halt('INVALID_INPUT', `composition section order=${section.order} missing component ID`);
    }
    const roles = declaredRoles(section).filter((role) => shapeEntry(role) !== null);

    if (authority.kind === 'props-only') {
      const entry: Record<string, unknown> = {
        sectionId: cid,
        parseStatus: 'structured',
        component: section.component,
        blocks: [],
      };
      applyCompositionExtras(section, entry, cid, page.slug, roles, assignments);
      const errors: Array<{ role: string; field: string }> = propsOnlyFieldErrors(section, entry);
      if (errors.length > 0) halt('SECTION_FIELD_EMPTY', `${page.slug}/${cid}:${errors.map(({ role, field }) => `${role}:${field}`).join(', ')}`);
      entries[cid] = entry;
      structuredCount++;
      continue;
    }

    const groups: ParsedGroup[] = authority.sources.map((source) => {
      const slice: ContentUnit | undefined = sliceBindings.get(section)?.get(source);
      const markdown: string = slice === undefined ? parsed.get(source)! : `### ${slice.heading}\n${slice.body}`;
      const { sectionHeading, units } = splitUnits(markdown);
      const kind = detectShapeKind(markdown, units);
      const projected: Record<string, unknown> = {};
      if (roles.length > 0) {
        const binding = section.binding;
        const headingWanted = binding !== undefined && (
          (binding.props !== undefined && 'heading' in binding.props)
          || (Array.isArray(binding.shown) && binding.shown.includes('heading'))
        );
        applyRoleProjection(projected, roles[0] as SectionRole, markdown, units, sectionHeading, heroHeading, headingWanted);
      }
      return { markdown, units, blocks: unitBlocks(units, kind), projected };
    });

    // No shape gate: a form mismatch is an agent finding, never a halt.
    // (Shape-acceptance retired SECTION_SHAPE_MISMATCH; detection survives
    // only as block `shape` labels via unitBlocks/detectShapeKind.)

    const entry: Record<string, unknown> = { sectionId: cid, parseStatus: 'structured', component: section.component };
    const mergedBlocks: Record<string, unknown>[] = [];
    for (const group of groups) {
      mergedBlocks.push(...(Array.isArray(group.projected.blocks) ? group.projected.blocks : group.blocks));
    }
    entry.blocks = mergedBlocks;
    for (const group of groups) {
      mergeProjectedGroup(entry, group, cid, page.slug);
    }

    applyCompositionExtras(section, entry, cid, page.slug, roles, assignments);
    const sourceHeadings: Map<string, string[]> = new Map();
    const bodyTexts: Map<string, string[]> = new Map();
    for (const source of authority.sources) {
      const markdown: string | undefined = parsed.get(source);
      if (markdown === undefined) continue;
      const lines: string[] = markdown.split('\n');
      sourceHeadings.set(source, lines
        .filter((line) => /^#{1,2}\s+/.test(line))
        .map((line) => line.replace(/^#{1,2}\s+/, '').trim()));
      bodyTexts.set(source, [lines
        .filter((line) => {
          const trimmed: string = line.trim();
          return trimmed.length > 0 && !/^#{1,6}\s/.test(trimmed) && trimmed !== '---';
        })
        .join(' ')]);
    }
    checkRequiredFields(section, entry, cid, page.slug, { sourceHeadings, bodyTexts, entry });
    entries[cid] = entry;
    structuredCount++;
  }

  if (structuredCount === 0 && sections.some((s) => s.dataSource === undefined)) {
    halt('COMPOSITION_IGNORED', `${page.slug}: composition produced zero structured entries`);
  }

  const data: Record<string, unknown> = {};
  if (metaLookup !== null) {
    if (page.route === undefined) {
      halt('INVALID_INPUT', `${page.file}: missing route frontmatter required for --meta-lookup`);
    }
    const route = normalizeRoute(page.route);
    const hit = metaLookup[route];
    if (hit !== null && typeof hit === 'object' && !Array.isArray(hit)) {
      const meta: Record<string, unknown> = {};
      for (const field of ['title', 'description'] as const) {
        const value = (hit as Record<string, unknown>)[field];
        if (typeof value === 'string') {
          meta[field] = value;
          console.warn(`WARN: META_PLAN_OVERRIDE:${route}`);
        }
      }
      if (Object.keys(meta).length > 0) data.meta = meta;
    }
  }
  return { ...data, ...entries };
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
    const { frontmatter, body } = parseFrontmatter(readFileSync(file, 'utf8'));
    const route =
      unit.route ?? (typeof frontmatter.route === 'string' ? frontmatter.route : undefined);
    pages.push({ file, slug: member, route, body: truncateAtMetadataBoundary(body) });
  }
  return pages;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const composition = JSON.parse(readFileSync(args.composition, 'utf8')) as TemplateComposition;
  if (composition.$schema !== 'template-composition-v1') {
    halt('INVALID_INPUT', `${args.composition}: $schema must be "template-composition-v1"`);
  }
  const sections = composition.contentArea?.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    halt('INVALID_INPUT', `${args.composition}: contentArea.sections must be a non-empty array`);
  }
  const metaLookup =
    args.metaLookup !== undefined
      ? (JSON.parse(readFileSync(args.metaLookup, 'utf8')) as Record<string, unknown>)
      : null;

  const pages = discoverPages(args);
  if (pages.length === 0) {
    halt('INVALID_INPUT', `--members lists no resolved members for family "${args.family}"`);
  }
  pages.sort((a, b) => a.slug.localeCompare(b.slug));

  const assignments = loadAssignments(args.composition);
  const outDir = join(args.out, 'src', 'data', args.family);
  for (const page of pages) {
    const data = extractPage(page, sections, metaLookup, assignments);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${page.slug}.json`), `${JSON.stringify(data, null, 2)}\n`);
    console.log(`EXTRACTED ${args.family}/${page.slug}`);
  }
}

if (import.meta.main) main();
