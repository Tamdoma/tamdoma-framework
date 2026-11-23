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
export const buildArgv = (): string[] => [];
export const launchSkillSession = (): never => { throw new Error('unexpected session launch'); };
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
  write(path.join(root, 'preload.ts'), `
import { mock } from 'bun:test';
mock.module('node:child_process', () => ({
  execFileSync: (): string => '0'.repeat(40),
  spawnSync: (): { status: number; stdout: string; stderr: string } => ({ status: 0, stdout: '', stderr: '' }),
}));
`);
  return root;
}

function runCapture(root: string, env: Record<string, string>): { exitCode: number; stderr: string } {
  const run = Bun.spawnSync({
    cmd: [process.execPath, '--preload', path.join(root, 'preload.ts'), path.join(root, fixtureRel, 'scripts/capture.ts')],
    cwd: root,
    env: { SITE_REVIEW_CASE: 'acceptable', ...env },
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
