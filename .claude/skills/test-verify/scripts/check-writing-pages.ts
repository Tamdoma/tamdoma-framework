import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, YAMLException } from 'js-yaml';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { LandingCensusError, readLandingCensus } from '../../_shared/libraries/landing-census';
import { hasSectionBody, splitSections } from '../../_shared/libraries/page-sections';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';
import { validateRenderReadyFields } from './render-ready-core';
import { buildProperNounAllowlist, requiresProperNounEvidence, validateProperNounSources, type ProperNounSpec } from './proper-noun-core';

export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source' | 'services-links';
export type WritingPageFinding =
  | ({ page: string; unit_id: string } & PageIssue)
  | ({ page: string; section: string; producer: string } & PageIssue);
export type ManifestPagesInput = { contentRoot: string; manifestPath: string; properNounEvidencePath: string };
export type LandingPagesInput = { deliverableDir: string; producer: string; evidencePaths: string[] };
export type WritingPagesInput = ManifestPagesInput | LandingPagesInput;

export class WritingPagesInputError extends Error {
  readonly field: string;
  readonly path: string;

  constructor(field: string, path: string, detail: string) {
    super(`${field}: ${detail}: ${path}`);
    this.name = 'WritingPagesInputError';
    this.field = field;
    this.path = path;
  }
}

type GateHandoff = { inputs?: { phase_handoff_path?: string; proper_noun_evidence_path?: string } };
type WriteHandoff = {
  skill?: string;
  inputs?: {
    manifest_path?: string;
    output_path?: string;
    campaign_brief_path?: string;
    testimonials_path?: string;
    voc_research_path?: string;
    approved_copy_path?: string;
    voice_path?: string;
  };
  outputs?: { deliverable_dir?: string };
};
type ManifestUnit = { unit_id: string; path: string; spec_path: string; route: string };
type UnitSpecYaml = { content_origin?: string; inputs?: { sections?: string[] | null; reviews?: unknown; internal_links?: unknown } };
type ServicesRow = { href: string | undefined; featured: boolean };
type WritingSpec = { content_origin: ProperNounSpec['content_origin']; sections: string[]; carried: string[]; servicesRows: ServicesRow[] };
type PageReview = { reviewer: string; stars: number; quote: string } & (
  { source: string } | { source?: undefined; age: string; topic: string }
);
type PageFrontmatter = { page_type?: string; slug?: string; route?: string };
type PageIssue = { check: WritingPageCheck; kind: 'missing_sections' | 'violations'; detail: string };
type LandingSection = { name: string; line: number; body: string };
type LandingFile = { file: string; path: string; sections: LandingSection[] };

const MANIFEST_UNIT_FIELDS = ['unit_id', 'path', 'spec_path', 'route'] as const;
const LANDING_PRODUCER = 'write-draft-landing-copy';
const LANDING_EVIDENCE_KEYS = ['campaign_brief_path', 'testimonials_path', 'voc_research_path', 'approved_copy_path', 'voice_path'] as const;
// Shared-file evidence the writer reads "when present in the handoff or prep context"
// (write-draft-landing-copy SKILL.md Step 1.5), same mechanism as testimonials.
const LANDING_SHARED_EVIDENCE = [
  '/.spec/shared/business/customers/testimonials.md',
  '/.spec/shared/business/brand/approved-copy.md',
  '/.spec/shared/business/brand/voice.md'
] as const;
const LANDING_FILES = [
  { file: 'landing-page.md', role: 'base page' },
  { file: 'disclaimer.md', role: 'legal page' },
  { file: 'privacy-policy.md', role: 'legal page' },
  { file: 'prep/section-sequence.md', role: 'section sequence' }
] as const;
const LANDING_SPEC_INDEX: ReadonlyMap<string, ProperNounSpec> = new Map([
  ['landing-page.md', { content_origin: 'authored', carried: [] }],
  ['disclaimer.md', { content_origin: 'preserved', carried: [] }],
  ['privacy-policy.md', { content_origin: 'preserved', carried: [] }]
]);
const LANDING_PLACEHOLDER = /\[[^\]]*\](?!\()/;
const LANDING_MIN_SECTION_CHARS = 40;

export function readWritingPagesInput(gateHandoffPath: string): WritingPagesInput {
  const gatePath = resolveRepoPathField(gateHandoffPath);
  const gate = readParsed<GateHandoff>('gate handoff', gatePath, JSON.parse);
  const writePath = existingPath('inputs.phase_handoff_path', gate.inputs?.phase_handoff_path, gatePath);
  const write = readParsed<WriteHandoff>('inputs.phase_handoff_path', writePath, JSON.parse);
  if (write.skill === LANDING_PRODUCER) return landingInput(gate, write, writePath);
  const contentRoot: string = existingPath('inputs.output_path', write.inputs?.output_path, writePath);
  return {
    contentRoot,
    manifestPath: existingPath('inputs.manifest_path', write.inputs?.manifest_path ?? join(contentRoot, 'manifest.yaml'), writePath),
    properNounEvidencePath: existingPath('inputs.proper_noun_evidence_path', gate.inputs?.proper_noun_evidence_path, gatePath)
  };
}

function landingInput(gate: GateHandoff, write: WriteHandoff, writePath: string): LandingPagesInput {
  const deliverableDir: string = existingPath('outputs.deliverable_dir', write.outputs?.deliverable_dir, writePath);
  const writerEvidence: string[] = LANDING_EVIDENCE_KEYS.flatMap((key) => {
    const value = write.inputs?.[key];
    return nonEmpty(value) ? [resolveRepoPathField(value)] : [];
  });
  const sharedEvidence: string[] = LANDING_SHARED_EVIDENCE.map(resolveRepoPathField).filter(existsSync);
  const gateEvidence: string[] = nonEmpty(gate.inputs?.proper_noun_evidence_path) ? [resolveRepoPathField(gate.inputs.proper_noun_evidence_path)] : [];
  return {
    deliverableDir,
    producer: LANDING_PRODUCER,
    evidencePaths: [...writerEvidence, ...sharedEvidence, ...gateEvidence]
  };
}

export function checkWritingPages(input: WritingPagesInput): WritingPageFinding[] {
  return 'deliverableDir' in input ? landingFindings(input) : manifestFindings(input);
}

function manifestFindings(input: ManifestPagesInput): WritingPageFinding[] {
  const pages = readManifestUnits(input.manifestPath).map((unit) => ({
    unit,
    file: join(input.contentRoot, unit.path),
    source: readInput(`page ${unit.path}`, join(input.contentRoot, unit.path)),
    spec: readSpec(resolveRepoPathField(unit.spec_path))
  }));
  const specIndex: ReadonlyMap<string, ProperNounSpec> = new Map(pages.map((page) => [page.unit.path, { content_origin: page.spec.content_origin, carried: page.spec.carried }]));
  const files = pages.map((page) => page.file);
  const allowlist = requiresProperNounEvidence(files, input.contentRoot, specIndex) ? buildProperNounAllowlist(input.properNounEvidencePath) : [];
  return pages.flatMap(({ unit, file, source, spec }) => [
    ...structureIssues(source, unit.route, spec.sections),
    ...servicesLinksIssues(source, spec.servicesRows),
    ...validateRenderReadyFields(file).map((violation): PageIssue => ({ check: 'authoring-label-leak', kind: 'violations', detail: `line ${violation.line}: ${violation.paragraph_excerpt}` })),
    ...validateProperNounSources(file, input.contentRoot, allowlist, specIndex).map((violation): PageIssue => ({ check: 'proper-noun-source', kind: 'violations', detail: `line ${violation.line}: ${violation.evidence}` }))
  ].map((issue): WritingPageFinding => ({ page: unit.path, unit_id: unit.unit_id, ...issue })));
}

function landingFindings(input: LandingPagesInput): WritingPageFinding[] {
  const issue = (page: string, section: string, value: PageIssue): WritingPageFinding => ({ page, section, producer: input.producer, ...value });
  const entries = LANDING_FILES.map(({ file, role }) => {
    const path = join(input.deliverableDir, file);
    return { file, role, path, source: readText(path) };
  });
  const missing = entries
    .filter((entry) => entry.source === null)
    .map((entry) => issue(entry.file, entry.role, missingSection(`missing required ${entry.role} ${entry.file}`)));
  const pages: LandingFile[] = entries.flatMap((entry) =>
    entry.source === null ? [] : [{ file: entry.file, path: entry.path, sections: sectionHeadings(entry.source) }]
  );
  const sequence = landingSequence(input.deliverableDir);
  const basePage = pages.find((page) => page.file === 'landing-page.md');
  return [
    ...missing,
    ...sequence.issues.map((value) => issue('prep/section-sequence.md', 'section sequence', value)),
    ...sequence.sections.flatMap((name, index) =>
      landingSectionIssues(basePage, name, sequence.sections[index - 1]).map((value) => issue('landing-page.md', name, value))
    ),
    ...pages.flatMap((page) =>
      validateRenderReadyFields(page.path).map((violation) =>
        issue(page.file, headingAt(page.sections, violation.line), { check: 'authoring-label-leak', kind: 'violations', detail: `line ${violation.line}: ${violation.paragraph_excerpt}` })
      )
    ),
    ...landingProperNounFindings(basePage, input)
  ];
}

// A missing sequence file is already reported per file, so it never becomes a second finding here.
function landingSequence(deliverableDir: string): { sections: string[]; issues: PageIssue[] } {
  try {
    return { sections: [...readLandingCensus(deliverableDir).sections], issues: [] };
  } catch (error) {
    if (!(error instanceof LandingCensusError)) throw error;
    if (error.code === 'EMPTY_SECTION_SEQUENCE') return { sections: [], issues: [emptySequence()] };
    return sequenceWithoutCensus(deliverableDir);
  }
}

// The census only reaches the sequence once the base and legal pages exist. A missing legal page
// must not end the section checks (plan D3), so the sequence file is read on its own.
function sequenceWithoutCensus(deliverableDir: string): { sections: string[]; issues: PageIssue[] } {
  const source = readText(join(deliverableDir, 'prep/section-sequence.md'));
  if (source === null) return { sections: [], issues: [] };
  const sections = source.split('\n').flatMap((line) => {
    const head = /^\s*\d+\.\s+(.+)$/.exec(line)?.[1];
    if (head === undefined) return [];
    const bold = /^\s*\*\*(.+?)\*\*/.exec(head)?.[1];
    if (bold !== undefined) return [bold.trim()].filter((name) => name.length > 0);
    const stop = head.search(/[.,:—–]/);
    return [(stop === -1 ? head : head.slice(0, stop)).trim()].filter((name) => name.length > 0);
  });
  return { sections, issues: sections.length === 0 ? [emptySequence()] : [] };
}

function landingSectionIssues(basePage: LandingFile | undefined, name: string, previousName: string | undefined): PageIssue[] {
  if (basePage === undefined) return [];
  const heading = sectionForName(basePage.sections, name);
  if (heading === undefined) return [missingSection(`${name}: no ## heading on the base page`)];
  const previousHeading: LandingSection | undefined = previousName === undefined ? undefined : sectionForName(basePage.sections, previousName);
  if (previousHeading !== undefined && heading.line <= previousHeading.line) return [structure(`${name}: section is not after ${previousName} in census sequence order`)];
  if (heading.body.replace(/\s/g, '').length < LANDING_MIN_SECTION_CHARS) return [missingSection(`${name}: section body is blank`)];
  if (LANDING_PLACEHOLDER.test(heading.body)) return [missingSection(`${name}: section body has placeholder text`)];
  return [];
}

function landingProperNounFindings(basePage: LandingFile | undefined, input: LandingPagesInput): WritingPageFinding[] {
  if (basePage === undefined) return [];
  if (!requiresProperNounEvidence([basePage.path], input.deliverableDir, LANDING_SPEC_INDEX)) return [];
  const allowlist = input.evidencePaths.flatMap((path) => {
    try {
      return buildProperNounAllowlist(path);
    } catch {
      return [];
    }
  });
  if (allowlist.length === 0) {
    return [
      {
        page: basePage.file,
        section: 'whole page',
        producer: input.producer,
        check: 'proper-noun-source',
        kind: 'violations',
        detail: `missing native evidence: ${input.evidencePaths.length === 0 ? 'none resolved' : input.evidencePaths.join(', ')}`
      }
    ];
  }
  return validateProperNounSources(basePage.path, input.deliverableDir, allowlist, LANDING_SPEC_INDEX).map((violation): WritingPageFinding => ({
    page: basePage.file,
    section: headingAt(basePage.sections, violation.line),
    producer: input.producer,
    check: 'proper-noun-source',
    kind: 'violations',
    detail: `line ${violation.line}: ${violation.evidence}`
  }));
}

function sectionHeadings(page: string): LandingSection[] {
  const lines = page.replace(/\r\n/g, '\n').split('\n');
  const heads = lines.flatMap((line, index) => {
    const match = /^## (?!#)(.+)$/.exec(line);
    return match === null ? [] : [{ name: match[1].trim(), index }];
  });
  return heads.map((head, position) => ({
    name: head.name,
    line: head.index + 1,
    body: lines.slice(head.index + 1, heads[position + 1]?.index ?? lines.length).join('\n')
  }));
}

const headingTokens = (name: string): string[] =>
  name.replace(/ Section$/i, '').toLowerCase().split(/[^a-z0-9]+/).filter((token) => token.length > 0);

// A census section matches the first ## heading carrying the name's first alphanumeric token:
// Hero -> "Hero Section", Proof -> "Social Proof Section", Form (CTA) -> "Form Section".
function sectionForName(sections: LandingSection[], name: string): LandingSection | undefined {
  const token = headingTokens(name)[0];
  if (token === undefined) return undefined;
  return sections.find((section) => headingTokens(section.name).includes(token));
}

function headingAt(sections: LandingSection[], line: number): string {
  const preceding = sections.filter((section) => section.line <= line);
  return preceding.length === 0 ? 'whole page' : preceding[preceding.length - 1].name;
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
}

function structureIssues(source: string, route: string, sections: string[]): PageIssue[] {
  const page = source.replace(/\r\n/g, '\n');
  const split = splitSections(page);
  const markers = split.map((section) => section.id);
  const bodies = new Map<string, string>();
  for (const section of split) {
    if (!bodies.has(section.id)) bodies.set(section.id, section.body);
  }
  const specOrder = sections.filter((id) => markers.includes(id));
  const pageOrder = markers.filter((id) => sections.includes(id));
  const metadataAt = page.indexOf('<!-- METADATA -->');
  return [
    ...frontmatterIssues(page, route).map(structure),
    ...sections.filter((id) => !markers.includes(id)).map((id) => missingSection(`${id}: no section marker`)),
    ...[...new Set(pageOrder)].filter((id) => !hasSectionBody(bodies.get(id) ?? '')).map((id) => missingSection(`${id}: section is blank`)),
    ...markers.filter((id) => !sections.includes(id)).map((id) => structure(`unexpected section marker ${id}`)),
    ...(pageOrder.join(',') === specOrder.join(',') ? [] : [structure(`section markers ${pageOrder.join(', ')} are not in spec order ${specOrder.join(', ')}`)]),
    ...(metadataAt === -1 ? [structure('missing <!-- METADATA -->')] : []),
    ...(metadataAt !== -1 && metadataAt < page.lastIndexOf('<!-- section: ') ? [structure('<!-- METADATA --> comes before the last section marker')] : [])
  ];
}

function frontmatterIssues(page: string, route: string): string[] {
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(page);
  if (match === null) return ['missing frontmatter'];
  const frontmatter = (load(match[1]) as PageFrontmatter | null) ?? {};
  return [
    ...(nonEmpty(frontmatter.page_type) ? [] : ['frontmatter page_type is empty']),
    ...(nonEmpty(frontmatter.slug) ? [] : ['frontmatter slug is empty']),
    ...(frontmatter.route === route ? [] : [`frontmatter route ${String(frontmatter.route)} differs from manifest route ${route}`])
  ];
}

const structure = (detail: string): PageIssue => ({ check: 'structure', kind: 'violations', detail });
const missingSection = (detail: string): PageIssue => ({ check: 'section-missing', kind: 'missing_sections', detail });
const emptySequence = (): PageIssue => missingSection('sequence declares no ordered sections');
const nonEmpty = (value: string | undefined): value is string => typeof value === 'string' && value.trim() !== '';

function readManifestUnits(manifestPath: string): ManifestUnit[] {
  const manifest = readParsed<{ units?: Array<Partial<ManifestUnit>> } | null>('inputs.manifest_path', manifestPath, load);
  const units = manifest?.units;
  if (!Array.isArray(units)) throw new WritingPagesInputError('units', manifestPath, 'manifest has no units array');
  return units.map((unit, index) => {
    const missing = MANIFEST_UNIT_FIELDS.find((field) => !nonEmpty(unit[field]));
    if (missing !== undefined) throw new WritingPagesInputError(`units[${index}].${missing}`, manifestPath, 'missing field');
    return unit as ManifestUnit;
  });
}

function readSpec(specPath: string): WritingSpec {
  const spec = readParsed<UnitSpecYaml | null>('units[].spec_path', specPath, load);
  const sections = spec?.inputs?.sections;
  if (sections === null) throw new WritingPagesInputError('inputs.sections', specPath, 'MISSING_INPUT: inputs.sections');
  if (!Array.isArray(sections) || !sections.every((id) => typeof id === 'string')) {
    throw new WritingPagesInputError('inputs.sections', specPath, 'unit spec has no string sections list');
  }
  const origin = spec?.content_origin;
  if (origin !== undefined && origin !== 'authored' && origin !== 'preserved') {
    throw new WritingPagesInputError('content_origin', specPath, `must be authored or preserved, got ${origin}`);
  }
  return { content_origin: origin ?? 'unknown', sections, carried: carriedReviews(spec?.inputs?.reviews, specPath), servicesRows: servicesRowsOf(spec?.inputs?.internal_links, specPath) };
}

// An absent inputs.reviews key carries nothing, so the page is scanned whole.
function carriedReviews(reviews: unknown, specPath: string): string[] {
  if (reviews === undefined) return [];
  if (!Array.isArray(reviews)) throw new WritingPagesInputError('inputs.reviews', specPath, 'must be a list of {reviewer, stars, quote, source}');
  return reviews.flatMap((row: unknown, index) => {
    if (!isPageReview(row)) throw new WritingPagesInputError('inputs.reviews', specPath, `row ${index} must have string reviewer and quote, numeric stars, and a string source or legacy age and topic`);
    // Older specs carry age and topic instead of a source. Keep scanning their text as before.
    return row.source === undefined ? [] : [row.quote, row.reviewer];
  });
}

function servicesRowsOf(links: unknown, specPath: string): ServicesRow[] {
  if (links === undefined) return [];
  if (!Array.isArray(links)) throw new WritingPagesInputError('inputs.internal_links', specPath, 'must be a list of link rows');
  return links.flatMap((row: unknown, index: number): ServicesRow[] => {
    if (typeof row !== 'object' || row === null) throw new WritingPagesInputError('inputs.internal_links', specPath, `row ${index} must be a mapping`);
    const fields = row as Record<string, unknown>;
    if (fields.section !== 'services-grid') return [];
    return [{ href: typeof fields.href === 'string' ? fields.href : undefined, featured: fields.featured === true }];
  });
}

const servicesLinks = (detail: string): PageIssue => ({ check: 'services-links', kind: 'violations', detail });

function servicesLinksIssues(source: string, rows: readonly ServicesRow[]): PageIssue[] {
  if (rows.length === 0) return [];
  const body: string = splitSections(source.replace(/\r\n/g, '\n')).find((section) => section.id === 'services-grid')?.body ?? '';
  const links = [...body.matchAll(/\[[^\]]*\]\(([^)]*)\)/g)].map((match) => ({
    href: match[1],
    suffix: body.slice(match.index + match[0].length).split('\n', 1)[0]!
  }));
  const hrefOrder = (values: readonly (string | undefined)[]): string => values.map((value) => value ?? '').join(', ');
  return [
    ...(hrefOrder(links.map((link) => link.href)) === hrefOrder(rows.map((row) => row.href)) ? [] : [servicesLinks(`services-grid links ${hrefOrder(links.map((link) => link.href))} do not match spec rows ${hrefOrder(rows.map((row) => row.href))} in order`)]),
    ...rows.flatMap((row: ServicesRow, index: number): PageIssue[] => {
      const link = links[index];
      if (link === undefined || link.href !== row.href) return [];
      if (row.featured && !/^:[ \t]*\S/.test(link.suffix)) return [servicesLinks(`services-grid link ${row.href} is a featured row with no one short line after it`)];
      if (!row.featured && link.suffix.trim() !== '') return [servicesLinks(`services-grid link ${row.href} is a plain row with a line after it`)];
      return [];
    })
  ];
}

function isPageReview(row: unknown): row is PageReview {
  if (typeof row !== 'object' || row === null) return false;
  const fields = row as Record<string, unknown>;
  return typeof fields.reviewer === 'string' && typeof fields.quote === 'string' && typeof fields.stars === 'number'
    && (typeof fields.source === 'string' || (fields.source === undefined && typeof fields.age === 'string' && typeof fields.topic === 'string'));
}

function existingPath(field: string, value: string | undefined, source: string): string {
  if (!nonEmpty(value)) throw new WritingPagesInputError(field, source, 'missing field');
  const resolved = resolveRepoPathField(value as string);
  if (!existsSync(resolved)) throw new WritingPagesInputError(field, resolved, 'path not found');
  return resolved;
}

function readInput(field: string, path: string): string {
  if (!existsSync(path)) throw new WritingPagesInputError(field, path, 'file not found');
  return readFileSync(path, 'utf8');
}

function readParsed<T>(field: string, path: string, parse: (text: string) => unknown): T {
  const text = readInput(field, path);
  try {
    return parse(text) as T;
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof YAMLException) throw new WritingPagesInputError(field, path, `unparseable: ${error.message}`);
    throw error;
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error('usage: bun .claude/skills/test-verify/scripts/check-writing-pages.ts <gate-handoff.json>');
    process.exit(2);
  }
  try {
    const findings = checkWritingPages(readWritingPagesInput(args[0]));
    console.log(JSON.stringify({ findings }));
    process.exit(findings.length === 0 ? 0 : 1);
  } catch (error) {
    if (!(error instanceof WritingPagesInputError || error instanceof ValidatorHalt)) throw error;
    console.error(`check-writing-pages: ${error.message}`);
    process.exit(2);
  }
}
