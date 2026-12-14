/**
 * website-rewrite.test.ts
 *
 * Replays the committed selected-page rewrite recording under
 * fixtures/client-voice-spine/website/rewrite/ (scripts/capture-website.ts
 * --case rewrite): a create run of the writer lane, the saved-source edits,
 * then a rewrite of sports-injury and summit through the writer lane with
 * sync --units, with sha256 snapshots before and after. After the writer sync
 * the driver takes a post-sync snapshot, plants one sentence from untouched
 * pelvic-floor into selected sports-injury (plants.json), and runs the
 * write-review-copy route website review on the writer dispatch set. The real
 * batch-lane runs on the recorded state in a temp repo. Only tokens and
 * hashes are checked; no prose is judged. A missing recording file fails the
 * case.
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
const FIND_REPEATS: string = path.join(repoRoot, '.claude/skills/test-verify/scripts/find-repeated-passages.ts');
const WS_REL = '.spec/workspaces/website';
const CONTENT_REL = WS_REL + '/deliverables/writing/pages/hollow-brook';
const SPEC_DIR_REL = WS_REL + '/context/writing/hollow-brook/unit-specs';
const HANDOFF_DIR_REL = WS_REL + '/orchestrator/handoffs';
const SPORTS_INJURY_ROUTE = '/services/sports-injury/';
const SAVED_RECORDS: Readonly<Record<string, { rel: string; token: string }>> = {
  [SPORTS_INJURY_ROUTE]: { rel: 'services/sports-injury.md', token: 'Maple Street Run Lab' },
  '/locations/summit/': { rel: 'locations/summit/info.md', token: 'Saturday Walk-in Screening' },
};

interface Item { unit_id: string; path: string; spec_path: string; source_paths?: string[] }
interface BatchHandoff { work: { items: Item[] }; outputs: { log_path: string } }
interface WriterUnit { unit_id: string; path: string; spec_path: string; route: string }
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

// A consumer-relative path inside the recording: the workspace tree sits
// under artifacts/workspaces/website.
function recordedRel(rel: string): string {
  if (rel.startsWith(WS_REL + '/')) return recorded('artifacts/workspaces/website', rel.slice(WS_REL.length + 1));
  throw new Error('no recorded location for ' + rel);
}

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
const dispatchSet = (): string[] => handoffItems(/^website-writing-r2-b\d+\.json$/).map((item) => item.unit_id).sort((a, b) => a.localeCompare(b));
const scriptSteps = (): ScriptStep[] => readJson<ScriptStep[]>(recorded('scripts.json'));
const stepIndex = (label: string): number => {
  const index: number = scriptSteps().findIndex((step) => step.label === label);
  if (index === -1) throw new Error('scripts.json has no ' + label + ' step');
  return index;
};
const plant = (): Plant => readJson<Plant>(recorded('plants.json'));
const hashes = (name: string): Hashes => readJson<Hashes>(recorded('hashes-' + name + '.json'));
const writerUnits = (): WriterUnit[] => loadYamlFile<{ units: WriterUnit[] }>(recordedRel(CONTENT_REL + '/manifest.yaml')).units;
// The writer unit id at a route: the recording's prep picked the ids, the IA fixes the routes.
const idAt = (route: string): string => {
  const ids: string[] = writerUnits().filter((u) => u.route === route).map((u) => u.unit_id);
  if (ids.length !== 1) throw new Error('expected 1 recorded writer row at route ' + route + ', got ' + JSON.stringify(ids));
  return ids[0];
};
const rewriteIds = (): string[] => Object.keys(SAVED_RECORDS).map(idAt);
const pageRel = (unit: WriterUnit): string => CONTENT_REL + '/' + unit.path;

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
    '/.temp/website-inputs/parent.json',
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
    fs.writeFileSync(path.join(root(), '.temp', 'website-inputs', 'parent.json'), JSON.stringify({
      '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'write-content',
      blueprint: 'local-business-website', phase: 'content-writing',
      inputs: {}, outputs: { log_path: '/.temp/website-inputs/parent.md' },
    }, null, 2) + '\n');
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

  test('c1: a real batch-lane rewrite reproduces the recorded items', () => {
    expect(rewritten.code, rewritten.stderr).toBe(0);
    const emitted: Item[] = fs
      .readdirSync(path.join(root(), '.temp/replay/rewrite'))
      .sort()
      .flatMap((name) => readJson<BatchHandoff>(path.join(root(), '.temp/replay/rewrite', name)).work.items);
    expect(byUnit(emitted)).toEqual(byUnit(handoffItems(/^website-writing-r2-b\d+\.json$/)));
  });

  test('c2: create after sync emits nothing, and create after review emits the planted unit only if its bytes still differ', () => {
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
    expect(emitted, 'a passing review keeps the pages it edited current unless an edit outside the writer moved them first').toEqual(changed.filter((id) => id === plant().unit));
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

  // The transcript holds numbered copies of the pre-review pages. Use the
  // before record's digests to identify their exact bytes, not shell separators.
  function preReviewPages(before: Readonly<Record<string, { sha256: string }>>): [string, string][] {
    const dir: string = sessionDirs(REC).find((name) => name.replace(/^\d+-/, '') === 'review') as string;
    const blocks: Block[] = (childEntries(sessionAt(REC, dir)) as Entry[])
      .filter((entry) => entry.type === 'assistant' || entry.type === 'user')
      .flatMap((entry) => (Array.isArray(entry.message?.content) ? entry.message.content : []));
    const copies: Map<string, string> = new Map(blocks
      .filter((block) => block.type === 'tool_result' && block.is_error !== true)
      .flatMap((block): [string, string][] => {
        const text: string = typeof block.content === 'string' ? block.content : (block.content ?? []).map((part) => part.text ?? '').join('\n');
        return [...text.matchAll(/^ *1\t[^\n]*(?:\n(?! *1\t) *\d+\t[^\n]*)*/gm)].map(([numbered]) => {
          const page: string = numbered.replace(/^ *\d+\t/gm, '') + '\n';
          return [createHash('sha256').update(page).digest('hex'), page];
        });
      }));
    return Object.entries(before).map(([rel, { sha256 }]): [string, string] => {
      const page: string | undefined = copies.get(sha256);
      if (page === undefined) throw new Error('pre-review page missing from transcript: ' + rel + ' (' + sha256 + ')');
      return [rel, page];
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
    const saved: [string, string][] = preReviewPages(committedBefore.pages).map(([rel, text]): [string, string] => {
      const abs: string = path.join(project.root, CONTENT_REL, rel);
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
});
