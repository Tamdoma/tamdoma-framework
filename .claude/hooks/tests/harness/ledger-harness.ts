/**
 * ledger-harness — mode-aware seed/read helpers for tests over the agent
 * ledger, covering both storage modes the leaf agent-ledger-files keeps:
 *
 * - legacy: `agent_lifecycle` inside `.hook-state.json` under the state lock
 *   (the pre-conversion path and the whole base behavior);
 * - converted: fact files under `<specRoot>/orchestrator/agent-ledger/`
 *   written without the lock.
 *
 * `TAMDOMA_LEDGER_CONVERTED=1` switches a suite to the converted spec root:
 * `resetLedgerMode()` (called where a file already calls `resetHookState()`)
 * wipes state and the ledger dir, then converts through the production
 * `ledgerModeInState` mutation — the real boundary, not a flag plant.
 * The conversion stamp is seeded with a foreign boot id so grace passes
 * regardless of `.claude/settings.json` in the temp project root.
 *
 * Layout facts duplicated here (encoding, file names, padding) are the
 * ledger's on-disk contract; criterion 1's test asserts them independently,
 * so a divergence here cannot hide a product defect.
 */

import * as fs from 'fs';
import * as path from 'path';
import { mutateHookStateStrict, readHookState, lifecycleKey } from '../../infrastructure/hook-state';
import { specPath } from '../../infrastructure/paths';
import { resetHookState } from './index';
import type { AgentLifecycleEntry, AgentLifecycleEvent } from '../../infrastructure/hook-state';

export const LEDGER_CONVERTED_ENV = 'TAMDOMA_LEDGER_CONVERTED';

export function ledgerConvertedEnv(): boolean {
  return process.env[LEDGER_CONVERTED_ENV] === '1';
}

/**
 * Whether the spec root in use reads its ledger from files right now: the
 * suite's converted intent (env), a persisted conversion flag, or the
 * lock-free hint. Seed/read helpers route on this — a test that converts
 * mid-run without the env still lands on files.
 */
export function ledgerFilesActive(): boolean {
  return ledgerConvertedEnv()
    || fs.existsSync(path.join(ledgerDir(), 'converted'))
    || readHookState(true).agent_ledger_converted === true;
}

// Mirrors agent-ledger.ts's encLedgerId: every byte outside [A-Za-z0-9._~-]
// percent-encoded so an id can never escape or collide outside sessions/.
export function encLedgerId(id: string): string {
  return encodeURIComponent(id);
}

export function ledgerDir(): string {
  return specPath('orchestrator', 'agent-ledger');
}

export function ledgerSessionsDir(): string {
  return path.join(ledgerDir(), 'sessions');
}

export function ledgerAgentDir(sessionId: string, agentId: string): string {
  return path.join(ledgerSessionsDir(), encLedgerId(sessionId), encLedgerId(agentId));
}

function eventFileName(position: number): string {
  return String(position).padStart(8, '0') + '.json';
}

// Dynamic so this harness parses in a checkout that does not yet have the
// module (plan-time red runs) and in converted-less invocations.
type AgentLedgerModule = {
  ledgerModeInState(state: {
    agent_lifecycle?: Record<string, AgentLifecycleEntry>;
    skill_dispatches?: Record<string, { session_id: string }>;
    agent_ledger_converted?: true;
    agent_ledger_transition?: { boot_id: string; cutoff_ms: number };
  }): 'files' | 'legacy';
  createLedgerHint(): void;
};

function agentLedger(): AgentLedgerModule {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('../../infrastructure/agent-ledger') as AgentLedgerModule;
}

/**
 * Convert the spec root through the production locked mutation, the way a
 * real first post-grace ledger write would: seed a transition stamp whose
 * boot id cannot match this host's, so grace has passed and no process
 * counts. Asserts the root ends converted. Post-implementation only —
 * the require fails loudly when the module does not exist.
 */
export function convertForTest(): void {
  const ledger = agentLedger();
  mutateHookStateStrict((state) => {
    state.agent_ledger_transition = { boot_id: 'test-boot-epoch', cutoff_ms: 0 };
  });
  const mode = mutateHookStateStrict((state) => ledger.ledgerModeInState(state as never));
  if (mode !== 'files') {
    throw new Error(`convertForTest: ledgerModeInState returned '${mode}', expected 'files'`);
  }
  if (!readHookState(true).agent_ledger_converted) {
    throw new Error('convertForTest: agent_ledger_converted flag not set');
  }
  ledger.createLedgerHint();
}

/**
 * Drop-in for `resetHookState()` in ledger-aware suites: resets state and the
 * ledger dir, then re-converts when the suite runs under
 * TAMDOMA_LEDGER_CONVERTED=1.
 */
export function resetLedgerMode(): void {
  resetHookState();
  // The whole ledger dir goes: claims are global, and a leftover fresh
  // claim would hold every later test's cleanup by the grace.
  fs.rmSync(ledgerDir(), { recursive: true, force: true });
  if (ledgerConvertedEnv()) {
    convertForTest();
  }
}

function writeLedgerFilesEntry(sessionId: string, agentId: string, entry: AgentLifecycleEntry): void {
  const dir = ledgerAgentDir(sessionId, agentId);
  fs.mkdirSync(path.join(dir, 'events'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'children'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'shells'), { recursive: true });
  for (const child of entry.launched_agents) {
    fs.writeFileSync(path.join(dir, 'children', encLedgerId(child) + '.json'), JSON.stringify({ at: entry.updated_at }));
  }
  for (const shell of entry.launched_shells) {
    fs.writeFileSync(path.join(dir, 'shells', encLedgerId(shell) + '.json'), JSON.stringify({ at: entry.updated_at }));
  }
  if (entry.handback !== undefined) {
    fs.writeFileSync(path.join(dir, 'handback.json'), JSON.stringify(entry.handback));
  }
  entry.events.forEach((event: AgentLifecycleEvent, position: number) => {
    fs.writeFileSync(path.join(dir, 'events', eventFileName(position)), JSON.stringify(event));
  });
}

/** Mode-aware replace-one-entry seed (`state.agent_lifecycle[key] = entry`). */
export function seedLedgerEntry(entry: AgentLifecycleEntry): void {
  if (ledgerFilesActive()) {
    writeLedgerFilesEntry(entry.session_id, entry.agent_id, entry);
    return;
  }
  mutateHookStateStrict((state) => {
    state.agent_lifecycle = state.agent_lifecycle || {};
    state.agent_lifecycle[lifecycleKey(entry.session_id, entry.agent_id)] = entry;
  });
}

/** Mode-aware whole-map replacement (`state.agent_lifecycle = map`). */
export function setLedgerMap(map: Record<string, AgentLifecycleEntry>): void {
  if (ledgerFilesActive()) {
    fs.rmSync(ledgerSessionsDir(), { recursive: true, force: true });
    for (const entry of Object.values(map)) {
      writeLedgerFilesEntry(entry.session_id, entry.agent_id, entry);
    }
    return;
  }
  mutateHookStateStrict((state) => {
    state.agent_lifecycle = map;
  });
}

/** Mode-aware read of one entry (`state.agent_lifecycle[key]`). */
export function readLedgerForTest(sessionId: string, agentId: string): AgentLifecycleEntry | undefined {
  if (ledgerFilesActive()) {
    return readFilesEntry(sessionId, agentId);
  }
  return readHookState(true).agent_lifecycle?.[lifecycleKey(sessionId, agentId)];
}

function readFilesEntry(sessionId: string, agentId: string): AgentLifecycleEntry | undefined {
  const dir = ledgerAgentDir(sessionId, agentId);
  if (!fs.existsSync(dir)) return undefined;
  const readNames = (sub: string): string[] =>
    fs.existsSync(path.join(dir, sub)) ? fs.readdirSync(path.join(dir, sub)) : [];
  const events: AgentLifecycleEvent[] = readNames('events')
    .filter((name) => /^\d+\.json$/.test(name))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    .map((name) => JSON.parse(fs.readFileSync(path.join(dir, 'events', name), 'utf8')) as AgentLifecycleEvent);
  const handbackFile = path.join(dir, 'handback.json');
  const newest = newestMtime(dir);
  return {
    session_id: sessionId,
    agent_id: agentId,
    launched_agents: readNames('children').filter((n) => n.endsWith('.json')).map((n) => decodeURIComponent(n.slice(0, -5))),
    launched_shells: readNames('shells').filter((n) => n.endsWith('.json')).map((n) => decodeURIComponent(n.slice(0, -5))),
    ...(fs.existsSync(handbackFile)
      ? { handback: JSON.parse(fs.readFileSync(handbackFile, 'utf8')) as AgentLifecycleEntry['handback'] }
      : {}),
    events,
    updated_at: newest
  };
}

function newestMtime(dir: string): number {
  let newest = 0;
  for (const name of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, name.name);
    const stat = fs.statSync(p);
    if (name.isDirectory()) {
      newest = Math.max(newest, newestMtime(p));
    } else {
      newest = Math.max(newest, stat.mtimeMs);
    }
  }
  return newest;
}

/** Mode-aware read of the whole ledger (`state.agent_lifecycle ?? {}`). */
export function ledgerEntriesForTest(): Record<string, AgentLifecycleEntry> {
  if (ledgerFilesActive()) {
    const map: Record<string, AgentLifecycleEntry> = {};
    const sessionsDir = ledgerSessionsDir();
    if (!fs.existsSync(sessionsDir)) return map;
    for (const sessionEnc of fs.readdirSync(sessionsDir)) {
      const sessionId = decodeURIComponent(sessionEnc);
      const sessionDir = path.join(sessionsDir, sessionEnc);
      for (const agentEnc of fs.readdirSync(sessionDir)) {
        const agentId = decodeURIComponent(agentEnc);
        const entry = readFilesEntry(sessionId, agentId);
        if (entry !== undefined) {
          map[lifecycleKey(sessionId, agentId)] = entry;
        }
      }
    }
    return map;
  }
  return readHookState(true).agent_lifecycle ?? {};
}

/** Mode-aware read of one agent's events array. */
export function ledgerEventsForTest(sessionId: string, agentId: string): AgentLifecycleEvent[] {
  return readLedgerForTest(sessionId, agentId)?.events ?? [];
}

/** Mode-aware in-place edit of one entry (read → fn → write back). */
export function mutateLedgerEntry(sessionId: string, agentId: string, fn: (entry: AgentLifecycleEntry) => void): void {
  const entry = readLedgerForTest(sessionId, agentId);
  if (entry === undefined) {
    throw new Error(`mutateLedgerEntry: no entry for ${sessionId}:${agentId}`);
  }
  fn(entry);
  seedLedgerEntry(entry);
}

/** Mode-aware append of one event at the next position. */
export function pushLedgerEvent(sessionId: string, agentId: string, event: AgentLifecycleEvent): void {
  if (ledgerFilesActive()) {
    const dir = ledgerAgentDir(sessionId, agentId);
    const eventsDir = path.join(dir, 'events');
    const count = fs.readdirSync(eventsDir).filter((n) => /^\d+\.json$/.test(n)).length;
    fs.writeFileSync(path.join(eventsDir, eventFileName(count)), JSON.stringify(event));
    return;
  }
  mutateHookStateStrict((state) => {
    const entry = state.agent_lifecycle?.[lifecycleKey(sessionId, agentId)];
    if (entry === undefined) {
      throw new Error(`pushLedgerEvent: no entry ${sessionId}:${agentId}`);
    }
    entry.events.push(event);
  });
}

/** Mode-aware delete of one agent's entry. */
export function deleteLedgerEntryForTest(sessionId: string, agentId: string): void {
  if (ledgerFilesActive()) {
    fs.rmSync(ledgerAgentDir(sessionId, agentId), { recursive: true, force: true });
    return;
  }
  mutateHookStateStrict((state) => {
    delete state.agent_lifecycle?.[lifecycleKey(sessionId, agentId)];
  });
}

/**
 * Merge the converted flag into a state object a test writes wholesale to
 * the state file, so the write does not silently unconvert the root.
 */
export function withLedgerFlag<T extends Record<string, unknown>>(state: T): T {
  if (!ledgerConvertedEnv()) return state;
  return { ...state, agent_ledger_converted: true };
}

export function stateFilePathForTest(): string {
  return specPath('orchestrator', '.hook-state.json');
}

export function stateLockPathForTest(): string {
  return stateFilePathForTest() + '.lock';
}

/** Set every file and directory mtime under a session folder into the past. */
export function ageSessionFiles(sessionId: string, mtimeMs: number): void {
  const dir = path.join(ledgerSessionsDir(), encLedgerId(sessionId));
  const age = (p: string): void => {
    for (const name of fs.readdirSync(p, { withFileTypes: true })) {
      const child = path.join(p, name.name);
      fs.utimesSync(child, new Date(mtimeMs), new Date(mtimeMs));
      if (name.isDirectory()) age(child);
    }
  };
  fs.utimesSync(dir, new Date(mtimeMs), new Date(mtimeMs));
  age(dir);
}

/** Age every claim file so the next cleanup turn can claim. */
export function expireCleanupClaims(mtimeMs: number): void {
  const claimsDir = path.join(ledgerDir(), 'claims');
  if (!fs.existsSync(claimsDir)) return;
  for (const name of fs.readdirSync(claimsDir)) {
    fs.utimesSync(path.join(claimsDir, name), new Date(mtimeMs), new Date(mtimeMs));
  }
}
