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
  let inTable = false;

  function emitBlock(blockLines: BodyLine[]): void {
    const text = blockLines.map((line) => line.text).join(' ').trim();
    if (text.length === 0) return;
    paragraphs.push({
      id: `${file}:${blockLines[0].line}:0`,
      file,
      line: blockLines[0].line,
      text,
      normalized: normalizeText(text),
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

    if (isCommentLine(trimmed)) continue;

    if (trimmed.length === 0) {
      flushAll();
      inTable = false;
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
  return paragraphs;
}

function isHeading(line: string): boolean {
  return /^#{1,6}\s+/.test(line);
}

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
