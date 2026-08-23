#!/usr/bin/env bun

// The dependency hold on the real iteration path. An issue declaring `depends_on` against an open
// issue never reaches its pane, reports `dependency-held` naming the slug, and dispatches on the
// next pass once the dependency's folder has left `issues/open/` — which is what merging it does.

import * as fs from 'fs';
import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import type { CommandRequest } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import { decideDependencyHold, DEPENDENCY_HELD_EXIT_CLASS } from './dependency-hold';
import type { CommandResult } from './diagnostics-rendering';
import { parseDiagnosticsRecord } from './diagnostics-rendering';
import type { DiagnosticsRun } from './driver-model';
import type { WatchHostOptions } from './iteration-context';
import type { DeliveryFixtureState } from './pair-bind-self-test';
import { artifactSourceText, deliveryFixtureEffects, statusReadBoundaryFixture } from './pair-bind-self-test';
import type { DiscoveredPair } from './pair-discovery';
import type { AdoptedPair } from './postcondition-policy';
import { runPairIteration } from './pair-iteration';
import { createOperationalState } from './reconciliation-scheduler';
import { completeArtifactSources, statusFixture, templateConfig } from './self-test-fixtures';
import { lifecycleStatusReadFixture } from './historical-bootstrap-fixtures';
import { createDispatchingIterationConnector } from './wip-queue-self-test';
import { assert } from './test-harness';

const DEPENDENT_SLUG = 'dependent-lane';
const DEPENDENCY_SLUG = 'packet-lane-turn-overhead';
const ARTIFACT_ROOT = `issues/open/${DEPENDENT_SLUG}`;

const EXECUTE_RECORDS = {
  'implementation.position.a': 'complete',
  'implementation.position.b': 'complete',
  'implementation.synthesize': 'complete'
} as const;

const PLAN = [
  '# Implementation Plan',
  '',
  '## Concrete Target Surfaces',
  '',
  '- `README.md` - the only surface.',
  ''
].join('\n');

function writeIssueState(root: string, slug: string, tail: string): void {
  const directory = path.join(root, 'issues', 'open', slug);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, 'state.yaml'),
    `slug: ${slug}\nphase: I-ready\ncreated: '2026-08-10T00:00:00.000Z'\n${tail}`,
    'utf8'
  );
}

function issueTargetCommand(request: CommandRequest, state: DeliveryFixtureState): CommandResult {
  if (request.command === 'git')
    return request.args.includes('worktree')
      ? { exitStatus: 0, stdout: 'worktree D:\\repo\n', stderr: '' }
      : { exitStatus: 0, stdout: `${'ab'.repeat(20)}\n`, stderr: '' };
  const verb = request.args[1];
  if (verb === 'phase')
    return {
      exitStatus: 0,
      stdout: JSON.stringify({
        target: 'issue',
        slug: DEPENDENT_SLUG,
        phase: state.phase,
        stateFilePath: `${ARTIFACT_ROOT}/state.yaml`
      }),
      stderr: ''
    };
  if (verb === 'status-read')
    return {
      exitStatus: 0,
      stdout: JSON.stringify({
        slug: DEPENDENT_SLUG,
        phase: state.phase,
        runStatusFilePath: `${ARTIFACT_ROOT}/run-status.yaml`,
        statusState: 'present',
        status: statusReadBoundaryFixture(state.status),
        terminalSentence: 'fixture'
      }),
      stderr: ''
    };
  throw new Error(`Unexpected dependency-hold fixture command ${request.command} ${request.args.join(' ')}`);
}

interface DependencyFixture {
  diagnostics: DiagnosticsRun;
  notifications: string[];
  records: string[];
  run: () => Promise<string>;
  submits: string[];
}

function createDependencyFixture(root: string, pair: DiscoveredPair): DependencyFixture {
  const config: IssuesOrchestrator = { ...templateConfig(), context_ceiling: { claude: 1_000_000, pi: 1_000_000 } };
  const status = statusFixture('implementation.execute', undefined, EXECUTE_RECORDS);
  const state: DeliveryFixtureState = {
    phase: 'I-ready',
    status,
    artifacts: { ...completeArtifactSources(), implementationPlan: PLAN }
  };
  const submits: string[] = [];
  const notifications: string[] = [];
  const records: string[] = [];
  const diagnostics: DiagnosticsRun = { runId: 'dependency-hold', filePath: 'dependency-hold.jsonl' };
  const effects: HostEffects = {
    ...deliveryFixtureEffects(state, config),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => issueTargetCommand(request, state)),
    readText: (filePath: string): Promise<string> =>
      Promise.resolve().then(() => artifactSourceText(filePath, state.artifacts)),
    appendText: (filePath: string, content: string): Promise<void> => {
      if (filePath === diagnostics.filePath) records.push(content.trim());
      return Promise.resolve();
    },
    log: (): void => undefined
  };
  const operational = createOperationalState({ kind: 'available', run: diagnostics, nextReferenceNumber: 1 });
  const options: WatchHostOptions = {
    execRoot: root,
    workspaceId: 'workspace-1',
    paneId: 'pane-driver',
    launchOwner: { kind: 'operator-shell-owned' },
    once: true,
    pauseFilePath: 'p.flag'
  };
  const adopted: AdoptedPair = {
    pair,
    target: { target: 'issue', slug: DEPENDENT_SLUG, phase: 'I-ready', stateFilePath: `${ARTIFACT_ROOT}/state.yaml` },
    status: lifecycleStatusReadFixture('I-ready', status, `${ARTIFACT_ROOT}/run-status.yaml`),
    pairPath: path.join(root, 'issues', 'open', DEPENDENT_SLUG, 'pair.yaml'),
    released: false,
    identitySource: 'snapshot'
  };
  const run = (): Promise<string> =>
    runPairIteration(
      adopted,
      config,
      options,
      createDispatchingIterationConnector(pair, submits, notifications),
      effects,
      operational
    );
  return { diagnostics, notifications, records, run, submits };
}

function suppressedOutcomes(fixture: DependencyFixture): { exitClass: string; reason: string }[] {
  return fixture.records
    .map((raw) => parseDiagnosticsRecord(raw, fixture.diagnostics.filePath))
    .flatMap((record) =>
      'kind' in record && record.kind === 'decision-outcome' && record.outcome === 'suppressed'
        ? [{ exitClass: record.exitClass ?? '', reason: record.reason }]
        : []
    );
}

// The guard is scoped to the keys the WIP policy guards; a planning dispatch declares the same
// dependency and is never held, because planning against an unmerged input is exactly what should
// still run in parallel.
function assertGuardedKeysOnly(): void {
  const request = { declared: [DEPENDENCY_SLUG], openSlugs: new Set([DEPENDENCY_SLUG]) };
  assert(
    decideDependencyHold({ ...request, semanticKey: 'implementation_execute' }).kind === 'held',
    'expected an implementation dispatch to hold behind an open dependency'
  );
  assert(
    decideDependencyHold({ ...request, semanticKey: 'planning_position' }).kind === 'proceed',
    'expected an unguarded key to proceed'
  );
  assert(
    decideDependencyHold({ semanticKey: 'implementation_execute', declared: [DEPENDENCY_SLUG], openSlugs: new Set() })
      .kind === 'proceed',
    'expected a merged dependency to release the hold'
  );
}

export async function runDependencyHoldSelfTest(root: string, pair: DiscoveredPair): Promise<void> {
  assertGuardedKeysOnly();
  writeIssueState(root, DEPENDENT_SLUG, `depends_on:\n  - ${DEPENDENCY_SLUG}\n`);
  writeIssueState(root, DEPENDENCY_SLUG, '');
  const fixture = createDependencyFixture(root, pair);
  const held = await fixture.run();
  assert(held === 'idle', `expected a dependency hold to answer idle rather than bench, got ${held}`);
  assert(fixture.submits.length === 0, 'expected a held pass to touch no pane');
  const outcomes = suppressedOutcomes(fixture);
  assert(
    outcomes.length === 1 &&
      outcomes[0].exitClass === DEPENDENCY_HELD_EXIT_CLASS &&
      outcomes[0].reason.includes(DEPENDENCY_SLUG),
    `expected one dependency-held outcome naming the slug, got ${JSON.stringify(outcomes)}`
  );
  assert(
    fixture.notifications.some((title) => title.startsWith('Dependency held:')),
    `expected an operator notification for the hold, got ${fixture.notifications.join('|')}`
  );
  // Merging the dependency is exactly its folder leaving the active issues root.
  fs.rmSync(path.join(root, 'issues', 'open', DEPENDENCY_SLUG), { recursive: true, force: true });
  const released = createDependencyFixture(root, pair);
  await released.run();
  assert(released.submits.length > 0, 'expected the released dependent to reach its pane');
  assert(
    suppressedOutcomes(released).every((outcome) => outcome.exitClass !== DEPENDENCY_HELD_EXIT_CLASS),
    'expected no dependency-held outcome once the dependency is no longer open'
  );
}
