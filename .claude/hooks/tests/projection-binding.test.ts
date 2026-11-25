/**
 * projection-binding (composition-contract-by-prop, criterion 1): a writer
 * section whose collection prop binds a page-plan projection passes the
 * finalize candidate-binding gate, and the same prop carrying `projection`
 * beside `ref` or `literal` is refused with binding-invalid naming the
 * section and prop. Runs the real check-candidate-bindings.js CLI over
 * fixtures/projection-binding/.
 *
 * RED before implementation: checkBinding judges the projection-bound prop
 * as writer copy today — the pass case fails blank-shown on `items` (the
 * kind resolves to no writer value) and neither dual-key case fails at all
 * (propBinding's ref branch shadows the projection, and the literal branch
 * parses but the pair is not refused).
 */
import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { join } from 'node:path';

const dir: string = join(import.meta.dir, 'fixtures', 'projection-binding');
const cli: string = join(
  import.meta.dir,
  '..', '..', 'skills', 'design-create-compositions', 'scripts', 'check-candidate-bindings.js',
);

function run(composition: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    cli,
    join(dir, composition),
    join(dir, 'writer'),
    join(dir, 'component-map.json'),
    dir,
    '-',
    '--component-root', dir,
  ], { encoding: 'utf8' });
}

function blocking(result: SpawnSyncReturns<string>): string[] {
  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('EVIDENCE '))
    .sort();
}

test('writer framing plus projection-bound items passes the binding gate', () => {
  const pass = run('composition-pass.json');
  expect(pass.stderr).toBe('');
  expect(blocking(pass)).toEqual([]);
  expect(pass.status, pass.stderr + pass.stdout).toBe(0);
});

test('projection beside ref is refused naming the section and prop', () => {
  const dual = run('composition-dual-ref.json');
  expect(dual.stderr).toBe('');
  expect(blocking(dual)).toEqual([
    'locations/alden area binding-invalid items design-create-compositions',
  ]);
  expect(dual.status, dual.stderr + dual.stdout).toBe(1);
});

test('projection beside literal is refused naming the section and prop', () => {
  const dual = run('composition-dual-literal.json');
  expect(dual.stderr).toBe('');
  expect(blocking(dual)).toEqual([
    'locations/alden area binding-invalid items design-create-compositions',
  ]);
  expect(dual.status, dual.stderr + dual.stdout).toBe(1);
});
