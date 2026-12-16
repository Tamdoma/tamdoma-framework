import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { MIN_PROSE_CHARS, normalizeText, splitSentences, TITLES } from './normalizer';
import { haltNoTarget, readSkipMarker } from './skip-marker';
import { CoverageHalt, type SkipMarker, type WriterFile, type WriterSentence } from './types';

interface ManifestUnit {
  path: string;
  page_type?: string;
  slug?: string;
}

interface ContentManifest {
  units: ManifestUnit[];
}

// A piece the splitter cut inside a name: it ends in a title or an initial.
const NAME_START = new RegExp(`(?:^|[^\\p{L}\\p{N}.])(?:${TITLES}|\\p{L})\\.$`, 'u');

// The whole name a run of cut pieces starts, up to its label colon.
function joinedName([piece, next, ...rest]: string[]): string | undefined {
  if (next === undefined || !NAME_START.test(piece)) return undefined;
  const joined = `${piece} ${next}`;
  return joinedName([joined, ...rest]) ?? normalizeText(joined.split(': ')[0]);
}

interface BodyLine {
  text: string;
  line: number;
}

interface FenceMarker {
  marker: '`' | '~';
  length: number;
}

export function extractWriterFiles(contentPath: string, pages?: string[]): WriterFile[] {
  const manifest = readManifest(contentPath);
  return manifest.units
    .map((unit) => ({
      page_id: unit.page_type ?? unit.slug ?? basenameWithoutExtension(unit.path),
      file: join(contentPath, unit.path),
    }))
    .filter((unit) => pages === undefined || pages.includes(unit.page_id))
    .map((unit) => {
      const bodyLines = extractBodyLines(readFileSync(unit.file, 'utf8'));
      return {
        page_id: unit.page_id,
        file: unit.file,
        sentences: extractWriterSentences(unit.file, bodyLines),
        normalized_text: normalizeText(bodyLines.map((line) => line.text).filter((text) => !isCommentLine(text.trim())).join(' ')),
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

function extractWriterSentences(file: string, lines: BodyLine[]): WriterSentence[] {
  const sentences: WriterSentence[] = [];
  let buffer: BodyLine[] = [];
  let quoteBuffer: BodyLine[] = [];
  let pendingSkip: SkipMarker | undefined;
  let activeFence: FenceMarker | undefined;
  let inTable = false;

  function emitBlock(blockLines: BodyLine[]): void {
    const text = blockLines.map((line) => line.text).join(' ').trim();
    if (text.length === 0) return;
    const rawSentences = splitSentences(text);
    const normalizedSentences = splitSentences(normalizeText(text));
    const skip = pendingSkip;
    pendingSkip = undefined;
    normalizedSentences.forEach((piece, index) => {
      const name = piece.length < MIN_PROSE_CHARS ? joinedName(normalizedSentences.slice(index)) : undefined;
      sentences.push({
        id: `${file}:${blockLines[0].line}:${index}`,
        file,
        line: blockLines[0].line,
        text: name ?? rawSentences[index] ?? piece,
        normalized: name ?? piece,
        ...(name === undefined ? {} : { typed: true }),
        skip,
      });
    });
  }

  function flush(): void {
    emitBlock(buffer);
    buffer = [];
  }

  function flushQuote(): void {
    emitBlock(quoteBuffer);
    quoteBuffer = [];
  }

  function flushAll(): void {
    flush();
    flushQuote();
  }

  for (const line of lines) {
    const trimmed = line.text.trim();
    const fence = readFenceMarker(trimmed);
    if (fence !== undefined && (activeFence === undefined || closesFence(activeFence, fence))) {
      flushAll();
      inTable = false;
      activeFence = activeFence === undefined ? fence : undefined;
      continue;
    }
    if (activeFence !== undefined) continue;

    const marker = readSkipMarker(trimmed, line.line);
    if (marker !== undefined) {
      flushAll();
      inTable = false;
      if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
      pendingSkip = marker;
      continue;
    }

    if (isCommentLine(trimmed)) continue;

    if (trimmed.length === 0) {
      flushAll();
      inTable = false;
      if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
      continue;
    }

    if (isTableRow(trimmed)) {
      flush();
      if (!inTable) {
        inTable = true;
        continue;
      }
      if (isTableSeparatorRow(trimmed)) continue;
      emitBlock([{ text: trimmed, line: line.line }]);
      continue;
    }
    inTable = false;

    if (trimmed.startsWith('>')) {
      flush();
      const quoteText = trimmed.replace(/^>+\s?/, '');
      if (quoteText.trim().length === 0) {
        flushQuote();
        continue;
      }
      quoteBuffer.push({ text: quoteText, line: line.line });
      continue;
    }
    flushQuote();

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

  flushAll();
  if (pendingSkip !== undefined) haltNoTarget(pendingSkip);
  return sentences;
}

function extractBodyLines(source: string): BodyLine[] {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const firstContentIndex = frontmatterEndIndex(rawLines);
  const bodyLines: BodyLine[] = [];
  for (let index = firstContentIndex; index < rawLines.length; index += 1) {
    if (rawLines[index].includes('<!-- METADATA -->')) break;
    bodyLines.push({ text: isCommentLine(rawLines[index].trim()) ? rawLines[index] : rawLines[index].replace(INLINE_APPROVED_MARKER, ''), line: index + 1 });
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

const INLINE_APPROVED_MARKER = /<!-- (?:approved: [^\n]*?|\/approved) -->/g;

function isCommentLine(line: string): boolean {
  return /^<!--.*-->$/.test(line);
}

function isTableRow(line: string): boolean {
  return line.startsWith('|');
}

function isTableSeparatorRow(line: string): boolean {
  return /^\|[\s:|-]*$/.test(line);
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
