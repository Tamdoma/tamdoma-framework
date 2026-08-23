#!/usr/bin/env bun

import { RUN_STATUS_PROTOCOL } from '../lifecycle';
import type { TargetRef } from './lifecycle-boundary-model';
import type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  SessionSnapshot
} from './command-boundaries';
import { asArray, asObject, required } from './command-boundaries';
import type { HerdrConnector, HostEffects } from './connector-contract';
import {
  BINDING_CONTROL_ROOT,
  bindablePairFile,
  bindingEffects,
  bindingEntry,
  bindingPanes,
  bindingStore,
  bindingTabs,
  bootstrapRecord,
  seededPairStore,
  storedPairFile
} from './declared-binding-self-test-fixtures';
import { runDeclaredPairBinding } from './declared-pair-binding';
import { runDeclaredPairTargets } from './declared-reconciliation';
import type { CommandResult } from './diagnostics-rendering';
import { boundLayoutFixture, declaredTargetFixture } from './pair-binding-self-test';
import { discoverPairs, parseSnapshotEnvelope } from './pair-discovery';
import { pairRecordLocation } from './postcondition-policy';
import { runIteration } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord } from './self-test-fixtures';
import { createRunIterationHarness } from './snapshot-self-test';
import { assert, assertRefusal, createTestConnector } from './test-harness';

const WATCH_OPTIONS = {
  execRoot: BINDING_CONTROL_ROOT,
  workspaceId: 'workspace-1',
  once: true,
  pauseFilePath: 'pause.flag'
} as const;

function bindingLayout(): PaneLayoutObservation {
  return boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
}

// X4: the tier reports the bound tab so runIteration can union it into excludedTabIds, and returns
// 'progress' without adopting in the same iteration.
async function runBindingTierSuccessSelfTest(): Promise<void> {
  const outcome = await runDeclaredPairBinding({
    entries: [bindingEntry(bindablePairFile())],
    tabs: bindingTabs(),
    panes: bindingPanes(),
    connector: createTestConnector({}),
    effects: bindingEffects(bindingStore()),
    operational: createOperationalState()
  });
  assert(
    outcome.result === 'progress',
    'expected a successful bind to report progress without same-iteration adoption'
  );
  assert(
    outcome.boundTabIds.has('tab-1'),
    'expected the bound tab to be excluded from automatic adoption in the binding iteration'
  );
}

// X4/X5 failure mapping: every refusal class the reused helpers can raise holds for one iteration
// rather than benching the pair, and anything that is neither a refusal nor a CommandExecutionError
// propagates rather than reaching benchOnError, which would die on commandFailure.request.
async function runBindingTierFailureSelfTests(): Promise<void> {
  const panes = bindingPanes();
  const holdNotifications: string[] = [];
  const holdOperational = createOperationalState();
  const holdOutcome = await runDeclaredPairBinding({
    entries: [bindingEntry(bindablePairFile())],
    tabs: bindingTabs(),
    panes: panes.map((pane) => (pane.paneId === 'pane-a' ? { ...pane, sessionId: 'claude-corrupt' } : pane)),
    connector: createTestConnector({
      notify: (_title: string, body: string): Promise<void> =>
        Promise.resolve().then(() => {
          holdNotifications.push(body);
        })
    }),
    effects: bindingEffects(bindingStore()),
    operational: holdOperational
  });
  assert(
    holdOutcome.result === 'idle' && holdOutcome.boundTabIds.size === 0,
    'expected a malformed-boundary binding refusal to hold rather than bind'
  );
  assert(holdOperational.benched.size === 0, 'expected a binding refusal never to bench the pair');
  assert(
    holdNotifications.some((body) => body.startsWith('malformed-boundary: ')),
    'expected the binding hold notification to carry the refusal class'
  );
  const rethrowOperational = createOperationalState();
  const rethrowEffects: HostEffects = {
    ...bindingEffects(bindingStore()),
    findTranscript: (): Promise<never> => Promise.reject(new Error('binding-io-failure'))
  };
  const rethrown = await runDeclaredPairBinding({
    entries: [bindingEntry(bindablePairFile())],
    tabs: bindingTabs(),
    panes,
    connector: createTestConnector({}),
    effects: rethrowEffects,
    operational: rethrowOperational
  }).then(
    () => undefined,
    (error: unknown) => error
  );
  assert(
    rethrown instanceof Error && rethrown.message === 'binding-io-failure',
    `expected a non-CommandExecutionError to propagate out of the binding tier, got ${String(rethrown)}`
  );
  assert(rethrowOperational.benched.size === 0, 'expected a propagated binding error never to bench the pair');
  await runBindingTierIncompatibleWriteSelfTest();
}

// X5 names pair-record-incompatible as the mechanism covering binding-vs-driver concurrency: a
// driver write that changed a slot's immutable identity between classification and the binding
// write must surface as a one-iteration hold rather than a bench.
async function runBindingTierIncompatibleWriteSelfTest(): Promise<void> {
  const notifications: string[] = [];
  const operational = createOperationalState();
  const outcome = await runDeclaredPairBinding({
    entries: [bindingEntry(bindablePairFile())],
    tabs: bindingTabs(),
    panes: bindingPanes(),
    connector: createTestConnector({
      notify: (_title: string, body: string): Promise<void> =>
        Promise.resolve().then(() => {
          notifications.push(body);
        })
    }),
    effects: bindingEffects(
      seededPairStore({
        a: bootstrapRecord('pi', 'pi-session', 'a'),
        b: bootstrapRecord('claude', 'claude-session', 'b')
      })
    ),
    operational
  });
  assert(
    outcome.result === 'idle' && outcome.boundTabIds.size === 0,
    'expected a refused binding write to hold rather than report a bound tab'
  );
  assert(operational.benched.size === 0, 'expected a refused binding write never to bench the pair');
  assert(
    notifications.some((body) => body.startsWith('pair-record-incompatible: ')),
    'expected the refused binding write to hold under its own refusal class'
  );
}

// X4 hand-off: runDeclaredPairTargets must surface its bindable entries and reuse the pane list it
// already read, and must still require automatic discovery so runIteration reaches the tier.
async function runDeclaredTargetsHandoffSelfTest(): Promise<void> {
  const harness = createRunIterationHarness();
  const panes = bindingPanes();
  const store = seededPairStore(bindablePairFile());
  const outcome = await runDeclaredPairTargets({
    targets: [declaredTargetFixture('sample')],
    config: harness.config,
    options: WATCH_OPTIONS,
    connector: createTestConnector({
      listPanes: (): Promise<readonly PaneListEntry[]> => Promise.resolve(panes),
      notify: (): Promise<void> => Promise.resolve()
    }),
    effects: {
      ...bindingEffects(store),
      execute: (request: CommandRequest): Promise<CommandResult> => harness.effects.execute(request)
    },
    operational: createOperationalState()
  });
  assert(
    outcome.bindable.length === 1 && outcome.bindable[0].target.pairFilePath === 'issues/open/sample/pair.yaml',
    'expected the declared lane to surface the bindable pair to the binding tier'
  );
  assert(
    outcome.panes.length === panes.length && outcome.panes[0].paneId === 'pane-a',
    'expected the declared lane to hand the binding tier the pane list it already read'
  );
  assert(
    outcome.automaticDiscoveryRequired,
    'expected an unbound declared pair to keep automatic discovery required so the binding block runs'
  );
  assert(outcome.boundTabIds.size === 0, 'expected no declared bound tabs before the binding tier runs');
}

// The production snapshot shape this issue exists for: the pi pane carries no agent_session, so it
// is dropped from the registry snapshot and snapshot discovery refuses the tab with pair-count.
function registryInvisiblePiSnapshot(): SessionSnapshot {
  const fixture = cloneFixture();
  const agents = asArray(required(fixtureSnapshotRecord(fixture), 'agents', 'snapshot'), 'snapshot.agents');
  delete asObject(agents[1], 'agent').agent_session;
  const snapshot = parseSnapshotEnvelope(JSON.stringify(fixture));
  assert(snapshot.agents.length === 1, 'expected the registry-invisible pi pane to be dropped from the snapshot');
  assertRefusal(() => discoverPairs(snapshot, BINDING_CONTROL_ROOT, 'workspace-1'), 'pair-count');
  return snapshot;
}

function wiringConnector(holds: string[]): HerdrConnector {
  return createTestConnector({
    listPanes: (): Promise<ReturnType<typeof bindingPanes>> => Promise.resolve().then(bindingPanes),
    layout: (): Promise<PaneLayoutObservation> => Promise.resolve().then(bindingLayout),
    readPane: (): Promise<string> => Promise.resolve(''),
    sendText: (): Promise<void> => Promise.resolve(),
    sendKeys: (): Promise<void> => Promise.resolve(),
    waitForSettled: (): Promise<AgentStatus> => Promise.resolve<AgentStatus>('idle'),
    notify: (title: string, body: string): Promise<void> =>
      Promise.resolve().then(() => {
        holds.push(`${title}|${body}`);
      })
  });
}

function wiringEffects(store: ReturnType<typeof seededPairStore>, harnessExecute: HostEffects['execute']): HostEffects {
  const targetJson = JSON.stringify({
    target: 'issue',
    slug: 'sample',
    phase: 'I-ready',
    stateFilePath: 'issues/open/sample/state.yaml'
  });
  const statusJson = JSON.stringify({
    slug: 'sample',
    phase: 'I-ready',
    runStatusFilePath: 'issues/open/sample/run-status.yaml',
    statusState: 'present',
    status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
    terminalSentence: 'fixture'
  });
  return {
    ...bindingEffects(store),
    execute: (request: CommandRequest): Promise<CommandResult> => {
      if (request.args.includes('pair-targets'))
        return Promise.resolve({
          exitStatus: 0,
          stdout: JSON.stringify([declaredTargetFixture('sample')]),
          stderr: ''
        });
      if (request.args.includes('resolve-bootstrap'))
        return Promise.resolve({
          exitStatus: 0,
          stdout: JSON.stringify({ kind: 'lifecycle', ref: JSON.parse(targetJson) as TargetRef }),
          stderr: ''
        });
      if (request.args.includes('resolve') || request.args.includes('phase'))
        return Promise.resolve({ exitStatus: 0, stdout: targetJson, stderr: '' });
      if (request.args.includes('status-read'))
        return Promise.resolve({ exitStatus: 0, stdout: statusJson, stderr: '' });
      return harnessExecute(request);
    }
  };
}

// End-to-end wiring: runIteration binds the declared pair and unions the bound tab into
// excludedTabIds before runAutomaticAdoption. If the union were missing, the snapshot lane's
// pair-count refusal would bench the pair, so an empty bench map is executable proof of exclusion.
export async function runDeclaredPairBindingWiringSelfTests(): Promise<void> {
  await runBindingTierSuccessSelfTest();
  await runBindingTierFailureSelfTests();
  await runDeclaredTargetsHandoffSelfTest();
  const snapshot = registryInvisiblePiSnapshot();
  const harness = createRunIterationHarness();
  const store = seededPairStore(bindablePairFile());
  const effects = wiringEffects(store, (request) => harness.effects.execute(request));
  const bindOperational = createOperationalState();
  const bindResult = await runIteration({
    config: harness.config,
    options: WATCH_OPTIONS,
    connector: wiringConnector([]),
    effects,
    operational: bindOperational,
    snapshot
  });
  const bound = storedPairFile(store);
  assert(
    pairRecordLocation(bound.a)?.tab_id === 'tab-1' && pairRecordLocation(bound.b)?.pane_id === 'pane-b',
    'expected runIteration to run the binding tier and persist both bound locations'
  );
  assert(
    bindOperational.benched.size === 0,
    'expected the bound tab to be excluded from automatic adoption so the pair-count refusal never benches it'
  );
  // X4 specifies the bind-only iteration returns 'progress'. Asserting the literal value is what
  // makes the tier's contribution to the combined iteration result load-bearing.
  assert(bindResult === 'progress', `expected the binding iteration to report progress per X4, got ${bindResult}`);
  await runDeclaredAdoptionFollowUpSelfTest(harness, effects);
}

// The next iteration adopts through the untouched declared lane. The bound pair no longer reports
// unbound records and every pane now belongs to a declared bound tab, so automaticDiscoveryRequired
// goes false and runIteration returns before it ever asks for a snapshot. Withholding the snapshot
// makes that early return executable: the test connector's snapshot rejects.
async function runDeclaredAdoptionFollowUpSelfTest(
  harness: ReturnType<typeof createRunIterationHarness>,
  effects: HostEffects
): Promise<void> {
  const holds: string[] = [];
  const operational = createOperationalState();
  await runIteration({
    config: harness.config,
    options: WATCH_OPTIONS,
    connector: wiringConnector(holds),
    effects,
    operational
  });
  assert(
    !holds.some((entry) => entry.includes('pair-unbound')),
    'expected the adopting iteration to pass the unbound gate the binding iteration held on'
  );
  // The fixture stops at the delivery boundary, but the bench it records carries the adopted resume
  // fingerprint. That fingerprint is the evidence X4 asks for: the declared lane reached
  // adoptDeclaredPairTarget and adopted both slots on record identity, including the pi slot whose
  // session the registry never reports.
  const bench = operational.benched.get('tab-1');
  assert(bench !== undefined, 'expected the adopting iteration to process the bound tab through the declared lane');
  assert(
    bench.resume.kind === 'adopted-state',
    'expected the bound pair to reach adoptDeclaredPairTarget on the next iteration'
  );
  assert(
    bench.resume.value.includes('b:pi-session:live') && bench.resume.value.includes('a:claude-session:live'),
    'expected both declared slot identities to be adopted live, including the registry-invisible pi slot'
  );
  assert(
    bench.key.includes('runDeclaredPairIteration'),
    'expected adoption to run through the declared lane rather than snapshot discovery'
  );
}
