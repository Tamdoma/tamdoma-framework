import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { convertForTest, ledgerConvertedEnv, readLedgerForTest } from './harness/ledger-harness';
import { setTestSpecRoot } from '../infrastructure/paths';
import {
  bindDispatchAgent,
  bindDispatchAgentInState,
  DECLARED_OUTPUT_WINDOW_TTL_MS,
  evaluateAgentStop,
  mutateHookStateStrict,
  openDeclaredOutputWindow,
  persistForkedSkillReceipt,
  readHookState,
  recordAgentLaunch,
  recordAgentStart,
  recordAgentStop,
  recordShellLaunch,
  type AgentStopInput,
  type HookStateData
} from '../infrastructure/hook-state';
import type { BindResult } from '../infrastructure/hook-state-tracking';

test('binding an old worker preserves its child and shell evidence before pruning', () => {
  const project: TempProjectRoot = createTempProjectRoot('receipt-bind-retention-');
  setTestSpecRoot(path.join(project.root, '.spec'));
  if (ledgerConvertedEnv()) convertForTest();
  try {
    const now: number = Date.now();
    const admittedAt: number = now - DECLARED_OUTPUT_WINDOW_TTL_MS - 60_000;
    for (const route of ['state', 'wrapper', 'receipt'] as const) {
      const session: string = 'session-' + route;
      const key: string = '.spec/orchestrator/handoffs/' + route + '.json';
      const handoffPath: string = path.join(project.root, key);
      fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
      fs.writeFileSync(handoffPath, JSON.stringify({
        $schema: 'handoff-v1',
        id: route,
        mode: 'blueprint',
        blueprint: 'test',
        phase: 'p1',
        skill: 'test-worker',
        inputs: {},
        outputs: { log_path: '/.spec/testing/logs/test-worker/' + route + '.md' }
      }));
      openDeclaredOutputWindow(key, { handoff_path: key, exact_paths: [], directory_roots: [] }, admittedAt, {
        session_id: session,
        tool_use_id: 'tool',
        skill: 'test-worker',
        log_path: '/.spec/testing/logs/test-worker/' + route + '.md'
      });
      recordAgentStart(session, 'worker', admittedAt + 1);
      recordAgentLaunch(session, 'worker', 'completed-child', admittedAt + 2);
      recordAgentStop(session, 'completed-child', { offer: { state: 'not-offered', detail: null } }, admittedAt + 3);
      recordAgentLaunch(session, 'worker', 'running-child', admittedAt + 4);
      recordAgentStart(session, 'running-child', admittedAt + 5);
      recordShellLaunch(session, 'worker', 'running-shell', admittedAt + 6);
      const stop: AgentStopInput = {
        offer: { state: 'not-offered', detail: null },
        background_tasks: [{ id: 'running-shell', status: 'running' }]
      };
      const before = { worker: readLedgerForTest(session, 'worker'), completed: readLedgerForTest(session, 'completed-child'), running: readLedgerForTest(session, 'running-child') };
      const binding: { agent_id: string; session_id: string; tool_use_id: string } = {
        agent_id: 'worker', session_id: session, tool_use_id: 'tool'
      };
      const result: BindResult | null = route === 'state'
        ? mutateHookStateStrict((state: HookStateData): BindResult => bindDispatchAgentInState(state, key, binding, now))
        : route === 'wrapper'
          ? bindDispatchAgent(key, binding, now)
          : persistForkedSkillReceipt(key, { ...binding, bind_permitted: true }, now).bind;
      expect(result).toMatchObject({ status: 'bound' });
      const stateAfter: HookStateData = readHookState(true);
      const after = { worker: readLedgerForTest(session, 'worker'), completed: readLedgerForTest(session, 'completed-child'), running: readLedgerForTest(session, 'running-child') };
      const sansTime = (e: typeof before.worker) => e === undefined ? undefined : { ...e, updated_at: 0 };
      expect(recordAgentStop(session, 'worker', stop, now + 1).outcome).toBe('suspended');
      expect(sansTime(after.worker)).toEqual(sansTime(before.worker));
      expect(sansTime(after.completed)).toEqual(sansTime(before.completed));
      expect(sansTime(after.running)).toEqual(sansTime(before.running));
      expect(evaluateAgentStop(stateAfter, session, 'worker', stop)).toEqual(evaluateAgentStop(readHookState(true), session, 'worker', stop));
    }
  } finally {
    project.cleanup();
  }
});
