import { runSpawnSync } from '../child-process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { ISSUE_MASTER_SETTINGS_ENTRIES } from '../lifecycle';
import { NUDGE_BEGIN_MARKER, NUDGE_END_MARKER, resolveTargetProfiles, type FixtureContext } from './profile-installer';
import {
  ACTIVATION_CONFIG_BASE,
  ACTIVATION_CONFIG_ORCHESTRATOR,
  assert,
  assertIncludes,
  createFixtureContext,
  isPayloadSourceCheckout,
  readStopHookSettingsContract,
  repoRootFromPayloadScript,
  runProfileCli as runCli,
  runManagedWrapperScenario,
  writeTextFile
} from './profile-installer-fixtures';
import { encodeProfileText } from './profile-installer-runtime';

type ManagedWrapperScenario = Parameters<typeof runManagedWrapperScenario>[0];
type StopHookSettingsContract = ReturnType<typeof readStopHookSettingsContract>;

function managedScenario(
  targetLabel: string,
  herdrStdout: string,
  overrides: Partial<ManagedWrapperScenario>
): ManagedWrapperScenario {
  return {
    claudeExitCode: 0,
    controlRootMode: 'control-root',
    functionArgs: [],
    functionName: 'im',
    herdrExitCode: 0,
    herdrStdout,
    includeWatchdogScript: false,
    priorIssueMaster: null,
    priorIssueMasterRoot: null,
    runPlainClaudeAfter: false,
    targetLabel,
    watchdogExitCode: 0,
    watchdogStderr: '',
    ...overrides
  };
}

function assertManagedWrapperSuccess(targetLabel: string, issueMasterTab: string): void {
  const success = runManagedWrapperScenario(
    managedScenario(targetLabel, issueMasterTab, {
      functionArgs: ['--alpha', 'two words'],
      runPlainClaudeAfter: true
    })
  );
  assert(success.data.functionExitCode === 0, `expected ${targetLabel} im success exit code`);
  assert(
    success.data.afterIssueMaster === null && success.data.afterIssueMasterRoot === null,
    `expected ${targetLabel} success to restore cleared env`
  );
  assert(success.data.plainExitCode === 0, `expected ${targetLabel} ordinary claude launch after success`);
  assert(success.claudeRecords.length === 2, `expected ${targetLabel} success to launch claude twice`);
  assert(
    success.claudeRecords[0].args.join('|') === '--model|claude-fable-5|--effort|medium|--alpha|two words',
    `expected ${targetLabel} im to launch the policy model and effort and forward args exactly`
  );
  assert(
    success.claudeRecords[0].issueMaster === null && success.claudeRecords[0].issueMasterRoot === null,
    `expected ${targetLabel} control-root activation without wrapper variables`
  );
  assert(success.claudeRecords[1].args.join('|') === 'plain', `expected ${targetLabel} ordinary claude args`);
  assert(
    success.claudeRecords[1].issueMaster === null && success.claudeRecords[1].issueMasterRoot === null,
    `expected ${targetLabel} no env leakage to ordinary claude`
  );
  assert(
    success.bunRecords.length === 1 && success.bunRecords[0].args[0] === '-e',
    `expected ${targetLabel} successful tab parse via bun`
  );
}

function assertManagedWrapperRefusals(targetLabel: string, issueMasterTab: string, wrongTab: string): void {
  const failure = runManagedWrapperScenario(
    managedScenario(targetLabel, issueMasterTab, {
      claudeExitCode: 7,
      functionArgs: ['--fails'],
      priorIssueMaster: 'outer',
      priorIssueMasterRoot: 'outer-root'
    })
  );
  assert(failure.data.functionExitCode === 7, `expected ${targetLabel} im failure to preserve child exit code`);
  assert(
    failure.data.afterIssueMaster === 'outer' && failure.data.afterIssueMasterRoot === 'outer-root',
    `expected ${targetLabel} failure to restore prior env`
  );
  const upstreamFailure = runManagedWrapperScenario(
    managedScenario(targetLabel, '', { functionArgs: ['--noop'], herdrExitCode: 9 })
  );
  assertIncludes(
    upstreamFailure.stderr,
    'im: herdr tab list failed to resolve the caller tab.',
    `expected ${targetLabel} upstream failure message`
  );
  assert(upstreamFailure.bunRecords.length === 0, `expected ${targetLabel} upstream failure to skip bun parsing`);
  assert(upstreamFailure.claudeRecords.length === 0, `expected ${targetLabel} upstream failure to skip claude launch`);
  const tabRefusal = runManagedWrapperScenario(managedScenario(targetLabel, wrongTab, { functionArgs: ['--noop'] }));
  assertIncludes(
    tabRefusal.stderr,
    'im: current Herdr tab must be labeled ISSUE-MASTER.',
    `expected ${targetLabel} exact tab refusal message`
  );
  assert(
    tabRefusal.bunRecords.length === 1 && tabRefusal.claudeRecords.length === 0,
    `expected ${targetLabel} exact tab refusal before claude launch`
  );
  const worktreeRefusal = runManagedWrapperScenario(
    managedScenario(targetLabel, issueMasterTab, { controlRootMode: 'worktree', functionArgs: ['--noop'] })
  );
  assertIncludes(
    worktreeRefusal.stderr,
    'im: run im from the initialized control-root checkout',
    `expected ${targetLabel} worktree refusal message`
  );
  assert(worktreeRefusal.claudeRecords.length === 0, `expected ${targetLabel} worktree refusal to skip claude launch`);
}

function assertManagedWatchScenarios(targetLabel: string, issueMasterTab: string): void {
  const success = runManagedWrapperScenario(
    managedScenario(targetLabel, issueMasterTab, { functionName: 'imwatch', includeWatchdogScript: true })
  );
  assert(
    success.bunRecords.length === 1 && /issue-master-watchdog\.ts$/i.test(success.bunRecords[0].args[0]),
    `expected ${targetLabel} imwatch to forward the watchdog path through bun`
  );
  const missing = runManagedWrapperScenario(managedScenario(targetLabel, issueMasterTab, { functionName: 'imwatch' }));
  assertIncludes(
    missing.stderr,
    'No issue-master-watchdog.ts found under',
    `expected ${targetLabel} imwatch missing-script refusal`
  );
  assert(missing.bunRecords.length === 0, `expected ${targetLabel} imwatch missing-script to skip bun launch`);
  const duplicate = runManagedWrapperScenario(
    managedScenario(targetLabel, issueMasterTab, {
      functionName: 'imwatch',
      includeWatchdogScript: true,
      watchdogExitCode: 17,
      watchdogStderr: 'duplicate refusal fixture'
    })
  );
  assert(duplicate.data.functionExitCode === 17, `expected ${targetLabel} imwatch duplicate refusal exit propagation`);
  assertIncludes(
    duplicate.stderr,
    'duplicate refusal fixture',
    `expected ${targetLabel} imwatch duplicate refusal stderr propagation`
  );
}

function runManagedWrapperBehaviorSelfTest(): Promise<void> {
  return Promise.resolve().then(() => {
    const issueMasterTab = JSON.stringify({ result: { tabs: [{ tab_id: 'tab-1', label: 'ISSUE-MASTER' }] } });
    const wrongTab = JSON.stringify({ result: { tabs: [{ tab_id: 'tab-1', label: 'issue-master' }] } });
    for (const target of resolveTargetProfiles('C:\\Users\\fixture').filter(
      (profile) => profile.shell === 'powershell'
    )) {
      assertManagedWrapperSuccess(target.label, issueMasterTab);
      assertManagedWrapperRefusals(target.label, issueMasterTab, wrongTab);
      assertManagedWatchScenarios(target.label, issueMasterTab);
    }
  });
}

function assertCanonicalStopHookEntry(settings: StopHookSettingsContract): void {
  const canonicalStopHook = JSON.stringify(ISSUE_MASTER_SETTINGS_ENTRIES.Stop);
  const liveStopHook = JSON.stringify({
    matcher: '',
    hooks: [{ type: 'command', command: settings.command, args: settings.args, timeout: settings.timeoutSeconds }]
  });
  assert(
    liveStopHook === canonicalStopHook,
    `expected the live Stop hook to match the canonical entry ${JSON.stringify({ canonicalStopHook, liveStopHook })}`
  );
}

function assertStopHookTimeoutBudget(repoRoot: string, settingsTimeoutMs: number): void {
  assert(repoRoot.length > 0 && settingsTimeoutMs === 120_000, 'expected managed Stop hook timeout');
}

function assertSettingsCommandFixtureQuiet(
  repoRoot: string,
  settings: StopHookSettingsContract,
  settingsTimeoutMs: number
): void {
  const resolvedArgs = settings.args.map((arg) => arg.replace('${CLAUDE_PROJECT_DIR}', repoRoot.replace(/\\/g, '/')));
  const commandResult = runSpawnSync(settings.command, resolvedArgs, {
    cwd: repoRoot,
    encoding: 'utf8',
    input: '',
    timeout: settingsTimeoutMs
  });
  assert(
    commandResult.status === 0,
    `expected settings command fixture to exit 0 ${JSON.stringify({ status: commandResult.status, stdout: commandResult.stdout ?? '', stderr: commandResult.stderr ?? '' })}`
  );
  assert(
    (commandResult.stdout ?? '') === '' && (commandResult.stderr ?? '') === '',
    'expected ungated settings command fixture to stay quiet'
  );
}

function runSettingsTimeoutContractSelfTest(): Promise<void> {
  return Promise.resolve().then(() => {
    const repoRoot = repoRootFromPayloadScript();
    if (!isPayloadSourceCheckout(repoRoot)) {
      console.log(
        `profile-installer self-test: skipping settings timeout contract - ${repoRoot} is not the payload source checkout, so it authors no payload sources to assert against`
      );
      return;
    }
    const settings = readStopHookSettingsContract();
    const settingsTimeoutMs = settings.timeoutSeconds * 1_000;
    assertCanonicalStopHookEntry(settings);
    assertStopHookTimeoutBudget(repoRoot, settingsTimeoutMs);
    assertSettingsCommandFixtureQuiet(repoRoot, settings, settingsTimeoutMs);
  });
}

function runPayloadSourceCheckoutGateSelfTest(): Promise<void> {
  return Promise.resolve().then(() => {
    assert(
      path.relative(repoRootFromPayloadScript(), import.meta.dir) === path.join('issues', '.scripts', 'nudge'),
      `expected the payload-script anchor to sit exactly issues/.scripts/nudge below its root, got ${path.relative(repoRootFromPayloadScript(), import.meta.dir)}`
    );
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'install-source-checkout-'));
    try {
      const sourceRoot = fs.mkdtempSync(path.join(root, 'source-'));
      writeTextFile(path.join(sourceRoot, 'skills', 'init-issues', 'scripts', 'sync-payload.ts'), '');
      assert(
        isPayloadSourceCheckout(sourceRoot),
        'expected a root carrying skills/init-issues/scripts/sync-payload.ts to be the payload source checkout'
      );
      const consumerRoot = fs.mkdtempSync(path.join(root, 'consumer-'));
      writeTextFile(path.join(consumerRoot, 'issues', '.scripts', 'lifecycle.ts'), '');
      assert(
        !isPayloadSourceCheckout(consumerRoot),
        'expected an initialized consumer without the canonical sync-payload source to be classified as a consumer'
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}

function activationSettingsPath(repoRoot: string): string {
  return path.join(repoRoot, '.claude', 'settings.json');
}

function seedActivationRepo(root: string, configLines: readonly string[]): string {
  const repoRoot = fs.mkdtempSync(path.join(root, 'repo-'));
  writeTextFile(path.join(repoRoot, 'issues', 'config.yaml'), `${configLines.join('\n')}\n`);
  return repoRoot;
}

function activationProfileWriteCount(context: FixtureContext): number {
  return context.operations.filter((operation) => operation.kind === 'writeFile' || operation.kind === 'rename').length;
}

function assertInstalledStatuslineWiring(root: string, repoRoot: string, command: string): void {
  const home = path.join(root, 'statusline-home');
  const rendererPath = path.join(root, 'statusline-renderer.ts');
  writeTextFile(
    rendererPath,
    'const input = Buffer.from(await Bun.stdin.arrayBuffer());\nprocess.stdout.write(input);\nprocess.stderr.write(Buffer.from([0x72, 0x80]));\nprocess.exitCode = 7;\n'
  );
  writeTextFile(
    path.join(home, '.claude', 'settings.json'),
    `${JSON.stringify({ statusLine: { type: 'command', command: `bun "${rendererPath.replace(/\\/g, '/')}"` } }, null, 2)}\n`
  );
  const resolvedCommand = command.replace('${CLAUDE_PROJECT_DIR}', repoRootFromPayloadScript().replace(/\\/g, '/'));
  const input = Buffer.from([0x00, 0x66, 0x80]);
  const beforePaths = fs.readdirSync(repoRoot, { recursive: true }).map(String).sort().join('\n');
  const beforeConfig = fs.readFileSync(path.join(repoRoot, 'issues', 'config.yaml'));
  const beforeSettings = fs.readFileSync(activationSettingsPath(repoRoot));
  const result = runSpawnSync(resolvedCommand, [], {
    cwd: repoRoot,
    encoding: 'buffer',
    env: { ...process.env, HOME: home, USERPROFILE: home },
    input,
    shell: true
  });
  assert(
    result.status === 7 &&
      (result.stdout ?? Buffer.alloc(0)).equals(input) &&
      (result.stderr ?? Buffer.alloc(0)).equals(Buffer.from([0x72, 0x80])),
    `expected installed statusline command to preserve renderer bytes and status ${JSON.stringify({ status: result.status })}`
  );
  assert(
    fs.readdirSync(repoRoot, { recursive: true }).map(String).sort().join('\n') === beforePaths &&
      fs.readFileSync(path.join(repoRoot, 'issues', 'config.yaml')).equals(beforeConfig) &&
      fs.readFileSync(activationSettingsPath(repoRoot)).equals(beforeSettings),
    'expected installed statusline delegation not to write repository state'
  );
}

async function runActivationGateSelfTests(root: string): Promise<void> {
  const gatedRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const gated = createFixtureContext();
  assert((await runCli([], gated.effects, gatedRoot)) === 0, 'expected gated activation install to succeed');
  assert(
    gated.stdout[0] === 'settings: created (statusLine, hooks.SessionStart[matcher=""], hooks.Stop[matcher=""])',
    `unexpected settings narration ${gated.stdout[0]}`
  );
  assert(gated.stdout.length === 4, 'expected settings narration before every profile result');
  const stamped = JSON.parse(fs.readFileSync(activationSettingsPath(gatedRoot), 'utf8')) as {
    readonly statusLine: { readonly command: string };
  };
  assert(
    stamped.statusLine.command === ISSUE_MASTER_SETTINGS_ENTRIES.statusLine.command,
    'expected the canonical statusLine command in the stamped repo'
  );
  assertInstalledStatuslineWiring(root, gatedRoot, stamped.statusLine.command);

  const rerun = createFixtureContext();
  assert(
    (await runCli([], rerun.effects, gatedRoot)) === 0,
    'expected an already-current activation re-run to succeed'
  );
  assert(rerun.stdout[0] === 'settings: unchanged', `unexpected re-run settings narration ${rerun.stdout[0]}`);

  const ungatedRoot = seedActivationRepo(root, ACTIVATION_CONFIG_BASE);
  const ungated = createFixtureContext();
  assert((await runCli([], ungated.effects, ungatedRoot)) === 0, 'expected an ungated activation install to succeed');
  assert(
    ungated.stdout[0] === 'settings: skipped (no orchestrator block)',
    `unexpected ungated narration ${ungated.stdout[0]}`
  );
  assert(
    !fs.existsSync(activationSettingsPath(ungatedRoot)),
    'expected no settings file when the orchestrator block is absent'
  );
}

async function runActivationRefusalSelfTests(root: string): Promise<void> {
  const bareRoot = fs.mkdtempSync(path.join(root, 'bare-'));
  const bare = createFixtureContext();
  assert((await runCli([], bare.effects, bareRoot)) === 1, 'expected a missing-config activation refusal');
  assertIncludes(
    bare.stderr[0],
    'run from the root of an initialized repo',
    'expected the missing-config remedy wording'
  );
  assert(activationProfileWriteCount(bare) === 0, 'expected the missing-config refusal before any profile write');

  const divergentRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  writeTextFile(
    activationSettingsPath(divergentRoot),
    JSON.stringify({ statusLine: { type: 'command', command: 'bun ./operator-statusline.ts' } }, null, 2)
  );
  const divergent = createFixtureContext();
  assert((await runCli([], divergent.effects, divergentRoot)) === 1, 'expected a divergent settings entry refusal');
  assertIncludes(
    divergent.stderr[0],
    'divergent issue-master settings entry',
    'expected the divergent entry refusal message'
  );
  assertIncludes(divergent.stderr[0], 'statusLine', 'expected the divergent refusal to name the entry');
  assert(activationProfileWriteCount(divergent) === 0, 'expected the divergent refusal before any profile write');
}

async function runActivationOrderingSelfTests(root: string): Promise<void> {
  const failingProfileRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const targets = resolveTargetProfiles('C:\\Users\\fixture');
  const failingProfile = createFixtureContext([
    {
      path: targets[0].path,
      content: encodeProfileText(
        `${NUDGE_BEGIN_MARKER}\n${NUDGE_END_MARKER}\n${NUDGE_BEGIN_MARKER}\n${NUDGE_END_MARKER}\n`,
        'utf8'
      )
    }
  ]);
  assert(
    (await runCli([], failingProfile.effects, failingProfileRoot)) === 1,
    'expected the profile marker refusal to fail the run'
  );
  assertIncludes(failingProfile.stderr[0], 'markers are duplicated', 'expected the profile marker refusal message');
  assert(
    failingProfile.stdout[0].startsWith('settings: created'),
    'expected the settings stamp to report before the profile failure'
  );
  assert(
    fs.existsSync(activationSettingsPath(failingProfileRoot)),
    'expected the settings stamp to survive a later profile failure'
  );

  const unsupportedRoot = seedActivationRepo(root, [...ACTIVATION_CONFIG_BASE, ...ACTIVATION_CONFIG_ORCHESTRATOR]);
  const unsupported = createFixtureContext([], 'linux');
  assert(
    (await runCli([], unsupported.effects, unsupportedRoot)) === 1,
    'expected an unsupported platform to fail loudly'
  );
  assertIncludes(unsupported.stderr[0], 'Unsupported platform', 'expected the unsupported platform refusal message');
  assert(
    unsupported.stdout[0].startsWith('settings: created'),
    'expected platform-neutral settings stamping before the platform refusal'
  );
  assert(activationProfileWriteCount(unsupported) === 0, 'expected no profile write on an unsupported platform');
}

export async function runActivationSettingsSelfTests(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'install-activation-'));
  try {
    await runActivationGateSelfTests(root);
    await runActivationRefusalSelfTests(root);
    await runActivationOrderingSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export async function runProfileIntegrationSelfTests(): Promise<void> {
  await runManagedWrapperBehaviorSelfTest();
  await runPayloadSourceCheckoutGateSelfTest();
  await runSettingsTimeoutContractSelfTest();
}
