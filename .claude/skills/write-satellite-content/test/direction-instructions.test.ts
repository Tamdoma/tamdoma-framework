// editorial-direction criteria 4, 5 and 6 plus writer-part-lists criteria
// 1-5: the page-kind subroutines prescribe no part lists or link hosts while
// keeping required coverage tokens and per-kind duties; home and about forbid
// the site describing itself; the part-label mirror names appear nowhere in
// code or instruction; the review lane, quickref, batch step and prep rule
// carry the new wording.

import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { CANONICAL_PAGE_KINDS } from '../scripts/content-weaver-contract';
import { DIRECTION_SCHEMA } from '../scripts/editorial-direction';

const SKILLS = path.resolve(__dirname, '../../..') + '/skills';
const REPO = path.resolve(__dirname, '../../../..');
const TARGETED = 'write-satellite-content/subroutines/targeted';
const read = (rel: string): string => fs.readFileSync(path.join(SKILLS, rel), 'utf8');
const readRepo = (rel: string): string => fs.readFileSync(path.join(REPO, rel), 'utf8');

const KIND_FILES: { kind: string; file: string }[] = CANONICAL_PAGE_KINDS.map((kind) => ({
  kind,
  file: TARGETED + '/page-kind-' + kind + '.md'
}));

// Wording that prescribes order or fixed presentation, banned by criterion 4.
const ORDER_PRESCRIPTIONS: RegExp[] = [
  /use this part order/i,
  /output structure:/i,
  /exist(s)? in order/i,
  /present in order/i,
  /in sitemap order/i,
  /sitemap presentation order/i
];

// writer-part-lists criterion 1: the named-part mandate is gone. Any of these
// strings on a template is the mandate returning.
const MANDATE_PATTERNS: RegExp[] = [
  /required_sections/,
  /optional_sections/,
  /body_link_host/,
  /Cover these parts/
];

// Coverage tokens every file must still state. Sentinels, dilutor counts and
// direction splicing are binding duties, not part names. brief-direction-kinds:
// the direction-spliced kinds never splice; the direction. token is checked
// per file below.
const REQUIRED_TOKENS = ['dilutor_link_count', '[[BODY_LINK_HOST]]', 'disclaimer-instruction.md'];
// brief-direction-kinds: the two kinds whose briefs carry no direction key
// drop the direction.section_intents splice. The literals here pin the
// criterion-4 names; the agreement describe below derives the full set from
// editorial-direction.ts.
const DIRECTIONLESS_PAGE_KINDS = new Set(['contact', 'thank_you']);

// Per-kind duties restated without part names (criterion 1). Each pattern must
// match somewhere in the kind's file after the part lists are gone.
const NEVER_HOST_KINDS = new Set(['contact', 'thank_you', 'topic_cluster', 'geo_cluster']);
const KIND_DUTIES: Record<string, RegExp[]> = {
  // satellite-writer-contract: the claim-binding duty moved to
  // shared/citation-rule.md — the page-kind duty is pointing at it.
  topn_list: [/ranked list/i, /citation-rule\.md/],
  comparison: [/comparison table/i, /citation-rule\.md/],
  provider_review: [/provider_record|provider name/i, /citation-rule\.md/],
  topic_hub: [/children\[\]/],
  topic_cluster: [/children\[\]/],
  // form-topic-silence criterion 5: the contact duty is the silence rule,
  // not the retired delivery fact.
  contact: [/say nothing about whether a message is sent, delivered, stored, read or answered/],
  thank_you: [/noindex/],
};

describe('page-kind files keep coverage, drop order prescription', () => {
  for (const { kind, file } of KIND_FILES) {
    test(path.basename(file) + ' names its duties and coverage, never a part list or its order', () => {
      const text = read(file);
      for (const token of REQUIRED_TOKENS) {
        expect(text.includes(token), file + ' missing coverage token ' + token).toBe(true);
      }
      if (!DIRECTIONLESS_PAGE_KINDS.has(kind)) {
        expect(text.includes('direction.'), file + ' missing coverage token direction.').toBe(true);
      }
      for (const rule of ORDER_PRESCRIPTIONS) {
        expect(rule.test(text), file + ' still prescribes order: ' + rule.source).toBe(false);
      }
      for (const pattern of MANDATE_PATTERNS) {
        expect(pattern.test(text), file + ' still names the part mandate: ' + pattern.source).toBe(false);
      }
      expect(text, file + ' must still bound the sentinel count').toMatch(/sentinel count is (0 or 1|exactly 0)/i);
      for (const pattern of KIND_DUTIES[kind] ?? []) {
        expect(text, file + ' must still state duty ' + pattern.source).toMatch(pattern);
      }
      if (NEVER_HOST_KINDS.has(kind)) {
        expect(text, file + ' must still say it never hosts a body link').toMatch(/never host|hosts no body|no body (client )?link/i);
      }
    });
  }

  test('topic_hub keeps child coverage and drops the mandated glossary and sitemap order', () => {
    const hub = read(TARGETED + '/page-kind-topic_hub.md');
    const cluster = read(TARGETED + '/page-kind-topic_cluster.md');
    for (const [name, text] of [['topic_hub', hub], ['topic_cluster', cluster]] as const) {
      expect(text, name + ' must still bind children to the brief').toMatch(/the brief'?s? `?children\[\]`?/);
      expect(text, name + ' must not order children by the sitemap').not.toMatch(/sitemap order|in sitemap order/i);
    }
    expect(hub).not.toMatch(/mandatory glossary|must (include|carry) (a |the )?glossary|always (include|carry) (a |the )?glossary/i);
  });

  test('home and about forbid the page opening with the site describing itself', () => {
    for (const file of ['page-kind-home.md', 'page-kind-about.md']) {
      const text = read(TARGETED + '/' + file);
      expect(text, file + ' must still name site_reason').toContain('site_reason');
      expect(text, file + ' must forbid the self-descriptive opening').toMatch(/never open|never (start|begin) (with|by) (the site|this site|describing)/i);
    }
  });

  // writer-move-duties criterion 1: the templates prescribe no ordered move
  // sequence; the section plan comes from direction.section_intents.
  const SECTION_PLAN_LINE = 'The section plan comes from `direction.section_intents`';

  test('home names no opening move, service summary, local proof, next step or closing line', () => {
    const home = read(TARGETED + '/page-kind-home.md');
    expect(home, 'home must attribute the section plan to direction.section_intents').toContain(SECTION_PLAN_LINE);
    for (const rule of [
      /what the reader came for/i,
      /core service set/i,
      /local proof/i,
      /next step/i,
      /closing line/i
    ]) {
      expect(home, 'home still prescribes move: ' + rule.source).not.toMatch(rule);
    }
  });

  test('about names no opening move and no ordered scope, method, values, geography or next-step sequence', () => {
    const about = read(TARGETED + '/page-kind-about.md');
    expect(about, 'about must attribute the section plan to direction.section_intents').toContain(SECTION_PLAN_LINE);
    for (const rule of [
      /what the reader came for/i,
      /scope of coverage/i,
      /how the site researches/i,
      /value statements/i,
      /geography\/community/i,
      /calm next step/i
    ]) {
      expect(about, 'about still prescribes move: ' + rule.source).not.toMatch(rule);
    }
  });

  // writer-move-duties criterion 2: the fidelity duties survive the removal.
  test('home keeps fidelity duties without fixing position', () => {
    const home = read(TARGETED + '/page-kind-home.md');
    for (const token of ['site_reason', 'supplied_facts', 'proper_noun_allowlist']) {
      expect(home, 'home lost fidelity field ' + token).toContain(token);
    }
    expect(home, 'home lost the identity-statement bound').toMatch(/identity statements state only their `?editorial_identity`? field/i);
    expect(home, 'home lost the local-claims bound').toMatch(/local claims/i);
    expect(home, 'home lost the final-paragraph client-link ban').toMatch(/`?\[\[BODY_LINK_HOST\]\]`?[\s\S]{0,80}final paragraph/i);
  });

  test('home keeps the who-writes duty under no heading and no fixed position', () => {
    const home = read(TARGETED + '/page-kind-home.md');
    expect(home, 'home lost the who-writes duty').toContain('who writes the site');
    expect(home, 'home fixed the who-writes paragraph\'s heading or position').toMatch(/who writes the site[\s\S]{0,160}(no heading|under no heading)/i);
  });

  test('about keeps identity grounding, supplied-facts bound and link rules', () => {
    const about = read(TARGETED + '/page-kind-about.md');
    for (const token of ['site_reason', 'topic_focus', 'research_method', 'voice', 'supplied_facts', 'proper_noun_allowlist', 'dilutor_link_count']) {
      expect(about, 'about lost fidelity field ' + token).toContain(token);
    }
    expect(about, 'about lost the supplied-facts absence rule').toMatch(/when absent/i);
    expect(about, 'about lost the footer dilutor rule').toMatch(/outside the footer/i);
  });
});

describe('the part-label mirror names no code or instruction', () => {
  // writer-part-lists criterion 2: with page-kind-parts.ts deleted and the
  // refusal removed, the identifiers and the finding name must vanish from
  // product code and instructions. Tests are excluded (they may document the
  // removal); recorded transcript/session bytes are excluded; the fixture
  // consumers READMEs and meta.json descriptions are not.
  const NAMED = /PART_LABELS|part_label_heading/;
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file);
    return /\.(ts|md|json)$/.test(entry.name) ? [file] : [];
  });
  const files: string[] = [
    ...walk(path.join(SKILLS, 'write-satellite-content')),
    ...walk(path.join(SKILLS, 'write-review-copy')),
    ...walk(path.join(SKILLS, 'write-satellite-batch')),
  ].filter((file) => !file.endsWith('.test.ts'));
  const extras = [
    '.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json',
    '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md',
    '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json',
    '.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md',
    '.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json',
    '.claude/hooks/tests/client-voice-spine.test.ts',
  ].map((rel) => path.join(REPO, rel));

  test('no product file, instruction or fixture doc names the part-label mirror', () => {
    for (const file of [...files, ...extras]) {
      const text = fs.readFileSync(file, 'utf8');
      expect(NAMED.test(text), path.relative(REPO, file) + ' still names the part-label mirror').toBe(false);
    }
  });
});

describe('the review lane, writing brief, batch step and prep carry the new rules', () => {
  test('the satellite lane drops the missing-part restore sentence', () => {
    const lane = read('write-review-copy/subroutines/lanes/satellite.md');
    expect(lane, 'lane must not name the part mandate').not.toMatch(/required_sections/);
    expect(lane, 'lane must point at direction.section_intents').toContain('direction.section_intents');
  });

  test('the satellite lane names content-review as the re-entry for raw-criterion networks', () => {
    const lane = read('write-review-copy/subroutines/lanes/satellite.md');
    expect(lane, 'lane must name the content-review re-entry').toContain('content-review');
  });

  test('the writing brief states the client-link placement rule once', () => {
    const quickref = read('write-satellite-content/kit/quickref.md');
    const brief = quickref.slice(quickref.indexOf('## Writing brief'));
    expect(brief, 'writing brief must bound the client link placement').toMatch(/describes itself/i);
    expect(brief, 'writing brief must bound the sole-provider framing').toMatch(/one provider/i);
  });

  test('the batch page-unit step places the sentinel by the writing brief rule', () => {
    const skill = read('write-satellite-batch/SKILL.md');
    expect(skill, 'batch step must not name a template host spot').not.toMatch(/host spot/);
    expect(skill, 'batch step must not point at the dead per-site file').not.toMatch(/per-site\.md/);
    expect(skill, 'batch step must place the sentinel by the client-link rule').toMatch(/client-link rule/i);
    expect(skill, 'batch step keeps the never-host refusal').toMatch(/never host(s)? a body link/i);
  });

  test('prep states required_facts are facts, never stock wording', () => {
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    expect(prep, 'prep must forbid stock wording').toMatch(/never stock wording/i);
    expect(prep, 'prep must forbid every-page disclosure repetition').toMatch(/never an instruction to repeat/i);
  });

  // writer-move-duties criterion 3: prep teaches intents as the site's own
  // moves and reader_purpose in the site's own words.
  test('prep states section_intents are the site\'s own moves, never restated duties', () => {
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    expect(prep, 'prep must bind intents to the site\'s own moves').toMatch(/section_intents[\s\S]{0,200}own editorial moves/i);
    expect(prep, 'prep must forbid restating page-kind duties as intents').toMatch(/never a restatement/i);
  });

  test('prep states reader_purpose is the site\'s own words, never a shared pattern', () => {
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    expect(prep, 'prep must bind reader_purpose to the site\'s own words').toMatch(/reader_purpose[\s\S]{0,200}own words/i);
    expect(prep, 'prep must forbid a shared sentence pattern for reader_purpose').toMatch(/never a sentence pattern/i);
  });
});

describe('the instructions and the gate read the one direction schema module', () => {
  test('prep.md writes the file the schema accepts', () => {
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    expect(prep).toContain('editorial-direction.json');
    expect(prep).toContain('check-editorial-direction.ts');
    expect(prep).toMatch(/read-only/i);
    const directionKeys = Object.keys(DIRECTION_SCHEMA.properties ?? {});
    for (const key of ['reader_purpose', 'required_facts', 'section_intents', 'site_id']) {
      expect(directionKeys, 'schema must carry ' + key).toContain(key);
      expect(prep, 'prep.md must name ' + key).toContain(key);
    }
  });

  test('page-kind files splice direction and the brief voice fields', () => {
    const quickref = read('write-satellite-content/kit/quickref.md');
    const brief = quickref.slice(quickref.indexOf('## Writing brief'));
    for (const field of ['direction', 'tone_of_voice', 'temperament', 'writing_instructions', 'voice_seed']) {
      expect(brief, 'quickref Writing brief must name ' + field).toContain(field);
    }
    for (const { kind, file } of KIND_FILES) {
      if (DIRECTIONLESS_PAGE_KINDS.has(kind)) continue;
      const text = read(file);
      expect(text, file + ' must splice direction.section_intents').toContain('direction.');
    }
  });
});

// brief-direction-kinds criterion 4: prep's Editorial direction step names
// exactly the kinds in the exported set as taking no intents, and the two
// page-kind files, quickref, verification-gates.json, the review lane and
// repair-paragraphs agree with that set. The set is read from
// editorial-direction.ts, never a copied list; the export's existence and
// membership are themselves pinned because the brief fixes it.
describe('the direction-skip kind set and its instructions agreement', () => {
  const loadKinds = async (): Promise<ReadonlySet<string>> => {
    const mod = await import('../scripts/editorial-direction') as { NO_DIRECTION_KINDS?: ReadonlySet<string> };
    if (mod.NO_DIRECTION_KINDS === undefined) throw new Error('editorial-direction.ts exports no NO_DIRECTION_KINDS');
    return mod.NO_DIRECTION_KINDS;
  };

  test('the exported set is exactly dilutor_choice, contact and thank_you', async () => {
    const kinds = await loadKinds();
    expect([...kinds].sort()).toEqual(['contact', 'dilutor_choice', 'thank_you']);
  });

  test('prep.md names exactly the set kinds as taking no section_intents', async () => {
    const kinds = await loadKinds();
    const prep = read('write-satellite-content/subroutines/phases/prep.md');
    const start = prep.indexOf('### Editorial direction');
    const end = prep.indexOf('### ', start + 1);
    const step = prep.slice(start, end === -1 ? prep.length : end);
    expect(step.length, 'prep.md carries an Editorial direction step').toBeGreaterThan(0);
    // Exactness is judged inside the sentence that takes the kinds out of
    // section_intents: prep.md one-sentence-per-line, so the scan window is
    // the whole line carrying the no-intents clause. Kind words elsewhere in
    // the step ('service-area', 'who the site serves') stay out of the judgment.
    const anchor = step.search(/\bno intents\b/);
    expect(anchor, 'prep step carries a no-intents clause').toBeGreaterThan(-1);
    const lineStart = step.lastIndexOf('\n', anchor) + 1;
    const lineEnd = step.indexOf('\n', anchor);
    const window = step.slice(lineStart, lineEnd === -1 ? step.length : lineEnd);
    for (const kind of kinds) {
      expect(new RegExp('\\b' + kind + '\\b').test(window), 'prep no-intents clause names ' + kind).toBe(true);
    }
    for (const kind of CANONICAL_PAGE_KINDS) {
      if (kinds.has(kind)) continue;
      expect(new RegExp('\\b' + kind + '\\b').test(window), 'prep no-intents clause must not name non-set kind ' + kind).toBe(false);
    }
  });

  test('the contact and thank_you page-kind files carry no direction splice, section-plan or precedence sentence', async () => {
    const kinds = await loadKinds();
    for (const kind of kinds) {
      if (!(CANONICAL_PAGE_KINDS as readonly string[]).includes(kind)) continue;
      const file = TARGETED + '/page-kind-' + kind + '.md';
      const text = read(file);
      expect(text.includes('direction'), file + ' names no direction splice').toBe(false);
      expect(text, file + ' keeps the forbidden-claim rule').toMatch(/sent, delivered, stored, read or answered/);
    }
  });

  test('quickref, verification-gates.json, the review lane and repair-paragraphs each name the set', async () => {
    const kinds = await loadKinds();
    const quickref = read('write-satellite-content/kit/quickref.md');
    const writingBrief = quickref.slice(quickref.indexOf('## Writing brief'));
    const lane = read('write-review-copy/subroutines/lanes/satellite.md');
    const repair = read('write-satellite-content/subroutines/targeted/repair-paragraphs.md');
    const gatesDoc = JSON.parse(read('write-satellite-content/verification-gates.json')) as { gates: { id: string; description?: string }[] };
    const gate = gatesDoc.gates.find((entry) => entry.id === 'editorial-direction-complete');
    if (gate === undefined) throw new Error('editorial-direction-complete gate missing from verification-gates.json');
    for (const [surface, text] of [
      ['kit/quickref.md Writing brief', writingBrief],
      ['verification-gates.json editorial-direction-complete', gate.description ?? ''],
      ['write-review-copy lanes/satellite.md', lane],
      ['repair-paragraphs.md', repair]
    ] as const) {
      for (const kind of kinds) {
        expect(text.includes(kind), surface + ' names ' + kind).toBe(true);
      }
    }
  });
});
