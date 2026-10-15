/**
 * scratch-writer-isolation Test
 *
 * review-B F5 proofs for the writers whose scratch roots moved to os.tmpdir():
 *
 *  - Route/absent cases: each named writer runs as a real child (bun <script>)
 *    under a private TMPDIR. Every owned root must sit inside that TMPDIR
 *    with the writer's prefix, be observed mid-run, and be absent after the
 *    process exits. The checkout's .temp must be unchanged.
 *
 *  - Kept-evidence cases: writers whose default output is a caller-visible
 *    evidence/consumer holder keep that holder after exit; the case asserts
 *    the holder landed inside the private TMPDIR (route) instead of absence.
 *
 * A writer that is itself a test file or runs under a self-test flag is never
 * spawned here (selftest-reruns D1): its own lane asserts its scratch route.
 *
 * Pinned leaks (report-only per repair brief; writer repair is out of scope):
 *  - apply-change-routes-* module tmpRoot has no cleanup call.
 *  - tamdoma-spec-setter-* roots in spec-sandbox-paths setter tests.
 *  - shutdown-site-* teardown work copies under TMPDIR: written by
 *    teardown-core (an unmoved writer), outside this leaf's prefix scope.
 *
 * Live-boundary writers (not spawnable without a live session or seeded
 * network; covered by code inspection, mapped in the leaf report):
 *  capture-landing/local/research/review/verify/website/stage-4-pitch,
 *  record-mockup-bundle, record-mockup-video, run-batch-lane-trace success
 *  path, run-effort-guard-live live session path (its stub-claude path is
 *  proven in scratch-writer-cleanup.test.ts), verify-network halt
 *  tempFindings (needs a seeded satellite network).
 *
 * Already proven elsewhere: the seven cleanup cases and the effort stub run
 * in scratch-writer-cleanup.test.ts (not duplicated here), the capture/flag
 *  routing in dispatch-costs-route.test.ts, and the transcript export replay
 * in effort-guard-export.test.ts. tamdoma-hooks-spec-* roots come from the
 * test preload, not a moved writer. paths.ts, session-trace.ts,
 * stop-excluded-worker.ts and spine.ts introduce no os.tmpdir root.
 */

import { afterAll, expect, test } from 'bun:test';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, watch, writeFileSync, type FSWatcher } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { mintBrowserRuntime, removeBrowserRuntime } from '../../skills/_shared/libraries/browser-owner/index.mjs';

interface WriterCase {
  name: string;
  args?: readonly string[];
  argsFor?: (scratch: string) => readonly string[];
  envFor?: (scratch: string) => NodeJS.ProcessEnv;
  prepare?: (scratch: string) => void;
  prefixes: readonly string[];
  kept?: readonly string[];
  requireKept?: boolean;
  exitCodes?: readonly number[];
  stdin?: string;
  env?: NodeJS.ProcessEnv;
  note?: string;
  timeoutMs?: number;
}

interface ChildRun {
  child: ChildProcessWithoutNullStreams;
  exit: Promise<number | null>;
  output(): string;
}

const repoRoot: string = resolve(import.meta.dir, '../../..');

// Proof containers: nested roots must stay valid for unix-socket writers
// (playwright singleton) even when the inherited TMPDIR is a deep per-run
// root, so the parent anchors at the run's $XDG_RUNTIME_DIR/pm- link whose
// real dir sits inside that TMPDIR (browser-socket-runtime). The helper
// removes the pair after the file; the old /tmp/swi parent was never removed.
const scratchRuntime: { link: string; dir: string } = mintBrowserRuntime('swi-');
const scratchParent: string = scratchRuntime.link;
mkdirSync(scratchParent, { recursive: true });
afterAll(() => removeBrowserRuntime(scratchRuntime));

const makeScratch = (): string => mkdtempSync(join(scratchParent, 'w-'));

// Only product-script children remain: no *.test.* file and no
// --self-test/--selfcheck flag (selftest-reruns D1).
const writers: readonly WriterCase[] = [
  {
    name: 'cast-draft-changelog/test/run-fixtures.ts',
    args: ['./.claude/skills/cast-draft-changelog/test/run-fixtures.ts'],
    prefixes: ['cast-draft-changelog-fixtures-', 'cast-changelog-nongit-'],
  },
  {
    name: 'dev-cf-domain-purchase/test/run-fixtures.ts',
    args: ['./.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts'],
    prefixes: ['dev-cf-domain-purchase-'],
  },
  {
    name: 'test-satellite-network-blueprint.ts',
    args: ['./.claude/workflow/scripts/test-satellite-network-blueprint.ts'],
    prefixes: ['satellite-network-blueprint-'],
  },
  {
    name: 'dev-lens-connector/scripts/verify-connector-fixtures.ts',
    args: ['./.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts'],
    prefixes: ['lens-'],
  },
  {
    name: 'humanizer-validator/scripts/run-validator.ts --stdin',
    args: ['./.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts', '--stdin'],
    prefixes: ['humanizer-validator-'],
    stdin: '# Heading\n\nSome validator input.\n',
    exitCodes: [0, 1],
    note: 'exit 1 on validator findings is a normal outcome; the scratch contract is what is proven',
  },
  {
    name: 'cast-draft-changelog/scripts/humanizer-wrapper.ts',
    args: ['./.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts'],
    prefixes: ['cast-draft-changelog-'],
    stdin: 'Draft body markdown for the humanizer wrapper.\n',
    exitCodes: [0, 1],
    note: 'exit 1 on a humanizer block is a normal outcome',
  },
  {
    name: 'check-apply-change-proof.ts re-verifies cases while its scratch repo root is removed',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-apply-change-proof.ts',
      '--evidence-dir',
      join(scratch, 'evidence'),
    ],
    prepare: (scratch: string): void => {
      // Cases must exist before the checker mounts its scratch repo; the
      // empty evidence fails validation but the mount/absent path is proven.
      for (const name of ['compositions', 'write-content']) {
        const dir: string = join(scratch, 'evidence', 'cases', name);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'evidence.json'), '{}');
      }
    },
    prefixes: ['apply-change-proof-'],
    exitCodes: [0, 1],
    note: 'exit 1 on the empty fabricated evidence is expected',
  },
  {
    name: 'check-slot-scratch-run.ts defaults --artifact to a kept mkdtemp holder',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-slot-scratch-run.ts',
      '--receipt', join(scratch, 'receipt.json'),
      '--child', join(scratch, 'child.jsonl'),
    ],
    prepare: (scratch: string): void => {
      writeFileSync(join(scratch, 'receipt.json'), JSON.stringify({
        argv: [], cwd: '/tmp', session_id: 'slot-case', slot: 'meta-batch-slot-1', worker: 'w',
        handoff_path: '/.spec/x', tool_use_id: 'tu-1', agent_id: 'a-1',
        child_transcript_path: join(scratch, 'child.jsonl'),
      }));
      writeFileSync(join(scratch, 'child.jsonl'), '');
    },
    prefixes: [],
    kept: ['slot-scratch-artifact-'],
    requireKept: true,
    exitCodes: [1],
    note: 'kept evidence: the default artifact holder stays by design; the fabricated transcript fails the check',
  },
  {
    name: 'check-effort-guard-live.ts defaults --artifact to a kept mkdtemp holder',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-effort-guard-live.ts',
      '--scratch-root', scratch,
      '--receipts', join(scratch, 'receipts.json'),
    ],
    prepare: (scratch: string): void => {
      const consumer: string = join(scratch, 'consumer');
      mkdirSync(join(consumer, '.spec', 'orchestrator'), { recursive: true });
      // A transcript under the consumer's Claude project slug keeps the check
      // off its 30s missing-transcript poll.
      const slug: string = consumer.replace(/[^A-Za-z0-9]/g, '-');
      const transcriptDir: string = join(scratch, 'home', '.claude', 'projects', slug);
      mkdirSync(transcriptDir, { recursive: true });
      writeFileSync(join(transcriptDir, 'effort-case.jsonl'), '');
      writeFileSync(join(scratch, 'receipts.json'), JSON.stringify([{
        run: 'r1', consumer, session_id: 'effort-case',
      }]));
    },
    envFor: (scratch: string): NodeJS.ProcessEnv => ({ HOME: join(scratch, 'home') }),
    prefixes: [],
    kept: ['effort-guard-artifact-'],
    requireKept: true,
    exitCodes: [1],
    note: 'kept evidence: the default artifact holder stays by design; the empty evidence fails the run check',
  },
];

const stubClaudeBin = (scratch: string, body: string): void => {
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'claude'), body);
  chmodSync(join(bin, 'claude'), 0o755);
};

const stubEnv = (scratch: string): NodeJS.ProcessEnv => ({
  HOME: join(scratch, 'home'),
  PATH: join(scratch, 'bin') + delimiter + (process.env.PATH ?? ''),
});

// run-slot-scratch needs one meta-batch-slot-1 dispatch; the stub claude
// writes the hook captures the receipt builder reads.
test('run-slot-scratch.ts defaults --receipt to a kept mkdtemp holder under os.tmpdir()', async () => {
  const scratch: string = makeScratch();
  const tempBefore: string[] = checkoutTempEntries();
  const consumer: string = join(scratch, 'consumer');
  mkdirSync(join(consumer, '.claude', 'skills', 'meta-batch-slot-1'), { recursive: true });
  mkdirSync(join(consumer, '.spec', 'orchestrator', 'handoffs'), { recursive: true });
  writeFileSync(join(consumer, '.claude', 'skills', 'meta-batch-slot-1', 'SKILL.md'), '# stub\n');
  writeFileSync(join(consumer, '.spec', 'orchestrator', 'handoffs', 'live-effort-001.json'), '{"skill":"meta-worker-1"}');
  stubClaudeBin(scratch, `#!/usr/bin/env bun
import * as fs from 'node:fs';
import * as path from 'node:path';
const session = 'slot-stub-session';
const capDir = path.join(process.cwd(), '.temp', 'hook-capture');
fs.mkdirSync(capDir, { recursive: true });
const childTranscript = path.join(process.env.TMPDIR ?? '/tmp', 'slot-child-transcript.jsonl');
fs.writeFileSync(childTranscript, '');
fs.writeFileSync(path.join(capDir, 'pretool-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_input: { skill: 'meta-batch-slot-1', args: '/.spec/orchestrator/handoffs/live-effort-001.json' } }));
fs.writeFileSync(path.join(capDir, 'posttool-tu-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_response: { agentId: 'agent-1' } }));
fs.writeFileSync(path.join(capDir, 'subagentstop-agent-1.json'), JSON.stringify({ session_id: session, agent_transcript_path: childTranscript }));
console.log(JSON.stringify({ session_id: session }));
`);
  const run: ChildRun = spawnChild(
    ['./.claude/workflow/scripts/run-slot-scratch.ts', '--consumer', consumer],
    { ...process.env, TMPDIR: scratch, ...stubEnv(scratch) },
  );
  try {
    const code: number | null = await run.exit;
    expect(code, run.output()).toBe(0);
    const receipts: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith('slot-scratch-receipt-'));
    expect(receipts.length, 'default receipt holder missing: ' + run.output()).toBe(1);
    expect(existsSync(join(scratch, receipts[0]!, 'run-receipt.json')), 'receipt file missing').toBe(true);
    expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
  } finally {
    if (run.child.exitCode === null) run.child.kill('SIGKILL');
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);

// The run-gate-receipts-live consumer-route proof is deleted
// (selftest-reruns): a 4 s stub-claude drive to watch one TMPDIR holder; its
// committed-receipt replay in gate-receipts-live-replay.test.ts covers the
// artifact contract. Report names the dropped external-route check.

const spawnChild = (args: string[], env: NodeJS.ProcessEnv, stdin?: string): ChildRun => {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, args, { cwd: repoRoot, env });
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
  if (stdin !== undefined) {
    child.stdin.write(stdin);
    child.stdin.end();
  }
  const exit = new Promise<number | null>((resolveExit): void => {
    child.on('close', resolveExit);
  });
  return { child, exit, output: (): string => Buffer.concat(chunks).toString('utf8') };
};

const checkoutTempEntries = (): string[] => {
  const tempDir: string = join(repoRoot, '.temp');
  return existsSync(tempDir) ? readdirSync(tempDir).sort() : [];
};

const matches = (entry: string, prefixes: readonly string[] | undefined): boolean =>
  prefixes !== undefined && prefixes.some((prefix: string): boolean => entry.startsWith(prefix));

// Roots can live less than a poll interval, so entries are captured via
// fs.watch events plus a rescan after the child exits.
interface RootWatch {
  ownedSeen: Set<string>;
  keptSeen: Set<string>;
  finish(): Promise<void>;
}

const startRootWatch = (
  scratch: string,
  owned: readonly string[],
  kept: readonly string[] | undefined,
): RootWatch => {
  const ownedSeen = new Set<string>();
  const keptSeen = new Set<string>();
  const scanEntry = (entry: string): void => {
    if (matches(entry, kept)) keptSeen.add(entry);
    else if (matches(entry, owned)) ownedSeen.add(entry);
  };
  const watcher: FSWatcher = watch(scratch, (_event, filename): void => {
    if (typeof filename === 'string') scanEntry(filename);
  });
  const rescan = (): void => {
    for (const entry of readdirSync(scratch)) scanEntry(entry);
  };
  rescan();
  return {
    ownedSeen,
    keptSeen,
    async finish(): Promise<void> {
      // Inotify events queued while the child ran are delivered async; closing
      // immediately would drop a create+remove pair that never hit the queue.
      await Bun.sleep(150);
      rescan();
      await Bun.sleep(0);
      rescan();
      watcher.close();
    },
  };
};

for (const writer of writers) {
  test(
    writer.name + ' routes scratch through os.tmpdir()' + (writer.note ? ' [' + writer.note + ']' : ''),
    async () => {
      const scratch: string = makeScratch();
      const tempBefore: string[] = checkoutTempEntries();
      if (writer.prepare !== undefined) writer.prepare(scratch);
      const roots: RootWatch = startRootWatch(scratch, writer.prefixes, writer.kept);
      const args: readonly string[] = writer.argsFor !== undefined ? writer.argsFor(scratch) : writer.args!;
      const run: ChildRun = spawnChild(
        [...args],
        { ...process.env, TMPDIR: scratch, ...writer.env, ...(writer.envFor !== undefined ? writer.envFor(scratch) : {}) },
        writer.stdin,
      );
      try {
        const code: number | null = await run.exit;
        await roots.finish();
        const ownedSeen: Set<string> = roots.ownedSeen;
        const keptSeen: Set<string> = roots.keptSeen;
        const exitCodes: readonly number[] = writer.exitCodes ?? [0];
        expect(exitCodes, run.output()).toContain(code);
        if (writer.prefixes.length > 0) {
          expect(ownedSeen.size, 'no root matching ' + writer.prefixes.join(', ') + ' observed under the private TMPDIR: ' + run.output()).toBeGreaterThan(0);
        }
        for (const root of ownedSeen) {
          expect(existsSync(join(scratch, root)), 'writer root survived process exit: ' + root).toBe(false);
        }
        if (writer.requireKept === true) {
          expect(keptSeen.size, 'expected retained root matching ' + (writer.kept ?? []).join(', ') + ' under the private TMPDIR').toBeGreaterThan(0);
          for (const root of keptSeen) {
            expect(existsSync(join(scratch, root)), 'retained root missing after exit: ' + root).toBe(true);
          }
        }
        expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
      } finally {
        if (run.child.exitCode === null) run.child.kill('SIGKILL');
        rmSync(scratch, { recursive: true, force: true });
      }
    },
    writer.timeoutMs ?? (writer.name.startsWith('test-satellite-network-blueprint') ? 480000 : 180000),
  );
}
