/**
 * website-rewrite.test.ts
 *
 * Replays the committed selected-page rewrite recording under
 * fixtures/client-voice-spine/website/rewrite/ (scripts/capture-website.ts
 * --case rewrite): a create run of the writer and extraction lanes, the
 * saved-source edits, then a rewrite of sports-injury and summit through both
 * lanes, with sha256 snapshots before and after. The create half's extracted
 * JSON carries a FIXTURE finalize write-back (image-prop-wiring Step 5), and
 * the rewrite syncs use --units. The real batch-lane runs on
 * the recorded state in a temp repo. Only tokens and hashes are checked; no
 * prose is judged. A missing recording file fails the case.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { sessionAt, sessionDirs, tierOf, websiteCaseDir, websiteRoot, type Pin } from './fixtures/client-voice-spine/replay';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';
import { MIN_PROSE_CHARS, normalizeText, splitSentences } from '../../skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const BATCH_LANE: string = path.join(repoRoot, '.claude/skills/_shared/scripts/batch-lane.ts');
const REC: string = websiteCaseDir('rewrite');
const INPUTS: string = path.join(websiteRoot, 'inputs');
const PIN: Pin = { model: 'claude-sonnet-5-5', effort: 'high' };
const WS_REL = '.spec/workspaces/website';
const SITE_REL = 'website/hollow-brook-site';
const CONTENT_REL = WS_REL + '/deliverables/writing/pages/hollow-brook';
const SPEC_DIR_REL = WS_REL + '/context/writing/hollow-brook/unit-specs';
const EXTRACT_ASSIGNMENTS_REL = WS_REL + '/context/development/hollow-brook/_content-batch-assignments.yaml';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const SPORTS_INJURY_ROUTE = '/services/sports-injury/';
const REWRITE_PREP_RUN = 'website-rewrite-prep-002';
const TOKENS: Record<string, string> = { [SPORTS_INJURY_ROUTE]: 'Maple Street Run Lab', '/locations/summit/': 'Saturday Walk-in Screening' };

interface SiblingHero { unit_id: string; route: string; text: string }
interface Item { unit_id: string; path: string; spec_path: string; source_paths?: string[]; sibling_heroes?: SiblingHero[] }
interface BatchHandoff { work: { items: Item[] }; outputs: { log_path: string } }
interface WriterUnit { unit_id: string; path: string; spec_path: string; route: string }
interface ExtractUnit { unit_id: string; path: string; spec_path: string; status: string }
interface FinalizedEntry { images?: unknown[]; image?: unknown }
interface ExtractedPage { hero?: FinalizedEntry; sections?: Record<string, FinalizedEntry> }
interface Meta { sessions: { label: string; skill: string }[] }
interface ScriptStep { label: string; argv: string[]; stdout: string }
interface RunResult { code: number; stdout: string; stderr: string }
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

function handoffLogs(pattern: RegExp): string[] {
  return fs
    .readdirSync(recordedRel(HANDOFF_DIR_REL))
    .filter((name) => pattern.test(name))
    .sort()
    .map((name) => fs.readFileSync(recordedAbs(readJson<BatchHandoff>(path.join(recordedRel(HANDOFF_DIR_REL), name)).outputs.log_path), 'utf8'));
}

const byUnit = (items: readonly Item[]): Item[] => [...items].sort((a, b) => a.unit_id.localeCompare(b.unit_id));
const withoutSiblings = ({ sibling_heroes: _dropped, ...rest }: Item): Omit<Item, 'sibling_heroes'> => rest;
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

function section(log: string, heading: string): string {
  const start: number = log.indexOf('\n' + heading + '\n');
  if (start === -1) throw new Error('log has no ' + heading + ' section');
  const rest: string = log.slice(start + heading.length + 2);
  const end: number = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

// Prose sentences of a hero: heading lines and link-only paragraphs dropped.
function heroSentences(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== '' && !paragraph.startsWith('#') && !/^(\[[^\]]*\]\([^)]*\)\s*)+$/.test(paragraph))
    .flatMap((paragraph) => splitSentences(normalizeText(paragraph)))
    .filter((sentence) => sentence.length >= MIN_PROSE_CHARS);
}

describe('rewrite recording: every session', () => {
  test('checkChildTier passes on every recorded session at claude-sonnet-5-5/high', () => {
    const meta: Meta = readJson<Meta>(recorded('meta.json'));
    const dirs: string[] = sessionDirs(REC);
    expect(dirs.length).toBe(meta.sessions.length);
    expect(meta.sessions.map((s) => s.label)).toEqual(expect.arrayContaining(['prep', 'write-1', 'extract-1', 'rewrite-prep', 'rewrite-1', 'extract-rewrite-1']));
    for (const [index, dir] of dirs.entries()) {
      const rec = sessionAt(REC, dir);
      expect(rec.session.dispatches.length, dir).toBe(1);
      expect(rec.session.dispatches[0].skill, dir).toBe(meta.sessions[index].skill);
      expect(rec.expectedChild, dir).toEqual(PIN);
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

  test('c2: create after the rewrite printed no handoff, and a real create emits nothing', () => {
    const steps: ScriptStep[] = readJson<ScriptStep[]>(recorded('scripts.json'));
    const after = steps.find((step) => step.label === 'batch-lane create after rewrite');
    expect(after, 'scripts.json has the create-after-rewrite step').toBeDefined();
    expect(after?.stdout.trim()).toBe('');
    expect(created.code, created.stderr).toBe(0);
    expect(created.stdout.trim()).toBe('');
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

  test('c4: rewrite items without sibling_heroes equal the create items', () => {
    const create: Item[] = handoffItems(/^website-writing-r1-b\d+\.json$/);
    const rewriteItems: Item[] = byUnit(handoffItems(/^website-writing-r2-b\d+\.json$/));
    for (const item of rewriteItems) expect(item.sibling_heroes, item.unit_id).toBeArray();
    expect(rewriteItems.map(withoutSiblings)).toEqual(byUnit(create.filter((item) => rewriteIds().includes(item.unit_id))));
    const services: string[] = writerUnits().filter((u) => u.route.startsWith('/services/') && u.route !== SPORTS_INJURY_ROUTE).map((u) => u.unit_id).sort();
    const sportsInjury = rewriteItems.find((item) => item.unit_id === idAt(SPORTS_INJURY_ROUTE));
    expect((sportsInjury?.sibling_heroes ?? []).map((hero) => hero.unit_id).sort()).toEqual(services);
  });

  test('c4: the worker log lists each rewritten unit with its spec, reads and sibling hero texts', () => {
    const logged: string = normalizeText(handoffLogs(/^website-writing-r2-b\d+\.json$/).map((log) => section(log, '## Rewritten units')).join('\n'));
    for (const item of handoffItems(/^website-writing-r2-b\d+\.json$/)) {
      for (const read of [item.spec_path, ...(item.source_paths ?? [])]) expect(logged, item.unit_id).toContain(normalizeText(read));
      for (const hero of item.sibling_heroes ?? []) {
        expect(logged, item.unit_id).toContain(normalizeText(hero.unit_id));
        expect(logged, item.unit_id + ' sibling ' + hero.unit_id).toContain(normalizeText(hero.text));
      }
    }
  });

  test('c4: no sentence of a sibling hero appears in the rewritten page', () => {
    for (const item of handoffItems(/^website-writing-r2-b\d+\.json$/)) {
      const page: string = normalizeText(fs.readFileSync(recordedAbs(item.path), 'utf8'));
      for (const hero of item.sibling_heroes ?? []) {
        for (const sentence of heroSentences(hero.text)) expect(page, item.unit_id + ' repeats ' + hero.unit_id).not.toContain(sentence);
      }
    }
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
