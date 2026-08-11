import { parseLauncherResult } from '../launch-agent-adapter';
import { runOperationSelfTests } from './operation-self-test';
import { assertShellProcess, parseCreatedTab, parseResolvedTarget, parseSnapshot, parseSplitPane } from './parsers';
import {
  assertNoExistingTabs,
  assertControlRoot,
  assertPairPostconditions,
  PAIR_CONCURRENCY,
  mapConcurrent,
  parseCreatePairsArgs,
  requiredEnvironment,
  requiredSlots,
  technicalName
} from './policy';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`create-pairs self-test failed: ${message}`);
}

function throws(operation: () => void, message: string): void {
  let rejected = false;
  try {
    operation();
  } catch {
    rejected = true;
  }
  assert(rejected, message);
}

function snapshotFixture(nameA = 'sample-a-name', nameB = 'sample-b-name'): string {
  return JSON.stringify({
    result: {
      snapshot: {
        tabs: [{ tab_id: 't1', workspace_id: 'w1', label: 'sample' }],
        panes: [
          { pane_id: 'p1', tab_id: 't1', workspace_id: 'w1', cwd: '/repo' },
          { pane_id: 'p2', tab_id: 't1', workspace_id: 'w1', cwd: '/repo' }
        ],
        agents: [
          {
            pane_id: 'p1',
            tab_id: 't1',
            workspace_id: 'w1',
            cwd: '/repo',
            agent: 'claude',
            agent_status: 'idle',
            name: nameA
          },
          {
            pane_id: 'p2',
            tab_id: 't1',
            workspace_id: 'w1',
            cwd: '/repo',
            agent: 'pi',
            agent_status: 'done',
            name: nameB
          }
        ],
        layouts: [
          {
            tab_id: 't1',
            workspace_id: 'w1',
            panes: [
              { pane_id: 'p1', rect: { x: 0, y: 0 } },
              { pane_id: 'p2', rect: { x: 50, y: 0 } }
            ]
          }
        ]
      }
    }
  });
}

function samplePostconditions(snapshot: ReturnType<typeof parseSnapshot>): void {
  assertPairPostconditions({
    snapshot,
    slug: 'sample',
    workspaceId: 'w1',
    controlRoot: '/repo/',
    tabId: 't1',
    leftPaneId: 'p1',
    rightPaneId: 'p2',
    leftRuntime: 'claude',
    rightRuntime: 'pi',
    leftName: 'sample-a-name',
    rightName: 'sample-b-name'
  });
}

async function concurrencyTest(): Promise<void> {
  let active = 0;
  let maximum = 0;
  const results = await mapConcurrent([1, 2, 3, 4, 5, 6], PAIR_CONCURRENCY, async (value) => {
    active += 1;
    maximum = Math.max(maximum, active);
    await Promise.resolve();
    active -= 1;
    return value * 2;
  });
  assert(maximum === PAIR_CONCURRENCY && results.join(',') === '2,4,6,8,10,12', 'fixed concurrency and result order');
}

function runBoundaryTests(): void {
  assert(parseCreatePairsArgs(['one', 'two-three']).length === 2, 'parses slug list');
  assert(parseCreatePairsArgs(['--self-test']) === 'self-test', 'parses self-test');
  throws(() => parseCreatePairsArgs([]), 'refuses empty slug list');
  throws(() => parseCreatePairsArgs(['Bad']), 'refuses non-full slug');
  throws(() => parseCreatePairsArgs(['same', 'same']), 'refuses duplicate slug');
  assert(requiredEnvironment(' workspace ', 'HERDR_WORKSPACE_ID') === 'workspace', 'parses workspace environment');
  throws(() => requiredEnvironment(undefined, 'HERDR_WORKSPACE_ID'), 'refuses missing workspace environment');
  assertControlRoot('/repo', '/repo');
  throws(() => assertControlRoot('/worktree', '/repo'), 'refuses a non-control-root cwd');
  assert(requiredSlots({ a: { runtime: 'claude' }, b: { runtime: 'pi' } }).b.runtime === 'pi', 'parses slots');
  throws(() => requiredSlots(undefined), 'refuses missing slots');
  assert(technicalName('short', 'a') !== technicalName('short', 'b'), 'slot names differ');
  assert(technicalName('short', 'a') === technicalName('short', 'a'), 'technical name is deterministic');
  assert(technicalName('x'.repeat(80), 'a').length === 32, 'long name capped');
  assert(
    technicalName(`${'x'.repeat(60)}a`, 'a') !== technicalName(`${'x'.repeat(60)}b`, 'a'),
    'near collision differs'
  );
  const created = parseCreatedTab('{"result":{"tab":{"tab_id":"t"},"root_pane":{"pane_id":"p"}}}');
  assert(created.tabId === 't' && created.paneId === 'p', 'parses tab create');
  assert(parseSplitPane('{"result":{"pane":{"pane_id":"r"}}}') === 'r', 'parses split');
  assertShellProcess('{"result":{"process_info":{"shell_pid":7,"foreground_processes":[{"pid":7}]}}}', 'p');
  throws(
    () =>
      assertShellProcess(
        '{"result":{"process_info":{"shell_pid":7,"foreground_processes":[{"pid":7},{"pid":8}]}}}',
        'p'
      ),
    'refuses a shell with a child process'
  );
  const snapshot = parseSnapshot(snapshotFixture());
  assert(snapshot.agents.length === 2, 'parses snapshot and agent list');
  samplePostconditions(snapshot);
  assert(
    parseResolvedTarget('{"target":"issue","slug":"sample","phase":"P-draft"}', 'sample').args.join(' ') ===
      'issue sample',
    'parses target'
  );
  throws(
    () => parseResolvedTarget('{"target":"issue","slug":"sample","phase":"D-merge"}', 'sample'),
    'refuses terminal targets'
  );
  assert(
    parseLauncherResult('{"pane_id":"p","kind":"pi","path":"typed","sessionId":"s"}').path === 'typed',
    'parses typed launcher result'
  );
  assert(
    parseLauncherResult('{"pane_id":"p","kind":"claude","path":"agent-start"}').path === 'agent-start',
    'parses direct launcher result'
  );
  throws(
    () => parseLauncherResult('{"pane_id":"p","kind":"other","path":"typed"}'),
    'refuses malformed launcher result'
  );
  throws(() => parseSnapshot('{"result":{"snapshot":{"tabs":[]}}}'), 'refuses incomplete snapshot');
}

function runPolicyTests(): void {
  const snapshot = parseSnapshot(snapshotFixture());
  let refusal = '';
  try {
    assertNoExistingTabs([{ slug: 'sample', args: ['issue', 'sample'] }], snapshot, 'w1');
  } catch (error) {
    refusal = String(error);
  }
  assert(refusal.includes('t1') && refusal.includes('reap.ts'), 'existing tab refusal names remedy');
  const parsedLayout = parseSnapshot(snapshotFixture());
  const wrongLayout = {
    ...parsedLayout,
    layouts: [
      {
        ...parsedLayout.layouts[0],
        panes: [{ ...parsedLayout.layouts[0].panes[0], x: 100 }, parsedLayout.layouts[0].panes[1]]
      }
    ]
  };
  throws(
    () =>
      assertPairPostconditions({
        snapshot: wrongLayout,
        slug: 'sample',
        workspaceId: 'w1',
        controlRoot: '/repo',
        tabId: 't1',
        leftPaneId: 'p1',
        rightPaneId: 'p2',
        leftRuntime: 'claude',
        rightRuntime: 'pi',
        leftName: 'sample-a-name',
        rightName: 'sample-b-name'
      }),
    'refuses reversed slot layout'
  );
  throws(
    () =>
      samplePostconditions({
        ...snapshot,
        agents: [{ ...snapshot.agents[0], runtime: 'pi' }, snapshot.agents[1]]
      }),
    'refuses a wrong agent runtime'
  );
  throws(
    () =>
      samplePostconditions({
        ...snapshot,
        agents: [{ ...snapshot.agents[0], name: 'wrong-name' }, snapshot.agents[1]]
      }),
    'refuses a wrong agent name'
  );
  throws(
    () =>
      samplePostconditions({
        ...snapshot,
        agents: [{ ...snapshot.agents[0], status: 'working' }, snapshot.agents[1]]
      }),
    'refuses a non-ready agent status'
  );
}

export async function runSelfTest(): Promise<number> {
  runBoundaryTests();
  runPolicyTests();
  await concurrencyTest();
  await runOperationSelfTests();
  console.log('create-pairs: self-test ok');
  return 0;
}
