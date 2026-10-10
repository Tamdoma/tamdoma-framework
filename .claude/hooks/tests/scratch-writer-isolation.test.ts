/**
 * scratch-writer-isolation Test
 *
 * review-B F5 proofs for the writers whose scratch roots moved to os.tmpdir():
 *
 *  - Route/absent cases: each named writer runs as a real `bun test` child
 *    under a private TMPDIR. The run must allocate a root with the writer's
 *    own prefix inside that TMPDIR (mkdtemp root or createScratchRepo root),
 *    the root must be absent after the process exits, and the checkout's
 *    .temp must be unchanged. The TMPDIR is polled while the child runs so a
 *    root living only mid-run is still observed.
 *
 *  - Collision-critical pair: a site-fixture run and a network-fixture run
 *    overlap in separate child processes (driver files invoke the exported
 *    helpers directly; the helper is the writer boundary). Each round holds
 *    one run open while the other completes: roots must be disjoint, the
 *    held run's files must survive the other's completion, the completed
 *    run's root must already be gone, and after the held run exits both
 *    roots are absent. Roles swap each round so both directions are proven.
 */

import { expect, test } from 'bun:test';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

interface WriterCase {
  file: string;
  filter: string;
  prefix: string;
}

interface ChildRun {
  child: ChildProcessWithoutNullStreams;
  exit: Promise<number | null>;
  output(): string;
}

const repoRoot: string = resolve(import.meta.dir, '../../..');

const writers: readonly WriterCase[] = [
  {
    file: '.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts',
    filter: 'dry run writes shaped deploy log and leaves ledger domain_ready',
    prefix: 'dev-cf-pages-deploy-',
  },
  {
    file: '.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts',
    filter: 'satellite-network deploys every domain-ready affected site in order and renders STATUS',
    prefix: 'network-deploy-tests-',
  },
  {
    file: '.claude/hooks/tests/batch-lane-fixtures.test.ts',
    filter: 'sync keeps binding column-0 manifest units',
    prefix: 'batch-lane-fixtures-',
  },
  {
    file: '.claude/hooks/tests/gate-repairs-adapter.test.ts',
    filter: 'unmappable finding exits 1 naming route, code and unit, and writes no file',
    prefix: 'gate-repairs-adapter-',
  },
];

const spawnChild = (args: string[], env: NodeJS.ProcessEnv): ChildRun => {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, args, { cwd: repoRoot, env });
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
  const exit = new Promise<number | null>((resolveExit): void => {
    child.on('close', resolveExit);
  });
  return { child, exit, output: (): string => Buffer.concat(chunks).toString('utf8') };
};

const checkoutTempEntries = (): string[] => {
  const tempDir: string = join(repoRoot, '.temp');
  return existsSync(tempDir) ? readdirSync(tempDir).sort() : [];
};

for (const writer of writers) {
  test(writer.file + ' routes its scratch root through os.tmpdir() and removes it before exit', async () => {
    const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-isolation-'));
    const tempBefore: string[] = checkoutTempEntries();
    const run: ChildRun = spawnChild(
      ['test', './' + writer.file, '-t', writer.filter],
      { ...process.env, TMPDIR: scratch },
    );
    try {
      const rootsSeen = new Set<string>();
      while (run.child.exitCode === null) {
        for (const entry of readdirSync(scratch)) {
          if (entry.startsWith(writer.prefix)) rootsSeen.add(entry);
        }
        await Bun.sleep(5);
      }
      const code: number | null = await run.exit;
      expect(code, run.output()).toBe(0);
      expect(rootsSeen.size, 'no ' + writer.prefix + '* root observed under the private TMPDIR: ' + run.output()).toBeGreaterThan(0);
      for (const root of rootsSeen) {
        expect(existsSync(join(scratch, root)), 'writer root survived process exit: ' + root).toBe(false);
      }
      expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
    } finally {
      if (run.child.exitCode === null) run.child.kill('SIGKILL');
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 60000);
}

const helpersDir: string = join(repoRoot, '.claude/skills/dev-cf-pages-deploy/test/_helpers');

// Child test driver: create the fixture, drop a marker inside its root,
// publish the root via ready.<role>, then (held role only) wait for the
// parent's release file so its run overlaps the other child's completion.
const driverSource = (specifier: string, imports: string, createExpr: string): string => [
  "import { test } from 'bun:test';",
  "import { existsSync, writeFileSync } from 'node:fs';",
  "import { join } from 'node:path';",
  'import ' + imports + ' from ' + JSON.stringify(specifier) + ';',
  '',
  'const role = process.env.ISOLATE_ROLE as string;',
  'const comm = process.env.ISOLATE_COMM as string;',
  '',
  "test('isolation ' + role + ' run', async () => {",
  '  const fixture = await ' + createExpr + ';',
  "  writeFileSync(join(fixture.root, 'isolation-marker.txt'), role + ' marker\\n');",
  "  writeFileSync(join(comm, 'ready.' + role), fixture.root);",
  "  if (role === 'held') {",
  '    const deadline = Date.now() + 55000;',
  "    while (!existsSync(join(comm, 'release.held'))) {",
  "      if (Date.now() > deadline) throw new Error('release.held never arrived');",
  '      await Bun.sleep(10);',
  '    }',
  '  }',
  '}, 60000);',
  '',
].join('\n');

const pairKinds = {
  site: {
    prefix: 'dev-cf-pages-deploy-',
    driver: driverSource(join(helpersDir, 'site-fixture.ts'), '{ createFixture }', "createFixture('isolation-pair')"),
  },
  network: {
    prefix: 'network-deploy-tests-',
    driver: driverSource(
      join(helpersDir, 'network-fixture.ts'),
      '{ setupNetwork }',
      "setupNetwork('isolation-pair', [{ siteId: 'pair-site', state: 'domain_ready', domainStatus: 'configured', deployedVersionId: null }])",
    ),
  },
} as const;

type PairKind = keyof typeof pairKinds;

const waitForReady = async (readyPath: string, run: ChildRun): Promise<string> => {
  const deadline: number = Date.now() + 30000;
  for (;;) {
    if (existsSync(readyPath)) {
      const root: string = readFileSync(readyPath, 'utf8');
      if (root.length > 0) return root;
    }
    if (run.child.exitCode !== null) throw new Error('driver exited before ready: ' + run.output());
    if (Date.now() > deadline) throw new Error('timed out waiting for ' + readyPath);
    await Bun.sleep(10);
  }
};

test('overlapping site-fixture/network-fixture runs get disjoint roots, keep files intact, and clean both', async () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-isolation-'));
  const tempBefore: string[] = checkoutTempEntries();
  const driversDir: string = join(scratch, 'drivers');
  mkdirSync(driversDir, { recursive: true });
  const children: ChildRun[] = [];
  try {
    for (const kind of ['site', 'network'] as const) {
      writeFileSync(join(driversDir, kind + '-driver.test.ts'), pairKinds[kind].driver);
    }
    for (const [heldKind, freeKind] of [['site', 'network'], ['network', 'site']] as const) {
      const comm: string = join(scratch, 'comm-' + heldKind + '-held');
      mkdirSync(comm);
      const spawnDriver = (kind: PairKind, role: 'held' | 'free'): ChildRun => {
        const run: ChildRun = spawnChild(
          ['test', join(driversDir, kind + '-driver.test.ts')],
          { ...process.env, TMPDIR: scratch, ISOLATE_COMM: comm, ISOLATE_ROLE: role },
        );
        children.push(run);
        return run;
      };
      const held: ChildRun = spawnDriver(heldKind, 'held');
      const heldRoot: string = await waitForReady(join(comm, 'ready.held'), held);
      const free: ChildRun = spawnDriver(freeKind, 'free');
      const freeCode: number | null = await free.exit;
      try {
        if (!existsSync(join(comm, 'ready.free'))) {
          throw new Error('free driver exited without ready marker: ' + free.output());
        }
        const freeRoot: string = readFileSync(join(comm, 'ready.free'), 'utf8');
        expect(freeCode, free.output()).toBe(0);
        expect(heldRoot === freeRoot, 'overlapping runs must not share a root').toBe(false);
        expect(heldRoot.startsWith(join(scratch, pairKinds[heldKind].prefix)), 'held root route: ' + heldRoot).toBe(true);
        expect(freeRoot.startsWith(join(scratch, pairKinds[freeKind].prefix)), 'free root route: ' + freeRoot).toBe(true);
        expect(existsSync(freeRoot), 'completed run root must already be absent: ' + freeRoot).toBe(false);
        expect(
          readFileSync(join(heldRoot, 'isolation-marker.txt'), 'utf8'),
          'held run files must stay intact through the other run completing',
        ).toBe('held marker\n');
      } finally {
        writeFileSync(join(comm, 'release.held'), 'go');
      }
      const heldCode: number | null = await held.exit;
      expect(heldCode, held.output()).toBe(0);
      expect(existsSync(heldRoot), 'held root absent after its own exit: ' + heldRoot).toBe(false);
    }
    expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
  } finally {
    for (const run of children) {
      if (run.child.exitCode === null) run.child.kill('SIGKILL');
    }
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);
