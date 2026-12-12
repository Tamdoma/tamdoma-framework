import { SentenceSplitterSyntax, split } from 'sentence-splitter';
import type { TxtSentenceNode } from 'sentence-splitter';
import { parseSkipMarker, noTargetViolation } from './skip-marker';
import type { Paragraph, SkipMarker, Violation } from './types';

export interface ParagraphSplitResult {
  paragraphs: Paragraph[];
  skipped: SkipMarker[];
  violations: Violation[];
}

const LIST_MARKER_PATTERN = /^([-*]|\d+\.)\s+/;

export function splitParagraphs(body: string, lineOffset: number, file: string): ParagraphSplitResult {
  const lines = body.split('\n');
  const paragraphs: Paragraph[] = [];
  const skipped: SkipMarker[] = [];
  const violations: Violation[] = [];
  let pendingLines: Array<{ line: number; text: string }> = [];
  let pendingSkip: SkipMarker | null = null;
  let inFence = false;

  const pushParagraph = (paragraph: Paragraph): void => {
    if (pendingSkip) skipped.push(pendingSkip);
    paragraphs.push({ ...paragraph, ...(pendingSkip ? { skip: pendingSkip } : {}) });
    pendingSkip = null;
  };

  const discardPendingSkip = (): void => {
    if (!pendingSkip) return;
    violations.push(noTargetViolation(file, pendingSkip.line));
    pendingSkip = null;
  };

  const flush = (): void => {
    if (pendingLines.length === 0) return;
    const isBlockquote = pendingLines.every((line) => line.text.trim().startsWith('>'));
    const text = pendingLines
      .map((line) => (isBlockquote ? line.text.trim().replace(/^> ?/, '') : line.text.trim()))
      .join(' ')
      .trim();
    pushParagraph({
      ...(isBlockquote ? { kind: 'blockquote' as const } : {}),
      start_line: pendingLines[0].line,
      end_line: pendingLines[pendingLines.length - 1].line,
      text,
      sentences: sentencesFor(text)
    });
    pendingLines = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const lineNumber = lineOffset + index;
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      flush();
      discardPendingSkip();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const skip = parseSkipMarker(rawLine, lineNumber);
    if (skip) {
      flush();
      discardPendingSkip();
      pendingSkip = skip;
      continue;
    }
    if (trimmed.length === 0) {
      flush();
      discardPendingSkip();
      continue;
    }
    const tableBlock = markdownTableBlock(lines, index, lineOffset);
    if (tableBlock) {
      flush();
      const text = tableBlock.lines.map((line) => line.text.trim()).join('\n');
      pushParagraph({
        start_line: tableBlock.lines[0].line,
        end_line: tableBlock.lines[tableBlock.lines.length - 1].line,
        text,
        sentences: tableBlock.lines
          .filter((line) => !isMarkdownTableSeparatorLine(line.text))
          .flatMap((line) =>
            line.text.trim().replace(/^\|/, '').replace(/\|$/, '').split('|')
              .map((cell) => cell.trim())
              .filter((cell) => cell.length > 0)
              .flatMap((cell) => sentencesFor(cell))
          ),
        kind: 'table'
      });
      index = tableBlock.endIndex;
      continue;
    }
    if (LIST_MARKER_PATTERN.test(trimmed)) {
      flush();
      const text = trimmed.replace(LIST_MARKER_PATTERN, '');
      pushParagraph({
        start_line: lineNumber,
        end_line: lineNumber,
        text,
        sentences: sentencesFor(text)
      });
      continue;
    }
    pendingLines.push({ line: lineNumber, text: rawLine });
  }

  flush();
  discardPendingSkip();
  return { paragraphs, skipped, violations };
}

function markdownTableBlock(lines: string[], startIndex: number, lineOffset: number): { endIndex: number; lines: Array<{ line: number; text: string }> } | null {
  const tableLines: Array<{ line: number; text: string }> = [];
  for (let index = startIndex; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim().startsWith('|')) break;
    tableLines.push({ line: lineOffset + index, text: line });
  }
  return tableLines.some((line) => isMarkdownTableSeparatorLine(line.text))
    ? { endIndex: startIndex + tableLines.length - 1, lines: tableLines }
    : null;
}

function isMarkdownTableSeparatorLine(line: string): boolean {
  const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

const TITLE_END_PATTERN = /(?<![A-Za-z])(?:Dr|Prof|Mr|Ms|Mrs)\.$/;

function endsWithTitle(sentence: string): boolean {
  return TITLE_END_PATTERN.test(sentence.replace(/["'\u201D)\]}]+$/, ''));
}

function stripEmphasis(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(?<![\w*])\*([^\n*]+)\*(?![\w*])/g, '$1')
    .replace(/(?<![\w_])_([^\n_]+)_(?![\w_])/g, '$1');
}

function sentencesFor(text: string): string[] {
  const raw: string[] = split(stripEmphasis(text))
    .filter((node): node is TxtSentenceNode => node.type === SentenceSplitterSyntax.Sentence)
    .map((sentence) => sentence.raw.trim())
    .filter((sentence) => sentence.length > 0);
  const joined: string[] = [];
  for (const sentence of raw) {
    const last: string | undefined = joined[joined.length - 1];
    if (last !== undefined && endsWithTitle(last)) {
      joined[joined.length - 1] = `${last} ${sentence}`;
    } else {
      joined.push(sentence);
    }
  }
  return joined;
}
