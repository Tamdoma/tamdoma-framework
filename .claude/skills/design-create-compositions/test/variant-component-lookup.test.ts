import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { join, resolve } from 'node:path';

const ROOT: string = resolve(import.meta.dir, '../../../..');
const CASE: string = join(import.meta.dir, 'action-check-fixtures', 'cases', 'image-variant');
const CLI: string = join(ROOT, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js');

function run(composition: string, componentMap: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    CLI,
    join(CASE, composition),
    join(CASE, 'writer'),
    join(CASE, componentMap),
    CASE,
    '-',
    '--component-root', CASE,
  ], { cwd: ROOT, encoding: 'utf8' });
}

test('an image-variant section binds a prop only the variant has', () => {
  const result: SpawnSyncReturns<string> = run('composition.json', 'component-map.json');
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
  expect(result.stdout).toBe('');
});

test('a prop neither the base nor the variant has fails props-misfit', () => {
  const result: SpawnSyncReturns<string> = run('composition-bad.json', 'component-map.json');
  expect(result.stderr).toBe('');
  expect(result.status).toBe(1);
  expect(result.stdout.trim()).toBe('page1 hero props-misfit bogus design-create-compositions');
});

test('a variant whose file is missing yields props-unavailable with no base fallback', () => {
  const result: SpawnSyncReturns<string> = run('composition-missing-file.json', 'component-map-missing-file.json');
  expect(result.stderr).toBe('');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain('props-unavailable');
});
