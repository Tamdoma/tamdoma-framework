import { expect, test } from 'bun:test';
import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const sharedConsumer: string = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';

test('overlapping recorder proofs preserve existing consumer and developer fixture files', async () => {
  const scratch: string = mkdtempSync(join(tmpdir(), 'recorder-proof-isolation-'));
  try {
    const repo: string = join(scratch, 'repo');
    mkdirSync(repo);
    cpSync(join(repoRoot, '.claude'), join(repo, '.claude'), {
      recursive: true,
      filter: (source: string): boolean => basename(source) !== '.env' && !basename(source).startsWith('.env.'),
    });
    cpSync(join(repoRoot, 'integrations'), join(repo, 'integrations'), { recursive: true });
    for (const file of ['.gitignore', 'package.json', 'bun.lock']) {
      cpSync(join(repoRoot, file), join(repo, file));
    }
    symlinkSync(join(repoRoot, 'node_modules'), join(repo, 'node_modules'), 'dir');
    const consumer: string = join(scratch, 'existing-consumer');
    const blueprint: string = join(consumer, '.claude/workspaces/website/blueprints/local-business-website.md');
    mkdirSync(resolve(blueprint, '..'), { recursive: true });
    writeFileSync(blueprint, 'existing consumer blueprint\n');
    // Bind the existing fixed-path references to this disposable fixture.
    for (const rel of ['.claude/workflow/scripts/lib/context-acceptance-consumer.ts', '.claude/hooks/tests/driver-failure-mode.test.ts']) {
      const file: string = join(repo, rel);
      writeFileSync(file, readFileSync(file, 'utf8').replaceAll(sharedConsumer, consumer));
    }
    execFileSync('git', ['init', '-q', repo]);
    const fixture: string = '.claude/hooks/tests/fixtures/mockup-bundle';
    execFileSync('git', ['add', fixture], { cwd: repo });
    execFileSync('git', ['-c', 'user.name=Scratch Fixture', '-c', 'user.email=scratch@example.invalid', 'commit', '-qm', 'fixture'], { cwd: repo });
    const readme: string = join(repo, fixture, 'README.md');
    const notes: string = join(repo, fixture, 'developer-notes.txt');
    writeFileSync(readme, 'developer fixture edits\n');
    writeFileSync(notes, 'untracked developer notes\n');
    const run = (): Promise<{ code: number | null; output: string }> => {
      const child: ChildProcessWithoutNullStreams = spawn(
        process.execPath,
        ['test', './.claude/hooks/tests/driver-failure-mode.test.ts', '-t', 'record-mockup-bundle.ts:'],
        { cwd: repo, env: { ...process.env, TMPDIR: scratch } },
      );
      const chunks: Buffer[] = [];
      child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
      child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
      return new Promise((resolveExit): void => {
        child.on('close', (code: number | null): void => resolveExit({ code, output: Buffer.concat(chunks).toString('utf8') }));
      });
    };
    const results: { code: number | null; output: string }[] = await Promise.all([run(), run()]);
    expect(readFileSync(readme, 'utf8')).toBe('developer fixture edits\n');
    expect(existsSync(notes)).toBe(true);
    expect(readFileSync(blueprint, 'utf8')).toBe('existing consumer blueprint\n');
    for (const result of results) expect(result.code, result.output).toBe(0);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 180000);
