/**
 * geo-surface-projection (composition-contract-by-prop, criterion 2): the
 * one-geo-surface rule counts a section whose binding.props carries a
 * projection-bound prop. A page holding a service-area-grid role section
 * plus such a section halts GEO_SURFACE_MULTIPLE; a page holding only the
 * projection-bound section passes. Spawns the real composition-rules
 * verifier, which is the executable copy of contracts.md Rule 18 and the
 * command CI enforces.
 *
 * RED before implementation: validateGeoSurface reads roles and
 * dataSource.projection only, so the negative fixture passes where the
 * criterion requires the halt (and its case is absent from the verifier's
 * list, so no PASS line prints).
 */
import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const verifier = join(
  import.meta.dir,
  '..', '..', 'skills', 'design-create-compositions', 'scripts', 'verify-composition-rules-fixtures.js',
);

function run(): { status: number; output: string } {
  const proc = spawnSync('bun', [verifier], { encoding: 'utf8' });
  return { status: proc.status ?? 1, output: proc.stdout + proc.stderr };
}

test('grid role plus projection-bound prop is two geo surfaces', () => {
  const { output } = run();
  expect(output).toContain('PASS geo-surface-projection-negative');
  expect(output).not.toContain('FAIL geo-surface-projection-negative');
});

test('one projection-bound prop section alone is one geo surface', () => {
  const { output } = run();
  expect(output).toContain('PASS geo-surface-projection-positive');
  expect(output).not.toContain('FAIL geo-surface-projection-positive');
});
