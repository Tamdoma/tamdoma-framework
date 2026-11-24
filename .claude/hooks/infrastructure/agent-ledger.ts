/**
 * AGENT LEDGER — one fact per file under `<specRoot>/orchestrator/agent-ledger/`
 *
 * The lifecycle ledger `agent_lifecycle` carries inside `.hook-state.json`
 * moves to fact files after conversion: each recorder writes a single file
 * through a temp+link publish and never touches the state lock. Conversion
 * is owned by the first ledger write that sees `agent_ledger_transition`
 * older than the hook-timeout grace with no pre-stamp process of this
 * checkout still alive; it copies kept sessions inside the locked write
 * that decided it. Until then every recorder writes the state file exactly
 * as before.
 *
 * Layout (design D1):
 *   sessions/<enc(sessionId)>/<enc(agentId)>/
 *     events/<8-digit position>.json   one AgentLifecycleEvent per file
 *     children/<enc(childAgentId)>.json  {at}
 *     shells/<enc(taskId)>.json          {at}
 *     handback.json                      {tool_use_id, message, at}
 *   claims/<8-digit>.json              cleanup-turn claims
 *   converted                          lock-free hint the root is converted
 * enc is encodeURIComponent, so no id can escape its folder or climb.
 */

import { dlopen, FFIType } from 'bun:ffi';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { claudeDir, specPath } from './paths';
import { readHookStateFromDisk } from './hook-state-core';
import type { AgentLifecycleEntry, AgentLifecycleEvent } from './hook-state-core';

export const LEDGER_DIR_NAME = 'agent-ledger';
const SESSION_RETENTION_MS = 3_600_000;
const BOOT_ID_PATH = '/proc/sys/kernel/random/boot_id';
const CLK_TCK_MS = 10; // 100 ticks/s → each tick is 10 ms

export function ledgerDir(): string {
  return specPath('orchestrator', LEDGER_DIR_NAME);
}

export function ledgerSessionsDir(): string {
  return path.join(ledgerDir(), 'sessions');
}

export function ledgerHintPath(): string {
  return path.join(ledgerDir(), 'converted');
}

export function ledgerHintExists(): boolean {
  return fs.existsSync(ledgerHintPath());
}

/** The lock-free hint is published after the converted flag is persisted. */
export function createLedgerHint(): void {
  publishLedgerFile(ledgerDir(), 'converted', '{"converted":true}');
}

export function encLedgerId(id: string): string {
  return encodeURIComponent(id);
}

export function decLedgerId(id: string): string {
  return decodeURIComponent(id);
}

export function ledgerSessionDir(sessionId: string): string {
  return path.join(ledgerSessionsDir(), encLedgerId(sessionId));
}

export function ledgerAgentDir(sessionId: string, agentId: string): string {
  return path.join(ledgerSessionDir(sessionId), encLedgerId(agentId));
}

export function ledgerPositionFileName(position: number): string {
  return String(position).padStart(8, '0') + '.json';
}

function positionName(position: number): string {
  return ledgerPositionFileName(position);
}

function ledgerDirectoryEntries(dir: string): fs.Dirent[] {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

function readLedgerFact<Fact>(file: string): Fact | undefined {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as Fact;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

/** Sorted numeric positions of `<int>.json` files in a folder. */
export function ledgerFilePositions(dir: string): number[] {
  return ledgerDirectoryEntries(dir).map((entry) => entry.name)
    .filter((name) => /^\d+\.json$/.test(name))
    .map((name) => parseInt(name, 10))
    .sort((a, b) => a - b);
}

/**
 * The P7 publish primitive: write a `.pub-<pid>-<rand>` temp inside the
 * target folder, link it to the fact name, unlink the temp. `EEXIST` means
 * the fact position is taken — the caller decides (re-judge at the next
 * position, or keep the first-wins fact); `ENOENT` means the folder
 * vanished under us — recreate and republish. Anything else throws.
 */
// The ledger append lock serializes file-mode fact writes against the
// one mutation that judges and claims on them
// (bindAndClaimDispatchAttempt): the claim holds it across its ledger
// read and its own state persist, so no fact lands between the judged
// position and the published claim — and no stale claim is ever
// observable to a concurrent stop (#865 F1/F6). Lock order is append
// lock before state lock; plain recorders never touch the state lock
// (criterion 2) and this lock never wraps a state mutation.
//
// It is a kernel flock, not a lock file: an owner that exits releases it
// by kernel cleanup, so a dead recorder can never strand a hook behind
// its deadline and there is no stale file whose removal could race a
// live replacement (#865 F7/F8).
const LEDGER_APPEND_LOCK = 'appends.lock';
const FLOCK_EX_NB = 0x2 | 0x4; // LOCK_EX | LOCK_NB
const FLOCK_UN = 0x8; // LOCK_UN
const LEDGER_LOCK_TIMEOUT_MS = 30000;
const LEDGER_LOCK_RETRY_MS = 10;

// C runtime by platform: glibc and musl both link the SONAME libc.so.6
// (Bun's own FFI suite probes the same name on Linux); Darwin exports
// flock through libSystem (#865 F9).
export function appendLockLibraryName(platform: NodeJS.Platform = process.platform): string {
  return platform === 'darwin' ? '/usr/lib/libSystem.B.dylib' : 'libc.so.6';
}

type Libc = ReturnType<typeof dlopen<{ flock: { args: [FFIType.i32, FFIType.i32]; returns: FFIType.i32 } }>>;
let libc: Libc | undefined;

function libcSymbols(): Libc['symbols'] {
  libc ??= dlopen(appendLockLibraryName(), { flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 } });
  return libc.symbols;
}

/** Run `fn` holding the ledger append lock. Not reentrant. */
export function withLedgerAppendLock<Result>(fn: () => Result): Result {
  const lockPath = path.join(ledgerDir(), LEDGER_APPEND_LOCK);
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  const fd = fs.openSync(lockPath, 'a+');
  const waitBuf = new Int32Array(new SharedArrayBuffer(4));
  const flock = libcSymbols().flock;
  const start = Date.now();
  try {
    for (;;) {
      if (flock(fd, FLOCK_EX_NB) === 0) break;
      if (Date.now() - start >= LEDGER_LOCK_TIMEOUT_MS) {
        throw new Error(`[agent-ledger] Append lock acquisition timed out on ${lockPath}`);
      }
      Atomics.wait(waitBuf, 0, 0, LEDGER_LOCK_RETRY_MS);
    }
    return fn();
  } finally {
    try {
      flock(fd, FLOCK_UN);
    } finally {
      fs.closeSync(fd);
    }
  }
}

export function publishLedgerFile(dir: string, name: string, body: string): 'saved' | 'kept' {
  const target = path.join(dir, name);
  for (;;) {
    const tmp = path.join(dir, `.pub-${process.pid}-${crypto.randomBytes(6).toString('hex')}`);
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(tmp, body);
      fs.linkSync(tmp, target);
      return 'saved';
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') return 'kept';
      if (code === 'ENOENT') continue;
      throw error;
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
}

/**
 * mkdirSync without EEXIST; reports whether the call created the folder.
 * The cleanup turn rides on the answer: only the recorder that creates a
 * session's folder takes the turn.
 */
export function mkdirLedgerDir(dir: string): boolean {
  for (;;) {
    try {
      fs.mkdirSync(path.dirname(dir), { recursive: true });
      fs.mkdirSync(dir);
      return true;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') return false;
      if (code === 'ENOENT') continue;
      throw error;
    }
  }
}

// ---------------------------------------------------------------------------
// Reads — fresh directory listings, never the state cache.
// ---------------------------------------------------------------------------

export function readLedgerFilesEntry(sessionId: string, agentId: string): AgentLifecycleEntry | undefined {
  const dir = ledgerAgentDir(sessionId, agentId);
  if (!fs.existsSync(dir)) return undefined;
  const eventsDir = path.join(dir, 'events');
  const positions = ledgerFilePositions(eventsDir);
  const facts = positions.flatMap((position) => {
    const event = readLedgerFact<AgentLifecycleEvent>(path.join(eventsDir, positionName(position)));
    return event === undefined ? [] : [{ position, event }];
  });
  const names = (sub: string): string[] => {
    const subDir = path.join(dir, sub);
    return ledgerDirectoryEntries(subDir).map((entry) => entry.name)
      .filter((name) => name.endsWith('.json') && !name.startsWith('.pub-'));
  };
  const handback = readLedgerFact<NonNullable<AgentLifecycleEntry['handback']>>(path.join(dir, 'handback.json'));
  const entry: AgentLifecycleEntry = {
    session_id: sessionId,
    agent_id: agentId,
    launched_agents: names('children').map((name) => decLedgerId(name.slice(0, -'.json'.length))),
    launched_shells: names('shells').map((name) => decLedgerId(name.slice(0, -'.json'.length))),
    ...(handback === undefined ? {} : { handback }),
    events: facts.map((fact) => fact.event),
    event_positions: facts.map((fact) => fact.position),
    updated_at: newestMtime(dir)
  };
  return fs.existsSync(dir) ? entry : undefined;
}

export function readLedgerMap(sessionId: string): Record<string, AgentLifecycleEntry> {
  const map: Record<string, AgentLifecycleEntry> = {};
  const sessionDir = ledgerSessionDir(sessionId);
  for (const dirent of ledgerDirectoryEntries(sessionDir)) {
    if (!dirent.isDirectory()) continue;
    const agentId = decLedgerId(dirent.name);
    const entry = readLedgerFilesEntry(sessionId, agentId);
    if (entry !== undefined) {
      map[`${sessionId}:${agentId}`] = entry;
    }
  }
  return map;
}

/** Compatibility field only: file mode carries no updated_at (C9). */
function newestMtime(dir: string): number {
  let newest = 0;
  for (const dirent of ledgerDirectoryEntries(dir)) {
    // Publish temps never count toward quiet: the writer may have linked
    // or removed the temp before this stat lands.
    if (dirent.name.startsWith('.pub-')) continue;
    const child = path.join(dir, dirent.name);
    try {
      if (dirent.isDirectory()) {
        newest = Math.max(newest, newestMtime(child));
      } else {
        newest = Math.max(newest, fs.statSync(child).mtimeMs);
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return newest;
}

// ---------------------------------------------------------------------------
// Mode decision — run inside the locked mutation on the state just read.
// ---------------------------------------------------------------------------

export interface LedgerModeState {
  agent_lifecycle?: Record<string, AgentLifecycleEntry>;
  skill_dispatches?: Record<string, { session_id: string }>;
  agent_ledger_converted?: true;
  agent_ledger_transition?: { boot_id: string; cutoff_ms: number };
}

/**
 * Decide the recorder's mode on the just-read state. Converted roots never
 * look back; a stamp from an earlier boot or one past the hook-timeout
 * grace with no counting process converts inside this same locked write.
 */
export function ledgerModeInState(state: LedgerModeState): 'files' | 'legacy' {
  if (state.agent_ledger_converted === true) {
    delete state.agent_lifecycle;
    return 'files';
  }
  if (state.agent_ledger_transition === undefined) {
    // os.uptime() is coarse (bun reports whole seconds): stamp at the end
    // of its second so a process started within it never reads post-stamp.
    state.agent_ledger_transition = {
      boot_id: currentBootId() ?? '',
      cutoff_ms: (Math.floor(os.uptime()) + 1) * 1000
    };
  }
  const stamp = state.agent_ledger_transition;
  const bootId = currentBootId();
  if (stamp.boot_id !== '' && bootId !== null && stamp.boot_id !== bootId) {
    // An earlier boot's stamp: every process that could hold the
    // conversion ended with that boot, so no scan counts (D1a).
    convertLedgerInState(state);
    return 'files';
  }
  if (!gracePassed(stamp)) return 'legacy';
  if (countingProcessExists(claudeDir(), process.pid, stamp) !== 'none') return 'legacy';
  convertLedgerInState(state);
  return 'files';
}

function currentBootId(): string | null {
  try {
    return fs.readFileSync(BOOT_ID_PATH, 'utf8').trim();
  } catch {
    return null;
  }
}

function gracePassed(stamp: { boot_id: string; cutoff_ms: number }): boolean {
  return Math.round(os.uptime() * 1000) - stamp.cutoff_ms > ledgerGraceMs();
}

let ledgerGraceOverride: number | null = null;
let ledgerGraceComputed: number | null = null;

/** Test seam mirroring setTestSpecRoot; returns a restore function. */
export function setLedgerGraceMs(ms: number): () => void {
  const previous = ledgerGraceOverride;
  const previousComputed = ledgerGraceComputed;
  ledgerGraceOverride = ms;
  ledgerGraceComputed = ms;
  return () => {
    ledgerGraceOverride = previous;
    ledgerGraceComputed = previousComputed;
  };
}

/**
 * Max hook `timeout` over `.claude/settings.json` hooks entries + 2 s,
 * floored at 10 s — longer than any hook the host can still be running.
 * An unreadable settings file fails closed: the grace never passes on
 * boot-derived evidence alone (an earlier boot's stamp still passes).
 */
export function ledgerGraceMs(): number {
  if (ledgerGraceComputed !== null) return ledgerGraceComputed;
  if (ledgerGraceOverride !== null) return ledgerGraceOverride;
  let maxTimeoutSec = 0;
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(claudeDir(), 'settings.json'), 'utf8')) as { hooks?: Record<string, Array<{ hooks?: Array<{ timeout?: number }> }>> };
    for (const group of Object.values(settings.hooks ?? {})) {
      for (const matcher of group) {
        for (const hook of matcher.hooks ?? []) {
          if (typeof hook.timeout === 'number') {
            maxTimeoutSec = Math.max(maxTimeoutSec, hook.timeout);
          }
        }
      }
    }
  } catch {
    // The unbounded fallback is never cached: settings briefly unreadable
    // must not hold every later cleanup of the process forever.
    return Number.POSITIVE_INFINITY;
  }
  ledgerGraceComputed = Math.max(maxTimeoutSec + 2, 10) * 1000;
  return ledgerGraceComputed;
}

// ---------------------------------------------------------------------------
// Process counting (D1/D1a/D1b): count unless proven not-of-checkout.
// ---------------------------------------------------------------------------

export interface LedgerProcess {
  pid: number;
  argv: string[] | null;   // null: cmdline unreadable
  startMs: number | null;  // null: unparseable start (counts as pre-stamp)
  cwd: string | null;      // null: cwd unreadable
}

type ProcessLister = () => LedgerProcess[] | null;

let processLister: ProcessLister = listLedgerProcessesReal;

/** Test seam mirroring setTestSpecRoot; returns a restore function. */
export function setLedgerProcessLister(lister: ProcessLister): () => void {
  const previous = processLister;
  processLister = lister;
  return () => { processLister = previous; };
}

export function listLedgerProcesses(): LedgerProcess[] | null {
  return listLedgerProcessesReal();
}

function listLedgerProcessesReal(): LedgerProcess[] | null {
  let dirents: fs.Dirent[];
  try {
    dirents = fs.readdirSync('/proc', { withFileTypes: true });
  } catch {
    return null;
  }
  const processes: LedgerProcess[] = [];
  for (const dirent of dirents) {
    if (!dirent.isDirectory() || !/^\d+$/.test(dirent.name)) continue;
    const pid = Number(dirent.name);
    const procDir = `/proc/${pid}`;
    let statRaw: string;
    try {
      statRaw = fs.readFileSync(procDir + '/stat', 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue;
      statRaw = '';
    }
    const commEnd = statRaw.lastIndexOf(')');
    const fields = commEnd === -1 ? [] : statRaw.slice(commEnd + 2).split(' ');
    // Field 3: state. A zombie cannot run a checkout script; skipping it
    // also keeps a reaped child's unreadable cwd from counting.
    if (fields[0] === 'Z' || fields[0] === 'X' || fields[0] === 'x') continue;
    let startMs: number | null = null;
    const startTicks = Number(fields[19]); // field 22: starttime ticks since boot
    if (Number.isFinite(startTicks)) {
      startMs = Math.round(startTicks * CLK_TCK_MS); // boot-relative ms, os.uptime()'s clock
    }
    let argv: string[] | null = null;
    try {
      argv = fs.readFileSync(procDir + '/cmdline', 'utf8').split('\0').filter((token) => token !== '');
    } catch { /* unreadable counts */ }
    let cwd: string | null = null;
    try {
      cwd = fs.readlinkSync(procDir + '/cwd');
    } catch { /* unreadable counts for relative script tokens */ }
    processes.push({ pid, argv, startMs, cwd });
  }
  return processes;
}

/**
 * 'none' when no process alive at scan time predates the stamp unless it
 * is proven not a script of this checkout; 'blocked' when one counts;
 * 'unreadable' when /proc itself could not be listed (fail closed).
 */
export function countingProcessExists(
  checkoutClaudeDir: string,
  selfPid: number,
  stamp: { boot_id: string; cutoff_ms: number }
): 'none' | 'blocked' | 'unreadable' {
  const processes = processLister();
  if (processes === null) return 'unreadable';
  for (const proc of processes) {
    if (proc.pid === selfPid) continue;
    // A process that provably started after the stamp is not of the era.
    if (proc.startMs !== null && proc.startMs > stamp.cutoff_ms) continue;
    if (!provenNotOfCheckout(proc, checkoutClaudeDir)) {
      return 'blocked';
    }
  }
  return 'none';
}

/**
 * True only when every argv token that could name a script resolves
 * outside the checkout's .claude dir. Anything unreadable or unsettleable
 * fails toward counting (D1b).
 */
function provenNotOfCheckout(proc: LedgerProcess, checkoutClaudeDir: string): boolean {
  if (proc.argv === null) return false;
  const inside = (resolved: string): boolean =>
    resolved === checkoutClaudeDir || resolved.startsWith(checkoutClaudeDir + path.sep);
  const scriptish = (token: string): boolean =>
    token.includes('/') || /\.(ts|js|mjs|cjs)$/.test(token);
  const tokens: string[] = [];
  let skipNext = false;
  let afterDashDash = false;
  for (const token of proc.argv) {
    if (skipNext) { skipNext = false; continue; }
    if (token === '--') { afterDashDash = true; continue; }
    if (token === '-e' || token === '-p' || token === '--eval' || token === '--print') {
      skipNext = true; // the next token is evaluated code, not a file
      continue;
    }
    if (afterDashDash || scriptish(token)) {
      tokens.push(token);
    }
  }
  for (const token of tokens) {
    if (path.isAbsolute(token)) {
      if (inside(token)) return false;
      continue;
    }
    if (proc.cwd === null) return false; // relative token we cannot settle
    if (inside(path.resolve(proc.cwd, token))) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Conversion — inside the locked write that decided the mode (D9).
// ---------------------------------------------------------------------------

function convertLedgerInState(state: LedgerModeState): void {
  // Files present before the flag are an interrupted attempt's litter.
  fs.rmSync(ledgerSessionsDir(), { recursive: true, force: true });
  const now = Date.now();
  const keep = new Set<string>();
  for (const entry of Object.values(state.agent_lifecycle ?? {})) {
    if (entry.updated_at + SESSION_RETENTION_MS > now) {
      keep.add(entry.session_id);
    }
  }
  for (const dispatch of Object.values(state.skill_dispatches ?? {})) {
    keep.add(dispatch.session_id);
  }
  for (const entry of Object.values(state.agent_lifecycle ?? {})) {
    if (!keep.has(entry.session_id)) continue;
    writeLedgerEntryFiles(entry);
  }
  delete state.agent_lifecycle;
  state.agent_ledger_converted = true;
}

/** Copy one entry to fact files preserving event positions (criterion 4). */
function writeLedgerEntryFiles(entry: AgentLifecycleEntry): void {
  const dir = ledgerAgentDir(entry.session_id, entry.agent_id);
  const eventsDir = path.join(dir, 'events');
  const childrenDir = path.join(dir, 'children');
  const shellsDir = path.join(dir, 'shells');
  fs.mkdirSync(eventsDir, { recursive: true });
  fs.mkdirSync(childrenDir, { recursive: true });
  fs.mkdirSync(shellsDir, { recursive: true });
  for (const child of entry.launched_agents) {
    fs.writeFileSync(path.join(childrenDir, encLedgerId(child) + '.json'), JSON.stringify({ at: entry.updated_at }));
  }
  for (const shell of entry.launched_shells) {
    fs.writeFileSync(path.join(shellsDir, encLedgerId(shell) + '.json'), JSON.stringify({ at: entry.updated_at }));
  }
  if (entry.handback !== undefined) {
    fs.writeFileSync(path.join(dir, 'handback.json'), JSON.stringify(entry.handback));
  }
  entry.events.forEach((event, position) => {
    fs.writeFileSync(path.join(eventsDir, positionName(position)), JSON.stringify(event));
  });
}

// ---------------------------------------------------------------------------
// Cleanup turn (C4/C4b/C4c): folder creation claims it, newest claim gates
// it, only listed files are unlinked.
// ---------------------------------------------------------------------------

/**
 * The cleanup turn a session-folder creation can win. Returns true when
 * this call claimed and swept; the fresh-claim gate and the EEXIST claim
 * race both return false.
 */
export function maybeCleanupTurn(sessionId: string): boolean {
  const claimsDir = path.join(ledgerDir(), 'claims');
  const positions = ledgerFilePositions(claimsDir);
  const newest = positions.length === 0 ? -1 : positions[positions.length - 1];
  if (newest >= 0) {
    try {
      const claimedAt = fs.statSync(path.join(claimsDir, positionName(newest))).mtimeMs;
      if (Date.now() - claimedAt < ledgerGraceMs()) return false;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw error;
    }
  }
  if (publishLedgerFile(claimsDir, positionName(newest + 1), '{}') === 'kept') {
    return false; // another cleaner won
  }
  for (const position of positions) {
    try { fs.unlinkSync(path.join(claimsDir, positionName(position))); } catch { /* already gone */ }
  }
  sweepLedgerSessions(sessionId);
  return true;
}

interface ListedEntry {
  abs: string;
  isDir: boolean;
  mtimeMs: number;
}

function listTree(dir: string): ListedEntry[] {
  const entries: ListedEntry[] = [];
  const walk = (current: string): void => {
    for (const dirent of fs.readdirSync(current, { withFileTypes: true })) {
      const abs = path.join(current, dirent.name);
      entries.push({ abs, isDir: dirent.isDirectory(), mtimeMs: fs.statSync(abs).mtimeMs });
      if (dirent.isDirectory()) walk(abs);
    }
  };
  walk(dir);
  return entries;
}

/**
 * Delete sessions that are quiet (every listed entry older than one hour)
 * and unnamed (no live skill_dispatches record carries their session_id),
 * unlinking only the files in the collected listing so a fact published
 * after it survives. `observeListing` is the test seam run between the
 * listing and the unlink set.
 */
export function sweepLedgerSessions(
  sessionId: string,
  opts?: { observeListing?: (session: string) => void }
): void {
  const sessionsDir = ledgerSessionsDir();
  if (!fs.existsSync(sessionsDir)) return;
  const named = new Set<string>();
  // The sweep can hold the append lock while a claimant owns the state lock.
  for (const dispatch of Object.values(readHookStateFromDisk().state.skill_dispatches ?? {})) {
    named.add(dispatch.session_id);
  }
  const now = Date.now();
  for (const dirent of fs.readdirSync(sessionsDir, { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    const session = decLedgerId(dirent.name);
    if (session === sessionId) continue;
    const dir = path.join(sessionsDir, dirent.name);
    try {
      listTree(dir); // the listing the seam observes
      opts?.observeListing?.(session);
      if (named.has(session)) continue;
      // The unlink set: collected after the seam so a fact published during
      // observation counts toward quietness too.
      const listing = listTree(dir);
      if (listing.some((entry) => entry.mtimeMs + SESSION_RETENTION_MS > now)) continue;
      for (const entry of listing) {
        if (!entry.isDir) {
          try { fs.unlinkSync(entry.abs); } catch { /* already gone */ }
        }
      }
      for (const entry of [...listing].filter((e) => e.isDir).sort((a, b) => b.abs.length - a.abs.length)) {
        try { fs.rmdirSync(entry.abs); } catch { /* non-empty: a fact landed */ }
      }
      try { fs.rmdirSync(dir); } catch { /* non-empty: a fact landed */ }
    } catch {
      // The folder vanished mid-sweep (a later turn already took it); the
      // sweep continues with the next session.
    }
  }
}
