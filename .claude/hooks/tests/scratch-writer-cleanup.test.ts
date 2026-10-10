import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

interface WriterCase {
  file: string;
  filter: string;
  prefix: string;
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
    file: '.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts',
    filter: 'concurrent ledger writes keep valid JSON on Windows',
    prefix: 'ledger-',
  },
  {
    file: '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts',
    filter: 'writeJsonAtomic preserves formatted JSON output',
    prefix: 'dev-cf-workers-deploy-',
  },
  {
    file: '.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts',
    filter: 'doctor emits four-class readiness without secret values',
    prefix: 'dev-cf-workers-setup-',
  },
  {
    file: '.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts',
    filter: 'gate wiring: buildAtCommit builds each recorded commit in its own worktree',
    prefix: 'gate-build-at-commit-',
  },
  {
    file: '.claude/skills/dev-render-satellite/test/run-render-sites.test.ts',
    filter: 'unlisted Bun halts RENDERER_RUNTIME_UNTESTED naming both',
    prefix: 'render-sites-tests-',
  },
];

for (const writer of writers) {
  test(`${writer.file} removes its scratch root before process exit`, () => {
    const scratch: string = mkdtempSync(join(tmpdir(), 'scratch-writer-cleanup-'));
    try {
      const child: SpawnSyncReturns<string> = spawnSync(
        process.execPath,
        ['test', './' + writer.file, '-t', writer.filter],
        { cwd: repoRoot, env: { ...process.env, TMPDIR: scratch }, encoding: 'utf8' },
      );
      expect(child.status, child.stdout + child.stderr).toBe(0);
      const leftovers: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith(writer.prefix));
      expect(leftovers, child.stdout + child.stderr).toEqual([]);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 30000);
}
