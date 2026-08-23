import type { CommandRequest, CommandResult, HostEffects } from '../nudge/pane-host';
import type { PairRequest, TargetLocator } from './model';
import { createPairs } from './operation';

interface FixtureState {
  events: string[];
  records: string[];
  names: Map<string, string>;
  created: Set<string>;
  failSlug?: string;
  duplicatePaneId?: string;
  ignoreRenamePaneId?: string;
}

function snapshot(state: FixtureState): object {
  const slugs = [...state.created];
  return {
    tabs: slugs.map((slug) => ({ tab_id: `tab-${slug}`, workspace_id: 'workspace', label: slug })),
    panes: slugs.flatMap((slug) =>
      ['left', 'right'].map((side) => ({
        pane_id: `${side}-${slug}`,
        tab_id: `tab-${slug}`,
        workspace_id: 'workspace',
        cwd: '/repo'
      }))
    ),
    agents: [
      ...[...state.names].map(([paneId, name]) => ({
        pane_id: paneId,
        tab_id: `tab-${paneId.slice(paneId.indexOf('-') + 1)}`,
        workspace_id: 'workspace',
        cwd: '/repo',
        agent: paneId.startsWith('left-') ? 'claude' : 'pi',
        agent_status: 'idle',
        name
      })),
      ...(state.duplicatePaneId === undefined
        ? []
        : [
            {
              pane_id: state.duplicatePaneId,
              tab_id: `tab-${state.duplicatePaneId.slice(state.duplicatePaneId.indexOf('-') + 1)}`,
              workspace_id: 'workspace',
              cwd: '/repo',
              agent: state.duplicatePaneId.startsWith('left-') ? 'claude' : 'pi',
              agent_status: 'idle',
              name: 'duplicate-agent'
            }
          ])
    ],
    layouts: slugs.map((slug) => ({
      tab_id: `tab-${slug}`,
      workspace_id: 'workspace',
      panes: [
        { pane_id: `left-${slug}`, rect: { x: 0, y: 0 } },
        { pane_id: `right-${slug}`, rect: { x: 50, y: 0 } }
      ]
    }))
  };
}

function herdrResult(result: object): CommandResult {
  return { exitStatus: 0, stdout: JSON.stringify({ result }), stderr: '' };
}

function executeHerdr(request: CommandRequest, state: FixtureState): CommandResult {
  const [noun, verb] = request.args;
  switch (`${noun}:${verb}`) {
    case 'api:snapshot':
      return herdrResult({ type: 'session_snapshot', snapshot: snapshot(state) });
    case 'tab:create': {
      const slug = request.args[request.args.indexOf('--label') + 1];
      if (slug === state.failSlug) throw new Error(`tab create failed for ${slug}`);
      state.created.add(slug);
      return herdrResult({ tab: { tab_id: `tab-${slug}` }, root_pane: { pane_id: `left-${slug}` } });
    }
    case 'pane:split': {
      const left = request.args[request.args.indexOf('--pane') + 1];
      return herdrResult({ pane: { pane_id: left.replace('left-', 'right-') } });
    }
    case 'pane:process-info':
      return herdrResult({ process_info: { shell_pid: 7, foreground_processes: [{ pid: 7 }] } });
    case 'agent:rename':
      if (request.args[2] !== state.ignoreRenamePaneId) state.names.set(request.args[2], request.args[3]);
      return herdrResult({});
    default:
      throw new Error(`Unexpected herdr command ${request.args.join(' ')}`);
  }
}

function fixtureEffects(state: FixtureState): HostEffects {
  return {
    execute: (request): Promise<CommandResult> => {
      state.events.push([request.command, ...request.args].join(' '));
      if (request.command === 'herdr') return Promise.resolve(executeHerdr(request, state));
      if (request.args[0] === '/repo/issues/.scripts/launch-agent.ts') {
        return Promise.resolve({
          exitStatus: 0,
          stdout: JSON.stringify({ pane_id: request.args[1], kind: request.args[2], path: 'typed' }),
          stderr: ''
        });
      }
      const artifact = request.args.at(-1);
      if (artifact === undefined) throw new Error('Expected artifact argument');
      state.records.push(artifact);
      return Promise.resolve({ exitStatus: 0, stdout: '{"outcome":"recorded"}', stderr: '' });
    },
    pathExists: () => Promise.resolve(true),
    listDirectory: () => Promise.resolve([]),
    homeDirectory: '/home',
    now: () => '2026-08-11T00:00:00.000Z',
    writeStdout: () => undefined,
    writeStderr: () => undefined
  };
}

function request(targets: readonly TargetLocator[]): PairRequest {
  return {
    controlRoot: '/repo',
    workspaceId: 'workspace',
    launcherPath: '/repo/issues/.scripts/launch-agent.ts',
    lifecyclePath: '/repo/issues/.scripts/lifecycle.ts',
    bunPath: 'bun',
    slots: {
      a: {
        runtime: 'claude',
        launch: { model: 'runtime-one-judge', effort: 'high', modelFlag: '--model', effortFlag: '--effort' }
      },
      b: {
        runtime: 'pi',
        launch: { model: 'runtime-two-judge', effort: 'high', modelFlag: '--model', effortFlag: '--thinking' }
      }
    },
    targets
  };
}

function target(slug: string): TargetLocator {
  return { kind: 'lifecycle', slug, args: ['issue', slug] };
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`create-pairs operation self-test failed: ${message}`);
}

export async function runOperationSelfTests(): Promise<void> {
  const state: FixtureState = { events: [], records: [], names: new Map(), created: new Set() };
  const [created] = await createPairs(fixtureEffects(state), request([target('alpha')]));
  assert(created.outcome === 'created', 'creates a verified pair');
  assert(state.records.length === 5, 'records one tab, two panes, and two agents');
  assert(
    state.events.findIndex((event) => event.includes('tab create')) <
      state.events.findIndex((event) => event.includes('pane split')),
    'keeps create before split'
  );
  assert(
    state.records.every((record) => !record.includes('session')),
    'never records session identity'
  );
  // Both runtimes, both values: the pane's model and its effort are staffed at launch from the
  // configured bindings, in each runtime's own launch-flag spelling. A pane that started on the
  // runtime's global default would carry every dispatch the routing tier does not switch.
  const launches = state.events.filter((event) => event.includes('launch-agent.ts'));
  assert(
    launches.length === 2 &&
      launches[0].endsWith('claude -- --model runtime-one-judge --effort high') &&
      launches[1].endsWith('pi -- --model runtime-two-judge --thinking high'),
    `launches both panes on the configured staffing: ${JSON.stringify(launches)}`
  );
  const seedState: FixtureState = { events: [], records: [], names: new Map(), created: new Set() };
  const [seedCreated] = await createPairs(
    fixtureEffects(seedState),
    request([
      {
        kind: 'seed-only',
        slug: 'portable-seed',
        seedPath: 'issues/open/portable-seed.md',
        args: ['issue', 'portable-seed']
      }
    ])
  );
  assert(
    seedCreated.outcome === 'created' && seedState.records.length === 5,
    'preserves topology for seed-only construction'
  );

  const partial: FixtureState = {
    events: [],
    records: [],
    names: new Map(),
    created: new Set(),
    failSlug: 'broken'
  };
  const outcomes = await createPairs(fixtureEffects(partial), request([target('broken'), target('healthy')]));
  assert(outcomes[0].outcome === 'failed' && outcomes[1].outcome === 'created', 'settles every transaction');
  assert(partial.records.length === 5, 'retains successful records when a sibling transaction fails');

  const duplicate: FixtureState = {
    events: [],
    records: [],
    names: new Map(),
    created: new Set(),
    duplicatePaneId: 'left-duplicate'
  };
  const [duplicateOutcome] = await createPairs(fixtureEffects(duplicate), request([target('duplicate')]));
  assert(duplicateOutcome.outcome === 'failed', 'rejects duplicate agents during rename read-back');
  assert(
    duplicate.records.every((record) => !record.includes('"kind":"agent"')),
    'writes no agent record when rename read-back finds duplicate agents'
  );

  const unreadableRename: FixtureState = {
    events: [],
    records: [],
    names: new Map(),
    created: new Set(),
    ignoreRenamePaneId: 'left-unreadable'
  };
  const [unreadableOutcome] = await createPairs(fixtureEffects(unreadableRename), request([target('unreadable')]));
  assert(unreadableOutcome.outcome === 'failed', 'rejects rename read-back exhaustion');
  assert(
    unreadableRename.records.every((record) => !record.includes('"kind":"agent"')),
    'writes no agent record when rename read-back exhausts'
  );
}
