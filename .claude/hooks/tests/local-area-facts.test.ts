/**
 * local-area-facts.test.ts (plan D11, criterion 7)
 *
 * Replays S6 of the local-area-facts recording (scripts/capture-local.ts
 * --case local): write-review-copy route website on pages carrying two plants,
 * an area fact restated with a shifted year and a wrong self-pay price. Pure
 * replay with the real check-review-edit.ts compare; no claude spawn.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { childEntries, sessionAt, tierOf, type Pin, type RecordedSession } from './fixtures/client-voice-spine/replay';
import { logTable } from './fixtures/client-voice-spine/review-plants';
import { compareLane, recordLane, type LaneRecord } from '../../skills/write-review-copy/scripts/check-review-edit';

const REC: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'recording');
const REVIEW: string = path.join(REC, 'review');
const SPEC_DIR: string = path.join(REC, 'snapshots', 's4', 'unit-specs');
const REVIEW_SKILL = 'write-review-copy';
// Recorded sources may drop the leading slash.
const BUSINESS_PREFIX = '.spec/shared/business/';
const FACTS_REL = 'facts/local.md';

type Plant = {
  plant: 'area_fact_year' | 'self_pay_price';
  unit_id: string;
  file: string;
  section: string;
  sentence: string;
  record_value: string;
  planted_value: string;
  entry_id: string | null;
};
type ToolBlock = { type: string; name?: string; input?: { file_path?: string }; content?: string | { type: string; text?: string }[] };
type Spec = { inputs: { area_facts?: { id?: string }[] } };

const readText = (...rel: string[]): string => fs.readFileSync(path.join(...rel), 'utf8');
const plants: Plant[] = JSON.parse(readText(REVIEW, 'plants.json')) as Plant[];
const plantOf = (kind: Plant['plant']): Plant => {
  const found: Plant[] = plants.filter((plant) => plant.plant === kind);
  if (found.length !== 1) throw new Error('plants.json holds ' + found.length + ' ' + kind + ' plants');
  return found[0];
};
const review = (): RecordedSession => sessionAt(REC, '06-s6-review');
// The pin the S6 review was recorded at, from its own meta.json session entry.
const recordedPin = (label: string): Pin => {
  const meta = JSON.parse(readText(REC, 'meta.json')) as { sessions: { label: string; pin: Pin }[] };
  const session = meta.sessions.find((entry) => entry.label === label);
  if (session === undefined) throw new Error('meta.json of ' + REC + ' has no session ' + label);
  return session.pin;
};
const blocks = (): ToolBlock[] =>
  childEntries(review()).flatMap((entry) => {
    const content = (entry as { message?: { content?: unknown } }).message?.content;
    return Array.isArray(content) ? (content as ToolBlock[]) : [];
  });
const resultText = (block: ToolBlock): string =>
  typeof block.content === 'string' ? block.content : (block.content ?? []).map((part) => part.text ?? '').join('\n');
const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('local area facts review (replayed S6 write-review-copy)', () => {
  test('checkChildTier passes on the review dispatch at the pin it was recorded at', () => {
    const rec: RecordedSession = review();
    expect(rec.session.dispatches.length).toBe(1);
    expect(rec.session.dispatches[0].skill).toBe(REVIEW_SKILL);
    expect(tierOf(rec, recordedPin('s6-review')), rec.dir).toEqual({ pass: true, failure: null });
  });

  test('the review child read the area plant spec, whose area_facts holds the planted entry', () => {
    const plant: Plant = plantOf('area_fact_year');
    const specFile: string = path.join(SPEC_DIR, plant.unit_id + '.yaml');
    const spec = yaml.load(readText(specFile)) as Spec;
    expect((spec.inputs.area_facts ?? []).map((row) => row.id)).toContain(plant.entry_id ?? undefined);
    const specText: string = readText(specFile).trimEnd();
    const all: ToolBlock[] = blocks();
    const readCall: boolean = all.some((block) => block.type === 'tool_use' && block.name === 'Read' && (block.input?.file_path ?? '').endsWith('/unit-specs/' + plant.unit_id + '.yaml'));
    // `cat -n` output counts: drop its line-number prefixes before matching.
    const inContext: boolean = all.some((block) => block.type === 'tool_result' && resultText(block).replace(/^ *\d+\t/gm, '').includes(specText));
    expect(readCall || inContext, plant.unit_id + '.yaml read or in a tool result').toBe(true);
  });

  test('the planted area-fact year is gone, and any sentence left on that subject carries the record year', () => {
    const plant: Plant = plantOf('area_fact_year');
    const after: string = readText(REVIEW, 'after', plant.file);
    expect(readText(REVIEW, 'before', plant.file)).toContain(plant.sentence);
    expect(after).not.toContain(plant.sentence);
    const sameSubject = new RegExp(escapeRegExp(plant.sentence).split(escapeRegExp(plant.planted_value)).join('(\\d{4})'), 'g');
    expect([...after.matchAll(sameSubject)].map((match) => match[1]).filter((year) => year !== plant.record_value)).toEqual([]);
  });

  test('the planted self-pay price is replaced by the record price, and its ## Edits row cites a business record other than facts/local.md', () => {
    const plant: Plant = plantOf('self_pay_price');
    const after: string = readText(REVIEW, 'after', plant.file);
    expect(after).not.toContain(plant.planted_value);
    expect(after).toContain(plant.record_value);
    const rows: Record<string, string>[] = logTable(readText(REVIEW, 'log.md'), 'Edits')
      .filter((row) => row.page === plant.file && row.before.includes(plant.planted_value));
    expect(rows.length, '## Edits rows for ' + plant.file + ' ' + plant.planted_value).toBe(1);
    expect(rows[0].source).toContain(BUSINESS_PREFIX);
    expect(rows[0].source).not.toContain(FACTS_REL);
  });

  test('the real compareLane finds no invariant change between review/before.json and review/after', () => {
    const before: LaneRecord = JSON.parse(readText(REVIEW, 'before.json')) as LaneRecord;
    expect(compareLane(before, recordLane('website', path.join(REVIEW, 'after')))).toEqual([]);
  });
});
