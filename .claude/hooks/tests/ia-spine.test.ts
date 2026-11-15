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
import locations from '../../../integrations/dataforseo/commands/locations';
import { setDataforseoRuntimeForTests } from '../../../integrations/dataforseo/shared';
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

// ---------- Stage 2: phrases (keyword-research-skill) ----------

const KW_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-research-keywords');
const KW_SCRIPTS = path.join(KW_SKILL, 'scripts');
const PHRASES = path.join(FIXTURES, 'phrases');
const COMMITTED_REGION_VOLUME = path.join(DFS_FIXTURES, 'search-volume-live.json');
const UULE_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

type Route = 'local' | 'national' | 'ecommerce';
type CaseName = 'buffalo' | 'national' | 'ecommerce';
type Area = { name: string; ads_location_code: number; location_honored: boolean };
type Offering = { slug: string; name: string; record_phrase: string; seeds: string[] };
type PlanOffice = { office: string; read_place: string; ads_location_code: number; uule?: string };
type PlanTown = { office: string; town: string; read_place: string; uule: string };
type Plan = {
  route: Route;
  area: Area;
  main_term: string;
  offerings: Offering[];
  offices: PlanOffice[];
  regions: { region: string; phrase: string }[];
  refused_regions: { region: string; office_city: string }[];
  towns: PlanTown[];
  unresolved_towns: { office: string; town: string }[];
};
type IdeasTask = { keywords: string[]; location_code: number; language_code: string };
type Candidates = { terms: string[] };
type Groups = { assignments: Record<string, string[]>; unfit: { term: string; reason: string }[] };
type ServicePhrase = { service: string; head_term: string; volume: number | null; unknown_volume: boolean; terms: string[] };
type OfficePhrases = { office: string; read_place: string; uule?: string; services: ServicePhrase[] };
type TownPhrase = { office: string; town: string; read_place: string; uule: string; term: string };
type Phrases = {
  area: Area;
  offices: OfficePhrases[];
  homepage: { term: string; region: string | null };
  towns: TownPhrase[];
  pages: { page: string; queries: string[] }[];
};
type VolumeRow = { keyword: string; location_code: number; search_volume: number | null };
type AnswerBody = { tasks: { data: { location_code: number }; result: VolumeRow[] | null }[] };
type Built = { out: string; plan: Plan; phrases: Phrases; stdout: string };

const CASES: Record<CaseName, { business: string; route: Route }> = {
  buffalo: { business: path.join(BUFFALO, 'business'), route: 'local' },
  national: { business: path.join(FIXTURES, 'national', 'business'), route: 'national' },
  ecommerce: { business: path.join(FIXTURES, 'ecommerce', 'business'), route: 'ecommerce' }
};

const caseDir = (name: CaseName): string => path.join(PHRASES, name);
const recorded = (name: CaseName, file: string): string => path.join(caseDir(name), 'run', file);
const answersOf = (name: CaseName): string => path.join(caseDir(name), 'answers');
const readYaml = <T>(file: string): T => load(fs.readFileSync(file, 'utf8')) as T;
const kw = (script: string, args: string[]): Run => run(path.join(KW_SCRIPTS, script), args);
const uule = (name: string): string => `w+CAIQICI${UULE_KEYS[Buffer.byteLength(name)]}${Buffer.from(name).toString('base64')}`;
const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const answerFiles = (dir: string): string[] =>
  fs.readdirSync(dir).filter((file: string) => /^(keyword-ideas|search-volume)-.*\.json$/.test(file)).map((file: string) => path.join(dir, file));

// (location_code, keyword) -> reported volume, from every saved answer in a folder.
function volumes(dir: string): Map<string, number | null> {
  const found = new Map<string, number | null>();
  for (const file of answerFiles(dir)) {
    const body = JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody;
    for (const row of body.tasks[0]!.result ?? []) found.set(`${row.location_code}|${row.keyword}`, row.search_volume);
  }
  return found;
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

// Every phrase a service carries comes from its own group or its record phrase.
function expectPhrasesInsideGroups(built: Built, groups: Groups): void {
  const unfit = new Set(groups.unfit.map((entry) => entry.term));
  for (const office of built.phrases.offices) {
    for (const service of office.services) {
      const offering = built.plan.offerings.find((entry: Offering) => entry.slug === service.service);
      expect(offering, `${service.service} is a record offering`).toBeDefined();
      const allowed = new Set([...(groups.assignments[service.service] ?? []), offering!.record_phrase]);
      for (const term of [service.head_term, ...service.terms]) {
        expect(allowed.has(term), `${office.office}/${service.service}: ${term} inside its group`).toBe(true);
        expect(unfit.has(term), `${term} is unfit`).toBe(false);
      }
    }
  }
}

const BUFFALO_SERVICES: string[] = ['ants', 'bed-bugs', 'bees', 'cockroaches', 'fleas', 'flies', 'mice', 'mosquitoes', 'rats', 'rodents', 'ticks', 'wasps'];
const BUFFALO_TOWNS: Record<string, string[]> = {
  'buffalo-ny': ['Alden', 'Amherst', 'Cheektowaga', 'Clarence', 'Depew', 'East Aurora', 'Eden', 'Hamburg', 'Kaisertown', 'Kenmore', 'Lackawanna', 'Lancaster', 'Orchard Park', 'West Seneca', 'Williamsville'],
  'niagara-falls-ny': ['Grand Island', 'Lewiston', 'Tonawanda', 'Youngstown'],
  'sanborn-ny': ['East Amherst', 'Gasport', 'Getzville', 'Lockport', 'Wheatfield']
};

describe('stage 2: phrases', () => {
  test('stages.json lists the phrases stage as real (criterion 9)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages[1]).toMatchObject({ n: 2, name: 'phrases', mode: 'real' });
  });

  test('Buffalo: one head term per record service per office city, each with its place and uule, none outside a record service (criteria 1, 9)', async () => {
    const built = await replayCase('buffalo');
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const found = volumes(answersOf('buffalo'));
    const serpNames = listNames((await saveLists()).serp);

    expect(built.phrases.offices.map((office: OfficePhrases) => office.office)).toEqual(['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']);
    expect(built.phrases.area.location_honored).toBe(true);
    for (const office of built.phrases.offices) {
      expect(serpNames.has(office.read_place), `${office.office} place name in the SERP list`).toBe(true);
      expect(office.uule).toBe(uule(office.read_place));
      expect(office.services.map((service: ServicePhrase) => service.service).sort()).toEqual(BUFFALO_SERVICES);
      const code = built.plan.offices.find((entry: PlanOffice) => entry.office === office.office)!.ads_location_code;
      for (const service of office.services) {
        expect(service.head_term.trim(), `${office.office}/${service.service} head term`).not.toBe('');
        if (service.unknown_volume) continue;
        const reported: number[] = (groups.assignments[service.service] ?? [])
          .map((term: string) => found.get(`${code}|${term}`) ?? null)
          .filter((volume: number | null): volume is number => volume !== null);
        expect(service.volume, `${office.office}/${service.service} head volume is the highest reported`).toBe(Math.max(...reported));
        expect(found.get(`${code}|${service.head_term}`)).toBe(service.volume);
      }
    }
    expectPhrasesInsideGroups(built, groups);

    // Unfit terms never become phrases and are named in the run log.
    const log = fs.readFileSync(recorded('buffalo', 'log.md'), 'utf8');
    for (const entry of groups.unfit) expect(log.includes(entry.term), `unfit "${entry.term}" in the log`).toBe(true);

    // Every page query is a phrase the file carries.
    const phrases = new Set([
      built.phrases.homepage.term,
      ...built.phrases.towns.map((town: TownPhrase) => town.term),
      ...built.phrases.offices.flatMap((office: OfficePhrases) => office.services.flatMap((service: ServicePhrase) => [service.head_term, ...service.terms]))
    ]);
    expect(built.phrases.pages.length).toBeGreaterThan(0);
    for (const page of built.phrases.pages) {
      expect(page.queries.length, page.page).toBeGreaterThan(0);
      for (const query of page.queries) expect(phrases.has(query), `${page.page}: ${query}`).toBe(true);
    }
  });

  test('a service whose candidates all report null volume gets its record name, labelled unknown-volume (criterion 2)', async () => {
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const recordPlan = readYaml<Plan>(recorded('buffalo', 'plan.yaml'));
    const ticks = recordPlan.offerings.find((offering: Offering) => offering.slug === 'ticks')!;
    const silenced = new Set([...(groups.assignments.ticks ?? []), ticks.record_phrase]);
    const answers = copyAnswers('buffalo');
    rewriteVolumes(answers, (row: VolumeRow) => (silenced.has(row.keyword) ? null : row.search_volume));

    const built = await replayCase('buffalo', answers);
    for (const office of built.phrases.offices) {
      const service = office.services.find((entry: ServicePhrase) => entry.service === 'ticks')!;
      expect(service).toMatchObject({ head_term: ticks.record_phrase, unknown_volume: true, volume: null });
    }
  });

  test('a record name within one Ads bucket of the top term wins and is labelled unknown-volume (criterion 2 rule)', async () => {
    const groups = readYaml<Groups>(recorded('buffalo', 'groups.yaml'));
    const recordPlan = readYaml<Plan>(recorded('buffalo', 'plan.yaml'));
    const mice = recordPlan.offerings.find((offering: Offering) => offering.slug === 'mice')!;
    const rivals = new Set((groups.assignments.mice ?? []).filter((term: string) => term !== mice.record_phrase));
    expect(rivals.size, 'the mice group has a term besides the record phrase').toBeGreaterThan(0);
    const answers = copyAnswers('buffalo');
    // Top rival at 90, record phrase at 70: adjacent Ads buckets.
    rewriteVolumes(answers, (row: VolumeRow) => (row.keyword === mice.record_phrase ? 70 : rivals.has(row.keyword) ? 90 : row.search_volume));
    const recordedVolumes = volumes(answers);
    const built = await replayCase('buffalo', answers);
    for (const office of built.phrases.offices) {
      const code = built.plan.offices.find((entry: PlanOffice) => entry.office === office.office)!.ads_location_code;
      expect(recordedVolumes.has(`${code}|${mice.record_phrase}`), `${office.office}: record phrase volume saved`).toBe(true);
      const service = office.services.find((entry: ServicePhrase) => entry.service === 'mice')!;
      expect(service).toMatchObject({ head_term: mice.record_phrase, unknown_volume: true, volume: 70 });
    }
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

  test('each Buffalo office town gets the homepage head term at its place name and uule; an unresolvable town is logged (criterion 4)', async () => {
    const built = await replayCase('buffalo');
    for (const [office, towns] of Object.entries(BUFFALO_TOWNS)) {
      const entries: TownPhrase[] = built.phrases.towns.filter((town: TownPhrase) => town.office === office);
      expect(entries.map((town: TownPhrase) => town.town)).toEqual(towns);
      for (const town of entries) {
        expect(town.read_place).toBe(`${town.town},New York,United States`);
        expect(town.uule).toBe(uule(town.read_place));
        expect(town.term).toBe(built.plan.main_term);
      }
    }
    expect(built.plan.unresolved_towns).toEqual([{ office: 'buffalo-ny', town: 'North Buffalo (Buffalo)' }]);
    expect(built.stdout).toContain('North Buffalo');
  });

  test('national: the country is the one location, no uule, location not honored, seeds include solutions and industries (criterion 5)', async () => {
    const built = await replayCase('national');
    expect(built.phrases.area).toEqual({ name: 'United States', ads_location_code: 2840, location_honored: false });
    expect(built.phrases.towns).toEqual([]);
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

  test('the targeted merge replaces only the named office entries in phrases.yaml (criterion 8)', async () => {
    const built = await replayCase('buffalo');
    const base = built.phrases;
    const office = 'niagara-falls-ny';
    const city = slug(base.offices.find((entry: OfficePhrases) => entry.office === office)!.read_place.split(',')[0]!);
    const owned = (page: string): boolean => page.startsWith(`city/${city}/`) || page.startsWith(`town/${office}/`);
    const changed: OfficePhrases = {
      ...base.offices.find((entry: OfficePhrases) => entry.office === office)!,
      services: base.offices.find((entry: OfficePhrases) => entry.office === office)!.services.map((service: ServicePhrase) => ({
        ...service,
        head_term: service.terms[service.terms.length - 1] ?? service.head_term,
        unknown_volume: true,
        volume: null
      }))
    };
    const entries: Phrases = {
      ...base,
      offices: [changed],
      towns: base.towns.filter((town: TownPhrase) => town.office === office).map((town: TownPhrase) => ({ ...town, term: `${town.term} reread` })),
      pages: base.pages.filter((page) => owned(page.page)).map((page) => ({ ...page, queries: page.queries.map((query: string) => `${query} reread`) }))
    };
    const dir = tempDir('merge');
    const phrasesFile = path.join(dir, 'phrases.yaml');
    const entriesFile = path.join(dir, 'entries.yaml');
    fs.copyFileSync(path.join(built.out, 'phrases.yaml'), phrasesFile);
    fs.writeFileSync(entriesFile, JSON.stringify(entries), 'utf8');

    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]);
    expect(merged.status, merged.stderr).toBe(0);
    const after = readYaml<Phrases>(phrasesFile);
    expect(after.area).toEqual(base.area);
    expect(after.homepage).toEqual(base.homepage);
    expect(after.offices.map((entry: OfficePhrases) => entry.office)).toEqual(base.offices.map((entry: OfficePhrases) => entry.office));
    expect(after.offices.find((entry: OfficePhrases) => entry.office === office)).toEqual(changed);
    expect(after.offices.filter((entry: OfficePhrases) => entry.office !== office)).toEqual(base.offices.filter((entry: OfficePhrases) => entry.office !== office));
    expect(after.towns.filter((town: TownPhrase) => town.office !== office)).toEqual(base.towns.filter((town: TownPhrase) => town.office !== office));
    expect(after.towns.filter((town: TownPhrase) => town.office === office)).toEqual(entries.towns);
    expect(after.pages.filter((page) => !owned(page.page))).toEqual(base.pages.filter((page) => !owned(page.page)));
    expect(after.pages.filter((page) => owned(page.page))).toEqual(entries.pages);

    // Entries naming another office as well are refused and the file stays as it was.
    const before = fs.readFileSync(phrasesFile, 'utf8');
    fs.writeFileSync(entriesFile, JSON.stringify({ ...entries, offices: [changed, base.offices[0]!] }), 'utf8');
    const refused = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', entriesFile]);
    expect(refused.status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    fs.writeFileSync(entriesFile, JSON.stringify(entries), 'utf8');
    const unknown = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', 'rochester-ny', '--entries', entriesFile]);
    expect(unknown.status).toBe(1);
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
  });
});
