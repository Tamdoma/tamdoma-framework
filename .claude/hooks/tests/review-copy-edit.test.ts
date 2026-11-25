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
import {
  resetRepoRootCache,
  setRepoRootOverride,
} from '../../skills/_shared/libraries/repo-paths';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  injectClientLink,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
  type AnchorJudgment,
} from '../../skills/write-satellite-content/scripts/content-weaver-contract';
import { main as assembleMain } from '../../skills/write-satellite-content/scripts/assemble-page';
import { runMain } from '../../skills/write-satellite-content/test/run-in-process';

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

/**
 * copy-review-record criteria 1-3: the seal writes entries at the assembled
 * body hashes for every in-scope page (edited or not) and leaves outside
 * entries unchanged; each refusal writes nothing and exits non-zero; the
 * reader returns exactly the pages whose current body hash has no matching
 * entry. Fixtures are synthetic networks published by real assemble-page
 * runs, reviewed by real check-review-edit record/check runs.
 */

const sealScript: string = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/seal-copy-review.ts');

const sealProjects: TempProjectRoot[] = [];
afterAll(() => {
  for (const project of sealProjects.splice(0)) project.cleanup();
  setRepoRootOverride('');
  resetRepoRootCache();
});

const SEAL_CLIENT = {
  url: 'https://client.example/',
  anchor_type: 'branded',
  anchor_text: 'Client Home',
};

// The fields prepare-briefs emits on every brief; a fixture feeding real
// assemble must carry them under the page-brief schema (same recipe as
// body-binding.test.ts).
const SEAL_BRIEF_DIRECTION = {
  direction: {
    reader_purpose: 'A Tucson homeowner comparing plumbing work gets a grounded answer.',
    required_facts: ['the named Tucson conditions'],
    section_intents: ['open on the reader problem', 'show the evidence', 'close on the next step'],
  },
  tone_of_voice: 'Fixture Journal sounds steady and plain.',
  temperament: 'neutral',
  writing_instructions: 'Write as Fixture Journal: favor grounded explanations and concrete details.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    clause_depth_target: 2,
  },
};

function sealWrite(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function sealWriteJson(file: string, value: unknown): void {
  sealWrite(file, JSON.stringify(value, null, 2) + '\n');
}

interface SealNetwork {
  project: TempProjectRoot;
  root: string;
  networkId: string;
  networkRoot: string;
  contentDir: string;
  beforePath: string;
  logPath: string;
  handoffPath: string;
}

function sealJudgments(finalBody: string): AnchorJudgment[] {
  return bodyLinks(finalBody).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
  }));
}

// The judged hash for a session body assembled under this brief: the body
// the page file will carry, computed exactly the way the sibling binding
// fixture computes it before assemble rewrites the draft.
function sealPageBody(sessionBody: string, slug: string): string {
  const linked = injectClientLink(sessionBody, {
    slug,
    page_kind: 'article',
    client_link: { ...SEAL_CLIENT, position: 'body' },
    cross_links: [],
  });
  return parseMarkdownDocument(serializeMarkdownDocument({ slug }, linked.body)).body;
}

function sealBrief(slug: string): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: 'site-1',
    slug,
    page_kind: 'article',
    url_path: '/' + slug,
    title: 'Notes on ' + slug,
    schema_payload_path: '02-schema/schema.json',
    client_link: { ...SEAL_CLIENT, position: 'body' },
    client_url: SEAL_CLIENT.url,
    dilutors: [{ url: 'https://gov.example/permits', title: 'Permit Guide' }],
    proper_noun_allowlist: ['Tucson'],
    provider_context: null,
    editorial_identity: {
      identity_id: 'ed-07',
      site_reason: 'Document how Tucson homeowners compare cooling contractors.',
      topic_focus: 'Residential cooling repair and maintenance',
      research_method: 'Permit records plus published provider pricing',
      voice: 'Measured technician-adjacent explainer',
    },
    ...SEAL_BRIEF_DIRECTION,
  };
}

function sealBody(slug: string): string {
  return [
    'Cold mornings strain old pipe joints in Tucson homes, and ' + slug + ' explains the first checks.',
    '',
    'See [the permit checklist](https://gov.example/permits) before starting any repair.',
    '',
    'Crews photograph each shutoff. ' + BODY_LINK_SENTINEL,
    '',
  ].join('\n');
}

// Publishes alpha, beta and gamma through real assemble runs on one temp
// network, then performs a review-shaped edit of alpha: record, a
// link-preserving body edit, judgment update, reassembly through the real
// assemble CLI, plus the DONE log and the review handoff. scoped controls
// whether record and the handoff carry unit ids for alpha+beta.
async function buildReviewedNetwork(scoped: boolean): Promise<SealNetwork> {
  const project: TempProjectRoot = createTempProjectRoot('copy-review-seal-');
  sealProjects.push(project);
  setRepoRootOverride(project.root);
  resetRepoRootCache();
  const networkId: string = 'copy-seal-' + project.root.replace(/[^a-z0-9]/g, '').slice(-10);
  const networkRoot: string = path.join(project.root, 'seo', 'satellite-network', networkId);
  const contentDir: string = path.join(networkRoot, 'site-1', '04-content');
  const beforePath: string = path.join(project.root, 'review.before.json');
  const logPath: string = path.join(project.root, 'review-log.md');
  const handoffPath: string = path.join(project.root, 'review-handoff.json');

  for (const slug of ['alpha', 'beta', 'gamma']) {
    const briefPath: string = path.join(contentDir, 'briefs', slug + '.json');
    const bodyPath: string = path.join(contentDir, 'bodies', slug + '.body.md');
    const sessionBody: string = sealBody(slug);
    const finalBody: string = sealPageBody(sessionBody, slug);
    sealWriteJson(briefPath, sealBrief(slug));
    sealWrite(bodyPath, sessionBody);
    sealWriteJson(path.join(contentDir, 'evidence', slug + '.json'), {
      _schema_version: '1.0.0',
      slug,
      meta_description: 'Practical notes on ' + slug + ' for Tucson homes.',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: sealJudgments(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
    });
    const published = await runMain(assembleMain, [briefPath, bodyPath], { repoRoot: project.root });
    expect(published.code, published.stdout + published.stderr).toBe(0);
  }

  // The review's Step 3 record, scoped or whole-lane.
  const recordArgs: string[] = ['record', 'satellite', networkRoot, beforePath];
  if (scoped) recordArgs.push('--units', 'site-1/alpha,site-1/beta');
  const recordRun = run(recordArgs);
  expect(recordRun.code, 'record exited ' + recordRun.code + ': ' + recordRun.stderr).toBe(0);

  // The review edit on alpha: prose changed, sentinel and link targets kept.
  const alphaBodyPath: string = path.join(contentDir, 'bodies', 'alpha.body.md');
  const editedBody: string = sealBody('alpha').replace(
    'Crews photograph each shutoff.',
    'Crews photograph and document each shutoff.',
  );
  sealWrite(alphaBodyPath, editedBody);
  const alphaFinal: string = sealPageBody(editedBody, 'alpha');
  const alphaEvidencePath: string = path.join(contentDir, 'evidence', 'alpha.json');
  const alphaDraft = JSON.parse(fs.readFileSync(alphaEvidencePath, 'utf8')) as Record<string, unknown>;
  sealWriteJson(alphaEvidencePath, {
    ...alphaDraft,
    anchor_judgments_body_sha256: sha256(alphaFinal),
    anchor_judgments: sealJudgments(alphaFinal),
    session_id: 'session-review',
    tool_use_id: 'toolu-review',
  });
  const reassembled = await runMain(
    assembleMain,
    [path.join(contentDir, 'briefs', 'alpha.json'), alphaBodyPath],
    { repoRoot: project.root },
  );
  expect(reassembled.code, reassembled.stdout + reassembled.stderr).toBe(0);
  expect(reassembled.stdout).toContain('ASSEMBLY_OK alpha');

  sealWrite(logPath, [
    '---',
    'skill: write-review-copy',
    'result: DONE',
    'coverage: complete',
    '---',
    '',
    '# Copy review: copy-seal satellite',
    '',
    '## Edits',
    '',
    '| page | lens | before | after | source | reason |',
    '|---|---|---|---|---|---|',
    '| site-1/bodies/alpha | sense | Crews photograph each shutoff. | Crews photograph and document each shutoff. | briefs/alpha.json | plain wording |',
    '',
    '## Approved-text conflicts',
    '',
    '| page | approved passage | conflicting record | reason |',
    '|---|---|---|---|',
    '',
    '## Handoff Notes',
    '',
    '- Completed: 2 pages reviewed, 1 edit made',
    '- Decisions: none',
    '- Open: none',
    '',
  ].join('\n'));
  sealWriteJson(handoffPath, {
    $schema: 'handoff-v1',
    id: 'review-satellite-seal-test',
    skill: 'write-review-copy',
    phase: 'content-review',
    inputs: scoped ? { unit_ids: ['site-1/alpha', 'site-1/beta'] } : {},
    outputs: { log_path: logPath },
  });
  return { project, root: project.root, networkId, networkRoot, contentDir, beforePath, logPath, handoffPath };
}

function runSeal(net: SealNetwork): Run {
  const proc = Bun.spawnSync(
    [process.execPath, sealScript, net.networkRoot, net.beforePath, net.logPath, net.handoffPath],
    { cwd: repoRoot },
  );
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function copyReviewRecord(net: SealNetwork): {
  entries: Record<string, { body_sha256: string; handoff_id: string; log_path: string }>;
} {
  return JSON.parse(fs.readFileSync(path.join(net.networkRoot, '00-network', 'copy-review.json'), 'utf8'));
}

// A pre-staged record with stale hashes on all three pages: schema-valid
// shape, contents that any correct seal must replace inside the scope and
// never touch outside it.
function prestageRecord(net: SealNetwork): void {
  sealWriteJson(path.join(net.networkRoot, '00-network', 'copy-review.json'), {
    _schema_version: '1.0.0',
    entries: {
      'site-1/alpha': { body_sha256: '1'.repeat(64), handoff_id: 'old-handoff', log_path: '/old/log.md' },
      'site-1/beta': { body_sha256: '2'.repeat(64), handoff_id: 'old-handoff', log_path: '/old/log.md' },
      'site-1/gamma': { body_sha256: '3'.repeat(64), handoff_id: 'old-handoff', log_path: '/old/log.md' },
    },
  });
}

function pageBodyHash(net: SealNetwork, slug: string): string {
  const pagePath: string = path.join(net.contentDir, 'pages', slug + '.md');
  return sha256(parseMarkdownDocument(fs.readFileSync(pagePath, 'utf8')).body);
}

describe('copy review seal', () => {
  test('a review run seals in-scope pages at their assembled hashes and leaves outside entries unchanged', async () => {
    const net: SealNetwork = await buildReviewedNetwork(true);
    prestageRecord(net);
    const sealed = runSeal(net);
    expect(sealed.code, sealed.stdout + sealed.stderr).toBe(0);
    expect(sealed.stdout).toContain('COPY_REVIEW_SEALED');

    const record = copyReviewRecord(net);
    for (const slug of ['alpha', 'beta']) {
      const key: string = 'site-1/' + slug;
      // Edited alpha and unedited beta both seal at the hash of the current
      // page file's body — the hash the review read, recomputed from disk.
      expect(record.entries[key].body_sha256).toBe(pageBodyHash(net, slug));
      expect(record.entries[key].handoff_id).toBe('review-satellite-seal-test');
      expect(record.entries[key].log_path).toBe(net.logPath);
    }
    // Gamma is outside the scope: its stale entry survives byte-for-byte.
    expect(record.entries['site-1/gamma']).toEqual({
      body_sha256: '3'.repeat(64),
      handoff_id: 'old-handoff',
      log_path: '/old/log.md',
    });
  });

  test('a handoff without unit_ids seals the whole lane', async () => {
    const net: SealNetwork = await buildReviewedNetwork(false);
    prestageRecord(net);
    const sealed = runSeal(net);
    expect(sealed.code, sealed.stdout + sealed.stderr).toBe(0);
    const record = copyReviewRecord(net);
    for (const slug of ['alpha', 'beta', 'gamma']) {
      expect(record.entries['site-1/' + slug].body_sha256).toBe(pageBodyHash(net, slug));
      expect(record.entries['site-1/' + slug].handoff_id).toBe('review-satellite-seal-test');
    }
  });
});

describe('copy review seal handoff paths', () => {
  // Live satellite handoffs carry canonical marker-rooted paths
  // ('/seo/...', '/.spec/...'), resolved relative to the repository root
  // per the handoff path contract. The seal must consume them: the lane's
  // Exit passes the handoff's own values verbatim.
  test('canonical marker-rooted paths seal exactly like native paths', async () => {
    const net: SealNetwork = await buildReviewedNetwork(true);
    prestageRecord(net);
    // The log and handoff live under the project's .spec tree, as live
    // handoffs do; the network root is the canonical '/seo/...' form of
    // outputs.deliverable_dir.
    const specDir: string = path.join(net.root, '.spec', 'workspaces', 'seo', 'logs', 'writing');
    fs.mkdirSync(specDir, { recursive: true });
    const specLog: string = path.join(specDir, 'review-log.md');
    const specHandoff: string = path.join(specDir, 'review-handoff.json');
    const specBefore: string = path.join(specDir, 'review.before.json');
    fs.copyFileSync(net.logPath, specLog);
    fs.copyFileSync(net.handoffPath, specHandoff);
    fs.copyFileSync(net.beforePath, specBefore);
    const canonicalRoot: string = net.networkRoot.slice(net.root.length);
    expect(canonicalRoot.startsWith('/seo/')).toBe(true);
    const proc = Bun.spawnSync(
      [
        process.execPath,
        sealScript,
        canonicalRoot,
        '/.spec/workspaces/seo/logs/writing/review.before.json',
        '/.spec/workspaces/seo/logs/writing/review-log.md',
        '/.spec/workspaces/seo/logs/writing/review-handoff.json',
      ],
      // Bun.spawnSync children inherit only the startup env snapshot, so
      // the mutated CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT must pass
      // explicitly for the seal to bind this temp project root.
      { cwd: repoRoot, env: { ...process.env } },
    );
    const stdout: string = proc.stdout.toString();
    const stderr: string = proc.stderr.toString();
    expect(proc.exitCode, 'canonical paths must seal: ' + stdout + stderr).toBe(0);
    expect(stdout).toContain('COPY_REVIEW_SEALED');
    const record = copyReviewRecord(net);
    expect(record.entries['site-1/alpha'].handoff_id).toBe('review-satellite-seal-test');
  });
});

describe('copy review seal refusals', () => {
  // Every case starts from the same passing review fixture and violates
  // exactly one condition; the criterion-1 test on the same fixture is the
  // passing baseline, so each refusal must key to its own violation.
  async function expectRefusal(
    mutate: (net: SealNetwork) => void,
    reason: string,
    scoped = true,
  ): Promise<SealNetwork> {
    const net: SealNetwork = await buildReviewedNetwork(scoped);
    prestageRecord(net);
    mutate(net);
    const before: string = fs.readFileSync(path.join(net.networkRoot, '00-network', 'copy-review.json'), 'utf8');
    const sealed = runSeal(net);
    expect(sealed.code, 'expected refusal: ' + sealed.stdout + sealed.stderr).not.toBe(0);
    expect(sealed.stderr + sealed.stdout).toContain('COPY_REVIEW_SEAL_REFUSED ' + reason);
    expect(fs.readFileSync(path.join(net.networkRoot, '00-network', 'copy-review.json'), 'utf8')).toBe(before);
    return net;
  }

  test('a failing check refuses and writes nothing', async () => {
    await expectRefusal((net) => {
      // The reviewer drops the sentinel and never reassembles: the check
      // reports link_sentinel_changed while evidence still passes.
      const alphaBodyPath: string = path.join(net.contentDir, 'bodies', 'alpha.body.md');
      const text: string = fs.readFileSync(alphaBodyPath, 'utf8');
      expect(text).toContain(BODY_LINK_SENTINEL);
      sealWrite(alphaBodyPath, text.replace(' ' + BODY_LINK_SENTINEL, ''));
    }, 'check_failed');
  });

  test('a review log that is not DONE refuses and writes nothing', async () => {
    await expectRefusal((net) => {
      const log: string = fs.readFileSync(net.logPath, 'utf8');
      sealWrite(net.logPath, log.replace('result: DONE', 'result: FAILED'));
    }, 'review_log_not_done');
  });

  test('a review log without complete coverage refuses and writes nothing', async () => {
    await expectRefusal((net) => {
      const log: string = fs.readFileSync(net.logPath, 'utf8');
      sealWrite(net.logPath, log.replace('coverage: complete', 'coverage:\n  residue:\n    - pages not reviewed'));
    }, 'review_log_not_done');
  });

  test('a page failing checkPageEvidence refuses and writes nothing', async () => {
    await expectRefusal((net) => {
      // A post-assembly page edit the evidence never covered: the page body
      // hash no longer matches the stamped generation.body_sha256.
      const alphaPagePath: string = path.join(net.contentDir, 'pages', 'alpha.md');
      sealWrite(alphaPagePath, fs.readFileSync(alphaPagePath, 'utf8') + '\nAn extra paragraph assembled outside the review.\n');
    }, 'evidence_check_failed');
  });

  test('a scope differing from the handoff unit_ids refuses and writes nothing', async () => {
    // Case 1: the handoff scopes the review but the before record was taken whole-lane.
    await expectRefusal((net) => {
      sealWriteJson(net.handoffPath, {
        ...JSON.parse(fs.readFileSync(net.handoffPath, 'utf8')),
        inputs: { unit_ids: ['site-1/alpha', 'site-1/beta'] },
      });
    }, 'scope_mismatch', false);
    // Case 2: the before record is scoped but the handoff carries no unit_ids.
    await expectRefusal((net) => {
      sealWriteJson(net.handoffPath, {
        ...JSON.parse(fs.readFileSync(net.handoffPath, 'utf8')),
        inputs: {},
      });
    }, 'scope_mismatch', true);
    // Case 3: both carry scopes and they differ.
    await expectRefusal((net) => {
      sealWriteJson(net.handoffPath, {
        ...JSON.parse(fs.readFileSync(net.handoffPath, 'utf8')),
        inputs: { unit_ids: ['site-1/alpha', 'site-1/gamma'] },
      });
    }, 'scope_mismatch', true);
  });

  test('scope equality is by set: repeated handoff ids never write out-of-scope entries', async () => {
    // Handoff unit_ids is a framework array and repeated items are legal.
    // The scope comparison is set equality, so [alpha, alpha] refuses
    // against the record scope [alpha, beta] and passes against [alpha];
    // in particular it must never seal beta.
    const mismatching: SealNetwork = await buildReviewedNetwork(true);
    prestageRecord(mismatching);
    const beforeMismatch: string = fs.readFileSync(
      path.join(mismatching.networkRoot, '00-network', 'copy-review.json'),
      'utf8',
    );
    sealWriteJson(mismatching.handoffPath, {
      ...JSON.parse(fs.readFileSync(mismatching.handoffPath, 'utf8')),
      inputs: { unit_ids: ['site-1/alpha', 'site-1/alpha'] },
    });
    const refused = runSeal(mismatching);
    expect(refused.code, 'repeated ids must not match a wider scope: ' + refused.stdout + refused.stderr).not.toBe(0);
    expect(refused.stderr + refused.stdout).toContain('COPY_REVIEW_SEAL_REFUSED scope_mismatch');
    expect(fs.readFileSync(path.join(mismatching.networkRoot, '00-network', 'copy-review.json'), 'utf8')).toBe(beforeMismatch);

    const equivalent: SealNetwork = await buildReviewedNetwork(false);
    prestageRecord(equivalent);
    // A one-unit scoped record: re-record with only alpha in scope.
    const scopedRecord = run(['record', 'satellite', equivalent.networkRoot, equivalent.beforePath, '--units', 'site-1/alpha']);
    expect(scopedRecord.code, scopedRecord.stderr).toBe(0);
    sealWriteJson(equivalent.handoffPath, {
      ...JSON.parse(fs.readFileSync(equivalent.handoffPath, 'utf8')),
      inputs: { unit_ids: ['site-1/alpha', 'site-1/alpha'] },
    });
    const accepted = runSeal(equivalent);
    expect(accepted.code, 'repeated ids must match their set-equal scope: ' + accepted.stdout + accepted.stderr).toBe(0);
    expect(accepted.stdout).toContain('COPY_REVIEW_SEALED');
  });

  test('with no record file the seal writes nothing, prints the no-record line and exits 0', async () => {
    const net: SealNetwork = await buildReviewedNetwork(true);
    const recordPath: string = path.join(net.networkRoot, '00-network', 'copy-review.json');
    expect(fs.existsSync(recordPath)).toBe(false);
    const sealed = runSeal(net);
    expect(sealed.code, sealed.stdout + sealed.stderr).toBe(0);
    expect(sealed.stdout).toContain('COPY_REVIEW_NO_RECORD');
    expect(fs.existsSync(recordPath)).toBe(false);
  });
});

describe('copy review reader', () => {
  test('returns exactly the reassembled page, not a meta-only change, a missing entry as due, no record without the file', async () => {
    // Seal the whole lane so every page starts covered, then break one
    // condition at a time on the same fixture.
    const net: SealNetwork = await buildReviewedNetwork(false);
    prestageRecord(net);
    const sealed = runSeal(net);
    expect(sealed.code, sealed.stdout + sealed.stderr).toBe(0);

    const { copyReviewDue } = await import('../../workspaces/seo/satellite-network/lib/copy-review');
    type Due = { kind: 'no-record' } | { kind: 'checked'; due: string[] };

    const clean = copyReviewDue(net.networkId, ['site-1']) as Due;
    expect(clean).toEqual({ kind: 'checked', due: [] });

    // Reassemble beta with a changed body: evidence and manifest rebind, so
    // only the page-file body hash can flag the review as due again.
    const betaBodyPath: string = path.join(net.contentDir, 'bodies', 'beta.body.md');
    const editedBody: string = sealBody('beta').replace('the first checks', 'the early checks');
    sealWrite(betaBodyPath, editedBody);
    const betaFinal: string = sealPageBody(editedBody, 'beta');
    const betaEvidencePath: string = path.join(net.contentDir, 'evidence', 'beta.json');
    const betaDraft = JSON.parse(fs.readFileSync(betaEvidencePath, 'utf8')) as Record<string, unknown>;
    sealWriteJson(betaEvidencePath, {
      ...betaDraft,
      anchor_judgments_body_sha256: sha256(betaFinal),
      anchor_judgments: sealJudgments(betaFinal),
    });
    const reassembled = await runMain(
      assembleMain,
      [path.join(net.contentDir, 'briefs', 'beta.json'), betaBodyPath],
      { repoRoot: net.root },
    );
    expect(reassembled.code, reassembled.stdout + reassembled.stderr).toBe(0);
    expect(copyReviewDue(net.networkId, ['site-1'])).toEqual({ kind: 'checked', due: ['site-1/beta'] });

    // Reseal beta, then change only the meta description in the page
    // frontmatter: the body hash is unchanged and the page stays covered.
    const resealed = runSeal(net);
    expect(resealed.code, resealed.stdout + resealed.stderr).toBe(0);
    const betaPagePath: string = path.join(net.contentDir, 'pages', 'beta.md');
    const pageText: string = fs.readFileSync(betaPagePath, 'utf8');
    expect(pageText).toContain('meta_description:');
    sealWrite(betaPagePath, pageText.replace(/meta_description: .*/, 'meta_description: A different description the review never read.'));
    expect(copyReviewDue(net.networkId, ['site-1'])).toEqual({ kind: 'checked', due: [] });

    // A page with no entry is due even when its file never changed.
    const recordPath: string = path.join(net.networkRoot, '00-network', 'copy-review.json');
    const record = copyReviewRecord(net);
    delete record.entries['site-1/gamma'];
    sealWriteJson(recordPath, { _schema_version: '1.0.0', entries: record.entries });
    expect(copyReviewDue(net.networkId, ['site-1'])).toEqual({ kind: 'checked', due: ['site-1/gamma'] });

    // With the file absent the answer is no-record, not all-due.
    fs.rmSync(recordPath);
    expect(copyReviewDue(net.networkId, ['site-1'])).toEqual({ kind: 'no-record' });
  });
});
