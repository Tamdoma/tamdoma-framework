#!/usr/bin/env bun

import { buildBoundPairObservation } from './adoption-evidence';
import type { PaneListEntry } from './command-boundaries';
import {
  BINDING_CONTROL_ROOT,
  bindablePairFile,
  bindingEffects,
  bindingEntry,
  bindingPanes,
  bindingStore,
  bindingTabs,
  bootstrapRecord,
  expectBindingRefusal,
  roundTripPairFile,
  seededPairStore,
  seriesLeafBindingEntry,
  storedPairFile
} from './declared-binding-self-test-fixtures';
import { bindDeclaredPair } from './declared-pair-binding';
import { runDeclaredPairBindingRefusalSelfTests } from './declared-pair-binding-refusal-self-test';
import { bindableDeclaredPairs, completeBoundDeclaredPairs } from './pair-adoption';
import { boundLayoutFixture, boundPairFileFixture } from './pair-binding-self-test';
import { parsePaneListEnvelope } from './pair-discovery';
import { pairFileReleased, releasePairFile } from './pair-file-codec';
import { pairRecordLocation, pairRecordSessionId } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { assert } from './test-harness';

// X1 classifier scoping: only a released-free claude+pi declaration carrying both session
// identities and at least one unbound slot enters the tier. Every other shape keeps today's
// behavior, which is what fixtures (d), (e) and (h) of the plan's matrix pin.
function runBindableShapeSelfTests(): void {
  assert(
    bindableDeclaredPairs([bindingEntry(bindablePairFile())]).length === 1,
    'expected a declared claude+pi pair with identities and no locations to classify bindable'
  );
  assert(
    bindableDeclaredPairs([
      bindingEntry({ a: bootstrapRecord('claude', 'claude-1', 'a'), b: bootstrapRecord('claude', 'claude-2', 'b') })
    ]).length === 0,
    'expected an all-claude declaration to fall through to snapshot discovery'
  );
  assert(
    bindableDeclaredPairs([
      bindingEntry({ a: bootstrapRecord('pi', 'pi-1', 'a'), b: bootstrapRecord('pi', 'pi-2', 'b') })
    ]).length === 0,
    'expected a pi+pi declaration without a claude anchor to keep existing behavior'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' }))])
      .length === 0,
    'expected a complete-bound pair to stay out of the binding tier'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(releasePairFile(bindablePairFile()))]).length === 0,
    'expected a released pair to stay out of the binding tier'
  );
}

// Every conjunct of the presence check has a slot-`a` mirror and a slot-`b` mirror. Each shape
// below is round-tripped through the pair-file codec first, so it is proved to be a legal on-disk
// state the tier must classify rather than a phantom the fixture invented.
function runBindablePresenceSelfTests(): void {
  const bound = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });
  const halfBound = roundTripPairFile({ a: bound.a, b: bootstrapRecord('pi', 'pi-session', 'b') });
  assert(
    halfBound.a !== undefined &&
      halfBound.b !== undefined &&
      pairRecordLocation(halfBound.a) !== undefined &&
      pairRecordLocation(halfBound.b) === undefined,
    'expected the half-bound shape to survive a pair-file round trip'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(halfBound)]).length === 1,
    'expected a half-bound declared pair to stay bindable so the tier can finish the unbound slot'
  );
  const peerHalfBound = roundTripPairFile({
    a: bootstrapRecord('pi', 'pi-session', 'a'),
    b: { ...bound.a, pane_id: 'pane-b', role: 'implementer' as const }
  });
  assert(
    peerHalfBound.a !== undefined &&
      peerHalfBound.b !== undefined &&
      pairRecordLocation(peerHalfBound.a) === undefined &&
      pairRecordLocation(peerHalfBound.b) !== undefined,
    'expected the peer-half-bound shape to survive a pair-file round trip'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(peerHalfBound)]).length === 1,
    'expected a pair bound only on its peer slot to stay bindable so the tier can finish the unbound slot'
  );
  runBindableEnrollmentSelfTests();
}

// The mid-enrollment shapes: one slot present without the other, or present without a session
// identity yet. Without the classifier's presence guard the tier would evaluate `'session_id' in
// undefined` and throw a TypeError past the refusal-to-hold mapping, ending the whole iteration.
function runBindableEnrollmentSelfTests(): void {
  const singleSlot = roundTripPairFile({ a: bootstrapRecord('claude', 'claude-session', 'a') });
  assert(
    singleSlot.a !== undefined && singleSlot.b === undefined,
    'expected the single-slot shape to survive a pair-file round trip'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(singleSlot)]).length === 0,
    'expected a single-slot declaration to stay out of the binding tier until its peer enrolls'
  );
  const peerOnly = roundTripPairFile({ b: bootstrapRecord('pi', 'pi-session', 'b') });
  assert(
    peerOnly.a === undefined && peerOnly.b !== undefined,
    'expected the peer-only shape to survive a pair-file round trip'
  );
  assert(
    bindableDeclaredPairs([bindingEntry(peerOnly)]).length === 0,
    'expected a declaration whose strategist slot has not yet enrolled to stay out of the binding tier'
  );
}

// X2/X6 core: the declared pair binds on pair.yaml identity plus transcript corroboration, records
// both pane locations, narrates the bound pi slot, and routes to declared adoption next iteration.
async function runBindingSuccessSelfTest(): Promise<void> {
  const panes = bindingPanes();
  const store = bindingStore();
  const logs: string[] = [];
  const effects = bindingEffects(store, logs);
  const boundTabId = await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes,
    effects,
    operational: createOperationalState()
  });
  assert(boundTabId === 'tab-1', 'expected declared binding to resolve the labeled tab');
  // A bootstrap pi record binds while no transcript exists yet, per X2's bootstrap-pending
  // eligibility and X9's bootstrap story. This pins that acceptance as intentional rather than an
  // unnoticed gap in the contradicted-transcript refusal fixture.
  assert(
    (await effects.findTranscript('pi', 'pi-session')) === undefined,
    'expected the bound pi slot to carry no transcript, pinning bootstrap-pending binding as deliberate'
  );
  const written = storedPairFile(store);
  assert(
    pairRecordLocation(written.a)?.pane_id === 'pane-a' && pairRecordLocation(written.b)?.pane_id === 'pane-b',
    'expected declaration-driven binding to record both pane locations'
  );
  assert(
    'bootstrap_pending' in written.a &&
      'bootstrap_pending' in written.b &&
      pairRecordSessionId(written.b) === 'pi-session',
    'expected binding to preserve bootstrap records and the declared pi session'
  );
  assert(
    completeBoundDeclaredPairs([bindingEntry(written)]).length === 1 &&
      bindableDeclaredPairs([bindingEntry(written)]).length === 0,
    'expected the bound pair to route to declared adoption on the next iteration'
  );
  const observation = buildBoundPairObservation({
    target: bindingEntry(written).target,
    records: written,
    panes,
    layouts: new Map([['tab-1', boundLayoutFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' })]]),
    execRoot: BINDING_CONTROL_ROOT,
    paneText: { a: '', b: '' }
  });
  assert(
    observation.pair.slots.b.runtime === 'pi' && observation.pair.slots.b.sessionId === 'pi-session',
    'expected the bound pi slot to adopt on record identity'
  );
  assert(
    logs.some((line) => line.includes('slot b bound via declaration; registry session absent')),
    'expected a binding narration event'
  );
}

// X2 pane assignment: the claude slot follows the registry-visible claude pane rather than pane
// order or slot order, and the pane pair is scoped to the joined tab at the control root.
async function runBindingPaneAssignmentSelfTests(): Promise<void> {
  const panes = bindingPanes();
  const bindOnto = async (candidates: readonly PaneListEntry[], logs: string[] = []): Promise<void> => {
    const store = bindingStore();
    await bindDeclaredPair({
      entry: bindingEntry(bindablePairFile()),
      tabs: bindingTabs(),
      panes: candidates,
      effects: bindingEffects(store, logs),
      operational: createOperationalState()
    });
    const written = storedPairFile(store);
    assert(
      pairRecordLocation(written.a)?.pane_id === 'pane-a' && pairRecordLocation(written.b)?.pane_id === 'pane-b',
      'expected the control-root pane pair of the joined tab to anchor the bound records'
    );
  };
  // Pane-list order is not a contract the tier may rely on; herdr may report the pi pane first, and
  // an index-based derivation would silently swap the slots.
  await bindOnto([...panes].reverse());
  // listPanes reports every tab and every checkout, so a foreign-cwd pane sharing the tab and a
  // control-root pane in another tab must both be filtered out rather than counted.
  await bindOnto([...panes, { ...panes[1], paneId: 'pane-c', cwd: 'D:\\other' }]);
  await bindOnto([...panes, { ...panes[1], paneId: 'pane-z', tabId: 'tab-2' }]);
  // X1 admits either arrangement of the declaration, so both the pane assignment and the
  // narration's pi-slot wording derive the claude slot from the record rather than assuming slot a.
  const swappedStore = bindingStore();
  const swappedLogs: string[] = [];
  await bindDeclaredPair({
    entry: bindingEntry({
      a: bootstrapRecord('pi', 'pi-session', 'a'),
      b: bootstrapRecord('claude', 'claude-session', 'b')
    }),
    tabs: bindingTabs(),
    panes,
    effects: bindingEffects(swappedStore, swappedLogs),
    operational: createOperationalState()
  });
  const swapped = storedPairFile(swappedStore);
  assert(
    pairRecordLocation(swapped.b)?.pane_id === 'pane-a' && pairRecordLocation(swapped.a)?.pane_id === 'pane-b',
    'expected the registry-visible claude pane to follow the declared claude slot rather than slot a'
  );
  assert(
    swappedLogs.some((line) => line.includes('slot a bound via declaration; registry session absent')),
    'expected the binding narration to name the declared pi slot rather than slot b'
  );
}

// The returned tab id is X4's contract surface — runIteration unions it into excludedTabIds — so a
// fixed id would leave the just-bound tab open to automatic adoption in the binding iteration.
// This is the only fixture binding a target labeled for a second tab with its own workspace.
async function runBindingTabIdentitySelfTest(): Promise<void> {
  const panes = bindingPanes();
  const store = bindingStore();
  const secondTabId = await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile(), 'other'),
    tabs: bindingTabs(),
    panes: [
      ...panes,
      { ...panes[0], paneId: 'pane-2a', tabId: 'tab-2', workspaceId: 'workspace-2' },
      { ...panes[1], paneId: 'pane-2b', tabId: 'tab-2', workspaceId: 'workspace-2' }
    ],
    effects: bindingEffects(store),
    operational: createOperationalState()
  });
  assert(
    secondTabId === 'tab-2',
    'expected the binding tier to return the tab it actually joined rather than a fixed tab id'
  );
  const written = storedPairFile(store, 'other');
  assert(
    pairRecordLocation(written.a)?.tab_id === 'tab-2' && pairRecordLocation(written.b)?.tab_id === 'tab-2',
    'expected both bound records to carry the joined tab id rather than a fixed one'
  );
  assert(
    pairRecordLocation(written.a)?.pane_id === 'pane-2a' && pairRecordLocation(written.b)?.pane_id === 'pane-2b',
    'expected the second tab pane pair to anchor the bound records'
  );
  assert(
    pairRecordLocation(written.a)?.workspace_id === 'workspace-2' &&
      pairRecordLocation(written.b)?.workspace_id === 'workspace-2',
    'expected both bound records to carry the joined pane workspace rather than a fixed one'
  );
}

// create-pairs labels a series leaf's tab with the bare leaf slug (its slug grammar rejects
// slashes), so the tab join must compare the bare form; joining on the qualified series/leaf
// display label left every series-leaf pair unbindable on pair-evidence-absent.
async function runSeriesLeafBindingSelfTest(): Promise<void> {
  const store = bindingStore();
  const boundTabId = await bindDeclaredPair({
    entry: seriesLeafBindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes: bindingPanes(),
    effects: bindingEffects(store),
    operational: createOperationalState()
  });
  assert(boundTabId === 'tab-1', 'expected a series-leaf declared pair to bind the tab labeled with the bare leaf');
  const written = storedPairFile(store, 'demo-series\\sample');
  assert(
    pairRecordLocation(written.a)?.pane_id === 'pane-a' && pairRecordLocation(written.b)?.pane_id === 'pane-b',
    'expected series-leaf binding to record both pane locations'
  );
  await expectBindingRefusal(
    {
      entry: seriesLeafBindingEntry(bindablePairFile()),
      tabs: [{ tabId: 'tab-9', workspaceId: 'workspace-1', label: 'demo-series/sample' }],
      panes: bindingPanes(),
      effects: bindingEffects(bindingStore()),
      operational: createOperationalState()
    },
    'No tab labeled "sample"'
  );
}

// X3 and X5: an observed session replaces the declared one only with corroboration, a pi pane
// reporting the declared session keeps bootstrap eligibility, and every write goes through the
// driver merge so concurrent driver-owned state on disk survives.
async function runBindingSessionEvidenceSelfTests(): Promise<void> {
  const panes = bindingPanes();
  const mismatchStore = bindingStore();
  await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes: panes.map((pane) => (pane.paneId === 'pane-a' ? { ...pane, sessionId: 'claude-session-2' } : pane)),
    effects: bindingEffects(mismatchStore),
    operational: createOperationalState()
  });
  assert(
    pairRecordSessionId(storedPairFile(mismatchStore).a) === 'claude-session-2',
    'expected a corroborated pane session to replace the declared claude session'
  );
  // X3 scopes the corroboration path to an observed session that differs from the declared one, so
  // the ordinary first-enrollment bind still succeeds once herdr does surface the pi session.
  const piReportedPanes = parsePaneListEnvelope(
    JSON.stringify({
      id: 'cli:pane:list',
      result: {
        type: 'pane_list',
        panes: [
          {
            pane_id: 'pane-a',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent: 'claude',
            agent_session: { agent: 'claude', value: 'claude-session' },
            agent_status: 'idle'
          },
          {
            pane_id: 'pane-b',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent: 'pi',
            agent_session: { agent: 'pi', value: 'pi-session' },
            agent_status: 'idle'
          }
        ]
      }
    })
  );
  const piReportedStore = bindingStore();
  await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes: piReportedPanes,
    effects: bindingEffects(piReportedStore),
    operational: createOperationalState()
  });
  const piReported = storedPairFile(piReportedStore);
  assert(
    pairRecordLocation(piReported.b)?.pane_id === 'pane-b' && pairRecordSessionId(piReported.b) === 'pi-session',
    'expected a pi pane reporting the declared session to keep bootstrap-pending eligibility rather than demand a transcript'
  );
  // X5: no other fixture puts a differing record on disk, which is the only thing the driver merge
  // exists to reconcile. Without it an operator release landing mid-bind is silently reverted.
  const releasedStore = seededPairStore(releasePairFile(bindablePairFile()));
  await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes,
    effects: bindingEffects(releasedStore),
    operational: createOperationalState()
  });
  const released = storedPairFile(releasedStore);
  assert(
    pairFileReleased(released),
    'expected a concurrent operator release on disk to survive the binding write rather than be reverted to unreleased'
  );
  assert(
    pairRecordLocation(released.a)?.pane_id === 'pane-a' && pairRecordLocation(released.b)?.pane_id === 'pane-b',
    'expected the binding write to still land both locations through the driver merge'
  );
}

// The registry can keep reporting a pre-rotation session id after the pane adopted the declared
// one. An observed session with no transcript must fall back to the transcript-proven declared
// identity instead of refusing, which previously benched the pair on pair-evidence-absent.
async function runStaleObservedSessionFallbackSelfTest(): Promise<void> {
  const staleObservedStore = bindingStore();
  await bindDeclaredPair({
    entry: bindingEntry(bindablePairFile()),
    tabs: bindingTabs(),
    panes: bindingPanes().map((pane) => (pane.paneId === 'pane-a' ? { ...pane, sessionId: 'claude-session-9' } : pane)),
    effects: bindingEffects(staleObservedStore),
    operational: createOperationalState()
  });
  assert(
    pairRecordSessionId(storedPairFile(staleObservedStore).a) === 'claude-session',
    'expected an uncorroborated observed session to fall back to the transcript-proven declared session'
  );
}

export async function runDeclaredPairBindingSelfTests(): Promise<void> {
  runBindableShapeSelfTests();
  runBindablePresenceSelfTests();
  await runBindingSuccessSelfTest();
  await runBindingPaneAssignmentSelfTests();
  await runBindingTabIdentitySelfTest();
  await runSeriesLeafBindingSelfTest();
  await runBindingSessionEvidenceSelfTests();
  await runStaleObservedSessionFallbackSelfTest();
  await runDeclaredPairBindingRefusalSelfTests();
}
