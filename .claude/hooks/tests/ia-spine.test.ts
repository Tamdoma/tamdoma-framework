/**
 * ia-revamp spine
 *
 * One pipeline across the ia-revamp leaves: records -> phrases -> reads -> IA tree and plan.
 * Each stage replays committed recordings under fixtures/ia-spine/ with its scripts and
 * checks real. The stage table lives in fixtures/ia-spine/stages.json.
 *
 * Stage 1, records (business-facts-records):
 * - the SERP and Google Ads location lists are saved through the real `locations` command
 *   replaying the committed answers
 * - build-gbp-profiles.ts turns the three Buffalo business-info recordings plus the
 *   hand-written confirmation into facts/gbp-profiles.yaml, and check-business-facts.ts passes
 * - without the confirmation the shared Buffalo/Sanborn phone stops the build with nothing saved
 * - the Sanborn secondary category "Service establishment" is shown for confirmation and saved
 * - the synthetic national and e-commerce business folders are marked synthetic and pass the check
 * - trust-facts-record: build-trust-facts.ts turns the hand-written Buffalo trust confirmation into
 *   facts/trust.yaml holding only the confirmed facts, a second build keeps the saved record, and the
 *   check covers facts/trust.yaml on Buffalo and both synthetic fixtures
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import type { IntegrationConfig, IntegrationContext } from '../../../integrations/_internal/types';
import locations from '../../../integrations/dataforseo/commands/locations';
import { setDataforseoRuntimeForTests } from '../../../integrations/dataforseo/shared';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const FIXTURES = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const DFS_FIXTURES = path.join(ROOT, 'integrations', 'tests', 'fixtures', 'dataforseo');
const SCRIPTS = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts');
const BUILD = path.join(SCRIPTS, 'build-gbp-profiles.ts');
const CHECK = path.join(SCRIPTS, 'check-business-facts.ts');
const BUILD_TRUST = path.join(SCRIPTS, 'build-trust-facts.ts');
const BUFFALO = path.join(FIXTURES, 'buffalo');
const OFFICES = path.join(BUFFALO, 'offices.yaml');
const CONFIRMATION = path.join(BUFFALO, 'confirmation.yaml');
const SAVED_RECORD = path.join(BUFFALO, 'business', 'facts', 'gbp-profiles.yaml');
const TRUST_CONFIRMATION = path.join(BUFFALO, 'trust-confirmation.yaml');
const SAVED_TRUST = path.join(BUFFALO, 'business', 'facts', 'trust.yaml');

type ListRow = { location_name: string };
type ListBody = { tasks: { result: ListRow[] }[] };
type ListingItem = {
  place_id: string;
  category: string;
  additional_categories: string[] | null;
  address: string | null;
};
type BusinessInfoBody = { tasks: { result: { items: ListingItem[] }[] }[] };
type GbpOffice = {
  name: string;
  place_id: string;
  phone: string | null;
  primary_category: string;
  secondary_categories: string[];
  office_type: string;
  read_place: string;
};
type GbpProfiles = { offices: GbpOffice[] };
type Run = { status: number | null; stdout: string; stderr: string };

const scratch: string[] = [];

function tempDir(label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `ia-spine-${label}-`));
  scratch.push(dir);
  return dir;
}

function run(script: string, args: string[]): Run {
  const result = spawnSync('bun', [script, ...args], { cwd: ROOT, encoding: 'utf8' });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function listNames(file: string): Set<string> {
  const body = JSON.parse(fs.readFileSync(file, 'utf8')) as ListBody;
  return new Set(body.tasks[0]!.result.map((row: ListRow) => row.location_name));
}

function listing(office: string): ListingItem {
  const file = path.join(DFS_FIXTURES, `business-info-buffalo-exterminators-${office}.json`);
  const body = JSON.parse(fs.readFileSync(file, 'utf8')) as BusinessInfoBody;
  return body.tasks[0]!.result[0]!.items[0]!;
}

function dataforseoConfig(): IntegrationConfig {
  return {
    integration: 'dataforseo',
    status: 'active',
    profiles: {
      local: {
        credentials: { api_key_env: 'DATAFORSEO_PASSWORD', login_env: 'DATAFORSEO_LOGIN' },
        env_file: '.env'
      }
    }
  } as IntegrationConfig;
}

function ctx(args: Record<string, string>): IntegrationContext {
  return {
    integration: 'dataforseo',
    profile: 'local',
    args,
    artifactDir: tempDir('artifacts'),
    apiKey: 'ia-spine-password-sentinel',
    apiKeyEnv: 'DATAFORSEO_PASSWORD',
    envValues: { DATAFORSEO_LOGIN: 'ia-spine@sentinel.test', DATAFORSEO_PASSWORD: 'ia-spine-password-sentinel' },
    settings: {},
    missingCredentialEnv: null,
    config: dataforseoConfig()
  } as IntegrationContext;
}

function replay(file: string, urls: string[]): void {
  setDataforseoRuntimeForTests({
    fetch: (async (input: RequestInfo | URL) => {
      urls.push(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
      return new Response(fs.readFileSync(file, 'utf8'), { status: 200, headers: { 'content-type': 'application/json' } });
    }) as typeof fetch
  });
}

// Saves both lists once through the real `locations` command into a project-like
// `.spec/shared/dataforseo/` folder and returns their paths.
const saved: { lists: Promise<{ serp: string; ads: string }> | null } = { lists: null };

function saveLists(): Promise<{ serp: string; ads: string }> {
  saved.lists = saved.lists ?? saveListsOnce();
  return saved.lists;
}

async function saveListsOnce(): Promise<{ serp: string; ads: string }> {
  const out = path.join(tempDir('project'), '.spec', 'shared', 'dataforseo');
  fs.mkdirSync(out, { recursive: true });
  const serpUrls: string[] = [];
  replay(path.join(DFS_FIXTURES, 'locations-us.json'), serpUrls);
  await locations(ctx({ country: 'us', out }));
  const adsUrls: string[] = [];
  replay(path.join(FIXTURES, 'recordings', 'locations-ads-us.json'), adsUrls);
  await locations(ctx({ country: 'us', list: 'ads', out }));
  expect(serpUrls.map((url: string) => new URL(url).pathname)).toEqual(['/v3/serp/google/locations/us']);
  expect(adsUrls.map((url: string) => new URL(url).pathname)).toEqual(['/v3/keywords_data/google_ads/locations/us']);
  return { serp: path.join(out, 'locations-us.json'), ads: path.join(out, 'locations-ads-us.json') };
}

function build(lists: { serp: string; ads: string }, confirmation: string | null): Run {
  return run(BUILD, [
    '--offices', OFFICES,
    '--serp-list', lists.serp,
    '--ads-list', lists.ads,
    ...(confirmation === null ? [] : ['--confirm', confirmation])
  ]);
}

function check(business: string, scope: string, lists: { serp: string; ads: string }): Run {
  return run(CHECK, ['--business', business, '--scope', scope, '--serp-list', lists.serp, '--ads-list', lists.ads]);
}

function writeConfirmation(text: string): string {
  const file = path.join(tempDir('confirm'), 'confirmation.yaml');
  fs.writeFileSync(file, text, 'utf8');
  return file;
}

afterEach(() => setDataforseoRuntimeForTests(null));

afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

describe('stage table', () => {
  test('stages.json lists the records stage as real', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as {
      stages: { n: number; name: string; mode: string; provenance: string }[];
    };
    expect(table.stages[0]).toMatchObject({ n: 1, name: 'records', mode: 'real' });
    expect(table.stages.map((stage) => stage.n)).toEqual(table.stages.map((_, index: number) => index + 1));
  });
});

describe('stage 1: records', () => {
  test('Buffalo: recordings plus confirmation write three offices and the check passes (criteria 1, 4, 9)', async () => {
    const lists = await saveLists();
    const built = build(lists, CONFIRMATION);
    expect(built.status, built.stderr).toBe(0);
    const profiles = load(built.stdout) as GbpProfiles;

    expect(profiles.offices.map((office: GbpOffice) => office.name)).toEqual(['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']);
    const serpNames = listNames(lists.serp);
    const adsNames = listNames(lists.ads);
    for (const office of profiles.offices) {
      const item = listing(office.name);
      expect(office.place_id).toBe(item.place_id);
      expect(office.primary_category).toBe(item.category);
      expect(office.secondary_categories).toEqual(item.additional_categories ?? []);
      expect(office.office_type).toBe(item.address === null ? 'sab' : 'plb');
      expect(serpNames.has(office.read_place), `${office.name} read_place in SERP list`).toBe(true);
      expect(adsNames.has(office.read_place), `${office.name} read_place in Ads list`).toBe(true);
    }
    const sanborn = profiles.offices.find((office: GbpOffice) => office.name === 'sanborn-ny')!;
    expect(sanborn.office_type).toBe('sab');

    // Criterion 4: the odd category is saved as in the response and shown for confirmation.
    expect(sanborn.secondary_categories).toEqual(['Service establishment']);
    const sanbornSummary = built.stderr.split('\n').filter((line: string) => line.includes('sanborn-ny'));
    expect(sanbornSummary.some((line: string) => line.includes('Service establishment')), built.stderr).toBe(true);

    // The committed record later stages read is exactly what the build writes.
    expect(profiles).toEqual(load(fs.readFileSync(SAVED_RECORD, 'utf8')) as GbpProfiles);

    const business = path.join(tempDir('business'), 'business');
    fs.cpSync(path.join(BUFFALO, 'business'), business, { recursive: true });
    fs.writeFileSync(path.join(business, 'facts', 'gbp-profiles.yaml'), built.stdout, 'utf8');
    const checked = check(business, 'local', lists);
    expect(checked.status, checked.stderr).toBe(0);
  });

  test('Buffalo without confirmation: the shared phone stops the build and nothing is saved (criterion 3)', async () => {
    const lists = await saveLists();
    const stopped = build(lists, null);
    expect(stopped.status).toBe(1);
    expect(stopped.stdout.trim()).toBe('');
    const stops = stopped.stderr.split('\n').filter((line: string) => line.includes('CONFIRMATION_REQUIRED'));
    expect(stops.some((line: string) => line.includes('buffalo-ny')), stopped.stderr).toBe(true);
    expect(stops.some((line: string) => line.includes('sanborn-ny')), stopped.stderr).toBe(true);
    expect(stops.some((line: string) => line.includes('niagara-falls-ny')), stopped.stderr).toBe(false);
    expect(stops.every((line: string) => line.includes('place_id')), stopped.stderr).toBe(true);
    expect(stops.some((line: string) => line.replace(/\D/g, '').includes('7168002847')), stopped.stderr).toBe(true);
  });

  test('the first Buffalo build shows every office fact for confirmation while withholding YAML (B-F1)', async () => {
    const lists = await saveLists();
    const proposed = build(lists, null);
    expect(proposed.status).toBe(1);
    expect(proposed.stdout).toBe('');
    const profiles = load(fs.readFileSync(SAVED_RECORD, 'utf8')) as GbpProfiles;
    for (const office of profiles.offices) {
      const item = listing(office.name);
      const summaries: string[] = proposed.stderr.split('\n').filter((line: string) => line.includes(office.name) && line.includes(item.category));
      expect(summaries.length, proposed.stderr).toBe(1);
      const summary: string = summaries[0]!;
      expect(summary).toContain(office.place_id);
      expect(summary).toContain(office.office_type);
      expect(summary).toContain(office.read_place);
      for (const category of item.additional_categories ?? []) expect(summary).toContain(category);
    }
  });

  test('a confirmation that leaves Sanborn out still stops for Sanborn (criterion 3)', async () => {
    const lists = await saveLists();
    const partial = writeConfirmation('offices:\n  buffalo-ny:\n    place_id: ChIJs1WF1tt80G0RbtlXTVjq0pc\n');
    const stopped = build(lists, partial);
    expect(stopped.status).toBe(1);
    expect(stopped.stdout.trim()).toBe('');
    const stops = stopped.stderr.split('\n').filter((line: string) => line.includes('CONFIRMATION_REQUIRED'));
    expect(stops.length, stopped.stderr).toBe(1);
    expect(stops[0]).toContain('sanborn-ny');
  });

  test('a confirmed place id that differs from the listing stops the build (criterion 3)', async () => {
    const lists = await saveLists();
    const wrong = writeConfirmation(
      'offices:\n  buffalo-ny:\n    place_id: ChIJs1WF1tt80G0RbtlXTVjq0pc\n  sanborn-ny:\n    place_id: ChIJ3a5HS-inX4YRMlaEWHsHPAE\n'
    );
    const stopped = build(lists, wrong);
    expect(stopped.status).toBe(1);
    expect(stopped.stdout.trim()).toBe('');
    expect(stopped.stderr).toContain('sanborn-ny');
    expect(stopped.stderr).toContain('place_id');
  });

  test('a confirmed read_place overrides the office city (criterion 1)', async () => {
    const lists = await saveLists();
    const override = writeConfirmation(
      'offices:\n  buffalo-ny:\n    place_id: ChIJs1WF1tt80G0RbtlXTVjq0pc\n  sanborn-ny:\n    place_id: ChIJC1rJs2Bj04kRrj0aPmFfn_U\n    read_place: Lockport,New York,United States\n'
    );
    const built = build(lists, override);
    expect(built.status, built.stderr).toBe(0);
    const profiles = load(built.stdout) as GbpProfiles;
    expect(profiles.offices.find((office: GbpOffice) => office.name === 'sanborn-ny')!.read_place).toBe('Lockport,New York,United States');
    expect(profiles.offices.find((office: GbpOffice) => office.name === 'buffalo-ny')!.read_place).toBe('Buffalo,New York,United States');
  });

  test('a confirmed read_place missing from the Ads list stops the build before anything is printed (criterion 1)', async () => {
    const lists = await saveLists();
    const missing = writeConfirmation(
      'offices:\n  buffalo-ny:\n    place_id: ChIJs1WF1tt80G0RbtlXTVjq0pc\n  sanborn-ny:\n    place_id: ChIJC1rJs2Bj04kRrj0aPmFfn_U\n    read_place: Acadiana,Louisiana,United States\n'
    );
    const stopped = build(lists, missing);
    expect(stopped.status).toBe(1);
    expect(stopped.stdout.trim()).toBe('');
    expect(stopped.stderr).toContain('sanborn-ny');
    expect(stopped.stderr).toContain('read_place');
  });

  for (const fixture of ['national', 'ecommerce']) {
    test(`${fixture} synthetic folder is marked synthetic and passes the check (criteria 8, 9)`, async () => {
      const lists = await saveLists();
      const business = path.join(FIXTURES, fixture, 'business');
      const files: string[] = (fs.readdirSync(business, { recursive: true }) as string[])
        .map((rel: string) => path.join(business, rel))
        .filter((file: string) => fs.statSync(file).isFile());
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        expect(fs.readFileSync(file, 'utf8').toLowerCase().includes('synthetic'), `${file} marked synthetic`).toBe(true);
      }
      const checked = check(business, fixture, lists);
      expect(checked.status, checked.stderr).toBe(0);
    });
  }

  test('Buffalo trust: the hand-written confirmation builds facts/trust.yaml with only the confirmed facts (trust criteria 3, 4)', async () => {
    const lists = await saveLists();
    const business = path.join(tempDir('trust'), 'business');
    fs.cpSync(path.join(BUFFALO, 'business'), business, { recursive: true });
    fs.rmSync(path.join(business, 'facts', 'trust.yaml'));
    const built = run(BUILD_TRUST, ['--confirm', TRUST_CONFIRMATION, '--business', business]);
    expect(built.status, built.stderr).toBe(0);
    expect(load(built.stdout)).toEqual(load(fs.readFileSync(SAVED_TRUST, 'utf8')));
    for (const unconfirmed of ['Written service warranty', 'Bed bug services guaranteed']) {
      expect(built.stdout, `${unconfirmed} left out`).not.toContain(unconfirmed);
    }
    fs.writeFileSync(path.join(business, 'facts', 'trust.yaml'), built.stdout, 'utf8');
    const checked = check(business, 'local', lists);
    expect(checked.status, checked.stderr).toBe(0);
    expect(checked.stdout.split('\n')).toContain('checked facts/trust.yaml');
  });

  test('Buffalo trust: a second build keeps the saved facts/trust.yaml (trust criterion 3)', () => {
    const before = fs.readFileSync(SAVED_TRUST, 'utf8');
    const refused = run(BUILD_TRUST, ['--confirm', TRUST_CONFIRMATION, '--business', path.join(BUFFALO, 'business')]);
    expect(refused.status, refused.stdout + refused.stderr).toBe(1);
    expect(refused.stderr).toContain('RECORD_EXISTS');
    expect(refused.stdout).toBe('');
    expect(fs.readFileSync(SAVED_TRUST, 'utf8')).toBe(before);
  });

  for (const [fixture, scope] of [['buffalo', 'local'], ['national', 'national'], ['ecommerce', 'ecommerce']] as const) {
    test(`records stage checks facts/trust.yaml on the ${fixture} fixture (trust criteria 4, 5)`, async () => {
      const lists = await saveLists();
      const business = path.join(FIXTURES, fixture, 'business');
      const trust = fs.readFileSync(path.join(business, 'facts', 'trust.yaml'), 'utf8');
      if (fixture !== 'buffalo') expect(trust.toLowerCase(), `${fixture} trust.yaml marked synthetic`).toContain('synthetic');
      const checked = check(business, scope, lists);
      expect(checked.status, checked.stderr).toBe(0);
      expect(checked.stdout.split('\n')).toContain('checked facts/trust.yaml');
    });
  }

  test('the national fixture serves several states of one country; the e-commerce fixture ships to one country (criterion 8)', () => {
    const serp = JSON.parse(fs.readFileSync(path.join(DFS_FIXTURES, 'locations-us.json'), 'utf8')) as {
      tasks: { result: { location_name: string; location_type: string }[] }[];
    };
    const states: string[] = serp.tasks[0]!.result
      .filter((row) => row.location_type === 'State')
      .map((row) => row.location_name.split(',')[0]!);
    const national = fs.readFileSync(path.join(FIXTURES, 'national', 'business', 'business', 'info.md'), 'utf8');
    const area = national.split('\n').find((line: string) => line.toLowerCase().includes('service area'))!;
    expect(states.filter((state: string) => area.includes(state)).length).toBeGreaterThanOrEqual(2);
    expect(area).toContain('United States');
    const shipping = fs.readFileSync(path.join(FIXTURES, 'ecommerce', 'business', 'policies', 'shipping.md'), 'utf8');
    expect(shipping.split('\n').find((line: string) => line.toLowerCase().includes('ships to'))).toContain('United States only');
  });
});
