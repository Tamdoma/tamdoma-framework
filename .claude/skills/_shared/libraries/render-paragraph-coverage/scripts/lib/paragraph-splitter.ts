import { normalizeText } from '../../../mockup-paragraph-coverage/scripts/lib/normalizer';
import type { WriterParagraph } from './types';

export interface BodyLine {
  text: string;
  line: number;
}

interface FenceMarker {
  marker: '`' | '~';
  length: number;
}

// Paragraph-granular splitter mirroring the upstream writer-extractor block
// rules (fences, tables, blockquotes, lists, headings) without sentence
// splitting or mockup-skip marker handling: the render census has no skip
// contract, and data content is comment-stripped before it reaches here.
export function extractParagraphsFromLines(lines: BodyLine[], file: string): WriterParagraph[] {
  const paragraphs: WriterParagraph[] = [];
  let buffer: BodyLine[] = [];
  let quoteBuffer: BodyLine[] = [];
  let activeFence: FenceMarker | undefined;
  // The first row of a table block stays pending until the next row shows
  // whether it is a header: only a separator directly under it makes it one.
  let pendingRow: BodyLine | undefined;
  let inTableBody = false;

  function emitBlock(blockLines: BodyLine[], tableRow = false): void {
    const text = blockLines.map((line) => line.text).join(' ').trim();
    if (text.length === 0) return;
    paragraphs.push({
      id: `${file}:${blockLines[0].line}:0`,
      file,
      line: blockLines[0].line,
      text,
      normalized: normalizeText(text),
      ...(tableRow ? { tableRow: true } : {}),
    });
  }

  function flushPendingRow(): void {
    if (pendingRow === undefined) return;
    emitBlock([pendingRow], true);
    pendingRow = undefined;
  }

  function endTable(): void {
    flushPendingRow();
    inTableBody = false;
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
    flushPendingRow();
    flush();
    flushQuote();
  }

  for (const line of lines) {
    const trimmed = line.text.trim();
    const fence = readFenceMarker(trimmed);
    if (fence !== undefined && (activeFence === undefined || closesFence(activeFence, fence))) {
      flushAll();
      inTableBody = false;
      activeFence = activeFence === undefined ? fence : undefined;
      continue;
    }
    if (activeFence !== undefined) continue;

    if (isCommentLine(trimmed)) continue;

    if (trimmed.length === 0) {
      flushAll();
      inTableBody = false;
      continue;
    }

    if (isTableRow(trimmed)) {
      flush();
      flushQuote();
      const row: BodyLine = { text: trimmed, line: line.line };
      if (pendingRow !== undefined) {
        const firstRow = pendingRow;
        pendingRow = undefined;
        inTableBody = true;
        if (isTableSeparatorRow(trimmed)) continue;
        emitBlock([firstRow], true);
        emitBlock([row], true);
        continue;
      }
      if (inTableBody) {
        emitBlock([row], true);
        continue;
      }
      pendingRow = row;
      continue;
    }
    endTable();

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
  return paragraphs;
}

function isHeading(line: string): boolean {
  return /^#{1,6}\s+/.test(line);
}

function isCommentLine(line: string): boolean {
  return /^<!--.*-->$/.test(line);
}

export function isTableRow(line: string): boolean {
  return line.startsWith('|');
}

// A separator holds only pipes, dashes, colons and blanks, and at least one
// dash: without the dash a row like `| |` is data, not a separator.
export function isTableSeparatorRow(line: string): boolean {
  return line.includes('-') && /^\|[\s:|-]*$/.test(line);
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
