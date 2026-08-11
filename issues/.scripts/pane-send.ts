#!/usr/bin/env bun

// Verified raw-text delivery into a Herdr pane for manual operator/issue-master use.
// The text arrives on stdin — never as an argv element — because MSYS shells rewrite
// slash-leading arguments (`/exit` -> `C:/Program Files/Git/exit`) before any program
// can see them; stdin bytes are never rewritten.
//
// Usage: echo '/exit' | bun issues/.scripts/pane-send.ts <pane-id> [--enter] [--timeout-ms N]

import { CommandExecutionError, command, createNodeEffects, type HostEffects } from './nudge/pane-host';
import { stripFaintGhostText } from './pair-orchestrator';

const DEFAULT_TIMEOUT_MS = 15_000;
const POLL_MS = 1_000;

export interface PaneSendCliRun {
  kind: 'run';
  paneId: string;
  enter: boolean;
  timeoutMs: number;
}

export type PaneSendCliMode = PaneSendCliRun | { kind: 'self-test' } | { kind: 'usage-error'; message: string };

export const PANE_SEND_USAGE =
  "Usage: echo '<text>' | bun issues/.scripts/pane-send.ts <pane-id> [--enter] [--timeout-ms N] | --self-test";

export function parsePaneSendArgs(argv: readonly string[]): PaneSendCliMode {
  if (argv.includes('--self-test')) return { kind: 'self-test' };
  const timeoutFlagIndex = argv.indexOf('--timeout-ms');
  const timeoutMs = timeoutFlagIndex === -1 ? DEFAULT_TIMEOUT_MS : Number(argv[timeoutFlagIndex + 1]);
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
    return { kind: 'usage-error', message: `invalid --timeout-ms value. ${PANE_SEND_USAGE}` };
  }
  const positional = argv.filter(
    (argument, index) => !argument.startsWith('--') && (timeoutFlagIndex === -1 || index !== timeoutFlagIndex + 1)
  );
  if (positional.length !== 1)
    return { kind: 'usage-error', message: `expected exactly one pane id. ${PANE_SEND_USAGE}` };
  return { kind: 'run', paneId: positional[0], enter: argv.includes('--enter'), timeoutMs };
}

// Composer rendering soft-wraps staged text at arbitrary columns, so exact-substring
// verification must ignore every whitespace boundary on both sides.
export function normalizeForComposerMatch(text: string): string {
  return text.replace(/\s+/gu, '');
}

export function composerShowsText(visible: string, text: string): boolean {
  const needle = normalizeForComposerMatch(text);
  if (needle.length === 0) return false;
  const haystack = normalizeForComposerMatch(visible);
  if (!needle.startsWith('/')) return haystack.includes(needle);
  // An MSYS-rewritten staging (`/exit` -> `C:/Program Files/Git/exit`) still contains the
  // slash-leading needle as a suffix, so accept only a match that does not extend a path token.
  for (let index = haystack.indexOf(needle); index !== -1; index = haystack.indexOf(needle, index + 1)) {
    if (index === 0 || !/[\w.:\\/-]/u.test(haystack[index - 1])) return true;
  }
  return false;
}

// Bracketed-paste guard bytes leak as literal `[200~`/`[201~` when a pane's shell was not
// reading input at delivery time; such a staging would submit a corrupted line.
export function pasteGuardLeak(visible: string, text: string): boolean {
  return ['[200~', '[201~'].some((artifact) => visible.includes(artifact) && !text.includes(artifact));
}

export function stagedCleanly(visible: string, text: string): boolean {
  return composerShowsText(visible, text) && !pasteGuardLeak(visible, text);
}

export type SubmissionEvidence = 'pane-working' | 'render-changed' | 'unconfirmed';

export function classifySubmission(preEnterVisible: string, visible: string, working: boolean): SubmissionEvidence {
  if (working) return 'pane-working';
  return visible !== preEnterVisible ? 'render-changed' : 'unconfirmed';
}

// Claude Code renders history-autosuggest ghost text faint (SGR 2); a plain visible read
// shows a ghost exactly like staged text, so a silently failed send-text of a previously
// submitted command would false-verify against its own ghost. The ANSI read lets the
// faint spans be dropped before any composer match.
async function readVisible(effects: HostEffects, execRoot: string, paneId: string): Promise<string> {
  const result = await effects.execute(command(['pane', 'read', paneId, '--format', 'ansi'], execRoot));
  return stripFaintGhostText(result.stdout);
}

export const STAGE_ATTEMPTS = 3;

// Stages text and accepts it only when it appears uncorrupted (no paste-guard leak, no
// MSYS path rewrite); a corrupted or absent staging is cleared with ctrl+u and retyped.
// Resolves the successful attempt number, or null when every attempt failed.
export async function stageTextVerified(
  request: { paneId: string; text: string; label: string; timeoutMs: number },
  effects: HostEffects,
  execRoot: string
): Promise<number | null> {
  for (let attempt = 1; attempt <= STAGE_ATTEMPTS; attempt += 1) {
    await effects.execute(command(['pane', 'send-text', request.paneId, request.text], execRoot));
    let remainingMs = request.timeoutMs;
    for (;;) {
      if (stagedCleanly(await readVisible(effects, execRoot, request.paneId), request.text)) return attempt;
      if (remainingMs <= 0) break;
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
      remainingMs -= POLL_MS;
    }
    effects.writeStderr(
      `${request.label}: staged text missing or corrupted in pane ${request.paneId} (attempt ${attempt}/${STAGE_ATTEMPTS}); clearing line and retyping`
    );
    await effects.execute(command(['pane', 'send-keys', request.paneId, 'ctrl+u'], execRoot));
  }
  return null;
}

async function paneWorking(effects: HostEffects, execRoot: string, paneId: string): Promise<boolean> {
  try {
    const result = await effects.execute(command(['agent', 'get', paneId], execRoot));
    return result.stdout.includes('"agent_status":"working"');
  } catch (error) {
    if (error instanceof CommandExecutionError) return false;
    throw error;
  }
}

async function runVerifiedSend(mode: PaneSendCliRun, text: string, effects: HostEffects): Promise<number> {
  const execRoot = process.cwd();
  const staged = await stageTextVerified(
    { paneId: mode.paneId, text, label: 'pane-send', timeoutMs: mode.timeoutMs },
    effects,
    execRoot
  );
  if (staged === null) {
    console.error(
      `pane-send: staged text did not appear uncorrupted in pane ${mode.paneId} after ${STAGE_ATTEMPTS} attempts`
    );
    return 1;
  }
  if (!mode.enter) {
    console.log(`pane-send: text verified in pane ${mode.paneId} composer (not submitted)`);
    return 0;
  }
  const preEnterVisible = await readVisible(effects, execRoot, mode.paneId);
  await effects.execute(command(['pane', 'send-keys', mode.paneId, 'enter'], execRoot));
  const evidence = await pollForSubmissionEvidence(mode, preEnterVisible, effects, execRoot);
  if (evidence === 'unconfirmed') {
    console.error(`pane-send: Enter sent to ${mode.paneId} but no submission evidence within ${mode.timeoutMs}ms`);
    return 2;
  }
  console.log(`pane-send: submitted to ${mode.paneId} (${evidence})`);
  return 0;
}

async function pollForSubmissionEvidence(
  mode: PaneSendCliRun,
  preEnterVisible: string,
  effects: HostEffects,
  execRoot: string
): Promise<SubmissionEvidence> {
  let remainingMs = mode.timeoutMs;
  for (;;) {
    const evidence = classifySubmission(
      preEnterVisible,
      await readVisible(effects, execRoot, mode.paneId),
      await paneWorking(effects, execRoot, mode.paneId)
    );
    if (evidence !== 'unconfirmed' || remainingMs <= 0) return evidence;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    remainingMs -= POLL_MS;
  }
}

function runSelfTest(): number {
  const failures: string[] = [];
  const check = (condition: boolean, message: string): void => {
    if (!condition) failures.push(message);
  };
  const parsed = parsePaneSendArgs(['wC:p27', '--enter']);
  check(parsed.kind === 'run' && parsed.paneId === 'wC:p27' && parsed.enter, 'parses pane id with --enter');
  const timed = parsePaneSendArgs(['wC:p27', '--timeout-ms', '5000']);
  check(timed.kind === 'run' && timed.timeoutMs === 5000, 'parses --timeout-ms');
  check(parsePaneSendArgs([]).kind === 'usage-error', 'refuses missing pane id');
  check(parsePaneSendArgs(['a', 'b']).kind === 'usage-error', 'refuses two positionals');
  check(parsePaneSendArgs(['a', '--timeout-ms', 'x']).kind === 'usage-error', 'refuses bad timeout');
  check(parsePaneSendArgs(['--self-test']).kind === 'self-test', 'recognizes --self-test');
  check(composerShowsText('❯ /exit menu', '/exit'), 'finds exact staged text');
  check(
    composerShowsText('line one Reply with\nexactly: READY-1 marker', 'Reply with exactly: READY-1'),
    'matches across soft wraps'
  );
  check(!composerShowsText('C:/Program Files/Git/exi t', '/exit2'), 'rejects absent text');
  check(!composerShowsText('anything', '   '), 'rejects whitespace-only expectation');
  check(!composerShowsText('❯ C:/Program Files/Git/exit', '/exit'), 'rejects MSYS-rewritten slash command');
  check(composerShowsText('❯ /exit', '/exit'), 'accepts cleanly staged slash command');
  check(pasteGuardLeak('❯ [200~echo ready-probe~', 'echo ready-probe'), 'detects leaked paste guard');
  check(!pasteGuardLeak('❯ echo ready-probe', 'echo ready-probe'), 'clean staging carries no paste guard');
  check(!stagedCleanly('❯ [200~echo ready-probe~', 'echo ready-probe'), 'garbled staging is not clean');
  check(stagedCleanly('❯ /consult-issue slug slot a', '/consult-issue slug slot a'), 'clean staging passes');
  check(
    !composerShowsText(stripFaintGhostText('❯ [2m/exit[0m'), '/exit'),
    'faint ghost suggestion never verifies as staged text'
  );
  check(
    composerShowsText(stripFaintGhostText('❯ [38;2;177;185;249m/exit[0m menu'), '/exit'),
    'colored genuine staging still verifies after faint stripping'
  );
  check(classifySubmission('a', 'a', true) === 'pane-working', 'working pane proves submission');
  check(classifySubmission('a', 'b', false) === 'render-changed', 'render change proves submission');
  check(classifySubmission('a', 'a', false) === 'unconfirmed', 'no evidence stays unconfirmed');
  if (failures.length > 0) {
    for (const failure of failures) console.error(`pane-send self-test failed: ${failure}`);
    return 1;
  }
  console.log('pane-send: self-test ok');
  return 0;
}

async function main(): Promise<number> {
  const mode = parsePaneSendArgs(process.argv.slice(2));
  if (mode.kind === 'self-test') return runSelfTest();
  if (mode.kind === 'usage-error') {
    console.error(`pane-send: ${mode.message}`);
    return 1;
  }
  const text = (await Bun.stdin.text()).replace(/\r?\n$/u, '');
  if (normalizeForComposerMatch(text).length === 0) {
    console.error(`pane-send: refusing to send empty text. ${PANE_SEND_USAGE}`);
    return 1;
  }
  return runVerifiedSend(mode, text, createNodeEffects());
}

// Top-level await is load-bearing: a detached `void main().then(...)` chain lets Bun's
// event loop drain while `Bun.stdin.text()` is still pending, exiting 0 without ever
// reading stdin or sending anything.
if (require.main === module) {
  process.exitCode = await main();
}
