import { afterAll, afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import type { HookStateData } from '../infrastructure/hook-state-core';
import type { RecordedStop } from '../infrastructure/hook-state-tracking';
import type { LedgerProcess } from '../infrastructure/agent-ledger';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const original = {
  unlinkSync: fs.unlinkSync,
  writeFileSync: fs.writeFileSync,
  readFileSync: fs.readFileSync,
  readdirSync: fs.readdirSync,
  mkdirSync: fs.mkdirSync,
  statSync: fs.statSync
};
const operations: typeof original = { ...original };
for (const name of ['unlinkSync', 'writeFileSync', 'readFileSync', 'readdirSync', 'mkdirSync', 'statSync'] as const) {
  spyOn(fs, name).mockImplementation(new Proxy(original[name], {
    apply(_target, receiver, args) {
      return Reflect.apply(operations[name], receiver, args);
    }
  }));
}

const core: typeof import('../infrastructure/hook-state-core') = require('../infrastructure/hook-state-core');
const tracking: typeof import('../infrastructure/hook-state-tracking') = require('../infrastructure/hook-state-tracking');
const ledger: typeof import('../infrastructure/agent-ledger') = require('../infrastructure/agent-ledger');
const harness: typeof import('./harness/ledger-harness') = require('./harness/ledger-harness');
let project: TempProjectRoot;
let previousCwd: string;

beforeAll(() => {
  project = createTempProjectRoot('ledger-repair-');
  previousCwd = process.cwd();
  process.chdir(project.root);
});
beforeEach(() => { core.resetState(); });
afterEach(() => { Object.assign(operations, original); });
afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
});

test('B-F1: a recorder cannot append to the legacy key after conversion', () => {
  // A same-boot stamp with the grace pinned elapsed: a foreign boot would
  // convert before the lister is consulted (D1a) and never exercise the
  // legacy append this regression guards. The null lister holds the first
  // write in legacy until the release callback swaps to an empty list.
  core.mutateHookStateStrict((state) => {
    state.agent_ledger_transition = {
      boot_id: original.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(),
      cutoff_ms: 0
    };
    state.agent_lifecycle = { 'conversion-race:anchor': {
      session_id: 'conversion-race', agent_id: 'anchor', launched_agents: [],
      launched_shells: [], events: [], updated_at: Date.now()
    } };
  });
  const restoreLister: () => void = ledger.setLedgerProcessLister(() => null);
  const restoreGrace: () => void = ledger.setLedgerGraceMs(0);
  let converted: boolean = false;
  operations.unlinkSync = (file: fs.PathLike): void => {
    original.unlinkSync(file);
    if (!converted && String(file) === harness.stateLockPathForTest()) {
      converted = true;
      restoreLister();
      const restoreEmpty: () => void = ledger.setLedgerProcessLister(() => []);
      try { tracking.recordAgentStart('conversion-race', 'converter', 2); }
      finally { restoreEmpty(); }
    }
  };
  try {
    tracking.recordAgentStart('conversion-race', 'first', 1);
    const state: HookStateData = core.readHookState(true);
    expect(state.agent_ledger_converted).toBe(true);
    expect(tracking.readLedgerEntry(state, 'conversion-race', 'first')?.events).toEqual([{ kind: 'start', at: 1 }]);
    expect(tracking.readLedgerEntry(state, 'conversion-race', 'converter')?.events).toEqual([{ kind: 'start', at: 2 }]);
    expect(state.agent_lifecycle).toBeUndefined();
  } finally { restoreLister(); restoreGrace(); }
});

test('B-F2: a missing hint uses the persisted flag for readers and every recorder', () => {
  harness.convertForTest();
  tracking.recordAgentStart('hint-recovery', 'a', 1);
  original.unlinkSync(ledger.ledgerHintPath());
  expect(tracking.readLedgerEntry({}, 'hint-recovery', 'a')?.events).toEqual([{ kind: 'start', at: 1 }]);
  const recorders: Array<() => void> = [
    () => tracking.recordAgentLaunch('hint-recovery', 'a', 'child', 2),
    () => tracking.recordShellLaunch('hint-recovery', 'a', 'shell', 3),
    () => tracking.recordHandback('hint-recovery', 'a', 'handback', 'report', 4),
    () => tracking.recordAgentStart('hint-recovery', 'a', 5),
    () => { expect(tracking.recordAgentStop('hint-recovery', 'a', { offer: { state: 'not-offered', detail: null } }, 6).outcome).toBe('suspended'); }
  ];
  let locks: number = 0;
  operations.writeFileSync = new Proxy(original.writeFileSync, {
    apply(target, receiver, args) {
      if (String(args[0]) === harness.stateLockPathForTest()) locks += 1;
      return Reflect.apply(target, receiver, args);
    }
  });
  for (const record of recorders) {
    original.unlinkSync(ledger.ledgerHintPath());
    record();
    expect(ledger.ledgerHintExists()).toBe(true);
  }
  expect(locks).toBe(0);
  original.unlinkSync(ledger.ledgerHintPath());
  expect(tracking.ledgerView({}, 'hint-recovery')['hint-recovery:a'].events).toHaveLength(3);
});

test('B-F3: a session resumed during cleanup keeps its original event positions', () => {
  harness.convertForTest();
  tracking.recordAgentStart('resumed', 'a', 1);
  harness.ageSessionFiles('resumed', Date.now() - 3_601_000);
  const first: string = path.join(ledger.ledgerAgentDir('resumed', 'a'), 'events', '00000000.json');
  let resumed: boolean = false;
  operations.unlinkSync = (file: fs.PathLike): void => {
    if (!resumed && String(file) === first) {
      resumed = true;
      tracking.recordAgentStart('resumed', 'a', 2);
    }
    original.unlinkSync(file);
  };
  ledger.sweepLedgerSessions('cleaner');
  expect(ledger.readLedgerFilesEntry('resumed', 'a')?.events.map((event) => event.at)).toEqual([2]);
  const stop: RecordedStop = tracking.recordAgentStop('resumed', 'a', { offer: { state: 'not-offered', detail: null } }, 3);
  expect(stop.stop_event_index).toBe(2);
  expect(stop.outcome).toBe('terminal');
  expect(ledger.ledgerFilePositions(path.join(ledger.ledgerAgentDir('resumed', 'a'), 'events'))).toEqual([1, 2]);
  expect(tracking.noStartAfterStop({}, 'resumed', 'a', 2)).toBe(true);
  tracking.recordAgentStart('resumed', 'a', 4);
  expect(tracking.noStartAfterStop({}, 'resumed', 'a', 2)).toBe(false);
});

test('B-F4: recording retries when cleanup removes a publication folder', () => {
  harness.convertForTest();
  for (const session of ['temp-race', 'mkdir-race']) {
    harness.seedLedgerEntry({ session_id: session, agent_id: 'a', launched_agents: [], launched_shells: [], events: [], updated_at: 1 });
    harness.ageSessionFiles(session, Date.now() - 3_601_000);
  }
  const events: string = path.join(ledger.ledgerAgentDir('temp-race', 'a'), 'events');
  let removed: boolean = false;
  operations.writeFileSync = new Proxy(original.writeFileSync, {
    apply(target, receiver, args) {
      if (!removed && path.dirname(String(args[0])) === events && path.basename(String(args[0])).startsWith('.pub-')) {
        removed = true;
        fs.rmdirSync(events);
      }
      return Reflect.apply(target, receiver, args);
    }
  });
  tracking.recordAgentStart('temp-race', 'a', 1);
  expect(ledger.readLedgerFilesEntry('temp-race', 'a')?.events).toEqual([{ kind: 'start', at: 1 }]);
  const folder: string = path.join(ledger.ledgerAgentDir('mkdir-race', 'a'), 'events');
  let removedParent: boolean = false;
  operations.mkdirSync = new Proxy(original.mkdirSync, {
    apply(target, receiver, args) {
      if (!removedParent && String(args[0]) === folder && args[1] === undefined) {
        removedParent = true;
        fs.rmSync(path.dirname(folder), { recursive: true });
      }
      return Reflect.apply(target, receiver, args);
    }
  });
  tracking.recordAgentStart('mkdir-race', 'a', 2);
  expect(ledger.readLedgerFilesEntry('mkdir-race', 'a')?.events).toEqual([{ kind: 'start', at: 2 }]);
});

test('B-F5: an unreadable or malformed stat keeps a live process in the conversion gate', () => {
  const stat: string = `/proc/${process.pid}/stat`;
  const restoreLister: () => void = ledger.setLedgerProcessLister(() => (ledger.listLedgerProcesses() ?? []).filter((entry) => entry.pid === process.pid));
  try {
    for (const condition of ['unreadable', 'malformed'] as const) {
      operations.readFileSync = new Proxy(original.readFileSync, {
        apply(target, receiver, args) {
          if (String(args[0]) === stat) {
            if (condition === 'unreadable') throw Object.assign(new Error('stat permission denied'), { code: 'EACCES' });
            return 'invalid stat';
          }
          return Reflect.apply(target, receiver, args);
        }
      });
      const entry: LedgerProcess | undefined = (ledger.listLedgerProcesses() ?? []).find((candidate) => candidate.pid === process.pid);
      expect(entry).toBeDefined();
      expect(entry?.startMs).toBeNull();
      expect(ledger.countingProcessExists(path.join(project.root, '.claude'), -1, { boot_id: original.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(), cutoff_ms: Number.POSITIVE_INFINITY })).toBe('blocked');
    }
  } finally { restoreLister(); }
});

test('A-F1: reads and cleanup claims tolerate entries removed after listing', () => {
  harness.convertForTest();
  tracking.recordAgentStart('read-race', 'a', 1);
  const agent: string = ledger.ledgerAgentDir('read-race', 'a');
  const event: string = path.join(agent, 'events', '00000000.json');
  let removedEvent: boolean = false;
  operations.readFileSync = new Proxy(original.readFileSync, {
    apply(target, receiver, args) {
      if (!removedEvent && String(args[0]) === event) {
        removedEvent = true;
        original.unlinkSync(event);
      }
      return Reflect.apply(target, receiver, args);
    }
  });
  expect(ledger.readLedgerFilesEntry('read-race', 'a')?.events).toEqual([]);
  tracking.recordHandback('read-race', 'a', 'hb', 'report', 2);
  const handback: string = path.join(agent, 'handback.json');
  operations.readFileSync = new Proxy(original.readFileSync, {
    apply(target, receiver, args) {
      if (String(args[0]) === handback) fs.rmSync(handback, { force: true });
      return Reflect.apply(target, receiver, args);
    }
  });
  expect(ledger.readLedgerFilesEntry('read-race', 'a')?.handback).toBeUndefined();
  operations.readFileSync = original.readFileSync;
  for (const directory of [path.join(agent, 'events'), ledger.ledgerSessionDir('read-race')]) {
    let removed: boolean = false;
    operations.readdirSync = new Proxy(original.readdirSync, {
      apply(target, receiver, args) {
        if (!removed && String(args[0]) === directory) {
          removed = true;
          fs.rmSync(directory, { recursive: true });
        }
        return Reflect.apply(target, receiver, args);
      }
    });
    expect(ledger.readLedgerMap('read-race')).toEqual(directory.endsWith('events') ? {
      'read-race:a': expect.objectContaining({ events: [] })
    } : {});
  }
  operations.readdirSync = original.readdirSync;
  ledger.publishLedgerFile(path.join(ledger.ledgerDir(), 'claims'), '00000000.json', '{}');
  harness.expireCleanupClaims(0);
  const claim: string = path.join(ledger.ledgerDir(), 'claims', '00000000.json');
  const restoreGrace: () => void = ledger.setLedgerGraceMs(10_000);
  let advanced: boolean = false;
  operations.statSync = new Proxy(original.statSync, {
    apply(target, receiver, args) {
      if (!advanced && String(args[0]) === claim) {
        advanced = true;
        expect(ledger.maybeCleanupTurn('competitor')).toBe(true);
      }
      return Reflect.apply(target, receiver, args);
    }
  });
  try {
    expect(ledger.maybeCleanupTurn('loser')).toBe(false);
    expect(ledger.ledgerFilePositions(path.dirname(claim))).toEqual([1]);
  } finally { restoreGrace(); }
});
