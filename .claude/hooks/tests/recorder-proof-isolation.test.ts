import { expect, test } from 'bun:test';
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { createLinkedRepo } from './harness/linked-repo';

const repoRoot: string = resolve(import.meta.dir, '../../..');

const gitStatus = (): string =>
  execFileSync('git', ['status', '--porcelain', '--ignored'], { cwd: repoRoot, encoding: 'utf8' });

// Concurrent tests may remove pre-existing ignored entries; the contract is
// only that this run adds none.
const expectNoNewEntries = (before: string): void => {
  const beforeSet = new Set(before.split('\n').filter(Boolean));
  const gained = gitStatus().split('\n').filter((line) => line !== '' && !beforeSet.has(line));
  expect(gained, 'checkout gained entries: ' + gained.join(' ')).toEqual([]);
};

function stubBin(dir: string, entries: Record<string, string>): string {
  mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(entries)) {
    const abs: string = join(dir, name);
    writeFileSync(abs, body);
    chmodSync(abs, 0o755);
  }
  return dir;
}

const STUB_CLAUSE_FAIL: string = '#!/bin/sh\necho stub-claude: refusing live session >&2\nexit 1\n';
const STUB_BUN_OK: string = '#!/bin/sh\nexit 0\n';

const DRIVER_REL: string = '.claude/workflow/scripts/record-mockup-bundle.ts';
const CONSUMER_LIB_REL: string = '.claude/workflow/scripts/lib/context-acceptance-consumer.ts';
const FIXTURE_REL: string = '.claude/hooks/tests/fixtures/mockup-bundle';
const NOTES_REL: string = FIXTURE_REL + '/developer-notes.txt';
const BLUEPRINT_REL: string = '.claude/workspaces/website/blueprints/local-business-website.md';

interface RecorderRepo {
  root: string;
  consumer: string;
  existing: string;
  readme: string;
  notes: string;
  blueprint: string;
  edited: string;
  blueprintText: string;
  cleanup(): void;
}

// One linked repo per recorder: the driver script and the consumer lib are
// real copies so their resolved ROOT and CONSUMER_ROOT stay inside the
// fixture, and .claude/skills is a real dir because the driver materializes
// probe skills into the consumer it archives from this repo. The
// mockup-bundle fixture is a real dir whose children stay links.
function prepareRecorderRepo(prefix: string, consumer: string, existing: string, edited: string): RecorderRepo {
  const repo = createLinkedRepo(prefix, {
    dirs: ['.claude', 'integrations'],
    links: ['node_modules'],
    realDirs: ['.claude/skills', FIXTURE_REL],
    realFiles: [DRIVER_REL, CONSUMER_LIB_REL, 'package.json', 'bun.lock', '.gitignore'],
    commit: true,
  });
  const root: string = repo.root;
  const lib: string = join(root, CONSUMER_LIB_REL);
  writeFileSync(lib, readFileSync(lib, 'utf8').replace(
    /export const CONSUMER_ROOT = [^;]+;/,
    'export const CONSUMER_ROOT = ' + JSON.stringify(consumer) + ';',
  ));
  // A recorded fixture file is a link to the live checkout; commit the
  // developer edit as real content and keep the untracked note out of
  // 'git status' so the driver's clean-worktree check passes.
  const readme: string = join(root, FIXTURE_REL, 'README.md');
  rmSync(readme);
  writeFileSync(readme, edited);
  const notes: string = join(root, NOTES_REL);
  writeFileSync(notes, 'untracked developer notes ' + prefix + '\n');
  writeFileSync(join(root, '.git/info/exclude'), NOTES_REL + '\n');
  execFileSync('git', ['add', '-A'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=Scratch Fixture', '-c', 'user.email=scratch@example.invalid', 'commit', '-qm', 'developer fixture edits'], { cwd: root });
  const blueprint: string = join(existing, BLUEPRINT_REL);
  const blueprintText: string = 'existing consumer blueprint ' + prefix + '\n';
  mkdirSync(resolve(blueprint, '..'), { recursive: true });
  writeFileSync(blueprint, blueprintText);
  return { root, consumer, existing, readme, notes, blueprint, edited, blueprintText, cleanup: (): void => repo.cleanup() };
}

test('overlapping recorder proofs stay isolated from each other and the live checkout', async () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'recorder-proof-isolation-'));
  const statusBefore: string = gitStatus();
  const savedTmpdir: string | undefined = process.env.TMPDIR;
  process.env.TMPDIR = scratch;
  try {
    // Both repos share this scratch as TMPDIR so disjoint mkdtemp targets
    // prove the runs never collide.
    const a: RecorderRepo = prepareRecorderRepo(
      'recorder-repo-a-', join(scratch, 'consumer-a'), join(scratch, 'existing-consumer-a'),
      'developer fixture edits a\n',
    );
    const b: RecorderRepo = prepareRecorderRepo(
      'recorder-repo-b-', join(scratch, 'consumer-b'), join(scratch, 'existing-consumer-b'),
      'developer fixture edits b\n',
    );
    try {
      const home: string = join(scratch, 'home');
      mkdirSync(home);
      writeFileSync(join(home, '.claude.json'), JSON.stringify({
        projects: {
          [a.consumer]: { hasTrustDialogAccepted: true },
          [b.consumer]: { hasTrustDialogAccepted: true },
        },
      }));
      const bin: string = stubBin(join(scratch, 'bin'), { claude: STUB_CLAUSE_FAIL, bun: STUB_BUN_OK });
      const env: NodeJS.ProcessEnv = {
        ...process.env,
        TMPDIR: scratch,
        HOME: home,
        PATH: bin + delimiter + (process.env.PATH ?? ''),
      };
      const run = (repo: RecorderRepo): Promise<{ code: number | null; output: string }> => {
        const child: ChildProcessWithoutNullStreams = spawn(process.execPath, [DRIVER_REL], { cwd: repo.root, env });
        const chunks: Buffer[] = [];
        child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
        child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
        return new Promise((resolveExit): void => {
          child.on('close', (code: number | null): void => resolveExit({ code, output: Buffer.concat(chunks).toString('utf8') }));
        });
      };
      const results: { code: number | null; output: string }[] = await Promise.all([run(a), run(b)]);
      for (const result of results) {
        expect(result.code, result.output).toBe(1);
        expect(result.output).toContain('claude exited 1');
      }

      for (const repo of [a, b]) {
        // Each run disposed only its own consumer and own mkdtemp scratch.
        expect(readdirSync(repo.consumer)).toEqual([]);
        expect(existsSync(join(repo.consumer, '.temp/mockup-bundle'))).toBe(false);
        // The committed fixture edit and the untracked note never left this
        // repo, and the untouched sibling consumer dir proves no stray
        // global writes.
        expect(readFileSync(repo.readme, 'utf8')).toBe(repo.edited);
        expect(existsSync(repo.notes)).toBe(true);
        expect(readFileSync(repo.blueprint, 'utf8')).toBe(repo.blueprintText);
      }
      expect(readdirSync(scratch).filter((entry) => entry.startsWith('mockup-bundle-'))).toEqual([]);
    } finally {
      a.cleanup();
      b.cleanup();
    }
  } finally {
    if (savedTmpdir === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = savedTmpdir;
    rmSync(scratch, { recursive: true, force: true });
  }
  expectNoNewEntries(statusBefore);
}, 180000);
