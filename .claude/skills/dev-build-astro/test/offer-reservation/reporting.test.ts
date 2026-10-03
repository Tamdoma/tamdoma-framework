import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const runner = join(import.meta.dir, 'run-fixtures.ts');

const run = (fixtureRoot: string) =>
  spawnSync('bun', [runner], {
    encoding: 'utf8',
    env: { ...process.env, OFFER_RESERVATION_FIXTURE_ROOT: fixtureRoot },
  });

const mutate = (dir: string, fn: (fixture: Record<string, unknown>) => void): void => {
  const file = join(dir, 'fixture.json');
  const fixture = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  fn(fixture);
  writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
};

test('offer-reservation runner reports every failing case', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'offer-reservation-reporting-'));
  try {
    for (const name of ['clean-reservation', 'endpoint-collision', 'route-collision', 'slug-collision']) {
      cpSync(join(import.meta.dir, name), join(scratch, name), { recursive: true });
    }
    expect(run(scratch).status).toBe(0);

    // Wrong expected entries in the ok case; wrong expected code in the halt case.
    mutate(join(scratch, 'clean-reservation'), (f) => {
      ((f.expect as { offers: Array<{ form_entries: string[] }> }).offers[1]).form_entries = ['wrong'];
    });
    mutate(join(scratch, 'endpoint-collision'), (f) => {
      (f.expect as { messageIncludes: string }).messageIncludes = 'OFFER_FOLDER_COLLISION';
    });

    const res = run(scratch);
    const output = (res.stdout ?? '') + (res.stderr ?? '');
    expect(res.status).toBe(1);
    expect(output).toContain('[FAIL] clean-reservation');
    expect(output).toContain('[FAIL] endpoint-collision');
    expect(output).toContain('[PASS] slug-collision');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
