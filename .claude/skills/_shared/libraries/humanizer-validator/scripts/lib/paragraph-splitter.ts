import { SentenceSplitterSyntax, split } from 'sentence-splitter';
import type { TxtSentenceNode } from 'sentence-splitter';
import { parseSkipMarker, noTargetViolation } from './skip-marker';
import type { Paragraph, SkipMarker, Violation } from './types';

export interface ParagraphSplitResult {
  paragraphs: Paragraph[];
  skipped: SkipMarker[];
  violations: Violation[];
}

export function splitParagraphs(body: string, lineOffset: number, file: string): ParagraphSplitResult {
  const lines = body.split('\n');
  const paragraphs: Paragraph[] = [];
  const skipped: SkipMarker[] = [];
  const violations: Violation[] = [];
  let pendingLines: Array<{ line: number; text: string }> = [];
  let pendingSkip: SkipMarker | null = null;
  let inFence = false;

  const flush = (): void => {
    if (pendingLines.length === 0) return;
    const text = pendingLines.map((line) => line.text.trim()).join(' ').trim();
    const paragraph: Paragraph = {
      start_line: pendingLines[0].line,
      end_line: pendingLines[pendingLines.length - 1].line,
      text,
      sentences: sentencesFor(text, isListParagraph(text)),
      ...(pendingSkip ? { skip: pendingSkip } : {})
    };
    if (pendingSkip) skipped.push(pendingSkip);
    paragraphs.push(paragraph);
    pendingLines = [];
    pendingSkip = null;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const lineNumber = lineOffset + index;
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      flush();
      if (pendingSkip) {
        violations.push(noTargetViolation(file, pendingSkip.line));
        pendingSkip = null;
      }
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const skip = parseSkipMarker(rawLine, lineNumber);
    if (skip) {
      flush();
      if (pendingSkip) violations.push(noTargetViolation(file, pendingSkip.line));
      pendingSkip = skip;
      continue;
    }
    if (trimmed.length === 0) {
      flush();
      if (pendingSkip) {
        violations.push(noTargetViolation(file, pendingSkip.line));
        pendingSkip = null;
      }
      continue;
    }
    const tableBlock = markdownTableBlock(lines, index, lineOffset);
    if (tableBlock) {
      flush();
      const text = tableBlock.lines.map((line) => line.text.trim()).join('\n');
      const paragraph: Paragraph = {
        start_line: tableBlock.lines[0].line,
        end_line: tableBlock.lines[tableBlock.lines.length - 1].line,
        text,
        sentences: [text],
        kind: 'table',
        ...(pendingSkip ? { skip: pendingSkip } : {})
      };
      if (pendingSkip) skipped.push(pendingSkip);
      paragraphs.push(paragraph);
      pendingSkip = null;
      index = tableBlock.endIndex;
      continue;
    }
    if (isListLine(trimmed)) {
      flush();
      const text = trimmed.replace(/^([-*]|\d+\.)\s+/, '');
      const paragraph: Paragraph = {
        start_line: lineNumber,
        end_line: lineNumber,
        text,
        sentences: [text],
        ...(pendingSkip ? { skip: pendingSkip } : {})
      };
      if (pendingSkip) skipped.push(pendingSkip);
      paragraphs.push(paragraph);
      pendingSkip = null;
      continue;
    }
    pendingLines.push({ line: lineNumber, text: rawLine });
  }

  flush();
  if (pendingSkip) violations.push(noTargetViolation(file, pendingSkip.line));
  return { paragraphs, skipped, violations };
}

function isListLine(line: string): boolean {
  return /^([-*]|\d+\.)\s+/.test(line);
}

function isListParagraph(text: string): boolean {
  return /^([-*]|\d+\.)\s+/.test(text);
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

function sentencesFor(text: string, forceSingle: boolean): string[] {
  if (forceSingle) return [text];
  return split(text)
    .filter((node): node is TxtSentenceNode => node.type === SentenceSplitterSyntax.Sentence)
    .map((sentence) => sentence.raw.trim())
    .filter((sentence) => sentence.length > 0);
}
