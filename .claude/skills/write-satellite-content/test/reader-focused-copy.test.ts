import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

// reader-focused-copy (issue #464): one reader-focus rule lives in the
// quickref "Writing brief" — body copy talks to the reader about the topic,
// never narrates drafting inputs, missing sources or drafting constraints,
// and an unbacked point is left out rather than explained. The content-review
// lane and repair-paragraphs reach it by reference, the verify judge step
// restates it verbatim, and the cross-site rule file plus verify.md name
// repeated heading/framing shapes and drafting-narration headings as
// cross_site_copy_review findings. No surface keeps the retired gap
// instruction. thank_you drops the nothing-sent-or-stored mandate while its
// Validation keeps the delivery-claim ban.

const SKILLS = resolve(import.meta.dir, '..', '..');
const WSC = resolve(SKILLS, 'write-satellite-content');
const QUICKREF = resolve(WSC, 'kit/quickref.md');
const RULE_FILE = resolve(WSC, 'subroutines/shared/cross-site-copy-rule.md');
const VERIFY = resolve(WSC, 'subroutines/phases/verify.md');
const REPAIR = resolve(WSC, 'subroutines/targeted/repair-paragraphs.md');
const ABOUT = resolve(WSC, 'subroutines/targeted/page-kind-about.md');
const THANK_YOU = resolve(WSC, 'subroutines/targeted/page-kind-thank_you.md');
const LANE = resolve(SKILLS, 'write-review-copy/subroutines/lanes/satellite.md');

const read = (file: string): string => readFileSync(file, 'utf8');

function writingBrief(): string {
  const kit = read(QUICKREF);
  const start = kit.indexOf('## Writing brief');
  expect(start, 'quickref.md must keep a Writing brief section').toBeGreaterThanOrEqual(0);
  const rest = kit.slice(start);
  const end = rest.indexOf('\n## ', 1);
  return end === -1 ? rest : rest.slice(0, end);
}

// The canonical reader-focus bullets derive from the Writing brief itself:
// the two bullets the leaf adds, each matched by its own fixed term, so any
// rule edit fails every consumer surface that must carry them verbatim.
const READER_FOCUS_TERMS = ['the reader about the topic', 'left out rather than explained'];
const readerFocusBullets = (brief: string): string[] =>
  READER_FOCUS_TERMS.map((term) => {
    const line = brief.split('\n').find((l) => l.startsWith('- ') && l.includes(term));
    expect(line, 'Writing brief must carry a bullet naming ' + term).toBeDefined();
    return line!;
  });

function ruleLines(source: string): string[] {
  const lines = source.split('\n');
  return lines.slice(
    lines.findIndex((line) => line.startsWith('## Rule')),
    lines.findIndex((line) => line.startsWith('## Exempt'))
  ).filter((line) => line.startsWith('- '));
}

function exemptLines(source: string): string[] {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.startsWith('## Exempt'));
  const end = lines.findIndex((line, i) => i > start && line.startsWith('## '));
  return lines.slice(start, end === -1 ? lines.length : end).filter((line) => line.startsWith('- '));
}

// Instruction surfaces a satellite writer, reviewer, repair worker or verify
// judge reads. Literal terms are assembled so this file never self-matches
// the retired gap instruction.
const GAP_TERMS: RegExp[] = [
  new RegExp('as what the ' + 'author did'),
  new RegExp('something the ' + 'reader should ' + 'check or ' + 'ask')
];

function scannedProse(): { rel: string; text: string }[] {
  const files: string[] = [
    'write-satellite-content/SKILL.md',
    'write-satellite-content/kit/quickref.md',
    'write-review-copy/SKILL.md',
    'write-review-copy/kit/quickref.md',
    ...readdirSync(resolve(WSC, 'subroutines/phases')).map((name) => `write-satellite-content/subroutines/phases/${name}`),
    ...readdirSync(resolve(WSC, 'subroutines/shared')).map((name) => `write-satellite-content/subroutines/shared/${name}`),
    ...readdirSync(resolve(WSC, 'subroutines/targeted')).map((name) => `write-satellite-content/subroutines/targeted/${name}`),
    ...readdirSync(resolve(WSC, 'subroutines/units')).map((name) => `write-satellite-content/subroutines/units/${name}`),
    ...readdirSync(resolve(SKILLS, 'write-review-copy/subroutines/lanes')).map((name) => `write-review-copy/subroutines/lanes/${name}`)
  ].filter((name) => name.endsWith('.md'));
  return files.map((rel) => ({ rel, text: read(resolve(SKILLS, rel)) }));
}

describe('reader-focus rule agreement', () => {
  test('the Writing brief states the reader-focus rule and drops the gap instruction', () => {
    const bullets = readerFocusBullets(writingBrief());
    expect(bullets.length, 'two canonical reader-focus bullets in the Writing brief').toBe(2);
    for (const term of [/the reader about the topic/, /drafting inputs, missing sources or drafting constraints/, /left out rather than explained/, /source attribution/i, /ranking or review method/, /about page's research coverage/]) {
      expect(bullets.join('\n'), 'canonical bullet set covers ' + term.source).toMatch(term);
    }
    const brief = writingBrief();
    for (const term of GAP_TERMS) {
      expect(term.test(brief), 'quickref still carries the retired gap instruction ' + term.source).toBe(false);
    }
  });

  test('no instruction surface restates the retired gap instruction', () => {
    for (const { rel, text } of scannedProse()) {
      for (const term of GAP_TERMS) {
        expect(term.test(text), rel + ' keeps the retired gap instruction ' + term.source).toBe(false);
      }
    }
  });

  test('the verify judge step states the reader-focus rule verbatim', () => {
    const bullets = readerFocusBullets(writingBrief());
    expect(bullets.length, 'canonical reader-focus bullets present').toBe(2);
    const phase = read(VERIFY);
    for (const line of bullets) {
      expect(phase, 'verify.md missing canonical bullet ' + JSON.stringify(line)).toContain(line);
    }
    // form-topic-silence criterion 4: the drafting-constraints phrase stays
    // intact and the contact form's behavior is named as such a constraint.
    expect(phase).toContain('drafting inputs, missing sources or drafting constraints');
    expect(phase).toMatch(/contact form does or does not do/);
    expect(phase).toMatch(/contact form[^\n]*drafting constraint|drafting constraint[^\n]*contact form/);
  });

  test('the paragraphs repair subroutine reaches the rule by reference', () => {
    const repair = read(REPAIR);
    expect(repair, 'repair-paragraphs names the Writing brief').toContain('kit/quickref.md');
    expect(repair, 'repair-paragraphs names the reader-focus rule').toContain('reader-focus');
  });

  test('the content-review satellite lane reads the Writing brief by reference', () => {
    const lane = read(LANE);
    expect(lane).toContain('kit/quickref.md');
    expect(lane).toContain('## Writing brief');
    for (const term of GAP_TERMS) {
      expect(term.test(lane), 'lane restates the gap instruction').toBe(false);
    }
  });
});

describe('heading and framing findings agreement', () => {
  test('the cross-site rule file names the heading findings once, for verify.md to point at', () => {
    // satellite-writer-contract: the shared file is the single statement —
    // verify.md reads it by reference and no longer copies its bullets.
    const bullets = ruleLines(read(RULE_FILE)).filter((line) => /heading/i.test(line));
    expect(bullets.length, 'heading finding bullets in the shared rule file').toBeGreaterThanOrEqual(2);
    const phase = read(VERIFY);
    for (const line of bullets) {
      expect(phase, 'verify.md restates heading finding line ' + JSON.stringify(line)).not.toContain(line);
    }
    for (const term of [/drafting inputs, missing sources or drafting constraints/, /repeated across sites/, /cross_site_copy_review/]) {
      expect(bullets.join('\n'), 'heading findings cover ' + term.source).toMatch(term);
    }
    expect(phase, 'verify.md routes judgment findings to cross_site_copy_review').toContain('cross_site_copy_review');
    const rules = read(RULE_FILE);
    expect(rules, 'rule file names the finding kind').toContain('cross_site_copy_review');
  });

  test('a unique reader-useful heading about method or sources is exempt', () => {
    const rules = read(RULE_FILE);
    for (const term of [/unique, reader-useful heading/, /ranking or review method|method or sources/]) {
      expect(rules, 'rule file misses the heading allowance ' + term.source).toMatch(term);
    }
    const phase = read(VERIFY);
    for (const line of exemptLines(rules)) {
      expect(phase, 'verify.md restates exemption line ' + JSON.stringify(line)).not.toContain(line);
    }
    expect(phase, 'verify.md does not point at the shared rule file').toContain('cross-site-copy-rule.md');
  });

  test('the mechanical floor heading exemption stays unchanged', () => {
    const bullets = exemptLines(read(RULE_FILE));
    expect(bullets.join('\n')).toContain('A markdown heading or section-root display title (conventional interface labels).');
  });
});

describe('page-kind instruction changes', () => {
  test('thank_you drops the sent-or-stored mandate and keeps the delivery-claim ban', () => {
    const file = read(THANK_YOU);
    expect(file, 'sent-or-stored mandate gone').not.toContain('sent or ' + 'stored');
    // form-topic-silence criterion 2: the validation line forbids the
    // delivery claim and the non-delivery claim together.
    expect(file, 'delivery-claim ban stays').toContain('does not say a message was delivered, received or read, and does not say it was not');
    expect(file, 'confirmation duty stays').toContain('Acknowledge the page as the end of the contact path');
    expect(file, 'onward-reading duty stays').toContain('Point the reader back');
  });

  test('the about page keeps research_method in its identity grounding', () => {
    const file = read(ABOUT);
    // writer-move-duties: the ordered research-move duty is gone; the
    // research_method identity field stays bound and the section plan now
    // comes from direction.section_intents.
    expect(file).toContain('research_method');
    expect(file, 'research_method stays inside the identity-statement bound').toMatch(/`?editorial_identity`? field[^\n]*research_method/);
    expect(file).toContain('The section plan comes from `direction.section_intents`');
  });
});
