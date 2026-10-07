import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const happy: string = join(import.meta.dir, 'fixtures/composition-spine/happy');
const resolver: string = join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');

for (const unit of ['about', 'plumbing-repair']) {
  test(`explicit SECONDARY cannot also assign ${unit} to a composition`, (): void => {
    const dir: string = mkdtempSync(join(tmpdir(), 'family-secondary-'));
    try {
      const secondary: string = join(dir, 'secondary.txt');
      writeFileSync(secondary, 'privacy\n' + unit + '\n');
      const proc: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
        'bun', resolver, 'check', '--compositions', join(happy, 'compositions'),
        '--writer-manifest', join(happy, 'writer-manifest.yaml'), '--secondary', secondary,
      ], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
      expect(proc.exitCode).toBe(1);
      const errors: { error: string; unit: string; producer: string }[] = JSON.parse(proc.stdout.toString());
      expect(errors.map((error) => [error.error, error.unit, error.producer])).toEqual([
        ['SECONDARY_AND_COMPOSITION', unit, 'planner'],
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
