import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { extractParagraphsFromLines, type BodyLine } from './paragraph-splitter';
import type { DataFile, SkippedFile, WriterParagraph } from './types';

export interface DataExtraction {
  dataFiles: DataFile[];
  skippedFiles: SkippedFile[];
}

export function extractDataFiles(projectPath: string): DataExtraction {
  const dataRoot = join(projectPath, 'src', 'data');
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
      paragraphs: extractDataParagraphs(file),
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

function extractDataParagraphs(file: string): WriterParagraph[] {
  const value = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  const contentStrings = collectContentStrings(value);
  const paragraphs: WriterParagraph[] = [];
  let lineOffset = 0;
  for (const content of contentStrings) {
    const lines: BodyLine[] = stripInlineMarkdown(content)
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((text, index) => ({ text, line: lineOffset + index + 1 }));
    paragraphs.push(...extractParagraphsFromLines(lines, file));
    lineOffset += lines.length;
  }
  return paragraphs;
}

function collectContentStrings(value: unknown): string[] {
  if (typeof value !== 'object' || value === null) return [];
  if (Array.isArray(value)) return value.flatMap(collectContentStrings);
  const record = value as Record<string, unknown>;
  const collected: string[] = [];
  if (typeof record.content === 'string') collected.push(record.content);
  if (Array.isArray(record.blocks)) {
    for (const block of record.blocks) {
      if (typeof block === 'object' && block !== null && typeof (block as Record<string, unknown>).content === 'string') {
        collected.push((block as Record<string, unknown>).content as string);
      }
    }
  }
  for (const [key, child] of Object.entries(record)) {
    if (key === 'content' || key === 'blocks') continue;
    collected.push(...collectContentStrings(child));
  }
  return collected;
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|~~)/g, '')
    .replace(/`+/g, '');
}
