#!/usr/bin/env bun
// @bun
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: (newValue) => all[name] = () => newValue
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);

// issues/.scripts/atomic-rename.ts
import * as fs from "fs";
function isTransientRenameError(error) {
  const code = error.code;
  return code === "EPERM" || code === "EACCES";
}
function renameExhausted(from, to, attempts, lastError) {
  return new Error(`atomic rename failed after ${attempts} attempts: ${from} -> ${to}`, { cause: lastError });
}
function renameAtomicSync(from, to, effects) {
  const applied = { rename: fs.renameSync, sleep: Bun.sleepSync, ...effects };
  for (let attempt = 1;; attempt += 1) {
    try {
      applied.rename(from, to);
      return;
    } catch (error) {
      if (!isTransientRenameError(error))
        throw error;
      if (attempt >= RENAME_ATTEMPTS)
        throw renameExhausted(from, to, attempt, error);
      applied.sleep(RENAME_BACKOFF_MS * attempt);
    }
  }
}
async function renameAtomic(from, to, effects) {
  const applied = { rename: fs.promises.rename, sleep: Bun.sleep, ...effects };
  for (let attempt = 1;; attempt += 1) {
    try {
      await applied.rename(from, to);
      return;
    } catch (error) {
      if (!isTransientRenameError(error))
        throw error;
      if (attempt >= RENAME_ATTEMPTS)
        throw renameExhausted(from, to, attempt, error);
      await applied.sleep(RENAME_BACKOFF_MS * attempt);
    }
  }
}
var RENAME_ATTEMPTS = 5, RENAME_BACKOFF_MS = 40;
var init_atomic_rename = () => {};

// issues/.scripts/nudge/profile-installer.ts
import * as fs2 from "fs";
import * as os from "os";
import * as path from "path";
function createNodeEffects() {
  return {
    homeDirectory: os.homedir(),
    platform: process.platform,
    readFile: async (targetPath) => {
      try {
        return await fs2.promises.readFile(targetPath);
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "ENOENT")
          return null;
        throw error;
      }
    },
    ensureDirectory: async (directoryPath) => {
      await fs2.promises.mkdir(directoryPath, { recursive: true });
    },
    writeFile: async (targetPath, content) => {
      await fs2.promises.writeFile(targetPath, content);
    },
    rename: async (fromPath, toPath) => {
      await renameAtomic(fromPath, toPath);
    },
    writeStdout: (line) => {
      console.log(line);
    },
    writeStderr: (line) => {
      console.error(line);
    }
  };
}
function parseCliMode(argv) {
  if (argv.length === 0)
    return "install";
  if (argv.length === 1 && argv[0] === "--help")
    return "help";
  if (argv.length === 1 && argv[0] === "--self-test")
    return "self-test";
  return "usage-error";
}
function usageText() {
  return "Usage: install-nudge-profile.ts [--help | --self-test]";
}
function renderHelp() {
  return [
    usageText(),
    "",
    "Install the managed shell blocks into:",
    "  ~/Documents/PowerShell/profile.ps1        (nudge, issue-master, issuesync, fixer)",
    "  ~/Documents/WindowsPowerShell/profile.ps1 (nudge, issue-master, issuesync, fixer)",
    "  ~/.bashrc                                 (issuesync, fixer)",
    "",
    "The managed blocks resolve issues\\.scripts\\nudge-pane.ts,",
    "issues\\.scripts\\issue-master-watchdog.ts, and issues\\.scripts\\fixer-watchdog.ts",
    "from the repo control root, install nudge plus the issue-master im/imwatch",
    "and the fixer wrapper, and install issuesync,",
    "which refreshes the control root's stamped issues\\.scripts from the deployed",
    "~/.claude payload. They replace only their marker-bounded blocks, preserve",
    "UTF-8/UTF-16LE BOM and LF/CRLF when a profile already exists, and never",
    "rewrite orch, ship, or unrelated bytes.",
    "",
    "Run without arguments from the root of an initialized repo. Install mode first",
    "stamps the issue-master entries into that repo's .claude/settings.json when its",
    "issues/config.yaml carries an orchestrator block, then installs the profile blocks.",
    "A missing issues/config.yaml, a divergent managed settings entry, or an unsupported",
    "platform fails loudly instead of skipping."
  ].join(`
`);
}
function resolveTargetProfiles(homeDirectory) {
  return [
    {
      label: "PS7",
      path: path.join(homeDirectory, "Documents", "PowerShell", "profile.ps1"),
      shell: "powershell"
    },
    {
      label: "Windows PowerShell",
      path: path.join(homeDirectory, "Documents", "WindowsPowerShell", "profile.ps1"),
      shell: "powershell"
    },
    {
      label: "Git Bash",
      path: path.join(homeDirectory, ".bashrc"),
      shell: "bash"
    }
  ];
}
function renderNudgeManagedBlock(newline) {
  return [
    NUDGE_BEGIN_MARKER,
    WARNING_LINE,
    "function nudge {",
    "    $script = @(Get-Item 'issues\\.scripts\\nudge-pane.ts' -ErrorAction SilentlyContinue)[0]",
    "    if ($script) { bun $script.FullName @args }",
    '    else { Write-Error "No nudge-pane.ts found under $PWD; run nudge from the root of a repo with an initialized issues folder." }',
    "}",
    NUDGE_END_MARKER,
    ""
  ].join(newline);
}
function renderIssueMasterManagedBlock(newline) {
  return EXPECTED_ISSUE_MASTER_BLOCK_LF.replace(/\n/g, newline);
}
function renderFixerManagedBlock(newline) {
  return EXPECTED_FIXER_BLOCK_LF.replace(/\n/g, newline);
}
function renderFixerBashManagedBlock(newline) {
  return EXPECTED_FIXER_BASH_BLOCK_LF.replace(/\n/g, newline);
}
function renderIssuesyncPowerShellBlock(newline) {
  return [
    ISSUESYNC_BEGIN_MARKER,
    WARNING_LINE,
    "function issuesync {",
    "    $currentRoot = git rev-parse --show-toplevel 2>$null",
    "    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo.'; return }",
    "    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null",
    "    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'issuesync: git rev-parse --path-format=absolute --git-common-dir failed.'; return }",
    "    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path",
    "    $repoRoot = (Resolve-Path $currentRoot).Path",
    '    if ($repoRoot -ne $controlRoot) { Write-Error "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree."; return }',
    `    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "issuesync: no issues\\config.yaml under $controlRoot; run issuesync from the root of an initialized repo."; return }`,
    "    $syncScript = Join-Path $HOME '.claude\\skills\\init-issues\\scripts\\sync-payload.ts'",
    '    if (-not (Test-Path $syncScript)) { Write-Error "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout."; return }',
    "    bun $syncScript payload-refresh --into $controlRoot",
    "}",
    ISSUESYNC_END_MARKER,
    ""
  ].join(newline);
}
function renderIssuesyncBashBlock(newline) {
  return [
    ISSUESYNC_BEGIN_MARKER,
    WARNING_LINE,
    "issuesync() {",
    "    if ! command -v bun >/dev/null 2>&1; then",
    '        echo "issuesync: bun is not on PATH; install bun before running issuesync." >&2',
    "        return 1",
    "    fi",
    "    local currentRoot",
    '    currentRoot="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo." >&2; return 1; }',
    "    local commonDir",
    '    commonDir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "issuesync: git rev-parse --path-format=absolute --git-common-dir failed." >&2; return 1; }',
    "    local controlRoot",
    '    currentRoot="$(cd "$currentRoot" && pwd)"',
    '    controlRoot="$(cd "$(dirname "$commonDir")" && pwd)"',
    '    if [ "$currentRoot" != "$controlRoot" ]; then',
    '        echo "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree." >&2',
    "        return 1",
    "    fi",
    '    if [ ! -f "$controlRoot/issues/config.yaml" ]; then',
    '        echo "issuesync: no issues/config.yaml under $controlRoot; run issuesync from the root of an initialized repo." >&2',
    "        return 1",
    "    fi",
    '    local syncScript="$HOME/.claude/skills/init-issues/scripts/sync-payload.ts"',
    '    if [ ! -f "$syncScript" ]; then',
    '        echo "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout." >&2',
    "        return 1",
    "    fi",
    '    bun "$syncScript" payload-refresh --into "$controlRoot"',
    "}",
    ISSUESYNC_END_MARKER,
    ""
  ].join(newline);
}
var NUDGE_BEGIN_MARKER = "# >>> nudge (managed by install-nudge-profile.ts) >>>", NUDGE_END_MARKER = "# <<< nudge (managed by install-nudge-profile.ts) <<<", ISSUE_MASTER_BEGIN_MARKER = "# >>> issue-master (managed by install-nudge-profile.ts) >>>", ISSUE_MASTER_END_MARKER = "# <<< issue-master (managed by install-nudge-profile.ts) <<<", ISSUESYNC_BEGIN_MARKER = "# >>> issuesync (managed by install-nudge-profile.ts) >>>", ISSUESYNC_END_MARKER = "# <<< issuesync (managed by install-nudge-profile.ts) <<<", FIXER_BEGIN_MARKER = "# >>> fixer (managed by install-nudge-profile.ts) >>>", FIXER_END_MARKER = "# <<< fixer (managed by install-nudge-profile.ts) <<<", WARNING_LINE = "# WARNING: edits inside this block are replaced by install-nudge-profile.ts.", DEPLOYED_SYNC_SCRIPT_SEGMENTS, EXPECTED_NUDGE_BLOCK_LF, TAB_LABEL_COMMAND = 'const [tabId] = Bun.argv.slice(2); const data = JSON.parse(await new Response(Bun.stdin.stream()).text()); const tabs = data.result.tabs.filter((tab) => tab.tab_id === tabId); if (tabs.length !== 1) { console.error("expected exactly one caller tab, found " + tabs.length); process.exit(1); } console.log(tabs[0].label);', EXPECTED_ISSUE_MASTER_BLOCK_LF, EXPECTED_FIXER_BLOCK_LF, EXPECTED_FIXER_BASH_BLOCK_LF, CURRENT_PROFILE_BODY = `function orch {
    $script = @(Get-Item 'issues\\.scripts\\pair-orchestrator.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName watch --operator-shell-owner }
    else { Write-Error "No pair-orchestrator.ts found under $PWD; run orch from the root of a repo with an initialized issues folder." }
}

function ship {
    $script = @(Get-Item 'issues\\.scripts\\merge-drain.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName release }
    else { Write-Error "No merge-drain.ts found under $PWD; run ship from the root of a repo with an initialized issues folder." }
}
`, ProfileInstallError, UnsupportedEncodingError, MarkerValidationError, FileMutationError, ActivationError, RepoContractError, UnsupportedPlatformError;
var init_profile_installer = __esm(() => {
  init_atomic_rename();
  DEPLOYED_SYNC_SCRIPT_SEGMENTS = [
    ".claude",
    "skills",
    "init-issues",
    "scripts",
    "sync-payload.ts"
  ];
  EXPECTED_NUDGE_BLOCK_LF = `${NUDGE_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
function nudge {
    $script = @(Get-Item 'issues\\.scripts\\nudge-pane.ts' -ErrorAction SilentlyContinue)[0]
    if ($script) { bun $script.FullName @args }
    else { Write-Error "No nudge-pane.ts found under $PWD; run nudge from the root of a repo with an initialized issues folder." }
}
# <<< nudge (managed by install-nudge-profile.ts) <<<
`;
  EXPECTED_ISSUE_MASTER_BLOCK_LF = `${ISSUE_MASTER_BEGIN_MARKER}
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
  EXPECTED_FIXER_BLOCK_LF = `${FIXER_BEGIN_MARKER}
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
  EXPECTED_FIXER_BASH_BLOCK_LF = [
    FIXER_BEGIN_MARKER,
    WARNING_LINE,
    "fixer() {",
    '    if [ "${HERDR_ENV:-}" != "1" ]; then',
    '        echo "fixer: HERDR_ENV=1 is required." >&2',
    "        return 1",
    "    fi",
    '    if [ -z "${HERDR_WORKSPACE_ID:-}" ] || [ -z "${HERDR_TAB_ID:-}" ] || [ -z "${HERDR_PANE_ID:-}" ]; then',
    '        echo "fixer: HERDR_WORKSPACE_ID, HERDR_TAB_ID, and HERDR_PANE_ID are required." >&2',
    "        return 1",
    "    fi",
    "    local currentRoot",
    '    if ! currentRoot="$(git rev-parse --show-toplevel 2>/dev/null)"; then',
    '        echo "fixer: git rev-parse --show-toplevel failed; run fixer from the root of the canonical repository." >&2',
    "        return 1",
    "    fi",
    "    local commonDir",
    '    if ! commonDir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)"; then',
    '        echo "fixer: git rev-parse --path-format=absolute --git-common-dir failed." >&2',
    "        return 1",
    "    fi",
    '    currentRoot="$(cd "$currentRoot" && pwd)"',
    "    local controlRoot",
    '    controlRoot="$(cd "$(dirname "$commonDir")" && pwd)"',
    '    if [ "$currentRoot" != "$controlRoot" ]; then',
    '        echo "fixer: run fixer from the initialized control-root checkout ($controlRoot), not a worktree." >&2',
    "        return 1",
    "    fi",
    "    local remote",
    '    if ! remote="$(git remote get-url origin 2>/dev/null)"; then',
    '        echo "fixer: git remote get-url origin failed; canonical origin is Tamdoma/tamdoma-issue-lifecycle." >&2',
    "        return 1",
    "    fi",
    '    remote="${remote%/}"',
    '    remote="${remote%.git}"',
    '    case "$remote" in',
    "        https://github.com/Tamdoma/tamdoma-issue-lifecycle|git@github.com:Tamdoma/tamdoma-issue-lifecycle|ssh://git@github.com/Tamdoma/tamdoma-issue-lifecycle) ;;",
    "        *)",
    '            echo "fixer: origin must be Tamdoma/tamdoma-issue-lifecycle (normal HTTPS or SSH); got $remote." >&2',
    "            return 1",
    "            ;;",
    "    esac",
    '    local skillPath="$controlRoot/.claude/skills/issue-lifecycle-fixer/SKILL.md"',
    '    if [ ! -f "$skillPath" ]; then',
    '        echo "fixer: repo skill missing at $skillPath." >&2',
    "        return 1",
    "    fi",
    '    local validator="$controlRoot/issues/.scripts/submit-fixer-seed.ts"',
    '    if [ ! -f "$validator" ]; then',
    '        echo "fixer: owner validator missing at $validator." >&2',
    "        return 1",
    "    fi",
    '    if ! bun "$validator" --validate-owner >/dev/null; then',
    '        echo "fixer: fresh Herdr snapshot did not validate this pane as the canonical FIXER owner." >&2',
    "        return 1",
    "    fi",
    '    local watchdogScript="$controlRoot/issues/.scripts/fixer-watchdog.ts"',
    '    if [ ! -f "$watchdogScript" ]; then',
    '        echo "fixer: fixer-watchdog.ts missing under $controlRoot/issues/.scripts." >&2',
    "        return 1",
    "    fi",
    '    local fixerConfig="$controlRoot/issues/run/fixer/self/config.yaml"',
    '    if [ ! -f "$fixerConfig" ]; then',
    '        echo "fixer: FIXER config missing at $fixerConfig." >&2',
    "        return 1",
    "    fi",
    '    local watchdogLock="$(dirname "$fixerConfig")/fixer.lock"',
    `    local ownerCheck='const fs=require("node:fs");const file=process.argv[1];if(!fs.existsSync(file))process.exit(1);const owner=JSON.parse(fs.readFileSync(file,"utf8"));process.kill(owner.pid,0)'`,
    '    if ! bun -e "$ownerCheck" "$watchdogLock"; then',
    '        local watchdogRoot="$(dirname "$fixerConfig")"',
    '        bun "$watchdogScript" --config "$fixerConfig" >"$watchdogRoot/watchdog.stdout.log" 2>"$watchdogRoot/watchdog.stderr.log" &',
    "        local ownerReady=0",
    "        local attempt",
    "        for ((attempt = 0; attempt < 50; attempt += 1)); do",
    '            if bun -e "$ownerCheck" "$watchdogLock"; then ownerReady=1; break; fi',
    "            sleep 0.1",
    "        done",
    '        if [ "$ownerReady" -ne 1 ]; then',
    '            echo "fixer: failed to establish the FIXER watchdog owner; inspect $watchdogRoot/watchdog.stderr.log." >&2',
    "            return 1",
    "        fi",
    "    fi",
    '    claude --model claude-fable-5 --effort medium "/issue-lifecycle-fixer" "$@"',
    "}",
    "# <<< fixer (managed by install-nudge-profile.ts) <<<",
    ""
  ].join(`
`);
  ProfileInstallError = class ProfileInstallError extends Error {
    profilePath;
    constructor(profilePath, message) {
      super(message);
      this.name = new.target.name;
      this.profilePath = profilePath;
    }
  };
  UnsupportedEncodingError = class UnsupportedEncodingError extends ProfileInstallError {
    constructor(profilePath, reason) {
      super(profilePath, `Unsupported profile encoding ${JSON.stringify({ path: profilePath, reason })}`);
    }
  };
  MarkerValidationError = class MarkerValidationError extends ProfileInstallError {
    constructor(profilePath, label, reason) {
      super(profilePath, `Invalid managed ${label} markers ${JSON.stringify({ path: profilePath, reason })}`);
    }
  };
  FileMutationError = class FileMutationError extends ProfileInstallError {
    constructor(profilePath, operation, cause, tempPath) {
      super(profilePath, `Profile update failed ${JSON.stringify({ path: profilePath, operation, tempPath, cause: cause.message })}`);
    }
  };
  ActivationError = class ActivationError extends Error {
    constructor(message) {
      super(message);
      this.name = new.target.name;
    }
  };
  RepoContractError = class RepoContractError extends ActivationError {
    constructor(configPath) {
      super(`install-nudge-profile.ts requires an initialized repo ${JSON.stringify({ missing: configPath, remedy: "run from the root of an initialized repo" })}`);
    }
  };
  UnsupportedPlatformError = class UnsupportedPlatformError extends ActivationError {
    constructor(platform) {
      super(`Unsupported platform for the managed PowerShell profile ${JSON.stringify({ platform, supported: "win32" })}`);
    }
  };
});

// issues/.scripts/node_modules/js-yaml/dist/js-yaml.mjs
function defineScalarTag(tagName, options) {
  return {
    tagName,
    nodeKind: "scalar",
    implicit: options.implicit ?? false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    implicitFirstChars: options.implicitFirstChars ?? null,
    resolve: options.resolve,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => String(data)),
    representTagName: options.representTagName ?? null
  };
}
function defineSequenceTag(tagName, options) {
  const carrierIsResult = options.finalize === undefined;
  return {
    tagName,
    nodeKind: "sequence",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addItem: options.addItem,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? null
  };
}
function defineMappingTag(tagName, options) {
  const carrierIsResult = options.finalize === undefined;
  return {
    tagName,
    nodeKind: "mapping",
    implicit: false,
    matchByTagPrefix: options.matchByTagPrefix ?? false,
    create: options.create,
    addPair: options.addPair,
    has: options.has,
    keys: options.keys,
    get: options.get,
    finalize: options.finalize ?? ((carrier) => carrier),
    carrierIsResult,
    identify: options.identify ?? null,
    represent: options.represent ?? ((data) => data),
    representTagName: options.representTagName ?? null
  };
}
function parseYamlInteger$2(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o"))
    return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$2(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN$1.test(source))
      return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN$1.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger$2(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function parseYamlInteger$1(source) {
  let value = source;
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0o"))
    return sign * parseInt(value.slice(2), 8);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_INTEGER_EXPLICIT_PATTERN.test(source))
      return NOT_RESOLVED;
  } else if (!YAML_INTEGER_IMPLICIT_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger$1(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function parseYamlInteger(source) {
  let value = source.replace(/_/g, "");
  let sign = 1;
  if (value[0] === "-" || value[0] === "+") {
    if (value[0] === "-")
      sign = -1;
    value = value.slice(1);
  }
  if (value.startsWith("0b"))
    return sign * parseInt(value.slice(2), 2);
  if (value.startsWith("0x"))
    return sign * parseInt(value.slice(2), 16);
  if (value.includes(":")) {
    let result = 0;
    for (const part of value.split(":"))
      result = result * 60 + Number(part);
    return sign * result;
  }
  if (value !== "0" && value[0] === "0")
    return sign * parseInt(value, 8);
  return sign * parseInt(value, 10);
}
function resolveYamlInteger(source) {
  if (!YAML_INTEGER_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = parseYamlInteger(source);
  return Number.isFinite(result) ? result : NOT_RESOLVED;
}
function resolveYamlFloat$2(source) {
  if (!YAML_FLOAT_PATTERN$1.test(source))
    return NOT_RESOLVED;
  let value = source.toLowerCase();
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0]))
    value = value.slice(1);
  if (value === ".inf")
    return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan")
    return NaN;
  const result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN$1.test(source))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat$2(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlFloat$1(source, isExplicit) {
  if (isExplicit) {
    if (!YAML_FLOAT_EXPLICIT_PATTERN.test(source))
      return NOT_RESOLVED;
    let value = source.toLowerCase();
    const sign = value[0] === "-" ? -1 : 1;
    if ("+-".includes(value[0]))
      value = value.slice(1);
    if (value === ".inf")
      return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    if (value === ".nan")
      return NaN;
    const result2 = sign * parseFloat(value);
    return Number.isFinite(result2) ? result2 : NOT_RESOLVED;
  }
  if (!YAML_FLOAT_IMPLICIT_PATTERN.test(source))
    return NOT_RESOLVED;
  const result = Number(source);
  if (Number.isFinite(result))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat$1(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlFloat(source) {
  if (!YAML_FLOAT_PATTERN.test(source))
    return NOT_RESOLVED;
  let value = source.toLowerCase().replace(/_/g, "");
  const sign = value[0] === "-" ? -1 : 1;
  if ("+-".includes(value[0]))
    value = value.slice(1);
  if (value === ".inf")
    return sign === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  if (value === ".nan")
    return NaN;
  let result = 0;
  if (value.includes(":")) {
    for (const part of value.split(":"))
      result = result * 60 + Number(part);
    result *= sign;
  } else
    result = sign * parseFloat(value);
  if (Number.isFinite(result) || YAML_FLOAT_SPECIAL_PATTERN.test(source))
    return result;
  return NOT_RESOLVED;
}
function representYamlFloat(object) {
  if (isNaN(object))
    return ".nan";
  if (object === Number.POSITIVE_INFINITY)
    return ".inf";
  if (object === Number.NEGATIVE_INFINITY)
    return "-.inf";
  if (Object.is(object, -0))
    return "-0.0";
  const result = object.toString(10);
  return /^[-+]?[0-9]+e/.test(result) ? result.replace("e", ".e") : result;
}
function resolveYamlBinary(source) {
  const input = source.replace(/\s/g, "");
  if (input.length % 4 !== 0 || !BASE64_PATTERN.test(input))
    return NOT_RESOLVED;
  const binary = atob(input);
  const result = new Uint8Array(binary.length);
  for (let index = 0;index < binary.length; index++)
    result[index] = binary.charCodeAt(index);
  return result;
}
function representYamlBinary(object) {
  let binary = "";
  for (let index = 0;index < object.length; index++)
    binary += String.fromCharCode(object[index]);
  return btoa(binary);
}
function resolveYamlTimestamp(source) {
  let match = YAML_DATE_REGEXP.exec(source);
  if (match === null)
    match = YAML_TIMESTAMP_REGEXP.exec(source);
  if (match === null)
    return NOT_RESOLVED;
  const year = +match[1];
  const month = +match[2] - 1;
  const day = +match[3];
  if (!match[4]) {
    const date2 = new Date(Date.UTC(year, month, day));
    if (date2.getUTCFullYear() !== year || date2.getUTCMonth() !== month || date2.getUTCDate() !== day)
      return NOT_RESOLVED;
    return date2;
  }
  const hour = +match[4];
  const minute = +match[5];
  const second = +match[6];
  let fraction = 0;
  if (hour > 23 || minute > 59 || second > 59)
    return NOT_RESOLVED;
  if (match[7]) {
    let value = match[7].slice(0, 3);
    while (value.length < 3)
      value += "0";
    fraction = +value;
  }
  const date = new Date(Date.UTC(year, month, day, hour, minute, second, fraction));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day)
    return NOT_RESOLVED;
  if (match[9]) {
    const offsetHour = +match[10];
    const offsetMinute = +(match[11] || 0);
    if (offsetHour > 23 || offsetMinute > 59)
      return NOT_RESOLVED;
    const offset = (offsetHour * 60 + offsetMinute) * 60000;
    date.setTime(date.getTime() - (match[9] === "-" ? -offset : offset));
  }
  return date;
}
function isPlainObject(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data))
    return false;
  const prototype = Object.getPrototypeOf(data);
  return prototype === null || prototype === Object.prototype;
}
function pick(object, keys) {
  const result = {};
  for (const key of keys)
    if (object[key] !== undefined)
      result[key] = object[key];
  return result;
}
function createTagDefinitionMap() {
  return {
    scalar: {},
    sequence: {},
    mapping: {}
  };
}
function createTagDefinitionListMap() {
  return {
    scalar: [],
    sequence: [],
    mapping: []
  };
}
function compileTags(tags) {
  const result = [];
  for (const tag of tags) {
    let index = result.length;
    for (let previousIndex = 0;previousIndex < result.length; previousIndex++) {
      const previous = result[previousIndex];
      if (previous.nodeKind === tag.nodeKind && previous.tagName === tag.tagName && previous.matchByTagPrefix === tag.matchByTagPrefix) {
        index = previousIndex;
        break;
      }
    }
    result[index] = tag;
  }
  return result;
}
function normalizeKey(key) {
  if (Array.isArray(key)) {
    const array = Array.prototype.slice.call(key);
    for (let index = 0;index < array.length; index++) {
      if (Array.isArray(array[index]))
        return null;
      if (typeof array[index] === "object" && Object.prototype.toString.call(array[index]) === "[object Object]")
        array[index] = "[object Object]";
    }
    return String(array);
  }
  if (typeof key === "object" && Object.prototype.toString.call(key) === "[object Object]")
    return "[object Object]";
  return String(key);
}
function getLine(buffer, lineStart, lineEnd, position, maxLineLength) {
  let head = "";
  let tail = "";
  const maxHalfLength = Math.floor(maxLineLength / 2) - 1;
  if (position - lineStart > maxHalfLength) {
    head = " ... ";
    lineStart = position - maxHalfLength + head.length;
  }
  if (lineEnd - position > maxHalfLength) {
    tail = " ...";
    lineEnd = position + maxHalfLength - tail.length;
  }
  return {
    str: head + buffer.slice(lineStart, lineEnd).replace(/\t/g, "\u2192") + tail,
    pos: position - lineStart + head.length
  };
}
function padStart(string, max) {
  return " ".repeat(Math.max(max - string.length, 0)) + string;
}
function makeSnippet(mark, options) {
  if (!mark.buffer)
    return null;
  const opts = {
    ...DEFAULT_SNIPPET_OPTIONS,
    ...options
  };
  const re = /\r?\n|\r|\0/g;
  const lineStarts = [0];
  const lineEnds = [];
  let match;
  let foundLineNo = -1;
  while (match = re.exec(mark.buffer)) {
    lineEnds.push(match.index);
    lineStarts.push(match.index + match[0].length);
    if (mark.position <= match.index && foundLineNo < 0)
      foundLineNo = lineStarts.length - 2;
  }
  if (foundLineNo < 0)
    foundLineNo = lineStarts.length - 1;
  let result = "";
  const lineNoLength = Math.min(mark.line + opts.linesAfter, lineEnds.length).toString().length;
  const maxLineLength = opts.maxLength - (opts.indent + lineNoLength + 3);
  for (let i = 1;i <= opts.linesBefore; i++) {
    if (foundLineNo - i < 0)
      break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo - i], lineEnds[foundLineNo - i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo - i]), maxLineLength);
    result = `${" ".repeat(opts.indent)}${padStart((mark.line - i + 1).toString(), lineNoLength)} | ${line2.str}
${result}`;
  }
  const line = getLine(mark.buffer, lineStarts[foundLineNo], lineEnds[foundLineNo], mark.position, maxLineLength);
  result += `${" ".repeat(opts.indent)}${padStart((mark.line + 1).toString(), lineNoLength)} | ${line.str}
`;
  result += `${"-".repeat(opts.indent + lineNoLength + 3 + line.pos)}^
`;
  for (let i = 1;i <= opts.linesAfter; i++) {
    if (foundLineNo + i >= lineEnds.length)
      break;
    const line2 = getLine(mark.buffer, lineStarts[foundLineNo + i], lineEnds[foundLineNo + i], mark.position - (lineStarts[foundLineNo] - lineStarts[foundLineNo + i]), maxLineLength);
    result += `${" ".repeat(opts.indent)}${padStart((mark.line + i + 1).toString(), lineNoLength)} | ${line2.str}
`;
  }
  return result.replace(/\n$/, "");
}
function formatError(exception, compact) {
  let where = "";
  if (!exception.mark)
    return exception.reason;
  if (exception.mark.name)
    where += `in "${exception.mark.name}" `;
  where += `(${exception.mark.line + 1}:${exception.mark.column + 1})`;
  if (!compact && exception.mark.snippet)
    where += `

${exception.mark.snippet}`;
  return `${exception.reason} ${where}`;
}
function throwErrorAt(source, position, message, filename = "") {
  let line = 0;
  let lineStart = 0;
  for (let index = 0;index < position; index++) {
    const ch = source.charCodeAt(index);
    if (ch === 10) {
      line++;
      lineStart = index + 1;
    } else if (ch === 13) {
      line++;
      if (source.charCodeAt(index + 1) === 10)
        index++;
      lineStart = index + 1;
    }
  }
  const mark = {
    name: filename,
    buffer: source,
    position,
    line,
    column: position - lineStart
  };
  mark.snippet = makeSnippet(mark);
  throw new YAMLException(message, mark);
}
function simpleEscapeSequence(c) {
  switch (c) {
    case 48:
      return "\x00";
    case 97:
      return "\x07";
    case 98:
      return "\b";
    case 116:
      return "\t";
    case 9:
      return "\t";
    case 110:
      return `
`;
    case 118:
      return "\v";
    case 102:
      return "\f";
    case 114:
      return "\r";
    case 101:
      return "\x1B";
    case 32:
      return " ";
    case 34:
      return '"';
    case 47:
      return "/";
    case 92:
      return "\\";
    case 78:
      return "\x85";
    case 95:
      return "\xA0";
    case 76:
      return "\u2028";
    case 80:
      return "\u2029";
    default:
      return "";
  }
}
function charFromCodepoint(c) {
  if (c <= 65535)
    return String.fromCharCode(c);
  return String.fromCharCode((c - 65536 >> 10) + 55296, (c - 65536 & 1023) + 56320);
}
function fromHexCode$1(c) {
  if (c >= 48 && c <= 57)
    return c - 48;
  return (c | 32) - 97 + 10;
}
function escapedHexLen$1(c) {
  if (c === 120)
    return 2;
  if (c === 117)
    return 4;
  return 8;
}
function skipFoldedBreaks(input, position, end) {
  let breaks = 0;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10) {
      breaks++;
      position++;
    } else if (ch === 13) {
      breaks++;
      position++;
      if (input.charCodeAt(position) === 10)
        position++;
    } else if (ch === 32 || ch === 9)
      position++;
    else
      break;
  }
  return {
    position,
    breaks
  };
}
function foldedBreaks(count) {
  if (count === 1)
    return " ";
  return `
`.repeat(count - 1);
}
function getPlainValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, captureEnd);
}
function getSingleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 39) {
      result += input.slice(captureStart, position) + "'";
      position += 2;
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getDoubleQuotedValue(input, start, end) {
  let result = "";
  let position = start;
  let captureStart = start;
  let captureEnd = start;
  while (position < end) {
    const ch = input.charCodeAt(position);
    if (ch === 92) {
      result += input.slice(captureStart, position);
      position++;
      const escaped = input.charCodeAt(position);
      if (escaped === 10 || escaped === 13)
        position = skipFoldedBreaks(input, position, end).position;
      else if (escaped < 256 && simpleEscapeCheck[escaped]) {
        result += simpleEscapeMap[escaped];
        position++;
      } else {
        let hexLength = escapedHexLen$1(escaped);
        let hexResult = 0;
        for (;hexLength > 0; hexLength--) {
          position++;
          const digit = fromHexCode$1(input.charCodeAt(position));
          hexResult = (hexResult << 4) + digit;
        }
        result += charFromCodepoint(hexResult);
        position++;
      }
      captureStart = captureEnd = position;
    } else if (ch === 10 || ch === 13) {
      result += input.slice(captureStart, captureEnd);
      const fold = skipFoldedBreaks(input, position, end);
      result += foldedBreaks(fold.breaks);
      position = captureStart = captureEnd = fold.position;
    } else {
      position++;
      if (ch !== 32 && ch !== 9)
        captureEnd = position;
    }
  }
  return result + input.slice(captureStart, end);
}
function getBlockValue(input, start, end, indent, chomping, folded) {
  const textIndent = indent < 0 ? 0 : indent;
  const region = input.slice(start, end).replace(/\r\n?/g, `
`);
  const lines = region === "" ? [] : (region.endsWith(`
`) ? region.slice(0, -1) : region).split(`
`);
  let result = "";
  let didReadContent = false;
  let emptyLines = 0;
  let atMoreIndented = false;
  for (const line of lines) {
    let column = 0;
    while (column < textIndent && line.charCodeAt(column) === 32)
      column++;
    if (indent < 0 || column >= line.length) {
      emptyLines++;
      continue;
    }
    const content = line.slice(textIndent);
    const first = content.charCodeAt(0);
    if (folded)
      if (first === 32 || first === 9) {
        atMoreIndented = true;
        result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
      } else if (atMoreIndented) {
        atMoreIndented = false;
        result += `
`.repeat(emptyLines + 1);
      } else if (emptyLines === 0) {
        if (didReadContent)
          result += " ";
      } else
        result += `
`.repeat(emptyLines);
    else
      result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
    result += content;
    didReadContent = true;
    emptyLines = 0;
  }
  if (chomping === 3)
    result += `
`.repeat(didReadContent ? 1 + emptyLines : emptyLines);
  else if (chomping !== 2) {
    if (didReadContent)
      result += `
`;
  }
  return result;
}
function getScalarValue(input, scalar) {
  if (scalar.valueStart === NO_RANGE$3)
    return "";
  const { valueStart, valueEnd } = scalar;
  if (scalar.fast)
    return input.slice(valueStart, valueEnd);
  switch (scalar.style) {
    case 2:
      return getSingleQuotedValue(input, valueStart, valueEnd);
    case 3:
      return getDoubleQuotedValue(input, valueStart, valueEnd);
    case 4:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, false);
    case 5:
      return getBlockValue(input, valueStart, valueEnd, scalar.indent, scalar.chomping, true);
    default:
      return getPlainValue(input, valueStart, valueEnd);
  }
}
function tagNameFull(rawTag, tagHandlers) {
  if (rawTag.startsWith("!<") && rawTag.endsWith(">"))
    return decodeURIComponent(rawTag.slice(2, -1));
  const handleEnd = rawTag.indexOf("!", 1);
  const handle = handleEnd === -1 ? "!" : rawTag.slice(0, handleEnd + 1);
  const prefix = tagHandlers?.[handle] ?? DEFAULT_TAG_HANDLERS[handle] ?? handle;
  return decodeURIComponent(prefix) + decodeURIComponent(rawTag.slice(handle.length));
}
function eventPosition$1(event) {
  if ("tagStart" in event && event.tagStart !== NO_RANGE$2)
    return event.tagStart;
  if ("anchorStart" in event && event.anchorStart !== NO_RANGE$2)
    return event.anchorStart;
  if ("valueStart" in event && event.valueStart !== NO_RANGE$2)
    return event.valueStart;
  if ("start" in event)
    return event.start;
  return 0;
}
function throwError$1(state, message) {
  throwErrorAt(state.source, state.position, message, state.filename);
}
function finalizeCollection(state, position, tag, carrier) {
  try {
    return tag.finalize(carrier);
  } catch (error) {
    if (error instanceof YAMLException)
      throw error;
    throwErrorAt(state.source, position, error instanceof Error ? error.message : String(error), state.filename);
  }
}
function lookupTag(exact, prefix, tagName) {
  const exactTag = exact[tagName];
  if (exactTag)
    return exactTag;
  for (const tag of prefix)
    if (tagName.startsWith(tag.tagName))
      return tag;
}
function findExplicitTag(state, exact, prefix, tagName, nodeKind) {
  const tag = lookupTag(exact, prefix, tagName);
  if (tag)
    return tag;
  throwError$1(state, `unknown ${nodeKind} tag !<${tagName}>`);
}
function constructScalar(state, event) {
  const source = getScalarValue(state.source, event);
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const strTag2 = state.schema.defaultScalarTag;
  if (rawTag !== "") {
    if (rawTag === "!")
      return {
        value: source,
        tag: strTag2
      };
    const tagName = tagNameFull(rawTag, state.tagHandlers);
    const scalarTag = lookupTag(state.schema.exact.scalar, state.schema.prefix.scalar, tagName);
    if (scalarTag) {
      const result = scalarTag.resolve(source, true, tagName);
      if (result === NOT_RESOLVED)
        throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      return {
        value: result,
        tag: scalarTag
      };
    }
    const collectionTagDef = lookupTag(state.schema.exact.mapping, state.schema.prefix.mapping, tagName) ?? lookupTag(state.schema.exact.sequence, state.schema.prefix.sequence, tagName);
    if (collectionTagDef) {
      if (source !== "")
        throwError$1(state, `cannot resolve a node with !<${tagName}> explicit tag`);
      const carrier = collectionTagDef.create(tagName);
      return {
        value: collectionTagDef.carrierIsResult ? carrier : finalizeCollection(state, state.position, collectionTagDef, carrier),
        tag: collectionTagDef
      };
    }
    throwError$1(state, `unknown scalar tag !<${tagName}>`);
  }
  if (event.style === 1) {
    const candidates = state.schema.implicitScalarByFirstChar.get(source.charAt(0)) ?? state.schema.implicitScalarAnyFirstChar;
    for (const tag of candidates) {
      const result = tag.resolve(source, false, tag.tagName);
      if (result !== NOT_RESOLVED)
        return {
          value: result,
          tag
        };
    }
  }
  return {
    value: strTag2.resolve(source, false, strTag2.tagName),
    tag: strTag2
  };
}
function collectionTag(state, event, exact, prefix, defaultTagName, nodeKind) {
  const rawTag = event.tagStart === NO_RANGE$2 ? "" : state.source.slice(event.tagStart, event.tagEnd);
  const tagName = rawTag === "" || rawTag === "!" ? defaultTagName : tagNameFull(rawTag, state.tagHandlers);
  return {
    tagName,
    tag: findExplicitTag(state, exact, prefix, tagName, nodeKind)
  };
}
function isMappingTag(tag) {
  return tag.nodeKind === "mapping";
}
function mergeKeys(state, frame, source, sourceTag) {
  for (const sourceKey of sourceTag.keys(source)) {
    if (state.maxTotalMergeKeys !== -1 && ++state.totalMergeKeys > state.maxTotalMergeKeys)
      throwError$1(state, `merge keys exceeded maxTotalMergeKeys (${state.maxTotalMergeKeys})`);
    if (frame.tag.has(frame.value, sourceKey))
      continue;
    const err = frame.tag.addPair(frame.value, sourceKey, sourceTag.get(source, sourceKey));
    if (err)
      throwError$1(state, err);
    (frame.overridable ??= /* @__PURE__ */ new Set).add(sourceKey);
  }
}
function mergeSource(state, frame, source, sourceTag) {
  state.position = frame.keyPosition;
  if (isMappingTag(sourceTag))
    mergeKeys(state, frame, source, sourceTag);
  else if (sourceTag.nodeKind === "sequence" && Array.isArray(source))
    for (const element of source)
      mergeKeys(state, frame, element, frame.tag);
  else
    throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
}
function addMappingValue(state, frame, key, value, tag) {
  state.position = frame.keyPosition;
  if (key === MERGE_KEY) {
    mergeSource(state, frame, value, tag);
    return;
  }
  if (!state.json && frame.tag.has(frame.value, key) && !frame.overridable?.has(key))
    throwError$1(state, "duplicated mapping key");
  const err = frame.tag.addPair(frame.value, key, value);
  if (err)
    throwError$1(state, err);
  frame.overridable?.delete(key);
}
function addValue(state, value, tag) {
  const frame = state.frames[state.frames.length - 1];
  if (frame.kind === "document") {
    frame.value = value;
    frame.hasValue = true;
  } else if (frame.kind === "sequence") {
    if (frame.merge) {
      if (!isMappingTag(tag))
        throwError$1(state, "cannot merge mappings; the provided source object is unacceptable");
    }
    const err = frame.tag.addItem(frame.value, value, frame.index++);
    if (err)
      throwError$1(state, err);
  } else if (frame.hasKey) {
    const key = frame.key;
    frame.key = undefined;
    frame.hasKey = false;
    addMappingValue(state, frame, key, value, tag);
  } else {
    frame.key = value;
    frame.keyPosition = state.position;
    frame.hasKey = true;
  }
}
function storeAnchor(state, event, value, tag, isValueFinal) {
  if (event.anchorStart !== NO_RANGE$2) {
    const anchor = {
      value,
      tag,
      isValueFinal
    };
    state.anchors.set(state.source.slice(event.anchorStart, event.anchorEnd), anchor);
    return anchor;
  }
  return null;
}
function constructFromEvents(events, options) {
  const state = {
    ...DEFAULT_CONSTRUCTOR_OPTIONS,
    ...options,
    events,
    documents: [],
    eventIndex: 0,
    position: 0,
    frames: [],
    anchors: /* @__PURE__ */ new Map,
    tagHandlers: Object.create(null),
    totalMergeKeys: 0,
    aliasCount: 0
  };
  while (state.eventIndex < state.events.length) {
    const event = state.events[state.eventIndex++];
    state.position = eventPosition$1(event);
    switch (event.type) {
      case 1:
        state.anchors = /* @__PURE__ */ new Map;
        state.aliasCount = 0;
        state.tagHandlers = Object.create(null);
        for (const directive of event.directives)
          if (directive.kind === "tag")
            state.tagHandlers[directive.handle] = directive.prefix;
        state.frames.push({
          kind: "document",
          position: state.position,
          value: undefined,
          hasValue: false
        });
        break;
      case 4: {
        const { value, tag } = constructScalar(state, event);
        storeAnchor(state, event, value, tag, true);
        addValue(state, value, tag);
        break;
      }
      case 2: {
        const definition = collectionTag(state, event, state.schema.exact.sequence, state.schema.prefix.sequence, "tag:yaml.org,2002:seq", "sequence");
        const value = definition.tag.create(definition.tagName);
        const anchor = storeAnchor(state, event, value, definition.tag, definition.tag.carrierIsResult);
        const parent = state.frames[state.frames.length - 1];
        const merge = parent !== undefined && parent.kind === "mapping" && parent.hasKey && parent.key === MERGE_KEY;
        state.frames.push({
          kind: "sequence",
          position: state.position,
          value,
          tag: definition.tag,
          anchor,
          index: 0,
          merge
        });
        break;
      }
      case 3: {
        const definition = collectionTag(state, event, state.schema.exact.mapping, state.schema.prefix.mapping, "tag:yaml.org,2002:map", "mapping");
        const value = definition.tag.create(definition.tagName);
        const anchor = storeAnchor(state, event, value, definition.tag, definition.tag.carrierIsResult);
        state.frames.push({
          kind: "mapping",
          position: state.position,
          value,
          tag: definition.tag,
          anchor,
          key: undefined,
          keyPosition: state.position,
          hasKey: false,
          overridable: null
        });
        break;
      }
      case 5: {
        if (state.maxAliases !== -1 && ++state.aliasCount > state.maxAliases)
          throwError$1(state, `aliases exceeded maxAliases (${state.maxAliases})`);
        const name = state.source.slice(event.anchorStart, event.anchorEnd);
        const anchor = state.anchors.get(name);
        if (!anchor)
          throwError$1(state, `unidentified alias "${name}"`);
        if (!anchor.isValueFinal)
          throwError$1(state, `recursive alias "${name}" is not supported for tag ${anchor.tag.tagName} because it uses finalize()`);
        addValue(state, anchor.value, anchor.tag);
        break;
      }
      case 6: {
        const frame = state.frames.pop();
        if (frame.kind === "document")
          state.documents.push(frame.value);
        else {
          const value = frame.tag.carrierIsResult ? frame.value : finalizeCollection(state, frame.position, frame.tag, frame.value);
          if (frame.anchor) {
            frame.anchor.value = value;
            frame.anchor.isValueFinal = true;
          }
          addValue(state, value, frame.tag);
        }
        break;
      }
    }
  }
  return state.documents;
}
function addDocumentEvent(state, explicitStart, explicitEnd) {
  state.events.push({
    type: 1,
    explicitStart,
    explicitEnd,
    directives: state.directives
  });
}
function addSequenceEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: 2,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function addMappingEvent(state, start, anchorStart, anchorEnd, tagStart, tagEnd, style) {
  state.events.push({
    type: 3,
    start,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style
  });
}
function insertFlowPairMappingEvent(state, snapshot) {
  state.events.splice(snapshot.eventsLength, 0, {
    type: 3,
    start: snapshot.position,
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1,
    style: 2
  });
}
function addScalarEvent(state, valueStart, valueEnd, anchorStart, anchorEnd, tagStart, tagEnd, style, chomping = 1, indent = -1, fast = false) {
  state.events.push({
    type: 4,
    valueStart,
    valueEnd,
    anchorStart,
    anchorEnd,
    tagStart,
    tagEnd,
    style,
    chomping,
    indent,
    fast
  });
}
function addAliasEvent(state, anchorStart, anchorEnd) {
  state.events.push({
    type: 5,
    anchorStart,
    anchorEnd
  });
}
function addPopEvent(state) {
  state.events.push({ type: 6 });
}
function addEmptyScalarEvent(state) {
  addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, NO_RANGE$1, 1);
}
function emptyProperties() {
  return {
    anchorStart: NO_RANGE$1,
    anchorEnd: NO_RANGE$1,
    tagStart: NO_RANGE$1,
    tagEnd: NO_RANGE$1
  };
}
function snapshotState(state) {
  return {
    position: state.position,
    line: state.line,
    lineStart: state.lineStart,
    lineIndent: state.lineIndent,
    firstTabInLine: state.firstTabInLine,
    eventsLength: state.events.length
  };
}
function restoreState(state, snapshot) {
  state.position = snapshot.position;
  state.line = snapshot.line;
  state.lineStart = snapshot.lineStart;
  state.lineIndent = snapshot.lineIndent;
  state.firstTabInLine = snapshot.firstTabInLine;
  state.events.length = snapshot.eventsLength;
}
function throwError(state, message) {
  throwErrorAt(state.input.slice(0, state.length), state.position, message, state.filename);
}
function isEol(c) {
  return c === 10 || c === 13;
}
function isWhiteSpace(c) {
  return c === 9 || c === 32;
}
function isWsOrEol(c) {
  return isWhiteSpace(c) || isEol(c);
}
function isWsOrEolOrEnd(c) {
  return c === 0 || isWsOrEol(c);
}
function isFlowIndicator(c) {
  return c === 44 || c === 91 || c === 93 || c === 123 || c === 125;
}
function fromDecimalCode(c) {
  return c >= 48 && c <= 57 ? c - 48 : -1;
}
function fromHexCode(c) {
  if (c >= 48 && c <= 57)
    return c - 48;
  const lc = c | 32;
  if (lc >= 97 && lc <= 102)
    return lc - 97 + 10;
  return -1;
}
function escapedHexLen(c) {
  if (c === 120)
    return 2;
  if (c === 117)
    return 4;
  if (c === 85)
    return 8;
  return 0;
}
function isSimpleEscape(c) {
  return c === 48 || c === 97 || c === 98 || c === 116 || c === 9 || c === 110 || c === 118 || c === 102 || c === 114 || c === 101 || c === 32 || c === 34 || c === 47 || c === 92 || c === 78 || c === 95 || c === 76 || c === 80;
}
function consumeLineBreak(state) {
  if (state.input.charCodeAt(state.position) === 10)
    state.position++;
  else {
    state.position++;
    if (state.input.charCodeAt(state.position) === 10)
      state.position++;
  }
  state.line++;
  state.lineStart = state.position;
  state.lineIndent = 0;
  state.firstTabInLine = -1;
}
function skipSeparationSpace(state, allowComments) {
  let lineBreaks = 0;
  let ch = state.input.charCodeAt(state.position);
  let hasSeparation = state.position === state.lineStart || isWsOrEol(state.input.charCodeAt(state.position - 1));
  while (ch !== 0) {
    while (isWhiteSpace(ch)) {
      hasSeparation = true;
      if (ch === 9 && state.firstTabInLine === -1)
        state.firstTabInLine = state.position;
      ch = state.input.charCodeAt(++state.position);
    }
    if (allowComments && hasSeparation && ch === 35)
      do
        ch = state.input.charCodeAt(++state.position);
      while (!isEol(ch) && ch !== 0);
    if (!isEol(ch))
      break;
    consumeLineBreak(state);
    lineBreaks++;
    hasSeparation = true;
    ch = state.input.charCodeAt(state.position);
    while (ch === 32) {
      state.lineIndent++;
      ch = state.input.charCodeAt(++state.position);
    }
  }
  return lineBreaks;
}
function testDocumentSeparator(state, position = state.position) {
  const ch = state.input.charCodeAt(position);
  if ((ch === 45 || ch === 46) && ch === state.input.charCodeAt(position + 1) && ch === state.input.charCodeAt(position + 2)) {
    const following = state.input.charCodeAt(position + 3);
    return following === 0 || isWsOrEol(following);
  }
  return false;
}
function skipUntilLineEnd(state) {
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0 && !isEol(ch))
    ch = state.input.charCodeAt(++state.position);
}
function checkPrintable(state, start, end) {
  if (PATTERN_NON_PRINTABLE.test(state.input.slice(start, end)))
    throwError(state, "the stream contains non-printable characters");
}
function readTagProperty(state, props, inFlow) {
  if (state.input.charCodeAt(state.position) !== 33)
    return false;
  if (props.tagStart !== NO_RANGE$1)
    throwError(state, "duplication of a tag property");
  const start = state.position;
  let isVerbatim = false;
  let isNamed = false;
  let tagHandle = "!";
  let ch = state.input.charCodeAt(++state.position);
  if (ch === 60) {
    isVerbatim = true;
    ch = state.input.charCodeAt(++state.position);
  } else if (ch === 33) {
    isNamed = true;
    tagHandle = "!!";
    ch = state.input.charCodeAt(++state.position);
  }
  let suffixStart = state.position;
  let tagName;
  if (isVerbatim) {
    while (ch !== 0 && ch !== 62)
      ch = state.input.charCodeAt(++state.position);
    if (ch !== 62)
      throwError(state, "unexpected end of the stream within a verbatim tag");
    tagName = state.input.slice(suffixStart, state.position);
    state.position++;
  } else {
    while (ch !== 0 && !isWsOrEol(ch) && !(inFlow && isFlowIndicator(ch))) {
      if (ch === 33)
        if (!isNamed) {
          tagHandle = state.input.slice(suffixStart - 1, state.position + 1);
          if (!PATTERN_TAG_HANDLE.test(tagHandle))
            throwError(state, "named tag handle cannot contain such characters");
          isNamed = true;
          suffixStart = state.position + 1;
        } else
          throwError(state, "tag suffix cannot contain exclamation marks");
      ch = state.input.charCodeAt(++state.position);
    }
    tagName = state.input.slice(suffixStart, state.position);
    if (PATTERN_FLOW_INDICATORS.test(tagName))
      throwError(state, "tag suffix cannot contain flow indicator characters");
  }
  if (tagName && !(isVerbatim ? PATTERN_TAG_URI.test(tagName) : PATTERN_TAG_SUFFIX.test(tagName)))
    throwError(state, `tag name cannot contain such characters: ${tagName}`);
  if (!isVerbatim && tagHandle !== "!" && tagHandle !== "!!" && !HAS_OWN.call(state.tagHandlers, tagHandle))
    throwError(state, `undeclared tag handle "${tagHandle}"`);
  props.tagStart = start;
  props.tagEnd = state.position;
  return true;
}
function readAnchorProperty(state, props) {
  if (state.input.charCodeAt(state.position) !== 38)
    return false;
  if (props.anchorStart !== NO_RANGE$1)
    throwError(state, "duplication of an anchor property");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position)))
    state.position++;
  if (state.position === start)
    throwError(state, "name of an anchor node must contain at least one character");
  props.anchorStart = start;
  props.anchorEnd = state.position;
  return true;
}
function readAlias(state, props) {
  if (state.input.charCodeAt(state.position) !== 42)
    return false;
  if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1)
    throwError(state, "alias node should not have any properties");
  state.position++;
  const start = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)) && !isFlowIndicator(state.input.charCodeAt(state.position)))
    state.position++;
  if (state.position === start)
    throwError(state, "name of an alias node must contain at least one character");
  addAliasEvent(state, start, state.position);
  return true;
}
function readFlowScalarBreak(state, nodeIndent) {
  skipSeparationSpace(state, false);
  if (state.lineIndent < nodeIndent)
    throwError(state, "deficient indentation");
}
function readSingleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 39)
    return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 39) {
      if (state.input.charCodeAt(state.position + 1) === 39) {
        simple = false;
        state.position += 2;
        continue;
      }
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2, 1, -1, simple);
      return true;
    }
    if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state))
      throwError(state, "unexpected end of the document within a single quoted scalar");
    else if (ch !== 9 && ch < 32)
      throwError(state, "expected valid JSON character");
    else
      state.position++;
  }
  throwError(state, "unexpected end of the stream within a single quoted scalar");
}
function readDoubleQuotedScalar(state, nodeIndent, props) {
  if (state.input.charCodeAt(state.position) !== 34)
    return false;
  state.position++;
  const start = state.position;
  let simple = true;
  while (state.input.charCodeAt(state.position) !== 0) {
    const ch = state.input.charCodeAt(state.position);
    if (ch === 34) {
      const end = state.position;
      state.position++;
      addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 3, 1, -1, simple);
      return true;
    }
    if (ch === 92) {
      simple = false;
      const escaped = state.input.charCodeAt(++state.position);
      if (isEol(escaped))
        readFlowScalarBreak(state, nodeIndent);
      else if (isSimpleEscape(escaped))
        state.position++;
      else {
        let hexLength = escapedHexLen(escaped);
        if (hexLength === 0)
          throwError(state, "unknown escape sequence");
        while (hexLength-- > 0) {
          state.position++;
          if (fromHexCode(state.input.charCodeAt(state.position)) < 0)
            throwError(state, "expected hexadecimal character");
        }
        state.position++;
      }
    } else if (isEol(ch)) {
      simple = false;
      readFlowScalarBreak(state, nodeIndent);
    } else if (state.position === state.lineStart && testDocumentSeparator(state))
      throwError(state, "unexpected end of the document within a double quoted scalar");
    else if (ch !== 9 && ch < 32)
      throwError(state, "expected valid JSON character");
    else
      state.position++;
  }
  throwError(state, "unexpected end of the stream within a double quoted scalar");
}
function readBlockScalar(state, parentIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  let chomping = 1;
  let indent = -1;
  let detectedIndent = false;
  if (ch !== 124 && ch !== 62)
    return false;
  const style = ch === 124 ? 4 : 5;
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    const current = state.input.charCodeAt(state.position);
    const digit = fromDecimalCode(current);
    if (current === 43 || current === 45) {
      if (chomping !== 1)
        throwError(state, "repeat of a chomping mode identifier");
      chomping = current === 43 ? 3 : 2;
      state.position++;
    } else if (digit >= 0) {
      if (digit === 0)
        throwError(state, "bad explicit indentation width of a block scalar; it cannot be less than one");
      if (detectedIndent)
        throwError(state, "repeat of an indentation width identifier");
      indent = parentIndent + digit - 1;
      detectedIndent = true;
      state.position++;
    } else
      break;
  }
  let hadWhitespace = false;
  while (isWhiteSpace(state.input.charCodeAt(state.position))) {
    hadWhitespace = true;
    state.position++;
  }
  if (hadWhitespace && state.input.charCodeAt(state.position) === 35)
    skipUntilLineEnd(state);
  if (isEol(state.input.charCodeAt(state.position)))
    consumeLineBreak(state);
  else if (state.input.charCodeAt(state.position) !== 0)
    throwError(state, "a line break is expected");
  let contentIndent = detectedIndent ? indent : -1;
  let maxLeadingIndent = 0;
  const valueStart = state.position;
  let valueEnd = state.position;
  while (state.input.charCodeAt(state.position) !== 0) {
    const linePosition = state.position;
    let column = 0;
    while (state.input.charCodeAt(linePosition + column) === 32)
      column++;
    const first = state.input.charCodeAt(linePosition + column);
    if (first === 0) {
      if (contentIndent >= 0) {
        if (column > contentIndent)
          valueEnd = linePosition + column;
      } else if (column > 0)
        valueEnd = linePosition + column;
      break;
    }
    if (linePosition === state.lineStart && testDocumentSeparator(state, linePosition))
      break;
    if (!detectedIndent && contentIndent === -1 && isEol(first))
      maxLeadingIndent = Math.max(maxLeadingIndent, column);
    if (!detectedIndent && contentIndent === -1 && !isEol(first)) {
      if (first === 9 && column < parentIndent) {
        state.position = linePosition + column;
        throwError(state, "tab characters must not be used in indentation");
      }
      if (column < maxLeadingIndent) {
        state.position = linePosition + column;
        throwError(state, "bad indentation of a mapping entry");
      }
    }
    if (contentIndent === -1 && first !== 0 && !isEol(first) && column < parentIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    if (!detectedIndent && first !== 0 && !isEol(first) && contentIndent === -1)
      contentIndent = column;
    const requiredIndent = contentIndent === -1 ? parentIndent + 1 : contentIndent;
    if (first !== 0 && !isEol(first) && column < requiredIndent) {
      state.lineIndent = column;
      state.position = linePosition + column;
      break;
    }
    skipUntilLineEnd(state);
    valueEnd = state.position;
    if (isEol(state.input.charCodeAt(state.position))) {
      consumeLineBreak(state);
      valueEnd = state.position;
    }
  }
  checkPrintable(state, valueStart, valueEnd);
  addScalarEvent(state, valueStart, valueEnd, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, style, chomping, contentIndent);
  return true;
}
function canStartPlainScalar(state, nodeContext) {
  const ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  if (ch === 0 || isWsOrEol(ch) || ch === 35 || ch === 38 || ch === 42 || ch === 33 || ch === 124 || ch === 62 || ch === 39 || ch === 34 || ch === 37 || ch === 64 || ch === 96 || inFlow && isFlowIndicator(ch))
    return false;
  if (ch === 63 || ch === 45) {
    const following = state.input.charCodeAt(state.position + 1);
    if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following))
      return false;
  }
  return true;
}
function readPlainScalar(state, nodeIndent, nodeContext, props) {
  if (!canStartPlainScalar(state, nodeContext))
    return false;
  const start = state.position;
  let end = state.position;
  let ch = state.input.charCodeAt(state.position);
  const inFlow = nodeContext === CONTEXT_FLOW_IN;
  let multiline = false;
  while (ch !== 0) {
    if (state.position === state.lineStart && testDocumentSeparator(state))
      break;
    if (ch === 58) {
      const following = state.input.charCodeAt(state.position + 1);
      if (isWsOrEolOrEnd(following) || inFlow && isFlowIndicator(following))
        break;
    } else if (ch === 35) {
      if (isWsOrEol(state.input.charCodeAt(state.position - 1)))
        break;
    } else if (inFlow && isFlowIndicator(ch))
      break;
    else if (isEol(ch)) {
      const savedPosition = state.position;
      const savedLine = state.line;
      const savedLineStart = state.lineStart;
      const savedLineIndent = state.lineIndent;
      skipSeparationSpace(state, false);
      if (state.lineIndent >= nodeIndent) {
        multiline = true;
        ch = state.input.charCodeAt(state.position);
        continue;
      }
      state.position = savedPosition;
      state.line = savedLine;
      state.lineStart = savedLineStart;
      state.lineIndent = savedLineIndent;
      break;
    }
    if (!isWhiteSpace(ch))
      end = state.position + 1;
    ch = state.input.charCodeAt(++state.position);
  }
  if (end === start)
    return false;
  checkPrintable(state, start, end);
  addScalarEvent(state, start, end, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1, 1, -1, !multiline);
  return true;
}
function skipFlowSeparationSpace(state, nodeIndent) {
  const startLine = state.line;
  skipSeparationSpace(state, true);
  if (state.line > startLine && state.lineIndent < nodeIndent || state.firstTabInLine !== -1 && state.lineIndent < nodeIndent)
    throwError(state, "deficient indentation");
}
function readFlowCollection(state, nodeIndent, props) {
  const ch = state.input.charCodeAt(state.position);
  const isMapping = ch === 123;
  const start = state.position;
  let readNext = true;
  if (ch !== 91 && ch !== 123)
    return false;
  const terminator = isMapping ? 125 : 93;
  if (isMapping)
    addMappingEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2);
  else
    addSequenceEvent(state, start, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 2);
  state.position++;
  while (state.input.charCodeAt(state.position) !== 0) {
    skipFlowSeparationSpace(state, nodeIndent);
    let ch2 = state.input.charCodeAt(state.position);
    if (ch2 === terminator) {
      state.position++;
      addPopEvent(state);
      return true;
    } else if (!readNext)
      throwError(state, "missed comma between flow collection entries");
    else if (ch2 === 44)
      throwError(state, "expected the node content, but found ','");
    let isPair = false;
    let isExplicitPair = false;
    if (ch2 === 63 && isWsOrEol(state.input.charCodeAt(state.position + 1))) {
      isPair = isExplicitPair = true;
      state.position += 1;
      skipFlowSeparationSpace(state, nodeIndent);
    }
    const entryLine = state.line;
    const entryStart = snapshotState(state);
    const keyWasRead = parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true);
    skipFlowSeparationSpace(state, nodeIndent);
    ch2 = state.input.charCodeAt(state.position);
    if ((isMapping || isExplicitPair || state.line === entryLine) && ch2 === 58) {
      isPair = true;
      state.position++;
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping) {
        insertFlowPairMappingEvent(state, entryStart);
        if (!keyWasRead)
          addEmptyScalarEvent(state);
      } else if (!keyWasRead)
        addEmptyScalarEvent(state);
      if (!parseNode(state, nodeIndent, CONTEXT_FLOW_IN, false, true))
        addEmptyScalarEvent(state);
      skipFlowSeparationSpace(state, nodeIndent);
      if (!isMapping)
        addPopEvent(state);
    } else if (isMapping && isPair) {
      if (!keyWasRead)
        addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
    } else if (isMapping)
      addEmptyScalarEvent(state);
    else if (isPair) {
      insertFlowPairMappingEvent(state, entryStart);
      if (!keyWasRead)
        addEmptyScalarEvent(state);
      addEmptyScalarEvent(state);
      addPopEvent(state);
    }
    ch2 = state.input.charCodeAt(state.position);
    if (ch2 === 44) {
      readNext = true;
      state.position++;
    } else
      readNext = false;
  }
  throwError(state, "unexpected end of the stream within a flow collection");
}
function readBlockSequence(state, nodeIndent, props) {
  if (state.firstTabInLine !== -1 || state.input.charCodeAt(state.position) !== 45 || !isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
    return false;
  addSequenceEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
  while (state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1))) {
    if (state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const entryLine = state.line;
    state.position++;
    const hadBreak = skipSeparationSpace(state, true) > 0;
    if (state.firstTabInLine !== -1 && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
      throwError(state, "bad indentation of a sequence entry");
    if (hadBreak && state.lineIndent <= nodeIndent)
      addEmptyScalarEvent(state);
    else
      parseNode(state, nodeIndent, CONTEXT_BLOCK_IN, false, true);
    skipSeparationSpace(state, true);
    if (state.lineIndent < nodeIndent || state.position >= state.length)
      break;
    if (state.lineIndent > nodeIndent)
      throwError(state, "bad indentation of a sequence entry");
    if (state.line === entryLine && state.input.charCodeAt(state.position) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 1)))
      throwError(state, "bad indentation of a sequence entry");
  }
  addPopEvent(state);
  return true;
}
function readBlockMapping(state, nodeIndent, flowIndent, props) {
  let atExplicitKey = false;
  let detected = false;
  let mappingOpened = false;
  let pendingExplicitKey = false;
  if (state.firstTabInLine !== -1)
    return false;
  let ch = state.input.charCodeAt(state.position);
  while (ch !== 0) {
    if (!atExplicitKey && state.firstTabInLine !== -1) {
      state.position = state.firstTabInLine;
      throwError(state, "tab characters must not be used in indentation");
    }
    const following = state.input.charCodeAt(state.position + 1);
    const entryLine = state.line;
    if ((ch === 63 || ch === 58) && isWsOrEolOrEnd(following)) {
      if (!mappingOpened) {
        addMappingEvent(state, state.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
        mappingOpened = true;
      }
      if (ch === 63) {
        if (atExplicitKey)
          addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = true;
      } else if (atExplicitKey)
        atExplicitKey = false;
      else {
        addEmptyScalarEvent(state);
        detected = true;
        atExplicitKey = false;
      }
      state.position += 1;
      pendingExplicitKey = true;
    } else {
      if (atExplicitKey) {
        addEmptyScalarEvent(state);
        atExplicitKey = false;
      }
      const beforeKey = snapshotState(state);
      if (!parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true))
        break;
      if (state.line === entryLine) {
        ch = state.input.charCodeAt(state.position);
        while (isWhiteSpace(ch))
          ch = state.input.charCodeAt(++state.position);
        if (ch === 58) {
          ch = state.input.charCodeAt(++state.position);
          if (!isWsOrEolOrEnd(ch))
            throwError(state, "a whitespace character is expected after the key-value separator within a block mapping");
          if (!mappingOpened) {
            restoreState(state, beforeKey);
            addMappingEvent(state, beforeKey.position, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
            mappingOpened = true;
            parseNode(state, flowIndent, CONTEXT_FLOW_OUT, false, true);
            ch = state.input.charCodeAt(state.position);
            while (isWhiteSpace(ch))
              ch = state.input.charCodeAt(++state.position);
            state.position++;
          }
          detected = true;
          atExplicitKey = false;
          pendingExplicitKey = false;
        } else if (detected)
          throwError(state, "expected ':' after a mapping key");
        else {
          if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
            restoreState(state, beforeKey);
            return false;
          }
          return true;
        }
      } else if (detected)
        throwError(state, "can not read a block mapping entry; a multiline key may not be an implicit key");
      else {
        if (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1) {
          restoreState(state, beforeKey);
          return false;
        }
        return true;
      }
    }
    if (parseNode(state, nodeIndent, CONTEXT_BLOCK_OUT, true, pendingExplicitKey))
      pendingExplicitKey = false;
    if (!atExplicitKey) {
      if (pendingExplicitKey) {
        addEmptyScalarEvent(state);
        pendingExplicitKey = false;
      }
    }
    skipSeparationSpace(state, true);
    ch = state.input.charCodeAt(state.position);
    if ((state.line === entryLine || state.lineIndent > nodeIndent) && ch !== 0)
      throwError(state, "bad indentation of a mapping entry");
    else if (state.lineIndent < nodeIndent)
      break;
  }
  if (!detected)
    return false;
  if (atExplicitKey)
    addEmptyScalarEvent(state);
  if (mappingOpened)
    addPopEvent(state);
  return true;
}
function parseNode(state, parentIndent, nodeContext, allowToSeek, allowCompact, allowPropertyMapping = true) {
  if (state.depth >= state.maxDepth)
    throwError(state, `nesting exceeded maxDepth (${state.maxDepth})`);
  state.depth++;
  let indentStatus = 1;
  let atNewLine = false;
  let hasContent = false;
  let propertyStart = null;
  const props = emptyProperties();
  let allowBlockScalars = nodeContext === CONTEXT_BLOCK_OUT || nodeContext === CONTEXT_BLOCK_IN;
  let allowBlockCollections = allowBlockScalars;
  const allowBlockStyles = allowBlockScalars;
  if (allowToSeek && skipSeparationSpace(state, true)) {
    atNewLine = true;
    if (state.lineIndent > parentIndent)
      indentStatus = 1;
    else if (state.lineIndent === parentIndent)
      indentStatus = 0;
    else
      indentStatus = -1;
  }
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    state.depth--;
    return false;
  }
  if (indentStatus === 1)
    while (true) {
      const ch = state.input.charCodeAt(state.position);
      const propertyState = snapshotState(state);
      if (atNewLine && indentStatus !== 1 && (ch === 33 || ch === 38))
        break;
      if (atNewLine && allowBlockStyles && (props.tagStart !== NO_RANGE$1 || props.anchorStart !== NO_RANGE$1) && (ch === 33 || ch === 38)) {
        const fallbackState = snapshotState(state);
        const flowIndent = parentIndent + 1;
        if (readBlockMapping(state, state.position - state.lineStart, flowIndent, props) && state.events[fallbackState.eventsLength]?.type === 3) {
          state.depth--;
          return true;
        }
        restoreState(state, fallbackState);
      }
      if (atNewLine && (ch === 33 && props.tagStart !== NO_RANGE$1 || ch === 38 && props.anchorStart !== NO_RANGE$1))
        break;
      if (!readTagProperty(state, props, nodeContext === CONTEXT_FLOW_IN) && !readAnchorProperty(state, props))
        break;
      if (propertyStart === null)
        propertyStart = propertyState;
      if (skipSeparationSpace(state, true)) {
        atNewLine = true;
        allowBlockCollections = allowBlockStyles;
        if (state.lineIndent > parentIndent)
          indentStatus = 1;
        else if (state.lineIndent === parentIndent)
          indentStatus = 0;
        else
          indentStatus = -1;
      } else
        allowBlockCollections = false;
    }
  if (allowBlockCollections)
    allowBlockCollections = atNewLine || allowCompact;
  if (indentStatus === 1 || nodeContext === CONTEXT_BLOCK_OUT) {
    const flowIndent = nodeContext === CONTEXT_FLOW_IN || nodeContext === CONTEXT_FLOW_OUT ? parentIndent : parentIndent + 1;
    const blockIndent = state.position - state.lineStart;
    if (indentStatus === 1)
      if (allowBlockCollections && (readBlockSequence(state, blockIndent, props) || readBlockMapping(state, blockIndent, flowIndent, props)) || readFlowCollection(state, flowIndent, props))
        hasContent = true;
      else {
        const ch = state.input.charCodeAt(state.position);
        if (propertyStart !== null && allowPropertyMapping && allowBlockStyles && !allowBlockCollections && ch !== 124 && ch !== 62) {
          const fallbackState = snapshotState(state);
          const propertyIndent = propertyStart.position - propertyStart.lineStart;
          restoreState(state, propertyStart);
          if (readBlockMapping(state, propertyIndent, flowIndent, emptyProperties()) && state.events[fallbackState.eventsLength]?.type === 3)
            hasContent = true;
          else
            restoreState(state, fallbackState);
        }
        if (!hasContent && (allowBlockScalars && readBlockScalar(state, flowIndent, props) || readSingleQuotedScalar(state, flowIndent, props) || readDoubleQuotedScalar(state, flowIndent, props) || readAlias(state, props) || readPlainScalar(state, flowIndent, nodeContext, props)))
          hasContent = true;
      }
    else if (indentStatus === 0)
      hasContent = allowBlockCollections && readBlockSequence(state, blockIndent, props);
  }
  allowBlockScalars = allowBlockScalars && !hasContent;
  if (!hasContent && (props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1 || allowBlockScalars)) {
    addScalarEvent(state, NO_RANGE$1, NO_RANGE$1, props.anchorStart, props.anchorEnd, props.tagStart, props.tagEnd, 1);
    hasContent = true;
  }
  state.depth--;
  return hasContent || props.anchorStart !== NO_RANGE$1 || props.tagStart !== NO_RANGE$1;
}
function readDirective(state) {
  if (state.lineIndent > 0 || state.input.charCodeAt(state.position) !== 37)
    return false;
  state.position++;
  const nameStart = state.position;
  while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)))
    state.position++;
  const name = state.input.slice(nameStart, state.position);
  const args = [];
  if (name.length === 0)
    throwError(state, "directive name must not be less than one character in length");
  while (state.input.charCodeAt(state.position) !== 0 && !isEol(state.input.charCodeAt(state.position))) {
    while (isWhiteSpace(state.input.charCodeAt(state.position)))
      state.position++;
    if (state.input.charCodeAt(state.position) === 35 || isEol(state.input.charCodeAt(state.position)) || state.input.charCodeAt(state.position) === 0)
      break;
    const start = state.position;
    while (state.input.charCodeAt(state.position) !== 0 && !isWsOrEol(state.input.charCodeAt(state.position)))
      state.position++;
    args.push(state.input.slice(start, state.position));
  }
  if (isEol(state.input.charCodeAt(state.position)))
    consumeLineBreak(state);
  if (name === "YAML") {
    if (state.directives.some((directive) => directive.kind === "yaml"))
      throwError(state, "duplication of %YAML directive");
    if (args.length !== 1)
      throwError(state, "YAML directive accepts exactly one argument");
    const match = /^([0-9]+)\.([0-9]+)$/.exec(args[0]);
    if (match === null)
      throwError(state, "ill-formed argument of the YAML directive");
    if (parseInt(match[1], 10) !== 1)
      throwError(state, "unacceptable YAML version of the document");
    state.directives.push({
      kind: "yaml",
      version: args[0]
    });
  } else if (name === "TAG") {
    if (args.length !== 2)
      throwError(state, "TAG directive accepts exactly two arguments");
    const [handle, prefix] = args;
    if (!PATTERN_TAG_HANDLE.test(handle))
      throwError(state, "ill-formed tag handle (first argument) of the TAG directive");
    if (HAS_OWN.call(state.tagHandlers, handle))
      throwError(state, `there is a previously declared suffix for "${handle}" tag handle`);
    if (!PATTERN_TAG_PREFIX.test(prefix))
      throwError(state, "ill-formed tag prefix (second argument) of the TAG directive");
    state.tagHandlers[handle] = prefix;
    state.directives.push({
      kind: "tag",
      handle,
      prefix
    });
  }
  return true;
}
function readDocument(state) {
  state.directives = [];
  state.tagHandlers = Object.create(null);
  let hasDirectives = false;
  skipSeparationSpace(state, true);
  while (readDirective(state)) {
    hasDirectives = true;
    skipSeparationSpace(state, true);
  }
  let explicitStart = false;
  let explicitEnd = false;
  let allowCompact = true;
  if (state.lineIndent === 0 && state.input.charCodeAt(state.position) === 45 && state.input.charCodeAt(state.position + 1) === 45 && state.input.charCodeAt(state.position + 2) === 45 && isWsOrEolOrEnd(state.input.charCodeAt(state.position + 3))) {
    explicitStart = true;
    const markerLine = state.line;
    state.position += 3;
    skipSeparationSpace(state, true);
    allowCompact = state.line > markerLine;
  } else if (hasDirectives)
    throwError(state, "directives end mark is expected");
  const documentEventIndex = state.events.length;
  if (!explicitStart && state.position === state.lineStart && state.input.charCodeAt(state.position) === 46 && testDocumentSeparator(state)) {
    state.position += 3;
    skipSeparationSpace(state, true);
    return;
  }
  addDocumentEvent(state, explicitStart, false);
  if (!parseNode(state, state.lineIndent - 1, CONTEXT_BLOCK_OUT, false, allowCompact, allowCompact))
    addEmptyScalarEvent(state);
  skipSeparationSpace(state, true);
  if (state.position === state.lineStart && testDocumentSeparator(state)) {
    explicitEnd = state.input.charCodeAt(state.position) === 46;
    if (explicitEnd) {
      const markerLine = state.line;
      state.position += 3;
      skipSeparationSpace(state, true);
      if (state.line === markerLine && state.position < state.length)
        throwError(state, "end of the stream or a document separator is expected");
    }
  }
  const documentEvent = state.events[documentEventIndex];
  if (documentEvent?.type === 1)
    documentEvent.explicitEnd = explicitEnd;
  addPopEvent(state);
  if (!explicitEnd && state.position < state.length && !(state.position === state.lineStart && testDocumentSeparator(state)))
    throwError(state, "end of the stream or a document separator is expected");
}
function parseEvents(input, options) {
  const length = input.length;
  const state = {
    ...DEFAULT_PARSER_OPTIONS,
    ...options,
    input: `${input}\x00`,
    length,
    position: 0,
    line: 0,
    lineStart: 0,
    lineIndent: 0,
    firstTabInLine: -1,
    depth: 0,
    directives: [],
    tagHandlers: Object.create(null),
    events: []
  };
  const nullpos = input.indexOf("\x00");
  if (nullpos !== -1)
    throwErrorAt(input, nullpos, "null byte is not allowed in input", state.filename);
  if (state.input.charCodeAt(state.position) === 65279)
    state.position++;
  while (state.position < state.length) {
    skipSeparationSpace(state, true);
    if (state.position >= state.length)
      break;
    const documentStart = state.position;
    readDocument(state);
    if (state.position === documentStart)
      throwError(state, "can not read a document");
  }
  return state.events;
}
function loadDocuments(input, options = {}) {
  const opts = {
    ...DEFAULT_LOAD_OPTIONS,
    ...options
  };
  const source = String(input);
  const PARSER_OPT_KEYS = Object.keys(DEFAULT_PARSER_OPTIONS);
  const CONSTRUCTOR_OPT_KEYS = Object.keys(DEFAULT_CONSTRUCTOR_OPTIONS);
  return constructFromEvents(parseEvents(source, pick(opts, PARSER_OPT_KEYS)), {
    ...pick(opts, CONSTRUCTOR_OPT_KEYS),
    source
  });
}
function load(input, options) {
  const documents = loadDocuments(input, options);
  if (documents.length === 0)
    throw new YAMLException("expected a document, but the input is empty");
  if (documents.length === 1)
    return documents[0];
  throw new YAMLException("expected a single document in the stream, but found more");
}
var NOT_RESOLVED, MERGE_KEY, strTag, NULL_VALUES$1, nullCoreTag, nullJsonTag, NULL_VALUES, nullYaml11Tag, TRUE_VALUES$2, FALSE_VALUES$2, boolCoreTag, TRUE_VALUES$1, FALSE_VALUES$1, boolJsonTag, TRUE_VALUES, FALSE_VALUES, boolYaml11Tag, YAML_INTEGER_IMPLICIT_PATTERN$1, YAML_INTEGER_EXPLICIT_PATTERN$1, intCoreTag, YAML_INTEGER_IMPLICIT_PATTERN, YAML_INTEGER_EXPLICIT_PATTERN, intJsonTag, YAML_INTEGER_PATTERN, intYaml11Tag, YAML_FLOAT_PATTERN$1, YAML_FLOAT_SPECIAL_PATTERN$1, floatCoreTag, YAML_FLOAT_IMPLICIT_PATTERN, YAML_FLOAT_EXPLICIT_PATTERN, floatJsonTag, YAML_FLOAT_PATTERN, YAML_FLOAT_SPECIAL_PATTERN, floatYaml11Tag, mergeTag, BASE64_PATTERN, binaryTag, YAML_DATE_REGEXP, YAML_TIMESTAMP_REGEXP, timestampTag, seqTag, omapTag, pairsTag, mapTag, setTag, Schema = class Schema2 {
  tags;
  implicitScalarTags;
  implicitScalarByFirstChar;
  implicitScalarAnyFirstChar;
  defaultScalarTag;
  defaultSequenceTag;
  defaultMappingTag;
  exact;
  prefix;
  constructor(tags) {
    const compiledTags = compileTags(tags);
    const implicitScalarTags = [];
    const exact = createTagDefinitionMap();
    const prefix = createTagDefinitionListMap();
    for (const tag of compiledTags) {
      if (tag.nodeKind === "scalar" && tag.implicit) {
        if (tag.matchByTagPrefix)
          throw new Error("Implicit scalar tags cannot match by tag prefix");
        implicitScalarTags.push(tag);
      }
      switch (tag.nodeKind) {
        case "scalar":
          if (tag.matchByTagPrefix)
            prefix.scalar.push(tag);
          else
            exact.scalar[tag.tagName] = tag;
          break;
        case "sequence":
          if (tag.matchByTagPrefix)
            prefix.sequence.push(tag);
          else
            exact.sequence[tag.tagName] = tag;
          break;
        case "mapping":
          if (tag.matchByTagPrefix)
            prefix.mapping.push(tag);
          else
            exact.mapping[tag.tagName] = tag;
          break;
      }
    }
    const implicitScalarAnyFirstChar = implicitScalarTags.filter((tag) => tag.implicitFirstChars === null);
    const keys = /* @__PURE__ */ new Set;
    for (const tag of implicitScalarTags)
      if (tag.implicitFirstChars !== null)
        for (const key of tag.implicitFirstChars)
          keys.add(key);
    const implicitScalarByFirstChar = /* @__PURE__ */ new Map;
    for (const key of keys)
      implicitScalarByFirstChar.set(key, implicitScalarTags.filter((tag) => tag.implicitFirstChars === null || tag.implicitFirstChars.indexOf(key) !== -1));
    const defaultScalarTag = exact.scalar["tag:yaml.org,2002:str"];
    if (!defaultScalarTag)
      throw new Error("schema does not define the default scalar tag (tag:yaml.org,2002:str)");
    this.tags = compiledTags;
    this.implicitScalarTags = implicitScalarTags;
    this.implicitScalarByFirstChar = implicitScalarByFirstChar;
    this.implicitScalarAnyFirstChar = implicitScalarAnyFirstChar;
    this.defaultScalarTag = defaultScalarTag;
    this.defaultSequenceTag = exact.sequence["tag:yaml.org,2002:seq"];
    this.defaultMappingTag = exact.mapping["tag:yaml.org,2002:map"];
    this.exact = exact;
    this.prefix = prefix;
  }
  withTags(...tags) {
    let flatTags = [];
    for (const tag of tags)
      flatTags = flatTags.concat(tag);
    return new Schema2([...this.tags, ...flatTags]);
  }
}, FAILSAFE_SCHEMA, JSON_SCHEMA, CORE_SCHEMA, YAML11_SCHEMA, realMapTag, legacyMapTag, DEFAULT_SNIPPET_OPTIONS, YAMLException, NO_RANGE$3 = -1, simpleEscapeCheck, simpleEscapeMap, DEFAULT_TAG_HANDLERS, NO_RANGE$2 = -1, DEFAULT_CONSTRUCTOR_OPTIONS, NO_RANGE$1 = -1, HAS_OWN, CONTEXT_FLOW_IN = 1, CONTEXT_FLOW_OUT = 2, CONTEXT_BLOCK_IN = 3, CONTEXT_BLOCK_OUT = 4, PATTERN_NON_PRINTABLE, PATTERN_FLOW_INDICATORS, PATTERN_TAG_HANDLE, NS_URI_CHAR, NS_TAG_CHAR, PATTERN_TAG_URI, PATTERN_TAG_SUFFIX, PATTERN_TAG_PREFIX, DEFAULT_PARSER_OPTIONS, DEFAULT_LOAD_OPTIONS, INVALID, VISIT_BREAK, VISIT_SKIP, ESCAPE_SEQUENCES, DEFAULT_PRESENTER_OPTIONS, DEFAULT_DUMP_SCHEMA, DEFAULT_DUMP_OPTIONS;
var init_js_yaml = __esm(() => {
  /*! js-yaml 5.2.2 https://github.com/nodeca/js-yaml @license MIT */
  NOT_RESOLVED = Symbol("NOT_RESOLVED");
  MERGE_KEY = Symbol("MERGE_KEY");
  strTag = defineScalarTag("tag:yaml.org,2002:str", {
    resolve: (source) => source,
    identify: (data) => typeof data === "string"
  });
  NULL_VALUES$1 = [
    "",
    "~",
    "null",
    "Null",
    "NULL"
  ];
  nullCoreTag = defineScalarTag("tag:yaml.org,2002:null", {
    implicit: true,
    implicitFirstChars: [
      "",
      "~",
      "n",
      "N"
    ],
    resolve: (source) => {
      if (NULL_VALUES$1.indexOf(source) !== -1)
        return null;
      return NOT_RESOLVED;
    },
    identify: (object) => object === null,
    represent: () => "null"
  });
  nullJsonTag = defineScalarTag("tag:yaml.org,2002:null", {
    implicit: true,
    implicitFirstChars: ["n"],
    resolve: (source, isExplicit) => {
      if (source === "null" || isExplicit && source === "")
        return null;
      return NOT_RESOLVED;
    },
    identify: (object) => object === null,
    represent: () => "null"
  });
  NULL_VALUES = [
    "",
    "~",
    "null",
    "Null",
    "NULL"
  ];
  nullYaml11Tag = defineScalarTag("tag:yaml.org,2002:null", {
    implicit: true,
    implicitFirstChars: [
      "",
      "~",
      "n",
      "N"
    ],
    resolve: (source) => {
      if (NULL_VALUES.indexOf(source) !== -1)
        return null;
      return NOT_RESOLVED;
    },
    identify: (object) => object === null,
    represent: () => "null"
  });
  TRUE_VALUES$2 = [
    "true",
    "True",
    "TRUE"
  ];
  FALSE_VALUES$2 = [
    "false",
    "False",
    "FALSE"
  ];
  boolCoreTag = defineScalarTag("tag:yaml.org,2002:bool", {
    implicit: true,
    implicitFirstChars: [
      "t",
      "T",
      "f",
      "F"
    ],
    resolve: (source) => {
      if (TRUE_VALUES$2.indexOf(source) !== -1)
        return true;
      if (FALSE_VALUES$2.indexOf(source) !== -1)
        return false;
      return NOT_RESOLVED;
    },
    identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
    represent: (object) => object ? "true" : "false"
  });
  TRUE_VALUES$1 = ["true"];
  FALSE_VALUES$1 = ["false"];
  boolJsonTag = defineScalarTag("tag:yaml.org,2002:bool", {
    implicit: true,
    implicitFirstChars: ["t", "f"],
    resolve: (source) => {
      if (TRUE_VALUES$1.indexOf(source) !== -1)
        return true;
      if (FALSE_VALUES$1.indexOf(source) !== -1)
        return false;
      return NOT_RESOLVED;
    },
    identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
    represent: (object) => object ? "true" : "false"
  });
  TRUE_VALUES = [
    "true",
    "True",
    "TRUE",
    "y",
    "Y",
    "yes",
    "Yes",
    "YES",
    "on",
    "On",
    "ON"
  ];
  FALSE_VALUES = [
    "false",
    "False",
    "FALSE",
    "n",
    "N",
    "no",
    "No",
    "NO",
    "off",
    "Off",
    "OFF"
  ];
  boolYaml11Tag = defineScalarTag("tag:yaml.org,2002:bool", {
    implicit: true,
    implicitFirstChars: [
      "y",
      "Y",
      "n",
      "N",
      "t",
      "T",
      "f",
      "F",
      "o",
      "O"
    ],
    resolve: (source) => {
      if (TRUE_VALUES.indexOf(source) !== -1)
        return true;
      if (FALSE_VALUES.indexOf(source) !== -1)
        return false;
      return NOT_RESOLVED;
    },
    identify: (object) => Object.prototype.toString.call(object) === "[object Boolean]",
    represent: (object) => object ? "true" : "false"
  });
  YAML_INTEGER_IMPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  YAML_INTEGER_EXPLICIT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  intCoreTag = defineScalarTag("tag:yaml.org,2002:int", {
    implicit: true,
    implicitFirstChars: [
      "-",
      "+",
      ..."0123456789"
    ],
    resolve: resolveYamlInteger$2,
    identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
    represent: (object) => object.toString(10)
  });
  YAML_INTEGER_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)$");
  YAML_INTEGER_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$");
  intJsonTag = defineScalarTag("tag:yaml.org,2002:int", {
    implicit: true,
    implicitFirstChars: ["-", ..."0123456789"],
    resolve: resolveYamlInteger$1,
    identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
    represent: (object) => object.toString(10)
  });
  YAML_INTEGER_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$");
  intYaml11Tag = defineScalarTag("tag:yaml.org,2002:int", {
    implicit: true,
    implicitFirstChars: [
      "-",
      "+",
      ..."0123456789"
    ],
    resolve: resolveYamlInteger,
    identify: (object) => Number.isInteger(object) && !Object.is(object, -0) && object.toString(10).indexOf("e") < 0,
    represent: (object) => object.toString(10)
  });
  YAML_FLOAT_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  YAML_FLOAT_SPECIAL_PATTERN$1 = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatCoreTag = defineScalarTag("tag:yaml.org,2002:float", {
    implicit: true,
    implicitFirstChars: [
      "-",
      "+",
      ".",
      ..."0123456789"
    ],
    resolve: resolveYamlFloat$2,
    identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
    represent: representYamlFloat$2
  });
  YAML_FLOAT_IMPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$");
  YAML_FLOAT_EXPLICIT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?[0-9]+(?:\\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatJsonTag = defineScalarTag("tag:yaml.org,2002:float", {
    implicit: true,
    implicitFirstChars: ["-", ..."0123456789"],
    resolve: resolveYamlFloat$1,
    identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
    represent: representYamlFloat$1
  });
  YAML_FLOAT_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?(?:(?:[0-9][0-9_]*)?\\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\\.[0-9_]*|[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  YAML_FLOAT_SPECIAL_PATTERN = /* @__PURE__ */ new RegExp("^(?:[-+]?\\.(?:inf|Inf|INF)|\\.(?:nan|NaN|NAN))$");
  floatYaml11Tag = defineScalarTag("tag:yaml.org,2002:float", {
    implicit: true,
    implicitFirstChars: [
      "-",
      "+",
      ".",
      ..."0123456789"
    ],
    resolve: resolveYamlFloat,
    identify: (object) => typeof object === "number" && (!Number.isInteger(object) || Object.is(object, -0) || object.toString(10).indexOf("e") >= 0),
    represent: representYamlFloat
  });
  mergeTag = defineScalarTag("tag:yaml.org,2002:merge", {
    implicit: true,
    implicitFirstChars: ["<"],
    resolve: (source, isExplicit) => {
      if (source === "<<" || isExplicit && source === "")
        return MERGE_KEY;
      return NOT_RESOLVED;
    }
  });
  BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
  binaryTag = defineScalarTag("tag:yaml.org,2002:binary", {
    resolve: resolveYamlBinary,
    identify: (object) => Object.prototype.toString.call(object) === "[object Uint8Array]",
    represent: representYamlBinary
  });
  YAML_DATE_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9])-([0-9][0-9])$");
  YAML_TIMESTAMP_REGEXP = /* @__PURE__ */ new RegExp("^([0-9][0-9][0-9][0-9])-([0-9][0-9]?)-([0-9][0-9]?)(?:[Tt]|[ \\t]+)([0-9][0-9]?):([0-9][0-9]):([0-9][0-9])(?:\\.([0-9]*))?(?:[ \\t]*(Z|([-+])([0-9][0-9]?)(?::([0-9][0-9]))?))?$");
  timestampTag = defineScalarTag("tag:yaml.org,2002:timestamp", {
    implicit: true,
    implicitFirstChars: [..."0123456789"],
    resolve: resolveYamlTimestamp,
    identify: (object) => object instanceof Date,
    represent: (object) => object.toISOString()
  });
  seqTag = defineSequenceTag("tag:yaml.org,2002:seq", {
    create: () => [],
    addItem: (container, item) => {
      container.push(item);
    },
    identify: Array.isArray
  });
  omapTag = defineSequenceTag("tag:yaml.org,2002:omap", {
    create: () => ({
      list: [],
      seen: /* @__PURE__ */ new Set
    }),
    addItem: (carrier, item) => {
      let key;
      if (item instanceof Map) {
        if (item.size !== 1)
          return "cannot resolve an ordered map item";
        key = item.keys().next().value;
      } else if (isPlainObject(item)) {
        const itemKeys = Object.keys(item);
        if (itemKeys.length !== 1)
          return "cannot resolve an ordered map item";
        key = itemKeys[0];
      } else
        return "cannot resolve an ordered map item";
      if (carrier.seen.has(key))
        return "duplicate key in ordered map";
      carrier.seen.add(key);
      carrier.list.push(item);
      return "";
    },
    finalize: (carrier) => carrier.list
  });
  pairsTag = defineSequenceTag("tag:yaml.org,2002:pairs", {
    create: () => [],
    addItem: (container, item) => {
      if (item instanceof Map) {
        if (item.size !== 1)
          return "cannot resolve a pairs item";
        container.push(item.entries().next().value);
        return "";
      }
      if (Object.prototype.toString.call(item) !== "[object Object]")
        return "cannot resolve a pairs item";
      const object = item;
      const keys = Object.keys(object);
      if (keys.length !== 1)
        return "cannot resolve a pairs item";
      container.push([keys[0], object[keys[0]]]);
      return "";
    }
  });
  mapTag = defineMappingTag("tag:yaml.org,2002:map", {
    create: () => ({}),
    identify: isPlainObject,
    represent: (o) => {
      const map = /* @__PURE__ */ new Map;
      for (const key of Object.keys(o))
        map.set(key, o[key]);
      return map;
    },
    addPair: (container, key, value) => {
      if (key !== null && typeof key === "object")
        return "object-based map does not support complex keys";
      const normalizedKey = String(key);
      if (normalizedKey === "__proto__")
        Object.defineProperty(container, normalizedKey, {
          value,
          enumerable: true,
          configurable: true,
          writable: true
        });
      else
        container[normalizedKey] = value;
      return "";
    },
    has: (container, key) => {
      if (key !== null && typeof key === "object")
        return false;
      return Object.prototype.hasOwnProperty.call(container, String(key));
    },
    keys: (container) => Object.keys(container),
    get: (container, key) => container[String(key)]
  });
  setTag = defineMappingTag("tag:yaml.org,2002:set", {
    create: () => /* @__PURE__ */ new Set,
    identify: (data) => data instanceof Set,
    represent: (data) => {
      const map = /* @__PURE__ */ new Map;
      for (const key of data)
        map.set(key, null);
      return map;
    },
    addPair: (container, key, value) => {
      if (value !== null)
        return "cannot resolve a set item";
      container.add(key);
      return "";
    },
    has: (container, key) => container.has(key),
    keys: (container) => container.keys(),
    get: () => null
  });
  FAILSAFE_SCHEMA = new Schema([
    strTag,
    seqTag,
    mapTag
  ]);
  JSON_SCHEMA = new Schema([
    ...FAILSAFE_SCHEMA.tags,
    nullJsonTag,
    boolJsonTag,
    intJsonTag,
    floatJsonTag
  ]);
  CORE_SCHEMA = new Schema([
    ...FAILSAFE_SCHEMA.tags,
    nullCoreTag,
    boolCoreTag,
    intCoreTag,
    floatCoreTag
  ]);
  YAML11_SCHEMA = new Schema([
    ...FAILSAFE_SCHEMA.tags,
    nullYaml11Tag,
    boolYaml11Tag,
    intYaml11Tag,
    floatYaml11Tag,
    timestampTag,
    mergeTag,
    binaryTag,
    omapTag,
    pairsTag,
    setTag
  ]);
  realMapTag = defineMappingTag("tag:yaml.org,2002:map", {
    create: () => /* @__PURE__ */ new Map,
    addPair: (container, key, value) => {
      container.set(key, value);
      return "";
    },
    has: (container, key) => container.has(key),
    keys: (container) => container.keys(),
    get: (container, key) => container.get(key),
    identify: (data) => data instanceof Map || isPlainObject(data),
    represent: (data) => {
      if (data instanceof Map)
        return data;
      const map = /* @__PURE__ */ new Map;
      const obj = data;
      for (const key of Object.keys(obj))
        map.set(key, obj[key]);
      return map;
    }
  });
  legacyMapTag = defineMappingTag("tag:yaml.org,2002:map", {
    create: () => ({}),
    identify: isPlainObject,
    represent: (o) => {
      const map = /* @__PURE__ */ new Map;
      for (const key of Object.keys(o))
        map.set(key, o[key]);
      return map;
    },
    addPair: (container, key, value) => {
      const normalizedKey = normalizeKey(key);
      if (normalizedKey === null)
        return "nested arrays are not supported inside keys";
      if (normalizedKey === "__proto__")
        Object.defineProperty(container, normalizedKey, {
          value,
          enumerable: true,
          configurable: true,
          writable: true
        });
      else
        container[normalizedKey] = value;
      return "";
    },
    has: (container, key) => {
      const normalizedKey = normalizeKey(key);
      return normalizedKey !== null && Object.prototype.hasOwnProperty.call(container, normalizedKey);
    },
    keys: (container) => Object.keys(container),
    get: (container, key) => container[String(key)]
  });
  DEFAULT_SNIPPET_OPTIONS = {
    maxLength: 79,
    indent: 1,
    linesBefore: 3,
    linesAfter: 2
  };
  YAMLException = class extends Error {
    reason;
    mark;
    constructor(reason, mark) {
      super();
      this.name = "YAMLException";
      this.reason = reason;
      this.mark = mark;
      this.message = formatError(this, false);
      if (Error.captureStackTrace)
        Error.captureStackTrace(this, this.constructor);
    }
    toString(compact) {
      return `${this.name}: ${formatError(this, compact)}`;
    }
  };
  simpleEscapeCheck = new Array(256);
  simpleEscapeMap = new Array(256);
  for (let i = 0;i < 256; i++) {
    simpleEscapeCheck[i] = simpleEscapeSequence(i) ? 1 : 0;
    simpleEscapeMap[i] = simpleEscapeSequence(i);
  }
  DEFAULT_TAG_HANDLERS = {
    "!": "!",
    "!!": "tag:yaml.org,2002:"
  };
  DEFAULT_CONSTRUCTOR_OPTIONS = {
    filename: "",
    schema: CORE_SCHEMA,
    json: false,
    maxTotalMergeKeys: 1e4,
    maxAliases: -1
  };
  HAS_OWN = Object.prototype.hasOwnProperty;
  PATTERN_NON_PRINTABLE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/;
  PATTERN_FLOW_INDICATORS = /[,\[\]{}]/;
  PATTERN_TAG_HANDLE = /^(?:!|!!|![0-9A-Za-z-]+!)$/;
  NS_URI_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$,_.!~*'()\[\]])`;
  NS_TAG_CHAR = String.raw`(?:%[0-9A-Fa-f]{2}|[0-9A-Za-z\-#;/?:@&=+$.~*'()_])`;
  PATTERN_TAG_URI = new RegExp(`^(?:${NS_URI_CHAR})*$`);
  PATTERN_TAG_SUFFIX = new RegExp(`^(?:${NS_TAG_CHAR})+$`);
  PATTERN_TAG_PREFIX = new RegExp(`^(?:!(?:${NS_URI_CHAR})*|${NS_TAG_CHAR}(?:${NS_URI_CHAR})*)$`);
  DEFAULT_PARSER_OPTIONS = {
    filename: "",
    maxDepth: 100
  };
  DEFAULT_LOAD_OPTIONS = {
    ...DEFAULT_PARSER_OPTIONS,
    ...DEFAULT_CONSTRUCTOR_OPTIONS
  };
  INVALID = Symbol("INVALID");
  VISIT_BREAK = Symbol("visit:break");
  VISIT_SKIP = Symbol("visit:skip");
  ESCAPE_SEQUENCES = {};
  ESCAPE_SEQUENCES[0] = "\\0";
  ESCAPE_SEQUENCES[7] = "\\a";
  ESCAPE_SEQUENCES[8] = "\\b";
  ESCAPE_SEQUENCES[9] = "\\t";
  ESCAPE_SEQUENCES[10] = "\\n";
  ESCAPE_SEQUENCES[11] = "\\v";
  ESCAPE_SEQUENCES[12] = "\\f";
  ESCAPE_SEQUENCES[13] = "\\r";
  ESCAPE_SEQUENCES[27] = "\\e";
  ESCAPE_SEQUENCES[34] = "\\\"";
  ESCAPE_SEQUENCES[92] = "\\\\";
  ESCAPE_SEQUENCES[133] = "\\N";
  ESCAPE_SEQUENCES[160] = "\\_";
  ESCAPE_SEQUENCES[8232] = "\\L";
  ESCAPE_SEQUENCES[8233] = "\\P";
  DEFAULT_PRESENTER_OPTIONS = {
    indent: 2,
    seqNoIndent: false,
    seqInlineFirst: true,
    sortKeys: false,
    lineWidth: 80,
    flowBracketPadding: false,
    flowSkipCommaSpace: false,
    flowSkipColonSpace: false,
    quoteFlowKeys: false,
    quoteStyle: "single",
    forceQuotes: false,
    tagBeforeAnchor: false
  };
  DEFAULT_DUMP_SCHEMA = YAML11_SCHEMA.withTags({
    ...intYaml11Tag,
    resolve: (source, isExplicit, tagName) => {
      const result = intYaml11Tag.resolve(source, isExplicit, tagName);
      return result === NOT_RESOLVED ? intCoreTag.resolve(source, isExplicit, tagName) : result;
    }
  }, {
    ...floatYaml11Tag,
    resolve: (source, isExplicit, tagName) => {
      const result = floatYaml11Tag.resolve(source, isExplicit, tagName);
      return result === NOT_RESOLVED ? floatCoreTag.resolve(source, isExplicit, tagName) : result;
    }
  });
  DEFAULT_DUMP_OPTIONS = {
    ...DEFAULT_PRESENTER_OPTIONS,
    schema: DEFAULT_DUMP_SCHEMA,
    skipInvalid: false,
    noRefs: false,
    flowLevel: -1,
    transform: () => {}
  };
});

// issues/.scripts/lifecycle/lifecycle-model.ts
var ORCHESTRATOR_PHASE_DEPTHS, MODEL_ROLES, MODEL_EFFORTS, MODEL_ROUTING_TIERS, CHILD_MODEL_SEATS, ORCHESTRATOR_CONTEXT_POLICIES, ORCHESTRATOR_HOUSE_RULE_ACTIONS, RUN_STATUS_BLOCK_SOURCE_STEPS, RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_KINDS, RUN_STATUS_BLOCK_ROUTE_TARGETS, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS, RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS, RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS, RUN_STATUS_BLOCK_RECOVERY_STEPS, RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS = 2000, RUN_STATUS_BLOCK_VOCABULARY_V9, RUN_STATUS_BLOCK_VOCABULARY_V8, RUN_STATUS_BLOCK_VOCABULARY_V7;
var init_lifecycle_model = __esm(() => {
  ORCHESTRATOR_PHASE_DEPTHS = ["auto", "unified", "split"];
  MODEL_ROLES = ["judge", "consultant", "implementer"];
  MODEL_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
  MODEL_ROUTING_TIERS = ["shadow", "implementer", "consultant", "all"];
  CHILD_MODEL_SEATS = ["docs_lens", "delta_verifier", "utility"];
  ORCHESTRATOR_CONTEXT_POLICIES = ["per-step", "per-phase", "ceiling-only"];
  ORCHESTRATOR_HOUSE_RULE_ACTIONS = ["record-debt-and-proceed", "park"];
  RUN_STATUS_BLOCK_SOURCE_STEPS = ["implementation.execute", "repair.execute", "check.review"];
  RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS = ["consult-round", "plan-amendment"];
  RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS = ["operator-decision", "pre-existing-quality-failure"];
  RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS = ["environmental"];
  RUN_STATUS_BLOCK_ROUTE_KINDS = [
    ...RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
    ...RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS,
    ...RUN_STATUS_BLOCK_PREFLIGHT_ROUTE_KINDS
  ];
  RUN_STATUS_BLOCK_ROUTE_TARGETS = ["planning", "implementation"];
  RUN_STATUS_BLOCK_RESOLUTION_ACTIONS = [
    "resume-source",
    "implementation-plan-amended",
    "implementation-plan-amended-mechanical",
    "planning-plan-amended",
    "house-rule-debt",
    "environmental-preflight-cleared",
    "prior-packet-fence-exempted"
  ];
  RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS = ["pre-existing-quality-failure"];
  RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS = ["house-rule-debt"];
  RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS = ["environmental"];
  RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS = ["environmental-preflight-cleared"];
  RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS = ["implementation-plan-amended-mechanical"];
  RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS = ["prior-packet-fence-exempted"];
  RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V9_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V8_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS = RUN_STATUS_BLOCK_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V7_ONLY_ROUTE_KINDS.includes(kind));
  RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V7_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_PRE_V6_ROUTE_KINDS = RUN_STATUS_BLOCK_PRE_V7_ROUTE_KINDS.filter((kind) => !RUN_STATUS_BLOCK_V6_ONLY_ROUTE_KINDS.includes(kind));
  RUN_STATUS_BLOCK_PRE_V6_RESOLUTION_ACTIONS = RUN_STATUS_BLOCK_PRE_V7_RESOLUTION_ACTIONS.filter((action) => !RUN_STATUS_BLOCK_V6_ONLY_RESOLUTION_ACTIONS.includes(action));
  RUN_STATUS_BLOCK_RECOVERY_STEPS = ["fidelity.audit", "implementation.synthesize"];
  RUN_STATUS_BLOCK_VOCABULARY_V9 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_RESOLUTION_ACTIONS
  };
  RUN_STATUS_BLOCK_VOCABULARY_V8 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_PRE_V9_RESOLUTION_ACTIONS
  };
  RUN_STATUS_BLOCK_VOCABULARY_V7 = {
    routeKinds: RUN_STATUS_BLOCK_ROUTE_KINDS,
    resolutionActions: RUN_STATUS_BLOCK_PRE_V8_RESOLUTION_ACTIONS
  };
});

// issues/.scripts/lifecycle/run-status-model.ts
var RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS, RUN_STATUS_RECORD_VALUE_OPTIONS, RUN_STATUS_V4_ONLY_RECORD_KEYS, RUN_STATUS_V5_ONLY_RECORD_KEYS, RUN_STATUS_ALIGNMENT_RECORD_KEYS, RUN_STATUS_V6_ONLY_RECORD_KEYS;
var init_run_status_model = __esm(() => {
  RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS = {
    "unified.position.a": ["complete"],
    "unified.position.b": ["complete"],
    "unified.rebuttal.a": ["complete"],
    "unified.rebuttal.b": ["complete"],
    "unified.escalation.classify": ["required", "not-required"],
    "unified.align": ["agree", "contested", "split"],
    "unified.synthesize": ["complete"],
    "planning.position.a": ["complete"],
    "planning.position.b": ["complete"],
    "planning.align": ["agree", "contested"],
    "planning.rebuttal.round1.a": ["complete"],
    "planning.rebuttal.round1.b": ["complete"],
    "planning.rebuttal.round2.classify": ["required", "not-required"],
    "planning.rebuttal.round2.a": ["complete"],
    "planning.rebuttal.round2.b": ["complete"],
    "planning.synthesize": ["complete"],
    "implementation.position.a": ["complete"],
    "implementation.position.b": ["complete"],
    "implementation.rebuttal.round1.classify": ["required", "not-required"],
    "implementation.rebuttal.round1.a": ["complete"],
    "implementation.rebuttal.round1.b": ["complete"],
    "implementation.rebuttal.round2.classify": ["required", "not-required"],
    "implementation.rebuttal.round2.a": ["complete"],
    "implementation.rebuttal.round2.b": ["complete"],
    "implementation.synthesize": ["complete"],
    "fidelity.audit": ["faithful", "drift"],
    "fidelity.repair": ["complete"],
    "implementation.execute": ["complete", "incomplete"],
    "repair.execute": ["complete", "incomplete"]
  };
  RUN_STATUS_RECORD_VALUE_OPTIONS = {
    ...RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS,
    "merge.landed": ["detected"],
    "check.overlap": ["sufficient", "insufficient"]
  };
  RUN_STATUS_V4_ONLY_RECORD_KEYS = ["implementation.rebuttal.round1.classify"];
  RUN_STATUS_V5_ONLY_RECORD_KEYS = [
    "unified.position.a",
    "unified.position.b",
    "unified.rebuttal.a",
    "unified.rebuttal.b",
    "unified.escalation.classify",
    "unified.synthesize"
  ];
  RUN_STATUS_ALIGNMENT_RECORD_KEYS = ["unified.align", "planning.align"];
  RUN_STATUS_V6_ONLY_RECORD_KEYS = [...RUN_STATUS_ALIGNMENT_RECORD_KEYS, "check.overlap"];
});

// issues/.scripts/lifecycle/run-status-protocol.ts
function invalidationRule(clearedKeys, clearMergeVerdicts = false) {
  return { clearedKeys, clearMergeVerdicts };
}
function loadYamlMap(raw, filePath) {
  return asMap(loadYamlNode(raw, filePath), filePath);
}
function loadYamlNode(raw, filePath) {
  try {
    return load(raw);
  } catch (error) {
    if (!(error instanceof YAMLException))
      throw error;
    throw new YamlSyntaxError({
      filePath,
      line: (error.mark?.line ?? 0) + 1,
      column: (error.mark?.column ?? 0) + 1,
      reason: error.reason ?? error.message
    });
  }
}
function asMap(value, field) {
  if (value !== null && typeof value === "object" && !Array.isArray(value))
    return value;
  throw new YamlContentError(`Expected ${field} to be a mapping`, field, value);
}
function assertExactKeys(record, allowedKeys, field) {
  const unexpectedKey = Object.keys(record).find((key) => !allowedKeys.includes(key));
  if (unexpectedKey !== undefined)
    throw new YamlContentError(`Unexpected field ${field}.${unexpectedKey}`, `${field}.${unexpectedKey}`);
}
function asString(value, field) {
  if (typeof value === "string")
    return value;
  throw new YamlContentError(`Expected ${field} to be a string`, field, value);
}
function asBoolean(value, field) {
  if (typeof value === "boolean")
    return value;
  throw new Error(`Expected ${field} to be a boolean`);
}
function asPositiveInteger(value, field) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0)
    return value;
  throw new Error(`Expected ${field} to be a positive integer`);
}
function asClosedString(value, field, allowedValues) {
  const raw = asString(value, field);
  if (allowedValues.includes(raw))
    return raw;
  throw new YamlContentError(`Expected ${field} to be one of ${allowedValues.join(", ")}`, field, raw, allowedValues);
}
function asStringArray(value, field) {
  if (Array.isArray(value) && value.every((item) => typeof item === "string"))
    return value;
  throw new Error(`Expected ${field} to be a string array`);
}
var RUN_STATUS_SLOTS, RUN_STATUS_RECORD_KEYS, RUN_STATUS_WORKFLOW_RECORD_KEYS, RUN_STATUS_PRE_V6_RECORD_KEYS, RUN_STATUS_PRE_V5_RECORD_KEYS, RUN_STATUS_PRE_V4_RECORD_KEYS, EXECUTION_RECORD_KEYS, FIDELITY_AND_EXECUTION_RECORD_KEYS, IMPLEMENTATION_RECORD_KEYS, IMPLEMENTATION_AFTER_POSITION_KEYS, IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS, IMPLEMENTATION_AFTER_ROUND_ONE_KEYS, IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS, IMPLEMENTATION_AFTER_ROUND_TWO_KEYS, PLANNING_AFTER_POSITION_KEYS, UNIFIED_RECORD_KEYS, UNIFIED_AFTER_POSITION_KEYS, UNIFIED_AFTER_ALIGNMENT_KEYS, UNIFIED_AFTER_REBUTTAL_KEYS, UNIFIED_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ALIGNMENT_KEYS, PLANNING_AFTER_ROUND_ONE_KEYS, PLANNING_AFTER_CLASSIFICATION_KEYS, PLANNING_AFTER_ROUND_TWO_KEYS, RUN_STATUS_RECORD_INVALIDATION_RULES, YamlContentError, YamlSyntaxError;
var init_run_status_protocol = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  RUN_STATUS_SLOTS = ["a", "b"];
  RUN_STATUS_RECORD_KEYS = Object.keys(RUN_STATUS_RECORD_VALUE_OPTIONS);
  RUN_STATUS_WORKFLOW_RECORD_KEYS = Object.keys(RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS);
  RUN_STATUS_PRE_V6_RECORD_KEYS = RUN_STATUS_RECORD_KEYS.filter((key) => !RUN_STATUS_V6_ONLY_RECORD_KEYS.includes(key));
  RUN_STATUS_PRE_V5_RECORD_KEYS = RUN_STATUS_PRE_V6_RECORD_KEYS.filter((key) => !RUN_STATUS_V5_ONLY_RECORD_KEYS.includes(key));
  RUN_STATUS_PRE_V4_RECORD_KEYS = RUN_STATUS_PRE_V5_RECORD_KEYS.filter((key) => !RUN_STATUS_V4_ONLY_RECORD_KEYS.includes(key));
  EXECUTION_RECORD_KEYS = ["implementation.execute", "repair.execute"];
  FIDELITY_AND_EXECUTION_RECORD_KEYS = [
    "fidelity.audit",
    "fidelity.repair",
    ...EXECUTION_RECORD_KEYS
  ];
  IMPLEMENTATION_RECORD_KEYS = [
    "implementation.position.a",
    "implementation.position.b",
    "implementation.rebuttal.round1.classify",
    "implementation.rebuttal.round1.a",
    "implementation.rebuttal.round1.b",
    "implementation.rebuttal.round2.classify",
    "implementation.rebuttal.round2.a",
    "implementation.rebuttal.round2.b",
    "implementation.synthesize",
    ...FIDELITY_AND_EXECUTION_RECORD_KEYS
  ];
  IMPLEMENTATION_AFTER_POSITION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(2);
  IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(3);
  IMPLEMENTATION_AFTER_ROUND_ONE_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(5);
  IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(6);
  IMPLEMENTATION_AFTER_ROUND_TWO_KEYS = IMPLEMENTATION_RECORD_KEYS.slice(8);
  PLANNING_AFTER_POSITION_KEYS = [
    "planning.align",
    "planning.rebuttal.round1.a",
    "planning.rebuttal.round1.b",
    "planning.rebuttal.round2.classify",
    "planning.rebuttal.round2.a",
    "planning.rebuttal.round2.b",
    "planning.synthesize",
    ...IMPLEMENTATION_RECORD_KEYS
  ];
  UNIFIED_RECORD_KEYS = [
    "unified.position.a",
    "unified.position.b",
    "unified.align",
    "unified.rebuttal.a",
    "unified.rebuttal.b",
    "unified.escalation.classify",
    "unified.synthesize",
    ...PLANNING_AFTER_POSITION_KEYS
  ];
  UNIFIED_AFTER_POSITION_KEYS = UNIFIED_RECORD_KEYS.slice(2);
  UNIFIED_AFTER_ALIGNMENT_KEYS = UNIFIED_RECORD_KEYS.slice(3);
  UNIFIED_AFTER_REBUTTAL_KEYS = UNIFIED_RECORD_KEYS.slice(5);
  UNIFIED_AFTER_CLASSIFICATION_KEYS = UNIFIED_RECORD_KEYS.slice(6);
  PLANNING_AFTER_ALIGNMENT_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(1);
  PLANNING_AFTER_ROUND_ONE_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(3);
  PLANNING_AFTER_CLASSIFICATION_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(4);
  PLANNING_AFTER_ROUND_TWO_KEYS = PLANNING_AFTER_POSITION_KEYS.slice(6);
  RUN_STATUS_RECORD_INVALIDATION_RULES = {
    "unified.position.a": invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
    "unified.position.b": invalidationRule(UNIFIED_AFTER_POSITION_KEYS, true),
    "unified.align": invalidationRule(UNIFIED_AFTER_ALIGNMENT_KEYS, true),
    "unified.rebuttal.a": invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
    "unified.rebuttal.b": invalidationRule(UNIFIED_AFTER_REBUTTAL_KEYS, true),
    "unified.escalation.classify": invalidationRule(UNIFIED_AFTER_CLASSIFICATION_KEYS, true),
    "unified.synthesize": invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
    "planning.position.a": invalidationRule(PLANNING_AFTER_POSITION_KEYS),
    "planning.position.b": invalidationRule(PLANNING_AFTER_POSITION_KEYS),
    "planning.align": invalidationRule(PLANNING_AFTER_ALIGNMENT_KEYS),
    "planning.rebuttal.round1.a": invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
    "planning.rebuttal.round1.b": invalidationRule(PLANNING_AFTER_ROUND_ONE_KEYS),
    "planning.rebuttal.round2.classify": invalidationRule(PLANNING_AFTER_CLASSIFICATION_KEYS),
    "planning.rebuttal.round2.a": invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
    "planning.rebuttal.round2.b": invalidationRule(PLANNING_AFTER_ROUND_TWO_KEYS),
    "planning.synthesize": invalidationRule(IMPLEMENTATION_RECORD_KEYS, true),
    "implementation.position.a": invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
    "implementation.position.b": invalidationRule(IMPLEMENTATION_AFTER_POSITION_KEYS),
    "implementation.rebuttal.round1.classify": invalidationRule(IMPLEMENTATION_AFTER_REBUTTAL_GATE_KEYS),
    "implementation.rebuttal.round1.a": invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
    "implementation.rebuttal.round1.b": invalidationRule(IMPLEMENTATION_AFTER_ROUND_ONE_KEYS),
    "implementation.rebuttal.round2.classify": invalidationRule(IMPLEMENTATION_AFTER_CLASSIFICATION_KEYS),
    "implementation.rebuttal.round2.a": invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
    "implementation.rebuttal.round2.b": invalidationRule(IMPLEMENTATION_AFTER_ROUND_TWO_KEYS),
    "implementation.synthesize": invalidationRule(FIDELITY_AND_EXECUTION_RECORD_KEYS, true),
    "fidelity.audit": invalidationRule(EXECUTION_RECORD_KEYS),
    "fidelity.repair": invalidationRule(["fidelity.audit", ...EXECUTION_RECORD_KEYS]),
    "implementation.execute": invalidationRule([]),
    "repair.execute": invalidationRule([])
  };
  YamlContentError = class YamlContentError extends Error {
    field;
    observed;
    allowed;
    constructor(message, field, observed, allowed) {
      super(message);
      this.field = field;
      this.observed = observed;
      this.allowed = allowed;
    }
  };
  YamlSyntaxError = class YamlSyntaxError extends Error {
    filePath;
    line;
    column;
    constructor(request) {
      super(`YAML syntax error in ${request.filePath} at line ${request.line} column ${request.column}: ${request.reason}. Rewrite the row through its writer verb; hand-edited control YAML is what produces this.`);
      this.name = "YamlSyntaxError";
      this.filePath = request.filePath;
      this.line = request.line;
      this.column = request.column;
    }
  };
});

// issues/.scripts/lifecycle/creation-gate-policy.ts
function parseOrchestratorHouseRules(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS, field);
  return Object.fromEntries(RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS.filter((kind) => record[kind] !== undefined).map((kind) => [
    kind,
    asClosedString(record[kind], `${field}.${kind}`, ORCHESTRATOR_HOUSE_RULE_ACTIONS)
  ]));
}
function parseHouseRuleFields(record, field) {
  return record.house_rules === undefined ? {} : { house_rules: parseOrchestratorHouseRules(record.house_rules, `${field}.house_rules`) };
}
var init_creation_gate_policy = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/execution-policy.ts
function resolveExecutionPolicy(key) {
  return EXECUTION_POLICIES[key];
}
var SOLO, JUDGMENT_CHILD, EXECUTION_POLICIES;
var init_execution_policy = __esm(() => {
  SOLO = {
    maxChildren: 0,
    allowedChildRoles: [],
    childMaySpawn: false,
    retryFullRole: false,
    contextBoundaryBefore: false,
    contextBoundaryAfter: false
  };
  JUDGMENT_CHILD = {
    maxChildren: 1,
    allowedChildRoles: ["bounded-judgment"],
    childMaySpawn: false,
    retryFullRole: false
  };
  EXECUTION_POLICIES = {
    seed_import: { ...SOLO, role: "consultant", modelRole: "implementer", verificationMode: "none" },
    unified_position: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "judge",
      verificationMode: "none"
    },
    unified_rebuttal: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    unified_escalation_classify: {
      ...SOLO,
      role: "consultant",
      modelRole: "implementer",
      verificationMode: "none",
      promotionExempt: true
    },
    unified_align: {
      ...SOLO,
      role: "aligner",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none",
      promotionExempt: true
    },
    unified_synthesize: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "synthesizer",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none"
    },
    planning_position: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "judge",
      verificationMode: "none"
    },
    planning_align: {
      ...SOLO,
      role: "aligner",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none",
      promotionExempt: true
    },
    planning_rebuttal_round1: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    planning_rebuttal_round2_classify: {
      ...SOLO,
      role: "consultant",
      modelRole: "implementer",
      verificationMode: "none",
      promotionExempt: true
    },
    planning_rebuttal_round2: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    planning_synthesize: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "synthesizer",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none"
    },
    implementation_position: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "judge",
      verificationMode: "none"
    },
    implementation_rebuttal_round1_classify: {
      ...SOLO,
      role: "consultant",
      modelRole: "implementer",
      verificationMode: "none",
      promotionExempt: true
    },
    implementation_rebuttal_round1: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    implementation_rebuttal_round2_classify: {
      ...SOLO,
      role: "consultant",
      modelRole: "implementer",
      verificationMode: "none",
      promotionExempt: true
    },
    implementation_rebuttal_round2: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    implementation_synthesize: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "synthesizer",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none"
    },
    fidelity_audit: { ...SOLO, role: "fidelity-auditor", modelRole: "implementer", verificationMode: "none" },
    fidelity_repair: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "fidelity-repairer",
      modelRole: "consultant",
      contextBoundaryAfter: true,
      verificationMode: "none"
    },
    implementation_execute: {
      role: "implementer",
      maxChildren: 1,
      allowedChildRoles: ["bounded-qa", "bounded-delta-verifier"],
      childMaySpawn: false,
      retryFullRole: false,
      modelRole: "implementer",
      contextBoundaryBefore: true,
      contextBoundaryAfter: true,
      verificationMode: "affected",
      promotionExempt: true
    },
    check_review: {
      ...SOLO,
      maxChildren: 3,
      allowedChildRoles: ["bounded-judgment", "bounded-delta-verifier"],
      childMaySpawn: false,
      retryFullRole: false,
      role: "code-reviewer",
      modelRole: "judge",
      slotModelRole: { b: "implementer" },
      contextBoundaryBefore: true,
      verificationMode: "full-required"
    },
    repair_execute: {
      role: "repairer",
      maxChildren: 1,
      allowedChildRoles: ["bounded-delta-verifier"],
      childMaySpawn: false,
      retryFullRole: false,
      modelRole: "implementer",
      contextBoundaryBefore: true,
      contextBoundaryAfter: true,
      verificationMode: "focused"
    },
    block_recovery_consult_round_planning: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    block_recovery_consult_round_implementation: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "consultant",
      verificationMode: "none"
    },
    block_recovery_plan_amendment_planning: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "judge",
      verificationMode: "none"
    },
    block_recovery_plan_amendment_implementation: {
      ...SOLO,
      ...JUDGMENT_CHILD,
      role: "consultant",
      modelRole: "judge",
      verificationMode: "none"
    },
    "merge.execute": {
      ...SOLO,
      role: "merger",
      modelRole: "implementer",
      contextBoundaryAfter: true,
      verificationMode: "none",
      promotionExempt: true
    },
    "merge.shared-logic-hold": {
      ...SOLO,
      role: "merger",
      modelRole: "implementer",
      verificationMode: "none",
      promotionExempt: true
    }
  };
});

// issues/.scripts/lifecycle/model-role-codec.ts
function parseStepSlotOverride(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["model_role", "effort"], field);
  const override = {
    ...record.model_role === undefined ? {} : { model_role: asClosedString(record.model_role, `${field}.model_role`, MODEL_ROLES) },
    ...record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) }
  };
  if (override.model_role === undefined && override.effort === undefined)
    throw new Error(`Expected ${field} to contain model_role, effort, or both`);
  return override;
}
function parseOrchestratorSteps(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => {
    if (!Object.hasOwn(EXECUTION_POLICIES, key))
      throw new Error(`Expected ${field}.${key} to be a semantic step key`);
    const slots = asMap(entry, `${field}.${key}`);
    assertExactKeys(slots, ["a", "b"], `${field}.${key}`);
    if (slots.a === undefined && slots.b === undefined)
      throw new Error(`Expected ${field}.${key} to override slot a, slot b, or both`);
    return [
      key,
      {
        ...slots.a === undefined ? {} : { a: parseStepSlotOverride(slots.a, `${field}.${key}.a`) },
        ...slots.b === undefined ? {} : { b: parseStepSlotOverride(slots.b, `${field}.${key}.b`) }
      }
    ];
  }));
}
function maxOnlyModel(model) {
  return model === MAX_ONLY_MODEL || model.endsWith(`/${MAX_ONLY_MODEL}`);
}
function parseModelRoleBinding(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["model", "effort"], field);
  const binding = {
    model: asString(record.model, `${field}.model`),
    ...record.effort === undefined ? {} : { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) }
  };
  if (maxOnlyModel(binding.model) && binding.effort !== "max")
    throw new Error(`Expected ${field}.effort to be max: ${binding.model} runs at effort max only`);
  return binding;
}
function parseChildSeats(mapping, field) {
  return Object.fromEntries(CHILD_MODEL_SEATS.filter((seat) => mapping[seat] !== undefined).map((seat) => [
    seat,
    parseModelRoleBinding(mapping[seat], `${field}.${seat}`)
  ]));
}
function parseModelRoles(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => {
    const mapping = asMap(entry, `${field}.${runtime}`);
    assertExactKeys(mapping, [...MODEL_ROLES, ...CHILD_MODEL_SEATS, "merger"], `${field}.${runtime}`);
    return [
      runtime,
      {
        judge: parseModelRoleBinding(mapping.judge, `${field}.${runtime}.judge`),
        consultant: parseModelRoleBinding(mapping.consultant, `${field}.${runtime}.consultant`),
        implementer: parseModelRoleBinding(mapping.implementer, `${field}.${runtime}.implementer`),
        ...parseChildSeats(mapping, `${field}.${runtime}`),
        ...mapping.merger === undefined ? {} : { merger: parseModelRoleBinding(mapping.merger, `${field}.${runtime}.merger`) }
      }
    ];
  }));
}
function parseModelEscalationEntry(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["effort"], field);
  return { effort: asClosedString(record.effort, `${field}.effort`, MODEL_EFFORTS) };
}
function parseModelEscalation(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => [runtime, parseModelEscalationEntry(entry, `${field}.${runtime}`)]));
}
function parseModelRouting(value, field) {
  return asClosedString(value, field, MODEL_ROUTING_TIERS);
}
function parseModelRoleFields(record, field) {
  return {
    ...record.steps === undefined ? {} : { steps: parseOrchestratorSteps(record.steps, `${field}.steps`) },
    ...record.model_roles === undefined ? {} : { model_roles: parseModelRoles(record.model_roles, `${field}.model_roles`) },
    ...record.model_escalation === undefined ? {} : { model_escalation: parseModelEscalation(record.model_escalation, `${field}.model_escalation`) },
    ...record.model_routing === undefined ? {} : { model_routing: parseModelRouting(record.model_routing, `${field}.model_routing`) }
  };
}
var MAX_ONLY_MODEL = "gpt-5.6-luna";
var init_model_role_codec = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/quality-config-codec.ts
import * as path2 from "path";
function parseQuality(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["analyzed_scopes"], field);
  const analyzedScopes = asStringArray(record.analyzed_scopes, `${field}.analyzed_scopes`);
  if (analyzedScopes.length === 0) {
    throw new Error(`Expected ${field}.analyzed_scopes to contain at least one path`);
  }
  for (const scope of analyzedScopes) {
    const normalized = scope.replace(/\\/g, "/");
    if (path2.isAbsolute(scope) || /^[A-Za-z]:\//.test(normalized) || normalized.split("/").includes("..")) {
      throw new Error(`Expected ${field}.analyzed_scopes to contain repository-relative non-escaping paths`);
    }
  }
  return { analyzed_scopes: analyzedScopes };
}
var init_quality_config_codec = __esm(() => {
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/model-role-policy.ts
function modelRoleRank(modelRole) {
  return MODEL_ROLE_RANK[modelRole];
}
var MODEL_ROLE_RANK, IMPLEMENTER_STEP_KEYS;
var init_model_role_policy = __esm(() => {
  init_execution_policy();
  init_lifecycle_model();
  MODEL_ROLE_RANK = { implementer: 0, consultant: 1, judge: 2 };
  IMPLEMENTER_STEP_KEYS = Object.keys(EXECUTION_POLICIES).filter((key) => EXECUTION_POLICIES[key].modelRole === "implementer");
});

// issues/.scripts/lifecycle/model-role-validation.ts
function assertModelRoleConfiguration(orchestrator, field) {
  assertPromotionFloor(orchestrator, field);
  assertRoutableRuntimes(orchestrator, field);
  assertLaunchableRuntimes(orchestrator, field);
  assertEscalatableRuntimes(orchestrator, field);
}
function assertEscalatableRuntimes(orchestrator, field) {
  Object.keys(orchestrator.model_escalation ?? {}).forEach((runtime) => {
    if (orchestrator.model_roles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_escalation.${runtime} is set`);
  });
}
function assertPromotionFloor(orchestrator, field) {
  Object.entries(orchestrator.steps ?? {}).forEach(([key, override]) => {
    const minimum = resolveExecutionPolicy(key).modelRole;
    SLOTS.forEach((slot) => {
      const configured = override[slot]?.model_role;
      if (configured !== undefined && modelRoleRank(configured) < modelRoleRank(minimum))
        throw new Error(`Expected ${field}.steps.${key}.${slot}.model_role to be ${minimum} or stronger, got ${configured}`);
    });
  });
}
function assertRoutableRuntimes(orchestrator, field) {
  const { slots, model_roles: modelRoles, model_routing: routing } = orchestrator;
  if (routing === undefined || routing === "shadow" || slots === undefined)
    return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles?.[runtime] === undefined)
      throw new Error(`Expected ${field}.model_roles.${runtime} when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar?.[runtime]?.model_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.model_command when ${field}.model_routing is ${routing}`);
    if (orchestrator.grammar[runtime].effort_command === undefined)
      throw new Error(`Expected ${field}.grammar.${runtime}.effort_command when ${field}.model_routing is ${routing}`);
  });
}
function assertLaunchableRuntimes(orchestrator, field) {
  const { slots, model_roles: modelRoles } = orchestrator;
  if (slots === undefined || modelRoles === undefined)
    return;
  SLOTS.forEach((slot) => {
    const runtime = slots[slot].runtime;
    if (modelRoles[runtime] === undefined)
      return;
    ["model_flag", "effort_flag"].forEach((flag) => {
      if (orchestrator.grammar?.[runtime]?.[flag] === undefined)
        throw new Error(`Expected ${field}.grammar.${runtime}.${flag} when ${field}.model_roles.${runtime} is set`);
    });
  });
}
var SLOTS;
var init_model_role_validation = __esm(() => {
  init_execution_policy();
  init_model_role_policy();
  SLOTS = ["a", "b"];
});

// issues/.scripts/lifecycle/orchestrator-drill-codec.ts
function parseOptionalOrchestratorDrill(record, field) {
  return record.drill === undefined ? {} : { drill: parseOrchestratorDrill(record.drill, `${field}.drill`) };
}
function parseOrchestratorDrill(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["enabled", "window", "floor"], field);
  const floor = record.floor;
  if (floor !== undefined && (typeof floor !== "number" || !Number.isFinite(floor) || floor < 0 || floor > 1)) {
    throw new Error(`Expected ${field}.floor to be a number between 0 and 1`);
  }
  return {
    ...record.enabled === undefined ? {} : { enabled: asBoolean(record.enabled, `${field}.enabled`) },
    ...record.window === undefined ? {} : { window: asPositiveInteger(record.window, `${field}.window`) },
    ...floor === undefined ? {} : { floor }
  };
}
var init_orchestrator_drill_codec = __esm(() => {
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/issue-state-fields-codec.ts
var SERIES_LEAF_STATE_KEYS, ISSUE_STATE_KEYS;
var init_issue_state_fields_codec = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  SERIES_LEAF_STATE_KEYS = [
    "phase",
    "created",
    "phases",
    "inspector_2",
    "merge_hold",
    "merge_candidate",
    "drill",
    "packet_contract",
    "review_rounds"
  ];
  ISSUE_STATE_KEYS = ["slug", ...SERIES_LEAF_STATE_KEYS, "seed_path", "depends_on"];
});

// issues/.scripts/lifecycle/config-state-codec.ts
function parseGrounding(value, field) {
  if (value === "none")
    return value;
  const record = asMap(value, field);
  const { index, indexedScopes, docs, surfaces } = parseGroundingFields(record, field);
  const configured = [index, indexedScopes, docs, surfaces].some((entry) => entry !== undefined);
  if (!configured) {
    throw new Error(`Expected ${field} to be none or contain index, indexed_scopes, docs, or surfaces`);
  }
  if (indexedScopes !== undefined && index === undefined) {
    throw new Error(`Expected ${field}.indexed_scopes to require ${field}.index`);
  }
  for (const [name, paths] of [
    ["indexed_scopes", indexedScopes],
    ["docs", docs],
    ["surfaces", surfaces]
  ]) {
    if (paths !== undefined && paths.length === 0) {
      throw new Error(`Expected ${field}.${name} to contain at least one path`);
    }
  }
  return { index, indexed_scopes: indexedScopes, docs, surfaces };
}
function parseGroundingFields(record, field) {
  return {
    ...record.index === undefined ? {} : { index: asString(record.index, `${field}.index`) },
    ...record.indexed_scopes === undefined ? {} : { indexedScopes: asStringArray(record.indexed_scopes, `${field}.indexed_scopes`) },
    ...record.docs === undefined ? {} : { docs: asStringArray(record.docs, `${field}.docs`) },
    ...record.surfaces === undefined ? {} : { surfaces: asStringArray(record.surfaces, `${field}.surfaces`) }
  };
}
function parseBroadcast(value, field) {
  const record = asMap(value, field);
  const discord = asMap(record.discord, `${field}.discord`);
  const webhookEnv = asStringArray(discord.webhook_env, `${field}.discord.webhook_env`);
  if (webhookEnv.length === 0) {
    throw new Error(`Expected ${field}.discord.webhook_env to contain at least one environment variable name`);
  }
  return { discord: { webhook_env: webhookEnv } };
}
function parseOrchestratorGate(record, key, field) {
  const gate = record[key] === undefined ? {} : { [key]: asClosedString(record[key], `${field}.${key}`, ORCHESTRATOR_GATE_VALUES[key]) };
  return gate;
}
function parseOrchestratorGates(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_GATE_KEYS, field);
  return {
    ...parseOrchestratorGate(record, "park_after_scaffold", field),
    ...parseOrchestratorGate(record, "planning_synth", field),
    ...parseOrchestratorGate(record, "implementation_synth", field),
    ...parseOrchestratorGate(record, "implementation_rebuttal", field),
    ...parseOrchestratorGate(record, "merge", field)
  };
}
function parseStringRecord(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([key, entry]) => [key, asString(entry, `${field}.${key}`)]));
}
function parseOrchestratorGrammar(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, entry]) => {
    const grammar = asMap(entry, `${field}.${runtime}`);
    assertExactKeys(grammar, ["invocation", "clear_command", "model_command", "effort_command", "model_flag", "effort_flag"], `${field}.${runtime}`);
    const clearCommand = asString(grammar.clear_command, `${field}.${runtime}.clear_command`);
    if (runtime === "pi" && clearCommand === "/new") {
      throw new Error(`Expected ${field}.${runtime}.clear_command to be /clear, not /new (rotates the pi session)`);
    }
    return [
      runtime,
      {
        invocation: asString(grammar.invocation, `${field}.${runtime}.invocation`),
        clear_command: clearCommand,
        ...grammar.model_command === undefined ? {} : { model_command: asString(grammar.model_command, `${field}.${runtime}.model_command`) },
        ...grammar.effort_command === undefined ? {} : { effort_command: asString(grammar.effort_command, `${field}.${runtime}.effort_command`) },
        ...grammar.model_flag === undefined ? {} : { model_flag: asString(grammar.model_flag, `${field}.${runtime}.model_flag`) },
        ...grammar.effort_flag === undefined ? {} : { effort_flag: asString(grammar.effort_flag, `${field}.${runtime}.effort_flag`) }
      }
    ];
  }));
}
function parseOrchestratorSlot(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["runtime"], field);
  return { runtime: asClosedString(record.runtime, `${field}.runtime`, ["claude", "pi"]) };
}
function parseOrchestratorSlots(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["a", "b"], field);
  return {
    a: parseOrchestratorSlot(record.a, `${field}.a`),
    b: parseOrchestratorSlot(record.b, `${field}.b`)
  };
}
function parseContextCeiling(value, field) {
  const record = asMap(value, field);
  return Object.fromEntries(Object.entries(record).map(([runtime, ceiling]) => [
    runtime,
    ceiling === "auto" ? "auto" : asPositiveInteger(ceiling, `${field}.${runtime}`)
  ]));
}
function parseCheckpointContextThreshold(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["claude"], field);
  return {
    claude: asPositiveInteger(record.claude, `${field}.claude`)
  };
}
function parseContextPolicy(value, field) {
  return asClosedString(value, field, ORCHESTRATOR_CONTEXT_POLICIES);
}
function parseOrchestratorEscalation(value, field) {
  const record = asMap(value, field);
  assertExactKeys(record, ["hold_minutes", "repeat_minutes"], field);
  return {
    hold_minutes: asPositiveInteger(record.hold_minutes, `${field}.hold_minutes`),
    repeat_minutes: asPositiveInteger(record.repeat_minutes, `${field}.repeat_minutes`)
  };
}
function parseOrchestratorBoardPush(value, field) {
  const record = asMap(value, field);
  const keys = "threshold age_floor_minutes phase_weight next_step_weight slot_weight queue_weight".split(" ");
  assertExactKeys(record, keys, field);
  return Object.fromEntries(Object.entries(record).map(([key, value2]) => [key, asPositiveInteger(value2, `${field}.${key}`)]));
}
function parsePhaseDepth(value, field) {
  return asClosedString(value, field, ORCHESTRATOR_PHASE_DEPTHS);
}
function parseRebuttalRounds(value, field) {
  if (value === 1 || value === 2 || value === "auto")
    return value;
  throw new Error(`Expected ${field} to be one of 1, 2, auto`);
}
function parseOrchestrator(value, field = "orchestrator") {
  const record = asMap(value, field);
  assertExactKeys(record, ORCHESTRATOR_KEYS, field);
  const enabled = record.enabled === undefined ? undefined : asBoolean(record.enabled, `${field}.enabled`);
  const gates = record.gates === undefined ? undefined : parseOrchestratorGates(record.gates, `${field}.gates`);
  const issueMasterContextThreshold = asPositiveInteger(record.issue_master_context_threshold, `${field}.issue_master_context_threshold`);
  const checkpointContextThreshold = parseCheckpointContextThreshold(record.checkpoint_context_threshold, `${field}.checkpoint_context_threshold`);
  const optional = parseOptionalOrchestratorFields(record, field, enabled, gates);
  assertEnabledOrchestratorRequirements(enabled, gates, optional.prompts, field);
  assertModelRoleConfiguration(optional, field);
  return {
    ...optional,
    issue_master_context_threshold: issueMasterContextThreshold,
    checkpoint_context_threshold: checkpointContextThreshold,
    ...record.context_ceiling === undefined ? {} : { context_ceiling: parseContextCeiling(record.context_ceiling, `${field}.context_ceiling`) },
    ...record.c_fix_loop_cap === undefined ? {} : { c_fix_loop_cap: asPositiveInteger(record.c_fix_loop_cap, `${field}.c_fix_loop_cap`) },
    ...record.escalation === undefined ? {} : { escalation: parseOrchestratorEscalation(record.escalation, `${field}.escalation`) }
  };
}
function parseOptionalOrchestratorFields(record, field, enabled, gates) {
  return {
    ...enabled === undefined ? {} : { enabled },
    ...record.rebuttal_rounds === undefined ? {} : { rebuttal_rounds: parseRebuttalRounds(record.rebuttal_rounds, `${field}.rebuttal_rounds`) },
    ...record.phases === undefined ? {} : { phases: parsePhaseDepth(record.phases, `${field}.phases`) },
    ...parseOptionalOrchestratorDrill(record, field),
    ...parseHouseRuleFields(record, field),
    ...gates === undefined ? {} : { gates },
    ...record.prompts === undefined ? {} : { prompts: parseStringRecord(record.prompts, `${field}.prompts`) },
    ...record.grammar === undefined ? {} : { grammar: parseOrchestratorGrammar(record.grammar, `${field}.grammar`) },
    ...record.slots === undefined ? {} : { slots: parseOrchestratorSlots(record.slots, `${field}.slots`) },
    ...parseModelRoleFields(record, field),
    ...record.context_policy === undefined ? {} : { context_policy: parseContextPolicy(record.context_policy, `${field}.context_policy`) },
    ...record.board_push === undefined ? {} : { board_push: parseOrchestratorBoardPush(record.board_push, `${field}.board_push`) }
  };
}
function assertEnabledOrchestratorRequirements(enabled, gates, prompts, field) {
  if (enabled === true && gates?.merge === undefined)
    throw new Error(`Expected ${field}.gates.merge when ${field}.enabled is true; add merge: operator-release`);
  if (enabled === true && prompts?.seed_import === undefined)
    throw new Error(`Expected ${field}.prompts.seed_import when ${field}.enabled is true`);
}
function parseIssuesConfig(raw, filePath = "config.yaml") {
  const record = loadYamlMap(raw, filePath);
  return {
    issues_root: asString(record.issues_root, `${filePath}.issues_root`),
    scripts_dir: asString(record.scripts_dir, `${filePath}.scripts_dir`),
    worktree_root: asString(record.worktree_root, `${filePath}.worktree_root`),
    branch_prefix: asString(record.branch_prefix, `${filePath}.branch_prefix`),
    grounding: parseGrounding(record.grounding, `${filePath}.grounding`),
    ...record.quality === undefined ? {} : { quality: parseQuality(record.quality, `${filePath}.quality`) },
    ...record.broadcast === undefined ? {} : { broadcast: parseBroadcast(record.broadcast, `${filePath}.broadcast`) },
    ...record.orchestrator === undefined ? {} : { orchestrator: parseOrchestrator(record.orchestrator, `${filePath}.orchestrator`) }
  };
}
function normalizeAbsolutePath(value) {
  return value.replace(/\\/g, "/").replace(/\/$/, "");
}
var __dirname = "D:\\Code\\Tamdoma\\tamdoma-framework\\issues\\.scripts\\lifecycle", ORCHESTRATOR_GATE_VALUES, ORCHESTRATOR_GATE_KEYS, ORCHESTRATOR_KEYS;
var init_config_state_codec = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_creation_gate_policy();
  init_model_role_codec();
  init_quality_config_codec();
  init_model_role_validation();
  init_orchestrator_drill_codec();
  init_issue_state_fields_codec();
  init_run_status_protocol();
  ORCHESTRATOR_GATE_VALUES = {
    park_after_scaffold: ["operator"],
    planning_synth: ["operator", "auto"],
    implementation_synth: ["operator", "auto"],
    implementation_rebuttal: ["always", "auto"],
    merge: ["operator-release", "auto-drain"]
  };
  ORCHESTRATOR_GATE_KEYS = Object.keys(ORCHESTRATOR_GATE_VALUES);
  ORCHESTRATOR_KEYS = "enabled drill house_rules rebuttal_rounds phases gates prompts grammar slots steps model_roles model_escalation model_routing issue_master_context_threshold checkpoint_context_threshold context_ceiling context_policy c_fix_loop_cap escalation board_push".split(" ");
});

// issues/.scripts/lifecycle/drill-marker.ts
var init_drill_marker = __esm(() => {
  init_config_state_codec();
  init_creation_gate_policy();
  init_run_status_protocol();
});

// issues/.scripts/child-process.ts
import {
  execFileSync as nodeExecFileSync,
  spawn as nodeSpawn,
  spawnSync as nodeSpawnSync
} from "child_process";
function isArgumentList(value) {
  return Array.isArray(value);
}
function withWindowsHide(options) {
  return process.platform === "win32" && options?.windowsHide === undefined ? { ...options, windowsHide: true } : options;
}
function runSpawnSync(command, argsOrOptions, options) {
  if (isArgumentList(argsOrOptions)) {
    return nodeSpawnSync(command, argsOrOptions, withWindowsHide(options));
  }
  return nodeSpawnSync(command, withWindowsHide(argsOrOptions ?? options));
}
var init_child_process = () => {};

// issues/.scripts/lifecycle/repository-effects.ts
var init_repository_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/run-status-effects.ts
var init_run_status_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/first-add-timestamp.ts
var init_first_add_timestamp = __esm(() => {
  init_run_status_effects();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/series-discovery.ts
var init_series_discovery = __esm(() => {
  init_first_add_timestamp();
  init_run_status_protocol();
  init_config_state_codec();
});

// issues/.scripts/lifecycle/repository-discovery.ts
var init_repository_discovery = __esm(() => {
  init_run_status_protocol();
  init_issue_state_fields_codec();
  init_lifecycle_model();
  init_creation_gate_policy();
  init_config_state_codec();
  init_repository_effects();
  init_config_state_codec();
  init_series_discovery();
});

// issues/.scripts/lifecycle/bootstrap-identity.ts
var init_bootstrap_identity = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_protocol();
});
// issues/.scripts/lifecycle/run-status-boundaries.ts
function runStatusDiagnosticBase(runStatusFilePath, context) {
  return {
    runStatusFilePath,
    stateFilePath: context.stateFilePath,
    phase: context.phase
  };
}
function throwRunStatusContentError(...[runStatusFilePath, context, field, message, observed, allowed]) {
  throw new RunStatusContentError({
    ...runStatusDiagnosticBase(runStatusFilePath, context),
    field,
    message,
    ...observed === undefined ? {} : { observed },
    ...allowed === undefined ? {} : { allowed }
  });
}
function adaptRunStatusContent(runStatusFilePath, context, operation) {
  try {
    return operation();
  } catch (error) {
    if (error instanceof YamlContentError) {
      return throwRunStatusContentError(runStatusFilePath, context, error.field, error.message, error.observed, error.allowed);
    }
    throw error;
  }
}
function runStatusAsMap(value, field, runStatusFilePath, context) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asMap(value, field));
}
function assertRunStatusExactKeys(...[record, allowedKeys, field, runStatusFilePath, context]) {
  adaptRunStatusContent(runStatusFilePath, context, () => assertExactKeys(record, allowedKeys, field));
}
function runStatusString(value, field, runStatusFilePath, context) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asString(value, field));
}
function runStatusClosedString(...[value, field, allowedValues, runStatusFilePath, context]) {
  return adaptRunStatusContent(runStatusFilePath, context, () => asClosedString(value, field, allowedValues));
}
function runStatusRecordValue(...[key, value, field, runStatusFilePath, context]) {
  return runStatusClosedString(value, field, RUN_STATUS_RECORD_VALUE_OPTIONS[key], runStatusFilePath, context);
}
function runStatusBlockText(value, field, runStatusFilePath, context) {
  const text = runStatusString(value, field, runStatusFilePath, context);
  if (text.trim().length === 0) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be non-empty after trimming`, text);
  }
  if ([...text].length > RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to contain at most ${RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS} Unicode code points`, text);
  }
  return text;
}
function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function isRfc3339Timestamp(value) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
}
function runStatusBlockId(value, field, runStatusFilePath, context) {
  const blockId = runStatusString(value, field, runStatusFilePath, context);
  if (!isUuid(blockId)) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be a UUID`, blockId);
  }
  return blockId;
}
function runStatusBlockTimestamp(value, field, runStatusFilePath, context) {
  const recordedAt = runStatusString(value, field, runStatusFilePath, context);
  if (!isRfc3339Timestamp(recordedAt)) {
    throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be an RFC3339 timestamp`, recordedAt);
  }
  return recordedAt;
}
function runStatusBlockClosedString(...[value, field, allowedValues, runStatusFilePath, context]) {
  return runStatusClosedString(value, field, allowedValues, runStatusFilePath, context);
}
function runStatusBlockSourceStep(value, field, runStatusFilePath, context) {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_SOURCE_STEPS, runStatusFilePath, context);
}
function runStatusBlockRouteTarget(value, field, runStatusFilePath, context) {
  return runStatusBlockClosedString(value, field, RUN_STATUS_BLOCK_ROUTE_TARGETS, runStatusFilePath, context);
}
function runStatusBlockResumeStepsForAction(opened, resolutionAction, mode) {
  if (RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS.includes(resolutionAction)) {
    return [opened.source_step];
  }
  if (resolutionAction === "implementation-plan-amended" && mode === "replay") {
    return ["implementation.synthesize", "fidelity.audit"];
  }
  return ["implementation.synthesize"];
}
function assertRunStatusBlockResolution(...[opened, resolved, field, runStatusFilePath, context, mode]) {
  if (resolved.slot !== opened.slot) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.slot`, `Expected ${field}.slot to match the opening slot`, resolved.slot, [opened.slot]);
  }
  if (mode === "record" && opened.route.kind === "environmental" && resolved.resolution_action !== "environmental-preflight-cleared") {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resolution_action`, `Expected ${field}.resolution_action to close an environmental block through the preflight verb`, resolved.resolution_action, ["environmental-preflight-cleared"]);
  }
  if (mode === "record" && opened.route.kind !== "environmental" && resolved.resolution_action === "environmental-preflight-cleared") {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resolution_action`, `Expected ${field}.resolution_action to reserve environmental-preflight-cleared for environmental blocks`, resolved.resolution_action, RUN_STATUS_BLOCK_RESOLUTION_ACTIONS.filter((action) => action !== "environmental-preflight-cleared"));
  }
  const expectedResumeSteps = runStatusBlockResumeStepsForAction(opened, resolved.resolution_action, mode);
  if (!expectedResumeSteps.includes(resolved.resume_step)) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.resume_step`, `Expected ${field}.resume_step to match the recovery successor matrix`, resolved.resume_step, expectedResumeSteps);
  }
}
var RunStatusContentError, RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS;
var init_run_status_boundaries = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_bootstrap_identity();
  init_repository_discovery();
  RunStatusContentError = class RunStatusContentError extends Error {
    diagnostic;
    constructor(diagnostic) {
      super(diagnostic.message);
      this.diagnostic = diagnostic;
    }
  };
  RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS = [
    "resume-source",
    "house-rule-debt",
    "environmental-preflight-cleared",
    "prior-packet-fence-exempted"
  ];
});

// issues/.scripts/lifecycle/run-status-verdict/run-status-block-probe-codec.ts
function runStatusBlockSeconds(value, field, runStatusFilePath, context) {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0)
    return value;
  return throwRunStatusContentError(runStatusFilePath, context, field, `Expected ${field} to be a non-negative number of seconds`, value);
}
function parseRunStatusBlockProbe(value, field, runStatusFilePath, context) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["duration_seconds", "cutoff_seconds"], field, runStatusFilePath, context);
  return {
    duration_seconds: runStatusBlockSeconds(record.duration_seconds, `${field}.duration_seconds`, runStatusFilePath, context),
    cutoff_seconds: runStatusBlockSeconds(record.cutoff_seconds, `${field}.cutoff_seconds`, runStatusFilePath, context)
  };
}
var init_run_status_block_probe_codec = __esm(() => {
  init_run_status_boundaries();
});

// issues/.scripts/lifecycle/run-status-verdict/run-status-ledger-codec.ts
function reduceRunStatusBlockLedger(events, onError) {
  const openedById = new Map;
  const unresolvedById = new Set;
  let latestAmendmentRecovery;
  for (const [eventIndex, event] of events.entries()) {
    const field = `${eventIndex}`;
    if (event.event === "opened") {
      if (openedById.has(event.block_id)) {
        onError(field, "Duplicate block_id in blocked ledger", event.block_id);
      }
      openedById.set(event.block_id, event);
      unresolvedById.add(event.block_id);
      continue;
    }
    const opened = openedById.get(event.block_id);
    if (opened === undefined) {
      onError(field, "Resolved block event requires a prior opening", event.block_id);
    }
    if (!unresolvedById.has(event.block_id)) {
      onError(field, "Resolved block event cannot resolve the same block twice", event.block_id);
    }
    unresolvedById.delete(event.block_id);
    if (!RUN_STATUS_BLOCK_SOURCE_RESUMING_ACTIONS.includes(event.resolution_action)) {
      latestAmendmentRecovery = { opened, resolved: event };
    }
  }
  return {
    openedById,
    unresolvedOpenedEvents: events.filter((event) => event.event === "opened" && unresolvedById.has(event.block_id)),
    ...latestAmendmentRecovery === undefined ? {} : { latestAmendmentRecovery }
  };
}
function parseRunStatusBlockRouteForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  const kind = runStatusBlockClosedString(record.kind, `${field}.kind`, vocabulary.routeKinds, runStatusFilePath, context);
  if (kind === "operator-decision") {
    assertRunStatusExactKeys(record, ["kind", "necessity"], field, runStatusFilePath, context);
    return { kind, necessity: runStatusBlockText(record.necessity, `${field}.necessity`, runStatusFilePath, context) };
  }
  if (kind === "pre-existing-quality-failure") {
    assertRunStatusExactKeys(record, ["kind"], field, runStatusFilePath, context);
    return { kind };
  }
  if (kind === "environmental") {
    assertRunStatusExactKeys(record, ["kind", "wall", "failing_check", "probe"], field, runStatusFilePath, context);
    return {
      kind,
      wall: runStatusBlockText(record.wall, `${field}.wall`, runStatusFilePath, context),
      failing_check: runStatusBlockText(record.failing_check, `${field}.failing_check`, runStatusFilePath, context),
      ...record.probe === undefined ? {} : { probe: parseRunStatusBlockProbe(record.probe, `${field}.probe`, runStatusFilePath, context) }
    };
  }
  assertRunStatusExactKeys(record, ["kind", "route_target"], field, runStatusFilePath, context);
  return {
    kind,
    route_target: runStatusBlockRouteTarget(record.route_target, `${field}.route_target`, runStatusFilePath, context)
  };
}
function parseOpenedRunStatusBlockEventForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["event", "block_id", "source_step", "slot", "recorded_at", "blocking_clause", "evidence", "route"], field, runStatusFilePath, context);
  return {
    event: "opened",
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    source_step: runStatusBlockSourceStep(record.source_step, `${field}.source_step`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    blocking_clause: runStatusBlockText(record.blocking_clause, `${field}.blocking_clause`, runStatusFilePath, context),
    evidence: runStatusBlockText(record.evidence, `${field}.evidence`, runStatusFilePath, context),
    route: parseRunStatusBlockRouteForJudge(record.route, `${field}.route`, vocabulary, runStatusFilePath, context)
  };
}
function parseResolvedRunStatusBlockEventForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["event", "block_id", "slot", "recorded_at", "resolution_action", "resume_step"], field, runStatusFilePath, context);
  return {
    event: "resolved",
    block_id: runStatusBlockId(record.block_id, `${field}.block_id`, runStatusFilePath, context),
    slot: runStatusClosedString(record.slot, `${field}.slot`, RUN_STATUS_SLOTS, runStatusFilePath, context),
    recorded_at: runStatusBlockTimestamp(record.recorded_at, `${field}.recorded_at`, runStatusFilePath, context),
    resolution_action: runStatusBlockClosedString(record.resolution_action, `${field}.resolution_action`, vocabulary.resolutionActions, runStatusFilePath, context),
    resume_step: runStatusBlockClosedString(record.resume_step, `${field}.resume_step`, [...RUN_STATUS_BLOCK_SOURCE_STEPS, ...RUN_STATUS_BLOCK_RECOVERY_STEPS], runStatusFilePath, context)
  };
}
function parseRunStatusBlockedLedgerForJudge(...[value, field, vocabulary, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, ["events"], field, runStatusFilePath, context);
  if (!Array.isArray(record.events)) {
    throwRunStatusContentError(runStatusFilePath, context, `${field}.events`, `Expected ${field}.events to be an array`, record.events);
  }
  const events = record.events.map((entry, eventIndex) => {
    const eventField = `${field}.events.${eventIndex}`;
    const eventRecord = runStatusAsMap(entry, eventField, runStatusFilePath, context);
    const eventName = runStatusClosedString(eventRecord.event, `${eventField}.event`, ["opened", "resolved"], runStatusFilePath, context);
    return eventName === "opened" ? parseOpenedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context) : parseResolvedRunStatusBlockEventForJudge(eventRecord, eventField, vocabulary, runStatusFilePath, context);
  });
  const reduction = reduceRunStatusBlockLedger(events, (eventIndex, message, observed, allowed) => throwRunStatusContentError(runStatusFilePath, context, `${field}.events.${eventIndex}`, message, observed, allowed));
  for (const [eventIndex, event] of events.entries()) {
    if (event.event === "resolved") {
      const opened = reduction.openedById.get(event.block_id);
      if (opened === undefined)
        throw new Error(`Missing opened block event for ${event.block_id}`);
      assertRunStatusBlockResolution(opened, event, `${field}.events.${eventIndex}`, runStatusFilePath, context, "replay");
    }
  }
  return { events };
}
function parseRunStatusOptionallyBlockedRecordsForJudge(...[value, field, allowed, runStatusFilePath, context]) {
  const record = runStatusAsMap(value, field, runStatusFilePath, context);
  assertRunStatusExactKeys(record, [...allowed.keys, "blocked"], field, runStatusFilePath, context);
  return {
    ...allowed.keys.reduce((records, key) => {
      const entry = record[key];
      return entry === undefined ? records : { ...records, [key]: runStatusRecordValue(key, entry, `${field}.${key}`, runStatusFilePath, context) };
    }, {}),
    ...record.blocked === undefined ? {} : {
      blocked: parseRunStatusBlockedLedgerForJudge(record.blocked, `${field}.blocked`, allowed.blockVocabulary, runStatusFilePath, context)
    }
  };
}
function widenedRunStatusRecordsParserForJudge(blockVocabulary) {
  return (value, field, runStatusFilePath, context) => parseRunStatusOptionallyBlockedRecordsForJudge(value, field, { keys: RUN_STATUS_RECORD_KEYS, blockVocabulary }, runStatusFilePath, context);
}
var parseRunStatusV7RecordsForJudge, parseRunStatusV8RecordsForJudge, parseRunStatusV9RecordsForJudge;
var init_run_status_ledger_codec = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_block_probe_codec();
  parseRunStatusV7RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V7);
  parseRunStatusV8RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V8);
  parseRunStatusV9RecordsForJudge = widenedRunStatusRecordsParserForJudge(RUN_STATUS_BLOCK_VOCABULARY_V9);
});

// issues/.scripts/lifecycle/run-status-verdict/run-status-verdict-policy.ts
var RECOVERY_PHASES, RECOVERY_ONLY_STEPS;
var init_run_status_verdict_policy = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_ledger_codec();
  RECOVERY_PHASES = new Set(["I-ready", "C-ready", "C-fix"]);
  RECOVERY_ONLY_STEPS = new Set([
    "implementation.synthesize",
    "fidelity.audit",
    "fidelity.repair",
    "fidelity.operator-direction"
  ]);
});

// issues/.scripts/lifecycle/run-status-verdict.ts
var init_run_status_verdict = __esm(() => {
  init_run_status_ledger_codec();
  init_run_status_verdict_policy();
});

// issues/.scripts/lifecycle/run-status-store.ts
var init_run_status_store = __esm(() => {
  init_js_yaml();
  init_lifecycle_model();
  init_run_status_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_issue_state_fields_codec();
  init_creation_gate_policy();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_effects();
});

// issues/.scripts/lifecycle/merge-status-effects.ts
var init_merge_status_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/merge-status-reconciliation.ts
var init_merge_status_reconciliation = __esm(() => {
  init_atomic_rename();
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_effects();
});

// issues/.scripts/lifecycle/model-risk-classifier.ts
var init_model_risk_classifier = () => {};

// issues/.scripts/lifecycle/model-risk-response.ts
var init_model_risk_response = __esm(() => {
  init_execution_policy();
  init_model_risk_classifier();
});

// issues/.scripts/lifecycle/token-ledger-model.ts
var TOKEN_LEDGER_PROTOCOL_V1 = "token-ledger/v1";
var init_token_ledger_model = () => {};

// issues/.scripts/lifecycle/token-ledger-codec.ts
function tokenLedgerHeader(protocol) {
  return `protocol: ${protocol}
rows:
`;
}
var USAGE_YAML_KEYS, ROW_V3_KEYS, ROW_V4_KEYS, ROW_KEYS, TOKEN_LEDGER_HEADER, TOKEN_LEDGER_EMPTY_DOCUMENT;
var init_token_ledger_codec = __esm(() => {
  init_config_state_codec();
  init_model_risk_response();
  init_run_status_protocol();
  init_token_ledger_model();
  USAGE_YAML_KEYS = {
    inputTokens: "input_tokens",
    cacheReadTokens: "cache_read_tokens",
    cacheCreationTokens: "cache_creation_tokens",
    outputTokens: "output_tokens"
  };
  ROW_V3_KEYS = ["risk_response", "cost_usd"];
  ROW_V4_KEYS = ["outcome"];
  ROW_KEYS = [
    "step",
    "slot",
    "runtime",
    "model",
    "context_tokens",
    ...Object.values(USAGE_YAML_KEYS),
    ...ROW_V3_KEYS,
    ...ROW_V4_KEYS,
    "dispatched_at",
    "verified_at"
  ];
  TOKEN_LEDGER_HEADER = tokenLedgerHeader(TOKEN_LEDGER_PROTOCOL_V1);
  TOKEN_LEDGER_EMPTY_DOCUMENT = `protocol: ${TOKEN_LEDGER_PROTOCOL_V1}
rows: []
`;
});

// issues/.scripts/lifecycle/token-ledger-aggregate-codec.ts
var TOTALS_KEYS;
var init_token_ledger_aggregate_codec = __esm(() => {
  init_config_state_codec();
  init_run_status_protocol();
  init_token_ledger_model();
  init_token_ledger_codec();
  TOTALS_KEYS = ["dispatches", "context_tokens", ...Object.values(USAGE_YAML_KEYS)];
});

// issues/.scripts/lifecycle/token-ledger-store.ts
var init_token_ledger_store = __esm(() => {
  init_config_state_codec();
  init_drill_marker();
  init_merge_status_reconciliation();
  init_repository_discovery();
  init_run_status_protocol();
  init_run_status_store();
  init_token_ledger_codec();
  init_token_ledger_aggregate_codec();
  init_token_ledger_model();
});
// issues/.scripts/lifecycle/issue-state-fields-store.ts
var init_issue_state_fields_store = __esm(() => {
  init_config_state_codec();
  init_creation_gate_policy();
  init_lifecycle_model();
  init_issue_state_fields_codec();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/run-status-transitions.ts
var init_run_status_transitions = __esm(() => {
  init_run_status_protocol();
  init_config_state_codec();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_merge_status_reconciliation();
});

// issues/.scripts/lifecycle/run-status-migration.ts
var init_run_status_migration = __esm(() => {
  init_js_yaml();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_transitions();
});

// issues/.scripts/check-overlap/check-overlap.ts
var init_check_overlap = () => {};

// issues/.scripts/lifecycle/check-overlap-gate.ts
var init_check_overlap_gate = __esm(() => {
  init_check_overlap();
});

// issues/.scripts/lifecycle/run-status-blocks/run-status-block-contract.ts
var init_run_status_block_contract = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_transitions();
  init_check_overlap_gate();
  init_token_ledger_store();
  init_run_status_effects();
});

// issues/.scripts/lifecycle/run-status-blocks/environmental-probe.ts
var init_environmental_probe = __esm(() => {
  init_child_process();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/boundary-error.ts
var init_boundary_error = () => {};

// issues/.scripts/task-recovery/recovery-model.ts
var init_recovery_model = () => {};

// issues/.scripts/verification/verification-model.ts
var VERIFICATION_LEDGER_EXTENSION = ".json", VERIFICATION_LEDGER_FILE_NAME;
var init_verification_model = __esm(() => {
  init_recovery_model();
  VERIFICATION_LEDGER_FILE_NAME = `ledger${VERIFICATION_LEDGER_EXTENSION}`;
});

// issues/.scripts/verification/verification-requirements.ts
var init_verification_requirements = __esm(() => {
  init_verification_model();
});

// issues/.scripts/verification/verification-codec.ts
var init_verification_codec = __esm(() => {
  init_boundary_error();
  init_verification_model();
  init_verification_requirements();
});

// issues/.scripts/lifecycle/run-status-blocks/quality-failure-evidence.ts
var init_quality_failure_evidence = __esm(() => {
  init_verification_codec();
  init_verification_model();
  init_run_status_block_contract();
});

// issues/.scripts/lifecycle/run-status-blocks/run-status-block-operations.ts
var init_run_status_block_operations = __esm(() => {
  init_lifecycle_model();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_run_status_boundaries();
  init_merge_status_reconciliation();
  init_run_status_transitions();
  init_creation_gate_policy();
  init_config_state_codec();
  init_environmental_probe();
  init_quality_failure_evidence();
  init_run_status_block_contract();
});

// issues/.scripts/lifecycle/run-status-blocks.ts
var init_run_status_blocks = __esm(() => {
  init_run_status_block_contract();
  init_run_status_block_operations();
});
// issues/.scripts/task-recovery/recovery-effects.ts
var init_recovery_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/task-recovery/recovery-fingerprint.ts
var NUL;
var init_recovery_fingerprint = __esm(() => {
  init_boundary_error();
  init_recovery_effects();
  NUL = String.fromCharCode(0);
});

// issues/.scripts/quality/gate-memo.ts
var init_gate_memo = __esm(() => {
  init_child_process();
  init_recovery_fingerprint();
});

// issues/.scripts/quality/quality-contract.ts
var QUALITY_MAINTAINER_FORMAT_PATHS, QUALITY_MAINTAINER_DOCS_PATHS, QUALITY_MAINTAINER_SELF_TEST_PATHS, QUALITY_MAINTAINER_BUILD_PATHS, QUALITY_PRETTIER_ARGS;
var init_quality_contract = __esm(() => {
  QUALITY_MAINTAINER_FORMAT_PATHS = ["docs", "issues/config.yaml", "README.md"];
  QUALITY_MAINTAINER_DOCS_PATHS = ["skills/init-issues/scripts/doc-budget-lint.ts"];
  QUALITY_MAINTAINER_SELF_TEST_PATHS = [
    "issues/.scripts/assert-dependency-cruiser-analysis.ts",
    "issues/.scripts/assert-jscpd-analysis.ts",
    "issues/.scripts/auto-commit-if-dirty.ts",
    "issues/.scripts/format-staged-check.ts",
    "issues/.scripts/merge-branch.ts",
    "issues/.scripts/prune-worktree.ts",
    "herdr/plugin.ts",
    "skills/consult-issue/scripts/derive-series-markers.ts",
    "skills/init-issues/scripts/sync-payload.ts",
    "skills/init-issues/scripts/doc-budget-lint.ts"
  ];
  QUALITY_MAINTAINER_BUILD_PATHS = [
    "herdr/plugin.ts",
    "skills/consult-issue/scripts/derive-series-markers.ts",
    "skills/init-issues/scripts/sync-payload.ts",
    "skills/init-issues/scripts/doc-budget-lint.ts"
  ];
  QUALITY_PRETTIER_ARGS = ["--print-width", "120", "--single-quote", "--trailing-comma", "none"];
});

// issues/.scripts/quality/quality-command.ts
var init_quality_command = __esm(() => {
  init_child_process();
});

// issues/.scripts/quality/maintainer-gate.ts
import * as path3 from "path";
var MAINTAINER_STEP_DEFINITIONS, MAINTAINER_STEP_NAMES;
var init_maintainer_gate = __esm(() => {
  init_config_state_codec();
  init_quality_contract();
  init_gate_memo();
  init_quality_command();
  MAINTAINER_STEP_DEFINITIONS = {
    format: {
      paths: QUALITY_MAINTAINER_FORMAT_PATHS,
      shape: "single",
      command: (targets, scriptsDir) => ({
        operation: path3.join(scriptsDir, "node_modules", ".bin", "prettier"),
        args: [...QUALITY_PRETTIER_ARGS, "--check", ...targets]
      })
    },
    docs: {
      paths: QUALITY_MAINTAINER_DOCS_PATHS,
      shape: "per-target",
      command: (targets) => ({ operation: "bun", args: ["--no-install", ...targets] })
    },
    "self-test": {
      paths: QUALITY_MAINTAINER_SELF_TEST_PATHS,
      shape: "per-target",
      command: (targets) => ({ operation: "bun", args: ["--no-install", ...targets, "--self-test"] })
    },
    build: {
      paths: QUALITY_MAINTAINER_BUILD_PATHS,
      shape: "single",
      command: (targets) => ({
        operation: "bun",
        args: ["build", ...targets, "--target", "bun", "--outdir", "issues/run/quality/maintainer-build"]
      })
    }
  };
  MAINTAINER_STEP_NAMES = Object.keys(MAINTAINER_STEP_DEFINITIONS);
});

// issues/.scripts/lifecycle/run-status-block-repository.ts
var init_run_status_block_repository = __esm(() => {
  init_child_process();
  init_gate_memo();
  init_maintainer_gate();
  init_config_state_codec();
  init_repository_discovery();
  init_repository_discovery();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_blocks();
});

// issues/.scripts/lifecycle/execution-packet-codec.ts
var init_execution_packet_codec = () => {};

// issues/.scripts/lifecycle/packet-parallel-policy.ts
var init_packet_parallel_policy = __esm(() => {
  init_execution_packet_codec();
});

// issues/.scripts/lifecycle/execution-packet-store.ts
var IMPLEMENTER_CHILD_TASK_HEADER;
var init_execution_packet_store = __esm(() => {
  init_execution_packet_codec();
  init_packet_parallel_policy();
  init_run_status_protocol();
  init_run_status_store();
  init_issue_state_fields_store();
  IMPLEMENTER_CHILD_TASK_HEADER = [
    "You are an implementer child executing exactly one execution packet.",
    "",
    "- Edit, create, or delete only canonical paths that the packet Checklist explicitly instructs you to modify. Ground first and Acceptance paths are read/execute context, not edit authority; Constraints only narrow or forbid. `issues/config.yaml` and `docs/` are legal only when the Checklist explicitly requires modifying them; unnamed paths are forbidden.",
    "- Never edit generated `skills/init-issues/payload/`, `issues/worktrees/`, `node_modules/`, dependency manifests or lockfiles, or dependency directories. Add no dependency.",
    "- Do nothing outside this packet, and never revert a previous packet\u2019s accepted work.",
    "- Exception: paths this packet lists as `Fence-exempt prior-packet paths` may be edited when a required gate or Acceptance command mandates repairing them; repair only \u2014 reverting or removing accepted work remains forbidden.",
    "- Do not stage or commit. Staging or committing is a scope failure.",
    "- On any ambiguity, stop and report it. Never guess.",
    "- Your diff is the only evidence that counts. Your summary is not read as proof of anything."
  ].join(`
`);
});

// issues/.scripts/lifecycle/grounding-scan.ts
var init_grounding_scan = () => {};

// issues/.scripts/lifecycle/grounding-manifest.ts
var init_grounding_manifest = __esm(() => {
  init_atomic_rename();
  init_boundary_error();
  init_config_state_codec();
  init_grounding_scan();
  init_recovery_fingerprint();
});

// issues/.scripts/lifecycle/preflight-ready.ts
var init_preflight_ready = __esm(() => {
  init_recovery_fingerprint();
  init_config_state_codec();
  init_execution_packet_codec();
  init_execution_packet_store();
  init_grounding_manifest();
  init_quality_command();
  init_merge_status_reconciliation();
  init_run_status_block_repository();
  init_run_status_blocks();
  init_run_status_store();
});

// issues/.scripts/lifecycle/lifecycle-repository.ts
import * as fs3 from "fs";
import * as path4 from "path";
function isJsonYamlMap(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function jsonArraysEqual(left, right) {
  return left.length === right.length && left.every((item, index) => jsonValuesEqual(item, right[index]));
}
function jsonMapsEqual(left, right) {
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every((key) => (key in right) && jsonValuesEqual(left[key], right[key]));
}
function jsonValuesEqual(left, right) {
  if (Array.isArray(left) || Array.isArray(right))
    return Array.isArray(left) && Array.isArray(right) && jsonArraysEqual(left, right);
  if (isJsonYamlMap(left) || isJsonYamlMap(right))
    return isJsonYamlMap(left) && isJsonYamlMap(right) && jsonMapsEqual(left, right);
  return left === right;
}
function issueMasterSettingsPath(repoRoot) {
  return path4.join(repoRoot, ".claude", "settings.json");
}
function assertIssueMasterEntryMatches(check) {
  if (jsonValuesEqual(check.expected, check.actual))
    return;
  throw new IssueMasterSettingsError(`Refusing to overwrite a divergent issue-master settings entry ${JSON.stringify({
    file: normalizeAbsolutePath(check.settingsPath),
    entry: check.entryKey,
    expected: check.expected,
    actual: check.actual
  })}`);
}
function parseIssueMasterSettings(raw, settingsPath) {
  const parsed = (() => {
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new IssueMasterSettingsError(`Unable to parse ${normalizeAbsolutePath(settingsPath)}: ${error instanceof Error ? error.message : String(error)}`);
    }
  })();
  if (!isJsonYamlMap(parsed))
    throw new IssueMasterSettingsError(`Expected a JSON object in ${normalizeAbsolutePath(settingsPath)}`);
  return parsed;
}
function readIssueMasterSettings(settingsPath) {
  if (!fs3.existsSync(settingsPath))
    return null;
  return parseIssueMasterSettings(fs3.readFileSync(settingsPath, "utf8"), settingsPath);
}
var ISSUE_MASTER_SCRIPTS_DIR = "${CLAUDE_PROJECT_DIR}/issues/.scripts", ISSUE_MASTER_HOOK_TIMEOUT_SECONDS = 120, ISSUE_MASTER_HOOK_EVENTS, ISSUE_MASTER_SETTINGS_ENTRIES, IssueMasterSettingsError;
var init_lifecycle_repository = __esm(() => {
  init_run_status_protocol();
  init_creation_gate_policy();
  init_issue_state_fields_codec();
  init_lifecycle_model();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_boundaries();
  init_repository_discovery();
  init_run_status_block_repository();
  init_preflight_ready();
  ISSUE_MASTER_HOOK_EVENTS = ["SessionStart", "Stop"];
  ISSUE_MASTER_SETTINGS_ENTRIES = {
    statusLine: {
      type: "command",
      command: `bun "${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-context-statusline.ts"`
    },
    SessionStart: {
      matcher: "",
      hooks: [
        {
          type: "command",
          command: "bun",
          args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-session-start.ts`],
          timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
        }
      ]
    },
    Stop: {
      matcher: "",
      hooks: [
        {
          type: "command",
          command: "bun",
          args: [`${ISSUE_MASTER_SCRIPTS_DIR}/issue-master-stop-hook.ts`],
          timeout: ISSUE_MASTER_HOOK_TIMEOUT_SECONDS
        }
      ]
    }
  };
  IssueMasterSettingsError = class IssueMasterSettingsError extends Error {
  };
});

// issues/.scripts/lifecycle/packet-worktree-effects.ts
var init_packet_worktree_effects = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/write-root-guard.ts
var init_write_root_guard = __esm(() => {
  init_config_state_codec();
});

// issues/.scripts/lifecycle/packet-worktree.ts
var init_packet_worktree = __esm(() => {
  init_packet_worktree_effects();
  init_write_root_guard();
});
// issues/.scripts/lifecycle/artifact-registry-codec.ts
var init_artifact_registry_codec = () => {};

// issues/.scripts/lifecycle/artifact-registry-store.ts
var init_artifact_registry_store = __esm(() => {
  init_config_state_codec();
  init_merge_status_reconciliation();
  init_run_status_protocol();
  init_repository_discovery();
  init_artifact_registry_codec();
});

// issues/.scripts/lifecycle/context-packet-model.ts
var init_context_packet_model = () => {};

// issues/.scripts/lifecycle/context-packet-codec.ts
var init_context_packet_codec = __esm(() => {
  init_context_packet_model();
  init_execution_policy();
});

// issues/.scripts/lifecycle/artifact-budget.ts
var init_artifact_budget = __esm(() => {
  init_context_packet_codec();
});

// issues/.scripts/lifecycle/artifact-budget-store.ts
var init_artifact_budget_store = __esm(() => {
  init_artifact_budget();
  init_run_status_protocol();
  init_run_status_store();
});

// issues/.scripts/lifecycle/decision-table-codec.ts
var init_decision_table_codec = () => {};

// issues/.scripts/lifecycle/alignment-codec.ts
var init_alignment_codec = __esm(() => {
  init_js_yaml();
  init_decision_table_codec();
});

// issues/.scripts/lifecycle/decisions-merge.ts
var init_decisions_merge = () => {};

// issues/.scripts/lifecycle/decisions-merge-store.ts
var init_decisions_merge_store = __esm(() => {
  init_alignment_codec();
  init_alignment_codec();
  init_decision_table_codec();
  init_decisions_merge();
  init_run_status_protocol();
  init_run_status_store();
});

// issues/.scripts/lifecycle/risk-claims.ts
var init_risk_claims = __esm(() => {
  init_decisions_merge();
});

// issues/.scripts/lifecycle/context-packet-policy.ts
var DECISION_SECTIONS, INDEPENDENT_POSITION_SECTIONS, OWNED_CONSULTANT_SECTIONS, CLASSIFY_DEBATE_SECTIONS, BLOCK_RECOVERY_CONSULT_SECTIONS;
var init_context_packet_policy = __esm(() => {
  DECISION_SECTIONS = [
    "## Decision Table",
    "## Outside Frame"
  ];
  INDEPENDENT_POSITION_SECTIONS = [
    "# Position",
    "# Recommended Direction",
    "# Risks",
    "# Simpler Alternative",
    "# Checklist",
    ...DECISION_SECTIONS
  ];
  OWNED_CONSULTANT_SECTIONS = [
    ...INDEPENDENT_POSITION_SECTIONS,
    "## Rebuttal Addendum",
    "## Addendum Log"
  ];
  CLASSIFY_DEBATE_SECTIONS = [
    ...DECISION_SECTIONS,
    "## Rebuttal Addendum"
  ];
  BLOCK_RECOVERY_CONSULT_SECTIONS = [
    ...CLASSIFY_DEBATE_SECTIONS,
    "## Addendum Log"
  ];
});

// issues/.scripts/lifecycle/context-packet-artifacts.ts
var init_context_packet_artifacts = __esm(() => {
  init_context_packet_codec();
  init_alignment_codec();
  init_decision_table_codec();
  init_decisions_merge();
  init_risk_claims();
  init_context_packet_policy();
  init_recovery_fingerprint();
  init_config_state_codec();
  init_grounding_scan();
});

// issues/.scripts/lifecycle/context-packet-steps.ts
function consultantPostconditions(section, recordKey) {
  return [
    `The active slot's own consultant file carries a substantive \`${section}\`.`,
    `One \`status-record\` writes \`${recordKey}\` with the successor derived from live artifacts.`
  ];
}
function alignmentPostconditions(recordKey, values) {
  return [
    "`planning/alignment.yaml` classifies every row pair as `agree`, `conflict`, or `unmatched`, cites the source fork ids, and states an escalation verdict with its reason.",
    `One \`status-record\` writes \`${recordKey}\` with \`${values}\`.`
  ];
}
var CONTEXT_PACKET_STEPS;
var init_context_packet_steps = __esm(() => {
  init_context_packet_policy();
  CONTEXT_PACKET_STEPS = {
    "unified.position.a": {
      semanticKey: "unified_position",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("# Position", "unified.position.a complete")
    },
    "unified.position.b": {
      semanticKey: "unified_position",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("# Position", "unified.position.b complete")
    },
    "unified.rebuttal.a": {
      semanticKey: "unified_rebuttal",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "unified.rebuttal.a complete")
    },
    "unified.rebuttal.b": {
      semanticKey: "unified_rebuttal",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "unified.rebuttal.b complete")
    },
    "unified.escalation.classify": {
      semanticKey: "unified_escalation_classify",
      slot: "a",
      owner: "a",
      expectedPostconditions: [
        "A debate with no decision-level fork continues into the unified synthesis in the same invocation; a real fork leaves the split lane to run and names the fork in the active `plan.md`.",
        "One `status-record` writes `unified.escalation.classify` with `required` or `not-required`."
      ]
    },
    "unified.align": {
      semanticKey: "unified_align",
      slot: "a",
      owner: "a",
      expectedPostconditions: alignmentPostconditions("unified.align", "agree`, `contested`, or `split")
    },
    "unified.synthesize": {
      semanticKey: "unified_synthesize",
      slot: "a",
      owner: "a",
      expectedPostconditions: [
        "`implementation/plan.md` is one combined brief carrying stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.",
        "The applicable advisory quality standards appear as named execution constraints.",
        "One `status-record` writes `unified.synthesize` with `complete`."
      ]
    },
    "planning.position.a": {
      semanticKey: "planning_position",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("# Position", "planning.position.a complete")
    },
    "planning.position.b": {
      semanticKey: "planning_position",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("# Position", "planning.position.b complete")
    },
    "planning.align": {
      semanticKey: "planning_align",
      slot: "a",
      owner: "a",
      expectedPostconditions: alignmentPostconditions("planning.align", "agree` or `contested")
    },
    "planning.rebuttal.round1.a": {
      semanticKey: "planning_rebuttal_round1",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "planning.rebuttal.round1.a complete")
    },
    "planning.rebuttal.round1.b": {
      semanticKey: "planning_rebuttal_round1",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "planning.rebuttal.round1.b complete")
    },
    "planning.rebuttal.round2.classify": {
      semanticKey: "planning_rebuttal_round2_classify",
      slot: "a",
      owner: "a",
      expectedPostconditions: [
        "No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.",
        "One `status-record` writes `planning.rebuttal.round2.classify` with `required` or `not-required`."
      ]
    },
    "planning.rebuttal.round2.a": {
      semanticKey: "planning_rebuttal_round2",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "planning.rebuttal.round2.a complete")
    },
    "planning.rebuttal.round2.b": {
      semanticKey: "planning_rebuttal_round2",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "planning.rebuttal.round2.b complete")
    },
    "planning.synthesize": {
      semanticKey: "planning_synthesize",
      slot: "a",
      owner: "a",
      expectedPostconditions: [
        "`planning/plan.md` is one coherent decision brief with stable `D1..Dn` decision IDs and `## Execution Packets`, each citing an active `D`.",
        "`## Review Addendum` and `## Addendum Log` survive the rewrite.",
        "One `status-record` writes `planning.synthesize` with `complete`."
      ]
    },
    "implementation.position.a": {
      semanticKey: "implementation_position",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("# Position", "implementation.position.a complete")
    },
    "implementation.position.b": {
      semanticKey: "implementation_position",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("# Position", "implementation.position.b complete")
    },
    "implementation.rebuttal.round1.a": {
      semanticKey: "implementation_rebuttal_round1",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "implementation.rebuttal.round1.a complete")
    },
    "implementation.rebuttal.round1.classify": {
      semanticKey: "implementation_rebuttal_round1_classify",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "Convergent positions continue into synthesis in the same invocation; a real fork leaves the rebuttal round to run.",
        "One `status-record` writes `implementation.rebuttal.round1.classify` with `required` or `not-required`."
      ]
    },
    "implementation.rebuttal.round1.b": {
      semanticKey: "implementation_rebuttal_round1",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("## Rebuttal Addendum", "implementation.rebuttal.round1.b complete")
    },
    "implementation.rebuttal.round2.classify": {
      semanticKey: "implementation_rebuttal_round2_classify",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "No real fork continues into synthesis in the same invocation; a real fork writes `## Frozen Fork Brief - <fork-id>` into the active `plan.md`.",
        "One `status-record` writes `implementation.rebuttal.round2.classify` with `required` or `not-required`."
      ]
    },
    "implementation.rebuttal.round2.a": {
      semanticKey: "implementation_rebuttal_round2",
      slot: "a",
      owner: "a",
      expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "implementation.rebuttal.round2.a complete")
    },
    "implementation.rebuttal.round2.b": {
      semanticKey: "implementation_rebuttal_round2",
      slot: "b",
      owner: "b",
      expectedPostconditions: consultantPostconditions("### Rebuttal Round 2", "implementation.rebuttal.round2.b complete")
    },
    "implementation.synthesize": {
      semanticKey: "implementation_synthesize",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "`implementation/plan.md` is one execution brief carrying `## Execution Packets`, each citing an active `D`.",
        "The applicable advisory quality standards appear as named execution constraints.",
        "One `status-record` writes `implementation.synthesize` with `complete`."
      ]
    },
    "fidelity.audit": {
      semanticKey: "fidelity_audit",
      slot: "a",
      owner: "a",
      expectedPostconditions: [
        "Slot A's `## Fidelity Audit` records the verdict, the audited implementation-plan revision, and the mismatch list.",
        "One `status-record` writes `fidelity.audit` with `faithful` or `drift`."
      ]
    },
    "fidelity.repair": {
      semanticKey: "fidelity_repair",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "Every mismatch the audit listed is repaired in `implementation/plan.md`.",
        "One `status-record` writes `fidelity.repair` with `complete`."
      ]
    },
    "implementation.execute": {
      semanticKey: "implementation_execute",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "The worktree carries the plan's checklist items and its listed verification steps have run.",
        "One `status-record` writes `implementation.execute` with `complete` or `incomplete`."
      ]
    },
    "check.review": {
      semanticKey: "check_review",
      slot: null,
      owner: "review-sequence",
      expectedPostconditions: [
        "Findings are reported severity-ordered against the implementation contract.",
        "One `status-verdict` records the reviewing slot as `merge-ready` or `not-yet-merge-ready`."
      ]
    },
    "repair.execute": {
      semanticKey: "repair_execute",
      slot: "b",
      owner: "b",
      expectedPostconditions: [
        "The active `## Review Addendum` repair checklist is satisfied in the worktree.",
        "One `status-record` writes `repair.execute` with `complete` or `incomplete`."
      ]
    },
    "merge.execute": {
      semanticKey: "merge.execute",
      slot: null,
      owner: "merger",
      expectedPostconditions: [
        "The issue branch is merged, the issue folder and managed worktree are cleaned up, and the run stores are cleared."
      ]
    },
    "merge.shared-logic-hold": {
      semanticKey: "merge.shared-logic-hold",
      slot: null,
      owner: "merger",
      expectedPostconditions: ["The hold is reported to the operator; no merge is performed."]
    }
  };
});

// issues/.scripts/verification/verification-freshness.ts
var init_verification_freshness = __esm(() => {
  init_recovery_fingerprint();
  init_verification_model();
  init_verification_requirements();
});

// issues/.scripts/lifecycle/delta-verifier-packet.ts
var init_delta_verifier_packet = __esm(() => {
  init_execution_policy();
});

// issues/.scripts/lifecycle/qa-packet.ts
var init_qa_packet = __esm(() => {
  init_execution_policy();
});

// issues/.scripts/task-recovery/recovery-codec.ts
var init_recovery_codec = __esm(() => {
  init_boundary_error();
  init_lifecycle_model();
  init_recovery_model();
});

// issues/.scripts/lifecycle/context-packet-repository.ts
function implementationLaneSlot() {
  const slot = CONTEXT_PACKET_STEPS["implementation.execute"].slot;
  if (slot === null)
    throw new Error("Expected implementation.execute to name the implementation lane slot");
  return slot;
}
var IMPLEMENTATION_LANE_SLOT;
var init_context_packet_repository = __esm(() => {
  init_context_packet_model();
  init_context_packet_artifacts();
  init_context_packet_policy();
  init_context_packet_steps();
  init_execution_policy();
  init_verification_codec();
  init_verification_freshness();
  init_verification_model();
  init_config_state_codec();
  init_grounding_manifest();
  init_lifecycle_repository();
  init_delta_verifier_packet();
  init_packet_worktree();
  init_qa_packet();
  init_repository_discovery();
  init_run_status_protocol();
  init_run_status_boundaries();
  init_run_status_store();
  init_run_status_transitions();
  init_recovery_codec();
  init_recovery_fingerprint();
  init_recovery_model();
  IMPLEMENTATION_LANE_SLOT = implementationLaneSlot();
});

// issues/.scripts/lifecycle/context-packet-routing.ts
var init_context_packet_routing = __esm(() => {
  init_context_packet_model();
  init_context_packet_policy();
  init_context_packet_repository();
  init_run_status_boundaries();
  init_run_status_store();
  init_run_status_verdict();
});

// issues/.scripts/lifecycle/cli/pass-context-cli.ts
var init_pass_context_cli = __esm(() => {
  init_run_status_protocol();
  init_run_status_store();
  init_context_packet_codec();
  init_context_packet_repository();
  init_context_packet_routing();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-handlers.ts
var init_cli_handlers = __esm(() => {
  init_run_status_protocol();
  init_config_state_codec();
  init_repository_discovery();
  init_issue_state_fields_codec();
  init_issue_state_fields_store();
  init_run_status_boundaries();
  init_bootstrap_identity();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_run_status_migration();
  init_run_status_transitions();
  init_run_status_blocks();
  init_lifecycle_repository();
  init_packet_worktree();
  init_grounding_manifest();
  init_artifact_registry_codec();
  init_artifact_registry_store();
  init_token_ledger_store();
  init_token_ledger_codec();
  init_execution_packet_store();
  init_artifact_budget_store();
  init_decisions_merge_store();
  init_pass_context_cli();
});

// issues/.scripts/lifecycle/cli/cli-ledger-handlers.ts
var init_cli_ledger_handlers = __esm(() => {
  init_token_ledger_store();
  init_token_ledger_codec();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/repository-audit.ts
var init_repository_audit = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
});

// issues/.scripts/lifecycle/cli/brief-cli.ts
var init_brief_cli = __esm(() => {
  init_cli_handlers();
  init_context_packet_repository();
  init_delta_verifier_packet();
  init_packet_worktree();
  init_qa_packet();
});

// issues/.scripts/lifecycle/worktree-provision.ts
var init_worktree_provision = __esm(() => {
  init_child_process();
});

// issues/.scripts/lifecycle/packet-scratch-worktree.ts
var init_packet_scratch_worktree = __esm(() => {
  init_packet_worktree();
  init_worktree_provision();
});

// issues/.scripts/lifecycle/cli/packet-parallel-cli.ts
var init_packet_parallel_cli = __esm(() => {
  init_cli_handlers();
  init_execution_packet_store();
  init_packet_scratch_worktree();
  init_packet_worktree();
  init_run_status_store();
});

// issues/.scripts/lifecycle/lifecycle-cli.ts
var init_lifecycle_cli = __esm(() => {
  init_cli_handlers();
  init_brief_cli();
  init_packet_parallel_cli();
  init_cli_ledger_handlers();
});

// issues/.scripts/lifecycle/transition-cli.ts
var init_transition_cli = __esm(() => {
  init_config_state_codec();
  init_repository_discovery();
  init_lifecycle_cli();
});

// issues/.scripts/lifecycle/continuity-codec.ts
var CONTINUITY_DELEGATIONS_PROTOCOL = "continuity-delegations/v1", CONTINUITY_DEBT_PROTOCOL = "continuity-debt/v1";
var init_continuity_codec = __esm(() => {
  init_config_state_codec();
  init_run_status_protocol();
});

// issues/.scripts/lifecycle/continuity-store.ts
var EMPTY_DEBT_DOCUMENT, EMPTY_DELEGATIONS_DOCUMENT;
var init_continuity_store = __esm(() => {
  init_continuity_codec();
  init_merge_status_reconciliation();
  EMPTY_DEBT_DOCUMENT = `protocol: ${CONTINUITY_DEBT_PROTOCOL}
debt: []
`;
  EMPTY_DELEGATIONS_DOCUMENT = `protocol: ${CONTINUITY_DELEGATIONS_PROTOCOL}
delegations: []
`;
});

// issues/.scripts/lifecycle/continuity-commit.ts
var init_continuity_commit = __esm(() => {
  init_child_process();
  init_continuity_codec();
  init_merge_status_reconciliation();
  init_run_status_blocks();
});

// issues/.scripts/lifecycle/cli/cli-continuity-handlers.ts
var init_cli_continuity_handlers = __esm(() => {
  init_continuity_store();
  init_continuity_commit();
  init_continuity_codec();
  init_config_state_codec();
  init_repository_discovery();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-merge-hold.ts
var init_cli_merge_hold = __esm(() => {
  init_run_status_protocol();
  init_lifecycle_model();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_store();
  init_run_status_blocks();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-seed-deferred.ts
var init_cli_seed_deferred = __esm(() => {
  init_config_state_codec();
  init_issue_state_fields_codec();
  init_run_status_protocol();
  init_run_status_store();
  init_cli_handlers();
});

// issues/.scripts/lifecycle/cli/cli-core.ts
var init_cli_core = __esm(() => {
  init_config_state_codec();
  init_cli_ledger_handlers();
  init_repository_audit();
  init_lifecycle_cli();
  init_transition_cli();
  init_cli_continuity_handlers();
  init_cli_handlers();
  init_cli_merge_hold();
  init_cli_seed_deferred();
  init_packet_parallel_cli();
});

// issues/.scripts/lifecycle/series-creation.ts
var init_series_creation = __esm(() => {
  init_run_status_protocol();
  init_creation_gate_policy();
  init_config_state_codec();
  init_repository_discovery();
  init_run_status_transitions();
});

// issues/.scripts/lifecycle/broadcast-boundary.ts
var init_broadcast_boundary = __esm(() => {
  init_child_process();
  init_config_state_codec();
});

// issues/.scripts/lifecycle/issue-master-settings.ts
import * as fs4 from "fs";
import * as path5 from "path";
function writeIssueMasterSettings(settingsPath, settings) {
  fs4.mkdirSync(path5.dirname(settingsPath), { recursive: true });
  const temporaryPath = `${settingsPath}.tmp-${process.pid}-${Date.now()}`;
  fs4.writeFileSync(temporaryPath, `${JSON.stringify(settings, null, 2)}
`, "utf8");
  renameAtomicSync(temporaryPath, settingsPath);
}
function planIssueMasterStatusLine(settings, settingsPath) {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES.statusLine;
  const actual = settings.statusLine;
  if (actual === undefined)
    return { settings: { ...settings, statusLine: expected }, added: ["statusLine"] };
  assertIssueMasterEntryMatches({ settingsPath, entryKey: "statusLine", expected, actual });
  return { settings, added: [] };
}
function issueMasterHookContainer(settings, settingsPath) {
  const hooks = settings.hooks;
  if (hooks === undefined)
    return {};
  if (isJsonYamlMap(hooks))
    return hooks;
  throw new IssueMasterSettingsError(`Expected an object at hooks in ${normalizeAbsolutePath(settingsPath)}`);
}
function issueMasterEventHooks(hooks, settingsPath, event) {
  const entries = hooks[event];
  if (entries === undefined)
    return [];
  if (Array.isArray(entries))
    return entries;
  throw new IssueMasterSettingsError(`Expected an array at hooks.${event} in ${normalizeAbsolutePath(settingsPath)}`);
}
function planIssueMasterHookEntry(settings, settingsPath, event) {
  const expected = ISSUE_MASTER_SETTINGS_ENTRIES[event];
  const entryKey = `hooks.${event}[matcher=${JSON.stringify(expected.matcher)}]`;
  const hooks = issueMasterHookContainer(settings, settingsPath);
  const eventHooks = issueMasterEventHooks(hooks, settingsPath, event);
  const matching = eventHooks.filter((element) => isJsonYamlMap(element) && element.matcher === expected.matcher);
  if (event !== "SessionStart") {
    const actual = matching[0];
    if (actual === undefined)
      return { settings: { ...settings, hooks: { ...hooks, [event]: [...eventHooks, expected] } }, added: [entryKey] };
    assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
    return { settings, added: [] };
  }
  for (const actual of matching)
    assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual });
  const legacy = eventHooks.filter((element) => {
    if (!isJsonYamlMap(element) || element.matcher !== "clear")
      return false;
    const migrated = { ...element, matcher: expected.matcher };
    if (jsonValuesEqual(expected, migrated))
      return true;
    const hooksValue = element.hooks;
    const managedLookalike = Array.isArray(hooksValue) && hooksValue.some((hook) => isJsonYamlMap(hook) && Array.isArray(hook.args) && hook.args.some((argument) => typeof argument === "string" && argument.includes("issue-master-session-start.ts")));
    if (managedLookalike)
      assertIssueMasterEntryMatches({ settingsPath, entryKey, expected, actual: migrated });
    return false;
  });
  if (matching.length === 1 && legacy.length === 0)
    return { settings, added: [] };
  const managed = matching.length > 0 ? matching[0] : expected;
  const retained = eventHooks.filter((element) => !matching.includes(element) && !legacy.some((legacyEntry) => legacyEntry === element));
  const next = [...retained, managed];
  return { settings: { ...settings, hooks: { ...hooks, [event]: next } }, added: [entryKey] };
}
function stampIssueMasterSettings(repoRoot) {
  const settingsPath = issueMasterSettingsPath(repoRoot);
  const existing = readIssueMasterSettings(settingsPath);
  const plan = ISSUE_MASTER_HOOK_EVENTS.reduce((current, event) => {
    const next = planIssueMasterHookEntry(current.settings, settingsPath, event);
    return { settings: next.settings, added: [...current.added, ...next.added] };
  }, planIssueMasterStatusLine(existing ?? {}, settingsPath));
  if (plan.added.length === 0)
    return { status: "unchanged", added: [] };
  writeIssueMasterSettings(settingsPath, plan.settings);
  return { status: existing === null ? "created" : "updated", added: plan.added };
}
var init_issue_master_settings = __esm(() => {
  init_atomic_rename();
  init_config_state_codec();
  init_lifecycle_repository();
});

// issues/.scripts/lifecycle.ts
var init_lifecycle = __esm(() => {
  init_cli_core();
  init_lifecycle_model();
  init_run_status_model();
  init_first_add_timestamp();
  init_run_status_protocol();
  init_config_state_codec();
  init_drill_marker();
  init_repository_discovery();
  init_series_creation();
  init_issue_state_fields_store();
  init_run_status_boundaries();
  init_run_status_verdict();
  init_bootstrap_identity();
  init_run_status_store();
  init_merge_status_reconciliation();
  init_grounding_manifest();
  init_artifact_registry_codec();
  init_artifact_registry_store();
  init_artifact_budget();
  init_artifact_budget_store();
  init_alignment_codec();
  init_decision_table_codec();
  init_token_ledger_model();
  init_execution_packet_store();
  init_token_ledger_codec();
  init_token_ledger_store();
  init_run_status_transitions();
  init_run_status_blocks();
  init_lifecycle_repository();
  init_model_role_policy();
  init_model_risk_classifier();
  init_model_risk_response();
  init_creation_gate_policy();
  init_broadcast_boundary();
  init_repository_audit();
  init_issue_master_settings();
  if (false) {}
});

// issues/.scripts/nudge/profile-installer-runtime.ts
import * as fs5 from "fs";
import * as path6 from "path";
import { TextDecoder as NodeTextDecoder } from "util";
function collectIndices(text, marker) {
  const indices = [];
  let fromIndex = 0;
  while (fromIndex <= text.length) {
    const found = text.indexOf(marker, fromIndex);
    if (found === -1)
      return indices;
    indices.push(found);
    fromIndex = found + marker.length;
  }
  return indices;
}
function extendPastTrailingNewline(text, end) {
  if (text.slice(end, end + 2) === `\r
`)
    return end + 2;
  if (text.slice(end, end + 1) === `
`)
    return end + 1;
  return end;
}
function isStandaloneMarker(text, index, marker) {
  const end = index + marker.length;
  const startsLine = index === 0 || text[index - 1] === `
`;
  const endsLine = end === text.length || text[end] === `
` || text.slice(end, end + 2) === `\r
`;
  return startsLine && endsLine;
}
function validateStandaloneMarkers(profilePath, text, definition, indices) {
  const markersAreStandalone = indices.begin.every((index) => isStandaloneMarker(text, index, definition.beginMarker)) && indices.end.every((index) => isStandaloneMarker(text, index, definition.endMarker));
  if (!markersAreStandalone)
    throw new MarkerValidationError(profilePath, definition.label, "markers must occupy standalone lines");
}
function duplicateMarkerReason(beginIndices, endIndices) {
  const tokens = [
    ...beginIndices.map((index) => ({ kind: "begin", index })),
    ...endIndices.map((index) => ({ kind: "end", index }))
  ].sort((left, right) => left.index - right.index);
  return tokens[0].kind === "begin" && tokens[1].kind === "begin" ? "markers are nested" : "markers are duplicated";
}
function inspectManagedRange(profilePath, text, definition) {
  const beginIndices = collectIndices(text, definition.beginMarker);
  const endIndices = collectIndices(text, definition.endMarker);
  if (beginIndices.length === 0 && endIndices.length === 0)
    return null;
  validateStandaloneMarkers(profilePath, text, definition, { begin: beginIndices, end: endIndices });
  if (beginIndices.length === 0 || endIndices.length === 0)
    throw new MarkerValidationError(profilePath, definition.label, "missing begin/end marker pair");
  if (beginIndices.length !== 1 || endIndices.length !== 1)
    throw new MarkerValidationError(profilePath, definition.label, duplicateMarkerReason(beginIndices, endIndices));
  if (beginIndices[0] > endIndices[0])
    throw new MarkerValidationError(profilePath, definition.label, "markers are reversed");
  return { start: beginIndices[0], end: extendPastTrailingNewline(text, endIndices[0] + definition.endMarker.length) };
}
function appendManagedBlock(text, block, newline) {
  if (text.length === 0)
    return block;
  if (text.endsWith(`
`))
    return `${text}${block}`;
  return `${text}${newline}${block}`;
}
function upsertManagedBlock(definition, input) {
  const range = inspectManagedRange(input.profilePath, input.text, definition);
  if (range === null)
    return appendManagedBlock(input.text, input.block, input.newline);
  return `${input.text.slice(0, range.start)}${input.block}${input.text.slice(range.end)}`;
}
function upsertManagedBlocks(text, context) {
  let nextText = text;
  for (const definition of MANAGED_BLOCKS) {
    const render = definition.renderers[context.shell];
    if (render === undefined)
      continue;
    nextText = upsertManagedBlock(definition, {
      profilePath: context.profilePath,
      text: nextText,
      newline: context.newline,
      block: render(context.newline)
    });
  }
  return nextText;
}
function startsWithBytes(raw, prefix) {
  if (raw.length < prefix.length)
    return false;
  for (let index = 0;index < prefix.length; index += 1) {
    if (raw[index] !== prefix[index])
      return false;
  }
  return true;
}
function unsupportedBomReason(raw) {
  if (startsWithBytes(raw, [255, 254, 0, 0]))
    return "UTF-32LE BOM is not supported";
  if (startsWithBytes(raw, [0, 0, 254, 255]))
    return "UTF-32BE BOM is not supported";
  if (startsWithBytes(raw, [254, 255]))
    return "UTF-16BE BOM is not supported";
  return null;
}
function decodeText(input) {
  try {
    return input.decoder.decode(input.raw);
  } catch {
    throw new UnsupportedEncodingError(input.profilePath, input.reason);
  }
}
function detectNewline(text) {
  const match = text.match(/\r\n|\n/);
  return match?.[0] === `\r
` ? `\r
` : `
`;
}
function decodeExistingProfile(profilePath, raw) {
  const bomReason = unsupportedBomReason(raw);
  if (bomReason !== null)
    throw new UnsupportedEncodingError(profilePath, bomReason);
  if (raw.length >= 3 && raw[0] === 239 && raw[1] === 187 && raw[2] === 191) {
    const text2 = decodeText({
      decoder: new TextDecoder("utf-8", { fatal: true }),
      raw: raw.slice(3),
      profilePath,
      reason: "profile is not valid UTF-8 after the BOM"
    });
    return { kind: "existing", raw, text: text2, encoding: "utf8-bom", newline: detectNewline(text2) };
  }
  if (raw.length >= 2 && raw[0] === 255 && raw[1] === 254) {
    const text2 = decodeText({
      decoder: new NodeTextDecoder("utf-16le", { fatal: true }),
      raw: raw.slice(2),
      profilePath,
      reason: "profile is not valid UTF-16LE after the BOM"
    });
    return { kind: "existing", raw, text: text2, encoding: "utf16le", newline: detectNewline(text2) };
  }
  const text = decodeText({
    decoder: new TextDecoder("utf-8", { fatal: true }),
    raw,
    profilePath,
    reason: "profile is not valid UTF-8 and has no supported BOM"
  });
  if (text.includes("\x00"))
    throw new UnsupportedEncodingError(profilePath, "profile appears to use an unsupported encoding without a supported BOM");
  return { kind: "existing", raw, text, encoding: "utf8", newline: detectNewline(text) };
}
function concatBytes(left, right) {
  const joined = new Uint8Array(left.length + right.length);
  joined.set(left, 0);
  joined.set(right, left.length);
  return joined;
}
function encodeUtf16Le(text) {
  const bytes = new Uint8Array(text.length * 2);
  for (let index = 0;index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    bytes[index * 2] = codeUnit & 255;
    bytes[index * 2 + 1] = codeUnit >> 8;
  }
  return bytes;
}
function encodeProfileText(text, encoding) {
  if (encoding === "utf8")
    return new TextEncoder().encode(text);
  if (encoding === "utf8-bom")
    return concatBytes(Uint8Array.from([239, 187, 191]), new TextEncoder().encode(text));
  return concatBytes(Uint8Array.from([255, 254]), encodeUtf16Le(text));
}
function bytesEqual(left, right) {
  if (left.length !== right.length)
    return false;
  for (let index = 0;index < left.length; index += 1) {
    if (left[index] !== right[index])
      return false;
  }
  return true;
}
function tempPathFor(targetPath) {
  return path6.join(path6.dirname(targetPath), `.${path6.basename(targetPath)}.install-nudge-profile.${process.pid}.tmp`);
}
async function readProfileState(effects, profilePath) {
  try {
    const raw = await effects.readFile(profilePath);
    if (raw === null)
      return { kind: "missing", encoding: "utf8", newline: `
` };
    return decodeExistingProfile(profilePath, raw);
  } catch (error) {
    if (error instanceof ProfileInstallError)
      throw error;
    if (error instanceof Error)
      throw new FileMutationError(profilePath, "read", error);
    throw error;
  }
}
async function writeUpdatedProfile(effects, profilePath, bytes) {
  const tempPath = tempPathFor(profilePath);
  try {
    await effects.ensureDirectory(path6.dirname(profilePath));
    await effects.writeFile(tempPath, bytes);
    await effects.rename(tempPath, profilePath);
  } catch (error) {
    if (error instanceof Error)
      throw new FileMutationError(profilePath, "write", error, tempPath);
    throw error;
  }
}
async function installProfile(effects, target) {
  const state = await readProfileState(effects, target.path);
  const currentText = state.kind === "existing" ? state.text : "";
  const nextText = upsertManagedBlocks(currentText, {
    profilePath: target.path,
    newline: state.newline,
    shell: target.shell
  });
  const nextBytes = encodeProfileText(nextText, state.encoding);
  const currentBytes = state.kind === "existing" ? state.raw : new Uint8Array(0);
  if (bytesEqual(currentBytes, nextBytes))
    return { label: target.label, path: target.path, status: "unchanged" };
  await writeUpdatedProfile(effects, target.path, nextBytes);
  return { label: target.label, path: target.path, status: "updated" };
}
async function installProfiles(effects) {
  if (effects.platform !== "win32")
    throw new UnsupportedPlatformError(effects.platform);
  const results = [];
  for (const target of resolveTargetProfiles(effects.homeDirectory))
    results.push(await installProfile(effects, target));
  return results;
}
function formatResult(result) {
  return `${result.status} ${result.label} profile: ${result.path}`;
}
function formatSettingsStamp(stamp) {
  return stamp.status === "unchanged" ? "settings: unchanged" : `settings: ${stamp.status} (${stamp.added.join(", ")})`;
}
function stampActivationSettings(effects, repoRoot) {
  const configPath = path6.join(repoRoot, "issues", "config.yaml");
  if (!fs5.existsSync(configPath))
    throw new RepoContractError(configPath);
  const config = parseIssuesConfig(fs5.readFileSync(configPath, "utf8"), "issues/config.yaml");
  if (config.orchestrator === undefined) {
    effects.writeStdout("settings: skipped (no orchestrator block)");
    return;
  }
  effects.writeStdout(formatSettingsStamp(stampIssueMasterSettings(repoRoot)));
}
function isReportableInstallError(error) {
  return error instanceof ProfileInstallError || error instanceof ActivationError || error instanceof IssueMasterSettingsError;
}
async function runCli(argv, effects, repoRoot, selfTest) {
  const mode = parseCliMode(argv);
  if (mode === "help") {
    effects.writeStdout(renderHelp());
    return 0;
  }
  if (mode === "self-test") {
    await selfTest();
    return 0;
  }
  if (mode === "usage-error") {
    effects.writeStderr(usageText());
    return 2;
  }
  try {
    stampActivationSettings(effects, repoRoot);
    const results = await installProfiles(effects);
    results.forEach((result) => effects.writeStdout(formatResult(result)));
    return 0;
  } catch (error) {
    if (isReportableInstallError(error)) {
      effects.writeStderr(error.message);
      return 1;
    }
    throw error;
  }
}
var MANAGED_BLOCKS;
var init_profile_installer_runtime = __esm(() => {
  init_lifecycle();
  init_profile_installer();
  MANAGED_BLOCKS = [
    {
      label: "nudge",
      beginMarker: NUDGE_BEGIN_MARKER,
      endMarker: NUDGE_END_MARKER,
      renderers: { powershell: renderNudgeManagedBlock }
    },
    {
      label: "issue-master",
      beginMarker: ISSUE_MASTER_BEGIN_MARKER,
      endMarker: ISSUE_MASTER_END_MARKER,
      renderers: { powershell: renderIssueMasterManagedBlock }
    },
    {
      label: "issuesync",
      beginMarker: ISSUESYNC_BEGIN_MARKER,
      endMarker: ISSUESYNC_END_MARKER,
      renderers: { powershell: renderIssuesyncPowerShellBlock, bash: renderIssuesyncBashBlock }
    },
    {
      label: "fixer",
      beginMarker: FIXER_BEGIN_MARKER,
      endMarker: FIXER_END_MARKER,
      renderers: { powershell: renderFixerManagedBlock, bash: renderFixerBashManagedBlock }
    }
  ];
});

// issues/.scripts/nudge/profile-installer-fixtures.ts
import * as fs6 from "fs";
import * as os2 from "os";
import * as path7 from "path";
function rejectUnexpectedSelfTest() {
  return Promise.reject(new Error("Unexpected self-test dispatch from a non-self-test characterization"));
}
function runProfileCli(argv, effects, repoRoot) {
  return runCli(argv, effects, repoRoot, rejectUnexpectedSelfTest);
}
function normalizeNewlines(text, newline) {
  return text.replace(/\n/g, newline);
}
function renderStaleBlock(newline) {
  return [
    NUDGE_BEGIN_MARKER,
    "# WARNING: stale managed block content.",
    "function nudge {",
    "    Write-Host 'stale'",
    "}",
    NUDGE_END_MARKER,
    ""
  ].join(newline);
}
function renderStaleIssueMasterBlock(newline) {
  return [
    ISSUE_MASTER_BEGIN_MARKER,
    "# WARNING: stale managed block content.",
    "function im {",
    "    Write-Host 'stale'",
    "}",
    ISSUE_MASTER_END_MARKER,
    ""
  ].join(newline);
}
function renderAllManagedBlocks(newline, shell) {
  return MANAGED_BLOCKS.flatMap((definition) => {
    const render = definition.renderers[shell];
    return render === undefined ? [] : [render(newline)];
  }).join("");
}
function createFixtureContext(seedFiles = [], platform = "win32") {
  const files = new Map;
  const operations = [];
  const stdout = [];
  const stderr = [];
  seedFiles.forEach((seed) => files.set(seed.path, Uint8Array.from(seed.content)));
  return {
    files,
    operations,
    stdout,
    stderr,
    effects: {
      homeDirectory: "C:\\Users\\fixture",
      platform,
      readFile: (targetPath) => Promise.resolve().then(() => files.get(targetPath) === undefined ? null : Uint8Array.from(files.get(targetPath))),
      ensureDirectory: (directoryPath) => Promise.resolve().then(() => {
        operations.push({ kind: "mkdir", path: directoryPath });
      }),
      writeFile: (targetPath, content) => Promise.resolve().then(() => {
        files.set(targetPath, Uint8Array.from(content));
        operations.push({ kind: "writeFile", path: targetPath, size: content.length });
      }),
      rename: (fromPath, toPath) => Promise.resolve().then(() => {
        const content = files.get(fromPath);
        if (content === undefined)
          throw new Error(`Missing temp file ${fromPath}`);
        files.set(toPath, Uint8Array.from(content));
        files.delete(fromPath);
        operations.push({ kind: "rename", fromPath, toPath });
      }),
      writeStdout: (line) => {
        stdout.push(line);
      },
      writeStderr: (line) => {
        stderr.push(line);
      }
    }
  };
}
function fixtureTargetPaths(context) {
  return resolveTargetProfiles(context.effects.homeDirectory);
}
function assert2(condition, message) {
  if (!condition)
    throw new Error(message);
}
function assertIncludes(haystack, needle, message) {
  assert2(haystack.includes(needle), `${message}: missing ${needle}`);
}
function assertBytesEqual(actual, expected, message) {
  assert2(bytesEqual(actual, expected), `${message}: byte mismatch`);
}
function clearOperations(context) {
  context.operations.splice(0, context.operations.length);
}
function readFixtureFile(context, targetPath) {
  const content = context.files.get(targetPath);
  if (content === undefined)
    throw new Error(`Missing fixture file ${targetPath}`);
  return content;
}
function repoRootFromPayloadScript() {
  return path7.resolve(import.meta.dir, "..", "..", "..");
}
function isPayloadSourceCheckout(repoRoot) {
  return fs6.existsSync(path7.join(repoRoot, "skills", "init-issues", "scripts", "sync-payload.ts"));
}
function toPowerShellLiteral(value) {
  return `'${value.replace(/'/g, "''")}'`;
}
function writeTextFile(targetPath, content) {
  fs6.mkdirSync(path7.dirname(targetPath), { recursive: true });
  fs6.writeFileSync(targetPath, content, "utf8");
}
function readCommandLog(filePath) {
  if (!fs6.existsSync(filePath))
    return [];
  return fs6.readFileSync(filePath, "utf8").split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0).map((line) => JSON.parse(line));
}
function renderWatchdogFixtureScript() {
  return [
    "const fs = require('fs');",
    'fs.appendFileSync(process.env.FIXTURE_WATCHDOG_LOG, JSON.stringify({ kind: "watchdog", args: Bun.argv.slice(2), issueMaster: process.env[["TAMDOMA", "ISSUE_MASTER"].join("_")] ?? null, issueMasterRoot: process.env[["TAMDOMA", "ISSUE_MASTER_ROOT"].join("_")] ?? null }) + "\\n");',
    "if (process.env.FIXTURE_WATCHDOG_STDERR) process.stderr.write(process.env.FIXTURE_WATCHDOG_STDERR);",
    'process.exit(Number(process.env.FIXTURE_WATCHDOG_EXIT ?? "0"));'
  ].join(`
`);
}
function managedWrapperFunctionDefinitions() {
  return [
    "$utf8NoBom = [System.Text.UTF8Encoding]::new($false)",
    "function Write-FixtureLog {",
    "  param([string]$Path, [string]$Kind, [object[]]$CommandArgs)",
    "  $record = @{ kind = $Kind; args = @($CommandArgs); issueMaster = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER')); issueMasterRoot = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT')) } | ConvertTo-Json -Compress",
    "  [System.IO.File]::AppendAllText($Path, $record + [Environment]::NewLine, $utf8NoBom)",
    "}",
    "function bun {",
    "  Write-FixtureLog $env:FIXTURE_BUN_LOG bun $args",
    "  if ($args.Length -ge 2 -and $args[0] -eq '-e') {",
    "    try {",
    "      $rawInput = ($input | Out-String)",
    "      $tabId = $args[$args.Length - 1]",
    "      $parsed = $rawInput | ConvertFrom-Json",
    "      $matches = @($parsed.result.tabs | Where-Object { $_.tab_id -eq $tabId })",
    '      if ($matches.Count -ne 1) { throw "expected exactly one caller tab, found $($matches.Count)" }',
    "      Write-Output $matches[0].label",
    "      $global:LASTEXITCODE = 0",
    "      return",
    "    } catch {",
    "      Write-Error $_",
    "      $global:LASTEXITCODE = 1",
    "      return",
    "    }",
    "  }",
    "  & $env:FIXTURE_REAL_BUN_PATH @args",
    "}",
    "function claude {",
    "  Write-FixtureLog $env:FIXTURE_CLAUDE_LOG claude $args",
    "  $global:LASTEXITCODE = [int]$env:FIXTURE_CLAUDE_EXIT",
    "}",
    "function herdr {",
    "  if ($env:FIXTURE_HERDR_STDOUT.Length -gt 0) { Write-Output $env:FIXTURE_HERDR_STDOUT }",
    "  $global:LASTEXITCODE = [int]$env:FIXTURE_HERDR_EXIT",
    "}",
    "function git {",
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    "    if ($env:FIXTURE_GIT_SHOW_TOPLEVEL.Length -gt 0) { Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL }",
    "    $global:LASTEXITCODE = [int]$env:FIXTURE_GIT_EXIT",
    "    return",
    "  }",
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    "    if ($env:FIXTURE_GIT_COMMON_DIR.Length -gt 0) { Write-Output $env:FIXTURE_GIT_COMMON_DIR }",
    "    $global:LASTEXITCODE = [int]$env:FIXTURE_GIT_EXIT",
    "    return",
    "  }",
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    "  $global:LASTEXITCODE = 91",
    "}"
  ];
}
function managedWrapperScenarioScript(profilePath, resultPath, scenario) {
  const invokeFunction = `${scenario.functionName} ${scenario.functionArgs.map(toPowerShellLiteral).join(" ")}`.trim();
  const plainClaude = scenario.runPlainClaudeAfter ? [`claude ${toPowerShellLiteral("plain")}`, "$plainExitCode = $LASTEXITCODE"] : ["$plainExitCode = $null"];
  const priorIssueMaster = scenario.priorIssueMaster === null ? "[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'), $null)" : `[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'), ${toPowerShellLiteral(scenario.priorIssueMaster)})`;
  const priorIssueMasterRoot = scenario.priorIssueMasterRoot === null ? "[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'), $null)" : `[Environment]::SetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'), ${toPowerShellLiteral(scenario.priorIssueMasterRoot)})`;
  return [
    "$ErrorActionPreference = 'Continue'",
    "$global:LASTEXITCODE = 0",
    ...managedWrapperFunctionDefinitions(),
    priorIssueMaster,
    priorIssueMasterRoot,
    `$env:HERDR_ENV = ${toPowerShellLiteral("1")}`,
    `$env:HERDR_WORKSPACE_ID = ${toPowerShellLiteral("workspace-1")}`,
    `$env:HERDR_TAB_ID = ${toPowerShellLiteral("tab-1")}`,
    `$env:HERDR_PANE_ID = ${toPowerShellLiteral("pane-1")}`,
    `. ${toPowerShellLiteral(profilePath)}`,
    invokeFunction,
    "$functionExitCode = $LASTEXITCODE",
    "$afterIssueMaster = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER'))",
    "$afterIssueMasterRoot = [Environment]::GetEnvironmentVariable(('TAMDOMA' + '_ISSUE_MASTER_ROOT'))",
    ...plainClaude,
    "$result = @{",
    "  functionExitCode = if ($functionExitCode -is [int]) { $functionExitCode } else { $null }",
    "  afterIssueMaster = $afterIssueMaster",
    "  afterIssueMasterRoot = $afterIssueMasterRoot",
    "  plainExitCode = if ($plainExitCode -is [int]) { $plainExitCode } else { $null }",
    "}",
    `$json = $result | ConvertTo-Json -Compress`,
    `[System.IO.File]::WriteAllText(${toPowerShellLiteral(resultPath)}, $json, [System.Text.UTF8Encoding]::new($false))`
  ].join(`\r
`);
}
function scenarioWorkingDirectory(mode, controlRoot, worktreeRoot) {
  return mode === "control-root" ? controlRoot : worktreeRoot;
}
function runManagedWrapperScenario(scenario) {
  const fixtureRoot = fs6.mkdtempSync(path7.join(os2.tmpdir(), "install-nudge-profile-pwsh-"));
  const homeDirectory = path7.join(fixtureRoot, "home");
  const controlRoot = path7.join(fixtureRoot, "repo");
  const worktreeRoot = path7.join(fixtureRoot, "repo-worktree");
  const scriptDirectory = path7.join(fixtureRoot, "scripts");
  const resultPath = path7.join(fixtureRoot, "result.json");
  const bunLogPath = path7.join(fixtureRoot, "bun.jsonl");
  const claudeLogPath = path7.join(fixtureRoot, "claude.jsonl");
  const watchdogLogPath = path7.join(fixtureRoot, "watchdog.jsonl");
  const profilePath = resolveTargetProfiles(homeDirectory).find((target) => target.label === scenario.targetLabel)?.path;
  if (profilePath === undefined)
    throw new Error(`Missing target profile ${scenario.targetLabel}`);
  const commonDir = path7.join(controlRoot, ".git");
  const gitShowTopLevel = scenario.controlRootMode === "control-root" ? controlRoot : worktreeRoot;
  const watchdogPath = path7.join(controlRoot, "issues", ".scripts", "issue-master-watchdog.ts");
  fs6.mkdirSync(path7.join(controlRoot, "issues", ".scripts"), { recursive: true });
  fs6.mkdirSync(worktreeRoot, { recursive: true });
  fs6.mkdirSync(scriptDirectory, { recursive: true });
  writeTextFile(path7.join(controlRoot, "issues", "config.yaml"), `routing: {}
`);
  if (scenario.includeWatchdogScript)
    writeTextFile(watchdogPath, renderWatchdogFixtureScript());
  writeTextFile(profilePath, renderIssueMasterManagedBlock(`\r
`));
  const scenarioScriptPath = path7.join(scriptDirectory, "scenario.ps1");
  writeTextFile(scenarioScriptPath, managedWrapperScenarioScript(profilePath, resultPath, scenario));
  const result = runSpawnSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scenarioScriptPath], {
    cwd: scenarioWorkingDirectory(scenario.controlRootMode, controlRoot, worktreeRoot),
    encoding: "utf8",
    env: {
      ...process.env,
      FIXTURE_BUN_LOG: bunLogPath,
      FIXTURE_CLAUDE_EXIT: String(scenario.claudeExitCode),
      FIXTURE_CLAUDE_LOG: claudeLogPath,
      FIXTURE_GIT_COMMON_DIR: commonDir,
      FIXTURE_GIT_EXIT: "0",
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
    throw new Error(`PowerShell scenario failed ${JSON.stringify({ target: scenario.targetLabel, functionName: scenario.functionName, status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" })}`);
  }
  return {
    bunRecords: readCommandLog(bunLogPath),
    claudeRecords: readCommandLog(claudeLogPath),
    data: JSON.parse(fs6.readFileSync(resultPath, "utf8")),
    stderr: result.stderr ?? "",
    stdout: result.stdout ?? ""
  };
}
function readStopHookSettingsContract() {
  const raw = fs6.readFileSync(path7.join(repoRootFromPayloadScript(), ".claude", "settings.json"), "utf8");
  const parsed = JSON.parse(raw);
  const hook = parsed.hooks.Stop[0].hooks[0];
  return { args: hook.args, command: hook.command, timeoutSeconds: hook.timeout };
}
async function assertInstallRejects(seedBytes, expectedSnippet, targetIndex = 0) {
  const targets = resolveTargetProfiles("C:\\Users\\fixture");
  const validBytes = encodeProfileText(renderAllManagedBlocks(`
`, "powershell"), "utf8");
  const context = createFixtureContext(targets.map((target, index) => ({
    path: target.path,
    content: index === targetIndex ? seedBytes : validBytes
  })));
  try {
    await installProfiles(context.effects);
    throw new Error(`Expected install failure containing ${expectedSnippet}`);
  } catch (error) {
    assert2(error instanceof ProfileInstallError, "expected profile install error");
    assertIncludes(error.message, expectedSnippet, "expected rejection detail");
    assert2(context.operations.filter((operation) => operation.kind === "writeFile" || operation.kind === "rename").length === 0, "expected zero writes on rejection");
  }
}
var ACTIVATION_CONFIG_BASE, ACTIVATION_CONFIG_ORCHESTRATOR;
var init_profile_installer_fixtures = __esm(() => {
  init_child_process();
  init_profile_installer();
  init_profile_installer_runtime();
  ACTIVATION_CONFIG_BASE = [
    "issues_root: issues",
    "scripts_dir: issues/.scripts",
    "worktree_root: issues/worktrees",
    "branch_prefix: worktree-",
    "grounding: none"
  ];
  ACTIVATION_CONFIG_ORCHESTRATOR = [
    "orchestrator:",
    "  enabled: true",
    "  gates:",
    "    merge: operator-release",
    "  prompts:",
    '    seed_import: "{skill} {target_path} slot {slot}"',
    "  issue_master_context_threshold: 150000",
    "  checkpoint_context_threshold:",
    "    claude: 120000"
  ];
});

// issues/.scripts/nudge/profile-installer-core-self-test.ts
import * as fs7 from "fs";
import * as os3 from "os";
import * as path8 from "path";
function assertNudgeAndIssueMasterBlocks() {
  assert2(renderNudgeManagedBlock(`
`) === EXPECTED_NUDGE_BLOCK_LF, "expected exact LF nudge block");
  assert2(renderNudgeManagedBlock(`\r
`) === EXPECTED_NUDGE_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF nudge block");
  assertIncludes(renderNudgeManagedBlock(`
`), "bun $script.FullName @args", "expected help forwarding through @args");
  assertIncludes(renderNudgeManagedBlock(`
`), "No nudge-pane.ts found under $PWD", "expected repo-root guidance");
  assert2(renderIssueMasterManagedBlock(`
`) === EXPECTED_ISSUE_MASTER_BLOCK_LF, "expected exact LF issue-master block");
  assert2(renderIssueMasterManagedBlock(`\r
`) === EXPECTED_ISSUE_MASTER_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF issue-master block");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "function im {", "expected im wrapper");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "function imwatch {", "expected imwatch wrapper");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "$tabList = herdr tab list --workspace $env:HERDR_WORKSPACE_ID", "expected native herdr capture before bun parsing");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "claude --model claude-fable-5 --effort medium @args", "expected im to launch claude-fable-5 at medium effort forwarding arguments");
  assert2(!renderIssueMasterManagedBlock(`
`).includes(["TAMDOMA", "ISSUE_MASTER"].join("_")), "expected control-root activation");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "issue-master-watchdog.ts", "expected imwatch to invoke the stamped watchdog");
  assertIncludes(renderIssueMasterManagedBlock(`
`), "bun $script.FullName --operator-shell-owner", "expected imwatch to declare operator-shell ownership");
}
function assertFixerBlocks() {
  assert2(renderFixerManagedBlock(`
`) === EXPECTED_FIXER_BLOCK_LF, "expected exact LF fixer block");
  assert2(renderFixerManagedBlock(`\r
`) === EXPECTED_FIXER_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF fixer block");
  assertIncludes(renderFixerManagedBlock(`
`), "function fixer {", "expected fixer wrapper");
  assert2(!renderFixerManagedBlock(`
`).includes("function fx {") && !renderFixerManagedBlock(`
`).includes("fixerwatch"), "expected retired fixer wrappers to be absent");
  assertIncludes(renderFixerManagedBlock(`
`), "submit-fixer-seed.ts", "expected fixer to use fresh canonical owner discovery");
  assertIncludes(renderFixerManagedBlock(`
`), "claude --model claude-fable-5 --effort medium '/issue-lifecycle-fixer' @args", "expected fixer to launch the pinned model with the skill first");
  assertIncludes(renderFixerManagedBlock(`
`), "Tamdoma/tamdoma-issue-lifecycle", "expected fixer to require the canonical origin");
  assertIncludes(renderFixerManagedBlock(`
`), ".claude\\skills\\issue-lifecycle-fixer\\SKILL.md", "expected fixer to require the repo skill");
  assertIncludes(renderFixerManagedBlock(`
`), "Start-Process", "expected fixer to own watchdog startup");
  assert2(renderFixerBashManagedBlock(`
`) === EXPECTED_FIXER_BASH_BLOCK_LF, "expected exact LF bash fixer block");
  assert2(renderFixerBashManagedBlock(`\r
`) === EXPECTED_FIXER_BASH_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF bash fixer block");
  assertIncludes(renderFixerBashManagedBlock(`
`), "fixer() {", "expected bash fixer wrapper");
  assert2(!renderFixerBashManagedBlock(`
`).includes("fixerwatch") && !renderFixerBashManagedBlock(`
`).includes("fx()"), "expected bash fixer block to omit retired wrappers");
  assertIncludes(renderFixerBashManagedBlock(`
`), 'claude --model claude-fable-5 --effort medium "/issue-lifecycle-fixer" "$@"', "expected bash fixer to launch the pinned model with the skill first");
}
function runManagedBlockSelfTest() {
  return Promise.resolve().then(() => {
    assertNudgeAndIssueMasterBlocks();
    assertFixerBlocks();
  });
}
function runCurrentProfileFixtureSelfTest() {
  return Promise.resolve().then(() => {
    assertIncludes(CURRENT_PROFILE_BODY, "bun $script.FullName release", "expected ship wrapper to call the canonical release command");
    assertIncludes(CURRENT_PROFILE_BODY, "bun $script.FullName watch --operator-shell-owner", "expected orch to declare operator-shell ownership without changing its other arguments");
    assert2(!CURRENT_PROFILE_BODY.includes(["herdr", ""].join(" ")), "expected ship wrapper fixture to avoid embedded Herdr policy");
    assert2(!CURRENT_PROFILE_BODY.includes(["drain", "--merger"].join(" ")), "expected ship wrapper fixture to avoid low-level drain policy");
  });
}
async function runHelpSelfTest() {
  const context = createFixtureContext();
  assert2(await runProfileCli(["--help"], context.effects, HELP_MODE_UNUSED_ROOT) === 0, "expected help exit code");
  assert2(context.stdout.join(`
`) === renderHelp(), "expected exact help output");
  assert2(await runProfileCli(["-h"], context.effects, HELP_MODE_UNUSED_ROOT) === 2, "expected -h to be rejected");
  assert2(context.stderr[0] === usageText(), "expected usage text for invalid args");
}
async function runMissingProfileInstallSelfTest() {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const expectedBytes = encodeProfileText(renderAllManagedBlocks(`
`, "powershell"), "utf8");
  const ungatedRoot = fs7.mkdtempSync(path8.join(os3.tmpdir(), "install-profile-only-"));
  try {
    writeTextFile(path8.join(ungatedRoot, "issues", "config.yaml"), `${ACTIVATION_CONFIG_BASE.join(`
`)}
`);
    assert2(await runProfileCli([], context.effects, ungatedRoot) === 0, "expected install exit code");
  } finally {
    fs7.rmSync(ungatedRoot, { recursive: true, force: true });
  }
  assert2(context.stdout[0] === "settings: skipped (no orchestrator block)", "expected the settings narration to lead install output");
  assert2(context.stdout[1] === formatResult({ label: targets[0].label, path: targets[0].path, status: "updated" }), "expected PS7 update output");
  assert2(context.stdout[2] === formatResult({ label: targets[1].label, path: targets[1].path, status: "updated" }), "expected WinPS update output");
  assert2(context.stdout[3] === formatResult({ label: targets[2].label, path: targets[2].path, status: "updated" }), "expected Git Bash update output");
  assertBytesEqual(readFixtureFile(context, targets[0].path), expectedBytes, "expected PS7 managed block bytes");
  assertBytesEqual(readFixtureFile(context, targets[1].path), expectedBytes, "expected WinPS managed block bytes");
  assertBytesEqual(readFixtureFile(context, targets[2].path), encodeProfileText(renderAllManagedBlocks(`
`, "bash"), "utf8"), "expected Git Bash to receive its bash managed blocks");
  assert2(context.operations.map((operation) => operation.kind).join(",") === "mkdir,writeFile,rename,mkdir,writeFile,rename,mkdir,writeFile,rename", "expected atomic write then rename order per profile");
  const writes = context.operations.filter((operation) => operation.kind === "writeFile");
  const renames = context.operations.filter((operation) => operation.kind === "rename");
  assert2(writes.length === 3 && renames.length === 3, "expected one temp write and rename per profile");
  writes.forEach((operation, index) => {
    const rename = renames[index];
    assert2(path8.dirname(operation.path) === path8.dirname(rename.toPath), "expected same-directory temp file");
    assert2(operation.path === rename.fromPath, "expected rename to move the temp file");
    assert2(!context.files.has(operation.path), "expected no temp file left after rename");
  });
  clearOperations(context);
  const results = await installProfiles(context.effects);
  assert2(results.every((result) => result.status === "unchanged"), "expected second run to converge");
  assert2(context.operations.filter((operation) => operation.kind === "writeFile" || operation.kind === "rename").length === 0, "expected zero writes on second run");
}
async function runAppendPreservationSelfTest() {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const originalText = normalizeNewlines(CURRENT_PROFILE_BODY, `
`);
  const originalBytes = encodeProfileText(originalText, "utf8");
  context.files.set(targets[0].path, originalBytes);
  context.files.set(targets[1].path, originalBytes);
  const results = await installProfiles(context.effects);
  const expectedBytes = encodeProfileText(`${originalText}${renderAllManagedBlocks(`
`, "powershell")}`, "utf8");
  assert2(results.every((result) => result.status === "updated"), "expected append update for both profiles");
  assertBytesEqual(readFixtureFile(context, targets[0].path), expectedBytes, "expected PS7 bytes to preserve orch and the current ship wrapper while appending the managed blocks");
  assertBytesEqual(readFixtureFile(context, targets[1].path), expectedBytes, "expected WinPS bytes to preserve orch and the current ship wrapper while appending the managed blocks");
}
async function runReplacementEncodingSelfTest() {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const ps7Text = `${normalizeNewlines(CURRENT_PROFILE_BODY, `\r
`)}${renderStaleBlock(`\r
`)}${renderStaleIssueMasterBlock(`\r
`)}# preserved tail\r
`;
  const winPsText = `${normalizeNewlines(CURRENT_PROFILE_BODY, `
`)}${renderStaleBlock(`
`)}${renderStaleIssueMasterBlock(`
`)}# preserved tail
`;
  context.files.set(targets[0].path, encodeProfileText(ps7Text, "utf8-bom"));
  context.files.set(targets[1].path, encodeProfileText(winPsText, "utf16le"));
  const results = await installProfiles(context.effects);
  const expectedPs7 = encodeProfileText(`${normalizeNewlines(CURRENT_PROFILE_BODY, `\r
`)}${renderNudgeManagedBlock(`\r
`)}${renderIssueMasterManagedBlock(`\r
`)}# preserved tail\r
${renderIssuesyncPowerShellBlock(`\r
`)}${renderFixerManagedBlock(`\r
`)}`, "utf8-bom");
  const expectedWinPs = encodeProfileText(`${normalizeNewlines(CURRENT_PROFILE_BODY, `
`)}${renderNudgeManagedBlock(`
`)}${renderIssueMasterManagedBlock(`
`)}# preserved tail
${renderIssuesyncPowerShellBlock(`
`)}${renderFixerManagedBlock(`
`)}`, "utf16le");
  assert2(results.every((result) => result.status === "updated"), "expected replacement update for both profiles");
  assertBytesEqual(readFixtureFile(context, targets[0].path), expectedPs7, "expected PS7 UTF-8 BOM CRLF preservation");
  assertBytesEqual(readFixtureFile(context, targets[1].path), expectedWinPs, "expected WinPS UTF-16LE LF preservation");
}
async function runIndependentBlockSelfTest() {
  const context = createFixtureContext();
  const [target] = fixtureTargetPaths(context);
  const originalText = `${renderStaleIssueMasterBlock(`
`)}# preserved between
${renderStaleBlock(`
`)}`;
  context.files.set(target.path, encodeProfileText(originalText, "utf8"));
  const [result] = await installProfiles(context.effects);
  assert2(result.status === "updated", "expected update when both managed blocks are stale");
  const expected = encodeProfileText(`${renderIssueMasterManagedBlock(`
`)}# preserved between
${renderNudgeManagedBlock(`
`)}${renderIssuesyncPowerShellBlock(`
`)}${renderFixerManagedBlock(`
`)}`, "utf8");
  assertBytesEqual(readFixtureFile(context, target.path), expected, "expected independent blocks to replace in place without reordering unrelated bytes");
}
async function runMarkerValidationSelfTests() {
  await assertInstallRejects(encodeProfileText(`${NUDGE_BEGIN_MARKER}
function nudge {}
`, "utf8"), "missing begin/end marker pair");
  await assertInstallRejects(encodeProfileText(`${NUDGE_END_MARKER}
${NUDGE_BEGIN_MARKER}
`, "utf8"), "markers are reversed");
  await assertInstallRejects(encodeProfileText(`${NUDGE_BEGIN_MARKER}
${NUDGE_BEGIN_MARKER}
${NUDGE_END_MARKER}
${NUDGE_END_MARKER}
`, "utf8"), "markers are nested");
  await assertInstallRejects(encodeProfileText(`${NUDGE_BEGIN_MARKER}
${NUDGE_END_MARKER}
${NUDGE_BEGIN_MARKER}
${NUDGE_END_MARKER}
`, "utf8"), "markers are duplicated");
  await assertInstallRejects(encodeProfileText(`${ISSUE_MASTER_END_MARKER}
${ISSUE_MASTER_BEGIN_MARKER}
`, "utf8"), "markers are reversed");
  await assertInstallRejects(encodeProfileText(`${ISSUE_MASTER_BEGIN_MARKER}
${ISSUE_MASTER_END_MARKER}
${ISSUE_MASTER_BEGIN_MARKER}
${ISSUE_MASTER_END_MARKER}
`, "utf8"), "markers are duplicated");
  const inlineMarkers = encodeProfileText(`Write-Host '${NUDGE_BEGIN_MARKER}'
${NUDGE_END_MARKER}
`, "utf8");
  const adjacentTail = encodeProfileText(`${NUDGE_BEGIN_MARKER}
function nudge {}
${NUDGE_END_MARKER}Write-Host 'tail'
`, "utf8");
  await assertInstallRejects(inlineMarkers, "markers must occupy standalone lines", 0);
  await assertInstallRejects(inlineMarkers, "markers must occupy standalone lines", 1);
  await assertInstallRejects(adjacentTail, "markers must occupy standalone lines", 0);
  await assertInstallRejects(adjacentTail, "markers must occupy standalone lines", 1);
}
function encodeUtf16BeFixture(text) {
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 254;
  bytes[1] = 255;
  for (let index = 0;index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    bytes[2 + index * 2] = codeUnit >> 8;
    bytes[3 + index * 2] = codeUnit & 255;
  }
  return bytes;
}
async function runUnsupportedEncodingSelfTest() {
  await assertInstallRejects(encodeUtf16BeFixture(`function orch {}
`), "UTF-16BE BOM is not supported");
}
async function runCoreProfileSelfTests() {
  await runCurrentProfileFixtureSelfTest();
  await runHelpSelfTest();
  await runMissingProfileInstallSelfTest();
  await runAppendPreservationSelfTest();
  await runReplacementEncodingSelfTest();
  await runIndependentBlockSelfTest();
  await runMarkerValidationSelfTests();
  await runUnsupportedEncodingSelfTest();
}
var HELP_MODE_UNUSED_ROOT = "<help-and-usage-modes-return-before-any-repo-read>";
var init_profile_installer_core_self_test = __esm(() => {
  init_profile_installer();
  init_profile_installer_fixtures();
  init_profile_installer_runtime();
});

// issues/.scripts/nudge/profile-installer-integration-self-test.ts
import * as fs8 from "fs";
import * as os4 from "os";
import * as path9 from "path";
function managedScenario(targetLabel, herdrStdout, overrides) {
  return {
    claudeExitCode: 0,
    controlRootMode: "control-root",
    functionArgs: [],
    functionName: "im",
    herdrExitCode: 0,
    herdrStdout,
    includeWatchdogScript: false,
    priorIssueMaster: null,
    priorIssueMasterRoot: null,
    runPlainClaudeAfter: false,
    targetLabel,
    watchdogExitCode: 0,
    watchdogStderr: "",
    ...overrides
  };
}
function assertManagedWrapperSuccess(targetLabel, issueMasterTab) {
  const success = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, {
    functionArgs: ["--alpha", "two words"],
    runPlainClaudeAfter: true
  }));
  assert2(success.data.functionExitCode === 0, `expected ${targetLabel} im success exit code`);
  assert2(success.data.afterIssueMaster === null && success.data.afterIssueMasterRoot === null, `expected ${targetLabel} success to restore cleared env`);
  assert2(success.data.plainExitCode === 0, `expected ${targetLabel} ordinary claude launch after success`);
  assert2(success.claudeRecords.length === 2, `expected ${targetLabel} success to launch claude twice`);
  assert2(success.claudeRecords[0].args.join("|") === "--model|claude-fable-5|--effort|medium|--alpha|two words", `expected ${targetLabel} im to launch the policy model and effort and forward args exactly`);
  assert2(success.claudeRecords[0].issueMaster === null && success.claudeRecords[0].issueMasterRoot === null, `expected ${targetLabel} control-root activation without wrapper variables`);
  assert2(success.claudeRecords[1].args.join("|") === "plain", `expected ${targetLabel} ordinary claude args`);
  assert2(success.claudeRecords[1].issueMaster === null && success.claudeRecords[1].issueMasterRoot === null, `expected ${targetLabel} no env leakage to ordinary claude`);
  assert2(success.bunRecords.length === 1 && success.bunRecords[0].args[0] === "-e", `expected ${targetLabel} successful tab parse via bun`);
}
function assertManagedWrapperRefusals(targetLabel, issueMasterTab, wrongTab) {
  const failure = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, {
    claudeExitCode: 7,
    functionArgs: ["--fails"],
    priorIssueMaster: "outer",
    priorIssueMasterRoot: "outer-root"
  }));
  assert2(failure.data.functionExitCode === 7, `expected ${targetLabel} im failure to preserve child exit code`);
  assert2(failure.data.afterIssueMaster === "outer" && failure.data.afterIssueMasterRoot === "outer-root", `expected ${targetLabel} failure to restore prior env`);
  const upstreamFailure = runManagedWrapperScenario(managedScenario(targetLabel, "", { functionArgs: ["--noop"], herdrExitCode: 9 }));
  assertIncludes(upstreamFailure.stderr, "im: herdr tab list failed to resolve the caller tab.", `expected ${targetLabel} upstream failure message`);
  assert2(upstreamFailure.bunRecords.length === 0, `expected ${targetLabel} upstream failure to skip bun parsing`);
  assert2(upstreamFailure.claudeRecords.length === 0, `expected ${targetLabel} upstream failure to skip claude launch`);
  const tabRefusal = runManagedWrapperScenario(managedScenario(targetLabel, wrongTab, { functionArgs: ["--noop"] }));
  assertIncludes(tabRefusal.stderr, "im: current Herdr tab must be labeled ISSUE-MASTER.", `expected ${targetLabel} exact tab refusal message`);
  assert2(tabRefusal.bunRecords.length === 1 && tabRefusal.claudeRecords.length === 0, `expected ${targetLabel} exact tab refusal before claude launch`);
  const worktreeRefusal = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, { controlRootMode: "worktree", functionArgs: ["--noop"] }));
  assertIncludes(worktreeRefusal.stderr, "im: run im from the initialized control-root checkout", `expected ${targetLabel} worktree refusal message`);
  assert2(worktreeRefusal.claudeRecords.length === 0, `expected ${targetLabel} worktree refusal to skip claude launch`);
}
function assertManagedWatchScenarios(targetLabel, issueMasterTab) {
  const success = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, { functionName: "imwatch", includeWatchdogScript: true }));
  assert2(success.bunRecords.length === 1 && /issue-master-watchdog\.ts$/i.test(success.bunRecords[0].args[0]), `expected ${targetLabel} imwatch to forward the watchdog path through bun`);
  const missing = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, { functionName: "imwatch" }));
  assertIncludes(missing.stderr, "No issue-master-watchdog.ts found under", `expected ${targetLabel} imwatch missing-script refusal`);
  assert2(missing.bunRecords.length === 0, `expected ${targetLabel} imwatch missing-script to skip bun launch`);
  const duplicate = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, {
    functionName: "imwatch",
    includeWatchdogScript: true,
    watchdogExitCode: 17,
    watchdogStderr: "duplicate refusal fixture"
  }));
  assert2(duplicate.data.functionExitCode === 17, `expected ${targetLabel} imwatch duplicate refusal exit propagation`);
  assertIncludes(duplicate.stderr, "duplicate refusal fixture", `expected ${targetLabel} imwatch duplicate refusal stderr propagation`);
}
function runManagedWrapperBehaviorSelfTest() {
  return Promise.resolve().then(() => {
    const issueMasterTab = JSON.stringify({ result: { tabs: [{ tab_id: "tab-1", label: "ISSUE-MASTER" }] } });
    const wrongTab = JSON.stringify({ result: { tabs: [{ tab_id: "tab-1", label: "issue-master" }] } });
    for (const target of resolveTargetProfiles("C:\\Users\\fixture").filter((profile) => profile.shell === "powershell")) {
      assertManagedWrapperSuccess(target.label, issueMasterTab);
      assertManagedWrapperRefusals(target.label, issueMasterTab, wrongTab);
      assertManagedWatchScenarios(target.label, issueMasterTab);
    }
  });
}
function assertCanonicalStopHookEntry(settings) {
  const canonicalStopHook = JSON.stringify(ISSUE_MASTER_SETTINGS_ENTRIES.Stop);
  const liveStopHook = JSON.stringify({
    matcher: "",
    hooks: [{ type: "command", command: settings.command, args: settings.args, timeout: settings.timeoutSeconds }]
  });
  assert2(liveStopHook === canonicalStopHook, `expected the live Stop hook to match the canonical entry ${JSON.stringify({ canonicalStopHook, liveStopHook })}`);
}
function assertStopHookTimeoutBudget(repoRoot, settingsTimeoutMs) {
  assert2(repoRoot.length > 0 && settingsTimeoutMs === 120000, "expected managed Stop hook timeout");
}
function assertSettingsCommandFixtureQuiet(repoRoot, settings, settingsTimeoutMs) {
  const resolvedArgs = settings.args.map((arg) => arg.replace("${CLAUDE_PROJECT_DIR}", repoRoot.replace(/\\/g, "/")));
  const commandResult = runSpawnSync(settings.command, resolvedArgs, {
    cwd: repoRoot,
    encoding: "utf8",
    input: "",
    timeout: settingsTimeoutMs
  });
  assert2(commandResult.status === 0, `expected settings command fixture to exit 0 ${JSON.stringify({ status: commandResult.status, stdout: commandResult.stdout ?? "", stderr: commandResult.stderr ?? "" })}`);
  assert2((commandResult.stdout ?? "") === "" && (commandResult.stderr ?? "") === "", "expected ungated settings command fixture to stay quiet");
}
function runSettingsTimeoutContractSelfTest() {
  return Promise.resolve().then(() => {
    const repoRoot = repoRootFromPayloadScript();
    if (!isPayloadSourceCheckout(repoRoot)) {
      console.log(`profile-installer self-test: skipping settings timeout contract - ${repoRoot} is not the payload source checkout, so it authors no payload sources to assert against`);
      return;
    }
    const settings = readStopHookSettingsContract();
    const settingsTimeoutMs = settings.timeoutSeconds * 1000;
    assertCanonicalStopHookEntry(settings);
    assertStopHookTimeoutBudget(repoRoot, settingsTimeoutMs);
    assertSettingsCommandFixtureQuiet(repoRoot, settings, settingsTimeoutMs);
  });
}
function runPayloadSourceCheckoutGateSelfTest() {
  return Promise.resolve().then(() => {
    assert2(path9.relative(repoRootFromPayloadScript(), import.meta.dir) === path9.join("issues", ".scripts", "nudge"), `expected the payload-script anchor to sit exactly issues/.scripts/nudge below its root, got ${path9.relative(repoRootFromPayloadScript(), import.meta.dir)}`);
    const root = fs8.mkdtempSync(path9.join(os4.tmpdir(), "install-source-checkout-"));
    try {
      const sourceRoot = fs8.mkdtempSync(path9.join(root, "source-"));
      writeTextFile(path9.join(sourceRoot, "skills", "init-issues", "scripts", "sync-payload.ts"), "");
      assert2(isPayloadSourceCheckout(sourceRoot), "expected a root carrying skills/init-issues/scripts/sync-payload.ts to be the payload source checkout");
      const consumerRoot = fs8.mkdtempSync(path9.join(root, "consumer-"));
      writeTextFile(path9.join(consumerRoot, "issues", ".scripts", "lifecycle.ts"), "");
      assert2(!isPayloadSourceCheckout(consumerRoot), "expected an initialized consumer without the canonical sync-payload source to be classified as a consumer");
    } finally {
      fs8.rmSync(root, { recursive: true, force: true });
    }
  });
}
function activationSettingsPath(repoRoot) {
  return path9.join(repoRoot, ".claude", "settings.json");
}
function seedActivationRepo(root, configLines) {
  const repoRoot = fs8.mkdtempSync(path9.join(root, "repo-"));
  writeTextFile(path9.join(repoRoot, "issues", "config.yaml"), `${configLines.join(`
`)}
`);
  return repoRoot;
}
function activationProfileWriteCount(context) {
  return context.operations.filter((operation) => operation.kind === "writeFile" || operation.kind === "rename").length;
}
function assertInstalledStatuslineWiring(root, repoRoot, command) {
  const home = path9.join(root, "statusline-home");
  const rendererPath = path9.join(root, "statusline-renderer.ts");
  writeTextFile(rendererPath, `const input = Buffer.from(await Bun.stdin.arrayBuffer());
process.stdout.write(input);
process.stderr.write(Buffer.from([0x72, 0x80]));
process.exitCode = 7;
`);
  writeTextFile(path9.join(home, ".claude", "settings.json"), `${JSON.stringify({ statusLine: { type: "command", command: `bun "${rendererPath.replace(/\\/g, "/")}"` } }, null, 2)}
`);
  const resolvedCommand = command.replace("${CLAUDE_PROJECT_DIR}", repoRootFromPayloadScript().replace(/\\/g, "/"));
  const input = Buffer.from([0, 102, 128]);
  const beforePaths = fs8.readdirSync(repoRoot, { recursive: true }).map(String).sort().join(`
`);
  const beforeConfig = fs8.readFileSync(path9.join(repoRoot, "issues", "config.yaml"));
  const beforeSettings = fs8.readFileSync(activationSettingsPath(repoRoot));
  const result = runSpawnSync(resolvedCommand, [], {
    cwd: repoRoot,
    encoding: "buffer",
    env: { ...process.env, HOME: home, USERPROFILE: home },
    input,
    shell: true
  });
  assert2(result.status === 7 && (result.stdout ?? Buffer.alloc(0)).equals(input) && (result.stderr ?? Buffer.alloc(0)).equals(Buffer.from([114, 128])), `expected installed statusline command to preserve renderer bytes and status ${JSON.stringify({ status: result.status })}`);
  assert2(fs8.readdirSync(repoRoot, { recursive: true }).map(String).sort().join(`
`) === beforePaths && fs8.readFileSync(path9.join(repoRoot, "issues", "config.yaml")).equals(beforeConfig) && fs8.readFileSync(activationSettingsPath(repoRoot)).equals(beforeSettings), "expected installed statusline delegation not to write repository state");
}
async function runActivationGateSelfTests(root) {
  const gatedRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const gated = createFixtureContext();
  assert2(await runProfileCli([], gated.effects, gatedRoot) === 0, "expected gated activation install to succeed");
  assert2(gated.stdout[0] === 'settings: created (statusLine, hooks.SessionStart[matcher=""], hooks.Stop[matcher=""])', `unexpected settings narration ${gated.stdout[0]}`);
  assert2(gated.stdout.length === 4, "expected settings narration before every profile result");
  const stamped = JSON.parse(fs8.readFileSync(activationSettingsPath(gatedRoot), "utf8"));
  assert2(stamped.statusLine.command === ISSUE_MASTER_SETTINGS_ENTRIES.statusLine.command, "expected the canonical statusLine command in the stamped repo");
  assertInstalledStatuslineWiring(root, gatedRoot, stamped.statusLine.command);
  const rerun = createFixtureContext();
  assert2(await runProfileCli([], rerun.effects, gatedRoot) === 0, "expected an already-current activation re-run to succeed");
  assert2(rerun.stdout[0] === "settings: unchanged", `unexpected re-run settings narration ${rerun.stdout[0]}`);
  const ungatedRoot = seedActivationRepo(root, ACTIVATION_CONFIG_BASE);
  const ungated = createFixtureContext();
  assert2(await runProfileCli([], ungated.effects, ungatedRoot) === 0, "expected an ungated activation install to succeed");
  assert2(ungated.stdout[0] === "settings: skipped (no orchestrator block)", `unexpected ungated narration ${ungated.stdout[0]}`);
  assert2(!fs8.existsSync(activationSettingsPath(ungatedRoot)), "expected no settings file when the orchestrator block is absent");
}
async function runActivationRefusalSelfTests(root) {
  const bareRoot = fs8.mkdtempSync(path9.join(root, "bare-"));
  const bare = createFixtureContext();
  assert2(await runProfileCli([], bare.effects, bareRoot) === 1, "expected a missing-config activation refusal");
  assertIncludes(bare.stderr[0], "run from the root of an initialized repo", "expected the missing-config remedy wording");
  assert2(activationProfileWriteCount(bare) === 0, "expected the missing-config refusal before any profile write");
  const divergentRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  writeTextFile(activationSettingsPath(divergentRoot), JSON.stringify({ statusLine: { type: "command", command: "bun ./operator-statusline.ts" } }, null, 2));
  const divergent = createFixtureContext();
  assert2(await runProfileCli([], divergent.effects, divergentRoot) === 1, "expected a divergent settings entry refusal");
  assertIncludes(divergent.stderr[0], "divergent issue-master settings entry", "expected the divergent entry refusal message");
  assertIncludes(divergent.stderr[0], "statusLine", "expected the divergent refusal to name the entry");
  assert2(activationProfileWriteCount(divergent) === 0, "expected the divergent refusal before any profile write");
}
async function runActivationOrderingSelfTests(root) {
  const failingProfileRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const targets = resolveTargetProfiles("C:\\Users\\fixture");
  const failingProfile = createFixtureContext([
    {
      path: targets[0].path,
      content: encodeProfileText(`${NUDGE_BEGIN_MARKER}
${NUDGE_END_MARKER}
${NUDGE_BEGIN_MARKER}
${NUDGE_END_MARKER}
`, "utf8")
    }
  ]);
  assert2(await runProfileCli([], failingProfile.effects, failingProfileRoot) === 1, "expected the profile marker refusal to fail the run");
  assertIncludes(failingProfile.stderr[0], "markers are duplicated", "expected the profile marker refusal message");
  assert2(failingProfile.stdout[0].startsWith("settings: created"), "expected the settings stamp to report before the profile failure");
  assert2(fs8.existsSync(activationSettingsPath(failingProfileRoot)), "expected the settings stamp to survive a later profile failure");
  const unsupportedRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const unsupported = createFixtureContext([], "linux");
  assert2(await runProfileCli([], unsupported.effects, unsupportedRoot) === 1, "expected an unsupported platform to fail loudly");
  assertIncludes(unsupported.stderr[0], "Unsupported platform", "expected the unsupported platform refusal message");
  assert2(unsupported.stdout[0].startsWith("settings: created"), "expected platform-neutral settings stamping before the platform refusal");
  assert2(activationProfileWriteCount(unsupported) === 0, "expected no profile write on an unsupported platform");
}
async function runActivationSettingsSelfTests() {
  const root = fs8.mkdtempSync(path9.join(os4.tmpdir(), "install-activation-"));
  try {
    await runActivationGateSelfTests(root);
    await runActivationRefusalSelfTests(root);
    await runActivationOrderingSelfTests(root);
  } finally {
    fs8.rmSync(root, { recursive: true, force: true });
  }
}
async function runProfileIntegrationSelfTests() {
  await runManagedWrapperBehaviorSelfTest();
  await runPayloadSourceCheckoutGateSelfTest();
  await runSettingsTimeoutContractSelfTest();
}
var init_profile_installer_integration_self_test = __esm(() => {
  init_child_process();
  init_lifecycle();
  init_profile_installer();
  init_profile_installer_fixtures();
  init_profile_installer_runtime();
});

// issues/.scripts/nudge/profile-installer-issuesync-fixtures.ts
import * as fs9 from "fs";
import * as os5 from "os";
import * as path10 from "path";
function issuesyncShellBinary(shell) {
  return shell === "bash" ? "bash" : "powershell";
}
function assertIssuesyncShellAvailable(shell) {
  const binary = issuesyncShellBinary(shell);
  const probeArgs = shell === "bash" ? ["-c", "exit 0"] : ["-NoProfile", "-Command", "exit 0"];
  const probe = runSpawnSync(binary, probeArgs, { encoding: "utf8" });
  if (probe.error !== undefined || probe.status !== 0) {
    throw new Error(`${binary} unavailable; ${shell} issuesync scenario tests require ${binary} on PATH ${JSON.stringify({ status: probe.status, error: probe.error?.message ?? null })}`);
  }
}
function readInvocationLog(filePath) {
  if (!fs9.existsSync(filePath))
    return [];
  return fs9.readFileSync(filePath, "utf8").split(/\r?\n/).filter((line) => line.length > 0).map((line) => line.split("\t"));
}
function issuesyncBashScenarioScript(profilePath) {
  return [
    "git() {",
    `  if [ "$1" = "rev-parse" ] && [ "$2" = "--show-toplevel" ]; then printf '%s\\n' "$FIXTURE_GIT_SHOW_TOPLEVEL"; return 0; fi`,
    `  if [ "$1" = "rev-parse" ] && [ "$2" = "--path-format=absolute" ] && [ "$3" = "--git-common-dir" ]; then printf '%s\\n' "$FIXTURE_GIT_COMMON_DIR"; return 0; fi`,
    '  echo "unexpected git args $*" >&2; return 91',
    "}",
    "bun() {",
    "  {",
    "    printf 'bun'",
    '    for value in "$@"; do',
    '      case "$value" in',
    `        /*) printf '\\t%s' "$(cygpath -m "$value")" ;;`,
    `        *) printf '\\t%s' "$value" ;;`,
    "      esac",
    "    done",
    "    printf '\\n'",
    '  } >> "$FIXTURE_BUN_LOG"',
    "}",
    `. "${profilePath}"`,
    "issuesync",
    "exit 0"
  ].join(`
`);
}
function issuesyncPowerShellScenarioScript(profilePath) {
  return [
    "$ErrorActionPreference = 'Continue'",
    "$global:LASTEXITCODE = 0",
    "$utf8NoBom = [System.Text.UTF8Encoding]::new($false)",
    "function bun {",
    "  $line = 'bun'",
    "  foreach ($value in $args) { $line = $line + [char]9 + $value }",
    "  [System.IO.File]::AppendAllText($env:FIXTURE_BUN_LOG, $line + [Environment]::NewLine, $utf8NoBom)",
    "  $global:LASTEXITCODE = 0",
    "}",
    "function git {",
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    "    if ($env:FIXTURE_GIT_SHOW_TOPLEVEL.Length -gt 0) { Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL }",
    "    $global:LASTEXITCODE = 0",
    "    return",
    "  }",
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    "    if ($env:FIXTURE_GIT_COMMON_DIR.Length -gt 0) { Write-Output $env:FIXTURE_GIT_COMMON_DIR }",
    "    $global:LASTEXITCODE = 0",
    "    return",
    "  }",
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    "  $global:LASTEXITCODE = 91",
    "}",
    `. ${toPowerShellLiteral(profilePath)}`,
    "issuesync",
    "exit 0"
  ].join(`\r
`);
}
function runIssuesyncScenario(scenario) {
  const adapter = ISSUESYNC_SHELL_ADAPTERS[scenario.shell];
  const fixtureRoot = fs9.mkdtempSync(path10.join(os5.tmpdir(), "install-nudge-profile-issuesync-"));
  const homeDirectory = path10.join(fixtureRoot, "home");
  const controlRoot = path10.join(fixtureRoot, "repo");
  const worktreeRoot = path10.join(fixtureRoot, "repo-worktree");
  const bunLogPath = path10.join(fixtureRoot, "bun.tsv");
  const profilePath = path10.join(fixtureRoot, adapter.profileName);
  const scriptPath = path10.join(fixtureRoot, adapter.scriptName);
  fs9.mkdirSync(path10.join(controlRoot, ".git"), { recursive: true });
  fs9.mkdirSync(worktreeRoot, { recursive: true });
  if (scenario.mode !== "uninitialized")
    writeTextFile(path10.join(controlRoot, "issues", "config.yaml"), `grounding: none
`);
  if (scenario.mode !== "missing-script")
    writeTextFile(path10.join(homeDirectory, ...DEPLOYED_SYNC_SCRIPT_SEGMENTS), `// deployed fixture
`);
  writeTextFile(profilePath, adapter.render(adapter.newline));
  writeTextFile(scriptPath, adapter.buildScript(profilePath));
  const invocationRoot = scenario.mode === "worktree" ? worktreeRoot : controlRoot;
  const result = runSpawnSync(issuesyncShellBinary(scenario.shell), [...adapter.spawnArgs(scriptPath)], {
    cwd: invocationRoot,
    encoding: "utf8",
    env: {
      ...process.env,
      FIXTURE_BUN_LOG: bunLogPath,
      FIXTURE_GIT_COMMON_DIR: path10.join(controlRoot, ".git"),
      FIXTURE_GIT_SHOW_TOPLEVEL: invocationRoot,
      ...adapter.environment(homeDirectory)
    }
  });
  if (result.status !== 0) {
    throw new Error(`issuesync scenario harness failed ${JSON.stringify({ shell: scenario.shell, mode: scenario.mode, status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" })}`);
  }
  return { controlRoot, invocations: readInvocationLog(bunLogPath), stderr: result.stderr ?? "" };
}
var ISSUESYNC_SHELL_ADAPTERS;
var init_profile_installer_issuesync_fixtures = __esm(() => {
  init_child_process();
  init_profile_installer();
  init_profile_installer_fixtures();
  ISSUESYNC_SHELL_ADAPTERS = {
    bash: {
      newline: `
`,
      profileName: "profile.sh",
      scriptName: "scenario.sh",
      render: renderIssuesyncBashBlock,
      buildScript: (profilePath) => issuesyncBashScenarioScript(profilePath.replace(/\\/g, "/")),
      spawnArgs: (scriptPath) => [scriptPath.replace(/\\/g, "/")],
      environment: (homeDirectory) => ({ HOME: homeDirectory.replace(/\\/g, "/") })
    },
    powershell: {
      newline: `\r
`,
      profileName: "profile.ps1",
      scriptName: "scenario.ps1",
      render: renderIssuesyncPowerShellBlock,
      buildScript: issuesyncPowerShellScenarioScript,
      spawnArgs: (scriptPath) => [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        scriptPath
      ],
      environment: (homeDirectory) => ({
        USERPROFILE: homeDirectory,
        HOMEDRIVE: path10.parse(homeDirectory).root.replace(/\\$/, ""),
        HOMEPATH: homeDirectory.slice(path10.parse(homeDirectory).root.length - 1)
      })
    }
  };
});

// issues/.scripts/nudge/profile-installer-issuesync-self-test.ts
function assertNewlinePurity(shellLabel, block, newline) {
  const foreignNewlines = newline === `
` ? (block.match(/\r/g) ?? []).length : (block.match(/[^\r]\n/g) ?? []).length;
  assert2(foreignNewlines === 0, `expected ${shellLabel} issuesync block to use only ${JSON.stringify(newline)} separators, found ${foreignNewlines} foreign newline(s)`);
  assert2(!block.includes("\t"), `expected the ${shellLabel} issuesync rendering to avoid tab characters`);
}
function runIssuesyncRenderSelfTest() {
  assert2(renderIssuesyncPowerShellBlock(`
`) === EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF, "expected exact LF PowerShell issuesync block");
  assert2(renderIssuesyncPowerShellBlock(`\r
`) === EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF PowerShell issuesync block");
  assert2(renderIssuesyncBashBlock(`
`) === EXPECTED_ISSUESYNC_BASH_BLOCK_LF, "expected exact LF bash issuesync block");
  assert2(renderIssuesyncBashBlock(`\r
`) === EXPECTED_ISSUESYNC_BASH_BLOCK_LF.replace(/\n/g, `\r
`), "expected exact CRLF bash issuesync block");
  for (const newline of [`
`, `\r
`]) {
    assertNewlinePurity("powershell", renderIssuesyncPowerShellBlock(newline), newline);
    assertNewlinePurity("bash", renderIssuesyncBashBlock(newline), newline);
  }
}
function runIssuesyncBlockShapeSelfTest() {
  const lfBash = renderIssuesyncBashBlock(`
`);
  assertIncludes(lfBash, 'bun "$syncScript" payload-refresh --into "$controlRoot"', "expected bash issuesync to double-quote every expansion in the invocation");
  assertIncludes(lfBash, 'local syncScript="$HOME/.claude/skills/init-issues/scripts/sync-payload.ts"', "expected bash issuesync to quote the canonical deployed script path");
  assertIncludes(lfBash, 'if [ ! -f "$controlRoot/issues/config.yaml" ]; then', "expected bash issuesync to quote the config probe");
  assertIncludes(lfBash, "command -v bun", "expected bash issuesync to guard a missing bun on PATH");
  assertIncludes(lfBash, 'currentRoot="$(cd "$currentRoot" && pwd)"', "expected bash issuesync to normalize both roots before comparing them");
  assert2(!lfBash.includes("$HOME/.claude/skills/init-issues/scripts/sync-payload.ts payload-refresh"), "expected bash issuesync never to interpolate the script path unquoted");
  for (const legacyToken of ["function nudge", "function im ", "imwatch", "function orch", "function ship"]) {
    assert2(!lfBash.includes(legacyToken), `expected the bash issuesync block to carry no legacy managed function (${legacyToken})`);
  }
}
function runIssuesyncCompositionSelfTest() {
  const lfBash = renderIssuesyncBashBlock(`
`);
  const lfPowerShell = renderIssuesyncPowerShellBlock(`
`);
  assertIncludes(lfPowerShell, "Join-Path $HOME '.claude\\skills\\init-issues\\scripts\\sync-payload.ts'", "expected PowerShell issuesync to build the canonical path with Join-Path");
  assertIncludes(lfPowerShell, "bun $syncScript payload-refresh --into $controlRoot", "expected PowerShell issuesync invocation shape");
  assert2(!lfPowerShell.includes("command -v bun"), "expected the bun PATH guard to stay bash-only");
  assert2(renderAllManagedBlocks(`
`, "bash") === `${lfBash}${renderFixerBashManagedBlock(`
`)}`, "expected the bash target to receive its managed blocks in registry order");
  assert2(renderAllManagedBlocks(`
`, "powershell") === `${renderNudgeManagedBlock(`
`)}${renderIssueMasterManagedBlock(`
`)}${lfPowerShell}${renderFixerManagedBlock(`
`)}`, "expected PowerShell targets to receive all four blocks in registry order");
}
function resolveBashTarget() {
  const bashTarget = resolveTargetProfiles("C:\\Users\\fixture").find((target) => target.shell === "bash");
  if (bashTarget === undefined)
    throw new Error("expected a bash target profile");
  assert2(bashTarget.path.endsWith(".bashrc"), "expected the bash target to be ~/.bashrc");
  return bashTarget;
}
async function runBashProfileInstallSelfTest() {
  const bashTarget = resolveBashTarget();
  const createContext = createFixtureContext();
  await installProfiles(createContext.effects);
  assertBytesEqual(readFixtureFile(createContext, bashTarget.path), encodeProfileText(renderAllManagedBlocks(`
`, "bash"), "utf8"), "expected a missing .bashrc to be created utf8/LF with its bash managed blocks");
  const existingText = `# user bashrc
export PATH="$PATH:/usr/local/bin"
`;
  const appendContext = createFixtureContext([
    { path: bashTarget.path, content: encodeProfileText(existingText, "utf8") }
  ]);
  await installProfiles(appendContext.effects);
  assertBytesEqual(readFixtureFile(appendContext, bashTarget.path), encodeProfileText(`${existingText}${renderAllManagedBlocks(`
`, "bash")}`, "utf8"), "expected append to preserve unrelated .bashrc content");
  const staleBlock = [
    ISSUESYNC_BEGIN_MARKER,
    "# WARNING: stale managed block content.",
    "issuesync() { echo stale; }",
    ISSUESYNC_END_MARKER,
    ""
  ].join(`
`);
  const staleText = `${existingText}${staleBlock}# preserved tail
`;
  const upsertContext = createFixtureContext([
    { path: bashTarget.path, content: encodeProfileText(staleText, "utf8") }
  ]);
  await installProfiles(upsertContext.effects);
  assertBytesEqual(readFixtureFile(upsertContext, bashTarget.path), encodeProfileText(`${existingText}${renderIssuesyncBashBlock(`
`)}# preserved tail
${renderFixerBashManagedBlock(`
`)}`, "utf8"), "expected upsert to replace the stale block in place and preserve the tail");
  clearOperations(upsertContext);
  const secondRun = await installProfiles(upsertContext.effects);
  assert2(secondRun.every((result) => result.status === "unchanged"), "expected the second .bashrc run to converge");
  assert2(upsertContext.operations.filter((operation) => operation.kind === "writeFile" || operation.kind === "rename").length === 0, "expected zero writes on the second .bashrc run");
}
async function runBashProfileMarkerValidationSelfTest() {
  const bashTarget = resolveBashTarget();
  await assertInstallRejects(encodeProfileText(`${ISSUESYNC_BEGIN_MARKER}
issuesync() { :; }
`, "utf8"), "missing begin/end marker pair", 2);
  await assertInstallRejects(encodeProfileText(`${ISSUESYNC_END_MARKER}
${ISSUESYNC_BEGIN_MARKER}
`, "utf8"), "markers are reversed", 2);
  await assertInstallRejects(encodeProfileText(`${ISSUESYNC_BEGIN_MARKER}
${ISSUESYNC_END_MARKER}
${ISSUESYNC_BEGIN_MARKER}
${ISSUESYNC_END_MARKER}
`, "utf8"), "markers are duplicated", 2);
  await assertInstallRejects(encodeProfileText(`${ISSUESYNC_BEGIN_MARKER}
issuesync() { :; }
`, "utf8"), JSON.stringify(bashTarget.path).slice(1, -1), 2);
}
async function runPowerShellBlockStabilitySelfTest() {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  await installProfiles(context.effects);
  for (const target of targets.filter((profile) => profile.shell === "powershell")) {
    const text = new TextDecoder().decode(readFixtureFile(context, target.path));
    assertIncludes(text, renderNudgeManagedBlock(`
`), `expected ${target.label} nudge block bytes to stay identical after the shell-discriminator change`);
    assertIncludes(text, renderIssueMasterManagedBlock(`
`), `expected ${target.label} issue-master block bytes to stay identical after the shell-discriminator change`);
  }
}
function normalizeShellStderr(text) {
  return text.replace(/\s+/g, " ");
}
function normalizeShellPath(value) {
  const forwardSlashed = value.replace(/\\/g, "/");
  const msysDrive = /^\/([a-zA-Z])\/(.*)$/.exec(forwardSlashed);
  const nativeForm = msysDrive === null ? forwardSlashed : `${msysDrive[1]}:/${msysDrive[2]}`;
  return nativeForm.replace(/\/+$/, "").toLowerCase();
}
function assertIssuesyncSuccessScenario(shell) {
  const success = runIssuesyncScenario({ shell, mode: "success" });
  assert2(success.invocations.length === 1, `expected ${shell} issuesync success to invoke bun exactly once`);
  const [invocation] = success.invocations;
  assert2(invocation[0] === "bun", `expected ${shell} issuesync invocation to be logged as bun`);
  assert2(/sync-payload\.ts$/.test(invocation[1]), `expected ${shell} issuesync to invoke the deployed sync-payload.ts, got ${invocation[1]}`);
  assert2(invocation[2] === "payload-refresh" && invocation[3] === "--into", `expected ${shell} issuesync argument shape payload-refresh --into <control-root>`);
  assert2(invocation.length === 5, `expected ${shell} issuesync to pass exactly one control-root argument, got ${invocation.length - 4}`);
  assert2(normalizeShellPath(invocation[4]) === normalizeShellPath(success.controlRoot), `expected ${shell} issuesync to pass the control root itself ${JSON.stringify({ passed: invocation[4], expected: success.controlRoot })}`);
}
function assertIssuesyncRefusalScenarios(shell) {
  const worktree = runIssuesyncScenario({ shell, mode: "worktree" });
  assertIncludes(normalizeShellStderr(worktree.stderr), "issuesync: run issuesync from the initialized control-root checkout", `expected ${shell} worktree refusal`);
  assert2(worktree.invocations.length === 0, `expected ${shell} worktree refusal to skip the bun invocation`);
  const uninitialized = runIssuesyncScenario({ shell, mode: "uninitialized" });
  const configPathText = shell === "bash" ? "issues/config.yaml" : "issues\\config.yaml";
  assertIncludes(normalizeShellStderr(uninitialized.stderr), `issuesync: no ${configPathText} under`, `expected ${shell} uninitialized refusal`);
  assert2(uninitialized.invocations.length === 0, `expected ${shell} uninitialized refusal to skip the bun invocation`);
  const missingScript = runIssuesyncScenario({ shell, mode: "missing-script" });
  assertIncludes(normalizeShellStderr(missingScript.stderr), "issuesync: no deployed sync-payload.ts at", `expected ${shell} absent-canonical-script refusal`);
  assertIncludes(normalizeShellStderr(missingScript.stderr), "sync-payload.ts deploy", `expected ${shell} absent-canonical-script refusal to name the deploy remedy`);
  assert2(missingScript.invocations.length === 0, `expected ${shell} absent-canonical-script refusal to skip the bun invocation`);
}
function runIssuesyncScenarioSelfTest() {
  for (const shell of ["powershell", "bash"]) {
    assertIssuesyncShellAvailable(shell);
    assertIssuesyncSuccessScenario(shell);
    assertIssuesyncRefusalScenarios(shell);
  }
}
async function runIssuesyncSelfTests() {
  runIssuesyncRenderSelfTest();
  runIssuesyncBlockShapeSelfTest();
  runIssuesyncCompositionSelfTest();
  await runBashProfileInstallSelfTest();
  await runBashProfileMarkerValidationSelfTest();
  await runPowerShellBlockStabilitySelfTest();
  runIssuesyncScenarioSelfTest();
}
var EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF, EXPECTED_ISSUESYNC_BASH_BLOCK_LF;
var init_profile_installer_issuesync_self_test = __esm(() => {
  init_profile_installer();
  init_profile_installer_fixtures();
  init_profile_installer_runtime();
  init_profile_installer_issuesync_fixtures();
  EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF = `${ISSUESYNC_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
function issuesync {
    $currentRoot = git rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $currentRoot) { Write-Error 'issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo.'; return }
    $commonDir = git rev-parse --path-format=absolute --git-common-dir 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $commonDir) { Write-Error 'issuesync: git rev-parse --path-format=absolute --git-common-dir failed.'; return }
    $controlRoot = (Resolve-Path (Split-Path -Parent $commonDir)).Path
    $repoRoot = (Resolve-Path $currentRoot).Path
    if ($repoRoot -ne $controlRoot) { Write-Error "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree."; return }
    if (-not (Test-Path (Join-Path $controlRoot 'issues\\config.yaml'))) { Write-Error "issuesync: no issues\\config.yaml under $controlRoot; run issuesync from the root of an initialized repo."; return }
    $syncScript = Join-Path $HOME '.claude\\skills\\init-issues\\scripts\\sync-payload.ts'
    if (-not (Test-Path $syncScript)) { Write-Error "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout."; return }
    bun $syncScript payload-refresh --into $controlRoot
}
${ISSUESYNC_END_MARKER}
`;
  EXPECTED_ISSUESYNC_BASH_BLOCK_LF = `${ISSUESYNC_BEGIN_MARKER}
# WARNING: edits inside this block are replaced by install-nudge-profile.ts.
issuesync() {
    if ! command -v bun >/dev/null 2>&1; then
        echo "issuesync: bun is not on PATH; install bun before running issuesync." >&2
        return 1
    fi
    local currentRoot
    currentRoot="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "issuesync: git rev-parse --show-toplevel failed; run issuesync from the root of an initialized repo." >&2; return 1; }
    local commonDir
    commonDir="$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" || { echo "issuesync: git rev-parse --path-format=absolute --git-common-dir failed." >&2; return 1; }
    local controlRoot
    currentRoot="$(cd "$currentRoot" && pwd)"
    controlRoot="$(cd "$(dirname "$commonDir")" && pwd)"
    if [ "$currentRoot" != "$controlRoot" ]; then
        echo "issuesync: run issuesync from the initialized control-root checkout ($controlRoot), not a worktree." >&2
        return 1
    fi
    if [ ! -f "$controlRoot/issues/config.yaml" ]; then
        echo "issuesync: no issues/config.yaml under $controlRoot; run issuesync from the root of an initialized repo." >&2
        return 1
    fi
    local syncScript="$HOME/.claude/skills/init-issues/scripts/sync-payload.ts"
    if [ ! -f "$syncScript" ]; then
        echo "issuesync: no deployed sync-payload.ts at $syncScript; run: bun skills/init-issues/scripts/sync-payload.ts deploy from the payload source checkout." >&2
        return 1
    fi
    bun "$syncScript" payload-refresh --into "$controlRoot"
}
${ISSUESYNC_END_MARKER}
`;
});

// issues/.scripts/nudge/profile-installer-fixer-fixtures.ts
import * as fs10 from "fs";
import * as os6 from "os";
import * as path11 from "path";
function bashPath(targetPath) {
  const normalized = targetPath.replace(/\\/g, "/");
  const drive = /^([A-Za-z]):\/(.*)$/.exec(normalized);
  return drive === null ? normalized : "/" + drive[1].toLowerCase() + "/" + drive[2];
}
function readPowerShellArgs(logPath) {
  if (!fs10.existsSync(logPath))
    return [];
  const lines = fs10.readFileSync(logPath, "utf8").split(/\r?\n/u).filter((line) => line.length > 0).map((line) => JSON.parse(line));
  return lines.flatMap((line) => line.args);
}
function readNullDelimitedArgs(logPath) {
  if (!fs10.existsSync(logPath))
    return [];
  const raw = fs10.readFileSync(logPath, "utf8");
  return raw.length === 0 ? [] : raw.split("\x00").filter((value) => value.length > 0);
}
function powerShellScenarioScript(profilePath, statusPath) {
  return [
    "$ErrorActionPreference = 'Continue'",
    "$global:LASTEXITCODE = 0",
    "$utf8NoBom = [System.Text.UTF8Encoding]::new($false)",
    "function Write-FixtureLog {",
    "  param([string]$Path, [object[]]$CommandArgs)",
    "  $record = @{ args = @($CommandArgs) } | ConvertTo-Json -Compress",
    "  [System.IO.File]::AppendAllText($Path, $record + [Environment]::NewLine, $utf8NoBom)",
    "}",
    "function herdr {",
    "  Write-Output $env:FIXTURE_HERDR_JSON",
    "  $global:LASTEXITCODE = 0",
    "}",
    "function bun {",
    "  if ($args[0] -eq '-e') {",
    "    $global:LASTEXITCODE = if (Test-Path -LiteralPath $args[-1] -PathType Leaf) { 0 } else { 1 }",
    "    return",
    "  }",
    "  if ($args -contains '--validate-owner' -and $env:FIXTURE_OWNER_VALID -ne '1') {",
    "    Write-Error 'owner validation failed'",
    "    $global:LASTEXITCODE = 1",
    "    return",
    "  }",
    "  $global:LASTEXITCODE = 0",
    "}",
    "function Start-Process {",
    '  [System.IO.File]::WriteAllText($env:FIXTURE_WATCHDOG_START_LOG, "started`n", $utf8NoBom)',
    "  if ($env:FIXTURE_START_OWNER -eq '1') {",
    '    $owner = @{ pid = $PID; startedAt = "2026-08-24T00:00:00.000Z" } | ConvertTo-Json -Compress',
    "    [System.IO.File]::WriteAllText($env:FIXTURE_WATCHDOG_LOCK, $owner + [Environment]::NewLine, $utf8NoBom)",
    "  }",
    "}",
    "function Start-Sleep {}",
    "function claude {",
    "  Write-FixtureLog $env:FIXTURE_CLAUDE_LOG $args",
    "  $global:LASTEXITCODE = 0",
    "}",
    "function git {",
    "  if ($args.Length -ge 2 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--show-toplevel') {",
    "    Write-Output $env:FIXTURE_GIT_SHOW_TOPLEVEL",
    "    $global:LASTEXITCODE = 0",
    "    return",
    "  }",
    "  if ($args.Length -ge 3 -and $args[0] -eq 'rev-parse' -and $args[1] -eq '--path-format=absolute' -and $args[2] -eq '--git-common-dir') {",
    "    Write-Output $env:FIXTURE_GIT_COMMON_DIR",
    "    $global:LASTEXITCODE = 0",
    "    return",
    "  }",
    "  if ($args.Length -ge 3 -and $args[0] -eq 'remote' -and $args[1] -eq 'get-url' -and $args[2] -eq 'origin') {",
    "    Write-Output $env:FIXTURE_GIT_REMOTE",
    "    $global:LASTEXITCODE = 0",
    "    return",
    "  }",
    "  Write-Error ('unexpected git args ' + ($args -join ' '))",
    "  $global:LASTEXITCODE = 91",
    "}",
    "$env:HERDR_ENV = " + toPowerShellLiteral("1"),
    "$env:HERDR_WORKSPACE_ID = " + toPowerShellLiteral("workspace-1"),
    "$env:HERDR_TAB_ID = " + toPowerShellLiteral("tab-1"),
    "$env:HERDR_PANE_ID = " + toPowerShellLiteral("pane-1"),
    ". " + toPowerShellLiteral(profilePath),
    'fixer --alpha "two words"',
    "$result = @{ status = $LASTEXITCODE } | ConvertTo-Json -Compress",
    "[System.IO.File]::WriteAllText(" + toPowerShellLiteral(statusPath) + ", $result, $utf8NoBom)",
    "exit 0"
  ].join(`\r
`);
}
function bashScenarioScript(profilePath) {
  return [
    "herdr() {",
    `  printf '%s\\n' "$FIXTURE_HERDR_JSON"`,
    "}",
    "bun() {",
    '  if [ "$2" = "--validate-owner" ]; then [ "$FIXTURE_OWNER_VALID" = "1" ]; return; fi',
    '  if [ "$1" = "-e" ]; then [ -f "${@: -1}" ]; return; fi',
    '  if [ "$1" = "$FIXTURE_WATCHDOG_SCRIPT" ]; then',
    `    printf 'started\\n' > "$FIXTURE_WATCHDOG_START_LOG"`,
    `    if [ "$FIXTURE_START_OWNER" = "1" ]; then printf '{"pid":%s,"startedAt":"2026-08-24T00:00:00.000Z"}\\n' "$$" > "$FIXTURE_WATCHDOG_LOCK"; fi`,
    "    return 0",
    "  fi",
    "  return 0",
    "}",
    "sleep() { command sleep 0.01; }",
    "claude() {",
    `  printf '%s\\0' "$@" >> "$FIXTURE_CLAUDE_LOG"`,
    "  return 0",
    "}",
    "git() {",
    `  if [ "$1" = "rev-parse" ] && [ "$2" = "--show-toplevel" ]; then printf '%s\\n' "$FIXTURE_GIT_SHOW_TOPLEVEL"; return 0; fi`,
    `  if [ "$1" = "rev-parse" ] && [ "$2" = "--path-format=absolute" ] && [ "$3" = "--git-common-dir" ]; then printf '%s\\n' "$FIXTURE_GIT_COMMON_DIR"; return 0; fi`,
    `  if [ "$1" = "remote" ] && [ "$2" = "get-url" ] && [ "$3" = "origin" ]; then printf '%s\\n' "$FIXTURE_GIT_REMOTE"; return 0; fi`,
    '  echo "unexpected git args $*" >&2',
    "  return 91",
    "}",
    '. "' + profilePath.replace(/\\/g, "/") + '"',
    'fixer --alpha "two words"',
    `printf '%s\\n' "$?" > "$FIXTURE_STATUS_FILE"`,
    "exit 0"
  ].join(`
`);
}
function createFixerFixture(scenario) {
  const fixtureRoot = fs10.mkdtempSync(path11.join(os6.tmpdir(), "install-nudge-profile-fixer-"));
  const controlRoot = path11.join(fixtureRoot, "repo");
  const worktreeRoot = path11.join(fixtureRoot, "repo-worktree");
  const runRoot = path11.join(controlRoot, "issues", "run", "fixer", "self");
  const scriptPath = path11.join(fixtureRoot, scenario.shell === "bash" ? "scenario.sh" : "scenario.ps1");
  const profilePath = path11.join(fixtureRoot, scenario.shell === "bash" ? "profile.sh" : "profile.ps1");
  const claudeLogPath = path11.join(fixtureRoot, "claude.log");
  const watchdogStartLogPath = path11.join(fixtureRoot, "watchdog-start.log");
  const statusPath = path11.join(fixtureRoot, "status.txt");
  fs10.mkdirSync(path11.join(controlRoot, ".git"), { recursive: true });
  fs10.mkdirSync(worktreeRoot, { recursive: true });
  fs10.mkdirSync(runRoot, { recursive: true });
  writeTextFile(path11.join(controlRoot, "issues", ".scripts", "fixer-watchdog.ts"), `// fixture watchdog
`);
  writeTextFile(path11.join(controlRoot, "issues", ".scripts", "submit-fixer-seed.ts"), `// fixture validator
`);
  if (scenario.mode !== "missing-skill")
    writeTextFile(path11.join(controlRoot, ".claude", "skills", "issue-lifecycle-fixer", "SKILL.md"), `---
disable-model-invocation: true
---
`);
  if (scenario.mode !== "missing-config") {
    writeTextFile(path11.join(runRoot, "config.yaml"), `protocol: fixer/v1
`);
    if (scenario.mode !== "watchdog-start" && scenario.mode !== "watchdog-start-failure")
      writeTextFile(path11.join(runRoot, "fixer.lock"), `${JSON.stringify({ pid: process.pid, startedAt: "2026-08-24T00:00:00.000Z" })}
`);
  }
  const invocationRoot = scenario.mode === "worktree" ? worktreeRoot : controlRoot;
  writeTextFile(profilePath, scenario.shell === "bash" ? renderFixerBashManagedBlock(`
`) : renderFixerManagedBlock(`\r
`));
  writeTextFile(scriptPath, scenario.shell === "bash" ? bashScenarioScript(bashPath(profilePath)) : powerShellScenarioScript(profilePath, statusPath));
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
function fixerScenarioEnvironment(scenario, fixture, tabLabel, remote) {
  const shellPath = (value) => scenario.shell === "bash" ? bashPath(value) : value;
  return {
    ...process.env,
    FIXTURE_CLAUDE_LOG: fixture.claudeLogPath,
    FIXTURE_GIT_COMMON_DIR: shellPath(path11.join(fixture.controlRoot, ".git")),
    FIXTURE_GIT_REMOTE: remote,
    FIXTURE_GIT_SHOW_TOPLEVEL: shellPath(fixture.invocationRoot),
    FIXTURE_HERDR_JSON: JSON.stringify({ result: { tabs: [{ tab_id: "tab-1", label: tabLabel }] } }),
    FIXTURE_OWNER_VALID: scenario.mode === "wrong-tab" ? "0" : "1",
    FIXTURE_START_OWNER: scenario.mode === "watchdog-start-failure" ? "0" : "1",
    FIXTURE_STATUS_FILE: fixture.statusPath,
    FIXTURE_TAB_LABEL: tabLabel,
    FIXTURE_WATCHDOG_LOCK: path11.join(fixture.runRoot, "fixer.lock"),
    FIXTURE_WATCHDOG_SCRIPT: shellPath(path11.join(fixture.controlRoot, "issues", ".scripts", "fixer-watchdog.ts")),
    FIXTURE_WATCHDOG_START_LOG: fixture.watchdogStartLogPath
  };
}
function fixerScenarioRemote(scenario) {
  if (scenario.remote !== undefined)
    return scenario.remote;
  return scenario.mode === "wrong-remote" ? "https://github.com/Tamdoma/another-repository.git" : "https://github.com/Tamdoma/tamdoma-issue-lifecycle.git";
}
function fixerScenarioCommand(scenario, fixture) {
  return scenario.shell === "bash" ? { operation: "bash", args: [bashPath(fixture.scriptPath)] } : {
    operation: "powershell",
    args: ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", fixture.scriptPath]
  };
}
function readFixerScenarioArgs(scenario, fixture) {
  return scenario.shell === "bash" ? readNullDelimitedArgs(fixture.claudeLogPath) : readPowerShellArgs(fixture.claudeLogPath);
}
function runFixerScenario(scenario) {
  const fixture = createFixerFixture(scenario);
  const tabLabel = scenario.mode === "wrong-tab" ? "ISSUE-MASTER" : "FIXER";
  const command = fixerScenarioCommand(scenario, fixture);
  const result = runSpawnSync(command.operation, command.args, {
    cwd: fixture.invocationRoot,
    encoding: "utf8",
    env: fixerScenarioEnvironment(scenario, fixture, tabLabel, fixerScenarioRemote(scenario))
  });
  if (result.status !== 0) {
    throw new Error("fixer " + scenario.shell + " scenario harness failed " + JSON.stringify({
      mode: scenario.mode,
      status: result.status,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? ""
    }));
  }
  const claudeArgs = readFixerScenarioArgs(scenario, fixture);
  const stderr = result.stderr ?? "";
  const watchdogStarted = fs10.existsSync(fixture.watchdogStartLogPath);
  fs10.rmSync(fixture.fixtureRoot, { recursive: true, force: true });
  return { claudeArgs, stderr, watchdogStarted };
}
var init_profile_installer_fixer_fixtures = __esm(() => {
  init_child_process();
  init_profile_installer();
  init_profile_installer_fixtures();
});

// issues/.scripts/nudge/profile-installer-fixer-self-test.ts
function assertFixerSuccess(shell, remote) {
  const result = runFixerScenario({ shell, mode: "success", remote });
  assert2(result.claudeArgs.join("|") === "--model|claude-fable-5|--effort|medium|/issue-lifecycle-fixer|--alpha|two words", "expected " + shell + " fixer to place the skill invocation first and forward user arguments");
  assert2(!result.watchdogStarted, "expected " + shell + " fixer to reuse the live watchdog owner");
}
function assertFixerStartsWatchdog(shell) {
  const result = runFixerScenario({ shell, mode: "watchdog-start" });
  assert2(result.watchdogStarted, "expected " + shell + " fixer to start the missing watchdog owner");
  assert2(result.claudeArgs.length > 0, "expected " + shell + " fixer to launch Claude after watchdog startup");
}
function assertFixerRefusal(shell, mode, expected) {
  const result = runFixerScenario({ shell, mode });
  assertIncludes(result.stderr, expected, "expected " + shell + " " + mode + " refusal");
  assert2(result.claudeArgs.length === 0, "expected " + shell + " " + mode + " refusal to skip Claude");
}
function runFixerBlockShapeSelfTest() {
  const blocks = [renderFixerManagedBlock(`
`), renderFixerBashManagedBlock(`
`)];
  blocks.forEach((block) => {
    assert2(!/\bfx(?:watch)?\b/u.test(block), "expected the old fx commands to be absent");
    assertIncludes(block, "Tamdoma/tamdoma-issue-lifecycle", "expected the canonical origin guard");
    assertIncludes(block, "issue-lifecycle-fixer", "expected the repository skill guard");
  });
  assert2(!/\bfx(?:watch)?\b/u.test(renderHelp()), "expected help to omit the old fx commands");
}
function runFixerShellSelfTests() {
  for (const shell of ["powershell", "bash"]) {
    assertIssuesyncShellAvailable(shell);
    assertFixerSuccess(shell, "https://github.com/Tamdoma/tamdoma-issue-lifecycle.git");
    assertFixerSuccess(shell, "git@github.com:Tamdoma/tamdoma-issue-lifecycle.git");
    assertFixerSuccess(shell, "ssh://git@github.com/Tamdoma/tamdoma-issue-lifecycle.git");
    assertFixerStartsWatchdog(shell);
    assertFixerRefusal(shell, "wrong-tab", "fresh Herdr snapshot did not validate");
    assertFixerRefusal(shell, "worktree", "run fixer from the initialized control-root checkout");
    assertFixerRefusal(shell, "wrong-remote", "origin must be Tamdoma/tamdoma-issue-lifecycle");
    assertFixerRefusal(shell, "missing-skill", "repo skill missing at");
    assertFixerRefusal(shell, "missing-config", "FIXER config missing at");
    assertFixerRefusal(shell, "watchdog-start-failure", "failed to establish the FIXER watchdog owner");
  }
}
function runFixerProfileSelfTests() {
  runFixerBlockShapeSelfTest();
  runFixerShellSelfTests();
}
var init_profile_installer_fixer_self_test = __esm(() => {
  init_profile_installer_issuesync_fixtures();
  init_profile_installer();
  init_profile_installer_fixtures();
  init_profile_installer_fixer_fixtures();
});

// issues/.scripts/nudge/profile-installer-self-test.ts
var exports_profile_installer_self_test = {};
__export(exports_profile_installer_self_test, {
  runSelfTest: () => runSelfTest
});
async function runSelfTest() {
  await runManagedBlockSelfTest();
  await runActivationSettingsSelfTests();
  await runCoreProfileSelfTests();
  await runIssuesyncSelfTests();
  await runProfileIntegrationSelfTests();
  runFixerProfileSelfTests();
  console.log("install-nudge-profile: self-test ok");
}
var init_profile_installer_self_test = __esm(() => {
  init_profile_installer_core_self_test();
  init_profile_installer_integration_self_test();
  init_profile_installer_issuesync_self_test();
  init_profile_installer_fixer_self_test();
});

// issues/.scripts/install-nudge-profile.ts
init_profile_installer();
init_profile_installer_runtime();
if (import.meta.main) {
  runCli(process.argv.slice(2), createNodeEffects(), process.cwd(), async () => (await Promise.resolve().then(() => (init_profile_installer_self_test(), exports_profile_installer_self_test))).runSelfTest()).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
