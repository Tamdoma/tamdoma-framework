import { describe, expect, test } from 'bun:test';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { buildContext } from '../../_shared/scripts/context-build';
import { TEST_SPEC_ROOT_ENV } from '../../_shared/libraries/repo-paths';
import { FINDING_RECORDS, type EmittedItem } from '../scripts/finding-records';

const SKILL = resolve(import.meta.dir, '..');
const RULE = resolve(SKILL, 'subroutines/shared/cross-site-copy-rule.md');
const QUICKREF = resolve(SKILL, 'kit/quickref.md');
const VERIFY_PHASE = resolve(SKILL, 'subroutines/phases/verify.md');
const REPAIR_PARAGRAPHS = resolve(SKILL, 'subroutines/targeted/repair-paragraphs.md');

// The canonical rule statement is the first bullet of the rule file's Rules
// section; the exemption definition is the bullet list under "Exempt
// matches". Both derive from the file itself so a rule edit on either
// surface fails here.
const ruleSource = existsSync(RULE) ? readFileSync(RULE, 'utf8') : '';
const ruleLines = ruleSource.split('\n');

const rulesSection = ruleLines.slice(
  ruleLines.findIndex((line) => line.startsWith('## Rule')),
  ruleLines.findIndex((line) => line.startsWith('## Exempt'))
).filter((line) => line.startsWith('- '));

const exemptSection = ruleLines.slice(
  ruleLines.findIndex((line) => line.startsWith('## Exempt')),
  ruleLines.findIndex((line, i) => i > ruleLines.findIndex((l) => l.startsWith('## Exempt')) && line.startsWith('## '))
).filter((line) => line.startsWith('- '));

// The `## Rule` section ends with cross_site_copy_review finding bullets for
// the judge and the paragraphs repair worker (reader-focused-copy plan D4):
// they name what the verify step reports, never what the writer writes, so
// the writer guidance below does not carry them while verify.md still does.
const WRITER_RULE_BULLETS = rulesSection.filter((line) => !line.includes('cross_site_copy_review'));

describe('cross-site copy rule agreement', () => {
  test('the injected article writer reads the shared rule and every exemption', () => {
    const specRoot = mkdtempSync(join(tmpdir(), 'copy-rule-context-'));
    const previousSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
    process.env[TEST_SPEC_ROOT_ENV] = specRoot;
    try {
      writeFileSync(join(specRoot, 'handoff.json'), JSON.stringify({
        skill: 'write-satellite-batch',
        work: { items: [{ unit_id: 'site-1/page-01', unit_type: 'article', spec_path: 'fixture-brief.json' }] }
      }));
      const result = buildContext({ skillName: 'write-satellite-batch', handoffPath: '/.spec/handoff.json' });
      if (result.status === 'fail') throw new Error(result.reason);
      expect(result.text).toContain('## Subroutine: targeted/page-kind-article');
      for (const line of [...rulesSection, ...exemptSection]) {
        expect(result.text.includes(line), line).toBe(true);
      }
    } finally {
      if (previousSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
      else process.env[TEST_SPEC_ROOT_ENV] = previousSpecRoot;
      rmSync(specRoot, { recursive: true, force: true });
    }
  });

  test('the shared rule file exists with a rule statement and an exemption list', () => {
    expect(existsSync(RULE), 'missing ' + RULE).toBe(true);
    expect(rulesSection.length, 'rule bullets found').toBeGreaterThan(0);
    expect(exemptSection.length, 'exemption bullets found').toBeGreaterThan(0);
  });

  // satellite-writer-contract: writers and repair units see one plain
  // statement — the shared file's Rule section is a single bullet, the
  // quickref points at the file and never copies it, and the per-pattern
  // explanations are the verifier's, not the writer's.
  test('the writer guidance keeps one rule bullet and points at it', () => {
    expect(WRITER_RULE_BULLETS, 'writer-facing rule bullets found in ' + RULE).toHaveLength(1);
    const quickref = readFileSync(QUICKREF, 'utf8');
    expect(quickref, 'quickref does not point at the shared rule file').toContain('cross-site-copy-rule.md');
    for (const line of WRITER_RULE_BULLETS) {
      expect(quickref, 'quickref restates rule line ' + JSON.stringify(line)).not.toContain(line);
    }
  });

  test('the verify phase instructions point at the rule without restating it', () => {
    expect(rulesSection.length + exemptSection.length, 'rule bullets found in ' + RULE).toBeGreaterThan(0);
    const phase = readFileSync(VERIFY_PHASE, 'utf8');
    for (const line of [...rulesSection, ...exemptSection]) {
      expect(phase, 'verify.md restates the shared line ' + JSON.stringify(line)).not.toContain(line);
    }
    expect(phase).toContain('cross-site-copy-rule.md');
    // copy-repair-limit criterion 4: the per-page lifetime cap is gone; the
    // phase names the shared HALT Protocol round bound instead.
    expect(phase).not.toContain('VERIFY_COPY_REPAIR_LIMIT');
    expect(phase).toContain('HALT Protocol');
  });

  test('the paragraphs repair subroutine resolves both copy codes and points to the rule', () => {
    const repair = readFileSync(REPAIR_PARAGRAPHS, 'utf8');
    expect(repair).toContain('cross_site_sentence_repeat');
    expect(repair).toContain('cross_site_copy_review');
    expect(repair).toContain('cross-site-copy-rule.md');
  });

  // archetype-copy-rules criterion 4: the deterministic heading floor's new
  // code is named where the floor's output is described and where repairs
  // resolve items. ranked-list-window: the ranked list no longer carries a
  // prescribed heading ending, so no "ranked list" clause survives here.
  test('the floor description and the paragraphs repair resolve cross_site_heading_repeat', () => {
    const phase = readFileSync(VERIFY_PHASE, 'utf8');
    expect(phase).toContain('cross_site_sentence_repeat');
    expect(phase).toContain('cross_site_heading_repeat');
    const repair = readFileSync(REPAIR_PARAGRAPHS, 'utf8');
    expect(repair).toContain('cross_site_heading_repeat');
    expect(repair).not.toContain('ranked list');
  });
});

// archetype-copy-rules criterion 5: the three review page-kind subroutines
// and the writer context a top-N unit carries stop offering the page-level
// Source: line in either shape; the inline profile-link and plain-host forms
// are the only citation forms named.
describe('review page-kind citation agreement', () => {
  const PAGE_KINDS = ['page-kind-provider_review.md', 'page-kind-comparison.md', 'page-kind-topn_list.md'];
  // The page-level line in both shapes the writer could copy: a linked
  // profile name or a bare host followed by a comma and an ISO date.
  const PAGE_LEVEL_LINE = /Source:\s*(\[[^\]]+\]\([^)]*\)|[^,\s][^,]*)\s*,\s*\d{4}-\d{2}-\d{2}/;

  test('no review page kind offers the page-level Source: line', () => {
    for (const name of PAGE_KINDS) {
      const text = readFileSync(resolve(SKILL, 'subroutines/targeted', name), 'utf8');
      expect(PAGE_LEVEL_LINE.test(text), name + ' still offers a page-level Source: line').toBe(false);
      // satellite-writer-contract: the citation forms live only in
      // shared/citation-rule.md — the page-kind file points there and
      // carries no restated credit form of its own.
      expect(text, name + ' does not point at the shared citation rule').toContain('citation-rule.md');
      expect(text, name + ' restates the inline credit form').not.toContain('link the supporting words in that sentence to the profile URL');
      expect(text, name + ' restates the plain-host form').not.toContain('name that host in plain text');
    }
  });

  test('the top-N writer context carries no page-level Source: line or profile source lines rule', () => {
    const specRoot = mkdtempSync(join(tmpdir(), 'topn-context-'));
    const previousSpecRoot = process.env[TEST_SPEC_ROOT_ENV];
    process.env[TEST_SPEC_ROOT_ENV] = specRoot;
    try {
      writeFileSync(join(specRoot, 'handoff.json'), JSON.stringify({
        skill: 'write-satellite-batch',
        work: { items: [{ unit_id: 'site-1/best-tucson-hvac', unit_type: 'topn_list', spec_path: 'fixture-brief.json' }] }
      }));
      const result = buildContext({ skillName: 'write-satellite-batch', handoffPath: '/.spec/handoff.json' });
      if (result.status === 'fail') throw new Error(result.reason);
      expect(result.text).toContain('## Subroutine: targeted/page-kind-topn_list');
      expect(PAGE_LEVEL_LINE.test(result.text), 'top-N writer context still offers a page-level Source: line').toBe(false);
      expect(result.text, 'top-N writer context still names profile source lines').not.toContain('profile source lines');
    } finally {
      if (previousSpecRoot === undefined) delete process.env[TEST_SPEC_ROOT_ENV];
      else process.env[TEST_SPEC_ROOT_ENV] = previousSpecRoot;
      rmSync(specRoot, { recursive: true, force: true });
    }
  });
});

// ranked-list-window criterion 4: the writer, repair and link-check
// instructions state the rule the checks enforce — a contiguous window of
// ranking.order at any start, numbered with true ranks, its introduction
// stating the displayed range in words — with no "from rank 1" or "ends in
// ranked list" requirement left.
describe('ranked-list window rule agreement', () => {
  const WSC_TARGETED = resolve(SKILL, 'subroutines/targeted');
  const LINK_CHECK = resolve(SKILL, '..', 'test-audit-satellite-network', 'subroutines/validation/check-link-payload.md');
  // The retired contract in any spelling it took in these files.
  const RETIRED = /from rank 1|ranked[- ]list[`'"*_)\s]*(ending|section)|ends? in (the words )?[`'"]ranked list/i;

  test('the top-N writer states the windowed rule and no heading formula', () => {
    const text = readFileSync(resolve(WSC_TARGETED, 'page-kind-topn_list.md'), 'utf8');
    expect(RETIRED.test(text), 'topn_list still carries the retired contract').toBe(false);
    expect(text).toContain('contiguous run of `ranking.order`');
    expect(text).toContain('starting at any rank');
    expect(text).toContain('start');
  });

  test('the comparison writer tables the same windowed run', () => {
    const text = readFileSync(resolve(WSC_TARGETED, 'page-kind-comparison.md'), 'utf8');
    expect(RETIRED.test(text), 'comparison still carries the retired contract').toBe(false);
    expect(text).toContain('contiguous run of `ranking.order`');
  });

  // finding-remedy-records: per-code resolutions live in the finding
  // records; the pin binds where the remedies now live.
  test('the finding records carry every ranked-list remedy under the windowed rule', () => {
    const codes: EmittedItem['code'][] = [
      'ranked_list_excludes_client',
      'ranked_list_section_missing',
      'ranked_list_numbering',
      'ranked_list_item_wrong_provider',
      'ranked_list_extra_item',
      'ranked_list_client_link_wrong_item',
    ];
    for (const code of codes) {
      const remedy: string = FINDING_RECORDS[code as keyof typeof FINDING_RECORDS].remedy;
      expect(remedy, code + ' remedy must not carry the retired contract').not.toContain('stops_before_client');
      expect(RETIRED.test(remedy), code + ' remedy still carries the retired contract').toBe(false);
    }
    expect('ranked_list_stops_before_client' in FINDING_RECORDS).toBe(false);
  });

  test('the link-check subroutine states the provider-list rule', () => {
    const text = readFileSync(LINK_CHECK, 'utf8');
    expect(RETIRED.test(text), 'check-link-payload still carries the retired contract').toBe(false);
    expect(text).toContain('providers');
    expect(text).toContain('start');
  });
});

// ranked-window-assignment: the instruction surfaces carry the brief-window
// contract — writers print the brief's ranked_window, repairs reprint it,
// and the excluded-window prose-link location is stated where agents look.
describe('ranked window instruction agreement', () => {
  const WSC_TARGETED = resolve(SKILL, 'subroutines/targeted');
  const LINK_CHECK = resolve(SKILL, '..', 'test-audit-satellite-network', 'subroutines/validation/check-link-payload.md');

  test('the top-N writer prints the brief window and places the client link by coverage', () => {
    const text = readFileSync(resolve(WSC_TARGETED, 'page-kind-topn_list.md'), 'utf8');
    expect(text).toContain('ranked_window');
    expect(text).toContain('excludes the client');
    expect(text).toContain('methodology');
  });

  test('the finding records name the window-mismatch remedy and the prose location', () => {
    expect(FINDING_RECORDS.ranked_list_window_mismatch.remedy).toContain('ranked_window');
    expect(FINDING_RECORDS.ranked_list_client_link_wrong_item.remedy).toContain('methodology');
  });

  test('the link-check subroutine states the excluded-window prose acceptance', () => {
    const text = readFileSync(LINK_CHECK, 'utf8');
    expect(text).toContain('excludes');
    expect(text).toContain('footer');
  });
});
