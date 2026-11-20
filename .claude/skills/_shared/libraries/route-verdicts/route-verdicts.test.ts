import { afterEach, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { openRouteVerdicts, storePath, type RouteVerdicts } from './index.cjs';

interface Site { project: string; dist: string; checkerFile: string }

const sites: string[] = [];

function site(): Site {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'route-verdicts-'));
  sites.push(project);
  const dist = path.join(project, 'dist');
  const write = (rel: string, text: string): void => {
    fs.mkdirSync(path.dirname(path.join(dist, rel)), { recursive: true });
    fs.writeFileSync(path.join(dist, rel), text);
  };
  write('index.html', '<h1>home</h1>');
  write('ants/index.html', '<h1>ants</h1>');
  write('bees/index.html', '<h1>bees</h1>');
  write('_astro/site.css', 'body{}');
  write('.build-origin.json', '{"built_at":"1"}');
  const checkerFile = path.join(project, 'checker.js');
  fs.writeFileSync(checkerFile, '// v1');
  return { project, dist, checkerFile };
}

const ROUTES: string[] = ['index.html', 'ants/index.html', 'bees/index.html'];

// One checker run: reuse what matches, "measure" (pass) the rest, save.
function run(s: Site, settings: unknown = { viewports: 2 }, failing: string[] = []): string[] {
  const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'probe', projectPath: s.project, distRoot: s.dist, dependsOn: [s.checkerFile], settings });
  const ran: string[] = ROUTES.filter((route: string): boolean => fs.existsSync(path.join(s.dist, route)) && verdicts.reused(route) === undefined);
  for (const route of ran) if (!failing.includes(route)) verdicts.pass(route);
  verdicts.save();
  return ran;
}

afterEach((): void => {
  for (const dir of sites.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

test('a cold store runs every route; an unchanged rerun runs none', (): void => {
  const s: Site = site();
  expect(run(s)).toEqual(ROUTES);
  expect(run(s)).toEqual([]);
});

test('one changed page reruns only that page', (): void => {
  const s: Site = site();
  run(s);
  fs.writeFileSync(path.join(s.dist, 'ants/index.html'), '<h1>ants v2</h1>');
  expect(run(s)).toEqual(['ants/index.html']);
});

test('a shared asset, checker file or setting change reruns every route', (): void => {
  const s: Site = site();
  run(s);
  fs.writeFileSync(path.join(s.dist, '_astro/site.css'), 'body{color:red}');
  expect(run(s)).toEqual(ROUTES);
  fs.writeFileSync(s.checkerFile, '// v2');
  expect(run(s)).toEqual(ROUTES);
  expect(run(s, { viewports: 3 })).toEqual(ROUTES);
});

test('.build-origin.json changes alone reuse every route', (): void => {
  const s: Site = site();
  run(s);
  fs.writeFileSync(path.join(s.dist, '.build-origin.json'), '{"built_at":"2"}');
  expect(run(s)).toEqual([]);
});

test('a failing route is never stored and reruns until it passes', (): void => {
  const s: Site = site();
  run(s, { viewports: 2 }, ['bees/index.html']);
  expect(run(s, { viewports: 2 }, ['bees/index.html'])).toEqual(['bees/index.html']);
  expect(run(s)).toEqual(['bees/index.html']);
  expect(run(s)).toEqual([]);
});

test('a deleted route leaves the store', (): void => {
  const s: Site = site();
  run(s);
  fs.rmSync(path.join(s.dist, 'bees'), { recursive: true });
  run(s);
  fs.mkdirSync(path.join(s.dist, 'bees'));
  fs.writeFileSync(path.join(s.dist, 'bees/index.html'), '<h1>bees</h1>');
  expect(run(s)).toEqual(['bees/index.html']);
});

test('stored data comes back with the reused route', (): void => {
  const s: Site = site();
  const first: RouteVerdicts<{ score: number }> = openRouteVerdicts({ checker: 'data', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  first.pass('index.html', { score: 97 });
  first.save();
  const second: RouteVerdicts<{ score: number }> = openRouteVerdicts({ checker: 'data', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  expect(second.reused('index.html')).toEqual({ score: 97 });
  expect(second.reused('ants/index.html')).toBeUndefined();
});

test('a file change inside a dependsOn directory, or a missing dependency appearing, reruns every route', (): void => {
  const s: Site = site();
  const design: string = path.join(s.project, 'design');
  fs.mkdirSync(design);
  fs.writeFileSync(path.join(design, 'tokens.yaml'), 'a: 1');
  const later: string = path.join(s.project, 'mockups');
  const runWith = (): string[] => {
    const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'dirs', projectPath: s.project, distRoot: s.dist, dependsOn: [design, later], settings: null });
    const ran: string[] = ROUTES.filter((route: string): boolean => verdicts.reused(route) === undefined);
    for (const route of ran) verdicts.pass(route);
    verdicts.save();
    return ran;
  };
  expect(runWith()).toEqual(ROUTES);
  expect(runWith()).toEqual([]);
  fs.writeFileSync(path.join(design, 'tokens.yaml'), 'a: 2');
  expect(runWith()).toEqual(ROUTES);
  fs.mkdirSync(later);
  fs.writeFileSync(path.join(later, 'home.html'), '<p>');
  expect(runWith()).toEqual(ROUTES);
  expect(runWith()).toEqual([]);
});

test('a page rebuilt after it was looked at is stored under the bytes that were measured', (): void => {
  const s: Site = site();
  const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'race', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  expect(verdicts.reused('ants/index.html')).toBeUndefined();
  fs.writeFileSync(path.join(s.dist, 'ants/index.html'), '<h1>ants rebuilt mid-run</h1>');
  verdicts.pass('ants/index.html');
  verdicts.save();
  const next: RouteVerdicts<null> = openRouteVerdicts({ checker: 'race', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  expect(next.reused('ants/index.html')).toBeUndefined();
});

test('a completed save keeps only routes reused or passed in that run', (): void => {
  const s: Site = site();
  const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'recorded', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  verdicts.pass('index.html');
  verdicts.save();
  const saved: { routes: Record<string, { key: string }> } = JSON.parse(fs.readFileSync(storePath(s.project, 'recorded'), 'utf8'));
  expect(Object.keys(saved.routes).sort()).toEqual(['index.html']);
});

test('key() returns the pre-measurement key after the route changes within the same open store', (): void => {
  const s: Site = site();
  const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'snapshot', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  const measured: string = verdicts.key('index.html');
  fs.writeFileSync(path.join(s.dist, 'index.html'), '<h1>home v2</h1>');
  expect(verdicts.key('index.html')).toBe(measured);
  verdicts.pass('index.html');
  verdicts.save();
  const saved: { routes: Record<string, { key: string }> } = JSON.parse(fs.readFileSync(storePath(s.project, 'snapshot'), 'utf8'));
  expect(saved.routes['index.html'].key).toBe(measured);
});

test('key() returns the key the store records for that route', (): void => {
  const s: Site = site();
  const verdicts: RouteVerdicts<null> = openRouteVerdicts({ checker: 'keyed', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  verdicts.pass('index.html');
  verdicts.save();
  const saved: { routes: Record<string, { key: string }> } = JSON.parse(fs.readFileSync(storePath(s.project, 'keyed'), 'utf8'));
  const next: RouteVerdicts<null> = openRouteVerdicts({ checker: 'keyed', projectPath: s.project, distRoot: s.dist, dependsOn: [], settings: null });
  expect(next.key('index.html')).toBe(saved.routes['index.html'].key);
  expect(next.key('ants/index.html')).not.toBe(saved.routes['index.html'].key);
});
