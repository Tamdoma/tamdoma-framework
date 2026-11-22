/**
 * website-rewrite.test.ts
 *
 * Replays the committed selected-page rewrite recording under
 * fixtures/client-voice-spine/website/rewrite/ (scripts/capture-website.ts
 * --case rewrite): a create run of the writer and extraction lanes, the
 * saved-source edits, then a rewrite of sports-injury and summit through both
 * lanes, with sha256 snapshots before and after. Between the writer sync and
 * the extraction rewrite the driver takes a post-sync snapshot, plants one
 * sentence from untouched pelvic-floor into selected sports-injury
 * (plants.json), and runs the write-review-copy route website review on the
 * writer dispatch set. The create half's extracted JSON carries a FIXTURE
 * finalize write-back (image-prop-wiring Step 5), and the rewrite syncs use
 * --units. The real batch-lane runs on
 * the recorded state in a temp repo. Only tokens and hashes are checked; no
 * prose is judged. A missing recording file fails the case.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { childEntries, sessionAt, sessionDirs, tierOf, websiteCaseDir, websiteRoot, type Pin } from './fixtures/client-voice-spine/replay';
import { plantRepeat } from './fixtures/client-voice-spine/scripts/capture-website';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';
import { createHash } from 'crypto';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const BATCH_LANE: string = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const REC: string = websiteCaseDir('rewrite');
const INPUTS: string = path.join(websiteRoot, 'inputs');
const PIN: Pin = { model: 'claude-sonnet-5-5', effort: 'high' };
const REVIEW_PIN: Pin = { model: 'claude-opus-5-5', effort: 'medium' };
const REVIEW_SKILL = 'write-review-copy';
const VALIDATE_HANDOFF: string = path.join(repoRoot, '.claude/hooks/scripts/validate-handoff.ts');
const FIND_REPEATS: string = path.join(repoRoot, '.claude/skills/test-verify/scripts/find-repeated-passages.ts');
const WS_REL = '.spec/workspaces/website';
const SITE_REL = 'website/hollow-brook-site';
const CONTENT_REL = WS_REL + '/deliverables/writing/pages/hollow-brook';
const SPEC_DIR_REL = WS_REL + '/context/writing/hollow-brook/unit-specs';
const EXTRACT_ASSIGNMENTS_REL = WS_REL + '/context/development/hollow-brook/_content-batch-assignments.yaml';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const SPORTS_INJURY_ROUTE = '/services/sports-injury/';
const REWRITE_PREP_RUN = 'website-rewrite-prep-002';
const TOKENS: Record<string, string> = { [SPORTS_INJURY_ROUTE]: 'Maple Street Run Lab', '/locations/summit/': 'Saturday Walk-in Screening' };

interface Item { unit_id: string; path: string; spec_path: string; source_paths?: string[] }
interface BatchHandoff { work: { items: Item[] }; outputs: { log_path: string } }
interface WriterUnit { unit_id: string; path: string; spec_path: string; route: string }
interface ExtractUnit { unit_id: string; path: string; spec_path: string; status: string }
interface FinalizedEntry { images?: unknown[]; image?: unknown }
interface ExtractedPage { hero?: FinalizedEntry; sections?: Record<string, FinalizedEntry> }
interface Meta { sessions: { label: string; skill: string; handoff_rel: string }[] }
interface ReviewHandoff { route: string; inputs: Record<string, unknown>; outputs: { log_path: string } }
interface Plant { unit: string; source_unit: string; section: string; sentence: string }
interface ScriptStep { label: string; argv: string[]; stdout: string }
interface RunResult { code: number; stdout: string; stderr: string }
interface Candidate { passage: string; keep: { page: string; unit_id: string }; change: { page: string; unit_id: string; text: string }[] }
interface Block { type?: string; id?: string; name?: string; input?: { command?: string }; tool_use_id?: string; is_error?: boolean; content?: string | { text?: string }[] }
interface Entry { type?: string; message?: { content?: string | Block[] } }
type Hashes = Record<string, string>;

const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;
const loadYamlFile = <T>(file: string): T => yaml.load(fs.readFileSync(file, 'utf8')) as T;

function recorded(...rel: string[]): string {
  const file: string = path.join(REC, ...rel);
  if (!fs.existsSync(file)) throw new Error('missing rewrite recording file: ' + path.relative(repoRoot, file) + ' (capture-website.ts --case rewrite)');
  return file;
}

// A consumer-relative path inside the recording: the workspace tree sits under
// artifacts/workspaces/website, the extraction site under artifacts/site.
function recordedRel(rel: string): string {
  if (rel.startsWith(WS_REL + '/')) return recorded('artifacts/workspaces/website', rel.slice(WS_REL.length + 1));
  if (rel.startsWith(SITE_REL + '/')) return recorded('artifacts/site', rel.slice(SITE_REL.length + 1));
  throw new Error('no recorded location for ' + rel);
}

const recordedAbs = (repoRooted: string): string => recordedRel(repoRooted.slice(1));

function handoffItems(pattern: RegExp): Item[] {
  return fs
    .readdirSync(recordedRel(HANDOFF_DIR_REL))
    .filter((name) => pattern.test(name))
    .sort()
    .flatMap((name) => readJson<BatchHandoff>(path.join(recordedRel(HANDOFF_DIR_REL), name)).work.items);
}

const byUnit = (items: readonly Item[]): Item[] => [...items].sort((a, b) => a.unit_id.localeCompare(b.unit_id));
const sha256 = (file: string): string => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
// Astro escapes & < > " ' in rendered text.
const unescapeHtml = (html: string): string =>
  html.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const pageTypeOf = (text: string): string => {
  const match = /^page_type:\s*"?([^"\n]+)"?\s*$/m.exec(text);
  if (match === null) throw new Error('page has no page_type frontmatter');
  return match[1];
};
const dispatchSet = (): string[] => handoffItems(/^website-writing-r2-b\d+\.json$/).map((item) => item.unit_id).sort((a, b) => a.localeCompare(b));
const sessionByLabel = (label: string): Meta['sessions'][number] => {
  const found = readJson<Meta>(recorded('meta.json')).sessions.find((s) => s.label === label);
  if (found === undefined) throw new Error('meta.json has no ' + label + ' session');
  return found;
};
const reviewHandoff = (): ReviewHandoff => readJson<ReviewHandoff>(recordedRel(sessionByLabel('review').handoff_rel));
const scriptSteps = (): ScriptStep[] => readJson<ScriptStep[]>(recorded('scripts.json'));
const stepIndex = (label: string): number => {
  const index: number = scriptSteps().findIndex((step) => step.label === label);
  if (index === -1) throw new Error('scripts.json has no ' + label + ' step');
  return index;
};
const plant = (): Plant => readJson<Plant>(recorded('plants.json'));
const hashes = (name: string): Hashes => readJson<Hashes>(recorded('hashes-' + name + '.json'));
const writerUnits = (): WriterUnit[] => loadYamlFile<{ units: WriterUnit[] }>(recordedRel(CONTENT_REL + '/manifest.yaml')).units;
const extractUnits = (): ExtractUnit[] => loadYamlFile<{ units: ExtractUnit[] }>(recordedRel(SITE_REL + '/manifest.yaml')).units;
// The writer unit id at a route: the recording's prep picked the ids, the IA fixes the routes.
const idAt = (route: string): string => {
  const ids: string[] = writerUnits().filter((u) => u.route === route).map((u) => u.unit_id);
  if (ids.length !== 1) throw new Error('expected 1 recorded writer row at route ' + route + ', got ' + JSON.stringify(ids));
  return ids[0];
};
const rewriteIds = (): string[] => Object.keys(TOKENS).map(idAt);
const pageRel = (unit: WriterUnit): string => CONTENT_REL + '/' + unit.path;
const specRel = (unit: WriterUnit): string => unit.spec_path.slice(1);
const dataRel = (unit: ExtractUnit): string => SITE_REL + '/' + unit.path;
// src/data/<family>/<slug>.json renders at dist/<family>/<slug>/index.html.
const htmlRel = (unit: ExtractUnit): string => SITE_REL + '/dist/' + unit.path.replace(/^src\/data\//, '').replace(/\.json$/, '') + '/index.html';
const extractFor = (writer: WriterUnit): ExtractUnit => {
  const unit = extractUnits().find((u) => u.spec_path === '/' + pageRel(writer));
  if (unit === undefined) throw new Error('no extraction row has spec_path /' + pageRel(writer));
  return unit;
};

function expectSameHash(rel: string): void {
  const before: Hashes = hashes('before');
  expect(before[rel], 'create snapshot has ' + rel).toBeString();
  expect(hashes('after')[rel], rel).toBe(before[rel]);
}

describe('rewrite recording: every session', () => {
  test('checkChildTier passes on every recorded session at its pin: write-review-copy claude-opus-5-5/medium, the rest claude-sonnet-5-5/high', () => {
    const meta: Meta = readJson<Meta>(recorded('meta.json'));
    const dirs: string[] = sessionDirs(REC);
    expect(dirs.length).toBe(meta.sessions.length);
    expect(meta.sessions.map((s) => s.label)).toEqual(expect.arrayContaining(['prep', 'write-1', 'extract-1', 'rewrite-prep', 'rewrite-1', 'review', 'extract-rewrite-1']));
    for (const [index, dir] of dirs.entries()) {
      const rec = sessionAt(REC, dir);
      expect(rec.session.dispatches.length, dir).toBe(1);
      expect(rec.session.dispatches[0].skill, dir).toBe(meta.sessions[index].skill);
      expect(rec.expectedChild, dir).toEqual(meta.sessions[index].skill === REVIEW_SKILL ? REVIEW_PIN : PIN);
      expect(tierOf(rec, rec.expectedChild), dir).toEqual({ pass: true, failure: null });
    }
  });
});

describe('rewrite recording: batch-lane on the recorded state', () => {
  let project: TempProjectRoot;
  const root = (): string => project.root;

  function copyInto(src: string, rel: string): void {
    fs.mkdirSync(path.dirname(path.join(root(), rel)), { recursive: true });
    fs.cpSync(src, path.join(root(), rel), { recursive: true });
  }

  function batchLane(args: string[]): RunResult {
    const proc = Bun.spawnSync({
      cmd: [process.execPath, BATCH_LANE, ...args],
      cwd: root(),
      env: { ...process.env, CLAUDE_PROJECT_DIR: root(), TAMDOMA_TEST_SPEC_ROOT: path.join(root(), '.spec') },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  }

  const writerArgs = (handoffDir: string, round: string, objective: string): string[] => [
    '/' + CONTENT_REL + '/manifest.yaml',
    '/' + SPEC_DIR_REL + '/_batch-assignments.yaml',
    handoffDir,
    'website-writing',
    round,
    objective,
    '/' + WS_REL + '/logs/writing/write-batch',
    'content-writing',
    'write-batch',
  ];
  const rewrite = (units: string): RunResult =>
    batchLane(['rewrite', ...writerArgs('/.temp/replay/rewrite', '2', '/.temp/website-inputs/rewrite/objective.md'), '--units', units]);

  let created: RunResult;
  let rewritten: RunResult;

  // A temp git repo with the repo's .claude and node_modules, the business
  // fixture with the saved-source edits, the inputs and the recorded writer
  // specs and pages. create runs first: rewrite must see the same state.
  beforeAll(() => {
    project = createTempProjectRoot('website-rewrite-');
    Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: root() });
    fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(root(), '.claude'));
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(root(), 'node_modules'));
    copyInto(path.join(websiteRoot, 'business'), '.spec/shared/business');
    copyInto(path.join(INPUTS, 'rewrite', 'saved-source'), '.spec/shared/business');
    copyInto(path.join(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine/research/build/01-research/research-after.md'), '.spec/shared/business/voc/research.md');
    copyInto(INPUTS, '.temp/website-inputs');
    copyInto(recordedRel(SPEC_DIR_REL), SPEC_DIR_REL);
    copyInto(recordedRel(CONTENT_REL), CONTENT_REL);
    fs.mkdirSync(path.join(root(), '.spec', 'orchestrator'), { recursive: true });
    fs.writeFileSync(path.join(root(), '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
    fs.writeFileSync(path.join(root(), '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
    resetWorkspaceCache();
    created = batchLane(['create', ...writerArgs('/.temp/replay/create', '3', '/.temp/website-inputs/writer-objective.md')]);
    rewritten = rewrite(rewriteIds().join(','));
  });

  afterAll(() => {
    resetWorkspaceCache();
    project.cleanup();
  });

  test('c1: the rewrite items are exactly the 2 units and the 4 other pages are unchanged', () => {
    expect(byUnit(handoffItems(/^website-writing-r2-b\d+\.json$/)).map((item) => item.unit_id)).toEqual(rewriteIds().sort((a, b) => a.localeCompare(b)));
    const others: WriterUnit[] = writerUnits().filter((unit) => !rewriteIds().includes(unit.unit_id));
    expect(others.length).toBe(4);
    for (const unit of others) expectSameHash(pageRel(unit));
  });

  test('c1: a real batch-lane rewrite reproduces the recorded items', () => {
    expect(rewritten.code, rewritten.stderr).toBe(0);
    const emitted: Item[] = fs
      .readdirSync(path.join(root(), '.temp/replay/rewrite'))
      .sort()
      .flatMap((name) => readJson<BatchHandoff>(path.join(root(), '.temp/replay/rewrite', name)).work.items);
    expect(byUnit(emitted)).toEqual(byUnit(handoffItems(/^website-writing-r2-b\d+\.json$/)));
  });

  test('c1: batch-lane rewrite refuses a dangling and a duplicate unit id', () => {
    const dangling: RunResult = rewrite(idAt(SPORTS_INJURY_ROUTE) + ',no-such-unit');
    expect(dangling.code).not.toBe(0);
    expect(dangling.stderr).toContain('unmatched rewrite unit_ids: no-such-unit');
    const duplicate: RunResult = rewrite(idAt(SPORTS_INJURY_ROUTE) + ',' + idAt(SPORTS_INJURY_ROUTE));
    expect(duplicate.code).not.toBe(0);
    expect(duplicate.stderr).toContain('duplicate rewrite unit_ids: ' + idAt(SPORTS_INJURY_ROUTE));
  });

  test('c2: create right after the writer sync printed no handoff, the review changed a selected page, and a real create on the final pages emits only the planted unit, the one changed outside the writer before the review', () => {
    const after = scriptSteps()[stepIndex('batch-lane create after rewrite')];
    expect(after.stdout.trim()).toBe('');
    expect(stepIndex('batch-lane create after rewrite')).toBeLessThan(stepIndex('check-review-edit record'));
    expect(created.code, created.stderr).toBe(0);
    const postSync: Hashes = hashes('post-sync');
    const changed: string[] = writerUnits()
      .filter((unit) => {
        expect(postSync[pageRel(unit)], 'post-sync snapshot has ' + pageRel(unit)).toBeString();
        return sha256(recordedRel(pageRel(unit))) !== postSync[pageRel(unit)];
      })
      .map((unit) => unit.unit_id)
      .sort((a, b) => a.localeCompare(b));
    for (const id of changed) expect(rewriteIds(), id + ' changed but was not selected').toContain(id);
    const replayDir: string = path.join(root(), '.temp/replay/create');
    const emitted: string[] = (fs.existsSync(replayDir) ? fs.readdirSync(replayDir) : [])
      .flatMap((name) => readJson<BatchHandoff>(path.join(replayDir, name)).work.items)
      .map((item) => item.unit_id)
      .sort((a, b) => a.localeCompare(b));
    expect(changed.length, 'the review edited a selected page after the post-sync snapshot').toBeGreaterThan(0);
    expect(emitted, 'a passing review keeps the pages it edited current unless an edit outside the writer moved them first').toEqual(changed.filter((id) => id === plant().unit));
  });
});

describe('rewrite recording: specs, worker log and outputs', () => {
  test('c3: the 2 rewritten specs carry the rewrite prep_run', () => {
    for (const unit of writerUnits().filter((u) => rewriteIds().includes(u.unit_id))) {
      expect(loadYamlFile<{ prep_run: string }>(recordedRel(specRel(unit))).prep_run, unit.unit_id).toBe(REWRITE_PREP_RUN);
    }
  });

  test('c3: the 4 sibling specs, internal-links.yaml and the assignments are byte-identical to the create snapshot', () => {
    const others: WriterUnit[] = writerUnits().filter((unit) => !rewriteIds().includes(unit.unit_id));
    for (const unit of others) expectSameHash(specRel(unit));
    expectSameHash(SPEC_DIR_REL + '/internal-links.yaml');
    expectSameHash(SPEC_DIR_REL + '/_batch-assignments.yaml');
    expectSameHash(EXTRACT_ASSIGNMENTS_REL);
  });

  test('c4: rewrite items deep-equal the create items for the same units', () => {
    const create: Item[] = handoffItems(/^website-writing-r1-b\d+\.json$/);
    const rewriteItems: Item[] = byUnit(handoffItems(/^website-writing-r2-b\d+\.json$/));
    expect(rewriteItems).toEqual(byUnit(create.filter((item) => rewriteIds().includes(item.unit_id))));
  });

  test('c5: each saved token appears in its spec, page, extracted JSON and rendered HTML', () => {
    for (const unit of writerUnits().filter((u) => rewriteIds().includes(u.unit_id))) {
      const token: string = TOKENS[unit.route];
      const extract: ExtractUnit = extractFor(unit);
      for (const rel of [specRel(unit), pageRel(unit), dataRel(extract), htmlRel(extract)]) {
        expect(fs.readFileSync(recordedRel(rel), 'utf8'), rel).toContain(token);
      }
    }
  });

  test('c5: the 2 rewritten JSON files differ from the create snapshot and the 4 untouched JSON and HTML files are identical', () => {
    const rewrittenPages: string[] = writerUnits().filter((u) => rewriteIds().includes(u.unit_id)).map((u) => '/' + pageRel(u));
    const rewritten: ExtractUnit[] = extractUnits().filter((u) => rewrittenPages.includes(u.spec_path));
    const untouched: ExtractUnit[] = extractUnits().filter((u) => !rewrittenPages.includes(u.spec_path));
    expect(rewritten.length).toBe(2);
    expect(untouched.length).toBe(4);
    for (const unit of rewritten) {
      expect(hashes('before')[dataRel(unit)], dataRel(unit)).toBeString();
      expect(hashes('after')[dataRel(unit)], dataRel(unit)).not.toBe(hashes('before')[dataRel(unit)]);
    }
    for (const unit of untouched) {
      expectSameHash(dataRel(unit));
      expectSameHash(htmlRel(unit));
    }
  });

  test('c6: the rewrite extraction sync --units on finalized JSON leaves all 6 extraction rows complete', () => {
    const rewrittenPages: string[] = writerUnits().filter((u) => rewriteIds().includes(u.unit_id)).map((u) => '/' + pageRel(u));
    const selected: string[] = extractUnits().filter((u) => rewrittenPages.includes(u.spec_path)).map((u) => u.unit_id);
    const steps: ScriptStep[] = readJson<ScriptStep[]>(recorded('scripts.json'));
    const sync = steps.find((step) => step.label === 'batch-lane sync extract rewrite');
    expect(sync, 'scripts.json has the rewrite extraction sync').toBeDefined();
    const argv: string[] = sync?.argv ?? [];
    expect(argv, 'extraction sync is scoped').toContain('--units');
    expect((argv[argv.indexOf('--units') + 1] ?? '').split(',').sort()).toEqual([...selected].sort());
    expect(sync?.stdout.trim()).toBe('6 complete');
    const units: ExtractUnit[] = extractUnits();
    expect(units.length).toBe(6);
    for (const unit of units) expect(unit.status, unit.unit_id).toBe('complete');
  });

  test('c6: the 4 untouched JSON files carry the finalize images write-back in both snapshots', () => {
    const rewrittenPages: string[] = writerUnits().filter((u) => rewriteIds().includes(u.unit_id)).map((u) => '/' + pageRel(u));
    const untouched: ExtractUnit[] = extractUnits().filter((u) => !rewrittenPages.includes(u.spec_path));
    expect(untouched.length).toBe(4);
    for (const unit of untouched) {
      const page: ExtractedPage = readJson<ExtractedPage>(recordedRel(dataRel(unit)));
      const hero: FinalizedEntry | undefined = page.hero ?? page.sections?.hero;
      expect(hero?.images, dataRel(unit)).toBeArrayOfSize(1);
      expect(hero?.image, dataRel(unit)).toEqual(hero?.images?.[0]);
      expectSameHash(dataRel(unit));
    }
  });
});

// The plant must be a sentence the --units evidence lists, or the review has no
// evidence to remove it from (brief: the 8-word plant was below the floor).
describe('plantRepeat: the planted sentence is listed by the --units evidence', () => {
  const page = (route: string, body: string): string =>
    '---\npage_type: service\nroute: ' + route + '\n---\n\n<!-- section: what-to-expect -->\n## What to expect\n\n' + body + '\n\n<!-- /section -->\n';
  const source: string = page('/services/pelvic-floor/', 'These can be hard things to talk about. We name things in plain words and we do not promise any cure at all here.');
  const target: string = page('/services/sports-injury/', 'Every visit runs one full hour with your own therapist.');
  const other: string = page('/services/back-pain/', 'Most people come in after a long week of sitting at a desk.');
  let project: TempProjectRoot;

  beforeAll(() => {
    project = createTempProjectRoot('plant-floor-');
  });
  afterAll(() => project.cleanup());

  // Plants from `source` into the target and checks the --units evidence lists the plant.
  function expectPlantListed(source: string): void {
    const planted = plantRepeat(source, target, [target, other], 'Pelvic Floor Therapy');
    expect(planted, 'plantRepeat found a sentence').not.toBeNull();
    const units = [
      { unit_id: 'pelvic-floor', path: 'pelvic-floor.md', route: '/services/pelvic-floor/', text: source },
      { unit_id: 'sports-injury', path: 'sports-injury.md', route: '/services/sports-injury/', text: (planted as { target: string }).target },
      { unit_id: 'back-pain', path: 'back-pain.md', route: '/services/back-pain/', text: other },
    ];
    const dir: string = project.root;
    for (const unit of units) fs.writeFileSync(path.join(dir, unit.path), unit.text);
    fs.writeFileSync(path.join(dir, 'manifest.yaml'), yaml.dump({ units: units.map(({ unit_id, path: rel, route }) => ({ unit_id, path: rel, route })) }));
    const run = Bun.spawnSync({ cmd: ['bun', FIND_REPEATS, path.join(dir, 'manifest.yaml'), '--units', 'sports-injury'], stdout: 'pipe', stderr: 'pipe' });
    expect(run.exitCode, run.stderr.toString()).toBe(0);
    const candidates: Candidate[] = (JSON.parse(run.stdout.toString()) as { candidates: Candidate[] }).candidates;
    const sentence: string = squash((planted as { sentence: string }).sentence);
    expect(candidates.some((c) => c.keep.unit_id === 'pelvic-floor' && c.change.some((ch) => ch.unit_id === 'sports-injury' && squash(ch.text) === sentence)),
      'planted ' + JSON.stringify(sentence) + ' listed in ' + run.stdout.toString()).toBe(true);
  }

  test('the sentence planted into the selected page is a --units candidate kept on the source page', () => {
    expectPlantListed(source);
  });

  // Rewrite capture run #5 (0abc9a356): the writer page held its only 12-word sentences after bold step lead-ins.
  test('a sentence after a bold step lead-in is planted and listed', () => {
    expectPlantListed(page('/services/pelvic-floor/', "**1. Evaluation.** In a private treatment room, Maya tells you what's going on and what it will take.\n\n**2. Discharge.** You see the same therapist."));
  });
});

describe('rewrite recording: copy review step', () => {
  let project: TempProjectRoot;

  // A temp git repo with the repo's .claude and node_modules and the recorded
  // workspace tree (pages, specs, handoffs, logs and the review before record).
  beforeAll(() => {
    project = createTempProjectRoot('website-rewrite-review-');
    Bun.spawnSync({ cmd: ['git', 'init', '-q'], cwd: project.root });
    fs.symlinkSync(path.join(repoRoot, '.claude'), path.join(project.root, '.claude'));
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(project.root, 'node_modules'));
    fs.mkdirSync(path.join(project.root, WS_REL), { recursive: true });
    fs.cpSync(recorded('artifacts/workspaces/website'), path.join(project.root, WS_REL), { recursive: true });
    fs.cpSync(path.join(websiteRoot, 'business'), path.join(project.root, '.spec/shared/business'), { recursive: true });
    fs.mkdirSync(path.join(project.root, '.spec', 'orchestrator'), { recursive: true });
    fs.writeFileSync(path.join(project.root, '.spec', 'config.md'), '---\nmode: blueprint\n---\n');
    fs.writeFileSync(path.join(project.root, '.spec', 'orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
    resetWorkspaceCache();
  });

  afterAll(() => {
    resetWorkspaceCache();
    project.cleanup();
  });

  function runIn(cmd: string[]): RunResult {
    const proc = Bun.spawnSync({
      cmd,
      cwd: project.root,
      env: { ...process.env, CLAUDE_PROJECT_DIR: project.root, TAMDOMA_TEST_SPEC_ROOT: path.join(project.root, '.spec') },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    return { code: proc.exitCode ?? -1, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  }

  test('r1: the review session runs after the writer sync --units and before the extraction rewrite', () => {
    const labels: string[] = readJson<Meta>(recorded('meta.json')).sessions.map((s) => s.label);
    const review: number = labels.indexOf('review');
    const lastWriter: number = labels.reduce((last, label, index) => (/^rewrite-\d+$/.test(label) ? index : last), -1);
    const firstExtract: number = labels.findIndex((label) => /^extract-rewrite-\d+$/.test(label));
    expect(sessionByLabel('review').skill).toBe(REVIEW_SKILL);
    expect(lastWriter).toBeGreaterThan(-1);
    expect(review).toBeGreaterThan(lastWriter);
    expect(review).toBeLessThan(firstExtract);
    expect(stepIndex('batch-lane sync rewrite')).toBeLessThan(stepIndex('check-review-edit record'));
    expect(stepIndex('check-review-edit record')).toBeLessThan(stepIndex('check-review-edit check'));
    expect(stepIndex('check-review-edit check')).toBeLessThan(stepIndex('batch-lane rewrite extract'));
  });

  test('r2: the review handoff is route website, carries unit_ids equal to the writer dispatch set and no manifest_path, and validates', () => {
    const handoff: ReviewHandoff = reviewHandoff();
    expect(handoff.route).toBe('website');
    expect([...(handoff.inputs.unit_ids as string[])].sort((a, b) => a.localeCompare(b))).toEqual(dispatchSet());
    expect('manifest_path' in handoff.inputs).toBe(false);
    expect(String(handoff.inputs.previous_phase_handoff_path)).toEndWith('/website-writing-r2-b1.json');
    const valid: RunResult = runIn(['bun', VALIDATE_HANDOFF, REVIEW_SKILL, path.join(project.root, sessionByLabel('review').handoff_rel)]);
    expect(valid.stdout.trim() + valid.stderr, 'validate-handoff').toBe('VALID');
    expect(valid.code).toBe(0);
  });

  // The capture ran `record` before the review edited both selected pages,
  // so the before state is the pre-review copy, not the final tree the temp
  // project copies. The review transcript's first read of the pages dir is a
  // `cat -n` pair on both files separated by `=====`: recovering it gives the
  // exact pre-review bytes, each pinned to the committed before record's
  // sha256 so a wrong recovery fails loudly.
  function preReviewPages(): [string, string][] {
    const dir: string = sessionDirs(REC).find((name) => name.replace(/^\d+-/, '') === 'review') as string;
    const blocks: Block[] = (childEntries(sessionAt(REC, dir)) as Entry[])
      .filter((entry) => entry.type === 'assistant' || entry.type === 'user')
      .flatMap((entry) => (Array.isArray(entry.message?.content) ? entry.message.content : []));
    const call: Block | undefined = blocks.find((b) => b.type === 'tool_use' && b.name === 'Bash' && /cat -n/.test(b.input?.command ?? '') && /pages\/hollow-brook/.test(b.input?.command ?? ''));
    expect(call, 'the review transcript reads the selected pages with cat -n').toBeDefined();
    const result: Block | undefined = blocks.find((b) => b.type === 'tool_result' && b.tool_use_id === (call as Block).id && b.is_error !== true);
    expect(result, 'the cat -n tool result is present').toBeDefined();
    const text: string = typeof (result as Block).content === 'string'
      ? (result as Block).content as string
      : (((result as Block).content ?? []) as { text?: string }[]).map((part) => part.text ?? '').join('\n');
    const command: string = (call as Block).input?.command ?? '';
    const rels: string[] = [...command.matchAll(/cat -n (\S+\.md)/g)].map((m) => m[1]);
    const parts: string[] = text.split(/^=====\n?/m);
    expect(parts.length, 'one recovered page per cat -n operand').toBe(rels.length);
    return rels.map((rel, index) => {
      const page: string = (parts[index] as string).split('\n').map((line) => line.replace(/^\s*\d+\t/, '')).join('\n');
      // The transcript trims the result's final newline; both recorded pages end \n.
      return [rel, page.endsWith('\n') ? page : `${page}\n`] as [string, string];
    });
  }

  test('r3: the recorded check-review-edit check website --units ran on the dispatch set and reruns to exit 0', () => {
    // review-edit-guards criterion 4: the before record comes from the real
    // `record` over the capture's pre-review pages, not the post-review tree
    // the temp project copies; the post-review pages are restored before
    // `check`. The record argv lands its output on the artifact's own
    // rewrite-before.json path.
    const recordArgv: string[] = scriptSteps()[stepIndex('check-review-edit record')].argv;
    expect(recordArgv.slice(1, 3)).toEqual(['record', 'website']);
    expect(recordArgv).toContain('--units');
    const committedBefore = readJson<{ pages: Record<string, { sha256: string }> }>(
      recorded('artifacts/workspaces/website/logs/writing/check-review-edit/rewrite-before.json'));
    const saved: [string, string][] = preReviewPages().map(([rel, text]): [string, string] => {
      const abs: string = path.join(project.root, CONTENT_REL, rel);
      expect(createHash('sha256').update(text).digest('hex'), `recovered ${rel} matches the capture's before record`).toBe(committedBefore.pages[rel].sha256);
      const original: string = fs.readFileSync(abs, 'utf8');
      fs.writeFileSync(abs, text);
      return [abs, original];
    });
    fs.mkdirSync(path.join(project.root, WS_REL, 'logs/writing/check-review-edit'), { recursive: true });
    const runRecord = (): RunResult => {
      try {
        return runIn(['bun', ...recordArgv]);
      } finally {
        for (const [abs, original] of saved) fs.writeFileSync(abs, original);
      }
    };
    const reRecord: RunResult = runRecord();
    expect(reRecord.code, reRecord.stdout + reRecord.stderr).toBe(0);
    const argv: string[] = scriptSteps()[stepIndex('check-review-edit check')].argv;
    expect(argv.slice(1, 3)).toEqual(['check', 'website']);
    expect(argv).toContain('--units');
    expect(argv[argv.indexOf('--units') + 1].split(',').sort((a, b) => a.localeCompare(b))).toEqual(dispatchSet());
    const rerun: RunResult = runIn(['bun', ...argv]);
    expect(rerun.code, rerun.stdout + rerun.stderr).toBe(0);
  });

  // Candidates from every find-repeated-passages.ts --units Bash call the review
  // session made, read from its assistant and user transcript lines only.
  function reviewEvidence(): Candidate[] {
    const dir: string = sessionDirs(REC).find((name) => name.replace(/^\d+-/, '') === 'review') as string;
    const blocks: Block[] = (childEntries(sessionAt(REC, dir)) as Entry[])
      .filter((entry) => entry.type === 'assistant' || entry.type === 'user')
      .flatMap((entry) => (Array.isArray(entry.message?.content) ? entry.message.content : []));
    const calls: Block[] = blocks.filter((b) => b.type === 'tool_use' && b.name === 'Bash' && /find-repeated-passages\.ts/.test(b.input?.command ?? '') && /--units/.test(b.input?.command ?? ''));
    return [...new Set(calls.map((call) => call.id))].flatMap((id) => {
      const result: Block | undefined = blocks.find((b) => b.type === 'tool_result' && b.tool_use_id === id && b.is_error !== true);
      if (result === undefined) return [];
      const text: string = typeof result.content === 'string' ? result.content : (result.content ?? []).map((part) => part.text ?? '').join('\n');
      return (JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as { candidates: Candidate[] }).candidates;
    });
  }

  // Operator O3 (readiness.yaml grants[0], 2026-11-15): a reviewer keeping a
  // planted line that two or more untouched pages share does not fail r4 or r5.
  function keptSharedLine(planted: Plant): boolean {
    const sentence: string = squash(planted.sentence);
    const target: WriterUnit = writerUnits().find((u) => u.unit_id === planted.unit) as WriterUnit;
    const holders: number = writerUnits().filter((u) =>
      !rewriteIds().includes(u.unit_id) && squash(fs.readFileSync(recordedRel(pageRel(u)), 'utf8')).includes(sentence)).length;
    return holders >= 2 && squash(fs.readFileSync(recordedRel(pageRel(target)), 'utf8')).includes(sentence);
  }

  test('r4: the planted sentence from untouched pelvic-floor is gone from sports-injury page, page JSON and rendered HTML', () => {
    const planted: Plant = plant();
    const target: WriterUnit = writerUnits().find((u) => u.unit_id === planted.unit) as WriterUnit;
    const source: WriterUnit = writerUnits().find((u) => u.unit_id === planted.source_unit) as WriterUnit;
    expect(target.route).toBe(SPORTS_INJURY_ROUTE);
    expect(source.route).toBe('/services/pelvic-floor/');
    expect(rewriteIds()).not.toContain(source.unit_id);
    const sentence: string = squash(planted.sentence);
    expect(sentence.length).toBeGreaterThan(0);
    expect(squash(fs.readFileSync(recordedRel(pageRel(source)), 'utf8')), 'the source page keeps the sentence').toContain(sentence);
    const listed: Candidate[] = reviewEvidence().filter((c) => c.change.some((ch) => ch.unit_id === target.unit_id && squash(ch.text).includes(sentence)));
    expect(listed.length, 'the review ran find-repeated-passages.ts --units and its evidence lists the plant on ' + target.unit_id).toBeGreaterThan(0);
    if (keptSharedLine(planted)) return;
    const extract: ExtractUnit = extractFor(target);
    expect(squash(fs.readFileSync(recordedRel(pageRel(target)), 'utf8')), 'sports-injury page').not.toContain(sentence);
    expect(squash(fs.readFileSync(recordedRel(dataRel(extract)), 'utf8')), 'sports-injury page JSON').not.toContain(sentence);
    expect(squash(unescapeHtml(fs.readFileSync(recordedRel(htmlRel(extract)), 'utf8'))), 'sports-injury HTML').not.toContain(sentence);
  });

  test('r5: the review log row removing the plant names an unselected page of the same page_type that holds the sentence', () => {
    const planted: Plant = plant();
    if (keptSharedLine(planted)) return;
    const sentence: string = squash(planted.sentence);
    const target: WriterUnit = writerUnits().find((u) => u.unit_id === planted.unit) as WriterUnit;
    const targetType: string = pageTypeOf(fs.readFileSync(recordedRel(pageRel(target)), 'utf8'));
    const holders: WriterUnit[] = writerUnits().filter((u) =>
      !rewriteIds().includes(u.unit_id) &&
      pageTypeOf(fs.readFileSync(recordedRel(pageRel(u)), 'utf8')) === targetType &&
      squash(fs.readFileSync(recordedRel(pageRel(u)), 'utf8')).includes(sentence));
    expect(holders.length).toBeGreaterThan(0);
    const log: string = fs.readFileSync(recordedAbs(reviewHandoff().outputs.log_path), 'utf8');
    const rows: string[][] = log.split('\n')
      .filter((line) => line.startsWith('|'))
      .map((line) => line.split('|').slice(1, -1).map((cell) => squash(cell)));
    const removing: string[][] = rows.filter((cells) =>
      cells.length >= 6 && cells[0].includes(target.path.split('/').pop() as string) && cells[2].includes(sentence) && !cells[3].includes(sentence));
    expect(removing.length, 'a row removes the planted sentence from ' + target.path).toBeGreaterThan(0);
    const names = (cells: string[], unit: WriterUnit): boolean =>
      cells[5].includes(unit.path) || cells[5].includes(unit.path.split('/').pop() as string) || cells[5].includes(unit.unit_id);
    expect(removing.some((cells) => holders.some((unit) => names(cells, unit))), 'the reason names ' + holders.map((u) => u.unit_id).join(', ')).toBe(true);
  });

  test('r6: pelvic-floor and every other unselected writer page are byte-identical to the post-sync snapshot', () => {
    const postSync: Hashes = hashes('post-sync');
    const unselected: WriterUnit[] = writerUnits().filter((unit) => !rewriteIds().includes(unit.unit_id));
    expect(unselected.map((u) => u.route)).toContain('/services/pelvic-floor/');
    for (const unit of unselected) {
      expect(postSync[pageRel(unit)], 'post-sync snapshot has ' + pageRel(unit)).toBeString();
      expect(sha256(recordedRel(pageRel(unit))), pageRel(unit)).toBe(postSync[pageRel(unit)]);
    }
  });
});
