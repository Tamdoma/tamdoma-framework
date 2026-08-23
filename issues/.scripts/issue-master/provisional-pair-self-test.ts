import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseDiagnosticsRecord } from '../pair-orchestrator';
import { assertAutomaticBootstrapAdoption } from '../pair-orchestrator/bootstrap-delivery-self-test';
import { templateConfig } from '../pair-orchestrator/self-test-fixtures';
import type { BoardObservation } from './liveness-model';
import { latestCoverage } from './liveness-boundaries';
import { assert, nextState } from './liveness-policy';
import { discoveredPair } from './liveness-observation-self-test-fixtures';
import { baseObservation } from './liveness-self-test-fixtures';
import { observeProvisionalPairs } from './provisional-pair-observation';
import { parseWakeObservableState } from './wake-observables';

const ABSENT_DRIVER = {
  kind: 'absent',
  coverage: [],
  outcomes: [],
  cursor: null,
  pid: null,
  reason: 'watch-process-missing',
  runId: null
} as const;

function provisionalRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'provisional-pair-'));
  fs.mkdirSync(path.join(root, 'issues', 'open'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  fs.writeFileSync(path.join(root, 'issues', 'open', 'sample.md'), '# sample seed\n', 'utf8');
  return root;
}

function materializeLifecycle(root: string): void {
  fs.rmSync(path.join(root, 'issues', 'open', 'sample.md'));
  fs.mkdirSync(path.join(root, 'issues', 'open', 'sample'));
  fs.writeFileSync(
    path.join(root, 'issues', 'open', 'sample', 'state.yaml'),
    'slug: sample\nphase: P-draft\ncreated: 2026-08-12\n',
    'utf8'
  );
}

function provisionalFixture(): {
  root: string;
  pair: ReturnType<typeof discoveredPair>;
  configured: ReturnType<typeof templateConfig>;
} {
  const root = provisionalRoot();
  const config = templateConfig();
  return {
    root,
    pair: discoveredPair('tab-1'),
    configured: { ...config, prompts: { ...config.prompts, seed_import: '{skill} {target_path} slot {slot}' } }
  };
}

function records(raw: string): ReturnType<typeof parseDiagnosticsRecord>[] {
  return raw
    .trim()
    .split('\n')
    .filter((line) => line.length > 0)
    .map((line, index) => parseDiagnosticsRecord(line, `bootstrap diagnostics line ${index + 1}`));
}

async function assertConnectedBootstrapBenchObservation(
  root: string,
  pair: ReturnType<typeof discoveredPair>,
  configured: ReturnType<typeof templateConfig>
): Promise<void> {
  const evidence = await assertAutomaticBootstrapAdoption();
  const benched = latestCoverage(records(evidence.benchDiagnostics));
  const driver = {
    kind: 'live' as const,
    coverage: benched.coverage,
    outcomes: benched.outcomes,
    cursor: benched.cursor,
    pid: 1,
    runId: 'bootstrap-fixture'
  };
  const observation = observeProvisionalPairs({
    config: configured,
    controlRoot: root,
    driver,
    livePairs: [pair],
    targetPaths: []
  });
  assert(
    observation[0]?.quietReason === 'degraded:bootstrap-benched',
    'Expected persisted bootstrap bench diagnostics to suppress provisional redispatch'
  );
  const resumed = latestCoverage(records(evidence.resumeDiagnostics));
  assert(resumed.coverage.length === 0, 'Expected lifecycle materialization to emit resume coverage');
}

function assertProvisionalIdentityFilters(
  root: string,
  pair: ReturnType<typeof discoveredPair>,
  configured: ReturnType<typeof templateConfig>
): void {
  const valid = observeProvisionalPairs({
    config: configured,
    controlRoot: root,
    driver: ABSENT_DRIVER,
    livePairs: [pair],
    targetPaths: []
  });
  assert(
    valid.length === 1 && valid[0]?.quietReason === null && valid[0].prompt.includes('issues/open/sample.md'),
    'Expected one actionable provisional seed pair'
  );
  assert(
    observeProvisionalPairs({
      config: configured,
      controlRoot: root,
      driver: ABSENT_DRIVER,
      livePairs: [pair],
      targetPaths: ['sample']
    }).length === 0,
    'Expected an active lifecycle label to exclude provisional observation'
  );
  assert(
    observeProvisionalPairs({
      config: configured,
      controlRoot: root,
      driver: ABSENT_DRIVER,
      livePairs: [pair, { ...pair, tabId: 'tab-2' }],
      targetPaths: []
    }).length === 0,
    'Expected duplicate provisional labels to remain unauthorized'
  );
}

function assertDegradedProvisionalHealth(
  root: string,
  pair: ReturnType<typeof discoveredPair>,
  configured: ReturnType<typeof templateConfig>
): void {
  const degraded = observeProvisionalPairs({
    config: undefined,
    controlRoot: root,
    driver: ABSENT_DRIVER,
    livePairs: [pair],
    targetPaths: []
  });
  assert(
    degraded[0]?.quietReason === 'degraded:template-render' && degraded[0].prompt === '',
    'Expected an unrenderable bootstrap prompt to degrade the provisional entry'
  );
  const degradedState = nextState(null, {
    ...baseObservation([]),
    targets: [],
    provisionalPairs: degraded
  });
  assert(degradedState.health.kind === 'ok', 'Expected a degraded provisional entry not to degrade board health');
  const benched = observeProvisionalPairs({
    config: configured,
    controlRoot: root,
    driver: {
      ...ABSENT_DRIVER,
      coverage: [
        {
          targetKey: 'seed:sample',
          benchStateKeyFingerprint: 'bench',
          reference: 'diag',
          resumePolicy: 'state-change-only'
        }
      ]
    },
    livePairs: [pair],
    targetPaths: []
  });
  assert(
    benched[0]?.quietReason === 'degraded:bootstrap-benched',
    'Expected driver bench coverage to suppress provisional redispatch'
  );
}

function assertSeriesRootLabelContainment(
  pair: ReturnType<typeof discoveredPair>,
  configured: ReturnType<typeof templateConfig>
): void {
  const root = provisionalRoot();
  fs.writeFileSync(
    path.join(root, 'issues', 'open', 'sample.md'),
    'Archived: imported into sample on 2026-08-22\n',
    'utf8'
  );
  fs.mkdirSync(path.join(root, 'issues', 'open', 'sample'));
  fs.writeFileSync(
    path.join(root, 'issues', 'open', 'sample', 'state.yaml'),
    "series: sample\ncreated: '2026-08-12T00:00:00+02:00'\nleaves:\n  first-leaf: { phase: P-draft, created: '2026-08-12T00:00:00+02:00' }\n",
    'utf8'
  );
  assert(
    observeProvisionalPairs({
      config: configured,
      controlRoot: root,
      driver: ABSENT_DRIVER,
      livePairs: [pair],
      targetPaths: []
    }).length === 0,
    'Expected a series-root tab label to skip provisional observation instead of crashing the poll'
  );
  fs.rmSync(root, { recursive: true, force: true });
}

async function assertProvisionalPairObservation(): Promise<void> {
  const { root, pair, configured } = provisionalFixture();
  assertSeriesRootLabelContainment(pair, configured);
  assertProvisionalIdentityFilters(root, pair, configured);
  assertDegradedProvisionalHealth(root, pair, configured);
  await assertConnectedBootstrapBenchObservation(root, pair, configured);
  materializeLifecycle(root);
  assert(
    observeProvisionalPairs({
      config: configured,
      controlRoot: root,
      driver: ABSENT_DRIVER,
      livePairs: [pair],
      targetPaths: ['sample']
    }).length === 0,
    'Expected lifecycle materialization to replace provisional observation'
  );
  fs.rmSync(root, { recursive: true, force: true });
}

export async function assertProvisionalPairProjection(): Promise<void> {
  await assertProvisionalPairObservation();
  const observation: BoardObservation = {
    ...baseObservation([]),
    targets: [],
    provisionalPairs: [
      {
        actionId: 'seed-import',
        pairIdentity: 'tab|pane-a|session-a|pane-b|session-b',
        prompt: '/consult-issue issues/open/seed-window.md slot a',
        quietReason: null,
        semanticKey: 'seed_import',
        slot: 'a',
        targetFingerprint: 'seed-fingerprint',
        targetKey: 'seed:seed-window',
        targetPath: 'seed-window'
      }
    ]
  };
  const state = nextState(null, observation);
  const wake = parseWakeObservableState(state.extensions);
  if (
    state.health.kind !== 'ok' ||
    state.changedSlugs.join() !== 'seed-window' ||
    state.authorizedActions[0]?.phase !== 'bootstrap' ||
    wake.targets[0]?.action_keys.join() !== 'a|seed_import'
  )
    throw new Error('Expected provisional seed import to project into board, action, and wake evidence');
}
