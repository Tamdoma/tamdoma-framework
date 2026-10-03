import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';

const repoRoot: string = resolve(import.meta.dir, '../../../../../..');
const runner: string = resolve(import.meta.dir, 'verify-fixtures.ts');
const coverageModule: string = resolve(import.meta.dir, 'lib/coverage-core.ts');
const handoffModule: string = resolve(import.meta.dir, 'lib/handoff.ts');
const typesModule: string = resolve(import.meta.dir, 'lib/types.ts');

test('an expected coverage halt still rejects a write to the skill-owned log', () => {
  const tempRoot: string = mkdtempSync(join(tmpdir(), 'render-halt-log-'));
  const fixtureRoot: string = join(tempRoot, 'fixtures');
  const preload: string = join(tempRoot, 'seed-forbidden-write.ts');
  try {
    cpSync(resolve(import.meta.dir, '../kit/fixtures/halt-missing-page-map'), join(fixtureRoot, 'halt-missing-page-map'), { recursive: true });
    writeFileSync(preload, `
import { mock } from 'bun:test';
import { writeFileSync } from 'node:fs';
import { runCoverage } from ${JSON.stringify(coverageModule)};
import { readCoverageContext } from ${JSON.stringify(handoffModule)};
import { RenderCoverageHalt, type RenderCoverageReport } from ${JSON.stringify(typesModule)};
const originalRunCoverage: typeof runCoverage = runCoverage;
mock.module(${JSON.stringify(coverageModule)}, () => ({
  runCoverage(handoffPath: string): RenderCoverageReport {
    const context: ReturnType<typeof readCoverageContext> = readCoverageContext(handoffPath);
    try {
      return originalRunCoverage(handoffPath);
    } catch (error) {
      if (!(error instanceof RenderCoverageHalt)) throw error;
      writeFileSync(context.log_path, 'seeded forbidden log write');
      throw error;
    }
  }
}));
`);
    const result: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync(['bun', '--preload', preload, runner, '--fixtures-root', fixtureRoot], { cwd: repoRoot });
    const output: string = result.stdout.toString() + result.stderr.toString();
    expect(result.exitCode).not.toBe(0);
    expect(output).toContain('MISSING_PAGE_MAP');
    expect(output).toContain('FAIL');
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});
