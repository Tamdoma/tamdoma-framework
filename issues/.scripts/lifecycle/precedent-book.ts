#!/usr/bin/env bun

// Pure measurement and validation for `issues/precedents.md`: no filesystem, no process, no clock.
// This module is the code form of `consult-issue/authoring-reference.md` `## Precedent Book`, on the
// `artifact-budget.ts` pattern — the book is measured rather than left to author discipline.
//
// The book compounds: a ruling written once is cited by id instead of re-derived per issue. What
// stops it compounding into a cost is the hard line cap: an edit that would finish over the cap is
// refused, unless the same edit merges or supersedes enough material to finish within it.

export const PRECEDENT_BOOK_FILE_NAME = 'precedents.md';

// One entry is one paragraph, so the cap is stated in lines the way every other artifact budget is.
// 120 lines is roughly 50 entries with their blank separators and the file's heading — past that the
// book stops being something a pass can read whole inside a packet, which is the only reason it is
// distributed at all.
export const PRECEDENT_BOOK_MAX_LINES = 120;

export const PRECEDENT_STATUSES = ['active', 'superseded'] as const;

export type PrecedentStatus = (typeof PRECEDENT_STATUSES)[number];

export interface PrecedentEntry {
  id: number;
  date: string;
  status: PrecedentStatus;
  ruling: string;
  basis: string;
}

// `P<n> (date, active|superseded) — ruling. Basis: <issue/fork or grill answer>.` An em dash, because
// that is what the plan states and a hyphen would collide with the ruling's own prose.
const ENTRY_PATTERN = /^P(\d+) \((\d{4}-\d{2}-\d{2}), (active|superseded)\) — (.+?) Basis: (.+)$/;

export class PrecedentBookError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'PrecedentBookError';
    this.field = field;
  }
}

function parseEntryLine(line: string, field: string): PrecedentEntry {
  const match = ENTRY_PATTERN.exec(line.trim());
  if (match === null) {
    throw new PrecedentBookError(
      field,
      `Expected ${field} to read "P<n> (YYYY-MM-DD, active|superseded) — <ruling>. Basis: <source>."`
    );
  }
  return {
    id: Number(match[1]),
    date: match[2],
    status: match[3] as PrecedentStatus,
    ruling: match[4].trim(),
    basis: match[5].trim()
  };
}

// The book is preamble — what the format is and who writes it — then `## Entries`. Only the section
// holds entries, so inside it every non-blank line is one and prose there is a defect rather than
// context, while the preamble above stays free.
export const PRECEDENT_ENTRIES_HEADING = '## Entries';

function entryLines(markdown: string): readonly { line: string; index: number }[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === PRECEDENT_ENTRIES_HEADING);
  return start === -1
    ? []
    : lines
        .map((line, index) => ({ line, index }))
        .slice(start + 1)
        .filter((entry) => entry.line.trim().length > 0);
}

export function parsePrecedentBook(markdown: string, filePath = PRECEDENT_BOOK_FILE_NAME): readonly PrecedentEntry[] {
  const entries = entryLines(markdown).map((entry) => parseEntryLine(entry.line, `${filePath}:${entry.index + 1}`));
  entries.forEach((entry, position) => {
    if (entry.id !== position + 1) {
      throw new PrecedentBookError(
        `${filePath}.P${entry.id}`,
        `Expected precedent ids to be contiguous from P1; found P${entry.id} at position ${position + 1}`
      );
    }
  });
  return entries;
}

export interface PrecedentBookMeasurement {
  lines: number;
  budget: number;
  entries: number;
  active: number;
  withinBudget: boolean;
}

// Lines as an author counts them in an editor, blank separators and heading included: what the cap
// governs is what a packet pays to carry, not the entry count.
export function measurePrecedentBook(markdown: string): PrecedentBookMeasurement {
  const entries = parsePrecedentBook(markdown);
  const lines = markdown.replace(/\r?\n$/, '').split(/\r?\n/).length;
  return {
    lines,
    budget: PRECEDENT_BOOK_MAX_LINES,
    entries: entries.length,
    active: entries.filter((entry) => entry.status === 'active').length,
    withinBudget: lines <= PRECEDENT_BOOK_MAX_LINES
  };
}

export type PrecedentBookEditOutcome = { kind: 'accepted' } | { kind: 'refused'; reason: string };

// An edit is accepted only when its resulting file remains within the line budget. A merge or
// supersede is therefore required to remove enough material before an append crosses it.
export function evaluatePrecedentBookEdit(_before: string, after: string): PrecedentBookEditOutcome {
  const next = measurePrecedentBook(after);
  return next.withinBudget
    ? { kind: 'accepted' }
    : {
        kind: 'refused',
        reason: `Precedent book is ${next.lines} lines against a ${next.budget}-line cap; the edit must merge or supersede enough material to finish within the cap`
      };
}
