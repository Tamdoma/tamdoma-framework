/**
 * landing-writer-voice.test.ts
 *
 * Replays the two voice-source cases of the landing writer recorded by
 * fixtures/client-voice-spine/scripts/capture-landing.ts:
 *  - stop: no approved-copy.md or voice.md and no approval, so copy-prep halts
 *    with MISSING_VOICE_SOURCE and writes no prep deliverable.
 *  - neutral: same missing voice source plus inputs.neutral_draft_approval,
 *    so copy-prep runs and its log records the approval.
 * Each case also replays checkChildTier on its committed child transcript.
 */
import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { caseDir, PROJECT_REL, readText, recordedSession, tierOf } from './fixtures/client-voice-spine/replay';

const PREP_DELIVERABLES: string[] = ['awareness-and-offer-mode.md', 'section-sequence.md', 'trust-signal-plan.md'];
const WRITER_PIN = { model: 'claude-sonnet-5-5', effort: 'high' } as const;

const prepFile = (caseName: string, name: string): string => path.join(caseDir(caseName), PROJECT_REL, 'prep', name);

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
    const logDir: string = path.join(caseDir('neutral'), 'artifacts/workspaces/landing-pages/logs/writing/write-draft-landing-copy');
    const logs: string[] = fs.readdirSync(logDir).map((f) => readText(logDir, f));
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.some((log) => /neutral[_ -]draft/i.test(log) && /approv/i.test(log))).toBe(true);
  });
});
