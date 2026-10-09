/**
 * area-facts-allocation.test.ts
 *
 * Proves allocate-area-facts.ts gives each requested unit spec its own
 * inputs.area_facts rows: no entry in two units, sibling pages of one place
 * spread across types, owner text when entries run out, and specs outside the
 * request left byte-identical.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { CORE_SCHEMA, dump, load } from 'js-yaml';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT: string = path.join(REPO_ROOT, '.claude', 'skills', 'write-content', 'scripts', 'allocate-area-facts.ts');
const TEMP: string = fs.mkdtempSync(path.join(os.tmpdir(), 'area-facts-allocation-'));

afterAll(() => fs.rmSync(TEMP, { recursive: true, force: true }));

type Row = { origin: 'research' | 'folder'; id?: string; place: string; type?: string; text?: string; source_path?: string };
type Request = { unit_id: string; places: string[] };
type Run = { exitCode: number; stdout: string[]; stderr: string };

const PLACES = [
  { place: 'Summit', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'home of the clinic' },
  { place: 'Chatham', location: 'summit', source_path: 'locations/summit/geo-areas.md', folder_text: 'runners and youth athletes' },
  { place: 'Madison', location: 'madison', source_path: 'locations/madison/geo-areas.md', folder_text: 'college town patients' },
  { place: 'New Providence', location: 'madison', source_path: 'locations/madison/geo-areas.md', folder_text: 'families near the high school' },
  { place: 'Berkeley Heights', location: 'madison', source_path: 'locations/madison/geo-areas.md', folder_text: 'commuters off Route 78' }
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

const ENTRIES: object[] = [
  entry('summit-01', 'Summit', 'history'),
  entry('summit-02', 'Summit', 'history'),
  entry('summit-03', 'Summit', 'landmark'),
  entry('summit-04', 'Summit', 'landmark'),
  entry('summit-05', 'Summit', 'neighbourhood'),
  entry('summit-06', 'Summit', 'community'),
  entry('summit-07', 'Summit', 'geography'),
  entry('summit-08', 'Summit', 'market'),
  entry('chatham-01', 'Chatham', 'history'),
  entry('chatham-02', 'Chatham', 'community'),
  entry('new-providence-01', 'New Providence', 'geography'),
  entry('new-providence-02', 'New Providence', 'market'),
  entry('berkeley-heights-01', 'Berkeley Heights', 'community'),
  entry('berkeley-heights-02', 'Berkeley Heights', 'history'),
  entry('madison-01', 'Madison', 'history'),
  entry('madison-02', 'Madison', 'landmark'),
  entry('madison-03', 'Madison', 'neighbourhood'),
  entry('madison-04', 'Madison', 'community'),
  entry('madison-05', 'Madison', 'geography'),
  entry('madison-06', 'Madison', 'market')
];

const SPECS: Record<string, string> = {
  summit: 'location-page',
  'drain-cleaning': 'service-page',
  'water-heater': 'service-page',
  'sewer-repair': 'service-page',
  homepage: 'core-homepage',
  contact: 'core-contact'
};
const SERVICES: string[] = ['drain-cleaning', 'water-heater', 'sewer-repair'];
const ALL_PLACES: string[] = PLACES.map((row) => row.place);

const REQUEST: Request[] = [
  { unit_id: 'summit', places: ['Summit', 'Chatham'] },
  ...SERVICES.map((unit_id): Request => ({ unit_id, places: ['Madison'] })),
  { unit_id: 'homepage', places: ALL_PLACES }
];

function setup(name: string, entries: object[]): { facts: string; specDir: string } {
  const dir = path.join(TEMP, name);
  const specDir = path.join(dir, 'unit-specs');
  fs.mkdirSync(specDir, { recursive: true });
  const facts = path.join(dir, 'local.md');
  const frontmatter = { built: '2026-10-09', route: 'local', scope: { places: PLACES }, sources_tried: [], conflicts: [], entries };
  fs.writeFileSync(facts, ['---', dump(frontmatter).trimEnd(), '---', '', '# Local facts', ''].join('\n'));
  for (const [unit_id, unit_type] of Object.entries(SPECS)) {
    const spec = { unit_id, unit_type, inputs: { seo: { title: `${unit_id} title` }, sections: ['hero', 'faq'] } };
    fs.writeFileSync(path.join(specDir, `${unit_id}.yaml`), `# prep comment\n${dump(spec)}`);
  }
  fs.writeFileSync(path.join(specDir, 'internal-links.yaml'), dump({ links: [] }));
  return { facts, specDir };
}

function allocate(facts: string, specDir: string, units: Request[]): Run {
  const result = Bun.spawnSync(['bun', SCRIPT, facts, specDir], {
    cwd: REPO_ROOT, stdin: Buffer.from(JSON.stringify({ units })), stdout: 'pipe', stderr: 'pipe'
  });
  const stdout = result.stdout.toString().trim();
  return { exitCode: result.exitCode, stdout: stdout === '' ? [] : stdout.split('\n'), stderr: result.stderr.toString() };
}

const specText = (specDir: string, unitId: string): string => fs.readFileSync(path.join(specDir, `${unitId}.yaml`), 'utf8');

function rows(specDir: string, unitId: string): Row[] {
  const spec = load(specText(specDir, unitId), { schema: CORE_SCHEMA }) as { inputs: { area_facts?: Row[] } };
  return spec.inputs.area_facts ?? [];
}

const snapshot = (specDir: string): Record<string, string> =>
  Object.fromEntries(fs.readdirSync(specDir).map((name) => [name, fs.readFileSync(path.join(specDir, name), 'utf8')]));

const researchIds = (specDir: string, unitIds: string[]): string[] =>
  unitIds.flatMap((unitId) => rows(specDir, unitId).filter((row) => row.origin === 'research').map((row) => row.id as string));

describe('allocate-area-facts create run', () => {
  const { facts, specDir } = setup('create', ENTRIES);
  const before = snapshot(specDir);
  const run = allocate(facts, specDir, REQUEST);

  test('exits 0 and prints one ALLOCATED line per requested unit', () => {
    expect(run.stderr).toBe('');
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toEqual(['ALLOCATED summit 2', ...SERVICES.map((id) => `ALLOCATED ${id} 2`), 'ALLOCATED homepage 2']);
  });

  test('no entry id appears in two units', () => {
    const ids = researchIds(specDir, REQUEST.map((unit) => unit.unit_id));
    expect(ids.length).toBe(10);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('sibling service pages of one place hold different types', () => {
    const types = SERVICES.flatMap((unitId) => rows(specDir, unitId).map((row) => row.type));
    expect(types.length).toBe(6);
    expect(new Set(types).size).toBe(types.length);
  });

  test('a location page takes one entry per covered place and other units spread across places', () => {
    expect(rows(specDir, 'summit').map((row) => row.place)).toEqual(['Summit', 'Chatham']);
    expect(new Set(rows(specDir, 'homepage').map((row) => row.place)).size).toBe(2);
  });

  test('a spec not in the request stays byte-identical with no area_facts key', () => {
    expect(specText(specDir, 'contact')).toBe(before['contact.yaml']);
    expect(specText(specDir, 'contact')).not.toContain('area_facts');
    expect(fs.readFileSync(path.join(specDir, 'internal-links.yaml'), 'utf8')).toBe(before['internal-links.yaml']);
  });
});

describe('allocate-area-facts exhaustion', () => {
  const { facts, specDir } = setup('exhausted', ENTRIES.filter((row) => ['summit-01', 'chatham-01'].includes((row as { id: string }).id)));
  const run = allocate(facts, specDir, REQUEST);

  test('prints EXHAUSTED per folder row', () => {
    expect(run.exitCode).toBe(0);
    expect(run.stdout.filter((line) => line.startsWith('EXHAUSTED '))).toEqual([
      'EXHAUSTED summit Chatham',
      ...SERVICES.map((id) => `EXHAUSTED ${id} Madison`),
      'EXHAUSTED homepage Summit'
    ]);
  });

  test('folder rows carry the scope folder_text and source_path', () => {
    expect(rows(specDir, 'summit')).toEqual([
      expect.objectContaining({ origin: 'research', id: 'summit-01' }),
      { origin: 'folder', place: 'Chatham', text: 'runners and youth athletes', source_path: 'locations/summit/geo-areas.md' }
    ]);
    expect(rows(specDir, 'drain-cleaning')).toEqual([
      { origin: 'folder', place: 'Madison', text: 'college town patients', source_path: 'locations/madison/geo-areas.md' }
    ]);
  });
});

describe('allocate-area-facts location page with an entry-less place', () => {
  const { facts, specDir } = setup('entry-less', ENTRIES.filter((row) => (row as { place: string }).place !== 'Chatham'));
  const run = allocate(facts, specDir, [{ unit_id: 'summit', places: ['Summit', 'Chatham'] }]);

  test('takes no second entry from another place and gives the empty place a folder row', () => {
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toEqual(['ALLOCATED summit 1', 'EXHAUSTED summit Chatham']);
    expect(rows(specDir, 'summit')).toEqual([
      expect.objectContaining({ origin: 'research', place: 'Summit' }),
      { origin: 'folder', place: 'Chatham', text: 'runners and youth athletes', source_path: 'locations/summit/geo-areas.md' }
    ]);
  });
});

describe('allocate-area-facts rewrite run', () => {
  const { facts, specDir } = setup('rewrite', ENTRIES);
  const first = allocate(facts, specDir, REQUEST);
  const before = snapshot(specDir);
  const second = allocate(facts, specDir, [{ unit_id: 'water-heater', places: ['Madison'] }]);
  const after = snapshot(specDir);

  test('leaves every other spec byte-identical', () => {
    expect([first.exitCode, second.exitCode]).toEqual([0, 0]);
    expect(second.stdout).toEqual(['ALLOCATED water-heater 2']);
    const { 'water-heater.yaml': _rewritten, ...others } = after;
    const { 'water-heater.yaml': _earlier, ...othersBefore } = before;
    expect(others).toEqual(othersBefore);
  });

  test('never assigns an id another spec holds', () => {
    const held = new Set(researchIds(specDir, Object.keys(SPECS).filter((id) => id !== 'water-heater')));
    const mine = researchIds(specDir, ['water-heater']);
    expect(mine.length).toBe(2);
    expect(mine.filter((id) => held.has(id))).toEqual([]);
  });
});

describe('allocate-area-facts request errors', () => {
  test('an unknown unit id exits 1 with UNIT_UNKNOWN', () => {
    const { facts, specDir } = setup('unknown', ENTRIES);
    const before = snapshot(specDir);
    const run = allocate(facts, specDir, [{ unit_id: 'summit', places: ['Summit'] }, { unit_id: 'nope', places: ['Summit'] }]);
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain('allocate-area-facts: UNIT_UNKNOWN: ');
    expect(run.stderr).toContain('nope');
    expect(snapshot(specDir)).toEqual(before);
  });

  test('a place absent from scope.places prints UNRESEARCHED once', () => {
    const { facts, specDir } = setup('unresearched', ENTRIES);
    const run = allocate(facts, specDir, [
      { unit_id: 'summit', places: ['Summit', 'Springfield'] },
      { unit_id: 'homepage', places: ['Springfield', 'Madison'] }
    ]);
    expect(run.exitCode).toBe(0);
    expect(run.stdout.filter((line) => line.startsWith('UNRESEARCHED '))).toEqual(['UNRESEARCHED Springfield']);
    expect(rows(specDir, 'summit').map((row) => row.place)).toEqual(['Summit']);
  });
});
