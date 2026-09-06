import * as fs from 'node:fs';

// Windows transiently fails rename with EPERM/EACCES while antivirus or an indexer holds the
// target handle; a bounded backoff outlasts the hold without masking a persistent permission
// failure, which still raises after the final attempt.
const RENAME_ATTEMPTS = 5;
const RENAME_BACKOFF_MS = 40;

export interface RenameEffects {
  rename: (from: string, to: string) => void;
  sleep: (ms: number) => void;
}

export interface AsyncRenameEffects {
  rename: (from: string, to: string) => Promise<void>;
  sleep: (ms: number) => Promise<void>;
}

// The staging path a store writes before publishing it with `renameAtomicSync`. It carries the
// writing process's id because a name shared by every writer is not staging at all: two processes
// staging different content write the same file, so one overwrites the other's bytes and then
// renames them into place believing it published its own. Readers address stores by their exact
// name, so a leftover from a crash between the write and the rename is inert.
export function pendingSiblingPath(filePath: string): string {
  return `${filePath}.${process.pid}.pending`;
}

function isTransientRenameError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException).code;
  return code === 'EPERM' || code === 'EACCES';
}

function renameExhausted(from: string, to: string, attempts: number, lastError: unknown): Error {
  return new Error(`atomic rename failed after ${attempts} attempts: ${from} -> ${to}`, { cause: lastError });
}

export function renameAtomicSync(from: string, to: string, effects?: Partial<RenameEffects>): void {
  const applied: RenameEffects = { rename: fs.renameSync, sleep: Bun.sleepSync, ...effects };
  for (let attempt = 1; ; attempt += 1) {
    try {
      applied.rename(from, to);
      return;
    } catch (error) {
      if (!isTransientRenameError(error)) throw error;
      if (attempt >= RENAME_ATTEMPTS) throw renameExhausted(from, to, attempt, error);
      applied.sleep(RENAME_BACKOFF_MS * attempt);
    }
  }
}

export async function renameAtomic(from: string, to: string, effects?: Partial<AsyncRenameEffects>): Promise<void> {
  const applied: AsyncRenameEffects = { rename: fs.promises.rename, sleep: Bun.sleep, ...effects };
  for (let attempt = 1; ; attempt += 1) {
    try {
      await applied.rename(from, to);
      return;
    } catch (error) {
      if (!isTransientRenameError(error)) throw error;
      if (attempt >= RENAME_ATTEMPTS) throw renameExhausted(from, to, attempt, error);
      await applied.sleep(RENAME_BACKOFF_MS * attempt);
    }
  }
}
