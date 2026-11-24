/**
 * Business facts check (business-facts-records criteria 2, 5, 6)
 *
 * Runs check-business-facts.ts as a CLI on temp business folders and two small
 * location lists built from real list names, and calls the services reader the
 * keyword research scripts use.
 * - gbp-profiles.yaml: a missing place_id or primary category, an office_type outside
 *   plb/sab, and a read_place absent from either list are refused naming office and field
 * - services.yaml: missing means no exceptions and no aliases; valid is read; invalid is
 *   refused naming the field
 * - market.yaml: read_place checked against both lists; a model outside the allowed set
 *   is refused naming the field
 * - office-coordinates.yaml (office-coordinates-reach-schema criterion 2): required on the local
 *   route; a missing file, a name or order mismatch with gbp-profiles.yaml, non-null SAB
 *   coordinates and out-of-range or non-finite numbers are refused; build-office-coordinates.ts
 *   prints nothing and exits 1 when the profiles build stops on any office
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import { readServicesFacts } from '../../skills/admin-add-business-records/scripts/business-facts';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const CHECK = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts', 'check-business-facts.ts');
const BUILD_COORDINATES = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts', 'build-office-coordinates.ts');
const IA_BUFFALO = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine', 'buffalo');

// Acadiana is a real SERP-only name: present in the SERP list, absent from the Ads list.
const BOTH = ['United States', 'New York,United States', 'Buffalo,New York,United States', 'Sanborn,New York,United States'];
const SERP_ONLY = 'Acadiana,Louisiana,United States';
const NEITHER = 'Atlantis,New York,United States';

type Run = { status: number | null; stdout: string; stderr: string };

const scratch: string[] = [];

function tempDir(label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `business-facts-check-${label}-`));
  scratch.push(dir);
  return dir;
}

function listFile(dir: string, name: string, names: string[]): string {
  const file = path.join(dir, name);
  const rows = names.map((location_name: string, index: number) => ({
    location_code: 1000 + index,
    location_name,
    location_code_parent: null,
    country_iso_code: 'US',
    location_type: 'City'
  }));
  fs.writeFileSync(file, JSON.stringify({ status_code: 20000, cost: 0, tasks: [{ status_code: 20000, result: rows }] }), 'utf8');
  return file;
}

const listDir = tempDir('lists');
const LISTS = {
  serp: listFile(listDir, 'locations-us.json', [...BOTH, SERP_ONLY]),
  ads: listFile(listDir, 'locations-ads-us.json', [...BOTH, 'Ads Only Place,New York,United States'])
};
const ADS_ONLY = 'Ads Only Place,New York,United States';

function business(files: Record<string, string>): string {
  const dir = path.join(tempDir('business'), 'business');
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text, 'utf8');
  }
  return dir;
}

function check(dir: string, scope: string): Run {
  const result = spawnSync('bun', [CHECK, '--business', dir, '--scope', scope, '--serp-list', LISTS.serp, '--ads-list', LISTS.ads], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

type OfficeFields = Record<string, string | string[] | null>;

const VALID_OFFICE: OfficeFields = {
  name: 'buffalo-ny',
  place_id: 'ChIJs1WF1tt80G0RbtlXTVjq0pc',
  phone: '+1716-800-2847',
  primary_category: 'Pest control service',
  secondary_categories: [],
  office_type: 'plb',
  read_place: 'Buffalo,New York,United States'
};

const SECOND_OFFICE: OfficeFields = {
  name: 'sanborn-ny',
  place_id: 'ChIJC1rJs2Bj04kRrj0aPmFfn_U',
  phone: '+1716-800-2847',
  primary_category: 'Pest control service',
  secondary_categories: ['Service establishment'],
  office_type: 'sab',
  read_place: 'Sanborn,New York,United States'
};

function gbpYaml(offices: OfficeFields[]): string {
  return JSON.stringify({ offices }, null, 2) + '\n';
}

// One [name, coordinates] row per office; coordinates is the raw YAML value so .nan and .inf can be written.
const STOREFRONT = '{latitude: 42.8754464, longitude: -78.8559144}';
function coordinatesYaml(rows: [string, string][]): string {
  return 'offices:\n' + rows.map(([name, coordinates]: [string, string]) => `  - name: ${name}\n    coordinates: ${coordinates}\n`).join('');
}
const ONE_COORDINATES = coordinatesYaml([['buffalo-ny', STOREFRONT]]);
const TWO_COORDINATES = coordinatesYaml([['buffalo-ny', STOREFRONT], ['sanborn-ny', 'null']]);

function without(office: OfficeFields, field: string): OfficeFields {
  return Object.fromEntries(Object.entries(office).filter(([key]) => key !== field));
}

function expectRefused(result: Run, needles: string[]): void {
  expect(result.status, result.stdout + result.stderr).toBe(1);
  for (const needle of needles) {
    expect(result.stderr, `stderr names ${needle}`).toContain(needle);
  }
}

afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

describe('gbp-profiles.yaml (criterion 2)', () => {
  test('a valid two-office record passes', () => {
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, SECOND_OFFICE]), 'facts/office-coordinates.yaml': TWO_COORDINATES }), 'local');
    expect(result.status, result.stderr).toBe(0);
  });

  for (const field of ['place_id', 'primary_category']) {
    test(`a missing ${field} on the second office is refused naming office and field`, () => {
      const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, without(SECOND_OFFICE, field)]) }), 'local');
      expectRefused(result, ['sanborn-ny', field]);
    });

    test(`a blank ${field} is refused naming office and field`, () => {
      const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([{ ...VALID_OFFICE, [field]: '' }, SECOND_OFFICE]) }), 'local');
      expectRefused(result, ['buffalo-ny', field]);
    });
  }

  test('an office_type outside plb/sab is refused naming office and field', () => {
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, { ...SECOND_OFFICE, office_type: 'hybrid' }]) }), 'local');
    expectRefused(result, ['sanborn-ny', 'office_type']);
  });

  test('a read_place absent from the Ads list is refused naming office, field and list', () => {
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, { ...SECOND_OFFICE, read_place: SERP_ONLY }]) }), 'local');
    expectRefused(result, ['sanborn-ny', 'read_place', 'ads']);
  });

  test('a read_place absent from the SERP list is refused naming office, field and list', () => {
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([{ ...VALID_OFFICE, read_place: ADS_ONLY }, SECOND_OFFICE]) }), 'local');
    expectRefused(result, ['buffalo-ny', 'read_place', 'serp']);
  });

  test('a read_place absent from both lists is refused', () => {
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, { ...SECOND_OFFICE, read_place: NEITHER }]) }), 'local');
    expectRefused(result, ['sanborn-ny', 'read_place']);
  });
});

describe('services.yaml (criterion 5)', () => {
  const VALID_SERVICES = 'always_page:\n  - Bee Removal\nnever_page:\n  - Tick Exterminator\naliases:\n  Mouse Control:\n    - mouse exterminator\n    - mice removal\n';

  test('a missing services file gives no exceptions and no aliases', () => {
    const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]), 'facts/office-coordinates.yaml': ONE_COORDINATES });
    expect(readServicesFacts(dir)).toEqual({ always_page: [], never_page: [], aliases: {} });
    expect(check(dir, 'local').status).toBe(0);
  });

  test('a valid services file is read with its exceptions and aliases', () => {
    const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]), 'facts/office-coordinates.yaml': ONE_COORDINATES, 'facts/services.yaml': VALID_SERVICES });
    expect(readServicesFacts(dir)).toEqual({
      always_page: ['Bee Removal'],
      never_page: ['Tick Exterminator'],
      aliases: { 'Mouse Control': ['mouse exterminator', 'mice removal'] }
    });
    expect(check(dir, 'local').status).toBe(0);
  });

  test('a services file with only aliases reads empty exception lists', () => {
    const dir = business({ 'facts/services.yaml': 'aliases:\n  Rodent Control:\n    - rodent removal\n' });
    expect(readServicesFacts(dir)).toEqual({ always_page: [], never_page: [], aliases: { 'Rodent Control': ['rodent removal'] } });
  });

  for (const [label, text, field] of [
    ['always_page not a list', 'always_page: Bee Removal\n', 'always_page'],
    ['never_page holding a blank entry', 'never_page:\n  - ""\n', 'never_page'],
    ['an alias value not a list', 'aliases:\n  Mouse Control: mouse exterminator\n', 'aliases'],
    ['an unknown key', 'always_pages:\n  - Bee Removal\n', 'always_pages']
  ] as const) {
    test(`${label} is refused naming the field`, () => {
      const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]), 'facts/services.yaml': text });
      expectRefused(check(dir, 'local'), ['services.yaml', field]);
      expect(() => readServicesFacts(dir)).toThrow(field);
    });
  }
});

describe('market.yaml (criterion 6)', () => {
  test('a valid market file with every key passes', () => {
    const dir = business({ 'facts/market.yaml': 'read_place: United States\nbusiness_model: B2B\necommerce_model: DTC\n' });
    expect(check(dir, 'national').status, check(dir, 'national').stderr).toBe(0);
  });

  for (const value of ['B2B', 'B2C', 'B2B2C', 'D2C']) {
    test(`business_model ${value} passes`, () => {
      expect(check(business({ 'facts/market.yaml': `business_model: ${value}\n` }), 'national').status).toBe(0);
    });
  }

  for (const value of ['B2C', 'DTC', 'MARKETPLACE', 'B2B']) {
    test(`ecommerce_model ${value} passes`, () => {
      expect(check(business({ 'facts/market.yaml': `ecommerce_model: ${value}\n` }), 'ecommerce').status).toBe(0);
    });
  }

  test('a read_place absent from the Ads list is refused naming field and list', () => {
    expectRefused(check(business({ 'facts/market.yaml': `read_place: ${SERP_ONLY}\n` }), 'national'), ['market.yaml', 'read_place', 'ads']);
  });

  test('a read_place absent from the SERP list is refused naming field and list', () => {
    expectRefused(check(business({ 'facts/market.yaml': `read_place: ${ADS_ONLY}\n` }), 'ecommerce'), ['market.yaml', 'read_place', 'serp']);
  });

  test('a business_model outside the allowed set is refused naming the field', () => {
    expectRefused(check(business({ 'facts/market.yaml': 'business_model: B2X\n' }), 'national'), ['market.yaml', 'business_model']);
  });

  test('an ecommerce_model outside the allowed set is refused naming the field', () => {
    expectRefused(check(business({ 'facts/market.yaml': 'ecommerce_model: RETAIL\n' }), 'ecommerce'), ['market.yaml', 'ecommerce_model']);
  });
});

describe('market.yaml regions (market-region-pick criterion 2) [mr-c2]', () => {
  test('a bare region name and a {name, offices} region both pass', () => {
    const dir = business({
      'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, SECOND_OFFICE]),
      'facts/office-coordinates.yaml': TWO_COORDINATES,
      'facts/market.yaml': 'regions:\n  - Western New York\n  - name: Buffalo Niagara\n    offices:\n      - buffalo-ny\n'
    });
    expect(check(dir, 'local').status, check(dir, 'local').stderr).toBe(0);
  });

  test('an offices name that is no gbp-profiles office is refused naming it', () => {
    const dir = business({
      'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]),
      'facts/market.yaml': 'regions:\n  - name: Erie Basin\n    offices:\n      - ghost-ny\n'
    });
    expectRefused(check(dir, 'local'), ['market.yaml', 'ghost-ny', 'gbp-profiles']);
  });

  test('an empty offices list is refused naming the region form', () => {
    const dir = business({
      'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]),
      'facts/market.yaml': 'regions:\n  - name: Nowhere\n    offices: []\n'
    });
    expectRefused(check(dir, 'local'), ['market.yaml', 'offices']);
  });

  test('a {name, offices} entry under a scope with no gbp-profiles is refused naming the office', () => {
    const dir = business({
      'facts/market.yaml': 'regions:\n  - name: Somewhere\n    offices:\n      - buffalo-ny\n'
    });
    expectRefused(check(dir, 'national'), ['market.yaml', 'buffalo-ny']);
  });
});

describe('office-coordinates.yaml (office-coordinates-reach-schema criterion 2)', () => {
  const withCoordinates = (text: string): string => business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, SECOND_OFFICE]), 'facts/office-coordinates.yaml': text });

  test('a record matching gbp-profiles.yaml passes and is listed as checked', () => {
    const result = check(withCoordinates(TWO_COORDINATES), 'local');
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.split('\n')).toContain('checked facts/office-coordinates.yaml');
  });

  test('a storefront without coordinates is null and passes', () => {
    const result = check(withCoordinates(coordinatesYaml([['buffalo-ny', 'null'], ['sanborn-ny', 'null']])), 'local');
    expect(result.status, result.stderr).toBe(0);
  });

  test('coordinates on the range edges pass', () => {
    const result = check(withCoordinates(coordinatesYaml([['buffalo-ny', '{latitude: -90, longitude: 180}'], ['sanborn-ny', 'null']])), 'local');
    expect(result.status, result.stderr).toBe(0);
  });

  test('a missing file on the local route is refused naming the file and its rebuild', () => {
    const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, SECOND_OFFICE]) });
    expectRefused(check(dir, 'local'), ['MISSING_BUSINESS_DATA', 'office-coordinates.yaml', 'build-office-coordinates']);
  });

  for (const [label, rows] of [
    ['an office name not in gbp-profiles.yaml', [['buffalo-ny', STOREFRONT], ['lockport-ny', 'null']]],
    ['offices out of gbp-profiles.yaml order', [['sanborn-ny', 'null'], ['buffalo-ny', STOREFRONT]]],
    ['a gbp-profiles.yaml office left out', [['buffalo-ny', STOREFRONT]]],
    ['one row whose name joins every gbp-profiles.yaml office', [['"buffalo-ny\\nsanborn-ny"', STOREFRONT]]]
  ] as [string, [string, string][]][]) {
    test(`${label} is refused naming the file and its rebuild`, () => {
      expectRefused(check(withCoordinates(coordinatesYaml(rows)), 'local'), ['office-coordinates.yaml', 'build-office-coordinates']);
    });
  }

  test('coordinates on a SAB office are refused naming the office', () => {
    const result = check(withCoordinates(coordinatesYaml([['buffalo-ny', STOREFRONT], ['sanborn-ny', STOREFRONT]])), 'local');
    expectRefused(result, ['office-coordinates.yaml', 'sanborn-ny', 'coordinates']);
  });

  for (const [label, value, field] of [
    ['a latitude above 90', '{latitude: 90.5, longitude: -78.8559144}', 'latitude'],
    ['a latitude below -90', '{latitude: -91, longitude: -78.8559144}', 'latitude'],
    ['a longitude above 180', '{latitude: 42.8754464, longitude: 180.1}', 'longitude'],
    ['a longitude below -180', '{latitude: 42.8754464, longitude: -181}', 'longitude'],
    ['a NaN latitude', '{latitude: .nan, longitude: -78.8559144}', 'latitude'],
    ['an infinite longitude', '{latitude: 42.8754464, longitude: -.inf}', 'longitude'],
    ['a latitude written as text', '{latitude: "42.8754464", longitude: -78.8559144}', 'latitude']
  ] as const) {
    test(`${label} is refused naming the office and field`, () => {
      const result = check(withCoordinates(coordinatesYaml([['buffalo-ny', value], ['sanborn-ny', 'null']])), 'local');
      expectRefused(result, ['office-coordinates.yaml', 'buffalo-ny', field]);
    });
  }
});

describe('build-office-coordinates.ts stops with the profiles build (office-coordinates-reach-schema criterion 2)', () => {
  const lists = {
    serp: listFile(listDir, 'buffalo-serp.json', [...BOTH, 'Niagara Falls,New York,United States', SERP_ONLY]),
    ads: listFile(listDir, 'buffalo-ads.json', [...BOTH, 'Niagara Falls,New York,United States'])
  };
  const buildCoordinates = (confirmation: string | null): Run => {
    const result = spawnSync('bun', [
      BUILD_COORDINATES,
      '--offices', path.join(IA_BUFFALO, 'offices.yaml'),
      '--serp-list', lists.serp,
      '--ads-list', lists.ads,
      ...(confirmation === null ? [] : ['--confirm', confirmation])
    ], { cwd: ROOT, encoding: 'utf8' });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  };
  const confirmation = (text: string): string => {
    const file = path.join(tempDir('confirm'), 'confirmation.yaml');
    fs.writeFileSync(file, text, 'utf8');
    return file;
  };

  test('the confirmed Buffalo build prints a row for every office', () => {
    const built = buildCoordinates(path.join(IA_BUFFALO, 'confirmation.yaml'));
    expect(built.status, built.stderr).toBe(0);
    for (const office of ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']) expect(built.stdout).toContain(office);
  });

  test('a storefront listing without coordinates gives null (design decision 4)', () => {
    const dir = tempDir('no-coordinates');
    const offices = load(fs.readFileSync(path.join(IA_BUFFALO, 'offices.yaml'), 'utf8')) as { offices: Record<string, string>[] };
    const rows = offices.offices.map((office: Record<string, string>) => {
      const response = path.resolve(IA_BUFFALO, office.response!);
      if (office.name !== 'niagara-falls-ny') return { ...office, response };
      const body = JSON.parse(fs.readFileSync(response, 'utf8')) as { tasks: { result: { items: Record<string, unknown>[] }[] }[] };
      body.tasks[0]!.result[0]!.items[0] = { ...body.tasks[0]!.result[0]!.items[0], latitude: null, longitude: null };
      const stripped = path.join(dir, 'niagara-falls-ny.json');
      fs.writeFileSync(stripped, JSON.stringify(body), 'utf8');
      return { ...office, response: stripped };
    });
    const officesFile = path.join(dir, 'offices.yaml');
    fs.writeFileSync(officesFile, JSON.stringify({ offices: rows }), 'utf8');
    const result = spawnSync('bun', [BUILD_COORDINATES, '--offices', officesFile, '--serp-list', lists.serp, '--ads-list', lists.ads, '--confirm', path.join(IA_BUFFALO, 'confirmation.yaml')], { cwd: ROOT, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(0);
    const record = load(result.stdout) as { offices: { name: string; coordinates: { latitude: number; longitude: number } | null }[] };
    expect(record.offices.find((row) => row.name === 'niagara-falls-ny')!.coordinates).toBeNull();
    expect(record.offices.find((row) => row.name === 'buffalo-ny')!.coordinates).not.toBeNull();
  });

  test('without the confirmation the shared phone stops two offices and nothing is printed for any office', () => {
    const stopped = buildCoordinates(null);
    expect(stopped.status, stopped.stderr).toBe(1);
    expect(stopped.stdout).toBe('');
    expect(stopped.stderr).toContain('CONFIRMATION_REQUIRED');
  });

  test('a confirmed read_place outside the Ads list stops the build and nothing is printed', () => {
    const stopped = buildCoordinates(confirmation(
      `offices:\n  buffalo-ny:\n    place_id: ChIJs1WF1tt80G0RbtlXTVjq0pc\n  sanborn-ny:\n    place_id: ChIJC1rJs2Bj04kRrj0aPmFfn_U\n    read_place: ${SERP_ONLY}\n`
    ));
    expect(stopped.status, stopped.stderr).toBe(1);
    expect(stopped.stdout).toBe('');
    expect(stopped.stderr).toContain('read_place');
  });
});
