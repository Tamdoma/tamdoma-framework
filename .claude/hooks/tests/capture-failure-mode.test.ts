/**
 * capture-failure-mode Test
 *
 * review-B F5 round-3 proofs: the seven client-voice capture drivers keep
 * named failure evidence inside the caller's evidence holder and remove the
 * owned consumer/scratch trees when a real run fails.
 *
 * Each case spawns the real driver (bun <script>) under a private TMPDIR and
 * a private HOME, with PATH prefixed by a stub 'claude' that exits 1, so
 * launchSkillSession takes its real failure path ('claude exited 1') at the
 * first session. Two variants:
 *
 *   caller   --evidence-root <holder> with an unrelated sentinel file and a
 *            stale trust-store entry under the holder prefix: the exit is
 *            non-zero, the failure evidence lands inside the holder, the
 *            sentinel survives, the stale trust entry is gone, and no
 *            consumer trees remain under the holder or TMPDIR outside the
 *            kept set.
 *   default  no flag: the printed 'evidence root: <dir>' under TMPDIR
 *            becomes the failure holder (kept + printed), with consumer
 *            trees pruned inside it. Run on capture-verify.ts only: a
 *            driver's default differs from caller only in the one
 *            mkdtemp expression that names the root; the failure path
 *            after it is the one caller mode runs on every driver.
 *
 * createReplayConsumer refuses a dirty worktree before any allocation, so
 * when the checkout is dirty the same invocation proves the documented
 * refusal instead of the failure-evidence path (the dirty branch asserts the
 * refusal and skips evidence assertions).
 *
 * The checkout must not gain an entry: git status --porcelain --ignored is
 * snapshotted around every run.
 */

import { expect, test } from 'bun:test';
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const scriptsDir: string = '.claude/hooks/tests/fixtures/client-voice-spine/scripts';

interface CaptureSpec {
  name: string;
  script: string;
  args: readonly string[];
  // Kept evidence shape on failure: root entries matching failurePrefix
  // must hold requiredRel inside (the named case evidence), and every other
  // root entry must match allowedRootEntry.
  failurePrefix: RegExp;
  requiredRel: readonly RegExp[];
  allowedRootEntry: readonly RegExp[];
}

const SENTINEL = 'sentinel.txt';

const failureCase = (caseName: string, required: readonly string[]): CaptureSpec => ({
  name: '',
  script: '',
  args: [],
  failurePrefix: new RegExp('^failure-' + caseName + '-'),
  requiredRel: required.map((rel) => new RegExp('^failure-' + caseName + '-[^/]+/' + rel + '$')),
  allowedRootEntry: [new RegExp('^failure-' + caseName + '-'), new RegExp('^' + SENTINEL + '$')],
});

const VERIFY_CAPTURE: CaptureSpec = {
  name: 'capture-verify.ts --case record',
  script: scriptsDir + '/capture-verify.ts',
  args: ['--case', 'record'],
  failurePrefix: /^website$/,
  requiredRel: [/^website\/error\.txt$/],
  allowedRootEntry: [/^website$/, new RegExp('^' + SENTINEL + '$')],
};

const CAPTURES: readonly CaptureSpec[] = [
  {
    // landing records the partial run under failure-<case>-<ts>/<case>/; its
    // writeRecording holds recordSession output and artifacts only, so the
    // named evidence is the validated prep handoff.
    ...failureCase('stop', ['stop/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-stop-copy-prep-001\\.json']),
    name: 'capture-landing.ts --case stop',
    script: scriptsDir + '/capture-landing.ts',
    args: ['--case', 'stop'],
  },
  {
    // local's writeRecording IS the recording dir: scripts.json, meta.json
    // and snapshots/hashes.json sit at the failure dir root.
    ...failureCase('sab', ['scripts\\.json', 'meta\\.json', 'snapshots/hashes\\.json']),
    name: 'capture-local.ts --case sab',
    script: scriptsDir + '/capture-local.ts',
    args: ['--case', 'sab'],
  },
  {
    // research records under failure-<case>-<ts>/<case>/: scripts.json plus
    // the workspace artifacts written before the session failed.
    ...failureCase('build', ['build/scripts\\.json', 'build/artifacts/workspaces/website/orchestrator/handoffs/research-build-001\\.json']),
    name: 'capture-research.ts --case build',
    script: scriptsDir + '/capture-research.ts',
    args: ['--case', 'build'],
  },
  {
    // website's writeRecording adds scripts.json to the recorded tree.
    ...failureCase('stop', [
      'stop/scripts\\.json',
      'stop/artifacts/workspaces/website/orchestrator/handoffs/website-stop-prep-001\\.json',
    ]),
    name: 'capture-website.ts --case stop',
    script: scriptsDir + '/capture-website.ts',
    args: ['--case', 'stop'],
  },
  {
    ...failureCase('accept', ['consumer/.spec/', 'failure.json']),
    name: 'capture-stage-4-pitch.ts --case accept',
    script: scriptsDir + '/capture-stage-4-pitch.ts',
    args: ['--case', 'accept'],
    failurePrefix: /^accept-sonnet55-high$/,
    requiredRel: [/^accept-sonnet55-high\/failure\.json$/, /^accept-sonnet55-high\/consumer\/(\.spec|\.temp)(\/|$)/],
    allowedRootEntry: [/^accept-sonnet55-high$/, new RegExp('^' + SENTINEL + '$')],
  },
  {
    name: 'capture-review.ts --case record',
    script: scriptsDir + '/capture-review.ts',
    args: ['--case', 'record'],
    failurePrefix: /^failures$/,
    requiredRel: [/^failures\/[^/]+-website\/error\.txt$/],
    // The partial lane tree under record/<pin>/<lane>/ is kept evidence too.
    allowedRootEntry: [/^(failures|record)$/, new RegExp('^' + SENTINEL + '$')],
  },
  VERIFY_CAPTURE,
];

interface ChildRun {
  exit: Promise<number | null>;
  output(): string;
}

const spawnChild = (args: readonly string[], env: NodeJS.ProcessEnv): ChildRun => {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [...args], { cwd: repoRoot, env });
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
  return { exit: new Promise<number | null>((resolveExit): void => { child.on('close', resolveExit); }), output: (): string => Buffer.concat(chunks).toString('utf8') };
};

const gitStatus = (): string => execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: repoRoot, encoding: 'utf8' });

// Concurrent suite tests legitimately remove pre-existing ignored fixture
// trees (e.g. csp-spine/site), so equality is too strict: the contract is
// that THIS run adds no entry, not that the whole status is frozen.
const expectNoNewEntries = (before: string, name: string): void => {
  const beforeSet = new Set(before.split('\n').filter(Boolean));
  const gained = gitStatus().split('\n').filter((line) => line !== '' && !beforeSet.has(line));
  expect(gained, 'checkout gained entries during ' + name + ': ' + gained.join(' ')).toEqual([]);
};

const worktreeDirty = (): boolean =>
  execFileSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).trim() !== '';

const realBunCache = (): string => {
  const home: string = process.env.HOME ?? '';
  return home === '' ? '' : join(home, '.bun', 'install', 'cache');
};

interface PreparedRun {
  scratch: string;
  home: string;
  evidenceRoot: string;
  run: ChildRun;
}

// Private TMPDIR + private HOME + stub claude (exit 1). The bun install
// cache is shared read-only through BUN_INSTALL_CACHE_DIR so the consumer
// build can run 'bun install --frozen-lockfile' offline.
const prepareRun = (variant: 'caller' | 'default', spec: CaptureSpec): PreparedRun => {
  const scratch: string = mkdtempSync(join(process.env.TMPDIR ?? '/tmp', 'cfm-'));
  const home: string = join(scratch, 'home');
  mkdirSync(home, { recursive: true });
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'claude'), '#!/bin/sh\nexit 1\n');
  chmodSync(join(bin, 'claude'), 0o755);
  const evidenceRoot: string = join(scratch, 'holder');
  if (variant === 'caller') {
    mkdirSync(evidenceRoot, { recursive: true });
    writeFileSync(join(evidenceRoot, SENTINEL), 'unrelated caller evidence\n');
    writeFileSync(
      join(home, '.claude.json'),
      JSON.stringify({ projects: { [join(evidenceRoot, 'stale-consumer')]: {}, '/elsewhere/other': {} } }, null, 2) + '\n',
    );
  }
  const cache: string = realBunCache();
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HOME: home,
    TMPDIR: scratch,
    PATH: join(scratch, 'bin') + delimiter + (process.env.PATH ?? ''),
    ...(cache === '' ? {} : { BUN_INSTALL_CACHE_DIR: cache }),
  };
  const runArgs: readonly string[] = variant === 'caller' ? [...spec.args, '--evidence-root', evidenceRoot] : spec.args;
  const run: ChildRun = spawnChild([spec.script, ...runArgs], env);
  return { scratch, home, evidenceRoot, run };
};

// All paths under dir (files and dirs), relative, sorted.
const tree = (dir: string): string[] => {
  const out: string[] = [];
  const visit = (prefix: string): void => {
    for (const name of readdirSync(join(dir, prefix))) {
      const rel: string = prefix === '' ? name : prefix + '/' + name;
      out.push(rel);
      if (statSync(join(dir, rel)).isDirectory()) visit(rel);
    }
  };
  visit('');
  return out.sort();
};

const trustKeys = (home: string): string[] => {
  const store: string = join(home, '.claude.json');
  if (!existsSync(store)) return [];
  const data = JSON.parse(readFileSync(store, 'utf8')) as { projects?: Record<string, unknown> };
  return Object.keys(data.projects ?? {});
};

// Failure-evidence boundary assertions shared by both variants.
const expectKeptFailure = (spec: CaptureSpec, evidenceRoot: string, output: string, sentinelExpected: boolean): void => {
  expect(existsSync(evidenceRoot), 'evidence root missing: ' + output).toBe(true);
  const entries: string[] = readdirSync(evidenceRoot).sort();
  for (const entry of entries) {
    expect(
      spec.allowedRootEntry.some((allowed) => allowed.test(entry)),
      spec.name + ': unexpected entry under evidence root: ' + entry + ' (all: ' + entries.join(', ') + ')\n' + output,
    ).toBe(true);
  }
  const failureDirs: string[] = entries.filter((entry) => spec.failurePrefix.test(entry));
  expect(failureDirs.length, spec.name + ': no failure evidence under ' + evidenceRoot + ': ' + output).toBeGreaterThan(0);
  const paths: string[] = tree(evidenceRoot);
  for (const required of spec.requiredRel) {
    expect(paths.some((rel) => required.test(rel)), spec.name + ': missing kept evidence ' + required + ' in ' + paths.join(', ') + '\n' + output).toBe(true);
  }
  // No owned consumer/scratch trees outside the kept set: the case evidence
  // dirs (evidenceDir) are named <case>-<pin> and are cleaned by the driver,
  // and pitch reduces its consumer to .spec/.temp before keeping it.
  expect(
    paths.some((rel) => /consumer\/(node_modules|\.claude)(\/|$)/.test(rel)),
    spec.name + ': consumer tree leaked outside the kept set: ' + paths.join(', ') + '\n' + output,
  ).toBe(false);
  if (sentinelExpected) {
    expect(existsSync(join(evidenceRoot, SENTINEL)), spec.name + ': caller sentinel removed\n' + output).toBe(true);
  }
};

for (const spec of CAPTURES) {
  test(
    spec.name + ' keeps named failure evidence at the caller holder',
    async () => {
      const statusBefore: string = gitStatus();
      const dirty: boolean = worktreeDirty();
      const prepared: PreparedRun = prepareRun('caller', spec);
      try {
        const code: number | null = await prepared.run.exit;
        const output: string = prepared.run.output();
        expect(code, spec.name + ' must exit non-zero on a stub-claude failure:\n' + output).not.toBe(0);
        if (dirty) {
          expect(output, 'dirty-tree invocation must hit the documented refusal').toContain('dirty-worktree');
          expect(
            readdirSync(prepared.evidenceRoot).filter((entry) => spec.failurePrefix.test(entry)),
            'refusal allocated failure evidence',
          ).toEqual([]);
        } else {
          expect(output, spec.name + ': the stub claude must be the failure point:\n' + output).toContain('claude exited 1');
          expectKeptFailure(spec, prepared.evidenceRoot, output, true);
          // Trust entries scoped under the evidence root are removed.
          const keys: string[] = trustKeys(prepared.home);
          expect(keys.filter((key) => key.startsWith(prepared.evidenceRoot)), 'trust entries under the evidence root survived: ' + keys.join(', ')).toEqual([]);
        }
      } finally {
        // In finally so a run that dirties the checkout fails this test too,
        // not only the next one (bun:test expect failures do not abort).
        expectNoNewEntries(statusBefore, spec.name + ' caller run');
        rmSync(prepared.scratch, { recursive: true, force: true });
      }
    },
    480000,
  );
}

test(
  VERIFY_CAPTURE.name + ' names the default evidence root as the failure holder',
  async () => {
    const spec: CaptureSpec = VERIFY_CAPTURE;
    const statusBefore: string = gitStatus();
    const dirty: boolean = worktreeDirty();
    const prepared: PreparedRun = prepareRun('default', spec);
    try {
      const code: number | null = await prepared.run.exit;
      const output: string = prepared.run.output();
      expect(code, spec.name + ' must exit non-zero on a stub-claude failure:\n' + output).not.toBe(0);
      const rootMatch = /evidence root: (\/[^\s]+)/.exec(output);
      expect(rootMatch, spec.name + ': no printed evidence root:\n' + output).not.toBeNull();
      const evidenceRoot: string = rootMatch![1];
      expect(evidenceRoot.startsWith(prepared.scratch), spec.name + ': default root ' + evidenceRoot + ' escaped the private TMPDIR').toBe(true);
      if (dirty) {
        expect(output, 'dirty-tree invocation must hit the documented refusal').toContain('dirty-worktree');
      } else {
        expect(output, spec.name + ': the stub claude must be the failure point:\n' + output).toContain('claude exited 1');
        expect(existsSync(evidenceRoot), spec.name + ': default root must survive as the failure holder:\n' + output).toBe(true);
        expectKeptFailure(spec, evidenceRoot, output, false);
        const keys: string[] = trustKeys(prepared.home);
        expect(keys.filter((key) => key.startsWith(evidenceRoot)), 'trust entries under the default root survived: ' + keys.join(', ')).toEqual([]);
      }
    } finally {
      // In finally: same reasoning as the caller variant.
      expectNoNewEntries(statusBefore, spec.name + ' default run');
      rmSync(prepared.scratch, { recursive: true, force: true });
    }
  },
  480000,
);
