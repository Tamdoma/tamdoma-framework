import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  SECTION_SHAPE_BY_ROLE,
  SECTION_SHAPE_VOCABULARY,
  type SectionFieldRole,
  type SectionRole,
} from '../../../../schemas/section-shape-contract';
import { extractHtmlText } from '../../../mockup-paragraph-coverage/scripts/lib/mockup-extractor';
import { normalizeText } from '../../../mockup-paragraph-coverage/scripts/lib/normalizer';
import { resolveRepoPathField } from '../../../repo-paths';
import { extractParagraphsFromLines, isTableRow, isTableSeparatorRow, type BodyLine } from './paragraph-splitter';
import { resolveDataFileClaims } from './route-pairing';
import { RenderCoverageHalt, type DataFile, type SkippedFile, type WriterParagraph } from './types';

export interface DataExtraction {
  dataFiles: DataFile[];
  skippedFiles: SkippedFile[];
}

interface EntryBinding {
  roles: SectionRole[];
  literals: Record<string, unknown>;
  settings: Map<string, Set<string | number>>;
}

interface EntryScope {
  path: string;
  roles: SectionRole[];
  bound: boolean;
  settings: Map<string, Set<string | number>>;
}

interface WalkScope {
  path: string;
  fieldName: string;
  entry: EntryScope | null;
  imagePath: string | null;
}

interface WalkState {
  archetype: boolean;
  bindings: Map<string, EntryBinding>;
  presentEntries: Set<string>;
  copyStrings: string[];
  copyValues: string[];
  unclassified: Set<string>;
}

type LeafClass = SectionFieldRole | 'unclassified';

const ARCHETYPE_KIT_PATH = '.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json';
const SECONDARY_PROSE_KEYS = new Set(['eyebrow', 'title', 'lead', 'heading', 'body', 'home']);
const PAGE_ENVELOPE_KEYS = new Set(['slug', 'route', 'pageType', 'id']);
const ENTRY_ENVELOPE_KEYS = new Set(['sectionId', 'parseStatus', 'component']);
const SECTION_IMAGE_KEYS = new Set(['slot', 'src', 'alt', 'source', 'width', 'height']);
// A whole-value link target renders as an href, never as text.
const LINK_VALUE_PATTERN = /^(#|\/|tel:|mailto:|https?:)\S*$/;
const BLOCK_SHAPE_PATH = /(^|\.)blocks\[\]\.shape$/;
// A typed table's header row labels its columns; a renderer may draw the rows
// as tiles with no header, as the markdown table splitter already skips it.
const TABLE_HEADER_PATH = /(^|\.)blocks\[\]\.(headers|columns)\[\]$/;
const ACTION_ID_PATTERN = /^[a-z0-9]+([_-][a-z0-9]+)*$/;
const CONTENT_REFERENCE_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function extractDataFiles(projectPath: string, compositionMapsPath: string): DataExtraction {
  const dataRoot = join(projectPath, 'src', 'data');
  if (!existsSync(dataRoot)) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${dataRoot} does not exist; render coverage requires src/data`);
  }
  const archetypeStems = loadArchetypeStems();
  const { claims, skipped } = resolveDataFileClaims(projectPath);
  const dataFiles: DataFile[] = [];
  for (const file of claims.keys()) {
    dataFiles.push(extractDataFile(file, archetypeStems, compositionMapsPath));
  }
  return { dataFiles: dataFiles.sort((a, b) => a.file.localeCompare(b.file)), skippedFiles: skipped };
}

function loadArchetypeStems(): Set<string> {
  const kitPath = resolveRepoPathField(ARCHETYPE_KIT_PATH);
  if (!existsSync(kitPath)) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${kitPath} does not exist; archetype extraction requires nonindexable-archetypes.json`);
  }
  const kit = JSON.parse(readFileSync(kitPath, 'utf8')) as { segments?: unknown };
  if (!Array.isArray(kit.segments) || kit.segments.some((segment) => typeof segment !== 'string')) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${kitPath} must contain a segments array of strings`);
  }
  return new Set<string>([...kit.segments, '404']);
}

function extractDataFile(file: string, archetypeStems: Set<string>, compositionMapsPath: string): DataFile {
  const stem = basename(file, '.json');
  const state: WalkState = {
    archetype: archetypeStems.has(stem),
    bindings: loadCompositionBindings(compositionMapsPath, stem),
    presentEntries: new Set<string>(),
    copyStrings: [],
    copyValues: [],
    unclassified: new Set<string>(),
  };
  walkNode(state, JSON.parse(readFileSync(file, 'utf8')) as unknown, {
    path: '',
    fieldName: '',
    entry: null,
    imagePath: null,
  });
  appendLiteralValues(state);
  return { file, paragraphs: buildParagraphs(file, state), unclassified: [...state.unclassified] };
}

function walkNode(state: WalkState, value: unknown, scope: WalkScope): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      if (isScalar(item)) {
        emitLeaf(state, { ...scope, path: `${scope.path}[]` }, item, {});
        continue;
      }
      walkNode(state, item, { ...scope, path: `${scope.path}[]` });
    }
    return;
  }
  if (!isRecord(value)) return;
  const entry = isEntryContainer(scope) && isSectionEntry(value) ? entryScope(state, scope) : scope.entry;
  const imagePath =
    scope.imagePath ?? (typeof value.src === 'string' && typeof value.alt === 'string' ? scope.path : null);
  for (const [fieldName, child] of Object.entries(value)) {
    const path = joinPath(scope.path, fieldName);
    if (scope.path.length === 0 && fieldName === 'meta' && isRecord(child)) continue;
    if (isScalar(child)) {
      emitLeaf(state, { path, fieldName, entry, imagePath }, child, value);
      continue;
    }
    walkNode(state, child, { path, fieldName, entry, imagePath });
  }
}

// A section entry sits directly under the file root (TEMPLATE storage) or
// directly under the `sections` wrapper (CUSTOM storage).
function isEntryContainer(scope: WalkScope): boolean {
  return scope.path === scope.fieldName || scope.path === `sections.${scope.fieldName}`;
}

function isSectionEntry(value: Record<string, unknown>): boolean {
  return typeof value.sectionId === 'string';
}

function entryScope(state: WalkState, scope: WalkScope): EntryScope {
  const binding = state.bindings.get(scope.fieldName);
  if (binding === undefined) return { path: scope.path, roles: [], bound: false, settings: new Map() };
  state.presentEntries.add(scope.fieldName);
  return { path: scope.path, roles: binding.roles, bound: true, settings: binding.settings };
}

function emitLeaf(
  state: WalkState,
  scope: WalkScope,
  value: string | number,
  parent: Record<string, unknown>,
): void {
  const text = typeof value === 'number' ? String(value) : value;
  const leafClass = classifyLeaf(state, scope, value);
  if (leafClass === 'unclassified') {
    state.unclassified.add(scope.path);
    return;
  }
  if (leafClass !== 'copy') return;
  if (scope.fieldName === 'content') {
    // A content value naming a sibling object key is a reference, not copy.
    if (isContentReference(parent, text)) return;
    state.copyStrings.push(text);
    return;
  }
  state.copyValues.push(text);
}

function classifyLeaf(state: WalkState, scope: WalkScope, value: string | number): LeafClass {
  const entry = scope.entry;
  const relativePath = entry === null ? scope.path : scope.path.slice(entry.path.length + 1);
  if (scope.path === scope.fieldName && PAGE_ENVELOPE_KEYS.has(scope.fieldName)) return 'structure';
  // A root content string is a secondary page's {meta, content} body.
  if (scope.path === 'content') return 'copy';
  if (entry !== null && ENTRY_ENVELOPE_KEYS.has(scope.fieldName) && relativePath === scope.fieldName) {
    return 'structure';
  }
  if (BLOCK_SHAPE_PATH.test(relativePath) || TABLE_HEADER_PATH.test(relativePath)) return 'structure';
  const relativeToImage = scope.imagePath === null ? null : scope.path.slice(scope.imagePath.length + 1);
  if (relativeToImage !== null) {
    if (relativeToImage.startsWith('treatment.') || relativeToImage.startsWith('candidates[].')) return 'asset';
    if (!relativeToImage.includes('.') && SECTION_IMAGE_KEYS.has(scope.fieldName)) return 'asset';
  }
  const role = vocabularyRole(relativePath, entry === null ? [] : entry.roles);
  if (role !== null) return role;
  if (typeof value === 'string' && LINK_VALUE_PATTERN.test(value)) return 'link';
  if (entry !== null && entry.bound) {
    if (entry.settings.get(relativePath)?.has(value)) return 'structure';
    if (
      typeof value === 'string' &&
      (scope.fieldName === 'action' || scope.fieldName.endsWith('Action')) &&
      ACTION_ID_PATTERN.test(value)
    ) {
      return 'structure';
    }
    return 'copy';
  }
  if (state.archetype && SECONDARY_PROSE_KEYS.has(scope.fieldName)) return 'copy';
  return 'unclassified';
}

function vocabularyRole(relativePath: string, declaredRoles: SectionRole[]): SectionFieldRole | null {
  for (const role of declaredRoles) {
    const classified = lookupFieldRole(SECTION_SHAPE_BY_ROLE[role].field_roles, relativePath);
    if (classified !== null) return classified;
  }
  for (const shape of SECTION_SHAPE_VOCABULARY) {
    const classified = lookupFieldRole(shape.field_roles, relativePath);
    if (classified !== null) return classified;
  }
  return null;
}

function lookupFieldRole(fieldRoles: Record<string, SectionFieldRole>, relativePath: string): SectionFieldRole | null {
  return Object.hasOwn(fieldRoles, relativePath) ? fieldRoles[relativePath] : null;
}

function loadCompositionBindings(compositionMapsPath: string, stem: string): Map<string, EntryBinding> {
  const map = readCompositionMap(compositionMapsPath, stem);
  const bindings = new Map<string, EntryBinding>();
  if (map === null) return bindings;
  for (const section of compositionSections(map)) {
    const key = bindingKey(section);
    if (key === null) continue;
    bindings.set(key, { roles: declaredRoles(section), literals: literalValues(section), settings: listedSettings(section) });
  }
  return bindings;
}

function readCompositionMap(compositionMapsPath: string, stem: string): Record<string, unknown> | null {
  const customPath = join(compositionMapsPath, 'custom', `${stem}.json`);
  if (existsSync(customPath)) return readJsonRecord(customPath);
  const templatesPath = join(compositionMapsPath, 'templates');
  if (!existsSync(templatesPath)) return null;
  for (const entry of readdirSync(templatesPath, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const template = readJsonRecord(join(templatesPath, entry.name));
    if (template !== null && Array.isArray(template.pages) && template.pages.includes(stem)) return template;
  }
  return null;
}

// A map that cannot be read leaves its entries unbound; the classification
// walk then reports those leaves instead of projecting them as copy.
function readJsonRecord(path: string): Record<string, unknown> | null {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as unknown;
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function compositionSections(map: Record<string, unknown>): Record<string, unknown>[] {
  const container = isRecord(map.contentArea) ? map.contentArea : map;
  return Array.isArray(container.sections) ? container.sections.filter(isRecord) : [];
}

function bindingKey(section: Record<string, unknown>): string | null {
  const binding = isRecord(section.binding) ? section.binding : null;
  if (binding !== null && typeof binding.consumer_id === 'string' && binding.consumer_id.length > 0) {
    return binding.consumer_id;
  }
  return typeof section.consumer === 'string' && section.consumer.length > 0 ? section.consumer : null;
}

function declaredRoles(section: Record<string, unknown>): SectionRole[] {
  const roles: SectionRole[] = [];
  const shape = section.shape;
  if (typeof shape === 'string' && Object.hasOwn(SECTION_SHAPE_BY_ROLE, shape)) roles.push(shape as SectionRole);
  if (Array.isArray(section.content_atoms)) {
    for (const atom of section.content_atoms) {
      if (!isRecord(atom) || typeof atom.role !== 'string' || !Object.hasOwn(SECTION_SHAPE_BY_ROLE, atom.role)) continue;
      roles.push(atom.role as SectionRole);
    }
  }
  return roles;
}

function literalValues(section: Record<string, unknown>): Record<string, unknown> {
  const binding = isRecord(section.binding) ? section.binding : null;
  if (binding === null || !isRecord(binding.props) || !Array.isArray(binding.shown)) return {};
  const values: Record<string, unknown> = {};
  for (const shown of binding.shown) {
    if (typeof shown !== 'string') continue;
    const prop = binding.props[shown];
    if (isRecord(prop) && Object.hasOwn(prop, 'literal')) values[shown] = prop.literal;
  }
  return values;
}

// A listed settings path excuses a leaf only when its value is one of the
// composed values at that path, collected from binding.props literals and
// section.props. Any other value at the path keeps its usual class.
function listedSettings(section: Record<string, unknown>): Map<string, Set<string | number>> {
  const values = new Map<string, Set<string | number>>();
  const binding = isRecord(section.binding) ? section.binding : null;
  if (binding === null || !Array.isArray(binding.settings)) return values;
  const listed = new Set(
    binding.settings.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0),
  );
  if (listed.size === 0) return values;
  if (isRecord(binding.props)) {
    for (const [prop, raw] of Object.entries(binding.props)) {
      if (isRecord(raw) && Object.hasOwn(raw, 'literal')) collectSettingValues(raw.literal, prop, listed, values);
    }
  }
  if (isRecord(section.props)) collectSettingValues(section.props, '', listed, values);
  return values;
}

function collectSettingValues(
  value: unknown,
  path: string,
  listed: ReadonlySet<string>,
  out: Map<string, Set<string | number>>,
): void {
  if (typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))) {
    if (listed.has(path)) {
      const found = out.get(path) ?? new Set<string | number>();
      found.add(value);
      out.set(path, found);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectSettingValues(item, `${path}[]`, listed, out);
    return;
  }
  if (isRecord(value)) {
    for (const [fieldName, child] of Object.entries(value)) {
      collectSettingValues(child, joinPath(path, fieldName), listed, out);
    }
  }
}

function appendLiteralValues(state: WalkState): void {
  for (const key of state.presentEntries) {
    const binding = state.bindings.get(key);
    if (binding !== undefined) {
      walkNode(state, binding.literals, {
        path: key,
        fieldName: key,
        entry: { path: key, roles: binding.roles, bound: true, settings: binding.settings },
        imagePath: null,
      });
    }
  }
}

function buildParagraphs(file: string, state: WalkState): WriterParagraph[] {
  const paragraphs: WriterParagraph[] = [];
  let lineOffset = 0;
  for (const content of state.copyStrings) {
    const lines: BodyLine[] = stripInlineMarkdown(stripHtmlComments(content))
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((text, index) => ({ text, line: lineOffset + index + 1 }));
    paragraphs.push(...extractParagraphsFromLines(lines, file).flatMap(toRenderedParagraph));
    lineOffset += lines.length;
  }
  for (const typed of state.copyValues) {
    const parts = stripHtmlComments(typed).replace(/\r\n/g, '\n').split(/\n\s*\n/);
    parts.forEach((part, index) => {
      paragraphs.push(...toTypedParagraphs(part, file, lineOffset + index + 1));
    });
    lineOffset += parts.length;
  }
  return paragraphs;
}

function isContentReference(record: Record<string, unknown>, content: string): boolean {
  if (!CONTENT_REFERENCE_PATTERN.test(content)) return false;
  if (!Object.prototype.hasOwnProperty.call(record, content)) return false;
  const sibling = record[content];
  return typeof sibling === 'object' && sibling !== null;
}

// A typed value may keep a markdown heading or ordered-list marker at its
// head (worker-kept H3, "1. Step"); the renderer strips the marker or shows
// the number as its own element, so the census strips it line-wise too.
// Table rows follow the prose splitter's header rule: the first row of a
// block is a header only when a separator sits directly under it, and every
// other row is its own marked unit, with surrounding lines as their own blocks.
function toTypedParagraphs(value: string, file: string, line: number): WriterParagraph[] {
  const rawLines = stripInlineMarkdown(stripHtmlComments(value))
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((lineText) => lineText.replace(/^#{1,6}\s+/, '').replace(/^\d+[.)]\s+/, ''));
  const paragraphs: WriterParagraph[] = [];
  let textLines: string[] = [];
  let textLine = line;
  let pendingRow: { text: string; line: number } | undefined;
  let inTableBody = false;

  function flushText(): void {
    const blockLines = textLines;
    textLines = [];
    const raw = blockLines.join(' ').trim();
    if (raw.length === 0) return;
    const paragraph = toTypedResult(extractHtmlText(raw), file, textLine);
    if (paragraph !== null) paragraphs.push(paragraph);
  }

  function emitRow(row: { text: string; line: number }): void {
    const paragraph = toTypedResult(extractHtmlText(row.text), file, row.line, true);
    if (paragraph !== null) paragraphs.push(paragraph);
  }

  function flushPendingRow(): void {
    if (pendingRow === undefined) return;
    emitRow(pendingRow);
    pendingRow = undefined;
  }

  function endTable(): void {
    flushPendingRow();
    inTableBody = false;
  }

  rawLines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (isTableRow(trimmed)) {
      flushText();
      const row = { text: trimmed, line: line + index };
      if (pendingRow !== undefined) {
        const firstRow = pendingRow;
        pendingRow = undefined;
        inTableBody = true;
        if (isTableSeparatorRow(trimmed)) return;
        emitRow(firstRow);
        emitRow(row);
        return;
      }
      if (inTableBody) {
        emitRow(row);
        return;
      }
      pendingRow = row;
      return;
    }
    endTable();
    if (textLines.length === 0) textLine = line + index;
    textLines.push(rawLine);
  });
  endTable();
  flushText();
  return paragraphs;
}

function toTypedResult(text: string, file: string, line: number, tableRow = false): WriterParagraph | null {
  const normalized = normalizeText(text);
  if (normalized.length === 0) return null;
  return {
    id: `${file}:${line}:typed`,
    file,
    line,
    text,
    normalized,
    typed: true,
    ...(tableRow ? { tableRow: true } : {}),
  };
}

// Inline markup in data copy renders as text on the page, so each paragraph is
// converted through the rendered side's text path after splitting: splitting
// stays unchanged while tags drop, attribute text leaves the pair fields and
// entities decode to their rendered form.
function toRenderedParagraph(paragraph: WriterParagraph): WriterParagraph[] {
  const text = extractHtmlText(paragraph.text).trim();
  const normalized = normalizeText(text);
  if (normalized.length === 0) return [];
  return [{ ...paragraph, text, normalized }];
}

function joinPath(base: string, fieldName: string): string {
  return base.length === 0 ? fieldName : `${base}.${fieldName}`;
}

function isScalar(value: unknown): value is string | number {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stripHtmlComments(text: string): string {
  return text.replace(/<!--[\s\S]*?-->/g, ' ');
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)/g, '')
    .replace(/\*(\S(?:[^*]*\S)?)\*/g, '$1')
    .replace(/(?<![A-Za-z0-9])_(\S(?:.*?\S)?)_(?![A-Za-z0-9])/g, '$1')
    .replace(/`+/g, '');
}
