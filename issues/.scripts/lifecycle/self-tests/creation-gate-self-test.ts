#!/usr/bin/env bun

// W4 — the creation-time operator gate. Three things are policed here: the two risk-posture fields
// parse, default fail-closed, and survive a phase transition; the closed house-rule table parses and
// answers `park` for anything it does not name; and the two paths a block can take under it are the
// only two paths a block can take.

import * as fs from 'fs';
import * as path from 'path';
import { parseIssueState, parseSeriesState, readConfig } from '../config-state-codec';
import { assert, createIssueState, writeIssuePhase, writeSeriesLeafPosture } from '../repository-discovery';
import { writeIssueDependencies } from '../issue-state-fields-store';
import { transitionSeriesLeaf } from '../lifecycle-repository';
import { runStatusBlockedLedger } from '../run-status-boundaries';
import { execGit, openRunStatusBlock } from '../run-status-blocks';
import { asPresentRunStatusRead } from '../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../run-status-transitions';
import { resolveIssueInspectorRole, resolveIssueMergeHold } from '../creation-gate-policy';
import type { FixtureRepo, FixtureRepoFactory } from '../self-test-support';
import { assertThrows, assertThrowsContaining, writeFixtureFile } from './fixture-repository';
import { advanceIssueToReady } from '../run-status-self-test-support';
import { createSeriesFixture } from './run-status-fixtures';

const POSTURE_SLUG = 'posture-import';

function issueStateYaml(created: string, tail: string): string {
  return `slug: ${POSTURE_SLUG}\nphase: P-draft\ncreated: '${created}'\n${tail}`;
}

// A seed with no posture answers still imports; what it gets is the strict posture, not an absence
// the check phase would later have to guess about.
function runPostureDefaultSelfTests(created: string): void {
  const bare = parseIssueState(issueStateYaml(created, ''));
  assert(
    bare.inspector_2 === undefined && bare.merge_hold === undefined,
    'expected the parser to record only what the file says'
  );
  assert(
    resolveIssueInspectorRole(bare.inspector_2) === 'judge' && resolveIssueMergeHold(bare.merge_hold) === 'no',
    'expected the fail-closed posture defaults for a seed carrying no posture answers'
  );

  const answered = parseIssueState(issueStateYaml(created, 'inspector_2: implementer\nmerge_hold: yes\n'));
  assert(
    answered.inspector_2 === 'implementer' && answered.merge_hold === 'yes',
    'expected a grill-locked posture to parse'
  );
  assert(
    resolveIssueInspectorRole(answered.inspector_2) === 'implementer' &&
      resolveIssueMergeHold(answered.merge_hold) === 'yes',
    'expected an answered posture to win over the default'
  );

  assertThrows(
    () => parseIssueState(issueStateYaml(created, 'inspector_2: consultant\n')),
    'Expected state.yaml.inspector_2 to be one of implementer, judge'
  );
  assertThrows(
    () => parseIssueState(issueStateYaml(created, 'merge_hold: maybe\n')),
    'Expected state.yaml.merge_hold to be one of yes, no'
  );
  assertThrowsContaining(() => parseIssueState(issueStateYaml(created, 'inspector2: judge\n')), ['state.yaml']);
}

function runPostureRoundTripSelfTest(fixture: FixtureRepo): void {
  createIssueState(fixture.root, POSTURE_SLUG, fixture.created);
  const stateFilePath = path.join(fixture.root, 'issues', 'open', POSTURE_SLUG, 'state.yaml');
  writeFixtureFile(
    fixture.root,
    `issues/open/${POSTURE_SLUG}/state.yaml`,
    issueStateYaml(fixture.created, 'inspector_2: implementer\nmerge_hold: yes\n')
  );
  writeIssuePhase(fixture.root, POSTURE_SLUG, 'P-synth');
  const carried = parseIssueState(fs.readFileSync(stateFilePath, 'utf8'));
  assert(
    carried.inspector_2 === 'implementer' && carried.merge_hold === 'yes',
    'expected a phase transition to carry both posture fields forward'
  );
  runSeriesLeafPostureCarrySelfTest(fixture);
}

// The same rule on the series-leaf writers. W5 staffs the check from `inspector_2`, so a leaf that
// lost it at its first transition would silently review at the strict default from then on.
function runSeriesLeafPostureCarrySelfTest(fixture: FixtureRepo): void {
  const series = 'posture-series';
  createSeriesFixture({ root: fixture.root, series, leaf: 'alpha', created: fixture.created });
  execGit(fixture.root, ['add', '.']);
  execGit(fixture.root, ['commit', '-m', 'add posture series fixture'], {
    ...process.env,
    GIT_AUTHOR_DATE: fixture.created,
    GIT_COMMITTER_DATE: fixture.created
  });
  writeSeriesLeafPosture(fixture.root, series, 'alpha', { inspector_2: 'implementer', merge_hold: 'yes' });
  const config = readConfig(fixture.root);
  transitionSeriesLeaf(fixture.root, config, series, 'alpha', 'P-synth');
  const carried = parseSeriesState(
    fs.readFileSync(path.join(fixture.root, 'issues', 'open', series, 'state.yaml'), 'utf8')
  ).leaves.alpha;
  assert(
    carried.phase === 'P-synth' && carried.inspector_2 === 'implementer' && carried.merge_hold === 'yes',
    'expected a series-leaf transition to carry both posture fields forward'
  );
}


function openBlock(
  fixture: FixtureRepo,
  slug: string,
  route: Record<string, string>
): ReturnType<typeof asPresentRunStatusRead> {
  return asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'A quality gate was already red outside this issue diff scope.',
        evidence: 'lint reports two pre-existing findings in files this issue does not touch.',
        route
      })
    })
  );
}

function readyIssue(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
}

// Everything the table does not name parks: the block stays open at `block.resolve`, which is the
// evidence the driver benches on and the board renders as parked.
function runUncoveredBlockParksSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'house-rule-park');
  const opened = openBlock(fixture, 'house-rule-park', {
    kind: 'operator-decision',
    necessity: 'The surviving choice changes operator scope.'
  });
  assert(opened.status.next_step === 'block.resolve', 'expected an uncovered block kind to hold at block.resolve');
  const ledger = runStatusBlockedLedger(opened.status);
  if (ledger === undefined) throw new Error('expected a blocked ledger after open-block');
  assert(ledger.events.length === 1, 'expected a parked block to leave exactly one unresolved opening');
}

// The cross-issue ordering declaration, on the same fail-closed terms as the posture keys: absent
// parses exactly as before, present parses as a slug list, a malformed value refuses by name, and a
// phase transition carries it forward — a declaration lost at the first transition would stop being
// enforced without anything saying so.
function runDependsOnSelfTests(fixture: FixtureRepo): void {
  const absent = parseIssueState(issueStateYaml(fixture.created, ''));
  assert(absent.depends_on === undefined, 'expected an absent declaration to stay absent');
  const declared = parseIssueState(issueStateYaml(fixture.created, 'depends_on:\n  - packet-lane-turn-overhead\n'));
  assert(
    declared.depends_on?.join(',') === 'packet-lane-turn-overhead',
    `expected the declaration parsed, got ${JSON.stringify(declared.depends_on)}`
  );
  assertThrowsContaining(
    () => parseIssueState(issueStateYaml(fixture.created, 'depends_on: []\n')),
    ['state.yaml.depends_on', 'at least one open issue slug']
  );
  assertThrowsContaining(
    () => parseIssueState(issueStateYaml(fixture.created, 'depends_on: one-slug\n')),
    ['state.yaml.depends_on']
  );
  assertThrowsContaining(
    () => parseIssueState(issueStateYaml(fixture.created, 'depends_on:\n  - ../outside\n')),
    ['state.yaml.depends_on', 'kebab-case issue slug', '../outside']
  );
  assertThrowsContaining(() => parseIssueState(issueStateYaml(fixture.created, 'dependson: x\n')), ['state.yaml']);
  const slug = 'depends-on-carry';
  createIssueState(fixture.root, slug, fixture.created);
  const stateFilePath = path.join(fixture.root, 'issues', 'open', slug, 'state.yaml');
  writeFixtureFile(
    fixture.root,
    `issues/open/${slug}/state.yaml`,
    `slug: ${slug}\nphase: P-draft\ncreated: '${fixture.created}'\ndepends_on:\n  - packet-lane-turn-overhead\n`
  );
  writeIssuePhase(fixture.root, slug, 'P-synth');
  assert(
    parseIssueState(fs.readFileSync(stateFilePath, 'utf8')).depends_on?.join(',') === 'packet-lane-turn-overhead',
    'expected a phase transition to carry the declaration forward'
  );
  createIssueState(fixture.root, 'packet-lane-turn-overhead', fixture.created);
  writeIssueDependencies(fixture.root, slug, ['packet-lane-turn-overhead']);
  assert(
    parseIssueState(fs.readFileSync(stateFilePath, 'utf8')).depends_on?.join(',') === 'packet-lane-turn-overhead',
    'expected the dependency writer to persist its declaration'
  );
  writeIssueDependencies(fixture.root, slug, []);
  assert(
    parseIssueState(fs.readFileSync(stateFilePath, 'utf8')).depends_on === undefined,
    'expected the dependency writer to clear the declaration'
  );
}

export function runCreationGateSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runPostureDefaultSelfTests(fixture.created);
  runDependsOnSelfTests(createFixture());
  runPostureRoundTripSelfTest(fixture);
  runUncoveredBlockParksSelfTest(fixture);
}
