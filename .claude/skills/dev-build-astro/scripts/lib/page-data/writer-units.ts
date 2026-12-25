/**
 * writer-units.ts — per writer section, the ordered unit inventory the
 * derivation claims from (plan D11). One unit per heading, paragraph,
 * list-line, table row (+ parts), quote block and group label, carrying
 * source line numbers for misfit reporting. Page H1s inside a section are
 * heading units (level 1); the frontmatter-level page title is not a unit.
 * Units other than headings carry ids that start with @, which no heading
 * slug can hold.
 */
import MarkdownIt from 'markdown-it';
import n1Source from '../composition/n1-source.js';

const { slugifyN1Heading } = n1Source as {
  slugifyN1Heading: (value: string) => string;
};

export type UnitKind =
  | 'heading'
  | 'paragraph'
  | 'list-line'
  | 'table-header'
  | 'table-row'
  | 'table-row-part'
  | 'quote'
  | 'group-label';

export interface WriterUnit {
  id: string;
  source_ref: string;
  localId: string;
  slug?: string;
  kind: UnitKind;
  level?: number;
  text: string;
  lines?: string[];
  sourceLines?: string[];
  cells?: string[];
  ordered?: boolean;
  line: number;
  container?: string;
}

export interface WriterSection {
  id: string;
  markerLine: number;
  units: WriterUnit[];
  // Raw source lines of the section body (after frontmatter, before the
  // metadata boundary), kept for derivations that emit verbatim body text
  // (the status archetype's block.body) — reconstructing markdown from
  // units would lose list and emphasis formatting.
  rawLines?: { raw: string; number: number }[];
}

const SECTION_START = /^<!-- section: ([a-z0-9-]+) -->$/;
const SECTION_END = /^<!-- \/section -->$/;
const APPROVED_LINE = /^<!-- (approved: .*|\/approved) -->$/;
const INLINE_APPROVED = /<!-- (?:approved: [^\n]*?|\/approved) -->/g;
const HEADING = /^(#{1,6})\s+(.+?)\s*$/;
const LIST_LINE = /^(\d+[.)]|[-*+])\s+(.*)$/;
const TABLE_LINE = /^\|.*\|$/;
const markdown = new MarkdownIt();
const QUOTE_LINE = /^>\s?(.*)$/;
const GROUP_LABEL_TEXT = /^\*\*[^*]+\*\*$/;

const tableCells = (line: string): string[] =>
  line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

interface PendingLine {
  raw: string;
  number: number;
}

// One section body -> units. Paragraph units merge contiguous plain lines;
// contiguous quote lines merge into one quote unit; Markdown tables use the same
// source ranges as the renderer, including tables without outer pipes.
function unitize(sourceId: string, input: PendingLine[]): WriterUnit[] {
  const lines = input.map(({ raw, number }) => ({ raw: raw.replace(INLINE_APPROVED, ''), number }));
  const units: WriterUnit[] = [];
  let paragraph: PendingLine[] = [];
  let quote: PendingLine[] = [];
  const tableRanges = new Map<number, number>();
  const sourceText = lines.map(({ raw }) => raw).join('\n');
  if (sourceText.includes('|')) {
    for (const token of markdown.parse(sourceText, {})) {
      if (token.type === 'table_open' && token.level === 0 && token.map !== null) {
        tableRanges.set(token.map[0], token.map[1]);
      }
    }
  }
  const headingStack: { level: number; id: string }[] = [];
  const containerId = (): string | null =>
    headingStack.length === 0 ? null : headingStack[headingStack.length - 1].id;

  const flushParagraph = (): void => {
    if (paragraph.length === 0) return;
    const first = paragraph[0];
    const texts = paragraph.map((l) => l.raw.trim());
    const id = sourceId + '#@u-' + first.number;
    const groupLabel = texts.length === 1 && GROUP_LABEL_TEXT.test(texts[0]);
    units.push({
      id,
      source_ref: sourceId,
      localId: '@u-' + first.number,
      kind: groupLabel ? 'group-label' : 'paragraph',
      text: texts.join('\n'),
      lines: texts,
      sourceLines: paragraph.map((l) => l.raw),
      line: first.number,
      ...(containerId() !== null ? { container: containerId()! } : {}),
    });
    paragraph = [];
  };
  const flushQuote = (): void => {
    if (quote.length === 0) return;
    const first = quote[0];
    const texts = quote.map((l) => QUOTE_LINE.exec(l.raw.trim())?.[1] ?? '');
    units.push({
      id: sourceId + '#@u-' + first.number,
      source_ref: sourceId,
      localId: '@u-' + first.number,
      kind: 'quote',
      text: texts.join('\n'),
      lines: texts,
      sourceLines: quote.map((l) => l.raw),
      line: first.number,
      ...(containerId() !== null ? { container: containerId()! } : {}),
    });
    quote = [];
  };
  const pushTableRow = (row: PendingLine): void => {
    const id = sourceId + '#@u-' + row.number;
    const cells = tableCells(row.raw.trim());
    units.push({
      id,
      source_ref: sourceId,
      localId: '@u-' + row.number,
      kind: 'table-row',
      text: cells.join(' '),
      cells,
      sourceLines: [row.raw],
      line: row.number,
      ...(containerId() !== null ? { container: containerId()! } : {}),
    });
    cells.forEach((cell, index) => {
      units.push({
        id: id + '#c-' + index,
        source_ref: sourceId,
        localId: '@u-' + row.number + '-c-' + index,
        kind: 'table-row-part',
        text: cell,
        line: row.number,
        container: id,
      });
    });
  };
  const flushAll = (): void => {
    flushParagraph();
    flushQuote();
  };
  const takenHeadingIds = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const { raw: source, number } = lines[index];
    const tableEnd = tableRanges.get(index);
    if (tableEnd !== undefined) {
      flushAll();
      const header = lines[index];
      const separator = lines[index + 1];
      const headerCells = tableCells(header.raw.trim());
      units.push({
        id: sourceId + '#@u-' + header.number,
        source_ref: sourceId,
        localId: '@u-' + header.number,
        kind: 'table-header',
        text: headerCells.join(' '),
        cells: headerCells,
        sourceLines: [header.raw, separator.raw],
        line: header.number,
        ...(containerId() !== null ? { container: containerId()! } : {}),
      });
      for (const row of lines.slice(index + 2, tableEnd)) pushTableRow(row);
      index = tableEnd - 1;
      continue;
    }
    const trimmed = source.trim();
    if (trimmed === '') {
      flushAll();
      continue;
    }
    const heading = HEADING.exec(trimmed);
    if (heading !== null) {
      flushAll();
      const level = heading[1].length;
      const text = heading[2].trim();
      const slug = slugifyN1Heading(text);
      let id = sourceId + '#' + slug;
      for (let n = 2; takenHeadingIds.has(id); n += 1) id = sourceId + '#' + slug + '-' + n;
      takenHeadingIds.add(id);
      units.push({
        id,
        source_ref: sourceId,
        localId: slug,
        slug,
        kind: 'heading',
        level,
        text,
        sourceLines: [source],
        line: number,
      });
      // A heading deeper than the open one becomes the new innermost
      // container; the same or shallower level pops it first so siblings
      // share the parent rather than nesting.
      while (headingStack.length > 0 && headingStack[headingStack.length - 1].level >= level) {
        headingStack.pop();
      }
      if (level >= 3 && headingStack.length > 0) {
        units[units.length - 1].container = headingStack[headingStack.length - 1].id;
      }
      headingStack.push({ level, id });
      continue;
    }
    const list = LIST_LINE.exec(trimmed);
    if (list !== null) {
      flushParagraph();
      flushQuote();
      const ordered = /^\d/.test(list[1]);
      units.push({
        id: sourceId + '#@u-' + number,
        source_ref: sourceId,
        localId: '@u-' + number,
        kind: 'list-line',
        text: list[2].trim(),
        ordered,
        sourceLines: [source],
        line: number,
        ...(containerId() !== null ? { container: containerId()! } : {}),
      });
      continue;
    }
    if (TABLE_LINE.test(trimmed)) {
      flushParagraph();
      flushQuote();
      pushTableRow(lines[index]);
      continue;
    }
    if (QUOTE_LINE.test(trimmed)) {
      flushParagraph();
      quote.push({ raw: source, number });
      continue;
    }
    flushQuote();
    paragraph.push({ raw: source, number });
  }
  flushAll();
  return units;
}

export function joinWriterUnits(units: WriterUnit[]): string {
  let out = '';
  let prevEnd = -1;
  let prevSource = '';
  for (const unit of units) {
    const sourceLines = unit.sourceLines ?? unit.lines ?? [unit.text];
    const text = sourceLines.join('\n');
    if (text === '') continue;
    const adjacent = out !== '' && unit.source_ref === prevSource && unit.line === prevEnd + 1;
    out += (out === '' ? '' : adjacent ? '\n' : '\n\n') + text;
    prevEnd = unit.line + sourceLines.length - 1;
    prevSource = unit.source_ref;
  }
  return out;
}

/**
 * Writer page body (frontmatter + metadata boundary already stripped) ->
 * ordered sections. The section's own H2/H1 becomes the container for the
 * units that follow until the next heading.
 */
export function parseWriterSections(body: string, lineOffset = 0): { sections: WriterSection[]; h1: string | null } {
  const sections: WriterSection[] = [];
  const seen = new Set<string>();
  let current: { id: string; markerLine: number; lines: PendingLine[] } | null = null;
  let h1: string | null = null;
  const flush = (): void => {
    if (current === null) return;
    const units = unitize(current.id, current.lines);
    const rawLines = current.lines.map((line) => ({ raw: line.raw, number: line.number }));
    const firstHeading = units.find((unit) => unit.kind === 'heading' && unit.level !== undefined && unit.level <= 2);
    if (firstHeading !== undefined) {
      for (const unit of units) {
        if (unit === firstHeading) continue;
        if (unit.container === undefined) unit.container = firstHeading.id;
      }
    }
    sections.push({ id: current.id, markerLine: current.markerLine, units, rawLines });
    current = null;
  };
  for (const [index, raw] of body.split('\n').entries()) {
    const number = index + 1 + lineOffset;
    const trimmed = raw.trim();
    const start = SECTION_START.exec(trimmed);
    if (start !== null) {
      flush();
      if (seen.has(start[1])) {
        throw Object.assign(new Error('duplicate section marker "' + start[1] + '"'), { code: 'INVALID_INPUT' });
      }
      seen.add(start[1]);
      current = { id: start[1], markerLine: number, lines: [] };
      continue;
    }
    if (SECTION_END.test(trimmed)) {
      flush();
      continue;
    }
    if (APPROVED_LINE.test(trimmed)) continue;
    if (current !== null) {
      current.lines.push({ raw, number });
    } else if (h1 === null) {
      const pageH1 = /^#\s+(.+?)\s*$/.exec(trimmed);
      if (pageH1 !== null) h1 = pageH1[1].trim();
    }
  }
  flush();
  return { sections, h1 };
}
