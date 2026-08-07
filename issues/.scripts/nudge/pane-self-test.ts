import * as path from 'node:path';
import { command } from './pane-host';
import { automaticRefusalCases } from './pane-refusal-cases';
import { renderHelp } from './pane-runner';
import {
  OPERATOR_USAGE,
  RECOVERY_PHRASE,
  WATCHER_TAB_LABEL,
  WATCHER_WINDOW_LINES,
  indexPiTranscripts,
  transcriptState
} from './pane-selector';
import {
  agentPromptCount,
  assert,
  assertIncludes,
  assertNoPaneRun,
  cleanupFixture,
  commandKinds,
  createFixtureContext,
  createTranscript,
  fixtureError,
  runCli,
  sendCount,
  snapshotFixture,
  standardSnapshot
} from './pane-self-test-fixtures';

async function runTranscriptSelfTests(): Promise<void> {
  const context = createFixtureContext({ snapshotRaw: standardSnapshot() });
  try {
    let index = await indexPiTranscripts(context.effects, ['missing']);
    assert(index.kind === 'indexed', 'expected transcript root fixture');
    assert(transcriptState(index, 'missing').kind === 'absent', 'expected absent transcript classification');
    createTranscript(context.home, 'ignored.jsonl');
    createTranscript(context.home, path.join('nested', 'prefix_missing.jsonl'));
    index = await indexPiTranscripts(context.effects, ['missing']);
    const present = transcriptState(index, 'missing');
    assert(
      present.kind === 'present' && present.path.endsWith('prefix_missing.jsonl'),
      'expected nested transcript match'
    );
    createTranscript(context.home, path.join('other', 'second_missing.jsonl'));
    const duplicate = transcriptState(await indexPiTranscripts(context.effects, ['missing']), 'missing');
    assert(duplicate.kind === 'duplicate' && duplicate.paths.length === 2, 'expected duplicate transcript detection');
    createTranscript(context.home, path.join('nested', 'prefix_session_with_underscores.jsonl'));
    const underscored = transcriptState(
      await indexPiTranscripts(context.effects, ['session_with_underscores']),
      'session_with_underscores'
    );
    assert(
      underscored.kind === 'present',
      'expected exact transcript suffix matching for session IDs containing underscores'
    );
  } finally {
    cleanupFixture(context);
  }
  const missingRoot = createFixtureContext({ snapshotRaw: standardSnapshot(), withTranscriptRoot: false });
  try {
    const rootState = transcriptState(await indexPiTranscripts(missingRoot.effects, ['missing']), 'missing');
    assert(rootState.kind === 'root-missing', 'expected missing transcript root classification');
  } finally {
    cleanupFixture(missingRoot);
  }
}

async function runAutomaticSuccessSelfTest(): Promise<void> {
  const context = createFixtureContext({
    snapshotRaw: standardSnapshot(),
    watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n'
  });
  try {
    const exitCode = await runCli([], context.root, context.effects);
    assert(exitCode === 0, 'expected automatic success exit code');
    assert(context.stdout.join('\n') === 'pi-pane', 'expected success to echo the pane id only');
    assert(
      commandKinds(context.calls).join('|') === 'api snapshot|pane read|api snapshot|pane read|agent prompt',
      'unexpected automatic command sequence'
    );
    assert(agentPromptCount(context.calls) === 1, 'expected agent prompt exactly once');
    const readCall = context.calls[1];
    assert(
      JSON.stringify(readCall.args) ===
        JSON.stringify([
          'pane',
          'read',
          'watcher-pane',
          '--lines',
          '200',
          '--source',
          'recent-unwrapped',
          '--format',
          'text'
        ]),
      'expected exact watcher read args'
    );
    assert(
      JSON.stringify(context.calls[4].args) ===
        JSON.stringify([
          'agent',
          'prompt',
          'pi-pane',
          RECOVERY_PHRASE,
          '--wait',
          '--until',
          'working',
          '--timeout',
          '10000'
        ]),
      'expected exact nudge agent prompt args'
    );
    assert(context.calls[4].timeoutMs === 15_000, 'expected nudge host deadline to exceed the working wait');
    assertNoPaneRun(context.calls);
  } finally {
    cleanupFixture(context);
  }
}

async function runAutomaticRefusalSelfTests(): Promise<void> {
  const cases = automaticRefusalCases();
  try {
    for (const entry of cases) {
      const exitCode = await runCli([], entry.context.root, entry.context.effects);
      if (entry.name === 'ansi line') {
        assert(exitCode === 0, 'expected ANSI watcher line to succeed');
        continue;
      }
      assert(exitCode === 1, `expected refusal exit code for ${entry.name}`);
      const stderr = entry.context.stderr.join('\n');
      entry.expected.forEach((snippet) => assertIncludes(stderr, snippet, `expected refusal output for ${entry.name}`));
      assertIncludes(stderr, RECOVERY_PHRASE, `expected refusal phrase guidance for ${entry.name}`);
      assertIncludes(
        stderr,
        `${WATCHER_WINDOW_LINES} unwrapped lines`,
        `expected refusal watcher window for ${entry.name}`
      );
      assertIncludes(stderr, 'temporary bridge', `expected refusal bridge status for ${entry.name}`);
      assertIncludes(
        stderr,
        'executable transport never uses pane run',
        `expected refusal transport boundary for ${entry.name}`
      );
      assertIncludes(stderr, 'nudge <pane-id>', `expected refusal explicit form for ${entry.name}`);
      assert(sendCount(entry.context.calls, 'send-text') === 0, `expected zero send-text calls for ${entry.name}`);
      assert(sendCount(entry.context.calls, 'send-keys') === 0, `expected zero send-keys calls for ${entry.name}`);
      assertNoPaneRun(entry.context.calls);
    }
  } finally {
    cases.forEach((entry) => cleanupFixture(entry.context));
  }
}

async function runAutomaticCandidateSelfTests(): Promise<void> {
  const multiple = createFixtureContext({
    snapshotRaw: standardSnapshot('idle', {
      paneId: 'pi-pane-2',
      tabId: 'pair-tab-2',
      sessionId: 'pi-session-2',
      agent: 'pi',
      status: 'idle'
    }),
    watcherText: [
      'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript',
      'pair-orchestrator: Pair benched: alpha-2 - transcript-model: missing pi transcript'
    ].join('\n')
  });
  try {
    const exitCode = await runCli([], multiple.root, multiple.effects);
    assert(exitCode === 1, 'expected multiple automatic candidates to refuse');
    const stderr = multiple.stderr.join('\n');
    assertIncludes(stderr, 'multiple panes satisfied the automatic gate', 'expected multiple-candidate summary');
    assertIncludes(stderr, 'paneId=pi-pane-2', 'expected second pane listed');
    assert(
      sendCount(multiple.calls, 'send-text') === 0 && sendCount(multiple.calls, 'send-keys') === 0,
      'expected zero sends on multi-candidate refusal'
    );
  } finally {
    cleanupFixture(multiple);
  }
  const presentTranscript = createFixtureContext({
    snapshotRaw: standardSnapshot(),
    watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n'
  });
  try {
    createTranscript(presentTranscript.home, 'alpha_pi-session.jsonl');
    const exitCode = await runCli([], presentTranscript.root, presentTranscript.effects);
    assert(exitCode === 1, 'expected transcript-present refusal');
    assertIncludes(
      presentTranscript.stderr.join('\n'),
      'transcript already exists',
      'expected transcript-present reason'
    );
  } finally {
    cleanupFixture(presentTranscript);
  }
  const duplicateTranscript = createFixtureContext({
    snapshotRaw: standardSnapshot(),
    watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n'
  });
  try {
    createTranscript(duplicateTranscript.home, 'alpha_pi-session.jsonl');
    createTranscript(duplicateTranscript.home, path.join('nested', 'beta_pi-session.jsonl'));
    const exitCode = await runCli([], duplicateTranscript.root, duplicateTranscript.effects);
    assert(exitCode === 1, 'expected duplicate-transcript refusal');
    assertIncludes(
      duplicateTranscript.stderr.join('\n'),
      'expected at most one pi transcript',
      'expected duplicate-transcript reason'
    );
    assert(
      sendCount(duplicateTranscript.calls, 'send-text') === 0,
      'expected zero transport for duplicate transcript evidence'
    );
  } finally {
    cleanupFixture(duplicateTranscript);
  }
}

async function runExplicitSelfTests(): Promise<void> {
  const success = createFixtureContext({ snapshotRaw: standardSnapshot() });
  try {
    const exitCode = await runCli(['pi-pane'], success.root, success.effects);
    assert(exitCode === 0, 'expected explicit success exit code');
    assert(
      commandKinds(success.calls).join('|') === 'api snapshot|api snapshot|pane read|agent prompt',
      'expected explicit mode to skip watcher and transcript reads'
    );
    assert(success.fsReads === 0, 'expected explicit mode to skip transcript filesystem reads');
  } finally {
    cleanupFixture(success);
  }
  const fixtures: Array<{ paneId: string; snapshotRaw: string; snippet: string }> = [
    {
      paneId: 'missing-pane',
      snapshotRaw: standardSnapshot(),
      snippet: 'requested pane missing-pane is not present in the snapshot'
    },
    {
      paneId: 'claude-pane',
      snapshotRaw: snapshotFixture(
        [{ paneId: 'claude-pane', tabId: 'pair-tab', sessionId: 'claude-session', agent: 'claude', status: 'idle' }],
        [
          { tabId: 'pair-tab', label: 'alpha' },
          { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL }
        ],
        [{ tabId: 'watcher-tab', panes: [{ paneId: 'watcher-pane' }] }]
      ),
      snippet: 'agent runtime is claude, need pi'
    },
    { paneId: 'pi-pane', snapshotRaw: standardSnapshot('working'), snippet: 'status is working, need idle' },
    { paneId: 'pi-pane', snapshotRaw: standardSnapshot('blocked'), snippet: 'status is blocked, need idle' },
    { paneId: 'pi-pane', snapshotRaw: standardSnapshot('done'), snippet: 'status is done, need idle' },
    { paneId: 'pi-pane', snapshotRaw: standardSnapshot('unknown'), snippet: 'status is unknown, need idle' }
  ];
  const contexts = fixtures.map((fixture) => createFixtureContext({ snapshotRaw: fixture.snapshotRaw }));
  try {
    for (let index = 0; index < fixtures.length; index += 1) {
      const fixture = fixtures[index];
      const context = contexts[index];
      const exitCode = await runCli([fixture.paneId], context.root, context.effects);
      assert(exitCode === 1, `expected explicit refusal for ${fixture.snippet}`);
      assertIncludes(context.stderr.join('\n'), fixture.snippet, 'expected explicit refusal reason');
      assert(
        sendCount(context.calls, 'send-text') === 0 && sendCount(context.calls, 'send-keys') === 0,
        'expected zero sends on explicit refusal'
      );
    }
  } finally {
    contexts.forEach(cleanupFixture);
  }
}

async function runTransportSelfTests(): Promise<void> {
  const promptArgs = [
    'agent',
    'prompt',
    'pi-pane',
    RECOVERY_PHRASE,
    '--wait',
    '--until',
    'working',
    '--timeout',
    '10000'
  ] as const;
  const promptFailure = createFixtureContext({
    snapshotRaw: standardSnapshot(),
    watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n',
    failures: {
      'agent prompt': fixtureError(command(promptArgs, 'D:\\repo'), 'Command failed', {
        stdout: '{"code":"agent_prompt_stalled"}',
        stderr: 'prompt stalled',
        exitStatus: 7
      })
    }
  });
  try {
    const exitCode = await runCli([], promptFailure.root, promptFailure.effects);
    assert(exitCode === 1, 'expected agent prompt failure exit code');
    assert(agentPromptCount(promptFailure.calls) === 1, 'expected one agent prompt attempt');
    const stderr = promptFailure.stderr.join('\n');
    assertIncludes(stderr, '"kind":"failed-delivery"', 'expected shared failed-delivery kind');
    assertIncludes(stderr, '"paneId":"pi-pane"', 'expected failed pane evidence');
    assertIncludes(stderr, '"action":"nudge"', 'expected failed action evidence');
    assertIncludes(stderr, '"staged":{"kind":"empty-input"}', 'expected staged evidence');
    assertIncludes(stderr, '"operation":"herdr"', 'expected operation evidence');
    assertIncludes(stderr, '"args":["agent","prompt","pi-pane"', 'expected argv evidence');
    assertIncludes(stderr, '"cwd":"D:\\\\repo"', 'expected cwd evidence');
    assertIncludes(stderr, '"status":7', 'expected status evidence');
    assertIncludes(stderr, 'agent_prompt_stalled', 'expected stdout evidence');
    assertIncludes(stderr, 'prompt stalled', 'expected stderr evidence');
  } finally {
    cleanupFixture(promptFailure);
  }
  const timeoutFailure = createFixtureContext({
    snapshotRaw: standardSnapshot(),
    watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n',
    failures: {
      'agent prompt': fixtureError(command(promptArgs, 'D:\\repo'), 'Command timed out', {
        stdout: 'timeout stdout',
        stderr: 'timeout stderr',
        exitStatus: 124
      })
    }
  });
  try {
    const exitCode = await runCli([], timeoutFailure.root, timeoutFailure.effects);
    assert(exitCode === 1, 'expected timed-out agent prompt exit code');
    assert(agentPromptCount(timeoutFailure.calls) === 1, 'expected one timed-out prompt attempt');
    assert(
      commandKinds(timeoutFailure.calls).join('|') ===
        'api snapshot|pane read|api snapshot|pane read|agent prompt|api snapshot|pane read',
      'expected timed-out prompt to perform one immediate post-failure read'
    );
    const stderr = timeoutFailure.stderr.join('\n');
    assertIncludes(stderr, 'timeout stdout', 'expected timeout stdout evidence');
    assertIncludes(stderr, 'timeout stderr', 'expected timeout stderr evidence');
  } finally {
    cleanupFixture(timeoutFailure);
  }
}

async function runPromptResultFailureSelfTests(): Promise<void> {
  const cases = [
    { name: 'malformed', raw: '{}', evidence: '{}' },
    {
      name: 'idle',
      raw: JSON.stringify({ result: { agent: { agent_status: 'idle' } } }),
      evidence: '\\"agent_status\\":\\"idle\\"'
    },
    {
      name: 'done',
      raw: JSON.stringify({ result: { agent: { agent_status: 'done' } } }),
      evidence: '\\"agent_status\\":\\"done\\"'
    },
    {
      name: 'blocked',
      raw: JSON.stringify({ result: { agent: { agent_status: 'blocked' } } }),
      evidence: '\\"agent_status\\":\\"blocked\\"'
    },
    {
      name: 'unknown',
      raw: JSON.stringify({ result: { agent: { agent_status: 'unknown' } } }),
      evidence: '\\"agent_status\\":\\"unknown\\"'
    }
  ];
  for (const fixture of cases) {
    const context = createFixtureContext({
      snapshotRaw: standardSnapshot(),
      watcherText: 'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript\n',
      promptRaw: fixture.raw
    });
    try {
      const exitCode = await runCli([], context.root, context.effects);
      assert(exitCode === 1, `expected ${fixture.name} prompt result to fail nudge`);
      assert(agentPromptCount(context.calls) === 1, `expected one ${fixture.name} prompt attempt`);
      assert(
        commandKinds(context.calls).join('|') ===
          'api snapshot|pane read|api snapshot|pane read|agent prompt|api snapshot|pane read',
        `expected one immediate post-failure read for ${fixture.name}`
      );
      const stderr = context.stderr.join('\n');
      assertIncludes(stderr, '"kind":"failed-delivery"', `expected ${fixture.name} failed-delivery boundary`);
      assertIncludes(stderr, fixture.evidence, `expected ${fixture.name} output evidence`);
      assertIncludes(stderr, '"staged":{"kind":"empty-input"}', `expected ${fixture.name} staged evidence`);
    } finally {
      cleanupFixture(context);
    }
  }
}

async function runPromptSurfaceSelfTests(): Promise<void> {
  const cases = [
    { name: 'occupied', composerText: '──────────\n❯ foreign text\n──────────', expected: 'occupied-input' },
    { name: 'non-input', composerText: 'shell output without a composer', expected: 'non-input' }
  ];
  for (const entry of cases) {
    const context = createFixtureContext({ snapshotRaw: standardSnapshot(), composerText: entry.composerText });
    try {
      const exitCode = await runCli(['pi-pane'], context.root, context.effects);
      assert(exitCode === 1, `expected ${entry.name} surface refusal`);
      assert(agentPromptCount(context.calls) === 0, `expected zero prompts for ${entry.name} surface`);
      assertIncludes(context.stderr.join('\n'), entry.expected, `expected ${entry.name} surface evidence`);
    } finally {
      cleanupFixture(context);
    }
  }
}

async function runWorkspaceConfinementSelfTests(): Promise<void> {
  const twoWorkspaceSnapshot = snapshotFixture(
    [
      { paneId: 'pi-pane', tabId: 'pair-tab', sessionId: 'pi-session', agent: 'pi', status: 'idle' },
      {
        paneId: 'foreign-pi',
        tabId: 'foreign-tab',
        sessionId: 'foreign-session',
        agent: 'pi',
        status: 'idle',
        workspaceId: 'workspace-2'
      }
    ],
    [
      { tabId: 'pair-tab', label: 'alpha' },
      { tabId: 'foreign-tab', label: 'alpha-2', workspaceId: 'workspace-2' },
      { tabId: 'watcher-tab', label: WATCHER_TAB_LABEL },
      { tabId: 'foreign-watcher-tab', label: WATCHER_TAB_LABEL, workspaceId: 'workspace-2' }
    ],
    [
      { tabId: 'watcher-tab', panes: [{ paneId: 'watcher-pane' }] },
      { tabId: 'foreign-watcher-tab', panes: [{ paneId: 'foreign-watcher-pane' }], workspaceId: 'workspace-2' }
    ]
  );
  const automatic = createFixtureContext({
    snapshotRaw: twoWorkspaceSnapshot,
    watcherText: [
      'pair-orchestrator: Pair benched: alpha - transcript-model: missing pi transcript',
      'pair-orchestrator: Pair benched: alpha-2 - transcript-model: missing pi transcript'
    ].join('\n')
  });
  try {
    const exitCode = await runCli([], automatic.root, automatic.effects);
    assert(exitCode === 0, 'expected automatic selection to ignore foreign-workspace watcher tabs and pi panes');
    assert(automatic.stdout.join('\n') === 'pi-pane', 'expected the own-workspace pi pane to be selected');
  } finally {
    cleanupFixture(automatic);
  }
  const explicitForeign = createFixtureContext({ snapshotRaw: twoWorkspaceSnapshot });
  try {
    const exitCode = await runCli(['foreign-pi'], explicitForeign.root, explicitForeign.effects);
    assert(exitCode === 1, 'expected explicit selection of a foreign-workspace pane to refuse');
    assertIncludes(
      explicitForeign.stderr.join('\n'),
      'requested pane foreign-pi is not present in the snapshot',
      'expected the foreign-workspace pane to be invisible to explicit selection'
    );
  } finally {
    cleanupFixture(explicitForeign);
  }
  const missingEnv = createFixtureContext({ snapshotRaw: standardSnapshot() });
  try {
    let refused = '';
    try {
      await runCli([], missingEnv.root, missingEnv.effects, {});
    } catch (error) {
      refused = error instanceof Error ? error.message : String(error);
    }
    assert(
      refused === 'nudge requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane',
      'expected the CLI boundary to require HERDR_WORKSPACE_ID'
    );
    assert(missingEnv.calls.length === 0, 'expected no Herdr command before the workspace boundary parse');
  } finally {
    cleanupFixture(missingEnv);
  }
}

async function runBoundaryAndHelpSelfTests(): Promise<void> {
  const badSnapshot = createFixtureContext({ snapshotRaw: '{bad json' });
  try {
    const exitCode = await runCli([], badSnapshot.root, badSnapshot.effects);
    assert(exitCode === 1, 'expected malformed snapshot exit code');
    assertIncludes(
      badSnapshot.stderr.join('\n'),
      'JSON boundary error at herdr api snapshot',
      'expected imported snapshot parser boundary failure'
    );
  } finally {
    cleanupFixture(badSnapshot);
  }
  const help = renderHelp();
  assertIncludes(help, OPERATOR_USAGE, 'expected operator-facing usage');
  assertIncludes(help, 'Automatic nudge requires exactly one idle pi pane', 'expected help automatic gate summary');
  assertIncludes(help, RECOVERY_PHRASE, 'expected help to name the recovery phrase');
  assertIncludes(help, '200 unwrapped lines', 'expected help to name the watcher window');
  assertIncludes(help, 'nudge <pane-id>', 'expected help to name explicit mode');
  assertIncludes(help, 'temporary bridge', 'expected help to name bridge lifetime');
  assertIncludes(help, 'pane run', 'expected help to mention forbidden pane run transport');
  const helpEffects = createFixtureContext({ snapshotRaw: standardSnapshot() });
  try {
    assert((await runCli(['--help'], helpEffects.root, helpEffects.effects)) === 0, 'expected help exit code');
    assert(helpEffects.stdout.join('\n') === help, 'expected help output');
    assert((await runCli(['-h'], helpEffects.root, helpEffects.effects)) === 0, 'expected short help exit code');
    assert(
      (await runCli(['--unknown'], helpEffects.root, helpEffects.effects)) === 2,
      'expected unknown flag usage error exit code'
    );
    assert(
      (await runCli(['too', 'many'], helpEffects.root, helpEffects.effects)) === 2,
      'expected usage error exit code'
    );
  } finally {
    cleanupFixture(helpEffects);
  }
}

export async function runSelfTest(): Promise<void> {
  await runTranscriptSelfTests();
  await runAutomaticSuccessSelfTest();
  await runAutomaticRefusalSelfTests();
  await runAutomaticCandidateSelfTests();
  await runExplicitSelfTests();
  await runTransportSelfTests();
  await runPromptResultFailureSelfTests();
  await runPromptSurfaceSelfTests();
  await runWorkspaceConfinementSelfTests();
  await runBoundaryAndHelpSelfTests();
  console.log('nudge-pane: self-test ok');
}
