import {
  execFileSync as nodeExecFileSync,
  spawn as nodeSpawn,
  spawnSync as nodeSpawnSync,
  type ChildProcess,
  type ExecFileSyncOptions,
  type ExecFileSyncOptionsWithBufferEncoding,
  type ExecFileSyncOptionsWithStringEncoding,
  type SpawnOptions,
  type SpawnSyncOptions,
  type SpawnSyncOptionsWithBufferEncoding,
  type SpawnSyncOptionsWithStringEncoding,
  type SpawnSyncReturns
} from 'node:child_process';

export type { SpawnSyncReturns };

type ChildProcessOptions = ExecFileSyncOptions | SpawnSyncOptions | SpawnOptions;

function isArgumentList(value: readonly string[] | ChildProcessOptions | undefined): value is readonly string[] {
  return Array.isArray(value);
}

function withWindowsHide<T extends ChildProcessOptions>(options: T | undefined): T | undefined {
  return process.platform === 'win32' && options?.windowsHide === undefined
    ? ({ ...options, windowsHide: true } as T)
    : options;
}

export function runExecFileSync(file: string): Buffer;
export function runExecFileSync(file: string, options: ExecFileSyncOptionsWithStringEncoding): string;
export function runExecFileSync(file: string, options: ExecFileSyncOptionsWithBufferEncoding): Buffer;
export function runExecFileSync(file: string, options?: ExecFileSyncOptions): string | Buffer;
export function runExecFileSync(file: string, args: readonly string[]): Buffer;
export function runExecFileSync(
  file: string,
  args: readonly string[],
  options: ExecFileSyncOptionsWithStringEncoding
): string;
export function runExecFileSync(
  file: string,
  args: readonly string[],
  options: ExecFileSyncOptionsWithBufferEncoding
): Buffer;
export function runExecFileSync(file: string, args: readonly string[], options?: ExecFileSyncOptions): string | Buffer;
export function runExecFileSync(
  file: string,
  argsOrOptions?: readonly string[] | ExecFileSyncOptions,
  options?: ExecFileSyncOptions
): string | Buffer {
  if (isArgumentList(argsOrOptions)) {
    return nodeExecFileSync(file, argsOrOptions, withWindowsHide(options));
  }
  return nodeExecFileSync(file, withWindowsHide(argsOrOptions ?? options));
}

export function runSpawnSync(command: string): SpawnSyncReturns<Buffer>;
export function runSpawnSync(command: string, options: SpawnSyncOptionsWithStringEncoding): SpawnSyncReturns<string>;
export function runSpawnSync(command: string, options: SpawnSyncOptionsWithBufferEncoding): SpawnSyncReturns<Buffer>;
export function runSpawnSync(command: string, options?: SpawnSyncOptions): SpawnSyncReturns<string | Buffer>;
export function runSpawnSync(command: string, args: readonly string[]): SpawnSyncReturns<Buffer>;
export function runSpawnSync(
  command: string,
  args: readonly string[],
  options: SpawnSyncOptionsWithStringEncoding
): SpawnSyncReturns<string>;
export function runSpawnSync(
  command: string,
  args: readonly string[],
  options: SpawnSyncOptionsWithBufferEncoding
): SpawnSyncReturns<Buffer>;
export function runSpawnSync(
  command: string,
  args: readonly string[],
  options?: SpawnSyncOptions
): SpawnSyncReturns<string | Buffer>;
export function runSpawnSync(
  command: string,
  argsOrOptions?: readonly string[] | SpawnSyncOptions,
  options?: SpawnSyncOptions
): SpawnSyncReturns<string | Buffer> {
  if (isArgumentList(argsOrOptions)) {
    return nodeSpawnSync(command, argsOrOptions, withWindowsHide(options));
  }
  return nodeSpawnSync(command, withWindowsHide(argsOrOptions ?? options));
}

export const runSpawn = ((
  command: string,
  argsOrOptions?: readonly string[] | SpawnOptions,
  options?: SpawnOptions
): ChildProcess => {
  if (isArgumentList(argsOrOptions)) {
    const hiddenOptions = withWindowsHide(options);
    return hiddenOptions === undefined
      ? nodeSpawn(command, argsOrOptions)
      : nodeSpawn(command, argsOrOptions, hiddenOptions);
  }
  const hiddenOptions = withWindowsHide(argsOrOptions ?? options);
  return hiddenOptions === undefined ? nodeSpawn(command) : nodeSpawn(command, hiddenOptions);
}) as typeof nodeSpawn;
