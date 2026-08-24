import {
  ISSUESYNC_BEGIN_MARKER,
  ISSUESYNC_END_MARKER,
  renderFixerBashManagedBlock,
  renderFixerManagedBlock,
  renderIssueMasterManagedBlock,
  renderIssuesyncBashBlock,
  renderIssuesyncPowerShellBlock,
  renderNudgeManagedBlock,
  resolveTargetProfiles,
  type NewlineStyle,
  type ProfileShell,
  type TargetProfile
} from './profile-installer';
import {
  assert,
  assertBytesEqual,
  assertIncludes,
  assertInstallRejects,
  clearOperations,
  createFixtureContext,
  fixtureTargetPaths,
  readFixtureFile,
  renderAllManagedBlocks
} from './profile-installer-fixtures';
import { encodeProfileText, installProfiles } from './profile-installer-runtime';
import { assertIssuesyncShellAvailable, runIssuesyncScenario } from './profile-installer-issuesync-fixtures';

const EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF = `${ISSUESYNC_BEGIN_MARKER}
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

const EXPECTED_ISSUESYNC_BASH_BLOCK_LF = `${ISSUESYNC_BEGIN_MARKER}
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

function assertNewlinePurity(shellLabel: string, block: string, newline: NewlineStyle): void {
  const foreignNewlines = newline === '\n' ? (block.match(/\r/g) ?? []).length : (block.match(/[^\r]\n/g) ?? []).length;
  assert(
    foreignNewlines === 0,
    `expected ${shellLabel} issuesync block to use only ${JSON.stringify(newline)} separators, found ${foreignNewlines} foreign newline(s)`
  );
  assert(!block.includes('\t'), `expected the ${shellLabel} issuesync rendering to avoid tab characters`);
}

function runIssuesyncRenderSelfTest(): void {
  assert(
    renderIssuesyncPowerShellBlock('\n') === EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF,
    'expected exact LF PowerShell issuesync block'
  );
  assert(
    renderIssuesyncPowerShellBlock('\r\n') === EXPECTED_ISSUESYNC_POWERSHELL_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF PowerShell issuesync block'
  );
  assert(renderIssuesyncBashBlock('\n') === EXPECTED_ISSUESYNC_BASH_BLOCK_LF, 'expected exact LF bash issuesync block');
  assert(
    renderIssuesyncBashBlock('\r\n') === EXPECTED_ISSUESYNC_BASH_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF bash issuesync block'
  );

  for (const newline of ['\n', '\r\n'] as const) {
    assertNewlinePurity('powershell', renderIssuesyncPowerShellBlock(newline), newline);
    assertNewlinePurity('bash', renderIssuesyncBashBlock(newline), newline);
  }
}

function runIssuesyncBlockShapeSelfTest(): void {
  const lfBash = renderIssuesyncBashBlock('\n');
  assertIncludes(
    lfBash,
    'bun "$syncScript" payload-refresh --into "$controlRoot"',
    'expected bash issuesync to double-quote every expansion in the invocation'
  );
  assertIncludes(
    lfBash,
    'local syncScript="$HOME/.claude/skills/init-issues/scripts/sync-payload.ts"',
    'expected bash issuesync to quote the canonical deployed script path'
  );
  assertIncludes(
    lfBash,
    'if [ ! -f "$controlRoot/issues/config.yaml" ]; then',
    'expected bash issuesync to quote the config probe'
  );
  assertIncludes(lfBash, 'command -v bun', 'expected bash issuesync to guard a missing bun on PATH');
  assertIncludes(
    lfBash,
    'currentRoot="$(cd "$currentRoot" && pwd)"',
    'expected bash issuesync to normalize both roots before comparing them'
  );
  assert(
    !lfBash.includes('$HOME/.claude/skills/init-issues/scripts/sync-payload.ts payload-refresh'),
    'expected bash issuesync never to interpolate the script path unquoted'
  );

  for (const legacyToken of ['function nudge', 'function im ', 'imwatch', 'function orch', 'function ship']) {
    assert(
      !lfBash.includes(legacyToken),
      `expected the bash issuesync block to carry no legacy managed function (${legacyToken})`
    );
  }
}

function runIssuesyncCompositionSelfTest(): void {
  const lfBash = renderIssuesyncBashBlock('\n');
  const lfPowerShell = renderIssuesyncPowerShellBlock('\n');
  assertIncludes(
    lfPowerShell,
    "Join-Path $HOME '.claude\\skills\\init-issues\\scripts\\sync-payload.ts'",
    'expected PowerShell issuesync to build the canonical path with Join-Path'
  );
  assertIncludes(
    lfPowerShell,
    'bun $syncScript payload-refresh --into $controlRoot',
    'expected PowerShell issuesync invocation shape'
  );
  assert(!lfPowerShell.includes('command -v bun'), 'expected the bun PATH guard to stay bash-only');

  assert(
    renderAllManagedBlocks('\n', 'bash') === `${lfBash}${renderFixerBashManagedBlock('\n')}`,
    'expected the bash target to receive its managed blocks in registry order'
  );
  assert(
    renderAllManagedBlocks('\n', 'powershell') ===
      `${renderNudgeManagedBlock('\n')}${renderIssueMasterManagedBlock('\n')}${lfPowerShell}${renderFixerManagedBlock('\n')}`,
    'expected PowerShell targets to receive all four blocks in registry order'
  );
}

function resolveBashTarget(): TargetProfile {
  const bashTarget = resolveTargetProfiles('C:\\Users\\fixture').find((target) => target.shell === 'bash');
  if (bashTarget === undefined) throw new Error('expected a bash target profile');
  assert(bashTarget.path.endsWith('.bashrc'), 'expected the bash target to be ~/.bashrc');
  return bashTarget;
}

async function runBashProfileInstallSelfTest(): Promise<void> {
  const bashTarget = resolveBashTarget();

  const createContext = createFixtureContext();
  await installProfiles(createContext.effects);
  assertBytesEqual(
    readFixtureFile(createContext, bashTarget.path),
    encodeProfileText(renderAllManagedBlocks('\n', 'bash'), 'utf8'),
    'expected a missing .bashrc to be created utf8/LF with its bash managed blocks'
  );

  const existingText = '# user bashrc\nexport PATH="$PATH:/usr/local/bin"\n';
  const appendContext = createFixtureContext([
    { path: bashTarget.path, content: encodeProfileText(existingText, 'utf8') }
  ]);
  await installProfiles(appendContext.effects);
  assertBytesEqual(
    readFixtureFile(appendContext, bashTarget.path),
    encodeProfileText(`${existingText}${renderAllManagedBlocks('\n', 'bash')}`, 'utf8'),
    'expected append to preserve unrelated .bashrc content'
  );

  const staleBlock = [
    ISSUESYNC_BEGIN_MARKER,
    '# WARNING: stale managed block content.',
    'issuesync() { echo stale; }',
    ISSUESYNC_END_MARKER,
    ''
  ].join('\n');
  const staleText = `${existingText}${staleBlock}# preserved tail\n`;
  const upsertContext = createFixtureContext([
    { path: bashTarget.path, content: encodeProfileText(staleText, 'utf8') }
  ]);
  await installProfiles(upsertContext.effects);
  assertBytesEqual(
    readFixtureFile(upsertContext, bashTarget.path),
    encodeProfileText(
      `${existingText}${renderIssuesyncBashBlock('\n')}# preserved tail\n${renderFixerBashManagedBlock('\n')}`,
      'utf8'
    ),
    'expected upsert to replace the stale block in place and preserve the tail'
  );
  clearOperations(upsertContext);
  const secondRun = await installProfiles(upsertContext.effects);
  assert(
    secondRun.every((result) => result.status === 'unchanged'),
    'expected the second .bashrc run to converge'
  );
  assert(
    upsertContext.operations.filter((operation) => operation.kind === 'writeFile' || operation.kind === 'rename')
      .length === 0,
    'expected zero writes on the second .bashrc run'
  );
}

async function runBashProfileMarkerValidationSelfTest(): Promise<void> {
  const bashTarget = resolveBashTarget();

  await assertInstallRejects(
    encodeProfileText(`${ISSUESYNC_BEGIN_MARKER}\nissuesync() { :; }\n`, 'utf8'),
    'missing begin/end marker pair',
    2
  );
  await assertInstallRejects(
    encodeProfileText(`${ISSUESYNC_END_MARKER}\n${ISSUESYNC_BEGIN_MARKER}\n`, 'utf8'),
    'markers are reversed',
    2
  );
  await assertInstallRejects(
    encodeProfileText(
      `${ISSUESYNC_BEGIN_MARKER}\n${ISSUESYNC_END_MARKER}\n${ISSUESYNC_BEGIN_MARKER}\n${ISSUESYNC_END_MARKER}\n`,
      'utf8'
    ),
    'markers are duplicated',
    2
  );
  await assertInstallRejects(
    encodeProfileText(`${ISSUESYNC_BEGIN_MARKER}\nissuesync() { :; }\n`, 'utf8'),
    JSON.stringify(bashTarget.path).slice(1, -1),
    2
  );
}

async function runPowerShellBlockStabilitySelfTest(): Promise<void> {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  await installProfiles(context.effects);
  for (const target of targets.filter((profile) => profile.shell === 'powershell')) {
    const text = new TextDecoder().decode(readFixtureFile(context, target.path));
    assertIncludes(
      text,
      renderNudgeManagedBlock('\n'),
      `expected ${target.label} nudge block bytes to stay identical after the shell-discriminator change`
    );
    assertIncludes(
      text,
      renderIssueMasterManagedBlock('\n'),
      `expected ${target.label} issue-master block bytes to stay identical after the shell-discriminator change`
    );
  }
}

function normalizeShellStderr(text: string): string {
  return text.replace(/\s+/g, ' ');
}

function normalizeShellPath(value: string): string {
  const forwardSlashed = value.replace(/\\/g, '/');
  const msysDrive = /^\/([a-zA-Z])\/(.*)$/.exec(forwardSlashed);
  const nativeForm = msysDrive === null ? forwardSlashed : `${msysDrive[1]}:/${msysDrive[2]}`;
  return nativeForm.replace(/\/+$/, '').toLowerCase();
}

function assertIssuesyncSuccessScenario(shell: ProfileShell): void {
  const success = runIssuesyncScenario({ shell, mode: 'success' });
  assert(success.invocations.length === 1, `expected ${shell} issuesync success to invoke bun exactly once`);
  const [invocation] = success.invocations;
  assert(invocation[0] === 'bun', `expected ${shell} issuesync invocation to be logged as bun`);
  assert(
    /sync-payload\.ts$/.test(invocation[1]),
    `expected ${shell} issuesync to invoke the deployed sync-payload.ts, got ${invocation[1]}`
  );
  assert(
    invocation[2] === 'payload-refresh' && invocation[3] === '--into',
    `expected ${shell} issuesync argument shape payload-refresh --into <control-root>`
  );
  assert(
    invocation.length === 5,
    `expected ${shell} issuesync to pass exactly one control-root argument, got ${invocation.length - 4}`
  );
  assert(
    normalizeShellPath(invocation[4]) === normalizeShellPath(success.controlRoot),
    `expected ${shell} issuesync to pass the control root itself ${JSON.stringify({ passed: invocation[4], expected: success.controlRoot })}`
  );
}

function assertIssuesyncRefusalScenarios(shell: ProfileShell): void {
  const worktree = runIssuesyncScenario({ shell, mode: 'worktree' });
  assertIncludes(
    normalizeShellStderr(worktree.stderr),
    'issuesync: run issuesync from the initialized control-root checkout',
    `expected ${shell} worktree refusal`
  );
  assert(worktree.invocations.length === 0, `expected ${shell} worktree refusal to skip the bun invocation`);

  const uninitialized = runIssuesyncScenario({ shell, mode: 'uninitialized' });
  const configPathText = shell === 'bash' ? 'issues/config.yaml' : 'issues\\config.yaml';
  assertIncludes(
    normalizeShellStderr(uninitialized.stderr),
    `issuesync: no ${configPathText} under`,
    `expected ${shell} uninitialized refusal`
  );
  assert(uninitialized.invocations.length === 0, `expected ${shell} uninitialized refusal to skip the bun invocation`);

  const missingScript = runIssuesyncScenario({ shell, mode: 'missing-script' });
  assertIncludes(
    normalizeShellStderr(missingScript.stderr),
    'issuesync: no deployed sync-payload.ts at',
    `expected ${shell} absent-canonical-script refusal`
  );
  assertIncludes(
    normalizeShellStderr(missingScript.stderr),
    'sync-payload.ts deploy',
    `expected ${shell} absent-canonical-script refusal to name the deploy remedy`
  );
  assert(
    missingScript.invocations.length === 0,
    `expected ${shell} absent-canonical-script refusal to skip the bun invocation`
  );
}

function runIssuesyncScenarioSelfTest(): void {
  for (const shell of ['powershell', 'bash'] as const) {
    assertIssuesyncShellAvailable(shell);
    assertIssuesyncSuccessScenario(shell);
    assertIssuesyncRefusalScenarios(shell);
  }
}

export async function runIssuesyncSelfTests(): Promise<void> {
  runIssuesyncRenderSelfTest();
  runIssuesyncBlockShapeSelfTest();
  runIssuesyncCompositionSelfTest();
  await runBashProfileInstallSelfTest();
  await runBashProfileMarkerValidationSelfTest();
  await runPowerShellBlockStabilitySelfTest();
  runIssuesyncScenarioSelfTest();
}
