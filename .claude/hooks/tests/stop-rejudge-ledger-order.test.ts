/**
 * Stop re-judgment by ledger order
 *
 * A re-judged worker stop counts the child events its live judgment
 * counted, by ledger position, never by timestamp. Both orders of a child
 * event sharing the stop's millisecond are pinned, in legacy and file mode:
 * a child resume recorded before the stop keeps the stop suspended, and a
 * child terminal stop recorded after it never lifts the verdict.
 */

import { test, expect, describe, beforeAll, afterAll, beforeEach } from 'bun:test';
import * as fs from 'fs';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from '../infrastructure/paths';
import { resetHookState } from './harness/index';
import {
  evaluateAgentStopBefore,
  readHookState,
  recordAgentLaunch,
  recordAgentStart,
  recordAgentStop
} from '../infrastructure/hook-state';
import type { AgentLifecycleEvent, RecordedStop } from '../infrastructure/hook-state';
import { convertForTest, ledgerDir } from './harness/ledger-harness';

const SESSION = 'rejudge-order';
const WORKER = 'worker';
const CHILD = 'child';
const STOP_AT = 1000;
const STOP = { offer: { state: 'not-offered' as const, detail: null }, background_tasks: [] };

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('stop-rejudge-order-');
  previousCwd = process.cwd();
  process.chdir(project.root);
  resetWorkspaceCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(ledgerDir(), { recursive: true, force: true });
});

function rejudge(recorded: RecordedStop): { outcome: string; judged: AgentLifecycleEvent[] } {
  let judged: AgentLifecycleEvent[] = [];
  const verdict = evaluateAgentStopBefore(readHookState(true), SESSION, WORKER, STOP, {
    position: recorded.stop_event_index,
    at: recorded.at,
    child_positions: recorded.child_positions
  }, (_child, events) => {
    judged = events;
    return { reason: 'transcript not read in this test' };
  });
  return { outcome: verdict.outcome, judged };
}

for (const mode of ['legacy', 'files'] as const) {
  describe(`${mode} ledger`, () => {
    beforeEach(() => {
      if (mode === 'files') convertForTest();
      recordAgentStart(SESSION, WORKER, 900);
      recordAgentLaunch(SESSION, WORKER, CHILD, 950);
      recordAgentStart(SESSION, CHILD, 960);
      recordAgentStop(SESSION, CHILD, STOP, 990);
    });

    test('a child resume in the stop millisecond, recorded before the stop, keeps the re-judged stop suspended', () => {
      recordAgentStart(SESSION, CHILD, STOP_AT);
      const recorded = recordAgentStop(SESSION, WORKER, STOP, STOP_AT);
      expect(recorded.outcome).toBe('suspended');
      const { outcome, judged } = rejudge(recorded);
      expect(outcome).toBe('suspended');
      expect(judged[judged.length - 1]).toEqual({ kind: 'start', at: STOP_AT });
    });

    test('a child terminal stop in the stop millisecond, recorded after the stop, never lifts the re-judged stop', () => {
      recordAgentStart(SESSION, CHILD, 995);
      const recorded = recordAgentStop(SESSION, WORKER, STOP, STOP_AT);
      recordAgentStop(SESSION, CHILD, STOP, STOP_AT);
      expect(recorded.outcome).toBe('suspended');
      const { outcome, judged } = rejudge(recorded);
      expect(outcome).toBe('suspended');
      expect(judged[judged.length - 1]).toEqual({ kind: 'start', at: 995 });
    });
  });
}
