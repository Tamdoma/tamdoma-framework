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
import { compareLane, type LaneRecord } from '../../skills/write-review-copy/scripts/check-review-edit';
import { createTempProjectRoot } from './harness/temp-project-root';

const REC: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'recording');
const REVIEW: string = path.join(REC, 'review');
const REPO_ROOT: string = path.resolve(import.meta.dir, '../../..');
const CHECK_REVIEW_EDIT: string = path.join(REPO_ROOT, '.claude', 'skills', 'write-review-copy', 'scripts', 'check-review-edit.ts');
const SPEC_DIR: string = path.join(REC, 'snapshots', 's4', 'unit-specs');
const SPEC_REL = '.spec/workspaces/website/context/writing/hollow-brook/unit-specs';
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
    // The reviewer may filter other spec lines when it reads; the spec's area_facts block, which holds the plant, must reach it.
    const specLines: string[] = readText(specFile).split('\n');
    const start: number = specLines.indexOf('  area_facts:');
    expect(start).toBeGreaterThan(-1);
    const end: number = specLines.findIndex((line, index) => index > start && !/^( {4}| {2}- )/.test(line));
    const areaBlock: string = specLines.slice(start, end === -1 ? undefined : end).join('\n');
    const all: ToolBlock[] = blocks();
    const readCall: boolean = all.some((block) => block.type === 'tool_use' && block.name === 'Read' && (block.input?.file_path ?? '').endsWith('/unit-specs/' + plant.unit_id + '.yaml'));
    // `cat -n` output counts: drop its line-number prefixes before matching.
    const inContext: boolean = all.some((block) => block.type === 'tool_result' && resultText(block).replace(/^ *\d+\t/gm, '').includes(areaBlock));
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

  test('the planted self-pay price is gone, and its ## Edits row cites a business record other than facts/local.md', () => {
    const plant: Plant = plantOf('self_pay_price');
    const after: string = readText(REVIEW, 'after', plant.file);
    expect(after).not.toContain(plant.planted_value);
    const rows: Record<string, string>[] = logTable(readText(REVIEW, 'log.md'), 'Edits')
      .filter((row) => row.page === plant.file && row.before.includes(plant.planted_value));
    expect(rows.length, '## Edits rows for ' + plant.file + ' ' + plant.planted_value).toBe(1);
    expect(rows[0].source).toContain(BUSINESS_PREFIX);
    expect(rows[0].source).not.toContain(FACTS_REL);
  });

  // review-edit-guards criterion 4: both records come from the real `record`
  // over a temp project built from the recording's own trees (s4 unit-specs,
  // the s3 business snapshot, review before/after page dirs). The committed
  // before.json stays as capture history and is not read.
  test('the real compareLane finds no invariant change between records the real record made over the recorded trees', () => {
    const project = createTempProjectRoot('local-area-facts-review-');
    try {
      const root: string = project.root;
      const copyInto = (src: string, rel: string): void => {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.cpSync(src, path.join(root, rel), { recursive: true });
      };
      Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root });
      copyInto(SPEC_DIR, SPEC_REL);
      copyInto(path.join(REC, 'snapshots', 's3', 'business'), '.spec/shared/business');
      copyInto(path.join(REVIEW, 'before'), '.temp/review-before');
      copyInto(path.join(REVIEW, 'after'), '.temp/review-after');
      const run = (args: string[]): { code: number; stderr: string } => {
        const proc = Bun.spawnSync(['bun', CHECK_REVIEW_EDIT, ...args], {
          cwd: root,
          stdout: 'pipe',
          stderr: 'pipe',
          env: { ...process.env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') },
        });
        return { code: proc.exitCode ?? -1, stderr: proc.stderr.toString() };
      };
      const beforeJson: string = path.join(root, '.temp', 'review-website.before.json');
      const afterJson: string = path.join(root, '.temp', 'review-website.after.json');
      expect(run(['record', 'website', path.join(root, '.temp', 'review-before'), beforeJson]).code).toBe(0);
      expect(run(['record', 'website', path.join(root, '.temp', 'review-after'), afterJson]).code).toBe(0);
      const before: LaneRecord = JSON.parse(fs.readFileSync(beforeJson, 'utf8')) as LaneRecord;
      const after: LaneRecord = JSON.parse(fs.readFileSync(afterJson, 'utf8')) as LaneRecord;
      expect(compareLane(before, after)).toEqual([]);
    } finally {
      project.cleanup();
    }
  });
});
