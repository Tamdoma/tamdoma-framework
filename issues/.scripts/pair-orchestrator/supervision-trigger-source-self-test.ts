#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { assert } from './test-harness';
import {
  acceptsUnidentifiedFileChange,
  createFilesystemTriggerSource,
  createManualTriggerSource,
  createSelfWriteFileChangeFilter,
  matchesWatchedFileChange,
  parseHerdrEventLine
} from './supervision-trigger-source';
import {
  connectableSocketEndpoint,
  subscribeHerdrEvents,
  type HerdrEventSocket,
  type HerdrEventSourceDependencies
} from './herdr-event-source';

function assertThrows(run: () => unknown, fragment: string): void {
  let message = '';
  try {
    run();
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  assert(message.includes(fragment), `expected ${fragment}, got ${message}`);
}

function assertNoRetiredCadenceEvaluation(): void {
  const hotPaths = [
    path.join(import.meta.dir, 'watch-host-runtime.ts'),
    path.join(import.meta.dir, 'watch-pair-loop.ts')
  ];
  for (const hotPath of hotPaths) {
    const source = fs.readFileSync(hotPath, 'utf8');
    assert(
      !/\b(?:POLL_MS|WATCH_POLL_MS)\b/u.test(source),
      `expected ${path.basename(hotPath)} to remain free of retired cadence-driven evaluation`
    );
  }
}

async function assertQueueAndDeadline(): Promise<void> {
  const source = createManualTriggerSource();
  let evaluations = 0;
  const eventDriven = source.next({ atMs: Date.now() + 60_000, kind: 'deadman' }).then((trigger) => {
    evaluations += 1;
    return trigger;
  });
  await Promise.resolve();
  assert(evaluations === 0, 'expected no driver evaluation before an event or semantic deadline');
  source.push({ kind: 'pane-event' });
  assert((await eventDriven).kind === 'pane-event', 'expected a pane event to release the driver wait');
  source.push({ kind: 'pane-status' });
  source.push({ kind: 'file-change' });
  assert((await source.next()).kind === 'file-change', 'expected concurrent triggers to coalesce into one dirty rerun');
  assert(
    (await source.next({ atMs: Date.now(), kind: 'staleness-deadline' })).kind === 'staleness-deadline',
    'expected a semantic deadline without a cadence clock'
  );
  source.close();
}

async function assertAtomicRenameTrigger(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'supervision-trigger-'));
  const source = createFilesystemTriggerSource([root], []);
  const temporary = path.join(root, 'run-status.yaml.tmp');
  fs.writeFileSync(temporary, 'next_step: implementation.execute\n');
  fs.renameSync(temporary, path.join(root, 'run-status.yaml'));
  const trigger = await source.next({ atMs: Date.now() + 2_000, kind: 'deadman' });
  source.close();
  fs.rmSync(root, { recursive: true });
  assert(trigger.kind === 'file-change', `expected atomic rename file trigger, got ${trigger.kind}`);
}

async function assertNestedAtomicRenameTrigger(): Promise<void> {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'supervision-trigger-'));
  const root = path.join(fixtureRoot, 'issues', 'open');
  const markerDirectory = path.join(root, '.pending-questions');
  fs.mkdirSync(markerDirectory, { recursive: true });
  const source = createFilesystemTriggerSource([root], []);
  const temporary = path.join(markerDirectory, 'pane.json.write');
  fs.writeFileSync(temporary, 'next_step: implementation.execute\n');
  fs.renameSync(temporary, path.join(markerDirectory, 'pane.json'));
  const trigger = await source.next({ atMs: Date.now() + 2_000, kind: 'deadman' });
  source.close();
  fs.rmSync(fixtureRoot, { recursive: true });
  assert(trigger.kind === 'file-change', `expected atomic rename file trigger, got ${trigger.kind}`);
}

async function assertUnrelatedFileIgnored(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'supervision-filter-'));
  const statePath = path.join(root, 'state.yaml');
  fs.writeFileSync(statePath, 'phase: I-ready\n');
  const source = createFilesystemTriggerSource([statePath], []);
  fs.writeFileSync(path.join(root, 'unrelated.md'), 'unrelated\n');
  const unrelated = await source.next({ atMs: Date.now() + 100, kind: 'deadman' });
  fs.writeFileSync(statePath, 'phase: C-ready\n');
  const related = await source.next({ atMs: Date.now() + 2_000, kind: 'deadman' });
  source.close();
  fs.rmSync(root, { recursive: true });
  assert(unrelated.kind === 'deadman', `expected unrelated file to remain silent, got ${unrelated.kind}`);
  assert(related.kind === 'file-change', `expected watched lifecycle file trigger, got ${related.kind}`);
}

async function assertWatchdogStateWriteIgnored(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'supervision-self-write-'));
  const lifecyclePath = path.join(root, 'state.yaml');
  fs.writeFileSync(lifecyclePath, 'phase: C-ready\n');
  const source = createFilesystemTriggerSource([lifecyclePath], []);
  fs.writeFileSync(path.join(root, 'liveness.json'), '{"protocol":"issue-master-liveness/v5"}\n');
  const trigger = await source.next({ atMs: Date.now() + 100, kind: 'deadman' });
  source.close();
  fs.rmSync(root, { recursive: true });
  assert(trigger.kind === 'deadman', `expected watchdog liveness persistence to stay silent, got ${trigger.kind}`);
}

function assertUntrackedFileChangeAcceptedWithoutRead(): void {
  const filter = createSelfWriteFileChangeFilter((): never => {
    throw new Error('untracked file changes must not be read');
  });
  assert(filter.accept('D:/fixture/removed-handover.json'), 'expected untracked file changes to pass through');
}

function assertRemovedSelfWriteAndUnidentifiedChangeAccepted(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'supervision-removed-self-write-'));
  const livenessPath = path.join(root, 'liveness.json');
  fs.writeFileSync(livenessPath, 'self-write\n');
  const filter = createSelfWriteFileChangeFilter((filePath): string | null =>
    fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
  );
  filter.record(livenessPath, 'self-write\n');
  assert(
    !acceptsUnidentifiedFileChange(root, new Set(['liveness.json']), (filePath): boolean => filter.accept(filePath)),
    'expected an unidentified exact-file self-write event to stay suppressed'
  );
  fs.rmSync(livenessPath);
  assert(
    acceptsUnidentifiedFileChange(root, new Set(['liveness.json']), (filePath): boolean => filter.accept(filePath)),
    'expected an unidentified removed-file event to become an external change'
  );
  assert(matchesWatchedFileChange(null, null), 'expected an unidentified recursive watch event to trigger');
  assert(
    acceptsUnidentifiedFileChange(root, null, (): never => {
      throw new Error('unidentified recursive changes must not read a path');
    }),
    'expected an unidentified recursive change to trigger without a path read'
  );
  fs.rmSync(root, { recursive: true });
}

class FakeEventSocket implements HerdrEventSocket {
  private readonly listeners = new Map<string, (() => void)[]>();
  destroyed = false;

  destroy(): void {
    this.destroyed = true;
  }

  on(event: 'data', listener: (chunk: string) => void): void {
    this.listeners.set(event, [() => listener('')]);
  }

  once(event: 'connect' | 'close' | 'error', listener: (() => void) | ((error: Error) => void)): void {
    this.listeners.set(event, [() => listener(new Error('fixture'))]);
  }

  setEncoding(encoding: BufferEncoding): void {
    void encoding;
  }
  write(value: string): void {
    void value;
  }

  emit(event: 'connect' | 'close'): void {
    for (const listener of this.listeners.get(event) ?? []) listener();
  }
}

async function assertReconnectRefreshAndClose(): Promise<void> {
  const events: string[] = [];
  const sockets: FakeEventSocket[] = [];
  const timers = new Map<ReturnType<typeof setTimeout>, () => void>();
  const dependencies: HerdrEventSourceDependencies = {
    clearTimer: (timer): void => {
      clearTimeout(timer);
      timers.delete(timer);
    },
    connect: (): HerdrEventSocket => {
      events.push('connect');
      const socket = new FakeEventSocket();
      sockets.push(socket);
      return socket;
    },
    schedule: (run): ReturnType<typeof setTimeout> => {
      const timer = setTimeout(run, 60_000);
      timers.set(timer, run);
      return timer;
    }
  };
  const close = subscribeHerdrEvents(
    {
      socketPath: 'fixture',
      refresh: (): Promise<void> => {
        events.push('refresh');
        return Promise.resolve();
      },
      warn: (): void => undefined,
      connectionState: (): void => undefined,
      push: (): void => {
        events.push('trigger');
      },
      fail: (error): never => {
        throw error;
      }
    },
    dependencies
  );
  sockets[0].emit('connect');
  // The reconciler's resync sweep: consumer start and every disconnect push a full-sweep trigger,
  // so a board that moved while the consumer was down is re-derived from disk instead of waiting
  // for the next incidental event. This is the whole schedule — there is no timer under it.
  assert(events.join(',') === 'connect,trigger', `expected a start sweep on connect: ${events.join(',')}`);
  sockets[0].emit('close');
  assert(events.slice(-1)[0] === 'trigger', `expected a resync sweep on disconnect: ${events.join(',')}`);
  const [timer, reconnect] = [...timers][0];
  clearTimeout(timer);
  timers.delete(timer);
  reconnect();
  await Promise.resolve();
  sockets[1].emit('connect');
  assert(
    events.slice(-3).join(',') === 'refresh,connect,trigger',
    `expected refresh before reconnect trigger: ${events.join(',')}`
  );
  sockets[1].emit('close');
  close();
  assert(timers.size === 0 && sockets[1].destroyed, 'expected unsubscribe to close the socket and reconnect timer');
}

export async function runSupervisionTriggerSourceSelfTests(): Promise<void> {
  assertNoRetiredCadenceEvaluation();
  assert(
    parseHerdrEventLine('{"event":"pane.agent_status_changed","data":{}}', 'fixture') === 'pane-status',
    'expected current Herdr pane event envelope'
  );
  assert(
    parseHerdrEventLine('{"event":"pane.agent_detected","data":{}}', 'fixture') === 'pane-detection' &&
      parseHerdrEventLine('{"event":"pane.updated","data":{}}', 'fixture') === 'pane-output',
    'expected dotted pane detection and output events to match their underscored classifications'
  );
  assert(parseHerdrEventLine('{"id":"supervision","result":{}}', 'fixture') === null, 'expected subscription ack');
  assertThrows(() => parseHerdrEventLine('{"event":"unsupported","data":{}}', 'fixture'), 'unsupported event');
  assertThrows(
    () => parseHerdrEventLine('{"event":"pane.agent_status_changed","data":{},"extra":true}', 'fixture'),
    'exact event envelope keys'
  );
  assertThrows(
    () => parseHerdrEventLine('{"id":"supervision","error":{"message":"refused"}}', 'fixture'),
    'exact id,result keys'
  );
  assert(
    connectableSocketEndpoint('\\\\.\\pipe\\already') === '\\\\.\\pipe\\already',
    'expected pipe-form endpoint to pass through unchanged'
  );
  assert(
    connectableSocketEndpoint('C:\\sessions\\infra\\herdr.sock') ===
      (process.platform === 'win32'
        ? '\\\\.\\pipe\\C:\\sessions\\infra\\herdr.sock'
        : 'C:\\sessions\\infra\\herdr.sock'),
    'expected Windows socket file paths to resolve to their named pipe'
  );
  await assertQueueAndDeadline();
  await assertAtomicRenameTrigger();
  await assertNestedAtomicRenameTrigger();
  await assertUnrelatedFileIgnored();
  await assertWatchdogStateWriteIgnored();
  assertUntrackedFileChangeAcceptedWithoutRead();
  assertRemovedSelfWriteAndUnidentifiedChangeAccepted();
  await assertReconnectRefreshAndClose();
}
