#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  advanceSessionRotation,
  type GitObservationRequest,
  type HandoffBridgeState,
  type ObservationResult,
  type PathObservationResult,
  type RotationEffects
} from '../../../../issue-master-session-rotation';
import { assert, observePathAtRevision, runCommand } from '../../watchdog-contract';
import { defaultDependencies } from '../../watchdog-infrastructure';

export interface GitMatrixScenario {
  // The genuine successor chain ends 'resume-requested': the clear and resume deliver, and
  // the rotation holds until a later poll observes the replacement running.
  expected: 'failed' | 'handoff-requested' | 'resume-requested';
  mutate(repository: string, expectedPath: string, predecessorPath: string): void;
  name: string;
}

export function commitFixture(repository: string, message: string): void {
  runCommand({ args: ['add', '-A'], command: 'git', cwd: repository, timeoutMs: 10_000 });
  runCommand({ args: ['commit', '-m', message], command: 'git', cwd: repository, timeoutMs: 10_000 });
}

function addFile(repository: string, relativePath: string, message: string): void {
  fs.writeFileSync(path.join(repository, relativePath), `${message}\n`, 'utf8');
  commitFixture(repository, message);
}

function basicScenarios(): readonly GitMatrixScenario[] {
  return [
    {
      expected: 'resume-requested',
      mutate: (repository, expectedPath) => addFile(repository, expectedPath, 'genuine'),
      name: 'genuine successor'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository) => addFile(repository, 'unrelated.md', 'unrelated'),
      name: 'unrelated commit'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository, expectedPath) =>
        fs.writeFileSync(path.join(repository, expectedPath), 'uncommitted\n', 'utf8'),
      name: 'uncommitted successor'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository) => addFile(repository, 'nested-successor.md', 'wrong-path'),
      name: 'wrong path'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository) => addFile(repository, 'HANDOFF-2026-07-31-session2.md', 'wrong-date'),
      name: 'wrong date'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository) => addFile(repository, 'HANDOFF-2026-08-01-session3.md', 'wrong-number'),
      name: 'wrong number'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository, _expectedPath, predecessorPath) => {
        fs.rmSync(path.join(repository, predecessorPath));
        commitFixture(repository, 'delete-predecessor');
      },
      name: 'predecessor deletion only'
    },
    { expected: 'handoff-requested', mutate: () => {}, name: 'missing commit' }
  ];
}

function failureScenarios(): readonly GitMatrixScenario[] {
  return [
    {
      expected: 'failed',
      mutate: (repository, expectedPath) => {
        addFile(repository, expectedPath, 'add-successor');
        fs.rmSync(path.join(repository, expectedPath));
        commitFixture(repository, 'delete-successor');
      },
      name: 'add then delete'
    },
    {
      expected: 'failed',
      mutate: (repository, expectedPath) => {
        addFile(repository, expectedPath, 'first-add');
        fs.rmSync(path.join(repository, expectedPath));
        commitFixture(repository, 'delete-between-adds');
        addFile(repository, expectedPath, 'second-add');
      },
      name: 'multiple adds'
    },
    {
      expected: 'handoff-requested',
      mutate: (repository) => addFile(repository, 'HANDOFF-2026-08-02-session2.md', 'midnight'),
      name: 'midnight rollover'
    },
    {
      expected: 'failed',
      mutate: (repository) => {
        runCommand({ args: ['checkout', '--orphan', 'divergent'], command: 'git', cwd: repository, timeoutMs: 10_000 });
        runCommand({ args: ['rm', '-rf', '.'], command: 'git', cwd: repository, timeoutMs: 10_000 });
        addFile(repository, 'divergent.md', 'divergent');
      },
      name: 'non-descendant HEAD'
    }
  ];
}

function initializeRepository(prefix: string): string {
  const repository = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  runCommand({ args: ['init'], command: 'git', cwd: repository, timeoutMs: 10_000 });
  runCommand({
    args: ['config', 'user.email', 'watchdog@example.com'],
    command: 'git',
    cwd: repository,
    timeoutMs: 10_000
  });
  runCommand({
    args: ['config', 'user.name', 'Issue Master Watchdog'],
    command: 'git',
    cwd: repository,
    timeoutMs: 10_000
  });
  return repository;
}

function rotationState(baselineHead: string): HandoffBridgeState {
  return {
    rotation: {
      baselineHead,
      deadlineAt: '2026-08-01T00:20:00.000Z',
      expectedPath: 'HANDOFF-2026-08-01-session2.md',
      heldEvaluations: 0,
      kind: 'handoff-requested',
      predecessorPath: 'HANDOFF-2026-08-01-session1.md',
      requestedAt: '2026-08-01T00:00:00.000Z',
      sourcePaneId: 'pane',
      sourceSessionId: 'source'
    }
  };
}

function rotationEffects(request: {
  commands: string[];
  head?: RotationEffects['head'];
  promptError: string;
  prompts?: string[];
  repository: string;
  writes?: HandoffBridgeState[];
}): RotationEffects {
  const dependencies = defaultDependencies();
  const scope = { controlRoot: request.repository, workspaceId: 'ws' };
  const prompts = request.prompts;
  return {
    addLog: (observation: GitObservationRequest): ObservationResult => dependencies.addLog(scope, observation),
    consumeOperatorClear: (): void => {},
    deliverCommand: (_session, command) => {
      request.commands.push(command);
      return Promise.resolve({ kind: 'cleared', replacementSessionId: 'replacement' });
    },
    deliverPrompt:
      prompts === undefined
        ? () => Promise.reject(new Error(request.promptError))
        : (_session, prompt) => {
            prompts.push(prompt);
            return Promise.resolve({ kind: 'delivered' });
          },
    head: request.head ?? (() => dependencies.head(scope)),
    listRootFiles: (): readonly string[] => fs.readdirSync(request.repository),
    localDate: (): string => '2026-08-01',
    mergeBase: (observation: GitObservationRequest): ObservationResult => dependencies.mergeBase(scope, observation),
    now: (): string => '2026-08-01T00:01:00.000Z',
    pathExists: (relativePath: string): boolean => dependencies.pathExists(scope, relativePath),
    pathExistsAtHead: (observation: GitObservationRequest): PathObservationResult =>
      dependencies.pathExistsAtHead(scope, observation),
    readOperatorClear: () => null,
    readSurface: () => ({ kind: 'empty-input' }),
    warn: () => {},
    writeBridge: (bridge: HandoffBridgeState): void => {
      request.writes?.push(bridge);
    }
  };
}

async function runScenario(scenario: GitMatrixScenario): Promise<void> {
  const repository = initializeRepository('issue-master-git-matrix-');
  try {
    const predecessorPath = 'HANDOFF-2026-08-01-session1.md';
    const expectedPath = 'HANDOFF-2026-08-01-session2.md';
    addFile(repository, predecessorPath, 'baseline');
    const baselineHead = runCommand({
      args: ['rev-parse', 'HEAD'],
      command: 'git',
      cwd: repository,
      timeoutMs: 10_000
    }).trim();
    scenario.mutate(repository, expectedPath, predecessorPath);
    const commands: string[] = [];
    const prompts: string[] | undefined = scenario.expected === 'resume-requested' ? [] : undefined;
    const result = await advanceSessionRotation(
      {
        bridge: rotationState(baselineHead),
        clearCommand: '/fixture-clear',
        session: {
          paneId: 'pane',
          revision: 1,
          sessionId: 'source',
          stateChangeSeq: 1,
          status: 'idle',
          workspaceId: 'workspace-a'
        },
        threshold: 150_000
      },
      rotationEffects({ commands, promptError: `unexpected prompt delivery for ${scenario.name}`, prompts, repository })
    );
    assert(
      result.bridge.rotation.kind === scenario.expected,
      `expected ${scenario.name} git matrix result ${scenario.expected}`
    );
    assert(
      commands.length === (scenario.expected === 'resume-requested' ? 1 : 0),
      `expected only genuine successor to authorize clear for ${scenario.name}`
    );
    if (scenario.expected === 'resume-requested')
      assert(
        prompts !== undefined && prompts.length === 1 && prompts[0].includes(expectedPath),
        `expected ${scenario.name} to chain one resume prompt naming the committed successor`
      );
  } finally {
    fs.rmSync(repository, { force: true, recursive: true });
  }
}

export async function runGitMatrixSelfTest(): Promise<void> {
  for (const scenario of [...basicScenarios(), ...failureScenarios()]) await runScenario(scenario);
}

function assertPathFailure(repository: string, expectedPath: string): void {
  const failure = observePathAtRevision(
    {
      args: ['ls-tree', '--name-only', 'missing-revision', '--', expectedPath],
      command: 'git',
      cwd: repository,
      timeoutMs: 10_000
    },
    expectedPath,
    () => {}
  );
  assert(failure.kind === 'failed', 'expected path-at-revision command failure to become typed failed observation');
}

export async function runMovingHeadSelfTest(): Promise<void> {
  const repository = initializeRepository('issue-master-moving-head-');
  try {
    const predecessorPath = 'HANDOFF-2026-08-01-session1.md';
    const expectedPath = 'HANDOFF-2026-08-01-session2.md';
    addFile(repository, predecessorPath, 'baseline');
    const baselineHead = runCommand({
      args: ['rev-parse', 'HEAD'],
      command: 'git',
      cwd: repository,
      timeoutMs: 10_000
    }).trim();
    const dependencies = defaultDependencies();
    const commands: string[] = [];
    const head = (): ObservationResult => {
      const observed = dependencies.head({ controlRoot: repository, workspaceId: 'ws' });
      addFile(repository, expectedPath, 'successor after observation');
      return observed;
    };
    const result = await advanceSessionRotation(
      {
        bridge: rotationState(baselineHead),
        clearCommand: '/fixture-clear',
        session: {
          paneId: 'pane',
          revision: 1,
          sessionId: 'source',
          stateChangeSeq: 1,
          status: 'idle',
          workspaceId: 'workspace-a'
        },
        threshold: 150_000
      },
      rotationEffects({ commands, head, promptError: 'unexpected prompt delivery for moving HEAD fixture', repository })
    );
    const movedHead = runCommand({
      args: ['rev-parse', 'HEAD'],
      command: 'git',
      cwd: repository,
      timeoutMs: 10_000
    }).trim();
    assert(
      movedHead !== baselineHead && result.bridge.rotation.kind === 'handoff-requested' && commands.length === 0,
      'expected later successor commit not to authorize clear for captured HEAD'
    );
    assertPathFailure(repository, expectedPath);
  } finally {
    fs.rmSync(repository, { force: true, recursive: true });
  }
}
