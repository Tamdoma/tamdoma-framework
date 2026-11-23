import { afterEach, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const fixtureRel: string = '.claude/hooks/tests/fixtures/finished-site-review';
const repo: string = path.resolve(import.meta.dir, '../../..');
const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function write(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function fixture(): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-capture-'));
  roots.push(root);
  const driver: string = path.join(fixtureRel, 'scripts/capture.ts');
  const source: string = fs.readFileSync(path.join(repo, driver), 'utf8');
  const relocated: string = source.replace(/^const CONSUMER = '[^']+';/m,
    `const CONSUMER = ${JSON.stringify(path.join(root, 'consumer'))};`);
  expect(relocated).not.toBe(source);
  write(path.join(root, driver), relocated);
  fs.symlinkSync(path.join(repo, '.claude/skills'), path.join(root, '.claude/skills'));
  write(path.join(root, '.claude/workflow/scripts/lib/session-trace.ts'), `
import * as fs from 'node:fs';
import * as path from 'node:path';
export async function launchSkillSession(): Promise<never> {
  fs.appendFileSync(path.join(process.cwd(), 'launches'), 'attempt\\n');
  throw new Error('session-trace: session fixture made 1 Skill call(s) but none produced a dispatch receipt');
}
export const checkChildTier = (): { pass: boolean } => ({ pass: true });
`);
  write(path.join(root, '.claude/workflow/scripts/lib/context-acceptance-consumer.ts'), `
export function createAcceptanceConsumer({ consumerRoot }: { consumerRoot: string }): { root: string; dispose: () => void } {
  return { root: consumerRoot, dispose: () => {} };
}
`);
  write(path.join(root, '.claude/hooks/infrastructure/frontmatter-utils.ts'), `
export const extractFrontmatter = (): { model: string; effort: string } => ({ model: 'claude-opus-5-5', effort: 'medium' });
`);
  for (const file of [
    '.claude/hooks/scripts/validate-handoff.ts',
    '.claude/skills/_shared/scripts/inject-context.ts',
    '.claude/skills/_shared/scripts/gate-repairs.ts',
    '.claude/skills/test-verify/scripts/run-site-capture.ts',
  ]) write(path.join(root, 'consumer', file), '');
  const claude: string = path.join(root, 'bin/claude');
  write(claude, '#!/bin/sh\n[ "$1" = --version ] || exit 1\nprintf "fixture\\n"\n');
  fs.chmodSync(claude, 0o755);
  for (const args of [['init', '-q'], ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test',
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '--allow-empty', '-m', 'Fixture']]) {
    const git = Bun.spawnSync({ cmd: ['git', ...args], cwd: root });
    expect(git.exitCode, git.stderr.toString()).toBe(0);
  }
  return root;
}

function runCapture(root: string, env: Record<string, string>): { exitCode: number; stderr: string } {
  const run = Bun.spawnSync({
    cmd: [process.execPath, path.join(root, fixtureRel, 'scripts/capture.ts')],
    cwd: root,
    env: { PATH: [path.join(root, 'bin'), path.dirname(process.execPath), process.env.PATH].join(path.delimiter),
      SITE_REVIEW_CASE: 'acceptable', ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { exitCode: run.exitCode, stderr: run.stderr.toString() };
}

test('an orphaned run cannot replace an existing recording', () => {
  const root: string = fixture();
  const log: string = path.join(root, fixtureRel, 'recordings/review-acceptable/log.md');
  const orphan: string = path.join(root, 'orphan');
  write(log, 'completed recording');
  write(path.join(orphan, 'parent.jsonl'), '{}\n');
  write(path.join(orphan, 'subagents/agent-review.jsonl'), '{}\n');
  write(path.join(orphan, 'run/_variant-review/findings.json'), '{}');
  write(path.join(orphan, 'run/site-review/site-review.json'), '{}');

  const run = runCapture(root, { SITE_REVIEW_SALVAGE: orphan });

  expect(fs.existsSync(log)).toBe(true);
  expect(fs.readFileSync(log, 'utf8')).toBe('completed recording');
  expect(run.exitCode, run.stderr).toBe(1);
});

test('a denied dispatch uses one reserved launch', () => {
  const root: string = fixture();
  const attempts: string = path.join(root, 'launches');

  const denied = runCapture(root, { AKROGON_SESSIONS: '1' });

  expect(denied.exitCode, denied.stderr).toBe(1);
  expect(fs.existsSync(attempts), denied.stderr).toBe(true);
  expect(fs.readFileSync(attempts, 'utf8')).toBe('attempt\n');
  fs.rmSync(attempts);

  const unreserved = runCapture(root, {});

  expect(unreserved.exitCode, unreserved.stderr).toBe(1);
  expect(fs.existsSync(attempts)).toBe(false);
});
