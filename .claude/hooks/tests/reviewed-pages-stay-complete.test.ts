/**
 * reviewed-pages-stay-complete Test
 *
 * A passing website write-review-copy completion keeps the writer's outcome
 * current for the pages it edited. In a scratch project a writer lane records
 * its units complete through the real evaluator, the real
 * check-review-edit.ts `record` writes the review's `<log stem>.before.json`,
 * the review edits pages, and completeDispatchResult completes the review
 * dispatch. Then:
 * - a reviewed unit reads complete and current (unitStatus), createBatchItems
 *   (batch-lane create's emitted-items rule) does not re-emit it, and the
 *   verification-gate reader (problemRecordContext) reads the superseding
 *   record;
 * - a page edited outside the review before it, a page edited after it and a
 *   unit whose spec changed still read pending;
 * - a before file without per-page sha256 supersedes nothing;
 * - a review that does not pass completion supersedes nothing.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, rootSpecPath, specPath } from '../infrastructure/paths';
import { invalidateCache as invalidateSkillRegistry } from '../infrastructure/skill-registry';
import { mutateHookStateStrict } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { parseBlueprintPhases, parseWorkspaceStateSnapshot } from '../infrastructure/phase-actor';
import { withLeaseAdmission } from '../infrastructure/session-lease';
import { problemRecordContext } from '../infrastructure/verification-gates';
import { completeDispatchResult, type CompletionResult } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';
import { createBatchItems } from '../../skills/_shared/scripts/batch-size-fit';
import { evaluateAttempt, readOutcomes, unitStatus, type StoredUnitOutcome } from '../../skills/_shared/scripts/unit-outcomes';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const RECORD_SCRIPT: string = path.join(repoRoot, '.claude/skills/write-review-copy/scripts/check-review-edit.ts');
const WRITER = 'write-batch';
const REVIEW = 'write-review-copy';
const SESSION = 'sess-reviewed-pages';
const SITES_REL = '.spec/workspaces/website/deliverables/writing';

let project: TempProjectRoot;
let previousCwd = '';

const sha256 = (text: string | Buffer): string => crypto.createHash('sha256').update(text).digest('hex');

const pageText = (title: string, body: string): string => [
  '---',
  'title: ' + title,
  '---',
  '',
  '<!-- section: hero -->',
  '# ' + title,
  '',
  body,
  '<!-- /section -->',
  '',
  '<!-- METADATA -->',
  '',
].join('\n');

function writeFile(file: string, content: string): string {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

function writeSkill(name: string): void {
  writeFile(
    path.join(project.root, '.claude', 'skills', name, 'SKILL.md'),
    '---\nname: ' + name + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + name + '\n',
  );
}

interface Site {
  dir: string;
  pages: string;
  manifest: string;
  pagePath: (unit: string) => string;
  specPath: (unit: string) => string;
  writerHandoff: string;
}

// Writer lane: manifest.yaml and unit-outcomes.json beside the pages dir (the
// review's deliverable_dir), one page and one spec per unit, every unit
// recorded complete by one real writer attempt.
function buildSite(label: string, units: string[]): Site {
  const dir = path.join(project.root, SITES_REL, 'site-' + label);
  const pages = path.join(dir, 'pages');
  const pagePath = (unit: string): string => path.join(pages, unit + '.md');
  const specFile = (unit: string): string => path.join(dir, 'specs', unit + '.yaml');
  for (const unit of units) {
    writeFile(pagePath(unit), pageText(unit, 'Writer draft for ' + unit + '.'));
    writeFile(specFile(unit), 'unit: ' + unit + '\n');
  }
  const manifest = writeFile(path.join(pages, 'manifest.yaml'), [
    'blueprint: test-blueprint',
    'output_dir: ' + pages,
    'units:',
    ...units.flatMap((unit) => [
      '- unit_id: ' + unit,
      '  path: ' + unit + '.md',
      '  spec_path: ' + specFile(unit),
      '  status: pending',
    ]),
    '',
  ].join('\n'));
  const writerHandoff = path.join(dir, 'writer-r1.json');
  const writerLog = path.join(dir, 'writer-r1.md');
  writeFile(writerHandoff, JSON.stringify({
    '$schema': 'handoff-v1',
    id: 'writer-r1-' + label,
    mode: 'blueprint',
    skill: WRITER,
    blueprint: 'test-blueprint',
    phase: 'content-writing',
    inputs: { manifest_path: manifest },
    outputs: { log_path: writerLog },
    work: { items: units.map((unit) => ({ unit_id: unit, path: pagePath(unit) })) },
  }, null, 2) + '\n');
  writeFile(writerLog, '---\n' + [
    'skill: ' + WRITER,
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((unit) => ['  - unit_id: ' + unit, '    result: done', '    outputs: []', '    findings: []']),
  ].join('\n') + '\n---\n\n# writer log\n');
  evaluateAttempt(writerHandoff, writerLog);
  return { dir, pages, manifest, pagePath, specPath: specFile, writerHandoff };
}

function recordBefore(site: Site, beforeFile: string): void {
  fs.mkdirSync(path.dirname(beforeFile), { recursive: true });
  const proc = Bun.spawnSync(['bun', RECORD_SCRIPT, 'record', 'website', site.pages, beforeFile], {
    cwd: project.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, CLAUDE_PROJECT_DIR: project.root },
  });
  expect(proc.exitCode, 'record exited ' + proc.exitCode + ': ' + proc.stderr.toString()).toBe(0);
}

interface Review {
  dispatch: SkillDispatch;
  handoff: ParsedHandoff;
  logAbs: string;
  beforeAbs: string;
}

// Review dispatch whose outputs.deliverable_dir is the writer pages dir; the
// before file sits at <log_path stem>.before.json (SKILL.md Step 3).
function seedReview(label: string, site: Site): Review {
  const handoffPath = '.spec/orchestrator/handoffs/review-' + label + '.json';
  const logPath = '.spec/testing/logs/' + REVIEW + '/review-' + label + '.md';
  const handoff: ParsedHandoff = {
    id: 'review-' + label,
    skill: REVIEW,
    mode: 'direct',
    phase: 'content-writing-review',
    inputs: {},
    outputs: { deliverable_dir: path.relative(project.root, site.pages), log_path: logPath },
  };
  writeFile(path.join(project.root, handoffPath), JSON.stringify(handoff, null, 2) + '\n');
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: REVIEW,
    handoff_path: handoffPath,
    log_path: logPath,
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: Date.now() - 1000,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  const logAbs = path.join(project.root, logPath);
  return { dispatch, handoff, logAbs, beforeAbs: logAbs.replace(/\.md$/, '.before.json') };
}

function writeReviewLog(review: Review, result: 'DONE' | 'FAILED'): void {
  writeFile(review.logAbs, '---\nskill: ' + REVIEW + '\nresult: ' + result + '\ncoverage: complete\n---\n\n# review log\n\n## Edits\n');
}

function complete(review: Review): CompletionResult | null {
  return completeDispatchResult(review.dispatch, { skillName: REVIEW, argsPath: review.dispatch.handoff_path, handoff: review.handoff });
}

function writerRecord(site: Site, unit: string): StoredUnitOutcome {
  const store = readOutcomes(path.dirname(site.manifest));
  const record = Object.values(store.requests).map((request) => request.units[unit]).find((entry) => entry !== undefined);
  expect(record, 'writer record for ' + unit).toBeDefined();
  return record as StoredUnitOutcome;
}

function emittedUnits(site: Site, units: string[]): string[] {
  const manifest = load(fs.readFileSync(site.manifest, 'utf8')) as Record<string, unknown>;
  return createBatchItems({ unit_ids: units }, path.dirname(site.manifest), manifest, site.pages).map((item) => item.unit_id as string);
}

beforeAll(() => {
  project = createTempProjectRoot('reviewed-pages-stay-complete-');
  resetRepoRootCache();
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);
  writeSkill(REVIEW);
  writeSkill(WRITER);
  invalidateSkillRegistry();
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
  resetRepoRootCache();
});

beforeEach(() => {
  resetHookState();
  invalidateSkillRegistry();
  fs.rmSync(specPath('orchestrator', 'effort-evidence.jsonl'), { force: true });
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

describe('a passing website review keeps reviewed writer units current', () => {
  // reviewed: edited only by the review. outside: edited outside any review
  // before the review recorded. after: edited by the review, then edited
  // again outside it. specdrift: its spec changed between the writer record
  // and the review, then the review edited it.
  // untouched: the review never edits it.
  const units = ['reviewed', 'outside', 'after', 'specdrift', 'untouched'];
  let site: Site;
  let review: Review;
  let result: CompletionResult | null;

  beforeAll(() => {
    resetHookState();
    site = buildSite('pass', units);
    writeFile(site.pagePath('outside'), pageText('outside', 'Edited outside any review.'));
    writeFile(site.specPath('specdrift'), 'unit: specdrift\nchanged: true\n');
    review = seedReview('pass', site);
    recordBefore(site, review.beforeAbs);
    for (const unit of ['reviewed', 'outside', 'after', 'specdrift']) {
      writeFile(site.pagePath(unit), pageText(unit, 'Reviewed copy for ' + unit + '.'));
    }
    writeReviewLog(review, 'DONE');
    result = complete(review);
    writeFile(site.pagePath('after'), pageText('after', 'Edited after the review.'));
  });

  test('the review completion passes', () => {
    expect(result?.outcome, JSON.stringify(result)).toBe('passed');
  });

  test('the before file stores each page pre-review sha256', () => {
    const before = JSON.parse(fs.readFileSync(review.beforeAbs, 'utf8')) as { pages: Record<string, { sha256?: string }> };
    expect(before.pages['untouched.md'].sha256).toBe(sha256(fs.readFileSync(site.pagePath('untouched'))));
  });

  test('a reviewed unit reads complete and current, with the reviewed hash and the review log as source', () => {
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'reviewed' })).toBe('complete');
    const record = writerRecord(site, 'reviewed');
    expect(record.current).toBe(true);
    const key = Object.keys(record.artifact_revision).find((declared) => declared.endsWith('/reviewed.md')) as string;
    expect(record.artifact_revision[key]).toBe(sha256(fs.readFileSync(site.pagePath('reviewed'))));
    expect(record.evidence.log_path).toBe(review.dispatch.log_path);
    expect(record.attempt_id).toBe('review-pass');
  });

  test('batch-lane create does not re-emit a reviewed unit', () => {
    expect(emittedUnits(site, units)).toEqual(['outside', 'after', 'specdrift']);
  });

  test('the verification-gate reader reads the superseding record', () => {
    const writerHandoff = JSON.parse(fs.readFileSync(site.writerHandoff, 'utf8')) as ParsedHandoff;
    const ctx = problemRecordContext(writerHandoff, site.writerHandoff, null);
    expect(ctx.evaluator?.unit_revisions.reviewed.attempt_id).toBe('review-pass');
    expect(ctx.perUnitArtifacts.get('reviewed')).toEqual({ [Object.keys(writerRecord(site, 'reviewed').artifact_revision)[0]]: sha256(fs.readFileSync(site.pagePath('reviewed'))) });
  });

  test('a page edited outside the review before it still reads pending', () => {
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'outside' })).toBe('pending');
    expect(writerRecord(site, 'outside').attempt_id).toBe('writer-r1-pass');
  });

  test('a page edited after the review still reads pending', () => {
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'after' })).toBe('pending');
  });

  test('a unit whose spec input changed still reads pending', () => {
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'specdrift' })).toBe('pending');
  });

  test('a unit the review did not edit stays complete on its writer record', () => {
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'untouched' })).toBe('complete');
    expect(writerRecord(site, 'untouched').attempt_id).toBe('writer-r1-pass');
  });
});

describe('a before file without per-page sha256 supersedes nothing', () => {
  test('a reviewed unit recorded under the older before shape reads pending', () => {
    resetHookState();
    const site = buildSite('old-shape', ['reviewed']);
    const review = seedReview('old-shape', site);
    recordBefore(site, review.beforeAbs);
    const before = JSON.parse(fs.readFileSync(review.beforeAbs, 'utf8')) as { pages: Record<string, Record<string, unknown>> };
    for (const page of Object.values(before.pages)) delete page.sha256;
    writeFile(review.beforeAbs, JSON.stringify(before, null, 2) + '\n');
    writeFile(site.pagePath('reviewed'), pageText('reviewed', 'Reviewed copy.'));
    writeReviewLog(review, 'DONE');
    expect(complete(review)?.outcome).toBe('passed');
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'reviewed' })).toBe('pending');
  });
});

describe('a website review that does not pass completion supersedes nothing', () => {
  test('a FAILED review leaves the reviewed unit pending and the store unchanged', () => {
    resetHookState();
    const site = buildSite('failed', ['reviewed']);
    const review = seedReview('failed', site);
    recordBefore(site, review.beforeAbs);
    writeFile(site.pagePath('reviewed'), pageText('reviewed', 'Reviewed copy.'));
    writeReviewLog(review, 'FAILED');
    const storeFile = path.join(path.dirname(site.manifest), 'unit-outcomes.json');
    const storeBefore = fs.readFileSync(storeFile, 'utf8');
    expect(complete(review)?.outcome).toBe('blocked');
    expect(unitStatus(path.dirname(site.manifest), { unit_id: 'reviewed' })).toBe('pending');
    expect(fs.readFileSync(storeFile, 'utf8')).toBe(storeBefore);
  });

  test('a writer-store read failure keeps the review phase open', async () => {
    const workspaceRel: string = '.claude/workspaces/website';
    const blueprintRel: string = workspaceRel + '/blueprints/local-business-website.md';
    for (const relativePath of [workspaceRel + '/manifest.yaml', blueprintRel]) {
      writeFile(path.join(project.root, relativePath), fs.readFileSync(path.join(repoRoot, relativePath), 'utf8'));
    }
    fs.cpSync(path.join(repoRoot, '.claude/schemas'), path.join(project.root, '.claude/schemas'), { recursive: true });
    writeFile(rootSpecPath('orchestrator', 'state.md'), '---\nworkspace: website\n---\n');
    resetWorkspaceCache();

    const blueprint: string = 'website/local-business-website';
    const phase: string = 'content-writing-review';
    const phaseIndex: number = parseBlueprintPhases(blueprint)?.findIndex((entry) => entry.name === phase) ?? -1;
    expect(phaseIndex).toBeGreaterThanOrEqual(0);
    const statePath: string = specPath('orchestrator', 'state.md');
    writeFile(statePath, [
      '---',
      'mode: blueprint',
      'workspace: website',
      'blueprint: ' + blueprint,
      'workflow_state: ready',
      'phase: ' + phase,
      'current_phase_index: ' + phaseIndex,
      'phase_entered_at: ' + (Date.now() - 10_000),
      '---',
      '# state',
    ].join('\n'));

    const site: Site = buildSite('store-failure', ['reviewed']);
    const review: Review = seedReview('store-failure', site);
    review.handoff.mode = 'blueprint';
    review.handoff.blueprint = blueprint;
    writeFile(path.join(project.root, review.dispatch.handoff_path), JSON.stringify({ $schema: 'handoff-v1', ...review.handoff }));
    const lease = await withLeaseAdmission(SESSION, Date.now(), async () => ({ decision: 'allow' }));
    expect(lease.status).toBe('owner');
    recordBefore(site, review.beforeAbs);
    writeFile(site.pagePath('reviewed'), pageText('reviewed', 'Reviewed copy.'));
    writeReviewLog(review, 'DONE');
    const storePath: string = path.join(site.pages, 'unit-outcomes.json');
    writeFile(storePath, '{');

    expect(complete(review)).toMatchObject({ outcome: 'blocked', code: 'SKILL_FAILURE' });
    expect(parseWorkspaceStateSnapshot(fs.readFileSync(statePath, 'utf8'), statePath)?.phase).toBe(phase);
  });
});
