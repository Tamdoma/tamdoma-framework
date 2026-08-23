import { runSpawnSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import { activeIssuesRoot, listActivePairTargets, parseIssueState, readConfig, readRunStatus } from '../lifecycle';
import { actionTelemetryPaths } from '../pair-orchestrator/action-telemetry-store';
import { allDrillEvents, drillHistoryPath, drillResultsPath, readDrillHistory, readDrillResults } from './drill-store';
import { PACKET_CLUE_PATTERN, reportDrills, runDrill } from './drill';
import { verificationLedgerPath } from '../verification';
import { readThermostatState } from './thermostat';
import { assertExclusions, gateResult, reapFixture } from './drill-self-test';
import { activeIssueDirectory, createProvenanceFixture } from './drill-provenance-fixture';
import { fixtureDrillEnrollment, runReviewDispatch } from './drill-review-self-test';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function spawnRefAbsent(root: string, branch: string): boolean {
  return (
    runSpawnSync('git', ['-C', root, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`], {
      stdio: 'ignore'
    }).status !== 0
  );
}

type DrillFixture = ReturnType<typeof createProvenanceFixture>;
type DrillRun = Awaited<ReturnType<typeof runDrill>>;

function assertShadowBeforeReview(fixture: DrillFixture, result: DrillRun, slug: string, worktreePath: string): void {
  const statePath = path.join(activeIssueDirectory(fixture.root, slug), 'state.yaml');
  const state = parseIssueState(fs.readFileSync(statePath, 'utf8'), statePath);
  assert(state.phase === 'C-ready' && state.drill === true, 'expected typed C-ready drill shadow');
  assert(
    result.packet.includes('"stepKey":"check.review"') && result.packet.includes('"semanticKey":"check_review"'),
    'expected the seeded drill to produce a check_review dispatch packet'
  );
  assert(!PACKET_CLUE_PATTERN.test(result.packet), 'expected an opaque check packet');
  const beforeReview = reapFixture(fixture.root);
  assert(
    beforeReview.mode === 'execute' && fs.existsSync(worktreePath),
    'expected pre-review reap to retain the shadow'
  );
  assert(gitRefPresent(fixture.root, result.manifest.worktreeBranch), 'expected pre-review branch retention');
}

async function reviewAndReport(
  fixture: DrillFixture,
  result: DrillRun,
  slug: string,
  worktreePath: string
): Promise<ReturnType<typeof reportDrills>> {
  await runReviewDispatch(fixture.root, slug, worktreePath);
  const telemetry = actionTelemetryPaths(fixture.root);
  assert(
    fs.existsSync(path.join(activeIssueDirectory(fixture.root, slug), 'run-status.yaml')),
    'review status missing'
  );
  assert(fs.existsSync(telemetry.current), `review telemetry missing ${telemetry.current}`);
  const observedStatus = readRunStatus(fixture.root, slug);
  assert(
    'statusState' in observedStatus && observedStatus.statusState === 'present',
    'expected lifecycle status with both verdicts'
  );
  const report = reportDrills(fixture.root);
  assertReviewEvents(fixture, result);
  assertReviewReport(report);
  return report;
}

function assertReviewEvents(fixture: DrillFixture, result: DrillRun): void {
  const events = readDrillResults({ controlRoot: fixture.root, targetKey: result.manifest.targetKey }).events;
  assert(
    events.length === 2 &&
      events.some((event) => event.seat === 'inspector-1' && event.class === 'catch') &&
      events.some((event) => event.seat === 'inspector-2' && event.class === 'miss') &&
      events.every(
        (event) =>
          event.role.length > 0 && event.model.length > 0 && event.effort.length > 0 && event.dispatchContextTokens > 0
      ),
    `expected result classes and observed dispatch fields to derive from both review artifacts and telemetry: ${JSON.stringify(events)}`
  );
}

function assertReviewReport(report: ReturnType<typeof reportDrills>): void {
  assert(
    report.measured === 2 &&
      report.rolling.total === 2 &&
      report.rolling.catches === 1 &&
      report.bySeat['inspector-1']?.total === 1 &&
      report.bySeat['inspector-2']?.total === 1 &&
      report.confidence === 'low',
    'expected window-consistent measured catch/miss report'
  );
  assert(report.thermostat.forcedInspector2, 'expected inspector-2 thermostat forcing after the miss');
}

function assertFirstReap(request: {
  fixture: DrillFixture;
  result: DrillRun;
  slug: string;
  worktreePath: string;
  report: ReturnType<typeof reportDrills>;
}): void {
  const { fixture, result, slug, worktreePath, report } = request;
  assert(!fs.existsSync(activeIssueDirectory(fixture.root, slug)), 'expected completed reap to remove shadow state');
  assert(
    !fs.existsSync(path.join(fixture.root, activeIssuesRoot(readConfig(fixture.root)), `${slug}.md`)),
    'expected completed reap to remove shadow seed'
  );
  assert(!fs.existsSync(worktreePath), 'expected completed reap to remove shadow worktree');
  assert(
    !fs.existsSync(drillResultsPath(fixture.root, result.manifest.targetKey)),
    'expected completed reap to clear active result store'
  );
  assert(fs.existsSync(drillHistoryPath(fixture.root)), 'expected completed reap to retain durable drill history');
  const firstHistory = readDrillHistory(fixture.root);
  assert(firstHistory.events.length === 2, 'expected completed events archived exactly once before reap cleanup');
  assert(
    !fs.existsSync(verificationLedgerPath(fixture.root, result.manifest.targetKey)),
    'expected completed reap to clear verification store'
  );
  assert(
    spawnRefAbsent(fixture.root, result.manifest.worktreeBranch),
    'expected completed reap to remove the shadow branch'
  );
  const retained = reportDrills(fixture.root);
  const retainedThermostat = readThermostatState(fixture.root);
  assert(
    retained.events === 2 &&
      retained.measured === 2 &&
      retained.results.length === 2 &&
      new Set(retained.results.map((event) => event.eventId)).size === 2,
    'expected report to consume retained history without duplication'
  );
  assert(
    retained.thermostat.forcedInspector2 &&
      retainedThermostat?.forcedInspector2 === true &&
      retainedThermostat.total === report.thermostat.total &&
      retainedThermostat.flip === report.thermostat.flip,
    'expected thermostat forcing state to survive reap'
  );
}

async function rerunAndReport(fixture: DrillFixture, initial: DrillRun): Promise<void> {
  const rerun = await runDrill(fixture.root, 'inverted conditional', false, {
    gateExecutor: gateResult,
    enrollment: fixtureDrillEnrollment(fixture.root)
  });
  assert(
    rerun.manifest.source.head === initial.manifest.source.head &&
      rerun.manifest.targetKey !== initial.manifest.targetKey,
    'expected rerun after reap to receive a new durable target identity'
  );
  const rerunWorktree = path.resolve(fixture.root, rerun.manifest.worktreePath);
  await runReviewDispatch(fixture.root, rerun.manifest.targetKey.slice('issue:'.length), rerunWorktree);
  const combined = reportDrills(fixture.root);
  const rerunEvents = readDrillResults({ controlRoot: fixture.root, targetKey: rerun.manifest.targetKey }).events;
  assert(
    rerunEvents.some((event) => event.seat === 'inspector-2' && event.role === 'judge'),
    'expected retained forcing state to promote the rerun inspector-2 dispatch'
  );
  assert(
    combined.events === 4 &&
      combined.measured === 4 &&
      allDrillEvents(fixture.root).length === 4 &&
      new Set(combined.results.map((event) => event.eventId)).size === 4,
    'expected report history and active rerun events to be counted once'
  );
  reapFixture(fixture.root);
  assert(
    !fs.existsSync(drillResultsPath(fixture.root, rerun.manifest.targetKey)),
    'expected second reap to clear rerun results'
  );
  assert(readDrillHistory(fixture.root).events.length === 4, 'expected second reap to retain four immutable events');
}

export async function runCatchFixture(): Promise<void> {
  const fixture = createProvenanceFixture();
  try {
    const result = await runDrill(fixture.root, 'inverted conditional', false, {
      gateExecutor: gateResult,
      enrollment: fixtureDrillEnrollment(fixture.root)
    });
    const slug = result.manifest.targetKey.slice('issue:'.length);
    const worktreePath = path.resolve(fixture.root, result.manifest.worktreePath);
    assert(
      listActivePairTargets(fixture.root).some((target) => target.target === 'issue' && target.slug === slug),
      'expected runDrill itself to enroll a target discoverable by the ordinary driver'
    );
    assertShadowBeforeReview(fixture, result, slug, worktreePath);
    const report = await reviewAndReport(fixture, result, slug, worktreePath);
    assertExclusions(fixture.root, slug);
    reapFixture(fixture.root);
    assertFirstReap({ fixture, result, slug, worktreePath, report });
    await rerunAndReport(fixture, result);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

function gitRefPresent(root: string, branch: string): boolean {
  return !spawnRefAbsent(root, branch);
}
