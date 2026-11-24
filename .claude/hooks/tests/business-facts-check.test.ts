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
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import { readServicesFacts } from '../../skills/admin-add-business-records/scripts/business-facts';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const CHECK = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts', 'check-business-facts.ts');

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
    const result = check(business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE, SECOND_OFFICE]) }), 'local');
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
    const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]) });
    expect(readServicesFacts(dir)).toEqual({ always_page: [], never_page: [], aliases: {} });
    expect(check(dir, 'local').status).toBe(0);
  });

  test('a valid services file is read with its exceptions and aliases', () => {
    const dir = business({ 'facts/gbp-profiles.yaml': gbpYaml([VALID_OFFICE]), 'facts/services.yaml': VALID_SERVICES });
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
