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
 *
 * Stage 3, reads (competition-read-skill):
 * - plan-reads.ts rebuilds each recorded reads plan from the committed phrases, and report-reads.ts
 *   rebuilds each recorded report from the saved reads of one arch-extract-competition-data run per
 *   case in the operator's Chrome (reads/<case>/)
 * - two back-to-back Buffalo runs are compared for stability; national and e-commerce reads carry no
 *   place and no browser location
 * - hand-written page outputs run save-page.ts for the footer check, the CAPTCHA stop and the
 *   targeted re-plan with no model run
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';
import { dump, load } from 'js-yaml';
import type { IntegrationConfig, IntegrationContext } from '../../../integrations/_internal/types';
import keywordIdeas from '../../../integrations/dataforseo/commands/keyword-ideas';
import locations from '../../../integrations/dataforseo/commands/locations';
import searchVolume from '../../../integrations/dataforseo/commands/search-volume';
import { fingerprintTask, setDataforseoRuntimeForTests } from '../../../integrations/dataforseo/shared';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';
import { readSettings } from '../../skills/arch-research-keywords/scripts/keyword-research';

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
type Offering = { service: string; name: string; record_phrase: string; seeds: string[] };
type ServiceTerm = { service: string; term: string };
type PlanOffice = { office: string; read_place: string; ads_location_code: number; uule?: string; city_phrases: ServiceTerm[] };
type PlanGeo = { office: string; area: string };
type Pin = { service: string; office: string; term: string };
type Plan = {
  route: Route;
  area: Area;
  main_term: string;
  offerings: Offering[];
  offices: PlanOffice[];
  regions: { region: string; phrase: string }[];
  refused_regions: { region: string; office_city: string }[];
  geo_areas: PlanGeo[];
  pins: Pin[];
};
type Overrides = { pins: Record<string, Record<string, string>> };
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
  terms: { term: string; volume: number | null }[];
};
type OfficePhrases = { office: string; read_place: string; uule?: string; services: ServicePhrase[] };
type Page = { page: string; queries: string[] };
type Phrases = { area: Area; offices: OfficePhrases[]; homepage: { term: string; region: string | null }; geo_areas: PlanGeo[]; pages: Page[] };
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
      const offering = built.plan.offerings.find((entry: Offering) => entry.service === service.service);
      expect(offering, `${service.service} is a record offering`).toBeDefined();
      const city = planOffice.city_phrases.filter((entry: ServiceTerm) => entry.service === service.service).map((entry: ServiceTerm) => entry.term);
      const allowed = new Set([...(groups.assignments[service.service] ?? []), offering!.record_phrase, ...city]);
      for (const term of [service.head_term, ...service.terms.map((entry) => entry.term)]) {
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

// Every Buffalo geo-areas.md row in office then file order (USPS code and parentheses stripped).
const BUFFALO_GEO: PlanGeo[] = [
  { office: 'buffalo-ny', area: 'Alden' },
  { office: 'buffalo-ny', area: 'Amherst' },
  { office: 'buffalo-ny', area: 'Cheektowaga' },
  { office: 'buffalo-ny', area: 'Clarence' },
  { office: 'buffalo-ny', area: 'Depew' },
  { office: 'buffalo-ny', area: 'East Aurora' },
  { office: 'buffalo-ny', area: 'Eden' },
  { office: 'buffalo-ny', area: 'Hamburg' },
  { office: 'buffalo-ny', area: 'Kaisertown' },
  { office: 'buffalo-ny', area: 'Kenmore' },
  { office: 'buffalo-ny', area: 'Lackawanna' },
  { office: 'buffalo-ny', area: 'Lancaster' },
  { office: 'buffalo-ny', area: 'North Buffalo' },
  { office: 'buffalo-ny', area: 'Orchard Park' },
  { office: 'buffalo-ny', area: 'West Seneca' },
  { office: 'buffalo-ny', area: 'Williamsville' },
  { office: 'niagara-falls-ny', area: 'Grand Island' },
  { office: 'niagara-falls-ny', area: 'Lewiston' },
  { office: 'niagara-falls-ny', area: 'Tonawanda' },
  { office: 'niagara-falls-ny', area: 'Youngstown' },
  { office: 'sanborn-ny', area: 'East Amherst' },
  { office: 'sanborn-ny', area: 'Gasport' },
  { office: 'sanborn-ny', area: 'Getzville' },
  { office: 'sanborn-ny', area: 'Lockport' },
  { office: 'sanborn-ny', area: 'Wheatfield' }
];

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
  'flea bites': { ...SAME, volume: 1000 },
  'flea exterminator': { ...SAME, volume: 20 },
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

// Order cases: Buffalo 90/50/50/0 then nulls, Sanborn 100 per service, Niagara Falls all null.
const ORDER_BUFFALO: Record<string, number> = { 'cockroach exterminator': 90, 'mouse exterminator': 50, 'mosquito exterminator': 50, 'flea exterminator': 0 };

const orderVolume: HandVolumes = (code: number, term: string): HandSpec => {
  if (code === OFFICE_CODE['buffalo-ny']) return { volume: ORDER_BUFFALO[term] ?? null };
  if (code === OFFICE_CODE['sanborn-ny']) return { volume: Object.values(BUFFALO_RECORDS).includes(term) ? 100 : null };
  return { volume: null };
};

// One search-volume answer per office and area code, with a full metric row for every keyword.
// Rows not set by hand get a distinct high bid so no two of them collapse.
function writeHandAnswers(spec: HandVolumes, keywords: readonly string[]): string {
  const dir = tempDir('hand-answers');
  const codes: number[] = [...Object.values(OFFICE_CODE), AREA_CODE];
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

type HandRun = { out: string; answers: string; checked: Run; built: Run };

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
    answers,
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

// ---------- targeted and full runs on one deliverable folder ----------

type TargetedRun = { built: Built; calls: string[]; spent: number[]; taskTerms: string[] };

const overridesOf = (deliverable: string): string => path.join(deliverable, 'overrides.yaml');

// One targeted office run at $0 in <deliverable>/targeted/<office> (select-office): the deliverable answers are
// copied in without overwriting, pins come from <deliverable>/overrides.yaml, the real keyword-ideas and search-volume
// commands run on every non-empty task file with a fetch stub that records any network call, then the recorded groups
// restricted to the office candidates are built. A second call reuses the same run folder.
async function targetedRun(deliverable: string, office: string, headTerms: string | null): Promise<TargetedRun> {
  const lists = await saveLists();
  const out = path.join(deliverable, 'targeted', office);
  const planned = kw('plan-keywords.ts', [
    '--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out, '--office', office,
    '--overrides', overridesOf(deliverable), ...(headTerms === null ? [] : ['--head-terms', headTerms])
  ]);
  expect(planned.status, planned.stderr).toBe(0);
  const answers = path.join(out, 'answers');
  fs.mkdirSync(answers, { recursive: true });
  for (const file of answerFiles(answersOf('buffalo'))) {
    const target = path.join(answers, path.basename(file));
    if (!fs.existsSync(target)) fs.copyFileSync(file, target);
  }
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
  const volumeTasks = path.join(out, 'volume-tasks.json');
  const volumeSpent = await spentOn(searchVolume, volumeTasks);
  const taskTerms = [path.join(out, 'ideas-tasks.json'), volumeTasks].flatMap((file: string) => (JSON.parse(fs.readFileSync(file, 'utf8')) as IdeasTask[]).flatMap((task: IdeasTask) => task.keywords));
  const candidates = readYaml<Candidates>(path.join(out, 'candidates.yaml')).terms;
  const inRun = new Set(candidates);
  const base = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
  const restrict = (map: Record<string, string[]>): Record<string, string[]> =>
    Object.fromEntries(Object.entries(map).map(([key, terms]: [string, string[]]) => [key, terms.filter((term: string) => inRun.has(term))]));
  const groups: Groups = { assignments: restrict(base.assignments), unfit: base.unfit.filter((entry) => inRun.has(entry.term)), provider: restrict(base.provider ?? {}) };
  const groupsFile = path.join(out, 'groups.yaml');
  fs.writeFileSync(groupsFile, JSON.stringify(groups), 'utf8');
  return { built: buildPhrases(out, path.join(out, 'candidates.yaml'), groupsFile, answers), calls, spent: [...ideasSpent, ...volumeSpent], taskTerms };
}

// A full Buffalo run reading <deliverable>/overrides.yaml, built on the recorded groups and saved as <deliverable>/phrases.yaml.
async function fullRun(deliverable: string): Promise<Built> {
  const planned = plan(CASES.buffalo.business, 'local', await saveLists(), ['--overrides', overridesOf(deliverable)]);
  expect(planned.run.status, planned.run.stderr).toBe(0);
  const built = buildPhrases(planned.out, recorded('buffalo', 'candidates.yaml'), recorded('buffalo', 'groups.yaml'), answersOf('buffalo'));
  fs.copyFileSync(path.join(built.out, 'phrases.yaml'), path.join(deliverable, 'phrases.yaml'));
  return built;
}

const writeJson = (file: string, value: object): string => {
  fs.writeFileSync(file, JSON.stringify(value), 'utf8');
  return file;
};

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
      ...built.phrases.offices.flatMap((office: OfficePhrases) => office.services.flatMap((service: ServicePhrase) => [service.head_term, ...service.terms.map((entry) => entry.term)]))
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

  test('hand-written groups: an exact volume tie picks the first listed provider term, a term naming the office city still loses, the hub follows list order [pm-c2]', async () => {
    const tieGroups = (rats: string[]): Groups => ({
      assignments: {
        ...HAND_GROUPS.assignments,
        rats: ['rat exterminator', 'exterminators near me for rats'],
        mice: ['mouse control', 'mouse exterminator', 'buffalo mouse exterminator']
      },
      unfit: HAND_GROUPS.unfit,
      provider: { ...HAND_GROUPS.provider, rats, mice: ['buffalo mouse exterminator', 'mouse exterminator'] }
    });
    const tie: Record<string, number> = { 'rat exterminator': 20, 'exterminators near me for rats': 20, 'mouse exterminator': 40, 'buffalo mouse exterminator': 40 };
    const tieVolume: HandVolumes = (code: number, term: string): HandSpec => (officeAt(code) === undefined ? { volume: null } : { volume: tie[term] ?? null });
    const listed = handPhrases(await handRun(tieGroups(['rat exterminator', 'exterminators near me for rats']), tieVolume));
    const reversed = handPhrases(await handRun(tieGroups(['exterminators near me for rats', 'rat exterminator']), tieVolume));
    for (const office of Object.keys(OFFICE_CODE)) {
      // Equal volume: the model's provider-list order decides, not text order.
      expect(serviceAt(listed, office, 'rats'), office).toMatchObject({ head_term: 'rat exterminator', volume: 20, city_phrase: false, unsure: [] });
      expect(serviceAt(reversed, office, 'rats'), office).toMatchObject({ head_term: 'exterminators near me for rats', volume: 20, city_phrase: false, unsure: [] });
      // A term naming the office city loses the tie even when listed first; at other offices it does not name the city.
      expect(serviceAt(listed, office, 'mice'), office).toMatchObject({ head_term: office === 'buffalo-ny' ? 'mouse exterminator' : 'buffalo mouse exterminator', volume: 40 });
    }
    const hub = (phrases: Phrases): string[] => phrases.pages.find((page: Page) => page.page === 'service/rats')!.queries;
    expect(hub(listed)).toEqual(['rat exterminator']);
    expect(hub(reversed)).toEqual(['exterminators near me for rats']);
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
    expect(written.offerings.map((offering: Offering) => offering.record_phrase)).toEqual(written.offerings.map((offering: Offering) => records[offering.service]!));
    for (const office of written.offices) {
      expect(office.city_phrases, office.office).toEqual(written.offerings.map((offering: Offering) => ({ service: offering.service, term: cityPhrase(records[offering.service]!, office.office) })));
    }
    const buffalo = written.offices.find((office: PlanOffice) => office.office === 'buffalo-ny')!;
    expect(buffalo.city_phrases.find((entry: ServiceTerm) => entry.service === 'bed-bugs')!.term).toBe('bed bug exterminator buffalo');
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
    const slugs = built.plan.offerings.map((offering: Offering) => offering.service);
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
      expect(grouped('fleas'), `${office}: search volume differs`).toBe(1020);
      expect(grouped('ants'), `${office}: group terms plus the city phrase`).toBe(600);
    }
  });

  test('Buffalo recording: every geo-areas row in geo_areas as {office, area} in file order, no geo task or geo call, no town phrase or page [kig-c4]', async () => {
    const built = await replayCase('buffalo');
    expect(built.plan.geo_areas).toEqual(BUFFALO_GEO);
    expect(built.phrases.geo_areas).toEqual(BUFFALO_GEO);
    for (const row of [...built.plan.geo_areas, ...built.phrases.geo_areas]) expect(Object.keys(row).sort(), row.area).toEqual(['area', 'office']);
    expect(built.stdout).not.toContain('unresolved geo area');
    expect('towns' in built.plan).toBe(false);
    expect('towns' in built.phrases).toBe(false);
    expect(built.phrases.pages.filter((page: Page) => page.page.startsWith('town/'))).toEqual([]);

    // Criterion 5: cut writes no geo task file and prints only its two count lines; the run saved no geo-area answer.
    const out = tempDir('cut');
    const cut = kw('cut-ideas.ts', ['--plan', path.join(built.out, 'plan.yaml'), '--answers', answersOf('buffalo'), '--out', out]);
    expect(cut.status, cut.stderr).toBe(0);
    expect(fs.readdirSync(out).sort()).toEqual(['candidates.yaml', 'volume-tasks.json']);
    expect(cut.stdout.trim().split('\n').map((line: string) => line.split(':')[0])).toEqual(['candidates', 'volume tasks']);
    const planned = new Set([...Object.values(OFFICE_CODE), AREA_CODE]);
    for (const file of answerFiles(answersOf('buffalo')).filter((name: string) => path.basename(name).startsWith('search-volume-'))) {
      const code = (JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody).tasks[0]!.data.location_code;
      expect(planned.has(code), `${path.basename(file)} at ${code}`).toBe(true);
    }

    // A missing volume answer names the one task file.
    const tasks = JSON.parse(fs.readFileSync(path.join(out, 'volume-tasks.json'), 'utf8')) as IdeasTask[];
    const answers = copyAnswers('buffalo');
    fs.rmSync(path.join(answers, `search-volume-${fingerprintTask(tasks[0]!, SEARCH_VOLUME_ENDPOINT)}.json`));
    const missing = kw('build-phrases.ts', [
      '--plan', path.join(built.out, 'plan.yaml'), '--candidates', recorded('buffalo', 'candidates.yaml'), '--groups', recorded('buffalo', 'groups.yaml'),
      '--answers', answers, '--out', tempDir('missing')
    ]);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('ANSWER_MISSING');
    expect(missing.stderr).toContain('volume-tasks.json');
  });

  test('a hand-written geo-areas.md mixing bullets and a table keeps file order [kig-c4]', async () => {
    const business = path.join(tempDir('records'), 'business');
    fs.cpSync(CASES.buffalo.business, business, { recursive: true });
    const office = 'niagara-falls-ny';
    fs.writeFileSync(
      path.join(business, 'locations', office, 'geo-areas.md'),
      [
        '# Areas Served from the Niagara Falls Office',
        '',
        '## Facts',
        '- Lewiston, NY (source: hand-written)',
        '',
        '| Place | Source |',
        '|---|---|',
        '| Youngstown, NY | hand-written |',
        '| Grand Island (Niagara Falls), NY | hand-written |',
        '',
        '- Tonawanda, NY (source: hand-written)',
        ''
      ].join('\n'),
      'utf8'
    );
    const planned = plan(business, 'local', await saveLists(), ['--office', office]);
    expect(planned.run.status, planned.run.stderr).toBe(0);
    expect(readYaml<Plan>(path.join(planned.out, 'plan.yaml')).geo_areas).toEqual(['Lewiston', 'Youngstown', 'Grand Island', 'Tonawanda'].map((area: string) => ({ office, area })));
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

  test('targeted head_terms: writes overrides.yaml, only the pinned services change at $0, a following targeted run and full run keep the pins [kig-c7]', async () => {
    const deliverable = tempDir('deliverable');
    const office = 'niagara-falls-ny';
    const code = OFFICE_CODE[office]!;
    const city = slug(OFFICE_CITY[office]!);
    // A hand-written pin at another office, kept through every later write.
    const kept = 'rat exterminator kept pin';
    writeJson(overridesOf(deliverable), { pins: { rats: { 'buffalo-ny': kept } } });
    const base = await fullRun(deliverable);
    expect(serviceAt(base.phrases, 'buffalo-ny', 'rats')).toMatchObject({ head_term: kept, volume: null, pinned: true, city_phrase: false, unsure: ['unknown_volume'] });
    expect(base.plan.pins).toEqual([{ service: 'rats', office: 'buffalo-ny', term: kept }]);

    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const found = volumes(answersOf('buffalo'));
    const baseOffice = base.phrases.offices.find((entry: OfficePhrases) => entry.office === office)!;
    const baseBedBugs = baseOffice.services.find((service: ServicePhrase) => service.service === 'bed-bugs')!;
    const saved = groups.assignments['bed-bugs']!.find((term: string) => term !== baseBedBugs.head_term && (found.get(`${code}|${term}`) ?? null) !== null)!;
    const pins: Record<string, string> = { 'bed-bugs': saved, wasps: 'wasp removal pinned test phrase' };
    const headTerms = writeJson(path.join(tempDir('pins'), 'head-terms.yaml'), pins);

    const first = await targetedRun(deliverable, office, headTerms);
    const overrides = readYaml<Overrides>(overridesOf(deliverable));
    expect(overrides).toEqual({ pins: { rats: { 'buffalo-ny': kept }, 'bed-bugs': { [office]: saved }, wasps: { [office]: pins.wasps! } } });
    expect(Object.keys(overrides.pins), 'the hand-written entry keeps its place').toEqual(['rats', 'bed-bugs', 'wasps']);
    expect(first.built.plan.pins).toEqual(Object.entries(pins).map(([service, term]: [string, string]) => ({ service, office, term })));
    expect(first.calls, 'no paid call').toEqual([]);
    expect(first.spent.every((spent: number) => spent === 0), `spent ${first.spent.join(', ')}`).toBe(true);
    for (const term of Object.values(pins)) expect(first.taskTerms, `${term} in no task`).not.toContain(term);

    const phrasesFile = path.join(deliverable, 'phrases.yaml');
    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(first.built.out, 'phrases.yaml'), '--head-terms', headTerms]);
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

    // A following targeted run of that office, in the same run folder and without head_terms, reads the pins from overrides.yaml.
    const second = await targetedRun(deliverable, office, null);
    expect(second.calls, 'no paid call').toEqual([]);
    expect(second.built.plan.pins).toEqual(first.built.plan.pins);
    const again = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(second.built.out, 'phrases.yaml')]);
    expect(again.status, again.stderr).toBe(0);
    const final = readYaml<Phrases>(phrasesFile);
    expect(final.offices.map((entry: OfficePhrases) => entry.office)).toEqual(base.phrases.offices.map((entry: OfficePhrases) => entry.office));
    // The pin fields only: terms and grouped_volume come from whichever build wrote the office.
    const pinsAt = (phrases: Phrases, at: string): Partial<ServicePhrase>[] =>
      phrases.offices
        .find((entry: OfficePhrases) => entry.office === at)!
        .services.filter((service: ServicePhrase) => service.pinned)
        .map(({ service, head_term, volume, unsure, pinned, city_phrase }: ServicePhrase) => ({ service, head_term, volume, unsure, pinned, city_phrase }));
    expect(pinsAt(final, office)).toEqual(pinsAt(after, office));
    const pinPages = (phrases: Phrases): Page[] => phrases.pages.filter((page: Page) => Object.keys(pins).some((service: string) => page.page === `city/${city}/${service}`));
    expect(pinPages(final)).toEqual(pinPages(after));
    expect(final.offices.filter((entry: OfficePhrases) => entry.office !== office)).toEqual(base.phrases.offices.filter((entry: OfficePhrases) => entry.office !== office));
    expect(readYaml<Overrides>(overridesOf(deliverable))).toEqual(overrides);

    // A following full run keeps every pin.
    const full = await fullRun(deliverable);
    expect(pinsAt(full.phrases, office)).toEqual(pinsAt(after, office));
    expect(serviceAt(full.phrases, 'buffalo-ny', 'rats')).toMatchObject({ head_term: kept, pinned: true });
    expect(pinPages(full.phrases)).toEqual(pinPages(after));
  });

  test('pins at two offices survive a targeted change at one; a refused --head-terms call or a stale pin changes no file [kig-c7]', async () => {
    const deliverable = tempDir('deliverable');
    const lists = await saveLists();
    const pinOf: Record<string, string> = { 'buffalo-ny': 'bed bug buffalo pin', 'sanborn-ny': 'bed bug sanborn pin' };
    writeJson(overridesOf(deliverable), { pins: { 'bed-bugs': pinOf } });
    const base = await fullRun(deliverable);
    for (const [office, term] of Object.entries(pinOf)) expect(serviceAt(base.phrases, office, 'bed-bugs'), office).toMatchObject({ head_term: term, pinned: true });
    expect(serviceAt(base.phrases, 'niagara-falls-ny', 'bed-bugs').pinned).toBe(false);

    const office = 'sanborn-ny';
    const headTerms = writeJson(path.join(tempDir('pins'), 'head-terms.yaml'), { wasps: 'wasp sanborn pin' });
    const run = await targetedRun(deliverable, office, headTerms);
    expect(run.built.plan.pins).toEqual([
      { service: 'bed-bugs', office, term: pinOf[office]! },
      { service: 'wasps', office, term: 'wasp sanborn pin' }
    ]);
    const phrasesFile = path.join(deliverable, 'phrases.yaml');
    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(run.built.out, 'phrases.yaml'), '--head-terms', headTerms]);
    expect(merged.status, merged.stderr).toBe(0);
    const after = readYaml<Phrases>(phrasesFile);
    for (const [at, term] of Object.entries(pinOf)) expect(serviceAt(after, at, 'bed-bugs'), at).toMatchObject({ head_term: term, pinned: true });
    expect(serviceAt(after, office, 'wasps')).toMatchObject({ head_term: 'wasp sanborn pin', pinned: true });
    expect(readYaml<Overrides>(overridesOf(deliverable))).toEqual({ pins: { 'bed-bugs': pinOf, wasps: { [office]: 'wasp sanborn pin' } } });

    // Refusals: usage first, then a head term naming no offering; overrides.yaml and plan.yaml stay byte-equal.
    const out = path.join(deliverable, 'targeted', office);
    const args = ['--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out];
    const files = [overridesOf(deliverable), path.join(out, 'plan.yaml')];
    const bytes = (): string[] => files.map((file: string) => fs.readFileSync(file, 'utf8'));
    const before = bytes();
    expect(kw('plan-keywords.ts', [...args, '--overrides', overridesOf(deliverable), '--head-terms', headTerms]).status, '--head-terms without --office').toBe(2);
    expect(kw('plan-keywords.ts', [...args, '--office', office, '--head-terms', headTerms]).status, '--head-terms without --overrides').toBe(2);
    const badFile = writeJson(path.join(tempDir('pins'), 'bad.yaml'), { wasps: 'wasp removal changed', termites: 'termite exterminator' });
    const bad = kw('plan-keywords.ts', [...args, '--office', office, '--overrides', overridesOf(deliverable), '--head-terms', badFile]);
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('ENTRIES_INVALID');
    expect(bytes()).toEqual(before);

    // A pin naming a service or an office that no longer exists halts with OVERRIDE_STALE; nothing is written.
    for (const [stale, where] of [
      [{ pins: { termites: { 'buffalo-ny': 'termite exterminator' } } }, 'pins.termites'],
      [{ pins: { wasps: { 'rochester-ny': 'wasp removal rochester' } } }, 'pins.wasps.rochester-ny']
    ] as const) {
      const staleFile = writeJson(path.join(tempDir('stale'), 'overrides.yaml'), stale);
      const halted = plan(CASES.buffalo.business, 'local', lists, ['--overrides', staleFile]);
      expect(halted.run.status, where).toBe(1);
      expect(halted.run.stderr).toContain('OVERRIDE_STALE');
      expect(halted.run.stderr).toContain(where);
      expect(fs.readdirSync(halted.out), where).toEqual([]);
      const targeted = kw('plan-keywords.ts', [...args, '--office', office, '--overrides', staleFile, '--head-terms', headTerms]);
      expect(targeted.status, where).toBe(1);
      expect(fs.readFileSync(staleFile, 'utf8'), where).toBe(JSON.stringify(stale));
      expect(bytes(), where).toEqual(before);
    }
    expect(plan(CASES.national.business, 'national', lists, ['--overrides', overridesOf(deliverable)]).run.status, '--overrides off the local route').toBe(2);
  });

  test('the targeted merge without --head-terms replaces only the named office entries and keeps office order [kig-c7]', async () => {
    const built = await replayCase('buffalo');
    const office = 'niagara-falls-ny';
    const city = slug(OFFICE_CITY[office]!);
    const owned = (page: string): boolean => page === `city/${city}` || page.startsWith(`city/${city}/`);
    const base = built.phrases;
    const baseOffice = base.offices.find((entry: OfficePhrases) => entry.office === office)!;
    const changed: OfficePhrases = {
      ...baseOffice,
      services: baseOffice.services.map((service: ServicePhrase) => ({
        ...service,
        head_term: service.terms[service.terms.length - 1]?.term ?? service.head_term,
        unsure: ['unknown_volume'],
        volume: null,
        pinned: false,
        city_phrase: false
      }))
    };
    const entries: Phrases = {
      ...base,
      offices: [changed],
      geo_areas: base.geo_areas.filter((row: PlanGeo) => row.office === office).map((row: PlanGeo) => ({ ...row, area: `${row.area} reread` })),
      pages: base.pages.filter((page: Page) => owned(page.page)).map((page: Page) => ({ ...page, queries: page.queries.map((query: string) => `${query} reread`) }))
    };
    const dir = tempDir('merge');
    const phrasesFile = writeJson(path.join(dir, 'phrases.yaml'), base);
    const entriesFile = writeJson(path.join(dir, 'entries.yaml'), entries);

    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]);
    expect(merged.status, merged.stderr).toBe(0);
    expect(merged.stdout).toContain('office total: ');
    const after = readYaml<Phrases>(phrasesFile);
    expect(after.area).toEqual(base.area);
    expect(after.homepage).toEqual(base.homepage);
    expect(after.offices.map((entry: OfficePhrases) => entry.office)).toEqual(base.offices.map((entry: OfficePhrases) => entry.office));
    expect(after.offices.find((entry: OfficePhrases) => entry.office === office)).toEqual(changed);
    expect(after.offices.filter((entry: OfficePhrases) => entry.office !== office)).toEqual(base.offices.filter((entry: OfficePhrases) => entry.office !== office));
    expect(after.geo_areas.filter((row: PlanGeo) => row.office !== office)).toEqual(base.geo_areas.filter((row: PlanGeo) => row.office !== office));
    expect(after.geo_areas.filter((row: PlanGeo) => row.office === office)).toEqual(entries.geo_areas);
    expect(after.pages.filter((page: Page) => !owned(page.page))).toEqual(base.pages.filter((page: Page) => !owned(page.page)));
    expect(after.pages.filter((page: Page) => owned(page.page))).toEqual(entries.pages);

    // Entries naming another office, or geo rows of another office, are refused and the file stays as it was.
    const before = fs.readFileSync(phrasesFile, 'utf8');
    writeJson(entriesFile, { ...entries, offices: [changed, base.offices.find((entry: OfficePhrases) => entry.office !== office)!] });
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    writeJson(entriesFile, { ...entries, geo_areas: [...entries.geo_areas, base.geo_areas.find((row: PlanGeo) => row.office !== office)!] });
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    writeJson(entriesFile, entries);
    expect(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', 'rochester-ny', '--entries', entriesFile]).status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
  });

  for (const name of ['national', 'ecommerce'] as const) {
    test(`${name}: no provider map or city phrase, head terms follow the existing rule, services by grouped volume, no geo areas [kig-c8]`, async () => {
      const built = await replayCase(name);
      const groups = readYaml<Groups>(recorded(name, 'groups.yaml'));
      expect('provider' in groups).toBe(false);
      expect(built.plan.pins).toEqual([]);
      expect(built.plan.geo_areas).toEqual([]);
      expect(built.phrases.geo_areas).toEqual([]);
      for (const office of built.plan.offices) expect(office.city_phrases, office.office).toEqual([]);
      const found = rowsOf(answersOf(name));
      const buckets = kwSettings().ads_volume_buckets.value;
      for (const office of built.phrases.offices) {
        const code = built.plan.offices.find((entry: PlanOffice) => entry.office === office.office)!.ads_location_code;
        const volumeOf = (term: string): number | null => found.get(`${code}|${term}`)?.search_volume ?? null;
        for (const service of office.services) {
          const offering = built.plan.offerings.find((entry: Offering) => entry.service === service.service)!;
          const terms = groups.assignments[service.service]!;
          expect({ head_term: service.head_term, volume: service.volume, unsure: service.unsure }, service.service).toEqual(
            existingHeadTerm(terms, offering.record_phrase, volumeOf, buckets)
          );
          expect({ city_phrase: service.city_phrase, pinned: service.pinned }, service.service).toEqual({ city_phrase: false, pinned: false });
          expect(service.grouped_volume, service.service).toBe(groupedVolume(found, code, terms));
        }
        const inRecordOrder = built.plan.offerings.map((offering: Offering) => office.services.find((service: ServicePhrase) => service.service === offering.service)!);
        expect(office.services.map((service: ServicePhrase) => service.service)).toEqual(
          byValueThenOrder(inRecordOrder, (service: ServicePhrase) => service.grouped_volume).map((service: ServicePhrase) => service.service)
        );
      }
    });
  }

  test('national: a record phrase within one Ads bucket of the top term still wins, labelled unknown-volume; a provider map is refused [kig-c8]', async () => {
    const groups = readYaml<Groups>(recorded('national', 'groups.yaml'));
    const recordPlan = readYaml<Plan>(recorded('national', 'plan.yaml'));
    const offering = recordPlan.offerings.find((entry: Offering) => (groups.assignments[entry.service] ?? []).some((term: string) => term !== entry.record_phrase))!;
    const rivals = new Set(groups.assignments[offering.service]!.filter((term: string) => term !== offering.record_phrase));
    const answers = copyAnswers('national');
    // Top rival at 90, record phrase at 70: adjacent Ads buckets.
    rewriteVolumes(answers, (row: VolumeRow) => (row.keyword === offering.record_phrase ? 70 : rivals.has(row.keyword) ? 90 : row.search_volume));
    const built = await replayCase('national', answers);
    for (const office of built.phrases.offices) {
      const service = office.services.find((entry: ServicePhrase) => entry.service === offering.service)!;
      expect(service).toMatchObject({ head_term: offering.record_phrase, volume: 70, unsure: ['unknown_volume'] });
    }

    const marked = path.join(tempDir('national-groups'), 'groups.yaml');
    fs.writeFileSync(marked, JSON.stringify({ ...groups, provider: { [offering.service]: [offering.record_phrase] } }), 'utf8');
    const refused = kw('check-groups.ts', ['--plan', recorded('national', 'plan.yaml'), '--candidates', recorded('national', 'candidates.yaml'), '--groups', marked]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('GROUPS_INVALID');
    expect(refused.stderr).toContain('provider');
  });

  test('settings: read_services_per_office 10 with a source; no live file names the four retired keys [kig-c9]', () => {
    const settings = kwSettings();
    expect(settings.read_services_per_office).toMatchObject({ value: 10 });
    expect(String(settings.read_services_per_office.source).trim(), 'read_services_per_office source').not.toBe('');
    // Built from parts so this file never names them.
    const retired = [...['service', 'town'].map((kind: string) => `${kind}_search_limit_per_office`), ...['min_volume', 'tasks_per_call'].map((rest: string) => `geo_${rest}`)];
    for (const key of retired) expect(Object.keys(settings)).not.toContain(key);
    const found = spawnSync('git', ['grep', '-n', ...retired.flatMap((key: string) => ['-e', key]), '--', '.claude'], { cwd: ROOT, encoding: 'utf8' });
    expect(found.status, found.stdout).toBe(1);
  });

  test('each written file with one unknown key is refused naming the file and keyword research; vendor answer keys stay open; an old-shape phrases.yaml is refused [kig-c11]', async () => {
    const lists = await saveLists();
    const dir = tempDir('strict');
    const RERUN = 'rerun keyword research';
    const withKey = (name: string, value: object): string => writeJson(path.join(dir, name), value);
    const expectRefused = (result: Run, file: string, label: string, code: string | null = null): void => {
      expect(result.status, label).toBe(1);
      expect(result.stderr, label).toContain(file);
      expect(result.stderr, label).toContain(RERUN);
      if (code !== null) expect(result.stderr, label).toContain(code);
    };
    const planBody = readYaml<Plan>(recorded('buffalo', 'plan.yaml'));
    const candidates = recorded('buffalo', 'candidates.yaml');
    const groups = recorded('buffalo', 'groups.yaml');

    const planFile = withKey('plan.yaml', { ...planBody, version: 2 });
    expectRefused(kw('cut-ideas.ts', ['--plan', planFile, '--answers', answersOf('buffalo'), '--out', tempDir('strict-cut')]), planFile, 'plan.yaml top level');
    const slugPlan = withKey('plan-slug.yaml', { ...planBody, offerings: planBody.offerings.map((offering: Offering) => ({ ...offering, slug: offering.service })) });
    expectRefused(kw('cut-ideas.ts', ['--plan', slugPlan, '--answers', answersOf('buffalo'), '--out', tempDir('strict-cut')]), slugPlan, 'plan.yaml offering slug');
    const candidatesFile = withKey('candidates.yaml', { ...readYaml<Candidates>(candidates), source: 'model' });
    expectRefused(kw('check-groups.ts', ['--plan', recorded('buffalo', 'plan.yaml'), '--candidates', candidatesFile, '--groups', groups]), candidatesFile, 'candidates.yaml');
    const groupsFile = withKey('groups.yaml', { ...readYaml<Groups>(groups), notes: 'model' });
    expectRefused(kw('check-groups.ts', ['--plan', recorded('buffalo', 'plan.yaml'), '--candidates', candidates, '--groups', groupsFile]), groupsFile, 'groups.yaml', 'GROUPS_INVALID');

    const base = (await replayCase('buffalo')).phrases;
    const entries = withKey('entries.yaml', { ...base, offices: base.offices.filter((entry: OfficePhrases) => entry.office === 'sanborn-ny'), geo_areas: base.geo_areas.filter((row: PlanGeo) => row.office === 'sanborn-ny'), pages: [] });
    const phrasesFile = withKey('phrases.yaml', { ...base, offices: base.offices.map((entry: OfficePhrases) => ({ ...entry, services: entry.services.map((service: ServicePhrase) => ({ ...service, note: 'x' })) })) });
    expectRefused(kw('merge-office.ts', ['--phrases', phrasesFile, '--office', 'sanborn-ny', '--entries', entries]), phrasesFile, 'phrases.yaml service key');
    const oldShape = withKey('phrases-old.yaml', {
      ...base,
      offices: base.offices.map((entry: OfficePhrases) => ({
        ...entry,
        services: entry.services.map(({ unsure, city_phrase, pinned, ...service }: ServicePhrase) => ({ ...service, terms: service.terms.map((item) => item.term), unknown_volume: unsure.includes('unknown_volume') }))
      }))
    });
    expectRefused(kw('merge-office.ts', ['--phrases', oldShape, '--office', 'sanborn-ny', '--entries', entries]), oldShape, 'old-shape phrases.yaml');

    const overridesFile = withKey('overrides.yaml', { pins: {}, pinned_by: 'operator' });
    expectRefused(plan(CASES.buffalo.business, 'local', lists, ['--overrides', overridesFile]).run, overridesFile, 'overrides.yaml');

    const settingsFile = path.join(dir, 'settings.yaml');
    fs.writeFileSync(settingsFile, `${fs.readFileSync(KW_SETTINGS, 'utf8')}\nretired_cap:\n  value: 1\n  source: test\n`, 'utf8');
    expect(() => readSettings(settingsFile)).toThrow(settingsFile);
    expect(() => readSettings(settingsFile)).toThrow(RERUN);

    // Saved DataForSEO answers keep vendor keys at the answer, task data and row levels.
    const vendor = copyAnswers('buffalo');
    for (const file of answerFiles(vendor)) {
      const body = JSON.parse(fs.readFileSync(file, 'utf8')) as { tasks: { data: object; result: object[] | null }[] };
      const opened = {
        ...body,
        vendor_version: '0.1',
        tasks: body.tasks.map((task) => ({ ...task, data: { ...task.data, vendor_flag: true }, result: task.result === null ? null : task.result.map((row: object) => ({ ...row, vendor_score: 1 })) }))
      };
      fs.writeFileSync(file, JSON.stringify(opened), 'utf8');
    }
    expect((await replayCase('buffalo', vendor)).phrases).toEqual(base);
  });

  test('every Buffalo terms volume is the saved answer at its office code; a term with no row is null, a saved 0 stays 0; no slug key [kig-c12]', async () => {
    const built = await replayCase('buffalo');
    const found = volumes(answersOf('buffalo'));
    for (const office of built.phrases.offices) {
      const code = OFFICE_CODE[office.office]!;
      for (const service of office.services) {
        for (const entry of service.terms) expect(entry.volume, `${office.office} ${entry.term}`).toBe(found.get(`${code}|${entry.term}`) ?? null);
      }
    }
    for (const [name, value] of [['plan.yaml', built.plan], ['phrases.yaml', built.phrases]] as const) expect(JSON.stringify(value), name).not.toContain('"slug"');

    // Hand-written: at Buffalo flea exterminator saves 0; flea bites has its row dropped.
    const result = await orderRun();
    const answers = path.join(tempDir('zero'), 'answers');
    fs.cpSync(result.answers, answers, { recursive: true });
    const buffaloFile = path.join(answers, `search-volume-hand-${OFFICE_CODE['buffalo-ny']}.json`);
    const body = JSON.parse(fs.readFileSync(buffaloFile, 'utf8')) as AnswerBody;
    fs.writeFileSync(buffaloFile, JSON.stringify({ tasks: body.tasks.map((task) => ({ ...task, result: task.result!.filter((row: VolumeRow) => row.keyword !== 'flea bites') })) }), 'utf8');
    const rebuilt = buildPhrases(result.out, path.join(result.out, 'candidates.yaml'), path.join(result.out, 'groups.yaml'), answers);
    const fleas = serviceAt(rebuilt.phrases, 'buffalo-ny', 'fleas');
    expect(fleas.terms.find((entry) => entry.term === 'flea exterminator')).toEqual({ term: 'flea exterminator', volume: 0 });
    expect(fleas.terms.find((entry) => entry.term === 'flea bites')).toEqual({ term: 'flea bites', volume: null });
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
    const slugs: string[] = built.plan.offerings.map((offering: Offering) => offering.service);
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
    expect(built.plan.offerings.map((offering: Offering) => offering.service).sort()).toEqual(['assam', 'black-tea', 'earl-grey', 'green-tea', 'matcha', 'sencha']);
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

const CR_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-extract-competition-data');
const CR_SCRIPTS = path.join(CR_SKILL, 'scripts');
const READS = path.join(FIXTURES, 'reads');
const READER_AGENT = 'arch-competition-reader';

type ReadKind = 'city' | 'area';
type ReadCase = 'buffalo' | 'buffalo-rerun' | 'national' | 'ecommerce';
type PlannedRead = { id: string; query: string; place: string; uule?: string; office: string; bucket: 'service' | 'town'; pages: string[]; urls: { p1: string; p2: string } };
type UnreadRead = { id: string; query: string; place: string; pages: string[]; reason: string };
type ReadsPlan = { kind: ReadKind; reads: PlannedRead[]; unread: UnreadRead[] };
type SavedResult = { position: number; page: 1 | 2; host: string; path: string };
type SavedRead = {
  id: string;
  query: string;
  place: string;
  uule?: string;
  kind: ReadKind;
  location_honored: boolean;
  footer?: string;
  status: 'ok' | 'failed';
  failure?: string;
  read_at: string;
  pages: string[];
  results: SavedResult[];
};
type ReadsReport = {
  kind: ReadKind;
  planned: number;
  ok: number;
  failed: number;
  skipped: number;
  unread: number;
  stop: { read: string; page: number; at: string } | null;
  skipped_pages: Record<string, number>;
  unread_pages: Record<string, number>;
  reads: { id: string; file: string; status: 'ok' | 'failed'; failure?: string; pages: string[] }[];
};
type TranscriptBlock = { type: string; id?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; content?: unknown };
type TranscriptLine = { type?: string; message?: { role?: string; content?: TranscriptBlock[] | string } };

const READ_CASES: Record<ReadCase, { phrases: CaseName; kind: ReadKind }> = {
  buffalo: { phrases: 'buffalo', kind: 'city' },
  'buffalo-rerun': { phrases: 'buffalo', kind: 'city' },
  national: { phrases: 'national', kind: 'area' },
  ecommerce: { phrases: 'ecommerce', kind: 'area' }
};

const phrasesOf = (name: CaseName): string => recorded(name, 'phrases.yaml');
const readRun = (name: ReadCase): string => path.join(READS, name, 'run');
const cr = (script: string, args: string[], input = ''): Run => {
  const result = spawnSync('bun', [path.join(CR_SCRIPTS, script), ...args], { cwd: ROOT, encoding: 'utf8', input });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};
const rawPage = (links: string[], footer?: string): string => JSON.stringify(footer === undefined ? { r: links } : { r: links, f: footer });
const links = (tag: string, page: number): string[] => [1, 2, 3].map((n: number) => `www.${tag}-${page}-${n}.com/`);
const placeFooter = (place: string): string => `${place.split(',')[0]}, ${place.split(',')[1]} - Based on your past activity`;
const normalized = (result: SavedResult): string => `${result.host.replace(/^www\./, '')}${result.path}`.replace(/\/$/, '');
const savedReads = (run: string): SavedRead[] =>
  fs.readdirSync(path.join(run, 'reads')).filter((file: string) => file.endsWith('.yaml')).sort().map((file: string) => readYaml<SavedRead>(path.join(run, 'reads', file)));
const readFiles = (run: string): Map<string, string> =>
  new Map(fs.readdirSync(path.join(run, 'reads')).map((file: string) => [file, fs.readFileSync(path.join(run, 'reads', file), 'utf8')]));
const transcriptLines = (name: ReadCase): TranscriptLine[] =>
  fs.readFileSync(path.join(READS, name, 'session', 'transcript-child.jsonl'), 'utf8').split('\n').filter((line: string) => line !== '').map((line: string) => JSON.parse(line) as TranscriptLine);
const blocksOf = (line: TranscriptLine): TranscriptBlock[] => (Array.isArray(line.message?.content) ? line.message.content : []);

function planRun(phrases: string, kind: ReadKind): { run: string; plan: ReadsPlan; stdout: string } {
  const runDir = tempDir('reads');
  const planned = cr('plan-reads.ts', ['--phrases', phrases, '--kind', kind, '--run', runDir]);
  expect(planned.status, planned.stderr).toBe(0);
  return { run: runDir, plan: readYaml<ReadsPlan>(path.join(runDir, 'reads-plan.yaml')), stdout: planned.stdout };
}

function savePage(runDir: string, id: string, page: 1 | 2, raw: string): Run {
  return cr('save-page.ts', ['--run', runDir, '--read', id, '--page', String(page)], raw);
}

function saveRead(runDir: string, read: PlannedRead, footer: string): void {
  for (const page of [1, 2] as const) {
    const saved = savePage(runDir, read.id, page, rawPage(links(read.id, page), footer));
    expect(saved.status, saved.stderr).toBe(0);
  }
}

function toRead(stdout: string): string[] {
  return stdout.split('\n').filter((line: string) => line.startsWith('to-read ')).map((line: string) => line.slice('to-read '.length).trim()).sort();
}

describe('stage 3: reads', () => {
  test('stages.json lists the reads stage as real (criterion 7)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages[2]).toMatchObject({ n: 3, name: 'reads', mode: 'real' });
  });

  test('each recorded case: plan-reads rebuilds the recorded reads plan from the committed phrases, every saved read parses, and report-reads rebuilds the recorded report (criterion 7)', () => {
    for (const [name, spec] of Object.entries(READ_CASES) as [ReadCase, { phrases: CaseName; kind: ReadKind }][]) {
      const recordedPlan = readYaml<ReadsPlan>(path.join(readRun(name), 'reads-plan.yaml'));
      const { run: runDir, plan: rebuilt } = planRun(phrasesOf(spec.phrases), spec.kind);
      expect(rebuilt, `${name}: recorded reads plan is current`).toEqual(recordedPlan);
      fs.cpSync(path.join(readRun(name), 'reads'), path.join(runDir, 'reads'), { recursive: true });
      const reported = cr('report-reads.ts', ['--run', runDir]);
      expect(reported.status, `${name}: ${reported.stderr}`).toBe(0);
      expect(readYaml<ReadsReport>(path.join(runDir, 'report.yaml')), `${name}: recorded report is current`).toEqual(
        readYaml<ReadsReport>(path.join(readRun(name), 'report.yaml'))
      );
    }
  });

  test('Buffalo: two fresh runs in one sitting share at least 7 of each read\'s top 8 results, and an office-town read\'s footer names the town (criterion 2)', () => {
    const first = readYaml<ReadsReport>(path.join(readRun('buffalo'), 'report.yaml'));
    const second = readYaml<ReadsReport>(path.join(readRun('buffalo-rerun'), 'report.yaml'));
    for (const report of [first, second]) {
      expect(report).toMatchObject({ kind: 'city', skipped: 0, stop: null });
    }
    expect(second.reads.map((read) => read.id)).toEqual(first.reads.map((read) => read.id));
    expect(second.reads.map((read) => read.status)).toEqual(first.reads.map((read) => read.status));

    const a = new Map(savedReads(readRun('buffalo')).map((read: SavedRead) => [read.id, read]));
    const b = new Map(savedReads(readRun('buffalo-rerun')).map((read: SavedRead) => [read.id, read]));
    const lastFirst = [...a.values()].map((read: SavedRead) => Date.parse(read.read_at)).reduce((x: number, y: number) => Math.max(x, y));
    const secondTimes = [...b.values()].map((read: SavedRead) => Date.parse(read.read_at));
    expect(Math.min(...secondTimes), 'rerun starts after run 1 ends (fresh)').toBeGreaterThan(lastFirst);
    expect(Math.max(...secondTimes) - lastFirst, 'one sitting').toBeLessThan(2 * 60 * 60 * 1000);

    const okInBoth = [...a.keys()].filter((id: string) => a.get(id)!.status === 'ok' && b.get(id)?.status === 'ok');
    expect(okInBoth.length).toBeGreaterThan(0);
    for (const id of okInBoth) {
      const top = (read: SavedRead): string[] => read.results.slice(0, 8).map(normalized);
      const [x, y] = [top(a.get(id)!), top(b.get(id)!)];
      const shared = x.filter((entry: string) => y.includes(entry)).length;
      expect(shared, `${id}: ${x.join(' ')} | ${y.join(' ')}`).toBeGreaterThanOrEqual(Math.min(8, x.length, y.length) - 1);
    }

    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    const townPlaces = new Map(phrases.towns.map((town: TownPhrase) => [town.read_place, town.town]));
    const townReads = [...a.values()].filter((read: SavedRead) => read.status === 'ok' && townPlaces.has(read.place));
    expect(townReads.some((read: SavedRead) => (read.footer ?? '').includes(townPlaces.get(read.place)!)), 'an ok town read footer names the town').toBe(true);

    const plan = readYaml<ReadsPlan>(path.join(readRun('buffalo'), 'reads-plan.yaml'));
    const buffaloTowns = plan.reads.filter((read: PlannedRead) => read.office === 'buffalo-ny' && read.bucket === 'town');
    expect(buffaloTowns.length, 'town reads per office follow the settings limit').toBe(12);
    expect(plan.unread.filter((read: UnreadRead) => read.reason === 'town_limit').length).toBe(3);

    for (const name of ['buffalo', 'buffalo-rerun'] as const) {
      for (const line of transcriptLines(name)) {
        const batches = blocksOf(line).filter((block: TranscriptBlock) => block.type === 'tool_use' && block.name === 'mcp__claude-in-chrome__browser_batch');
        expect(batches.length, `${name}: one browser batch per message`).toBeLessThanOrEqual(1);
        for (const batch of batches) {
          expect((JSON.stringify(batch.input).match(/"navigate"/g) ?? []).length, `${name}: one search per batch`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  test('a CAPTCHA keeps saved reads, the report counts skipped reads per page, and the targeted route plans only the missing reads (criterion 3)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const [r1, r2, r3, bad, blocked] = plan.reads;
    for (const read of [r1!, r2!, r3!]) saveRead(runDir, read, placeFooter(read.place));
    const failed = savePage(runDir, bad!.id, 1, rawPage(links(bad!.id, 1), 'Phoenix, Arizona - From your IP address'));
    expect(failed.status, failed.stderr).toBe(0);
    expect(savePage(runDir, blocked!.id, 1, rawPage(links(blocked!.id, 1), placeFooter(blocked!.place))).status).toBe(0);
    const stopped = savePage(runDir, blocked!.id, 2, JSON.stringify({ b: 1 }));
    expect(stopped.status, stopped.stderr).toBe(3);
    expect(stopped.stdout).toContain('STOP');
    expect(cr('next-read.ts', ['--run', runDir]).stdout).toContain('STOP');

    const before = readFiles(runDir);
    expect(before.size).toBe(4);
    const saved = new Set([r1!.id, r2!.id, r3!.id, bad!.id]);
    const reported = cr('report-reads.ts', ['--run', runDir]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readYaml<ReadsReport>(path.join(runDir, 'report.yaml'));
    expect(report).toMatchObject({ planned: plan.reads.length, ok: 3, failed: 1, skipped: plan.reads.length - 4, unread: plan.unread.length });
    expect(report.stop?.read).toBe(blocked!.id);
    const expectedPages: Record<string, number> = {};
    for (const read of plan.reads.filter((entry: PlannedRead) => !saved.has(entry.id))) {
      for (const page of read.pages) expectedPages[page] = (expectedPages[page] ?? 0) + 1;
    }
    expect(report.skipped_pages).toEqual(expectedPages);

    const cleared = cr('clear-stop.ts', ['--run', runDir]);
    expect(cleared.status, cleared.stderr).toBe(0);
    expect(cleared.stdout).toContain('kind: city');
    const replanned = cr('plan-reads.ts', ['--phrases', phrasesOf('buffalo'), '--kind', 'city', '--run', runDir]);
    expect(replanned.status, replanned.stderr).toBe(0);
    const missing = plan.reads.filter((read: PlannedRead) => !saved.has(read.id)).map((read: PlannedRead) => read.id).sort();
    expect(toRead(replanned.stdout)).toEqual(missing);
    expect(missing).toContain(blocked!.id);
    expect(missing).not.toContain(bad!.id);
    expect(readFiles(runDir)).toEqual(before);
    expect(cr('next-read.ts', ['--run', runDir]).stdout).not.toContain('STOP');

    const crowded = readYaml<Phrases>(phrasesOf('buffalo'));
    const office = crowded.offices[0]!;
    const extra: ServicePhrase[] = Array.from({ length: 16 }, (_, n: number) => ({ service: `extra-${n}`, head_term: `extra pest ${n}`, volume: 1, unknown_volume: false, terms: [`extra pest ${n}`] }));
    office.services.push(...extra);
    crowded.pages.push(...extra.map((service: ServicePhrase) => ({ page: `city/buffalo/${service.service}`, queries: [service.head_term] })));
    const crowdedFile = path.join(tempDir('crowded'), 'phrases.yaml');
    fs.writeFileSync(crowdedFile, dump(crowded));
    const { run: crowdedRun, plan: crowdedPlan } = planRun(crowdedFile, 'city');
    expect(crowdedPlan.unread.some((read: UnreadRead) => read.reason === 'service_limit')).toBe(true);
    expect(cr('report-reads.ts', ['--run', crowdedRun]).status).toBe(0);
    const crowdedReport = readYaml<ReadsReport>(path.join(crowdedRun, 'report.yaml'));
    expect(crowdedReport.skipped, 'unread reads are not skipped').toBe(crowdedPlan.reads.length);
    for (const read of crowdedPlan.unread.filter((entry: UnreadRead) => entry.reason === 'service_limit')) {
      for (const page of read.pages) expect(crowdedReport.unread_pages[page], page).toBeGreaterThan(0);
    }
  });

  test('a city read whose footer names another place is saved failed with no footer text; the read place\'s footer saves ok (criterion 4)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const read = plan.reads.find((entry: PlannedRead) => entry.place === 'Buffalo,New York,United States' && entry.query === 'bed bug exterminator')!;
    expect(read, 'Buffalo office-city read of bed bug exterminator is planned').toBeDefined();
    const fileOf = path.join(runDir, 'reads', `${read.id}.yaml`);
    const attempt = (p1: string, p2: string | null): SavedRead => {
      fs.rmSync(path.join(runDir, 'reads'), { recursive: true, force: true });
      fs.rmSync(path.join(runDir, 'pending'), { recursive: true, force: true });
      expect(savePage(runDir, read.id, 1, rawPage(links('a', 1), p1)).status).toBe(0);
      if (p2 !== null) expect(savePage(runDir, read.id, 2, rawPage(links('a', 2), p2)).status).toBe(0);
      return readYaml<SavedRead>(fileOf);
    };
    const phoenix = 'Phoenix, Arizona - From your IP address';
    for (const saved of [attempt(phoenix, null), attempt('Buffalo, New York - From your IP address', phoenix)]) {
      expect(saved).toMatchObject({ status: 'failed', failure: 'FOOTER_MISMATCH', location_honored: false });
      expect('footer' in saved).toBe(false);
      expect(JSON.stringify(saved)).not.toContain('Phoenix');
    }
    expect(attempt('Buffalo, New York - From your IP address', 'Buffalo, New York - From your IP address')).toMatchObject({
      status: 'ok',
      location_honored: true,
      footer: 'Buffalo, New York',
      uule: read.uule
    });
    expect(attempt('Buffalo, NY - Based on your past activity', 'Buffalo, NY - Based on your past activity').status).toBe('ok');
  });

  test('national and e-commerce reads carry no uule, location_honored false and no browser location (criterion 5)', () => {
    for (const name of ['national', 'ecommerce'] as const) {
      const area = readYaml<Phrases>(phrasesOf(name)).area.name;
      const reads = savedReads(readRun(name));
      expect(reads.length, name).toBeGreaterThan(0);
      for (const read of reads) {
        expect('uule' in read || 'footer' in read, `${name} ${read.id}`).toBe(false);
        expect(read).toMatchObject({ kind: 'area', location_honored: false, place: area });
      }
      expect(readYaml<ReadsReport>(path.join(readRun(name), 'report.yaml'))).toMatchObject({ kind: 'area', skipped: 0, stop: null });
      const browserCalls = new Set<string>();
      for (const line of transcriptLines(name)) {
        for (const block of blocksOf(line)) {
          if (block.type === 'tool_use' && (block.name ?? '').startsWith('mcp__claude-in-chrome__')) browserCalls.add(block.id!);
          if (block.type === 'tool_result' && browserCalls.has(block.tool_use_id!)) {
            expect(/\\"f\\"\s*:/.test(JSON.stringify(block.content)), `${name}: area page output holds no footer`).toBe(false);
          }
        }
      }
      expect(browserCalls.size, `${name}: the child browsed`).toBeGreaterThan(0);
    }

    const { run: runDir, plan } = planRun(phrasesOf('national'), 'area');
    expect(plan.reads.every((read: PlannedRead) => !('uule' in read) && !read.urls.p1.includes('uule='))).toBe(true);
    const read = plan.reads[0]!;
    expect(savePage(runDir, read.id, 1, rawPage(links('n', 1), 'Phoenix, Arizona - From your IP address')).status).toBe(0);
    const saved = readYaml<SavedRead>(path.join(runDir, 'reads', `${read.id}.yaml`));
    expect(saved).toMatchObject({ status: 'failed', failure: 'RAW_INVALID', location_honored: false });
    expect(JSON.stringify(saved)).not.toContain('Phoenix');
    expect(cr('plan-reads.ts', ['--phrases', phrasesOf('buffalo'), '--kind', 'area', '--run', tempDir('mismatch')]).stderr).toContain('ROUTE_MISMATCH');
    expect(cr('plan-reads.ts', ['--phrases', phrasesOf('national'), '--kind', 'city', '--run', tempDir('mismatch')]).stderr).toContain('ROUTE_MISMATCH');
  });

  test('the competition-research phase sits after keyword-research and before information-architecture in all three website blueprints and validates (criterion 6)', () => {
    const skill = extractFrontmatter(fs.readFileSync(path.join(CR_SKILL, 'SKILL.md'), 'utf8')) as {
      model: string;
      agent: string;
      context: string;
      routes: Record<string, string[]>;
    };
    expect(skill).toMatchObject({ model: 'claude-haiku-5-5', agent: READER_AGENT, context: 'fork' });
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
      expect(at('competition-research'), name).toBe(at('keyword-research') + 1);
      expect(at('competition-research'), name).toBeLessThan(at('information-architecture'));
      expect(phases[at('competition-research')]).toMatchObject({ skill: 'arch-extract-competition-data', route, checkpoint: false });
      expect(skill.routes[route], `${name} route ${route} declared`).toBeDefined();
      const validated = validateYamlFrontmatter(file, content);
      expect(validated.allowed, `${name}: ${validated.message}`).toBe(true);
    }
  });
});
