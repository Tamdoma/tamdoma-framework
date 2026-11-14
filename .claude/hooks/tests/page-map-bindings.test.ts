/**
 * page-map-bindings.test.ts
 *
 * Leaf block-changes criteria 4 and 5: the kit page-map writer refuses a
 * duplicate-route pair owned by different pages, and the writer's inline
 * trailing-slash rule agrees with the shared _shared/scripts/route-key.ts.
 *
 * - Criterion 5 (parity): the sameRouteKey the writer carries inline and the
 *   shared routeKey() must agree on /a vs /a/ (equal), / vs // (equal), and
 *   /A vs /a or /a.html vs /a (not equal). The writer is copied into client
 *   sites, so it cannot import the shared module; this test pins the two
 *   implementations to the same cases.
 * - Criterion 4 (collision): writePageMap throws PAGE_MAP_BINDINGS_INVALID
 *   when two bindings share a route after trailing slashes are stripped and
 *   belong to different owners, naming both routes, sources and data files.
 *   One owner means the same src/pages file in sources and at most one
 *   non-null unit_id: a status page bound once by its batch and once by
 *   finalize passes; two members served by one family route file both carry
 *   unit ids and fail. A real astro build of a fixture with such a pair
 *   exits non-zero.
 */

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

// Imported inside the parity test so a missing module fails only that test
// while the writer tests still run.
const sharedRouteKey = async (): Promise<(route: string) => string> =>
  (await import('../../skills/_shared/scripts/route-key')).routeKey;

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const KIT_WRITER: string = path.join(repoRoot, '.claude/skills/dev-build-astro/kit/pattern-page-map-writer.cjs');
const ASTRO_MJS: string = path.join(repoRoot, 'node_modules/astro/bin/astro.mjs');

interface Binding {
  route: string;
  unit_id: string | null;
  data_file: string | null;
  template: string | null;
  sources: string[];
}
interface WritePageMap {
  (projectRoot: string): string;
  readBindings(projectRoot: string): Binding[];
  routeKey(route: string): string;
}
const writePageMap: WritePageMap = require(KIT_WRITER);

const tmpDirs: string[] = [];
afterAll(() => {
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function projectWith(bindings: Binding[]): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'page-map-'));
  tmpDirs.push(root);
  fs.writeFileSync(path.join(root, '.page-bindings.json'), JSON.stringify(bindings));
  return root;
}

describe('criterion 5: one trailing-slash rule', () => {
  const CASES: readonly { left: string; right: string; equal: boolean }[] = [
    { left: '/a', right: '/a/', equal: true },
    { left: '/', right: '//', equal: true },
    { left: '/A', right: '/a', equal: false },
    { left: '/a.html', right: '/a', equal: false },
    { left: '/a/index', right: '/a', equal: false },
  ];

  test('the shared routeKey and the writer inline key agree on every case', async () => {
    const routeKey: (route: string) => string = await sharedRouteKey();
    for (const c of CASES) {
      expect(
        routeKey(c.left) === routeKey(c.right),
        `shared routeKey on ${c.left} vs ${c.right}`,
      ).toBe(c.equal);
      expect(
        writePageMap.routeKey(c.left) === writePageMap.routeKey(c.right),
        `writer routeKey on ${c.left} vs ${c.right}`,
      ).toBe(c.equal);
    }
  });
});

describe('criterion 4: different owners sharing a route throw', () => {
  const staticAbout: Binding = {
    route: '/about', unit_id: null, data_file: 'src/data/pages/about.json',
    template: 'src/layouts/Base.astro', sources: ['src/pages/about.astro', 'src/data/pages/about.json'],
  };
  const restAbout: Binding = {
    route: '/about/', unit_id: 'about-us', data_file: 'src/data/pages/about-us.json',
    template: null, sources: ['src/pages/[...about].astro', 'src/data/pages/about-us.json'],
  };

  test('a static page and a rest member on one route throw naming routes, sources and data files', () => {
    const root: string = projectWith([staticAbout, restAbout]);
    let thrown: Error | undefined;
    try {
      writePageMap(root);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown, 'writePageMap must throw').toBeDefined();
    expect(thrown!.message).toContain('PAGE_MAP_BINDINGS_INVALID');
    expect(thrown!.message).toContain('/about/');
    expect(thrown!.message).toMatch(/\/about(?![\w/])/);
    expect(thrown!.message).toContain('src/pages/about.astro');
    expect(thrown!.message).toContain('src/pages/[...about].astro');
    expect(thrown!.message).toContain('src/data/pages/about.json');
    expect(thrown!.message).toContain('src/data/pages/about-us.json');
  });

  test('two family members served by one route file on one route throw', () => {
    const member = (id: string): Binding => ({
      route: '/bed-bugs', unit_id: id, data_file: `src/data/pages/${id}.json`,
      template: null, sources: ['src/pages/[...service].astro', `src/data/pages/${id}.json`],
    });
    const root: string = projectWith([member('bed-bugs-a'), member('bed-bugs-b')]);
    expect(() => writePageMap(root)).toThrow(/PAGE_MAP_BINDINGS_INVALID/);
  });

  test('one owner: same src/pages file and at most one non-null unit_id passes', () => {
    const batch: Binding = {
      route: '/thank-you', unit_id: 'thank-you', data_file: 'src/data/pages/thank-you.json',
      template: null, sources: ['src/pages/thank-you.astro', 'src/data/pages/thank-you.json'],
    };
    const finalize: Binding = {
      route: '/thank-you/', unit_id: null, data_file: null,
      template: null, sources: ['src/pages/thank-you.astro'],
    };
    const root: string = projectWith([batch, finalize]);
    const mapPath: string = writePageMap(root);
    const map: Binding[] = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
    expect(map).toHaveLength(2);
  });
});

describe('criterion 4: astro build exits non-zero on a colliding pair', () => {
  test('a real astro build of a fixture with a colliding pair exits non-zero', () => {
    const project: string = fs.mkdtempSync(path.join(os.tmpdir(), 'page-map-build-'));
    tmpDirs.push(project);
    fs.mkdirSync(path.join(project, 'src/pages'), { recursive: true });
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(project, 'node_modules'));
    fs.writeFileSync(path.join(project, 'src/pages/about.astro'), '<html><body>about</body></html>\n');
    fs.writeFileSync(path.join(project, 'src/pages/[...about].astro'), [
      '---',
      'export function getStaticPaths() { return [{ params: { about: "about" } }]; }',
      '---',
      '<html><body>rest {Astro.params.about}</body></html>',
      '',
    ].join('\n'));
    fs.copyFileSync(KIT_WRITER, path.join(project, 'page-map-writer.cjs'));
    fs.writeFileSync(path.join(project, 'astro.config.mjs'), [
      "import { fileURLToPath } from 'node:url';",
      "import { defineConfig } from 'astro/config';",
      "import { createRequire } from 'node:module';",
      'const require = createRequire(import.meta.url);',
      "const writePageMap = require('./page-map-writer.cjs');",
      'export default defineConfig({',
      "  integrations: [{ name: 'page-map', hooks: { 'astro:build:done': () => {",
      "    writePageMap(fileURLToPath(new URL('.', import.meta.url)));",
      '  } } }],',
      '});',
      '',
    ].join('\n'));
    const bindings: Binding[] = [
      {
        route: '/about', unit_id: null, data_file: null, template: null,
        sources: ['src/pages/about.astro'],
      },
      {
        route: '/about/', unit_id: 'about-us', data_file: 'src/data/pages/about-us.json',
        template: null, sources: ['src/pages/[...about].astro'],
      },
    ];
    fs.writeFileSync(path.join(project, '.page-bindings.json'), JSON.stringify(bindings));
    const build = spawnSync('node', [ASTRO_MJS, 'build', '--root', project], { cwd: project, encoding: 'utf8' });
    expect(build.status, `astro build output: ${build.stdout} ${build.stderr}`).not.toBe(0);
    expect(`${build.stdout}${build.stderr}`).toContain('PAGE_MAP_BINDINGS_INVALID');
  }, 300000);
});
