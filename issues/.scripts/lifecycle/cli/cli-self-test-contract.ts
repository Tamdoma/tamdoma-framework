#!/usr/bin/env bun

import { runSpawnSync } from '../../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { createdFor } from '../first-add-timestamp';
import { asMap, loadYamlMap } from '../run-status-protocol';
import {
  parseIssueState,
  parseSeriesLeaf,
  parseSeriesState,
  seriesStateToYamlMap,
  writeYaml
} from '../config-state-codec';
import {
  assert,
  assertSeriesMatchesPhysical,
  createIssueState,
  findSeriesLeavesByPhase,
  readIssuePhase,
  readSeriesLeafPhase,
  writeIssuePhase
} from '../repository-discovery';
import { readRunStatusByTargetRequest } from '../run-status-store';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { execGit } from '../run-status-blocks';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, writeFixtureFile } from '../self-test-support';
import { writeRunStatusFixture } from '../run-status-self-test-support';
import { runSeedDeferredCli } from './cli-seed-deferred';

export interface LifecycleCliSubprocessResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

export function runLifecycleCliSubprocess(root: string, args: string[]): LifecycleCliSubprocessResult {
  const entryPath = path.join(import.meta.dir, '..', '..', 'lifecycle.ts');
  const result = runSpawnSync(process.execPath, [entryPath, ...args], {
    cwd: path.dirname(entryPath),
    env: { ...process.env, LIFECYCLE_EXEC_ROOT: root },
    encoding: 'utf8'
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr
  };
}

function parsedStringField(raw: string, field: string): string {
  const value: unknown = JSON.parse(raw);
  if (value === null || typeof value !== 'object' || !(field in value)) throw new Error(`Expected JSON field ${field}`);
  const fieldValue = (value as Record<string, unknown>)[field];
  if (typeof fieldValue !== 'string') throw new Error(`Expected JSON string field ${field}`);
  return fieldValue;
}

function createRunStatusCliFixtures(fixture: FixtureRepo): void {
  createIssueState(fixture.root, 'subprocess-current', fixture.created);
  createIssueState(fixture.root, 'subprocess-absent', fixture.created);
  createIssueState(fixture.root, 'subprocess-legacy', fixture.created);
  createIssueState(fixture.root, 'subprocess-future', fixture.created);
  createIssueState(fixture.root, 'subprocess-malformed', fixture.created);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'subprocess-current' },
    nextStep: 'planning.position.a'
  });
  writeRunStatusFixture(fixture.root, 'issues/open/subprocess-legacy/run-status.yaml', {
    next_step: 'planning.position.a'
  });
  writeFixtureFile(
    fixture.root,
    'issues/open/subprocess-future/run-status.yaml',
    'protocol: completion-records/v10\nnext_step: planning.position.a\n'
  );
  writeFixtureFile(
    fixture.root,
    'issues/open/subprocess-malformed/run-status.yaml',
    'protocol: completion-records/v2\nnext_step: planning.position.a\n'
  );
}

function cliResultMatches(result: LifecycleCliSubprocessResult, status: number, stdout: string): boolean {
  return [result.status === status, result.stdout.trim() === stdout, result.stderr.length === 0].every(Boolean);
}

function runStatusReadCliSelfTests(fixture: FixtureRepo): void {
  const absent = runLifecycleCliSubprocess(fixture.root, ['status-read', 'issue', 'subprocess-absent']);
  assert(
    cliResultMatches(
      absent,
      0,
      JSON.stringify(
        readRunStatusByTargetRequest(
          { execRoot: fixture.root, locator: { target: 'issue', slug: 'subprocess-absent' } },
          true
        )
      )
    ),
    'expected absent status-read subprocess output and exit 0'
  );
  const current = runLifecycleCliSubprocess(fixture.root, ['status-read', 'issue', 'subprocess-current']);
  const currentGolden = JSON.stringify({
    slug: 'subprocess-current',
    phase: 'P-draft',
    runStatusFilePath: 'issues/open/subprocess-current/run-status.yaml',
    statusState: 'present',
    status: { protocol: 'completion-records/v2', next_step: 'planning.position.a', records: {} },
    terminalSentence: 'Next step: Run consult-issue in slot A to write its independent planning position.'
  });
  assert(
    cliResultMatches(current, 0, currentGolden),
    'expected byte-compatible current status-read subprocess output and exit 0'
  );

  const legacy = runLifecycleCliSubprocess(fixture.root, ['status-read', 'issue', 'subprocess-legacy']);
  assert(
    legacy.status === 1 && parsedStringField(legacy.stdout, 'verdict') === 'legacy' && legacy.stderr.length === 0,
    'expected legacy status-read subprocess exit 1 without stderr'
  );
  const future = runLifecycleCliSubprocess(fixture.root, ['status-read', 'issue', 'subprocess-future']);
  assert(
    future.status === 1 &&
      parsedStringField(future.stdout, 'verdict') === 'unsupported-future' &&
      future.stderr.length === 0,
    'expected future status-read subprocess exit 1 without stderr'
  );
  const malformed = runLifecycleCliSubprocess(fixture.root, ['status-read', 'issue', 'subprocess-malformed']);
  assert(
    malformed.status === 1 &&
      parsedStringField(malformed.stdout, 'verdict') === 'malformed' &&
      malformed.stderr.length === 0,
    'expected malformed status-read subprocess exit 1 without stderr'
  );
}

function runStatusMigrateCliSelfTests(fixture: FixtureRepo): void {
  const migrateCurrent = runLifecycleCliSubprocess(fixture.root, ['status-migrate', 'issue', 'subprocess-current']);
  assert(
    migrateCurrent.status === 0 &&
      parsedStringField(migrateCurrent.stdout, 'outcome') === 'noop' &&
      migrateCurrent.stderr.length === 0,
    'expected current status-migrate subprocess exit 0 without stderr'
  );
  const migrateFuture = runLifecycleCliSubprocess(fixture.root, ['status-migrate', 'issue', 'subprocess-future']);
  assert(
    migrateFuture.status === 1 &&
      parsedStringField(migrateFuture.stdout, 'verdict') === 'unsupported-future' &&
      migrateFuture.stderr.length === 0,
    'expected future status-migrate subprocess refusal exit 1 without stderr'
  );
  const migrateMalformed = runLifecycleCliSubprocess(fixture.root, ['status-migrate', 'issue', 'subprocess-malformed']);
  assert(
    migrateMalformed.status === 1 &&
      parsedStringField(migrateMalformed.stdout, 'verdict') === 'malformed' &&
      migrateMalformed.stderr.length === 0,
    'expected malformed status-migrate subprocess refusal exit 1 without stderr'
  );
}

export function runRunStatusCliSubprocessSelfTests(fixture: FixtureRepo): void {
  createRunStatusCliFixtures(fixture);
  runStatusReadCliSelfTests(fixture);
  runStatusMigrateCliSelfTests(fixture);
}

function runPhysicalArtifactSelfTests(fixture: FixtureRepo): void {
  assertFixtureSeriesMatchesPhysical(fixture);
  assert(
    createdFor('issues/open/series/02-folder/02p-folder', fixture.root) === fixture.created,
    'expected marker-only folder created to follow a tracked representative file'
  );
  assert(
    createdFor('issues/open/series/01-sample/01s-sample.md', fixture.root) === fixture.created,
    'expected createdFor to read deterministic git first-add'
  );
  const laterCommitDate = '2026-06-30T09:00:00+02:00';
  writeFixtureFile(
    fixture.root,
    'issues/open/series/02-folder/02p-folder/implementation/plan.md',
    '# Folder Implementation\n'
  );
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'later artifact'], {
    ...process.env,
    GIT_AUTHOR_DATE: laterCommitDate,
    GIT_COMMITTER_DATE: laterCommitDate
  });
  assert(
    createdFor('issues/open/series/02-folder/02p-folder', fixture.root) === fixture.created,
    'expected directory created to stay stable when a later tracked file sorts before the scaffold'
  );
  assert(
    createdFor('issues/open/series/01-sample/01s-sample.md', fixture.root) === fixture.created,
    'expected file created derivation to survive later sibling commits'
  );
  assertSeriesMatchesPhysical(
    fixture.root,
    fixture.config,
    parseSeriesState(
      fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
      'issues/open/series/state.yaml'
    )
  );
  assertSeriesMatchesPhysical(
    fixture.root,
    fixture.config,
    parseSeriesState(
      `series: series\ncreated: '${fixture.created}'\nleaves:\n  sample: { phase: I-ready, created: '2026-05-31T06:00:00+02:00' }\n  folder: { phase: P-draft, created: '${fixture.created}' }\n  marker: { phase: P-draft, created: '${fixture.created}' }\n`,
      'issues/open/series/state.yaml'
    )
  );
  assertThrows(
    () =>
      assertSeriesMatchesPhysical(
        fixture.root,
        fixture.config,
        parseSeriesState(
          `series: series\ncreated: '${fixture.created}'\nleaves:\n  sample: { phase: I-ready, created: '2026-07-01T09:00:00+02:00' }\n  folder: { phase: P-draft, created: '${fixture.created}' }\n  marker: { phase: P-draft, created: '${fixture.created}' }\n`,
          'issues/open/series/state.yaml'
        )
      ),
    'to be at or before first-add'
  );
  const strayPrefixedArtifact = path.join(fixture.root, 'issues', 'open', 'series', '03-stray', 'P-draft-03s-stray');
  fs.mkdirSync(strayPrefixedArtifact, { recursive: true });
  assertThrows(
    () =>
      assertSeriesMatchesPhysical(
        fixture.root,
        fixture.config,
        parseSeriesState(
          fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
          'issues/open/series/state.yaml'
        )
      ),
    'Stray prefixed migration artifact'
  );
  fs.rmSync(path.join(fixture.root, 'issues', 'open', 'series', '03-stray'), { recursive: true, force: true });
}

function assertFixtureSeriesMatchesPhysical(fixture: FixtureRepo): void {
  assertSeriesMatchesPhysical(
    fixture.root,
    fixture.config,
    parseSeriesState(
      fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
      'issues/open/series/state.yaml'
    )
  );
}

function runIssueStateSelfTests(fixture: FixtureRepo): void {
  const issueRoot = path.join(fixture.root, 'issues', 'open', 'sample');
  writeIssuePhase(fixture.root, 'sample', 'C-ready');
  const writtenIssue = parseIssueState(
    fs.readFileSync(path.join(issueRoot, 'state.yaml'), 'utf8'),
    'issues/open/sample/state.yaml'
  );
  assert(
    writtenIssue.phase === 'C-ready' && writtenIssue.created === fixture.created,
    'expected issue writer to preserve created while changing phase'
  );

  createIssueState(fixture.root, 'new-issue', fixture.created);
  const createdIssue = parseIssueState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'new-issue', 'state.yaml'), 'utf8'),
    'issues/open/new-issue/state.yaml'
  );
  assert(
    createdIssue.phase === 'P-draft' &&
      createdIssue.created === fixture.created &&
      createdIssue.seed_path === undefined,
    'expected createIssueState to write initial state'
  );
  assert(
    loadYamlMap(
      fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'new-issue', 'state.yaml'), 'utf8'),
      'issues/open/new-issue/state.yaml'
    ).seed_path === undefined,
    'expected createIssueState to omit absent seed_path'
  );
  assert(
    JSON.stringify(readIssuePhase(fixture.root, 'new-issue')) ===
      JSON.stringify({
        target: 'issue',
        slug: 'new-issue',
        phase: 'P-draft',
        stateFilePath: 'issues/open/new-issue/state.yaml',
        // The creation writer records the strict posture, and the phase read carries it: the driver
        // has no other fresh view of `state.yaml` when it staffs the check.
        inspector_2: 'judge'
      }),
    'expected issue phase read shape'
  );
  assertThrows(
    () => createIssueState(fixture.root, 'new-issue', fixture.created),
    'Refusing to overwrite existing issue state'
  );
  createIssueState(fixture.root, 'seeded-issue', fixture.created, 'issues/open/seeded-issue.md');
  writeIssuePhase(fixture.root, 'seeded-issue', 'P-synth');
  const seededCreatedIssue = parseIssueState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'seeded-issue', 'state.yaml'), 'utf8'),
    'issues/open/seeded-issue/state.yaml'
  );
  assert(
    seededCreatedIssue.seed_path === 'issues/open/seeded-issue.md' && seededCreatedIssue.phase === 'P-synth',
    'expected issue seed_path to survive phase write'
  );
}

function runSeriesStateSelfTests(fixture: FixtureRepo): void {
  const seededFixtureSeriesPath = path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml');
  const fixtureSeriesState = parseSeriesState(
    fs.readFileSync(seededFixtureSeriesPath, 'utf8'),
    'issues/open/series/state.yaml'
  );
  writeYaml(
    seededFixtureSeriesPath,
    seriesStateToYamlMap({ ...fixtureSeriesState, seed_path: 'issues/open/series.md' })
  );
  transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'sample', 'C-ready');
  const writtenSeries = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(
    writtenSeries.leaves.sample.phase === 'C-ready' &&
      writtenSeries.leaves.sample.created === fixture.created &&
      writtenSeries.seed_path === 'issues/open/series.md',
    'expected series writer to preserve created while changing phase'
  );
  const reparsedCreated = loadYamlMap(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  ).leaves;
  assert(
    parseSeriesLeaf(asMap(reparsedCreated, 'leaves').sample, 'sample').created === fixture.created,
    'expected created to re-read as a string'
  );
  writeFixtureFile(
    fixture.root,
    'issues/worktrees/phantom/state.yaml',
    `series: phantom\ncreated: '${fixture.created}'\nleaves:\n  nested: { phase: C-ready, created: '${fixture.created}' }\n`
  );
  const leaves = findSeriesLeavesByPhase(fixture.root, fixture.config, 'C-ready');
  assert(
    leaves.length === 1 && leaves[0].artifactRepoPath === 'issues/open/series/01-sample/01s-sample.md',
    'expected discovery helper to return the physical artifact path'
  );
  assertThrows(
    () => transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'folder', 'D-merge'),
    'Illegal series transition'
  );
  assert(
    JSON.stringify(readSeriesLeafPhase(fixture.root, 'series', 'folder')) ===
      JSON.stringify({
        target: 'series',
        series: 'series',
        leaf: 'folder',
        phase: 'P-draft',
        stateFilePath: 'issues/open/series/state.yaml'
      }),
    'expected series leaf phase read shape'
  );
  assertThrows(
    () => readSeriesLeafPhase(fixture.root, 'series', 'missing'),
    'Expected series:missing in issues/open/series/state.yaml'
  );
}

// The O1 bounce-cap contract: `C-ready -> C-fix` is the one increment site, every other writer
// carries the count, the phase read surfaces it, and the `seed-deferred` verb refuses below the cap
// and files the attributed portable seed at it.
function runReviewRoundsSelfTests(fixture: FixtureRepo): void {
  const stateFilePath = path.join(fixture.root, 'issues', 'open', 'sample', 'state.yaml');
  const readSample = (): ReturnType<typeof parseIssueState> =>
    parseIssueState(fs.readFileSync(stateFilePath, 'utf8'), 'issues/open/sample/state.yaml');
  const logs: string[] = [];
  const context = { execRoot: fixture.root, log: (message: string): void => void logs.push(message) };
  const seedParams = {
    seed_slug: 'deferred-finding',
    observed: 'A helper duplicates an existing formatter.',
    expected: 'The change reuses the existing formatter.',
    justification: 'cleanup with no behavior change'
  };
  const fileSeed = (overrides: Partial<typeof seedParams>, target = 'sample'): void =>
    void runSeedDeferredCli(
      ['seed-deferred', 'issue', target, JSON.stringify({ ...seedParams, ...overrides })],
      context
    );
  writeIssuePhase(fixture.root, 'sample', 'C-ready');
  writeIssuePhase(fixture.root, 'sample', 'C-fix');
  assert(readSample().review_rounds === 1, 'expected the C-ready -> C-fix bounce to count a review round');
  assertThrows(() => fileSeed({}), 'requires the bounce cap');
  writeIssuePhase(fixture.root, 'sample', 'C-ready');
  assert(readSample().review_rounds === 1, 'expected C-fix -> C-ready to carry the review round count');
  writeIssuePhase(fixture.root, 'sample', 'C-fix');
  assert(readSample().review_rounds === 2, 'expected the second bounce to reach the cap');
  assert(readIssuePhase(fixture.root, 'sample').review_rounds === 2, 'expected the phase read to carry the count');
  createIssueState(fixture.root, 'uncapped', fixture.created);
  assertThrows(() => fileSeed({}, 'uncapped'), 'requires a check-phase source');
  assertThrows(() => fileSeed({ seed_slug: 'Bad_Slug' }), 'kebab-case issue slug');
  assertThrows(() => fileSeed({ seed_slug: 'sample' }), 'must differ from the source issue');
  fileSeed({});
  const seed = fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'deferred-finding.md'), 'utf8');
  assert(
    seed.startsWith('# Seeded Issue\n') &&
      seed.includes('Deferred non-blocking finding from issue:sample at broad-review round 2 (bounce cap).') &&
      seed.includes('Non-blocking per the reviewing slot: cleanup with no behavior change'),
    'expected the deferred seed to carry the report shape, the attribution, and the justification'
  );
  assert(
    logs.some((line) => line.includes('issues/open/deferred-finding.md')),
    'expected seed-deferred to log the filed seed path'
  );
  assertThrows(() => fileSeed({}), 'Refusing to overwrite existing open-issue entry');
  assertThrows(() => fileSeed({ seed_slug: 'uncapped' }), 'Refusing to overwrite existing open-issue entry');
  transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'sample', 'C-ready');
  transitionSeriesLeaf(fixture.root, fixture.config, 'series', 'sample', 'C-fix');
  const seriesState = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', 'series', 'state.yaml'), 'utf8'),
    'issues/open/series/state.yaml'
  );
  assert(seriesState.leaves.sample.review_rounds === 1, 'expected the series bounce to count a review round');
  assert(
    readSeriesLeafPhase(fixture.root, 'series', 'sample').review_rounds === 1,
    'expected the series phase read to carry the count'
  );
}

export function runFixtureLifecycleSelfTests(createFixture: FixtureRepoFactory): FixtureRepo {
  const fixture = createFixture();
  runPhysicalArtifactSelfTests(fixture);
  runIssueStateSelfTests(fixture);
  runSeriesStateSelfTests(fixture);
  runReviewRoundsSelfTests(createFixture());
  return fixture;
}

export {
  STATUS_MIGRATE_USAGE,
  STATUS_READ_USAGE,
  STATUS_RECONCILE_MERGE_USAGE,
  STATUS_VERDICT_USAGE,
  STATUS_WRITE_USAGE
} from './cli-interface';
export type { CliContext, CliOutcome, TransitionCliContext } from './cli-interface';
