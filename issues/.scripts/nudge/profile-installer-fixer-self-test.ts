import { assertIssuesyncShellAvailable } from './profile-installer-issuesync-fixtures';
import {
  renderFixerBashManagedBlock,
  renderFixerManagedBlock,
  renderHelp,
  type ProfileShell
} from './profile-installer';
import { assert, assertIncludes } from './profile-installer-fixtures';
import { runFixerScenario, type FixerScenarioMode } from './profile-installer-fixer-fixtures';

function assertFixerSuccess(shell: ProfileShell, remote: string): void {
  const result = runFixerScenario({ shell, mode: 'success', remote });
  assert(
    result.claudeArgs.join('|') === '--model|claude-fable-5|--effort|medium|/issue-lifecycle-fixer|--alpha|two words',
    'expected ' + shell + ' fixer to place the skill invocation first and forward user arguments'
  );
  assert(!result.watchdogStarted, 'expected ' + shell + ' fixer to reuse the live watchdog owner');
}

function assertFixerStartsWatchdog(shell: ProfileShell): void {
  const result = runFixerScenario({ shell, mode: 'watchdog-start' });
  assert(result.watchdogStarted, 'expected ' + shell + ' fixer to start the missing watchdog owner');
  assert(result.claudeArgs.length > 0, 'expected ' + shell + ' fixer to launch Claude after watchdog startup');
}

function assertFixerRefusal(shell: ProfileShell, mode: FixerScenarioMode, expected: string): void {
  const result = runFixerScenario({ shell, mode });
  assertIncludes(result.stderr, expected, 'expected ' + shell + ' ' + mode + ' refusal');
  assert(result.claudeArgs.length === 0, 'expected ' + shell + ' ' + mode + ' refusal to skip Claude');
}

function runFixerBlockShapeSelfTest(): void {
  const blocks: readonly string[] = [renderFixerManagedBlock('\n'), renderFixerBashManagedBlock('\n')];
  blocks.forEach((block) => {
    assert(!/\bfx(?:watch)?\b/u.test(block), 'expected the old fx commands to be absent');
    assertIncludes(block, 'Tamdoma/tamdoma-issue-lifecycle', 'expected the canonical origin guard');
    assertIncludes(block, 'issue-lifecycle-fixer', 'expected the repository skill guard');
  });
  assert(!/\bfx(?:watch)?\b/u.test(renderHelp()), 'expected help to omit the old fx commands');
}

function runFixerShellSelfTests(): void {
  for (const shell of ['powershell', 'bash'] as const) {
    assertIssuesyncShellAvailable(shell);
    assertFixerSuccess(shell, 'https://github.com/Tamdoma/tamdoma-issue-lifecycle.git');
    assertFixerSuccess(shell, 'git@github.com:Tamdoma/tamdoma-issue-lifecycle.git');
    assertFixerSuccess(shell, 'ssh://git@github.com/Tamdoma/tamdoma-issue-lifecycle.git');
    assertFixerStartsWatchdog(shell);
    assertFixerRefusal(shell, 'wrong-tab', 'fresh Herdr snapshot did not validate');
    assertFixerRefusal(shell, 'worktree', 'run fixer from the initialized control-root checkout');
    assertFixerRefusal(shell, 'wrong-remote', 'origin must be Tamdoma/tamdoma-issue-lifecycle');
    assertFixerRefusal(shell, 'missing-skill', 'repo skill missing at');
    assertFixerRefusal(shell, 'missing-config', 'FIXER config missing at');
    assertFixerRefusal(shell, 'watchdog-start-failure', 'failed to establish the FIXER watchdog owner');
  }
}

export function runFixerProfileSelfTests(): void {
  runFixerBlockShapeSelfTest();
  runFixerShellSelfTests();
}
