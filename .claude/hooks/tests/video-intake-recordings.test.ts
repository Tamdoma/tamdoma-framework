/**
 * video-intake recordings replay test (U6: C10 replay + judge seam).
 *
 * Replays the committed recordings of three real 'claude -p' sessions under
 * .claude/hooks/tests/fixtures/video-intake/recordings/:
 *   role-run            - a forked proof-video-role child read the fixture
 *     brief and wrote role-record.json (hero loop -> background, owner
 *     interview -> content, unresolved promo -> uncertain; uncertain is the
 *     role that keeps the audio recipe at intake).
 *   quality-acceptable  - a forked proof-video-judge child compared a CRF 20
 *     output against its source and judged it acceptable.
 *   quality-degraded    - same source re-encoded at CRF 45, judged
 *     unacceptable.
 * Asserts per-recording artifacts, session dispatches, meta bindings (model,
 * effort, child models, capture argv, session_id, captured_at,
 * leaf_revision, consumer, expected outcome), the child tier pin via
 * checkChildTier, verdict values, and the judgment record's source/output
 * sha256 bindings matching meta.json. Then binds the recordings to the
 * optimizer path: runVideoIntake on a generated 1s lavfi source is driven by
 * a judge replaying each recorded verdict.json, and the map entry carries
 * the recorded verdict under quality_judgment (acceptable produces an
 * entry; unacceptable holds the use with no output).
 * Pure replay: no network, no claude spawn.
 */

import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as os from 'node:os';
import * as path from 'node:path';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import {
  MANAGED_VIDEOS_REL,
  SOURCE_VIDEOS_REL,
  VIDEO_USES_REL,
  runVideoIntake,
  type QualityJudgment
} from '../../skills/_shared/scripts/video-intake-optimizer';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FIXTURE = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'video-intake');
const RECORDINGS = path.join(FIXTURE, 'recordings');
const SKILL_DIR = path.join(FIXTURE, 'skill');

const require_ = createRequire(import.meta.url);
const FFMPEG = require_('ffmpeg-static') as string;

const EXPECTED_ROLES = {
  'use-hero-loop': 'background',
  'use-owner-interview': 'content',
  'use-promo': 'uncertain'
} as const;

interface RecCase {
  name: string;
  skill: string;
  artifacts: string[];
  outcomeField: 'expected_roles' | 'expected_verdict';
  expected: unknown;
}

const CASES: RecCase[] = [
  {
    name: 'role-run',
    skill: 'proof-video-role',
    artifacts: ['role-record.json'],
    outcomeField: 'expected_roles',
    expected: EXPECTED_ROLES
  },
  {
    name: 'quality-acceptable',
    skill: 'proof-video-judge',
    artifacts: ['verdict.json', 'judgment-record.json'],
    outcomeField: 'expected_verdict',
    expected: 'acceptable'
  },
  {
    name: 'quality-degraded',
    skill: 'proof-video-judge',
    artifacts: ['verdict.json', 'judgment-record.json'],
    outcomeField: 'expected_verdict',
    expected: 'unacceptable'
  }
];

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

interface MetaJson {
  model?: unknown;
  effort?: unknown;
  child_models?: unknown;
  argv?: unknown;
  captured_at?: unknown;
  leaf_revision?: unknown;
  consumer?: unknown;
  session_id?: unknown;
  expected_roles?: unknown;
  expected_verdict?: unknown;
  source?: unknown;
  source_sha256?: unknown;
  output?: unknown;
  output_sha256?: unknown;
}

function readJson<T>(abs: string): T {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as T;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'child-transcript.jsonl'), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function skillPin(skill: string): { model: string; effort: string } {
  const fm = extractFrontmatter(fs.readFileSync(path.join(SKILL_DIR, skill, 'SKILL.md'), 'utf8')) as
    { model?: string; effort?: string } | null;
  return { model: fm?.model ?? '', effort: fm?.effort ?? '' };
}

describe('video-intake recordings', () => {
  for (const skill of ['proof-video-role', 'proof-video-judge']) {
    test('fixture skill ' + skill + ' pins the required child tier', () => {
      expect(skillPin(skill)).toEqual({ model: 'claude-sonnet-5-5', effort: 'medium' });
    });
  }

  for (const c of CASES) {
    describe(c.name + ' recording', () => {
      const rec = path.join(RECORDINGS, c.name);
      const session = readJson<SessionJson>(path.join(rec, 'session.json'));

      test('carries the expected artifacts and one ' + c.skill + ' dispatch', () => {
        for (const name of ['meta.json', 'session.json', 'child-transcript.jsonl', 'handoff.json', 'README.md', ...c.artifacts]) {
          expect(fs.existsSync(path.join(rec, name)), name).toBe(true);
        }
        expect(session.dispatches.length).toBe(1);
        expect(session.dispatches[0].skill).toBe(c.skill);
      });

      test('meta binds the capture command, model, tier and expected outcome', () => {
        const meta = readJson<MetaJson>(path.join(rec, 'meta.json'));
        expect(meta.model).toBe('claude-sonnet-5-5');
        expect(meta.effort).toBe('medium');
        expect(meta.child_models).toEqual(['claude-sonnet-5-5']);
        expect(meta.argv).toEqual(session.argv);
        expect(meta.session_id).toBe(session.session_id);
        expect(meta[c.outcomeField]).toEqual(c.expected);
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
          skillPin(c.skill),
        );
        expect(tier.pass, tier.failure ?? '').toBe(true);
      });
    });
  }

  describe('role-run recording', () => {
    const rec = path.join(RECORDINGS, 'role-run');

    test('role-record maps the declared uses; the uncertain use keeps audio eligibility', () => {
      const record = readJson<{ uses?: { use_id?: unknown; role?: unknown }[] }>(
        path.join(rec, 'role-record.json'),
      );
      const got = new Map<string, unknown>();
      for (const u of record.uses ?? []) {
        if (typeof u.use_id === 'string') got.set(u.use_id, u.role);
      }
      expect(Object.fromEntries(got)).toEqual(EXPECTED_ROLES);
      // 'uncertain' selects the audio-keeping recipe at intake (unlike
      // 'background' which strips sound), so it stays media-eligible.
      expect(got.get('use-promo')).toBe('uncertain');
      expect(got.get('use-promo')).not.toBe('background');
    });

    test('handoff names the fixture brief and role record paths', () => {
      const handoff = readJson<{ skill?: unknown; args?: unknown }>(path.join(rec, 'handoff.json'));
      expect(handoff.skill).toBe('proof-video-role');
      expect(String(handoff.args)).toContain('fixture-brief.md');
      expect(String(handoff.args)).toContain('role-record.json');
    });
  });

  for (const c of CASES.filter((x) => x.skill === 'proof-video-judge')) {
    describe(c.name + ' recording', () => {
      const rec = path.join(RECORDINGS, c.name);
      const meta = readJson<MetaJson>(path.join(rec, 'meta.json'));

      test('recorded verdict is ' + String(c.expected), () => {
        const verdict = readJson<{ verdict?: unknown; reasons?: unknown }>(path.join(rec, 'verdict.json'));
        expect(verdict.verdict).toBe(c.expected);
        expect(Array.isArray(verdict.reasons) && verdict.reasons.length > 0).toBe(true);
      });

      test('judgment record binds source and output sha256 and echoes the verdict', () => {
        const record = readJson<{
          compared?: {
            source?: { path?: unknown; sha256?: unknown };
            output?: { path?: unknown; sha256?: unknown };
          };
          method?: unknown;
          frames?: { timestamp?: unknown; source_frame?: unknown; output_frame?: unknown }[];
          verdict?: unknown;
          reasons?: unknown;
        }>(path.join(rec, 'judgment-record.json'));
        expect(record.compared?.source?.path).toBe(meta.source);
        expect(record.compared?.source?.sha256).toBe(meta.source_sha256);
        expect(record.compared?.output?.path).toBe(meta.output);
        expect(record.compared?.output?.sha256).toBe(meta.output_sha256);
        for (const key of ['source_sha256', 'output_sha256'] as const) {
          expect(typeof meta[key] === 'string' && /^[0-9a-f]{64}$/.test(meta[key] as string), key).toBe(true);
        }
        expect(typeof record.method === 'string' && record.method.length > 0).toBe(true);
        const frames = Array.isArray(record.frames) ? record.frames : [];
        expect(frames.length).toBeGreaterThan(0);
        for (const f of frames) {
          expect(typeof f.timestamp === 'number' && typeof f.source_frame === 'string' && typeof f.output_frame === 'string').toBe(true);
        }
        const verdict = readJson<{ verdict?: unknown; reasons?: unknown }>(path.join(rec, 'verdict.json'));
        expect(record.verdict).toBe(verdict.verdict);
        expect(record.reasons).toEqual(verdict.reasons);
      });
    });
  }

  describe('judge seam replays the recorded verdicts', () => {
    // AC4: runVideoIntake on a generated 1s source, judge returning the
    // recorded verdict.json. 'uncertain' role keeps the audio, so the
    // acceptable path exercises the listening-review cycle too.
    const makeSpecRoot = (): string => {
      const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'video-intake-replay-'));
      const srcAbs = path.join(specRoot, SOURCE_VIDEOS_REL, 'clip.mp4');
      fs.mkdirSync(path.dirname(srcAbs), { recursive: true });
      const gen = spawnSync(FFMPEG, [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'lavfi', '-i', 'testsrc2=duration=1:size=320x240',
        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1',
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', srcAbs
      ], { encoding: 'utf8' });
      expect(gen.status, gen.stderr).toBe(0);
      fs.mkdirSync(path.dirname(path.join(specRoot, VIDEO_USES_REL)), { recursive: true });
      return specRoot;
    };

    const replayedJudge = (recName: string) => (): QualityJudgment =>
      readJson<QualityJudgment>(path.join(RECORDINGS, recName, 'verdict.json'));

    // The review hold reason carries the produced revisions; a bound review
    // is written against them for pass two, mirroring the real review cycle.
    const REVIEW_RE = /video revision ([0-9a-f]{64}), caption revision (\S+)\)/;
    const writeUses = (specRoot: string, decl: Record<string, unknown>): void => {
      fs.writeFileSync(path.join(specRoot, VIDEO_USES_REL), JSON.stringify(decl));
    };
    const walkFiles = (dir: string): string[] => {
      const out: string[] = [];
      if (!fs.existsSync(dir)) return out;
      const walk = (d: string): void => {
        for (const name of fs.readdirSync(d)) {
          const abs = path.join(d, name);
          if (fs.statSync(abs).isDirectory()) walk(abs);
          else out.push(path.relative(dir, abs).split(path.sep).join('/'));
        }
      };
      walk(dir);
      return out.sort();
    };
    const BASE_USE: Record<string, unknown> = {
      use_id: 'clip',
      source_path: SOURCE_VIDEOS_REL + '/clip.mp4',
      role: 'uncertain',
      captions: [],
      text_alternative: 'Replay clip'
    };

    test('quality-acceptable verdict produces a map entry carrying the recording', async () => {
      const specRoot = makeSpecRoot();
      const judge = replayedJudge('quality-acceptable');
      writeUses(specRoot, { uses: [BASE_USE] });
      // Pass one holds for the missing listening review; its reason carries
      // the revisions a bound review is written against for pass two.
      const first = (await runVideoIntake(specRoot, { judge })).map;
      expect(first.uses).toHaveLength(0);
      const m = REVIEW_RE.exec(first.holds.find((h) => h.use_id === 'clip')!.reason)!;
      writeUses(specRoot, {
        uses: [{
          ...BASE_USE,
          listening_review: {
            reviewer: 'op', audio_track: '0:a:0', video_revision: m[1], caption_revision: m[2],
            speech_or_meaningful_sound: true, captions_cover_whole_track: true, date: '2026-10-09'
          }
        }]
      });
      const result = await runVideoIntake(specRoot, { judge });
      expect(result.produced).toBe(1);
      expect(result.held).toBe(0);
      const entry = result.map.uses[0];
      expect(entry.quality_judgment.verdict).toBe('acceptable');
      expect(entry.quality_judgment.reasons).toEqual(
        readJson<{ reasons: string[] }>(path.join(RECORDINGS, 'quality-acceptable', 'verdict.json')).reasons
      );
      expect(fs.existsSync(path.join(specRoot, entry.output_path))).toBe(true);
    }, { timeout: 300000 });

    test('quality-degraded verdict holds the use and no output remains', async () => {
      const specRoot = makeSpecRoot();
      writeUses(specRoot, { uses: [BASE_USE] });
      const result = await runVideoIntake(specRoot, { judge: replayedJudge('quality-degraded') });
      expect(result.produced).toBe(0);
      const hold = result.map.holds.find((h) => h.use_id === 'clip');
      expect(hold).toBeDefined();
      expect(hold!.reason).toContain('unacceptable');
      // Rejected outputs stay on disk as retained reviewable candidates
      // (B-F4), so the operator can inspect what was refused.
      expect(hold!.candidate).toBeDefined();
      expect(walkFiles(path.join(specRoot, MANAGED_VIDEOS_REL))).toEqual([
        hold!.candidate!.output_path.slice(MANAGED_VIDEOS_REL.length + 1)
      ]);
    }, { timeout: 300000 });
  });
});
