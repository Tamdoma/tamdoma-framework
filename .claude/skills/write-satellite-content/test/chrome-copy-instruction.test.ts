import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

// short-label-variety criterion 7: the Label rules the chrome writer reads
// state the field-aware repeat rule and the N-distinct supply rule, and the
// enforcement sentence attributes chrome_copy_repeat only to the stages that
// actually emit it.

const SKILLS = path.resolve(__dirname, '../../..') + '/skills';
const instruction = fs.readFileSync(
  path.join(SKILLS, 'write-satellite-content/subroutines/shared/chrome-copy-instruction.md'),
  'utf8'
);

describe('chrome copy instruction', () => {
  test('label fields may not repeat across a network at any length', () => {
    expect(instruction).toMatch(/nav_labels/);
    expect(instruction).toMatch(/not_found\.return_link/);
    expect(instruction).toMatch(/never repeat across|may not repeat across|must not repeat across/);
    expect(instruction).toMatch(/any length|at any word count/);
  });

  test('prose fields and the menu label keep the four-word rule', () => {
    expect(instruction).toMatch(/menu_label|menu label/i);
    expect(instruction).toMatch(/4 or more words|four or more words|four-word/);
  });

  test('an N-site network needs N distinct destination-true labels per route meaning', () => {
    expect(instruction).toMatch(/N distinct/);
    expect(instruction).toMatch(/per route meaning/);
  });

  test('the enforcement sentence attributes chrome_copy_repeat only to verify and the audit', () => {
    const enforcement = instruction.split('\n').filter((line) => line.includes('chrome_copy_repeat'));
    expect(enforcement.length, 'one enforcement sentence names chrome_copy_repeat').toBe(1);
    const sentence = enforcement[0];
    // check-chrome-set.ts validates each chrome file's shape per site; it has
    // no cross-site pass and never emits chrome_copy_repeat, so the repeat
    // clause must name verify or the audit, never the gate.
    expect(sentence).not.toContain('chrome-copy-complete');
    expect(sentence).toMatch(/verify|audit/);
  });
});
