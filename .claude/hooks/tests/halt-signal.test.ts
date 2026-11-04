/**
 * halt-signal test (halt-line-signal leaf, criteria 1-4)
 *
 * The one exported halt/failed matcher: a halt is a line starting with
 * `HALT:` (case-sensitive, column 0) and a failed status is a whole trimmed
 * `status: failed` line; the earliest matching line wins with its kind.
 * The second section proves the five previously-copied text rules now route
 * through the matcher: no regex literal carrying HALT or status:-failed
 * survives in the consumer files, the trial ledger keeps only its whole-line
 * status:-partial / result: branches, and the two out-of-scope readers
 * (internal-gate proof HALT_RE, context-acceptance /^HALT:/m) stay.
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { matchHaltSignal } from '../infrastructure/halt-signal';

const BUG_545 = 'The rendered-review gate passed with no halt: the repairs envelope is empty and all 10 site reviews pass.';

test('the #545 prose reply is no signal', () => {
  expect(matchHaltSignal(BUG_545)).toBe(null);
});

test('a HALT: line at line start is a halt carrying the raw line', () => {
  expect(matchHaltSignal('HALT: MISSING_INPUT: [scope]')).toEqual({ kind: 'halt', line: 'HALT: MISSING_INPUT: [scope]' });
});

test('a halt signal on a later line still matches', () => {
  const evidence = 'Log: .spec/testing/logs/x/run.md\nHALT: MISSING_INPUT: [scope]';
  expect(matchHaltSignal(evidence)).toEqual({ kind: 'halt', line: 'HALT: MISSING_INPUT: [scope]' });
});

test('a lowercase halt: at a line start is no signal', () => {
  expect(matchHaltSignal('halt: worker stopped')).toBe(null);
});

test('a HALT: that is not at a line start is no signal', () => {
  expect(matchHaltSignal('result: done; see HALT: section')).toBe(null);
  expect(matchHaltSignal('  HALT: indented')).toBe(null);
});

test('a bare HALT without the colon is no signal', () => {
  expect(matchHaltSignal('the HALT protocol says stop')).toBe(null);
});

test('a whole status: failed line is a failed signal', () => {
  expect(matchHaltSignal('status: failed')).toEqual({ kind: 'failed', line: 'status: failed' });
  expect(matchHaltSignal('all done\nSTATUS: FAILED\nbye')).toEqual({ kind: 'failed', line: 'STATUS: FAILED' });
});

test('status: failed inside a longer line is no signal', () => {
  expect(matchHaltSignal('status: failed was transient')).toBe(null);
  expect(matchHaltSignal('log reports status: failed upstream')).toBe(null);
});

test('status: failed trims surrounding whitespace and case', () => {
  expect(matchHaltSignal('  Status:  Failed \t')).toEqual({ kind: 'failed', line: '  Status:  Failed \t' });
});

test('a halt wins over an earlier status: failed line; the earliest match returns', () => {
  const reply = 'HALT: STOP\nstatus: failed';
  expect(matchHaltSignal(reply)).toEqual({ kind: 'halt', line: 'HALT: STOP' });
  const flipped = 'status: failed\nHALT: STOP';
  expect(matchHaltSignal(flipped)).toEqual({ kind: 'failed', line: 'status: failed' });
});

// ---------------------------------------------------------------------------
// Criterion 4: the five readers hold no halt/failed text rule of their own.
// ---------------------------------------------------------------------------

const repoRoot = path.resolve(__dirname, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

// Regex literals only: strings ('...', "...") lack /.../ delimiters, and
// comments are stripped before literals are collected (// to end of line,
// /* */ blocks). A literal carries a halt rule when it mentions HALT, or a
// failed-status rule when it contains both 'status:' and 'failed'.
const codeOnly = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((line) => line.replace(/\/\/.*$/, '')).join('\n');
const signalLiterals = (rel: string): string[] =>
  (codeOnly(read(rel)).match(/\/[^/\n]+\/[a-z]*/g) ?? [])
    .filter((lit) => lit.includes('HALT') || (lit.includes('status:') && lit.includes('failed')));

const OWNED = [
  '.claude/hooks/posttool/skill-completion.ts',
  '.claude/hooks/posttool/posttool-core.ts',
  '.claude/skills/_shared/scripts/batch-lane.ts',
  '.claude/workflow/scripts/lib/satellite-trial-ledger.ts',
  '.claude/skills/test-audit-satellite-network/test/run-fixtures.ts',
];

for (const rel of OWNED) {
  test(rel + ' keeps no HALT or status-failed regex of its own', () => {
    expect(signalLiterals(rel)).toEqual([]);
  });
}

test('the trial ledger keeps only its status: partial and result: FAILED|PARTIAL branch', () => {
  const literals = (codeOnly(read('.claude/workflow/scripts/lib/satellite-trial-ledger.ts')).match(/\/[^/\n]+\/[a-z]*/g) ?? [])
    .filter((lit) => lit.includes('status:') || lit.includes('result:'));
  expect(literals.length).toBe(1);
  expect(literals[0].includes('status:') && literals[0].includes('partial') && literals[0].includes('FAILED') && literals[0].includes('PARTIAL')).toBe(true);
});

test('out-of-scope readers keep their patterns', () => {
  expect(read('.claude/workflow/scripts/run-internal-gate-function-proof.ts').includes('HALT_RE'), 'internal-gate proof keeps HALT_RE').toBe(true);
  expect(read('.claude/workflow/scripts/check-context-acceptance.ts').includes('/^HALT:/m'), 'context-acceptance keeps its /^HALT:/m').toBe(true);
});
