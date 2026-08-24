import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { renameAtomic } from '../atomic-rename';

export const NUDGE_BEGIN_MARKER = '# >>> nudge (managed by install-nudge-profile.ts) >>>';
export const NUDGE_END_MARKER = '# <<< nudge (managed by install-nudge-profile.ts) <<<';
export const ISSUE_MASTER_BEGIN_MARKER = '# >>> issue-master (managed by install-nudge-profile.ts) >>>';
export const ISSUE_MASTER_END_MARKER = '# <<< issue-master (managed by install-nudge-profile.ts) <<<';
export const ISSUESYNC_BEGIN_MARKER = '# >>> issuesync (managed by install-nudge-profile.ts) >>>';
export const ISSUESYNC_END_MARKER = '# <<< issuesync (managed by install-nudge-profile.ts) <<<';
export const FIXER_BEGIN_MARKER = '# >>> fixer (managed by install-nudge-profile.ts) >>>';
export const FIXER_END_MARKER = '# <<< fixer (managed by install-nudge-profile.ts) <<<';
const WARNING_LINE = '# WARNING: edits inside this block are replaced by install-nudge-profile.ts.';
export const DEPLOYED_SYNC_SCRIPT_SEGMENTS: readonly string[] = [
  '.claude',
  'skills',
  'init-issues',
  'scripts',
  'sync-payload.ts'
];

export const EXPECTED_NUDGE_BLOCK_LF = `${NUDGE_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
function nudge {
    $script = @(Get-Item 'issues\\.scripts\\nudge-pane.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName @args }
    else { Write-Error "No nudge-pane.ts found under $PWD; run nudge from the root of a repo with an initialized issues folder." }
}
# <<< nudge (managed by install-nudge-profile.ts) <<<
`;

const TAB_LABEL_COMMAND =
  'const [tabId] = Bun.argv.slice(2); const data = JSON.parse(await new Response(Bun.stdin.stream()).text()); const tabs = data.result.tabs.filter((tab) => tab.tab_id === tabId); if (tabs.length !== 1) { console.error("expected exactly one caller tab, found " + tabs.length); process.exit(1); } console.log(tabs[0].label);';

export const EXPECTED_ISSUE_MASTER_BLOCK_LF = `${ISSUE_MASTER_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
function im {
    if ($env:HERDR_ENV -ne '1') { Write-Error 'im: HERDR_ENV=1 is required.'; return }
    if (-not $env:HERDR_WORKSPACE_ID -or -not $env:HERDR_TAB_ID -or -not $env:HERDR_PANE_ID) { Write-Error 'im: HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID are required.'; return }
    $tabList = herdr tab list --workspace $env:HERDR_WORKSPACE_ID
    if ($LASTEXITCODE -ne 0) { Write-Error 'im: herdr tab list failed to resolve the caller tab.'; return }
    $tabLabel = $tabList | bun -e '${TAB_LABEL_COMMAND}' -- $env:HERDR_TAB_ID
    if ($LASTEXITCODE -ne 0) { Write-Error 'im: failed to parse herdr tab list output.'; return }
    if ($tabLabel -cne 'ISSUE-MASTER') { Write-Error 'im: current Herdr tab must be labeled ISSUE-MASTER.'; return }
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'im: git rev-parse --show-toplevel failed; run im from the root of an initialized repo.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'im: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "im: run im from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "im: no issues\\config.yaml under $controlRoot; run im from the root of an initialized repo."; return }
    claude --model claude-fable-5 --effort medium @args
}

function imwatch {
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'imwatch: git rev-parse --show-toplevel failed; run imwatch from the root of an initialized repo.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'imwatch: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "imwatch: run imwatch from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "imwatch: no issues\\config.yaml under $controlRoot; run imwatch from the root of an initialized repo."; return }
    $script = @(Get-Item (Join-Path $controlRoot 'issues\\.scripts\\issue-master-watchdog.ts') -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName --operator-shell-owner }
    else { Write-Error "No issue-master-watchdog.ts found under $controlRoot\\issues\\.scripts; run imwatch from the root of a repo with an initialized issues folder." }
}
# <<< issue-master (managed by install-nudge-profile.ts) <<<
`;

export const EXPECTED_FIXER_BLOCK_LF = `${FIXER_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
function fixer {
    if ($env:HERDR_ENV -ne '1') { Write-Error 'fixer: HERDR_ENV=1 is required.'; return }
    if (-not $env:HERDR_WORKSPACE_ID -or -not $env:HERDR_TAB_ID -or -not $env:HERDR_PANE_ID) { Write-Error 'fixer: HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID are required.'; return }
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'fixer: git rev-parse --show-toplevel failed; run fixer from the root of the canonical repository.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'fixer: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "fixer: run fixer from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    $remoteLines = @(git remote get-url origin 2>$null)
    if ($LASTEXITCODE -ne 0 -or $remoteLines.Count -ne 1) { Write-Error 'fixer: git remote get-url origin failed; canonical origin is Tamdoma/tamdoma-issue-lifecycle.'; return }
    $remote = ([string]$remoteLines[0]).Trim().TrimEnd('/')
    if ($remote -match '(?i)\\.git$') { $remote = $remote.Substring(0, $remote.Length - 4) }
    if ($remote -notmatch '(?i)^(?:https://github\\.com/Tamdoma/tamdoma-issue-lifecycle|git@github\\.com:Tamdoma/tamdoma-issue-lifecycle|ssh://git@github\\.com/Tamdoma/tamdoma-issue-lifecycle)$') { Write-Error "fixer: origin must be Tamdoma/tamdoma-issue-lifecycle (normal HTTPS or SSH); got $remote."; return }
    $skillPath = Join-Path $controlRoot '.claude\\skills\\issue-lifecycle-fixer\\SKILL.md'
    if (-not (Test-Path -LiteralPath $skillPath -PathType Leaf)) { Write-Error "fixer: repo skill missing at $skillPath."; return }
    $validator = Join-Path $controlRoot 'issues\\.scripts\\submit-fixer-seed.ts'
    if (-not (Test-Path -LiteralPath $validator -PathType Leaf)) { Write-Error "fixer: owner validator missing at $validator."; return }
    bun $validator --validate-owner | Out-Null
    if ($LASTEXITCODE -ne 0) { Write-Error 'fixer: fresh Herdr snapshot did not validate this pane as the canonical FIXER owner.'; return }
    $watchdogScript = @(Get-Item (Join-Path $controlRoot 'issues\\.scripts\\fixer-watchdog.ts') -ErrorAction SilentlyContinue)[0]
    if (-not $watchdogScript) { Write-Error "fixer: fixer-watchdog.ts missing under $controlRoot\\issues\\.scripts."; return }
    $fixerConfig = Join-Path $controlRoot 'issues\\run\\fixer\\self\\config.yaml'
    if (-not (Test-Path -LiteralPath $fixerConfig -PathType Leaf)) { Write-Error "fixer: FIXER config missing at $fixerConfig."; return }
    $watchdogRoot = Split-Path -Parent $fixerConfig
    $watchdogLock = Join-Path $watchdogRoot 'fixer.lock'
    $ownerCheck = 'const fs=require("node:fs");const file=process.argv[1];if(!fs.existsSync(file))process.exit(1);const owner=JSON.parse(fs.readFileSync(file,"utf8"));process.kill(owner.pid,0)'
    $ownerIsLive = {
        bun -e $ownerCheck $watchdogLock 2>$null
        return $LASTEXITCODE -eq 0
    }
    if (-not (& $ownerIsLive)) {
        $stdoutLog = Join-Path $watchdogRoot 'watchdog.stdout.log'
        $stderrLog = Join-Path $watchdogRoot 'watchdog.stderr.log'
        Start-Process -FilePath 'bun' -ArgumentList @($watchdogScript.FullName, '--config', $fixerConfig) -WorkingDirectory $controlRoot -WindowStyle Hidden -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog | Out-Null
        for ($attempt = 0; $attempt -lt 50 -and -not (& $ownerIsLive); $attempt += 1) { Start-Sleep -Milliseconds 100 }
    }
    if (-not (& $ownerIsLive)) { Write-Error "fixer: failed to establish the FIXER watchdog owner; inspect $stderrLog."; return }
    claude --model claude-fable-5 --effort medium '/issue-lifecycle-fixer' @args
}

# <<< fixer (managed by install-nudge-profile.ts) <<<
`;

export const EXPECTED_FIXER_BASH_BLOCK_LF = [
  FIXER_BEGIN_MARKER,
  WARNING_LINE,
  'fixer() {',
  '    if [ "${HERDR_ENV:-}" != "1" ]; then',
  '        echo "fixer: HERDR_ENV=1 is required." >&2',
  '        return 1',
  '    fi',
  '    if [ -z "${HERDR_WORKSPACE_ID:-}" ] || [ -z "${HERDR_TAB_ID:-}" ] || [ -z "${HERDR_PANE_ID:-}" ]; then',
  '        echo "fixer: HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID are required." >&2',
  '        return 1',
  '    fi',
  '    local currentRoot',
  '    if ! currentRoot="$(git rev-parse --show-toplevel 2>/dev/null)"; then',
  '        echo "fixer: git rev-parse --show-toplevel failed; run fixer from the root of the canonical repository." >&2',
  '        return 1',
  '    fi',
  '    local commonDir',
  '    if ! commonDir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)"; then',
  '        echo "fixer: git rev-parse --path-format=absolute --git-common-dir failed." >&2',
  '        return 1',
  '    fi',
  '    currentRoot="$(cd "$currentRoot" && pwd)"',
  '    local controlRoot',
  '    controlRoot="$(cd "$(dirname "$commonDir")" && pwd)"',
  '    if [ "$currentRoot" != "$controlRoot" ]; then',
  '        echo "fixer: run fixer from the initialized control-root checkout ($controlRoot), not a worktree." >&2',
  '        return 1',
  '    fi',
  '    local remote',
  '    if ! remote="$(git remote get-url origin 2>/dev/null)"; then',
  '        echo "fixer: git remote get-url origin failed; canonical origin is Tamdoma/tamdoma-issue-lifecycle." >&2',
  '        return 1',
  '    fi',
  '    remote="${remote%/}"',
  '    remote="${remote%.git}"',
  '    case "$remote" in',
  '        https://github.com/Tamdoma/tamdoma-issue-lifecycle|git@github.com:Tamdoma/tamdoma-issue-lifecycle|ssh://git@github.com/Tamdoma/tamdoma-issue-lifecycle) ;;',
  '        *)',
  '            echo "fixer: origin must be Tamdoma/tamdoma-issue-lifecycle (normal HTTPS or SSH); got $remote." >&2',
  '            return 1',
  '            ;;',
  '    esac',
  '    local skillPath="$controlRoot/.claude/skills/issue-lifecycle-fixer/SKILL.md"',
  '    if [ ! -f "$skillPath" ]; then',
  '        echo "fixer: repo skill missing at $skillPath." >&2',
  '        return 1',
  '    fi',
  '    local validator="$controlRoot/issues/.scripts/submit-fixer-seed.ts"',
  '    if [ ! -f "$validator" ]; then',
  '        echo "fixer: owner validator missing at $validator." >&2',
  '        return 1',
  '    fi',
  '    if ! bun "$validator" --validate-owner >/dev/null; then',
  '        echo "fixer: fresh Herdr snapshot did not validate this pane as the canonical FIXER owner." >&2',
  '        return 1',
  '    fi',
  '    local watchdogScript="$controlRoot/issues/.scripts/fixer-watchdog.ts"',
  '    if [ ! -f "$watchdogScript" ]; then',
  '        echo "fixer: fixer-watchdog.ts missing under $controlRoot/issues/.scripts." >&2',
  '        return 1',
  '    fi',
  '    local fixerConfig="$controlRoot/issues/run/fixer/self/config.yaml"',
  '    if [ ! -f "$fixerConfig" ]; then',
  '        echo "fixer: FIXER config missing at $fixerConfig." >&2',
  '        return 1',
  '    fi',
  '    local watchdogLock="$(dirname "$fixerConfig")/fixer.lock"',
  '    local ownerCheck=\'const fs=require("node:fs");const file=process.argv[1];if(!fs.existsSync(file))process.exit(1);const owner=JSON.parse(fs.readFileSync(file,"utf8"));process.kill(owner.pid,0)\'',
  '    if ! bun -e "$ownerCheck" "$watchdogLock"; then',
  '        local watchdogRoot="$(dirname "$fixerConfig")"',
  '        bun "$watchdogScript" --config "$fixerConfig" >"$watchdogRoot/watchdog.stdout.log" 2>"$watchdogRoot/watchdog.stderr.log" &',
  '        local ownerReady=0',
  '        local attempt',
  '        for ((attempt = 0; attempt < 50; attempt += 1)); do',
  '            if bun -e "$ownerCheck" "$watchdogLock"; then ownerReady=1; break; fi',
  '            sleep 0.1',
  '        done',
  '        if [ "$ownerReady" -ne 1 ]; then',
  '            echo "fixer: failed to establish the FIXER watchdog owner; inspect $watchdogRoot/watchdog.stderr.log." >&2',
  '            return 1',
  '        fi',
  '    fi',
  '    claude --model claude-fable-5 --effort medium "/issue-lifecycle-fixer" "$@"',
  '}',
  '# <<< fixer (managed by install-nudge-profile.ts) <<<',
  ''
].join('\n');

export const CURRENT_PROFILE_BODY = `function orch {
    $script = @(Get-Item 'issues\\.scripts\\pair-orchestrator.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName watch --operator-shell-owner }
    else { Write-Error "No pair-orchestrator.ts found under $PWD; run orch from the root of a repo with an initialized issues folder." }
}

function ship {
    $script = @(Get-Item 'issues\\.scripts\\merge-drain.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName release }
    else { Write-Error "No merge-drain.ts found under $PWD; run ship from the root of a repo with an initialized issues folder." }
}
`;

export interface FileSystemEffects {
  readonly homeDirectory: string;
  readonly platform: NodeJS.Platform;
  readFile(targetPath: string): Promise<Uint8Array | null>;
  ensureDirectory(directoryPath: string): Promise<void>;
  writeFile(targetPath: string, content: Uint8Array): Promise<void>;
  rename(fromPath: string, toPath: string): Promise<void>;
  writeStdout(line: string): void;
  writeStderr(line: string): void;
}

export interface TargetProfile {
  readonly label: string;
  readonly path: string;
  readonly shell: ProfileShell;
}

export interface InstallResult {
  readonly label: string;
  readonly path: string;
  readonly status: 'updated' | 'unchanged';
}

export interface ExistingProfile {
  readonly kind: 'existing';
  readonly raw: Uint8Array;
  readonly text: string;
  readonly encoding: EncodingKind;
  readonly newline: NewlineStyle;
}

export interface MissingProfile {
  readonly kind: 'missing';
  readonly encoding: 'utf8';
  readonly newline: '\n';
}

export interface ManagedRange {
  readonly start: number;
  readonly end: number;
}

export interface ManagedBlockDefinition {
  readonly label: string;
  readonly beginMarker: string;
  readonly endMarker: string;
  readonly renderers: Partial<Record<ProfileShell, (newline: NewlineStyle) => string>>;
}

export interface ProfileRenderContext {
  readonly profilePath: string;
  readonly newline: NewlineStyle;
  readonly shell: ProfileShell;
}

export interface SeedFile {
  readonly path: string;
  readonly content: Uint8Array;
}

export interface DecodeInput {
  readonly decoder: TextDecoder;
  readonly raw: Uint8Array;
  readonly profilePath: string;
  readonly reason: string;
}

export interface FixtureContext {
  readonly effects: FileSystemEffects;
  readonly files: Map<string, Uint8Array>;
  readonly operations: RecordedOperation[];
  readonly stdout: string[];
  readonly stderr: string[];
}

export type CliMode = 'install' | 'help' | 'self-test' | 'usage-error';
export type ProfileShell = 'powershell' | 'bash';
export type EncodingKind = 'utf8' | 'utf8-bom' | 'utf16le';
export type NewlineStyle = '\n' | '\r\n';
export type ProfileState = ExistingProfile | MissingProfile;

export type RecordedOperation =
  | { readonly kind: 'mkdir'; readonly path: string }
  | { readonly kind: 'writeFile'; readonly path: string; readonly size: number }
  | { readonly kind: 'rename'; readonly fromPath: string; readonly toPath: string };

export class ProfileInstallError extends Error {
  readonly profilePath: string;

  constructor(profilePath: string, message: string) {
    super(message);
    this.name = new.target.name;
    this.profilePath = profilePath;
  }
}

export class UnsupportedEncodingError extends ProfileInstallError {
  constructor(profilePath: string, reason: string) {
    super(profilePath, `Unsupported profile encoding ${JSON.stringify({ path: profilePath, reason })}`);
  }
}

export class MarkerValidationError extends ProfileInstallError {
  constructor(profilePath: string, label: string, reason: string) {
    super(profilePath, `Invalid managed ${label} markers ${JSON.stringify({ path: profilePath, reason })}`);
  }
}

export class FileMutationError extends ProfileInstallError {
  constructor(profilePath: string, operation: string, cause: Error, tempPath?: string) {
    super(
      profilePath,
      `Profile update failed ${JSON.stringify({ path: profilePath, operation, tempPath, cause: cause.message })}`
    );
  }
}

export class ActivationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class RepoContractError extends ActivationError {
  constructor(configPath: string) {
    super(
      `install-nudge-profile.ts requires an initialized repo ${JSON.stringify({ missing: configPath, remedy: 'run from the root of an initialized repo' })}`
    );
  }
}

export class UnsupportedPlatformError extends ActivationError {
  constructor(platform: NodeJS.Platform) {
    super(
      `Unsupported platform for the managed PowerShell profile ${JSON.stringify({ platform, supported: 'win32' })}`
    );
  }
}

export function createNodeEffects(): FileSystemEffects {
  return {
    homeDirectory: os.homedir(),
    platform: process.platform,
    readFile: async (targetPath: string): Promise<Uint8Array | null> => {
      try {
        return await fs.promises.readFile(targetPath);
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
        throw error;
      }
    },
    ensureDirectory: async (directoryPath: string): Promise<void> => {
      await fs.promises.mkdir(directoryPath, { recursive: true });
    },
    writeFile: async (targetPath: string, content: Uint8Array): Promise<void> => {
      await fs.promises.writeFile(targetPath, content);
    },
    rename: async (fromPath: string, toPath: string): Promise<void> => {
      await renameAtomic(fromPath, toPath);
    },
    writeStdout: (line: string): void => {
      console.log(line);
    },
    writeStderr: (line: string): void => {
      console.error(line);
    }
  };
}

export function parseCliMode(argv: readonly string[]): CliMode {
  if (argv.length === 0) return 'install';
  if (argv.length === 1 && argv[0] === '--help') return 'help';
  if (argv.length === 1 && argv[0] === '--self-test') return 'self-test';
  return 'usage-error';
}

export function usageText(): string {
  return 'Usage: install-nudge-profile.ts [--help | --self-test]';
}

export function renderHelp(): string {
  return [
    usageText(),
    '',
    'Install the managed shell blocks into:',
    '  ~/Documents/PowerShell/profile.ps1        (nudge, issue-master, issuesync, fixer)',
    '  ~/Documents/WindowsPowerShell/profile.ps1 (nudge, issue-master, issuesync, fixer)',
    '  ~/.bashrc                                 (issuesync, fixer)',
    '',
    'The managed blocks resolve issues\\.scripts\\nudge-pane.ts,',
    'issues\\.scripts\\issue-master-watchdog.ts, and issues\\.scripts\\fixer-watchdog.ts',
    'from the repo control root, install nudge plus the issue-master im/imwatch',
    'and the fixer wrapper, and install issuesync,',
    "which refreshes the control root's stamped issues\\.scripts from the deployed",
    '~/.claude payload. They replace only their marker-bounded blocks, preserve',
    'UTF-8/UTF-16LE BOM and LF/CRLF when a profile already exists, and never',
    'rewrite orch, ship, or unrelated bytes.',
    '',
    'Run without arguments from the root of an initialized repo. Install mode first',
    "stamps the issue-master entries into that repo's .claude/settings.json when its",
    'issues/config.yaml carries an orchestrator block, then installs the profile blocks.',
    'A missing issues/config.yaml, a divergent managed settings entry, or an unsupported',
    'platform fails loudly instead of skipping.'
  ].join('\n');
}

export function resolveTargetProfiles(homeDirectory: string): readonly TargetProfile[] {
  return [
    {
      label: 'PS7',
      path: path.join(homeDirectory, 'Documents', 'PowerShell', 'profile.ps1'),
      shell: 'powershell'
    },
    {
      label: 'Windows PowerShell',
      path: path.join(homeDirectory, 'Documents', 'WindowsPowerShell', 'profile.ps1'),
      shell: 'powershell'
    },
    {
      label: 'Git Bash',
      path: path.join(homeDirectory, '.bashrc'),
      shell: 'bash'
    }
  ];
}

export function renderNudgeManagedBlock(newline: NewlineStyle): string {
  return [
    NUDGE_BEGIN_MARKER,
    WARNING_LINE,
    'function nudge {',
    "    $script = @(Get-Item 'issues\\.scripts\\nudge-pane.ts' -ErrorAction SilentlyContinue)[0]",
    '    if ($script) { bun $script.FullName @args }',
    '    else { Write-Error "No nudge-pane.ts found under $PWD; run nudge from the root of a repo with an initialized issues folder." }',
    '}',
    NUDGE_END_MARKER,
    ''
  ].join(newline);
}

export function renderIssueMasterManagedBlock(newline: NewlineStyle): string {
  return EXPECTED_ISSUE_MASTER_BLOCK_LF.replace(/\n/g, newline);
}

export function renderFixerManagedBlock(newline: NewlineStyle): string {
  return EXPECTED_FIXER_BLOCK_LF.replace(/\n/g, newline);
}

export function renderFixerBashManagedBlock(newline: NewlineStyle): string {
  return EXPECTED_FIXER_BASH_BLOCK_LF.replace(/\n/g, newline);
}

export function renderIssuesyncPowerShellBlock(newline: NewlineStyle): string {
  return [
    ISSUESYNC_BEGIN_MARKER,
    WARNING_LINE,
    'function issuesync {',
    '    $currentRoot = git rev-parse --show-toplevel 2>$null',
    "    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo.'; return }",
    '    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null',
    "    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'issuesync: git rev-parse --path-format=absolute --git-common-dir failed.'; return }",
    '    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path',
    '    $repoRoot = (Resolve-Path $currentRoot).Path',
    '    if ($repoRoot -ne $controlRoot) { Write-Error "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree."; return }',
    '    if (-not (Test-Path (Join-Path $controlRoot \'issues\\config.yaml\'))) { Write-Error "issuesync: no issues\\config.yaml under $controlRoot; run issuesync from the root of an initialized repo."; return }',
    "    $syncScript = Join-Path $HOME '.claude\\skills\\init-issues\\scripts\\sync-payload.ts'",
    '    if (-not (Test-Path $syncScript)) { Write-Error "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout."; return }',
    '    bun $syncScript payload-refresh --into $controlRoot',
    '}',
    ISSUESYNC_END_MARKER,
    ''
  ].join(newline);
}

export function renderIssuesyncBashBlock(newline: NewlineStyle): string {
  return [
    ISSUESYNC_BEGIN_MARKER,
    WARNING_LINE,
    'issuesync() {',
    '    if ! command -v bun >/dev/null 2>&1; then',
    '        echo "issuesync: bun is not on PATH; install bun before running issuesync." >&2',
    '        return 1',
    '    fi',
    '    local currentRoot',
    '    currentRoot="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo." >&2; return 1; }',
    '    local commonDir',
    '    commonDir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "issuesync: git rev-parse --path-format=absolute --git-common-dir failed." >&2; return 1; }',
    '    local controlRoot',
    '    currentRoot="$(cd "$currentRoot" && pwd)"',
    '    controlRoot="$(cd "$(dirname "$commonDir")" && pwd)"',
    '    if [ "$currentRoot" != "$controlRoot" ]; then',
    '        echo "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree." >&2',
    '        return 1',
    '    fi',
    '    if [ ! -f "$controlRoot/issues/config.yaml" ]; then',
    '        echo "issuesync: no issues/config.yaml under $controlRoot; run issuesync from the root of an initialized repo." >&2',
    '        return 1',
    '    fi',
    '    local syncScript="$HOME/.claude/skills/init-issues/scripts/sync-payload.ts"',
    '    if [ ! -f "$syncScript" ]; then',
    '        echo "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout." >&2',
    '        return 1',
    '    fi',
    '    bun "$syncScript" payload-refresh --into "$controlRoot"',
    '}',
    ISSUESYNC_END_MARKER,
    ''
  ].join(newline);
}
