/**
 * area-facts-allocation.test.ts
 *
 * Proves allocate-area-facts.ts gives each requested unit spec its own
 * inputs.area_facts rows: no entry in two units, sibling pages of one place
 * spread across types, owner text when entries run out, and specs outside the
 * request left byte-identical.
 *
 * Inputs come from the local-area-facts recording (scripts/capture-local.ts
 * --case local): the S3 facts file, the S4 spec names and unit types, and the
 * request S4 prep piped into the allocator. The entry-less location case keeps
 * a FIXTURE facts file: it needs a place that has scope but no entries and is
 * requested alone.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import { CORE_SCHEMA, dump, load } from 'js-yaml';
import { allocateRequestOf, sessionAt } from './fixtures/client-voice-spine/replay';
import { parseLocalFacts, placesWithoutEntries, type LocalFacts } from '../../skills/write-research-voc/scripts/check-local-facts';

const REPO_ROOT: string = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPT: string = path.join(REPO_ROOT, '.claude', 'skills', 'write-content', 'scripts', 'allocate-area-facts.ts');
const TEMP: string = fs.mkdtempSync(path.join(os.tmpdir(), 'area-facts-allocation-'));

afterAll(() => fs.rmSync(TEMP, { recursive: true, force: true }));

type Row = { origin: 'research' | 'folder'; id?: string; place: string; type?: string; text?: string; source_path?: string };
type Request = { unit_id: string; places: string[] };
type Run = { exitCode: number; stdout: string[]; stderr: string };
type RecordedSpec = { unit_id: string; unit_type: string; inputs: { area_facts?: Row[] } };

const RECORDING: string = path.join(import.meta.dir, 'fixtures', 'client-voice-spine', 'local', 'recording');
const RECORDED_SPECS: string = path.join(RECORDING, 'snapshots', 's4', 'unit-specs');
const FACTS_TEXT: string = fs.readFileSync(path.join(RECORDING, 'snapshots', 's3', 'business', 'facts', 'local.md'), 'utf8');
const FACTS: LocalFacts = parseLocalFacts(FACTS_TEXT);

const RECORDED: RecordedSpec[] = fs.readdirSync(RECORDED_SPECS)
  .filter((name) => name.endsWith('.yaml') && !name.startsWith('_') && name !== 'internal-links.yaml')
  .sort()
  .map((name) => load(fs.readFileSync(path.join(RECORDED_SPECS, name), 'utf8'), { schema: CORE_SCHEMA }) as RecordedSpec);
const SPECS: Record<string, string> = Object.fromEntries(RECORDED.map((spec): [string, string] => [spec.unit_id, spec.unit_type]));
const unitsOfType = (unitType: string): string[] => RECORDED.filter((spec) => spec.unit_type === unitType).map((spec) => spec.unit_id);
const [LOCATION] = unitsOfType('location-page');
const [HOMEPAGE] = unitsOfType('core-homepage');
// The request S4 prep piped into the allocator.
const REQUEST: Request[] = allocateRequestOf(sessionAt(RECORDING, '04-s4-prep')).units;
const SERVICES: string[] = REQUEST.map((unit) => unit.unit_id).filter((unitId) => SPECS[unitId] === 'service-page');
const recordedResearchCount = (unitId: string): number =>
  (RECORDED.find((spec) => spec.unit_id === unitId)?.inputs.area_facts ?? []).filter((row) => row.origin === 'research').length;
const folderRow = (place: string): Row => {
  const scope = FACTS.scope.places.find((row) => row.place === place);
  if (scope === undefined) throw new Error('recorded scope has no place ' + place);
  return { origin: 'folder', place, text: scope.folder_text, source_path: scope.source_path };
};

// Recorded scope places with no entries (Quillmere Hollow in the recording).
const ENTRY_LESS: string[] = placesWithoutEntries(FACTS);
// Requested places the facts file has no scope row for: the allocator reports each once.
const unresearchedIn = (units: Request[]): string[] =>
  [...new Set(units.flatMap((unit) => unit.places))].filter((place) => !FACTS.scope.places.some((row) => row.place === place));
const firstEntryId = (place: string): string => {
  const found = FACTS.entries.find((row) => row.place === place);
  if (found === undefined) throw new Error('recorded facts have no entry for ' + place);
  return found.id;
};

// Recorded facts text with only the named entries kept.
function trimmedFacts(ids: string[]): string {
  const [, frontmatter, ...body] = FACTS_TEXT.split(/^---$/m);
  const record = load(frontmatter, { schema: CORE_SCHEMA }) as { entries: { id: string }[] };
  return ['---', dump({ ...record, entries: record.entries.filter((row) => ids.includes(row.id)) }).trimEnd(), '---' + body.join('---')].join('\n');
}

function writeSpecs(specDir: string, specs: Record<string, string>): void {
  fs.mkdirSync(specDir, { recursive: true });
  for (const [unit_id, unit_type] of Object.entries(specs)) {
    const spec = { unit_id, unit_type, inputs: { seo: { title: `${unit_id} title` }, sections: ['hero', 'faq'] } };
    fs.writeFileSync(path.join(specDir, `${unit_id}.yaml`), `# prep comment\n${dump(spec)}`);
  }
  fs.writeFileSync(path.join(specDir, 'internal-links.yaml'), dump({ links: [] }));
}

function setupRecorded(name: string, factsText: string): { facts: string; specDir: string } {
  const dir = path.join(TEMP, name);
  const specDir = path.join(dir, 'unit-specs');
  writeSpecs(specDir, SPECS);
  const facts = path.join(dir, 'local.md');
  fs.writeFileSync(facts, factsText);
  return { facts, specDir };
}

// FIXTURE input for the entry-less location case.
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

const FIXTURE_SPECS: Record<string, string> = {
  summit: 'location-page',
  'drain-cleaning': 'service-page',
  'water-heater': 'service-page',
  'sewer-repair': 'service-page',
  homepage: 'core-homepage',
  contact: 'core-contact'
};

function setup(name: string, entries: object[]): { facts: string; specDir: string } {
  const dir = path.join(TEMP, name);
  const specDir = path.join(dir, 'unit-specs');
  writeSpecs(specDir, FIXTURE_SPECS);
  const facts = path.join(dir, 'local.md');
  const frontmatter = { built: '2026-10-09', route: 'local', scope: { places: PLACES }, sources_tried: [], conflicts: [], entries };
  fs.writeFileSync(facts, ['---', dump(frontmatter).trimEnd(), '---', '', '# Local facts', ''].join('\n'));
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
  const { facts, specDir } = setupRecorded('create', FACTS_TEXT);
  const before = snapshot(specDir);
  const run = allocate(facts, specDir, REQUEST);

  test('exits 0 and prints one ALLOCATED line per requested unit', () => {
    expect(run.stderr).toBe('');
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toEqual([
      ...REQUEST.map((unit) => `ALLOCATED ${unit.unit_id} ${recordedResearchCount(unit.unit_id)}`),
      ...ENTRY_LESS.map((place) => `EXHAUSTED ${LOCATION} ${place}`),
      ...unresearchedIn(REQUEST).map((place) => `UNRESEARCHED ${place}`)
    ]);
  });

  test('no entry id appears in two units', () => {
    const ids = researchIds(specDir, REQUEST.map((unit) => unit.unit_id));
    expect(ids.length).toBe(REQUEST.reduce((sum, unit) => sum + recordedResearchCount(unit.unit_id), 0));
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('sibling service pages of one place hold different types where the place has enough types', () => {
    const serviceRows: Row[] = SERVICES.flatMap((unitId) => rows(specDir, unitId));
    expect(serviceRows.length).toBe(2 * SERVICES.length);
    for (const place of new Set(serviceRows.map((row) => row.place))) {
      const types = serviceRows.filter((row) => row.place === place).map((row) => row.type);
      const available: number = new Set(FACTS.entries.filter((entry) => entry.place === place).map((entry) => entry.type)).size;
      expect(new Set(types).size, place).toBe(Math.min(types.length, available));
    }
  });

  test('a location page takes one entry per covered place and other units spread across places', () => {
    const requested: string[] = REQUEST.find((unit) => unit.unit_id === LOCATION)?.places ?? [];
    const gaps: string[] = ENTRY_LESS.filter((place) => requested.includes(place));
    expect(gaps.length).toBeGreaterThan(0);
    const locationRows: Row[] = rows(specDir, LOCATION);
    expect(locationRows.filter((row) => row.origin === 'research').map((row) => row.place).sort())
      .toEqual(requested.filter((place) => FACTS.entries.some((row) => row.place === place)).sort());
    expect(locationRows.filter((row) => row.origin === 'folder')).toEqual(gaps.map(folderRow));
    expect(run.stdout.filter((line) => line.startsWith(`EXHAUSTED ${LOCATION} `))).toEqual(gaps.map((place) => `EXHAUSTED ${LOCATION} ${place}`));
    for (const unitId of SERVICES) expect(new Set(rows(specDir, unitId).map((row) => row.place)).size, unitId).toBe(2);
  });

  test('a spec not in the request stays byte-identical with no area_facts key', () => {
    const unrequested: string[] = Object.keys(SPECS).filter((unitId) => !REQUEST.some((unit) => unit.unit_id === unitId));
    expect(unrequested.length).toBeGreaterThan(0);
    for (const unitId of unrequested) {
      expect(specText(specDir, unitId)).toBe(before[`${unitId}.yaml`]);
      expect(specText(specDir, unitId)).not.toContain('area_facts');
    }
    expect(fs.readFileSync(path.join(specDir, 'internal-links.yaml'), 'utf8')).toBe(before['internal-links.yaml']);
  });
});

describe('allocate-area-facts exhaustion', () => {
  // Keep only the first recorded entry of the first two scope places.
  const [placeA, placeB] = FACTS.scope.places.map((row) => row.place);
  const { facts, specDir } = setupRecorded('exhausted', trimmedFacts([firstEntryId(placeA), firstEntryId(placeB)]));
  const run = allocate(facts, specDir, REQUEST);
  const [first, second, third] = SERVICES;

  test('prints EXHAUSTED per folder row', () => {
    expect(run.exitCode).toBe(0);
    expect(run.stdout.filter((line) => line.startsWith('EXHAUSTED '))).toEqual([
      `EXHAUSTED ${first} ${placeB}`,
      `EXHAUSTED ${second} ${placeA}`,
      `EXHAUSTED ${third} ${placeA}`,
      `EXHAUSTED ${third} ${placeB}`,
      ...FACTS.scope.places.map((row) => `EXHAUSTED ${LOCATION} ${row.place}`)
    ]);
  });

  test('folder rows carry the scope folder_text and source_path', () => {
    expect(rows(specDir, first)).toEqual([
      expect.objectContaining({ origin: 'research', id: firstEntryId(placeA) }),
      folderRow(placeB)
    ]);
    expect(rows(specDir, third)).toEqual([folderRow(placeA), folderRow(placeB)]);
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
  // The unit S7 rewrote in the recording.
  const [rewritten] = (JSON.parse(fs.readFileSync(path.join(RECORDING, '07-s7-prep-rewrite', 'handoff.json'), 'utf8')) as { inputs: { rewrite_unit_ids: string[] } }).inputs.rewrite_unit_ids;
  const { facts, specDir } = setupRecorded('rewrite', FACTS_TEXT);
  const first = allocate(facts, specDir, REQUEST);
  const before = snapshot(specDir);
  const second = allocate(facts, specDir, REQUEST.filter((unit) => unit.unit_id === rewritten));
  const after = snapshot(specDir);

  test('leaves every other spec byte-identical', () => {
    expect([first.exitCode, second.exitCode]).toEqual([0, 0]);
    expect(second.stdout).toEqual([
      `ALLOCATED ${rewritten} 2`,
      ...unresearchedIn(REQUEST.filter((unit) => unit.unit_id === rewritten)).map((place) => `UNRESEARCHED ${place}`)
    ]);
    const { [`${rewritten}.yaml`]: _rewritten, ...others } = after;
    const { [`${rewritten}.yaml`]: _earlier, ...othersBefore } = before;
    expect(others).toEqual(othersBefore);
  });

  test('never assigns an id another spec holds', () => {
    const held = new Set(researchIds(specDir, Object.keys(SPECS).filter((id) => id !== rewritten)));
    const mine = researchIds(specDir, [rewritten]);
    expect(mine.length).toBe(2);
    expect(mine.filter((id) => held.has(id))).toEqual([]);
  });
});

describe('allocate-area-facts request errors', () => {
  test('an unknown unit id exits 1 with UNIT_UNKNOWN', () => {
    const { facts, specDir } = setupRecorded('unknown', FACTS_TEXT);
    const before = snapshot(specDir);
    const run = allocate(facts, specDir, [{ unit_id: LOCATION, places: ['Summit'] }, { unit_id: 'nope', places: ['Summit'] }]);
    expect(run.exitCode).toBe(1);
    expect(run.stderr).toContain('allocate-area-facts: UNIT_UNKNOWN: ');
    expect(run.stderr).toContain('nope');
    expect(snapshot(specDir)).toEqual(before);
  });

  test('a place absent from scope.places prints UNRESEARCHED once', () => {
    const { facts, specDir } = setupRecorded('unresearched', FACTS_TEXT);
    const run = allocate(facts, specDir, [
      { unit_id: LOCATION, places: ['Summit', 'Springfield'] },
      { unit_id: HOMEPAGE, places: ['Springfield', 'Madison'] }
    ]);
    expect(run.exitCode).toBe(0);
    expect(run.stdout.filter((line) => line.startsWith('UNRESEARCHED '))).toEqual(['UNRESEARCHED Springfield']);
    expect(rows(specDir, LOCATION).map((row) => row.place)).toEqual(['Summit']);
  });
});
