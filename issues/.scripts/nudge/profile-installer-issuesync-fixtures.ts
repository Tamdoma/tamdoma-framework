import { runSpawnSync } from '../child-process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  DEPLOYED_SYNC_SCRIPT_SEGMENTS,
  renderIssuesyncBashBlock,
  renderIssuesyncPowerShellBlock,
  type NewlineStyle,
  type ProfileShell
} from './profile-installer';
import { toPowerShellLiteral, writeTextFile } from './profile-installer-fixtures';

export type IssuesyncScenarioMode = 'success' | 'worktree' | 'uninitialized' | 'missing-script';

export interface IssuesyncScenario {
  readonly shell: ProfileShell;
  readonly mode: IssuesyncScenarioMode;
}

export interface IssuesyncScenarioResult {
  readonly controlRoot: string;
  readonly invocations: readonly (readonly string[])[];
  readonly stderr: string;
}

export function issuesyncShellBinary(shell: ProfileShell): string {
  return shell === 'bash' ? 'bash' : 'powershell';
}

export function assertIssuesyncShellAvailable(shell: ProfileShell): void {
  const binary = issuesyncShellBinary(shell);
  const probeArgs = shell === 'bash' ? ['-c', 'exit 0'] : ['-NoProfile', '-Command', 'exit 0'];
  const probe = runSpawnSync(binary, probeArgs, { encoding: 'utf8' });
  if (probe.error !== undefined || probe.status !== 0) {
    throw new Error(
      `${binary} unavailable; ${shell} issuesync scenario tests require ${binary} on PATH ${JSON.stringify({ status: probe.status, error: probe.error?.message ?? null })}`
    );
  }
}

function readInvocationLog(filePath: string): readonly (readonly string[])[] {
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => line.split('\t'));
}

function issuesyncBashScenarioScript(profilePath: string): string {
  return [
    'git() {',
    '  if [ "$1" = "rev-parse" ] && [ "$2" = "--show-toplevel" ]; then printf \'%s\\n\' "$FIXTURE_GIT_SHOW_TOPLEVEL"; return 0; fi',
    '  if [ "$1" = "rev-parse" ] && [ "$2" = "--path-format=absolute" ] && [ "$3" = "--git-common-dir" ]; then printf \'%s\\n\' "$FIXTURE_GIT_COMMON_DIR"; return 0; fi',
    '  echo "unexpected git args $*" >&2; return 91',
    '}',
    'bun() {',
    '  {',
    "    printf 'bun'",
    '    for value in "$@"; do',
    '      case "$value" in',
    '        /*) printf \'\\t%s\' "$(cygpath -m "$value")" ;;',
    '        *) printf \'\\t%s\' "$value" ;;',
    '      esac',
    '    done',
    "    printf '\\n'",
    '  } >> "$FIXTURE_BUN_LOG"',
    '}',
    `. "${profilePath}"`,
    'issuesync',
    'exit 0'
  ].join('\n');
}

function issuesyncPowerShellScenarioScript(profilePath: string): string {
  return [
    "$ErrorActionPreference = 'Continue'",
    '$global:LASTEXITCODE = 0',
    '$utf8NoBom = [System.Text.UTF8Encoding]::new($false)',
    'function bun {',
    "  $line = 'bun'",
    '  foreach ($value in $args) { $line = $line + [char]9 + $value }',
    '  [System.IO.File]::AppendAllText($env:FIXTURE_BUN_LOG, $line + [Environment]::NewLine, $utf8NoBom)',
    '  $global:LASTEXITCODE = 0',
    '}',
    'function git {',
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    '    if ($env:FIXTURE_GIT_SHOW_TOPLEVEL.Length -gt 0) { Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL }',
    '    $global:LASTEXITCODE = 0',
    '    return',
    '  }',
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    '    if ($env:FIXTURE_GIT_COMMON_DIR.Length -gt 0) { Write-Output $env:FIXTURE_GIT_COMMON_DIR }',
    '    $global:LASTEXITCODE = 0',
    '    return',
    '  }',
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    '  $global:LASTEXITCODE = 91',
    '}',
    `. ${toPowerShellLiteral(profilePath)}`,
    'issuesync',
    'exit 0'
  ].join('\r\n');
}

interface IssuesyncShellAdapter {
  readonly newline: NewlineStyle;
  readonly profileName: string;
  readonly scriptName: string;
  render(newline: NewlineStyle): string;
  buildScript(profilePath: string): string;
  spawnArgs(scriptPath: string): readonly string[];
  environment(homeDirectory: string): Record<string, string>;
}

const ISSUESYNC_SHELL_ADAPTERS: Readonly<Record<ProfileShell, IssuesyncShellAdapter>> = {
  bash: {
    newline: '\n',
    profileName: 'profile.sh',
    scriptName: 'scenario.sh',
    render: renderIssuesyncBashBlock,
    buildScript: (profilePath: string): string => issuesyncBashScenarioScript(profilePath.replace(/\\/g, '/')),
    spawnArgs: (scriptPath: string): readonly string[] => [scriptPath.replace(/\\/g, '/')],
    environment: (homeDirectory: string): Record<string, string> => ({ HOME: homeDirectory.replace(/\\/g, '/') })
  },
  powershell: {
    newline: '\r\n',
    profileName: 'profile.ps1',
    scriptName: 'scenario.ps1',
    render: renderIssuesyncPowerShellBlock,
    buildScript: issuesyncPowerShellScenarioScript,
    spawnArgs: (scriptPath: string): readonly string[] => [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      scriptPath
    ],
    environment: (homeDirectory: string): Record<string, string> => ({
      USERPROFILE: homeDirectory,
      HOMEDRIVE: path.parse(homeDirectory).root.replace(/\\$/, ''),
      HOMEPATH: homeDirectory.slice(path.parse(homeDirectory).root.length - 1)
    })
  }
};

export function runIssuesyncScenario(scenario: IssuesyncScenario): IssuesyncScenarioResult {
  const adapter = ISSUESYNC_SHELL_ADAPTERS[scenario.shell];
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'install-nudge-profile-issuesync-'));
  const homeDirectory = path.join(fixtureRoot, 'home');
  const controlRoot = path.join(fixtureRoot, 'repo');
  const worktreeRoot = path.join(fixtureRoot, 'repo-worktree');
  const bunLogPath = path.join(fixtureRoot, 'bun.tsv');
  const profilePath = path.join(fixtureRoot, adapter.profileName);
  const scriptPath = path.join(fixtureRoot, adapter.scriptName);

  fs.mkdirSync(path.join(controlRoot, '.git'), { recursive: true });
  fs.mkdirSync(worktreeRoot, { recursive: true });
  if (scenario.mode !== 'uninitialized')
    writeTextFile(path.join(controlRoot, 'issues', 'config.yaml'), 'grounding: none\n');
  if (scenario.mode !== 'missing-script')
    writeTextFile(path.join(homeDirectory, ...DEPLOYED_SYNC_SCRIPT_SEGMENTS), '// deployed fixture\n');

  writeTextFile(profilePath, adapter.render(adapter.newline));
  writeTextFile(scriptPath, adapter.buildScript(profilePath));

  const invocationRoot = scenario.mode === 'worktree' ? worktreeRoot : controlRoot;
  const result = runSpawnSync(issuesyncShellBinary(scenario.shell), [...adapter.spawnArgs(scriptPath)], {
    cwd: invocationRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
      FIXTURE_BUN_LOG: bunLogPath,
      FIXTURE_GIT_COMMON_DIR: path.join(controlRoot, '.git'),
      FIXTURE_GIT_SHOW_TOPLEVEL: invocationRoot,
      ...adapter.environment(homeDirectory)
    }
  });
  if (result.status !== 0) {
    throw new Error(
      `issuesync scenario harness failed ${JSON.stringify({ shell: scenario.shell, mode: scenario.mode, status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' })}`
    );
  }
  return { controlRoot, invocations: readInvocationLog(bunLogPath), stderr: result.stderr ?? '' };
}
