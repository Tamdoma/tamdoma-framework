// review-pin-test (Tamdoma/tamdoma-framework#729): the write-review-copy pin
// is chosen by the operator's planted-error test (writer-model Q2-2a).
// Function checks only: the record lists every candidate's result per lane
// with tokens and wall time and names a chosen pin and a reason; the live pin
// and the oracle row equal that choice; every recording holding a
// write-review-copy session ran its child at the live pin, and the verify
// recording that consumes review/website was captured after it. Which pin
// the test should pick is the reviewing seat's judgment, never asserted here.
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { EFFORT_ORACLE, type ExpectedAssignment } from '../../workflow/scripts/contracts-verify';
import { declaredPin } from '../../workflow/scripts/lib/phase-capture';
import { checkChildTier, type SessionRecord, type TierCheck, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';

const ROOT: string = path.resolve(import.meta.dir, '../../..');
const SKILL = 'write-review-copy';
const RECORD_REL = '.claude/workflow/effort-pins/write-review-copy.md';
const SPINE: string = path.join(ROOT, '.claude/hooks/tests/fixtures/client-voice-spine');

type Pin = { model: string; effort: string };
type Lane = 'website' | 'landing' | 'pitch' | 'satellite';
type Check = { kind: string; ok: boolean };
type LaneResult = {
  pin: Pin;
  lane: Lane;
  plants: Check[];
  approved: Check[];
  acceptable_unchanged: boolean;
  check_exit: number;
  total_cost_usd: number;
  wall_ms: number;
  model_usage: Record<string, { inputTokens: number; outputTokens: number }>;
};
type Run = { pin: string; lane: Lane; ran: boolean; result: LaneResult };
type PinRecord = { runs: Run[]; chosen: Pin; reason: string };

// The candidates and lanes the brief names (review-pin-test brief, What).
const CANDIDATES: readonly Pin[] = [
  { model: 'claude-opus-5-5', effort: 'medium' },
  { model: 'claude-opus-5-5', effort: 'high' },
  { model: 'claude-sonnet-5-5', effort: 'medium' },
  { model: 'claude-sonnet-5-5', effort: 'high' },
];
const LANES: readonly Lane[] = ['website', 'landing', 'pitch', 'satellite'];
const OPUS_MEDIUM: Pin = { model: 'claude-opus-5-5', effort: 'medium' };
// The planted defect kinds the brief names. Satellite has no approved text
// (write-review-copy SKILL.md: approved text is defined for website, landing
// and pitch only), so its packet carries no approved-text conflict (plan D4).
const PLANTED: readonly string[] = ['unsupported_claim', 'source_context', 'repeated_passage'];

const samePin = (a: Pin, b: Pin): boolean => a.model === b.model && a.effort === b.effort;

function readRecord(): PinRecord {
  const text: string = fs.readFileSync(path.join(ROOT, RECORD_REL), 'utf8');
  const block: RegExpMatchArray | null = text.match(/```json\n([\s\S]*?)\n```/);
  if (block === null) throw new Error(RECORD_REL + ' holds no ```json block');
  return JSON.parse(block[1]) as PinRecord;
}

describe('write-review-copy pin record (criterion 1)', () => {
  test('lists every candidate on every lane with plant results, clean and approved text, tokens and wall time', () => {
    const record: PinRecord = readRecord();
    for (const pin of CANDIDATES) {
      for (const lane of LANES) {
        const runs: Run[] = record.runs.filter((run) => run.lane === lane && run.ran && samePin(run.result.pin, pin));
        expect(runs.length, pin.model + '/' + pin.effort + ' ' + lane).toBe(1);
        const result: LaneResult = runs[0].result;
        const kinds: string[] = result.plants.map((check) => check.kind);
        for (const kind of [...PLANTED, ...(lane === 'satellite' ? [] : ['approved_defect'])]) expect(kinds, lane + ' ' + kind).toContain(kind);
        for (const check of [...result.plants, ...result.approved]) expect(typeof check.ok).toBe('boolean');
        expect(typeof result.acceptable_unchanged).toBe('boolean');
        expect(Number.isInteger(result.check_exit)).toBe(true);
        expect(result.total_cost_usd).toBeGreaterThan(0);
        expect(result.wall_ms).toBeGreaterThan(0);
        const usage = result.model_usage[pin.model];
        expect(usage, lane + ' model_usage for ' + pin.model).toBeDefined();
        expect(usage.inputTokens + usage.outputTokens).toBeGreaterThan(0);
      }
    }
  });

  test('names a chosen candidate and a non-blank reason', () => {
    const record: PinRecord = readRecord();
    expect(CANDIDATES.some((pin) => samePin(pin, record.chosen))).toBe(true);
    expect(record.reason.trim()).not.toBe('');
  });
});

describe('live write-review-copy pin (criterion 2)', () => {
  test('SKILL.md frontmatter and the oracle row equal the recorded choice', () => {
    const chosen: Pin = readRecord().chosen;
    expect(declaredPin(ROOT, SKILL)).toEqual(chosen);
    const row: ExpectedAssignment = EFFORT_ORACLE[SKILL];
    const rowPin: Pin = { model: row.model, effort: row.effort };
    expect(rowPin).toEqual(chosen);
    expect(row.basis).toEqual(
      samePin(chosen, OPUS_MEDIUM) ? { kind: 'operator-2026-10-07', decision: 'writer-model Q2-2a' } : { kind: 'paired_check', record: RECORD_REL },
    );
  });
});

// Exemption: local-recording-tie-rerecord re-records local/recording at the
// live pin after this leaf merges, and removes this entry (brief criterion 3,
// operator relay t1xw 2026-11-20).
const EXEMPT: string = path.join(SPINE, 'local/recording');

// Every NN-label session folder under the spine whose one dispatch is write-review-copy.
function reviewSessionDirs(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry): string[] => {
    if (!entry.isDirectory()) return [];
    const child: string = path.join(dir, entry.name);
    if (child === EXEMPT) return [];
    const sessionFile: string = path.join(child, 'session.json');
    if (/^\d{2}-/.test(entry.name) && fs.existsSync(sessionFile)) {
      const session = JSON.parse(fs.readFileSync(sessionFile, 'utf8')) as SessionRecord;
      return session.dispatches.some((dispatch) => dispatch.skill === SKILL) ? [child] : [];
    }
    return reviewSessionDirs(child);
  });
}

function childTier(dir: string, pin: Pin): TierCheck {
  const session = JSON.parse(fs.readFileSync(path.join(dir, 'session.json'), 'utf8')) as SessionRecord;
  const transcriptPath: string = path.join(dir, 'transcript-child.jsonl');
  const entries: TranscriptEntry[] = fs
    .readFileSync(transcriptPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
  return checkChildTier({ ...session.dispatches[0], child_transcript_path: transcriptPath }, { path: transcriptPath, entries }, pin);
}

describe('recordings at the live pin (criterion 3)', () => {
  test('every recorded write-review-copy session ran its child at the live pin', () => {
    const live: Pin = declaredPin(ROOT, SKILL);
    const dirs: string[] = reviewSessionDirs(SPINE);
    expect(dirs.length).toBeGreaterThan(0);
    for (const dir of dirs) expect(childTier(dir, live), path.relative(SPINE, dir)).toEqual({ pass: true, failure: null });
  });

  test('verify/website was recorded after the review/website output it consumes', () => {
    const recordedAt = (rel: string): number =>
      Date.parse((JSON.parse(fs.readFileSync(path.join(SPINE, rel, 'meta.json'), 'utf8')) as { recorded_at: string }).recorded_at);
    expect(recordedAt('verify/website')).toBeGreaterThanOrEqual(recordedAt('review/website'));
  });
});
