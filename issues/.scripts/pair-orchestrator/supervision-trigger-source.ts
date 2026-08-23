#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { subscribeHerdrEvents, type HerdrEventConnectionState, type HerdrEventWarning } from './herdr-event-source';

export type SupervisionTrigger =
  | { kind: 'deadman' }
  | { kind: 'file-change' }
  | { kind: 'handover' }
  | { kind: 'pane-detection' }
  | { kind: 'pane-event' }
  | { kind: 'pane-lifecycle' }
  | { kind: 'pane-output' }
  | { kind: 'pane-status' }
  | { kind: 'source-change' }
  | { kind: 'staleness-deadline' }
  | { kind: 'stop' };

export interface TriggerDeadline {
  atMs: number;
  kind: 'deadman' | 'staleness-deadline';
}

export interface SupervisionTriggerSource {
  close(): void;
  next(deadline?: TriggerDeadline, signal?: AbortSignal): Promise<SupervisionTrigger>;
  push(trigger: SupervisionTrigger): void;
}

export type SupervisionTriggerRace = { kind: 'settled' } | { kind: 'triggered'; trigger: SupervisionTrigger };

export function triggeredWakeResult(trigger: SupervisionTrigger): 'wake' | 'stale-settle' {
  return trigger.kind === 'staleness-deadline' ? 'stale-settle' : 'wake';
}

export async function raceSupervisionTrigger(
  active: readonly Promise<unknown>[],
  source: SupervisionTriggerSource,
  deadline?: TriggerDeadline
): Promise<SupervisionTriggerRace> {
  const controller = new AbortController();
  const result = await Promise.race([
    Promise.race(active).then(() => ({ kind: 'settled' as const })),
    source.next(deadline, controller.signal).then((trigger) => ({ kind: 'triggered' as const, trigger }))
  ]);
  if (result.kind === 'settled') controller.abort();
  return result;
}

interface TriggerQueue {
  close(error?: Error): void;
  next(deadline?: TriggerDeadline, signal?: AbortSignal): Promise<SupervisionTrigger>;
  push(trigger: SupervisionTrigger): void;
}

interface TriggerWaiter {
  resolve(trigger: SupervisionTrigger): void;
  reject(error: Error): void;
}

const TRIGGER_PRIORITY: Readonly<Record<SupervisionTrigger['kind'], number>> = {
  deadman: 1,
  'file-change': 3,
  handover: 5,
  'pane-detection': 2,
  'pane-event': 2,
  'pane-lifecycle': 2,
  'pane-output': 2,
  'pane-status': 2,
  'source-change': 4,
  'staleness-deadline': 1,
  stop: 6
};

function createTriggerQueue(): TriggerQueue {
  const queued: SupervisionTrigger[] = [];
  const waiters: TriggerWaiter[] = [];
  let closed: Error | null = null;
  const push = (trigger: SupervisionTrigger): void => {
    const waiter = waiters.shift();
    if (waiter === undefined) {
      const pending = queued[0];
      queued[0] =
        pending === undefined || TRIGGER_PRIORITY[trigger.kind] > TRIGGER_PRIORITY[pending.kind] ? trigger : pending;
    } else waiter.resolve(trigger);
  };
  return {
    push,
    close(error = new Error('Supervision trigger source closed')): void {
      closed = error;
      for (const waiter of waiters.splice(0)) waiter.reject(error);
    },
    next(deadline?: TriggerDeadline, signal?: AbortSignal): Promise<SupervisionTrigger> {
      const available = queued.shift();
      if (available !== undefined) return Promise.resolve(available);
      if (closed !== null) return Promise.reject(closed);
      return waitForTrigger(waiters, deadline, signal);
    }
  };
}

function waitForTrigger(
  waiters: TriggerWaiter[],
  deadline?: TriggerDeadline,
  signal?: AbortSignal
): Promise<SupervisionTrigger> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (settle: () => void): void => {
      const index = waiters.indexOf(waiter);
      if (index >= 0) waiters.splice(index, 1);
      if (timer !== undefined) clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      settle();
    };
    const waiter: TriggerWaiter = {
      resolve: (trigger): void => finish(() => resolve(trigger)),
      reject: (error): void => finish(() => reject(error))
    };
    const onAbort = (): void => waiter.resolve({ kind: 'stop' });
    signal?.addEventListener('abort', onAbort, { once: true });
    if (deadline !== undefined)
      timer = setTimeout(() => waiter.resolve({ kind: deadline.kind }), Math.max(0, deadline.atMs - Date.now()));
    waiters.push(waiter);
  });
}

function watchedDirectories(paths: readonly string[]): ReadonlyMap<string, Set<string> | null> {
  const directories = new Map<string, Set<string> | null>();
  for (const watchedPath of paths) {
    if (fs.existsSync(watchedPath) && fs.statSync(watchedPath).isDirectory()) {
      directories.set(watchedPath, null);
    } else {
      const directory = path.dirname(watchedPath);
      const names = directories.get(directory);
      if (names !== null) directories.set(directory, new Set([...(names ?? []), path.basename(watchedPath)]));
    }
  }
  return directories;
}

function subscribeFiles(paths: readonly string[], trigger: SupervisionTrigger, queue: TriggerQueue): () => void {
  return subscribeFilteredFiles(paths, trigger, queue, () => true);
}

function subscribeFilteredFiles(
  paths: readonly string[],
  trigger: SupervisionTrigger,
  queue: TriggerQueue,
  accept: (filePath: string) => boolean
): () => void {
  const watchers = [...watchedDirectories(paths)].map(([directory, names]) =>
    fs.watch(directory, { recursive: names === null }, (_event, fileName) => {
      if (fileName === null) {
        if (acceptsUnidentifiedFileChange(directory, names, accept)) queue.push(trigger);
        return;
      }
      if (matchesWatchedFileChange(names, fileName) && accept(path.join(directory, fileName))) queue.push(trigger);
    })
  );
  return (): void => {
    for (const watcher of watchers) watcher.close();
  };
}

export function matchesWatchedFileChange(names: ReadonlySet<string> | null, fileName: string | null): boolean {
  return fileName === null || names === null || names.has(path.basename(fileName));
}

export function acceptsUnidentifiedFileChange(
  directory: string,
  names: ReadonlySet<string> | null,
  accept: (filePath: string) => boolean
): boolean {
  return names === null || [...names].some((name) => accept(path.join(directory, name)));
}

function queueSource(queue: TriggerQueue, closeInputs: () => void): SupervisionTriggerSource {
  return {
    next: (deadline, signal): Promise<SupervisionTrigger> => queue.next(deadline, signal),
    push: (trigger): void => queue.push(trigger),
    close(): void {
      closeInputs();
      queue.close();
    }
  };
}

export function createSupervisionTriggerSource(request: {
  socketPath: string;
  filePaths: readonly string[];
  sourcePaths: readonly string[];
  acceptFileChange(filePath: string): boolean;
  refresh(): Promise<void>;
  warn(record: HerdrEventWarning): void;
  connectionState(state: HerdrEventConnectionState): void;
}): SupervisionTriggerSource {
  const queue = createTriggerQueue();
  const closeFiles = subscribeFilteredFiles(request.filePaths, { kind: 'file-change' }, queue, (filePath): boolean =>
    request.acceptFileChange(filePath)
  );
  const closeSources = subscribeFiles(request.sourcePaths, { kind: 'source-change' }, queue);
  const closeHerdr = subscribeHerdrEvents({
    ...request,
    push: (kind): void => queue.push({ kind }),
    fail: (error): void => queue.close(error)
  });
  return queueSource(queue, () => {
    closeFiles();
    closeSources();
    closeHerdr();
  });
}

export interface SelfWriteFileChangeFilter {
  accept(filePath: string): boolean;
  record(filePath: string, content: string): void;
}

export function createSelfWriteFileChangeFilter(
  readText: (filePath: string) => string | null
): SelfWriteFileChangeFilter {
  const selfWrites = new Map<string, string>();
  return {
    accept(filePath: string): boolean {
      const normalized = path.resolve(filePath);
      const selfWrite = selfWrites.get(normalized);
      return selfWrite === undefined || readText(normalized) !== selfWrite;
    },
    record(filePath: string, content: string): void {
      selfWrites.set(path.resolve(filePath), content);
    }
  };
}

export function createFilteredFilesystemTriggerSource(
  filePaths: readonly string[],
  sourcePaths: readonly string[],
  acceptFileChange: (filePath: string) => boolean
): SupervisionTriggerSource {
  const queue = createTriggerQueue();
  const closeFiles = subscribeFilteredFiles(filePaths, { kind: 'file-change' }, queue, acceptFileChange);
  const closeSources = subscribeFiles(sourcePaths, { kind: 'source-change' }, queue);
  return queueSource(queue, () => {
    closeFiles();
    closeSources();
  });
}

export function createFilesystemTriggerSource(
  filePaths: readonly string[],
  sourcePaths: readonly string[]
): SupervisionTriggerSource {
  const queue = createTriggerQueue();
  const closeFiles = subscribeFiles(filePaths, { kind: 'file-change' }, queue);
  const closeSources = subscribeFiles(sourcePaths, { kind: 'source-change' }, queue);
  return queueSource(queue, () => {
    closeFiles();
    closeSources();
  });
}

export function createManualTriggerSource(initial: readonly SupervisionTrigger[] = []): SupervisionTriggerSource {
  const queue = createTriggerQueue();
  for (const trigger of initial) queue.push(trigger);
  return queueSource(queue, () => undefined);
}

export type { HerdrEventConnectionState, HerdrEventWarning } from './herdr-event-source';
export { parseHerdrEventLine } from './herdr-event-codec';
