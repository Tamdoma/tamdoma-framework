import { expect, test } from 'bun:test';
import { cpSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const scriptsDir = join(import.meta.dir, '..', '..', '..', 'dev-create-pitch', 'scripts');

test('pitch motion-mount runner reports both failing fixture cases', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'pitch-mount-reporting-'));
  try {
    const script = join(scratch, 'verify-pitch-motion-mount.js');
    const fixtures = join(scratch, 'fixtures', 'pitch-motion-mount');
    cpSync(join(scriptsDir, 'verify-pitch-motion-mount.js'), script);
    cpSync(join(scriptsDir, 'fixtures', 'pitch-motion-mount'), fixtures, { recursive: true });
    const clean = spawnSync('node', [script, '--self-test'], { encoding: 'utf8' });
    expect(clean.status).toBe(0);

    renameSync(join(fixtures, 'pass'), join(fixtures, 'swap'));
    renameSync(join(fixtures, 'fail-no-mount'), join(fixtures, 'pass'));
    renameSync(join(fixtures, 'swap'), join(fixtures, 'fail-no-mount'));
    const seeded = spawnSync('node', [script, '--self-test'], { encoding: 'utf8' });
    expect(seeded.status).toBe(1);
    expect(seeded.stderr).toContain('pass');
    expect(seeded.stderr).toContain('fail-no-mount');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
