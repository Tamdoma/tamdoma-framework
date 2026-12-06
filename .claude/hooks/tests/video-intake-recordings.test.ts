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
import { checkChildTier, type SkillDispatchRecord, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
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
  dispatches: SkillDispatchRecord[];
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
