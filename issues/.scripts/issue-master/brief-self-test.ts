import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { BoardRow } from './board-model';
import type { BoardSourceEffects } from './board-sources';
import { collectBriefFacts, renderBrief, runBriefCli, type BriefFacts } from './brief';
import { processStartedAt } from './liveness-boundaries';
import type { LivenessState, WorkspaceIssueMasterLane } from './liveness-model';
import { LIVENESS_PROTOCOL } from './liveness-model';
import { issueMasterWorkspaceDirectory, livenessStatePath, renderLivenessState } from './liveness-persistence';

const OBSERVED_AT = '2026-08-17T10:00:00.000Z';
const EMPTY_SNAPSHOT =
  '{"id":"1","result":{"type":"session_snapshot","snapshot":' +
  '{"panes":[],"agents":[],"layouts":[],"tabs":[],"protocol":1,"version":"1.0.0"}}}';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`brief self-test: ${message}`);
}

function row(request: { label: string; phase?: BoardRow['phase']; queue?: string } = { label: 'alpha' }): BoardRow {
  return {
    anomaly: '',
    label: request.label,
    nextStep: 'implementation.execute',
    phase: request.phase ?? 'I-ready',
    queue: request.queue ?? '',
    slots: 'A idle, B idle',
    targetKey: `issue:${request.label}`,
    wallOwner: false
  };
}

function lane(): WorkspaceIssueMasterLane {
  return {
    activityFingerprint: null,
    degradedReasons: [],
    health: { kind: 'ok', reasons: [] },
    identity: { kind: 'absent' },
    issueMaster: {
      selection: 'matched',
      paneId: 'w1:p1',
      revision: 3,
      rootRefusal: null,
      sessionId: 'session-one',
      stateChangeSeq: 7,
      status: 'working',
      tabId: 'w1:t1'
    },
    lastActivityAt: null,
    lastSuccessfullyDeliveredActionFingerprint: 'fingerprint',
    lastWake: {
      actionFingerprint: 'fingerprint',
      changedSlugs: ['beta-target', 'alpha-target'],
      prompt: '/issue-master wake changed=alpha-target,beta-target reason=lifecycle',
      reason: 'lifecycle',
      sentAt: OBSERVED_AT
    },
    rotation: { kind: 'monitoring', sessionId: 'session-one', heldEvaluations: 0 },
    transport: { kind: 'idle' }
  };
}

function livenessState(): LivenessState {
  return {
    protocol: LIVENESS_PROTOCOL,
    observedAt: OBSERVED_AT,
    targetFingerprints: {},
    boardFingerprint: 'board',
    changedSlugs: ['alpha-target'],
    authorizedActions: [],
    authorizedActionFingerprint: null,
    driver: { kind: 'live', coverage: [], outcomes: [], cursor: null, pid: 4242, runId: 'run-one' },
    health: { kind: 'ok', reasons: [] },
    lanes: { w1: lane() },
    extensions: {}
  };
}

function facts(overrides: Partial<BriefFacts> = {}): BriefFacts {
  return {
    commit: 'abc1234',
    liveness: livenessState(),
    observedAt: OBSERVED_AT,
    rows: [
      row({ label: 'zeta-target', phase: 'D-merge' }),
      row({ label: 'alpha-target', queue: 'queued behind beta' })
    ],
    watchdogLock: 'live',
    workspaceId: 'w1',
    ...overrides
  };
}

// The digest is asserted whole, not by substring: the session relays these bytes to the operator,
// so a silent field rename or reordering is a regression, not a formatting detail.
const EXPECTED_DIGEST = [
  'Brief (fresh-read 2026-08-17T10:00:00.000Z, abc1234, workspace w1)',
  '',
  'Targets (2):',
  '- alpha-target phase=I-ready next=implementation.execute slots=A idle, B idle queue=queued behind beta anomaly=-',
  '- zeta-target phase=D-merge next=implementation.execute slots=A idle, B idle queue=- anomaly=-',
  '',
  'Liveness: observed=2026-08-17T10:00:00.000Z health=ok changed=alpha-target actions=0',
  'Driver: live pid=4242 run=run-one coverage=0 outcomes=0 reason=-',
  'Lane w1: health=ok selection=matched status=working pane=w1:p1 session=session-one identity=absent transport=idle rotation=monitoring',
  'Lane w1 last wake: reason=lifecycle changed=alpha-target,beta-target sent=2026-08-17T10:00:00.000Z',
  'Watchdog: live',
  'Merger inbox: 1 at D-merge (zeta-target)',
  ''
].join('\n');

function assertWithheldLiveness(output: string, expectedLiveness: string, context: string): void {
  assert(
    output.includes(expectedLiveness) &&
      output.includes('Driver: unknown-because-stale pid=- run=- coverage=- outcomes=- reason=snapshot-stale') &&
      !output.includes('health=ok') &&
      !output.includes('Driver: live') &&
      !output.includes('Lane w1'),
    `expected ${context} to withhold every persisted claim, got:\n${output}`
  );
}

function runWatchdogRenderSelfTests(): void {
  const staleWatchdog = renderBrief(facts({ watchdogLock: 'stale' }));
  assert(
    staleWatchdog.includes('Liveness: observed=2026-08-17T10:00:00.000Z health=ok changed=alpha-target actions=0') &&
      staleWatchdog.includes('Watchdog: stale'),
    `expected a dead watchdog owner to sit beside the current liveness line, got:\n${staleWatchdog}`
  );
  const liveWatchdog = renderBrief(facts({ watchdogLock: 'live' }));
  assert(
    liveWatchdog.includes('Liveness: observed=2026-08-17T10:00:00.000Z health=ok changed=alpha-target actions=0') &&
      liveWatchdog.includes('Watchdog: live'),
    `expected a live watchdog owner beside the unchanged liveness line, got:\n${liveWatchdog}`
  );
  const absentWatchdog = renderBrief(facts({ observedAt: '2026-08-17T10:30:00.001Z', watchdogLock: 'absent' }));
  assertWithheldLiveness(
    absentWatchdog,
    'Liveness: observed=2026-08-17T10:00:00.000Z age_ms=1800001 health=unknown-because-stale changed=- actions=-',
    'a stale snapshot with an absent watchdog lock'
  );
  assert(
    absentWatchdog.includes('Watchdog: absent'),
    `expected an absent watchdog lock beside withheld liveness, got:\n${absentWatchdog}`
  );
}

function runRenderSelfTests(): void {
  assert(renderBrief(facts()) === EXPECTED_DIGEST, `expected the exact fixture digest, got:\n${renderBrief(facts())}`);
  const wake = renderBrief(
    facts({
      liveness: {
        ...livenessState(),
        driver: {
          kind: 'degraded',
          coverage: [],
          outcomes: [],
          cursor: null,
          pid: 4242,
          reason: 'wake-pass-owner',
          runId: null
        }
      }
    })
  );
  assert(
    wake.includes('\nDriver: no-watch-loop pid=4242 run=- coverage=0 outcomes=0 reason=wake-pass-owner\n'),
    `expected a wake-pass owner to render as no-watch-loop, got:\n${wake}`
  );
  const degraded = renderBrief(
    facts({
      liveness: {
        ...livenessState(),
        driver: {
          kind: 'degraded',
          coverage: [],
          outcomes: [],
          cursor: null,
          pid: null,
          reason: 'socket-path-missing',
          runId: null
        }
      }
    })
  );
  assert(
    degraded.includes('Driver: degraded'),
    `expected other degraded reasons to keep their label, got:\n${degraded}`
  );
  const empty = renderBrief(facts({ rows: [] }));
  assert(empty.includes('Targets (0): none active.'), `expected an explicit empty-board marker, got:\n${empty}`);
  assert(empty.includes('Merger inbox: 0 at D-merge (none)'), 'expected an explicit empty merger inbox');
  const absent = renderBrief(facts({ liveness: null }));
  assert(
    absent.includes('Liveness: absent for workspace w1; no lane, driver, or rotation state.'),
    `expected an explicit absent-liveness marker, got:\n${absent}`
  );
  assert(!absent.includes('Driver:'), 'expected no driver line without liveness state');
  const boundary = renderBrief(facts({ observedAt: '2026-08-17T10:30:00.000Z' }));
  assert(
    boundary.includes('Driver: live pid=4242') && boundary.includes('health=ok'),
    `expected a snapshot exactly DEADMAN_MS old to stay current, got:\n${boundary}`
  );
  runWatchdogRenderSelfTests();
  const stale = renderBrief(facts({ observedAt: '2026-08-17T10:30:00.001Z' }));
  assertWithheldLiveness(
    stale,
    'Liveness: observed=2026-08-17T10:00:00.000Z age_ms=1800001 health=unknown-because-stale changed=- actions=-',
    'a stale snapshot'
  );
  const unknownAge = renderBrief(facts({ liveness: { ...livenessState(), observedAt: 'not-a-date' } }));
  assert(
    unknownAge.includes('Liveness: observed=not-a-date age_ms=unknown health=unknown-because-stale') &&
      !unknownAge.includes('Driver: live'),
    `expected an unparseable stamp to fail closed, got:\n${unknownAge}`
  );
  const future = renderBrief(facts({ liveness: { ...livenessState(), observedAt: '2026-08-17T10:31:00.000Z' } }));
  assertWithheldLiveness(
    future,
    'Liveness: observed=2026-08-17T10:31:00.000Z age_ms=unknown health=unknown-because-stale changed=- actions=-',
    'a future stamp'
  );
}

function runDriverFailureRenderSelfTests(): void {
  const failing = renderBrief(
    facts({
      liveness: {
        ...livenessState(),
        driver: {
          kind: 'live',
          coverage: [],
          outcomes: [
            {
              targetKey: 'issue:alpha-target',
              phase: 'I-ready',
              nextStep: 'implementation.execute',
              exitClass: 'block-cap',
              reference: 'ref-1',
              repeatCount: 4,
              observedAt: OBSERVED_AT,
              outcome: 'suppressed',
              reason: 'block-cap-hold'
            },
            {
              targetKey: 'issue:beta-target',
              phase: 'I-ready',
              nextStep: 'implementation.execute',
              exitClass: 'owned-pending',
              reference: 'ref-2',
              repeatCount: 16,
              observedAt: OBSERVED_AT,
              outcome: 'suppressed',
              reason: 'owned-pending'
            }
          ],
          cursor: null,
          pid: 4242,
          runId: 'run-one'
        }
      }
    })
  );
  assert(
    failing.includes(
      'Driver failure: issue:alpha-target next_step=implementation.execute block-cap:block-cap-hold repeat=4'
    ) && !failing.includes('Driver failure: issue:beta-target'),
    `expected a block-cap suppression storm to render a driver failure line while benign repeats stay quiet, got:\n${failing}`
  );
}

function briefRoot(): string {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'issue-master-brief-')));
  runExecFileSync('git', ['init', '--quiet'], { cwd: root, encoding: 'utf8' });
  fs.mkdirSync(path.join(root, 'issues', 'open'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n',
    'utf8'
  );
  const statePath = livenessStatePath(root, 'w1');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, renderLivenessState(livenessState()), 'utf8');
  return root;
}

function writeWatchdogOwner(root: string, startedAt: string): void {
  const ownerPath = path.join(issueMasterWorkspaceDirectory(root, 'w1'), 'watchdog.lock', 'owner.json');
  fs.mkdirSync(path.dirname(ownerPath), { recursive: true });
  fs.writeFileSync(
    ownerPath,
    `${JSON.stringify({
      pid: process.pid,
      startedAt,
      sessionName: 'issue-master-watchdog',
      socketPath: 'issue-master-watchdog',
      workspaceId: 'w1',
      execRoot: root,
      diagnosticsRunId: null,
      pairHostKind: null,
      paneId: 'watchdog',
      ownership: { kind: 'operator-shell-owned' }
    })}\n`,
    'utf8'
  );
}

function treeFingerprint(root: string): string {
  return fs
    .readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((entry) => !entry.startsWith('.git'))
    .sort()
    .map((entry) => {
      const stats = fs.statSync(path.join(root, entry));
      return `${entry}|${stats.isDirectory() ? 'dir' : String(stats.size)}|${stats.mtimeMs}`;
    })
    .join('\n');
}

// Acceptance: one call against a fixture control root produces the digest and writes nothing —
// the board-push path owns every board write, and the brief must never take that authority.
function runCollectionSelfTests(): void {
  const root = briefRoot();
  try {
    let pendingQuestionScans = 0;
    const effects: BoardSourceEffects = {
      now: () => OBSERVED_AT,
      readCommit: () => 'abc1234',
      readPaneText: () => null,
      readPendingQuestions: () => {
        pendingQuestionScans += 1;
        return { markers: [], failures: [] };
      },
      readSnapshot: () => EMPTY_SNAPSHOT
    };
    const before = treeFingerprint(root);
    const collected = collectBriefFacts(root, 'w1', effects);
    assert(collected.rows.length === 0, 'expected a fixture control root with no active targets');
    assert(pendingQuestionScans === 1, 'expected one pending-question scan per on-demand board observation');
    assert(collected.liveness?.lanes.w1?.issueMaster.paneId === 'w1:p1', 'expected the persisted lane to be read');
    assert(collected.watchdogLock === 'absent', 'expected an absent watchdog lock in the fixture root');
    assert(
      renderBrief(collected).includes('Targets (0): none active.'),
      'expected the collected fixture digest to name an empty board'
    );
    assert(treeFingerprint(root) === before, 'expected the brief to write nothing under the control root');
    const startedAt = processStartedAt(process.pid);
    if (startedAt === undefined) throw new Error('brief self-test: expected the current process start time');
    writeWatchdogOwner(root, startedAt);
    const liveCollected = collectBriefFacts(root, 'w1', effects);
    const liveOutput = renderBrief(liveCollected);
    assert(
      liveCollected.watchdogLock === 'live' &&
        liveOutput.includes('Liveness: observed=2026-08-17T10:00:00.000Z health=ok changed=alpha-target actions=0') &&
        liveOutput.includes('Watchdog: live'),
      `expected the production brief composition to render a live watchdog owner, got:\n${liveOutput}`
    );
    writeWatchdogOwner(root, '2000-01-01T00:00:00.000Z');
    const staleCollected = collectBriefFacts(root, 'w1', effects);
    const staleOutput = renderBrief(staleCollected);
    assert(
      staleCollected.watchdogLock === 'stale' &&
        staleOutput.includes('Liveness: observed=2026-08-17T10:00:00.000Z health=ok changed=alpha-target actions=0') &&
        staleOutput.includes('Watchdog: stale'),
      `expected the production brief composition to render a stale watchdog owner, got:\n${staleOutput}`
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runCliSelfTests(): void {
  assert(runBriefCli(['extra']) === 1, 'expected an argument to be a usage error');
  const previous = process.env.HERDR_WORKSPACE_ID;
  try {
    delete process.env.HERDR_WORKSPACE_ID;
    assert(runBriefCli([]) === 1, 'expected a missing HERDR_WORKSPACE_ID to refuse the brief');
  } finally {
    if (previous !== undefined) process.env.HERDR_WORKSPACE_ID = previous;
  }
}

export function runBriefSelfTests(): void {
  runRenderSelfTests();
  runDriverFailureRenderSelfTests();
  runCollectionSelfTests();
  runCliSelfTests();
  console.log('brief: self-test passed');
}
