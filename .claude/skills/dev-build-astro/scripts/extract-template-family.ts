#!/usr/bin/env bun
/**
 * extract-template-family.ts — deterministic Mode A extraction for one template family.
 *
 * Usage:
 *   bun extract-template-family.ts --family <slug> --composition <templates/[type].json>
 *       --writer <deliverables-dir> --out <project-root> [--meta-lookup <path>]
 *
 * Writes src/data/<family>/<slug>.json for every writer page whose frontmatter
 * page_type matches the composition's templateType. Implements the template branch
 * of phases/content-extraction.md Step 3 Mode A: metadata-boundary truncation,
 * section-marker parsing, content_mapping resolution, shape_kind projection,
 * composition props/images merge, required-field validation, meta-lookup override.
 * CUSTOM N:1 slicing is out of scope.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import yaml from 'js-yaml';
import {
  SECTION_SHAPE_BY_ROLE,
  type SectionRole,
  type SectionShapeEntry,
  type ShapeKind,
} from '../../_shared/schemas/section-shape-contract';

const SCRIPT_DIR = import.meta.dir;
const MARKERS = JSON.parse(
  readFileSync(join(SCRIPT_DIR, '..', '..', '_shared', 'constants', 'section-markers.json'), 'utf8')
) as { pattern_regex: string };
const BOUNDARY = JSON.parse(
  readFileSync(join(SCRIPT_DIR, '..', '..', '_shared', 'constants', 'metadata-boundary.json'), 'utf8')
) as { delimiter: string; fallback_headings: string[] };

const SECTION_START = new RegExp(MARKERS.pattern_regex);
const SECTION_END = /^<!-- \/section -->$/;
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
  writer: string;
  out: string;
  metaLookup?: string;
}

interface CompositionSection {
  order?: number;
  component?: string;
  shape?: string;
  content_mapping?: string;
  conditional?: boolean;
  props?: Record<string, unknown>;
  images?: unknown[];
  dataSource?: unknown;
  content_atoms?: Array<{ role?: string }>;
}

interface TemplateComposition {
  $schema?: string;
  templateType?: string;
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
  for (const required of ['family', 'composition', 'writer', 'out']) {
    if (!args[required]) halt('INVALID_INPUT', `missing required --${required}`);
  }
  return {
    family: args.family!,
    composition: args.composition!,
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

function parseSections(body: string, page: string): Map<string, string> {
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
    if (currentId !== null) buffer.push(line);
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
  heroHeading: string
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
      entry.items = h3Units.map((u) => ({ question: u.heading, answer: u.body }));
      break;
    case 'stats':
      entry.stats = tableRows(sectionMarkdown).map((row) => ({
        value: row[0] ?? '',
        label: row[1] ?? '',
      }));
      break;
    case 'process-steps':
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

function extractPage(
  page: WriterPage,
  sections: CompositionSection[],
  metaLookup: Record<string, unknown> | null
): Record<string, unknown> {
  const parsed = parseSections(page.body, page.slug);
  const heroHeading = page.body.match(/^#\s+(.+)$/m)?.[1].trim() ?? '';
  const referenced = new Set(
    sections.map((s) => s.content_mapping).filter((m): m is string => typeof m === 'string')
  );
  for (const id of parsed.keys()) {
    if (!referenced.has(id)) console.warn(`WARN: ORPHAN_CONTENT:${page.slug}:${id}`);
  }

  const entries: Record<string, unknown> = {};
  let structuredCount = 0;
  for (const section of sections) {
    if (section.dataSource !== undefined) continue;
    const mapping = section.content_mapping;
    const sectionMarkdown = typeof mapping === 'string' ? parsed.get(mapping) : undefined;
    if (sectionMarkdown === undefined) {
      if (section.conditional) {
        console.log(
          `INFO: conditional section ${mapping ?? '(unmapped)'} absent on ${page.slug} - skipped`
        );
        continue;
      }
      halt(
        'UNRESOLVED_CONTENT_SOURCE',
        `${page.slug}: composition section order=${section.order} content_mapping "${mapping ?? ''}" not found in writer sections`
      );
    }

    if (typeof section.component !== 'string' || section.component.length === 0) {
      halt('INVALID_INPUT', `composition section order=${section.order} missing component ID`);
    }
    const { sectionHeading, units } = splitUnits(sectionMarkdown);
    const kind = detectShapeKind(sectionMarkdown, units);
    const roles = declaredRoles(section).filter((role) => shapeEntry(role) !== null);
    const allowedKinds = new Set(roles.map((role) => shapeEntry(role)!.shape_kind));
    if (roles.length > 0 && !allowedKinds.has(kind)) {
      halt(
        'SECTION_SHAPE_MISMATCH',
        `${page.slug}/${mapping} declared=${roles.join(',')} detected=${kind} writer_pattern_hint=${shapeEntry(roles[0])!.writer_pattern}`
      );
    }

    const entry: Record<string, unknown> = {
      sectionId: mapping,
      parseStatus: 'structured',
      component: section.component,
      blocks: units.map((u) => ({
        ...(u.heading.length > 0 ? { heading: u.heading } : {}),
        content: u.body,
        shape: BLOCK_SHAPE_BY_KIND[kind],
      })),
    };
    if (roles.length > 0) {
      applyRoleProjection(entry, roles[0] as SectionRole, sectionMarkdown, units, sectionHeading, heroHeading);
    }

    const propCount = section.props ? Object.keys(section.props).length : 0;
    const imageCount = Array.isArray(section.images) ? section.images.length : 0;
    if (section.props) {
      for (const [key, value] of Object.entries(section.props)) entry[key] = value;
    }
    if (Array.isArray(section.images)) entry.images = section.images;
    if (propCount > 0 || imageCount > 0) {
      console.log(
        `COMPOSITION_OVERRIDE: Section ${mapping} on ${page.slug} - ${propCount} prop overrides, ${imageCount} image slots preserved.`
      );
    }

    for (const role of roles) {
      for (const field of shapeEntry(role)!.required_fields) {
        if (normalizeFieldValue(entry[field]).length === 0) {
          halt('SECTION_FIELD_EMPTY', `${page.slug}/${mapping}:${role}:${field}`);
        }
      }
    }

    entries[mapping!] = entry;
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

function walkMarkdown(dir: string): string[] {
  const out: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const ent of entries) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkMarkdown(full));
    else if (ent.isFile() && ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function discoverPages(writerDir: string, templateType: string): WriterPage[] {
  const pages: WriterPage[] = [];
  for (const file of walkMarkdown(writerDir)) {
    const { frontmatter, body } = parseFrontmatter(readFileSync(file, 'utf8'));
    const pageType =
      typeof frontmatter.page_type === 'string' ? frontmatter.page_type.toLowerCase() : '';
    if (pageType.length === 0) {
      console.warn(`WARN: ${file} has no page_type frontmatter - skipped`);
      continue;
    }
    if (pageType !== templateType) continue;
    const slug = frontmatter.slug;
    if (typeof slug !== 'string' || slug.length === 0) {
      halt('INVALID_INPUT', `${file}: missing slug frontmatter`);
    }
    pages.push({
      file,
      slug,
      route: typeof frontmatter.route === 'string' ? frontmatter.route : undefined,
      body: truncateAtMetadataBoundary(body),
    });
  }
  return pages;
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const composition = JSON.parse(readFileSync(args.composition, 'utf8')) as TemplateComposition;
  if (composition.$schema !== 'template-composition-v1') {
    halt('INVALID_INPUT', `${args.composition}: $schema must be "template-composition-v1"`);
  }
  const templateType = (
    composition.templateType ?? basename(args.composition, '.json')
  ).toLowerCase();
  const sections = composition.contentArea?.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    halt('INVALID_INPUT', `${args.composition}: contentArea.sections must be a non-empty array`);
  }
  const metaLookup =
    args.metaLookup !== undefined
      ? (JSON.parse(readFileSync(args.metaLookup, 'utf8')) as Record<string, unknown>)
      : null;

  const pages = discoverPages(args.writer, templateType);
  if (pages.length === 0) {
    halt('INVALID_INPUT', `no writer pages with page_type "${templateType}" under ${args.writer}`);
  }
  pages.sort((a, b) => a.slug.localeCompare(b.slug));

  const outDir = join(args.out, 'src', 'data', args.family);
  for (const page of pages) {
    const data = extractPage(page, sections, metaLookup);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${page.slug}.json`), `${JSON.stringify(data, null, 2)}\n`);
    console.log(`EXTRACTED ${args.family}/${page.slug}`);
  }
}

main();
