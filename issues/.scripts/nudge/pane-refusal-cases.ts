import { command } from './pane-host';
import { WATCHER_TAB_LABEL } from './pane-selector';
import {
  createFixtureContext,
  fixtureError,
  snapshotFixture,
  standardSnapshot,
  type FixtureContext
} from './pane-self-test-fixtures';

export interface RefusalCase {
  name: string;
  context: FixtureContext;
  expected: readonly string[];
}

function automaticCandidateEvidenceCases(): RefusalCase[] {
  return [
    {
      name: 'no live pi panes',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [],
          [{ tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }],
          [{ tabId: 'watcher-tab', panes: [{ paneId: 'watcher-pane' }] }]
        ),
        watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n'
      }),
      expected: ['snapshot has no live pi panes', 'no relevant panes']
    },
    {
      name: 'non-idle pi pane',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot('working'),
        watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n'
      }),
      expected: ['status is working, need idle', 'paneId=pi-pane']
    },
    {
      name: 'missing transcript root',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n',
        withTranscriptRoot: false
      }),
      expected: ['pi transcript root is missing', 'paneId=pi-pane']
    },
    {
      name: 'unreadable transcript tree',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n',
        listDirectoryFailure: new Error('permission denied')
      }),
      expected: ['pi transcript evidence unreadable', 'permission denied']
    }
  ];
}

function watcherTabAndLayoutCases(): RefusalCase[] {
  return [
    {
      name: 'missing watcher tab',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [{ tabId: 'pair-tab', label: 'alpha' }],
          []
        )
      }),
      expected: ['exactly one orch tab', 'nudge <pane-id>']
    },
    {
      name: 'duplicate watcher tab',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [
            { tabId: 'pair-tab', label: 'alpha' },
            { tabId: 'watch-1', label: WATCHER_TAB_LABEL },
            { tabId: 'watch-2', label: WATCHER_TAB_LABEL }
          ],
          [
            { tabId: 'watch-1', panes: [{ paneId: 'w1' }] },
            { tabId: 'watch-2', panes: [{ paneId: 'w2' }] }
          ]
        )
      }),
      expected: ['exactly one orch tab', 'paneId=pi-pane']
    },
    {
      name: 'zero watcher panes',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [
            { tabId: 'pair-tab', label: 'alpha' },
            { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
          ],
          []
        )
      }),
      expected: ['exactly one layout entry for orch', 'paneId=pi-pane']
    },
    {
      name: 'duplicate watcher layouts',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [
            { tabId: 'pair-tab', label: 'alpha' },
            { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
          ],
          [
            { tabId: 'watcher-tab', panes: [{ paneId: 'w1' }] },
            { tabId: 'watcher-tab', panes: [{ paneId: 'w2' }] }
          ]
        )
      }),
      expected: ['exactly one layout entry for orch', 'paneId=pi-pane']
    }
  ];
}

function watcherPaneCases(): RefusalCase[] {
  return [
    {
      name: 'single watcher layout with zero panes',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [
            { tabId: 'pair-tab', label: 'alpha' },
            { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
          ],
          [{ tabId: 'watcher-tab', panes: [] }]
        )
      }),
      expected: ['exactly one watcher layout pane', 'paneId=pi-pane']
    },
    {
      name: 'multiple watcher panes',
      context: createFixtureContext({
        snapshotRaw: snapshotFixture(
          [{ paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' }],
          [
            { tabId: 'pair-tab', label: 'alpha' },
            { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
          ],
          [{ tabId: 'watcher-tab', panes: [{ paneId: 'w1' }, { paneId: 'w2' }] }]
        )
      }),
      expected: ['exactly one watcher layout pane', 'paneId=pi-pane']
    },
    {
      name: 'watcher read failure',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        failures: { 'pane read': fixtureError(command(['pane', 'read'], 'D:\\repo'), 'Command failed') }
      }),
      expected: ['Watcher pane read failed', 'paneId=pi-pane']
    }
  ];
}

function watcherLineCases(): RefusalCase[] {
  return [
    {
      name: 'generic bench line',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: transcript-model: missing pi transcript\n'
      }),
      expected: ['watcher bench missing', 'paneId=pi-pane']
    },
    {
      name: 'bench evidence split across lines',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model:\nmissing pi transcript\n'
      }),
      expected: ['watcher bench missing', 'paneId=pi-pane']
    },
    {
      name: 'wrong label',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: Pair benched: beta - transcript-model: missing pi transcript\n'
      }),
      expected: ['watcher bench missing', 'paneId=pi-pane']
    },
    {
      name: 'prefix collision',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText: 'pair-orchestrator: Pair benched: alpha-2 - transcript-model: missing pi transcript\n'
      }),
      expected: ['watcher bench missing', 'paneId=pi-pane']
    },
    {
      name: 'ansi line',
      context: createFixtureContext({
        snapshotRaw: standardSnapshot(),
        watcherText:
          '\u001b[31mpair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\u001b[0m\n'
      }),
      expected: []
    }
  ];
}

export function automaticRefusalCases(): RefusalCase[] {
  return [
    ...automaticCandidateEvidenceCases(),
    ...watcherTabAndLayoutCases(),
    ...watcherPaneCases(),
    ...watcherLineCases()
  ];
}
