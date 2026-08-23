#!/usr/bin/env bun

// Verified raw-text delivery into a Herdr pane for manual operator/issue-master use.
// The text arrives on stdin — never as an argv element — because MSYS shells rewrite
// slash-leading arguments (`/exit` -> `C:/Program Files/Git/exit`) before any program
// can see them; stdin bytes are never rewritten.
//
// Usage: echo '/exit' | bun issues/.scripts/pane-send.ts <pane-id> [--enter] [--timeout-ms N]

import { CommandExecutionError, command, createNodeEffects, type HostEffects } from './nudge/pane-host';
import { stripFaintGhostText } from './pair-orchestrator/connector-contract';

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

// A composer viewport renders a slice of a long payload, so demanding the whole payload be
// visible false-negatives on exactly the relays worth protecting. A bounded window is the most
// evidence a viewport can offer: the tail proves the payload was typed through to its end.
export const VERIFY_WINDOW_CHARS = 96;

function boundedWindow(text: string, edge: 'head' | 'tail'): string | undefined {
  const needle = normalizeForComposerMatch(text);
  if (needle.length <= VERIFY_WINDOW_CHARS) return undefined;
  return edge === 'tail' ? needle.slice(-VERIFY_WINDOW_CHARS) : needle.slice(0, VERIFY_WINDOW_CHARS);
}

export function composerShowsWindow(visible: string, text: string, edge: 'head' | 'tail'): boolean {
  const window = boundedWindow(text, edge);
  return window !== undefined && normalizeForComposerMatch(visible).includes(window);
}

// An MSYS path rewrite embeds the needle inside a path token, so the raw normalized needle is
// present while the token-boundary match refuses it. That difference is positive proof of
// corruption, unlike a merely absent needle.
export function msysPathRewrite(visible: string, text: string): boolean {
  const needle = normalizeForComposerMatch(text);
  if (!needle.startsWith('/')) return false;
  return normalizeForComposerMatch(visible).includes(needle) && !composerShowsText(visible, text);
}

// `corrupted` and `absent` are disproofs — the staged line is known bad or known missing, so
// clearing it destroys nothing. `partial` is the truncated-viewport case: some of the payload is
// on screen and the rest is out of view, which neither confirms nor disproves the staging, so the
// line is left alone.
export type StagingObservation = 'clean' | 'corrupted' | 'partial' | 'absent';

export function classifyStaging(visible: string, text: string): StagingObservation {
  if (normalizeForComposerMatch(text).length === 0) return 'absent';
  if (pasteGuardLeak(visible, text) || msysPathRewrite(visible, text)) return 'corrupted';
  if (composerShowsText(visible, text) || composerShowsWindow(visible, text, 'tail')) return 'clean';
  return composerShowsWindow(visible, text, 'head') ? 'partial' : 'absent';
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
async function readVisible(effects: Pick<HostEffects, 'execute'>, execRoot: string, paneId: string): Promise<string> {
  const result = await effects.execute(command(['pane', 'read', paneId, '--format', 'ansi'], execRoot));
  return stripFaintGhostText(result.stdout);
}

export const STAGE_ATTEMPTS = 3;

export const PANE_DELIVERY_FAILURE_PROTOCOL = 'pane-delivery-failure/v1';

export type PaneDeliveryFailureReason =
  'staging-corrupted' | 'staging-absent' | 'staging-unverifiable' | 'submission-unconfirmed';

// A lost relay is only recoverable if the failure carries what was being delivered, so the
// terminal report is a named record holding the payload rather than prose an operator has to
// reconstruct the send from.
export interface PaneDeliveryFailure {
  protocol: typeof PANE_DELIVERY_FAILURE_PROTOCOL;
  reason: PaneDeliveryFailureReason;
  paneId: string;
  attempts: number;
  payload: string;
  observed: string;
}

export const STAGING_FAILURE_REASON: Readonly<Record<'corrupted' | 'partial' | 'absent', PaneDeliveryFailureReason>> = {
  corrupted: 'staging-corrupted',
  partial: 'staging-unverifiable',
  absent: 'staging-absent'
};

export function paneDeliveryFailure(
  reason: PaneDeliveryFailureReason,
  detail: { paneId: string; attempts: number; payload: string; observed: string }
): PaneDeliveryFailure {
  return { protocol: PANE_DELIVERY_FAILURE_PROTOCOL, reason, ...detail };
}

export function formatPaneDeliveryFailure(failure: PaneDeliveryFailure, label: string): string {
  return `${label}: delivery failed ${JSON.stringify(failure)}`;
}

export type StagingResult =
  | { outcome: 'staged'; attempt: number }
  | { outcome: 'corrupted' | 'partial' | 'absent'; attempts: number; observed: string };

async function observeStaging(
  request: { paneId: string; text: string; timeoutMs: number },
  effects: Pick<HostEffects, 'execute' | 'writeStderr'>,
  execRoot: string
): Promise<{ observation: StagingObservation; visible: string }> {
  let remainingMs = request.timeoutMs;
  for (;;) {
    const visible = await readVisible(effects, execRoot, request.paneId);
    const observation = classifyStaging(visible, request.text);
    // `partial` and `absent` can still settle into `clean` as the composer finishes rendering;
    // `corrupted` never improves, so waiting on it only burns the window.
    if (observation === 'clean' || observation === 'corrupted' || remainingMs <= 0) return { observation, visible };
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    remainingMs -= POLL_MS;
  }
}

// Stages text and accepts it when the composer shows it uncorrupted, whole or through a bounded
// tail window. A disproven staging (corrupted or absent) is cleared with ctrl+u and retyped; a
// staging that truncation leaves unverifiable is reported, never cleared.
export async function stageTextVerified(
  request: { paneId: string; text: string; label: string; timeoutMs: number },
  effects: Pick<HostEffects, 'execute' | 'writeStderr'>,
  execRoot: string
): Promise<StagingResult> {
  let disproven: { observation: 'corrupted' | 'absent'; visible: string } = { observation: 'absent', visible: '' };
  for (let attempt = 1; attempt <= STAGE_ATTEMPTS; attempt += 1) {
    await effects.execute(command(['pane', 'send-text', request.paneId, request.text], execRoot));
    const observed = await observeStaging(request, effects, execRoot);
    if (observed.observation === 'clean') return { outcome: 'staged', attempt };
    if (observed.observation === 'partial') {
      effects.writeStderr(
        `${request.label}: pane ${request.paneId} composer shows only part of the payload; keeping the staged line unverified`
      );
      return { outcome: 'partial', attempts: attempt, observed: observed.visible };
    }
    disproven = { observation: observed.observation, visible: observed.visible };
    effects.writeStderr(
      `${request.label}: staged text ${observed.observation} in pane ${request.paneId} (attempt ${attempt}/${STAGE_ATTEMPTS}); clearing line and retyping`
    );
    await effects.execute(command(['pane', 'send-keys', request.paneId, 'ctrl+u'], execRoot));
  }
  return { outcome: disproven.observation, attempts: STAGE_ATTEMPTS, observed: disproven.visible };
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
  if (staged.outcome !== 'staged') {
    console.error(
      formatPaneDeliveryFailure(
        paneDeliveryFailure(STAGING_FAILURE_REASON[staged.outcome], {
          paneId: mode.paneId,
          attempts: staged.attempts,
          payload: text,
          observed: staged.observed
        }),
        'pane-send'
      )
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
    console.error(
      formatPaneDeliveryFailure(
        paneDeliveryFailure('submission-unconfirmed', {
          paneId: mode.paneId,
          attempts: staged.attempt,
          payload: text,
          observed: preEnterVisible
        }),
        'pane-send'
      )
    );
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

// In-process staging characterization: a pane whose read always renders `visible`, counting the
// ctrl+u clears the staging loop issues so a destructive retry cannot pass unnoticed.
function recordingEffects(visible: string): { effects: HostEffects; calls: (readonly string[])[] } {
  const calls: (readonly string[])[] = [];
  const effects: HostEffects = {
    execute: (request) => {
      calls.push(request.args);
      const reading = request.args[0] === 'pane' && request.args[1] === 'read';
      return Promise.resolve({ exitStatus: 0, stdout: reading ? visible : '', stderr: '' });
    },
    pathExists: () => Promise.resolve(false),
    listDirectory: () => Promise.resolve([]),
    homeDirectory: '/home/self-test',
    now: () => '2026-08-19T00:00:00Z',
    writeStdout: () => undefined,
    writeStderr: () => undefined
  };
  return { effects, calls };
}

async function stageAgainst(visible: string, text: string): Promise<{ result: StagingResult; clears: number }> {
  const { effects, calls } = recordingEffects(visible);
  const result = await stageTextVerified({ paneId: 'wC:p27', text, label: 'pane-send', timeoutMs: 0 }, effects, '.');
  return { result, clears: calls.filter((args) => args.includes('ctrl+u')).length };
}

async function checkStagingEffects(check: (condition: boolean, message: string) => void, long: string): Promise<void> {
  const tail = await stageAgainst(`❯ ${long.slice(-140)}`, long);
  check(tail.result.outcome === 'staged', 'long payload stages against a tail-truncated viewport');
  check(tail.clears === 0, 'verified staging is never cleared');
  const head = await stageAgainst(`❯ ${long.slice(0, 140)}`, long);
  check(
    head.result.outcome === 'partial' && head.result.attempts === 1,
    'unverifiable staging reports after one attempt'
  );
  check(head.clears === 0, 'staging it cannot disprove is never cleared');
  const absent = await stageAgainst('❯ ready for input', long);
  check(
    absent.result.outcome === 'absent' && absent.result.attempts === STAGE_ATTEMPTS,
    'absent staging exhausts its attempts'
  );
  check(absent.clears === STAGE_ATTEMPTS, 'disproven staging is cleared and retyped every attempt');
}

async function runSelfTest(): Promise<number> {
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
  check(classifyStaging('❯ [200~echo ready-probe~', 'echo ready-probe') === 'corrupted', 'garbled staging is corrupt');
  check(
    classifyStaging('❯ /consult-issue slug slot a', '/consult-issue slug slot a') === 'clean',
    'clean staging passes'
  );
  check(classifyStaging('❯ C:/Program Files/Git/exit', '/exit') === 'corrupted', 'MSYS rewrite is disproof');
  check(classifyStaging('❯ ready for input', 'send this line') === 'absent', 'no trace of the payload is absent');
  const longPayload = `${'lead-context '.repeat(20)}TAIL-MARKER-END`;
  check(
    classifyStaging(`❯ ${longPayload.slice(-140)}`, longPayload) === 'clean',
    'truncated viewport showing the payload tail verifies'
  );
  check(
    classifyStaging(`❯ ${longPayload.slice(0, 140)}`, longPayload) === 'partial',
    'viewport showing only the payload head stays unverifiable'
  );
  check(
    formatPaneDeliveryFailure(
      paneDeliveryFailure('staging-unverifiable', {
        paneId: 'wC:p27',
        attempts: 1,
        payload: longPayload,
        observed: 'slice'
      }),
      'pane-send'
    ).includes('TAIL-MARKER-END'),
    'delivery failure carries the payload'
  );
  await checkStagingEffects(check, longPayload);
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
