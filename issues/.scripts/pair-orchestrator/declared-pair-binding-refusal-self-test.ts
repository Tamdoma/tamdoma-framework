#!/usr/bin/env bun

import {
  BINDING_CONTROL_ROOT,
  bindablePairFile,
  bindingEffects,
  bindingEntry,
  bindingPanes,
  bindingStore,
  bindingTabs,
  bootstrapRecord,
  expectBindingRefusal
} from './declared-binding-self-test-fixtures';
import { boundPairFileFixture } from './pair-binding-self-test';
import { parsePaneListEnvelope } from './pair-discovery';
import type { PairFile } from './postcondition-policy';
import { createOperationalState } from './reconciliation-scheduler';
import { assert } from './test-harness';

function refusalRequest(request: {
  pairFile?: PairFile;
  slug?: string;
  tabs?: ReturnType<typeof bindingTabs>;
  panes: ReturnType<typeof bindingPanes>;
}): Parameters<typeof expectBindingRefusal>[0] {
  return {
    entry: bindingEntry(request.pairFile ?? bindablePairFile(), request.slug ?? 'sample'),
    tabs: request.tabs ?? bindingTabs(),
    panes: request.panes,
    effects: bindingEffects(bindingStore()),
    operational: createOperationalState()
  };
}

// X2's tab join: the label must match exactly one clean-labeled tab. The clean-label predicate is
// only load-bearing when the declared label is itself dirty, since the tab label has to
// string-equal the target path to be joined at all, so both dirty shapes discoverTab refuses are
// pinned here rather than assumed equivalent.
async function runBindingTabJoinRefusalSelfTests(): Promise<void> {
  const panes = bindingPanes();
  await expectBindingRefusal(
    refusalRequest({
      tabs: [...bindingTabs(), { tabId: 'tab-9', workspaceId: 'workspace-1', label: 'sample' }],
      panes
    }),
    'Multiple tabs labeled'
  );
  await expectBindingRefusal(
    refusalRequest({ tabs: [{ tabId: 'tab-1', workspaceId: 'workspace-1', label: 'other' }], panes }),
    'No tab labeled'
  );
  await expectBindingRefusal(
    refusalRequest({
      slug: ' sample ',
      tabs: [{ tabId: 'tab-1', workspaceId: 'workspace-1', label: ' sample ' }],
      panes
    }),
    'No tab labeled'
  );
  await expectBindingRefusal(
    refusalRequest({ slug: '', tabs: [{ tabId: 'tab-1', workspaceId: 'workspace-1', label: '' }], panes }),
    'No tab labeled'
  );
}

// X2's pane guards: exactly two control-root panes in the joined tab, exactly one of which is a
// registry-visible claude pane. Both halves of the pane-count guard are pinned — a tab whose pi
// pane has not launched yet is exactly the pre-bind state this issue targets, and without the
// under-two half the tier would throw a TypeError past the refusal-to-hold mapping.
async function runBindingPaneCountRefusalSelfTests(): Promise<void> {
  const panes = bindingPanes();
  await expectBindingRefusal(refusalRequest({ panes: [panes[0]] }), 'exactly two control-root panes');
  await expectBindingRefusal(
    refusalRequest({ panes: [...panes, { ...panes[1], paneId: 'pane-c' }] }),
    'exactly two control-root panes'
  );
  // parsePaneListEntry derives runtime and sessionId independently, so an agent_session carrying
  // `value` but no `agent` parses to a session-carrying pane of unknown runtime. Without the
  // runtime conjunct the tier would bind the claude slot to a pane herdr does not report as
  // claude, which is the identity synthesis X2 forbids.
  const sessionOnlyPanes = parsePaneListEnvelope(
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
            agent_session: { value: 'claude-session' },
            agent_status: 'idle'
          },
          {
            pane_id: 'pane-b',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent_status: 'unknown'
          }
        ]
      }
    })
  );
  assert(
    sessionOnlyPanes[0].runtime === undefined && sessionOnlyPanes[0].sessionId === 'claude-session',
    'expected an agent_session without an agent field to parse to a session-carrying pane of unknown runtime'
  );
  await expectBindingRefusal(
    refusalRequest({ panes: sessionOnlyPanes }),
    'Expected exactly one registry-visible claude pane'
  );
  // Two registry-visible claude panes leave the claude slot with no unambiguous anchor. The
  // contradicted-runtime fixture below exits through the pi branch because its pane-b carries no
  // session, so this is the only fixture that reaches the ambiguity guard.
  await expectBindingRefusal(
    refusalRequest({
      panes: panes.map((pane) =>
        pane.paneId === 'pane-b' ? { ...pane, runtime: 'claude' as const, sessionId: 'claude-session-2' } : pane
      )
    }),
    'Expected exactly one registry-visible claude pane'
  );
  await expectBindingRefusal(
    refusalRequest({
      panes: panes.map((pane) => (pane.paneId === 'pane-b' ? { ...pane, runtime: 'claude' as const } : pane))
    }),
    'contradicts the declared pi slot'
  );
}

// X2/X3 evidence bar: an observed session that differs from the declared one needs corroborating
// transcript evidence, and a declared session needs corroboration unless its record is
// bootstrap-pending. The complete pi record below is the complement that pins the bar as
// bootstrap-*eligible* rather than waived outright.
async function runBindingEvidenceRefusalSelfTests(): Promise<void> {
  const panes = bindingPanes();
  // An uncorroborated observed session falls back to the declared identity, so the refusal now
  // requires both to lack transcript evidence — including a bootstrap-pending declared record,
  // whose waiver never applies while a pane report contradicts the declaration.
  await expectBindingRefusal(
    refusalRequest({
      pairFile: { a: bootstrapRecord('claude', 'claude-ghost', 'a'), b: bootstrapRecord('pi', 'pi-session', 'b') },
      panes: panes.map((pane) => (pane.paneId === 'pane-a' ? { ...pane, sessionId: 'claude-session-9' } : pane))
    }),
    'lacks it too'
  );
  await expectBindingRefusal(
    refusalRequest({
      pairFile: { a: bootstrapRecord('claude', 'claude-session', 'a'), b: bootstrapRecord('pi', 'wrong-pi', 'b') },
      panes
    }),
    'lacks corroborating transcript evidence'
  );
  await expectBindingRefusal(
    refusalRequest({
      pairFile: {
        a: bootstrapRecord('claude', 'claude-session', 'a'),
        b: boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' }).b
      },
      panes
    }),
    'lacks corroborating transcript evidence'
  );
}

export async function runDeclaredPairBindingRefusalSelfTests(): Promise<void> {
  await runBindingTabJoinRefusalSelfTests();
  await runBindingPaneCountRefusalSelfTests();
  await runBindingEvidenceRefusalSelfTests();
}
