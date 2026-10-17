import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import {
  SECTION_SHAPE_BY_ROLE,
  SECTION_SHAPE_VOCABULARY,
  type SectionFieldRole,
  type SectionRole,
} from '../../../../schemas/section-shape-contract';
import { normalizeText } from '../../../mockup-paragraph-coverage/scripts/lib/normalizer';
import { resolveRepoPathField } from '../../../repo-paths';
import { extractParagraphsFromLines, type BodyLine } from './paragraph-splitter';
import { RenderCoverageHalt, type DataFile, type SkippedFile, type WriterParagraph } from './types';

export interface DataExtraction {
  dataFiles: DataFile[];
  skippedFiles: SkippedFile[];
}

interface EntryBinding {
  roles: SectionRole[];
  literals: string[];
}

interface EntryScope {
  path: string;
  roles: SectionRole[];
  bound: boolean;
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
const SECONDARY_PROSE_KEYS = new Set(['eyebrow', 'title', 'lead', 'heading', 'body']);
const PAGE_ENVELOPE_KEYS = new Set(['slug', 'route', 'pageType', 'id']);
const ENTRY_ENVELOPE_KEYS = new Set(['sectionId', 'parseStatus', 'component']);
const SECTION_IMAGE_KEYS = new Set(['slot', 'src', 'alt', 'source']);
const BLOCK_SHAPE_PATH = /(^|\.)blocks\[\]\.shape$/;
const CONTENT_REFERENCE_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function extractDataFiles(projectPath: string, compositionMapsPath: string): DataExtraction {
  const dataRoot = join(projectPath, 'src', 'data');
  if (!existsSync(dataRoot)) {
    throw new RenderCoverageHalt('MISSING_INPUT', `${dataRoot} does not exist; render coverage requires src/data`);
  }
  const archetypeStems = loadArchetypeStems();
  const approvedRoot: string = join(dataRoot, '_approved');
  const pageDataRoot: string = existsSync(approvedRoot) ? approvedRoot : dataRoot;
  const dataFiles: DataFile[] = [];
  const skippedFiles: SkippedFile[] = [];
  for (const file of walkFiles(pageDataRoot)) {
    const relativePath = relative(pageDataRoot, file).replace(/\\/g, '/');
    const firstSegment = relativePath.split('/')[0];
    const name = basename(file);
    if (firstSegment === 'shared') {
      skippedFiles.push({ file, reason: 'shared projection' });
      continue;
    }
    if (name.startsWith('_')) {
      skippedFiles.push({ file, reason: 'private data module' });
      continue;
    }
    if (file.endsWith('.ts')) {
      skippedFiles.push({ file, reason: 'typescript data module' });
      continue;
    }
    if (!file.endsWith('.json')) {
      skippedFiles.push({ file, reason: 'not a json data file' });
      continue;
    }
    dataFiles.push(extractDataFile(file, archetypeStems, compositionMapsPath));
  }
  return { dataFiles: dataFiles.sort((a, b) => a.file.localeCompare(b.file)), skippedFiles };
}

function walkFiles(inputPath: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(inputPath, { withFileTypes: true })) {
    const fullPath = join(inputPath, entry.name);
    if (entry.isDirectory()) files.push(...walkFiles(fullPath));
    if (entry.isFile()) files.push(fullPath);
  }
  return files;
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
    // A root record that is neither the sections wrapper nor a section entry
    // is a private container (e.g. a content-reference payload): its subtree
    // never holds copy on its own. Archetype files keep the walk for
    // secondary prose keys.
    if (
      scope.path.length === 0 &&
      fieldName !== 'sections' &&
      isRecord(child) &&
      !isSectionEntry(child) &&
      !state.archetype
    ) continue;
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
  if (binding === undefined) return { path: scope.path, roles: [], bound: false };
  state.presentEntries.add(scope.fieldName);
  return { path: scope.path, roles: binding.roles, bound: true };
}

function emitLeaf(
  state: WalkState,
  scope: WalkScope,
  value: string | number,
  parent: Record<string, unknown>,
): void {
  const text = typeof value === 'number' ? String(value) : value;
  const leafClass = classifyLeaf(state, scope);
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

function classifyLeaf(state: WalkState, scope: WalkScope): LeafClass {
  const entry = scope.entry;
  const relativePath = entry === null ? scope.path : scope.path.slice(entry.path.length + 1);
  if (scope.path === scope.fieldName && PAGE_ENVELOPE_KEYS.has(scope.fieldName)) return 'structure';
  if (entry !== null && ENTRY_ENVELOPE_KEYS.has(scope.fieldName) && relativePath === scope.fieldName) {
    return 'structure';
  }
  if (BLOCK_SHAPE_PATH.test(relativePath)) return 'structure';
  const relativeToImage = scope.imagePath === null ? null : scope.path.slice(scope.imagePath.length + 1);
  if (relativeToImage !== null) {
    if (relativeToImage.startsWith('treatment.')) return 'asset';
    if (!relativeToImage.includes('.') && SECTION_IMAGE_KEYS.has(scope.fieldName)) return 'asset';
  }
  const role = vocabularyRole(relativePath, entry === null ? [] : entry.roles);
  if (role !== null) return role;
  if (entry !== null && entry.bound) return 'copy';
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
    bindings.set(key, { roles: declaredRoles(section), literals: literalValues(section) });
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

function literalValues(section: Record<string, unknown>): string[] {
  const binding = isRecord(section.binding) ? section.binding : null;
  if (binding === null || !isRecord(binding.props) || !Array.isArray(binding.shown)) return [];
  const values: string[] = [];
  for (const shown of binding.shown) {
    if (typeof shown !== 'string') continue;
    const prop = binding.props[shown];
    if (isRecord(prop) && Object.hasOwn(prop, 'literal')) flattenScalars(prop.literal, values);
  }
  return values;
}

function appendLiteralValues(state: WalkState): void {
  for (const key of state.presentEntries) {
    const binding = state.bindings.get(key);
    if (binding !== undefined) state.copyValues.push(...binding.literals);
  }
}

function flattenScalars(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    out.push(String(value));
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) flattenScalars(item, out);
    return;
  }
  if (isRecord(value)) {
    for (const child of Object.values(value)) flattenScalars(child, out);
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
    paragraphs.push(...extractParagraphsFromLines(lines, file));
    lineOffset += lines.length;
  }
  for (const typed of state.copyValues) {
    lineOffset += 1;
    const paragraph = toTypedParagraph(typed, file, lineOffset);
    if (paragraph !== null) paragraphs.push(paragraph);
  }
  return paragraphs;
}

function isContentReference(record: Record<string, unknown>, content: string): boolean {
  if (!CONTENT_REFERENCE_PATTERN.test(content)) return false;
  if (!Object.prototype.hasOwnProperty.call(record, content)) return false;
  const sibling = record[content];
  return typeof sibling === 'object' && sibling !== null;
}

function toTypedParagraph(value: string, file: string, line: number): WriterParagraph | null {
  // A typed value may keep a markdown heading at its head (worker-kept H3);
  // the renderer strips the marker, so the census strips it line-wise too.
  const text = stripInlineMarkdown(stripHtmlComments(value))
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((lineText) => lineText.replace(/^#{1,6}\s+/, ''))
    .join(' ')
    .trim();
  if (text.length === 0) return null;
  const normalized = normalizeText(text);
  if (normalized.length === 0) return null;
  const pair = labelBodyPair(text);
  return {
    id: `${file}:${line}:typed`,
    file,
    line,
    text,
    normalized,
    typed: true,
    ...(pair === undefined ? {} : { pair }),
  };
}

// A value shaped "label: body" renders as two elements in some components;
// the pair keeps the relation so a deleted body side still fails.
function labelBodyPair(text: string): [string, string] | undefined {
  const parts = text.split(': ');
  if (parts.length !== 2) return undefined;
  const label = parts[0].trim();
  const body = parts[1].trim();
  if (label.length === 0 || body.length === 0) return undefined;
  if (label.length > 80 || /[.!?]/.test(label)) return undefined;
  return [label, body];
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
