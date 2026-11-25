import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const runner = join(import.meta.dir, 'run-fixtures.ts');

const run = (fixtureRoot: string) =>
  spawnSync('bun', [runner], {
    encoding: 'utf8',
    env: { ...process.env, OFFER_PRIVACY_FIXTURE_ROOT: fixtureRoot },
  });

const mutate = (dir: string, fn: (fixture: Record<string, unknown>) => void): void => {
  const file = join(dir, 'fixture.json');
  const fixture = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  fn(fixture);
  writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
};

test('offer-privacy runner reports every failing case', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'offer-privacy-reporting-'));
  try {
    // One real case dir; duplicate it under two names so two cases can fail.
    for (const name of ['vendor-purpose-split-own', 'vendor-purpose-split-shared']) {
      cpSync(join(import.meta.dir, 'vendor-purpose-split'), join(scratch, name), { recursive: true });
    }
    expect(run(scratch).status).toBe(0);

    // Flip the expected split outcome: -own expects offer-b shared (it owns),
    // -shared expects offer-a own (its vendor declarations match the shared page).
    mutate(join(scratch, 'vendor-purpose-split-own'), (f) => {
      (f.privacy as Record<string, string>)['offer-b'] = 'shared';
    });
    mutate(join(scratch, 'vendor-purpose-split-shared'), (f) => {
      (f.privacy as Record<string, string>)['offer-a'] = 'own';
    });

    const res = run(scratch);
    const output = (res.stdout ?? '') + (res.stderr ?? '');
    expect(res.status).toBe(1);
    expect(output).toContain('[FAIL] vendor-purpose-split-own');
    expect(output).toContain('[FAIL] vendor-purpose-split-shared');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
