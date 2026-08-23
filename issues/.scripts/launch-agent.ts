#!/usr/bin/env bun

// Verified agent launch into an existing Herdr pane. `herdr agent start` refuses
// ready shells with agent_pane_busy on current Herdr builds, so the fallback is a
// typed launch — but raw send-text can swallow the leading character ("laude ...").
// This launcher stages the command, verifies the exact text landed in the pane
// (clearing the line with ctrl+u and retyping on mismatch), submits, then waits
// until Herdr recognizes an agent of the expected kind in the pane.
//
// Usage: bun issues/.scripts/launch-agent.ts <pane-id> <claude|pi> [-- <native-args...>] | --self-test

import type { IssuesConfig, ModelRole } from './lifecycle/lifecycle-model';
import { MODEL_ROLES } from './lifecycle/lifecycle-model';
import { readConfig } from './lifecycle.ts';
import { CommandExecutionError, command, createNodeEffects, type HostEffects } from './nudge/pane-host';
import { STAGING_FAILURE_REASON, formatPaneDeliveryFailure, paneDeliveryFailure, stageTextVerified } from './pane-send';

const STAGE_TIMEOUT_MS = 10_000;
const RECOGNITION_TIMEOUT_MS = 90_000;
const POLL_MS = 1_000;

export type AgentKind = 'claude' | 'pi';

export interface LaunchAgentCliRun {
  kind: 'run';
  paneId: string;
  agentKind: AgentKind;
  nativeArgs: readonly string[];
  role?: ModelRole;
}

export type LaunchAgentCliMode = LaunchAgentCliRun | { kind: 'self-test' } | { kind: 'usage-error'; message: string };

export const LAUNCH_AGENT_USAGE =
  'Usage: bun issues/.scripts/launch-agent.ts <pane-id> <claude|pi> [--role <judge|consultant|implementer>] [-- <native-args...>] | --self-test';

// A `--role` launch derives its model and effort flags from configuration at launch time, so no
// recovery recipe ever carries a literal effort level that config changes cannot reach.
function extractRoleOption(
  head: readonly string[]
): { rest: readonly string[]; role?: ModelRole } | { message: string } {
  const roleIndex = head.indexOf('--role');
  if (roleIndex === -1) return { rest: head };
  const roleValue = head[roleIndex + 1];
  if (roleValue === undefined || !(MODEL_ROLES as readonly string[]).includes(roleValue)) {
    return { message: `--role expects one of ${MODEL_ROLES.join('|')}. ${LAUNCH_AGENT_USAGE}` };
  }
  return {
    rest: head.filter((_, index) => index !== roleIndex && index !== roleIndex + 1),
    role: roleValue as ModelRole
  };
}

function validateRunTarget(rest: readonly string[]): { paneId: string; agentKind: AgentKind } | { message: string } {
  if (rest.length !== 2) return { message: `expected <pane-id> <kind>. ${LAUNCH_AGENT_USAGE}` };
  const [paneId, agentKind] = rest;
  if (agentKind !== 'claude' && agentKind !== 'pi') {
    return { message: `unsupported agent kind ${JSON.stringify(agentKind)}. ${LAUNCH_AGENT_USAGE}` };
  }
  return { paneId, agentKind };
}

export function parseLaunchAgentArgs(argv: readonly string[]): LaunchAgentCliMode {
  if (argv[0] === '--self-test' && argv.length === 1) return { kind: 'self-test' };
  const separator = argv.indexOf('--');
  const head = separator === -1 ? argv : argv.slice(0, separator);
  const nativeArgs = separator === -1 ? [] : argv.slice(separator + 1);
  const extracted = extractRoleOption(head);
  if ('message' in extracted) return { kind: 'usage-error', message: extracted.message };
  if (extracted.role !== undefined && nativeArgs.length !== 0) {
    return {
      kind: 'usage-error',
      message: `--role derives the native args; pass one or the other. ${LAUNCH_AGENT_USAGE}`
    };
  }
  const target = validateRunTarget(extracted.rest);
  if ('message' in target) return { kind: 'usage-error', message: target.message };
  return {
    kind: 'run',
    ...target,
    nativeArgs,
    ...(extracted.role === undefined ? {} : { role: extracted.role })
  };
}

// The binding states the role's model and, when it declares one, the effort; the grammar states the
// runtime's own flag vocabulary. Every absent piece is a refusal naming the config key, because a
// launch that guessed a level is exactly the drift this path exists to end.
function requireRoleBinding(
  orchestrator: IssuesConfig['orchestrator'],
  agentKind: AgentKind,
  role: ModelRole | 'merger'
): { model: string; effort?: string } {
  const binding = orchestrator?.model_roles?.[agentKind]?.[role];
  if (binding === undefined) {
    throw new Error(`launch-agent: orchestrator.model_roles.${agentKind}.${role} is not configured`);
  }
  return binding;
}

function requireGrammarFlags(
  orchestrator: IssuesConfig['orchestrator'],
  agentKind: AgentKind,
  needsEffort: boolean
): readonly string[] {
  const grammar = orchestrator?.grammar?.[agentKind];
  if (grammar?.model_flag === undefined) {
    throw new Error(`launch-agent: orchestrator.grammar.${agentKind}.model_flag is not configured`);
  }
  if (needsEffort && grammar.effort_flag === undefined) {
    throw new Error(`launch-agent: orchestrator.grammar.${agentKind}.effort_flag is not configured`);
  }
  return grammar.effort_flag === undefined ? [grammar.model_flag] : [grammar.model_flag, grammar.effort_flag];
}

export function roleNativeArguments(request: {
  orchestrator: IssuesConfig['orchestrator'];
  agentKind: AgentKind;
  role: ModelRole | 'merger';
}): readonly string[] {
  const binding = requireRoleBinding(request.orchestrator, request.agentKind, request.role);
  const [modelFlag, effortFlag] = requireGrammarFlags(
    request.orchestrator,
    request.agentKind,
    binding.effort !== undefined
  );
  return [modelFlag, binding.model, ...(binding.effort === undefined ? [] : [effortFlag, binding.effort])];
}

// A bare pi launch names no model, so the pane would come up on the CLI's own saved default — the
// drift that seated a sol host against the operator order that pane hosts run the implementer seat
// (judge and consultant run as bounded children only). A bare pi launch therefore defaults to the
// implementer role; an explicit --role or native args still win. Claude launches stay bare: every
// claude role binds one model, so there is no drift for a default to close.
export function resolveLaunchRole(mode: LaunchAgentCliRun): ModelRole | undefined {
  if (mode.role !== undefined) return mode.role;
  return mode.agentKind === 'pi' && mode.nativeArgs.length === 0 ? 'implementer' : undefined;
}

export function launchCommandLine(agentKind: AgentKind, nativeArgs: readonly string[]): string {
  const quoted = nativeArgs.map((argument) => (/[\s"[\]]/u.test(argument) ? `"${argument}"` : argument));
  return [agentKind === 'claude' ? 'claude' : 'pi', ...quoted].join(' ');
}

export function agentStartName(paneId: string): string {
  return `launch-${paneId.toLowerCase().replace(/[^a-z0-9]/gu, '-')}`.slice(0, 32);
}

interface RecognizedAgent {
  paneId: string;
  agent: string;
  sessionId?: string;
}

export function parseRecognizedAgents(raw: string): readonly RecognizedAgent[] {
  const envelope = JSON.parse(raw) as {
    result?: { agents?: readonly { pane_id?: string; agent?: string; agent_session?: { value?: string } | null }[] };
  };
  const agents = envelope.result?.agents;
  if (agents === undefined) throw new Error(`herdr agent list returned no agents array: ${raw.slice(0, 200)}`);
  return agents.flatMap((entry) =>
    entry.pane_id === undefined || entry.agent === undefined
      ? []
      : [
          {
            paneId: entry.pane_id,
            agent: entry.agent,
            ...(typeof entry.agent_session?.value === 'string' ? { sessionId: entry.agent_session.value } : {})
          }
        ]
  );
}

async function recognizedAgentInPane(
  effects: HostEffects,
  execRoot: string,
  paneId: string
): Promise<RecognizedAgent | undefined> {
  const result = await effects.execute(command(['agent', 'list'], execRoot));
  return parseRecognizedAgents(result.stdout).find((agent) => agent.paneId === paneId);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function tryAgentStart(mode: LaunchAgentCliRun, effects: HostEffects, execRoot: string): Promise<boolean> {
  try {
    await effects.execute(
      command(
        [
          'agent',
          'start',
          agentStartName(mode.paneId),
          '--kind',
          mode.agentKind,
          '--pane',
          mode.paneId,
          ...(mode.nativeArgs.length === 0 ? [] : ['--', ...mode.nativeArgs])
        ],
        execRoot
      )
    );
    return true;
  } catch (error) {
    if (error instanceof CommandExecutionError && error.stderr.includes('agent_pane_busy')) return false;
    if (error instanceof CommandExecutionError && error.stdout.includes('agent_pane_busy')) return false;
    throw error;
  }
}

async function waitForRecognition(
  mode: LaunchAgentCliRun,
  effects: HostEffects,
  execRoot: string
): Promise<RecognizedAgent> {
  let remainingMs = RECOGNITION_TIMEOUT_MS;
  for (;;) {
    const agent = await recognizedAgentInPane(effects, execRoot, mode.paneId);
    if (agent !== undefined && agent.agent === mode.agentKind) return agent;
    if (agent !== undefined && agent.agent !== mode.agentKind) {
      throw new Error(
        `launch-agent: pane ${mode.paneId} was recognized as ${JSON.stringify(agent.agent)}, expected ${mode.agentKind}`
      );
    }
    if (remainingMs <= 0) {
      throw new Error(
        `launch-agent: no recognized ${mode.agentKind} agent in pane ${mode.paneId} within ${RECOGNITION_TIMEOUT_MS}ms; inspect the pane before retrying`
      );
    }
    await sleep(POLL_MS);
    remainingMs -= POLL_MS;
  }
}

async function runLaunch(mode: LaunchAgentCliRun, effects: HostEffects): Promise<number> {
  const execRoot = process.cwd();
  const occupant = await recognizedAgentInPane(effects, execRoot, mode.paneId);
  if (occupant !== undefined) {
    effects.writeStderr(
      `launch-agent: pane ${mode.paneId} already holds a recognized ${occupant.agent} agent; refusing to launch`
    );
    return 1;
  }
  if (await tryAgentStart(mode, effects, execRoot)) {
    const started = await waitForRecognition(mode, effects, execRoot);
    effects.writeStdout(
      JSON.stringify({ pane_id: mode.paneId, kind: mode.agentKind, path: 'agent-start', ...started })
    );
    return 0;
  }
  effects.writeStderr(
    `launch-agent: agent start refused pane ${mode.paneId} (agent_pane_busy); using verified typed launch`
  );
  const commandLine = launchCommandLine(mode.agentKind, mode.nativeArgs);
  const staged = await stageTextVerified(
    { paneId: mode.paneId, text: commandLine, label: 'launch-agent', timeoutMs: STAGE_TIMEOUT_MS },
    effects,
    execRoot
  );
  if (staged.outcome !== 'staged') {
    throw new Error(
      formatPaneDeliveryFailure(
        paneDeliveryFailure(STAGING_FAILURE_REASON[staged.outcome], {
          paneId: mode.paneId,
          attempts: staged.attempts,
          payload: commandLine,
          observed: staged.observed
        }),
        'launch-agent'
      )
    );
  }
  await effects.execute(command(['pane', 'send-keys', mode.paneId, 'enter'], execRoot));
  const recognized = await waitForRecognition(mode, effects, execRoot);
  effects.writeStdout(
    JSON.stringify({
      pane_id: mode.paneId,
      kind: mode.agentKind,
      path: 'typed',
      stage_attempts: staged.attempt,
      ...recognized
    })
  );
  return 0;
}

type SelfTestCheck = (condition: boolean, message: string) => void;

function runParserChecks(check: SelfTestCheck): void {
  const parsed = parseLaunchAgentArgs(['wC:p27', 'claude', '--', '--model', 'claude-opus-5[1m]', '--effort', 'medium']);
  check(
    parsed.kind === 'run' &&
      parsed.paneId === 'wC:p27' &&
      parsed.agentKind === 'claude' &&
      parsed.nativeArgs.length === 4,
    'parses pane, kind, and native args'
  );
  const bare = parseLaunchAgentArgs(['wC:p28', 'pi']);
  check(bare.kind === 'run' && bare.nativeArgs.length === 0, 'parses bare pi launch');
  check(parseLaunchAgentArgs(['wC:p27']).kind === 'usage-error', 'refuses missing kind');
  check(parseLaunchAgentArgs(['wC:p27', 'codex']).kind === 'usage-error', 'refuses unsupported kind');
  check(parseLaunchAgentArgs(['--self-test']).kind === 'self-test', 'recognizes --self-test');
  const roled = parseLaunchAgentArgs(['wC:p28', 'pi', '--role', 'implementer']);
  check(roled.kind === 'run' && roled.role === 'implementer' && roled.nativeArgs.length === 0, 'parses --role launch');
  check(parseLaunchAgentArgs(['wC:p28', 'pi', '--role', 'boss']).kind === 'usage-error', 'refuses unknown role');
  check(
    parseLaunchAgentArgs(['wC:p28', 'pi', '--role', 'judge', '--', '--thinking', 'high']).kind === 'usage-error',
    'refuses --role combined with native args'
  );
}

function runRoleResolutionChecks(check: SelfTestCheck): void {
  const barePi = parseLaunchAgentArgs(['wC:p28', 'pi']);
  check(
    barePi.kind === 'run' && resolveLaunchRole(barePi) === 'implementer',
    'a bare pi launch defaults to the implementer role'
  );
  const bareClaude = parseLaunchAgentArgs(['wC:p28', 'claude']);
  check(bareClaude.kind === 'run' && resolveLaunchRole(bareClaude) === undefined, 'a bare claude launch stays bare');
  const nativePi = parseLaunchAgentArgs(['wC:p28', 'pi', '--', '--model', 'openai-codex/gpt-5.6-sol']);
  check(
    nativePi.kind === 'run' && resolveLaunchRole(nativePi) === undefined,
    'explicit native args suppress the role default'
  );
  const roledPi = parseLaunchAgentArgs(['wC:p28', 'pi', '--role', 'judge']);
  check(roledPi.kind === 'run' && resolveLaunchRole(roledPi) === 'judge', 'an explicit role outranks the pi default');
}

function selfTestRoleConfig(): IssuesConfig {
  return {
    issues_root: 'issues',
    scripts_dir: 'issues/.scripts',
    worktree_root: 'issues/worktrees',
    branch_prefix: 'issue/',
    grounding: 'none',
    orchestrator: {
      issue_master_context_threshold: 1,
      checkpoint_context_threshold: { claude: 1 },
      grammar: {
        pi: { invocation: '/skill:{skill}', clear_command: '/clear', model_flag: '--model', effort_flag: '--thinking' },
        claude: { invocation: '/{skill}', clear_command: '/clear', model_flag: '--model' }
      },
      model_roles: {
        pi: {
          judge: { model: 'openai-codex/gpt-5.6-sol', effort: 'high' },
          consultant: { model: 'openai-codex/gpt-5.6-sol', effort: 'medium' },
          implementer: { model: 'openai-codex/gpt-5.6-luna', effort: 'max' }
        },
        claude: {
          judge: { model: 'claude-opus-5[1m]' },
          consultant: { model: 'claude-opus-5[1m]' },
          implementer: { model: 'claude-opus-5[1m]' }
        }
      }
    }
  };
}

function runRoleChecks(check: SelfTestCheck): void {
  const roleConfig = selfTestRoleConfig();
  check(
    roleNativeArguments({ orchestrator: roleConfig.orchestrator, agentKind: 'pi', role: 'implementer' }).join(' ') ===
      '--model openai-codex/gpt-5.6-luna --thinking max',
    'derives pi implementer flags from config'
  );
  check(
    roleNativeArguments({ orchestrator: roleConfig.orchestrator, agentKind: 'claude', role: 'judge' }).join(' ') ===
      '--model claude-opus-5[1m]',
    'an effortless binding derives the model flag only'
  );
  let missingRoleRefused = false;
  try {
    roleNativeArguments({ orchestrator: undefined, agentKind: 'pi', role: 'judge' });
  } catch {
    missingRoleRefused = true;
  }
  check(missingRoleRefused, 'refuses a config without the role binding');
}

function runFormatChecks(check: SelfTestCheck): void {
  check(
    launchCommandLine('claude', ['--model', 'claude-opus-5[1m]', '--effort', 'medium']) ===
      'claude --model "claude-opus-5[1m]" --effort medium',
    'quotes bracketed model argument'
  );
  check(launchCommandLine('pi', []) === 'pi', 'bare pi command line');
  check(agentStartName('wC:p2M') === 'launch-wc-p2m', 'sanitizes agent start name to lowercase');
  check(agentStartName(`w${'X'.repeat(40)}`).length === 32, 'caps agent start name at 32 chars');
  const agents = parseRecognizedAgents(
    JSON.stringify({
      result: {
        agents: [
          { pane_id: 'wC:p1', agent: 'claude', agent_session: { value: 'abc' } },
          { pane_id: 'wC:p2', agent: 'pi' }
        ]
      }
    })
  );
  check(agents.length === 2 && agents[0].sessionId === 'abc' && agents[1].sessionId === undefined, 'parses agent list');
}

function runSelfTest(): number {
  const failures: string[] = [];
  const check: SelfTestCheck = (condition, message) => {
    if (!condition) failures.push(message);
  };
  runParserChecks(check);
  runRoleResolutionChecks(check);
  runRoleChecks(check);
  runFormatChecks(check);
  if (failures.length > 0) {
    for (const failure of failures) console.error(`launch-agent self-test failed: ${failure}`);
    return 1;
  }
  console.log('launch-agent: self-test ok');
  return 0;
}

async function main(): Promise<number> {
  const mode = parseLaunchAgentArgs(process.argv.slice(2));
  if (mode.kind === 'self-test') return runSelfTest();
  if (mode.kind === 'usage-error') {
    console.error(`launch-agent: ${mode.message}`);
    return 1;
  }
  const role = resolveLaunchRole(mode);
  const resolved =
    role === undefined
      ? mode
      : {
          ...mode,
          nativeArgs: roleNativeArguments({
            orchestrator: readConfig(process.cwd()).orchestrator,
            agentKind: mode.agentKind,
            role
          })
        };
  return runLaunch(resolved, createNodeEffects());
}

if (require.main === module) {
  void main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}
