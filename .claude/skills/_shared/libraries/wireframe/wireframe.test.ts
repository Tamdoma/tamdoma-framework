// Shared wireframe reader (wireframe-skill-revamp criteria 7 and 12): the joined view of stem list,
// stem brief, page brief, sidecar and lock fragments for one route, and the refusals of a layout or
// route mapping that breaks the contract. Inputs are hand layouts in the producer's path layout.
import { afterAll, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { dump } from 'js-yaml';
import { joinRoute, readCard, readOverrides, readPageBrief, readSidecar, readStemList, readWireframes, routeKey, sectionBriefs, stemsOf, wireframeLayout } from './wireframe';

const CLI = join(import.meta.dir, '..', '..', 'scripts', 'read-wireframes.ts');
const READ = 'buffalo-new-york-united-states--pest-control';
const scratch: string[] = [];

afterAll(() => {
  for (const dir of scratch) rmSync(dir, { recursive: true, force: true });
});

type Entry = Record<string, unknown>;

const entry = (id: string, extra: Entry = {}): Entry => ({
  section_id: id,
  source: { kind: 'default', ref: id },
  required_topics: [],
  resolution_brief: `Say what the ${id} section resolves first.`,
  word_ceiling: null,
  ...extra
});

const stemMd = (type: string, ids: string[]): string =>
  ['---', 'created: 2026-11-17', 'skill: arch-create-wireframe', 'project: buffalo', `template-type: ${type}`, 'status: final', '---', '', `# ${type} Wireframe`, '', '## Sections', '', ...ids.map((id: string, index: number) => `${index + 1}. ${id}`), '', '## Notes', '', '- hand layout', ''].join('\n');

function write(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, 'utf8');
}

const writeYaml = (file: string, value: unknown): void => write(file, dump(value, { lineWidth: -1 }));

const SERVICE_IDS = ['hero', 'service-intro', 'process-steps', 'faq', 'cta-banner'];
const HOME_IDS = ['hero', 'services-grid', 'trust-signals', 'cta-banner'];

function stemBrief(stem: string, type: string, routes: string[], ids: string[]): Entry {
  return { stem, template_type: type, routes, blocks: [], required_sections: ids.map((id: string) => entry(id)), prohibited_sections: [] };
}

function sidecar(stem: string, type: string, routes: string[], ids: string[]): Entry {
  return {
    stem,
    template_type: type,
    routes,
    blocks: [],
    sections: ids.map((id: string) => ({ id, source_tier: 'default', source_name: id, topics: [], resolution_brief: `Stem prose for ${id}.` })),
    omission_waivers: [],
    borrowed_bans: []
  };
}

function pageBrief(route: string, stem: string, ids: string[], extra: Entry = {}): Entry {
  return {
    route,
    stem,
    evidence: { kind: 'read', read: { id: READ, query: 'pest control', place: 'Buffalo,New York,United States' }, call: { use: 'sections', rationale: 'Five usable competitors share these sections.' } },
    required_sections: ids.map((id: string) => entry(id)),
    prohibited_topics: [],
    prohibited_sections: [],
    locks: [],
    ...extra
  };
}

// A two-stem layout: service (two routes, one page brief with a kept and a dropped lock) and home.
function layout(): string {
  const w = mkdtempSync(join(tmpdir(), 'wireframe-reader-'));
  scratch.push(w);
  const paths = wireframeLayout(w);
  const serviceRoutes = ['/pest-control', '/pest-control/buffalo-ny'];
  write(paths.stemList('service'), stemMd('SERVICE', SERVICE_IDS));
  writeYaml(paths.stemBrief('service'), stemBrief('service', 'SERVICE', serviceRoutes, SERVICE_IDS));
  writeYaml(paths.sidecar('service'), sidecar('service', 'SERVICE', serviceRoutes, SERVICE_IDS));
  writeYaml(
    paths.pageBrief('service', '/pest-control/buffalo-ny'),
    pageBrief('/pest-control/buffalo-ny', 'service', SERVICE_IDS, {
      locks: [
        { key: 'Wasp removal service', section_id: 'process-steps' },
        { key: 'Termite control service', dropped: { reason: 'not_offered' } }
      ]
    })
  );
  write(paths.stemList('home'), stemMd('HOME', HOME_IDS));
  writeYaml(paths.stemBrief('home'), stemBrief('home', 'HOME', ['/'], HOME_IDS));
  writeYaml(paths.sidecar('home'), sidecar('home', 'HOME', ['/'], HOME_IDS));
  writeYaml(paths.pageBrief('home', '/'), pageBrief('/', 'home', HOME_IDS));
  return w;
}

test('[wr-c7a] route keys drop the leading and trailing slash, keep inner slashes as folders, and give the homepage "index"', () => {
  expect(routeKey('/city/buffalo/termite')).toBe('city/buffalo/termite');
  expect(routeKey('/locations/buffalo/amherst/')).toBe('locations/buffalo/amherst');
  expect(routeKey('/')).toBe('index');
  const paths = wireframeLayout('/w');
  expect(paths.pageBrief('service', '/city/buffalo/termite')).toBe('/w/wireframes/briefs/service/city/buffalo/termite.yaml');
  expect(paths.stemBrief('service')).toBe('/w/wireframes/briefs/service.yaml');
  expect(paths.stemList('service')).toBe('/w/wireframes/service.md');
  expect(paths.sidecar('service')).toBe('/w/_section-source-map/service.yaml');
  expect(paths.overrides).toBe('/w/overrides.yaml');
});

test('[wr-c7b] the joined view for a route holds its stem list, stem brief, page brief, sidecar and lock fragments (criterion 7)', () => {
  const w = layout();
  const set = readWireframes(w);
  const view = joinRoute(set, '/pest-control/buffalo-ny');
  expect(view.stem).toBe('service');
  expect(view.template_type).toBe('SERVICE');
  expect(view.sections).toEqual(SERVICE_IDS);
  expect(view.stem_brief.routes).toEqual(['/pest-control', '/pest-control/buffalo-ny']);
  expect(view.page_brief?.route).toBe('/pest-control/buffalo-ny');
  expect(view.sidecar.sections.map((section: { id: string }) => section.id)).toEqual(SERVICE_IDS);
  expect(view.locks).toEqual([
    { key: 'Wasp removal service', section_id: 'process-steps', fragment: '#process-steps' },
    { key: 'Termite control service', dropped: { reason: 'not_offered' }, fragment: null }
  ]);

  const stemOnly = joinRoute(set, '/pest-control');
  expect(stemOnly.stem).toBe('service');
  expect(stemOnly.page_brief, 'a route with no page brief reads the stem brief').toBeNull();
  expect(joinRoute(set, '/').stem).toBe('home');
  expect(readStemList(wireframeLayout(w).stemList('home'))).toEqual(HOME_IDS);

  const briefs = sectionBriefs(view);
  expect(Object.keys(briefs)).toEqual(SERVICE_IDS);
  expect(briefs.faq).toEqual({ resolution_brief: 'Say what the faq section resolves first.', word_ceiling: null, required_topics: [] });
});

test('[wr-c7c] a route in two stems or in none is refused naming the route (criterion 7)', () => {
  const w = layout();
  const paths = wireframeLayout(w);
  writeYaml(paths.stemBrief('home'), stemBrief('home', 'HOME', ['/', '/pest-control'], HOME_IDS));
  writeYaml(paths.sidecar('home'), sidecar('home', 'HOME', ['/', '/pest-control'], HOME_IDS));
  const set = readWireframes(w);
  expect(stemsOf(set, '/pest-control').sort()).toEqual(['home', 'service']);
  expect(() => joinRoute(set, '/pest-control')).toThrow(/ROUTE_STEM_AMBIGUOUS.*\/pest-control/);
  expect(() => joinRoute(set, '/ticks')).toThrow(/ROUTE_STEM_MISSING.*\/ticks/);
});

test('[wr-c7d] a layout that breaks the contract is refused (criterion 7)', () => {
  const missingBrief = layout();
  rmSync(wireframeLayout(missingBrief).stemBrief('home'));
  expect(() => readWireframes(missingBrief)).toThrow(/LAYOUT_INVALID/);

  const missingSidecar = layout();
  rmSync(wireframeLayout(missingSidecar).sidecar('service'));
  expect(() => readWireframes(missingSidecar)).toThrow(/LAYOUT_INVALID/);

  const gap = layout();
  write(wireframeLayout(gap).stemList('home'), stemMd('HOME', HOME_IDS).replace('3. trust-signals', '4. trust-signals'));
  expect(() => readWireframes(gap)).toThrow(/LAYOUT_INVALID/);

  const disagree = layout();
  write(wireframeLayout(disagree).stemList('service'), stemMd('SERVICE', SERVICE_IDS.filter((id: string) => id !== 'faq')));
  expect(() => readWireframes(disagree)).toThrow(/LAYOUT_INVALID/);

  const wrongFolder = layout();
  const moved = wireframeLayout(wrongFolder).pageBrief('home', '/pest-control/buffalo-ny');
  writeYaml(moved, pageBrief('/pest-control/buffalo-ny', 'service', SERVICE_IDS));
  expect(() => readWireframes(wrongFolder)).toThrow(/LAYOUT_INVALID/);
});

test('[wr-c12] a page brief, sidecar, card or overrides file with one unknown key is refused naming the key and wireframing (criterion 12)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wireframe-strict-'));
  scratch.push(dir);
  const cases: [string, unknown, (file: string) => unknown][] = [
    ['page-brief.yaml', { ...pageBrief('/', 'home', HOME_IDS), must_cover: [] }, readPageBrief],
    ['sidecar.yaml', { ...sidecar('home', 'HOME', ['/'], HOME_IDS), must_cover: [] }, readSidecar],
    ['card.yaml', { read: READ, call: { use: 'sections', rationale: 'Enough usable competitors.' }, topics: [{ topic: 'treatment cost', heading_ids: ['c51afe5f536e8904.14'], resolution_brief: 'Price first.', required_topics: [], must_cover: [] }] }, readCard],
    ['overrides.yaml', { service: { required_sections: ['faq'], must_cover: [] } }, readOverrides]
  ];
  for (const [name, value, read] of cases) {
    const file = join(dir, name);
    writeYaml(file, value);
    expect(() => read(file), name).toThrow(/must_cover/);
    expect(() => read(file), name).toThrow(/unknown key/);
    expect(() => read(file), name).toThrow(/rerun wireframing/);
  }
  const good = join(dir, 'overrides-good.yaml');
  writeYaml(good, { service: { required_sections: ['faq'], prohibited_sections: ['process-steps'], required_topics: { faq: ['treatment cost'] }, prohibited_topics: ['tick control'] } });
  expect(readOverrides(good)).toEqual({ service: { required_sections: ['faq'], prohibited_sections: ['process-steps'], required_topics: { faq: ['treatment cost'] }, prohibited_topics: ['tick control'] } });
});

test('[wr-c7e] the CLI prints the joined view and exits 1 naming a refused route', () => {
  const w = layout();
  const ok = spawnSync('bun', [CLI, '--wireframes', w, '--route', '/pest-control/buffalo-ny'], { encoding: 'utf8' });
  expect(ok.status, ok.stderr).toBe(0);
  const view = JSON.parse(ok.stdout) as { stem: string; sections: string[] };
  expect(view.stem).toBe('service');
  expect(view.sections).toEqual(SERVICE_IDS);
  const missing = spawnSync('bun', [CLI, '--wireframes', w, '--route', '/ticks'], { encoding: 'utf8' });
  expect(missing.status).toBe(1);
  expect(missing.stderr).toContain('ROUTE_STEM_MISSING');
  const usage = spawnSync('bun', [CLI, '--wireframes', w], { encoding: 'utf8' });
  expect(usage.status).toBe(2);
});
