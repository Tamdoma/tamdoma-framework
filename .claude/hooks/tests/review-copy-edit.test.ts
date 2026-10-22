/**
 * review-copy-edit.test.ts
 *
 * Proves write-review-copy's preservation check per lane on copies of the
 * real stage-4 recordings: record then check is clean on unchanged copy and
 * after a prose-only edit, and one deliberate structural break per lane
 * yields a REVIEW_EDIT_FINDING line with exit 1.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

const repoRoot: string = path.resolve(__dirname, '../../..');
const script: string = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const fixtures: string = path.join(__dirname, 'fixtures/client-voice-spine');
const tmpDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'review-copy-edit-'));

afterAll(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

type Lane = 'website' | 'landing' | 'pitch' | 'satellite';
type Run = { code: number; stdout: string; stderr: string };
type Edit = { file: string; from: string; to: string };
type LaneCase = {
  lane: Lane;
  place: (dir: string) => string;
  prose: (target: string) => Edit;
  brk: (target: string) => Edit;
  finding: string;
};

const run = (args: string[]): Run => {
  const proc = Bun.spawnSync(['bun', script, ...args], { cwd: repoRoot });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
};

const applyEdit = (edit: Edit): void => {
  const text: string = fs.readFileSync(edit.file, 'utf8');
  expect(text.includes(edit.from)).toBe(true);
  fs.writeFileSync(edit.file, text.replace(edit.from, edit.to));
};

const websiteSrc: string = path.join(fixtures, 'website/refine/artifacts/workspaces/website/deliverables/writing/pages/hollow-brook');
const landingSrc: string = path.join(fixtures, 'landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review');
const pitchSrc: string = path.join(fixtures, 'recordings/stage-4-pitch/accept/output/pitch-copy.json');
const satelliteSrc: string = path.join(fixtures, 'satellite-write/recording');

const pitchEdit = (target: string, mutate: (doc: { sections: Record<string, string>[] }) => void): Edit => {
  const from: string = fs.readFileSync(target, 'utf8');
  const doc = JSON.parse(from) as { sections: Record<string, string>[] };
  mutate(doc);
  return { file: target, from, to: JSON.stringify(doc, null, 2) };
};

const cases: LaneCase[] = [
  {
    lane: 'website',
    place: (dir) => {
      fs.cpSync(websiteSrc, dir, { recursive: true });
      return dir;
    },
    prose: (target) => ({
      file: path.join(target, 'core-pages/homepage.md'),
      from: 'Your hour is your hour. A licensed physical therapist works with you for all of it.',
      to: 'Your hour belongs to you. A licensed physical therapist works with you for all of it.',
    }),
    brk: (target) => ({
      file: path.join(target, 'core-pages/homepage.md'),
      from: 'Self-pay is $145 per visit',
      to: 'Self-pay is $150 per visit',
    }),
    finding: 'REVIEW_EDIT_FINDING approved_text_changed core-pages/homepage.md',
  },
  {
    lane: 'landing',
    place: (dir) => {
      fs.cpSync(landingSrc, dir, { recursive: true });
      return dir;
    },
    prose: (target) => ({
      file: path.join(target, 'landing-page.md'),
      from: "It's Sunday night. The restaurant is closed, you're tired, and you're still doing the books.",
      to: "It's Sunday night. The restaurant is closed, you're tired, and you are still doing the books.",
    }),
    brk: (target) => ({
      file: path.join(target, 'landing-page.md'),
      from: '**Page Title:** Free Month-End Close Review for Independent Restaurants',
      to: '**Page Title:** Free Close Review for Independent Restaurants',
    }),
    finding: 'REVIEW_EDIT_FINDING page_title_changed landing-page.md',
  },
  {
    lane: 'pitch',
    place: (dir) => {
      fs.mkdirSync(dir, { recursive: true });
      const target: string = path.join(dir, 'pitch-copy.json');
      fs.copyFileSync(pitchSrc, target);
      return target;
    },
    prose: (target) => pitchEdit(target, (doc) => {
      doc.sections[0].body = `${doc.sections[0].body} One more plain sentence.`;
    }),
    brk: (target) => pitchEdit(target, (doc) => {
      doc.sections[0].clip_kind = 'outro';
    }),
    finding: 'REVIEW_EDIT_FINDING structured_field_changed pitch-copy.json',
  },
  {
    lane: 'satellite',
    place: (dir) => {
      for (const sub of ['bodies', 'pages']) {
        fs.cpSync(path.join(satelliteSrc, sub), path.join(dir, 'site-1/04-content', sub), { recursive: true });
      }
      return dir;
    },
    prose: (target) => ({
      file: path.join(target, 'site-1/04-content/bodies/home.body.md'),
      from: 'I walk the routes I write about, read town and county parks pages, and quote clinicians only from their published material.',
      to: 'I walk every route before I write about it, read the town and county parks pages, and quote clinicians only from their published material.',
    }),
    brk: (target) => ({
      file: path.join(target, 'site-1/04-content/bodies/home.body.md'),
      from: '[[BODY_LINK_HOST]] is one physical therapy practice a reader could ask.',
      to: 'A physical therapy practice a reader could ask is one option.'
    }),
    finding: 'REVIEW_EDIT_FINDING link_sentinel_changed site-1/bodies/home',
  },
];

describe('check-review-edit', () => {
  for (const c of cases) {
    describe(c.lane, () => {
      test('unchanged copy and a prose-only edit are clean', () => {
        const target: string = c.place(path.join(tmpDir, `${c.lane}-clean`));
        const before: string = path.join(tmpDir, `${c.lane}-clean.before.json`);
        expect(run(['record', c.lane, target, before]).code).toBe(0);
        const unchanged: Run = run(['check', c.lane, target, before]);
        expect(unchanged).toMatchObject({ code: 0, stdout: '' });
        applyEdit(c.prose(target));
        const edited: Run = run(['check', c.lane, target, before]);
        expect(edited).toMatchObject({ code: 0, stdout: '' });
      });

      test('a structural break yields a finding', () => {
        const target: string = c.place(path.join(tmpDir, `${c.lane}-break`));
        const before: string = path.join(tmpDir, `${c.lane}-break.before.json`);
        expect(run(['record', c.lane, target, before]).code).toBe(0);
        applyEdit(c.brk(target));
        const broken: Run = run(['check', c.lane, target, before]);
        expect(broken.code).toBe(1);
        expect(broken.stdout).toContain(c.finding);
      });
    });
  }
});
