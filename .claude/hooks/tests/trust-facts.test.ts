/**
 * Trust facts record (trust-facts-record criteria 1, 2, 3)
 *
 * Runs check-business-facts.ts and build-trust-facts.ts as CLIs on temp business
 * folders, and calls the trust reader later phases use.
 * - facts/trust.yaml: a valid record passes; a key outside the schema, an empty value,
 *   or a disclosure page type that is not a known pageType is refused naming file and field
 * - without facts/trust.yaml the reader gives no trust facts and the check passes
 * - the build saves only confirmed candidates, refuses an unmarked candidate, and keeps an
 *   existing facts/trust.yaml by refusing to build over it
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import * as businessFacts from '../../skills/admin-add-business-records/scripts/business-facts';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const SCRIPTS = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts');
const CHECK = path.join(SCRIPTS, 'check-business-facts.ts');
const BUILD = path.join(SCRIPTS, 'build-trust-facts.ts');
const SERP_LIST = path.join(ROOT, 'integrations', 'tests', 'fixtures', 'dataforseo', 'locations-us.json');
const ADS_LIST = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine', 'recordings', 'locations-ads-us.json');
const TRUST = 'facts/trust.yaml';

type Run = { status: number | null; stdout: string; stderr: string };

const scratch: string[] = [];

function tempDir(label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `trust-facts-${label}-`));
  scratch.push(dir);
  return dir;
}

function business(files: Record<string, string>): string {
  const dir = path.join(tempDir('business'), 'business');
  fs.mkdirSync(dir, { recursive: true });
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text, 'utf8');
  }
  return dir;
}

function run(script: string, args: string[]): Run {
  const result = spawnSync('bun', [script, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function check(dir: string): Run {
  return run(CHECK, ['--business', dir, '--scope', 'national', '--serp-list', SERP_LIST, '--ads-list', ADS_LIST]);
}

function build(confirmation: string, dir: string): Run {
  const file = path.join(tempDir('confirm'), 'trust-confirmation.yaml');
  fs.writeFileSync(file, confirmation, 'utf8');
  return run(BUILD, ['--confirm', file, '--business', dir]);
}

function expectRefused(result: Run, needles: string[]): void {
  expect(result.status, result.stdout + result.stderr).toBe(1);
  for (const needle of needles) expect(result.stderr, `stderr names ${needle}`).toContain(needle);
}

const VALID_TRUST = [
  'licences:',
  '  - Registered IRS reporting agent',
  'insurance:',
  '  - Errors and omissions insurance',
  'guarantees:',
  '  - We pay any penalty caused by our filing error',
  'pricing_stance: Per-employee monthly pricing, published',
  'disclosures:',
  '  - text: Not a law firm; nothing here is legal advice.',
  '    page_types: [SOLUTION, RESOURCE]',
  ''
].join('\n');

const disclosure = (pageTypes: string): string =>
  `disclosures:\n  - text: Not tax advice.\n    page_types: ${pageTypes}\n`;

afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

describe('facts/trust.yaml check (criterion 1)', () => {
  test('a valid record with every key passes and is listed as checked', () => {
    const result = check(business({ [TRUST]: VALID_TRUST }));
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.split('\n')).toContain(`checked ${TRUST}`);
  });

  test('disclosures naming CUSTOM, SECONDARY and named template pageTypes pass', () => {
    const result = check(business({ [TRUST]: disclosure('[CUSTOM, SECONDARY, SERVICE, LOCATION, PRODUCT, CATEGORY]') }));
    expect(result.status, result.stderr).toBe(0);
  });

  for (const [label, text, field] of [
    ['an unknown top-level key', 'licenses:\n  - Licensed\n', 'licenses'],
    ['an unknown key on a disclosure', 'disclosures:\n  - text: Not tax advice.\n    page_types: [SOLUTION]\n    source: operator\n', 'source'],
    ['a licence given as a mapping', 'licences:\n  - text: Licensed\n', 'licences'],
    ['a blank licence', 'licences:\n  - ""\n', 'licences'],
    ['an empty guarantees list', 'guarantees: []\n', 'guarantees'],
    ['a null insurance value', 'insurance:\n', 'insurance'],
    ['a blank pricing_stance', 'pricing_stance: ""\n', 'pricing_stance'],
    ['a disclosure with blank text', 'disclosures:\n  - text: ""\n    page_types: [SOLUTION]\n', 'text'],
    ['a disclosure with no page_types', 'disclosures:\n  - text: Not tax advice.\n', 'page_types'],
    ['a disclosure with an empty page_types list', disclosure('[]'), 'page_types'],
    ['a disclosure page type that is not a pageType', disclosure('[SOLUTION, HOMEPAGE]'), 'HOMEPAGE'],
    ['a lowercase disclosure page type', disclosure('[service]'), 'service'],
    ['an empty file', '', TRUST]
  ] as const) {
    test(`${label} is refused naming file and field`, () => {
      expectRefused(check(business({ [TRUST]: text })), [TRUST, field]);
    });
  }

  test('a disclosure page type refusal names the disclosure and its page_types field', () => {
    expectRefused(check(business({ [TRUST]: disclosure('[HOMEPAGE]') })), [TRUST, 'disclosures', 'page_types']);
  });
});

describe('missing facts/trust.yaml (criterion 2)', () => {
  test('readers get no trust facts and the check passes without listing the file', () => {
    const dir = business({ 'facts/market.yaml': 'business_model: B2B\n' });
    expect(businessFacts.readTrustFacts(dir)).toEqual({
      licences: [],
      insurance: [],
      guarantees: [],
      pricing_stance: null,
      disclosures: []
    });
    const result = check(dir);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).not.toContain(TRUST);
  });

  test('a present record is read with its facts', () => {
    expect(businessFacts.readTrustFacts(business({ [TRUST]: VALID_TRUST }))).toEqual({
      licences: ['Registered IRS reporting agent'],
      insurance: ['Errors and omissions insurance'],
      guarantees: ['We pay any penalty caused by our filing error'],
      pricing_stance: 'Per-employee monthly pricing, published',
      disclosures: [{ text: 'Not a law firm; nothing here is legal advice.', page_types: ['SOLUTION', 'RESOURCE'] }]
    });
  });
});

const MIXED = [
  'candidates:',
  '  - fact: licences',
  '    text: Licensed applicator',
  '    source: old site about page',
  '    confirmed: true',
  '  - fact: licences',
  '    text: Master licence holder',
  '    source: old site homepage',
  '    confirmed: false',
  '  - fact: insurance',
  '    text: Fully insured',
  '    source: old site footer',
  '    confirmed: false',
  '  - fact: guarantees',
  '    text: Free re-treatment within 30 days',
  '    source: old site service page',
  '    confirmed: true',
  '  - fact: pricing_stance',
  '    text: Prices after a free inspection',
  '    source: old site about page',
  '    confirmed: true',
  '  - fact: pricing_stance',
  '    text: Lowest prices in town',
  '    source: old site banner',
  '    confirmed: false',
  '  - fact: disclosures',
  '    text: Licensed by the state pesticide board.',
  '    page_types: [SERVICE, CUSTOM]',
  '    source: operator',
  '    confirmed: true',
  '  - fact: disclosures',
  '    text: Results not guaranteed.',
  '    page_types: [SERVICE]',
  '    source: old site footer',
  '    confirmed: false',
  ''
].join('\n');

const candidate = (fact: string, text: string, confirmed: string): string =>
  `  - fact: ${fact}\n    text: ${text}\n    source: old site\n${confirmed === '' ? '' : `    confirmed: ${confirmed}\n`}`;

describe('build-trust-facts.ts (criterion 3)', () => {
  test('only confirmed candidates are written', () => {
    const built = build(MIXED, business({}));
    expect(built.status, built.stderr).toBe(0);
    expect(load(built.stdout)).toEqual({
      licences: ['Licensed applicator'],
      guarantees: ['Free re-treatment within 30 days'],
      pricing_stance: 'Prices after a free inspection',
      disclosures: [{ text: 'Licensed by the state pesticide board.', page_types: ['SERVICE', 'CUSTOM'] }]
    });
    for (const unconfirmed of ['Master licence holder', 'Fully insured', 'Lowest prices in town', 'Results not guaranteed']) {
      expect(built.stdout, `${unconfirmed} left out`).not.toContain(unconfirmed);
    }
  });

  test('the built record passes the check', () => {
    const dir = business({});
    const built = build(MIXED, dir);
    expect(built.status, built.stderr).toBe(0);
    fs.mkdirSync(path.join(dir, 'facts'), { recursive: true });
    fs.writeFileSync(path.join(dir, TRUST), built.stdout, 'utf8');
    const checked = check(dir);
    expect(checked.status, checked.stderr).toBe(0);
    expect(checked.stdout.split('\n')).toContain(`checked ${TRUST}`);
  });

  for (const [label, confirmed] of [['a candidate with no confirmed mark', ''], ['a candidate marked "yes"', 'yes']] as const) {
    test(`${label} is refused and nothing is printed`, () => {
      const text = `candidates:\n${candidate('licences', 'Licensed applicator', 'true')}${candidate('guarantees', 'Satisfaction guaranteed', confirmed)}`;
      const built = build(text, business({}));
      expectRefused(built, ['candidates[1]', 'confirmed']);
      expect(built.stdout).toBe('');
    });
  }

  test('an existing facts/trust.yaml is kept: the build refuses and prints nothing', () => {
    const existing = 'licences:\n  - Operator-confirmed earlier\n';
    const dir = business({ [TRUST]: existing });
    const built = build(MIXED, dir);
    expectRefused(built, ['RECORD_EXISTS', TRUST]);
    expect(built.stdout).toBe('');
    expect(fs.readFileSync(path.join(dir, TRUST), 'utf8')).toBe(existing);
  });

  test('no confirmed candidate writes no record', () => {
    const text = `candidates:\n${candidate('licences', 'Licensed applicator', 'false')}${candidate('guarantees', 'Satisfaction guaranteed', 'false')}`;
    const built = build(text, business({}));
    expectRefused(built, ['NOTHING_CONFIRMED']);
    expect(built.stdout).toBe('');
  });

  test('two confirmed pricing stances are refused', () => {
    const text = `candidates:\n${candidate('pricing_stance', 'Free estimates', 'true')}${candidate('pricing_stance', 'Flat-rate pricing', 'true')}`;
    const built = build(text, business({}));
    expectRefused(built, ['pricing_stance']);
    expect(built.stdout).toBe('');
  });

  test('a confirmed disclosure naming an unknown pageType is refused before anything is printed', () => {
    const text = 'candidates:\n  - fact: disclosures\n    text: Not tax advice.\n    page_types: [HOMEPAGE]\n    source: operator\n    confirmed: true\n';
    const built = build(text, business({}));
    expectRefused(built, ['page_types', 'HOMEPAGE']);
    expect(built.stdout).toBe('');
  });
});
