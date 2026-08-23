#!/usr/bin/env bun

import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  ReapObservationError,
  throwPostCloseObservationError,
  throwReapObservationError,
  unrecordedHerdr,
  type HerdrIdentitySnapshot
} from '../reap';
import type { ArtifactRecord } from '../lifecycle';
import { agentLocationIdentity } from '../lifecycle';
import {
  HerdrReadError,
  ReapBoundaryError,
  parseShellReport,
  readHerdrSnapshot,
  runShellAdapter,
  type CommandResult
} from './reap-effects';
import type { ReapCandidate, ShellReport } from './reap-model';
import { buildReapReport, renderReapReport, renderRecoveryCommand } from './reap-report';
import { runCombinedFailureSelfTest } from './reap-repair-self-test';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertIncludesAll(actual: string, expected: string[], message: string): void {
  assert(
    expected.every((fragment) => actual.includes(fragment)),
    message
  );
}

function shellReport(): ShellReport {
  return {
    repoRoot: 'repo',
    worktreeRoot: 'repo/issues/worktrees',
    liveWorktrees: [],
    candidates: [{ pid: 42, name: 'bun', cwd: 'repo/issues/worktrees/stale', worktree: 'stale' }],
    killed: [],
    killErrors: []
  };
}

function runShellBoundarySelfTests(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-shell-boundary-'));
  const script = path.join(root, 'reap-shells.ps1');
  fs.writeFileSync(script, '# fixture\n');
  try {
    const nonJson = (command: string, args: string[]): CommandResult => {
      assert(
        ['-ProtectedWorktreesJson', '["observed/path"]', '-Kill'].every((argument) => args.includes(argument)),
        'expected execute-mode shell protection arguments'
      );
      return {
        command,
        args,
        status: 0,
        signal: null,
        stdout: 'Windows PowerShell banner',
        stderr: 'partial response'
      };
    };
    try {
      runShellAdapter(root, script, { execute: true, protectedWorktrees: ['observed/path'] }, nonJson);
      throw new Error('expected non-JSON shell report failure');
    } catch (error) {
      if (!(error instanceof ReapBoundaryError)) throw error;
      assertIncludesAll(
        error.message,
        ['"operation":"powershell"', '"status":0', 'Windows PowerShell banner', 'partial response'],
        'expected complete zero-exit non-JSON shell boundary context'
      );
    }

    try {
      runShellAdapter(root, path.join(root, 'missing.ps1'), { execute: false, protectedWorktrees: [] }, () =>
        nonJson('powershell', [])
      );
      throw new Error('expected missing shell script failure');
    } catch (error) {
      if (!(error instanceof ReapBoundaryError)) throw error;
      assert(
        error.failure.operation === 'read-shell-adapter' && error.failure.args[0] === path.resolve(root, 'missing.ps1'),
        'expected the resolved missing script path in boundary context'
      );
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runMalformedHerdrBoundarySelfTest(): void {
  const warnings: string[] = [];
  let attempts = 0;
  try {
    readHerdrSnapshot(
      'fixture-root',
      (warning) => warnings.push(warning),
      () => {
        attempts++;
        return {
          command: 'herdr',
          args: ['api', 'snapshot'],
          status: 0,
          signal: null,
          stdout: '{"result":{"type":"partial"}}',
          stderr: 'partial response'
        };
      }
    );
    throw new Error('expected malformed Herdr snapshot to fail');
  } catch (error) {
    assert(
      error instanceof Error &&
        error.message.includes('"status":0') &&
        error.message.includes('"stdout":"{\\"result\\":{\\"type\\":\\"partial\\"}}"') &&
        error.message.includes('"stderr":"partial response"'),
      'expected complete zero-exit malformed Herdr context'
    );
  }
  assert(attempts === 2 && warnings.length === 1, 'expected malformed Herdr snapshot retry');
}

function runObservationFailureSelfTests(): void {
  const observationError = new HerdrReadError({
    operation: 'herdr',
    args: ['api', 'snapshot'],
    cwd: 'fixture-root',
    status: 7,
    signal: null,
    stdout: 'out',
    stderr: 'err'
  });
  const shellModes: string[] = [];
  for (const mode of ['report', 'execute'] as const) {
    try {
      throwReapObservationError({
        mode,
        documents: [],
        candidates: [],
        observationError,
        readShellReport: () => {
          shellModes.push(mode);
          return shellReport();
        }
      });
    } catch (error) {
      if (!(error instanceof ReapObservationError)) throw error;
      assert(error.observationError === observationError, `expected ${mode} to preserve the last Herdr error`);
      assert(
        error.report.mode === mode && error.report.shellReport?.candidates[0]?.pid === 42,
        `expected ${mode} unreadable-Herdr report to include independent shell evidence`
      );
      assert(error.message.includes('"status":7'), `expected ${mode} complete Herdr context`);
    }
  }
  assert(shellModes.join() === 'report,execute', 'expected the shell path in report and execute modes');
}

function boundaryReportCandidates(): ReapCandidate[] {
  return [
    {
      classification: 'RECORDED-AND-PROVEN',
      target: { target: 'issue', slug: 'sample' },
      artifact: { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' },
      reason: 'fixture'
    },
    {
      classification: 'LIVE-UNRECORDED',
      artifact: { kind: 'tab', workspaceId: 'workspace', tabId: 'other-tab' },
      reason: 'fixture'
    }
  ];
}

function runExecutionBoundaryReportSelfTest(): void {
  const candidates = boundaryReportCandidates();
  const executionError = new ReapBoundaryError({
    operation: 'git',
    args: ['worktree', 'remove', 'observed/path'],
    cwd: 'fixture-root',
    status: 1,
    signal: null,
    stdout: 'busy output',
    stderr: 'resource busy'
  });
  try {
    throwReapObservationError({
      mode: 'execute',
      documents: [],
      candidates,
      observationError: executionError,
      readShellReport: () => shellReport()
    });
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    assertIncludesAll(
      renderReapReport(error.report),
      ['RECORDED-AND-PROVEN', 'LIVE-UNRECORDED', '"pid": 42'],
      'expected execution failure report to retain every classification and available shell evidence'
    );
    assert(error.observationError === executionError, 'expected the execution boundary error to be preserved');
    assertIncludesAll(
      error.message,
      [
        '"operation":"git"',
        '"args":["worktree","remove","observed/path"]',
        '"cwd":"fixture-root"',
        '"status":1',
        '"signal":null',
        '"stdout":"busy output"',
        '"stderr":"resource busy"'
      ],
      'expected execution failure to remain nonzero-capable with complete boundary context'
    );
  }
}

function runPostCloseObservationFailureSelfTest(): void {
  const observationError = new HerdrReadError({
    operation: 'herdr',
    args: ['api', 'snapshot'],
    cwd: 'fixture-root',
    status: 0,
    signal: null,
    stdout: '{"result":{"type":"partial"}}',
    stderr: 'partial response'
  });
  let shellReads = 0;
  try {
    throwPostCloseObservationError({
      mode: 'execute',
      documents: [],
      candidates: [
        {
          classification: 'RECORDED-AND-PROVEN',
          target: { target: 'issue', slug: 'sample' },
          artifact: { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' },
          reason: 'fixture'
        },
        {
          classification: 'LIVE-UNRECORDED',
          target: { target: 'issue', slug: 'other' },
          artifact: { kind: 'pane', workspaceId: 'workspace', tabId: 'other-tab', paneId: 'other-pane' },
          reason: 'independent initial proof'
        }
      ],
      observationError,
      readShellReport: () => {
        shellReads++;
        return shellReport();
      }
    });
  } catch (error) {
    if (!(error instanceof ReapObservationError)) throw error;
    assert(error.observationError === observationError, 'expected the post-close Herdr failure to be preserved');
    assert(
      error.report.candidates[0]?.classification === 'UNKNOWN-UNREADABLE' &&
        error.report.candidates[1]?.classification === 'LIVE-UNRECORDED' &&
        error.report.shellReport?.candidates[0]?.pid === 42,
      'expected post-close failure to report unreadable identity with independent shell evidence'
    );
  }
  assert(shellReads === 1, 'expected post-close failure to run the independent shell path');
}

function runRecoveryReportSelfTests(): void {
  assert(
    renderRecoveryCommand(
      { target: 'issue', slug: 'sample' },
      { kind: 'worktree', path: 'observed/path', branch: 'observed-branch' }
    ) ===
      `bun issues/.scripts/lifecycle.ts record-artifact issue sample '{"kind":"worktree","path":"observed/path","branch":"observed-branch"}'`,
    'expected exact issue recovery command'
  );
  assert(
    renderRecoveryCommand(
      { target: 'series', series: 'suite', leaf: 'leaf' },
      { kind: 'tab', workspaceId: 'workspace', tabId: 'tab' }
    ) ===
      `bun issues/.scripts/lifecycle.ts record-artifact series suite leaf '{"kind":"tab","workspace_id":"workspace","tab_id":"tab"}'`,
    'expected exact series recovery command'
  );
  const artifact: ArtifactRecord = { kind: 'worktree', path: "observed/o'brien", branch: "feature/o'brien" };
  const command = renderRecoveryCommand({ target: 'issue', slug: "o'brien" }, artifact);
  const roundTrip = runExecFileSync('bash', ['-c', `set -- ${command}; printf '%s\\n%s' "$5" "$6"`], {
    encoding: 'utf8'
  }).split('\n');
  assert(
    roundTrip[0] === "o'brien" &&
      JSON.stringify(JSON.parse(roundTrip[1]) as object) === JSON.stringify({ ...artifact, kind: 'worktree' }),
    'expected apostrophe-bearing target and artifact to round-trip through the shell'
  );
  const report = buildReapReport({
    mode: 'report',
    observation: 'complete',
    documents: [],
    candidates: [],
    shellReport: parseShellReport(JSON.stringify(shellReport()))
  });
  assert(
    report.registryState === 'absent-or-empty' && report.message.includes('parked shell residue'),
    'expected shell-only residue to remain visible'
  );
}

function herdrSnapshotCommand(status: string): CommandResult {
  return {
    command: 'herdr',
    args: ['api', 'snapshot'],
    status: 0,
    signal: null,
    stdout: JSON.stringify({
      result: {
        type: 'session_snapshot',
        snapshot: {
          tabs: [{ workspace_id: 'workspace', tab_id: 'tab', label: 'sample' }],
          panes: [{ pane_id: 'pane' }],
          layouts: [{ workspace_id: 'workspace', tab_id: 'tab', panes: [{ pane_id: 'pane' }] }],
          agents: [
            {
              agent: 'agent-a',
              workspace_id: 'workspace',
              tab_id: 'tab',
              pane_id: 'pane',
              terminal_id: 'term-ignored',
              agent_status: status
            }
          ]
        }
      }
    }),
    stderr: status === 'starting' ? 'status contract failure' : ''
  };
}

function runInvalidHerdrStatusSelfTest(): void {
  const warnings: string[] = [];
  let attempts = 0;
  try {
    readHerdrSnapshot(
      'fixture-root',
      (warning) => warnings.push(warning),
      () => {
        attempts++;
        return herdrSnapshotCommand('starting');
      }
    );
    throw new Error('expected off-contract Herdr status to fail');
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    assertIncludesAll(
      error.message,
      [
        '"operation":"herdr"',
        '"args":["api","snapshot"]',
        '"cwd":"fixture-root"',
        '"status":0',
        '"signal":null',
        '"stdout":',
        '"stderr":"status contract failure"'
      ],
      'expected off-contract status to retain complete Herdr boundary context'
    );
  }
  assert(attempts === 2 && warnings.length === 1, 'expected off-contract Herdr status to retry once');
}

function pairYaml(tabId: string, paneA: string, paneB: string): string {
  return [
    'a:',
    '  runtime: claude',
    '  model: model-a',
    '  role: strategist',
    `  tab_id: ${tabId}`,
    '  workspace_id: workspace',
    `  pane_id: ${paneA}`,
    '  session_id: session-a',
    'b:',
    '  runtime: pi',
    '  model: model-b',
    '  role: implementer',
    `  tab_id: ${tabId}`,
    '  workspace_id: workspace',
    `  pane_id: ${paneB}`,
    '  session_id: session-b',
    ''
  ].join('\n');
}

function createTerminalRecoveryFixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reap-terminal-recovery-'));
  const issuesRoot = path.join(root, 'issues');
  const issueRoot = path.join(issuesRoot, 'open', 'done-issue');
  const seriesRoot = path.join(issuesRoot, 'open', 'done-series');
  const leafRoot = path.join(seriesRoot, '01-leaf', '01p-leaf');
  runExecFileSync('git', ['init'], { cwd: root, stdio: 'ignore' });
  fs.mkdirSync(issueRoot, { recursive: true });
  fs.mkdirSync(leafRoot, { recursive: true });
  fs.copyFileSync(path.join(process.cwd(), 'issues', 'config.yaml'), path.join(issuesRoot, 'config.yaml'));
  fs.writeFileSync(
    path.join(issueRoot, 'state.yaml'),
    "slug: done-issue\nphase: D-merge\ncreated: '2026-08-04T00:00:00Z'\n"
  );
  fs.writeFileSync(path.join(issueRoot, 'pair.yaml'), pairYaml('issue-tab', 'issue-pane-a', 'issue-pane-b'));
  fs.writeFileSync(
    path.join(seriesRoot, 'state.yaml'),
    "series: done-series\ncreated: '2026-08-04T00:00:00Z'\nleaves:\n  leaf: { phase: D-merge, created: '2026-08-04T00:00:00Z' }\n"
  );
  fs.writeFileSync(
    path.join(seriesRoot, 'SERIES.md'),
    '# done-series - Series Index\n\n| Order | Mode | Leaf | File |\n| --- | --- | --- | --- |\n| 01 | p | leaf | `01-leaf/01p-leaf/` |\n'
  );
  fs.writeFileSync(path.join(leafRoot, 'pair.yaml'), pairYaml('series-tab', 'series-pane-a', 'series-pane-b'));
  runExecFileSync('git', ['config', 'user.name', 'Fixture'], { cwd: root });
  runExecFileSync('git', ['config', 'user.email', 'fixture@example.com'], { cwd: root });
  runExecFileSync('git', ['add', '.'], { cwd: root });
  runExecFileSync('git', ['commit', '-m', 'fixture'], { cwd: root, stdio: 'ignore' });
  return root;
}

function terminalHerdrSnapshot(): HerdrIdentitySnapshot {
  const agents: HerdrIdentitySnapshot['agents'] = new Map([
    [
      agentLocationIdentity('workspace', 'issue-tab', 'issue-pane-a'),
      { workspaceId: 'workspace', tabId: 'issue-tab', paneId: 'issue-pane-a', runtimeKind: 'claude', status: 'idle' }
    ],
    [
      agentLocationIdentity('workspace', 'issue-tab', 'issue-pane-b'),
      { workspaceId: 'workspace', tabId: 'issue-tab', paneId: 'issue-pane-b', runtimeKind: 'pi', status: 'idle' }
    ],
    [
      agentLocationIdentity('workspace', 'series-tab', 'series-pane-a'),
      { workspaceId: 'workspace', tabId: 'series-tab', paneId: 'series-pane-a', runtimeKind: 'claude', status: 'idle' }
    ],
    [
      agentLocationIdentity('workspace', 'series-tab', 'series-pane-b'),
      { workspaceId: 'workspace', tabId: 'series-tab', paneId: 'series-pane-b', runtimeKind: 'pi', status: 'idle' }
    ]
  ]);
  return {
    readable: true,
    tabs: new Map([
      ['issue-tab', { workspaceId: 'workspace', label: 'done-issue' }],
      ['series-tab', { workspaceId: 'workspace', label: 'done-series:leaf' }]
    ]),
    panes: new Map([
      ['issue-pane-a', { workspaceId: 'workspace', tabId: 'issue-tab' }],
      ['issue-pane-b', { workspaceId: 'workspace', tabId: 'issue-tab' }],
      ['series-pane-a', { workspaceId: 'workspace', tabId: 'series-tab' }],
      ['series-pane-b', { workspaceId: 'workspace', tabId: 'series-tab' }]
    ]),
    agents,
    workingTabIds: new Set(),
    inconclusiveTabIds: new Set()
  };
}

function runTerminalRecoverySelfTest(): void {
  const root = createTerminalRecoveryFixture();
  try {
    const candidates = unrecordedHerdr(root, [], terminalHerdrSnapshot());
    const issuePane = candidates.find(
      (candidate) => candidate.target?.target === 'issue' && candidate.artifact.kind === 'pane'
    );
    const seriesAgent = candidates.find(
      (candidate) => candidate.target?.target === 'series' && candidate.artifact.kind === 'agent-location'
    );
    assert(
      issuePane?.recoveryCommand ===
        `bun issues/.scripts/lifecycle.ts record-artifact issue done-issue '{"kind":"pane","workspace_id":"workspace","tab_id":"issue-tab","pane_id":"issue-pane-a"}'`,
      'expected exact D-merge issue recovery command'
    );
    assert(seriesAgent?.recoveryCommand === undefined, 'expected no agent recovery command without creator output');
    assert(
      seriesAgent?.artifact.kind === 'agent-location' && seriesAgent.artifact.runtimeKind === 'claude',
      'expected runtime kind to remain location evidence instead of agent identity'
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function runReapBoundarySelfTests(): void {
  runShellBoundarySelfTests();
  runMalformedHerdrBoundarySelfTest();
  runObservationFailureSelfTests();
  runExecutionBoundaryReportSelfTest();
  runCombinedFailureSelfTest();
  runPostCloseObservationFailureSelfTest();
  runRecoveryReportSelfTests();
  runInvalidHerdrStatusSelfTest();
  runTerminalRecoverySelfTest();
}
