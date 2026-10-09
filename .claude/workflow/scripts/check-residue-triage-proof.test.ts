/**
 * COMMITTED REPLAY CHECKER for the residue-triage proof (brief U7).
 * Replays the recorded orchestrator triage session under
 * .claude/hooks/tests/fixtures/residue-triage-proof/triage/ without
 * rerunning claude:
 *
 *   1. asserts the recording's schema (model, date, source revision,
 *      capture command, session, dispatch),
 *   2. replays checkChildTier on the transcript copy against the
 *      fixture skill's Sonnet 5.5 pin and verifies report/log hashes,
 *   3. asserts the recorded report lists every fixture problem with
 *      location, effect, recommendation, evidence and uncertainty, and
 *      recommends fix for the unproven ones,
 *   4. builds real triage problems from the fixture, drives the REAL
 *      acceptance CLI with a hand-written operator answer, and asserts
 *      the recorded/routed outcome plus disposition agreement.
 *
 * Run: bun test ./.claude/workflow/scripts/check-residue-triage-proof.test.ts
 *      RESIDUE_TRIAGE_FIXTURES=<dir> bun test ./.claude/workflow/scripts/check-residue-triage-proof.test.ts
 *
 * The tests FAIL while the fixture dir is absent — A lands the committed
 * recording right after this file.
 */

import { describe, expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { checkChildTier, type TranscriptEntry } from './lib/session-trace';
import {
  assertRecordingHashes,
  assertTriageReport,
  driveAcceptanceCLI,
  fixtureRoot,
  loadRecording
} from './lib/residue-triage-replay';
import { buildTriageProblems, residueDisposition } from '../../hooks/infrastructure/residue-triage';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const EXPECTED_TIER = { model: 'claude-sonnet-5-5', effort: 'high' };
const UNPROVEN = ['unit-triage-cta', 'build'];

const dir = fixtureRoot();

const transcriptEntries = (text: string): TranscriptEntry[] =>
  text.split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line) as TranscriptEntry);

describe('residue-triage proof replay', () => {
  test('fixture dir carries recorded evidence', () => {
    for (const name of ['evidence.json', 'problems.json', 'handoff.json', 'report.md', 'log.md', 'seeded-files.json']) {
      expect(fs.existsSync(path.join(dir, name)), name + ' committed by run-residue-triage-proof.ts').toBe(true);
    }
  });

  test('evidence records schema, pin, session and capture', () => {
    const { evidence } = loadRecording(dir);
    expect(evidence.kind).toBe('triage');
    expect(evidence.skill).toBe('test-triage-reporter');
    expect(evidence.model).toBe(EXPECTED_TIER.model);
    expect(evidence.effort).toBe(EXPECTED_TIER.effort);
    expect(evidence.argv).not.toContain('--dangerously-skip-permissions');
    expect(evidence.argv).toContain('--allowedTools');
    expect(evidence.session_id).not.toBe('');
    expect(evidence.dispatch).not.toBeNull();
    expect(evidence.dispatch?.session_id).toBe(evidence.session_id);
    expect(evidence.dispatch?.skill).toBe('test-triage-reporter');
    expect(typeof evidence.date).toBe('string');
    expect(typeof evidence.source_revision).toBe('string');
    expect(evidence.source_revision).not.toBe('');
    expect(evidence.capture_command).toContain('run-residue-triage-proof.ts');
  });

  test('child tier replays and the reporter read the instructions', () => {
    const { evidence, transcript } = loadRecording(dir);
    const dispatch = evidence.dispatch!;
    const entries = transcriptEntries(transcript);
    const tier = checkChildTier(dispatch, { path: dispatch.child_transcript_path, entries }, EXPECTED_TIER);
    expect(tier.failure).toBeNull();
    expect(tier.pass).toBe(true);
    expect(transcript).toContain('residue-triage.md');
  });

  test('recorded bytes hash to the recorded shas', () => {
    const { evidence } = loadRecording(dir);
    expect(assertRecordingHashes(dir, evidence)).toEqual([]);
  });

  test('report lists every problem with all fields and fix for the unproven', () => {
    const { problems, report } = loadRecording(dir);
    expect(problems.length).toBe(3);
    expect(assertTriageReport(problems, report, UNPROVEN)).toEqual([]);
  });

  test('hand-written answer drives the real CLI; dispositions agree', () => {
    const { problems } = loadRecording(dir);
    const build = () => buildTriageProblems({
      leftovers: problems.filter((p) => p.kind === 'leftover').map((p) => ({
        location: p.location, obligation: p.obligation, effect: p.effect,
        evidence: p.evidence, uncertainty: p.uncertainty, evidence_revision: 'replay-' + p.obligation
      })),
      gateFindings: problems.filter((p) => p.kind === 'checker').map((p) => ({
        gateId: 'coverage-check', finding_id: 'replay-f1', location: p.location, obligation: p.obligation,
        effect: p.effect, evidence: p.evidence, uncertainty: p.uncertainty, evidence_revision: 'replay-f1'
      })),
      unrunChecks: [],
      hardBreaks: []
    }, { phase: 'build' });
    const ids = build().map((p) => p.problem_id);
    const answers = `${ids[0]}: good enough\n${ids[1]}: fix\n`;
    const { summary, state } = driveAcceptanceCLI(REPO_ROOT, build, answers);
    expect(summary.recorded).toEqual([ids[0]]);
    expect(summary.routed).toEqual([ids[1]]);
    expect(summary.refused).toEqual([]);
    expect(Object.keys((state.residue_acceptances as Record<string, unknown> ?? {}))).toEqual([ids[0]]);
    const stateForDisposition = { triage_problems: state.triage_problems, residue_acceptances: state.residue_acceptances } as Parameters<typeof residueDisposition>[0];
    expect(residueDisposition(stateForDisposition, ids[0]).status).toBe('accepted');
    expect(residueDisposition(stateForDisposition, ids[1]).status).toBe('fix');
    expect(residueDisposition(stateForDisposition, ids[2]).status).toBe('open');
  });
});
