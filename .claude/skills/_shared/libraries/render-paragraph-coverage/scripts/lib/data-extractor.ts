import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { normalizeText } from '../../../mockup-paragraph-coverage/scripts/lib/normalizer';
import { resolveRepoPathField } from '../../../repo-paths';
import { extractParagraphsFromLines, type BodyLine } from './paragraph-splitter';
import { RenderCoverageHalt, type DataFile, type SkippedFile, type WriterParagraph } from './types';

export interface DataExtraction {
  dataFiles: DataFile[];
  skippedFiles: SkippedFile[];
}

interface CollectScope {
  collectContent: boolean;
  archetype: boolean;
  inMeta: boolean;
  inBlocksElement: boolean;
}

const ARCHETYPE_KIT_PATH = '.claude/skills/dev-build-astro/kit/nonindexable-archetypes.json';
const SECONDARY_PROSE_KEYS = new Set(['eyebrow', 'title', 'lead', 'heading', 'body']);
const CONTENT_REFERENCE_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function extractDataFiles(projectPath: string): DataExtraction {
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
    dataFiles.push({
      file,
      paragraphs: extractDataParagraphs(file, archetypeStems),
    });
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

function extractDataParagraphs(file: string, archetypeStems: Set<string>): WriterParagraph[] {
  const value = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  const contentStrings = collectContentStrings(value, {
    collectContent: true,
    archetype: archetypeStems.has(basename(file, '.json')),
    inMeta: false,
    inBlocksElement: false,
  });
  const paragraphs: WriterParagraph[] = [];
  let lineOffset = 0;
  for (const content of contentStrings) {
    const lines: BodyLine[] = stripInlineMarkdown(stripHtmlComments(content))
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((text, index) => ({ text, line: lineOffset + index + 1 }));
    paragraphs.push(...extractParagraphsFromLines(lines, file));
    lineOffset += lines.length;
  }
  const typedValues: string[] = [];
  collectTypedValues(value, typedValues);
  for (const typed of typedValues) {
    lineOffset += 1;
    const paragraph = toTypedParagraph(typed, file, lineOffset);
    if (paragraph !== null) paragraphs.push(paragraph);
  }
  return paragraphs;
}

function collectContentStrings(value: unknown, scope: CollectScope): string[] {
  if (typeof value !== 'object' || value === null) return [];
  if (Array.isArray(value)) return value.flatMap((item) => collectContentStrings(item, scope));
  const record = value as Record<string, unknown>;
  const collected: string[] = [];
  if (
    (scope.collectContent || scope.archetype) &&
    typeof record.content === 'string' &&
    !isContentReference(record, record.content)
  ) {
    collected.push(record.content);
  }
  for (const [key, child] of Object.entries(record)) {
    if (key === 'content') continue;
    if (
      scope.archetype &&
      !scope.inMeta &&
      !scope.inBlocksElement &&
      SECONDARY_PROSE_KEYS.has(key) &&
      typeof child === 'string'
    ) {
      collected.push(child);
    }
    collected.push(
      ...collectContentStrings(child, {
        collectContent: key === 'blocks' && Array.isArray(child),
        archetype: scope.archetype,
        inMeta: scope.inMeta || key === 'meta',
        inBlocksElement: scope.inBlocksElement || (key === 'blocks' && Array.isArray(child)),
      }),
    );
  }
  return collected;
}

function isContentReference(record: Record<string, unknown>, content: string): boolean {
  if (!CONTENT_REFERENCE_PATTERN.test(content)) return false;
  if (!Object.prototype.hasOwnProperty.call(record, content)) return false;
  const sibling = record[content];
  return typeof sibling === 'object' && sibling !== null;
}

// Keys whose values are never visible rendered text: pipeline metadata,
// prose-path-owned content, dropped headings (never collected), link/image
// targets (attributes, absent from the text corpus), and the meta subtree.
// Href/src/url match by suffix (ctaHref, imageSrc) as well as exact key.
const TYPED_SKIP_KEYS = new Set([
  'sectionId', 'parseStatus', 'component', 'shape', 'content', 'heading',
  'href', 'src', 'url', 'target', 'id', 'route', 'slug', 'meta',
  'template', 'layout', 'alt',
]);

function isSkippedTypedKey(key: string): boolean {
  return TYPED_SKIP_KEYS.has(key) || /(href|src|url)$/i.test(key);
}

function collectTypedValues(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
    return;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    out.push(String(value));
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectTypedValues(item, out);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (isSkippedTypedKey(key)) continue;
      collectTypedValues(child, out);
    }
  }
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
  return { id: `${file}:${line}:typed`, file, line, text, normalized, typed: true };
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
