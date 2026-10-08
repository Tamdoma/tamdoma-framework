/**
 * motion-probe-judgment replay test (U3, criterion 10)
 *
 * Replays the committed recordings of two real 'claude -p' judgment sessions:
 * .claude/hooks/tests/fixtures/motion-probe-judgment/recordings/{acceptable,
 * unacceptable}/. In each, a Sonnet 5.5 forked child ran the positional skill
 * proof-motion-judge on one motion-probe-v1 record and wrote verdict.json.
 * Asserts the verdict values, recording metadata (model, source revision,
 * argv = capture command), a non-empty assistant transcript, and the child
 * tier pin (claude-sonnet-5-5 / medium) via checkChildTier.
 * Pure replay: no network, no claude spawn.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURE = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'motion-probe-judgment');
const RECORDINGS = path.join(FIXTURE, 'recordings');
const SKILL_MD = path.join(FIXTURE, 'skill', 'proof-motion-judge', 'SKILL.md');
const SKILL_NAME = 'proof-motion-judge';

interface SessionJson {
  argv: string[];
  cwd: string;
  session_id: string;
  dispatches: {
    skill: string;
    handoff_path: string;
    agent_id: string;
    child_transcript_path: string;
    dispatched_at: string;
    stopped_at: string;
  }[];
}

interface Case { name: 'acceptable' | 'unacceptable'; verdict: 'acceptable' | 'unacceptable' }
const CASES: Case[] = [
  { name: 'acceptable', verdict: 'acceptable' },
  { name: 'unacceptable', verdict: 'unacceptable' },
];

function readJson<T>(abs: string): T {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as T;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'child-transcript.jsonl'), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function skillPin(): { model: string; effort: string } {
  const fm = extractFrontmatter(fs.readFileSync(SKILL_MD, 'utf8')) as { model?: string; effort?: string } | null;
  return { model: fm?.model ?? '', effort: fm?.effort ?? '' };
}

describe('motion-probe-judgment recordings', () => {
  test('fixture skill pins the required child tier', () => {
    expect(skillPin()).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' });
  });

  for (const c of CASES) {
    describe(c.name + ' recording', () => {
      const rec = path.join(RECORDINGS, c.name);
      const session = readJson<SessionJson>(path.join(rec, 'session.json'));

      test('carries the expected artifacts and one ' + SKILL_NAME + ' dispatch', () => {
        for (const name of ['meta.json', 'session.json', 'child-transcript.jsonl', 'handoff.json', 'verdict.json', 'README.md']) {
          expect(fs.existsSync(path.join(rec, name)), name).toBe(true);
        }
        expect(session.dispatches.length).toBe(1);
        expect(session.dispatches[0].skill).toBe(SKILL_NAME);
      });

      test('judged verdict is ' + c.verdict, () => {
        const verdict = readJson<{ verdict?: unknown; reasons?: unknown }>(path.join(rec, 'verdict.json'));
        expect(verdict.verdict).toBe(c.verdict);
        expect(Array.isArray(verdict.reasons) && verdict.reasons.length > 0).toBe(true);
      });

      test('meta binds the capture command, model and source revision', () => {
        const meta = readJson<{
          model?: unknown; effort?: unknown; child_models?: unknown; argv?: unknown;
          captured_at?: unknown; leaf_revision?: unknown; consumer?: unknown;
          session_id?: unknown; expected_verdict?: unknown;
        }>(path.join(rec, 'meta.json'));
        expect(meta.model).toBe('claude-sonnet-5-5');
        expect(meta.effort).toBe('medium');
        expect(meta.child_models).toEqual(['claude-sonnet-5-5']);
        expect(meta.argv).toEqual(session.argv);
        expect(meta.session_id).toBe(session.session_id);
        expect(meta.expected_verdict).toBe(c.verdict);
        for (const key of ['captured_at', 'leaf_revision', 'consumer'] as const) {
          expect(typeof meta[key] === 'string' && (meta[key] as string).length > 0, key).toBe(true);
        }
        expect(session.argv).toContain('claude');
        expect(session.argv).toContain('--allowedTools');
        expect(session.argv).toContain('Skill');
      });

      test('child transcript has assistant entries and matches the tier pin', () => {
        const entries = transcriptEntries(rec);
        expect(entries.some((e) => e.type === 'assistant')).toBe(true);
        const dispatch = session.dispatches[0];
        const tier = checkChildTier(
          dispatch,
          { path: dispatch.child_transcript_path, entries },
          skillPin(),
        );
        expect(tier.pass, tier.failure ?? '').toBe(true);
      });

      test('prompt record names the judged record and verdict paths', () => {
        const handoff = readJson<{ skill?: unknown; args?: unknown; expected_verdict?: unknown }>(
          path.join(rec, 'handoff.json'),
        );
        expect(handoff.skill).toBe(SKILL_NAME);
        expect(handoff.expected_verdict).toBe(c.verdict);
        expect(String(handoff.args)).toContain('record.json');
        expect(String(handoff.args)).toContain('verdict.json');
      });
    });
  }
});
