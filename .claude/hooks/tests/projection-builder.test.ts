/**
 * projection-builder.test.ts — the office-towns projection builder (leaf
 * canonical-list-binding), brief criteria 1 and 2.
 *
 * Criterion 1: on the stamped ia-spine Buffalo page plan, each geo_area
 * route's built list equals the other geo_area routes of its office in
 * plan order, each item { title: <name>, href: <route> }.
 * Criterion 2: on a hand-built plan holding a geo_service entry, its list
 * equals the geo_area routes of its office without the geo_area entry of
 * the same office and area.
 *
 * RED before implementation: scripts/lib/page-data/projections.ts does
 * not exist.
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { buildOfficeTownList, type PlanRouteEntry } from '../../.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts';

const PLAN: string = join(
  resolve(import.meta.dir, '../../..'),
  '.claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml'
);

const buffaloPlan = (): PlanRouteEntry[] =>
  (loadYaml(readFileSync(PLAN, 'utf8')) as { routes: PlanRouteEntry[] }).routes;

const exactItems = (items: { title: string; href: string }[] | null): void => {
  expect(items).not.toBeNull();
  for (const item of items ?? []) {
    expect(Object.keys(item).sort()).toEqual(['href', 'title']);
    expect(item.title.length).toBeGreaterThan(0);
    expect(item.href.startsWith('/')).toBe(true);
  }
};

describe('criterion 1: buffalo plan geo_area town lists', () => {
  test('each geo_area route builds the other geo_area routes of its office in plan order', () => {
    const routes: PlanRouteEntry[] = buffaloPlan();
    const geoAreas: PlanRouteEntry[] = routes.filter((entry) => entry.page_role === 'geo_area');
    // The readiness proof counted 25 geo_area routes over the offices
    // buffalo-ny, niagara-falls-ny and sanborn-ny.
    expect(geoAreas.length).toBe(25);
    for (const page of geoAreas) {
      const built = buildOfficeTownList(routes, page.route);
      exactItems(built);
      // The criterion's plain reading: the same office's geo_area routes in
      // plan order, without this page itself.
      const expected = geoAreas
        .filter((candidate) => candidate.office === page.office && candidate.route !== page.route)
        .map((candidate) => ({ title: candidate.name, href: candidate.route }));
      expect(built, `town list for ${page.route}`).toEqual(expected);
      expect(expected.length).toBeGreaterThan(0);
    }
  });

  test('a route outside the geo entries builds no list', () => {
    const routes: PlanRouteEntry[] = buffaloPlan();
    expect(buildOfficeTownList(routes, '/')).toBeNull();
    expect(buildOfficeTownList(routes, '/locations')).toBeNull();
    expect(buildOfficeTownList(routes, '/nowhere')).toBeNull();
  });

  test('pages match plan entries by normalized route', () => {
    const routes: PlanRouteEntry[] = buffaloPlan();
    const geoAreas: PlanRouteEntry[] = routes.filter((entry) => entry.page_role === 'geo_area');
    const page: PlanRouteEntry = geoAreas[0];
    expect(buildOfficeTownList(routes, page.route + '/')).toEqual(buildOfficeTownList(routes, page.route));
    expect(buildOfficeTownList(routes, page.route.toUpperCase())).toEqual(buildOfficeTownList(routes, page.route));
  });
});

describe('criterion 2: a geo_service page lists its office towns without its own town area entry', () => {
  const routes: PlanRouteEntry[] = [
    { route: '/areas/alpha', name: 'Alpha', page_role: 'geo_area', office: 'metro', area: 'Alpha' },
    { route: '/areas/beta', name: 'Beta', page_role: 'geo_area', office: 'metro', area: 'Beta' },
    { route: '/areas/gamma', name: 'Gamma', page_role: 'geo_area', office: 'metro', area: 'Gamma' },
    { route: '/areas/delta', name: 'Delta', page_role: 'geo_area', office: 'metro', area: 'Delta' },
    { route: '/services/beta/exterminator', name: 'Exterminator in Beta', page_role: 'geo_service', office: 'metro', area: 'Beta' },
    { route: '/areas/far', name: 'Far', page_role: 'geo_area', office: 'other', area: 'Far' },
  ];
  const expected = [
    { title: 'Alpha', href: '/areas/alpha' },
    { title: 'Gamma', href: '/areas/gamma' },
    { title: 'Delta', href: '/areas/delta' },
  ];

  test('the geo_service page drops the geo_area entry of the same office and area', () => {
    const built = buildOfficeTownList(routes, '/services/beta/exterminator');
    exactItems(built);
    expect(built).toEqual(expected);
  });

  test('the geo_area page of that same town builds the identical list', () => {
    expect(buildOfficeTownList(routes, '/areas/beta')).toEqual(expected);
  });

  test('geo_service entries never appear as list members', () => {
    for (const built of [buildOfficeTownList(routes, '/areas/alpha'), buildOfficeTownList(routes, '/areas/beta')]) {
      expect((built ?? []).some((item) => item.href === '/services/beta/exterminator')).toBe(false);
    }
  });
});
