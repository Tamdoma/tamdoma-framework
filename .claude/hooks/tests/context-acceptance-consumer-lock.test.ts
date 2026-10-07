import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

const scratch: string = fs.mkdtempSync(path.join(os.tmpdir(), 'consumer-lock-test-'));
const helper: string = path.resolve(import.meta.dir, '../../workflow/scripts/lib/context-acceptance-consumer.ts');
const children: Bun.Subprocess<'ignore', 'pipe', 'pipe'>[] = [];

afterAll(async (): Promise<void> => {
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGKILL');
    await child.exited;
  }
  fs.rmSync(scratch, { recursive: true, force: true });
});

interface Fixture { root: string; consumer: string; events: string; runner: string; env: NodeJS.ProcessEnv }

function fixture(name: string): Fixture {
  const root: string = path.join(scratch, name);
  const source: string = path.join(root, 'source');
  const consumer: string = path.join(root, 'consumer');
  const trust: string = path.join(root, 'trust.json');
  const events: string = path.join(root, 'events');
  const runner: string = path.join(root, 'runner.ts');
  const bin: string = path.join(root, 'bin');
  fs.mkdirSync(source, { recursive: true });
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(source, 'package.json'), '{"name":"consumer-lock-fixture"}\n');
  execFileSync('git', ['init', '-q'], { cwd: source });
  execFileSync('git', ['add', '.'], { cwd: source });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture'], { cwd: source });
  fs.writeFileSync(trust, JSON.stringify({ projects: { [consumer]: { hasTrustDialogAccepted: true } } }));
  fs.writeFileSync(events, '');
  fs.writeFileSync(path.join(bin, 'bun'), '#!/bin/sh\nsleep 0.01\n', { mode: 0o755 });
  fs.writeFileSync(runner, [
    'import { createAcceptanceConsumer } from ' + JSON.stringify(helper) + ';',
    'import * as fs from "fs";',
    'await createAcceptanceConsumer(' + JSON.stringify({ root: source, consumerRoot: consumer, claudeJsonPath: trust }) + ');',
    'fs.appendFileSync(' + JSON.stringify(events) + ', "enter " + process.pid + "\\n");',
    'await Bun.sleep(process.env.HOLD === "yes" ? 60000 : 150);',
    'fs.appendFileSync(' + JSON.stringify(events) + ', "exit " + process.pid + "\\n");',
  ].join('\n'));
  return { root, consumer, events, runner, env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH } };
}

function launch(f: Fixture, hold: boolean): Bun.Subprocess<'ignore', 'pipe', 'pipe'> {
  const child: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn([process.execPath, f.runner], {
    env: { ...f.env, HOLD: hold ? 'yes' : 'no' },
    stdin: 'ignore', stdout: 'pipe', stderr: 'pipe',
  });
  children.push(child);
  return child;
}

async function waitForEntry(f: Fixture): Promise<void> {
  const deadline: number = Date.now() + 10000;
  while (fs.readFileSync(f.events, 'utf8') === '') {
    if (Date.now() > deadline) throw new Error('consumer did not become ready: ' + f.root);
    await Bun.sleep(10);
  }
}

test('concurrent builders preserve exclusive consumer use after a stale PID lock', async (): Promise<void> => {
  const f: Fixture = fixture('stale');
  fs.mkdirSync(f.consumer + '.lock');
  fs.writeFileSync(path.join(f.consumer + '.lock', 'pid'), '2147483647');
  const workers: Bun.Subprocess<'ignore', 'pipe', 'pipe'>[] = Array.from({ length: 8 }, (): Bun.Subprocess<'ignore', 'pipe', 'pipe'> => launch(f, false));
  const statuses: number[] = await Promise.all(workers.map(async (child): Promise<number> => child.exited));
  const errors: string[] = await Promise.all(workers.map(async (child): Promise<string> => new Response(child.stderr).text()));
  expect(statuses, errors.join('\n')).toEqual(Array<number>(8).fill(0));
  const events: string[] = fs.readFileSync(f.events, 'utf8').trim().split('\n');
  expect(events).toHaveLength(16);
  const active: Set<string> = new Set();
  for (const event of events) {
    const [phase, pid]: string[] = event.split(' ');
    if (phase === 'enter') {
      expect(active.size, 'overlapping consumer use: ' + events.join(', ')).toBe(0);
      active.add(pid);
    } else {
      expect(active.has(pid)).toBe(true);
      active.delete(pid);
    }
  }
  expect(active.size).toBe(0);
}, 60000);

test('killing the holder releases the consumer lock for its waiting successor', async (): Promise<void> => {
  const f: Fixture = fixture('interrupted');
  const holder: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = launch(f, true);
  await waitForEntry(f);
  const successor: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = launch(f, false);
  await Bun.sleep(250);
  expect(fs.readFileSync(f.events, 'utf8').trim().split('\n')).toHaveLength(1);
  holder.kill('SIGKILL');
  await holder.exited;
  expect(await successor.exited).toBe(0);
  const events: string[] = fs.readFileSync(f.events, 'utf8').trim().split('\n');
  expect(events).toEqual(['enter ' + holder.pid, 'enter ' + successor.pid, 'exit ' + successor.pid]);
}, 15000);
