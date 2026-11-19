import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { load } from 'js-yaml';
import { extractMarkdownBody } from '../../_shared/libraries/humanizer-validator/scripts/lib/markdown-body';
import { splitParagraphs } from '../../_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter';
import { ValidatorHalt, type Violation } from '../../_shared/libraries/humanizer-validator/scripts/lib/types';

export type ProperNounSpec = { content_origin: 'authored' | 'preserved' | 'unknown'; carried: readonly string[] };

const TITLE_PREFIXES = ['Dr.', 'Prof.', 'Mr.', 'Ms.', 'Mrs.'];
const CREDENTIAL_SUFFIXES = ['MD', 'DDS', 'PhD', 'JD', 'RN', 'Esq.'];
const CREDENTIAL_SUFFIX_PATTERN = '(?:MD|DDS|PhD|JD|RN|Esq\\.)(?=$|[\\s,.;:)])';
const TITLE_PREFIX_PATTERN = '(?:Dr\\.|Prof\\.|Mr\\.|Ms\\.|Mrs\\.)';
const TITLE_NAME_TOKEN_PATTERN = "[A-Z][A-Za-z.'-]+";
const TITLE_PATTERN = new RegExp(`\\b(?:${TITLE_PREFIX_PATTERN}\\s+${TITLE_NAME_TOKEN_PATTERN}(?:\\s+${TITLE_NAME_TOKEN_PATTERN}){1,3}(?:,\\s*${CREDENTIAL_SUFFIX_PATTERN})?|${TITLE_PREFIX_PATTERN}\\s+${TITLE_NAME_TOKEN_PATTERN},\\s*${CREDENTIAL_SUFFIX_PATTERN})`, 'g');
const CREDENTIAL_PATTERN = new RegExp(`\\b[A-Z][A-Za-z.'-]+(?:\\s+[A-Z][A-Za-z.'-]+){1,3},\\s*${CREDENTIAL_SUFFIX_PATTERN}`, 'g');
const AFFILIATION_PATTERN = /\b(?:at|from|with|joined|leads|founded|serves)\s+([A-Z][A-Za-z&.'-]+(?:\s+(?:[A-Z][A-Za-z&.'-]+|&)){0,6}\s(?:Clinic|Group|Hospital|University|College|Institute|Center|Centre|Partners|Associates|Labs|Studio|Studios|Inc\.|LLC))\b/g;
const INSCOPE_PATH_PARTS = [
  'core-pages',
  'service-pages',
  'location-pages',
  'solution-pages',
  'industry-pages',
  'case-study-pages',
  'resource-pages'
];
const LIST_FIELD_KEYS = ['aliases', 'alias', 'credentials', 'credential', 'affiliations', 'affiliation'];
const TABLE_FIELD_KEYS = ['display_name', 'name', 'aliases', 'credentials', 'affiliations'];

interface EvidenceFrontmatter {
  inputs?: {
    business?: {
      name?: string;
    };
    brand?: {
      name?: string;
    };
  };
}

export interface EvidenceRecord {
  source_relative_path: string;
  source_heading: string;
  label: string;
  display_name: string;
  aliases: string[];
  credentials: string[];
  affiliations: string[];
}

export interface ProperNounCandidate {
  surface: string;
  line: number;
  kind: 'person' | 'credential' | 'affiliation';
  paragraph_excerpt: string;
}

export interface ProperNounAllowlistEntry {
  source_record_key: string;
  record: EvidenceRecord;
  allowed_surface_forms: string[];
}

export function loadEvidenceRecords(evidencePath: string): EvidenceRecord[] {
  if (!evidencePath) throw new ValidatorHalt('MISSING_INPUT', 'Missing proper_noun_evidence_path');
  if (!existsSync(evidencePath)) throw new ValidatorHalt('MISSING_INPUT', `Proper-noun evidence path not found: ${evidencePath}`);
  const files = statSync(evidencePath).isDirectory() ? walkMarkdown(evidencePath) : [evidencePath];
  const records = files.flatMap((file) => recordsFromMarkdown(file, statSync(evidencePath).isDirectory() ? evidencePath : dirname(evidencePath)));
  if (records.length === 0) throw new ValidatorHalt('MISSING_INPUT', `No proper-noun evidence records found under: ${evidencePath}. Expected one of: heading plus bullet key: value fields; frontmatter inputs.business.name or inputs.brand.name; roster tables with Display Name or Name columns.`);
  return records;
}

export function deriveSourceRecordKey(record: EvidenceRecord): string {
  const normalized = normalizeName(record.display_name || record.label || record.source_heading);
  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return `${record.source_relative_path}|${record.source_heading}|${record.label}`.toLowerCase();
  const family = tokens[tokens.length - 1];
  const given = tokens.slice(0, -1).sort().join(',');
  return `${family}|${given}`;
}

export function generateAllowedSurfaceForms(record: EvidenceRecord): string[] {
  const names = unique([record.display_name, record.label, record.source_heading, ...record.aliases].filter((value) => value.trim().length > 0));
  const forms = new Set<string>();
  for (const name of names) {
    addForm(forms, name);
    addForm(forms, stripCredentials(name));
    const honorific = TITLE_PREFIXES.find((prefix) => name.startsWith(`${prefix} `));
    const tokens = stripCredentials(stripHonorific(name)).split(/\s+/).filter(Boolean);
    const family = tokens[tokens.length - 1];
    if (honorific && family) addForm(forms, `${honorific} ${family}`);
    for (const credential of record.credentials) {
      addForm(forms, `${stripCredentials(name)}, ${credential}`);
      if (honorific && family) addForm(forms, `${honorific} ${family}, ${credential}`);
    }
  }
  for (const affiliation of record.affiliations) addForm(forms, affiliation);
  return Array.from(forms).sort((left, right) => left.localeCompare(right));
}

// Carried text (the page's own spec reviews) is blanked to equal-length spaces, so line numbers and paragraph breaks stay.
export function extractCandidatesFromMarkdown(filePath: string, carried: readonly string[]): ProperNounCandidate[] {
  const source = carried
    .filter((text) => text.length > 0)
    .toSorted((left, right) => right.length - left.length)
    .reduce((result, text) => result.replaceAll(text, ' '.repeat(text.length)), readFileSync(filePath, 'utf8'));
  const body = extractMarkdownBody(source);
  const split = splitParagraphs(body.body, body.line_offset, filePath);
  return split.paragraphs
    .filter((paragraph) => paragraph.skip === undefined)
    .flatMap((paragraph) => paragraph.sentences.flatMap((sentence) => [
      ...matches(sentence, TITLE_PATTERN, 'person' as const),
      ...matches(sentence, CREDENTIAL_PATTERN, 'credential' as const),
      ...affiliationMatches(sentence)
    ].map((match) => {
      const surface = normalizeCandidateSurface(match);
      return {
        surface,
        line: paragraph.start_line,
        kind: surface.includes(',') ? 'credential' : surface.endsWith('Clinic') || surface.endsWith('Group') || surface.endsWith('Hospital') || surface.endsWith('University') || surface.endsWith('Institute') || surface.endsWith('Center') || surface.endsWith('Partners') || surface.endsWith('Associates') || surface.endsWith('Labs') || surface.endsWith('Studio') || surface.endsWith('Studios') || surface.endsWith('Inc.') || surface.endsWith('LLC') ? 'affiliation' : 'person',
        paragraph_excerpt: paragraph.text.slice(0, 160)
      };
    })));
}

export function validateProperNounSources(filePath: string, contentRoot: string, allowlist: ProperNounAllowlistEntry[], specIndex: ReadonlyMap<string, ProperNounSpec>): Violation[] {
  if (!isAuthoredInScope(filePath, contentRoot, specIndex)) return [];
  const allowed = new Map(allowlist.flatMap((entry) => entry.allowed_surface_forms.map((form) => [canonicalSurface(form), entry.source_record_key] as const)));
  return extractCandidatesFromMarkdown(filePath, carriedFor(filePath, contentRoot, specIndex))
    .filter((candidate) => !allowed.has(canonicalSurface(candidate.surface)))
    .map((candidate) => ({
      file: filePath,
      line: candidate.line,
      paragraph_excerpt: candidate.paragraph_excerpt,
      rule: 'proper-noun-source',
      evidence: `${candidate.kind}: ${candidate.surface}`
    }));
}

export function buildProperNounAllowlist(evidencePath: string): ProperNounAllowlistEntry[] {
  return loadEvidenceRecords(evidencePath).map((record) => ({
    source_record_key: deriveSourceRecordKey(record),
    record,
    allowed_surface_forms: generateAllowedSurfaceForms(record)
  }));
}

export function requiresProperNounEvidence(markdownFiles: string[], contentRoot: string, specIndex: ReadonlyMap<string, ProperNounSpec>): boolean {
  return markdownFiles.some((file) => isAuthoredInScope(file, contentRoot, specIndex) && extractCandidatesFromMarkdown(file, carriedFor(file, contentRoot, specIndex)).length > 0);
}

function recordsFromMarkdown(filePath: string, root: string): EvidenceRecord[] {
  const source = readFileSync(filePath, 'utf8');
  const sourceRelativePath = relative(root, filePath).replace(/\\/g, '/');
  const body = stripFrontmatter(source);
  const frontmatterRecords = frontmatterRecordsFromMarkdown(source, sourceRelativePath, firstHeading(body) || basename(filePath, '.md'));
  const sections = markdownSections(body, basename(filePath, '.md'));
  const records = sections.flatMap((section) => {
    const blocks = [...fieldBlocks(section.lines), ...tableFieldBlocks(section.lines)];
    if (blocks.length === 0 && isEvidenceHeading(section.heading)) return [recordFromFields(sourceRelativePath, section.heading, new Map<string, string[]>())];
    return blocks.map((fields) => recordFromFields(sourceRelativePath, section.heading, fields));
  });
  if (frontmatterRecords.length + records.length > 0) return [...frontmatterRecords, ...records];
  return [];
}

function frontmatterRecordsFromMarkdown(source: string, sourceRelativePath: string, heading: string): EvidenceRecord[] {
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source.replace(/\r\n/g, '\n'));
  if (!match) return [];
  const frontmatter = load(match[1]) as EvidenceFrontmatter | null;
  return [
    frontmatter?.inputs?.business?.name,
    frontmatter?.inputs?.brand?.name
  ]
    .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
    .map((name) => recordFromFields(sourceRelativePath, heading, new Map([['name', [name.trim()]]])));
}

function recordFromFields(sourceRelativePath: string, heading: string, fields: Map<string, string[]>): EvidenceRecord {
  const displayName = fields.get('display_name')?.[0] ?? fields.get('name')?.[0] ?? heading;
  return {
    source_relative_path: sourceRelativePath,
    source_heading: heading,
    label: fields.get('label')?.[0] ?? displayName,
    display_name: displayName,
    aliases: fields.get('aliases') ?? fields.get('alias') ?? [],
    credentials: fields.get('credentials') ?? fields.get('credential') ?? credentialsFrom(displayName),
    affiliations: fields.get('affiliations') ?? fields.get('affiliation') ?? []
  };
}

function markdownSections(source: string, fallbackHeading: string): Array<{ heading: string; lines: string[] }> {
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let heading = fallbackHeading;
  let lines: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (match) {
      sections.push({ heading, lines });
      heading = match[2].trim();
      lines = [];
    } else {
      lines = [...lines, line];
    }
  }
  sections.push({ heading, lines });
  return sections.filter((section) => section.lines.some((line) => line.trim().length > 0) || isEvidenceHeading(section.heading));
}

function fieldBlocks(lines: string[]): Array<Map<string, string[]>> {
  const blocks: Array<Map<string, string[]>> = [];
  let fields = new Map<string, string[]>();
  for (const line of lines) {
    const field = markdownField(line);
    if (!field) {
      if (line.trim().length === 0 && fields.size > 0) {
        blocks.push(fields);
        fields = new Map<string, string[]>();
      }
      continue;
    }
    if (startsRecord(field.key) && hasRecordStart(fields)) {
      blocks.push(fields);
      fields = new Map<string, string[]>();
    }
    fields.set(field.key, [...(fields.get(field.key) ?? []), ...field.values]);
  }
  if (fields.size > 0) blocks.push(fields);
  return blocks;
}

function tableFieldBlocks(lines: string[]): Array<Map<string, string[]>> {
  return markdownTableBlocks(lines).flatMap((table) => {
    const separatorIndex = table.findIndex(isMarkdownTableSeparatorLine);
    const header = tableCells(table[separatorIndex - 1] ?? '');
    const supportedColumns = header
      .map((cell, index) => ({ key: normalizeFieldKey(cell), index }))
      .filter((column) => TABLE_FIELD_KEYS.includes(column.key));
    return table.slice(separatorIndex + 1).flatMap((row) => {
      const cells = tableCells(row);
      const fields = supportedColumns.reduce((result, column) => {
        const value = cells[column.index]?.trim() ?? '';
        if (value.length === 0) return result;
        result.set(column.key, [...(result.get(column.key) ?? []), ...fieldValues(column.key, value)]);
        return result;
      }, new Map<string, string[]>());
      return hasRecordStart(fields) ? [fields] : [];
    });
  });
}

function markdownTableBlocks(lines: string[]): string[][] {
  const blocks: string[][] = [];
  let block: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|')) {
      block = [...block, trimmed];
      continue;
    }
    if (block.length > 0) {
      if (block.some(isMarkdownTableSeparatorLine)) blocks.push(block);
      block = [];
    }
  }
  if (block.some(isMarkdownTableSeparatorLine)) blocks.push(block);
  return blocks;
}

function isMarkdownTableSeparatorLine(line: string): boolean {
  const cells = tableCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function tableCells(line: string): string[] {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function markdownField(line: string): { key: string; values: string[] } | null {
  const match = /^[-*]\s+(?:(\*\*|__|\*|_)\s*([A-Za-z_ -]+?)\s*\1|([A-Za-z_ -]+))\s*:\s*(.+)$/.exec(line.trim());
  if (!match) return null;
  const key = normalizeFieldKey(match[2] ?? match[3]);
  const values = fieldValues(key, match[4]);
  return { key, values };
}

function normalizeFieldKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

function fieldValues(key: string, value: string): string[] {
  return LIST_FIELD_KEYS.includes(key) ? value.split(/[;,]/).map((item) => item.trim()).filter(Boolean) : [value.trim()];
}

function startsRecord(key: string): boolean {
  return ['display_name', 'name', 'label'].includes(key);
}

function hasRecordStart(fields: Map<string, string[]>): boolean {
  return ['display_name', 'name', 'label'].some((key) => fields.has(key));
}

function isEvidenceHeading(heading: string): boolean {
  return TITLE_PREFIXES.some((prefix) => heading.startsWith(`${prefix} `)) || credentialsFrom(heading).length > 0;
}

function firstHeading(source: string): string | null {
  const match = /^#\s+(.+)$/m.exec(source);
  return match ? match[1].trim() : null;
}

function stripFrontmatter(source: string): string {
  return source.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '');
}

function credentialsFrom(name: string): string[] {
  return CREDENTIAL_SUFFIXES.filter((credential) => new RegExp(`(?:,\\s*|\\s+)${escapeRegExp(credential)}(?=$|[\\s,.;:)])`).test(name));
}

function normalizeName(value: string): string {
  return stripCredentials(stripHonorific(value)).normalize('NFKC').toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function stripHonorific(value: string): string {
  return TITLE_PREFIXES.reduce((result, prefix) => result.startsWith(`${prefix} `) ? result.slice(prefix.length + 1) : result, value.trim());
}

function stripCredentials(value: string): string {
  return CREDENTIAL_SUFFIXES.reduce((result, credential) => result.replace(new RegExp(`,?\\s*${escapeRegExp(credential)}(?=$|[\\s,.;:)])`, 'g'), ''), value).trim();
}

function addForm(forms: Set<string>, value: string): void {
  const form = value.trim().replace(/\s+/g, ' ');
  if (form.length > 0) forms.add(form);
}

function matches(text: string, pattern: RegExp, _kind: ProperNounCandidate['kind']): string[] {
  pattern.lastIndex = 0;
  return Array.from(text.matchAll(pattern)).map((match) => match[0].trim());
}

function normalizeCandidateSurface(surface: string): string {
  const withoutPossessive = surface.trim().replace(/'s$/i, '');
  const hasCredentialPeriod = CREDENTIAL_SUFFIXES.some((credential) => credential.endsWith('.') && withoutPossessive.endsWith(credential));
  return withoutPossessive.endsWith('.') && !hasCredentialPeriod ? withoutPossessive.slice(0, -1).trim() : withoutPossessive;
}

function affiliationMatches(text: string): string[] {
  AFFILIATION_PATTERN.lastIndex = 0;
  return Array.from(text.matchAll(AFFILIATION_PATTERN))
    .map((match) => match[1].trim())
    // A first-person possessive names the writer's own premises ('our Summit
    // clinic'), not a third-party affiliation; headings title-case 'Our'.
    .filter((surface) => !/^(our|my|your)\b/i.test(surface));
}

function canonicalSurface(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
}

function isAuthoredInScope(filePath: string, contentRoot: string, specIndex: ReadonlyMap<string, ProperNounSpec>): boolean {
  const outputRelpath = normalizeRelpath(relative(contentRoot, filePath));
  const spec = specIndex.get(outputRelpath) ?? null;
  if (spec === null) return isInScope(filePath, contentRoot);
  if (spec.content_origin === 'authored') return true;
  if (spec.content_origin === 'preserved') return false;
  return isInScope(filePath, contentRoot);
}

function carriedFor(filePath: string, contentRoot: string, specIndex: ReadonlyMap<string, ProperNounSpec>): readonly string[] {
  return specIndex.get(normalizeRelpath(relative(contentRoot, filePath)))?.carried ?? [];
}

function isInScope(filePath: string, contentRoot: string): boolean {
  const rel = normalizeRelpath(relative(contentRoot, filePath));
  return INSCOPE_PATH_PARTS.some((part) => rel.startsWith(`${part}/`) || rel.includes(`/${part}/`));
}

function walkMarkdown(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return walkMarkdown(path);
    return entry.isFile() && entry.name.endsWith('.md') ? [path] : [];
  }).sort();
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values));
}

function normalizeRelpath(path: string): string {
  return path.replace(/\\/g, '/');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
