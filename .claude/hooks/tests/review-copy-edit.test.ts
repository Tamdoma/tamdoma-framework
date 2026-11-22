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
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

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
const websiteSpecSrc: string = path.join(fixtures, 'website/refine/artifacts/workspaces/website/context');
const businessSrc: string = path.join(fixtures, 'website/business');
const landingSrc: string = path.join(fixtures, 'landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review');
const pitchSrc: string = path.join(fixtures, 'recordings/stage-4-pitch/accept/output/pitch-copy.json');
const satelliteSrc: string = path.join(fixtures, 'satellite-write/recording');

const pitchEdit = (target: string, mutate: (doc: { sections: Record<string, string>[] }) => void): Edit => {
  const from: string = fs.readFileSync(target, 'utf8');
  const doc = JSON.parse(from) as { sections: Record<string, string>[] };
  mutate(doc);
  return { file: target, from, to: JSON.stringify(doc, null, 2) };
};

// review-edit-guards: the website record resolves manifest spec_path rows,
// .spec/shared/business and the workspace meta-mapping under the project
// root, so the website lane records inside a temp project carrying the
// recording's own context and business trees. No git init: record spawns from
// repoRoot, and a git checkout at CLAUDE_PROJECT_DIR differing from cwd's
// trips the detectRepoRoot guard. Other lanes resolve nothing under the env.
const websiteProjects: TempProjectRoot[] = [];
afterAll(() => {
  for (const project of websiteProjects.splice(0)) project.cleanup();
});

const placeWebsiteProject = (_dir?: string): string => {
  const project: TempProjectRoot = createTempProjectRoot('review-copy-edit-website-');
  websiteProjects.push(project);
  const root: string = project.root;
  fs.cpSync(websiteSpecSrc, path.join(root, '.spec/workspaces/website/context'), { recursive: true });
  fs.cpSync(businessSrc, path.join(root, '.spec/shared/business'), { recursive: true });
  const target: string = path.join(root, '.spec/workspaces/website/deliverables/writing/pages/hollow-brook');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(websiteSrc, target, { recursive: true });
  return target;
};

const cases: LaneCase[] = [
  {
    lane: 'website',
    place: placeWebsiteProject,
    prose: (target) => ({
      file: path.join(target, 'core-pages/homepage.md'),
      from: 'They tell you what is going on and what it will take.',
      to: 'They explain what is going on and what it will take.',
    }),
    brk: (target) => ({
      file: path.join(target, 'core-pages/homepage.md'),
      from: 'self-pay is $145 per visit',
      to: 'self-pay is $150 per visit',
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
      from: 'She walks the routes she writes about, reads town and county parks pages, and quotes clinicians only from their published material.',
      to: 'She walks the routes she writes about, reads the town and county parks pages, and quotes clinicians only from their published material.',
    }),
    brk: (target) => ({
      file: path.join(target, 'site-1/04-content/bodies/home.body.md'),
      from: '[[BODY_LINK_HOST]] is one name you could look into.',
      to: 'That clinic is one name you could look into.'
    }),
    finding: 'REVIEW_EDIT_FINDING link_sentinel_changed site-1/bodies/home',
  },
];

// inline-claim-credit (4a): the satellite lane compares the set of link
// targets plus the sentinel count. Inline moves, a second link to one target
// and records written with multiset link_targets all pass; losing a target's
// last occurrence still fails.
describe('satellite link-target set compare', () => {
  const place = (dir: string): string => {
    for (const sub of ['bodies', 'pages']) {
      fs.cpSync(path.join(satelliteSrc, sub), path.join(dir, 'site-1/04-content', sub), { recursive: true });
    }
    return dir;
  };

  test('a second inline link to a target already on the page passes; a dropped target fails', () => {
    const target: string = place(path.join(tmpDir, 'satellite-set'));
    const body = path.join(target, 'site-1/04-content/bodies/home.body.md');
    // Seed one inline target so the record holds a nonempty link set.
    applyEdit({
      file: body,
      from: '[[BODY_LINK_HOST]] is one name you could look into.',
      to: '[Hollow Brook Physical Therapy](https://hollowbrookpt.example/) is one name you could look into.',
    });
    const before: string = path.join(tmpDir, 'satellite-set.before.json');
    expect(run(['record', 'satellite', target, before]).code).toBe(0);
    applyEdit({
      file: body,
      from: 'She walks the routes she writes about, reads town and county parks pages, and quotes clinicians only from their published material.',
      to: 'She walks the routes she writes about, reads town and county parks pages, and quotes clinicians only from their published material. A second pointer to the [same clinic](https://hollowbrookpt.example/) stays fine.',
    });
    const duplicated: Run = run(['check', 'satellite', target, before]);
    expect(duplicated).toMatchObject({ code: 0, stdout: '' });
    // Retargeting that second link to a target absent from the record loses
    // the recorded set and gains one, so the check fails.
    applyEdit({
      file: body,
      from: 'A second pointer to the [same clinic](https://hollowbrookpt.example/) stays fine.',
      to: 'A second pointer to the [same clinic](https://unrecorded.example/x) stays fine.',
    });
    const retargeted: Run = run(['check', 'satellite', target, before]);
    expect(retargeted.code).toBe(1);
    expect(retargeted.stdout).toContain('REVIEW_EDIT_FINDING link_targets_changed site-1/bodies/home');
  });

  test('removing a page-level Source line while its link moves inline passes', () => {
    const target: string = place(path.join(tmpDir, 'satellite-move'));
    const body = path.join(target, 'site-1/04-content/bodies/home.body.md');
    // Give the body a page-level Source line for a fresh target, record, then
    // drop the line and re-link the same target inline.
    applyEdit({
      file: body,
      from: '[[BODY_LINK_HOST]] is one name you could look into.',
      to: '[[BODY_LINK_HOST]] is one name you could look into.\n\nSource: [Hollow Brook Physical Therapy](https://hollowbrookpt.example/), 2026-09-01',
    });
    const before: string = path.join(tmpDir, 'satellite-move.before.json');
    expect(run(['record', 'satellite', target, before]).code).toBe(0);
    applyEdit({
      file: body,
      from: 'Source: [Hollow Brook Physical Therapy](https://hollowbrookpt.example/), 2026-09-01',
      to: 'The clinic page stays on [Hollow Brook Physical Therapy](https://hollowbrookpt.example/).',
    });
    const moved: Run = run(['check', 'satellite', target, before]);
    expect(moved).toMatchObject({ code: 0, stdout: '' });
  });

  test('removing a target\'s last link fails with link_targets_changed', () => {
    const target: string = place(path.join(tmpDir, 'satellite-removed'));
    const body = path.join(target, 'site-1/04-content/bodies/home.body.md');
    applyEdit({
      file: body,
      from: '[[BODY_LINK_HOST]] is one name you could look into.',
      to: '[Hollow Brook Physical Therapy](https://hollowbrookpt.example/) is one name you could look into.',
    });
    const before: string = path.join(tmpDir, 'satellite-removed.before.json');
    expect(run(['record', 'satellite', target, before]).code).toBe(0);
    applyEdit({
      file: body,
      from: '[Hollow Brook Physical Therapy](https://hollowbrookpt.example/) is one name you could look into.',
      to: 'That clinic is one name you could look into.',
    });
    const removed: Run = run(['check', 'satellite', target, before]);
    expect(removed.code).toBe(1);
    expect(removed.stdout).toContain('REVIEW_EDIT_FINDING link_targets_changed site-1/bodies/home');
  });

  test('a before-record written with multiset link_targets is read correctly', () => {
    const target: string = place(path.join(tmpDir, 'satellite-legacy'));
    const body = path.join(target, 'site-1/04-content/bodies/home.body.md');
    applyEdit({
      file: body,
      from: '[[BODY_LINK_HOST]] is one name you could look into.',
      to: '[Hollow Brook Physical Therapy](https://hollowbrookpt.example/) is one name you could look into.',
    });
    const before: string = path.join(tmpDir, 'satellite-legacy.before.json');
    expect(run(['record', 'satellite', target, before]).code).toBe(0);
    // Duplicate one recorded target inside the record file: the multiset
    // shape the previous version wrote is normalized at compare time.
    const record = JSON.parse(fs.readFileSync(before, 'utf8')) as { pages: Record<string, { link_targets?: string[] }> };
    const homeBody = record.pages['site-1/bodies/home'];
    expect(homeBody.link_targets).toContain('https://hollowbrookpt.example/');
    homeBody.link_targets = [...homeBody.link_targets ?? [], 'https://hollowbrookpt.example/'].sort();
    fs.writeFileSync(before, JSON.stringify(record, null, 2) + '\n');
    const unchanged: Run = run(['check', 'satellite', target, before]);
    expect(unchanged).toMatchObject({ code: 0, stdout: '' });
  });
});

// review-suffix-promise: text after the METADATA delimiter is the writer's
// notes and nothing reads it, so the website record keeps no copy of it. An
// edit confined to a note value is clean; the delimiter line itself still
// counts.
describe('website metadata suffix', () => {
  const placeWebsite = placeWebsiteProject;

  test('an edit that changes only a writer note after the delimiter is clean', () => {
    const target: string = placeWebsite(path.join(tmpDir, 'website-notes'));
    const before: string = path.join(tmpDir, 'website-notes.before.json');
    expect(run(['record', 'website', target, before]).code).toBe(0);
    applyEdit({
      file: path.join(target, 'core-pages/homepage.md'),
      from: 'the other three services have no route and carry no link.',
      to: 'the other three services have no route yet and carry no link.',
    });
    const notes: Run = run(['check', 'website', target, before]);
    expect(notes).toMatchObject({ code: 0, stdout: '' });
  });

  test('a website page without its delimiter line is refused', () => {
    const target: string = placeWebsite(path.join(tmpDir, 'website-delimiter'));
    const before: string = path.join(tmpDir, 'website-delimiter.before.json');
    expect(run(['record', 'website', target, before]).code).toBe(0);
    applyEdit({
      file: path.join(target, 'core-pages/homepage.md'),
      from: '<!-- METADATA -->\n',
      to: '',
    });
    const missing: Run = run(['check', 'website', target, before]);
    expect(missing.code).toBe(1);
    expect(missing.stdout).toContain('REVIEW_EDIT_FINDING metadata_delimiter core-pages/homepage.md');
  });
});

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
