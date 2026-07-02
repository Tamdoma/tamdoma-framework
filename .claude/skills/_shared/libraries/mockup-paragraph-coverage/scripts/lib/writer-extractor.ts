import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { normalizeText } from './normalizer';
import { haltNoTarget, readSkipMarker } from './skip-marker';
import { CoverageHalt, type SkipMarker, type WriterFile, type WriterParagraph } from './types';

interface ManifestUnit {
  path: string;
  page_type?: string;
  slug?: string;
}

interface ContentManifest {
  units: ManifestUnit[];
}

interface BodyLine {
  text: string;
  line: number;
}

interface FenceMarker {
  marker: '`' | '~';
  length: number;
}

export function extractWriterFiles(contentPath: string): WriterFile[] {
  const manifest = readManifest(contentPath);
  return manifest.units.map((unit) => {
    const file = join(contentPath, unit.path);
    return {
      page_id: unit.page_type ?? unit.slug ?? basenameWithoutExtension(unit.path),
      file,
      paragraphs: extractWriterParagraphs(file),
    };
  });
}

function readManifest(contentPath: string): ContentManifest {
  const manifestPath = join(contentPath, 'manifest.yaml');
  const parsed = yaml.load(readFileSync(manifestPath, 'utf8'));
  if (!isManifest(parsed)) {
    throw new CoverageHalt('MANIFEST_SHAPE_MISMATCH', `${manifestPath} must contain units[] with path strings`);
  }
  return parsed;
}

function isManifest(value: unknown): value is ContentManifest {
  if (typeof value !== 'object' || value === null || !('units' in value)) return false;
  const units = (value as { units: unknown }).units;
  return Array.isArray(units) && units.every(isManifestUnit);
}

function isManifestUnit(value: unknown): value is ManifestUnit {
  if (typeof value !== 'object' || value === null || !('path' in value)) return false;
  const candidate = value as { path: unknown; page_type?: unknown; slug?: unknown };
  return typeof candidate.path === 'string'
    && (candidate.page_type === undefined || typeof candidate.page_type === 'string')
    && (candidate.slug === undefined || typeof candidate.slug === 'string');
}

function extractWriterParagraphs(file: string): WriterParagraph[] {
  const lines = extractBodyLines(readFileSync(file, 'utf8'));
  const paragraphs: WriterParagraph[] = [];
  let buffer: BodyLine[] = [];
  let pendingSkip: SkipMarker | undefined;
  let activeFence: FenceMarker | undefined;

  function flush(): void {
    if (buffer.length === 0) return;
    const text = buffer.map((line) => line.text).join(' ').trim();
    if (text.length > 0) {
      const normalized = normalizeText(text);
      paragraphs.push({
        id: `${file}:${buffer[0].line}`,
        file,
        line: buffer[0].line,
        text,
        normalized,
        skip: pendingSkip,
      });
      pendingSkip = undefined;
    }
    buffer = [];
  }

  for (const line of lines) {
    const trimmed = line.text.trim();
    const fence = readFenceMarker(trimmed);
    if (fence !== undefined && (activeFence === undefined || closesFence(activeFence, fence))) {
      flush();
      activeFence = activeFence === undefined ? fence : undefined;
      continue;
    }
    if (activeFence !== undefined) continue;

    const marker = readSkipMarker(trimmed, line.line);
    if (marker !== undefined) {
      flush();
      if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
      pendingSkip = marker;
      continue;
    }

    if (trimmed.length === 0) {
      flush();
      if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
      continue;
    }

    if (isSetextUnderline(trimmed)) {
      buffer = [];
      continue;
    }

    if (isHeading(trimmed)) {
      flush();
      continue;
    }

    if (isListItem(trimmed)) {
      flush();
      buffer.push({ text: stripListMarker(trimmed), line: line.line });
      flush();
      continue;
    }

    buffer.push({ text: trimmed, line: line.line });
  }

  flush();
  if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
  return paragraphs;
}

function extractBodyLines(source: string): BodyLine[] {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const firstContentIndex = frontmatterEndIndex(rawLines);
  const bodyLines: BodyLine[] = [];
  for (let index = firstContentIndex; index < rawLines.length; index += 1) {
    if (rawLines[index].includes('<!-- METADATA -->')) break;
    bodyLines.push({ text: rawLines[index], line: index + 1 });
  }
  return bodyLines;
}

function frontmatterEndIndex(lines: string[]): number {
  if (lines[0] !== '---') return 0;
  const closingIndex = lines.findIndex((line, index) => index > 0 && line === '---');
  if (closingIndex === -1) return 0;
  return closingIndex + 1;
}

function isHeading(line: string): boolean {
  return /^#{1,6}\s+/.test(line);
}

function readFenceMarker(line: string): FenceMarker | undefined {
  const match = /^(`{3,}|~{3,})/.exec(line);
  if (match === null) return undefined;
  const fence = match[1];
  return {
    marker: fence[0] as '`' | '~',
    length: fence.length,
  };
}

function closesFence(activeFence: FenceMarker, candidate: FenceMarker): boolean {
  return activeFence.marker === candidate.marker && candidate.length >= activeFence.length;
}

function isSetextUnderline(line: string): boolean {
  return /^={3,}$/.test(line) || /^-{3,}$/.test(line);
}

function isListItem(line: string): boolean {
  return /^[-*+]\s+/.test(line) || /^\d+[.)]\s+/.test(line);
}

function stripListMarker(line: string): string {
  return line.replace(/^[-*+]\s+/, '').replace(/^\d+[.)]\s+/, '');
}

function basenameWithoutExtension(path: string): string {
  const filename = path.split(/[\\/]/).pop() ?? path;
  return filename.replace(/\.[^.]+$/, '');
}
