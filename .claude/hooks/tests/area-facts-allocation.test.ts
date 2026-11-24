/**
 * area-facts-allocation.test.ts
 *
 * Proves allocate-area-facts.ts gives each requested unit spec its own
 * inputs.area_facts rows, from a synthetic facts file, synthetic unit specs and
 * a synthetic wireframes folder whose page briefs carry office, area, services
 * and page_role:
 * - a single-place unit draws only from its own place, with no quota;
 * - an entry in service_entries reaches only a unit holding that service or a
 *   unit with no service, and the request's service_entries print verbatim;
 * - within each round single-place units draw before multi-place units;
 * - a landing takes one row per place and an office service page two;
 * - a place's folder row reaches at most one unit across requested and held specs;
 * - a single-place unit with no research row prints EXHAUSTED <unit> <place> once;
 * - an unknown tagged id and an unknown service key each exit 1 and write nothing;
 * - specs outside the request stay byte-identical and their ids are never reassigned.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { CORE_SCHEMA, dump, load } from 'js-yaml';
import { wireframeLayout } from '../../skills/_shared/libraries/wireframe/wireframe';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT: string = path.join(REPO_ROOT, '.claude', 'skills', 'write-content', 'scripts', 'allocate-area-facts.ts');
const TEMP: string = fs.mkdtempSync(path.join(os.tmpdir(), 'area-facts-allocation-'));

afterAll(() => fs.rmSync(TEMP, { recursive: true, force: true }));

type Row = { origin: 'research' | 'folder'; id?: string; place: string; type?: string; text?: string; source_path?: string };
type Unit = { unit_id: string; places: string[] };
type Request = { units: Unit[]; service_entries: Record<string, string> };
type Run = { exitCode: number; stdout: string[]; stderr: string };
type Spec = { unit_id: string; route: string; area_facts?: Row[] };
type Brief = { route: string; stem: string; page_role: string; services: string[]; office?: string; area?: string };
type Case = { facts: string; specDir: string; wireframes: string };

// ---------- synthetic facts ----------

const PLACES: { place: string; location: string; source_path: string; folder_text: string }[] = [
  { place: 'Summit', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'home of the clinic' },
  { place: 'Chatham', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'runners and youth athletes' },
  { place: 'Madison', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'college town patients' },
  { place: 'New Providence', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'families near the high school' },
  { place: 'Berkeley Heights', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'commuters off Route 78' }
];

const entry = (id: string, place: string, type: string): object => ({
  id, place, type,
  statement: `${place} fact ${id}.`,
  excerpt: `Excerpt for ${id}.`,
  context: 'Town page, overview section',
  url: `https://example.com/${id}`,
  retrieved: '2026-10-09',
  subject: `${type} of ${place}`,
  qualifications: { place: `${place}, NJ`, time: 'current' }
});

// Order matters: the allocator breaks score ties by entry index. Madison's only entry comes first so an
// office service page, whose unit_id sorts before the town page's, would take it if it drew first.
// New Providence and Berkeley Heights have no entries.
const ENTRIES: object[] = [
  entry('madison-01', 'Madison', 'history'),
  entry('summit-01', 'Summit', 'history'),
  entry('summit-02', 'Summit', 'landmark'),
  entry('summit-03', 'Summit', 'community'),
  entry('summit-04', 'Summit', 'market'),
  entry('chatham-01', 'Chatham', 'history'),
  entry('chatham-02', 'Chatham', 'landmark'),
  entry('chatham-03', 'Chatham', 'community'),
  entry('chatham-04', 'Chatham', 'market'),
  entry('chatham-05', 'Chatham', 'geography'),
  entry('chatham-06', 'Chatham', 'neighbourhood'),
  entry('summit-05', 'Summit', 'geography')
];
const CHATHAM_IDS: string[] = ['chatham-01', 'chatham-02', 'chatham-03', 'chatham-04', 'chatham-05', 'chatham-06'];

// summit-01 is about sports injuries, chatham-04 about pelvic floor care.
const SERVICE_ENTRIES: Record<string, string> = { 'summit-01': 'sports-injury', 'chatham-04': 'pelvic-floor' };

// ---------- synthetic wireframes ----------

const SECTIONS: string[] = ['hero', 'local-area', 'faq'];
const ALL_PLACES: string[] = PLACES.map((row) => row.place);
const LANDING = '/locations/summit/';
const TOWNS: { unit_id: string; area: string }[] = [
  { unit_id: 'town-berkeley-heights', area: 'Berkeley Heights' },
  { unit_id: 'town-chatham', area: 'Chatham' },
  { unit_id: 'town-madison', area: 'Madison' },
  { unit_id: 'town-new-providence', area: 'New Providence' }
];
const townRoute = (area: string): string => `/locations/summit/${area.toLowerCase().replace(/ /g, '-')}/`;
const serviceRoute = (service: string): string => `/locations/summit/${service}/`;

// The homepage route has a stem but no page brief.
const BRIEFS: Brief[] = [
  { route: LANDING, stem: 'landing', page_role: 'gbp_landing_page', services: [], office: 'summit' },
  ...['pelvic-floor', 'sports-injury', 'massage'].map((service): Brief => ({ route: serviceRoute(service), stem: 'city-service', page_role: 'city_service', services: [service], office: 'summit' })),
  ...TOWNS.map((town): Brief => ({ route: townRoute(town.area), stem: 'geo', page_role: 'geo_area', services: [], office: 'summit', area: town.area }))
];
const STEMS: { stem: string; type: string; routes: string[] }[] = [
  { stem: 'home', type: 'HOME', routes: ['/'] },
  { stem: 'landing', type: 'LOCATION', routes: [LANDING] },
  { stem: 'city-service', type: 'SERVICE-LOCATION', routes: BRIEFS.filter((brief) => brief.stem === 'city-service').map((brief) => brief.route) },
  { stem: 'geo', type: 'SERVICE-AREA', routes: TOWNS.map((town) => townRoute(town.area)) },
  { stem: 'contact', type: 'SECONDARY', routes: ['/contact/'] }
];

const section = (id: string): object => ({ section_id: id, source: { kind: 'default', ref: id }, required_topics: [], resolution_brief: `Resolve the ${id} section.`, word_ceiling: null });

function write(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}

function writeWireframes(w: string): void {
  const paths = wireframeLayout(w);
  for (const { stem, type, routes } of STEMS) {
    write(paths.stemList(stem), ['---', `template-type: ${type}`, '---', '', `# ${type} Wireframe`, '', '## Sections', '', ...SECTIONS.map((id, index) => `${index + 1}. ${id}`), ''].join('\n'));
    write(paths.stemBrief(stem), dump({ stem, template_type: type, routes, blocks: [], required_sections: SECTIONS.map(section), prohibited_sections: [] }));
    write(paths.sidecar(stem), dump({
      stem, template_type: type, routes, blocks: [],
      sections: SECTIONS.map((id) => ({ id, source_tier: 'default', source_name: id, topics: [], resolution_brief: `Stem prose for ${id}.` })),
      omission_waivers: [], borrowed_bans: []
    }));
  }
  for (const brief of BRIEFS) {
    write(paths.pageBrief(brief.stem, brief.route), dump({
      ...brief,
      evidence: { kind: 'facts_only', reason: 'no_read' },
      required_sections: SECTIONS.map(section), prohibited_topics: [], prohibited_sections: [], locks: []
    }));
  }
}

// ---------- synthetic specs ----------

const researchRow = (id: string): Row => {
  const found = ENTRIES.find((row) => (row as { id: string }).id === id) as { id: string; place: string };
  return { origin: 'research', ...found };
};
const folderRow = (place: string): Row => {
  const scope = PLACES.find((row) => row.place === place)!;
  return { origin: 'folder', place, text: scope.folder_text, source_path: scope.source_path };
};

// massage is held: written by an earlier run and not in the request. It holds summit-05 and New Providence's folder row.
const SPECS: Spec[] = [
  { unit_id: 'contact', route: '/contact/' },
  { unit_id: 'homepage', route: '/' },
  { unit_id: 'massage', route: serviceRoute('massage'), area_facts: [researchRow('summit-05'), folderRow('New Providence')] },
  { unit_id: 'pelvic-floor', route: serviceRoute('pelvic-floor') },
  { unit_id: 'sports-injury', route: serviceRoute('sports-injury') },
  { unit_id: 'summit', route: LANDING },
  ...TOWNS.map((town): Spec => ({ unit_id: town.unit_id, route: townRoute(town.area) }))
];

// Request order is deliberately not unit_id order.
const UNITS: Unit[] = [
  { unit_id: 'summit', places: [...ALL_PLACES, 'Springfield'] },
  { unit_id: 'sports-injury', places: ALL_PLACES },
  { unit_id: 'pelvic-floor', places: ALL_PLACES },
  ...TOWNS.map((town): Unit => ({ unit_id: town.unit_id, places: [town.area] }))
];
const REQUEST: Request = { units: UNITS, service_entries: SERVICE_ENTRIES };

function setup(name: string): Case {
  const dir = path.join(TEMP, name);
  const specDir = path.join(dir, 'unit-specs');
  for (const spec of SPECS) {
    const inputs = { seo: { title: `${spec.unit_id} title` }, ...(spec.area_facts === undefined ? {} : { area_facts: spec.area_facts }) };
    write(path.join(specDir, `${spec.unit_id}.yaml`), `# prep comment\n${dump({ unit_id: spec.unit_id, unit_type: 'service-page', route: spec.route, inputs })}`);
  }
  write(path.join(specDir, 'internal-links.yaml'), dump({ links: [] }));
  const facts = path.join(dir, 'local.md');
  const frontmatter = { built: '2026-10-09', route: 'local', scope: { places: PLACES }, sources_tried: [], conflicts: [], entries: ENTRIES };
  write(facts, ['---', dump(frontmatter).trimEnd(), '---', '', '# Local facts', ''].join('\n'));
  const wireframes = path.join(dir, 'wireframes');
  writeWireframes(wireframes);
  return { facts, specDir, wireframes };
}

function allocate(c: Case, request: Request): Run {
  const result = Bun.spawnSync(['bun', SCRIPT, c.facts, c.specDir, c.wireframes], {
    cwd: REPO_ROOT, stdin: Buffer.from(JSON.stringify(request)), stdout: 'pipe', stderr: 'pipe'
  });
  const stdout = result.stdout.toString().trim();
  return { exitCode: result.exitCode, stdout: stdout === '' ? [] : stdout.split('\n'), stderr: result.stderr.toString() };
}

const specText = (specDir: string, unitId: string): string => fs.readFileSync(path.join(specDir, `${unitId}.yaml`), 'utf8');
const rows = (specDir: string, unitId: string): Row[] =>
  (load(specText(specDir, unitId), { schema: CORE_SCHEMA }) as { inputs: { area_facts?: Row[] } }).inputs.area_facts ?? [];
const research = (specDir: string, unitId: string): Row[] => rows(specDir, unitId).filter((row) => row.origin === 'research');
const folders = (specDir: string, unitId: string): Row[] => rows(specDir, unitId).filter((row) => row.origin === 'folder');
const snapshot = (specDir: string): Record<string, string> =>
  Object.fromEntries(fs.readdirSync(specDir).map((name) => [name, fs.readFileSync(path.join(specDir, name), 'utf8')]));
const servicesOf = (unitId: string): string[] => {
  const spec = SPECS.find((row) => row.unit_id === unitId)!;
  return BRIEFS.find((brief) => brief.route === spec.route)?.services ?? [];
};
const holders = (specDir: string, id: string): string[] =>
  SPECS.map((spec) => spec.unit_id).filter((unitId) => research(specDir, unitId).some((row) => row.id === id));

describe('[af-c1] allocate-area-facts create run on page briefs', () => {
  const c = setup('create');
  const before = snapshot(c.specDir);
  const run = allocate(c, REQUEST);

  test('exits 0', () => {
    expect(run.stderr).toBe('');
    expect(run.exitCode).toBe(0);
  });

  test('every single-place unit holds research rows from its own area only, and no id appears on two specs', () => {
    for (const town of TOWNS) for (const row of rows(c.specDir, town.unit_id)) expect(row.place, town.unit_id).toBe(town.area);
    const ids: string[] = SPECS.flatMap((spec) => research(c.specDir, spec.unit_id).map((row) => row.id as string));
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  test('a single-place unit has no quota: it keeps drawing until its place has no eligible entry left', () => {
    expect(research(c.specDir, 'town-chatham').length).toBeGreaterThan(2);
    for (const id of CHATHAM_IDS) expect(holders(c.specDir, id), id).toHaveLength(1);
  });

  test('an entry tagged for one service reaches only that service\'s unit or a unit with no service', () => {
    for (const [id, service] of Object.entries(SERVICE_ENTRIES)) {
      const held: string[] = holders(c.specDir, id);
      expect(held, id).toHaveLength(1);
      expect(servicesOf(held[0]).length === 0 || servicesOf(held[0]).includes(service), `${id} sits on ${held[0]}`).toBe(true);
    }
    expect(research(c.specDir, 'pelvic-floor').map((row) => row.id)).not.toContain('summit-01');
    expect(research(c.specDir, 'sports-injury').map((row) => row.id)).not.toContain('chatham-04');
  });

  test('the request\'s service_entries print verbatim as SERVICE_ENTRY lines', () => {
    expect(run.stdout.filter((line) => line.startsWith('SERVICE_ENTRY ')).sort())
      .toEqual(Object.entries(SERVICE_ENTRIES).map(([id, service]) => `SERVICE_ENTRY ${id} ${service}`).sort());
  });

  test('a town\'s only entry goes to its own page before a multi-place unit', () => {
    expect(research(c.specDir, 'town-madison').map((row) => row.id)).toEqual(['madison-01']);
  });

  test('a landing gets one row per place and an office service page two', () => {
    const landing: Row[] = rows(c.specDir, 'summit');
    expect(landing.length).toBeGreaterThan(0);
    expect(new Set(landing.map((row) => row.place)).size).toBe(landing.length);
    for (const row of landing) expect(ALL_PLACES).toContain(row.place);
    expect(research(c.specDir, 'summit').map((row) => row.place).sort()).toEqual(['Chatham', 'Summit']);
    expect(rows(c.specDir, 'pelvic-floor')).toHaveLength(2);
    expect(rows(c.specDir, 'sports-injury')).toHaveLength(2);
  });

  test('a place\'s folder row reaches at most one unit across requested and held specs', () => {
    const folderHolders = (place: string): string[] => SPECS.map((spec) => spec.unit_id).filter((unitId) => folders(c.specDir, unitId).some((row) => row.place === place));
    for (const place of ALL_PLACES) expect(folderHolders(place).length, place).toBeLessThanOrEqual(1);
    expect(folderHolders('New Providence')).toEqual(['massage']);
    expect(folders(c.specDir, 'town-berkeley-heights')).toEqual([folderRow('Berkeley Heights')]);
    expect(folders(c.specDir, 'summit')).toEqual([folderRow('Madison')]);
  });

  test('a single-place unit left without research rows prints EXHAUSTED <unit> <place> exactly once', () => {
    const exhausted = (unitId: string, place: string): number => run.stdout.filter((line) => line === `EXHAUSTED ${unitId} ${place}`).length;
    expect(research(c.specDir, 'town-new-providence')).toEqual([]);
    expect(rows(c.specDir, 'town-new-providence')).toEqual([]);
    expect(exhausted('town-new-providence', 'New Providence')).toBe(1);
    expect(research(c.specDir, 'town-berkeley-heights')).toEqual([]);
    expect(exhausted('town-berkeley-heights', 'Berkeley Heights')).toBe(1);
    expect(exhausted('summit', 'Madison')).toBe(1);
    for (const town of ['town-chatham', 'town-madison']) expect(run.stdout.filter((line) => line.startsWith(`EXHAUSTED ${town} `)), town).toEqual([]);
  });

  test('prints one ALLOCATED line per requested unit with its research count and UNRESEARCHED once per unknown place', () => {
    expect(run.stdout.filter((line) => line.startsWith('ALLOCATED ')).sort())
      .toEqual(UNITS.map((unit) => `ALLOCATED ${unit.unit_id} ${research(c.specDir, unit.unit_id).length}`).sort());
    expect(run.stdout.filter((line) => line.startsWith('UNRESEARCHED '))).toEqual(['UNRESEARCHED Springfield']);
  });

  test('specs outside the request stay byte-identical', () => {
    for (const unitId of ['contact', 'homepage', 'massage']) expect(specText(c.specDir, unitId), unitId).toBe(before[`${unitId}.yaml`]);
    expect(fs.readFileSync(path.join(c.specDir, 'internal-links.yaml'), 'utf8')).toBe(before['internal-links.yaml']);
  });
});

describe('[af-c1] allocate-area-facts rewrite run', () => {
  const c = setup('rewrite');
  const first = allocate(c, REQUEST);
  const before = snapshot(c.specDir);
  // Rewrite Mode names one unit. Its service_entries key is a service only the held massage page brief holds.
  const second = allocate(c, { units: [{ unit_id: 'town-chatham', places: ['Chatham'] }], service_entries: { 'chatham-05': 'massage' } });
  const after = snapshot(c.specDir);

  test('a key held only by an unrequested unit\'s page brief is accepted, and every other spec stays byte-identical', () => {
    expect([first.exitCode, second.exitCode, second.stderr]).toEqual([0, 0, '']);
    const { ['town-chatham.yaml']: _after, ...othersAfter } = after;
    const { ['town-chatham.yaml']: _before, ...othersBefore } = before;
    expect(othersAfter).toEqual(othersBefore);
  });

  test('never assigns an id another spec holds', () => {
    const held = new Set(SPECS.filter((spec) => spec.unit_id !== 'town-chatham').flatMap((spec) => research(c.specDir, spec.unit_id).map((row) => row.id)));
    const mine: string[] = research(c.specDir, 'town-chatham').map((row) => row.id as string);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.filter((id) => held.has(id))).toEqual([]);
  });
});

describe('[af-c1] allocate-area-facts unit with no page brief', () => {
  test('has no services, so a tagged entry may reach it', () => {
    const c = setup('no-brief');
    const run = allocate(c, { units: [{ unit_id: 'homepage', places: ['Summit', 'Chatham'] }], service_entries: SERVICE_ENTRIES });
    expect([run.exitCode, run.stderr]).toEqual([0, '']);
    expect(research(c.specDir, 'homepage').map((row) => row.id)).toContain('summit-01');
    expect(rows(c.specDir, 'homepage')).toHaveLength(2);
  });
});

describe('[af-c1] allocate-area-facts request errors', () => {
  test('a service_entries id absent from facts/local.md exits 1 and writes no spec', () => {
    const c = setup('unknown-entry');
    const before = snapshot(c.specDir);
    const run = allocate(c, { units: UNITS, service_entries: { ...SERVICE_ENTRIES, 'summit-99': 'sports-injury' } });
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain('allocate-area-facts: ');
    expect(run.stderr).toContain('summit-99');
    expect(snapshot(c.specDir)).toEqual(before);
  });

  test('a service_entries key in no page brief exits 1 and writes no spec', () => {
    const c = setup('unknown-service');
    const before = snapshot(c.specDir);
    const run = allocate(c, { units: UNITS, service_entries: { ...SERVICE_ENTRIES, 'summit-02': 'dry-needling' } });
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain('allocate-area-facts: ');
    expect(run.stderr).toContain('dry-needling');
    expect(snapshot(c.specDir)).toEqual(before);
  });

  test('an unknown unit id exits 1 with UNIT_UNKNOWN', () => {
    const c = setup('unknown-unit');
    const before = snapshot(c.specDir);
    const run = allocate(c, { units: [{ unit_id: 'summit', places: ['Summit'] }, { unit_id: 'nope', places: ['Summit'] }], service_entries: {} });
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain('allocate-area-facts: UNIT_UNKNOWN: ');
    expect(run.stderr).toContain('nope');
    expect(snapshot(c.specDir)).toEqual(before);
  });
});
