// Turns on iPhone 16 emulation for the reader's tab before the first Google load, so every read sees Google's mobile results.
// Starts mobile-hold.ts detached and waits for its first line; the hold ends by itself when the tab closes.
//
// Usage: bun emulate-mobile.ts --marker <url-text>
// The tab must already show a url containing <url-text>. Prints `mobile: iPhone 16 on <targetId>`.
// Exit 1 prints `emulate-mobile: <CODE>: <detail>`. Exit 2 on bad usage.
import { spawn, type ChildProcessByStdio } from 'child_process';
import * as path from 'path';
import type { Readable } from 'stream';

const READY_TIMEOUT_MS: number = 30_000;

const firstLine = (child: ChildProcessByStdio<null, Readable, null>): Promise<string> =>
  new Promise((resolve: (line: string) => void) => {
    let buffer = '';
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      child.kill();
      resolve(`error CDP_FAILED: no answer from mobile-hold.ts within ${READY_TIMEOUT_MS / 1000} s; Chrome may be waiting for "Allow debugging"`);
    }, READY_TIMEOUT_MS);
    child.stdout.on('data', (chunk: Buffer) => {
      buffer += chunk.toString();
      const end: number = buffer.indexOf('\n');
      if (end !== -1) {
        clearTimeout(timer);
        resolve(buffer.slice(0, end));
      }
    });
    child.on('exit', (code: number | null) => {
      clearTimeout(timer);
      resolve(buffer.includes('\n') ? buffer.slice(0, buffer.indexOf('\n')) : `error CDP_FAILED: mobile-hold.ts exited ${code} without an answer`);
    });
  });

if (import.meta.main) {
  const index: number = process.argv.indexOf('--marker');
  const marker: string | undefined = index === -1 ? undefined : process.argv[index + 1];
  if (marker === undefined || marker === '') {
    console.error('emulate-mobile: usage: bun emulate-mobile.ts --marker <url-text>');
    process.exit(2);
  }
  const child: ChildProcessByStdio<null, Readable, null> = spawn(process.execPath, [path.join(import.meta.dir, 'mobile-hold.ts'), '--marker', marker], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
  const line: string = await firstLine(child);
  child.stdout.destroy();
  child.unref();
  if (!line.startsWith('ready ')) {
    console.error(`emulate-mobile: ${line.replace(/^error /, '')}`);
    process.exit(1);
  }
  console.log(`mobile: iPhone 16 on ${line.slice('ready '.length)}`);
  process.exit(0);
}
