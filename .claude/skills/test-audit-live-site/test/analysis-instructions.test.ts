/**
 * audit-blueprint criterion 5: the analysis subroutine instructs the model to
 * cite at least one evidence row id per fix-list item, to name the surface
 * only when a business-record row settles the fact (otherwise state the
 * difference and ask), that zero items is a valid outcome, and to read the
 * page row's body_text_length before citing a missing phrase or field. Also
 * asserts the setup subroutine's halt propagation of plan-audit's stderr
 * line (criterion 6's doc half). Asserted on canonical tokens, never exact
 * sentences.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect } from 'bun:test';

const SKILL_DIR = path.join(__dirname, '..');
const ANALYSIS = path.join(SKILL_DIR, 'subroutines', 'phases', 'whole-skill-analysis.md');
const SETUP = path.join(SKILL_DIR, 'subroutines', 'phases', 'whole-skill-setup.md');

function read(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

test('whole-skill-analysis instructs row-id citation on every item', () => {
  const text = read(ANALYSIS);
  expect(text).toContain('fix-list.json');
  expect(/row id/i.test(text), 'item citations name evidence row ids').toBe(true);
  expect(/sources/i.test(text), 'citations recorded under sources').toBe(true);
});

test('whole-skill-analysis separates record-settled changes from ask-the-user differences', () => {
  const text = read(ANALYSIS);
  expect(/record/i.test(text), 'record-settled case named').toBe(true);
  expect(/surface/i.test(text), 'settled case names the surface to change').toBe(true);
  expect(/difference/i.test(text), 'unsettled case states the difference').toBe(true);
  expect(/\bask\b/i.test(text), 'unsettled case asks the user').toBe(true);
});

test('whole-skill-analysis declares zero items valid', () => {
  const text = read(ANALYSIS);
  expect(/zero items/i.test(text), 'zero-item outcome declared valid').toBe(true);
});

test('whole-skill-analysis requires reading body_text_length before citing a missing phrase or field', () => {
  const text = read(ANALYSIS);
  expect(text).toContain('body_text_length');
  expect(/missing/i.test(text), 'missing phrase or field case named').toBe(true);
});

test('whole-skill-setup propagates plan-audit halt lines verbatim', () => {
  const text = read(SETUP);
  expect(/plan-audit/i.test(text), 'plan-audit script named').toBe(true);
  expect(/stderr/i.test(text), 'stderr line carried').toBe(true);
  expect(/verbatim|unchanged/i.test(text), 'propagation is verbatim').toBe(true);
});

test('whole-skill-setup runs the free doctor check before plan-audit', () => {
  const text = read(SETUP);
  expect(/doctor/i.test(text), 'doctor command named').toBe(true);
});
