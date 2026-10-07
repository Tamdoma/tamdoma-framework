import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';

const repoRoot: string = resolve(import.meta.dir, '../../..');
const happy: string = join(import.meta.dir, 'fixtures/composition-spine/happy');
const resolver: string = join(repoRoot, '.claude/skills/_shared/scripts/family-membership.ts');

for (const unit of ['plumbing-repair', 'about', 'privacy']) {
  for (const status of ['complete', 'pending']) {
    test(`assignment rejects missing ${unit} writer artifact with status ${status}`, (): void => {
      const dir: string = mkdtempSync(join(tmpdir(), 'family-artifact-'));
      try {
        cpSync(happy, dir, { recursive: true });
        rmSync(join(dir, 'content', unit + '.md'));
        const manifest: string = join(dir, 'writer-manifest.yaml');
        writeFileSync(manifest, readFileSync(manifest, 'utf8').replaceAll('status: complete', 'status: ' + status));
        const proc: ReturnType<typeof Bun.spawnSync> = Bun.spawnSync([
          'bun', resolver, 'check', '--compositions', join(dir, 'compositions'),
          '--writer-manifest', manifest, '--secondary', join(dir, 'secondary.txt'),
        ], { cwd: repoRoot, stdout: 'pipe', stderr: 'pipe' });
        expect(proc.exitCode).toBe(1);
        const errors: { error: string; unit: string; producer: string }[] = JSON.parse(proc.stdout.toString());
        expect(errors.map((error) => [error.error, error.unit, error.producer])).toEqual([
          ['UNIT_NO_ARTIFACT', unit, 'writer'],
        ]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });
  }
}
