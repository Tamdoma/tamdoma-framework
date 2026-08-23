#!/usr/bin/env bun

import * as net from 'net';
import {
  HERDR_GLOBAL_SUBSCRIPTION_KINDS,
  HerdrEventBoundaryError,
  parseHerdrEventLine,
  type HerdrEventTriggerKind
} from './herdr-event-codec';

export interface HerdrEventWarning {
  kind: 'herdr-event-reconnect';
  attempt: number;
  socketPath: string;
  reason: string;
}

export type HerdrEventConnectionState = 'connected' | 'failed' | 'reconnecting';

export interface HerdrEventSourceRequest {
  socketPath: string;
  refresh(): Promise<void>;
  warn(record: HerdrEventWarning): void;
  connectionState(state: HerdrEventConnectionState): void;
  push(kind: HerdrEventTriggerKind | 'pane-event'): void;
  fail(error: Error): void;
}

export interface HerdrEventSocket {
  destroy(): void;
  on(event: 'data', listener: (chunk: string) => void): void;
  once(event: 'connect' | 'close', listener: () => void): void;
  once(event: 'error', listener: (error: Error) => void): void;
  setEncoding(encoding: BufferEncoding): void;
  write(value: string): void;
}

export interface HerdrEventSourceDependencies {
  clearTimer(timer: ReturnType<typeof setTimeout>): void;
  connect(socketPath: string): HerdrEventSocket;
  schedule(run: () => void, milliseconds: number): ReturnType<typeof setTimeout>;
}

// On Windows, Herdr registers the session endpoint as a named pipe whose name is the socket file's
// own path; the file on disk is a placeholder, so connecting to the path itself raises ENOENT.
export function connectableSocketEndpoint(socketPath: string): string {
  return process.platform === 'win32' && !socketPath.startsWith('\\\\') ? `\\\\.\\pipe\\${socketPath}` : socketPath;
}

const NODE_DEPENDENCIES: HerdrEventSourceDependencies = {
  clearTimer: (timer): void => clearTimeout(timer),
  connect: (socketPath): HerdrEventSocket => net.createConnection(connectableSocketEndpoint(socketPath)),
  schedule: (run, milliseconds): ReturnType<typeof setTimeout> => setTimeout(run, milliseconds)
};

class HerdrEventConnector {
  private socket: HerdrEventSocket | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private stopped = false;
  private attempt = 0;
  private buffer = '';

  constructor(
    private readonly request: HerdrEventSourceRequest,
    private readonly dependencies: HerdrEventSourceDependencies
  ) {}

  start(): void {
    this.connect();
  }

  close(): void {
    this.stopped = true;
    if (this.retryTimer !== null) this.dependencies.clearTimer(this.retryTimer);
    this.socket?.destroy();
  }

  private connect(): void {
    if (this.stopped) return;
    this.retryTimer = null;
    this.socket = this.dependencies.connect(this.request.socketPath);
    this.socket.setEncoding('utf8');
    this.socket.once('connect', () => this.connected());
    this.socket.on('data', (chunk: string) => this.receive(chunk));
    this.socket.once('close', () => this.disconnected());
    this.socket.once('error', (error: Error) => this.warn(error));
  }

  private connected(): void {
    this.attempt = 0;
    this.request.connectionState('connected');
    this.request.push('pane-event');
    this.socket?.write(
      `${JSON.stringify({
        id: 'supervision',
        method: 'events.subscribe',
        params: { subscriptions: HERDR_GLOBAL_SUBSCRIPTION_KINDS.map((type) => ({ type })) }
      })}\n`
    );
  }

  private receive(chunk: string): void {
    this.buffer += chunk;
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() ?? '';
    for (const line of lines.filter((entry) => entry.length > 0)) this.receiveLine(line);
  }

  private receiveLine(line: string): void {
    try {
      const trigger = parseHerdrEventLine(line, this.request.socketPath);
      if (trigger !== null) this.request.push(trigger);
    } catch (error) {
      if (!(error instanceof HerdrEventBoundaryError)) throw error;
      this.stopped = true;
      this.request.fail(error);
      this.socket?.destroy();
    }
  }

  private disconnected(): void {
    if (this.stopped) return;
    this.attempt += 1;
    this.request.connectionState('reconnecting');
    this.request.push('pane-event');
    this.request.warn({
      kind: 'herdr-event-reconnect',
      attempt: this.attempt,
      socketPath: this.request.socketPath,
      reason: 'connection-closed'
    });
    this.scheduleReconnect();
  }

  private refreshThenConnect(): void {
    if (this.stopped) return;
    void this.request
      .refresh()
      .then(() => this.connect())
      .catch((error: Error) => this.refreshFailed(error));
  }

  private refreshFailed(error: Error): void {
    this.attempt += 1;
    this.warn(error);
    this.request.connectionState('reconnecting');
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    this.retryTimer = this.dependencies.schedule(
      () => this.refreshThenConnect(),
      Math.min(30_000, 1_000 * this.attempt)
    );
    this.retryTimer.unref?.();
  }

  private warn(error: Error): void {
    const failureReason = error.message;
    this.request.warn({
      kind: 'herdr-event-reconnect',
      attempt: this.attempt,
      socketPath: this.request.socketPath,
      reason: failureReason
    });
  }
}

export function subscribeHerdrEvents(
  request: HerdrEventSourceRequest,
  dependencies: HerdrEventSourceDependencies = NODE_DEPENDENCIES
): () => void {
  const connector = new HerdrEventConnector(request, dependencies);
  connector.start();
  return (): void => connector.close();
}
