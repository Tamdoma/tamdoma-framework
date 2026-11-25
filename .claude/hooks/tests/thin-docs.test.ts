/**
 * thin-docs test (thin-states-declared criteria 4+5, documentation half)
 *
 * Static assertions over live skill and script text:
 * - the `_component-map.json` contract documents the optional `thin_form`
 *   field (criterion 5)
 * - design-create-components guidance states the thin form and the specimen
 *   rule once (criterion 5)
 * - the two canonical-section verifiers no longer cite the nonexistent
 *   `_component-notes.md` thin-state rule, and comp-section-note carries no
 *   per-member swap instruction (brief text)
 * - dev-build-astro's required-field rule texts limit blankShownCovered to
 *   scalar props and judge blank collection props by the declared thin form
 *   (criterion 4, text half)
 * - no live caller invokes blankShownCovered without the collection-prop
 *   exclusion (criterion 4, code half)
 * - the kit thin-note pattern exists and carries the port's key rules
 */

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect, describe } from 'bun:test';

const ROOT = join(import.meta.dir, '..', '..', '..');

const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

const COMPONENTS_CONTRACTS = '.claude/skills/design-create-components/kit/contracts.md';
const CONSTRUCTION = '.claude/skills/design-create-components/subroutines/build/component-construction.md';
const WHOLE_SKILL = '.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md';
const COMP_NOTE = '.claude/skills/design-create-components/libraries/canonical-sections/comp-section-note.md';
const COMP_TEXT_UNITS = '.claude/skills/design-create-components/libraries/canonical-sections/comp-section-text-units.md';
const ASTRO_CONTRACTS = '.claude/skills/dev-build-astro/kit/contracts.md';
const CONTENT_EXTRACTION = '.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md';
const THIN_PATTERN = '.claude/skills/dev-build-astro/kit/pattern-thin-note.md';
const COMPONENT_BUILD = '.claude/skills/dev-build-astro/subroutines/phases/component-build.md';

describe('criterion 5: the component-map contract documents thin_form', () => {
  test('the Field Definitions table holds a thin_form row', () => {
    const text = read(COMPONENTS_CONTRACTS);
    expect(text).toMatch(/\|\s*`thin_form`\s*\|\s*string\s*\|\s*No\s*\|/);
  });

  test('the contract states the two valid values and what absence means', () => {
    const text = read(COMPONENTS_CONTRACTS);
    expect(text).toContain('comp-section-note');
    expect(text).toMatch(/thin_form[\s\S]{0,400}(own ID|its own|the component's own)/);
    expect(text).toMatch(/(absent|without|no) `?thin_form`?[\s\S]{0,200}(no thin state|stays valid|declares no)/i);
  });

  test('the optional-fields note accepts thin_form present or absent', () => {
    const text = read(COMPONENTS_CONTRACTS);
    const note = text.match(/Optional fields \([^)]+\)/);
    expect(note, 'optional-fields enumeration').not.toBeNull();
    expect(note![0]).toContain('thin_form');
  });
});

describe('criterion 5: thin form and specimen rule stated once in design-create-components guidance', () => {
  test('component-construction states the thin form and the specimen rule', () => {
    const text = read(CONSTRUCTION);
    expect(text).toMatch(/thin_form/);
    expect(text).toMatch(/thin specimen/i);
    expect(text).toMatch(/longest and shortest/);
    expect(text).toMatch(/data-state/);
  });

  test('whole-skill-default carries no independent thin-specimen rule', () => {
    const text = read(WHOLE_SKILL);
    expect(text).not.toMatch(/thin specimen/i);
    expect(text).not.toMatch(/thin_form/);
  });
});

describe('canonical-section verifier repairs', () => {
  test('neither verifier cites the nonexistent _component-notes.md rule', () => {
    expect(read(COMP_NOTE)).not.toContain('_component-notes.md');
    expect(read(COMP_TEXT_UNITS)).not.toContain('_component-notes.md');
  });

  test('comp-section-note carries no fewer-than-two-items swap instruction', () => {
    const text = read(COMP_NOTE);
    expect(text).not.toMatch(/fewer than two items/);
  });
});

describe('criterion 4: required-field rule texts limit blankShownCovered to scalar props', () => {
  for (const file of [ASTRO_CONTRACTS, CONTENT_EXTRACTION]) {
    test(`${file} scopes blankShownCovered to scalar props and judges collections by thin_form`, () => {
      const text = read(file);
      expect(text).toMatch(/blankShownCovered[\s\S]{0,300}scalar|scalar[\s\S]{0,300}blankShownCovered/i);
      expect(text).toMatch(/collection prop[\s\S]{0,400}thin_form|thin_form[\s\S]{0,400}collection prop/i);
    });
  }
});

describe('criterion 4: no live caller invokes blankShownCovered without the collection exclusion', () => {
  const CALLERS = [
    '.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts',
    '.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js',
    '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js',
  ];
  for (const file of CALLERS) {
    test(`${file} passes collectionProps to blankShownCovered`, () => {
      const text = read(file);
      const calls = text.match(/blankShownCovered\([\s\S]{0,300}?\}\)/g) ?? [];
      expect(calls.length, `${file} must call blankShownCovered`).toBeGreaterThan(0);
      for (const call of calls) {
        expect(call).toContain('collectionProps');
      }
    });
  }
});

describe('the kit thin-note pattern', () => {
  test('pattern-thin-note.md exists and carries the port key rules', () => {
    expect(existsSync(join(ROOT, THIN_PATTERN))).toBe(true);
    const text = read(THIN_PATTERN);
    expect(text).toContain('data-state');
    expect(text).toContain('data-thin-form');
    expect(text).toContain('paragraphGroups');
    expect(text).toContain('comp-section-note');
  });

  test('component-build guidance points at the pattern', () => {
    const text = read(COMPONENT_BUILD);
    expect(text).toContain('pattern-thin-note.md');
    expect(text).toMatch(/thin_form/);
  });
});
