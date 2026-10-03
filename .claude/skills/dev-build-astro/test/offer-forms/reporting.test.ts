import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const runner = join(import.meta.dir, 'run-fixtures.ts');

const run = (fixtureRoot: string) =>
  spawnSync('bun', [runner], {
    encoding: 'utf8',
    env: { ...process.env, OFFER_FORMS_FIXTURE_ROOT: fixtureRoot },
  });

const mutate = (dir: string, fn: (fixture: Record<string, unknown>) => void): void => {
  const file = join(dir, 'fixture.json');
  const fixture = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  fn(fixture);
  writeFileSync(file, JSON.stringify(fixture, null, 2) + '\n');
};

test('offer-forms runner reports every failing case', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'offer-forms-reporting-'));
  try {
    for (const name of ['missing-intake', 'two-offer-actions']) {
      cpSync(join(import.meta.dir, name), join(scratch, name), { recursive: true });
    }
    expect(run(scratch).status).toBe(0);

    // Drop each case's intake seed for one leg: wiring halts where the runner
    // expects success (or a halt on a different slug).
    mutate(join(scratch, 'missing-intake'), (f) => {
      delete (f.seeds as Record<string, string>)['spec/shared/business/integrations/offers/offer-a/form-access-key.txt'];
    });
    mutate(join(scratch, 'two-offer-actions'), (f) => {
      delete (f.seeds as Record<string, string>)['spec/shared/business/integrations/offers/offer-b/form-access-key.txt'];
    });

    const res = run(scratch);
    const output = (res.stdout ?? '') + (res.stderr ?? '');
    expect(res.status).toBe(1);
    expect(output).toContain('[FAIL] missing-intake');
    expect(output).toContain('[FAIL] two-offer-actions');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
