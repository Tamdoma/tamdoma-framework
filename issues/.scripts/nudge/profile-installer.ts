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
function fx {
    if ($env:HERDR_ENV -ne '1') { Write-Error 'fx: HERDR_ENV=1 is required.'; return }
    if (-not $env:HERDR_WORKSPACE_ID -or -not $env:HERDR_TAB_ID -or -not $env:HERDR_PANE_ID) { Write-Error 'fx: HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID are required.'; return }
    $tabList = herdr tab list --workspace $env:HERDR_WORKSPACE_ID
    if ($LASTEXITCODE -ne 0) { Write-Error 'fx: herdr tab list failed to resolve the caller tab.'; return }
    $tabLabel = $tabList | bun -e '${TAB_LABEL_COMMAND}' -- $env:HERDR_TAB_ID
    if ($LASTEXITCODE -ne 0) { Write-Error 'fx: failed to parse herdr tab list output.'; return }
    if ($tabLabel -cne 'FIXER') { Write-Error 'fx: current Herdr tab must be labeled FIXER.'; return }
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'fx: git rev-parse --show-toplevel failed; run fx from the root of an initialized repo.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'fx: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "fx: run fx from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "fx: no issues\\config.yaml under $controlRoot; run fx from the root of an initialized repo."; return }
    claude --model claude-fable-5 --effort medium 'Read issues/continuity/FIXER-HANDOFF.md before continuing FIXER supervision.' @args
}

function fxwatch {
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'fxwatch: git rev-parse --show-toplevel failed; run fxwatch from the root of an initialized repo.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'fxwatch: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "fxwatch: run fxwatch from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "fxwatch: no issues\\config.yaml under $controlRoot; run fxwatch from the root of an initialized repo."; return }
    $script = @(Get-Item (Join-Path $controlRoot 'issues\\.scripts\\fixer-watchdog.ts') -ErrorAction SilentlyContinue)[0]
    if (-not $script) { Write-Error "No fixer-watchdog.ts found under $controlRoot\\issues\\.scripts; run fxwatch from the root of a repo with an initialized issues folder."; return }
    $fixerConfig = Join-Path $controlRoot 'issues\\run\\fixer\\self\\config.yaml'
    if (-not (Test-Path $fixerConfig)) { Write-Error "fxwatch: no FIXER pane config at $fixerConfig; author the pane list there (see issues/.scripts/fixer/config-codec.ts) before arming the watchdog."; return }
    bun $script.FullName --config $fixerConfig
}
# <<< fixer (managed by install-nudge-profile.ts) <<<
`;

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
    '  ~/.bashrc                                 (issuesync)',
    '',
    'The managed blocks resolve issues\\.scripts\\nudge-pane.ts,',
    'issues\\.scripts\\issue-master-watchdog.ts, and issues\\.scripts\\fixer-watchdog.ts',
    'from the repo control root, install nudge plus the issue-master im/imwatch',
    'and fixer fx/fxwatch wrappers, and install issuesync,',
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
