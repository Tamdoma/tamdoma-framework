import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const runner = join(import.meta.dir, 'run-fixtures.ts');

const run = (fixtureRoot: string) =>
  spawnSync('bun', [runner], {
    encoding: 'utf8',
    env: { ...process.env, OFFER_SCOPING_FIXTURE_ROOT: fixtureRoot },
  });

const mutate = (dir: string, fn: (fixture: Record<string, unknown>) => void): void => {
  const file = join(dir, 'fixture.json');
  const fixture = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  fn(fixture);
  writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
};

test('offer-scoping runner reports every failing case', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'offer-scoping-reporting-'));
  try {
    for (const name of ['two-offer-chain', 'two-offer-media', 'unbound-parity']) {
      cpSync(join(import.meta.dir, name), join(scratch, name), { recursive: true });
    }
    expect(run(scratch).status).toBe(0);

    // Append a third leg duplicating offer-a's slug: its reserveOffer collides.
    const dup = {
      slug: 'offer-a',
      variants: ['a'],
      intakePath: '/.spec/shared/business/integrations/offers/offer-a/form-access-key.txt',
      reservedAt: '2026-11-01T09:00:00Z',
    };
    for (const name of ['two-offer-chain', 'two-offer-media']) {
      mutate(join(scratch, name), (f) => {
        (f.offers as Array<typeof dup>).push({ ...dup });
      });
    }

    const res = run(scratch);
    const output = (res.stdout ?? '') + (res.stderr ?? '');
    expect(res.status).toBe(1);
    expect(output).toContain('[FAIL] two-offer-chain');
    expect(output).toContain('[FAIL] two-offer-media');
    expect(output).toContain('[PASS] unbound-parity');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
