import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load, YAMLException } from 'js-yaml';
import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';
import { ValidatorHalt } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';
import { validateRenderReadyFields } from './render-ready-core';
import { buildProperNounAllowlist, requiresProperNounEvidence, validateProperNounSources, type ProperNounSpec } from './proper-noun-core';

export type WritingPageCheck = 'authoring-label-leak' | 'structure' | 'section-missing' | 'proper-noun-source';
export type WritingPageFinding = { page: string; unit_id: string; check: WritingPageCheck; kind: 'missing_sections' | 'violations'; detail: string };
export type WritingPagesInput =
  | { contentRoot: string; manifestPath: string; properNounEvidencePath: string }
  | { contentRoot: string; sequencePath: string; sequence: string[]; properNounEvidencePath: string };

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
  inputs?: { manifest_path?: string; output_path?: string; section_sequence_path?: string };
  outputs?: { deliverable_dir?: string };
};
type ManifestUnit = { unit_id: string; path: string; spec_path: string; route: string };
type UnitSpecYaml = { content_origin?: string; inputs?: { sections?: string[] } };
type WritingSpec = { content_origin: ProperNounSpec['content_origin']; sections: string[] };
type PageFrontmatter = { page_type?: string; slug?: string; route?: string };
type PageIssue = Pick<WritingPageFinding, 'check' | 'kind' | 'detail'>;

const MANIFEST_UNIT_FIELDS = ['unit_id', 'path', 'spec_path', 'route'] as const;

export function readWritingPagesInput(gateHandoffPath: string): WritingPagesInput {
  const gatePath = resolveRepoPathField(gateHandoffPath);
  const gate = readParsed<GateHandoff>('gate handoff', gatePath, JSON.parse);
  const writePath = existingPath('inputs.phase_handoff_path', gate.inputs?.phase_handoff_path, gatePath);
  const write = readParsed<WriteHandoff>('inputs.phase_handoff_path', writePath, JSON.parse);
  if (write.skill === 'write-draft-landing-copy') {
    // Landing shape: section-sequence.md names the required sections and the
    // deliverable dir holds landing-page.md. No manifest or unit spec exists.
    const deliverableDir = existingPath('outputs.deliverable_dir', write.outputs?.deliverable_dir, writePath);
    const sequencePath = existingPath('inputs.section_sequence_path', write.inputs?.section_sequence_path, writePath);
    return {
      contentRoot: deliverableDir,
      sequencePath,
      sequence: readSequenceSections(sequencePath),
      properNounEvidencePath: existingPath('inputs.proper_noun_evidence_path', gate.inputs?.proper_noun_evidence_path, gatePath)
    };
  }
  const contentRoot: string = existingPath('inputs.output_path', write.inputs?.output_path, writePath);
  return {
    contentRoot,
    manifestPath: existingPath('inputs.manifest_path', write.inputs?.manifest_path ?? join(contentRoot, 'manifest.yaml'), writePath),
    properNounEvidencePath: existingPath('inputs.proper_noun_evidence_path', gate.inputs?.proper_noun_evidence_path, gatePath)
  };
}

// section-sequence.md lists required sections as "N. **Name**" lines.
function readSequenceSections(sequencePath: string): string[] {
  const names = [...readInput('inputs.section_sequence_path', sequencePath).matchAll(/^\d+\.\s+\*\*([^*]+)\*\*/gm)].map((m) => m[1].trim());
  if (names.length === 0) throw new WritingPagesInputError('inputs.section_sequence_path', sequencePath, 'no numbered sections found');
  return names;
}

// Landing headings are free text ("Form Section" for sequence name "CTA
// (form)"), so the page is checked positionally: ## section i covers sequence
// entry i. Extra ## sections after the sequence are allowed.
function checkLandingPage(input: Extract<WritingPagesInput, { sequence: string[] }>): WritingPageFinding[] {
  const page = 'landing-page.md';
  const file = join(input.contentRoot, page);
  const source = readInput(page, file);
  const sections = [...source.matchAll(/^##\s+.+$/gm)].map((match) => match.index);
  const findings: PageIssue[] = input.sequence.flatMap((name, i) => {
    if (i >= sections.length) return [missingSection(`${name}: only ${sections.length} ## sections on the page`)];
    const end = i + 1 < sections.length ? sections[i + 1] : source.length;
    const body = source.slice(sections[i], end).split('\n').slice(1).join('\n').trim();
    if (body.length < 40) return [missingSection(`${name}: section is blank`)];
    return /\[[^\]]*\](?!\()/.test(body) ? [missingSection(`${name}: placeholder text in section`)] : [];
  });
  const specIndex: ReadonlyMap<string, ProperNounSpec> = new Map([[page, { content_origin: 'authored' }]]);
  const allowlist = requiresProperNounEvidence([file], input.contentRoot, specIndex) ? buildProperNounAllowlist(input.properNounEvidencePath) : [];
  return [
    ...findings,
    ...validateRenderReadyFields(file).map((violation): PageIssue => ({ check: 'authoring-label-leak', kind: 'violations', detail: `line ${violation.line}: ${violation.paragraph_excerpt}` })),
    ...validateProperNounSources(file, input.contentRoot, allowlist, specIndex).map((violation): PageIssue => ({ check: 'proper-noun-source', kind: 'violations', detail: `line ${violation.line}: ${violation.evidence}` }))
  ].map((issue): WritingPageFinding => ({ page, unit_id: 'landing-page', ...issue }));
}

export function checkWritingPages(input: WritingPagesInput): WritingPageFinding[] {
  if ('sequence' in input) return checkLandingPage(input);
  const pages = readManifestUnits(input.manifestPath).map((unit) => ({
    unit,
    file: join(input.contentRoot, unit.path),
    source: readInput(`page ${unit.path}`, join(input.contentRoot, unit.path)),
    spec: readSpec(resolveRepoPathField(unit.spec_path))
  }));
  const specIndex: ReadonlyMap<string, ProperNounSpec> = new Map(pages.map((page) => [page.unit.path, { content_origin: page.spec.content_origin }]));
  const files = pages.map((page) => page.file);
  const allowlist = requiresProperNounEvidence(files, input.contentRoot, specIndex) ? buildProperNounAllowlist(input.properNounEvidencePath) : [];
  return pages.flatMap(({ unit, file, source, spec }) => [
    ...structureIssues(source, unit.route, spec.sections),
    ...validateRenderReadyFields(file).map((violation): PageIssue => ({ check: 'authoring-label-leak', kind: 'violations', detail: `line ${violation.line}: ${violation.paragraph_excerpt}` })),
    ...validateProperNounSources(file, input.contentRoot, allowlist, specIndex).map((violation): PageIssue => ({ check: 'proper-noun-source', kind: 'violations', detail: `line ${violation.line}: ${violation.evidence}` }))
  ].map((issue): WritingPageFinding => ({ page: unit.path, unit_id: unit.unit_id, ...issue })));
}

function structureIssues(source: string, route: string, sections: string[]): PageIssue[] {
  const page = source.replace(/\r\n/g, '\n');
  const markers = [...page.matchAll(/^<!-- section: ([\w-]+) -->$/gm)].map((match) => match[1]);
  const specOrder = sections.filter((id) => markers.includes(id));
  const pageOrder = markers.filter((id) => sections.includes(id));
  const metadataAt = page.indexOf('<!-- METADATA -->');
  return [
    ...frontmatterIssues(page, route).map(structure),
    ...sections.filter((id) => !markers.includes(id)).map((id) => missingSection(`${id}: no section marker`)),
    ...[...new Set(pageOrder)].filter((id) => sectionBody(page, id).trim() === '').map((id) => missingSection(`${id}: section is blank`)),
    ...markers.filter((id) => !sections.includes(id)).map((id) => structure(`unexpected section marker ${id}`)),
    ...(pageOrder.join(',') === specOrder.join(',') ? [] : [structure(`section markers ${pageOrder.join(', ')} are not in spec order ${specOrder.join(', ')}`)]),
    ...(metadataAt === -1 ? [structure('missing <!-- METADATA -->')] : []),
    ...(metadataAt !== -1 && metadataAt < page.lastIndexOf('<!-- section: ') ? [structure('<!-- METADATA --> comes before the last section marker')] : []),
    ...(markers.includes('hero') && !/^# \S/m.test(sectionBody(page, 'hero')) ? [structure('hero section has no # H1')] : [])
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

// Mirrors sectionBody in client-voice-spine.test.ts: the text between a marker and the next marker or METADATA.
function sectionBody(page: string, id: string): string {
  const rest = page.slice(page.indexOf(`<!-- section: ${id} -->`)).split('\n').slice(1).join('\n');
  const next = rest.search(/^<!-- (section: |METADATA)/m);
  return next === -1 ? rest : rest.slice(0, next);
}

const structure = (detail: string): PageIssue => ({ check: 'structure', kind: 'violations', detail });
const missingSection = (detail: string): PageIssue => ({ check: 'section-missing', kind: 'missing_sections', detail });
const nonEmpty = (value: string | undefined): boolean => typeof value === 'string' && value.trim() !== '';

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
  if (!Array.isArray(sections) || !sections.every((id) => typeof id === 'string')) {
    throw new WritingPagesInputError('inputs.sections', specPath, 'unit spec has no string sections list');
  }
  const origin = spec?.content_origin;
  if (origin !== undefined && origin !== 'authored' && origin !== 'preserved') {
    throw new WritingPagesInputError('content_origin', specPath, `must be authored or preserved, got ${origin}`);
  }
  return { content_origin: origin ?? 'unknown', sections };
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
