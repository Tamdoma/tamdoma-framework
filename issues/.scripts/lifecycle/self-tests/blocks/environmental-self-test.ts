#!/usr/bin/env bun

// The environmental route: a block whose cause lives in repo or host state always parks — no
// recovery dispatch, no house-rule override — and only the scripted preflight verb (re-running the
// recorded failing check) clears it for re-dispatch. Plan amendments stay reserved for blocks whose
// cause is plan semantics.

import * as fs from 'fs';
import * as path from 'path';
import { RUN_STATUS_PROTOCOL_V6, RUN_STATUS_PROTOCOL_V7 } from '../../lifecycle-model';
import { parseIssuesConfig } from '../../config-state-codec';
import { assert, createIssueState } from '../../repository-discovery';
import { runStatusBlockedLedger } from '../../run-status-boundaries';
import { execGit, invalidatedRecordsForResolvedBlock, openRunStatusBlock } from '../../run-status-blocks';
import { preflightRunStatusBlock, resolveRunStatusBlock } from '../../lifecycle-repository';
import { judgeRunStatus, readRunStatus } from '../../run-status-store';
import { asPresentRunStatusRead } from '../../merge-status-reconciliation';
import { writeRunStatusNextStep } from '../../run-status-transitions';
import type { PresentRunStatusRead } from '../../run-status-model';
import { recordGateMemoEntry, resolveGateMemo } from '../../../quality/gate-memo';
import { maintainerGateOuterScopes } from '../../../quality/maintainer-gate';
import { readConfig } from '../../config-state-codec';
import type { FixtureRepo, FixtureRepoFactory } from '../../self-test-support';
import { assertThrowsContaining, writeFixtureFile } from '../../self-test-support';
import { advanceIssueToReady } from '../../run-status-self-test-support';
import { fixtureConfigYaml } from '../fixture-repository';
import { frozenV6ReaderVerdict } from '../run-status-fixtures';

// The four standing walls from the plan-lint-migration overnight run (2026-08-19/20): none of them
// was removable by any plan text, and each cycle against them re-ran recovery at supervisor rates.
const OVERNIGHT_WALLS = [
  'the worktree dependency-junction lint check fails',
  'the verification step cites a retired ledger refusal',
  'required files sit in an operator stash, absent from the main checkout',
  'the funding ladder for this lane is closed'
] as const;

function readyIssue(fixture: FixtureRepo, slug: string): void {
  createIssueState(fixture.root, slug, fixture.created);
  advanceIssueToReady(fixture.root, slug);
  writeRunStatusNextStep({
    execRoot: fixture.root,
    locator: { target: 'issue', slug },
    nextStep: 'implementation.execute'
  });
}

function openEnvironmentalBlock(
  fixture: FixtureRepo,
  slug: string,
  wall: string,
  failingCheck: string
): PresentRunStatusRead {
  return asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug },
      // These cases are about what happens to a block once it exists — parking, preflight, replay
      // root, certificate adoption — so they state the wall rather than pay to have it probed.
      // The open-time probe itself is covered by environmental-probe-self-test.
      routeEvidence: { kind: 'measured', probe: { duration_seconds: 1, cutoff_seconds: 600 } },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'The pass is walled by state no plan text can change.',
        evidence: wall,
        route: { kind: 'environmental', wall, failing_check: failingCheck }
      })
    })
  );
}

function oldestBlockId(read: PresentRunStatusRead): string {
  const opened = runStatusBlockedLedger(read.status)?.events[0];
  if (opened === undefined || opened.event !== 'opened') throw new Error('expected an opened block event');
  return opened.block_id;
}

// Park on open: the block holds at `block.resolve` with one unresolved opening, the ledger word
// lifts the file to v7, a frozen v6 reader answers unsupported-future, and the v7 word is refused
// inside a v6 file.
function runEnvironmentalParkSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'env-park');
  const opened = openEnvironmentalBlock(fixture, 'env-park', OVERNIGHT_WALLS[0], 'exit 1');
  assert(opened.status.next_step === 'block.resolve', 'expected an environmental block to park at block.resolve');
  assert(
    opened.status.protocol === RUN_STATUS_PROTOCOL_V7,
    'expected the environmental vocabulary to raise the status to v7'
  );
  const ledger = runStatusBlockedLedger(opened.status);
  if (ledger === undefined) throw new Error('expected a blocked ledger after open-block');
  assert(ledger.events.length === 1, 'expected a parked environmental block to leave one unresolved opening');
  const event = ledger.events[0];
  assert(
    event.event === 'opened' &&
      event.route.kind === 'environmental' &&
      event.route.wall === OVERNIGHT_WALLS[0] &&
      event.route.failing_check === 'exit 1',
    'expected the opened event to preserve the named wall and the exact failing check'
  );

  const raw = fs.readFileSync(path.join(fixture.root, opened.runStatusFilePath), 'utf8');
  const judgeContext = { phase: 'I-ready', stateFilePath: 'issues/open/env-park/state.yaml' } as const;
  assert(
    judgeRunStatus(raw, opened.runStatusFilePath, judgeContext).verdict === 'current',
    'expected a v7 environmental record to read as current'
  );
  assert(
    frozenV6ReaderVerdict(raw, opened.runStatusFilePath) === 'unsupported-future',
    'expected a reader frozen at v6 to answer unsupported-future rather than malformed'
  );
  assert(
    judgeRunStatus(raw.replace(RUN_STATUS_PROTOCOL_V7, RUN_STATUS_PROTOCOL_V6), opened.runStatusFilePath, judgeContext)
      .verdict === 'malformed',
    'expected the environmental vocabulary to be refused inside a v6 file'
  );
}

// The house-rule table cannot cover the environmental kind: the config parser refuses it as a key,
// so no rule can override the park.
function runEnvironmentalHouseRuleRefusalSelfTest(): void {
  assertThrowsContaining(
    () =>
      parseIssuesConfig(
        fixtureConfigYaml.replace('pre-existing-quality-failure: record-debt-and-proceed', 'environmental: park'),
        'environmental-house-rule.yaml'
      ),
    ['orchestrator.house_rules']
  );
}

// No amendment closes an environmental block: only the preflight action may, and only the
// environmental kind may claim that action.
function runResolutionPairingSelfTests(fixture: FixtureRepo): void {
  const parked = asPresentRunStatusRead(readRunStatus(fixture.root, 'env-park'));
  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'env-park' },
        params: JSON.stringify({
          block_id: oldestBlockId(parked),
          slot: 'b',
          resolution_action: 'implementation-plan-amended',
          resume_step: 'implementation.synthesize'
        })
      }),
    ['close an environmental block through the preflight verb']
  );

  readyIssue(fixture, 'env-reserved');
  const semantic = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'env-reserved' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'The implementation plan contradicts itself.',
        evidence: 'Two plan steps name incompatible outcomes.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );
  assertThrowsContaining(
    () =>
      resolveRunStatusBlock({
        execRoot: fixture.root,
        locator: { target: 'issue', slug: 'env-reserved' },
        params: JSON.stringify({
          block_id: oldestBlockId(semantic),
          slot: 'b',
          resolution_action: 'environmental-preflight-cleared',
          resume_step: 'implementation.execute'
        })
      }),
    ['reserve environmental-preflight-cleared for environmental blocks']
  );
}

// The scripted re-dispatch gate: a still-failing check refuses without writing, a passing check
// resolves the block and resumes at the source step as if the pass had never hit the wall.
function runPreflightVerbSelfTests(fixture: FixtureRepo): void {
  const invalidated = invalidatedRecordsForResolvedBlock(
    {
      protocol: RUN_STATUS_PROTOCOL_V7,
      next_step: 'repair.execute',
      records: { 'repair.execute': 'complete' }
    },
    'environmental-preflight-cleared',
    'repair.execute',
    'repair.execute'
  );
  assert(
    invalidated.records['repair.execute'] === undefined,
    'expected environmental-preflight-cleared to invalidate a complete repair.execute record'
  );

  const parkedPath = path.join(fixture.root, 'issues/open/env-park/run-status.yaml');
  const parkedBytes = fs.readFileSync(parkedPath, 'utf8');
  assertThrowsContaining(
    () => preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug: 'env-park' } }),
    ['Preflight check still fails']
  );
  assert(
    fs.readFileSync(parkedPath, 'utf8') === parkedBytes,
    'expected a failing preflight to leave the run-status file unchanged'
  );

  readyIssue(fixture, 'env-clear');
  openEnvironmentalBlock(fixture, 'env-clear', OVERNIGHT_WALLS[1], 'exit 0');
  const cleared = preflightRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'env-clear' }
  });
  assert(
    cleared.status.next_step === 'implementation.execute',
    'expected a cleared preflight to resume at the opening source step'
  );
  const ledger = runStatusBlockedLedger(cleared.status);
  if (ledger === undefined) throw new Error('expected a blocked ledger after preflight-block');
  const resolved = ledger.events.at(-1);
  assert(
    ledger.events.length === 2 &&
      resolved?.event === 'resolved' &&
      resolved.resolution_action === 'environmental-preflight-cleared' &&
      resolved.resume_step === 'implementation.execute',
    'expected the preflight resolution to record the cleared action against the source step'
  );
}

// POSIX quoting survives replay: a recorded check that only passes when a POSIX shell strips its
// quotes clears on every platform, because the preflight replays under bash rather than the
// platform default shell (cmd.exe on Windows, where such a check could never pass).
function runPreflightPosixQuotingSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'env-posix-quoting');
  openEnvironmentalBlock(fixture, 'env-posix-quoting', OVERNIGHT_WALLS[3], `test 'quoted' = "quoted"`);
  const cleared = preflightRunStatusBlock({
    execRoot: fixture.root,
    locator: { target: 'issue', slug: 'env-posix-quoting' }
  });
  assert(
    cleared.status.next_step === 'implementation.execute',
    'expected a single-quoted POSIX check to clear under the bash replay'
  );
}

// A bare `bun run` failing check is refused at open time: the preflight replays from the repo
// root, which has no package.json, so such a check could never pass and the block could never
// close. The same check with an explicit working-directory prefix opens normally.
function runBareBunRunRefusalSelfTest(fixture: FixtureRepo): void {
  readyIssue(fixture, 'env-bare-bun');
  assertThrowsContaining(
    () => openEnvironmentalBlock(fixture, 'env-bare-bun', OVERNIGHT_WALLS[0], 'bun run quality:protected'),
    ['bare `bun run` check cannot replay', 'cd issues/.scripts && <check>']
  );
  const prefixed = 'cd issues/.scripts && bun run quality:protected';
  const opened = openEnvironmentalBlock(fixture, 'env-bare-bun', OVERNIGHT_WALLS[0], prefixed);
  const event = runStatusBlockedLedger(opened.status)?.events[0];
  assert(
    event?.event === 'opened' && event.route.kind === 'environmental' && event.route.failing_check === prefixed,
    'expected a working-directory-prefixed bun run check to open normally'
  );
}

// Replay adoption: a preflight whose failing check is the maintainer gate adopts a green
// certificate for the current tree instead of re-executing, and a tree that moved since the
// certificate was recorded replays live and stays parked when the live run fails.
function runPreflightCertificateAdoptionSelfTests(fixture: FixtureRepo): void {
  // An ambient QUALITY_GATE_MEMO=off (a forced-live gate run) would disable the certificate
  // store this suite exercises; it runs with the switch cleared and restores it afterwards.
  const previous = process.env.QUALITY_GATE_MEMO;
  delete process.env.QUALITY_GATE_MEMO;
  try {
    runPreflightCertificateAdoptionBody(fixture);
  } finally {
    if (previous !== undefined) process.env.QUALITY_GATE_MEMO = previous;
  }
}

function runPreflightCertificateAdoptionBody(fixture: FixtureRepo): void {
  const check = 'cd issues/.scripts && bun --no-install run quality:maintainer';
  const scopes = maintainerGateOuterScopes(readConfig(fixture.root));

  readyIssue(fixture, 'env-adopt');
  openEnvironmentalBlock(fixture, 'env-adopt', OVERNIGHT_WALLS[2], check);
  const resolution = resolveGateMemo({ repoRoot: fixture.root, check: 'maintainer', scopes });
  if (resolution === undefined) throw new Error('expected the certificate store to resolve in the fixture');
  recordGateMemoEntry({
    storePath: resolution.storePath,
    entry: {
      check: 'maintainer',
      digest: resolution.digest,
      recordedAt: '2026-01-01T00:00:00.000Z',
      durationMs: 600000
    }
  });
  const adopted = preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug: 'env-adopt' } });
  assert(
    adopted.status.next_step === 'implementation.execute',
    'expected a green maintainer certificate to clear the preflight without re-executing the gate'
  );

  readyIssue(fixture, 'env-adopt-stale');
  openEnvironmentalBlock(fixture, 'env-adopt-stale', OVERNIGHT_WALLS[2], check);
  writeFixtureFile(fixture.root, 'issues/.scripts/stale-marker.ts', 'export const stale = 1;\n');
  assertThrowsContaining(
    () => preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug: 'env-adopt-stale' } }),
    ['Preflight check still fails']
  );
}

// The replay runs at the lane's worktree, not at the CLI exec root. An environmental block is
// opened by an executor working in the lane's worktree, so its recorded check is a statement about
// that tree; a check reading the lane's own unmerged work can never pass at the control root, and
// because the environmental kind admits no resolution but the preflight, replaying at the wrong
// root parks the lane with no route out at all.
function runPreflightLaneWorktreeRootSelfTest(fixture: FixtureRepo): void {
  const slug = 'env-worktree-root';
  readyIssue(fixture, slug);
  execGit(fixture.root, ['worktree', 'add', '-b', `worktree-${slug}`, `issues/worktrees/${slug}`, 'HEAD']);
  const laneOnlyPath = 'lane-only-evidence.txt';
  fs.writeFileSync(path.join(fixture.root, 'issues', 'worktrees', slug, laneOnlyPath), 'lane work\n');
  assert(
    !fs.existsSync(path.join(fixture.root, laneOnlyPath)),
    'expected the lane-only evidence to be absent from the control root'
  );
  openEnvironmentalBlock(fixture, slug, OVERNIGHT_WALLS[2], `test -f ${laneOnlyPath}`);
  const cleared = preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug } });
  assert(
    cleared.status.next_step === 'implementation.execute',
    'expected a check reading the lane worktree to clear when replayed at the lane root'
  );
}

// A target owning no managed worktree still replays at the exec root, so the lane-root resolution
// adds no dependency on a worktree existing.
function runPreflightWorktreelessRootSelfTest(fixture: FixtureRepo): void {
  const slug = 'env-no-worktree';
  readyIssue(fixture, slug);
  const controlOnlyPath = 'control-only-evidence.txt';
  writeFixtureFile(fixture.root, controlOnlyPath, 'control work\n');
  openEnvironmentalBlock(fixture, slug, OVERNIGHT_WALLS[2], `test -f ${controlOnlyPath}`);
  const cleared = preflightRunStatusBlock({ execRoot: fixture.root, locator: { target: 'issue', slug } });
  assert(
    cleared.status.next_step === 'implementation.execute',
    'expected a worktreeless target to replay at the exec root'
  );
}

// Acceptance replay of the overnight lane: the four environmentally-caused re-dispatches are
// refused — each lane parks, no amendment is authored — and only the plan-semantic cycle proceeds
// through the amendment ladder.
function runOvernightReplaySelfTest(fixture: FixtureRepo): void {
  OVERNIGHT_WALLS.forEach((wall, index) => {
    const slug = `env-overnight-${index + 1}`;
    readyIssue(fixture, slug);
    const opened = openEnvironmentalBlock(fixture, slug, wall, 'exit 1');
    assert(opened.status.next_step === 'block.resolve', `expected wall ${index + 1} to park the lane`);
    assertThrowsContaining(
      () =>
        resolveRunStatusBlock({
          execRoot: fixture.root,
          locator: { target: 'issue', slug },
          params: JSON.stringify({
            block_id: oldestBlockId(opened),
            slot: 'b',
            resolution_action: 'implementation-plan-amended',
            resume_step: 'implementation.synthesize'
          })
        }),
      ['close an environmental block through the preflight verb']
    );
  });

  readyIssue(fixture, 'env-overnight-semantic');
  const semantic = asPresentRunStatusRead(
    openRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'env-overnight-semantic' },
      params: JSON.stringify({
        source_step: 'implementation.execute',
        slot: 'b',
        blocking_clause: 'The plan names an acceptance check its own steps cannot satisfy.',
        evidence: 'The fifth recovery cycle was genuinely plan-semantic.',
        route: { kind: 'plan-amendment', route_target: 'implementation' }
      })
    })
  );
  const amended = asPresentRunStatusRead(
    resolveRunStatusBlock({
      execRoot: fixture.root,
      locator: { target: 'issue', slug: 'env-overnight-semantic' },
      params: JSON.stringify({
        block_id: oldestBlockId(semantic),
        slot: 'b',
        resolution_action: 'implementation-plan-amended',
        resume_step: 'implementation.synthesize'
      })
    })
  );
  assert(
    amended.status.next_step === 'implementation.synthesize',
    'expected the plan-semantic cycle to proceed through the amendment ladder'
  );
}

export function runEnvironmentalBlockSelfTests(createFixture: FixtureRepoFactory): void {
  const fixture = createFixture();
  runEnvironmentalParkSelfTest(fixture);
  runEnvironmentalHouseRuleRefusalSelfTest();
  runResolutionPairingSelfTests(fixture);
  runPreflightVerbSelfTests(fixture);
  runPreflightPosixQuotingSelfTest(fixture);
  runBareBunRunRefusalSelfTest(fixture);
  runPreflightCertificateAdoptionSelfTests(fixture);
  runPreflightLaneWorktreeRootSelfTest(createFixture());
  runPreflightWorktreelessRootSelfTest(fixture);
  runOvernightReplaySelfTest(fixture);
}
