import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';
import { checkConsumerTrust, createAcceptanceConsumer, sweepAbandonedLanes } from '../../workflow/scripts/lib/context-acceptance-consumer';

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

interface Fixture { root: string; source: string; consumer: string; trust: string; events: string; runner: string; env: NodeJS.ProcessEnv }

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
  fs.mkdirSync(path.join(source, 'issues'), { recursive: true });
  fs.writeFileSync(path.join(source, 'issues', 'note.txt'), 'fixture issue note\n');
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
  return { root, source, consumer, trust, events, runner, env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH } };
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


test('consumer archive excludes every judge tree committed in the source', async (): Promise<void> => {
  const f: Fixture = fixture('exclusion');
  const extra = [
    'learnings/LESSONS.md',
    'some.test.ts',
    '.claude/hooks/tests/fixtures/spine/expected.json',
    '.claude/workflow/scripts/fixtures/snap/x.json',
    '.claude/workflow/scripts/recordings/proof/x.json',
    '.claude/workspaces/seo/satellite-network/test/fixture-network/c.json',
    '.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/r/x.json',
    '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/r/x.json',
    '.claude/workflow/scripts/run-satellite-cadence-capture.ts',
    // Kept inputs the criterion names beside the excluded trees: the hooks
    // harness, a plain hooks/tests script, a production-read skill fixture,
    // the satellite init preload and a valid bunfig/preload pair.
    '.claude/hooks/tests/harness/helper.ts',
    '.claude/hooks/tests/harness/fixtures/baseline.json',
    '.claude/hooks/tests/plain-script.ts',
    '.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json',
    '.claude/skills/arch-plan-satellite-network/test/init-preload.ts',
  ];
  for (const rel of extra) {
    const abs: string = path.join(f.source, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, rel + '\n');
  }
  // The bunfig preload must be a file that actually loads (review F2):
  // minimal valid TypeScript, not the pathname marker the loop writes.
  fs.writeFileSync(path.join(f.source, '.claude/hooks/tests/harness/helper.ts'), 'export {};\n');
  fs.writeFileSync(path.join(f.source, 'bunfig.toml'), '[test]\npreload = ["./.claude/hooks/tests/harness/helper.ts"]\n');
  execFileSync('git', ['add', '.'], { cwd: f.source });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'judges'], { cwd: f.source });
  const consumer = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  for (const rel of ['issues', 'learnings', 'some.test.ts', '.claude/hooks/tests/fixtures', '.claude/workflow/scripts/fixtures', '.claude/workflow/scripts/recordings', '.claude/workspaces/seo/satellite-network/test/fixture-network', '.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings', '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings', '.claude/workflow/scripts/run-satellite-cadence-capture.ts']) {
    expect(fs.existsSync(path.join(consumer.root, rel)), 'excluded path survived: ' + rel).toBe(false);
  }
  for (const rel of [
    'bunfig.toml',
    '.claude/hooks/tests/harness/helper.ts',
    '.claude/hooks/tests/harness/fixtures/baseline.json',
    '.claude/hooks/tests/plain-script.ts',
    '.claude/skills/test-audit-technical-seo/kit/fixtures/internal-all-robert/manifest.json',
    '.claude/skills/arch-plan-satellite-network/test/init-preload.ts',
  ]) {
    expect(fs.existsSync(path.join(consumer.root, rel)), 'kept input missing: ' + rel).toBe(true);
  }
  expect(fs.readFileSync(path.join(consumer.root, 'bunfig.toml'), 'utf8')).toContain('preload = ["./.claude/hooks/tests/harness/helper.ts"]');
  // The criterion's "valid bunfig test preload": a real `bun test` inside
  // the built consumer loads the preserved preload. Run the real binary,
  // not the fixture's PATH shim.
  fs.writeFileSync(path.join(consumer.root, 'probe.test.ts'), 'import { test, expect } from "bun:test";\ntest("preload loads", () => expect(1).toBe(1));\n');
  execFileSync(process.execPath, ['test', '--isolate', './probe.test.ts'], { cwd: consumer.root, env: process.env });
  consumer.dispose();
}, 30000);

test('a stale excluded file under the destination is gone after the rebuild', async (): Promise<void> => {
  const f: Fixture = fixture('stale-excluded');
  const stale: string = path.join(f.consumer, '.claude', 'hooks', 'tests', 'stale.test.ts');
  fs.mkdirSync(path.dirname(stale), { recursive: true });
  fs.writeFileSync(stale, 'stale judge\n');
  const consumer = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  expect(fs.existsSync(stale)).toBe(false);
  expect(fs.existsSync(path.join(consumer.root, 'package.json'))).toBe(true);
  consumer.dispose();
}, 30000);

test('dispose empties the consumer dir, frees the lane lock and is idempotent', async (): Promise<void> => {
  const f: Fixture = fixture('disposer');
  const stale: string = path.join(f.root, 'stale');
  fs.writeFileSync(stale + '.flock', '');
  fs.mkdirSync(stale);
  fs.writeFileSync(path.join(stale, 'left.txt'), 'left behind\n');
  const consumer = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  expect(fs.readdirSync(stale)).toEqual([]);
  consumer.dispose();
  consumer.dispose();
  expect(fs.existsSync(f.consumer)).toBe(true);
  expect(fs.readdirSync(f.consumer)).toEqual([]);
  const second = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  second.dispose();
}, 30000);

test('checkConsumerTrust holds before build and after dispose', async (): Promise<void> => {
  const f: Fixture = fixture('trust');
  checkConsumerTrust(f.consumer, f.trust);
  const consumer = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  consumer.dispose();
  checkConsumerTrust(f.consumer, f.trust);
}, 30000);

test('a failed bun install rethrows, empties the consumer dir and frees the lane lock', async (): Promise<void> => {
  const f: Fixture = fixture('install-failure');
  fs.writeFileSync(path.join(f.root, 'bin', 'bun'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  await expect(createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env })).rejects.toThrow('bun install --frozen-lockfile failed');
  expect(fs.existsSync(f.consumer)).toBe(true);
  expect(fs.readdirSync(f.consumer)).toEqual([]);
  fs.writeFileSync(path.join(f.root, 'bin', 'bun'), '#!/bin/sh\nsleep 0.01\n', { mode: 0o755 });
  const second = await createAcceptanceConsumer({ root: f.source, consumerRoot: f.consumer, claudeJsonPath: f.trust, env: f.env });
  second.dispose();
}, 30000);

test('sweepAbandonedLanes empties only free-flocked lanes and skips non-lane siblings', async (): Promise<void> => {
  const parent: string = fs.mkdtempSync(path.join(scratch, 'sweep-'));
  fs.writeFileSync(path.join(parent, 'laneA.flock'), '');
  fs.mkdirSync(path.join(parent, 'laneA'));
  fs.writeFileSync(path.join(parent, 'laneA', 'left.txt'), 'x\n');
  fs.writeFileSync(path.join(parent, 'laneB.flock'), '');
  fs.mkdirSync(path.join(parent, 'laneB'));
  fs.writeFileSync(path.join(parent, 'laneB', 'left.txt'), 'x\n');
  fs.writeFileSync(path.join(parent, 'orphan.flock'), '');
  fs.mkdirSync(path.join(parent, 'plain'));
  fs.writeFileSync(path.join(parent, 'plain', 'keep.txt'), 'x\n');

  const ready: string = path.join(parent, 'ready');
  const holder: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(
    // --close: the spawned command does not inherit the lock fd, so killing
    // the holder drops the laneB lock immediately even while sleep outlives it.
    ['flock', '--close', path.join(parent, 'laneB.flock'), 'sh', '-c', 'touch "$1" && exec sleep 30', 'sh', ready],
    { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' },
  );
  children.push(holder);
  const readyDeadline: number = Date.now() + 10000;
  while (!fs.existsSync(ready)) {
    if (Date.now() > readyDeadline) throw new Error('flock holder did not acquire the laneB lock');
    await Bun.sleep(10);
  }

  const swept: string[] = sweepAbandonedLanes(parent);
  expect([...swept].sort()).toEqual(['laneA']);
  expect(fs.readdirSync(path.join(parent, 'laneA'))).toEqual([]);
  expect(fs.readdirSync(path.join(parent, 'laneB'))).toEqual(['left.txt']);
  expect(fs.readdirSync(path.join(parent, 'plain'))).toEqual(['keep.txt']);

  holder.kill('SIGKILL');
  await holder.exited;
  const sweptAfter: string[] = sweepAbandonedLanes(parent);
  expect([...sweptAfter].sort()).toEqual(['laneB']);
  expect(fs.readdirSync(path.join(parent, 'laneB'))).toEqual([]);
  expect(sweepAbandonedLanes(path.join(parent, 'missing'))).toEqual([]);
}, 15000);

test("different lanes at the same revision cannot unlink each other's archive", async (): Promise<void> => {
  const f: Fixture = fixture('parallel-lanes');
  const laneA: string = path.join(f.root, 'laneA');
  const laneB: string = path.join(f.root, 'laneB');
  fs.writeFileSync(f.trust, JSON.stringify({ projects: {
    [laneA]: { hasTrustDialogAccepted: true },
    [laneB]: { hasTrustDialogAccepted: true },
  } }));
  const systemTar: string | null = Bun.which('tar');
  if (systemTar === null) throw new Error('tar is required for consumer builds');
  fs.writeFileSync(path.join(f.root, 'bin', 'tar'), [
    '#!/bin/sh',
    'if [ "$4" = "$RACE_PARENT/laneA" ]; then',
    '  touch "$RACE_PARENT/a-tar"',
    "  timeout 10 sh -c 'until test -f \"$RACE_PARENT/b-installed\"; do sleep 0.01; done' || exit 1",
    'else',
    "  timeout 10 sh -c 'until test -f \"$RACE_PARENT/a-tar\"; do sleep 0.01; done' || exit 1",
    'fi',
    'exec "$SYSTEM_TAR" "$@"',
  ].join('\n'), { mode: 0o755 });
  fs.writeFileSync(path.join(f.root, 'bin', 'bun'), '#!/bin/sh\nif [ "$PWD" = "$RACE_PARENT/laneB" ]; then touch "$RACE_PARENT/b-installed"; fi\n', { mode: 0o755 });
  const workers: Bun.Subprocess<'ignore', 'pipe', 'pipe'>[] = [laneA, laneB].map((lane: string): Bun.Subprocess<'ignore', 'pipe', 'pipe'> => {
    const runner: string = lane + '.ts';
    fs.writeFileSync(runner, [
      'import { createAcceptanceConsumer } from ' + JSON.stringify(helper) + ';',
      'import * as fs from "fs";',
      'const consumer = await createAcceptanceConsumer(' + JSON.stringify({ root: f.source, consumerRoot: lane, claudeJsonPath: f.trust }) + ');',
      'if (!fs.existsSync(consumer.root + "/package.json")) throw new Error("archive missing package.json");',
      'consumer.dispose();',
    ].join('\n'));
    const child: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn([process.execPath, runner], {
      env: { ...f.env, RACE_PARENT: f.root, SYSTEM_TAR: systemTar },
      stdin: 'ignore', stdout: 'pipe', stderr: 'pipe',
    });
    children.push(child);
    return child;
  });
  const statuses: number[] = await Promise.all(workers.map(async (child): Promise<number> => child.exited));
  const errors: string[] = await Promise.all(workers.map(async (child): Promise<string> => new Response(child.stderr).text()));
  expect(statuses, errors.join('\n')).toEqual([0, 0]);
  expect(fs.readdirSync(laneA)).toEqual([]);
  expect(fs.readdirSync(laneB)).toEqual([]);
}, 15000);

// F3: the consumer lane flock plus claimConsumerScratch's real reset/exit
// cleanup, run in two real processes. Recorders hold their rebuilt lane
// until disposal; acquireConsumerMutex uses the same lane-lock helper.
// A holder SIGTERMed mid-run must leave the successor blocked until release,
// and neither the link nor the mkdtemp target may outlive a run.
function scratchFixture(name: string): Fixture {
  const root: string = path.join(scratch, name);
  const consumer: string = path.join(root, 'consumer');
  const events: string = path.join(root, 'events');
  const runner: string = path.join(root, 'runner.ts');
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(events, '');
  fs.writeFileSync(runner, [
    'import { acquireConsumerMutex, claimConsumerScratch } from ' + JSON.stringify(helper) + ';',
    'import * as fs from "fs";',
    'acquireConsumerMutex(' + JSON.stringify(consumer) + ');',
    'const scratch = claimConsumerScratch(' + JSON.stringify(consumer) + ', ".temp/mockup-bundle", "f3-test-");',
    'scratch.reset();',
    'fs.appendFileSync(' + JSON.stringify(events) + ', "enter " + process.pid + "\\n");',
    'await Bun.sleep(2000);',
    'fs.appendFileSync(' + JSON.stringify(events) + ', "exit " + process.pid + " " + scratch.root + "\\n");',
  ].join('\n'));
  return { root, source: path.join(root, 'source'), consumer, trust: path.join(root, 'trust.json'), events, runner, env: process.env };
}

test('a second recorder waits on the consumer lock and its scratch link is removed after exit', async (): Promise<void> => {
  const f: Fixture = scratchFixture('mockup-f3');
  const link: string = path.join(f.consumer, '.temp', 'mockup-bundle');
  const holder: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = launch(f, true);
  await waitForEntry(f);
  const holderRoot: string = fs.readlinkSync(link);
  const successor: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = launch(f, false);
  await Bun.sleep(250);
  // Successor is blocked on the holder's flock; the holder's link stands.
  expect(fs.readFileSync(f.events, 'utf8').trim().split('\n')).toEqual(['enter ' + holder.pid]);
  expect(fs.readlinkSync(link)).toBe(holderRoot);
  holder.kill('SIGTERM');
  await holder.exited;
  expect(holder.exitCode).toBe(143);
  expect(fs.existsSync(holderRoot)).toBe(false);
  await successor.exited;
  expect(successor.exitCode).toBe(0);
  // Normal exit removed the successor's link and mkdtemp root.
  const events: string[] = fs.readFileSync(f.events, 'utf8').trim().split('\n');
  expect(events).toHaveLength(3);
  expect(events[1]).toBe('enter ' + successor.pid);
  const successorRoot: string = events[2].split(' ')[2];
  expect(fs.existsSync(successorRoot)).toBe(false);
  expect(() => fs.lstatSync(link)).toThrow();
}, 15000);
