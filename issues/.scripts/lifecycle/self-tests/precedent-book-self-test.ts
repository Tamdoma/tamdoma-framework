#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  PRECEDENT_BOOK_MAX_LINES,
  PRECEDENT_BOOK_FILE_NAME,
  PRECEDENT_ENTRIES_HEADING,
  evaluatePrecedentBookEdit,
  measurePrecedentBook,
  parsePrecedentBook
} from '../precedent-book';
import { assert } from '../repository-discovery';
import { assertThrowsContaining } from './fixture-repository';

const HEADING = `# Precedent Book\n\n${PRECEDENT_ENTRIES_HEADING}\n`;

function entry(id: number, status: 'active' | 'superseded' = 'active'): string {
  return `P${id} (2026-08-14, ${status}) — Ruling ${id} decides the recurring question once. Basis: issue:sample F1.\n`;
}

function book(count: number, status: 'active' | 'superseded' = 'active'): string {
  return [HEADING, ...Array.from({ length: count }, (_, index) => `\n${entry(index + 1, status)}`)].join('');
}

// The cap is measured in file lines, and each entry costs two of them (its own plus its separator).
const WITHIN_CAP_ENTRIES = Math.floor((PRECEDENT_BOOK_MAX_LINES - measurePrecedentBook(HEADING).lines) / 2);
const OVER_CAP_ENTRIES = WITHIN_CAP_ENTRIES + 1;

function runPrecedentParsingSelfTests(): void {
  const parsed = parsePrecedentBook(book(3));
  assert(parsed.length === 3, 'expected three precedent entries');
  assert(parsed[1].id === 2 && parsed[1].status === 'active', 'expected the second entry to parse as active P2');
  assert(parsed[0].basis === 'issue:sample F1.', 'expected the basis to parse');

  assertThrowsContaining(() => parsePrecedentBook(`${HEADING}\nP1 active — no basis line\n`), ['precedents.md:5']);
  assertThrowsContaining(() => parsePrecedentBook(`${HEADING}\n${entry(2)}`), ['contiguous']);
}

function runPrecedentCapSelfTests(): void {
  const withinCap = book(3);
  assert(measurePrecedentBook(withinCap).withinBudget, 'expected a three-entry book to sit inside the cap');
  assert(
    measurePrecedentBook(withinCap).budget === PRECEDENT_BOOK_MAX_LINES,
    'expected the measurement to report the shipped cap'
  );

  const atCap = book(WITHIN_CAP_ENTRIES);
  const overCap = book(OVER_CAP_ENTRIES);
  assert(measurePrecedentBook(atCap).withinBudget, 'expected the largest fixture below the cap to be accepted');
  assert(!measurePrecedentBook(overCap).withinBudget, 'expected the over-cap fixture to exceed the cap');

  const appendOnly = evaluatePrecedentBookEdit(atCap, overCap);
  assert(
    appendOnly.kind === 'refused' && appendOnly.reason.includes('within the cap'),
    'expected an append past the cap with no merge or supersede to be refused'
  );

  const supersededPastCap = overCap.replace('P1 (2026-08-14, active)', 'P1 (2026-08-14, superseded)');
  assert(
    evaluatePrecedentBookEdit(atCap, supersededPastCap).kind === 'refused',
    'expected an edit that supersedes but remains over the cap to be refused'
  );

  const compactedInSameEdit = book(WITHIN_CAP_ENTRIES);
  assert(
    evaluatePrecedentBookEdit(overCap, compactedInSameEdit).kind === 'accepted' &&
      measurePrecedentBook(compactedInSameEdit).withinBudget,
    'expected a same-edit merge or supersede to finish within the cap'
  );

  assert(
    evaluatePrecedentBookEdit(book(WITHIN_CAP_ENTRIES - 1), book(WITHIN_CAP_ENTRIES)).kind === 'accepted',
    'expected an ordinary append inside the cap to be accepted'
  );
}

function runLivePrecedentBookSelfTest(): void {
  const filePath = path.join(process.cwd(), 'issues', PRECEDENT_BOOK_FILE_NAME);
  if (!fs.existsSync(filePath)) return;
  const measurement = measurePrecedentBook(fs.readFileSync(filePath, 'utf8'));
  assert(
    measurement.withinBudget,
    `expected live ${PRECEDENT_BOOK_FILE_NAME} to remain within ${PRECEDENT_BOOK_MAX_LINES} lines, got ${measurement.lines}`
  );
}

// Deleting the book degrades cleanly: an absent file is an empty book, which measures inside the cap
// and parses to no entries. Nothing downstream owes a precedent it cannot read.
function runAbsentPrecedentBookSelfTest(): void {
  assert(parsePrecedentBook('').length === 0, 'expected an absent precedent book to parse as no entries');
  assert(measurePrecedentBook('').withinBudget, 'expected an absent precedent book to sit inside the cap');
}

export function runPrecedentBookSelfTests(): void {
  runPrecedentParsingSelfTests();
  runPrecedentCapSelfTests();
  runLivePrecedentBookSelfTest();
  runAbsentPrecedentBookSelfTest();
}
