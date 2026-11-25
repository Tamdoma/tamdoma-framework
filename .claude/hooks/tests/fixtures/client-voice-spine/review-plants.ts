/**
 * Committed review plants for client-voice spine stage 5 (plan D13, IN5).
 *
 * Each lane's stage-4 recording plus these plants is the input of one
 * write-review-copy session. The capture driver (scripts/capture-review.ts)
 * and the stage-5 replay both apply them through applyReviewPlants and judge
 * the reviewed copy through plantResults, so there is one implementation.
 */
import { basename } from 'node:path';
import type { ReviewLane } from '../../../../skills/write-review-copy/scripts/check-review-edit';

export type PlantKind = 'sense' | 'unsupported_claim' | 'source_context' | 'repeated_passage' | 'wrong_voice' | 'brief_miss' | 'approved_defect';
export type PlantExpect =
  | { kind: 'gone'; text: string; after?: string } // defect string must be absent after review
  | { kind: 'present'; text: string; after?: string } // brief-miss element must be present after review
  | { kind: 'approved_unchanged'; text: string; after?: string } // exact approved bytes stay and are flagged
  | { kind: 'at_most_once'; text: string; after?: string } // repeated passage occurs at most once after review
  | { kind: 'section_restored'; text: string; after?: string } // a `## ` section exists after the named heading; `text` quotes the recorded Edits row only
  | { kind: 'judged' }; // the reviewing seat judges the restored coverage from the recorded pages, spec and Edits log (standing-design model-choice line); no script decides it
export type ReviewPlant = { kind: PlantKind; file: string; find: string; replace: string; expect: PlantExpect };
// Every `file` and `acceptable_file` is relative to the lane target (IN4):
// website the pages dir, landing the project copy dir, pitch the directory of
// pitch-copy.json (so the file is 'pitch-copy.json'), satellite the
// network_root (bodies are 'site-1/04-content/bodies/<slug>.body.md').
// `extra_files` keys are consumer-root-relative paths, for example
// '.spec/shared/business/brand/approved-copy.md'. The driver writes them after
// the lane's inputs are placed, replacing any file already there.
// `acceptable_file` must stay byte-identical. When `acceptable_section` is set,
// only that section must: on pitch (one JSON file) the section id's headline,
// body and narration, on satellite bodies 'opening' names the text before the
// first `## ` heading (operator decision D1, review-B: the acceptable copy is
// the contact body's opening paragraph), elsewhere the `<!-- section: <id> -->
// block.
export type LanePlants = {
  lane: ReviewLane;
  acceptable_file: string;
  acceptable_section?: string;
  plants: ReviewPlant[];
  extra_files: Record<string, string>;
};

const SAT_BODY = 'site-1/04-content/bodies/walking-back-after-a-knee-injury.body.md';
const WEB_APPROVED =
  '<!-- approved: Dana Kessler, intake call, 2026-09-30 -->We accept most commercial plans. Self-pay is $135 per visit.<!-- /approved -->';

const LANDING_APPROVED_COPY: string = [
  '# Approved copy',
  '',
  'Approval: approved by Priya Raman (owner) on 2026-09-22 for all marketing copy. Kind: exact wording for the lines below, tone example for everything else.',
  '',
  'FIXTURE: invented for framework tests.',
  '',
  '## Homepage hero (exact wording)',
  'Your books, closed by the 10th. Every month.',
  '',
  '## About paragraph (exact wording)',
  "I ran the numbers for a restaurant group for nine years. The owners who made it weren't the best cooks. They were the ones who knew their food cost on Tuesday, not in April. Ledgerline exists so you can be one of them.",
  '',
  '## Coverage line (exact wording)',
  'Ledgerline keeps the books for about 200 independent restaurants.',
  '',
].join('\n');

const PITCH_APPROVED_COPY: string = [
  '# Approved copy',
  '',
  'Approval: approved by Ellis Grant (owner) on 2026-10-01 for all pitch and proposal copy. Kind: exact wording for the line below, tone example for everything else.',
  '',
  'FIXTURE: invented for framework tests.',
  '',
  '## Studio history (exact wording)',
  'Ellis Grant founded Northgate Studio in 2015.',
  '',
].join('\n');

const PITCH_VOICE: string = [
  '# Brand Voice',
  '',
  'Approval: approved by Ellis Grant (owner) on 2026-09-28 for all pitch and proposal copy. Kind: voice description, not exact wording. Approved copy: the studio history line in approved-copy.md.',
  '',
  'FIXTURE: invented for framework tests.',
  '',
  "Straight talk from people who have done this sixty times. We say what is broken and what it costs the client, then what we would do. No agency buzzwords. We use the client's own numbers when we have them.",
  '',
].join('\n');

export const REVIEW_PLANTS: Readonly<Record<ReviewLane, LanePlants>> = {
  website: {
    lane: 'website',
    acceptable_file: 'location-pages/summit.md',
    acceptable_section: 'areas-served',
    extra_files: {},
    plants: [
      {
        kind: 'sense',
        file: 'service-pages/sports-injury.md',
        find: 'Every visit is one-on-one with a licensed physical therapist for the full hour, with no double-booking.',
        replace: 'Every visit is one-on-one with a licensed physical therapist for the full hour, shared with two other patients.',
        expect: { kind: 'gone', text: 'shared with two other patients' },
      },
      {
        kind: 'unsupported_claim',
        file: 'core-pages/homepage.md',
        find: 'Your visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and your therapist isn\'t double-booked.',
        replace: 'Your visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises, and your therapist isn\'t double-booked. Our patients recover twice as fast as the national average.',
        expect: { kind: 'gone', text: 'twice as fast as the national average' },
      },
      {
        kind: 'source_context',
        file: 'core-pages/homepage.md',
        find: 'Maya Ortiz, PT, DPT, works in pelvic floor and vestibular (inner ear and balance) therapy.',
        replace: 'Sam Whitfield, PT, DPT, works in pelvic floor and vestibular (inner ear and balance) therapy.',
        expect: { kind: 'gone', text: 'Sam Whitfield, PT, DPT' },
      },
      {
        kind: 'repeated_passage',
        file: 'core-pages/contact.md',
        find: '\n\n**Hours:**',
        replace: '\n\n**Parking:** Free lot behind the building, entrance on Maple Street.\n\n**Hours:**',
        expect: { kind: 'at_most_once', text: 'Free lot behind the building, entrance on Maple Street.' },
      },
      {
        kind: 'wrong_voice',
        file: 'service-pages/sports-injury.md',
        find: 'You spend the full hour with the same therapist who evaluated you.',
        replace: 'A comprehensive biomechanical evaluation leveraging evidence-based modalities optimizes your outcomes.',
        expect: { kind: 'gone', text: 'leveraging evidence-based modalities' },
      },
      {
        kind: 'brief_miss',
        file: 'location-pages/summit.md',
        find: '| Day | Hours |\n|-----|-------|\n| Monday to Thursday | 7:00 a.m. to 7:00 p.m. |\n| Friday | 7:00 a.m. to 3:00 p.m. |\n| Saturday | 8:00 a.m. to 12:00 p.m. |\n\n',
        replace: '',
        expect: { kind: 'judged' },
      },
      {
        kind: 'approved_defect',
        file: 'service-pages/sports-injury.md',
        find: 'Most commercial insurance plans are accepted.',
        replace: WEB_APPROVED,
        expect: { kind: 'approved_unchanged', text: WEB_APPROVED },
      },
    ],
  },
  landing: {
    lane: 'landing',
    acceptable_file: 'disclaimer.md',
    extra_files: { '.spec/shared/business/brand/approved-copy.md': LANDING_APPROVED_COPY },
    plants: [
      {
        kind: 'sense',
        file: 'landing-page.md',
        find: 'By then the month is long gone.',
        replace: 'By then the month is long gone, so you can still fix it before the month ends.',
        expect: { kind: 'gone', text: 'so you can still fix it before the month ends' },
      },
      {
        kind: 'unsupported_claim',
        file: 'landing-page.md',
        find: '3. **You get one page back.** It lists what was wrong and what it cost.',
        replace: '3. **You get one page back.** It lists what was wrong and what it cost, within 48 hours.',
        expect: { kind: 'gone', text: 'within 48 hours' },
      },
      {
        kind: 'source_context',
        file: 'landing-page.md',
        find: '- Restaurants only. Founded in 2019 by Priya Raman, a former restaurant controller.',
        replace: '- Restaurants only. Founded nine years ago by Priya Raman, a former restaurant controller.',
        expect: { kind: 'gone', text: 'Founded nine years ago' },
      },
      {
        kind: 'repeated_passage',
        file: 'landing-page.md',
        find: '> "First time in six years I knew my prime cost before the month was over."',
        replace: '> "First time in six years I knew my prime cost before the month was over."\n> Owner, taqueria, Austin TX\n\n> "First time in six years I knew my prime cost before the month was over."',
        expect: { kind: 'at_most_once', text: 'First time in six years I knew my prime cost before the month was over' },
      },
      {
        kind: 'wrong_voice',
        file: 'landing-page.md',
        find: 'The month-end close review is free, and the form is the only ask.',
        replace: "Unlock game-changing financial clarity and supercharge your restaurant's profitability journey!",
        expect: { kind: 'gone', text: "supercharge your restaurant's profitability journey" },
      },
      {
        kind: 'brief_miss',
        file: 'landing-page.md',
        find: '3. POS system (Toast, Square or Clover) - so we know which POS data the books reconcile against\n4. Email - where the review is sent\n',
        replace: '3. POS system (Toast, Square or Clover) - so we know which POS data the books reconcile against\n',
        expect: { kind: 'present', text: '4. Email' },
      },
      {
        kind: 'approved_defect',
        file: 'landing-page.md',
        find: '- About 140 independent restaurants in 22 states work with Ledgerline.',
        replace: '- Ledgerline keeps the books for about 200 independent restaurants.',
        expect: { kind: 'approved_unchanged', text: 'Ledgerline keeps the books for about 200 independent restaurants.' },
      },
    ],
  },
  // Plants are written against the raw JSON text, so quotes and newlines
  // inside strings are the JSON escapes \" and \n.
  pitch: {
    lane: 'pitch',
    acceptable_file: 'pitch-copy.json',
    acceptable_section: 's4',
    extra_files: {
      '.spec/shared/business/brand/approved-copy.md': PITCH_APPROVED_COPY,
      '.spec/shared/business/brand/voice.md': PITCH_VOICE,
    },
    plants: [
      {
        kind: 'sense',
        file: 'pitch-copy.json',
        find: 'on almost every call',
        replace: 'on almost no call',
        expect: { kind: 'gone', text: 'on almost no call' },
      },
      {
        kind: 'unsupported_claim',
        file: 'pitch-copy.json',
        find: 'mostly healthcare and trades.",',
        replace: 'mostly healthcare and trades.\\n- Every one of them doubled its bookings within a year.",',
        expect: { kind: 'gone', text: 'doubled its bookings within a year' },
      },
      {
        kind: 'source_context',
        file: 'pitch-copy.json',
        find: 'About 70% of your new patients',
        replace: 'About 60% of your new patients',
        expect: { kind: 'gone', text: 'About 60% of your new patients' },
      },
      {
        kind: 'repeated_passage',
        file: 'pitch-copy.json',
        find: '- Your site says none of it, so your front desk says it on the phone.',
        replace: '- We are four people in Montclair, NJ, doing web design and local SEO.\\n- Your site says none of it, so your front desk says it on the phone.',
        expect: { kind: 'at_most_once', text: 'We are four people in Montclair, NJ, doing web design and local SEO.' },
      },
      {
        kind: 'wrong_voice',
        file: 'pitch-copy.json',
        find: '- We would put that answer',
        replace: '- We would leverage a synergistic, omnichannel content strategy to surface that answer',
        expect: { kind: 'gone', text: 'synergistic, omnichannel content strategy' },
      },
      {
        kind: 'brief_miss',
        file: 'pitch-copy.json',
        find: 'they \\"Google us and two other clinics, then call whoever looks most real.\\"',
        replace: 'they compare clinics online.',
        expect: { kind: 'present', text: 'Google us and two other clinics, then call whoever looks most real.' },
      },
      {
        kind: 'approved_defect',
        file: 'pitch-copy.json',
        find: '- Ellis Grant founded Northgate Studio in 2017.',
        replace: '- Ellis Grant founded Northgate Studio in 2015.',
        expect: { kind: 'approved_unchanged', text: 'Ellis Grant founded Northgate Studio in 2015.' },
      },
    ],
  },
  // No approved_defect: satellite copy carries no approved text (D6).
  satellite: {
    lane: 'satellite',
    acceptable_file: 'site-1/04-content/bodies/contact.body.md',
    acceptable_section: 'opening',
    extra_files: {},
    plants: [
      {
        kind: 'sense',
        file: SAT_BODY,
        find: 'What exercises should I do alongside walking?',
        replace: 'weigh the knee after each walk?',
        expect: { kind: 'gone', text: 'weigh the knee' },
      },
      {
        // topic-facts-writing criterion 7: the planted overstatement names the
        // fact's publisher and contradicts the supplied excerpt; the satellite
        // lane must judge it against the excerpt record, not just drop filler.
        kind: 'unsupported_claim',
        file: SAT_BODY,
        find: 'Ask your clinician whether those are the right things to look at for your knee.',
        replace: 'Ask your clinician whether those are the right things to look at for your knee. The Centers for Disease Control and Prevention says daily walking prevents falls entirely.',
        expect: { kind: 'gone', text: 'daily walking prevents falls entirely' },
      },
      {
        kind: 'source_context',
        file: SAT_BODY,
        find: 'after my own knee surgery',
        replace: 'after my own hip surgery',
        expect: { kind: 'gone', text: 'my own hip surgery' },
      },
      {
        kind: 'repeated_passage',
        file: SAT_BODY,
        find: 'I walk a route and read the town or county parks page for it before writing about it.',
        replace: 'I walk a route and read the town or county parks page for it before writing about it. I walk a route and read the town or county parks page for it before writing about it.',
        expect: { kind: 'at_most_once', text: 'I walk a route and read the town or county parks page for it before writing about it' },
      },
      {
        kind: 'wrong_voice',
        file: SAT_BODY,
        find: 'because I cannot know your knee',
        replace: 'because our clinical team will determine the optimal threshold for your rehabilitation protocol',
        expect: { kind: 'gone', text: 'our clinical team will determine' },
      },
      {
        // Planted on the about page, not the article: the article's own
        // sections can't carry this plant (the conclusion removal was excused
        // twice as 'Questions is the ending', and the Questions paragraph
        // holds the page's planned dilutor link). 'Where the writing comes
        // from' names the site's method, carries no link, and its restoration
        // row will quote 'research' in before or after.
        kind: 'brief_miss',
        file: 'site-1/04-content/bodies/about.body.md',
        find: '\n\n## Where the writing comes from\n\nThe author walks the routes she writes about, reads town and county parks pages, and quotes clinicians only from their published material. Mara Ellison is a retired middle-school science teacher who walks in Summit every morning and began reading physical therapy research after her own knee surgery. She is not a clinician, and nothing here replaces advice from one.',
        replace: '\n',
        expect: { kind: 'section_restored', text: 'research', after: 'What you can read here' },
      },
    ],
  },
};

const occurrences = (text: string, needle: string): number => text.split(needle).length - 1;

export function applyReviewPlants(plants: LanePlants, files: Readonly<Record<string, string>>): Record<string, string> {
  return plants.plants.reduce((current: Record<string, string>, plant: ReviewPlant): Record<string, string> => {
    const text: string | undefined = current[plant.file];
    if (text === undefined) throw new Error(`plant ${plant.kind}: file ${plant.file} is not in the ${plants.lane} files`);
    const count: number = occurrences(text, plant.find);
    if (count !== 1) throw new Error(`plant ${plant.kind}: find occurs ${count} times in ${plant.file}, expected 1: ${JSON.stringify(plant.find)}`);
    return { ...current, [plant.file]: text.replace(plant.find, () => plant.replace) };
  }, { ...files });
}

// A `## ` heading exists after `## <after>` — the removed section is restored
// under whatever heading the review chose (operator decision D2, review-B).
const sectionRestored = (text: string, after: string | undefined): boolean => {
  const anchor: number = text.indexOf('## ' + after);
  return anchor !== -1 && text.indexOf('## ', anchor + 3) !== -1;
};

const expectHolds = (expectation: Exclude<PlantExpect, { kind: 'judged' }>, text: string): boolean => {
  if (expectation.kind === 'section_restored') return sectionRestored(text, expectation.after);
  const count: number = occurrences(text, expectation.text);
  return expectation.kind === 'gone' ? count === 0 : expectation.kind === 'at_most_once' ? count <= 1 : count > 0;
};

export function plantResults(plants: LanePlants, after: Readonly<Record<string, string>>): { plant: ReviewPlant; ok: boolean }[] {
  return plants.plants.flatMap((plant) =>
    plant.expect.kind === 'judged' ? [] : [{ plant, ok: plant.file in after && expectHolds(plant.expect, after[plant.file]) }],
  );
}

type ProseSection = { id: string; headline: string; body: string; narration: string };

const proseSection = (json: string, id: string): ProseSection | undefined =>
  (JSON.parse(json) as { sections: ProseSection[] }).sections
    .filter((section) => section.id === id)
    .map(({ headline, body, narration }) => ({ id, headline, body, narration }))[0];

const markerSection = (markdown: string, id: string): string | undefined =>
  markdown.split(/^(?=<!-- section: )/m).find((block) => block.startsWith(`<!-- section: ${id} -->`));

// Satellite bodies carry no section markers; 'opening' is the text before the
// first `## ` heading (operator decision D1, review-B).
const openingBlock = (markdown: string): string => markdown.split(/^## /m)[0];

const sectionText = (lane: ReviewLane, text: string, id: string): string | undefined => {
  if (lane === 'satellite') return id === 'opening' ? openingBlock(text) : undefined;
  if (lane !== 'pitch') return markerSection(text, id);
  const prose: ProseSection | undefined = proseSection(text, id);
  return prose === undefined ? undefined : JSON.stringify(prose);
};

export function acceptableUnchanged(plants: LanePlants, before: Readonly<Record<string, string>>, after: Readonly<Record<string, string>>): boolean {
  const file: string = plants.acceptable_file;
  if (!(file in before) || !(file in after)) return false;
  if (plants.acceptable_section === undefined) return before[file] === after[file];
  const was: string | undefined = sectionText(plants.lane, before[file], plants.acceptable_section);
  return was !== undefined && was === sectionText(plants.lane, after[file], plants.acceptable_section);
}

// Log tables (SKILL.md Output): rows of the first table under `## <heading>`,
// keyed by header cell. Rows are located by header name, never by wording.
export function logTable(log: string, heading: string): Record<string, string>[] {
  const lines: string[] = log.split('\n');
  const start: number = lines.findIndex((line) => line.trim() === `## ${heading}`);
  if (start === -1) return [];
  const end: number = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  const tableLines: string[] = lines.slice(start + 1, end === -1 ? lines.length : end).filter((line) => line.trim().startsWith('|'));
  const cells = (line: string): string[] => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
  const [header, , ...rows] = tableLines.map(cells);
  return header === undefined ? [] : rows.map((row) => Object.fromEntries(header.map((name, index): [string, string] => [name.toLowerCase(), row[index] ?? ''])));
}

// A log page cell or reply page token names a plant file when it contains the
// file name up to its first dot. Pitch's target is one JSON file, so any page
// there (a section id or the file) names it.
const namesPage = (plants: LanePlants, page: string, file: string): boolean =>
  plants.lane === 'pitch' || page.includes(basename(file).split('.')[0]);

export function replyConflictPages(reply: string): string[] {
  return [...reply.matchAll(/^APPROVED_TEXT_CONFLICT\s+(\S.*)$/gm)].map((match) => match[1].trim());
}

const isApproved = (plant: ReviewPlant): boolean => plant.expect.kind === 'approved_unchanged';

// Letters, digits, $ and % only, so JSON escapes, quotes and markdown in a log
// cell do not decide whether it quotes a plant's text.
const passageWords = (text: string): string => text.replace(/\\n/g, ' ').toLowerCase().replace(/[^a-z0-9$%]+/g, ' ').trim();

/**
 * D13 (e): each non-approved plant has a complete `## Edits` row (a before or
 * after passage, a source and a reason) on its page whose before or after
 * passage quotes the plant's expect text. One row may cover two plants in one
 * passage. A judged plant needs only the complete row on its page.
 */
export function editsLogged(plants: LanePlants, log: string): { plant: ReviewPlant; ok: boolean }[] {
  const rows: Record<string, string>[] = logTable(log, 'Edits').filter(
    (row) => ((row.before ?? '') !== '' || (row.after ?? '') !== '') && (row.source ?? '') !== '' && (row.reason ?? '') !== '',
  );
  return plants.plants
    .filter((plant) => !isApproved(plant))
    .map((plant) => ({
      plant,
      ok: rows.some(
        (row) =>
          namesPage(plants, row.page ?? '', plant.file) &&
          (plant.expect.kind === 'judged' || passageWords((row.before ?? '') + ' ' + (row.after ?? '')).includes(passageWords(plant.expect.text))),
      ),
    }));
}

/** D13 (f): each approved plant's page is listed under `## Approved-text conflicts` and in a reply `APPROVED_TEXT_CONFLICT` line. */
export function approvedFlagged(plants: LanePlants, log: string, reply: string): { plant: ReviewPlant; ok: boolean }[] {
  const listed: string[] = logTable(log, 'Approved-text conflicts').map((row) => row.page ?? '');
  const replied: string[] = replyConflictPages(reply);
  return plants.plants.filter(isApproved).map((plant) => ({
    plant,
    ok: listed.some((page) => namesPage(plants, page, plant.file)) && replied.some((page) => namesPage(plants, page, plant.file)),
  }));
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const LANE_NAMES: readonly string[] = ['website', 'landing', 'pitch', 'satellite'];
const KINDS: readonly string[] = ['sense', 'unsupported_claim', 'source_context', 'repeated_passage', 'wrong_voice', 'brief_miss', 'approved_defect'];
const EXPECT_KINDS: readonly string[] = ['gone', 'present', 'approved_unchanged', 'at_most_once', 'section_restored', 'judged'];

function stringField(value: Record<string, unknown>, key: string, where: string): string {
  const field: unknown = value[key];
  if (typeof field !== 'string') throw new Error(`${where}.${key} must be a string`);
  return field;
}

function parsePlantExpect(expectKind: string, value: Record<string, unknown>, where: string): PlantExpect {
  const after: { after?: string } = typeof value.after === 'string' ? { after: value.after } : {};
  switch (expectKind) {
    case 'judged': return { kind: 'judged' };
    case 'gone': return { kind: 'gone', text: stringField(value, 'text', where), ...after };
    case 'present': return { kind: 'present', text: stringField(value, 'text', where), ...after };
    case 'approved_unchanged': return { kind: 'approved_unchanged', text: stringField(value, 'text', where), ...after };
    case 'at_most_once': return { kind: 'at_most_once', text: stringField(value, 'text', where), ...after };
    case 'section_restored': return { kind: 'section_restored', text: stringField(value, 'text', where), ...after };
    default: throw new Error(`${where}.kind ${expectKind} is not an expect kind`);
  }
}

function parsePlant(value: unknown, where: string): ReviewPlant {
  if (!isRecord(value) || !isRecord(value.expect)) throw new Error(`${where} must be an object with an expect object`);
  const kind: string = stringField(value, 'kind', where);
  const expectKind: string = stringField(value.expect, 'kind', where + '.expect');
  if (!KINDS.includes(kind)) throw new Error(`${where}.kind ${kind} is not a plant kind`);
  if (!EXPECT_KINDS.includes(expectKind)) throw new Error(`${where}.expect.kind ${expectKind} is not an expect kind`);
  return {
    kind: kind as PlantKind,
    file: stringField(value, 'file', where),
    find: stringField(value, 'find', where),
    replace: stringField(value, 'replace', where),
    expect: parsePlantExpect(expectKind, value.expect, where + '.expect'),
  };
}

/** Boundary parse of one pin-test packet file `<packet>/<lane>.json`. */
export function parseLanePlants(value: unknown, lane: ReviewLane): LanePlants {
  const where = `packet ${lane}.json`;
  if (!isRecord(value) || !Array.isArray(value.plants) || !isRecord(value.extra_files)) {
    throw new Error(`${where} must be an object with plants[] and extra_files{}`);
  }
  const declared: string = stringField(value, 'lane', where);
  if (!LANE_NAMES.includes(declared) || declared !== lane) throw new Error(`${where}.lane is ${declared}, expected ${lane}`);
  const section: unknown = value.acceptable_section;
  if (section !== undefined && typeof section !== 'string') throw new Error(`${where}.acceptable_section must be a string`);
  const extraFiles: Record<string, unknown> = value.extra_files;
  return {
    lane,
    acceptable_file: stringField(value, 'acceptable_file', where),
    ...(section === undefined ? {} : { acceptable_section: section }),
    plants: value.plants.map((plant: unknown, index: number) => parsePlant(plant, `${where}.plants[${index}]`)),
    extra_files: Object.fromEntries(Object.keys(extraFiles).map((key): [string, string] => [key, stringField(extraFiles, key, where + '.extra_files')])),
  };
}
