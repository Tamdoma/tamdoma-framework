import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  CURRENT_PROFILE_BODY,
  EXPECTED_FIXER_BASH_BLOCK_LF,
  EXPECTED_FIXER_BLOCK_LF,
  EXPECTED_ISSUE_MASTER_BLOCK_LF,
  EXPECTED_NUDGE_BLOCK_LF,
  ISSUE_MASTER_BEGIN_MARKER,
  ISSUE_MASTER_END_MARKER,
  NUDGE_BEGIN_MARKER,
  NUDGE_END_MARKER,
  renderFixerBashManagedBlock,
  renderFixerManagedBlock,
  renderHelp,
  renderIssueMasterManagedBlock,
  renderIssuesyncPowerShellBlock,
  renderNudgeManagedBlock,
  usageText
} from './profile-installer';
import {
  ACTIVATION_CONFIG_BASE,
  assert,
  assertBytesEqual,
  assertIncludes,
  assertInstallRejects,
  clearOperations,
  createFixtureContext,
  fixtureTargetPaths,
  normalizeNewlines,
  readFixtureFile,
  renderAllManagedBlocks,
  renderStaleBlock,
  renderStaleIssueMasterBlock,
  runProfileCli as runCli,
  writeTextFile
} from './profile-installer-fixtures';
import { encodeProfileText, formatResult, installProfiles } from './profile-installer-runtime';

function assertNudgeAndIssueMasterBlocks(): void {
  assert(renderNudgeManagedBlock('\n') === EXPECTED_NUDGE_BLOCK_LF, 'expected exact LF nudge block');
  assert(
    renderNudgeManagedBlock('\r\n') === EXPECTED_NUDGE_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF nudge block'
  );
  assertIncludes(renderNudgeManagedBlock('\n'), 'bun $script.FullName @args', 'expected help forwarding through @args');
  assertIncludes(renderNudgeManagedBlock('\n'), 'No nudge-pane.ts found under $PWD', 'expected repo-root guidance');
  assert(
    renderIssueMasterManagedBlock('\n') === EXPECTED_ISSUE_MASTER_BLOCK_LF,
    'expected exact LF issue-master block'
  );
  assert(
    renderIssueMasterManagedBlock('\r\n') === EXPECTED_ISSUE_MASTER_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF issue-master block'
  );
  assertIncludes(renderIssueMasterManagedBlock('\n'), 'function im {', 'expected im wrapper');
  assertIncludes(renderIssueMasterManagedBlock('\n'), 'function imwatch {', 'expected imwatch wrapper');
  assertIncludes(
    renderIssueMasterManagedBlock('\n'),
    '$tabList = herdr tab list --workspace $env:HERDR_WORKSPACE_ID',
    'expected native herdr capture before bun parsing'
  );
  assertIncludes(
    renderIssueMasterManagedBlock('\n'),
    'claude --model claude-fable-5 --effort medium @args',
    'expected im to launch claude-fable-5 at medium effort forwarding arguments'
  );
  assert(
    !renderIssueMasterManagedBlock('\n').includes(['TAMDOMA', 'ISSUE_MASTER'].join('_')),
    'expected control-root activation'
  );
  assertIncludes(
    renderIssueMasterManagedBlock('\n'),
    'issue-master-watchdog.ts',
    'expected imwatch to invoke the stamped watchdog'
  );
  assertIncludes(
    renderIssueMasterManagedBlock('\n'),
    'bun $script.FullName --operator-shell-owner',
    'expected imwatch to declare operator-shell ownership'
  );
}

function assertFixerBlocks(): void {
  assert(renderFixerManagedBlock('\n') === EXPECTED_FIXER_BLOCK_LF, 'expected exact LF fixer block');
  assert(
    renderFixerManagedBlock('\r\n') === EXPECTED_FIXER_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF fixer block'
  );
  assertIncludes(renderFixerManagedBlock('\n'), 'function fixer {', 'expected fixer wrapper');
  assert(
    !renderFixerManagedBlock('\n').includes('function fx {') && !renderFixerManagedBlock('\n').includes('fixerwatch'),
    'expected retired fixer wrappers to be absent'
  );
  assertIncludes(
    renderFixerManagedBlock('\n'),
    'submit-fixer-seed.ts',
    'expected fixer to use fresh canonical owner discovery'
  );
  assertIncludes(
    renderFixerManagedBlock('\n'),
    "claude --model claude-fable-5 --effort medium '/issue-lifecycle-fixer' @args",
    'expected fixer to launch the pinned model with the skill first'
  );
  assertIncludes(
    renderFixerManagedBlock('\n'),
    'Tamdoma/tamdoma-issue-lifecycle',
    'expected fixer to require the canonical origin'
  );
  assertIncludes(
    renderFixerManagedBlock('\n'),
    '.claude\\skills\\issue-lifecycle-fixer\\SKILL.md',
    'expected fixer to require the repo skill'
  );
  assertIncludes(renderFixerManagedBlock('\n'), 'Start-Process', 'expected fixer to own watchdog startup');
  assert(renderFixerBashManagedBlock('\n') === EXPECTED_FIXER_BASH_BLOCK_LF, 'expected exact LF bash fixer block');
  assert(
    renderFixerBashManagedBlock('\r\n') === EXPECTED_FIXER_BASH_BLOCK_LF.replace(/\n/g, '\r\n'),
    'expected exact CRLF bash fixer block'
  );
  assertIncludes(renderFixerBashManagedBlock('\n'), 'fixer() {', 'expected bash fixer wrapper');
  assert(
    !renderFixerBashManagedBlock('\n').includes('fixerwatch') && !renderFixerBashManagedBlock('\n').includes('fx()'),
    'expected bash fixer block to omit retired wrappers'
  );
  assertIncludes(
    renderFixerBashManagedBlock('\n'),
    'claude --model claude-fable-5 --effort medium "/issue-lifecycle-fixer" "$@"',
    'expected bash fixer to launch the pinned model with the skill first'
  );
}

export function runManagedBlockSelfTest(): Promise<void> {
  return Promise.resolve().then(() => {
    assertNudgeAndIssueMasterBlocks();
    assertFixerBlocks();
  });
}

function runCurrentProfileFixtureSelfTest(): Promise<void> {
  return Promise.resolve().then(() => {
    assertIncludes(
      CURRENT_PROFILE_BODY,
      'bun $script.FullName release',
      'expected ship wrapper to call the canonical release command'
    );
    assertIncludes(
      CURRENT_PROFILE_BODY,
      'bun $script.FullName watch --operator-shell-owner',
      'expected orch to declare operator-shell ownership without changing its other arguments'
    );
    assert(
      !CURRENT_PROFILE_BODY.includes(['herdr', ''].join(' ')),
      'expected ship wrapper fixture to avoid embedded Herdr policy'
    );
    assert(
      !CURRENT_PROFILE_BODY.includes(['drain', '--merger'].join(' ')),
      'expected ship wrapper fixture to avoid low-level drain policy'
    );
  });
}

const HELP_MODE_UNUSED_ROOT = '<help-and-usage-modes-return-before-any-repo-read>';

async function runHelpSelfTest(): Promise<void> {
  const context = createFixtureContext();
  assert((await runCli(['--help'], context.effects, HELP_MODE_UNUSED_ROOT)) === 0, 'expected help exit code');
  assert(context.stdout.join('\n') === renderHelp(), 'expected exact help output');
  assert((await runCli(['-h'], context.effects, HELP_MODE_UNUSED_ROOT)) === 2, 'expected -h to be rejected');
  assert(context.stderr[0] === usageText(), 'expected usage text for invalid args');
}

async function runMissingProfileInstallSelfTest(): Promise<void> {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const expectedBytes = encodeProfileText(renderAllManagedBlocks('\n', 'powershell'), 'utf8');
  const ungatedRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'install-profile-only-'));
  try {
    writeTextFile(path.join(ungatedRoot, 'issues', 'config.yaml'), `${ACTIVATION_CONFIG_BASE.join('\n')}\n`);
    assert((await runCli([], context.effects, ungatedRoot)) === 0, 'expected install exit code');
  } finally {
    fs.rmSync(ungatedRoot, { recursive: true, force: true });
  }
  assert(
    context.stdout[0] === 'settings: skipped (no orchestrator block)',
    'expected the settings narration to lead install output'
  );
  assert(
    context.stdout[1] === formatResult({ label: targets[0].label, path: targets[0].path, status: 'updated' }),
    'expected PS7 update output'
  );
  assert(
    context.stdout[2] === formatResult({ label: targets[1].label, path: targets[1].path, status: 'updated' }),
    'expected WinPS update output'
  );
  assert(
    context.stdout[3] === formatResult({ label: targets[2].label, path: targets[2].path, status: 'updated' }),
    'expected Git Bash update output'
  );
  assertBytesEqual(readFixtureFile(context, targets[0].path), expectedBytes, 'expected PS7 managed block bytes');
  assertBytesEqual(readFixtureFile(context, targets[1].path), expectedBytes, 'expected WinPS managed block bytes');
  assertBytesEqual(
    readFixtureFile(context, targets[2].path),
    encodeProfileText(renderAllManagedBlocks('\n', 'bash'), 'utf8'),
    'expected Git Bash to receive its bash managed blocks'
  );
  assert(
    context.operations.map((operation) => operation.kind).join(',') ===
      'mkdir,writeFile,rename,mkdir,writeFile,rename,mkdir,writeFile,rename',
    'expected atomic write then rename order per profile'
  );
  const writes = context.operations.filter((operation) => operation.kind === 'writeFile');
  const renames = context.operations.filter((operation) => operation.kind === 'rename');
  assert(writes.length === 3 && renames.length === 3, 'expected one temp write and rename per profile');
  writes.forEach((operation, index) => {
    const rename = renames[index];
    assert(path.dirname(operation.path) === path.dirname(rename.toPath), 'expected same-directory temp file');
    assert(operation.path === rename.fromPath, 'expected rename to move the temp file');
    assert(!context.files.has(operation.path), 'expected no temp file left after rename');
  });
  clearOperations(context);
  const results = await installProfiles(context.effects);
  assert(
    results.every((result) => result.status === 'unchanged'),
    'expected second run to converge'
  );
  assert(
    context.operations.filter((operation) => operation.kind === 'writeFile' || operation.kind === 'rename').length ===
      0,
    'expected zero writes on second run'
  );
}

async function runAppendPreservationSelfTest(): Promise<void> {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const originalText = normalizeNewlines(CURRENT_PROFILE_BODY, '\n');
  const originalBytes = encodeProfileText(originalText, 'utf8');
  context.files.set(targets[0].path, originalBytes);
  context.files.set(targets[1].path, originalBytes);
  const results = await installProfiles(context.effects);
  const expectedBytes = encodeProfileText(`${originalText}${renderAllManagedBlocks('\n', 'powershell')}`, 'utf8');
  assert(
    results.every((result) => result.status === 'updated'),
    'expected append update for both profiles'
  );
  assertBytesEqual(
    readFixtureFile(context, targets[0].path),
    expectedBytes,
    'expected PS7 bytes to preserve orch and the current ship wrapper while appending the managed blocks'
  );
  assertBytesEqual(
    readFixtureFile(context, targets[1].path),
    expectedBytes,
    'expected WinPS bytes to preserve orch and the current ship wrapper while appending the managed blocks'
  );
}

async function runReplacementEncodingSelfTest(): Promise<void> {
  const context = createFixtureContext();
  const targets = fixtureTargetPaths(context);
  const ps7Text = `${normalizeNewlines(CURRENT_PROFILE_BODY, '\r\n')}${renderStaleBlock('\r\n')}${renderStaleIssueMasterBlock('\r\n')}# preserved tail\r\n`;
  const winPsText = `${normalizeNewlines(CURRENT_PROFILE_BODY, '\n')}${renderStaleBlock('\n')}${renderStaleIssueMasterBlock('\n')}# preserved tail\n`;
  context.files.set(targets[0].path, encodeProfileText(ps7Text, 'utf8-bom'));
  context.files.set(targets[1].path, encodeProfileText(winPsText, 'utf16le'));
  const results = await installProfiles(context.effects);
  const expectedPs7 = encodeProfileText(
    `${normalizeNewlines(CURRENT_PROFILE_BODY, '\r\n')}${renderNudgeManagedBlock('\r\n')}${renderIssueMasterManagedBlock('\r\n')}# preserved tail\r\n${renderIssuesyncPowerShellBlock('\r\n')}${renderFixerManagedBlock('\r\n')}`,
    'utf8-bom'
  );
  const expectedWinPs = encodeProfileText(
    `${normalizeNewlines(CURRENT_PROFILE_BODY, '\n')}${renderNudgeManagedBlock('\n')}${renderIssueMasterManagedBlock('\n')}# preserved tail\n${renderIssuesyncPowerShellBlock('\n')}${renderFixerManagedBlock('\n')}`,
    'utf16le'
  );
  assert(
    results.every((result) => result.status === 'updated'),
    'expected replacement update for both profiles'
  );
  assertBytesEqual(readFixtureFile(context, targets[0].path), expectedPs7, 'expected PS7 UTF-8 BOM CRLF preservation');
  assertBytesEqual(readFixtureFile(context, targets[1].path), expectedWinPs, 'expected WinPS UTF-16LE LF preservation');
}

async function runIndependentBlockSelfTest(): Promise<void> {
  const context = createFixtureContext();
  const [target] = fixtureTargetPaths(context);
  const originalText = `${renderStaleIssueMasterBlock('\n')}# preserved between\n${renderStaleBlock('\n')}`;
  context.files.set(target.path, encodeProfileText(originalText, 'utf8'));
  const [result] = await installProfiles(context.effects);
  assert(result.status === 'updated', 'expected update when both managed blocks are stale');
  const expected = encodeProfileText(
    `${renderIssueMasterManagedBlock('\n')}# preserved between\n${renderNudgeManagedBlock('\n')}${renderIssuesyncPowerShellBlock('\n')}${renderFixerManagedBlock('\n')}`,
    'utf8'
  );
  assertBytesEqual(
    readFixtureFile(context, target.path),
    expected,
    'expected independent blocks to replace in place without reordering unrelated bytes'
  );
}

async function runMarkerValidationSelfTests(): Promise<void> {
  await assertInstallRejects(
    encodeProfileText(`${NUDGE_BEGIN_MARKER}\nfunction nudge {}\n`, 'utf8'),
    'missing begin/end marker pair'
  );
  await assertInstallRejects(
    encodeProfileText(`${NUDGE_END_MARKER}\n${NUDGE_BEGIN_MARKER}\n`, 'utf8'),
    'markers are reversed'
  );
  await assertInstallRejects(
    encodeProfileText(
      `${NUDGE_BEGIN_MARKER}\n${NUDGE_BEGIN_MARKER}\n${NUDGE_END_MARKER}\n${NUDGE_END_MARKER}\n`,
      'utf8'
    ),
    'markers are nested'
  );
  await assertInstallRejects(
    encodeProfileText(
      `${NUDGE_BEGIN_MARKER}\n${NUDGE_END_MARKER}\n${NUDGE_BEGIN_MARKER}\n${NUDGE_END_MARKER}\n`,
      'utf8'
    ),
    'markers are duplicated'
  );
  await assertInstallRejects(
    encodeProfileText(`${ISSUE_MASTER_END_MARKER}\n${ISSUE_MASTER_BEGIN_MARKER}\n`, 'utf8'),
    'markers are reversed'
  );
  await assertInstallRejects(
    encodeProfileText(
      `${ISSUE_MASTER_BEGIN_MARKER}\n${ISSUE_MASTER_END_MARKER}\n${ISSUE_MASTER_BEGIN_MARKER}\n${ISSUE_MASTER_END_MARKER}\n`,
      'utf8'
    ),
    'markers are duplicated'
  );
  const inlineMarkers = encodeProfileText(`Write-Host '${NUDGE_BEGIN_MARKER}'\n${NUDGE_END_MARKER}\n`, 'utf8');
  const adjacentTail = encodeProfileText(
    `${NUDGE_BEGIN_MARKER}\nfunction nudge {}\n${NUDGE_END_MARKER}Write-Host 'tail'\n`,
    'utf8'
  );
  await assertInstallRejects(inlineMarkers, 'markers must occupy standalone lines', 0);
  await assertInstallRejects(inlineMarkers, 'markers must occupy standalone lines', 1);
  await assertInstallRejects(adjacentTail, 'markers must occupy standalone lines', 0);
  await assertInstallRejects(adjacentTail, 'markers must occupy standalone lines', 1);
}

function encodeUtf16BeFixture(text: string): Uint8Array {
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xfe;
  bytes[1] = 0xff;
  for (let index = 0; index < text.length; index += 1) {
    const codeUnit = text.charCodeAt(index);
    bytes[2 + index * 2] = codeUnit >> 8;
    bytes[3 + index * 2] = codeUnit & 0xff;
  }
  return bytes;
}

async function runUnsupportedEncodingSelfTest(): Promise<void> {
  await assertInstallRejects(encodeUtf16BeFixture('function orch {}\n'), 'UTF-16BE BOM is not supported');
}

export async function runCoreProfileSelfTests(): Promise<void> {
  await runCurrentProfileFixtureSelfTest();
  await runHelpSelfTest();
  await runMissingProfileInstallSelfTest();
  await runAppendPreservationSelfTest();
  await runReplacementEncodingSelfTest();
  await runIndependentBlockSelfTest();
  await runMarkerValidationSelfTests();
  await runUnsupportedEncodingSelfTest();
}
