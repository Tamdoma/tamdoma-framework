import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { renameAtomic, renameAtomicSync } from './atomic-rename.ts';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(`atomic-rename self-test: ${message}`);
}

function errnoError(code: string): NodeJS.ErrnoException {
  const error: NodeJS.ErrnoException = new Error(`${code}: operation not permitted`);
  error.code = code;
  return error;
}

function runRealRename(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atomic-rename-self-test-'));
  try {
    const temporary = path.join(root, 'target.json.write-1');
    const target = path.join(root, 'target.json');
    fs.writeFileSync(temporary, 'payload', 'utf8');
    renameAtomicSync(temporary, target);
    assert(fs.readFileSync(target, 'utf8') === 'payload', 'real rename did not land the payload');
    assert(!fs.existsSync(temporary), 'real rename left the temporary file behind');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runRetryThenSuccess(): void {
  const sleeps: number[] = [];
  let failures = 2;
  let renamed = false;
  renameAtomicSync('from', 'to', {
    rename: () => {
      if (failures > 0) {
        failures -= 1;
        throw errnoError('EPERM');
      }
      renamed = true;
    },
    sleep: (ms) => sleeps.push(ms)
  });
  assert(renamed, 'retry did not reach the succeeding attempt');
  assert(JSON.stringify(sleeps) === JSON.stringify([40, 80]), `backoff schedule was ${JSON.stringify(sleeps)}`);
}

function runRetryExhausted(): void {
  const sleeps: number[] = [];
  let thrown: unknown;
  try {
    renameAtomicSync('from', 'to', {
      rename: () => {
        throw errnoError('EPERM');
      },
      sleep: (ms) => sleeps.push(ms)
    });
  } catch (error) {
    thrown = error;
  }
  assert(thrown instanceof Error, 'exhaustion did not raise');
  assert(
    thrown.message === 'atomic rename failed after 5 attempts: from -> to',
    `exhaustion message was ${JSON.stringify(thrown.message)}`
  );
  assert((thrown.cause as NodeJS.ErrnoException).code === 'EPERM', 'exhaustion lost the causing error');
  assert(sleeps.length === 4, `exhaustion slept ${sleeps.length} times`);
}

function runNonTransientPropagates(): void {
  const sleeps: number[] = [];
  let thrown: unknown;
  try {
    renameAtomicSync('from', 'to', {
      rename: () => {
        throw errnoError('ENOENT');
      },
      sleep: (ms) => sleeps.push(ms)
    });
  } catch (error) {
    thrown = error;
  }
  assert((thrown as NodeJS.ErrnoException).code === 'ENOENT', 'non-transient error was not rethrown as-is');
  assert(sleeps.length === 0, 'non-transient error was retried');
}

async function runAsyncRetryThenSuccess(): Promise<void> {
  const sleeps: number[] = [];
  let failures = 1;
  let renamed = false;
  await renameAtomic('from', 'to', {
    rename: () => {
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(errnoError('EACCES'));
      }
      renamed = true;
      return Promise.resolve();
    },
    sleep: (ms) => {
      sleeps.push(ms);
      return Promise.resolve();
    }
  });
  assert(renamed, 'async retry did not reach the succeeding attempt');
  assert(JSON.stringify(sleeps) === JSON.stringify([40]), `async backoff schedule was ${JSON.stringify(sleeps)}`);
}

async function runAsyncExhausted(): Promise<void> {
  let thrown: unknown;
  try {
    await renameAtomic('from', 'to', {
      rename: () => Promise.reject(errnoError('EPERM')),
      sleep: () => Promise.resolve()
    });
  } catch (error) {
    thrown = error;
  }
  assert(thrown instanceof Error, 'async exhaustion did not raise');
  assert(
    thrown.message === 'atomic rename failed after 5 attempts: from -> to',
    `async exhaustion message was ${JSON.stringify(thrown.message)}`
  );
}

runRealRename();
runRetryThenSuccess();
runRetryExhausted();
runNonTransientPropagates();
await runAsyncRetryThenSuccess();
await runAsyncExhausted();
console.log('atomic-rename self-test ok');
