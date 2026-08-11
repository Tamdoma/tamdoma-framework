#!/usr/bin/env bun

// Verified agent launch into an existing Herdr pane. `herdr agent start` refuses
// ready shells with agent_pane_busy on current Herdr builds, so the fallback is a
// typed launch — but raw send-text can swallow the leading character ("laude ...").
// This launcher stages the command, verifies the exact text landed in the pane
// (clearing the line with ctrl+u and retyping on mismatch), submits, then waits
// until Herdr recognizes an agent of the expected kind in the pane.
//
// Usage: bun issues/.scripts/launch-agent.ts <pane-id> <claude|pi> [-- <native-args...>] | --self-test

import { CommandExecutionError, command, createNodeEffects, type HostEffects } from './nudge/pane-host';
import { STAGE_ATTEMPTS, stageTextVerified } from './pane-send';

const STAGE_TIMEOUT_MS = 10_000;
const RECOGNITION_TIMEOUT_MS = 90_000;
const POLL_MS = 1_000;

export type AgentKind = 'claude' | 'pi';

export interface LaunchAgentCliRun {
  kind: 'run';
  paneId: string;
  agentKind: AgentKind;
  nativeArgs: readonly string[];
}

export type LaunchAgentCliMode = LaunchAgentCliRun | { kind: 'self-test' } | { kind: 'usage-error'; message: string };

export const LAUNCH_AGENT_USAGE =
  'Usage: bun issues/.scripts/launch-agent.ts <pane-id> <claude|pi> [-- <native-args...>] | --self-test';

export function parseLaunchAgentArgs(argv: readonly string[]): LaunchAgentCliMode {
  if (argv[0] === '--self-test' && argv.length === 1) return { kind: 'self-test' };
  const separator = argv.indexOf('--');
  const head = separator === -1 ? argv : argv.slice(0, separator);
  const nativeArgs = separator === -1 ? [] : argv.slice(separator + 1);
  if (head.length !== 2) return { kind: 'usage-error', message: `expected <pane-id> <kind>. ${LAUNCH_AGENT_USAGE}` };
  const [paneId, agentKind] = head;
  if (agentKind !== 'claude' && agentKind !== 'pi') {
    return {
      kind: 'usage-error',
      message: `unsupported agent kind ${JSON.stringify(agentKind)}. ${LAUNCH_AGENT_USAGE}`
    };
  }
  return { kind: 'run', paneId, agentKind, nativeArgs };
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
  const attempts = await stageTextVerified(
    { paneId: mode.paneId, text: commandLine, label: 'launch-agent', timeoutMs: STAGE_TIMEOUT_MS },
    effects,
    execRoot
  );
  if (attempts === null) {
    throw new Error(
      `launch-agent: could not stage launch command in pane ${mode.paneId} after ${STAGE_ATTEMPTS} attempts`
    );
  }
  await effects.execute(command(['pane', 'send-keys', mode.paneId, 'enter'], execRoot));
  const recognized = await waitForRecognition(mode, effects, execRoot);
  effects.writeStdout(
    JSON.stringify({
      pane_id: mode.paneId,
      kind: mode.agentKind,
      path: 'typed',
      stage_attempts: attempts,
      ...recognized
    })
  );
  return 0;
}

function runSelfTest(): number {
  const failures: string[] = [];
  const check = (condition: boolean, message: string): void => {
    if (!condition) failures.push(message);
  };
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
  return runLaunch(mode, createNodeEffects());
}

if (require.main === module) {
  void main().then((exitCode) => {
    process.exitCode = exitCode;
  });
}
