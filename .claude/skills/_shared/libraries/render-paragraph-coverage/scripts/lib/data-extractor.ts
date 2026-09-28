import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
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
  const dataFiles: DataFile[] = [];
  const skippedFiles: SkippedFile[] = [];
  for (const file of walkFiles(dataRoot)) {
    const relativePath = relative(dataRoot, file).replace(/\\/g, '/');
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
    const segments = relativePath.split('/');
    dataFiles.push({
      file,
      slug: name.replace(/\.json$/, ''),
      family: segments.length > 1 ? segments[0] : '',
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
