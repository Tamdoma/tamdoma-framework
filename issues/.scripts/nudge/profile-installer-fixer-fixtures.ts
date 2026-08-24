import { runSpawnSync } from '../child-process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { renderFixerBashManagedBlock, renderFixerManagedBlock, type ProfileShell } from './profile-installer';
import { toPowerShellLiteral, writeTextFile } from './profile-installer-fixtures';

export type FixerScenarioMode =
  | 'success'
  | 'wrong-tab'
  | 'worktree'
  | 'wrong-remote'
  | 'missing-skill'
  | 'missing-config'
  | 'watchdog-start'
  | 'watchdog-start-failure';

export interface FixerScenario {
  readonly shell: ProfileShell;
  readonly mode: FixerScenarioMode;
  readonly remote?: string;
}

export interface FixerScenarioResult {
  readonly claudeArgs: readonly string[];
  readonly stderr: string;
  readonly watchdogStarted: boolean;
}

interface PowerShellClaudeLog {
  readonly args: readonly string[];
}

function bashPath(targetPath: string): string {
  const normalized = targetPath.replace(/\\/g, '/');
  const drive = /^([A-Za-z]):\/(.*)$/.exec(normalized);
  return drive === null ? normalized : '/' + drive[1].toLowerCase() + '/' + drive[2];
}

function readPowerShellArgs(logPath: string): readonly string[] {
  if (!fs.existsSync(logPath)) return [];
  const lines = fs
    .readFileSync(logPath, 'utf8')
    .split(/\r?\n/u)
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as PowerShellClaudeLog);
  return lines.flatMap((line) => line.args);
}

function readNullDelimitedArgs(logPath: string): readonly string[] {
  if (!fs.existsSync(logPath)) return [];
  const raw = fs.readFileSync(logPath, 'utf8');
  return raw.length === 0 ? [] : raw.split('\u0000').filter((value) => value.length > 0);
}

function powerShellScenarioScript(profilePath: string, statusPath: string): string {
  return [
    "$ErrorActionPreference = 'Continue'",
    '$global:LASTEXITCODE = 0',
    '$utf8NoBom = [System.Text.UTF8Encoding]::new($false)',
    'function Write-FixtureLog {',
    '  param([string]$Path, [object[]]$CommandArgs)',
    '  $record = @{ args = @($CommandArgs) } | ConvertTo-Json -Compress',
    '  [System.IO.File]::AppendAllText($Path, $record + [Environment]::NewLine, $utf8NoBom)',
    '}',
    'function herdr {',
    '  Write-Output $env:FIXTURE_HERDR_JSON',
    '  $global:LASTEXITCODE = 0',
    '}',
    'function bun {',
    "  if ($args[0] -eq '-e') {",
    '    $global:LASTEXITCODE = if (Test-Path -LiteralPath $args[-1] -PathType Leaf) { 0 } else { 1 }',
    '    return',
    '  }',
    "  if ($args -contains '--validate-owner' -and $env:FIXTURE_OWNER_VALID -ne '1') {",
    "    Write-Error 'owner validation failed'",
    '    $global:LASTEXITCODE = 1',
    '    return',
    '  }',
    '  $global:LASTEXITCODE = 0',
    '}',
    'function Start-Process {',
    '  [System.IO.File]::WriteAllText($env:FIXTURE_WATCHDOG_START_LOG, "started`n", $utf8NoBom)',
    "  if ($env:FIXTURE_START_OWNER -eq '1') {",
    '    $owner = @{ pid = $PID; startedAt = "2026-08-24T00:00:00.000Z" } | ConvertTo-Json -Compress',
    '    [System.IO.File]::WriteAllText($env:FIXTURE_WATCHDOG_LOCK, $owner + [Environment]::NewLine, $utf8NoBom)',
    '  }',
    '}',
    'function Start-Sleep {}',
    'function claude {',
    '  Write-FixtureLog $env:FIXTURE_CLAUDE_LOG $args',
    '  $global:LASTEXITCODE = 0',
    '}',
    'function git {',
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    '    Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL',
    '    $global:LASTEXITCODE = 0',
    '    return',
    '  }',
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    '    Write-Output $env:FIXTURE_GIT_COMMON_DIR',
    '    $global:LASTEXITCODE = 0',
    '    return',
    '  }',
    "  if ($args.Length -ge 3 -and $args[0] -eq 'remote' -and $args[1] -eq 'get-url' -and $args[2] -eq 'origin') {",
    '    Write-Output $env:FIXTURE_GIT_REMOTE',
    '    $global:LASTEXITCODE = 0',
    '    return',
    '  }',
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    '  $global:LASTEXITCODE = 91',
    '}',
    '$env:HERDR_ENV = ' + toPowerShellLiteral('1'),
    '$env:HERDR_WORKSPACE_ID = ' + toPowerShellLiteral('workspace-1'),
    '$env:HERDR_TAB_ID = ' + toPowerShellLiteral('tab-1'),
    '$env:HERDR_PANE_ID = ' + toPowerShellLiteral('pane-1'),
    '. ' + toPowerShellLiteral(profilePath),
    'fixer --alpha "two words"',
    '$result = @{ status = $LASTEXITCODE } | ConvertTo-Json -Compress',
    '[System.IO.File]::WriteAllText(' + toPowerShellLiteral(statusPath) + ', $result, $utf8NoBom)',
    'exit 0'
  ].join('\r\n');
}

function bashScenarioScript(profilePath: string): string {
  return [
    'herdr() {',
    '  printf \'%s\\n\' "$FIXTURE_HERDR_JSON"',
    '}',
    'bun() {',
    '  if [ "$2" = "--validate-owner" ]; then [ "$FIXTURE_OWNER_VALID" = "1" ]; return; fi',
    '  if [ "$1" = "-e" ]; then [ -f "${@: -1}" ]; return; fi',
    '  if [ "$1" = "$FIXTURE_WATCHDOG_SCRIPT" ]; then',
    '    printf \'started\\n\' > "$FIXTURE_WATCHDOG_START_LOG"',
    '    if [ "$FIXTURE_START_OWNER" = "1" ]; then printf \'{"pid":%s,"startedAt":"2026-08-24T00:00:00.000Z"}\\n\' "$$" > "$FIXTURE_WATCHDOG_LOCK"; fi',
    '    return 0',
    '  fi',
    '  return 0',
    '}',
    'sleep() { command sleep 0.01; }',
    'claude() {',
    '  printf \'%s\\0\' "$@" >> "$FIXTURE_CLAUDE_LOG"',
    '  return 0',
    '}',
    'git() {',
    '  if [ "$1" = "rev-parse" ] && [ "$2" = "--show-toplevel" ]; then printf \'%s\\n\' "$FIXTURE_GIT_SHOW_TOPLEVEL"; return 0; fi',
    '  if [ "$1" = "rev-parse" ] && [ "$2" = "--path-format=absolute" ] && [ "$3" = "--git-common-dir" ]; then printf \'%s\\n\' "$FIXTURE_GIT_COMMON_DIR"; return 0; fi',
    '  if [ "$1" = "remote" ] && [ "$2" = "get-url" ] && [ "$3" = "origin" ]; then printf \'%s\\n\' "$FIXTURE_GIT_REMOTE"; return 0; fi',
    '  echo "unexpected git args $*" >&2',
    '  return 91',
    '}',
    '. "' + profilePath.replace(/\\/g, '/') + '"',
    'fixer --alpha "two words"',
    'printf \'%s\\n\' "$?" > "$FIXTURE_STATUS_FILE"',
    'exit 0'
  ].join('\n');
}

interface FixerFixture {
  readonly fixtureRoot: string;
  readonly controlRoot: string;
  readonly invocationRoot: string;
  readonly scriptPath: string;
  readonly claudeLogPath: string;
  readonly watchdogStartLogPath: string;
  readonly statusPath: string;
  readonly runRoot: string;
}

function createFixerFixture(scenario: FixerScenario): FixerFixture {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'install-nudge-profile-fixer-'));
  const controlRoot = path.join(fixtureRoot, 'repo');
  const worktreeRoot = path.join(fixtureRoot, 'repo-worktree');
  const runRoot = path.join(controlRoot, 'issues', 'run', 'fixer', 'self');
  const scriptPath = path.join(fixtureRoot, scenario.shell === 'bash' ? 'scenario.sh' : 'scenario.ps1');
  const profilePath = path.join(fixtureRoot, scenario.shell === 'bash' ? 'profile.sh' : 'profile.ps1');
  const claudeLogPath = path.join(fixtureRoot, 'claude.log');
  const watchdogStartLogPath = path.join(fixtureRoot, 'watchdog-start.log');
  const statusPath = path.join(fixtureRoot, 'status.txt');
  fs.mkdirSync(path.join(controlRoot, '.git'), { recursive: true });
  fs.mkdirSync(worktreeRoot, { recursive: true });
  fs.mkdirSync(runRoot, { recursive: true });
  writeTextFile(path.join(controlRoot, 'issues', '.scripts', 'fixer-watchdog.ts'), '// fixture watchdog\n');
  writeTextFile(path.join(controlRoot, 'issues', '.scripts', 'submit-fixer-seed.ts'), '// fixture validator\n');
  if (scenario.mode !== 'missing-skill')
    writeTextFile(
      path.join(controlRoot, '.claude', 'skills', 'issue-lifecycle-fixer', 'SKILL.md'),
      '---\ndisable-model-invocation: true\n---\n'
    );
  if (scenario.mode !== 'missing-config') {
    writeTextFile(path.join(runRoot, 'config.yaml'), 'protocol: fixer/v1\n');
    if (scenario.mode !== 'watchdog-start' && scenario.mode !== 'watchdog-start-failure')
      writeTextFile(
        path.join(runRoot, 'fixer.lock'),
        `${JSON.stringify({ pid: process.pid, startedAt: '2026-08-24T00:00:00.000Z' })}\n`
      );
  }
  const invocationRoot = scenario.mode === 'worktree' ? worktreeRoot : controlRoot;
  writeTextFile(
    profilePath,
    scenario.shell === 'bash' ? renderFixerBashManagedBlock('\n') : renderFixerManagedBlock('\r\n')
  );
  writeTextFile(
    scriptPath,
    scenario.shell === 'bash'
      ? bashScenarioScript(bashPath(profilePath))
      : powerShellScenarioScript(profilePath, statusPath)
  );
  return {
    fixtureRoot,
    controlRoot,
    invocationRoot,
    scriptPath,
    claudeLogPath,
    watchdogStartLogPath,
    statusPath,
    runRoot
  };
}

function fixerScenarioEnvironment(
  scenario: FixerScenario,
  fixture: FixerFixture,
  tabLabel: string,
  remote: string
): NodeJS.ProcessEnv {
  const shellPath = (value: string): string => (scenario.shell === 'bash' ? bashPath(value) : value);
  return {
    ...process.env,
    FIXTURE_CLAUDE_LOG: fixture.claudeLogPath,
    FIXTURE_GIT_COMMON_DIR: shellPath(path.join(fixture.controlRoot, '.git')),
    FIXTURE_GIT_REMOTE: remote,
    FIXTURE_GIT_SHOW_TOPLEVEL: shellPath(fixture.invocationRoot),
    FIXTURE_HERDR_JSON: JSON.stringify({ result: { tabs: [{ tab_id: 'tab-1', label: tabLabel }] } }),
    FIXTURE_OWNER_VALID: scenario.mode === 'wrong-tab' ? '0' : '1',
    FIXTURE_START_OWNER: scenario.mode === 'watchdog-start-failure' ? '0' : '1',
    FIXTURE_STATUS_FILE: fixture.statusPath,
    FIXTURE_TAB_LABEL: tabLabel,
    FIXTURE_WATCHDOG_LOCK: path.join(fixture.runRoot, 'fixer.lock'),
    FIXTURE_WATCHDOG_SCRIPT: shellPath(path.join(fixture.controlRoot, 'issues', '.scripts', 'fixer-watchdog.ts')),
    FIXTURE_WATCHDOG_START_LOG: fixture.watchdogStartLogPath
  };
}

function fixerScenarioRemote(scenario: FixerScenario): string {
  if (scenario.remote !== undefined) return scenario.remote;
  return scenario.mode === 'wrong-remote'
    ? 'https://github.com/Tamdoma/another-repository.git'
    : 'https://github.com/Tamdoma/tamdoma-issue-lifecycle.git';
}

function fixerScenarioCommand(
  scenario: FixerScenario,
  fixture: FixerFixture
): {
  readonly operation: string;
  readonly args: readonly string[];
} {
  return scenario.shell === 'bash'
    ? { operation: 'bash', args: [bashPath(fixture.scriptPath)] }
    : {
        operation: 'powershell',
        args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fixture.scriptPath]
      };
}

function readFixerScenarioArgs(scenario: FixerScenario, fixture: FixerFixture): readonly string[] {
  return scenario.shell === 'bash'
    ? readNullDelimitedArgs(fixture.claudeLogPath)
    : readPowerShellArgs(fixture.claudeLogPath);
}

export function runFixerScenario(scenario: FixerScenario): FixerScenarioResult {
  const fixture = createFixerFixture(scenario);
  const tabLabel = scenario.mode === 'wrong-tab' ? 'ISSUE-MASTER' : 'FIXER';
  const command = fixerScenarioCommand(scenario, fixture);
  const result = runSpawnSync(command.operation, command.args, {
    cwd: fixture.invocationRoot,
    encoding: 'utf8',
    env: fixerScenarioEnvironment(scenario, fixture, tabLabel, fixerScenarioRemote(scenario))
  });
  if (result.status !== 0) {
    throw new Error(
      'fixer ' +
        scenario.shell +
        ' scenario harness failed ' +
        JSON.stringify({
          mode: scenario.mode,
          status: result.status,
          stdout: result.stdout ?? '',
          stderr: result.stderr ?? ''
        })
    );
  }
  const claudeArgs = readFixerScenarioArgs(scenario, fixture);
  const stderr = result.stderr ?? '';
  const watchdogStarted = fs.existsSync(fixture.watchdogStartLogPath);
  fs.rmSync(fixture.fixtureRoot, { recursive: true, force: true });
  return { claudeArgs, stderr, watchdogStarted };
}
