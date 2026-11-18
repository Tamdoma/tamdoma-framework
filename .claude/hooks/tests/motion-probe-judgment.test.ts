/**
 * motion-probe-judgment replay test (U3, criterion 10)
 *
 * Replays the committed recordings of two real 'claude -p' judgment sessions:
 * .claude/hooks/tests/fixtures/motion-probe-judgment/recordings/{acceptable,
 * unacceptable}/. In each, a Sonnet 5.5 forked child ran the positional skill
 * proof-motion-judge over one real fixture page: the child runs the product
 * probe, binds the generated motion-probe-v1 record to the page bytes, and
 * judges it under the shipped rendered-variant-review instructions, then
 * wrote verdict.json. Asserts the verdict values, recording metadata (model,
 * source revision, argv = capture command), a non-empty assistant transcript,
 * the child tier pin (claude-sonnet-5-5 / medium) via checkChildTier, and
 * page-to-probe-to-verdict provenance: the committed page bytes hash to the
 * committed map's artifact sha, the child-generated probe record binds that
 * same artifact, and the transcript shows the shipped review instructions
 * read and the product probe run. Pure replay: no network, no claude spawn.
 */

import { createHash } from 'crypto';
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
    session_id: string;
    skill: string;
    handoff_path: string;
    tool_use_id: string;
    agent_id: string;
    child_transcript_path: string;
    dispatched_at: string;
    stopped_at: string;
  }[];
}

interface Case { name: 'acceptable' | 'unacceptable'; verdict: 'acceptable' | 'unacceptable'; page: string; map: string }
const CASES: Case[] = [
  { name: 'acceptable', verdict: 'acceptable', page: 'acceptable.html', map: 'acceptable-map.json' },
  { name: 'unacceptable', verdict: 'unacceptable', page: 'unacceptable.html', map: 'unacceptable-map.json' },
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
        for (const name of ['meta.json', 'session.json', 'child-transcript.jsonl', 'handoff.json', 'verdict.json', 'probe-record.json', 'README.md']) {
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

      test('prompt record names the judged page, map, record and verdict paths', () => {
        const handoff = readJson<{ skill?: unknown; args?: unknown; expected_verdict?: unknown }>(
          path.join(rec, 'handoff.json'),
        );
        expect(handoff.skill).toBe(SKILL_NAME);
        expect(handoff.expected_verdict).toBe(c.verdict);
        expect(String(handoff.args)).toContain(c.page);
        expect(String(handoff.args)).toContain(c.map);
        expect(String(handoff.args)).toContain('record.json');
        expect(String(handoff.args)).toContain('verdict.json');
      });

      test('committed map binds the committed page bytes', () => {
        const pageBytes = fs.readFileSync(path.join(FIXTURE, 'pages', c.page));
        const sha = createHash('sha256').update(pageBytes).digest('hex');
        const map = readJson<{ schema?: unknown; artifact?: { path?: unknown; sha256?: unknown }; items?: unknown }>(
          path.join(FIXTURE, 'maps', c.map),
        );
        expect(map.schema).toBe('motion-probe-map-v1');
        expect(map.artifact?.path).toBe(c.page);
        expect(map.artifact?.sha256).toBe(sha);
      });

      test('generated probe record binds the same artifact and covers the map', () => {
        const map = readJson<{ artifact?: { path?: unknown; sha256?: unknown }; items?: Array<{ id?: unknown; unmapped?: unknown }> }>(
          path.join(FIXTURE, 'maps', c.map),
        );
        const record = readJson<{ schema?: unknown; artifact?: { path?: unknown; sha256?: unknown }; items?: Array<{ id?: unknown; status?: unknown }> }>(
          path.join(rec, 'probe-record.json'),
        );
        expect(record.schema).toBe('motion-probe-v1');
        expect(record.artifact).toEqual(map.artifact);
        for (const item of map.items ?? []) {
          if (item.unmapped === true) continue;
          const recorded = (record.items ?? []).find((r) => r.id === item.id);
          expect(recorded, 'map item ' + item.id).toBeDefined();
          expect(typeof recorded?.status === 'string', 'map item ' + item.id).toBe(true);
          if (typeof recorded?.status !== 'string') throw new Error('map item ' + item.id + ' status is not a string');
          expect(['visible', 'not_visible', 'unknown', 'control_no_effect']).toContain(recorded.status);
        }
      });

      test('transcript shows the shipped instructions read and the product probe run', () => {
        const raw = fs.readFileSync(path.join(rec, 'child-transcript.jsonl'), 'utf8');
        expect(raw).toContain('rendered-variant-review.md');
        expect(raw).toContain('kit/scripts/lib/motion-probe.mjs');
      });
    });
  }
});
