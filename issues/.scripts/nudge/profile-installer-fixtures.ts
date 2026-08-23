import { runSpawnSync } from '../child-process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  ISSUE_MASTER_BEGIN_MARKER,
  ISSUE_MASTER_END_MARKER,
  NUDGE_BEGIN_MARKER,
  NUDGE_END_MARKER,
  ProfileInstallError,
  renderIssueMasterManagedBlock,
  resolveTargetProfiles,
  type FileSystemEffects,
  type FixtureContext,
  type NewlineStyle,
  type ProfileShell,
  type RecordedOperation,
  type SeedFile,
  type TargetProfile
} from './profile-installer';
import {
  MANAGED_BLOCKS,
  bytesEqual,
  encodeProfileText,
  installProfiles,
  runCli as runInstallerCli
} from './profile-installer-runtime';

function rejectUnexpectedSelfTest(): Promise<void> {
  return Promise.reject(new Error('Unexpected self-test dispatch from a non-self-test characterization'));
}

export function runProfileCli(argv: readonly string[], effects: FileSystemEffects, repoRoot: string): Promise<number> {
  return runInstallerCli(argv, effects, repoRoot, rejectUnexpectedSelfTest);
}

export const ACTIVATION_CONFIG_BASE: readonly string[] = [
  'issues_root: issues',
  'scripts_dir: issues/.scripts',
  'worktree_root: issues/worktrees',
  'branch_prefix: worktree-',
  'grounding: none'
];

export const ACTIVATION_CONFIG_ORCHESTRATOR: readonly string[] = [
  'orchestrator:',
  '  enabled: true',
  '  gates:',
  '    merge: operator-release',
  '  prompts:',
  '    seed_import: "{skill} {target_path} slot {slot}"',
  '  issue_master_context_threshold: 150000',
  '  checkpoint_context_threshold:',
  '    claude: 120000'
];

export function normalizeNewlines(text: string, newline: NewlineStyle): string {
  return text.replace(/\n/g, newline);
}

export function renderStaleBlock(newline: NewlineStyle): string {
  return [
    NUDGE_BEGIN_MARKER,
    '# WARNING: stale managed block content.',
    'function nudge {',
    "    Write-Host 'stale'",
    '}',
    NUDGE_END_MARKER,
    ''
  ].join(newline);
}

export function renderStaleIssueMasterBlock(newline: NewlineStyle): string {
  return [
    ISSUE_MASTER_BEGIN_MARKER,
    '# WARNING: stale managed block content.',
    'function im {',
    "    Write-Host 'stale'",
    '}',
    ISSUE_MASTER_END_MARKER,
    ''
  ].join(newline);
}

export function renderAllManagedBlocks(newline: NewlineStyle, shell: ProfileShell): string {
  return MANAGED_BLOCKS.flatMap((definition) => {
    const render = definition.renderers[shell];
    return render === undefined ? [] : [render(newline)];
  }).join('');
}

export function createFixtureContext(
  seedFiles: readonly SeedFile[] = [],
  platform: NodeJS.Platform = 'win32'
): FixtureContext {
  const files = new Map<string, Uint8Array>();
  const operations: RecordedOperation[] = [];
  const stdout: string[] = [];
  const stderr: string[] = [];
  seedFiles.forEach((seed) => files.set(seed.path, Uint8Array.from(seed.content)));
  return {
    files,
    operations,
    stdout,
    stderr,
    effects: {
      homeDirectory: 'C:\\Users\\fixture',
      platform,
      readFile: (targetPath: string): Promise<Uint8Array | null> =>
        Promise.resolve().then(() =>
          files.get(targetPath) === undefined ? null : Uint8Array.from(files.get(targetPath) as Uint8Array)
        ),
      ensureDirectory: (directoryPath: string): Promise<void> =>
        Promise.resolve().then(() => {
          operations.push({ kind: 'mkdir', path: directoryPath });
        }),
      writeFile: (targetPath: string, content: Uint8Array): Promise<void> =>
        Promise.resolve().then(() => {
          files.set(targetPath, Uint8Array.from(content));
          operations.push({ kind: 'writeFile', path: targetPath, size: content.length });
        }),
      rename: (fromPath: string, toPath: string): Promise<void> =>
        Promise.resolve().then(() => {
          const content = files.get(fromPath);
          if (content === undefined) throw new Error(`Missing temp file ${fromPath}`);
          files.set(toPath, Uint8Array.from(content));
          files.delete(fromPath);
          operations.push({ kind: 'rename', fromPath, toPath });
        }),
      writeStdout: (line: string): void => {
        stdout.push(line);
      },
      writeStderr: (line: string): void => {
        stderr.push(line);
      }
    }
  };
}

export function fixtureTargetPaths(context: FixtureContext): readonly TargetProfile[] {
  return resolveTargetProfiles(context.effects.homeDirectory);
}

export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export function assertIncludes(haystack: string, needle: string, message: string): void {
  assert(haystack.includes(needle), `${message}: missing ${needle}`);
}

export function assertBytesEqual(actual: Uint8Array, expected: Uint8Array, message: string): void {
  assert(bytesEqual(actual, expected), `${message}: byte mismatch`);
}

export function clearOperations(context: FixtureContext): void {
  context.operations.splice(0, context.operations.length);
}

export function readFixtureFile(context: FixtureContext, targetPath: string): Uint8Array {
  const content = context.files.get(targetPath);
  if (content === undefined) throw new Error(`Missing fixture file ${targetPath}`);
  return content;
}

interface CommandLogRecord {
  readonly args: readonly string[];
  readonly issueMaster: string | null;
  readonly issueMasterRoot: string | null;
  readonly kind: string;
}

interface ManagedWrapperScenario {
  readonly claudeExitCode: number;
  readonly controlRootMode: 'control-root' | 'worktree';
  readonly functionArgs: readonly string[];
  readonly functionName: 'im' | 'imwatch';
  readonly herdrExitCode: number;
  readonly herdrStdout: string;
  readonly includeWatchdogScript: boolean;
  readonly priorIssueMaster: string | null;
  readonly priorIssueMasterRoot: string | null;
  readonly runPlainClaudeAfter: boolean;
  readonly targetLabel: TargetProfile['label'];
  readonly watchdogExitCode: number;
  readonly watchdogStderr: string;
}

interface ManagedWrapperScenarioData {
  readonly afterIssueMaster: string | null;
  readonly afterIssueMasterRoot: string | null;
  readonly functionExitCode: number | null;
  readonly plainExitCode: number | null;
}

interface ManagedWrapperScenarioResult {
  readonly bunRecords: readonly CommandLogRecord[];
  readonly claudeRecords: readonly CommandLogRecord[];
  readonly data: ManagedWrapperScenarioData;
  readonly stderr: string;
  readonly stdout: string;
}

export function repoRootFromPayloadScript(): string {
  return path.resolve(import.meta.dir, '..', '..', '..');
}

export function isPayloadSourceCheckout(repoRoot: string): boolean {
  return fs.existsSync(path.join(repoRoot, 'skills', 'init-issues', 'scripts', 'sync-payload.ts'));
}

export function toPowerShellLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function writeTextFile(targetPath: string, content: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, content, 'utf8');
}

function readCommandLog(filePath: string): readonly CommandLogRecord[] {
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as CommandLogRecord);
}

function renderWatchdogFixtureScript(): string {
  return [
    "const fs = require('fs');",
    'fs.appendFileSync(process.env.FIXTURE_WATCHDOG_LOG, JSON.stringify({ kind: "watchdog", args: Bun.argv.slice(2), issueMaster: process.env[["TAMDOMA", "ISSUE_MASTER"].join("_")] ?? null, issueMasterRoot: process.env[["TAMDOMA", "ISSUE_MASTER_ROOT"].join("_")] ?? null }) + "\\n");',
    'if (process.env.FIXTURE_WATCHDOG_STDERR) process.stderr.write(process.env.FIXTURE_WATCHDOG_STDERR);',
    'process.exit(Number(process.env.FIXTURE_WATCHDOG_EXIT ?? "0"));'
  ].join('\n');
}

function managedWrapperFunctionDefinitions(): readonly string[] {
  return [
    '$utf8NoBom = [System.Text.UTF8Encoding]::new($false)',
    'function Write-FixtureLog {',
    '  param([string]$Path, [string]$Kind, [object[]]$CommandArgs)',
    "  $record = @{ kind = $Kind; args = @($CommandArgs); issueMaster = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER')); issueMasterRoot = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT')) } | ConvertTo-Json -Compress",
    '  [System.IO.File]::AppendAllText($Path, $record + [Environment]::NewLine, $utf8NoBom)',
    '}',
    'function bun {',
    '  Write-FixtureLog $env:FIXTURE_BUN_LOG bun $args',
    "  if ($args.Length -ge 2 -and $args[0] -eq '-e') {",
    '    try {',
    '      $rawInput = ($input | Out-String)',
    '      $tabId = $args[$args.Length - 1]',
    '      $parsed = $rawInput | ConvertFrom-Json',
    '      $matches = @($parsed.result.tabs | Where-Object { $_.tab_id -eq $tabId })',
    '      if ($matches.Count -ne 1) { throw "expected exactly one caller tab, found $($matches.Count)" }',
    '      Write-Output $matches[0].label',
    '      $global:LASTEXITCODE = 0',
    '      return',
    '    } catch {',
    '      Write-Error $_',
    '      $global:LASTEXITCODE = 1',
    '      return',
    '    }',
    '  }',
    '  & $env:FIXTURE_REAL_BUN_PATH @args',
    '}',
    'function claude {',
    '  Write-FixtureLog $env:FIXTURE_CLAUDE_LOG claude $args',
    '  $global:LASTEXITCODE = [int]$env:FIXTURE_CLAUDE_EXIT',
    '}',
    'function herdr {',
    '  if ($env:FIXTURE_HERDR_STDOUT.Length -gt 0) { Write-Output $env:FIXTURE_HERDR_STDOUT }',
    '  $global:LASTEXITCODE = [int]$env:FIXTURE_HERDR_EXIT',
    '}',
    'function git {',
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    '    if ($env:FIXTURE_GIT_SHOW_TOPLEVEL.Length -gt 0) { Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL }',
    '    $global:LASTEXITCODE = [int]$env:FIXTURE_GIT_EXIT',
    '    return',
    '  }',
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    '    if ($env:FIXTURE_GIT_COMMON_DIR.Length -gt 0) { Write-Output $env:FIXTURE_GIT_COMMON_DIR }',
    '    $global:LASTEXITCODE = [int]$env:FIXTURE_GIT_EXIT',
    '    return',
    '  }',
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    '  $global:LASTEXITCODE = 91',
    '}'
  ];
}

function managedWrapperScenarioScript(
  profilePath: string,
  resultPath: string,
  scenario: ManagedWrapperScenario
): string {
  const invokeFunction = `${scenario.functionName} ${scenario.functionArgs.map(toPowerShellLiteral).join(' ')}`.trim();
  const plainClaude = scenario.runPlainClaudeAfter
    ? [`claude ${toPowerShellLiteral('plain')}`, '$plainExitCode = $LASTEXITCODE']
    : ['$plainExitCode = $null'];
  const priorIssueMaster =
    scenario.priorIssueMaster === null
      ? "[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'), $null)"
      : `[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'), ${toPowerShellLiteral(scenario.priorIssueMaster)})`;
  const priorIssueMasterRoot =
    scenario.priorIssueMasterRoot === null
      ? "[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'), $null)"
      : `[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'), ${toPowerShellLiteral(scenario.priorIssueMasterRoot)})`;
  return [
    "$ErrorActionPreference = 'Continue'",
    '$global:LASTEXITCODE = 0',
    ...managedWrapperFunctionDefinitions(),
    priorIssueMaster,
    priorIssueMasterRoot,
    `$env:HERDR_ENV = ${toPowerShellLiteral('1')}`,
    `$env:HERDR_WORKSPACE_ID = ${toPowerShellLiteral('workspace-1')}`,
    `$env:HERDR_TAB_ID = ${toPowerShellLiteral('tab-1')}`,
    `$env:HERDR_PANE_ID = ${toPowerShellLiteral('pane-1')}`,
    `. ${toPowerShellLiteral(profilePath)}`,
    invokeFunction,
    '$functionExitCode = $LASTEXITCODE',
    "$afterIssueMaster = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'))",
    "$afterIssueMasterRoot = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'))",
    ...plainClaude,
    '$result = @{',
    '  functionExitCode = if ($functionExitCode -is [int]) { $functionExitCode } else { $null }',
    '  afterIssueMaster = $afterIssueMaster',
    '  afterIssueMasterRoot = $afterIssueMasterRoot',
    '  plainExitCode = if ($plainExitCode -is [int]) { $plainExitCode } else { $null }',
    '}',
    `$json = $result | ConvertTo-Json -Compress`,
    `[System.IO.File]::WriteAllText(${toPowerShellLiteral(resultPath)}, $json, [System.Text.UTF8Encoding]::new($false))`
  ].join('\r\n');
}

function scenarioWorkingDirectory(
  mode: ManagedWrapperScenario['controlRootMode'],
  controlRoot: string,
  worktreeRoot: string
): string {
  return mode === 'control-root' ? controlRoot : worktreeRoot;
}

export function runManagedWrapperScenario(scenario: ManagedWrapperScenario): ManagedWrapperScenarioResult {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'install-nudge-profile-pwsh-'));
  const homeDirectory = path.join(fixtureRoot, 'home');
  const controlRoot = path.join(fixtureRoot, 'repo');
  const worktreeRoot = path.join(fixtureRoot, 'repo-worktree');
  const scriptDirectory = path.join(fixtureRoot, 'scripts');
  const resultPath = path.join(fixtureRoot, 'result.json');
  const bunLogPath = path.join(fixtureRoot, 'bun.jsonl');
  const claudeLogPath = path.join(fixtureRoot, 'claude.jsonl');
  const watchdogLogPath = path.join(fixtureRoot, 'watchdog.jsonl');
  const profilePath = resolveTargetProfiles(homeDirectory).find(
    (target) => target.label === scenario.targetLabel
  )?.path;
  if (profilePath === undefined) throw new Error(`Missing target profile ${scenario.targetLabel}`);
  const commonDir = path.join(controlRoot, '.git');
  const gitShowTopLevel = scenario.controlRootMode === 'control-root' ? controlRoot : worktreeRoot;
  const watchdogPath = path.join(controlRoot, 'issues', '.scripts', 'issue-master-watchdog.ts');
  fs.mkdirSync(path.join(controlRoot, 'issues', '.scripts'), { recursive: true });
  fs.mkdirSync(worktreeRoot, { recursive: true });
  fs.mkdirSync(scriptDirectory, { recursive: true });
  writeTextFile(path.join(controlRoot, 'issues', 'config.yaml'), 'routing: {}\n');
  if (scenario.includeWatchdogScript) writeTextFile(watchdogPath, renderWatchdogFixtureScript());
  writeTextFile(profilePath, renderIssueMasterManagedBlock('\r\n'));
  const scenarioScriptPath = path.join(scriptDirectory, 'scenario.ps1');
  writeTextFile(scenarioScriptPath, managedWrapperScenarioScript(profilePath, resultPath, scenario));
  const result = runSpawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scenarioScriptPath], {
    cwd: scenarioWorkingDirectory(scenario.controlRootMode, controlRoot, worktreeRoot),
    encoding: 'utf8',
    env: {
      ...process.env,
      FIXTURE_BUN_LOG: bunLogPath,
      FIXTURE_CLAUDE_EXIT: String(scenario.claudeExitCode),
      FIXTURE_CLAUDE_LOG: claudeLogPath,
      FIXTURE_GIT_COMMON_DIR: commonDir,
      FIXTURE_GIT_EXIT: '0',
      FIXTURE_GIT_SHOW_TOPLEVEL: gitShowTopLevel,
      FIXTURE_HERDR_EXIT: String(scenario.herdrExitCode),
      FIXTURE_HERDR_STDOUT: scenario.herdrStdout,
      FIXTURE_REAL_BUN_PATH: process.execPath,
      FIXTURE_WATCHDOG_EXIT: String(scenario.watchdogExitCode),
      FIXTURE_WATCHDOG_LOG: watchdogLogPath,
      FIXTURE_WATCHDOG_STDERR: scenario.watchdogStderr
    }
  });
  if (result.status !== 0) {
    throw new Error(
      `PowerShell scenario failed ${JSON.stringify({ target: scenario.targetLabel, functionName: scenario.functionName, status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' })}`
    );
  }
  return {
    bunRecords: readCommandLog(bunLogPath),
    claudeRecords: readCommandLog(claudeLogPath),
    data: JSON.parse(fs.readFileSync(resultPath, 'utf8')) as ManagedWrapperScenarioData,
    stderr: result.stderr ?? '',
    stdout: result.stdout ?? ''
  };
}

export function readStopHookSettingsContract(): {
  readonly args: readonly string[];
  readonly command: string;
  readonly timeoutSeconds: number;
} {
  const raw = fs.readFileSync(path.join(repoRootFromPayloadScript(), '.claude', 'settings.json'), 'utf8');
  const parsed = JSON.parse(raw) as {
    readonly hooks: {
      readonly Stop: readonly {
        readonly hooks: readonly {
          readonly args: readonly string[];
          readonly command: string;
          readonly timeout: number;
          readonly type: string;
        }[];
      }[];
    };
  };
  const hook = parsed.hooks.Stop[0].hooks[0];
  return { args: hook.args, command: hook.command, timeoutSeconds: hook.timeout };
}

export async function assertInstallRejects(
  seedBytes: Uint8Array,
  expectedSnippet: string,
  targetIndex = 0
): Promise<void> {
  const targets = resolveTargetProfiles('C:\\Users\\fixture');
  const validBytes = encodeProfileText(renderAllManagedBlocks('\n', 'powershell'), 'utf8');
  const context = createFixtureContext(
    targets.map((target, index) => ({
      path: target.path,
      content: index === targetIndex ? seedBytes : validBytes
    }))
  );
  try {
    await installProfiles(context.effects);
    throw new Error(`Expected install failure containing ${expectedSnippet}`);
  } catch (error) {
    assert(error instanceof ProfileInstallError, 'expected profile install error');
    assertIncludes(error.message, expectedSnippet, 'expected rejection detail');
    assert(
      context.operations.filter((operation) => operation.kind === 'writeFile' || operation.kind === 'rename').length ===
        0,
      'expected zero writes on rejection'
    );
  }
}
