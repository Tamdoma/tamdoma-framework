import { afterAll, afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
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
  core.mutateHookStateStrict((state) => {
    state.agent_ledger_transition = { boot_id: 'old-boot', cutoff_ms: 0 };
    state.agent_lifecycle = { 'conversion-race:anchor': {
      session_id: 'conversion-race', agent_id: 'anchor', launched_agents: [],
      launched_shells: [], events: [], updated_at: Date.now()
    } };
  });
  const restoreLister: () => void = ledger.setLedgerProcessLister(() => null);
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
    const state: core.HookStateData = core.readHookState(true);
    expect(state.agent_ledger_converted).toBe(true);
    expect(tracking.readLedgerEntry(state, 'conversion-race', 'first')?.events).toEqual([{ kind: 'start', at: 1 }]);
    expect(tracking.readLedgerEntry(state, 'conversion-race', 'converter')?.events).toEqual([{ kind: 'start', at: 2 }]);
    expect(state.agent_lifecycle).toBeUndefined();
  } finally { restoreLister(); }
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
  const stop: tracking.RecordedStop = tracking.recordAgentStop('resumed', 'a', { offer: { state: 'not-offered', detail: null } }, 3);
  expect(stop.stop_event_index).toBe(2);
  expect(stop.outcome).toBe('terminal');
  expect(ledger.ledgerFilePositions(path.join(ledger.ledgerAgentDir('resumed', 'a'), 'events'))).toEqual([1, 2]);
  expect(tracking.noStartAfterStop({}, 'resumed', 'a', 2)).toBe(true);
  tracking.recordAgentStart('resumed', 'a', 4);
  expect(tracking.noStartAfterStop({}, 'resumed', 'a', 2)).toBe(false);
});
