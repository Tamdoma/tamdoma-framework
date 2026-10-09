/**
 * landing-writer-voice.test.ts
 *
 * Replays the two voice-source cases of the landing writer recorded by
 * fixtures/client-voice-spine/scripts/capture-landing.ts:
 *  - stop: no approved-copy.md or voice.md and no approval, so copy-prep halts
 *    with MISSING_VOICE_SOURCE and writes no prep deliverable.
 *  - neutral: same missing voice source plus inputs.neutral_draft_approval,
 *    so copy-prep runs and its log records the approval.
 *  - no-voc: voc/research.md is the recorded empty research file and the
 *    handoff has no approval, so copy-prep halts with NO_CUSTOMER_WORDS and
 *    writes no prep deliverable.
 *  - no-voc-approved: same empty research file plus
 *    inputs.no_customer_words_approval, so copy-prep runs and its log records
 *    the approval.
 * Each case also replays checkChildTier on its committed child transcript.
 */
import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { caseDir, PROJECT_REL, readText, recordedSession, tierOf } from './fixtures/client-voice-spine/replay';

const PREP_DELIVERABLES: string[] = ['awareness-and-offer-mode.md', 'section-sequence.md', 'trust-signal-plan.md'];
const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;

const prepFile = (caseName: string, name: string): string => path.join(caseDir(caseName), PROJECT_REL, 'prep', name);
const prepLogs = (caseName: string): string[] => {
  const logDir: string = path.join(caseDir(caseName), 'artifacts/workspaces/landing-pages/logs/writing/write-draft-landing-copy');
  return fs.readdirSync(logDir).map((f) => readText(logDir, f));
};

describe('landing writer voice source', () => {
  test('stop: halts with MISSING_VOICE_SOURCE and writes no prep deliverable', () => {
    const rec = recordedSession('stop', '01-copy-prep');
    expect(tierOf(rec, WRITER_PIN)).toEqual({ pass: true, failure: null });
    expect(rec.returnText).toContain('MISSING_VOICE_SOURCE');
    for (const name of PREP_DELIVERABLES) {
      expect(fs.existsSync(prepFile('stop', name)), `${name} must not exist in the stop recording`).toBe(false);
    }
  });

  test('neutral: writes the prep deliverables and the log records the neutral-draft approval', () => {
    const rec = recordedSession('neutral', '01-copy-prep');
    expect(tierOf(rec, WRITER_PIN)).toEqual({ pass: true, failure: null });
    for (const name of PREP_DELIVERABLES) {
      expect(fs.existsSync(prepFile('neutral', name)), `${name} missing in the neutral recording`).toBe(true);
    }
    const logs: string[] = prepLogs('neutral');
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.some((log) => /neutral[_ -]draft/i.test(log) && /approv/i.test(log))).toBe(true);
  });

  test('no-voc: an empty research file halts with NO_CUSTOMER_WORDS and writes no copy', () => {
    const rec = recordedSession('no-voc', '01-copy-prep');
    expect(tierOf(rec, WRITER_PIN)).toEqual({ pass: true, failure: null });
    expect(rec.returnText).toContain('NO_CUSTOMER_WORDS');
    expect(fs.existsSync(path.join(caseDir('no-voc'), PROJECT_REL)), 'the no-voc recording holds copy output').toBe(false);
  });

  test('no-voc-approved: writes the prep deliverables and the log records the approval', () => {
    const rec = recordedSession('no-voc-approved', '01-copy-prep');
    expect(tierOf(rec, WRITER_PIN)).toEqual({ pass: true, failure: null });
    expect(rec.returnText).not.toContain('NO_CUSTOMER_WORDS');
    for (const name of PREP_DELIVERABLES) {
      expect(fs.existsSync(prepFile('no-voc-approved', name)), `${name} missing in the no-voc-approved recording`).toBe(true);
    }
    const approval: string = (JSON.parse(readText(rec.dir, 'handoff.json')) as { inputs: { no_customer_words_approval: string } }).inputs.no_customer_words_approval;
    expect(approval.trim()).not.toBe('');
    expect(prepLogs('no-voc-approved').some((log) => log.includes(approval))).toBe(true);
  });
});
