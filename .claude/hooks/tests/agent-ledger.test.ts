/**
 * agent-ledger Test (leaf agent-ledger-files)
 *
 * Criterion proofs at the real boundary: the five recorders and readers,
 * real separate bun processes where the brief asks for them, and the
 * sandboxed spec root the preload provides. Criteria 2 and 8 are red-first
 * (the base waits on the lock and saves nothing; the base prints no size
 * breakdown). Conversion tests seed a transition stamp the way a real
 * first-touch write would; the held-back case uses the real /proc scan
 * filtered to the one fixture process it spawned.
 */

import { test, expect, describe, beforeAll, afterAll, beforeEach, afterEach } from 'bun:test';
import { dlopen, FFIType } from 'bun:ffi';
import { spawn, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { resetHookState } from './harness/index';
import {
  evaluateAgentStop,
  holdPendingStop,
  mutateHookStateStrict,
  noStartAfterStop,
  readHookState,
  recordAgentStart,
  recordAgentStop,
  recordHandback,
  recordAgentLaunch,
  recordShellLaunch
} from '../infrastructure/hook-state';
import {
  convertForTest,
  encLedgerId,
  ledgerAgentDir,
  ledgerDir,
  ledgerSessionsDir,
  readLedgerForTest,
  seedLedgerEntry,
  setLedgerMap,
  ageSessionFiles,
  expireCleanupClaims,
  stateFilePathForTest,
  stateLockPathForTest
} from './harness/ledger-harness';
import type { AgentLifecycleEntry, AgentLifecycleEvent } from '../infrastructure/hook-state';

const SOURCE_ROOT = process.cwd();
const FIXTURES = path.join(SOURCE_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'agent-ledger');

let project: TempProjectRoot;
let previousCwd = '';

function specRoot(): string {
  return process.env.TAMDOMA_TEST_SPEC_ROOT!;
}

function statePath(): string {
  return stateFilePathForTest();
}

function childEnv(): NodeJS.ProcessEnv {
  return {
    ...process.env,
    CLAUDE_PROJECT_DIR: project.root,
    TAMDOMA_TEST_SPEC_ROOT: specRoot()
  };
}

function runDriver(script: string, args: string[], timeout = 30000) {
  return spawnSync('bun', [path.join(FIXTURES, script), ...args], {
    env: childEnv(),
    cwd: project.root,
    encoding: 'utf8',
    timeout
  });
}

// The new module is required lazily per test so criteria 2, 7 and 8 keep
// their red-first meaning on the base instead of dying on a missing import.
type AgentLedger = typeof import('../infrastructure/agent-ledger');
function ledger(): AgentLedger {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('../infrastructure/agent-ledger') as AgentLedger;
}

function seedEntry(session: string, agent: string, fields: Partial<AgentLifecycleEntry>): void {
  seedLedgerEntry({
    session_id: session,
    agent_id: agent,
    launched_agents: [],
    launched_shells: [],
    events: [],
    updated_at: Date.now(),
    ...fields
  });
}

function factNames(dir: string): string[] {
  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).map((d) => d.name).sort() : [];
}

/** The file times the cleaner reads: set to `mtime` for every entry. */
function makeSessionQuiet(session: string, mtime: number): void {
  ageSessionFiles(session, mtime);
}

beforeAll(() => {
  project = createTempProjectRoot('agent-ledger-');
  previousCwd = process.cwd();
  process.chdir(project.root);
  resetWorkspaceCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(ledgerDir(), { recursive: true, force: true });
});

// ============================================================================
// Criterion 1: a recorder call leaves the state file unchanged; its fact is
// one file under the ledger folder beside the state file.
// ============================================================================
describe('criterion 1: facts land as files, state file untouched', () => {
  test('each of the five recorders writes exactly one fact file and no state bytes change', () => {
    seedEntry('sess-c1', 'parent', { events: [{ kind: 'start', at: 1 }] });
    convertForTest();

    const before = fs.readFileSync(statePath());
    const parentDir = ledgerAgentDir('sess-c1', 'parent');
    const childDir = ledgerAgentDir('sess-c1', 'child-a');

    recordAgentLaunch('sess-c1', 'parent', 'child-a', 10);
    expect(factNames(path.join(parentDir, 'children'))).toEqual([encLedgerId('child-a') + '.json']);
    expect(fs.existsSync(childDir), 'child folder makes the agent known').toBe(true);

    recordShellLaunch('sess-c1', 'parent', 'shell-1', 11);
    expect(factNames(path.join(parentDir, 'shells'))).toEqual([encLedgerId('shell-1') + '.json']);

    recordHandback('sess-c1', 'parent', 'tu-hb', 'report', 12);
    expect(factNames(parentDir)).toContain('handback.json');

    recordAgentStart('sess-c1', 'parent', 13);
    const eventsDir = path.join(parentDir, 'events');
    expect(factNames(eventsDir)).toContain('00000001.json');

    recordAgentStop('sess-c1', 'parent', { offer: { state: 'not-offered', detail: null } }, 14);
    expect(factNames(eventsDir)).toContain('00000002.json');
    const stop = JSON.parse(fs.readFileSync(path.join(eventsDir, '00000002.json'), 'utf8')) as AgentLifecycleEvent;
    expect(stop).toMatchObject({ kind: 'stop', at: 14, outcome: 'suspended' }); // the launched child blocks terminal

    expect(fs.readFileSync(statePath())).toEqual(before);
    expect(readHookState(true).agent_lifecycle).toBeUndefined();
  });

  test('an id holding path separators stays inside sessions/', () => {
    convertForTest();
    const bad = '../../escape';
    recordAgentStart('sess-c1', bad, 1);
    const dir = ledgerAgentDir('sess-c1', bad);
    expect(fs.existsSync(dir), 'encoded agent dir exists inside sessions/').toBe(true);
    expect(path.relative(ledgerSessionsDir(), dir).split(path.sep)[0]).toBe('sess-c1');
    expect(fs.existsSync(path.join(project.root, 'escape'))).toBe(false);
  });
});

// ============================================================================
// Criterion 2: converted root + another process holds the state lock — all
// five recorders still save and the stop returns its judgment.
// Red-first on the base: the recorders take the lock, wait 5 s, throw.
// ============================================================================
describe('criterion 2: recording while the state lock is held', () => {
  test('all five recorders save under a held lock', () => {
    convertForTest();
    const before = fs.readFileSync(statePath());

    const locker = spawn('bun', [path.join(FIXTURES, 'lock-holder.ts')], {
      env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'inherit']
    });
    const locked = new Promise<void>((resolve) => {
      locker.stdout.on('data', () => resolve());
    });

    return locked.then(async () => {
      try {
        for (const args of [
          ['--kind', 'launch', '--session', 'sess-c2', '--agent', 'parent', '--other', 'child-b'],
          ['--kind', 'shell', '--session', 'sess-c2', '--agent', 'parent', '--other', 'shell-9'],
          ['--kind', 'handback', '--session', 'sess-c2', '--agent', 'parent', '--other', 'tu-c2', '--message', 'done'],
          ['--kind', 'start', '--session', 'sess-c2', '--agent', 'parent'],
          ['--kind', 'stop', '--session', 'sess-c2', '--agent', 'parent', '--offer', 'not-offered']
        ]) {
          const r = runDriver('recorder-once.ts', args, 15000);
          expect(r.error, `${args[1]} driver`).toBeUndefined();
          expect(r.status, `${args[1]} saved under held lock: ${r.stderr}`).toBe(0);
        }

        const parentDir = ledgerAgentDir('sess-c2', 'parent');
        expect(factNames(path.join(parentDir, 'children'))).toEqual([encLedgerId('child-b') + '.json']);
        expect(factNames(path.join(parentDir, 'shells'))).toEqual([encLedgerId('shell-9') + '.json']);
        expect(fs.existsSync(ledgerAgentDir('sess-c2', 'child-b')), 'child folder makes the agent known').toBe(true);
        expect(fs.existsSync(path.join(parentDir, 'handback.json'))).toBe(true);
        const events = factNames(path.join(parentDir, 'events')).filter((n) => /^\d+\.json$/.test(n));
        expect(events).toEqual(['00000000.json', '00000001.json']);
        const stop = JSON.parse(fs.readFileSync(path.join(parentDir, 'events', '00000001.json'), 'utf8')) as AgentLifecycleEvent;
        expect(stop.outcome).toBe('suspended'); // the launched child blocks terminal
        const stopRun = runDriver('recorder-once.ts', ['--kind', 'stop', '--session', 'sess-c2', '--agent', 'parent', '--offer', 'not-offered'], 15000);
        expect(stopRun.stdout).toContain('outcome=suspended');
        expect(fs.readFileSync(statePath())).toEqual(before);
      } finally {
        locker.kill('SIGKILL');
      }
    });
  }, 90000);

  test('F9: the append lock loads the platform C library, libSystem on Darwin', () => {
    // B check.review round 4 F9 (#865): an unconditional libc.so.6 open
    // fails on stock macOS before every converted start/stop callback.
    // The platform name selects the library; on this host the selected
    // library must actually yield a working flock symbol.
    expect(ledger().appendLockLibraryName('darwin')).toBe('/usr/lib/libSystem.B.dylib');
    expect(ledger().appendLockLibraryName('linux')).toBe('libc.so.6');
    const lib = dlopen(ledger().appendLockLibraryName(), {
      flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 }
    });
    fs.mkdirSync(ledgerDir(), { recursive: true });
    const fd = fs.openSync(path.join(ledgerDir(), 'libname-probe.lock'), 'w');
    try {
      expect(lib.symbols.flock(fd, 0x2 | 0x4), 'flock resolved and acquired').toBe(0);
      lib.symbols.flock(fd, 0x8);
    } finally {
      fs.closeSync(fd);
      lib.close();
      fs.rmSync(path.join(ledgerDir(), 'libname-probe.lock'), { force: true });
    }
  });

  test('F7: a recorder exiting while it holds the append lock frees it inside the hook deadline', () => {
    convertForTest();
    const held = runDriver('append-lock-holder.ts', [], 15000);
    expect(held.status, `holder exited holding the lock: ${held.stderr}`).toBe(0);
    // The configured SubagentStop deadline is 8s (settings.json); kernel
    // cleanup frees the lock the moment its owner exits, so this stop in
    // a different session must publish well inside it.
    const r = runDriver('recorder-once.ts', ['--kind', 'stop', '--session', 'sess-f7', '--agent', 'w1', '--offer', 'not-offered'], 8000);
    expect(r.error, `stop driver ran inside the deadline: ${r.error ?? ''}`).toBeUndefined();
    expect(r.status, `stop exited ${r.status}: ${r.stderr}`).toBe(0);
    const events = factNames(path.join(ledgerAgentDir('sess-f7', 'w1'), 'events')).filter((n) => /^\d+\.json$/.test(n));
    expect(events).toEqual(['00000000.json']);
  }, 30000);
});

// ============================================================================
// Criterion 3: many processes record at the same moment — exactly once,
// fixed positions, own order, no partial reads, stop judgments see all
// earlier events of their own agent.
// ============================================================================
describe('criterion 3: concurrent recorders', () => {
  test('every fact saved once, positions stable, readers see no partial fact', async () => {
    convertForTest();
    // A handback exists upfront so shared-agent stops must judge terminal.
    recordHandback('sess-c3', 'agent-shared', 'tu-pre', 'shared report');

    const sharedWriters = [0, 1, 2].map((w) =>
      spawn('bun', [path.join(FIXTURES, 'writer-loop.ts'),
        '--session', 'sess-c3', '--agent', 'agent-shared', '--writer', String(w),
        '--count', '4', '--mix', 'pair'],
        { env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'pipe'] }));
    const ownWriters = [3, 4, 5, 6, 7].map((w) =>
      spawn('bun', [path.join(FIXTURES, 'writer-loop.ts'),
        '--session', 'sess-c3', '--agent', `agent-own-${w}`, '--writer', String(w),
        '--count', '5', '--mix', 'start'],
        { env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'pipe'] }));
    const readers = [0, 1].map(() =>
      spawn('bun', [path.join(FIXTURES, 'reader-loop.ts'), '--ms', '4000'],
        { env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'pipe'] }));

    const wait = (p: ReturnType<typeof spawn>, tag: string): Promise<string> =>
      new Promise((resolve, reject) => {
        let out = '';
        let err = '';
        p.stdout?.on('data', (d) => { out += d; });
        p.stderr?.on('data', (d) => { err += d; });
        p.on('exit', (code) => {
          if (code === 0) resolve(out);
          else reject(new Error(`${tag} exited ${code}: ${err}${out}`));
        });
      });

    const outputs = await Promise.all([
      ...sharedWriters.map((p, i) => wait(p, `shared-writer-${i}`)),
      ...ownWriters.map((p, i) => wait(p, `own-writer-${i}`)),
      ...readers.map((p, i) => wait(p, `reader-${i}`))
    ]);
    const readerOuts = outputs.slice(8);
    for (const out of readerOuts) {
      expect(out).toContain('sawSession=true');
    }

    const map = ledger().readLedgerMap('sess-c3');
    const shared = map['sess-c3:agent-shared'];
    expect(shared).toBeDefined();
    // 3 writers x 4 events; every writer's events saved once, in its own order.
    expect(shared.events.length).toBe(12);
    const ats = shared.events.map((e) => e.at);
    expect(new Set(ats).size).toBe(12);
    for (const w of [0, 1, 2]) {
      const seqs = shared.events.filter((e) => Math.floor((e.at - 100000000000) / 1000) === w);
      const ordered = seqs.map((e) => e.at);
      expect([...ordered].sort((a, b) => a - b)).toEqual(ordered);
    }
    const kinds = shared.events.map((e) => e.kind);
    expect(kinds.filter((k) => k === 'stop').length).toBe(6);
    for (const [position, event] of shared.events.entries()) {
      expect(event, `saved event at position ${position}`).not.toBeNull();
      if (event.kind === 'stop') {
        expect(event.outcome, `stop at position ${position} judged terminal on the published handback`).toBe('terminal');
      }
    }

    for (const w of [3, 4, 5, 6, 7]) {
      const own = map[`sess-c3:agent-own-${w}`];
      expect(own, `agent-own-${w}`).toBeDefined();
      expect(own.events.length).toBe(5);
      const ownAts = own.events.map((e) => e.at);
      expect([...ownAts].sort((a, b) => a - b)).toEqual(ownAts);
      expect(ownAts.every((a, i) => a === 100000000000 + w * 1000 + i)).toBe(true);
    }
  }, 120000);

  test('a malformed fact file fails the read; a silent reader cannot hide it', () => {
    convertForTest();
    recordAgentStart('sess-bad', 'a', 1);
    const eventsDir = path.join(ledgerAgentDir('sess-bad', 'a'), 'events');
    // A partial fact on disk is never parsed into an entry: the reader
    // throws rather than drop the agent or serve torn JSON.
    fs.writeFileSync(path.join(eventsDir, '00000001.json'), '{"kind":"sta');
    expect(() => ledger().readLedgerMap('sess-bad')).toThrow();
  });

  test('a stop verdict is judged on the session facts on disk, not recorded statically', () => {
    convertForTest();
    // The parent launches a child that never stops: every parent stop must
    // read suspended on child-not-terminal. A judgment that ignored the
    // launched-children fact would wrongly record terminal.
    recordAgentLaunch('sess-j', 'parent', 'child-live', 1);
    recordAgentStart('sess-j', 'parent', 2);
    const parentDir = ledgerAgentDir('sess-j', 'parent');
    const recorded = recordAgentStop('sess-j', 'parent', { offer: { state: 'not-offered', detail: null } }, 3);
    expect(recorded.outcome).toBe('suspended');
    expect(recorded.conditions.some((c) => c.kind === 'child-not-terminal')).toBe(true);
    const events = fs.readdirSync(path.join(parentDir, 'events')).filter((n) => /^\d+\.json$/.test(n)).sort();
    const stop = JSON.parse(fs.readFileSync(path.join(parentDir, 'events', events[events.length - 1]), 'utf8')) as AgentLifecycleEvent;
    expect(stop.outcome).toBe('suspended');

    // The child then stops terminal and the next parent stop reads
    // terminal: the verdict tracked the stored facts between stops.
    recordAgentStop('sess-j', 'child-live', { offer: { state: 'not-offered', detail: null } }, 4);
    const recorded2 = recordAgentStop('sess-j', 'parent', { offer: { state: 'not-offered', detail: null } }, 5);
    expect(recorded2.outcome).toBe('terminal');
    const events2 = fs.readdirSync(path.join(parentDir, 'events')).filter((n) => /^\d+\.json$/.test(n)).sort();
    const stop2 = JSON.parse(fs.readFileSync(path.join(parentDir, 'events', events2[events2.length - 1]), 'utf8')) as AgentLifecycleEvent;
    expect(stop2.outcome).toBe('terminal');
  });
});

// ============================================================================
// Criterion 4: not converted until grace + no pre-stamp checkout process;
// conversion copies kept sessions at stored positions, drops the key, sets
// the flag; a cross-conversion stop gets the base judgment; a held
// stop_event_index still names the same stop; interruption leaves the key.
// ============================================================================
describe('criterion 4: conversion', () => {
  function stampOldBoot(): void {
    mutateHookStateStrict((state) => {
      state.agent_ledger_transition = { boot_id: 'test-boot-epoch', cutoff_ms: 0 };
    });
  }

  function mode(): 'files' | 'legacy' {
    return mutateHookStateStrict((state) => ledger().ledgerModeInState(state as never));
  }

  test('a first write stamps and stays legacy until grace', () => {
    const m = mode();
    expect(m, 'fresh stamp has not aged past the grace').toBe('legacy');
    const stamp = readHookState(true).agent_ledger_transition;
    expect(stamp?.boot_id, 'the stamp carries this boot').toBe(
      fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim());
  });

  test('conversion copies kept sessions at stored positions, drops the key, sets the flag', () => {
    const hour = 3_600_000;
    const now = Date.now();
    seedEntry('sess-keep', 'w1', {
      launched_agents: ['k1'],
      launched_shells: ['sh1'],
      handback: { tool_use_id: 'tu', message: 'report', at: now - 100 },
      events: [
        { kind: 'start', at: now - 300 },
        { kind: 'stop', at: now - 200, outcome: 'suspended' },
        { kind: 'start', at: now - 150 },
        { kind: 'stop', at: now - 50, outcome: 'terminal' }
      ],
      updated_at: now - 50
    });
    seedEntry('sess-keep', 'k1', { events: [{ kind: 'stop', at: now - 250, outcome: 'terminal' }], updated_at: now - 250 });
    seedEntry('sess-old', 'dead', {
      events: [{ kind: 'stop', at: now - hour - 1000, outcome: 'terminal' }],
      updated_at: now - hour - 1000
    });
    seedEntry('sess-named', 'held', {
      events: [{ kind: 'stop', at: now - hour - 1000, outcome: 'terminal' }],
      updated_at: now - hour - 1000
    });
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        'w/named': {
          session_id: 'sess-named', skill: 's', handoff_path: '', log_path: '',
          window_key: 'w/named', opened_at: now - 500
        } as never
      };
      state.pending_skill_stops = {
        'sess-keep:w1': { session_id: 'sess-keep', agent_id: 'w1', received_at: now - 40, stop_event_index: 3 }
      };
    });
    stampOldBoot();
    expect(mode()).toBe('files');

    const state = readHookState(true);
    expect(state.agent_lifecycle).toBeUndefined();
    expect(state.agent_ledger_converted).toBe(true);

    const w1 = ledger().readLedgerMap('sess-keep')['sess-keep:w1'];
    expect(w1).toBeDefined();
    expect(w1.events.map((e) => e.at)).toEqual([now - 300, now - 200, now - 150, now - 50]);
    expect(w1.launched_agents).toEqual(['k1']);
    expect(w1.launched_shells).toEqual(['sh1']);
    expect(w1.handback?.message).toBe('report');
    expect(ledger().readLedgerMap('sess-keep')['sess-keep:k1']?.events).toHaveLength(1);
    expect(ledger().readLedgerMap('sess-old')['sess-old:dead'], 'unkept session not copied').toBeUndefined();
    expect(ledger().readLedgerMap('sess-named')['sess-named:held'], 'dispatch-named session copied').toBeDefined();

    // A stop_event_index held before the conversion names the same stop after it.
    expect(noStartAfterStop(state, 'sess-keep', 'w1', 3), 'position 3 is the terminal stop').toBe(true);
    expect(noStartAfterStop(state, 'sess-keep', 'w1', 1), 'position 1 is not the latest stop').toBe(false);

    // A worker started before conversion stops after it with the base judgment.
    const recorded = recordAgentStop('sess-keep', 'k1', { offer: { state: 'not-offered', detail: null } }, now);
    expect(recorded.outcome).toBe('terminal');
    expect(recorded.stop_event_index).toBe(1);
    expect(recorded.handback).toBeNull();
  });

  test('a held-back conversion: a real pre-stamp checkout process blocks, then the next write converts', async () => {
    const mod = ledger();
    const uptimeMs = (): number => Math.round(os.uptime() * 1000);
    const bootId = fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();

    // The fixture script lives under the temp checkout's .claude so the real
    // /proc scan finds it exactly as a framework script: relative argv plus
    // a cwd inside .claude/hooks/scripts (the D1b bun-recheck shape).
    const scriptDir = path.join(project.root, '.claude', 'hooks', 'scripts');
    fs.mkdirSync(scriptDir, { recursive: true });
    fs.writeFileSync(path.join(scriptDir, 'hold.js'), 'setInterval(() => {}, 1000)');
    const held = spawn('bun', ['hold.js'], {
      env: childEnv(), cwd: scriptDir, stdio: ['ignore', 'ignore', 'ignore']
    });
    expect(held.pid).toBeGreaterThan(0);

    // First-touch stamp: written after the fixture process started. Bun's
    // os.uptime() ticks at second granularity, so the stamp is pinned to
    // the held process's own start (it is the era) and the grace override
    // to zero; the mode call waits for the next uptime tick so the grace
    // check has elapsed deterministically.
    const heldStartMs = mod.listLedgerProcesses()?.find((p) => p.pid === held.pid)?.startMs;
    expect(heldStartMs, 'the real lister resolves the fixture process start').toBeGreaterThan(0);
    mutateHookStateStrict((state) => {
      state.agent_ledger_transition = { boot_id: bootId, cutoff_ms: heldStartMs! };
    });
    const restoreLister = mod.setLedgerProcessLister(() => mod.listLedgerProcesses()?.filter((p) => p.pid === held.pid) ?? []);
    const restoreGrace = mod.setLedgerGraceMs(0);
    try {
      seedEntry('sess-h', 'w', { events: [{ kind: 'start', at: 1 }] });
      while (uptimeMs() - heldStartMs! <= 0) await Bun.sleep(20);
      expect(mode(), 'a live pre-stamp checkout script holds the conversion').toBe('legacy');
      expect(readHookState(true).agent_lifecycle?.['sess-h:w'], 'legacy ledger still in use').toBeDefined();
      expect(readHookState(true).agent_ledger_converted).toBeUndefined();

      held.kill('SIGKILL');
      await new Promise<void>((resolve) => held.on('exit', () => resolve()));
      expect(mode(), 'after it ends the next write converts').toBe('files');
      expect(readHookState(true).agent_lifecycle).toBeUndefined();
      expect(readLedgerForTest('sess-h', 'w')?.events).toHaveLength(1);
    } finally {
      try { held.kill('SIGKILL'); } catch {}
      restoreLister();
      restoreGrace();
    }
  });

  test('an unreadable process list keeps the root not converted', () => {
    const mod = ledger();
    // A same-boot stamp long past a zeroed grace: an earlier boot would
    // convert without scanning (D1a), so the unreadable list is exercised
    // on the current boot where every pre-stamp process can still count.
    // The temp checkout has no settings.json, so the computed grace is
    // Infinity; the override makes the elapsed-grace gate pass.
    mutateHookStateStrict((state) => {
      state.agent_ledger_transition = {
        boot_id: fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(),
        cutoff_ms: 0
      };
    });
    let listed = false;
    const restore = mod.setLedgerProcessLister(() => { listed = true; return null; });
    const restoreGrace = mod.setLedgerGraceMs(0);
    try {
      expect(mode()).toBe('legacy');
      expect(listed, 'the process list gate is reached').toBe(true);
      expect(readHookState(true).agent_ledger_converted).toBeUndefined();
    } finally {
      restore();
      restoreGrace();
    }
  });

  test('a conversion interrupted before the flag leaves the key in use; the next write converts identically', () => {
    seedEntry('sess-i', 'w1', { events: [{ kind: 'start', at: 5 }, { kind: 'stop', at: 6, outcome: 'terminal' }] });
    stampOldBoot();
    // Simulate litter from an interrupted copy: a session dir holding a
    // bogus event the copy must not be confused by.
    const litterDir = ledgerAgentDir('sess-i', 'w1');
    fs.mkdirSync(path.join(litterDir, 'events'), { recursive: true });
    fs.writeFileSync(path.join(litterDir, 'events', '00000000.json'), '{"kind":"stop","at":999,"outcome":"suspended"}');

    expect(mode()).toBe('files');
    const entry = readLedgerForTest('sess-i', 'w1');
    expect(entry?.events, 'conversion cleared the litter and copied the real events').toEqual([
      { kind: 'start', at: 5 },
      { kind: 'stop', at: 6, outcome: 'terminal' }
    ]);
  });
});

// ============================================================================
// Criterion 5: cleanup turn on session-folder creation — quiet unnamed
// sessions go, fresh or dispatch-named sessions keep everything, a recorder
// without the turn skips, cleanup runs under the held lock, two concurrent
// cleanups publish once, a fact republished mid-sweep survives.
// ============================================================================
describe('criterion 5: session cleanup', () => {
  const HOUR = 3_600_000;

  function seedConvertedSession(session: string, agent: string, at: number): void {
    convertForTest();
    seedEntry(session, agent, { events: [{ kind: 'start', at }] });
  }

  test('the turn deletes quiet unnamed sessions, keeps fresh and dispatch-named ones', () => {
    const mod = ledger();
    const now = Date.now();
    seedConvertedSession('sess-quiet', 'a', now - HOUR - 1000);
    seedEntry('sess-fresh', 'a', { events: [{ kind: 'start', at: now - 1000 }] });
    seedEntry('sess-named', 'a', { events: [{ kind: 'start', at: now - HOUR - 1000 }] });
    mutateHookStateStrict((state) => {
      state.skill_dispatches = {
        'w/n': { session_id: 'sess-named', skill: 's', handoff_path: '', log_path: '', window_key: 'w/n', opened_at: now - 500 } as never
      };
    });
    makeSessionQuiet('sess-quiet', now - HOUR - 500);
    makeSessionQuiet('sess-named', now - HOUR - 500);

    // The recorder creating a new session folder gets the turn.
    recordAgentStart('sess-new', 'a1', now);

    expect(fs.existsSync(path.join(ledgerSessionsDir(), encLedgerId('sess-quiet'))), 'quiet unnamed session swept').toBe(false);
    expect(readLedgerForTest('sess-fresh', 'a'), 'fresh session kept').toBeDefined();
    expect(readLedgerForTest('sess-named', 'a'), 'dispatch-named session kept').toBeDefined();
    expect(readLedgerForTest('sess-new', 'a1'), "the recorder's own fact saved").toBeDefined();
    expect(factNames(path.join(ledgerDir(), 'claims'))).toEqual(['00000000.json']);
  });

  test('a recorder that does not get the turn skips cleanup and still saves', () => {
    const now = Date.now();
    seedConvertedSession('sess-old', 'a', now - HOUR - 1000);
    makeSessionQuiet('sess-old', now - HOUR - 500);
    recordAgentStart('sess-new', 'a1', now); // first turn: claims + sweeps sess-old
    seedEntry('sess-old2', 'a', { events: [{ kind: 'start', at: now - HOUR - 1000 }] });
    makeSessionQuiet('sess-old2', now - HOUR - 500);

    // Second folder creation inside the grace: the fresh claim blocks the turn.
    recordAgentStart('sess-new2', 'a2', now);
    expect(fs.existsSync(path.join(ledgerSessionsDir(), encLedgerId('sess-old2'))),
      'skipped turn leaves the next quiet session for a later claim').toBe(true);
    expect(readLedgerForTest('sess-new2', 'a2'), 'its own fact saved anyway').toBeDefined();
    expect(factNames(path.join(ledgerDir(), 'claims'))).toEqual(['00000000.json']);
  });

  test('cleanup runs while another process holds the state lock', async () => {
    const now = Date.now();
    seedConvertedSession('sess-quiet', 'a', now - HOUR - 1000);
    makeSessionQuiet('sess-quiet', now - HOUR - 500);
    const locker = spawn('bun', [path.join(FIXTURES, 'lock-holder.ts')], {
      env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'inherit']
    });
    await new Promise<void>((resolve) => locker.stdout.on('data', () => resolve()));
    try {
      recordAgentStart('sess-new', 'a1', now);
      expect(fs.existsSync(path.join(ledgerSessionsDir(), encLedgerId('sess-quiet')))).toBe(false);
    } finally {
      locker.kill('SIGKILL');
    }
  }, 30000);

  test('two cleanups started at once: one claims, one skips; a republished fact survives the sweep', async () => {
    const mod = ledger();
    const now = Date.now();
    seedConvertedSession('sess-quiet', 'a', now - HOUR - 1000);
    seedEntry('sess-race', 'a', { events: [{ kind: 'start', at: now - HOUR - 1000 }] });
    makeSessionQuiet('sess-quiet', now - HOUR - 500);
    makeSessionQuiet('sess-race', now - HOUR - 500);

    const turns = [0, 1].map(() =>
      spawn('bun', [path.join(FIXTURES, 'cleanup-turn.ts'), '--session', 'sess-new'],
        { env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'pipe'] }));
    const outs = await Promise.all(turns.map((p, i) => new Promise<string>((resolve, reject) => {
      let out = ''; let err = '';
      p.stdout.on('data', (d) => { out += d; });
      p.stderr.on('data', (d) => { err += d; });
      p.on('exit', (c) => c === 0 ? resolve(out) : reject(new Error(`turn-${i} exit ${c}: ${err}`)));
    })));
    const claimed = outs.map((o) => o.includes('claimed=true'));
    expect(claimed.filter(Boolean).length, 'exactly one cleaner claimed').toBe(1);
    expect(factNames(path.join(ledgerDir(), 'claims'))).toEqual(['00000000.json']);
    expect(fs.existsSync(path.join(ledgerSessionsDir(), encLedgerId('sess-quiet')))).toBe(false);
    expect(fs.existsSync(path.join(ledgerSessionsDir(), encLedgerId('sess-race')))).toBe(false);

    // A session recording again while it is being cleaned: the fact
    // published after the listing survives.
    seedEntry('sess-readd', 'a', { events: [{ kind: 'start', at: now - HOUR - 1000 }] });
    makeSessionQuiet('sess-readd', now - HOUR - 500);
    expireCleanupClaims(now - HOUR - 500);
    mod.sweepLedgerSessions('sess-new', {
      observeListing: (session: string) => {
        if (session === 'sess-readd') {
          recordAgentStart('sess-readd', 'a', now);
        }
      }
    });
    const readd = readLedgerForTest('sess-readd', 'a');
    expect(readd?.events.map((e) => e.at), 'the fact published after the listing survived')
      .toEqual([now - HOUR - 1000, now]);
  }, 60000);
});

// ============================================================================
// Criterion 7: bun run clean:state leaves no ledger file in any spec root.
// ============================================================================
describe('criterion 7: clean:state removes the ledger', () => {
  test('the verbatim script drops every agent-ledger dir', () => {
    convertForTest();
    recordAgentStart('sess-c7', 'a', 1);
    const wsLedger = path.join(specRoot(), 'workspaces', 'w1', 'orchestrator', 'agent-ledger', 'sessions', 'x', 'a');
    fs.mkdirSync(path.join(wsLedger, 'events'), { recursive: true });
    fs.writeFileSync(path.join(wsLedger, 'events', '00000000.json'), '{"kind":"start","at":1}');
    fs.writeFileSync(path.join(specRoot(), 'workspaces', 'w1', 'orchestrator', '.hook-state.json'), '{}');
    fs.writeFileSync(path.join(specRoot(), 'orchestrator', '.hook-state.json'), '{}');

    const pkg = JSON.parse(fs.readFileSync(path.join(SOURCE_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    fs.writeFileSync(path.join(project.root, 'package.json'), JSON.stringify({
      name: 'clean-state-probe', scripts: { 'clean:state': pkg.scripts['clean:state'] }
    }));
    const r = spawnSync('bun', ['run', 'clean:state'], { cwd: project.root, env: childEnv(), encoding: 'utf8', timeout: 30000 });
    expect(r.status, r.stderr).toBe(0);
    expect(fs.existsSync(ledgerDir()), 'root spec ledger gone').toBe(false);
    expect(fs.existsSync(path.join(specRoot(), 'workspaces', 'w1', 'orchestrator', 'agent-ledger')),
      'workspace spec ledger gone').toBe(false);
    expect(fs.existsSync(path.join(specRoot(), 'orchestrator', '.hook-state.json'))).toBe(false);
    expect(fs.existsSync(path.join(specRoot(), 'workspaces', 'w1', 'orchestrator', '.hook-state.json'))).toBe(false);
  });
});

// ============================================================================
// Criterion 8: a state write giving up on the lock prints the file's size
// and its three largest keys. Red-first on the base: neither is printed.
// ============================================================================
describe('criterion 8: lock-timeout breakdown', () => {
  test('the timeout line names size and the three largest keys', async () => {
    mutateHookStateStrict((state) => {
      state.aa_small = { v: 1 };
      state.bb_big = 'x'.repeat(4000);
      state.cc_mid = 'y'.repeat(2000);
      state.dd_mid2 = 'z'.repeat(1000);
    });
    const size = fs.statSync(statePath()).size;

    const locker = spawn('bun', [path.join(FIXTURES, 'lock-holder.ts')], {
      env: childEnv(), cwd: project.root, stdio: ['ignore', 'pipe', 'inherit']
    });
    await new Promise<void>((resolve) => locker.stdout.on('data', () => resolve()));
    const lines: string[] = [];
    const orig = console.error;
    console.error = (...args: unknown[]) => { lines.push(args.join(' ')); };
    try {
      expect(() => mutateHookStateStrict(() => {})).toThrow();
    } finally {
      console.error = orig;
      locker.kill('SIGKILL');
    }
    const line = lines.find((l) => l.includes('Failed to acquire lock'));
    expect(line, 'a timeout line was printed').toBeDefined();
    expect(line!).toContain(`${size}`);
    expect(line!, 'the three largest keys by serialized bytes').toMatch(/bb_big.*cc_mid.*dd_mid2/);
    expect(line!).not.toContain('aa_small');
  }, 30000);
});
