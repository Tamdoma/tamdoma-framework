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
 *
 * Stage 2, phrases (keyword-research-skill):
 * - plan-keywords.ts and cut-ideas.ts rebuild the recorded plan and model candidates from the
 *   records, the saved lists and the recorded DataForSEO answers (a mismatch means the model
 *   recording is stale and must be re-recorded)
 * - check-groups.ts and build-phrases.ts run real on the recorded model groups of one
 *   arch-research-keywords run per route (phrases/<case>/)
 * - hand-written edge inputs (null volumes, several countries, a market read_place, a targeted
 *   office merge) run the same scripts with no model run
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';
import { load } from 'js-yaml';
import type { IntegrationConfig, IntegrationContext } from '../../../integrations/_internal/types';
import keywordIdeas from '../../../integrations/dataforseo/commands/keyword-ideas';
import locations from '../../../integrations/dataforseo/commands/locations';
import searchVolume from '../../../integrations/dataforseo/commands/search-volume';
import { fingerprintTask, setDataforseoRuntimeForTests } from '../../../integrations/dataforseo/shared';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';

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

// ---------- Stage 2: phrases (keyword-research-skill, keyword-intent-geo) ----------

const KW_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-research-keywords');
const KW_SCRIPTS = path.join(KW_SKILL, 'scripts');
const KW_SETTINGS = path.join(KW_SKILL, 'data', 'settings.yaml');
const PHRASES = path.join(FIXTURES, 'phrases');
const COMMITTED_REGION_VOLUME = path.join(DFS_FIXTURES, 'search-volume-live.json');
const UULE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SEARCH_VOLUME_ENDPOINT = 'keywords_data/google_ads/search_volume/live';

type Route = 'local' | 'national' | 'ecommerce';
type CaseName = 'buffalo' | 'national' | 'ecommerce';
type Area = { name: string; ads_location_code: number; location_honored: boolean };
type Offering = { slug: string; name: string; record_phrase: string; seeds: string[] };
type SlugTerm = { slug: string; term: string };
type PlanOffice = { office: string; read_place: string; ads_location_code: number; uule?: string; city_phrases: SlugTerm[] };
type PlanGeo = { office: string; area: string; ads_location_code: number | null; location_type: string | null };
type Plan = {
  route: Route;
  area: Area;
  main_term: string;
  offerings: Offering[];
  offices: PlanOffice[];
  regions: { region: string; phrase: string }[];
  refused_regions: { region: string; office_city: string }[];
  geo_areas: PlanGeo[];
  head_terms: SlugTerm[];
};
type IdeasTask = { keywords: string[]; location_code: number; language_code: string };
type Candidates = { terms: string[] };
type Groups = { assignments: Record<string, string[]>; unfit: { term: string; reason: string }[]; provider?: Record<string, string[]> };
type Unsure = 'city_only' | 'unknown_volume';
type ServicePhrase = {
  service: string;
  head_term: string;
  volume: number | null;
  grouped_volume: number | null;
  city_phrase: boolean;
  pinned: boolean;
  unsure: Unsure[];
  terms: string[];
};
type OfficePhrases = { office: string; read_place: string; uule?: string; services: ServicePhrase[] };
type GeoPhrase = PlanGeo & { volume: number | null; eligible: boolean; reason: string };
type Page = { page: string; queries: string[] };
type Phrases = { area: Area; offices: OfficePhrases[]; homepage: { term: string; region: string | null }; geo_areas: GeoPhrase[]; pages: Page[] };
type Monthly = { year: number; month: number; search_volume: number | null };
type VolumeRow = {
  keyword: string;
  location_code: number;
  search_volume: number | null;
  monthly_searches: Monthly[] | null;
  cpc: number | null;
  low_top_of_page_bid: number | null;
  high_top_of_page_bid: number | null;
};
type AnswerBody = { tasks: { data: { location_code: number }; result: VolumeRow[] | null }[] };
type Built = { out: string; plan: Plan; phrases: Phrases; stdout: string };
type Setting<T> = { value: T; source: string };
type KwSettings = {
  ads_volume_buckets: Setting<number[]>;
  read_services_per_office: Setting<number>;
  geo_min_volume: Setting<number>;
  geo_tasks_per_call: Setting<number>;
} & Record<string, Setting<unknown>>;

const CASES: Record<CaseName, { business: string; route: Route }> = {
  buffalo: { business: path.join(BUFFALO, 'business'), route: 'local' },
  national: { business: path.join(FIXTURES, 'national', 'business'), route: 'national' },
  ecommerce: { business: path.join(FIXTURES, 'ecommerce', 'business'), route: 'ecommerce' }
};

const caseDir = (name: CaseName): string => path.join(PHRASES, name);
const recorded = (name: CaseName, file: string): string => path.join(caseDir(name), 'run', file);
const answersOf = (name: CaseName): string => path.join(caseDir(name), 'answers');
const readYaml = <T>(file: string): T => load(fs.readFileSync(file, 'utf8')) as T;
const kwSettings = (): KwSettings => readYaml<KwSettings>(KW_SETTINGS);
const kw = (script: string, args: string[]): Run => run(path.join(KW_SCRIPTS, script), args);
const uule = (name: string): string => `w+CAIQICI${UULE_KEYS[Buffer.byteLength(name)]}${Buffer.from(name).toString('base64')}`;
const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];
const known = (volume: number | null): volume is number => volume !== null;
const answerFiles = (dir: string): string[] =>
  fs.readdirSync(dir).filter((file: string) => /^(keyword-ideas|search-volume)-.*\.json$/.test(file)).map((file: string) => path.join(dir, file));

// (location_code, keyword) -> saved row, from every saved answer in a folder.
function rowsOf(dir: string): Map<string, VolumeRow> {
  return new Map(
    answerFiles(dir).flatMap((file: string) =>
      ((JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody).tasks[0]!.result ?? []).map((row: VolumeRow): [string, VolumeRow] => [`${row.location_code}|${row.keyword}`, row])
    )
  );
}

function volumes(dir: string): Map<string, number | null> {
  return new Map([...rowsOf(dir)].map(([key, row]: [string, VolumeRow]): [string, number | null] => [key, row.search_volume]));
}

// Sum of search_volume over distinct volume records; records equal on all five fields count once.
function groupedVolume(found: ReadonlyMap<string, VolumeRow>, code: number, terms: readonly string[]): number | null {
  const rows: VolumeRow[] = unique(terms)
    .map((term: string) => found.get(`${code}|${term}`))
    .filter((row: VolumeRow | undefined): row is VolumeRow => row !== undefined && row.search_volume !== null);
  if (rows.length === 0) return null;
  const distinct = new Map(
    rows.map((row: VolumeRow): [string, number] => [
      JSON.stringify([row.search_volume, row.monthly_searches, row.cpc, row.low_top_of_page_bid, row.high_top_of_page_bid]),
      row.search_volume!
    ])
  );
  return [...distinct.values()].reduce((sum: number, volume: number) => sum + volume, 0);
}

// Highest value first, null after every known value, ties in input order.
function byValueThenOrder<T>(items: readonly T[], value: (item: T) => number | null): T[] {
  return items
    .map((item: T, index: number) => ({ item, index, value: value(item) }))
    .sort((a, b) => (a.value === b.value ? a.index - b.index : a.value === null ? 1 : b.value === null ? -1 : b.value - a.value || a.index - b.index))
    .map((entry) => entry.item);
}

function plan(business: string, route: Route, lists: { serp: string; ads: string }, extra: string[] = []): { out: string; run: Run } {
  const out = tempDir('phrases');
  return { out, run: kw('plan-keywords.ts', ['--business', business, '--route', route, '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out, ...extra]) };
}

function buildPhrases(out: string, candidates: string, groups: string, answers: string): Built {
  const built = kw('build-phrases.ts', ['--plan', path.join(out, 'plan.yaml'), '--candidates', candidates, '--groups', groups, '--answers', answers, '--out', out]);
  expect(built.status, built.stderr).toBe(0);
  return { out, plan: readYaml<Plan>(path.join(out, 'plan.yaml')), phrases: readYaml<Phrases>(path.join(out, 'phrases.yaml')), stdout: built.stdout };
}

// Replays one recorded run: the scripts rebuild the recorded model inputs, then run on the recorded groups.
async function replayCase(name: CaseName, answers: string = answersOf(name)): Promise<Built> {
  const lists = await saveLists();
  const planned = plan(CASES[name].business, CASES[name].route, lists);
  expect(planned.run.status, planned.run.stderr).toBe(0);
  expect(readYaml<Plan>(path.join(planned.out, 'plan.yaml')), 'recorded plan is current').toEqual(readYaml<Plan>(recorded(name, 'plan.yaml')));
  const cut = kw('cut-ideas.ts', ['--plan', path.join(planned.out, 'plan.yaml'), '--answers', answersOf(name), '--out', planned.out]);
  expect(cut.status, cut.stderr).toBe(0);
  expect(readYaml<Candidates>(path.join(planned.out, 'candidates.yaml')), 'recorded model candidates are current').toEqual(
    readYaml<Candidates>(recorded(name, 'candidates.yaml'))
  );
  const checked = kw('check-groups.ts', ['--plan', path.join(planned.out, 'plan.yaml'), '--candidates', recorded(name, 'candidates.yaml'), '--groups', recorded(name, 'groups.yaml')]);
  expect(checked.status, checked.stderr).toBe(0);
  return buildPhrases(planned.out, recorded(name, 'candidates.yaml'), recorded(name, 'groups.yaml'), answers);
}

function copyAnswers(name: CaseName): string {
  const dir = tempDir('answers');
  for (const file of answerFiles(answersOf(name))) fs.copyFileSync(file, path.join(dir, path.basename(file)));
  return dir;
}

function rewriteVolumes(dir: string, change: (row: VolumeRow) => number | null): void {
  for (const file of answerFiles(dir)) {
    const body = JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody;
    for (const row of body.tasks[0]!.result ?? []) row.search_volume = change(row);
    fs.writeFileSync(file, JSON.stringify(body), 'utf8');
  }
}

// Every phrase a service carries comes from its own group, its record phrase or its office city phrase.
function expectPhrasesInsideGroups(built: Built, groups: Groups): void {
  const unfit = new Set(groups.unfit.map((entry) => entry.term));
  for (const office of built.phrases.offices) {
    const planOffice = built.plan.offices.find((entry: PlanOffice) => entry.office === office.office)!;
    for (const service of office.services) {
      const offering = built.plan.offerings.find((entry: Offering) => entry.slug === service.service);
      expect(offering, `${service.service} is a record offering`).toBeDefined();
      const city = planOffice.city_phrases.filter((entry: SlugTerm) => entry.slug === service.service).map((entry: SlugTerm) => entry.term);
      const allowed = new Set([...(groups.assignments[service.service] ?? []), offering!.record_phrase, ...city]);
      for (const term of [service.head_term, ...service.terms]) {
        expect(allowed.has(term), `${office.office}/${service.service}: ${term} inside its group`).toBe(true);
        expect(unfit.has(term), `${term} is unfit`).toBe(false);
      }
    }
  }
}

// The base head-term rule (keyword-research-skill), copied so national and e-commerce are compared
// against the rule they must keep, not against the code under test.
function existingHeadTerm(
  terms: readonly string[],
  recordPhrase: string,
  volumeOf: (term: string) => number | null,
  buckets: readonly number[]
): { head_term: string; volume: number | null; unsure: Unsure[] } {
  const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  const top = [...terms].sort((a: string, b: string) => (volumeOf(b) ?? -1) - (volumeOf(a) ?? -1) || compare(a, b))[0]!;
  const topVolume = volumeOf(top);
  const recordVolume = volumeOf(recordPhrase);
  const bucket = (volume: number): number => buckets.findLastIndex((entry: number) => entry <= volume);
  if (topVolume === null) return { head_term: recordPhrase, volume: null, unsure: ['unknown_volume'] };
  if (top === recordPhrase) return { head_term: top, volume: topVolume, unsure: [] };
  if (recordVolume !== null && bucket(recordVolume) >= bucket(topVolume) - 1) return { head_term: recordPhrase, volume: recordVolume, unsure: ['unknown_volume'] };
  return { head_term: top, volume: topVolume, unsure: [] };
}

const BUFFALO_SERVICES: string[] = ['ants', 'bed-bugs', 'bees', 'cockroaches', 'fleas', 'flies', 'mice', 'mosquitoes', 'rats', 'rodents', 'ticks', 'wasps'];
const BUFFALO_RECORDS: Record<string, string> = {
  ants: 'ant control',
  'bed-bugs': 'bed bug exterminator',
  bees: 'bee removal',
  cockroaches: 'cockroach exterminator',
  fleas: 'flea exterminator',
  flies: 'fly exterminator',
  mice: 'mouse control',
  mosquitoes: 'mosquito exterminator',
  rats: 'rat exterminator',
  rodents: 'rodent control',
  ticks: 'tick exterminator',
  wasps: 'wasp removal'
};
const OFFICE_CODE: Record<string, number> = { 'buffalo-ny': 1022764, 'niagara-falls-ny': 1023197, 'sanborn-ny': 1023340 };
const OFFICE_CITY: Record<string, string> = { 'buffalo-ny': 'buffalo', 'niagara-falls-ny': 'niagara falls', 'sanborn-ny': 'sanborn' };
const AREA_CODE = 21167;
const MAIN_TERM = 'pest control';
const REGION_PHRASE = 'pest control western new york';
const cityWord = (office: string): RegExp => new RegExp(`\\b${OFFICE_CITY[office]!}\\b`, 'gi');
const cityPhrase = (record: string, office: string): string => (cityWord(office).test(record) ? record : `${record} ${OFFICE_CITY[office]!}`);

// Every Buffalo geo-areas.md row in office then record order, resolved by hand from recordings/locations-ads-us.json.
const BUFFALO_GEO: { office: string; area: string; code: number | null; type: string | null }[] = [
  { office: 'buffalo-ny', area: 'Alden', code: 9222454, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'Amherst', code: 9199127, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'Cheektowaga', code: 9051720, type: 'City' },
  { office: 'buffalo-ny', area: 'Clarence', code: 1022809, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'Depew', code: 1022858, type: 'City' },
  { office: 'buffalo-ny', area: 'East Aurora', code: 1022869, type: 'City' },
  { office: 'buffalo-ny', area: 'Eden', code: 9259748, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'Hamburg', code: 1022968, type: 'City' },
  { office: 'buffalo-ny', area: 'Kaisertown', code: 9213458, type: 'Neighborhood' },
  { office: 'buffalo-ny', area: 'Kenmore', code: 9052223, type: 'City' },
  { office: 'buffalo-ny', area: 'Lackawanna', code: 9052253, type: 'City' },
  { office: 'buffalo-ny', area: 'Lancaster', code: 9194094, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'North Buffalo', code: null, type: null },
  { office: 'buffalo-ny', area: 'Orchard Park', code: 9189365, type: 'Municipality' },
  { office: 'buffalo-ny', area: 'West Seneca', code: 9053126, type: 'City' },
  { office: 'buffalo-ny', area: 'Williamsville', code: 9053167, type: 'City' },
  { office: 'niagara-falls-ny', area: 'Grand Island', code: 1022956, type: 'City' },
  { office: 'niagara-falls-ny', area: 'Lewiston', code: 1023085, type: 'City' },
  { office: 'niagara-falls-ny', area: 'Tonawanda', code: 1023426, type: 'City' },
  { office: 'niagara-falls-ny', area: 'Youngstown', code: 9215978, type: 'City' },
  { office: 'sanborn-ny', area: 'East Amherst', code: 1022868, type: 'City' },
  { office: 'sanborn-ny', area: 'Gasport', code: 9214685, type: 'City' },
  { office: 'sanborn-ny', area: 'Getzville', code: 1022943, type: 'City' },
  { office: 'sanborn-ny', area: 'Lockport', code: 9193679, type: 'Municipality' },
  { office: 'sanborn-ny', area: 'Wheatfield', code: 9197005, type: 'City' }
];
const GEO_CODES: number[] = BUFFALO_GEO.flatMap((row) => (row.code === null ? [] : [row.code]));

// ---------- hand-written runs on the real Buffalo plan ----------

const HAND_GROUPS: Groups = {
  assignments: {
    ants: ['ant control', 'ant exterminator'],
    'bed-bugs': ['bed bug exterminator', 'bed bug treatment'],
    bees: ['bee removal', 'bee removal service', 'bee exterminator'],
    cockroaches: ['cockroach exterminator', 'roach exterminator'],
    fleas: ['flea exterminator', 'flea bites'],
    flies: ['fly exterminator', 'fly control'],
    mice: ['mouse control', 'mouse exterminator'],
    mosquitoes: ['mosquito exterminator', 'mosquito control'],
    rats: ['rat exterminator', 'rat removal'],
    rodents: ['rodent control', 'rodent removal'],
    ticks: ['tick exterminator', 'tick bites'],
    wasps: ['wasp removal', 'wasp exterminator']
  },
  unfit: [{ term: 'pest control jobs', reason: 'job search, not a buyer' }],
  provider: {
    ants: ['ant exterminator'],
    'bed-bugs': ['bed bug exterminator'],
    bees: ['bee removal service', 'bee exterminator'],
    cockroaches: ['cockroach exterminator', 'roach exterminator'],
    fleas: ['flea exterminator'],
    flies: ['fly exterminator'],
    mice: ['mouse control', 'mouse exterminator'],
    mosquitoes: ['mosquito exterminator'],
    rats: ['rat exterminator'],
    rodents: ['rodent control'],
    wasps: ['wasp exterminator', 'wasp removal']
  }
};

type HandSpec = { volume: number | null; monthly?: Monthly[]; cpc?: number; low?: number; high?: number };
type HandVolumes = (code: number, term: string) => HandSpec;

const officeAt = (code: number): string | undefined => Object.keys(OFFICE_CODE).find((office: string) => OFFICE_CODE[office] === code);
const series = (...values: number[]): Monthly[] => values.map((value: number, index: number) => ({ year: 2026, month: 10 - index, search_volume: value }));
const SAME: HandSpec = { volume: 100, monthly: series(100, 100), cpc: 5, low: 2, high: 8 };

// Intent and close-variant cases, the same at every office; the city phrase is the office's own.
const INTENT_TERMS: Record<string, HandSpec> = {
  'ant control': { volume: 500 },
  'ant exterminator': { volume: 50 },
  'mouse exterminator': { volume: 90 },
  'mouse control': { volume: 70 },
  'flea bites': { volume: 1000 },
  'flea exterminator': { volume: 20 },
  'cockroach exterminator': { volume: 10 },
  'roach exterminator': { volume: 5 },
  'rat exterminator': SAME,
  'rat removal': SAME,
  'rodent control': SAME,
  'rodent removal': { ...SAME, monthly: series(100, 90) },
  'fly exterminator': SAME,
  'fly control': { ...SAME, cpc: 6 },
  'mosquito exterminator': SAME,
  'mosquito control': { ...SAME, low: 3 },
  'bed bug exterminator': SAME,
  'bed bug treatment': { ...SAME, high: 9 }
};
const INTENT_CITY: Record<string, number> = { ants: 50, cockroaches: 30 };

const intentVolume: HandVolumes = (code: number, term: string): HandSpec => {
  const office = officeAt(code);
  if (office === undefined) return { volume: null };
  const city = Object.keys(INTENT_CITY).find((service: string) => cityPhrase(BUFFALO_RECORDS[service]!, office) === term);
  return city === undefined ? (INTENT_TERMS[term] ?? { volume: null }) : { volume: INTENT_CITY[city]! };
};

// Order and geo cases: Buffalo 90/50/50/0 then nulls, Sanborn 100 per service, Niagara Falls all null.
const ORDER_BUFFALO: Record<string, number> = { 'cockroach exterminator': 90, 'mouse exterminator': 50, 'mosquito exterminator': 50, 'flea exterminator': 0 };
const ORDER_GEO: Record<string, number> = { Kaisertown: 500, Cheektowaga: 90, Amherst: 50, Williamsville: 50, Lewiston: 50, Depew: 20, Alden: 10 };

const orderVolume: HandVolumes = (code: number, term: string): HandSpec => {
  if (code === OFFICE_CODE['buffalo-ny']) return { volume: ORDER_BUFFALO[term] ?? null };
  if (code === OFFICE_CODE['sanborn-ny']) return { volume: Object.values(BUFFALO_RECORDS).includes(term) ? 100 : null };
  const geo = BUFFALO_GEO.find((row) => row.code === code);
  return { volume: geo !== undefined && term === MAIN_TERM ? (ORDER_GEO[geo.area] ?? null) : null };
};

// One search-volume answer per office, area and geo code, with a full metric row for every keyword.
// Rows not set by hand get a distinct high bid so no two of them collapse.
function writeHandAnswers(spec: HandVolumes, keywords: readonly string[]): string {
  const dir = tempDir('hand-answers');
  const codes: number[] = [...Object.values(OFFICE_CODE), AREA_CODE, ...GEO_CODES];
  codes.forEach((code: number, codeIndex: number) => {
    const result: VolumeRow[] = keywords.map((keyword: string, index: number): VolumeRow => {
      const row = spec(code, keyword);
      return {
        keyword,
        location_code: code,
        search_volume: row.volume,
        monthly_searches: row.monthly ?? (row.volume === null ? null : series(row.volume)),
        cpc: row.cpc ?? null,
        low_top_of_page_bid: row.low ?? null,
        high_top_of_page_bid: row.high ?? codeIndex * 1000 + index + 1
      };
    });
    const body = { tasks: [{ data: { keywords, location_code: code, language_code: 'en' }, result }] };
    fs.writeFileSync(path.join(dir, `search-volume-hand-${code}.json`), JSON.stringify(body), 'utf8');
  });
  return dir;
}

type HandRun = { out: string; checked: Run; built: Run };

async function handRun(groups: Groups, spec: HandVolumes, business: string = CASES.buffalo.business): Promise<HandRun> {
  const planned = plan(business, 'local', await saveLists());
  expect(planned.run.status, planned.run.stderr).toBe(0);
  const terms = unique([...Object.values(groups.assignments).flat(), ...groups.unfit.map((entry) => entry.term)]);
  const candidates = path.join(planned.out, 'candidates.yaml');
  const groupsFile = path.join(planned.out, 'groups.yaml');
  fs.writeFileSync(candidates, JSON.stringify({ terms }), 'utf8');
  fs.writeFileSync(groupsFile, JSON.stringify(groups), 'utf8');
  const cities = Object.keys(OFFICE_CODE).flatMap((office: string) => Object.values(BUFFALO_RECORDS).map((record: string) => cityPhrase(record, office)));
  const answers = writeHandAnswers(spec, unique([...terms, ...cities, REGION_PHRASE, MAIN_TERM]));
  const planFile = path.join(planned.out, 'plan.yaml');
  return {
    out: planned.out,
    checked: kw('check-groups.ts', ['--plan', planFile, '--candidates', candidates, '--groups', groupsFile]),
    built: kw('build-phrases.ts', ['--plan', planFile, '--candidates', candidates, '--groups', groupsFile, '--answers', answers, '--out', planned.out])
  };
}

function handPhrases(result: HandRun): Phrases {
  expect(result.checked.status, result.checked.stderr).toBe(0);
  expect(result.built.status, result.built.stderr).toBe(0);
  return readYaml<Phrases>(path.join(result.out, 'phrases.yaml'));
}

const hand: { intent: Promise<HandRun> | null; order: Promise<HandRun> | null } = { intent: null, order: null };
const intentRun = (): Promise<HandRun> => (hand.intent = hand.intent ?? handRun(HAND_GROUPS, intentVolume));
const orderRun = (): Promise<HandRun> => (hand.order = hand.order ?? handRun(HAND_GROUPS, orderVolume));

const serviceAt = (phrases: Phrases, office: string, service: string): ServicePhrase =>
  phrases.offices.find((entry: OfficePhrases) => entry.office === office)!.services.find((entry: ServicePhrase) => entry.service === service)!;

// ---------- targeted runs ----------

type TargetedRun = { built: Built; calls: string[]; spent: number[]; taskTerms: string[] };

// One targeted office run at $0: the deliverable answers are copied in (select-office), the real
// keyword-ideas and search-volume commands run on every non-empty task file with a fetch stub that
// records any network call, then the recorded groups restricted to the office candidates are built.
async function targetedRun(office: string, headTerms: string | null): Promise<TargetedRun> {
  const lists = await saveLists();
  const out = path.join(tempDir('targeted'), 'targeted', office);
  const planned = kw('plan-keywords.ts', [
    '--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out, '--office', office,
    ...(headTerms === null ? [] : ['--head-terms', headTerms])
  ]);
  expect(planned.status, planned.stderr).toBe(0);
  const answers = path.join(out, 'answers');
  fs.mkdirSync(answers);
  for (const file of answerFiles(answersOf('buffalo'))) fs.copyFileSync(file, path.join(answers, path.basename(file)));
  const calls: string[] = [];
  setDataforseoRuntimeForTests({
    fetch: (async (input: RequestInfo | URL) => {
      calls.push(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
      return new Response('{}', { status: 500 });
    }) as typeof fetch,
    sleep: async (): Promise<void> => {}
  });
  const spentOn = async (command: typeof keywordIdeas, file: string): Promise<number[]> => {
    const tasks = JSON.parse(fs.readFileSync(file, 'utf8')) as IdeasTask[];
    if (tasks.length === 0) return [];
    const result = await command(ctx({ input: file, out: answers, 'max-cost': '1' }));
    return [result.spent as number];
  };
  const ideasSpent = await spentOn(keywordIdeas, path.join(out, 'ideas-tasks.json'));
  const cut = kw('cut-ideas.ts', ['--plan', path.join(out, 'plan.yaml'), '--answers', answers, '--out', out]);
  expect(cut.status, cut.stderr).toBe(0);
  const taskFiles = [path.join(out, 'volume-tasks.json'), ...fs.readdirSync(out).filter((name: string) => /^geo-volume-tasks-\d+\.json$/.test(name)).map((name: string) => path.join(out, name))];
  const volumeSpent = (await Promise.all(taskFiles.map((file: string) => spentOn(searchVolume, file)))).flat();
  const taskTerms = [path.join(out, 'ideas-tasks.json'), ...taskFiles].flatMap((file: string) => (JSON.parse(fs.readFileSync(file, 'utf8')) as IdeasTask[]).flatMap((task: IdeasTask) => task.keywords));
  const candidates = readYaml<Candidates>(path.join(out, 'candidates.yaml')).terms;
  const inRun = new Set(candidates);
  const base = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
  const restrict = (map: Record<string, string[]>): Record<string, string[]> =>
    Object.fromEntries(Object.entries(map).map(([key, terms]: [string, string[]]) => [key, terms.filter((term: string) => inRun.has(term))]));
  const groups: Groups = { assignments: restrict(base.assignments), unfit: base.unfit.filter((entry) => inRun.has(entry.term)), provider: restrict(base.provider ?? {}) };
  const groupsFile = path.join(out, 'groups.yaml');
  fs.writeFileSync(groupsFile, JSON.stringify(groups), 'utf8');
  const checked = kw('check-groups.ts', ['--plan', path.join(out, 'plan.yaml'), '--candidates', path.join(out, 'candidates.yaml'), '--groups', groupsFile]);
  expect(checked.status, checked.stderr).toBe(0);
  return { built: buildPhrases(out, path.join(out, 'candidates.yaml'), groupsFile, answers), calls, spent: [...ideasSpent, ...volumeSpent], taskTerms };
}

describe('stage 2: phrases', () => {
  test('stages.json lists the phrases stage as real (criterion 9)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages[1]).toMatchObject({ n: 2, name: 'phrases', mode: 'real' });
  });

  test('Buffalo recording: every head term is a provider term or the office city phrase, naming the office city once, at the highest candidate volume [kig-c1]', async () => {
    const built = await replayCase('buffalo');
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    expect(groups.provider, 'local groups carry a provider map').toBeDefined();
    const provider = groups.provider!;
    const found = volumes(answersOf('buffalo'));
    const serpNames = listNames((await saveLists()).serp);

    expect(built.phrases.offices.map((office: OfficePhrases) => office.office).sort()).toEqual(Object.keys(OFFICE_CODE));
    expect(built.phrases.area.location_honored).toBe(true);
    for (const office of built.phrases.offices) {
      expect(serpNames.has(office.read_place), `${office.office} place name in the SERP list`).toBe(true);
      expect(office.uule).toBe(uule(office.read_place));
      expect(office.services.map((service: ServicePhrase) => service.service).sort()).toEqual(BUFFALO_SERVICES);
      const code = OFFICE_CODE[office.office]!;
      for (const service of office.services) {
        const where = `${office.office}/${service.service}`;
        const city = cityPhrase(BUFFALO_RECORDS[service.service]!, office.office);
        const marked = provider[service.service] ?? [];
        const candidates = unique([...marked, city]);
        expect(found.has(`${code}|${city}`), `${where}: city phrase "${city}" volume read`).toBe(true);
        expect(candidates, `${where}: head term "${service.head_term}"`).toContain(service.head_term);
        expect((service.head_term.match(cityWord(office.office)) ?? []).length, `${where}: city named once`).toBeLessThanOrEqual(1);
        const volumesKnown = candidates.map((term: string) => found.get(`${code}|${term}`) ?? null).filter(known);
        expect(service.volume, `${where}: head volume`).toBe(volumesKnown.length === 0 ? null : Math.max(...volumesKnown));
        expect(service.city_phrase, where).toBe(service.head_term === city);
        expect(service.pinned, where).toBe(false);
        const cityOnly: Unsure[] = marked.filter((term: string) => term !== city).length === 0 ? ['city_only'] : [];
        expect(service.unsure, where).toEqual([...cityOnly, ...(service.volume === null ? (['unknown_volume'] as Unsure[]) : [])]);
      }
    }
    expectPhrasesInsideGroups(built, groups);

    // Unfit terms never become phrases and are named in the run log.
    const log = fs.readFileSync(recorded('buffalo', 'log.md'), 'utf8');
    for (const entry of groups.unfit) expect(log.includes(entry.term), `unfit "${entry.term}" in the log`).toBe(true);

    // Every page query is a phrase the file carries.
    const phrases = new Set([
      built.phrases.homepage.term,
      ...built.phrases.offices.flatMap((office: OfficePhrases) => office.services.flatMap((service: ServicePhrase) => [service.head_term, ...service.terms]))
    ]);
    expect(built.phrases.pages.length).toBeGreaterThan(0);
    for (const page of built.phrases.pages) {
      expect(page.queries.length, page.page).toBeGreaterThan(0);
      for (const query of page.queries) expect(phrases.has(query), `${page.page}: ${query}`).toBe(true);
    }
  });

  test('hand-written groups: ties, all-null fallbacks, provider-only candidates and unsure flags [kig-c1]', async () => {
    const phrases = handPhrases(await intentRun());
    for (const office of Object.keys(OFFICE_CODE)) {
      const at = (service: string): ServicePhrase => serviceAt(phrases, office, service);
      const city = (service: string): string => cityPhrase(BUFFALO_RECORDS[service]!, office);
      // Exact tie with the city phrase: the term without the city wins.
      expect(at('ants'), office).toMatchObject({ head_term: 'ant exterminator', volume: 50, city_phrase: false, pinned: false, unsure: [] });
      // All null, record phrase unmarked: first provider term in list order.
      expect(at('bees'), office).toMatchObject({ head_term: 'bee removal service', volume: null, city_phrase: false, unsure: ['unknown_volume'] });
      // All null, record phrase marked: the record phrase.
      expect(at('wasps'), office).toMatchObject({ head_term: 'wasp removal', volume: null, city_phrase: false, unsure: ['unknown_volume'] });
      // All null, no provider term: the city phrase.
      expect(at('ticks'), office).toMatchObject({ head_term: city('ticks'), volume: null, city_phrase: true, unsure: ['city_only', 'unknown_volume'] });
      // No record-phrase bucket override: provider 90 beats the marked record phrase at 70.
      expect(at('mice'), office).toMatchObject({ head_term: 'mouse exterminator', volume: 90, unsure: [] });
      // An unmarked term never competes, whatever its volume.
      expect(at('fleas'), office).toMatchObject({ head_term: 'flea exterminator', volume: 20, unsure: [] });
      // The city phrase wins on volume.
      expect(at('cockroaches'), office).toMatchObject({ head_term: city('cockroaches'), volume: 30, city_phrase: true, unsure: [] });
    }
  });

  test('a record phrase naming the office city is its own city phrase, so no head term names the city twice [kig-c1]', async () => {
    const business = path.join(tempDir('records'), 'business');
    fs.cpSync(CASES.buffalo.business, business, { recursive: true });
    const record = path.join(business, 'services', 'bed-bugs.md');
    fs.writeFileSync(record, fs.readFileSync(record, 'utf8').replace(/^# Bed Bug Exterminator$/m, '# Bed Bug Exterminator Buffalo'), 'utf8');
    const planned = plan(business, 'local', await saveLists());
    expect(planned.run.status, planned.run.stderr).toBe(0);
    const written = readYaml<Plan>(path.join(planned.out, 'plan.yaml'));
    const records = { ...BUFFALO_RECORDS, 'bed-bugs': 'bed bug exterminator buffalo' };
    expect(written.offerings.map((offering: Offering) => offering.record_phrase)).toEqual(written.offerings.map((offering: Offering) => records[offering.slug]!));
    for (const office of written.offices) {
      expect(office.city_phrases, office.office).toEqual(written.offerings.map((offering: Offering) => ({ slug: offering.slug, term: cityPhrase(records[offering.slug]!, office.office) })));
    }
    const buffalo = written.offices.find((office: PlanOffice) => office.office === 'buffalo-ny')!;
    expect(buffalo.city_phrases.find((entry: SlugTerm) => entry.slug === 'bed-bugs')!.term).toBe('bed bug exterminator buffalo');
  });

  test('check-groups requires the local provider map and refuses a provider term outside its own group [kig-c1]', async () => {
    const outside = await handRun({ ...HAND_GROUPS, provider: { ...HAND_GROUPS.provider, ants: ['bed bug treatment'] } }, intentVolume);
    expect(outside.checked.status).toBe(1);
    expect(outside.checked.stderr).toContain('GROUPS_INVALID');
    expect(outside.checked.stderr).toContain('provider.ants');
    const unmarked: Groups = { assignments: HAND_GROUPS.assignments, unfit: HAND_GROUPS.unfit };
    const missing = await handRun(unmarked, intentVolume);
    expect(missing.checked.status).toBe(1);
    expect(missing.checked.stderr).toContain('GROUPS_INVALID');
    expect(missing.checked.stderr).toContain('provider');
  });

  test('Buffalo recording: services by grouped volume, offices by total, main office first [kig-c2]', async () => {
    const built = await replayCase('buffalo');
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const found = rowsOf(answersOf('buffalo'));
    const slugs = built.plan.offerings.map((offering: Offering) => offering.slug);
    const totals = built.phrases.offices.map((office: OfficePhrases) => {
      const code = OFFICE_CODE[office.office]!;
      for (const service of office.services) {
        const terms = [...groups.assignments[service.service]!, cityPhrase(BUFFALO_RECORDS[service.service]!, office.office)];
        expect(service.grouped_volume, `${office.office}/${service.service} grouped volume`).toBe(groupedVolume(found, code, terms));
      }
      const inRecordOrder = slugs.map((service: string) => office.services.find((entry: ServicePhrase) => entry.service === service)!);
      expect(office.services.map((service: ServicePhrase) => service.service), office.office).toEqual(
        byValueThenOrder(inRecordOrder, (service: ServicePhrase) => service.grouped_volume).map((service: ServicePhrase) => service.service)
      );
      return { office: office.office, total: office.services.map((service: ServicePhrase) => service.grouped_volume).filter(known).reduce((sum: number, volume: number) => sum + volume, 0) };
    });
    const planOrder = built.plan.offices.map((office: PlanOffice) => totals.find((entry) => entry.office === office.office)!);
    expect(built.phrases.offices.map((office: OfficePhrases) => office.office)).toEqual(byValueThenOrder(planOrder, (entry) => entry.total).map((entry) => entry.office));
  });

  test('hand-written volumes: null after known, ties in record order, main office by total [kig-c2]', async () => {
    const phrases = handPhrases(await orderRun());
    expect(phrases.offices.map((office: OfficePhrases) => office.office)).toEqual(['sanborn-ny', 'buffalo-ny', 'niagara-falls-ny']);
    const buffalo = phrases.offices.find((office: OfficePhrases) => office.office === 'buffalo-ny')!;
    expect(buffalo.services.map((service: ServicePhrase) => [service.service, service.grouped_volume])).toEqual([
      ['cockroaches', 90],
      ['mice', 50],
      ['mosquitoes', 50],
      ['fleas', 0],
      ['ants', null],
      ['bed-bugs', null],
      ['bees', null],
      ['flies', null],
      ['rats', null],
      ['rodents', null],
      ['ticks', null],
      ['wasps', null]
    ]);
    const sanborn = phrases.offices.find((office: OfficePhrases) => office.office === 'sanborn-ny')!;
    expect(sanborn.services.map((service: ServicePhrase) => [service.service, service.grouped_volume])).toEqual(BUFFALO_SERVICES.map((service: string) => [service, 100]));
    expect(phrases.pages.slice(0, 2)).toEqual([
      { page: 'home', queries: [phrases.homepage.term] },
      { page: 'city/sanborn', queries: [phrases.homepage.term] }
    ]);
  });

  test('hand-written groups: close variants count once, any differing field counts both [kig-c3]', async () => {
    const phrases = handPhrases(await intentRun());
    for (const office of Object.keys(OFFICE_CODE)) {
      const grouped = (service: string): number | null => serviceAt(phrases, office, service).grouped_volume;
      expect(grouped('rats'), `${office}: all five fields equal`).toBe(100);
      expect(grouped('rodents'), `${office}: monthly searches differ`).toBe(200);
      expect(grouped('flies'), `${office}: cpc differs`).toBe(200);
      expect(grouped('mosquitoes'), `${office}: low bid differs`).toBe(200);
      expect(grouped('bed-bugs'), `${office}: high bid differs`).toBe(200);
      expect(grouped('ants'), `${office}: group terms plus the city phrase`).toBe(600);
    }
  });

  test('Buffalo recording: every geo-areas row in geo_areas with its Ads code and type or logged unresolved; no town phrase or page [kig-c4]', async () => {
    const built = await replayCase('buffalo');
    expect(built.plan.geo_areas).toEqual(BUFFALO_GEO.map((row) => ({ office: row.office, area: row.area, ads_location_code: row.code, location_type: row.type })));
    expect(built.stdout).toContain('unresolved geo area: buffalo-ny: North Buffalo');
    const found = volumes(answersOf('buffalo'));
    const expected: GeoPhrase[] = BUFFALO_GEO.map((row): GeoPhrase => {
      const volume = row.code === null ? null : (found.get(`${row.code}|${MAIN_TERM}`) ?? null);
      const reason =
        row.code === null ? 'no_ads_code' : row.type === 'Neighborhood' ? 'neighborhood' : volume === null ? 'null_volume' : volume < 20 ? 'low_volume' : 'eligible';
      return { office: row.office, area: row.area, ads_location_code: row.code, location_type: row.type, volume, eligible: reason === 'eligible', reason };
    });
    expect(built.phrases.geo_areas).toEqual(byValueThenOrder(expected, (row: GeoPhrase) => row.volume));
    expect(built.phrases.geo_areas.find((row: GeoPhrase) => row.area === 'Kaisertown')).toMatchObject({ eligible: false, reason: 'neighborhood' });
    expect('towns' in built.plan).toBe(false);
    expect('towns' in built.phrases).toBe(false);
    expect(built.phrases.pages.filter((page: Page) => page.page.startsWith('town/'))).toEqual([]);
  });

  test('hand-written geo volumes: neighborhood, below 20 and null are not eligible, rows by volume then record order [kig-c4]', async () => {
    const phrases = handPhrases(await orderRun());
    const nulls = BUFFALO_GEO.filter((row) => ORDER_GEO[row.area] === undefined).map((row): [string, number | null, string] => [row.area, null, row.code === null ? 'no_ads_code' : 'null_volume']);
    expect(phrases.geo_areas.map((row: GeoPhrase): [string, number | null, string] => [row.area, row.volume, row.reason])).toEqual([
      ['Kaisertown', 500, 'neighborhood'],
      ['Cheektowaga', 90, 'eligible'],
      ['Amherst', 50, 'eligible'],
      ['Williamsville', 50, 'eligible'],
      ['Lewiston', 50, 'eligible'],
      ['Depew', 20, 'eligible'],
      ['Alden', 10, 'low_volume'],
      ...nulls
    ]);
    for (const row of phrases.geo_areas) expect(row.eligible, row.area).toBe(row.reason === 'eligible');
  });

  test('Buffalo geo tasks: capped files, one printed command each, recorded answers from them, a missing answer names its file [kig-c5]', async () => {
    const built = await replayCase('buffalo');
    const out = tempDir('cut');
    const cut = kw('cut-ideas.ts', ['--plan', path.join(built.out, 'plan.yaml'), '--answers', answersOf('buffalo'), '--out', out]);
    expect(cut.status, cut.stderr).toBe(0);
    const perCall = kwSettings().geo_tasks_per_call.value;
    const number = (name: string): number => Number(/(\d+)\.json$/.exec(name)![1]);
    const files = fs.readdirSync(out).filter((name: string) => /^geo-volume-tasks-\d+\.json$/.test(name)).sort((a: string, b: string) => number(a) - number(b));
    expect(files).toEqual(Array.from({ length: Math.ceil(GEO_CODES.length / perCall) }, (_, index: number) => `geo-volume-tasks-${index + 1}.json`));
    const chunks = files.map((name: string) => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8')) as IdeasTask[]);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(perCall);
    expect(chunks.flat().map((task: IdeasTask) => task.location_code)).toEqual(GEO_CODES);
    for (const task of chunks.flat()) expect(task).toEqual({ keywords: [MAIN_TERM], location_code: task.location_code, language_code: 'en' });

    const commands = cut.stdout.split('\n').filter((line: string) => line.includes('dataforseo search-volume'));
    expect(commands.length).toBe(files.length);
    files.forEach((name: string, index: number) => {
      expect(commands[index]).toContain(path.join(out, name));
      expect(commands[index]).toContain(answersOf('buffalo'));
      expect(commands[index]).toContain('--max-cost');
    });

    for (const task of chunks.flat()) {
      const file = `search-volume-${fingerprintTask(task, SEARCH_VOLUME_ENDPOINT)}.json`;
      expect(fs.existsSync(path.join(answersOf('buffalo'), file)), `${task.location_code}: recorded answer ${file}`).toBe(true);
    }

    const answers = copyAnswers('buffalo');
    fs.rmSync(path.join(answers, `search-volume-${fingerprintTask(chunks[1]![0]!, SEARCH_VOLUME_ENDPOINT)}.json`));
    const missing = kw('build-phrases.ts', [
      '--plan', path.join(built.out, 'plan.yaml'), '--candidates', recorded('buffalo', 'candidates.yaml'), '--groups', recorded('buffalo', 'groups.yaml'),
      '--answers', answers, '--out', tempDir('missing')
    ]);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('ANSWER_MISSING');
    expect(missing.stderr).toContain('geo-volume-tasks-2.json');
  });

  test('Buffalo recording: one city/<city> home read page per office city, the main office shares the home read [kig-c6]', async () => {
    const built = await replayCase('buffalo');
    const cities = built.phrases.offices.map((office: OfficePhrases) => slug(OFFICE_CITY[office.office]!));
    const homes = built.phrases.pages.filter((page: Page) => /^city\/[^/]+$/.test(page.page));
    expect(homes.map((page: Page) => page.page)).toEqual(cities.map((city: string) => `city/${city}`));
    for (const page of homes) expect(page.queries, page.page).toEqual([built.phrases.homepage.term]);
    expect(homes[0]!.queries).toEqual(built.phrases.pages.find((page: Page) => page.page === 'home')!.queries);
    for (const city of cities) {
      const at = built.phrases.pages.findIndex((page: Page) => page.page === `city/${city}`);
      built.phrases.pages.forEach((page: Page, index: number) => {
        if (page.page.startsWith(`city/${city}/`)) expect(index, `${page.page} after city/${city}`).toBeGreaterThan(at);
      });
    }
  });

  test('targeted head_terms: only the pinned services change, at $0, and a later targeted merge keeps them [kig-c7]', async () => {
    const base = await replayCase('buffalo');
    const lists = await saveLists();
    const office = 'niagara-falls-ny';
    const code = OFFICE_CODE[office]!;
    const city = slug(OFFICE_CITY[office]!);
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const found = volumes(answersOf('buffalo'));
    const baseOffice = base.phrases.offices.find((entry: OfficePhrases) => entry.office === office)!;
    const baseBedBugs = baseOffice.services.find((service: ServicePhrase) => service.service === 'bed-bugs')!;
    const saved = groups.assignments['bed-bugs']!.find((term: string) => term !== baseBedBugs.head_term && (found.get(`${code}|${term}`) ?? null) !== null)!;
    const pins: Record<string, string> = { 'bed-bugs': saved, wasps: 'wasp removal pinned test phrase' };
    const dir = tempDir('pins');
    const headTerms = path.join(dir, 'head-terms.yaml');
    fs.writeFileSync(headTerms, JSON.stringify(pins), 'utf8');

    const planArgs = ['--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', path.join(dir, 'refused')];
    expect(kw('plan-keywords.ts', [...planArgs, '--head-terms', headTerms]).status, '--head-terms without --office').toBe(2);
    const badFile = path.join(dir, 'bad.yaml');
    fs.writeFileSync(badFile, JSON.stringify({ termites: 'termite exterminator' }), 'utf8');
    const bad = kw('plan-keywords.ts', [...planArgs, '--office', office, '--head-terms', badFile]);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('ENTRIES_INVALID');

    const first = await targetedRun(office, headTerms);
    expect(first.built.plan.head_terms).toEqual(Object.entries(pins).map(([service, term]: [string, string]) => ({ slug: service, term })));
    expect(first.calls, 'no paid call').toEqual([]);
    expect(first.spent.every((spent: number) => spent === 0), `spent ${first.spent.join(', ')}`).toBe(true);
    for (const term of Object.values(pins)) expect(first.taskTerms, `${term} in no task`).not.toContain(term);

    const phrasesFile = path.join(dir, 'phrases.yaml');
    fs.copyFileSync(path.join(base.out, 'phrases.yaml'), phrasesFile);
    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(first.built.out, 'phrases.yaml')]);
    expect(merged.status, merged.stderr).toBe(0);
    expect((merged.stdout.match(/office total: /g) ?? []).length).toBe(base.phrases.offices.length);
    const after = readYaml<Phrases>(phrasesFile);
    const pinned: Record<string, ServicePhrase> = Object.fromEntries(
      Object.entries(pins).map(([service, term]: [string, string]) => {
        const volume = found.get(`${code}|${term}`) ?? null;
        const before = baseOffice.services.find((entry: ServicePhrase) => entry.service === service)!;
        return [service, { ...before, head_term: term, volume, unsure: volume === null ? ['unknown_volume'] : [], pinned: true, city_phrase: false }];
      })
    );
    expect(pinned['bed-bugs']!.volume, 'one pin has a saved volume').not.toBeNull();
    expect(pinned.wasps!.unsure).toEqual(['unknown_volume']);
    const expectedOffices = base.phrases.offices.map((entry: OfficePhrases) =>
      entry.office === office ? { ...entry, services: entry.services.map((service: ServicePhrase) => pinned[service.service] ?? service) } : entry
    );
    const expectedPages = base.phrases.pages.map((page: Page) => {
      const service = Object.keys(pins).find((entry: string) => page.page === `city/${city}/${entry}`);
      return service === undefined ? page : { ...page, queries: [pins[service]!] };
    });
    expect(after.offices).toEqual(expectedOffices);
    expect(after.pages).toEqual(expectedPages);
    expect(after.geo_areas).toEqual(base.phrases.geo_areas);
    expect(after.homepage).toEqual(base.phrases.homepage);
    expect(after.area).toEqual(base.phrases.area);

    // A later targeted run without head_terms keeps both pins and their page queries.
    const second = await targetedRun(office, null);
    expect(second.calls, 'no paid call').toEqual([]);
    const again = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(second.built.out, 'phrases.yaml')]);
    expect(again.status, again.stderr).toBe(0);
    const final = readYaml<Phrases>(phrasesFile);
    expect(final.offices.map((entry: OfficePhrases) => entry.office)).toEqual(base.phrases.offices.map((entry: OfficePhrases) => entry.office));
    const pinsOf = (phrases: Phrases): ServicePhrase[] => phrases.offices.find((entry: OfficePhrases) => entry.office === office)!.services.filter((service: ServicePhrase) => service.pinned);
    expect(pinsOf(final)).toEqual(pinsOf(after));
    const pinPages = (phrases: Phrases): Page[] => phrases.pages.filter((page: Page) => Object.keys(pins).some((service: string) => page.page === `city/${city}/${service}`));
    expect(pinPages(final)).toEqual(pinPages(after));
    expect(final.offices.filter((entry: OfficePhrases) => entry.office !== office)).toEqual(base.phrases.offices.filter((entry: OfficePhrases) => entry.office !== office));
  });

  test('the targeted merge without pinned services replaces only the named office entries, keeps office order and base pins [kig-c7]', async () => {
    const built = await replayCase('buffalo');
    const office = 'niagara-falls-ny';
    const city = slug(OFFICE_CITY[office]!);
    const owned = (page: string): boolean => page === `city/${city}` || page.startsWith(`city/${city}/`);
    const baseOffice = built.phrases.offices.find((entry: OfficePhrases) => entry.office === office)!;
    const pinnedWasps: ServicePhrase = {
      ...baseOffice.services.find((service: ServicePhrase) => service.service === 'wasps')!,
      head_term: 'wasp removal kept pin',
      volume: null,
      unsure: ['unknown_volume'],
      pinned: true,
      city_phrase: false
    };
    const base: Phrases = {
      ...built.phrases,
      offices: built.phrases.offices.map((entry: OfficePhrases) =>
        entry.office === office ? { ...entry, services: entry.services.map((service: ServicePhrase) => (service.service === 'wasps' ? pinnedWasps : service)) } : entry
      ),
      pages: built.phrases.pages.map((page: Page) => (page.page === `city/${city}/wasps` ? { ...page, queries: [pinnedWasps.head_term] } : page))
    };
    const changed: OfficePhrases = {
      ...baseOffice,
      services: baseOffice.services.map((service: ServicePhrase) => ({
        ...service,
        head_term: service.terms[service.terms.length - 1] ?? service.head_term,
        unsure: ['unknown_volume'],
        volume: null,
        pinned: false,
        city_phrase: false
      }))
    };
    const entries: Phrases = {
      ...built.phrases,
      offices: [changed],
      geo_areas: built.phrases.geo_areas.filter((row: GeoPhrase) => row.office === office).map((row: GeoPhrase) => ({ ...row, volume: null, eligible: false, reason: 'null_volume' })),
      pages: built.phrases.pages.filter((page: Page) => owned(page.page)).map((page: Page) => ({ ...page, queries: page.queries.map((query: string) => `${query} reread`) }))
    };
    const dir = tempDir('merge');
    const phrasesFile = path.join(dir, 'phrases.yaml');
    const entriesFile = path.join(dir, 'entries.yaml');
    fs.writeFileSync(phrasesFile, JSON.stringify(base), 'utf8');
    fs.writeFileSync(entriesFile, JSON.stringify(entries), 'utf8');

    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]);
    expect(merged.status, merged.stderr).toBe(0);
    expect(merged.stdout).toContain('office total: ');
    const after = readYaml<Phrases>(phrasesFile);
    expect(after.area).toEqual(base.area);
    expect(after.homepage).toEqual(base.homepage);
    expect(after.offices.map((entry: OfficePhrases) => entry.office)).toEqual(base.offices.map((entry: OfficePhrases) => entry.office));
    expect(after.offices.find((entry: OfficePhrases) => entry.office === office)).toEqual({
      ...changed,
      services: changed.services.map((service: ServicePhrase) => (service.service === 'wasps' ? pinnedWasps : service))
    });
    expect(after.offices.filter((entry: OfficePhrases) => entry.office !== office)).toEqual(base.offices.filter((entry: OfficePhrases) => entry.office !== office));
    expect(after.geo_areas.filter((row: GeoPhrase) => row.office !== office)).toEqual(base.geo_areas.filter((row: GeoPhrase) => row.office !== office));
    expect(after.geo_areas.filter((row: GeoPhrase) => row.office === office)).toEqual(entries.geo_areas);
    expect(after.pages.filter((page: Page) => !owned(page.page))).toEqual(base.pages.filter((page: Page) => !owned(page.page)));
    expect(after.pages.filter((page: Page) => owned(page.page))).toEqual(
      entries.pages.map((page: Page) => (page.page === `city/${city}/wasps` ? { ...page, queries: [pinnedWasps.head_term] } : page))
    );

    // Entries naming another office, or geo rows of another office, are refused and the file stays as it was.
    const before = fs.readFileSync(phrasesFile, 'utf8');
    fs.writeFileSync(entriesFile, JSON.stringify({ ...entries, offices: [changed, base.offices.find((entry: OfficePhrases) => entry.office !== office)!] }), 'utf8');
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    fs.writeFileSync(entriesFile, JSON.stringify({ ...entries, geo_areas: [...entries.geo_areas, base.geo_areas.find((row: GeoPhrase) => row.office !== office)!] }), 'utf8');
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    fs.writeFileSync(entriesFile, JSON.stringify(entries), 'utf8');
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', 'rochester-ny', '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
  });

  for (const name of ['national', 'ecommerce'] as const) {
    test(`${name}: no provider map or city phrase, head terms follow the existing rule, services by grouped volume, no geo areas [kig-c8]`, async () => {
      const built = await replayCase(name);
      const groups = readYaml<Groups>(recorded(name, 'groups.yaml'));
      expect('provider' in groups).toBe(false);
      expect(built.plan.head_terms).toEqual([]);
      expect(built.plan.geo_areas).toEqual([]);
      expect(built.phrases.geo_areas).toEqual([]);
      for (const office of built.plan.offices) expect(office.city_phrases, office.office).toEqual([]);
      const found = rowsOf(answersOf(name));
      const buckets = kwSettings().ads_volume_buckets.value;
      for (const office of built.phrases.offices) {
        const code = built.plan.offices.find((entry: PlanOffice) => entry.office === office.office)!.ads_location_code;
        const volumeOf = (term: string): number | null => found.get(`${code}|${term}`)?.search_volume ?? null;
        for (const service of office.services) {
          const offering = built.plan.offerings.find((entry: Offering) => entry.slug === service.service)!;
          const terms = groups.assignments[service.service]!;
          expect({ head_term: service.head_term, volume: service.volume, unsure: service.unsure }, service.service).toEqual(
            existingHeadTerm(terms, offering.record_phrase, volumeOf, buckets)
          );
          expect({ city_phrase: service.city_phrase, pinned: service.pinned }, service.service).toEqual({ city_phrase: false, pinned: false });
          expect(service.grouped_volume, service.service).toBe(groupedVolume(found, code, terms));
        }
        const inRecordOrder = built.plan.offerings.map((offering: Offering) => office.services.find((service: ServicePhrase) => service.service === offering.slug)!);
        expect(office.services.map((service: ServicePhrase) => service.service)).toEqual(
          byValueThenOrder(inRecordOrder, (service: ServicePhrase) => service.grouped_volume).map((service: ServicePhrase) => service.service)
        );
      }
    });
  }

  test('national: a record phrase within one Ads bucket of the top term still wins, labelled unknown-volume; a provider map is refused [kig-c8]', async () => {
    const groups = readYaml<Groups>(recorded('national', 'groups.yaml'));
    const recordPlan = readYaml<Plan>(recorded('national', 'plan.yaml'));
    const offering = recordPlan.offerings.find((entry: Offering) => (groups.assignments[entry.slug] ?? []).some((term: string) => term !== entry.record_phrase))!;
    const rivals = new Set(groups.assignments[offering.slug]!.filter((term: string) => term !== offering.record_phrase));
    const answers = copyAnswers('national');
    // Top rival at 90, record phrase at 70: adjacent Ads buckets.
    rewriteVolumes(answers, (row: VolumeRow) => (row.keyword === offering.record_phrase ? 70 : rivals.has(row.keyword) ? 90 : row.search_volume));
    const built = await replayCase('national', answers);
    for (const office of built.phrases.offices) {
      const service = office.services.find((entry: ServicePhrase) => entry.service === offering.slug)!;
      expect(service).toMatchObject({ head_term: offering.record_phrase, volume: 70, unsure: ['unknown_volume'] });
    }

    const marked = path.join(tempDir('national-groups'), 'groups.yaml');
    fs.writeFileSync(marked, JSON.stringify({ ...groups, provider: { [offering.slug]: [offering.record_phrase] } }), 'utf8');
    const refused = kw('check-groups.ts', ['--plan', recorded('national', 'plan.yaml'), '--candidates', recorded('national', 'candidates.yaml'), '--groups', marked]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('GROUPS_INVALID');
    expect(refused.stderr).toContain('provider');
  });

  test('settings: read_services_per_office 10, geo_min_volume 20 and geo_tasks_per_call, each with a source; no live file names the retired keys [kig-c9]', () => {
    const settings = kwSettings();
    expect(settings.read_services_per_office).toMatchObject({ value: 10 });
    expect(settings.geo_min_volume).toMatchObject({ value: 20 });
    expect(Number.isInteger(settings.geo_tasks_per_call.value) && settings.geo_tasks_per_call.value > 0, 'geo_tasks_per_call is a positive integer').toBe(true);
    for (const key of ['read_services_per_office', 'geo_min_volume', 'geo_tasks_per_call']) expect(String(settings[key]!.source).trim(), `${key} source`).not.toBe('');
    // Built from parts so this file never names them.
    const retired = ['service', 'town'].map((kind: string) => `${kind}_search_limit_per_office`);
    for (const key of retired) expect(Object.keys(settings)).not.toContain(key);
    const found = spawnSync('git', ['grep', '-n', ...retired.flatMap((key: string) => ['-e', key]), '--', '.claude'], { cwd: ROOT, encoding: 'utf8' });
    expect(found.status, found.stdout).toBe(1);
  });

  test('Buffalo homepage: refused office-city region, null region volume -> bare main service term, also on the committed recording (criterion 3)', async () => {
    const built = await replayCase('buffalo');
    expect(built.plan.main_term).toBe('pest control');
    expect(built.plan.regions).toEqual([{ region: 'Western New York', phrase: 'pest control western new york' }]);
    expect(built.plan.refused_regions).toEqual([{ region: 'Buffalo Niagara', office_city: 'Buffalo' }]);
    expect(built.stdout).toContain('Buffalo Niagara');
    expect(built.phrases.homepage).toEqual({ term: 'pest control', region: null });

    // The same answers with the region volume taken from the dataforseo-keyword-commands recording.
    const answers = copyAnswers('buffalo');
    const areaCode = built.plan.area.ads_location_code;
    expect(areaCode).toBe(21167);
    for (const file of answerFiles(answers)) {
      const body = JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody;
      if (path.basename(file).startsWith('search-volume-') && body.tasks[0]!.data.location_code === areaCode) fs.rmSync(file);
    }
    fs.copyFileSync(COMMITTED_REGION_VOLUME, path.join(answers, 'search-volume-committed.json'));
    const swapped = await replayCase('buffalo', answers);
    expect(swapped.phrases.homepage).toEqual({ term: 'pest control', region: null });

    // A reported region volume wins over the bare term.
    rewriteVolumes(answers, (row: VolumeRow) => (row.keyword === 'pest control western new york' && row.location_code === areaCode ? 50 : row.search_volume));
    const reported = await replayCase('buffalo', answers);
    expect(reported.phrases.homepage).toEqual({ term: 'pest control western new york', region: 'Western New York' });
  });

  test('national: the country is the one location, no uule, location not honored, seeds include solutions and industries (criterion 5)', async () => {
    const built = await replayCase('national');
    expect(built.phrases.area).toEqual({ name: 'United States', ads_location_code: 2840, location_honored: false });
    expect(built.phrases.geo_areas).toEqual([]);
    for (const office of built.phrases.offices) expect('uule' in office, office.office).toBe(false);
    const slugs: string[] = built.plan.offerings.map((offering: Offering) => offering.slug);
    for (const expected of ['payroll-processing', 'payroll-tax-filing', 'employee-onboarding', 'restaurants', 'construction-contractors']) {
      expect(slugs).toContain(expected);
    }
    const tasks = JSON.parse(fs.readFileSync(path.join(built.out, 'ideas-tasks.json'), 'utf8')) as IdeasTask[];
    expect(new Set(tasks.map((task: IdeasTask) => task.location_code))).toEqual(new Set([2840]));
    const seeds: string[] = tasks.flatMap((task: IdeasTask) => task.keywords);
    expect(seeds).toContain('payroll processing');
    expect(seeds.some((seed: string) => seed.endsWith(' for restaurants'))).toBe(true);
    expectPhrasesInsideGroups(built, readYaml<Groups>(recorded('national', 'groups.yaml')));
  });

  test('national: records naming several countries halt with MISSING_BUSINESS_DATA before anything is written (criterion 5)', async () => {
    const lists = await saveLists();
    const business = path.join(tempDir('national'), 'business');
    fs.cpSync(CASES.national.business, business, { recursive: true });
    const info = path.join(business, 'business', 'info.md');
    fs.writeFileSync(
      info,
      fs.readFileSync(info, 'utf8').replace(/- Service area: .*/, '- Service area: employers in the United States and Canada (source: synthetic fixture)'),
      'utf8'
    );
    const planned = plan(business, 'national', lists);
    expect(planned.run.status).toBe(1);
    expect(planned.run.stderr).toContain('MISSING_BUSINESS_DATA');
    expect(planned.run.stderr).toContain('facts/market.yaml');
    expect(fs.readdirSync(planned.out)).toEqual([]);
  });

  test('national: a facts/market.yaml read_place wins over the inferred area (criterion 5)', async () => {
    const lists = await saveLists();
    const business = path.join(tempDir('national'), 'business');
    fs.cpSync(CASES.national.business, business, { recursive: true });
    fs.writeFileSync(
      path.join(business, 'facts', 'market.yaml'),
      '# Synthetic fixture: an invented business for framework tests, not a real client.\nread_place: New York,United States\nbusiness_model: B2B\n',
      'utf8'
    );
    const planned = plan(business, 'national', lists);
    expect(planned.run.status, planned.run.stderr).toBe(0);
    const written = readYaml<Plan>(path.join(planned.out, 'plan.yaml'));
    expect(written.area).toEqual({ name: 'New York,United States', ads_location_code: 21167, location_honored: false });
    const tasks = JSON.parse(fs.readFileSync(path.join(planned.out, 'ideas-tasks.json'), 'utf8')) as IdeasTask[];
    expect(new Set(tasks.map((task: IdeasTask) => task.location_code))).toEqual(new Set([21167]));
  });

  test('e-commerce: phrases seeded from its categories at its one-country location, location not honored (criterion 6)', async () => {
    const built = await replayCase('ecommerce');
    expect(built.phrases.area).toEqual({ name: 'United States', ads_location_code: 2840, location_honored: false });
    expect(built.plan.offerings.map((offering: Offering) => offering.slug).sort()).toEqual(['assam', 'black-tea', 'earl-grey', 'green-tea', 'matcha', 'sencha']);
    const tasks = JSON.parse(fs.readFileSync(path.join(built.out, 'ideas-tasks.json'), 'utf8')) as IdeasTask[];
    const seeds: string[] = tasks.flatMap((task: IdeasTask) => task.keywords);
    expect(seeds.some((seed: string) => seed.includes('100'))).toBe(false);
    for (const office of built.phrases.offices) {
      expect('uule' in office, office.office).toBe(false);
      expect(office.services.map((service: ServicePhrase) => service.service).sort()).toEqual(['assam', 'black-tea', 'earl-grey', 'green-tea', 'matcha', 'sencha']);
    }
    expectPhrasesInsideGroups(built, readYaml<Groups>(recorded('ecommerce', 'groups.yaml')));
  });

  test('the keyword-research phase sits after info-gathering-research and before information-architecture in all three website blueprints and validates (criterion 7)', () => {
    const skill = extractFrontmatter(fs.readFileSync(path.join(KW_SKILL, 'SKILL.md'), 'utf8')) as { model: string; routes: Record<string, string[]> };
    expect(skill.model).toBe('claude-opus-5-5');
    expect(Object.keys(skill.routes).sort()).toEqual(['default', 'ecommerce', 'national-brand', 'targeted']);
    const blueprints: Record<string, string> = {
      'local-business-website': 'default',
      'national-brand-website': 'national-brand',
      'ecommerce-website': 'ecommerce'
    };
    for (const [name, route] of Object.entries(blueprints)) {
      const file = path.join(ROOT, '.claude', 'workspaces', 'website', 'blueprints', `${name}.md`);
      const content = fs.readFileSync(file, 'utf8');
      const phases = (extractFrontmatter(content) as { phases: { name: string; skill?: string; route?: string; checkpoint?: boolean }[] }).phases;
      const at = (phase: string): number => phases.findIndex((entry) => entry.name === phase);
      expect(at('keyword-research'), name).toBe(at('info-gathering-research') + 1);
      expect(at('keyword-research'), name).toBeLessThan(at('information-architecture'));
      expect(phases[at('keyword-research')]).toMatchObject({ skill: 'arch-research-keywords', route, checkpoint: false });
      expect(skill.routes[route], `${name} route ${route} declared`).toBeDefined();
      const validated = validateYamlFrontmatter(file, content);
      expect(validated.allowed, `${name}: ${validated.message}`).toBe(true);
    }
  });

  test('targeted planning creates a fresh office run folder (B-F1, criterion 8)', async () => {
    const lists = await saveLists();
    const office = 'niagara-falls-ny';
    const out = path.join(tempDir('targeted'), 'targeted', office);
    const planned = kw('plan-keywords.ts', [
      '--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out, '--office', office
    ]);
    expect(planned.status, planned.stderr).toBe(0);
    expect(readYaml<Plan>(path.join(out, 'plan.yaml')).offices.map((entry: PlanOffice) => entry.office)).toEqual([office]);
    const tasks = JSON.parse(fs.readFileSync(path.join(out, 'ideas-tasks.json'), 'utf8')) as IdeasTask[];
    expect(tasks.map((task: IdeasTask) => task.location_code)).toEqual([1023197]);
  });
});
