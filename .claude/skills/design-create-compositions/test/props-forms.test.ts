// loader-props-forms (#749 item 3): type Props forms read like interface
// Props, unresolved named member types are never shape-rejected, and Props
// forms the loader cannot read surface props-unavailable — never a silent
// empty-Props pass. Runs the real check-candidate-bindings.js CLI.
import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';

const dir: string = join(import.meta.dir, 'props-forms-fixtures');
const cli: string = join(import.meta.dir, '..', 'scripts', 'check-candidate-bindings.js');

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

test('type Props components pass a correct binding and fail a binding to an absent prop', () => {
  const pass = run('composition-pass.json');
  expect(pass.stderr).toBe('');
  expect(blocking(pass)).toEqual([]);
  expect(pass.status, pass.stderr + pass.stdout).toBe(0);

  const misfit = run('composition-misfit.json');
  expect(misfit.stderr).toBe('');
  expect(blocking(misfit)).toEqual([
    'page1 benefits props-misfit discount design-create-compositions',
    'page1 intro props-misfit strap design-create-compositions',
  ]);
  expect(misfit.status, misfit.stderr + misfit.stdout).toBe(1);
});

test('a manifest-listed page ref the build cannot find is unresolved-ref', () => {
  const tmp: string = fs.mkdtempSync(join(os.tmpdir(), 'gate-reads-build-'));
  try {
    const writer: string = join(tmp, 'writer');
    fs.mkdirSync(writer);
    fs.writeFileSync(join(writer, 'home.md'), '---\nslug: home\nroute: /\n---\n\n<!-- section: hero -->\n- H1: Hello\n- Tekst: Body text here\n<!-- /section -->\n');
    fs.writeFileSync(join(writer, 'manifest.yaml'), 'units:\n  - unit_id: home\n    unit_type: page\n    path: home.md\n');
    const compositionPath: string = join(tmp, 'composition.json');
    fs.writeFileSync(compositionPath, JSON.stringify({
      $schema: 'composition-v1', pageType: 'CUSTOM', page: '/', slug: 'home',
      sections: [{
        order: 1, component: 'comp', shape: 'hero', content_source: 'hero',
        binding: {
          consumer_id: 'hero', sources: ['hero'], component: 'comp',
          props: { heading: { ref: 'hero#list-1' }, body: { ref: 'hero#list-2' } },
          shown: ['heading', 'body'],
        },
      }],
    }));
    const mapPath: string = join(tmp, 'component-map.json');
    fs.writeFileSync(mapPath, '{}');
    const result: SpawnSyncReturns<string> = spawnSync('bun', [cli, compositionPath, writer, mapPath, tmp, '-'], { encoding: 'utf8' });
    expect(result.status, result.stderr + result.stdout).toBe(1);
    expect(result.stdout).toContain('unresolved-ref');
    expect(result.stdout).toContain('hero#list-1');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Props forms the loader cannot read surface props-unavailable', () => {
  const result = run('composition-unreadable.json');
  expect(result.stderr).toBe('');
  expect(blocking(result)).toEqual([
    'page1 promo props-unavailable comp-intersect:unreadable design-create-compositions',
    'page1 promo-b props-unavailable comp-import:unreadable design-create-compositions',
    'page1 promo-c props-unavailable comp-extends:unreadable design-create-compositions',
  ]);
  expect(result.status, result.stderr + result.stdout).toBe(1);
});
