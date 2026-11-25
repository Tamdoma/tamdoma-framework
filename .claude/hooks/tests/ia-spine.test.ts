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
 *   rebuilds each recorded report from the current reads of one arch-extract-competition-data run per
 *   case in the operator's Chrome (reads/<case>/)
 * - the Buffalo plan holds one home read and up to the settings cap of service reads per office; the
 *   Buffalo run saves both pages and titles of every read with office pauses between offices;
 *   national and e-commerce reads carry no place and no browser location
 * - hand-written page outputs and saved times run save-page.ts and the pause rule for the footer
 *   check, the CAPTCHA stop, the targeted re-plan, superseded reads and strict keys with no model run
 *
 * Stage 4, IA tree and plan (ia-skill-revamp):
 * - plan-pages.ts and check-page-plan.ts run real on the committed phrases and reads with the competitor marks,
 *   tree and page plan of one arch-create-ia run per case (ia/<case>/), plus the title run on ia-hand/titles/
 * - hand-written inputs built in the test cover the merge bands, refusals, unread pages, geo joins, support hubs,
 *   superseded reads and strict keys with no model run
 * - the accepted-suggestion chain runs the keyword and reads scripts real on recorded inputs, and
 *   allocate-area-facts.ts runs on the Buffalo facts/local.md copy for the geo pages
 * - ia-page-detail-drop: the scope templates and the re-recorded runs hold no Page Summary, Page Details or page
 *   sections, the marks cover every saved position of every current read, Buffalo keeps its geo pages, suggestions
 *   and areas-with-no-fact list, the dropped roles are refused, and the audit ran on the current Buffalo recording
 *
 * Stage 5, evidence (wireframe-evidence):
 * - build-parse-list.ts, build-digests.ts, count-topics.ts and check-evidence.ts run real on the stage 3 reads, the
 *   stage 4 marks, the committed scopes (evidence/<case>/scope.yaml) and one recorded content-parsing batch per case
 * - hand inputs built in the test cover the punish, inconclusive and not_offered thresholds, missing and failed
 *   responses, defaults changes and strict keys with no paid call
 *
 * Stage 6, wireframes (wireframe-skill-revamp):
 * - plan-units.ts, pool-cards.ts, count-topics.ts, assemble-wireframes.ts and verify-section-traceability.ts replay
 *   the recorded cards and sidecars of one wireframing run per case (wireframes/<case>/) to the recorded briefs
 * - Buffalo's second round joins the withheld pages through batch-lane reconcile, rewrite and sync --units
 * - hand sets built in the test cover the gate faults, thin-read calls, borrowed-ban picks, disclosures, overrides,
 *   finalize reruns and strict keys with no model run
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import * as vm from 'vm';
import { afterAll, afterEach, describe, expect, test } from 'bun:test';
import { dump, load } from 'js-yaml';
import type { IntegrationConfig, IntegrationContext } from '../../../integrations/_internal/types';
import keywordIdeas from '../../../integrations/dataforseo/commands/keyword-ideas';
import locations from '../../../integrations/dataforseo/commands/locations';
import searchVolume from '../../../integrations/dataforseo/commands/search-volume';
import { fingerprintTask, setDataforseoRuntimeForTests } from '../../../integrations/dataforseo/shared';
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import { validateYamlFrontmatter } from '../validation/validate-yaml-frontmatter';
import { validateSectionContract } from '../validation/validate-section-contract';
import { readSettings } from '../../skills/arch-research-keywords/scripts/keyword-research';
import { sectionPatterns } from '../../skills/arch-create-wireframe/scripts/wireframe-scripts';
import { scopeFile, scopeOf } from './fixtures/ia-spine/scripts/cut-scope';
import { joinRoute, readWireframes, sectionBriefs, WireframeError, type RouteView, type Wireframes } from '../../skills/_shared/libraries/wireframe/wireframe';
import { evaluateAttempt, unfinishedUnits } from '../../skills/_shared/scripts/unit-outcomes';
import { expectCarriedSpec } from './harness/carried-spec';
import { createScratchRepo } from './harness/scratch-repo';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const FIXTURES = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'ia-spine');
const DFS_FIXTURES = path.join(ROOT, 'integrations', 'tests', 'fixtures', 'dataforseo');
const SCRIPTS = path.join(ROOT, '.claude', 'skills', 'admin-add-business-records', 'scripts');
const BUILD = path.join(SCRIPTS, 'build-gbp-profiles.ts');
const CHECK = path.join(SCRIPTS, 'check-business-facts.ts');
const BUILD_TRUST = path.join(SCRIPTS, 'build-trust-facts.ts');
const BUILD_COORDINATES = path.join(SCRIPTS, 'build-office-coordinates.ts');
const BUFFALO = path.join(FIXTURES, 'buffalo');
const OFFICES = path.join(BUFFALO, 'offices.yaml');
const CONFIRMATION = path.join(BUFFALO, 'confirmation.yaml');
const SAVED_RECORD = path.join(BUFFALO, 'business', 'facts', 'gbp-profiles.yaml');
const TRUST_CONFIRMATION = path.join(BUFFALO, 'trust-confirmation.yaml');
const SAVED_TRUST = path.join(BUFFALO, 'business', 'facts', 'trust.yaml');
// Outside buffalo/business so the recorded IA sessions keep their business folder byte-identical.
const SAVED_COORDINATES = path.join(BUFFALO, 'office-coordinates.yaml');

type ListRow = { location_name: string };
type ListBody = { tasks: { result: ListRow[] }[] };
type ListingItem = {
  place_id: string;
  category: string;
  additional_categories: string[] | null;
  address: string | null;
  latitude: number;
  longitude: number;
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
type OfficeCoordinates = { offices: { name: string; coordinates: { latitude: number; longitude: number } | null }[] };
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

function buildCoordinates(lists: { serp: string; ads: string }, confirmation: string | null): Run {
  return run(BUILD_COORDINATES, [
    '--offices', OFFICES,
    '--serp-list', lists.serp,
    '--ads-list', lists.ads,
    ...(confirmation === null ? [] : ['--confirm', confirmation])
  ]);
}

// A temp copy of a business folder holding the committed Buffalo office-coordinates record.
function withCoordinates(source: string): string {
  const business = path.join(tempDir('business'), 'business');
  fs.cpSync(source, business, { recursive: true });
  fs.copyFileSync(SAVED_COORDINATES, path.join(business, 'facts', 'office-coordinates.yaml'));
  return business;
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

// Tests share these folders, so they can only be removed here: about 11,600
// files, which a loaded disk does not remove within the 30 s default.
afterAll(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
}, 120_000);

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

    const business = withCoordinates(path.join(BUFFALO, 'business'));
    fs.writeFileSync(path.join(business, 'facts', 'gbp-profiles.yaml'), built.stdout, 'utf8');
    const checked = check(business, 'local', lists);
    expect(checked.status, checked.stderr).toBe(0);
  });

  test('Buffalo office coordinates: both storefronts get their listing coordinates and Sanborn null, with no operator input (office-coordinates criterion 1)', async () => {
    const lists = await saveLists();
    const built = buildCoordinates(lists, CONFIRMATION);
    expect(built.status, built.stderr).toBe(0);
    const record = load(built.stdout) as OfficeCoordinates;
    const profiles = load(fs.readFileSync(SAVED_RECORD, 'utf8')) as GbpProfiles;
    expect(record.offices.map((row) => row.name)).toEqual(profiles.offices.map((office: GbpOffice) => office.name));
    for (const office of profiles.offices) {
      const item = listing(office.name);
      // Every Buffalo listing carries coordinates, the service-area Sanborn listing included.
      expect(typeof item.latitude, `${office.name} listing latitude`).toBe('number');
      expect(typeof item.longitude, `${office.name} listing longitude`).toBe('number');
      const expected = office.office_type === 'sab' ? null : { latitude: item.latitude, longitude: item.longitude };
      expect(record.offices.find((row) => row.name === office.name), office.name).toEqual({ name: office.name, coordinates: expected });
    }
    expect(record.offices.find((row) => row.name === 'sanborn-ny')!.coordinates).toBeNull();
    // The committed record later stages read is exactly what the script prints.
    expect(record).toEqual(load(fs.readFileSync(SAVED_COORDINATES, 'utf8')) as OfficeCoordinates);
  });

  test('Buffalo: build-gbp-profiles.ts stdout stays byte-identical to the committed record (office-coordinates criterion 1)', async () => {
    const lists = await saveLists();
    const built = build(lists, CONFIRMATION);
    expect(built.status, built.stderr).toBe(0);
    expect(built.stdout).toBe(dump(load(fs.readFileSync(SAVED_RECORD, 'utf8'))));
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
    const business = withCoordinates(path.join(BUFFALO, 'business'));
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
      const business = fixture === 'buffalo' ? withCoordinates(path.join(FIXTURES, fixture, 'business')) : path.join(FIXTURES, fixture, 'business');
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
  regions: { region: string; phrase: string; offices: string[] }[];
  geo_areas: PlanGeo[];
  pins: Pin[];
  main_keyword_pins?: ServiceTerm[];
  office_pages?: string[];
};
type Overrides = { pins: Record<string, Record<string, string>>; main_keyword?: Record<string, string>; office_pages?: string[] };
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
type MarketRegionPhrase = { name: string; phrase: string; volume: number | null; covers_all: boolean };
type Phrases = { area: Area; offices: OfficePhrases[]; homepage: { term: string; region?: string | null }; market_regions?: MarketRegionPhrase[]; main_keywords?: ServiceTerm[]; geo_areas: PlanGeo[]; pages: Page[] };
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
// Every pages[].queries of phrases/buffalo/run/phrases.yaml committed before market-region-pick.
const BUFFALO_PAGE_QUERIES: string[][] = [
  ["pest control"],
  ["pest control"],
  ["bed bug exterminator"],
  ["rodent exterminator"],
  ["ant exterminator"],
  ["bee removal near me"],
  ["cockroach exterminator"],
  ["wasp exterminator"],
  ["mouse exterminator near me"],
  ["mosquito control near me"],
  ["rat exterminator"],
  ["flea exterminator"],
  ["fly exterminator"],
  ["tick exterminator"],
  ["pest control"],
  ["bed bug exterminator"],
  ["bee removal near me"],
  ["rodent control near me"],
  ["ant exterminator near me"],
  ["wasp exterminator"],
  ["mouse exterminator near me"],
  ["cockroach exterminator"],
  ["mosquito control near me"],
  ["rat exterminator"],
  ["flea exterminator"],
  ["fly exterminator"],
  ["tick exterminator"],
  ["pest control"],
  ["bed bug exterminator"],
  ["bee removal near me"],
  ["ant exterminator near me"],
  ["mouse exterminator near me"],
  ["rodent control near me"],
  ["wasp exterminator near me"],
  ["mosquito control near me"],
  ["rat exterminator"],
  ["cockroach exterminator"],
  ["flea exterminator"],
  ["fly exterminator"],
  ["tick exterminator"],
  ["ant exterminator"],
  ["bed bug exterminator"],
  ["bee removal near me"],
  ["cockroach exterminator"],
  ["flea exterminator"],
  ["fly exterminator"],
  ["mouse exterminator near me"],
  ["mosquito control near me"],
  ["rat exterminator"],
  ["rodent exterminator"],
  ["tick exterminator"],
  ["wasp exterminator"]
];const cityWord = (office: string): RegExp => new RegExp(`\\b${OFFICE_CITY[office]!}\\b`, 'gi');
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
  const planFile = path.join(planned.out, 'plan.yaml');
  const builtPlan = readYaml<Plan>(planFile);
  const cities = builtPlan.offices.flatMap((office: PlanOffice) => office.city_phrases.map((entry: ServiceTerm) => entry.term));
  const answers = writeHandAnswers(spec, unique([...terms, ...cities, ...builtPlan.regions.map((region) => region.phrase), MAIN_TERM]));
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

// ---------- one main keyword (one-main-keyword) ----------

const NEAR_ME = /(?<![\p{L}\p{N}])near me(?![\p{L}\p{N}])/iu;
const namesOfficeCity = (term: string, offices: readonly string[]): boolean => offices.some((office: string) => cityWord(office).test(term));

// Worked by hand from the saved Buffalo answers summed over the three office codes: cockroaches (290/290),
// fleas (50/50) and mice (40/40) are exact ties, so the first provider term in groups.yaml order wins.
const BUFFALO_MAIN_KEYWORDS: ServiceTerm[] = [
  { service: 'ants', term: 'ant exterminator' },
  { service: 'bed-bugs', term: 'bed bug exterminator' },
  { service: 'bees', term: 'bee exterminator' },
  { service: 'cockroaches', term: 'cockroach exterminator' },
  { service: 'fleas', term: 'flea exterminator' },
  { service: 'flies', term: 'fly exterminator' },
  { service: 'mice', term: 'mouse exterminator' },
  { service: 'mosquitoes', term: 'mosquito exterminator' },
  { service: 'rats', term: 'rat exterminator' },
  { service: 'rodents', term: 'rodent exterminator' },
  { service: 'ticks', term: 'tick exterminator' },
  { service: 'wasps', term: 'wasp exterminator' }
];

// HAND_GROUPS with near-me and office-city provider terms for ants and wasps.
const MAIN_GROUPS: Groups = {
  ...HAND_GROUPS,
  assignments: {
    ...HAND_GROUPS.assignments,
    ants: ['ant control', 'ant exterminator near me', 'ant exterminator buffalo', 'ant exterminator', 'ant removal'],
    wasps: ['wasp removal', 'wasp removal niagara falls', 'wasp exterminator near me']
  },
  provider: {
    ...HAND_GROUPS.provider,
    ants: ['ant exterminator near me', 'ant exterminator buffalo', 'ant exterminator', 'ant removal'],
    wasps: ['wasp removal niagara falls', 'wasp exterminator near me']
  }
};

// The same at every office code, except "bee removal service" (100 at Buffalo only). Every other term is null.
const MAIN_VOLUMES: Record<string, number> = {
  'ant exterminator near me': 900,
  'ant exterminator buffalo': 800,
  'ant exterminator': 50,
  'ant removal': 50,
  'bee exterminator': 60,
  'wasp exterminator near me': 500,
  'wasp removal niagara falls': 400
};
const mainVolume: HandVolumes = (code: number, term: string): HandSpec => {
  if (officeAt(code) === undefined) return { volume: null };
  if (term === 'bee removal service') return { volume: code === OFFICE_CODE['buffalo-ny'] ? 100 : null };
  return { volume: MAIN_VOLUMES[term] ?? null };
};

// Expected main keywords on MAIN_GROUPS at the three Buffalo offices; `changed` holds the services that differ.
// ants: near me (900) and the Buffalo term (800) are banned, then a 50/50 tie keeps group order. bees: 60 x 3 beats 100 at one office.
// mice, cockroaches and the rest: every volume null, so the first provider term. ticks: no provider term, so the record phrase.
// wasps: both provider terms banned, so the record phrase.
const mainKeywords = (changed: Record<string, string>): ServiceTerm[] =>
  Object.entries({
    ants: 'ant exterminator',
    'bed-bugs': 'bed bug exterminator',
    bees: 'bee exterminator',
    cockroaches: 'cockroach exterminator',
    fleas: 'flea exterminator',
    flies: 'fly exterminator',
    mice: 'mouse control',
    mosquitoes: 'mosquito exterminator',
    rats: 'rat exterminator',
    rodents: 'rodent control',
    ticks: 'tick exterminator',
    wasps: 'wasp removal',
    ...changed
  }).map(([service, term]: [string, string]): ServiceTerm => ({ service, term }));

// A copy of the Buffalo business whose GBP record holds only the named office.
function oneOfficeBusiness(office: string): string {
  const business = path.join(tempDir('one-office'), 'business');
  fs.cpSync(CASES.buffalo.business, business, { recursive: true });
  const file = path.join(business, 'facts', 'gbp-profiles.yaml');
  const profiles = readYaml<GbpProfiles>(file);
  fs.writeFileSync(file, dump({ ...profiles, offices: profiles.offices.filter((entry: GbpOffice) => entry.name === office) }), 'utf8');
  return business;
}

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

// ---------- office-pages-list: Buffalo replays whose overrides.yaml lists the services that get office pages ----------

// Two replays over one deliverable folder: no-key ({pins: {}}) then listed ({pins: {}, office_pages: picks}).
// picks is [pastCap, withinCap]: the first service ranked past read_services_per_office at the first office that has one,
// then the first-ranked service of that office. Offices drop no service (office_pages filters pages only), so the
// cap slice is always full: exactly one pair of ranks works, but the picks stay derived so a fixture change fails the
// guards instead of hard-coding slugs.
type OfficePagesCase = { deliverable: string; noKey: Built; listed: Built; picks: string[]; pastCap: string; withinCap: string; cities: string[] };
const officePagesCase: { run: Promise<OfficePagesCase> | null } = { run: null };

function officePagesDeliverable(): Promise<OfficePagesCase> {
  officePagesCase.run = officePagesCase.run ?? officePagesCaseOnce();
  return officePagesCase.run;
}

async function officePagesCaseOnce(): Promise<OfficePagesCase> {
  const deliverable = tempDir('office-pages');
  writeJson(overridesOf(deliverable), { pins: {} });
  const noKey = await fullRun(deliverable);
  const cap = kwSettings().read_services_per_office.value;
  const office = noKey.phrases.offices.find((entry: OfficePhrases) => entry.services.length > cap)!;
  expect(office, 'some office ranks a service past the read cap').toBeDefined();
  const pastCap = office.services[cap]!.service;
  const withinCap = office.services[0]!.service;
  const picks = [pastCap, withinCap];
  expect(office.services.slice(0, cap).map((service: ServicePhrase) => service.service), `${pastCap} ranked past the cap`).not.toContain(pastCap);
  writeJson(overridesOf(deliverable), { pins: {}, office_pages: picks });
  const listed = await fullRun(deliverable);
  const cities = unique(noKey.phrases.offices.map((entry: OfficePhrases) => slug(entry.read_place.split(',')[0]!)));
  return { deliverable, noKey, listed, picks, pastCap, withinCap, cities };
}

// `plan.yaml` or `phrases.yaml` minus the key under comparison.
function stripPlanKey(plan: Plan): Omit<Plan, 'office_pages'> {
  const { office_pages, ...rest } = plan;
  void office_pages;
  return rest;
}

function stripPhrasesPages(phrases: Phrases): Omit<Phrases, 'pages'> {
  const { pages, ...rest } = phrases;
  void pages;
  return rest;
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
    const records: Record<string, string> = { ...BUFFALO_RECORDS, 'bed-bugs': 'bed bug exterminator buffalo' };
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

  test('Buffalo market regions: the office-city region is no longer refused, a null-volume tie picks the first covering region in record order [mr-c1][mr-c3][mr-c5]', async () => {
    const built = await replayCase('buffalo');
    expect(built.plan.main_term).toBe('pest control');
    expect(built.plan.regions).toEqual([
      { region: 'Western New York', phrase: 'pest control western new york', offices: ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny'] },
      { region: 'Buffalo Niagara', phrase: 'pest control buffalo niagara', offices: ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny'] }
    ]);
    expect('refused_regions' in built.plan).toBe(false);
    expect(built.stdout).toContain('Buffalo Niagara');
    expect(built.phrases.homepage).toEqual({ term: 'pest control' });
    expect(built.phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true }
    ]);
    expect(built.stdout.split('\n').filter((line: string) => line.startsWith('region pick:'))).toHaveLength(1);
    // homepage.term and every pages[].queries keep the values committed before this leaf.
    expect(built.phrases.pages.map((page: Page) => page.queries)).toEqual(BUFFALO_PAGE_QUERIES);

    // The same answers with the region volumes taken from the dataforseo-keyword-commands recording: both null, same pick.
    const answers = copyAnswers('buffalo');
    const areaCode = built.plan.area.ads_location_code;
    expect(areaCode).toBe(21167);
    for (const file of answerFiles(answers)) {
      const body = JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody;
      if (path.basename(file).startsWith('search-volume-') && body.tasks[0]!.data.location_code === areaCode) fs.rmSync(file);
    }
    fs.copyFileSync(COMMITTED_REGION_VOLUME, path.join(answers, 'search-volume-committed.json'));
    const swapped = await replayCase('buffalo', answers);
    expect(swapped.phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true }
    ]);

    // A reported region volume wins the record-order tie; the homepage term stays the bare main term.
    rewriteVolumes(answers, (row: VolumeRow) => (row.keyword === 'pest control buffalo niagara' && row.location_code === areaCode ? 50 : row.search_volume));
    const reported = await replayCase('buffalo', answers);
    expect(reported.phrases.homepage).toEqual({ term: 'pest control' });
    expect(reported.phrases.market_regions).toEqual([
      { name: 'Buffalo Niagara', phrase: 'pest control buffalo niagara', volume: 50, covers_all: true }
    ]);

    // The area volume task cut-ideas emits is the recorded N9 task fingerprint; its saved answer is committed.
    const cut = kw('cut-ideas.ts', ['--plan', path.join(built.out, 'plan.yaml'), '--answers', answersOf('buffalo'), '--out', built.out]);
    expect(cut.status, cut.stderr).toBe(0);
    const tasks = JSON.parse(fs.readFileSync(path.join(built.out, 'volume-tasks.json'), 'utf8')) as IdeasTask[];
    const regionTask = tasks.find((task: IdeasTask) => task.location_code === 21167);
    expect(regionTask?.keywords).toEqual(['pest control western new york', 'pest control buffalo niagara']);
    expect(fingerprintTask(regionTask!, SEARCH_VOLUME_ENDPOINT)).toBe('7c3e1b1b3f188988');
    expect(fs.existsSync(path.join(answersOf('buffalo'), 'search-volume-7c3e1b1b3f188988.json'))).toBe(true);
  });

  test('market region pick on hand fixtures [mr-c1][mr-c4]', async () => {
    const lists = await saveLists();
    const bizWith = (regions: (string | object)[]): string => {
      const business = path.join(tempDir('mr-biz'), 'business');
      fs.cpSync(CASES.buffalo.business, business, { recursive: true });
      fs.writeFileSync(path.join(business, 'facts', 'market.yaml'), dump({ regions }), 'utf8');
      return business;
    };
    const pickOf = async (business: string, spec: HandVolumes): Promise<{ phrases: Phrases; plan: Plan; stdout: string }> => {
      const result = await handRun(HAND_GROUPS, spec, business);
      return { phrases: handPhrases(result), plan: readYaml<Plan>(path.join(result.out, 'plan.yaml')), stdout: result.built.stdout };
    };
    const nullSpec: HandVolumes = () => ({ volume: null });
    const ONE = { volume: 50 };
    const pickLine = (stdout: string): string[] => stdout.split('\n').filter((line: string) => line.startsWith('region pick:'));

    // Two covering regions with null volumes: the first in record order wins (alphabetical would pick Buffalo Niagara).
    const tie = await pickOf(bizWith(['Western New York', 'Buffalo Niagara']), nullSpec);
    expect(tie.phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true }
    ]);
    expect(tie.phrases.homepage).toEqual({ term: 'pest control' });
    // One pick line names each region's coverage and volume and the reason the winner won.
    const tiePick = pickLine(tie.stdout);
    expect(tiePick).toHaveLength(1);
    const [tieWinner, tieCandidates, tieReason] = tiePick[0]!.split(' — ');
    expect(tieWinner).toBe('region pick: Western New York');
    expect(tieCandidates).toBe('Western New York: every office, volume null; Buffalo Niagara: every office, volume null');
    expect(tieReason).toContain('record order');

    // A covering region naming office cities is picked, not refused.
    const cities = await pickOf(
      bizWith([{ name: 'Buffalo Niagara', offices: ['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny'] }]),
      nullSpec
    );
    expect(cities.phrases.market_regions).toEqual([
      { name: 'Buffalo Niagara', phrase: 'pest control buffalo niagara', volume: null, covers_all: true }
    ]);

    // With volumes, the higher one wins over record order and alphabet (Buffalo Niagara sorts first).
    const louder = await pickOf(bizWith(['Buffalo Niagara', 'Western New York']), (code: number, term: string): HandSpec => (code === 21167 && term === 'pest control western new york' ? ONE : { volume: null }));
    expect(louder.phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: 50, covers_all: true }
    ]);
    const louderPick = pickLine(louder.stdout);
    expect(louderPick).toHaveLength(1);
    const [louderWinner, louderCandidates, louderReason] = louderPick[0]!.split(' — ');
    expect(louderWinner).toBe('region pick: Western New York');
    expect(louderCandidates).toBe('Western New York: every office, volume 50; Buffalo Niagara: every office, volume null');
    expect(louderReason).toContain('volume');

    // A covering region wins even when a partial-coverage candidate outranks it by volume: coverage gates the pick (review F1).
    const mixed = await pickOf(
      bizWith([
        { name: 'North Towns', offices: ['buffalo-ny'] },
        'Western New York'
      ]),
      (code: number, term: string): HandSpec => (code === 21167 && term === 'pest control north towns' ? { volume: 40 } : { volume: null })
    );
    expect(mixed.phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true }
    ]);
    const mixedPick = pickLine(mixed.stdout);
    expect(mixedPick).toHaveLength(1);
    const [mixedWinner, mixedCandidates] = mixedPick[0]!.split(' — ');
    expect(mixedWinner).toBe('region pick: Western New York');
    expect(mixedCandidates).toBe('North Towns: offices buffalo-ny, volume 40; Western New York: every office, volume null');

    // No region covers every office: every candidate is kept, in rank order (volume desc, ties in record order).
    const partial = await pickOf(
      bizWith([
        { name: 'North Towns', offices: ['buffalo-ny'] },
        { name: 'South Towns', offices: ['sanborn-ny'] },
        { name: 'Mid Towns', offices: ['niagara-falls-ny'] }
      ]),
      (code: number, term: string): HandSpec =>
        code === 21167 && term === 'pest control south towns' ? { volume: 40 } : code === 21167 && term === 'pest control north towns' ? { volume: 10 } : { volume: null }
    );
    expect(partial.phrases.market_regions).toEqual([
      { name: 'South Towns', phrase: 'pest control south towns', volume: 40, covers_all: false },
      { name: 'North Towns', phrase: 'pest control north towns', volume: 10, covers_all: false },
      { name: 'Mid Towns', phrase: 'pest control mid towns', volume: null, covers_all: false }
    ]);
    const partialPick = pickLine(partial.stdout);
    expect(partialPick).toHaveLength(1);
    const [partialWinner, partialCandidates, partialReason] = partialPick[0]!.split(' — ');
    expect(partialWinner).toBe('region pick: none covers every office');
    expect(partialCandidates).toBe([
      'South Towns: offices sanborn-ny, volume 40',
      'North Towns: offices buffalo-ny, volume 10',
      'Mid Towns: offices niagara-falls-ny, volume null'
    ].join('; '));
    expect(partialReason).toContain('all kept in rank order');

    // A targeted office run drops regions naming other offices only (coverage filter before region_limit).
    const targeted = plan(
      bizWith([{ name: 'South Towns', offices: ['sanborn-ny'] }, { name: 'Only Buffalo', offices: ['buffalo-ny'] }]),
      'local',
      lists,
      ['--office', 'sanborn-ny']
    );
    expect(targeted.run.status, targeted.run.stderr).toBe(0);
    expect(readYaml<Plan>(path.join(targeted.out, 'plan.yaml')).regions).toEqual([
      { region: 'South Towns', phrase: 'pest control south towns', offices: ['sanborn-ny'] }
    ]);

    // Deliberate break: the winner's saved row is missing -> ANSWER_MISSING names volume-tasks.json.
    const broken = await handRun(HAND_GROUPS, nullSpec, bizWith(['Western New York', 'Buffalo Niagara']));
    const answers = path.join(tempDir('mr-missing'), 'answers');
    fs.cpSync(broken.answers, answers, { recursive: true });
    for (const file of answerFiles(answers)) {
      const body = JSON.parse(fs.readFileSync(file, 'utf8')) as AnswerBody;
      if (body.tasks[0]!.data.location_code === 21167) fs.rmSync(file);
    }
    const missing = kw('build-phrases.ts', [
      '--plan', path.join(broken.out, 'plan.yaml'), '--candidates', path.join(broken.out, 'candidates.yaml'), '--groups', path.join(broken.out, 'groups.yaml'),
      '--answers', answers, '--out', tempDir('mr-missing-out')
    ]);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toContain('ANSWER_MISSING');
    expect(missing.stderr).toContain('volume-tasks.json');
  });

  test('market.yaml region offices name real offices or the plan halts [mr-c2]', async () => {
    const lists = await saveLists();
    const bizWith = (regions: (string | object)[]): string => {
      const business = path.join(tempDir('mr-office'), 'business');
      fs.cpSync(CASES.buffalo.business, business, { recursive: true });
      fs.writeFileSync(path.join(business, 'facts', 'market.yaml'), dump({ regions }), 'utf8');
      return business;
    };
    const unknown = plan(bizWith([{ name: 'Erie Basin', offices: ['ghost-ny'] }]), 'local', lists);
    expect(unknown.run.status).toBe(1);
    expect(unknown.run.stderr).toContain('OFFICE_UNKNOWN');
    expect(unknown.run.stderr).toContain('ghost-ny');
    const subset = plan(bizWith([{ name: 'Buffalo Niagara', offices: ['buffalo-ny', 'sanborn-ny'] }]), 'local', lists);
    expect(subset.run.status, subset.run.stderr).toBe(0);
    expect(readYaml<Plan>(path.join(subset.out, 'plan.yaml')).regions).toEqual([
      { region: 'Buffalo Niagara', phrase: 'pest control buffalo niagara', offices: ['buffalo-ny', 'sanborn-ny'] }
    ]);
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

  test('[omk-c1] Buffalo recording: one main keyword per service, never near me or an office city, the highest volume summed over office codes with ties in group order', async () => {
    const built = await replayCase('buffalo');
    expect(built.phrases.main_keywords).toEqual(BUFFALO_MAIN_KEYWORDS);
    for (const entry of built.phrases.main_keywords ?? []) {
      expect(NEAR_ME.test(entry.term), `${entry.service}: ${entry.term}`).toBe(false);
      expect(namesOfficeCity(entry.term, Object.keys(OFFICE_CITY)), `${entry.service}: ${entry.term}`).toBe(false);
    }
  });

  test('[omk-c1] hand groups: near-me and office-city terms never win, the sum over office codes decides, ties go to group order, no survivor falls back to the record phrase, at three offices and at one', async () => {
    expect(handPhrases(await handRun(MAIN_GROUPS, mainVolume)).main_keywords).toEqual(mainKeywords({}));
    const single = oneOfficeBusiness('buffalo-ny');
    expect(handPhrases(await handRun(MAIN_GROUPS, mainVolume, single)).main_keywords).toEqual(
      mainKeywords({ bees: 'bee removal service', wasps: 'wasp removal niagara falls' })
    );
  });

  test('[omk-c1] a banned record phrase with no surviving provider term fails, naming the service and the main_keyword pin, and writes no phrases.yaml', async () => {
    for (const [service, heading, record] of [
      ['ticks', 'Tick Exterminator Near Me', 'tick exterminator near me'],
      ['wasps', 'Wasp Removal Sanborn', 'wasp removal sanborn']
    ] as const) {
      const business = path.join(tempDir('records'), 'business');
      fs.cpSync(CASES.buffalo.business, business, { recursive: true });
      const file = path.join(business, 'services', `${service}.md`);
      fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^# .*$/m, `# ${heading}`), 'utf8');
      const groups: Groups = {
        ...MAIN_GROUPS,
        assignments: { ...MAIN_GROUPS.assignments, [service]: [record, ...MAIN_GROUPS.assignments[service]!.filter((term: string) => term !== BUFFALO_RECORDS[service])] }
      };
      const result = await handRun(groups, mainVolume, business);
      expect(result.checked.status, result.checked.stderr).toBe(0);
      expect(result.built.status, service).toBe(1);
      expect(result.built.stderr).toContain('MAIN_KEYWORD_MISSING');
      expect(result.built.stderr).toContain(service);
      expect(result.built.stderr).toContain(`main_keyword.${service}`);
      expect(fs.existsSync(path.join(result.out, 'phrases.yaml')), `${service}: no phrases.yaml`).toBe(false);
    }
  });

  test('[omk-targeted-legacy] a targeted head-term plan refuses pre-leaf phrases before writing overrides or plan files', async () => {
    const deliverable = tempDir('legacy-phrases');
    const { main_keywords: _mainKeywords, ...legacy } = readYaml<Phrases>(recorded('buffalo', 'phrases.yaml'));
    const phrasesFile = writeJson(path.join(deliverable, 'phrases.yaml'), legacy);
    const overrides = writeJson(overridesOf(deliverable), { pins: {} });
    const headTerms = writeJson(path.join(deliverable, 'head-terms.yaml'), { wasps: 'wasp exterminator' });
    const before = fs.readFileSync(phrasesFile, 'utf8');
    const { out, run: result } = plan(CASES.buffalo.business, 'local', await saveLists(), [
      '--office', 'sanborn-ny', '--overrides', overrides, '--head-terms', headTerms
    ]);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('FIELD_INVALID');
    expect(result.stderr).toContain('main_keywords');
    expect(fs.readFileSync(overrides, 'utf8')).toBe(JSON.stringify({ pins: {} }));
    expect(fs.readFileSync(phrasesFile, 'utf8')).toBe(before);
    expect(fs.readdirSync(out)).toEqual([]);
  });

  test('[omk-c2] a main_keyword pin in overrides.yaml sets that main keyword; near me, an office city word or an unknown service halts plan-keywords before any write; a targeted run keeps the pin and the full-run main keywords', async () => {
    const deliverable = tempDir('deliverable');
    const pinned = { pins: {}, main_keyword: { bees: 'bee removal' } };
    writeJson(overridesOf(deliverable), pinned);
    const base = await fullRun(deliverable);
    expect(base.plan.main_keyword_pins).toEqual([{ service: 'bees', term: 'bee removal' }]);
    expect(base.phrases.main_keywords).toEqual(BUFFALO_MAIN_KEYWORDS.map((entry: ServiceTerm) => (entry.service === 'bees' ? { service: 'bees', term: 'bee removal' } : entry)));

    // A targeted head-terms run writes overrides.yaml back with the main_keyword pin kept; the merge keeps the full-run main keywords.
    const office = 'sanborn-ny';
    const headTerms = writeJson(path.join(tempDir('pins'), 'head-terms.yaml'), { wasps: 'wasp sanborn pin' });
    const run = await targetedRun(deliverable, office, headTerms);
    expect(readYaml<Overrides>(overridesOf(deliverable))).toEqual({ pins: { wasps: { [office]: 'wasp sanborn pin' } }, main_keyword: { bees: 'bee removal' } });
    const phrasesFile = path.join(deliverable, 'phrases.yaml');
    const merged = kw('merge-office.ts', ['--phrases', phrasesFile, '--office', office, '--entries', path.join(run.built.out, 'phrases.yaml'), '--head-terms', headTerms]);
    expect(merged.status, merged.stderr).toBe(0);
    expect(base.phrases.main_keywords).toBeDefined();
    expect(readYaml<Phrases>(phrasesFile).main_keywords).toEqual(base.phrases.main_keywords);

    const lists = await saveLists();
    for (const [overrides, code, where] of [
      [{ pins: {}, main_keyword: { bees: 'bee removal near me' } }, 'MAIN_KEYWORD_REFUSED', 'main_keyword.bees'],
      [{ pins: {}, main_keyword: { bees: 'Sanborn bee removal' } }, 'MAIN_KEYWORD_REFUSED', 'main_keyword.bees'],
      [{ pins: {}, main_keyword: { termites: 'termite exterminator' } }, 'OVERRIDE_STALE', 'main_keyword.termites']
    ] as const) {
      const file = writeJson(path.join(tempDir('refused'), 'overrides.yaml'), overrides);
      const halted = plan(CASES.buffalo.business, 'local', lists, ['--overrides', file]);
      expect(halted.run.status, where).toBe(1);
      expect(halted.run.stderr, where).toContain(code);
      expect(halted.run.stderr, where).toContain(where);
      expect(fs.readdirSync(halted.out), where).toEqual([]);
    }
  });

  test('[opl-c1] office_pages lists the services that get office pages: plan.yaml carries the list, city/<city>/<service> pages exist for exactly the two picks in all three cities, and hubs, landings, offices[] and main_keywords equal the no-key replay (office-pages-list criterion 1)', async () => {
    const { noKey, listed, picks, pastCap, withinCap, cities } = await officePagesDeliverable();
    expect(listed.plan.office_pages, 'plan.yaml carries the list in overrides order').toEqual(picks);
    expect(picks).toEqual([pastCap, withinCap]);
    expect(stripPlanKey(listed.plan), 'plan.yaml is otherwise the no-key plan').toEqual(stripPlanKey(noKey.plan));
    expect(stripPhrasesPages(listed.phrases), 'hubs, landings, offices[].services and main_keywords equal the no-key replay').toEqual(stripPhrasesPages(noKey.phrases));
    const expected = noKey.phrases.pages.filter((page: Page) => !/^city\/[^/]+\/[^/]+$/.test(page.page) || picks.includes(page.page.split('/')[2]!));
    expect(listed.phrases.pages, 'pages are the no-key pages minus the unlisted office pages').toEqual(expected);
    expect(listed.phrases.pages.filter((page: Page) => page.page.startsWith('service/')).length, 'every service keeps its hub').toBe(12);
    expect(listed.phrases.pages.filter((page: Page) => /^city\/[^/]+$/.test(page.page)).length, 'every office city keeps its landing').toBe(cities.length);
    const mine = (service: string): string[] => cities.map((city: string) => `city/${city}/${service}`).sort();
    const officeServiceKeys = listed.phrases.pages.map((page: Page) => page.page).filter((key: string) => /^city\/[^/]+\/[^/]+$/.test(key));
    expect(officeServiceKeys.sort(), 'exactly the two picks in every city').toEqual([...mine(picks[0]!), ...mine(picks[1]!)].sort());
  });

  test('[opl-c3] office_pages: [] writes no office service page and keeps every hub and landing, and plan.yaml holds the empty list (office-pages-list criterion 3)', async () => {
    const deliverable = tempDir('office-pages-empty');
    writeJson(overridesOf(deliverable), { pins: {}, office_pages: [] });
    const built = await fullRun(deliverable);
    expect(built.plan.office_pages, 'the empty list is present in plan.yaml, never omitted').toEqual([]);
    expect(built.phrases.pages.filter((page: Page) => /^city\/[^/]+\/[^/]+$/.test(page.page)), 'no office service page').toEqual([]);
    expect(built.phrases.pages.filter((page: Page) => page.page.startsWith('service/')).length, 'every hub survives').toBe(12);
    expect(built.phrases.pages.filter((page: Page) => /^city\/[^/]+$/.test(page.page)).length, 'every landing survives').toBe(3);
  });

  test('[opl-c5] a targeted office run merged without --head-terms leaves the office pages the listed subset (office-pages-list criterion 5)', async () => {
    const { deliverable, noKey, picks } = await officePagesDeliverable();
    const base = readYaml<Phrases>(path.join(deliverable, 'phrases.yaml'));
    expect(base.pages.some((page: Page) => /^city\/[^/]+\/[^/]+$/.test(page.page)), 'the full run already filtered office pages').toBe(true);
    const office = 'niagara-falls-ny';
    const city = slug(OFFICE_CITY[office]!);
    const owned = (page: string): boolean => page === `city/${city}` || page.startsWith(`city/${city}/`);
    expect(base.pages.filter((page: Page) => owned(page.page)), 'the base subset the merge must reproduce').toEqual(
      noKey.phrases.pages.filter((page: Page) => owned(page.page) && (!/^city\/[^/]+\/[^/]+$/.test(page.page) || picks.includes(page.page.split('/')[2]!)))
    );

    const targeted = await targetedRun(deliverable, office, null);
    const merged = kw('merge-office.ts', ['--phrases', path.join(deliverable, 'phrases.yaml'), '--office', office, '--entries', path.join(targeted.built.out, 'phrases.yaml')]);
    expect(merged.status, merged.stderr).toBe(0);
    const after = readYaml<Phrases>(path.join(deliverable, 'phrases.yaml'));
    expect(after.pages.filter((page: Page) => owned(page.page)), 'the merged office pages are the listed subset, in base order').toEqual(base.pages.filter((page: Page) => owned(page.page)));
  });

  test('[opl-c7] office_pages refusals: a non-offering entry, a repeated entry, and any present list on a one-city business exit 1 naming the entry or key and write nothing (office-pages-list criterion 7)', async () => {
    const lists = await saveLists();
    const out = tempDir('opl-refusal');

    // (a) an entry that is not a plan offering, on a full run and on a targeted --head-terms run.
    const staleOverrides = writeJson(path.join(tempDir('opl-stale'), 'overrides.yaml'), { pins: {}, office_pages: ['termites'] });
    const staleBytes = fs.readFileSync(staleOverrides, 'utf8');
    const stale = plan(CASES.buffalo.business, 'local', lists, ['--overrides', staleOverrides]);
    expect(fs.existsSync(path.join(stale.out, 'plan.yaml')), 'no plan.yaml written').toBe(false);
    expect(fs.readFileSync(staleOverrides, 'utf8'), 'overrides.yaml unchanged').toBe(staleBytes);
    expect(stale.run.status, stale.run.stderr).toBe(1);
    expect(stale.run.stderr).toContain('OVERRIDE_STALE');
    expect(stale.run.stderr).toContain('termites');

    const office = 'sanborn-ny';
    const headTerms = writeJson(path.join(tempDir('opl-pins'), 'head-terms.yaml'), { wasps: 'wasp removal pin' });
    const targeted = kw('plan-keywords.ts', [
      '--business', CASES.buffalo.business, '--route', 'local', '--serp-list', lists.serp, '--ads-list', lists.ads, '--out', out, '--office', office,
      '--overrides', staleOverrides, '--head-terms', headTerms
    ]);
    expect(fs.existsSync(path.join(out, 'plan.yaml')), 'no plan.yaml written on the targeted refusal').toBe(false);
    expect(fs.readFileSync(staleOverrides, 'utf8'), 'the --head-terms merge never reaches overrides.yaml').toBe(staleBytes);
    expect(targeted.status, targeted.stderr).toBe(1);
    expect(targeted.stderr).toContain('OVERRIDE_STALE');
    expect(targeted.stderr).toContain('termites');

    // (b) a repeated entry.
    const repeated = writeJson(path.join(tempDir('opl-repeat'), 'overrides.yaml'), { pins: {}, office_pages: ['ants', 'mice', 'ants'] });
    const dup = plan(CASES.buffalo.business, 'local', lists, ['--overrides', repeated]);
    expect(fs.existsSync(path.join(dup.out, 'plan.yaml')), 'no plan.yaml written').toBe(false);
    expect(dup.run.status, dup.run.stderr).toBe(1);
    expect(dup.run.stderr).toContain('OFFICE_PAGES_REFUSED');
    expect(dup.run.stderr).toContain('ants');

    // (c) one office, one city: any present list refuses.
    const oneOverrides = writeJson(path.join(tempDir('opl-one'), 'overrides.yaml'), { pins: {}, office_pages: ['ants'] });
    const oneCity = plan(oneOfficeBusiness('buffalo-ny'), 'local', lists, ['--overrides', oneOverrides]);
    expect(fs.existsSync(path.join(oneCity.out, 'plan.yaml')), 'no plan.yaml written').toBe(false);
    expect(oneCity.run.status, oneCity.run.stderr).toBe(1);
    expect(oneCity.run.stderr).toContain('OFFICE_PAGES_REFUSED');
    expect(oneCity.run.stderr).toContain('office_pages');
    expect(oneCity.run.stderr).toContain('one office city');

    // (d) two offices in one city, empty list included.
    const sameCityBusiness = oneOfficeBusiness('buffalo-ny');
    const profilesFile = path.join(sameCityBusiness, 'facts', 'gbp-profiles.yaml');
    const profiles = readYaml<GbpProfiles>(profilesFile);
    fs.writeFileSync(profilesFile, dump({ ...profiles, offices: [...profiles.offices, { ...profiles.offices[0]!, name: 'buffalo-second' }] }), 'utf8');
    const emptyOverrides = writeJson(path.join(tempDir('opl-empty'), 'overrides.yaml'), { pins: {}, office_pages: [] });
    const twoOneCity = plan(sameCityBusiness, 'local', lists, ['--overrides', emptyOverrides]);
    expect(fs.existsSync(path.join(twoOneCity.out, 'plan.yaml')), 'no plan.yaml written').toBe(false);
    expect(twoOneCity.run.status, twoOneCity.run.stderr).toBe(1);
    expect(twoOneCity.run.stderr).toContain('OFFICE_PAGES_REFUSED');
    expect(twoOneCity.run.stderr).toContain('one office city');
  });

  test('[omk-c3] the committed Buffalo phrases.yaml is the current build of the recorded run and carries main_keywords', async () => {
    const committed = readYaml<Phrases>(recorded('buffalo', 'phrases.yaml'));
    expect(committed.main_keywords, 'regenerated with main_keywords').toBeDefined();
    expect((await replayCase('buffalo')).phrases).toEqual(committed);
  });
});

const CR_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-extract-competition-data');
const CR_SCRIPTS = path.join(CR_SKILL, 'scripts');
const READS = path.join(FIXTURES, 'reads');
const READER_AGENT = 'arch-competition-reader';
// A saved read written at fbb9743a0c, before titles existed.
const OLD_READ = path.join(READS, 'fbb9743a0c', 'united-states--payroll-tax-filing.yaml');

type ReadKind = 'city' | 'area';
type ReadCase = 'buffalo' | 'national' | 'ecommerce';
type PlannedRead = { id: string; query: string; place: string; uule?: string; office: string; pages: string[]; urls: { p1: string; p2: string } };
type UnreadRead = { id: string; query: string; place: string; pages: string[]; reason: 'service_limit' | 'hub_term' };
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
  titles?: string[];
};
type ReadsReport = {
  kind: ReadKind;
  built: string;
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
type Pauses = { load: number; office: number };
// The library's exports these tests call directly; imported at run time so a missing export fails only its own test.
type CompetitionReadsLib = {
  readReport: (run: string) => ReadsReport;
  pauseLeftMs: (run: string, pauses: Pauses, now: number) => number;
  waitStep: (run: string, pauses: Pauses, now: number) => { sleepMs: number; lines: string[] };
};
type SerpJs = { checksum: (text: string) => string };
type TranscriptBlock = { type: string; id?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; content?: unknown };
type TranscriptLine = { type?: string; timestamp?: string; message?: { role?: string; content?: TranscriptBlock[] | string } };

const READ_CASES: Record<ReadCase, { phrases: CaseName; kind: ReadKind }> = {
  buffalo: { phrases: 'buffalo', kind: 'city' },
  national: { phrases: 'national', kind: 'area' },
  ecommerce: { phrases: 'ecommerce', kind: 'area' }
};

const crLib = async (): Promise<CompetitionReadsLib> => (await import(path.join(CR_SCRIPTS, 'competition-reads.ts'))) as CompetitionReadsLib;
const phrasesOf = (name: CaseName): string => recorded(name, 'phrases.yaml');
const readRun = (name: ReadCase): string => path.join(READS, name, 'run');
const cr = (script: string, args: string[], input = ''): Run => {
  const result = spawnSync('bun', [path.join(CR_SCRIPTS, script), ...args], { cwd: ROOT, encoding: 'utf8', input });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};
// The page scripts' checksum, loaded at call time so a missing export fails only the tests that build raw pages.
const checksum = (text: string): string => (require(path.join(CR_SCRIPTS, 'serp-js.ts')) as SerpJs).checksum(text);
// One page load's raw output: the 4 page-script lines (results 1-3, 4-6, 7-9, 10), each {"r": [[host+path, title], ...], "c": checksum of the rest}; a city footer rides on line 1.
const rawPage = (results: [string, string][], footer?: string, extra: Record<string, number> = {}): string =>
  [0, 3, 6, 9]
    .map((start: number) => {
      const line = { r: results.slice(start, start === 9 ? 10 : start + 3), ...(start === 0 && footer !== undefined ? { f: footer } : {}), ...extra };
      return JSON.stringify({ ...line, c: checksum(JSON.stringify(line)) });
    })
    .join('\n');
const BLOCKED = [1, 2, 3, 4].map(() => JSON.stringify({ b: 1 })).join('\n');
const pageResults = (tag: string, page: number): [string, string][] =>
  [1, 2, 3, 4].map((n: number): [string, string] => [`www.${tag}-${page}-${n}.com/path-${n}`, `${tag} result ${page}-${n}`]);
// Runs one printed page script on a stub results page: each result is an <h3> inside an <a>, and #footcnt holds the footer lines.
const runPageScript = (js: string, results: [string, string][], footer: string): string => {
  const heading = ([link, title]: [string, string]) => ({
    innerText: title,
    closest: () => ({ hostname: link.slice(0, link.indexOf('/')), pathname: link.slice(link.indexOf('/')) })
  });
  const document = {
    querySelector: (selector: string) => (selector === '#footcnt' ? { innerText: `United States\n${footer}\nHelp` } : null),
    querySelectorAll: () => results.map(heading)
  };
  return String(vm.runInNewContext(js, { document, location: { pathname: '/search' } }));
};
const placeFooter = (place: string): string => `${place.split(',')[0]}, ${place.split(',')[1]} - Based on your past activity`;
const readPath = (runDir: string, id: string): string => path.join(runDir, 'reads', `${id}.yaml`);
const readFiles = (run: string): Map<string, string> =>
  new Map(fs.readdirSync(path.join(run, 'reads')).map((file: string) => [file, fs.readFileSync(path.join(run, 'reads', file), 'utf8')]));
const pageCounts = (entries: readonly { pages: string[] }[]): Record<string, number> =>
  entries.flatMap((entry) => entry.pages).reduce((counts: Record<string, number>, page: string) => ({ ...counts, [page]: (counts[page] ?? 0) + 1 }), {});
const transcriptLines = (name: ReadCase): TranscriptLine[] => {
  const dir = path.join(READS, name, 'session');
  return fs
    .readdirSync(dir)
    .filter((file: string) => /^transcript-child.*\.jsonl$/.test(file))
    .sort()
    .flatMap((file: string) => fs.readFileSync(path.join(dir, file), 'utf8').split('\n').filter((line: string) => line !== '').map((line: string) => JSON.parse(line) as TranscriptLine));
};
const blocksOf = (line: TranscriptLine): TranscriptBlock[] => (Array.isArray(line.message?.content) ? line.message.content : []);
const batchesOf = (line: TranscriptLine): TranscriptBlock[] =>
  blocksOf(line).filter((block: TranscriptBlock) => block.type === 'tool_use' && block.name === 'mcp__claude-in-chrome__browser_batch');
const setTime = (file: string, ms: number): void => fs.utimesSync(file, new Date(ms), new Date(ms));

async function currentReads(runDir: string): Promise<SavedRead[]> {
  const report = (await crLib()).readReport(runDir);
  return report.reads.map((entry) => readYaml<SavedRead>(path.join(runDir, entry.file)));
}

function planRun(phrases: string, kind: ReadKind, runDir = tempDir('reads')): { run: string; plan: ReadsPlan; stdout: string } {
  const planned = cr('plan-reads.ts', ['--phrases', phrases, '--kind', kind, '--run', runDir]);
  expect(planned.status, planned.stderr).toBe(0);
  return { run: runDir, plan: readYaml<ReadsPlan>(path.join(runDir, 'reads-plan.yaml')), stdout: planned.stdout };
}

function savePage(runDir: string, id: string, page: 1 | 2, raw: string): Run {
  return cr('save-page.ts', ['--run', runDir, '--read', id, '--page', String(page)], raw);
}

function saveRead(runDir: string, read: PlannedRead, footer?: string): void {
  for (const page of [1, 2] as const) {
    const saved = savePage(runDir, read.id, page, rawPage(pageResults(read.id, page), footer));
    expect(saved.status, saved.stderr).toBe(0);
  }
}

// Writes a copy of a saved read under the id of an older query at the same place, as a head-term change leaves it.
function supersede(runDir: string, read: PlannedRead, query: string): string {
  const id = `${read.id.split('--')[0]}--${slug(query)}`;
  fs.writeFileSync(readPath(runDir, id), dump({ ...readYaml<SavedRead>(readPath(runDir, read.id)), id, query }));
  return readPath(runDir, id);
}

function toRead(stdout: string): string[] {
  return stdout.split('\n').filter((line: string) => line.startsWith('to-read ')).map((line: string) => line.slice('to-read '.length).trim()).sort();
}

describe('stage 3: reads', () => {
  test('stages.json lists the reads stage as real (criterion 9)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages[2]).toMatchObject({ n: 3, name: 'reads', mode: 'real' });
  });

  test('each recorded case: plan-reads rebuilds the recorded reads plan from the committed phrases, every current read parses, and report-reads rebuilds the recorded report apart from its built date (criterion 9)', async () => {
    const { readReport } = await crLib();
    for (const [name, spec] of Object.entries(READ_CASES) as [ReadCase, { phrases: CaseName; kind: ReadKind }][]) {
      const recordedPlan = readYaml<ReadsPlan>(path.join(readRun(name), 'reads-plan.yaml'));
      const { run: runDir, plan: rebuilt } = planRun(phrasesOf(spec.phrases), spec.kind);
      expect(rebuilt, `${name}: recorded reads plan is current`).toEqual(recordedPlan);
      fs.cpSync(path.join(readRun(name), 'reads'), path.join(runDir, 'reads'), { recursive: true });
      const reported = cr('report-reads.ts', ['--run', runDir]);
      expect(reported.status, `${name}: ${reported.stderr}`).toBe(0);
      const { built: freshBuilt, ...fresh } = readReport(runDir);
      const { built: keptBuilt, ...kept } = readReport(readRun(name));
      expect([freshBuilt, keptBuilt].every((built: string) => !Number.isNaN(Date.parse(built))), `${name}: built dates`).toBe(true);
      expect(fresh, `${name}: recorded report is current`).toEqual(kept);
    }
  });

  test('Buffalo read plan: per office one home read, then up to read_services_per_office services in office order at the office city; home and city/<city> share one read; the rest are service_limit; a hub off the main office reads is hub_term; no town read; main office first (criterion 2)', () => {
    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    const cap = kwSettings().read_services_per_office.value;
    const { plan } = planRun(phrasesOf('buffalo'), 'city');
    const cityOf = (office: OfficePhrases): string => slug(office.read_place.split(',')[0]!);
    const expected = phrases.offices.flatMap((office: OfficePhrases) => [
      { office: office.office, place: office.read_place, query: phrases.homepage.term, page: `city/${cityOf(office)}` },
      ...office.services
        .slice(0, cap)
        .map((service: ServicePhrase) => ({ office: office.office, place: office.read_place, query: service.head_term, page: `city/${cityOf(office)}/${service.service}` }))
    ]);
    expect(unique(expected.map((entry) => `${entry.place}|${entry.query}`)).length, 'the fixture shares no read inside an office').toBe(expected.length);
    expect(plan.reads.map((read: PlannedRead) => [read.office, read.place, read.query])).toEqual(expected.map((entry) => [entry.office, entry.place, entry.query]));
    for (const [index, read] of plan.reads.entries()) expect(read.pages, read.id).toContain(expected[index]!.page);
    expect(plan.reads.length, '3 offices x (1 home read + 10 service reads)').toBe(33);

    const main = phrases.offices[0]!;
    expect(plan.reads.filter((read: PlannedRead) => read.pages.includes('home')).map((read: PlannedRead) => read.id), 'home shares the main office read').toEqual([plan.reads[0]!.id]);
    expect(plan.reads[0]!.pages).toEqual(expect.arrayContaining(['home', `city/${cityOf(main)}`]));
    for (const office of phrases.offices) {
      expect(plan.reads.filter((read: PlannedRead) => read.pages.includes(`city/${cityOf(office)}`)).map((read: PlannedRead) => read.office)).toEqual([office.office]);
    }
    expect([...plan.reads, ...plan.unread].flatMap((entry) => entry.pages).filter((page: string) => page.startsWith('town/')), 'no town read').toEqual([]);
    for (const read of plan.reads) expect(Object.keys(read), read.id).not.toContain('bucket');

    const pagesBy = (reason: UnreadRead['reason']): string[] => plan.unread.filter((entry: UnreadRead) => entry.reason === reason).flatMap((entry: UnreadRead) => entry.pages).sort();
    expect(pagesBy('service_limit')).toEqual(phrases.offices.flatMap((office: OfficePhrases) => office.services.slice(cap).map((service: ServicePhrase) => `city/${cityOf(office)}/${service.service}`)).sort());
    const mainReads = plan.reads.filter((read: PlannedRead) => read.office === main.office);
    const hubs = phrases.pages.filter((page: Page) => page.page.startsWith('service/'));
    const shared = hubs.filter((hub: Page) => mainReads.some((read: PlannedRead) => read.query === hub.queries[0]));
    for (const hub of shared) expect(mainReads.find((read: PlannedRead) => read.query === hub.queries[0])!.pages, hub.page).toContain(hub.page);
    expect(pagesBy('hub_term')).toEqual(hubs.filter((hub: Page) => !shared.includes(hub)).map((hub: Page) => hub.page).sort());
    expect(pagesBy('hub_term'), 'service/ticks reads "tick exterminator", not the Buffalo ticks term').toContain('service/ticks');
    expect(plan.unread.length, 'every unread entry has a reason').toBe(plan.unread.filter((entry: UnreadRead) => ['service_limit', 'hub_term'].includes(entry.reason)).length);
  });

  test('[opl-c4] plan-reads plans a read for each listed office page, the past-cap pick included, and nothing for an unlisted office page in reads, unread or report unread_pages (office-pages-list criterion 4)', async () => {
    const { listed, picks, cities } = await officePagesDeliverable();
    const phrasesFile = writeJson(path.join(tempDir('opl-phrases'), 'phrases.yaml'), listed.phrases);
    const { run: runDir, plan } = planRun(phrasesFile, 'city');
    const officeService = (key: string): boolean => /^city\/[^/]+\/[^/]+$/.test(key);
    const readPages = unique(plan.reads.flatMap((read: PlannedRead) => read.pages).filter(officeService));
    const expected = picks.flatMap((service: string) => cities.map((city: string) => `city/${city}/${service}`));
    for (const page of expected) expect(readPages, `${page} is read`).toContain(page);
    expect(plan.unread.flatMap((entry: UnreadRead) => entry.pages).filter(officeService), 'no listed office page is unread; unlisted services plan no unread entry at all').toEqual([]);
    expect(unique([...readPages, ...plan.unread.flatMap((entry: UnreadRead) => entry.pages).filter(officeService)]).sort(), 'the only office service keys anywhere are the listed subset').toEqual(expected.sort());

    const reported = cr('report-reads.ts', ['--run', runDir]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readYaml<ReadsReport>(path.join(runDir, 'report.yaml'));
    expect(Object.keys(report.unread_pages).filter(officeService), 'report unread_pages holds no office service key').toEqual([]);
  });

  test('Buffalo recorded run: every planned read saved ok with pages 1 and 2, one title per result and paths under the 200-character cut with one over 80; office boundary gaps 240-300 s inside a sitting; one search per batch (criterion 3)', async () => {
    const runDir = readRun('buffalo');
    const plan = readYaml<ReadsPlan>(path.join(runDir, 'reads-plan.yaml'));
    const report = (await crLib()).readReport(runDir);
    expect(report).toMatchObject({ kind: 'city', planned: plan.reads.length, ok: plan.reads.length, failed: 0, skipped: 0, stop: null });
    const reads = await currentReads(runDir);
    expect(reads.map((read: SavedRead) => read.id).sort()).toEqual(plan.reads.map((read: PlannedRead) => read.id).sort());
    const lengths: number[] = [];
    for (const read of reads) {
      expect(read.results.some((result: SavedResult) => result.page === 1) && read.results.some((result: SavedResult) => result.page === 2), `${read.id}: pages 1 and 2`).toBe(true);
      for (const page of [1, 2] as const) {
        const onPage = read.results.filter((result: SavedResult) => result.page === page);
        expect(onPage.map((result: SavedResult) => result.position), `${read.id}: page ${page} positions`).toEqual(onPage.map((_: SavedResult, index: number) => (page - 1) * 10 + index + 1));
      }
      expect(read.titles?.length, `${read.id}: one title per result`).toBe(read.results.length);
      for (const title of read.titles ?? []) expect(title.trim(), read.id).not.toBe('');
      lengths.push(...read.results.map((result: SavedResult) => result.path.length));
    }
    expect(Math.max(...lengths), 'no saved path reaches the 200-character cut').toBeLessThan(200);
    expect(Math.max(...lengths), 'a path over 80 characters is saved whole').toBeGreaterThan(80);

    const lines = transcriptLines('buffalo');
    for (const line of lines) {
      const batches = batchesOf(line);
      expect(batches.length, 'one browser batch per message').toBeLessThanOrEqual(1);
      for (const batch of batches) expect((JSON.stringify(batch.input).match(/"navigate"/g) ?? []).length, 'one search per batch').toBeLessThanOrEqual(1);
    }
    const loads = lines.filter((line: TranscriptLine) => line.type === 'assistant').flatMap((line: TranscriptLine) => batchesOf(line).map((batch: TranscriptBlock) => ({ at: Date.parse(line.timestamp!), input: JSON.stringify(batch.input) })));
    const stopsDir = path.join(runDir, 'stops');
    const stops = fs.existsSync(stopsDir) ? fs.readdirSync(stopsDir).map((file: string) => Date.parse(readYaml<{ at: string }>(path.join(stopsDir, file)).at)) : [];
    const savedAt = new Map(reads.map((read: SavedRead) => [read.id, Date.parse(read.read_at)]));
    const offices = unique(plan.reads.map((read: PlannedRead) => read.office));
    const gaps = offices.slice(1).flatMap((office: string, index: number) => {
      const lastSaved = Math.max(...plan.reads.filter((read: PlannedRead) => read.office === offices[index]).map((read: PlannedRead) => savedAt.get(read.id)!));
      const first = plan.reads.find((read: PlannedRead) => read.office === office)!;
      const firstLoad = Math.min(...loads.filter((load) => load.input.includes(first.urls.p1)).map((load) => load.at));
      expect(Number.isFinite(firstLoad), `${office}: first load is in the transcript`).toBe(true);
      // A CAPTCHA stop plus targeted rerun between the two offices breaks the sitting; that boundary is excluded.
      return stops.some((at: number) => at > lastSaved && at <= firstLoad) ? [] : [{ office, seconds: (firstLoad - lastSaved) / 1000 }];
    });
    expect(gaps.length, 'at least one office boundary inside a sitting').toBeGreaterThan(0);
    for (const gap of gaps) {
      expect(gap.seconds, `${gap.office}: gap after the previous office`).toBeGreaterThanOrEqual(240);
      expect(gap.seconds, `${gap.office}: gap after the previous office`).toBeLessThanOrEqual(300);
    }
  });

  test('pause before a load: google_load_pause_seconds after the newest saved page; office_pause_seconds when the load is the first of a new office or the newest saved read has no plan entry (criterion 4)', async () => {
    const { pauseLeftMs } = await crLib();
    const pauses: Pauses = { load: 30, office: 240 };
    const now = Date.parse('2026-11-16T12:00:00Z');
    const { run: empty } = planRun(phrasesOf('buffalo'), 'city');
    expect(pauseLeftMs(empty, pauses, now), 'first load').toBe(0);

    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const [first, second] = unique(plan.reads.map((read: PlannedRead) => read.office));
    const own = plan.reads.filter((read: PlannedRead) => read.office === first);
    for (const read of own.slice(0, -1)) {
      saveRead(runDir, read, placeFooter(read.place));
      setTime(readPath(runDir, read.id), now - 100_000);
    }
    setTime(readPath(runDir, own.at(-2)!.id), now - 10_000);
    expect(pauseLeftMs(runDir, pauses, now), 'next read is in the same office').toBe(20_000);

    const last = own.at(-1)!;
    saveRead(runDir, last, placeFooter(last.place));
    setTime(readPath(runDir, last.id), now - 10_000);
    const next = plan.reads.find((read: PlannedRead) => !fs.existsSync(readPath(runDir, read.id)))!;
    expect(next.office).toBe(second!);
    expect(pauseLeftMs(runDir, pauses, now), 'first load of the next office').toBe(230_000);
    expect(pauseLeftMs(runDir, pauses, now + 300_000)).toBe(0);
    expect(savePage(runDir, next.id, 1, rawPage(pageResults(next.id, 1), placeFooter(next.place))).status).toBe(0);
    setTime(path.join(runDir, 'pending', `${next.id}.json`), now - 5_000);
    expect(pauseLeftMs(runDir, pauses, now), 'page 2 of the same read').toBe(25_000);

    const { run: other, plan: otherPlan } = planRun(phrasesOf('buffalo'), 'city');
    const [a, b] = otherPlan.reads;
    saveRead(other, a!, placeFooter(a!.place));
    setTime(readPath(other, a!.id), now - 100_000);
    setTime(supersede(other, a!, 'old pest phrase'), now - 10_000);
    expect(b!.place, 'the superseded read sits at the next read place').toBe(a!.place);
    expect(pauseLeftMs(other, pauses, now), 'a saved read with no plan entry has an unknown office').toBe(230_000);
  });

  test('a CAPTCHA keeps saved reads, the report counts skipped reads per page, and the targeted route plans only the missing reads, including a read whose head term changed (criterion 5)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const [r0, r1, r2, r3, bad, blocked] = plan.reads;
    for (const read of [r0!, r1!, r2!, r3!]) saveRead(runDir, read, placeFooter(read.place));
    const failed = savePage(runDir, bad!.id, 1, rawPage(pageResults(bad!.id, 1), 'Phoenix, Arizona - From your IP address'));
    expect(failed.status, failed.stderr).toBe(0);
    expect(savePage(runDir, blocked!.id, 1, rawPage(pageResults(blocked!.id, 1), placeFooter(blocked!.place))).status).toBe(0);
    const stopped = savePage(runDir, blocked!.id, 2, BLOCKED);
    expect(stopped.status, stopped.stderr).toBe(3);
    expect(stopped.stdout).toContain('STOP');
    expect(cr('next-read.ts', ['--run', runDir]).stdout).toContain('STOP');

    const before = readFiles(runDir);
    expect(before.size).toBe(5);
    const saved = new Set([r0!.id, r1!.id, r2!.id, r3!.id, bad!.id]);
    const reported = cr('report-reads.ts', ['--run', runDir]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readYaml<ReadsReport>(path.join(runDir, 'report.yaml'));
    expect(report).toMatchObject({ planned: plan.reads.length, ok: 4, failed: 1, skipped: plan.reads.length - 5, unread: plan.unread.length });
    expect(report.stop?.read).toBe(blocked!.id);
    expect(report.skipped_pages).toEqual(pageCounts(plan.reads.filter((read: PlannedRead) => !saved.has(read.id))));
    expect(report.unread_pages, 'unread reads are counted apart from skipped ones').toEqual(pageCounts(plan.unread));

    const cleared = cr('clear-stop.ts', ['--run', runDir]);
    expect(cleared.status, cleared.stderr).toBe(0);
    expect(cleared.stdout).toContain('kind: city');
    const missing = plan.reads.filter((read: PlannedRead) => !saved.has(read.id)).map((read: PlannedRead) => read.id).sort();
    const replanned = planRun(phrasesOf('buffalo'), 'city', runDir);
    expect(toRead(replanned.stdout)).toEqual(missing);
    expect(missing).toContain(blocked!.id);
    expect(missing).not.toContain(bad!.id);
    expect(readFiles(runDir)).toEqual(before);
    expect(cr('next-read.ts', ['--run', runDir]).stdout).not.toContain('STOP');

    const changed = readYaml<Phrases>(phrasesOf('buffalo'));
    const service = changed.offices[0]!.services.find((entry: ServicePhrase) => entry.head_term === r3!.query)!;
    expect(service, 'the fourth read is a main office service read').toBeDefined();
    const oldTerm = service.head_term;
    const newTerm = `${service.service} exterminator pinned`;
    service.head_term = newTerm;
    changed.pages = changed.pages.map((page: Page) => ({ ...page, queries: page.queries.map((query: string) => (query === oldTerm ? newTerm : query)) }));
    const changedFile = path.join(tempDir('changed'), 'phrases.yaml');
    fs.writeFileSync(changedFile, dump(changed));
    const repinned = planRun(changedFile, 'city', runDir);
    const pinned = repinned.plan.reads.find((read: PlannedRead) => read.query === newTerm)!;
    expect(pinned, 'the changed head term is planned').toBeDefined();
    expect(toRead(repinned.stdout)).toEqual([...missing, pinned.id].sort());
    expect(readFiles(runDir), 'the superseded read file stays as history').toEqual(before);
    expect(cr('report-reads.ts', ['--run', runDir]).status).toBe(0);
    const rereported = readYaml<ReadsReport>(path.join(runDir, 'report.yaml'));
    expect(rereported.reads.map((entry) => entry.id)).not.toContain(r3!.id);
    expect(rereported.skipped).toBe(missing.length + 1);
    for (const page of pinned.pages) expect(rereported.skipped_pages[page], page).toBeGreaterThan(0);
  });

  test('a city read whose footer names another place is saved failed with no footer text; the read place\'s footer saves ok (criterion 6)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const term = serviceAt(readYaml<Phrases>(phrasesOf('buffalo')), 'buffalo-ny', 'bed-bugs').head_term;
    const read = plan.reads.find((entry: PlannedRead) => entry.place === 'Buffalo,New York,United States' && entry.query === term)!;
    expect(read, 'Buffalo office read of the bed bugs head term is planned').toBeDefined();
    const attempt = (p1: string, p2: string | null): SavedRead => {
      fs.rmSync(path.join(runDir, 'reads'), { recursive: true, force: true });
      fs.rmSync(path.join(runDir, 'pending'), { recursive: true, force: true });
      expect(savePage(runDir, read.id, 1, rawPage(pageResults('a', 1), p1)).status).toBe(0);
      if (p2 !== null) expect(savePage(runDir, read.id, 2, rawPage(pageResults('a', 2), p2)).status).toBe(0);
      return readYaml<SavedRead>(readPath(runDir, read.id));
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

  test('national and e-commerce reads carry no uule, location_honored false, no browser location and page-1 titles (criterion 7)', async () => {
    for (const name of ['national', 'ecommerce'] as const) {
      const area = readYaml<Phrases>(phrasesOf(name)).area.name;
      const reads = await currentReads(readRun(name));
      expect(reads.length, name).toBeGreaterThan(0);
      for (const read of reads) {
        expect('uule' in read || 'footer' in read, `${name} ${read.id}`).toBe(false);
        expect(read).toMatchObject({ kind: 'area', location_honored: false, place: area });
        expect(read.titles?.length, `${name} ${read.id}: one title per result`).toBe(read.results.length);
        const pageOne = read.results.filter((result: SavedResult) => result.page === 1).map((result: SavedResult) => read.titles![result.position - 1]!);
        expect(pageOne.length, `${name} ${read.id}: page-1 results`).toBeGreaterThan(0);
        for (const title of pageOne) expect(title.trim(), `${name} ${read.id}`).not.toBe('');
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
    expect(savePage(runDir, read.id, 1, rawPage(pageResults('n', 1), 'Phoenix, Arizona - From your IP address')).status).toBe(0);
    const saved = readYaml<SavedRead>(readPath(runDir, read.id));
    expect(saved).toMatchObject({ status: 'failed', failure: 'RAW_INVALID', location_honored: false });
    expect(JSON.stringify(saved)).not.toContain('Phoenix');
    expect(cr('plan-reads.ts', ['--phrases', phrasesOf('buffalo'), '--kind', 'area', '--run', tempDir('mismatch')]).stderr).toContain('ROUTE_MISMATCH');
    expect(cr('plan-reads.ts', ['--phrases', phrasesOf('national'), '--kind', 'city', '--run', tempDir('mismatch')]).stderr).toContain('ROUTE_MISMATCH');
  });

  test('the competition-research phase sits after keyword-research and before information-architecture in all three website blueprints and validates (criterion 8)', () => {
    const skill = extractFrontmatter(fs.readFileSync(path.join(CR_SKILL, 'SKILL.md'), 'utf8')) as {
      model: string;
      agent: string;
      context: string;
      routes: Record<string, string[]>;
    };
    expect(skill).toMatchObject({ agent: READER_AGENT, context: 'fork' });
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

  test('a page output that differs from what its page script printed (one result path changed, the footer dropped, the checksum dropped) is refused by save-page.ts with RAW_INVALID naming the read and page and nothing saved for that page; the unchanged output saves ok, with the footer non-breaking spaces typed as spaces (criterion 11)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const read = plan.reads[0]!;
    // Google's footer separates place and source with non-breaking spaces; the reader types them as spaces (Capture 16: 65 of 65 footers).
    const footer = placeFooter(read.place).replaceAll(' - ', '\u00a0-\u00a0');
    const printed = (page: 1 | 2): string[] => {
      const step = cr('next-read.ts', ['--run', runDir]);
      expect(step.stdout.startsWith(`read ${read.id} page ${page}`), step.stdout + step.stderr).toBe(true);
      const scripts = step.stdout.split('\n').filter((line: string) => /^js\d /.test(line)).map((line: string) => line.slice(4));
      expect(scripts.length).toBe(4);
      return scripts.map((js: string) => runPageScript(js, pageResults(read.id, page), footer));
    };
    const pasted = (outputs: string[]): string => outputs.join('\n').replaceAll('\u00a0', ' ');
    const edited = (outputs: string[], index: number, edit: (line: Record<string, unknown>) => Record<string, unknown>): string[] =>
      outputs.map((output: string, at: number) => (at === index ? JSON.stringify(edit(JSON.parse(output) as Record<string, unknown>)) : output));
    const without = (key: string) => (line: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(line).filter(([name]: [string, unknown]) => name !== key));
    const refused = (page: 1 | 2, raw: string, label: string): void => {
      const saved = savePage(runDir, read.id, page, raw);
      expect(saved.status, `${label}: ${saved.stdout}`).toBe(1);
      expect(saved.stderr, label).toContain('RAW_INVALID');
      expect(saved.stderr, label).toContain(`${read.id} page ${page}`);
      expect(fs.existsSync(readPath(runDir, read.id)), `${label}: no read file`).toBe(false);
      expect(fs.existsSync(path.join(runDir, 'pending', `${read.id}.json`)), `${label}: pending page 1`).toBe(page === 2);
    };

    const first = printed(1);
    refused(1, pasted(edited(first, 1, (line) => ({ ...line, r: [[`www.${read.id}-1-4.com/changed-path`, `${read.id} result 1-4`]] }))), 'page 1 path changed');
    refused(1, pasted(edited(first, 0, without('f'))), 'page 1 footer dropped');
    refused(1, pasted(edited(first, 2, without('c'))), 'page 1 checksum dropped');
    const savedFirst = savePage(runDir, read.id, 1, pasted(first));
    expect(savedFirst.status, savedFirst.stderr).toBe(0);

    const second = printed(2);
    refused(2, pasted(edited(second, 0, (line) => ({ ...line, r: [[`www.${read.id}-2-1.com/path-9`, `${read.id} result 2-1`]] }))), 'page 2 path changed');
    const savedSecond = savePage(runDir, read.id, 2, pasted(second));
    expect(savedSecond.status, savedSecond.stderr).toBe(0);
    const saved = readYaml<SavedRead>(readPath(runDir, read.id));
    expect(saved.status).toBe('ok');
    expect(saved.results.map((result) => `${result.host}${result.path}`)).toEqual([...pageResults(read.id, 1), ...pageResults(read.id, 2)].map(([link]) => link.replace(/^www\./, '')));
  });

  test('page 2 results take positions 11-20 when page 1 has fewer than 10 results (review B-F1: capture 18 bed-bug read, 7 page-1 results)', () => {
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const read = plan.reads[0]!;
    saveRead(runDir, read, placeFooter(read.place));
    expect(readYaml<SavedRead>(readPath(runDir, read.id)).results.map((result: SavedResult) => result.position)).toEqual([1, 2, 3, 4, 11, 12, 13, 14]);
  });

  test('one wait-next call sleeps at most 100 s: with 240 s of office pause left it prints the wait and the same wait-next command, and repeating that command reaches the next read step only after the pause has passed (criterion 12)', async () => {
    const { waitStep } = await crLib();
    const pauses: Pauses = { load: 30, office: 240 };
    const now = Date.parse('2026-11-16T12:00:00Z');
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const [first] = unique(plan.reads.map((read: PlannedRead) => read.office));
    const own = plan.reads.filter((read: PlannedRead) => read.office === first);
    const last = own.at(-1)!;
    for (const read of own.slice(0, -1)) saveRead(runDir, read, placeFooter(read.place));
    expect(savePage(runDir, last.id, 1, rawPage(pageResults(last.id, 1), placeFooter(last.place))).status).toBe(0);
    const saved = savePage(runDir, last.id, 2, rawPage(pageResults(last.id, 2), placeFooter(last.place)));
    expect(saved.status, saved.stderr).toBe(0);
    // The command the reader repeats is the one save-page printed.
    const repeat = saved.stdout.trim();
    for (const read of own) setTime(readPath(runDir, read.id), now - 100_000);
    setTime(readPath(runDir, last.id), now);
    const next = plan.reads.find((read: PlannedRead) => !fs.existsSync(readPath(runDir, read.id)))!;

    const calls: { at: number; sleepMs: number; lines: string[] }[] = [];
    const reachedRead = (): boolean => calls.length > 0 && calls.at(-1)!.lines[0]!.startsWith('read ');
    for (let at = now; calls.length < 5 && !reachedRead(); at += calls.at(-1)!.sleepMs) calls.push({ at, ...waitStep(runDir, pauses, at) });
    expect(calls.length, 'the 240 s pause takes more than one call').toBeGreaterThan(1);
    for (const call of calls) expect(call.sleepMs, `call at +${(call.at - now) / 1000} s returns under the 120 s Bash default`).toBeLessThan(120_000);
    for (const call of calls.slice(0, -1)) {
      expect(call.lines.length, `call at +${(call.at - now) / 1000} s`).toBe(2);
      expect(call.lines[0]!.startsWith(`wait ${Math.ceil((now + 240_000 - call.at - call.sleepMs) / 1000)} `), call.lines[0]).toBe(true);
      expect(call.lines[1], `call at +${(call.at - now) / 1000} s`).toBe(repeat);
    }
    const final = calls.at(-1)!;
    expect(final.lines[0]!.startsWith(`read ${next.id} page 1`), final.lines[0]).toBe(true);
    expect(final.at + final.sleepMs, 'the read step comes only after the office pause').toBe(now + 240_000);
  });

  test('a superseded read file is ignored by the report and the targeted plan; report.yaml lists the current reads and a built date; one unknown key in a saved read, reads plan or report is refused naming competition reads; an fbb9743a0c read without titles and raw output with an extra key parse (criterion 10)', async () => {
    const { readReport } = await crLib();
    const { run: runDir, plan } = planRun(phrasesOf('buffalo'), 'city');
    const [r0, r1] = plan.reads;
    for (const read of [r0!, r1!]) saveRead(runDir, read, placeFooter(read.place));
    // The superseded file would not even parse, so a report that read it would fail.
    const stale = supersede(runDir, r0!, 'old pest phrase');
    fs.writeFileSync(stale, dump({ ...readYaml<SavedRead>(stale), version: 2 }));
    const replanned = planRun(phrasesOf('buffalo'), 'city', runDir);
    expect(toRead(replanned.stdout)).toEqual(plan.reads.slice(2).map((read: PlannedRead) => read.id).sort());
    const started = Date.now();
    const reported = cr('report-reads.ts', ['--run', runDir]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readReport(runDir);
    expect(report.reads.map((entry) => entry.id)).toEqual([r0!.id, r1!.id]);
    expect(report).toMatchObject({ ok: 2, skipped: plan.reads.length - 2 });
    expect(Date.parse(report.built), 'built is the report time').toBeGreaterThanOrEqual(started - 1000);
    expect(Date.parse(report.built)).toBeLessThanOrEqual(Date.now());

    const refused = (result: Run, label: string): void => {
      expect(result.status, label).toBe(1);
      expect(result.stderr, label).toContain('competition reads');
    };
    fs.writeFileSync(readPath(runDir, r1!.id), dump({ ...readYaml<SavedRead>(readPath(runDir, r1!.id)), version: 2 }));
    const badRead = cr('report-reads.ts', ['--run', runDir]);
    refused(badRead, 'saved read with an unknown key');
    expect(badRead.stderr).toContain('READ_INVALID');
    fs.writeFileSync(path.join(runDir, 'reads-plan.yaml'), dump({ ...plan, version: 2 }));
    refused(cr('next-read.ts', ['--run', runDir]), 'reads plan with an unknown key');
    fs.writeFileSync(path.join(runDir, 'report.yaml'), dump({ ...report, version: 2 }));
    expect(() => readReport(runDir), 'report with an unknown key').toThrow(/competition reads/);

    const { run: area, plan: areaPlan } = planRun(phrasesOf('national'), 'area');
    const old = readYaml<SavedRead>(OLD_READ);
    expect('titles' in old, 'the old read predates titles').toBe(false);
    expect(areaPlan.reads.map((read: PlannedRead) => read.id)).toContain(old.id);
    fs.copyFileSync(OLD_READ, readPath(area, old.id));
    const oldReported = cr('report-reads.ts', ['--run', area]);
    expect(oldReported.status, oldReported.stderr).toBe(0);
    expect(readReport(area).reads.map((entry) => entry.id)).toEqual([old.id]);

    const fresh = areaPlan.reads.find((read: PlannedRead) => read.id !== old.id)!;
    for (const page of [1, 2] as const) {
      const extra = savePage(area, fresh.id, page, rawPage(pageResults(fresh.id, page), undefined, { x: 1 }));
      expect(extra.status, `raw page ${page} with an extra key: ${extra.stderr}`).toBe(0);
    }
    expect(readYaml<SavedRead>(readPath(area, fresh.id))).toMatchObject({ status: 'ok', titles: [...pageResults(fresh.id, 1), ...pageResults(fresh.id, 2)].map(([, title]) => title) });
  });

  test('[rpf-c1] report-reads writes each report read\'s pages from its planned read, never the frozen pages of the saved read file (read-pages-from-plan criterion 1)', async () => {
    const { inputs, alphaAnts, betaAnts } = driftedCompetition();
    const plan = readYaml<ReadsPlan>(path.join(inputs.competition, 'reads-plan.yaml'));
    const planPages = new Map(plan.reads.map((entry: PlannedRead) => [entry.id, entry.pages]));
    expect(readYaml<SavedRead>(readPath(inputs.competition, alphaAnts)).pages, 'the fixture\'s alpha ants saved file holds the dropped page').toEqual(['city/alpha/ants', 'city/alpha/bees']);
    expect(planPages.get(alphaAnts), 'the current plan drops city/alpha/bees').toEqual(['city/alpha/ants']);
    expect(readYaml<SavedRead>(readPath(inputs.competition, betaAnts)).pages, 'the fixture\'s beta ants saved file lacks the added page').toEqual(['city/beta/ants']);
    expect(planPages.get(betaAnts), 'the current plan adds city/beta/bees first').toEqual(['city/beta/bees', 'city/beta/ants']);

    const reported = cr('report-reads.ts', ['--run', inputs.competition]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readYaml<ReadsReport>(path.join(inputs.competition, 'report.yaml'));
    for (const entry of report.reads) {
      expect(entry.pages, `${entry.id}: report pages are the plan entry's`).toEqual(planPages.get(entry.id)!);
    }
    expect(report.reads.map((entry) => entry.id).sort()).toEqual([...planPages.keys()].sort());
  });

  test('[rpf-c1-bytes] report-reads leaves every saved read file byte-identical (read-pages-from-plan criterion 1)', () => {
    const { inputs } = driftedCompetition();
    const before = readFiles(inputs.competition);
    expect(before.size, 'the fixture saves reads').toBeGreaterThan(0);
    const reported = cr('report-reads.ts', ['--run', inputs.competition]);
    expect(reported.status, reported.stderr).toBe(0);
    expect(readFiles(inputs.competition)).toEqual(before);
  });
});

// ---------- stage 4: IA tree and plan (ia-skill-revamp) ----------

const IA_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-create-ia');
const IA_SCRIPTS = path.join(IA_SKILL, 'scripts');
const IA_REC = path.join(FIXTURES, 'ia');
const TITLES_HAND = path.join(FIXTURES, 'ia-hand', 'titles');
const AUDIT_REC = path.join(FIXTURES, 'audit');
const ALLOCATE = path.join(ROOT, '.claude', 'skills', 'write-content', 'scripts', 'allocate-area-facts.ts');
const UNIT_SPECS_DOC = path.join(ROOT, '.claude', 'skills', 'write-content', 'subroutines', 'prep', 'extract-unit-specs.md');
const BLUEPRINT_DIR = path.join(ROOT, '.claude', 'workspaces', 'website', 'blueprints');
const IA_BLUEPRINTS = ['local-business-website.md', 'national-brand-website.md', 'ecommerce-website.md'];
const REMOVED_SUBROUTINES = ['detection/business-scope', 'detection/business-type', 'mapping/plb-locations', 'mapping/sab-service-areas'];

type IaCase = 'buffalo' | 'national' | 'ecommerce';
type MarkClass = 'competitor' | 'directory' | 'marketplace' | 'article' | 'local' | 'other';
type Mark = { read: string; position: number; class: MarkClass };
type Marks = { marks: Mark[] };
type Band = 'merge' | 'keep' | 'model' | 'unread' | 'city_phrase';
type PairCity = { city: string; reads: string[]; band: Band; shared: number };
type Pair = { services: [string, string]; decision: 'merge' | 'keep' | 'model'; reason: string; cities: PairCity[] };
type UnreadPage = { page: string; reason: 'service_limit' | 'hub_term' | 'skipped' | 'failed' | 'missing' };
type GeoPage = { office: string; area: string; facts: number };
type GeoRefused = { office: string; area: string; reason: 'no_place' | 'no_facts' };
type Selection = {
  pairs: Pair[];
  unread: UnreadPage[];
  thin: string[];
  geo_pages: GeoPage[];
  geo_refused: GeoRefused[];
  suggestions_due: { office: string; service: string; read: string; why: string[] }[];
  main_keywords?: ServiceTerm[];
  cells?: { page: string; keyword: string }[];
  geo_cells?: { office: string; area: string; keyword: string }[];
};
type PlanEntry = {
  route: string;
  page_role?: string;
  pages?: string[];
  services?: string[];
  reads?: string[];
  offices?: { office: string; office_type: string }[];
  locks?: string[];
  office?: string;
  area?: string;
  parent?: { route: string; lock?: string };
};
type PagePlan = { routes: PlanEntry[] };
type Suggestion = { office: string; service: string; read: string; term: string; titles: string[]; volume: number | null };
type Suggestions = { suggestions: Suggestion[]; none: { office: string; service: string; read: string; reason: 'no_titles' | 'no_agreement' | 'business_type_only' }[] };
type IaInputs = { phrases: string; competition: string; marks: string; business: string };
type TreeRow = { route: string; type: string; keyword: string };

const IA_CASES: Record<IaCase, { phrases: CaseName; reads: ReadCase }> = {
  buffalo: { phrases: 'buffalo', reads: 'buffalo' },
  national: { phrases: 'national', reads: 'national' },
  ecommerce: { phrases: 'ecommerce', reads: 'ecommerce' }
};

const ia = (script: string, args: string[]): Run => run(path.join(IA_SCRIPTS, script), args);
const iaRun = (name: IaCase): string => path.join(IA_REC, name, 'run');
const recordedInputs = (name: IaCase): IaInputs => ({
  phrases: phrasesOf(IA_CASES[name].phrases),
  competition: readRun(IA_CASES[name].reads),
  marks: path.join(iaRun(name), 'competitors.yaml'),
  business: CASES[IA_CASES[name].phrases].business
});
const inputArgs = (inputs: IaInputs): string[] => ['--phrases', inputs.phrases, '--competition', inputs.competition, '--marks', inputs.marks, '--business', inputs.business];
const planPages = (inputs: IaInputs, extra: string[] = []): Run => ia('plan-pages.ts', [...inputArgs(inputs), ...extra]);
const selectionOf = (result: Run, label: string): Selection => {
  expect(result.status, `${label}: ${result.stderr}`).toBe(0);
  return load(result.stdout) as Selection;
};
// The stamp writes each plan entry's identity keys from the dir's ia.md tree, as the skill runs it before the check.
const stampPlanIn = (dir: string, phrases: string): void => {
  const stamped = ia('stamp-page-plan.ts', ['--ia', path.join(dir, 'ia.md'), '--plan', path.join(dir, 'page-plan.yaml'), '--phrases', phrases]);
  expect(stamped.status, `stamp ${dir}: ${stamped.stderr}`).toBe(0);
};
const checkPlan = (dir: string, inputs: IaInputs): Run =>
  ia('check-page-plan.ts', ['--ia', path.join(dir, 'ia.md'), '--plan', path.join(dir, 'page-plan.yaml'), '--nav', path.join(dir, 'navigation.md'), ...inputArgs(inputs)]);
const pairOf = (selection: Selection, a: string, b: string): Pair => {
  const pair = selection.pairs.find((entry: Pair) => [...entry.services].sort().join('|') === [a, b].sort().join('|'));
  expect(pair, `pair ${a} + ${b}`).toBeDefined();
  return pair!;
};
const treeRowsOf = (markdown: string): TreeRow[] =>
  markdown.split('\n')
    .map((line: string): string[] => line.replace(/^[\s│├└─-]*/u, '').split('|').map((cell: string): string => cell.trim()))
    .filter((cells: string[]): boolean => cells.length >= 5 && cells[1]!.startsWith('/') && cells[1] !== '/url' && cells[1] !== '/url/')
    .map((cells: string[]): TreeRow => ({ route: cells[1]!, type: cells[2]!, keyword: cells[4]!.replace(/^"|"$/g, '') }));
const routeKey = (route: string): string => (route === '/' ? '/' : route.replace(/\/+$/, ''));
const handoffSection = (dir: string, heading: string): string => {
  const text = ['ia.md', 'log.md'].map((file: string) => fs.readFileSync(path.join(dir, file), 'utf8')).join('\n');
  const start = text.search(new RegExp(`^#{2,4} .*${heading}`, 'm'));
  expect(start, `no ${heading} section in ia.md or log.md`).toBeGreaterThanOrEqual(0);
  const rest = text.slice(start);
  const body = rest.indexOf('\n') + 1;
  const next = rest.slice(body).search(/^#{2,3} /m);
  return next === -1 ? rest : rest.slice(0, body + next);
};

// Hand-written selection inputs: two offices (alpha-ny in Alpha, beta-ny in Beta), services named by the case,
// one city read per office service, page 1 of every read holding the listed competitor pages then directory filler.
type HandService = { service: string; cityPhrase?: Partial<Record<'alpha-ny' | 'beta-ny', boolean>> };
type HandReadSpec = { office: 'alpha-ny' | 'beta-ny'; service: string; competitors: string[]; state?: 'ok' | 'failed' | 'service_limit' | 'skipped' | 'missing' };
const HAND_OFFICES = { 'alpha-ny': { city: 'alpha', place: 'Alpha,New York,United States' }, 'beta-ny': { city: 'beta', place: 'Beta,New York,United States' } } as const;

function handInputs(services: HandService[], reads: HandReadSpec[], geo: PlanGeo[] = [], marketRegions: MarketRegionPhrase[] = [], homepageTerm: string = MAIN_TERM): IaInputs {
  const dir = tempDir('ia-hand');
  const competition = path.join(dir, 'competition');
  fs.mkdirSync(path.join(competition, 'reads'), { recursive: true });
  const business = path.join(dir, 'business');
  fs.mkdirSync(path.join(business, 'facts'), { recursive: true });
  const offices = Object.keys(HAND_OFFICES) as ('alpha-ny' | 'beta-ny')[];
  const term = (service: string): string => `${service} exterminator`;
  const phrases: Phrases = {
    area: { name: 'New York,United States', ads_location_code: AREA_CODE, location_honored: true },
    offices: offices.map((office) => ({
      office,
      read_place: HAND_OFFICES[office].place,
      services: services.map((entry: HandService) => ({
        service: entry.service, head_term: term(entry.service), volume: 100, grouped_volume: 100,
        city_phrase: entry.cityPhrase?.[office] ?? false, pinned: false, unsure: [], terms: [{ term: term(entry.service), volume: 100 }]
      }))
    })),
    homepage: { term: homepageTerm, region: null },
    ...(marketRegions.length === 0 ? {} : { market_regions: marketRegions }),
    main_keywords: services.map((entry: HandService): ServiceTerm => ({ service: entry.service, term: term(entry.service) })),
    geo_areas: geo,
    pages: [
      { page: 'home', queries: [MAIN_TERM] },
      ...offices.flatMap((office) => [
        { page: `city/${HAND_OFFICES[office].city}`, queries: [MAIN_TERM] },
        ...services.map((entry: HandService) => ({ page: `city/${HAND_OFFICES[office].city}/${entry.service}`, queries: [term(entry.service)] }))
      ]),
      ...services.map((entry: HandService) => ({ page: `service/${entry.service}`, queries: [term(entry.service)] }))
    ]
  };
  const phrasesFile = path.join(dir, 'phrases.yaml');
  fs.writeFileSync(phrasesFile, dump(phrases));
  const homeReads: HandReadSpec[] = offices.map((office) => ({ office, service: '', competitors: [] }));
  const planned = [...homeReads, ...reads].map((spec: HandReadSpec) => {
    const place = HAND_OFFICES[spec.office].place;
    const home = spec.service === '';
    const query = home ? MAIN_TERM : term(spec.service);
    const id = `${slug(place)}--${slug(query)}`;
    const city = `city/${HAND_OFFICES[spec.office].city}`;
    const pages = home ? [...(spec.office === offices[0] ? ['home'] : []), city] : [`${city}/${spec.service}`];
    return { spec, id, query, place, office: spec.office, pages, urls: { p1: `https://www.google.com/search?q=${id}`, p2: `https://www.google.com/search?q=${id}&start=10` } };
  });
  const state = (entry: (typeof planned)[number]): string => entry.spec.state ?? 'ok';
  const saved = planned.filter((entry) => ['ok', 'failed'].includes(state(entry)));
  const marks: Mark[] = [];
  for (const entry of saved) {
    const failed = state(entry) === 'failed';
    const links = failed ? [] : [...entry.spec.competitors, ...Array.from({ length: 10 }, (_, index: number) => `dir-${entry.id}-${index}.com/`)].slice(0, 10);
    const results = links.map((link: string, index: number) => ({ position: index + 1, page: 1 as const, host: link.slice(0, link.indexOf('/')), path: link.slice(link.indexOf('/')) }));
    fs.writeFileSync(readPath(competition, entry.id), dump({
      id: entry.id, query: entry.query, place: entry.place, kind: 'city', location_honored: !failed, status: failed ? 'failed' : 'ok',
      ...(failed ? { failure: 'FOOTER_MISMATCH' } : { footer: `${entry.place.split(',')[0]}, New York` }),
      read_at: '2026-11-17T10:00:00.000Z', pages: entry.pages, results, ...(failed ? {} : { titles: links.map((link: string) => `Title of ${link}`) })
    }));
    results.forEach((result, index: number) => {
      marks.push({ read: entry.id, position: result.position, class: index < entry.spec.competitors.length ? 'competitor' : 'directory' });
    });
  }
  const listed = planned.filter((entry) => state(entry) !== 'service_limit' && state(entry) !== 'missing');
  const skipped = planned.filter((entry) => state(entry) === 'skipped');
  const limited = planned.filter((entry) => state(entry) === 'service_limit');
  fs.writeFileSync(path.join(competition, 'reads-plan.yaml'), dump({
    kind: 'city',
    reads: listed.map(({ id, query, place, office, pages, urls }) => ({ id, query, place, office, pages, urls })),
    unread: limited.map(({ id, query, place, pages }) => ({ id, query, place, pages, reason: 'service_limit' }))
  }));
  fs.writeFileSync(path.join(competition, 'report.yaml'), dump({
    kind: 'city', built: '2026-11-17T10:05:00.000Z', planned: listed.length,
    ok: saved.filter((entry) => state(entry) === 'ok').length, failed: saved.filter((entry) => state(entry) === 'failed').length,
    skipped: skipped.length, unread: limited.length,
    stop: skipped.length === 0 ? null : { read: skipped[0]!.id, page: 1, at: '2026-11-17T10:04:00.000Z' },
    skipped_pages: pageCounts(skipped), unread_pages: pageCounts(limited),
    reads: saved.map((entry) => ({ id: entry.id, file: `reads/${entry.id}.yaml`, status: state(entry), ...(state(entry) === 'failed' ? { failure: 'FOOTER_MISMATCH' } : {}), pages: entry.pages }))
  }));
  const marksFile = path.join(dir, 'competitors.yaml');
  fs.writeFileSync(marksFile, dump({ marks }));
  return { phrases: phrasesFile, competition, marks: marksFile, business };
}

// read-pages-from-plan fixture: the alpha ants read was saved when the ants and bees service pages had their own reads, so its
// saved file still lists the dropped `city/alpha/bees`; the current reads-plan.yaml serves the merged pages — no read lists
// `city/alpha/bees`, and the beta ants read serves the added `city/beta/bees`, which its saved file lacks. The report entry
// written here holds the plan pages, as report-reads writes them; bees carries an unsure term, so a served bees read is due a
// title suggestion.
function driftedCompetition(): { inputs: IaInputs; alphaAnts: string; betaAnts: string } {
  const inputs = handInputs(
    [{ service: 'ants' }, { service: 'bees' }],
    [
      { office: 'alpha-ny', service: 'ants', competitors: SHARED3 },
      { office: 'beta-ny', service: 'ants', competitors: SHARED3 }
    ]
  );
  const idOf = (office: 'alpha-ny' | 'beta-ny', service: string): string => `${slug(HAND_OFFICES[office].place)}--${slug(`${service} exterminator`)}`;
  const alphaAnts = idOf('alpha-ny', 'ants');
  const betaAnts = idOf('beta-ny', 'ants');
  const phrases = readYaml<Phrases>(inputs.phrases);
  for (const office of phrases.offices) office.services.find((entry: ServicePhrase) => entry.service === 'bees')!.unsure = ['unknown_volume'];
  fs.writeFileSync(inputs.phrases, dump(phrases));
  const alphaSavedFile = readPath(inputs.competition, alphaAnts);
  const alphaSaved = readYaml<SavedRead>(alphaSavedFile);
  alphaSaved.pages = [...alphaSaved.pages, 'city/alpha/bees'];
  fs.writeFileSync(alphaSavedFile, dump(alphaSaved));
  // The added page sits first, so a sorted or reordered copy of the plan list fails the exact comparison.
  const planFile = path.join(inputs.competition, 'reads-plan.yaml');
  const plan = readYaml<ReadsPlan>(planFile);
  plan.reads.find((entry: PlannedRead) => entry.id === betaAnts)!.pages.unshift('city/beta/bees');
  fs.writeFileSync(planFile, dump(plan));
  const reportFile = path.join(inputs.competition, 'report.yaml');
  const report = readYaml<ReadsReport>(reportFile);
  report.reads.find((entry) => entry.id === betaAnts)!.pages.unshift('city/beta/bees');
  fs.writeFileSync(reportFile, dump(report));
  return { inputs, alphaAnts, betaAnts };
}

const phrasesOfOffice = (office: string): OfficePhrases => readYaml<Phrases>(phrasesOf('buffalo')).offices.find((entry: OfficePhrases) => entry.office === office)!;
const SHARED3 = ['rival-a.com/x', 'rival-b.com/x', 'rival-c.com/x'];
const own = (tag: string): string[] => [`${tag}-1.com/`, `${tag}-2.com/`, `${tag}-3.com/`];
const mergeAt = (office: 'alpha-ny' | 'beta-ny', a: string, b: string): HandReadSpec[] => [
  { office, service: a, competitors: SHARED3 },
  { office, service: b, competitors: SHARED3 }
];

// A hand facts/local.md: each place under its office location with the given number of fact entries.
const writeLocalFacts = (inputs: IaInputs, places: { place: string; location: string; entries: number }[]): void => {
  const text = `---\nbuilt: '2026-11-17'\nroute: local\nscope:\n  places:\n${places.map((row) => `    - place: ${row.place}\n      location: ${row.location}\n      source_path: /.spec/shared/business/locations/${row.location}/geo-areas.md\n      folder_text: ${row.place}, NY\n`).join('')}sources_tried: []\nconflicts: []\nentries:\n${places.flatMap((row) => Array.from({ length: row.entries }, (_, index: number) => `  - id: ${slug(row.place)}-${index + 1}\n    place: ${row.place}\n    type: history\n    statement: ${row.place} fact ${index + 1}.\n    excerpt: ${row.place} fact ${index + 1}\n    context: hand\n    url: https://example.org/${slug(row.place)}\n    retrieved: '2026-11-17'\n    subject: hand\n    qualifications:\n      place: ${row.place}\n      time: now\n`)).join('')}---\n`;
  fs.writeFileSync(path.join(inputs.business, 'facts', 'local.md'), text);
};

// Hand-written national tree, navigation and page plan on the recorded national phrases and reads, every saved
// result marked `other`: Home, one row per offering, the case rows, then Contact.
type HandNationalCase = { rows: string[]; routes: PlanEntry[]; footer: string[] };
function handNational(): { inputs: IaInputs; write: (label: string, extra: HandNationalCase) => string } {
  const phrases = readYaml<Phrases>(phrasesOf('national'));
  const report = readYaml<ReadsReport>(path.join(readRun('national'), 'report.yaml'));
  const readOf = (page: string): string => report.reads.find((entry) => entry.pages.includes(page))!.id;
  const root = tempDir('ia-hand-national');
  const marks = path.join(root, 'competitors.yaml');
  fs.writeFileSync(marks, dump({ marks: report.reads.flatMap((entry) => readYaml<SavedRead>(path.join(readRun('national'), entry.file)).results.map((result: SavedResult) => ({ read: entry.id, position: result.position, class: 'other' }))) }));
  const offerings = phrases.pages.filter((entry: Page) => entry.page.startsWith('offering/'));
  const write = (label: string, extra: HandNationalCase): string => {
    const dir = path.join(root, label);
    fs.mkdirSync(dir);
    const lines = [
      `🏠 Home | / | HOME | CUSTOM | "${phrases.homepage.term} company"`,
      ...offerings.map((entry: Page) => `├── 💼 ${entry.page.slice('offering/'.length)} | /${entry.page.slice('offering/'.length)} | SOLUTION | SOLUTION | "${entry.queries[0]}"`),
      ...extra.rows,
      '└── 📄 Contact | /contact | SECONDARY | SECONDARY | -'
    ];
    fs.writeFileSync(path.join(dir, 'ia.md'), `---\nskill: arch-create-ia\nbusiness-type: national\nbusiness-model: B2B\nstatus: draft\nproject: ${label}\n---\n\n# ${label}\n\n## Page Hierarchy\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
    fs.writeFileSync(path.join(dir, 'navigation.md'), `# ${label} navigation\n\n## Footer Navigation\n\n| Company |\n|---------|\n| Contact → /contact |\n${extra.footer.map((link: string) => `| ${link} |\n`).join('')}`);
    const routes: PlanEntry[] = [
      { route: '/', pages: ['home'], reads: [readOf('home')] },
      ...offerings.map((entry: Page): PlanEntry => ({ route: `/${entry.page.slice('offering/'.length)}`, page_role: 'offering', pages: [entry.page], services: [entry.page.slice('offering/'.length)], reads: [readOf(entry.page)] })),
      ...extra.routes,
      { route: '/contact', page_role: 'utility' }
    ];
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes }));
    stampPlanIn(dir, phrasesOf('national'));
    return dir;
  };
  return { inputs: { ...recordedInputs('national'), marks }, write };
}

// ia-page-detail-drop: the IA document holds no Page Summary, Page Details or per-page section list.
const DROPPED_SECTIONS: readonly { name: string; pattern: RegExp }[] = [
  { name: 'Page Summary heading', pattern: /^#{2,4}\s+Page Summary\b/im },
  { name: 'Page Details heading', pattern: /^#{2,4}\s+Page Details\b/im },
  { name: 'sections heading', pattern: /^#{2,4}\s+(?:[^\n]*\s)?Sections?\s*$/im },
  { name: 'Sections: list', pattern: /^\s*Sections:\s*$/im },
  { name: 'Sections table column', pattern: /^\|[^\n]*\|\s*Sections\s*\|/im }
];
const droppedSections = (file: string): string[] => {
  const text = fs.readFileSync(file, 'utf8');
  return DROPPED_SECTIONS.filter((entry) => entry.pattern.test(text)).map((entry) => `${path.relative(ROOT, file)}: ${entry.name}`);
};
const IA_TEMPLATES = ['physical-location-business', 'service-area-business', 'b2b', 'b2c', 'ecommerce'].map((name: string) => path.join(IA_SKILL, 'kit', `architecture-template-${name}.md`));
const IA_CASE_NAMES: readonly IaCase[] = ['buffalo', 'national', 'ecommerce'];

// segment-pages-are-services: a recorded run copied to scratch with one tree row appended to its Page Hierarchy
// block and its page-plan entry appended to the routes.
const MAP_UNIT_TYPES = path.join(ROOT, '.claude', 'skills', 'write-content', 'scripts', 'map-unit-types.ts');
type MappedRow = { route: string; unit_type: string | null };
function withRow(name: IaCase, label: string, row: string, entry: PlanEntry): string {
  const dir = tempDir(`ia-row-${label}`);
  fs.copyFileSync(path.join(iaRun(name), 'navigation.md'), path.join(dir, 'navigation.md'));
  const text = fs.readFileSync(path.join(iaRun(name), 'ia.md'), 'utf8');
  const open = text.indexOf('```', text.search(/^## Page Hierarchy\s*$/m));
  const close = text.indexOf('\n```', open + 3);
  fs.writeFileSync(path.join(dir, 'ia.md'), `${text.slice(0, close)}\n${row}${text.slice(close)}`);
  const plan = readYaml<PagePlan>(path.join(iaRun(name), 'page-plan.yaml'));
  fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: [...plan.routes, entry] }));
  stampPlanIn(dir, recordedInputs(name).phrases);
  return dir;
}
const problemLines = (result: Run): string[] => result.stderr.split('\n').filter((line: string) => line !== '');

describe('stage 4: IA tree and plan', () => {
  test('[rpf-c2] plan-pages treats a dropped page as having no read and an added page as read, the pages the report entries carry (read-pages-from-plan criterion 2)', () => {
    const { inputs, alphaAnts, betaAnts } = driftedCompetition();
    const selection = selectionOf(planPages(inputs), 'drifted reads');
    const pair = pairOf(selection, 'ants', 'bees');
    const alpha = pair.cities.find((city: PairCity) => city.city === 'alpha')!;
    const beta = pair.cities.find((city: PairCity) => city.city === 'beta')!;
    expect(alpha, 'the dropped page is in no pair band evidence').toMatchObject({ band: 'unread', reads: [alphaAnts], shared: 0 });
    expect(beta, 'the added page is read: bees joins the merge band on the beta ants read').toMatchObject({ band: 'merge', reads: [betaAnts, betaAnts], shared: 3 });
    expect(selection.suggestions_due.some((row) => row.office === 'alpha-ny' && row.service === 'bees'), 'the dropped page is in no suggestions_due entry').toBe(false);
    expect(selection.suggestions_due, 'the added page is read: beta bees is due a suggestion from the beta ants read').toContainEqual({ office: 'beta-ny', service: 'bees', read: betaAnts, why: ['unsure'] });
    expect(selection.unread).toContainEqual({ page: 'city/alpha/bees', reason: 'missing' });
    expect(selection.unread.some((row) => row.page === 'city/beta/bees'), 'the added page is not unread').toBe(false);
  });

  test('[opl-c6] check-page-plan accepts the derived IA covering exactly the filtered pages and refuses a route holding an unlisted office page key with PAGE_KEY_UNKNOWN (office-pages-list criterion 6)', async () => {
    const { listed, picks, cities } = await officePagesDeliverable();
    const phrasesFile = writeJson(path.join(tempDir('opl-ia-phrases'), 'phrases.yaml'), listed.phrases);
    const inputs: IaInputs = { phrases: phrasesFile, competition: readRun('buffalo'), marks: path.join(iaRun('buffalo'), 'competitors.yaml'), business: CASES.buffalo.business };
    const isOfficeService = (key: string): boolean => /^city\/[^/]+\/[^/]+$/.test(key);
    const unlisted = [...new Set(cities.flatMap((city: string) =>
      readYaml<Phrases>(phrasesOf('buffalo')).pages.map((page: Page) => page.page).filter((key: string) => isOfficeService(key) && key.startsWith(`city/${city}/`) && !picks.includes(key.split('/')[2]!))
    ))];
    expect(unlisted.length, 'the fixture drops office pages').toBeGreaterThan(0);

    // The derived IA: the recorded Buffalo run minus every city_service route whose page is unlisted. Every recorded
    // city_service entry is single-service (verified in the fixture census), so dropped entries own only dropped pages.
    const base = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const dropped = base.routes.filter((entry: PlanEntry) => (entry.pages ?? []).some((page: string) => unlisted.includes(page))).map((entry: PlanEntry) => entry.route);
    for (const route of dropped) {
      const entry = base.routes.find((candidate: PlanEntry) => candidate.route === route)!;
      expect(entry.page_role, `${route} drops only city_service entries`).toBe('city_service');
      expect(entry.services?.length, `${route} is single-service`).toBe(1);
    }
    const writeDerived = (label: string, keep: string[]): string => {
      const dir = tempDir(`opl-ia-${label}`);
      fs.copyFileSync(path.join(iaRun('buffalo'), 'navigation.md'), path.join(dir, 'navigation.md'));
      const dropNow = dropped.filter((route: string) => !keep.includes(route));
      fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: base.routes.filter((entry: PlanEntry) => !dropNow.includes(entry.route)) }));
      const tree = fs.readFileSync(path.join(iaRun('buffalo'), 'ia.md'), 'utf8').split('\n');
      fs.writeFileSync(path.join(dir, 'ia.md'), tree.filter((line: string) => !dropNow.some((route: string) => line.includes(`| ${route} |`))).join('\n'));
      stampPlanIn(dir, inputs.phrases);
      return dir;
    };

    const accepted = writeDerived('accept', []);
    const passing = checkPlan(accepted, inputs);
    expect(passing.status, `an IA covering exactly the filtered pages passes:\n${passing.stderr}`).toBe(0);

    const kept = dropped[0]!;
    const refusedDir = writeDerived('refuse', [kept]);
    const refused = checkPlan(refusedDir, inputs);
    expect(refused.status, refused.stderr).toBe(1);
    expect(refused.stderr).toContain('PAGE_KEY_UNKNOWN');
    expect(refused.stderr).toContain(kept);
  });

  test('[ia-c3] a refused city keeps the pair whatever the other city says; a city-phrase refusal needs both reads (criterion 3)', () => {
    const services: HandService[] = [{ service: 'ants' }, { service: 'bees' }];
    const unreadSecond = selectionOf(planPages(handInputs(services, [...mergeAt('alpha-ny', 'ants', 'bees'), { office: 'beta-ny', service: 'ants', competitors: SHARED3 }, { office: 'beta-ny', service: 'bees', competitors: [], state: 'service_limit' }])), 'unread second');
    expect(pairOf(unreadSecond, 'ants', 'bees')).toMatchObject({ decision: 'keep', reason: 'unread' });
    expect(pairOf(unreadSecond, 'ants', 'bees').cities.map((city: PairCity) => [city.city, city.band])).toEqual([['alpha', 'merge'], ['beta', 'unread']]);

    const unreadFirst = selectionOf(planPages(handInputs(services, [{ office: 'alpha-ny', service: 'ants', competitors: SHARED3 }, { office: 'alpha-ny', service: 'bees', competitors: [], state: 'missing' }, ...mergeAt('beta-ny', 'ants', 'bees')])), 'unread first');
    expect(pairOf(unreadFirst, 'ants', 'bees')).toMatchObject({ decision: 'keep', reason: 'unread' });

    const control = selectionOf(planPages(handInputs(services, [...mergeAt('alpha-ny', 'ants', 'bees'), ...mergeAt('beta-ny', 'ants', 'bees')])), 'control');
    expect(pairOf(control, 'ants', 'bees')).toMatchObject({ decision: 'merge' });
    expect(pairOf(control, 'ants', 'bees').cities.every((city: PairCity) => city.band === 'merge' && city.shared === 3)).toBe(true);

    const both = selectionOf(planPages(handInputs([{ service: 'ants', cityPhrase: { 'beta-ny': true } }, { service: 'bees', cityPhrase: { 'beta-ny': true } }], [...mergeAt('alpha-ny', 'ants', 'bees'), ...mergeAt('beta-ny', 'ants', 'bees')])), 'both city phrase');
    expect(pairOf(both, 'ants', 'bees')).toMatchObject({ decision: 'keep', reason: 'city_phrase' });
    expect(pairOf(both, 'ants', 'bees').cities.find((city: PairCity) => city.city === 'beta')!.band).toBe('city_phrase');

    const one = selectionOf(planPages(handInputs([{ service: 'ants', cityPhrase: { 'beta-ny': true } }, { service: 'bees' }], [...mergeAt('alpha-ny', 'ants', 'bees'), ...mergeAt('beta-ny', 'ants', 'bees')])), 'one city phrase');
    expect(pairOf(one, 'ants', 'bees'), 'one city-phrase read still merges').toMatchObject({ decision: 'merge' });
  });

  test('[ia-c3] bands follow the settings: 3 shared real competitors merge, 1 keeps, 2 is the model\'s, a thin pair takes the same bands on its real shared count, page 2 and non-competitors never count (criterion 3)', () => {
    expect(readYaml<{ merge_bands: Setting<Record<string, number>> }>(KW_SETTINGS).merge_bands.value).toEqual({ merge_min_shared: 3, keep_max_shared: 1, model_decides_shared: 2, thin_real_competitors_below: 3 });
    const services: HandService[] = [{ service: 'ants' }, { service: 'bees' }];
    const at = (aComp: string[], bComp: string[]): Pair => pairOf(selectionOf(planPages(handInputs(services, [
      { office: 'alpha-ny', service: 'ants', competitors: aComp }, { office: 'alpha-ny', service: 'bees', competitors: bComp },
      { office: 'beta-ny', service: 'ants', competitors: aComp }, { office: 'beta-ny', service: 'bees', competitors: bComp }
    ])), 'band'), 'ants', 'bees');
    expect(at(['rival-a.com/x', ...own('a')], ['rival-a.com/x/', ...own('b')]), 'one shared (trailing slash ignored)').toMatchObject({ decision: 'keep', reason: 'keep' });
    expect(at(['rival-a.com/x', 'rival-b.com/x', ...own('a')], ['RIVAL-A.com/x', 'rival-b.com/x', ...own('b')]).decision, 'two shared (host case ignored)').toBe('model');
    const thin = at(['rival-a.com/x', 'rival-b.com/x'], ['rival-a.com/x', 'rival-b.com/x', 'rival-c.com/x']);
    expect(thin, 'a thin pair with 2 shared goes to the model, the thin flag only marks reads for title suggestions').toMatchObject({ decision: 'model', reason: 'shared' });
    expect(thin.cities.every((city: PairCity) => city.band === 'model' && city.shared === 2)).toBe(true);
    const thinOne = at(['rival-a.com/x', 'rival-b.com/x'], ['rival-a.com/x', 'rival-c.com/x', ...own('b')]);
    expect(thinOne, 'a thin pair with 1 shared keeps, and shared holds the real count').toMatchObject({ decision: 'keep', reason: 'keep' });
    expect(thinOne.cities.every((city: PairCity) => city.band === 'keep' && city.shared === 1)).toBe(true);
    const thinNone = at(['rival-a.com/x', 'rival-b.com/x'], ['rival-c.com/x']);
    expect(thinNone, 'a thin pair with 0 shared keeps').toMatchObject({ decision: 'keep', reason: 'keep' });
    expect(thinNone.cities.every((city: PairCity) => city.band === 'keep' && city.shared === 0)).toBe(true);
  });

  test('[ia-thin-band-c2] a model pair must land in the IA\'s Decisions naming both services and a reason, or check-page-plan refuses the deliverable (ia-thin-band criterion 2)', () => {
    const services: HandService[] = [{ service: 'ants' }, { service: 'bees' }];
    const thin2: HandReadSpec[] = ['alpha-ny', 'beta-ny'].flatMap((office) => [
      { office: office as 'alpha-ny' | 'beta-ny', service: 'ants', competitors: ['rival-a.com/x', 'rival-b.com/x'] },
      { office: office as 'alpha-ny' | 'beta-ny', service: 'bees', competitors: ['rival-a.com/x', 'rival-b.com/x', 'rival-c.com/x'] }
    ]);
    const inputs = handInputs(services, thin2);
    fs.writeFileSync(path.join(inputs.business, 'facts', 'gbp-profiles.yaml'), dump({ offices: (Object.keys(HAND_OFFICES) as ('alpha-ny' | 'beta-ny')[]).map((office) => ({ name: office, place_id: `place-${office}`, phone: null, primary_category: 'Pest control service', secondary_categories: [], office_type: 'plb', read_place: HAND_OFFICES[office].place })) }));
    const selection = selectionOf(planPages(inputs), 'thin-2 selection');
    expect(pairOf(selection, 'ants', 'bees').decision, 'the fabricated pair is the model band').toBe('model');
    const readId = (page: string): string => readYaml<ReadsReport>(path.join(inputs.competition, 'report.yaml')).reads.find((entry) => entry.pages.includes(page))!.id;
    const write = (label: string, bullets: string[]): string => {
      const dir = tempDir(`ia-model-${label}`);
      const routes: PlanEntry[] = [
        { route: '/', page_role: 'home', pages: ['home'], services: [], reads: [readId('home')] },
        { route: '/locations/alpha', page_role: 'gbp_landing_page', pages: ['city/alpha'], reads: [readId('city/alpha')], offices: [{ office: 'alpha-ny', office_type: 'plb' }], locks: [] },
        { route: '/locations/beta', page_role: 'gbp_landing_page', pages: ['city/beta'], reads: [readId('city/beta')], offices: [{ office: 'beta-ny', office_type: 'plb' }], locks: [] },
        ...['alpha', 'beta'].flatMap((city) => ['ants', 'bees'].map((service) => ({ route: `/${service}/${city}-ny`, page_role: 'city_service', pages: [`city/${city}/${service}`], services: [service], reads: [readId(`city/${city}/${service}`)] }))),
        { route: '/ants', page_role: 'service', pages: ['service/ants'], services: ['ants'], reads: [] },
        { route: '/bees', page_role: 'service', pages: ['service/bees'], services: ['bees'], reads: [] }
      ];
      const tree = [
        `🏠 Home | / | HOME | CUSTOM | "${MAIN_TERM}"`,
        ...['alpha', 'beta'].flatMap((city) => [
          `├── 📍 ${city} | /locations/${city} | LOCATION | LOCATION | "${MAIN_TERM} ${city}"`,
          `│   ├── 🔧 Ant Exterminator in ${city} | /ants/${city}-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator ${city}"`,
          `│   └── 🔧 Bee Removal in ${city} | /bees/${city}-ny | SERVICE-LOCATION | SERVICE-LOCATION | "bee exterminator ${city}"`
        ]),
        '├── 🔧 Ant Exterminator | /ants | SERVICE | SERVICE | "ant exterminator"',
        '└── 🔧 Bee Removal | /bees | SERVICE | SERVICE | "bee exterminator"'
      ];
      fs.writeFileSync(path.join(dir, 'ia.md'), `---\nskill: arch-create-ia\nbusiness-type: PLB\nstatus: draft\nproject: ${label}\n---\n\n# ${label}\n\n## Page Hierarchy\n\n\`\`\`\n${tree.join('\n')}\n\`\`\`\n\n## Handoff Notes\n\n### Decisions\n\n${bullets.map((line) => `- ${line}`).join('\n')}\n\n### Open\n\n- none\n`);
      fs.writeFileSync(path.join(dir, 'navigation.md'), `# ${label} navigation\n\n## Footer Navigation\n\n| Company |\n|---------|\n`);
      fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes }));
      stampPlanIn(dir, inputs.phrases);
      return dir;
    };
    const recorded = write('recorded', ['ants + bees\n  Decision: keep\n  Reason: the model band with 2 shared real-competitor pages is too weak to merge']);
    expect(checkPlan(recorded, inputs).status, 'a recorded model pair passes, wrapped or not').toBe(0);
    const oneLine = write('one-line', ['ants + bees keep their own pages: the model band with 2 shared real-competitor pages is too weak to merge']);
    expect(checkPlan(oneLine, inputs).status, 'a single-line record passes too').toBe(0);
    const nested: string = write('nested', ['ants + bees\n  - Decision: keep\n  - Reason: the model band with 2 shared real-competitor pages is too weak to merge']);
    expect(checkPlan(nested, inputs).status, 'nested fields stay with their decision record').toBe(0);
    const omitted = checkPlan(write('omitted', ['kept the live landing routes']), inputs);
    expect(omitted.status, 'a missing model-pair record is refused').toBe(1);
    expect(omitted.stderr).toContain('DECISION_MISSING');
    const blank = checkPlan(write('blank', ['ants + bees\n  Decision: keep\n  Reason:']), inputs);
    expect(blank.status, 'a record with an empty reason field is refused').toBe(1);
    expect(blank.stderr).toContain('DECISION_MISSING');
    const wordOnly = checkPlan(write('word-only', ['ants + bees: keep']), inputs);
    expect(wordOnly.status, 'the decision word alone is no reason').toBe(1);
    expect(wordOnly.stderr).toContain('DECISION_MISSING');
  });

  test('[ia-c14] a superseded read file left in reads/ is never counted and its marks are refused (criterion 14)', () => {
    const inputs = handInputs([{ service: 'ants' }, { service: 'bees' }], [...mergeAt('alpha-ny', 'ants', 'bees'), ...mergeAt('beta-ny', 'ants', 'bees')]);
    const place = HAND_OFFICES['beta-ny'].place;
    const current = readYaml<SavedRead>(readPath(inputs.competition, `${slug(place)}--${slug('bees exterminator')}`));
    const oldId = `${slug(place)}--${slug('bees removal')}`;
    fs.writeFileSync(readPath(inputs.competition, oldId), dump({ ...current, id: oldId, query: 'bees removal', results: current.results.map((result: SavedResult) => ({ ...result, host: `old-${result.position}.com` })) }));
    expect(pairOf(selectionOf(planPages(inputs), 'superseded file'), 'ants', 'bees'), 'the old file is not read').toMatchObject({ decision: 'merge' });
    const marks = readYaml<Marks>(inputs.marks);
    fs.writeFileSync(inputs.marks, dump({ marks: [...marks.marks, ...current.results.map((result: SavedResult): Mark => ({ read: oldId, position: result.position, class: 'competitor' }))] }));
    const refused = planPages(inputs);
    expect(refused.status, 'marks of a read outside the report are refused').toBe(1);
    expect(refused.stderr).toContain('MARKS_INVALID');
  });

  test('[ia-c4] missing, past-the-cap, CAPTCHA-skipped and failed pages keep their own page, are listed with their reason, and a reread clears the skip (criterion 4)', () => {
    const services: HandService[] = ['ants', 'bees', 'flies', 'mice', 'rats'].map((service: string) => ({ service }));
    const alpha = services.map((entry: HandService): HandReadSpec => ({ office: 'alpha-ny', service: entry.service, competitors: SHARED3 }));
    const beta: HandReadSpec[] = [
      { office: 'beta-ny', service: 'ants', competitors: SHARED3 },
      { office: 'beta-ny', service: 'bees', competitors: [], state: 'missing' },
      { office: 'beta-ny', service: 'flies', competitors: [], state: 'service_limit' },
      { office: 'beta-ny', service: 'mice', competitors: [], state: 'skipped' },
      { office: 'beta-ny', service: 'rats', competitors: [], state: 'failed' }
    ];
    const inputs = handInputs(services, [...alpha, ...beta]);
    const selection = selectionOf(planPages(inputs), 'unread pages');
    const reasons = Object.fromEntries(selection.unread.map((entry: UnreadPage) => [entry.page, entry.reason]));
    expect(reasons).toMatchObject({ 'city/beta/bees': 'missing', 'city/beta/flies': 'service_limit', 'city/beta/mice': 'skipped', 'city/beta/rats': 'failed' });
    for (const other of ['bees', 'flies', 'mice', 'rats']) expect(pairOf(selection, 'ants', other), other).toMatchObject({ decision: 'keep', reason: 'unread' });

    const reread = handInputs(services, [...alpha, ...beta.map((spec: HandReadSpec) => (spec.service === 'mice' ? { ...spec, competitors: SHARED3, state: 'ok' as const } : spec))]);
    const after = selectionOf(planPages(reread), 'after reread');
    expect(after.unread.map((entry: UnreadPage) => entry.page), 'the reread page leaves unread').not.toContain('city/beta/mice');
    expect(pairOf(after, 'ants', 'mice').decision).toBe('merge');
  });

  test('[ia-c4] Buffalo: every unread page of the recorded report is listed with its plan reason, keeps its own route and is named in the recorded log (criterion 4)', () => {
    const selection = selectionOf(planPages(recordedInputs('buffalo')), 'buffalo');
    const report = readYaml<ReadsReport>(path.join(readRun('buffalo'), 'report.yaml'));
    const planUnread = readYaml<ReadsPlan>(path.join(readRun('buffalo'), 'reads-plan.yaml')).unread;
    const reasons = Object.fromEntries(planUnread.flatMap((entry: UnreadRead) => entry.pages.map((page: string) => [page, entry.reason])));
    expect(Object.keys(report.unread_pages).length).toBeGreaterThan(0);
    for (const page of Object.keys(report.unread_pages)) expect(selection.unread, page).toContainEqual({ page, reason: reasons[page] });
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const open = handoffSection(iaRun('buffalo'), 'Open');
    for (const page of Object.keys(report.unread_pages)) {
      const holders = plan.routes.filter((entry: PlanEntry) => entry.pages?.includes(page));
      expect(holders.length, `${page} on one route`).toBe(1);
      expect(holders[0]!.pages, `${page} keeps its own route`).toEqual([page]);
      expect(open, `${page} listed under Open`).toContain(page.split('/').at(-1)!);
    }
  });

  test('[ia-c5] geo pages join area and office on facts/local.md, refuse an area with a fact only under another office or with no entry, and stop on an area under two offices (criterion 5)', () => {
    const services: HandService[] = [{ service: 'ants' }];
    const reads: HandReadSpec[] = [{ office: 'alpha-ny', service: 'ants', competitors: SHARED3 }, { office: 'beta-ny', service: 'ants', competitors: SHARED3 }];
    const geo: PlanGeo[] = [{ office: 'alpha-ny', area: 'Kenmore' }, { office: 'beta-ny', area: 'Amherst' }, { office: 'beta-ny', area: 'Grand Island' }];
    const inputs = handInputs(services, reads, geo);
    writeLocalFacts(inputs, [{ place: 'Kenmore', location: 'alpha-ny', entries: 2 }, { place: 'Amherst', location: 'alpha-ny', entries: 3 }, { place: 'Grand Island', location: 'beta-ny', entries: 0 }]);
    const selection = selectionOf(planPages(inputs), 'geo');
    expect(selection.geo_pages).toEqual([{ office: 'alpha-ny', area: 'Kenmore', facts: 2 }]);
    expect(selection.geo_refused).toEqual([{ office: 'beta-ny', area: 'Amherst', reason: 'no_place' }, { office: 'beta-ny', area: 'Grand Island', reason: 'no_facts' }]);

    const shared = handInputs(services, reads, [{ office: 'alpha-ny', area: 'Kenmore' }, { office: 'beta-ny', area: 'kenmore' }]);
    writeLocalFacts(shared, [{ place: 'Kenmore', location: 'alpha-ny', entries: 2 }]);
    const stopped = planPages(shared);
    expect(stopped.status).toBe(1);
    expect(stopped.stderr).toContain('GEO_AREA_SHARED');
    expect(stopped.stderr).toContain('alpha-ny');
    expect(stopped.stderr).toContain('beta-ny');

    const noFacts = selectionOf(planPages(handInputs(services, reads, geo)), 'no facts/local.md');
    expect(noFacts.geo_pages).toEqual([]);
    expect(noFacts.geo_refused.map((row: GeoRefused) => row.reason)).toEqual(['no_place', 'no_place', 'no_place']);

    // geo-reads-leave-ia-plan criterion 2: an office with no current ok home read still gets its geo pages, with no
    // GEO_READ_MISSING stop. The office home read is present but failed, so the office has no ok home read at all.
    const missing = handInputs(services, reads, geo);
    writeLocalFacts(missing, [{ place: 'Kenmore', location: 'alpha-ny', entries: 2 }, { place: 'Amherst', location: 'beta-ny', entries: 3 }, { place: 'Grand Island', location: 'beta-ny', entries: 0 }]);
    const betaHome = `${slug(HAND_OFFICES['beta-ny'].place)}--${slug(MAIN_TERM)}`;
    const homeFile = readPath(missing.competition, betaHome);
    fs.writeFileSync(homeFile, dump({ ...readYaml<SavedRead>(homeFile), status: 'failed', failure: 'FOOTER_MISMATCH', results: [], titles: undefined }));
    const reportFile = path.join(missing.competition, 'report.yaml');
    const editedReport = readYaml<ReadsReport>(reportFile);
    fs.writeFileSync(reportFile, dump({ ...editedReport, reads: editedReport.reads.map((entry) => entry.id === betaHome ? { ...entry, status: 'failed' as const, failure: 'FOOTER_MISMATCH' } : entry) }));
    fs.writeFileSync(missing.marks, dump({ marks: (readYaml<Marks>(missing.marks)).marks.filter((mark: Mark) => mark.read !== betaHome) }));
    const absent = planPages(missing);
    expect(absent.status, absent.stderr).toBe(0);
    expect(absent.stderr).not.toContain('GEO_READ_MISSING');
    expect(absent.stdout).not.toContain('GEO_READ_MISSING');
    const absentSelection = load(absent.stdout) as Selection;
    expect(absentSelection.geo_pages).toEqual([
      { office: 'alpha-ny', area: 'Kenmore', facts: 2 },
      { office: 'beta-ny', area: 'Amherst', facts: 3 }
    ]);
  });

  test('[ia-c5] Buffalo: all 25 geo areas get a page in file order under their office landing page, and no geo entry carries reads (criterion 5)', () => {
    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    const selection = selectionOf(planPages(recordedInputs('buffalo')), 'buffalo');
    expect(selection.geo_pages.map((row: GeoPage) => [row.office, row.area])).toEqual(phrases.geo_areas.map((row: PlanGeo) => [row.office, row.area]));
    expect(selection.geo_refused).toEqual([]);
    for (const area of ['Kaisertown', 'North Buffalo']) expect(selection.geo_pages.map((row: GeoPage) => row.area)).toContain(area);
    const report = readYaml<ReadsReport>(path.join(readRun('buffalo'), 'report.yaml'));
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    for (const row of selection.geo_pages) {
      const office = phrases.offices.find((entry: OfficePhrases) => entry.office === row.office)!;
      const homeRead = readYaml<SavedRead>(path.join(readRun('buffalo'), report.reads.find((entry) => entry.pages.includes(`city/${slug(OFFICE_CITY[row.office]!)}`))!.file));
      expect(homeRead.query).toBe(phrases.homepage.term);
      expect(homeRead.place).toBe(office.read_place);
      expect(row.facts, row.area).toBeGreaterThan(0);
      const entry = plan.routes.find((candidate: PlanEntry) => candidate.page_role === 'geo_area' && candidate.area === row.area);
      expect(entry, `${row.area} geo entry`).toBeDefined();
      const parent = plan.routes.find((candidate: PlanEntry) => candidate.page_role === 'gbp_landing_page' && candidate.offices?.some((item) => item.office === row.office))!;
      expect(routeKey(entry!.route)).toBe(`${routeKey(parent.route)}/${slug(row.area)}`);
      expect(entry!.reads, `${row.area} geo entry carries no reads`).toBeUndefined();
    }
    const checked = checkPlan(iaRun('buffalo'), recordedInputs('buffalo'));
    expect(checked.status, checked.stderr).toBe(0);
  });

  test('[ia-c5] single-city Buffalo keeps geo URLs under locations while the homepage is their parent (F3)', () => {
    const source: IaInputs = recordedInputs('buffalo');
    const dir: string = tempDir('ia-single-city');
    const phrases: Phrases = readYaml<Phrases>(source.phrases);
    const office: OfficePhrases = phrases.offices.find((entry: OfficePhrases) => entry.office === 'buffalo-ny')!;
    const pages: string[] = ['home', 'city/buffalo', 'city/buffalo/ants'];
    const inputs: IaInputs = { ...source, phrases: path.join(dir, 'phrases.yaml') };
    fs.writeFileSync(inputs.phrases, dump({
      ...phrases,
      offices: [{ ...office, services: office.services.filter((entry: ServicePhrase) => entry.service === 'ants') }],
      pages: phrases.pages.filter((entry: Page) => pages.includes(entry.page)),
      geo_areas: phrases.geo_areas.filter((entry: PlanGeo) => entry.office === office.office)
    }));
    const original: PlanEntry[] = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes;
    const home: PlanEntry = original.find((entry: PlanEntry) => entry.route === '/')!;
    const landing: PlanEntry = original.find((entry: PlanEntry) => entry.pages?.includes('city/buffalo'))!;
    const routes: PlanEntry[] = original.filter((entry: PlanEntry) =>
      entry.route === '/' || entry.pages?.includes('city/buffalo/ants') || (entry.page_role === 'geo_area' && entry.office === office.office)
    ).map((entry: PlanEntry): PlanEntry => entry.route === '/' ? {
      ...home, page_role: 'gbp_landing_page', pages: ['home', 'city/buffalo'],
      reads: [...new Set([...home.reads!, ...landing.reads!])], offices: landing.offices, locks: landing.locks
    } : { ...entry, parent: { ...entry.parent, route: '/' } });
    const sourceText: string = fs.readFileSync(path.join(iaRun('buffalo'), 'ia.md'), 'utf8');
    const sourceRows: TreeRow[] = treeRowsOf(sourceText);
    const write = (entries: PlanEntry[]): void => {
      const rows: string[] = entries.map((entry: PlanEntry, index: number): string => {
        const sourceRow: TreeRow = sourceRows.find((row: TreeRow) => row.route === routes[index]!.route)!;
        return `Page ${index} | ${entry.route} | ${sourceRow.type} | ${sourceRow.type === 'HOME' ? 'CUSTOM' : sourceRow.type} | "${sourceRow.keyword}"`;
      });
      fs.writeFileSync(path.join(dir, 'ia.md'), `${sourceText.slice(0, sourceText.indexOf('\n---', 4) + 4)}\n\n## Page Hierarchy\n\n\`\`\`\n${rows.join('\n')}\n\`\`\`\n`);
      fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: entries }));
      stampPlanIn(dir, inputs.phrases);
      fs.writeFileSync(path.join(dir, 'navigation.md'), '# Navigation\n');
    };
    write(routes);
    const valid: Run = checkPlan(dir, inputs);
    expect(valid.status, valid.stderr).toBe(0);
    write(routes.map((entry: PlanEntry): PlanEntry => entry.page_role === 'geo_area' ? { ...entry, route: `/${slug(entry.area!)}` } : entry));
    const rootGeo: Run = checkPlan(dir, inputs);
    expect(rootGeo.status, rootGeo.stderr).toBe(1);
    expect(rootGeo.stderr).toContain('GEO_ROUTE');
  });

  test('[mo-c1] three-office Buffalo: / holds home + the Buffalo landing; two cities on /, home + city off /, and a non-landing role on / stay MERGE_REFUSED (multi-office-home criterion 1)', () => {
    const inputs: IaInputs = recordedInputs('buffalo');
    const dir: string = tempDir('ia-multi-office-home');
    const landingRoute = '/locations/buffalo-ny';
    const original: PlanEntry[] = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes;
    const home: PlanEntry = original.find((entry: PlanEntry) => entry.route === '/')!;
    const landing: PlanEntry = original.find((entry: PlanEntry) => entry.route === landingRoute)!;
    const root: PlanEntry = {
      ...home, page_role: 'gbp_landing_page', pages: ['home', 'city/buffalo'],
      reads: [...new Set([...home.reads!, ...landing.reads!])], offices: landing.offices, locks: landing.locks
    };
    const merged: PlanEntry[] = original
      .filter((entry: PlanEntry) => entry.route !== landingRoute)
      .map((entry: PlanEntry): PlanEntry => entry.route === '/' ? root : entry.parent?.route === landingRoute ? { ...entry, parent: { ...entry.parent, route: '/' } } : entry);
    const sourceText: string = fs.readFileSync(path.join(iaRun('buffalo'), 'ia.md'), 'utf8');
    const landingKeyword: string = treeRowsOf(sourceText).find((row: TreeRow) => row.route === landingRoute)!.keyword;
    const mergedText: string = sourceText
      .split('\n')
      .filter((line: string) => !line.includes(`| ${landingRoute} |`))
      .map((line: string) => line.startsWith('🏠 Home | / |') ? line.replace(/"[^"]*"$/, `"${landingKeyword}"`) : line)
      .join('\n')
      .replace('### Decisions\n\n', '### Decisions\n\n- `/` holds the Buffalo office landing page (buffalo-ny): operator decision, Tamdoma/tamdoma-framework#704.\n');
    const write = (text: string, routes: PlanEntry[]): Run => {
      fs.writeFileSync(path.join(dir, 'ia.md'), text);
      fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes }));
      stampPlanIn(dir, inputs.phrases);
      fs.copyFileSync(path.join(iaRun('buffalo'), 'navigation.md'), path.join(dir, 'navigation.md'));
      return checkPlan(dir, inputs);
    };
    const refusedAt = (result: Run, route: string): boolean => result.stderr.split('\n').some((line: string) => line.startsWith(`MERGE_REFUSED ${route}: `));

    const valid: Run = write(mergedText, merged);
    expect(valid.status, valid.stderr).toBe(0);
    expect(merged.filter((entry: PlanEntry) => entry.page_role === 'gbp_landing_page').length, 'three offices, three landing entries').toBe(3);

    const twoCities: Run = write(mergedText, merged.map((entry: PlanEntry): PlanEntry => entry.route === '/' ? { ...entry, pages: ['home', 'city/buffalo', 'city/niagara-falls'] } : entry));
    expect(twoCities.status, 'home + two cities on /').toBe(1);
    expect(refusedAt(twoCities, '/'), twoCities.stderr).toBe(true);

    const offRoot: Run = write(sourceText, original.map((entry: PlanEntry): PlanEntry =>
      entry.route === '/' ? { ...entry, pages: [] } : entry.route === landingRoute ? { ...entry, pages: ['home', 'city/buffalo'] } : entry));
    expect(offRoot.status, 'home + one city off /').toBe(1);
    expect(refusedAt(offRoot, landingRoute), offRoot.stderr).toBe(true);

    const homeRole: Run = write(mergedText, merged.map((entry: PlanEntry): PlanEntry => entry.route === '/' ? { ...entry, page_role: 'home' } : entry));
    expect(homeRole.status, 'home + one city on / with page_role home').toBe(1);
    expect(refusedAt(homeRole, '/'), homeRole.stderr).toBe(true);

    const noHome: Run = write(mergedText, merged.map((entry: PlanEntry): PlanEntry => entry.route === '/' ? { ...entry, pages: ['city/buffalo', 'service/ants'] } : entry));
    expect(noHome.status, 'one city + a non-home page on /').toBe(1);
    expect(refusedAt(noHome, '/'), noHome.stderr).toBe(true);
  });

  test('[ia-c1] Buffalo: merges follow the bands, every merge is named with its reason, and the plan, page-plan and duplicate checks pass on the recording (criterion 1)', () => {
    const selection = selectionOf(planPages(recordedInputs('buffalo')), 'buffalo');
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const decisions = handoffSection(iaRun('buffalo'), 'Decisions');
    const services = readYaml<Phrases>(phrasesOf('buffalo')).offices[0]!.services.map((entry: ServicePhrase) => entry.service);
    const merged = plan.routes.filter((entry: PlanEntry) => (entry.services ?? []).length === 2);
    for (const pair of selection.pairs) {
      const shared = merged.some((entry: PlanEntry) => pair.services.every((service: string) => entry.services!.includes(service)));
      if (pair.decision === 'merge') expect(shared, `${pair.services.join('+')} merges`).toBe(true);
      if (pair.decision === 'keep') expect(shared, `${pair.services.join('+')} keeps`).toBe(false);
      if (shared) for (const service of pair.services) expect(decisions, `${service} named in Decisions`).toContain(service);
    }
    for (const service of services) expect(plan.routes.some((entry: PlanEntry) => entry.services?.includes(service)), `${service} has a route`).toBe(true);
    const checked = checkPlan(iaRun('buffalo'), recordedInputs('buffalo'));
    expect(checked.status, checked.stderr).toBe(0);
    const duplicates = ia('check-keyword-duplicates.ts', [path.join(iaRun('buffalo'), 'ia.md')]);
    expect(duplicates.status, duplicates.stdout + duplicates.stderr).toBe(0);
  });

  test('[ia-c2] Buffalo: one landing page per office with its record office type, a route for every service page in each city, service hubs, and the homepage term on / (criterion 2)', () => {
    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    const records = readYaml<GbpProfiles>(SAVED_RECORD);
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const rows = treeRowsOf(fs.readFileSync(path.join(iaRun('buffalo'), 'ia.md'), 'utf8'));
    const landing = plan.routes.filter((entry: PlanEntry) => entry.page_role === 'gbp_landing_page');
    expect(landing.length).toBe(3);
    for (const office of records.offices) {
      const entry = landing.find((candidate: PlanEntry) => candidate.offices?.some((item) => item.office === office.name));
      expect(entry, office.name).toBeDefined();
      expect(entry!.offices!.find((item) => item.office === office.name)!.office_type).toBe(office.office_type);
      expect(entry!.pages).toContain(`city/${slug(OFFICE_CITY[office.name]!)}`);
    }
    for (const page of phrases.pages.map((entry: Page) => entry.page).filter((key: string) => key !== 'home')) {
      expect(plan.routes.filter((entry: PlanEntry) => entry.pages?.includes(page)).length, page).toBe(1);
    }
    for (const service of phrases.offices[0]!.services) expect(plan.routes.some((entry: PlanEntry) => entry.pages?.includes(`service/${service.service}`)), `service/${service.service}`).toBe(true);
    const home = plan.routes.find((entry: PlanEntry) => routeKey(entry.route) === '/')!;
    expect(home.pages).toContain('home');
    const region = phrases.market_regions?.[0];
    expect(rows.find((row: TreeRow) => routeKey(row.route) === '/')!.keyword).toBe(region?.covers_all === true ? region.phrase : phrases.homepage.term);
  });

  test('[ia-c13a] Buffalo plan and marks keep their keys: plural lists, no reads on geo entries, known services and page keys, marks cover every current read position once, and nested unknown keys are refused naming IA (criterion 13a)', () => {
    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    const serviceNames = new Set(phrases.offices.flatMap((office: OfficePhrases) => office.services.map((entry: ServicePhrase) => entry.service)));
    const pageKeys = new Set(phrases.pages.map((entry: Page) => entry.page));
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    for (const entry of plan.routes) {
      for (const key of ['serp', 'service', 'read', 'page', 'geo_areas']) expect(Object.keys(entry), `${entry.route} has no ${key}`).not.toContain(key);
      for (const service of entry.services ?? []) expect(serviceNames.has(service), `${entry.route}: ${service}`).toBe(true);
      for (const page of entry.pages ?? []) expect(pageKeys.has(page), `${entry.route}: ${page}`).toBe(true);
      if ((entry.services ?? []).length === 2) expect(entry.pages!.length, `${entry.route} merged`).toBeGreaterThanOrEqual(2);
      if (entry.page_role === 'geo_area') expect(entry.reads, `${entry.route} geo entry carries no reads`).toBeUndefined();
    }
    expect(plan.routes.find((entry: PlanEntry) => routeKey(entry.route) === '/')!.services ?? []).toEqual([]);

    const report = readYaml<ReadsReport>(path.join(readRun('buffalo'), 'report.yaml'));
    const expected = report.reads.flatMap((entry) => readYaml<SavedRead>(path.join(readRun('buffalo'), entry.file)).results.map((result: SavedResult) => `${entry.id}#${result.position}`)).sort();
    const marks = readYaml<Marks>(path.join(iaRun('buffalo'), 'competitors.yaml'));
    expect(marks.marks.map((mark: Mark) => `${mark.read}#${mark.position}`).sort()).toEqual(expected);

    const dir = tempDir('ia-strict');
    for (const file of ['ia.md', 'navigation.md']) fs.copyFileSync(path.join(iaRun('buffalo'), file), path.join(dir, file));
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: plan.routes.map((entry: PlanEntry, index: number) => (index === 0 ? { ...entry, parent: { route: '/', extra: true } } : entry)) }));
    const refusedPlan = checkPlan(dir, recordedInputs('buffalo'));
    expect(refusedPlan.status).toBe(1);
    expect(refusedPlan.stderr).toContain('PAGE_PLAN_INVALID');
    expect(refusedPlan.stderr).toMatch(/information architecture/);
    fs.copyFileSync(path.join(iaRun('buffalo'), 'page-plan.yaml'), path.join(dir, 'page-plan.yaml'));
    const badMarks = path.join(dir, 'competitors.yaml');
    fs.writeFileSync(badMarks, dump({ marks: marks.marks.map((mark: Mark, index: number) => (index === 0 ? { ...mark, note: 'x' } : mark)) }));
    const refusedMarks = planPages({ ...recordedInputs('buffalo'), marks: badMarks });
    expect(refusedMarks.status).toBe(1);
    expect(refusedMarks.stderr).toContain('MARKS_INVALID');
    expect(refusedMarks.stderr).toMatch(/information architecture/);
    fs.writeFileSync(badMarks, dump({ marks: marks.marks.slice(1) }));
    expect(planPages({ ...recordedInputs('buffalo'), marks: badMarks }).stderr, 'a missing mark is refused').toContain('MARKS_INVALID');
  });

  test('[ia-c14] an accepted title suggestion re-plans only that service: pin, one new read, superseded read and marks dropped, every other pair unchanged (criterion 14)', async () => {
    const office = 'buffalo-ny';
    const term = 'mouse exterminator';
    const deliverable = tempDir('ia-accept');
    fs.copyFileSync(phrasesOf('buffalo'), path.join(deliverable, 'phrases.yaml'));
    const headTerms = writeJson(path.join(tempDir('ia-pin'), 'head-terms.yaml'), { mice: term });
    const targeted = await targetedRun(deliverable, office, headTerms);
    expect(targeted.calls, 'no paid call').toEqual([]);
    const merged = kw('merge-office.ts', ['--phrases', path.join(deliverable, 'phrases.yaml'), '--office', office, '--entries', path.join(targeted.built.out, 'phrases.yaml'), '--head-terms', headTerms]);
    expect(merged.status, merged.stderr).toBe(0);
    expect(readYaml<Overrides>(overridesOf(deliverable)).pins.mice).toEqual({ [office]: term });

    const runDir = tempDir('ia-accept-reads');
    fs.cpSync(readRun('buffalo'), runDir, { recursive: true });
    const replanned = planRun(path.join(deliverable, 'phrases.yaml'), 'city', runDir);
    const newId = `${slug(phrasesOfOffice(office).read_place)}--${slug(term)}`;
    expect(toRead(replanned.stdout), 'exactly one missing read').toEqual([newId]);
    const oldId = readYaml<ReadsReport>(path.join(readRun('buffalo'), 'report.yaml')).reads.find((entry) => entry.pages.includes('city/buffalo/mice'))!.id;
    const standIn = 'buffalo-new-york-united-states--rodent-exterminator';
    fs.writeFileSync(readPath(runDir, newId), dump({ ...readYaml<SavedRead>(readPath(runDir, standIn)), id: newId, query: term, pages: replanned.plan.reads.find((read: PlannedRead) => read.id === newId)!.pages }));
    const reported = cr('report-reads.ts', ['--run', runDir]);
    expect(reported.status, reported.stderr).toBe(0);
    const report = readYaml<ReadsReport>(path.join(runDir, 'report.yaml'));
    expect(report.reads.map((entry) => entry.id)).toContain(newId);
    expect(report.reads.map((entry) => entry.id), 'the superseded read is not current').not.toContain(oldId);
    expect(fs.existsSync(readPath(runDir, oldId)), 'the superseded read file stays').toBe(true);

    const recordedMarks = readYaml<Marks>(path.join(iaRun('buffalo'), 'competitors.yaml')).marks;
    const added: Mark[] = recordedMarks.filter((mark: Mark) => mark.read === standIn).map((mark: Mark) => ({ ...mark, read: newId }));
    const marksDir = tempDir('ia-accept-marks');
    const stale = path.join(marksDir, 'stale.yaml');
    fs.writeFileSync(stale, dump({ marks: [...recordedMarks, ...added] }));
    const inputs: IaInputs = { phrases: path.join(deliverable, 'phrases.yaml'), competition: runDir, marks: stale, business: CASES.buffalo.business };
    const refused = planPages(inputs);
    expect(refused.status, 'marks of the superseded read are refused').toBe(1);
    expect(refused.stderr).toContain('MARKS_INVALID');
    const fresh = path.join(marksDir, 'fresh.yaml');
    fs.writeFileSync(fresh, dump({ marks: [...recordedMarks.filter((mark: Mark) => mark.read !== oldId), ...added] }));
    const after = selectionOf(planPages({ ...inputs, marks: fresh }), 'after accept');
    const base = selectionOf(planPages(recordedInputs('buffalo')), 'base');
    const withoutMice = (selection: Selection): Pair[] => selection.pairs.filter((pair: Pair) => !pair.services.includes('mice'));
    expect(withoutMice(after)).toEqual(withoutMice(base));
    const micePairs = after.pairs.filter((pair: Pair) => pair.services.includes('mice'));
    expect(micePairs.length).toBeGreaterThan(0);
    for (const pair of micePairs) expect(pair.cities.find((city: PairCity) => city.city === 'buffalo')!.reads, pair.services.join('+')).toContain(newId);
  });

  test('[ia-c15] a geo page unit gets area facts for its own area only (criterion 15)', () => {
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const geo = plan.routes.filter((entry: PlanEntry) => entry.page_role === 'geo_area');
    expect(geo.length).toBe(readYaml<Phrases>(phrasesOf('buffalo')).geo_areas.length);
    const specDir = tempDir('ia-geo-specs');
    // The stage 6 wireframes cover the cut buffalo-ny scope; the allocator reads each unit's page brief there.
    const wireframes = path.join(wfRec('buffalo'), 'run', 'deliverables', 'architecture', 'wireframes', 'buffalo');
    const stemRoutes = new Set([...readWireframes(wireframes).stems.values()].flatMap((stem) => stem.brief.routes));
    const units = geo.filter((entry: PlanEntry) => stemRoutes.has(entry.route)).map((entry: PlanEntry) => ({ unit_id: `geo-${slug(entry.area!)}`, route: entry.route, places: [entry.area!] }));
    expect(units.length).toBeGreaterThan(0);
    for (const unit of units) fs.writeFileSync(path.join(specDir, `${unit.unit_id}.yaml`), dump({ unit_id: unit.unit_id, unit_type: 'location-page', route: unit.route, inputs: {} }));
    const request = { units: units.map((unit) => ({ unit_id: unit.unit_id, places: unit.places })), service_entries: {} };
    const allocated = spawnSync('bun', [ALLOCATE, path.join(CASES.buffalo.business, 'facts', 'local.md'), specDir, wireframes], { cwd: ROOT, encoding: 'utf8', input: JSON.stringify(request) });
    expect(allocated.status, allocated.stderr).toBe(0);
    for (const unit of units) {
      const rows = readYaml<{ inputs: { area_facts: { origin: string; place: string }[] } }>(path.join(specDir, `${unit.unit_id}.yaml`)).inputs.area_facts;
      expect(rows.filter((row) => row.origin === 'research').length, unit.unit_id).toBeGreaterThan(0);
      for (const row of rows) expect(row.place, unit.unit_id).toBe(unit.places[0]);
    }
    expect(fs.readFileSync(UNIT_SPECS_DOC, 'utf8'), 'Step 5b names the geo page case').toMatch(/page brief has `area`[^.\n]*covers that area/i);
  });

  test('[ia-c6] the recorded title run suggests a term only where real competitors agree on more than the business type, takes a thin read\'s first real title, and the suggestions pass the script check (criterion 6)', () => {
    const recording = path.join(IA_REC, 'titles');
    const suggestionsFile = path.join(recording, 'run', 'suggestions.yaml');
    const meta = JSON.parse(fs.readFileSync(path.join(recording, 'meta.json'), 'utf8')) as { launch_command: string[] };
    expect(meta.launch_command.join(' ')).toContain('claude-opus-5-5');
    const inputs: IaInputs = { phrases: path.join(TITLES_HAND, 'phrases.yaml'), competition: path.join(TITLES_HAND, 'competition'), marks: path.join(recording, 'run', 'competitors.yaml'), business: path.join(TITLES_HAND, 'business') };
    const checked = planPages(inputs, ['--suggestions', suggestionsFile]);
    expect(checked.status, checked.stderr).toBe(0);
    const saved = readYaml<Suggestions>(suggestionsFile);
    const of = (service: string): Suggestion | undefined => saved.suggestions.find((entry: Suggestion) => entry.service === service);
    const none = (service: string): string | undefined => saved.none.find((entry) => entry.service === service)?.reason;
    expect(of('ants')?.term).toMatch(/ant exterminator/);
    expect(of('ants')!.term).not.toMatch(/buffalo|queen|erie|niagara|lakeshore/i);
    expect(none('wasps')).toBe('no_agreement');
    expect(none('pests')).toBe('business_type_only');
    const bedBugTerms = readYaml<Phrases>(inputs.phrases).offices[0]!.services.find((entry: ServicePhrase) => entry.service === 'bed-bugs')!.terms;
    expect(of('bed-bugs')!.volume, 'thin suggestion volume is its term\'s phrases.yaml volume, else null').toBe(bedBugTerms.find((entry) => entry.term === of('bed-bugs')!.term)?.volume ?? null);
    expect(of('bed-bugs')!.titles.length).toBe(1);
    expect(none('fleas')).toBe('no_titles');
  });

  test('[ia-c7] a support hub needs an article: a hub or footer link with no article is refused, recorded Buffalo and e-commerce hold no hub, and national holds one only with an article (criterion 7)', () => {
    const hand = handNational();
    const inputs: IaInputs = hand.inputs;
    const write = (label: string, article: boolean, hub: boolean, footer: boolean): string =>
      hand.write(label, {
        rows: [
          ...(hub ? ['├── 📂 Resources | /resources | CUSTOM | CUSTOM | "payroll resources"'] : []),
          ...(hub && article ? ['│   └── 📚 Payroll Tax Deadlines | /resources/payroll-tax-deadlines | RESOURCE | RESOURCE | "payroll tax deadlines"'] : [])
        ],
        routes: [...(hub ? [{ route: '/resources', page_role: 'hub' }] : []), ...(hub && article ? [{ route: '/resources/payroll-tax-deadlines', page_role: 'article' }] : [])],
        footer: footer ? ['Resources → /resources'] : []
      });
    const withArticle = checkPlan(write('with-article', true, true, true), inputs);
    expect(withArticle.status, withArticle.stderr).toBe(0);
    expect(checkPlan(write('empty-hub', false, true, true), inputs).stderr).toContain('HUB_WITHOUT_ARTICLE');
    expect(checkPlan(write('footer-only', false, false, true), inputs).stderr).toContain('HUB_WITHOUT_ARTICLE');

    const hubRows = (name: IaCase): { hubs: TreeRow[]; articles: TreeRow[] } => {
      const rows = treeRowsOf(fs.readFileSync(path.join(iaRun(name), 'ia.md'), 'utf8'));
      return { hubs: rows.filter((row: TreeRow) => ['/resources', '/blog'].includes(routeKey(row.route))), articles: rows.filter((row: TreeRow) => row.type === 'RESOURCE') };
    };
    expect(hubRows('buffalo').hubs).toEqual([]);
    expect(hubRows('ecommerce').hubs).toEqual([]);
    const national = hubRows('national');
    expect(national.hubs.length > 0, 'national hub only with an article').toBe(national.articles.length > 0);
  });

  test('[ia-c8] no live file names the four removed subroutines and the IA skill asks the user nothing (criterion 8)', () => {
    const roots = ['skills', 'workspaces', 'workflow', 'docs'].map((dir: string) => path.join(ROOT, '.claude', dir));
    const files = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry: fs.Dirent): string[] =>
        entry.isDirectory() ? (entry.name === 'node_modules' ? [] : files(path.join(dir, entry.name))) : /\.(md|ts|js|yaml|yml|json)$/.test(entry.name) ? [path.join(dir, entry.name)] : []);
    const hits = roots.flatMap(files).flatMap((file: string) => {
      const text = fs.readFileSync(file, 'utf8');
      return REMOVED_SUBROUTINES.filter((name: string) => text.includes(name)).map((name: string) => `${path.relative(ROOT, file)}: ${name}`);
    });
    expect(hits).toEqual([]);
    for (const name of REMOVED_SUBROUTINES) expect(fs.existsSync(path.join(IA_SKILL, 'subroutines', `${name}.md`)), name).toBe(false);
    const asks = files(IA_SKILL).flatMap((file: string) =>
      fs.readFileSync(file, 'utf8').split('\n').filter((line: string) => /\bask (the )?(user|operator|client)\b|AskUserQuestion/i.test(line)).map((line: string) => `${path.relative(ROOT, file)}: ${line.trim()}`));
    expect(asks).toEqual([]);
  });

  test('[ia-c9] the recorded national and e-commerce runs hold the outputs, and the page-plan and duplicate checks pass (criterion 9)', () => {
    for (const name of ['national', 'ecommerce'] as const) {
      for (const file of ['ia.md', 'navigation.md', 'page-plan.yaml', 'competitors.yaml', 'log.md']) expect(fs.existsSync(path.join(iaRun(name), file)), `${name}/${file}`).toBe(true);
      const checked = checkPlan(iaRun(name), recordedInputs(name));
      expect(checked.status, `${name}: ${checked.stderr}`).toBe(0);
      const duplicates = ia('check-keyword-duplicates.ts', [path.join(iaRun(name), 'ia.md')]);
      expect(duplicates.status, `${name}: ${duplicates.stdout}${duplicates.stderr}`).toBe(0);
      selectionOf(planPages(recordedInputs(name)), name);
    }
  });

  test('[ia-c10] the IA checkpoint of each blueprint names the six items, and the Buffalo log lists each geo page with its office and fact count and each merge (criterion 10)', () => {
    const items = [/keyword group/i, /page list/i, /merge/i, /title suggestion/i, /geo page/i, /no (area )?fact/i];
    for (const file of IA_BLUEPRINTS) {
      const text = fs.readFileSync(path.join(BLUEPRINT_DIR, file), 'utf8');
      const checkpoints = text.split(/^## User Checkpoints\s*$/m)[1]!.split(/^## /m)[0]!;
      const line = checkpoints.split('\n').find((entry: string) => /\bIA\b|information architecture/i.test(entry));
      expect(line, `${file}: IA checkpoint line`).toBeDefined();
      for (const item of items) expect(line!, `${file}: ${item}`).toMatch(item);
    }
    const selection = selectionOf(planPages(recordedInputs('buffalo')), 'buffalo');
    const open = handoffSection(iaRun('buffalo'), 'Open');
    for (const row of selection.geo_pages) {
      const line = open.split('\n').find((entry: string) => entry.includes(row.area));
      expect(line, `${row.area} listed`).toBeDefined();
      expect(line!, `${row.area} office`).toMatch(new RegExp(`${row.office}|${OFFICE_CITY[row.office]}`, 'i'));
      expect(line!, `${row.area} fact count`).toContain(String(row.facts));
    }
  });

  test('[ia-c11] the recorded audit passes the Buffalo IA with its page plan and fails it without (criterion 11)', () => {
    const verdict = (name: string): { verdict: string; text: string } => {
      const text = fs.readFileSync(path.join(AUDIT_REC, name, 'report.md'), 'utf8');
      return { verdict: String((load(text.match(/^---\n([\s\S]*?)\n---/)![1]!) as { verdict: string }).verdict), text };
    };
    expect(verdict('accept').verdict).toBe('pass');
    const refuse = verdict('refuse');
    expect(refuse.verdict).toBe('fail');
    expect(refuse.text).toMatch(/page[- ]plan/i);
  });

  test('[ipd-c1] the scope templates and the three recorded runs hold no Page Summary, Page Details or page sections, and the page-plan and duplicate checks pass (ia-page-detail-drop criterion 1)', () => {
    expect(IA_TEMPLATES.flatMap(droppedSections), 'scope templates').toEqual([]);
    for (const name of IA_CASE_NAMES) {
      for (const file of ['ia.md', 'navigation.md', 'page-plan.yaml']) expect(fs.existsSync(path.join(iaRun(name), file)), `${name}/${file}`).toBe(true);
      expect(droppedSections(path.join(iaRun(name), 'ia.md')), `${name} recording`).toEqual([]);
      const checked = checkPlan(iaRun(name), recordedInputs(name));
      expect(checked.status, `${name}: ${checked.stderr}`).toBe(0);
      const duplicates = ia('check-keyword-duplicates.ts', [path.join(iaRun(name), 'ia.md')]);
      expect(duplicates.status, `${name}: ${duplicates.stdout}${duplicates.stderr}`).toBe(0);
    }
  });

  test('[ipd-c1a] each re-recorded run marks every saved position 1-20 of every current read once, keyed by read id and position (ia-page-detail-drop criterion 1a)', () => {
    for (const name of IA_CASE_NAMES) {
      expect(droppedSections(path.join(iaRun(name), 'ia.md')), `${name} is the re-recorded run`).toEqual([]);
      const report = readYaml<ReadsReport>(path.join(readRun(IA_CASES[name].reads), 'report.yaml'));
      const marks = readYaml<Marks>(path.join(iaRun(name), 'competitors.yaml')).marks;
      for (const mark of marks) expect(Object.keys(mark).sort(), `${name}: ${mark.read}#${mark.position} keys`).toEqual(['class', 'position', 'read']);
      for (const entry of report.reads) {
        const saved = readYaml<SavedRead>(path.join(readRun(IA_CASES[name].reads), entry.file)).results.map((result: SavedResult) => result.position);
        for (const position of saved) expect(position >= 1 && position <= 20, `${name}: ${entry.id} saved position ${position}`).toBe(true);
        const marked = marks.filter((mark: Mark) => mark.read === entry.id).map((mark: Mark) => mark.position);
        expect([...marked].sort((a: number, b: number) => a - b), `${name}: ${entry.id} marks`).toEqual([...saved].sort((a: number, b: number) => a - b));
      }
      const current = new Set(report.reads.map((entry) => entry.id));
      expect(marks.filter((mark: Mark) => !current.has(mark.read)).map((mark: Mark) => mark.read), `${name}: marks outside report.yaml reads`).toEqual([]);
    }
  });

  test('[ipd-c1b] the re-recorded Buffalo run keeps its geo page entries, title suggestions and areas-with-no-fact list (ia-page-detail-drop criterion 1b)', () => {
    expect(droppedSections(path.join(iaRun('buffalo'), 'ia.md')), 'buffalo is the re-recorded run').toEqual([]);
    const inputs = recordedInputs('buffalo');
    const selection = selectionOf(planPages(inputs), 'buffalo');
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const geo = plan.routes.filter((entry: PlanEntry) => entry.page_role === 'geo_area');
    expect(selection.geo_pages.length, 'Buffalo selects geo pages').toBeGreaterThan(0);
    expect(geo.map((entry: PlanEntry) => `${entry.office}|${entry.area}`)).toEqual(selection.geo_pages.map((row: GeoPage) => `${row.office}|${row.area}`));
    for (const entry of geo) expect(entry.reads, `${entry.route} geo entry carries no reads`).toBeUndefined();
    const suggestionsFile = path.join(iaRun('buffalo'), 'suggestions.yaml');
    expect(fs.existsSync(suggestionsFile), 'suggestions.yaml').toBe(true);
    const checked = planPages(inputs, ['--suggestions', suggestionsFile]);
    expect(checked.status, checked.stderr).toBe(0);
    const open = handoffSection(iaRun('buffalo'), 'Open');
    for (const entry of readYaml<Suggestions>(suggestionsFile).suggestions) {
      expect(open.split('\n').some((line: string) => line.includes(entry.service) && line.includes(entry.term)), `suggestion ${entry.office}/${entry.service} listed`).toBe(true);
    }
    const refusedLine = open.split('\n').find((line: string) => /refused areas|areas? with no fact|no fact/i.test(line));
    expect(refusedLine, 'Open holds the areas-with-no-fact list').toBeDefined();
    for (const row of selection.geo_refused) {
      expect(open.split('\n').some((line: string) => line.includes(row.area)), `refused ${row.office}/${row.area} listed`).toBe(true);
    }
  });

  test('[ipd-c2] the page-plan check refuses a page with role trust_credentials_page or footer_support_hub (ia-page-detail-drop criterion 2)', () => {
    const hand = handNational();
    const about = (role: string): string =>
      hand.write(`about-${role}`, { rows: ['├── 📂 About | /about | CUSTOM | CUSTOM | -'], routes: [{ route: '/about', page_role: role }], footer: [] });
    const allowed = checkPlan(about('utility'), hand.inputs);
    expect(allowed.status, `utility control: ${allowed.stderr}`).toBe(0);
    for (const role of ['trust_credentials_page', 'footer_support_hub']) {
      const refused = checkPlan(about(role), hand.inputs);
      expect(refused.status, `${role}: ${refused.stderr}`).toBe(1);
      expect(refused.stderr, role).toContain('PAGE_PLAN_INVALID');
      expect(refused.stderr, role).toContain('page_role');
    }
  });

  test('[ipd-c3] the architecture audit, recorded after the current Buffalo run, accepts the tree without the dropped sections (ia-page-detail-drop criterion 3)', () => {
    expect(droppedSections(path.join(iaRun('buffalo'), 'ia.md')), 'audited Buffalo tree').toEqual([]);
    const audit = JSON.parse(fs.readFileSync(path.join(AUDIT_REC, 'accept', 'meta.json'), 'utf8')) as { audited: string; staged_without: string[]; recorded_at: string };
    const buffalo = JSON.parse(fs.readFileSync(path.join(IA_REC, 'buffalo', 'meta.json'), 'utf8')) as { recorded_at: string };
    expect(audit.audited).toBe('ia/buffalo/run/');
    expect(audit.staged_without).toEqual([]);
    expect(Date.parse(audit.recorded_at) >= Date.parse(buffalo.recorded_at), `audit ${audit.recorded_at} ran on the current Buffalo recording ${buffalo.recorded_at}`).toBe(true);
    const report = fs.readFileSync(path.join(AUDIT_REC, 'accept', 'report.md'), 'utf8');
    expect(String((load(report.match(/^---\n([\s\S]*?)\n---/)![1]!) as { verdict: string }).verdict)).toBe('pass');
  });

  test('[spas-c1] a local segment row typed INDUSTRY fails check-page-plan with UNMAPPED_IA_PAGE; typed SERVICE it passes and the writer maps it to service-page (segment-pages-are-services criterion 1)', () => {
    const route = '/commercial/restaurants';
    const segment = (type: string, role: string): string =>
      withRow('buffalo', `segment-${type}`, `├── 🔧 Restaurant Pest Control | ${route} | ${type} | ${type} | "restaurant pest control"`, { route, page_role: role });
    const service = segment('SERVICE', 'service');
    const passed = checkPlan(service, recordedInputs('buffalo'));
    expect(passed.status, passed.stderr).toBe(0);
    const mapped = run(MAP_UNIT_TYPES, [path.join(service, 'page-plan.yaml'), 'LOCAL']);
    expect(mapped.status, mapped.stderr).toBe(0);
    expect((load(mapped.stdout) as { pages: MappedRow[] }).pages.find((page: MappedRow) => page.route === route)?.unit_type).toBe('service-page');
    const industry = checkPlan(segment('INDUSTRY', 'offering'), recordedInputs('buffalo'));
    expect(industry.status, industry.stderr).toBe(1);
    const lines = problemLines(industry);
    expect(lines, industry.stderr).toHaveLength(1);
    expect(lines[0]).toMatch(/^UNMAPPED_IA_PAGE /);
    expect(lines[0]).toContain(`| INDUSTRY | ${route} | LOCAL`);
  });

  test('[spas-c1] a national plan with an INDUSTRY row passes check-page-plan (segment-pages-are-services criterion 1)', () => {
    const dir = withRow('national', 'industry', '├── 🏭 Schools | /industries/schools | INDUSTRY | INDUSTRY | "payroll for schools"', { route: '/industries/schools', page_role: 'offering' });
    const checked = checkPlan(dir, recordedInputs('national'));
    expect(checked.status, checked.stderr).toBe(0);
  });

  test('[spas-c2] check-page-plan takes e-commerce scope from facts/market.yaml ecommerce_model: an INDUSTRY row is refused, a COLLECTION row passes (segment-pages-are-services criterion 2)', () => {
    const route = '/for/restaurants';
    const row = (type: string): string =>
      withRow('ecommerce', `segment-${type}`, `├── 📦 Tea for Restaurants | ${route} | ${type} | ${type} | "tea for restaurants"`, { route, page_role: 'offering' });
    const collection = checkPlan(row('COLLECTION'), recordedInputs('ecommerce'));
    expect(collection.status, collection.stderr).toBe(0);
    const industry = checkPlan(row('INDUSTRY'), recordedInputs('ecommerce'));
    expect(industry.status, industry.stderr).toBe(1);
    const lines = problemLines(industry);
    expect(lines, industry.stderr).toHaveLength(1);
    expect(lines[0]).toMatch(/^UNMAPPED_IA_PAGE /);
    expect(lines[0]).toContain(`| INDUSTRY | ${route} | ECOMMERCE`);
  });

  test('[spas-c2] a local plan reads ecommerce_model presence as the e-commerce addon: a PRODUCT row passes with the key and is refused without it (segment-pages-are-services criterion 2)', () => {
    const route = '/products/bait-station-kit';
    const dir = withRow('buffalo', 'product', `├── 🛒 Bait Station Kit | ${route} | PRODUCT | PRODUCT | "bait station kit"`, { route, page_role: 'offering' });
    const business = tempDir('ia-business-ecommerce');
    fs.cpSync(CASES.buffalo.business, business, { recursive: true });
    const marketFile = path.join(business, 'facts', 'market.yaml');
    fs.writeFileSync(marketFile, dump({ ...readYaml<{ regions: string[] }>(marketFile), ecommerce_model: 'DTC' }));
    const withKey = checkPlan(dir, { ...recordedInputs('buffalo'), business });
    expect(withKey.status, withKey.stderr).toBe(0);
    const withoutKey = checkPlan(dir, recordedInputs('buffalo'));
    expect(withoutKey.status, withoutKey.stderr).toBe(1);
    const lines = problemLines(withoutKey);
    expect(lines, withoutKey.stderr).toHaveLength(1);
    expect(lines[0]).toMatch(/^UNMAPPED_IA_PAGE /);
    expect(lines[0]).toContain(`| PRODUCT | ${route} | LOCAL`);
  });

  test('[spas-c2] a national plan with an e-commerce addon accepts both its INDUSTRY pages and a PRODUCT row', () => {
    const route = '/products/payroll-handbook';
    const dir = withRow('national', 'product', `├── 🛒 Payroll Handbook | ${route} | PRODUCT | PRODUCT | "payroll handbook"`, { route, page_role: 'offering' });
    const inputs: IaInputs = recordedInputs('national');
    const business: string = tempDir('ia-national-addon');
    fs.cpSync(inputs.business, business, { recursive: true });
    const marketFile: string = path.join(business, 'facts', 'market.yaml');
    fs.writeFileSync(marketFile, dump({ ...readYaml<{ business_model: string }>(marketFile), ecommerce_model: 'DTC' }));
    const checked: Run = checkPlan(dir, { ...inputs, business });
    expect(checked.status, checked.stderr).toBe(0);
  });

  test('[ia-c13] stage 4 is listed as real (criterion 13)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages[3]).toMatchObject({ n: 4, name: 'IA tree and plan', mode: 'real' });
  });

  test('[omk-c4] Buffalo: plan-pages prints the main keywords, one cell per place page in page order and one geo cell per geo page [mr-c6]', () => {
    const phrases = readYaml<Phrases>(phrasesOf('buffalo'));
    expect(phrases.homepage).toEqual({ term: MAIN_TERM });
    expect(phrases.market_regions).toEqual([
      { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true }
    ]);
    const selection = selectionOf(planPages(recordedInputs('buffalo')), 'buffalo');
    expect(selection.main_keywords).toEqual(BUFFALO_MAIN_KEYWORDS);
    const main = new Map(BUFFALO_MAIN_KEYWORDS.map((entry: ServiceTerm): [string, string] => [entry.service, entry.term]));
    const cityOf = new Map(Object.values(OFFICE_CITY).map((city: string): [string, string] => [slug(city), city]));
    // Three office cities, so `/` is no office landing; the first market region covers every office, so `/` and the hubs carry it.
    const expected = phrases.pages.map((page: Page) => {
      const [kind, first, second] = page.page.split('/');
      const keyword =
        kind === 'home' ? REGION_PHRASE
        : kind === 'service' ? `${main.get(first!)!} western new york`
        : second === undefined ? `${MAIN_TERM} ${cityOf.get(first!)!}`
        : `${main.get(second)!} ${cityOf.get(first!)!}`;
      return { page: page.page, keyword };
    });
    expect(selection.cells).toEqual(expected);
    for (const cell of [
      { page: 'home', keyword: 'pest control western new york' },
      { page: 'city/niagara-falls', keyword: 'pest control niagara falls' },
      { page: 'city/sanborn/rodents', keyword: 'rodent exterminator sanborn' },
      { page: 'service/bees', keyword: 'bee exterminator western new york' }
    ]) expect(selection.cells).toContainEqual(cell);
    expect(selection.geo_cells).toEqual(selection.geo_pages.map((row: GeoPage) => ({ office: row.office, area: row.area, keyword: `${MAIN_TERM} ${row.area.toLowerCase()}` })));
    expect(selection.geo_cells).toContainEqual({ office: 'buffalo-ny', area: 'North Buffalo', keyword: 'pest control north buffalo' });
  });

  test('[omk-c4][mr-c6] hand fixture: / and the hubs carry the first market region when covers_all, office pages the city; partial or absent market_regions print the bare term; a homepage term naming the region is not doubled; one office city prints no / cell', () => {
    const services: HandService[] = [{ service: 'ants' }, { service: 'bees' }];
    const covering: MarketRegionPhrase = { name: 'Western New York', phrase: 'pest control western new york', volume: null, covers_all: true };
    const bare = selectionOf(planPages(handInputs(services, [], [], [covering])), 'bare term with region');
    expect(bare.main_keywords).toEqual([{ service: 'ants', term: 'ants exterminator' }, { service: 'bees', term: 'bees exterminator' }]);
    expect(bare.cells).toEqual([
      { page: 'home', keyword: 'pest control western new york' },
      { page: 'city/alpha', keyword: 'pest control alpha' },
      { page: 'city/alpha/ants', keyword: 'ants exterminator alpha' },
      { page: 'city/alpha/bees', keyword: 'bees exterminator alpha' },
      { page: 'city/beta', keyword: 'pest control beta' },
      { page: 'city/beta/ants', keyword: 'ants exterminator beta' },
      { page: 'city/beta/bees', keyword: 'bees exterminator beta' },
      { page: 'service/ants', keyword: 'ants exterminator western new york' },
      { page: 'service/bees', keyword: 'bees exterminator western new york' }
    ]);
    expect(bare.geo_cells).toEqual([]);

    // No full-cover region: the region list is the rank, and the cells print the bare terms.
    const partials: MarketRegionPhrase[] = [
      { name: 'North Towns', phrase: 'pest control north towns', volume: 40, covers_all: false },
      { name: 'South Towns', phrase: 'pest control south towns', volume: 10, covers_all: false }
    ];
    const partial = selectionOf(planPages(handInputs(services, [], [], partials)), 'partial regions');
    expect(partial.cells).toContainEqual({ page: 'home', keyword: MAIN_TERM });
    expect(partial.cells).toContainEqual({ page: 'service/ants', keyword: 'ants exterminator' });

    // Only the first entry is read: a leading partial entry keeps the bare terms even when a covering one follows.
    const mixed = selectionOf(planPages(handInputs(services, [], [], [...partials, covering])), 'partial first');
    expect(mixed.cells).toContainEqual({ page: 'home', keyword: MAIN_TERM });
    expect(mixed.cells).toContainEqual({ page: 'service/bees', keyword: 'bees exterminator' });

    // Absent market_regions prints the bare terms.
    const none = selectionOf(planPages(handInputs(services, [])), 'no market_regions');
    expect(none.cells).toContainEqual({ page: 'home', keyword: MAIN_TERM });
    expect(none.cells).toContainEqual({ page: 'service/ants', keyword: 'ants exterminator' });

    // A homepage term already naming the region is not doubled.
    const phrased = selectionOf(planPages(handInputs(services, [], [], [covering], REGION_PHRASE)), 'region phrase');
    expect(phrased.cells).toContainEqual({ page: 'home', keyword: REGION_PHRASE });
    expect(phrased.cells).toContainEqual({ page: 'service/ants', keyword: 'ants exterminator western new york' });

    // One office city: `/` is the office landing, so only the city/<city> cell is printed for it.
    const source: IaInputs = recordedInputs('buffalo');
    const phrases: Phrases = readYaml<Phrases>(source.phrases);
    const office: OfficePhrases = phrases.offices.find((entry: OfficePhrases) => entry.office === 'buffalo-ny')!;
    const pages: string[] = ['home', 'city/buffalo', 'city/buffalo/ants'];
    const inputs: IaInputs = { ...source, phrases: path.join(tempDir('omk-single-city'), 'phrases.yaml') };
    fs.writeFileSync(inputs.phrases, dump({
      ...phrases,
      offices: [{ ...office, services: office.services.filter((entry: ServicePhrase) => entry.service === 'ants') }],
      main_keywords: (phrases.main_keywords ?? []).filter((entry: ServiceTerm) => entry.service === 'ants'),
      pages: phrases.pages.filter((entry: Page) => pages.includes(entry.page)),
      geo_areas: phrases.geo_areas.filter((entry: PlanGeo) => entry.office === office.office)
    }));
    const single = selectionOf(planPages(inputs), 'one office city');
    expect(single.cells).toEqual([
      { page: 'city/buffalo', keyword: 'pest control buffalo' },
      { page: 'city/buffalo/ants', keyword: 'ant exterminator buffalo' }
    ]);
  });
});

// ---------- geo-service-pages: a geo_service entry under its office's geo_area ----------

describe('[gsp-c1] check-page-plan validates a geo_service entry against its office and geo_area (geo-service-pages criterion 1)', () => {
  const LANDING = '/locations/buffalo-ny';
  const GEO_SERVICE = '/locations/buffalo-ny/alden/bed-bugs';
  const row = (route: string): string => `│   │   └── 🔧 Bed Bug Exterminator in Alden | ${route} | SERVICE-AREA-COMBO | SERVICE-AREA-COMBO | "bed bug exterminator alden"`;
  const geoService = (over: Partial<PlanEntry> = {}): PlanEntry => ({
    route: GEO_SERVICE, page_role: 'geo_service', office: 'buffalo-ny', area: 'Alden', services: ['bed-bugs'], parent: { route: LANDING }, ...over
  });
  const planIn = (dir: string): PlanEntry[] => readYaml<PagePlan>(path.join(dir, 'page-plan.yaml')).routes;
  // The problem codes check-page-plan prints for one route.
  const codesAt = (result: Run, route: string): string[] =>
    [...new Set(problemLines(result).filter((line: string) => line.split(' ')[1]?.replace(/:$/, '') === route).map((line: string) => line.split(' ')[0]!))].sort();
  const checked = (dir: string): Run => checkPlan(dir, recordedInputs('buffalo'));

  test('passes a geo_service entry carrying no reads on its office and service', () => {
    const dir = withRow('buffalo', 'gsp-pass', row(GEO_SERVICE), geoService());
    const result = checked(dir);
    expect(result.status, result.stderr).toBe(0);
  });

  test('passes a geo_service entry on a merged city-service route: its one service is one of the route\'s two services', () => {
    const inputs = handInputs([{ service: 'ants' }, { service: 'bees' }], [...mergeAt('alpha-ny', 'ants', 'bees'), ...mergeAt('beta-ny', 'ants', 'bees')], [{ office: 'alpha-ny', area: 'Kenmore' }]);
    writeLocalFacts(inputs, [{ place: 'Kenmore', location: 'alpha-ny', entries: 2 }]);
    fs.writeFileSync(path.join(inputs.business, 'facts', 'gbp-profiles.yaml'), dump({ offices: (Object.keys(HAND_OFFICES) as ('alpha-ny' | 'beta-ny')[]).map((office) => ({ name: office, place_id: `place-${office}`, phone: null, primary_category: 'Pest control service', secondary_categories: [], office_type: 'plb', read_place: HAND_OFFICES[office].place })) }));
    expect(pairOf(selectionOf(planPages(inputs), 'merged lender selection'), 'ants', 'bees').decision, 'the hand pair merges').toBe('merge');
    const report = readYaml<ReadsReport>(path.join(inputs.competition, 'report.yaml'));
    const readId = (page: string): string => report.reads.find((entry) => entry.pages.includes(page))!.id;
    const cityReads = (city: string): string[] => [readId(`city/${city}/ants`), readId(`city/${city}/bees`)];
    const routes: PlanEntry[] = [
      { route: '/', page_role: 'home', pages: ['home'], services: [], reads: [readId('home')] },
      ...['alpha', 'beta'].flatMap((city: string): PlanEntry[] => [
        { route: `/locations/${city}`, page_role: 'gbp_landing_page', pages: [`city/${city}`], reads: [readId(`city/${city}`)], offices: [{ office: `${city}-ny`, office_type: 'plb' }], locks: [] },
        { route: `/ants-bees/${city}-ny`, page_role: 'city_service', pages: [`city/${city}/ants`, `city/${city}/bees`], services: ['ants', 'bees'], reads: cityReads(city) }
      ]),
      { route: '/locations/alpha/kenmore', page_role: 'geo_area', office: 'alpha-ny', area: 'Kenmore', parent: { route: '/locations/alpha' } },
      { route: '/locations/alpha/kenmore/bees', page_role: 'geo_service', office: 'alpha-ny', area: 'Kenmore', services: ['bees'], parent: { route: '/locations/alpha' } },
      { route: '/ants-bees', page_role: 'service', pages: ['service/ants', 'service/bees'], services: ['ants', 'bees'], reads: [] }
    ];
    const tree = [
      `🏠 Home | / | HOME | CUSTOM | "${MAIN_TERM}"`,
      `├── 📍 alpha | /locations/alpha | LOCATION | LOCATION | "${MAIN_TERM} alpha"`,
      '│   ├── 🔧 Ant and Bee Exterminator in alpha | /ants-bees/alpha-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator alpha"',
      `│   └── 📍 Kenmore | /locations/alpha/kenmore | SERVICE-AREA | SERVICE-AREA | "${MAIN_TERM} kenmore"`,
      '│       └── 🔧 Bee Exterminator in Kenmore | /locations/alpha/kenmore/bees | SERVICE-AREA-COMBO | SERVICE-AREA-COMBO | "bee exterminator kenmore"',
      `├── 📍 beta | /locations/beta | LOCATION | LOCATION | "${MAIN_TERM} beta"`,
      '│   └── 🔧 Ant and Bee Exterminator in beta | /ants-bees/beta-ny | SERVICE-LOCATION | SERVICE-LOCATION | "ant exterminator beta"',
      '└── 🔧 Ant and Bee Exterminator | /ants-bees | SERVICE | SERVICE | "ant exterminator"'
    ];
    const dir = tempDir('gsp-merged-lender');
    fs.writeFileSync(path.join(dir, 'ia.md'), `---\nskill: arch-create-ia\nbusiness-type: PLB\nstatus: draft\nproject: gsp-merged\n---\n\n# gsp-merged\n\n## Page Hierarchy\n\n\`\`\`\n${tree.join('\n')}\n\`\`\`\n\n## Handoff Notes\n\n### Decisions\n\n- ants + bees merge: three shared real-competitor pages in Alpha and Beta\n- Bee Exterminator in Kenmore (/locations/alpha/kenmore/bees): asked for by business/locations/alpha-ny/geo-services.md\n\n### Open\n\n- none\n`);
    fs.writeFileSync(path.join(dir, 'navigation.md'), '# gsp-merged navigation\n\n## Footer Navigation\n\n| Company |\n|---------|\n');
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes }));
    stampPlanIn(dir, inputs.phrases);
    const result = checkPlan(dir, inputs);
    expect(result.status, result.stderr).toBe(0);
  });

  test('geo-reads-leave-ia-plan criterion 1: a geo_service entry carrying reads is refused as READS_MISMATCH naming the route, reads: [] included, and a non-geo entry with wrong reads is still refused as before', () => {
    // The stamp drops reads on geo entries, so every reads key the check sees on one is unstamped: write them after stampPlanIn.
    const withReads = (label: string, reads: string[]): Run => {
      const dir = withRow('buffalo', label, row(GEO_SERVICE), geoService());
      const planFile = path.join(dir, 'page-plan.yaml');
      const plan = readYaml<PagePlan>(planFile);
      fs.writeFileSync(planFile, dump({ routes: plan.routes.map((entry: PlanEntry) => (entry.route === GEO_SERVICE ? { ...entry, reads } : entry)) }));
      return checked(dir);
    };
    const own = withReads('gsp-reads-own', ['/bed-bugs/buffalo-ny'].flatMap((route) => readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes.find((entry: PlanEntry) => entry.route === route)!.reads!));
    expect(own.status, own.stderr).toBe(1);
    expect(codesAt(own, GEO_SERVICE), own.stderr).toEqual(['READS_MISMATCH']);
    const empty = withReads('gsp-reads-empty', []);
    expect(empty.status, empty.stderr).toBe(1);
    expect(codesAt(empty, GEO_SERVICE), empty.stderr).toEqual(['READS_MISMATCH']);
    const geoArea = withRow('buffalo', 'grl-geo-area-reads', row(GEO_SERVICE), geoService());
    const areaPlanFile = path.join(geoArea, 'page-plan.yaml');
    const areaPlan = readYaml<PagePlan>(areaPlanFile);
    const alden = '/locations/buffalo-ny/alden';
    fs.writeFileSync(areaPlanFile, dump({ routes: areaPlan.routes.map((entry: PlanEntry) => (entry.route === alden ? { ...entry, reads: [] } : entry)) }));
    const areaResult = checked(geoArea);
    expect(areaResult.status, areaResult.stderr).toBe(1);
    expect(codesAt(areaResult, alden), areaResult.stderr).toEqual(['READS_MISMATCH']);
    // Non-geo READS_MISMATCH is unchanged: a city service entry with the wrong read is still refused, and the right reads pass.
    const wrong = withRow('buffalo', 'grl-non-geo-reads', row(GEO_SERVICE), geoService());
    const wrongFile = path.join(wrong, 'page-plan.yaml');
    const wrongPlan = readYaml<PagePlan>(wrongFile);
    fs.writeFileSync(wrongFile, dump({ routes: wrongPlan.routes.map((entry: PlanEntry) => (entry.route === '/bed-bugs/buffalo-ny' ? { ...entry, reads: ['buffalo-new-york-united-states--pest-control'] } : entry)) }));
    const wrongResult = checked(wrong);
    expect(wrongResult.status, wrongResult.stderr).toBe(1);
    expect(codesAt(wrongResult, '/bed-bugs/buffalo-ny'), wrongResult.stderr).toEqual(['READS_MISMATCH']);
  });

  test('geo-reads-leave-ia-plan F2: a blank reads: key on a geo entry is refused as READS_MISMATCH naming the route, while a non-geo blank reads: still fails shape validation', () => {
    // A writer's plan can carry a bare `reads:` on a geo entry, which YAML parses as null; the refusal must name the
    // route as READS_MISMATCH like any other geo reads key, not die in shape validation without the route.
    const blank = withRow('buffalo', 'gsp-reads-blank', row(GEO_SERVICE), geoService());
    const blankFile = path.join(blank, 'page-plan.yaml');
    const blankPlan = readYaml<PagePlan>(blankFile);
    fs.writeFileSync(blankFile, dump({ routes: blankPlan.routes.map((entry: PlanEntry) => (entry.route === GEO_SERVICE ? { ...entry, reads: null } as unknown as PlanEntry : entry)) }));
    const blankResult = checked(blank);
    expect(blankResult.status, blankResult.stderr).toBe(1);
    expect(codesAt(blankResult, GEO_SERVICE), blankResult.stderr).toEqual(['READS_MISMATCH']);
    expect(blankResult.stderr).not.toContain('PAGE_PLAN_INVALID');
    const nonGeo = withRow('buffalo', 'gsp-reads-blank-nongeo', row(GEO_SERVICE), geoService());
    const nonGeoFile = path.join(nonGeo, 'page-plan.yaml');
    const nonGeoPlan = readYaml<PagePlan>(nonGeoFile);
    fs.writeFileSync(nonGeoFile, dump({ routes: nonGeoPlan.routes.map((entry: PlanEntry) => (entry.route === '/bed-bugs/buffalo-ny' ? { ...entry, reads: null } as unknown as PlanEntry : entry)) }));
    const nonGeoResult = checked(nonGeo);
    expect(nonGeoResult.status, nonGeoResult.stderr).toBe(1);
    expect(nonGeoResult.stderr).toContain('PAGE_PLAN_INVALID');
  });

  test('fails a geo_service entry whose office and area match no planned geo_area entry', () => {
    const route = '/locations/buffalo-ny/nowhere/bed-bugs';
    const result = checked(withRow('buffalo', 'gsp-no-area', row(route), geoService({ route, area: 'Nowhere' })));
    expect(result.status, result.stderr).toBe(1);
    expect(codesAt(result, route), result.stderr).toEqual(['GEO_SERVICE_AREA']);
  });

  test('requires a town page to name its own office landing as parent', () => {
    const route = '/bed-bugs/alden';
    const wrongOffice = geoService({ route, parent: { route: '/locations/niagara-falls-ny' } });
    const missingParent = geoService({ route, parent: undefined });
    const results = [
      checked(withRow('buffalo', 'gsp-wrong-parent', row(route), wrongOffice)),
      checked(withRow('buffalo', 'gsp-missing-parent', row(route), missingParent))
    ];
    expect(results.map((result: Run) => result.status)).toEqual([1, 1]);
    for (const result of results) expect(codesAt(result, route), result.stderr).toContain('GEO_ROUTE');
  });

  test('fails a route that collides with an existing route: a geo_area route, and another geo_service route', () => {
    const onGeoArea = '/locations/buffalo-ny/alden';
    const geoAreaHit = checked(withRow('buffalo', 'gsp-collide-area', row(onGeoArea), geoService({ route: onGeoArea })));
    expect(geoAreaHit.status, geoAreaHit.stderr).toBe(1);
    expect(codesAt(geoAreaHit, onGeoArea), geoAreaHit.stderr).toContain('ROUTE_TWICE');
    const dir = withRow('buffalo', 'gsp-collide-service', row(GEO_SERVICE), geoService());
    fs.writeFileSync(path.join(dir, 'page-plan.yaml'), dump({ routes: [...planIn(dir), geoService({ services: ['ants'] })] }));
    stampPlanIn(dir, recordedInputs('buffalo').phrases);
    const serviceHit = checked(dir);
    expect(serviceHit.status, serviceHit.stderr).toBe(1);
    expect(codesAt(serviceHit, GEO_SERVICE), serviceHit.stderr).toEqual(['ROUTE_TWICE']);
  });

  test('refuses a duplicate town tree route even when the plan has only one entry', () => {
    const route = '/bed-bugs/alden';
    const original = row(route);
    const duplicate = original.replace('in Alden', 'in Amherst').replace('exterminator alden"', 'exterminator amherst"');
    const dir = withRow('buffalo', 'gsp-collide-tree', original, geoService({ route }));
    const iaFile = path.join(dir, 'ia.md');
    fs.writeFileSync(iaFile, fs.readFileSync(iaFile, 'utf8').replace(original, `${original}\n${duplicate}`));

    const result = checked(dir);
    expect(result.status, result.stderr).toBe(1);
    expect(codesAt(result, route)).toContain('ROUTE_TWICE');
  });
});

// ---------- geo-reads-leave-ia-plan: the IA prose asks for no reads on geo entries ----------

describe('[grl-c3] contracts.md and local-pages.md ask for no reads on geo entries (geo-reads-leave-ia-plan criterion 3)', () => {
  test('the Page Plan key table states geo entries carry no reads and asks for none, and the geo sections ask for none', () => {
    const contracts = fs.readFileSync(path.join(ROOT, '.claude', 'skills', 'arch-create-ia', 'kit', 'contracts.md'), 'utf8');
    const pagePlan = contracts.split(/^## Page Plan\s*$/m)[1]!.split(/^## /m)[0]!;
    expect(pagePlan, 'geo entries carry no reads').toMatch(/geo entries carry no `reads`/);
    expect(pagePlan, 'no geo reads derivation sentence').not.toMatch(/geo_area` entry's `reads`/);
    expect(pagePlan, 'no geo_service reads derivation sentence').not.toMatch(/geo_service` entry's `reads`/);
    const localPages = fs.readFileSync(path.join(ROOT, '.claude', 'skills', 'arch-create-ia', 'subroutines', 'mapping', 'local-pages.md'), 'utf8');
    for (const heading of ['### Geo Pages', '### Geo Service Pages']) {
      const section = localPages.split(heading)[1]!.split(/^###\s/m)[0]!;
      expect(section, `${heading} asks for no reads`).not.toMatch(/^- `reads`/m);
    }
    expect(localPages, 'no office home read instruction').not.toContain('the parent office home read');
    expect(localPages, 'no city service reads instruction').not.toContain("the reads of the office's city service page");
  });
});

// ---------- stage 5: evidence (wireframe-evidence) ----------
//
// The scripts are spawned, never imported, so this file loads while they are missing. Expected values are computed
// here from the saved reads, marks and recordings, never from script output.

const WF_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-create-wireframe');
const WF_SCRIPTS = path.join(WF_SKILL, 'scripts');
const WF_DEFAULTS = path.join(WF_SKILL, 'data', 'wireframe-defaults.json');
const EV_REC = path.join(FIXTURES, 'evidence');
const CP_ENDPOINT = 'on_page/content_parsing/live';
const RAW_FILE = /^(content-parsing-[0-9a-f]{16}|manifest-.+)\.json$/;
const BUFFALO_OFFICE_READS = 11;

type EvCase = 'buffalo' | 'national' | 'ecommerce';
type EvIndex = { id: string; read: string; position: number; mark: string };
type ParseList = { reads: string[]; pages: { id: string; url: string }[]; index: EvIndex[] };
type Digest = {
  id: string;
  headings: { id: string; text: string; level: number; words: number }[];
  excerpt: string;
  flags: { question: boolean; steps: boolean; table: boolean; price: boolean };
  usable: boolean;
};
type ReadCountsFile = { reads: { read: string; usable_page1: number; usable_page2: number; thin: boolean }[] };
type TopicCounts = {
  topic: string;
  usable_page1: number;
  usable_page2: number;
  winners_with: number;
  page2_with: number;
  punished: boolean;
  inconclusive: boolean;
  not_offered: boolean;
};
type CountsFile = { reads: { read: string; topics: TopicCounts[] }[] };
type DefaultKey = 'parse_cap_page1' | 'parse_cap_page2' | 'punish_min_usable_side' | 'punish_page2_share' | 'thin_min_usable_page1' | 'excerpt_chars';
type Defaults = Record<DefaultKey, { value: number; source: string }>;
type Ref = { read: string; position: number; url: string };
type ManifestRow = { fingerprint: string; state: string; task_status?: number };

const EV_CASES: EvCase[] = ['buffalo', 'national', 'ecommerce'];
const DEFAULT_KEYS: DefaultKey[] = ['parse_cap_page1', 'parse_cap_page2', 'punish_min_usable_side', 'punish_page2_share', 'thin_min_usable_page1', 'excerpt_chars'];

const wf = (script: string, args: string[]): Run => run(path.join(WF_SCRIPTS, script), args);
const evOut = (deliverables: string, project: string): string => path.join(deliverables, 'architecture', 'evidence', project);
const evRec = (name: EvCase): string => path.join(EV_REC, name);
const pageId = (url: string): string => fingerprintTask({ url }, CP_ENDPOINT);
const target = (deliverables: string, project: string): string[] => ['--deliverables', deliverables, '--project', project];
const marksOf = (name: EvCase): string => path.join(iaRun(name), 'competitors.yaml');
const writeYaml = (file: string, value: object): void => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, dump(value, { lineWidth: -1, noRefs: true }), 'utf8');
};
const writeDefaults = (dir: string, change: Partial<Record<DefaultKey, number>>): string => {
  const defaults = JSON.parse(fs.readFileSync(WF_DEFAULTS, 'utf8')) as Defaults;
  for (const [key, value] of Object.entries(change) as [DefaultKey, number][]) defaults[key] = { ...defaults[key], value };
  const file = path.join(dir, 'wireframe-defaults.json');
  fs.writeFileSync(file, JSON.stringify(defaults, null, 2), 'utf8');
  return file;
};
const buildParseList = (name: EvCase, deliverables: string, project: string = name, extra: string[] = [], marks: string = marksOf(name)): Run =>
  wf('build-parse-list.ts', ['--plan', scopeFile(name), '--competition', readRun(name), '--marks', marks, ...target(deliverables, project), ...extra]);
const buildDigests = (deliverables: string, project: string, extra: string[] = []): Run => wf('build-digests.ts', [...target(deliverables, project), ...extra]);
const countTopics = (deliverables: string, project: string, topics: string, business: string, route: string, extra: string[] = []): Run =>
  wf('count-topics.ts', [...target(deliverables, project), '--topics', topics, '--business', business, '--route', route, ...extra]);
const keysDeep = (value: unknown): string[] =>
  Array.isArray(value) ? value.flatMap(keysDeep) : value !== null && typeof value === 'object' ? Object.entries(value).flatMap(([key, entry]) => [key, ...keysDeep(entry)]) : [];
const refKey = (ref: { read: string; position: number }): string => `${ref.read}#${ref.position}`;
const omittedOf = (stdout: string): string[] =>
  stdout
    .split('\n')
    .flatMap((line: string) => {
      const match = /^OMITTED (\S+) position (\d+) (\S+)$/.exec(line.trim());
      return match === null ? [] : [`${match[1]}#${match[2]} ${match[3]}`];
    })
    .sort();
const thinOf = (stdout: string): string[] => stdout.split('\n').flatMap((line: string) => /^THIN (\S+)/.exec(line.trim())?.slice(1, 2) ?? []).sort();

// Per read and side, the first `cap` results marked competitor, from the saved reads and marks of the scope's reads.
function expectedParse(name: EvCase, cap1 = 8, cap2 = 8): { reads: string[]; refs: Ref[]; omitted: Ref[] } {
  const scopeReads = new Set(readYaml<PagePlan>(scopeFile(name)).routes.flatMap((entry: PlanEntry) => entry.reads ?? []));
  const classes = new Map(readYaml<Marks>(marksOf(name)).marks.map((mark: Mark) => [refKey(mark), mark.class]));
  const reads = readYaml<ReadsReport>(path.join(readRun(name), 'report.yaml')).reads.filter((entry) => entry.status === 'ok' && scopeReads.has(entry.id));
  const sides = reads.map((entry) => {
    const saved = readYaml<SavedRead>(path.join(readRun(name), entry.file));
    const competitors = (page: 1 | 2): Ref[] =>
      saved.results
        .filter((result: SavedResult) => result.page === page && classes.get(refKey({ read: entry.id, position: result.position })) === 'competitor')
        .map((result: SavedResult): Ref => ({ read: entry.id, position: result.position, url: `https://${result.host}${result.path}` }));
    return { p1: competitors(1), p2: competitors(2) };
  });
  return {
    reads: reads.map((entry) => entry.id),
    refs: sides.flatMap((side) => [...side.p1.slice(0, cap1), ...side.p2.slice(0, cap2)]),
    omitted: sides.flatMap((side) => [...side.p1.slice(cap1), ...side.p2.slice(cap2)])
  };
}

// Copies a case's committed responses and manifests into a fresh evidence folder and builds its parse list there.
function stageEvidence(name: EvCase, deliverables: string, project: string = name): string {
  const out = evOut(deliverables, project);
  fs.mkdirSync(out, { recursive: true });
  for (const file of fs.readdirSync(evRec(name)).filter((entry: string) => RAW_FILE.test(entry))) fs.copyFileSync(path.join(evRec(name), file), path.join(out, file));
  const listed = buildParseList(name, deliverables, project);
  expect(listed.status, `${name} parse list: ${listed.stderr}`).toBe(0);
  return out;
}

// Usable pages per read and side, joined here from the parse list index and the digests.
function usableSides(list: ParseList, digests: Digest[]): Map<string, { p1: number; p2: number }> {
  const usable = new Set(digests.filter((digest: Digest) => digest.usable).map((digest: Digest) => digest.id));
  return new Map(
    list.reads.map((read: string) => {
      const count = (inSide: (position: number) => boolean): number =>
        new Set(list.index.filter((entry: EvIndex) => entry.read === read && inSide(entry.position) && usable.has(entry.id)).map((entry: EvIndex) => entry.id)).size;
      return [read, { p1: count((position: number) => position <= 10), p2: count((position: number) => position > 10) }];
    })
  );
}

// ---------- hand inputs for the counts (criterion 4) ----------

const HAND_READS = { a: 'hand-a', b: 'hand-b' } as const;
// [name, read, position, usable]; b1 is page 2 of read A and page 1 of read B.
const HAND_PAGES: [string, string, number, boolean][] = [
  ['a1', 'hand-a', 1, true], ['a2', 'hand-a', 2, true], ['a3', 'hand-a', 3, true], ['a4', 'hand-a', 4, true], ['a5', 'hand-a', 5, true], ['au', 'hand-a', 6, false],
  ['b1', 'hand-a', 11, true], ['b2', 'hand-a', 12, true], ['b3', 'hand-a', 13, true], ['b4', 'hand-a', 14, true], ['b5', 'hand-a', 15, true], ['bu', 'hand-a', 16, false],
  ['c1', 'hand-b', 1, true], ['c2', 'hand-b', 2, true], ['c3', 'hand-b', 3, true], ['b1', 'hand-b', 4, true],
  ['d1', 'hand-b', 11, true], ['d2', 'hand-b', 12, true], ['d3', 'hand-b', 13, true], ['d4', 'hand-b', 14, true], ['d5', 'hand-b', 15, true]
];
const handUrl = (name: string): string => `https://hand.example/${name}`;
const handHeading = (name: string): string => `${pageId(handUrl(name))}.1`;
type HandTopic = { read: string; topic: string; service?: string; heading_ids: string[] };
const handTopic = (read: string, topic: string, pages: string[], service?: string): HandTopic => ({
  read,
  topic,
  ...(service === undefined ? {} : { service }),
  heading_ids: pages.map(handHeading)
});
const HAND_GOOD: HandTopic[] = [
  handTopic(HAND_READS.a, 'pricing', ['b1', 'b2', 'b3', 'au', 'bu']),
  handTopic(HAND_READS.a, 'guarantee', ['a1', 'b1', 'b2', 'b3', 'b4', 'b5']),
  handTopic(HAND_READS.a, 'same-day', ['b1', 'b2']),
  handTopic(HAND_READS.a, 'termites', ['b4'], 'termite control'),
  handTopic(HAND_READS.a, 'bedbug heat', ['b4'], 'bedbug'),
  handTopic(HAND_READS.a, 'tick spray', ['b5'], 'ticks'),
  handTopic(HAND_READS.a, 'bed bug info', ['b5'], 'Bed Bugs'),
  handTopic(HAND_READS.a, 'faq', ['a2']),
  handTopic(HAND_READS.b, 'pricing', ['b1'])
];
const handCounts = (topic: string, u1: number, u2: number, winners: number, page2: number, flags: Partial<Pick<TopicCounts, 'punished' | 'inconclusive' | 'not_offered'>> = {}): TopicCounts => ({
  topic,
  usable_page1: u1,
  usable_page2: u2,
  winners_with: winners,
  page2_with: page2,
  punished: flags.punished ?? false,
  inconclusive: flags.inconclusive ?? false,
  not_offered: flags.not_offered ?? false
});

// Writes the hand parse list, digests and business folder; returns the paths count-topics needs.
function handEvidence(label: string): { deliverables: string; business: string; topics: (entries: object[]) => string } {
  const deliverables = tempDir(label);
  const out = evOut(deliverables, 'hand');
  const names = [...new Set(HAND_PAGES.map(([name]) => name))];
  const usable = new Map(HAND_PAGES.map(([name, , , ok]) => [name, ok]));
  writeYaml(path.join(out, 'parse-list.yaml'), {
    reads: [HAND_READS.a, HAND_READS.b],
    pages: names.map((name: string) => ({ id: pageId(handUrl(name)), url: handUrl(name) })),
    index: HAND_PAGES.map(([name, read, position]) => ({ id: pageId(handUrl(name)), read, position, mark: 'competitor' }))
  });
  const digests: Digest[] = names
    .map((name: string): Digest => ({
      id: pageId(handUrl(name)),
      headings: [{ id: handHeading(name), text: `Heading of ${name}`, level: 2, words: usable.get(name) ? 40 : 0 }],
      excerpt: usable.get(name) ? `Text of ${name}.` : '',
      flags: { question: false, steps: false, table: false, price: false },
      usable: usable.get(name)!
    }))
    .sort((x: Digest, y: Digest) => x.id.localeCompare(y.id));
  writeYaml(path.join(out, 'digests.yaml'), { digests });
  const business = path.join(deliverables, 'business');
  fs.mkdirSync(path.join(business, 'services'), { recursive: true });
  fs.writeFileSync(path.join(business, 'services', 'bed-bugs.md'), '# Bed Bugs\n', 'utf8');
  fs.writeFileSync(path.join(business, 'services', 'mice.md'), '# Mice\n', 'utf8');
  writeYaml(path.join(business, 'facts', 'services.yaml'), { never_page: ['ticks'], aliases: { 'bed-bugs': ['bedbug'] } });
  let maps = 0;
  return {
    deliverables,
    business,
    topics: (entries: object[]): string => {
      maps += 1;
      const file = path.join(deliverables, `topic-map-${maps}.yaml`);
      writeYaml(file, { topics: entries });
      return file;
    }
  };
}
const countsOf = (deliverables: string): CountsFile => readYaml<CountsFile>(path.join(evOut(deliverables, 'hand'), 'counts.yaml'));
const topicOf = (counts: CountsFile, read: string, topic: string): TopicCounts | undefined =>
  counts.reads.find((entry) => entry.read === read)?.topics.find((entry: TopicCounts) => entry.topic === topic);

describe('stage 5: evidence', () => {
  test('[we-c1] the Buffalo parse list holds each read\'s marked competitors per side up to the cap, each URL once with every reference, and logs the omitted ranks (criterion 1)', () => {
    const deliverables = tempDir('ev-c1');
    const result = buildParseList('buffalo', deliverables);
    expect(result.status, result.stderr).toBe(0);
    const out = evOut(deliverables, 'buffalo');
    const list = readYaml<ParseList>(path.join(out, 'parse-list.yaml'));
    const expected = expectedParse('buffalo');
    expect(expected.reads).toHaveLength(BUFFALO_OFFICE_READS);
    expect(expected.refs).toHaveLength(readYaml<ParseList>(path.join(evRec('buffalo'), 'parse-list.yaml')).index.length);
    expect(list.reads).toEqual(expected.reads);
    const urls = [...new Set(expected.refs.map((ref: Ref) => ref.url))].sort();
    expect(urls.length, 'Buffalo reads share pages').toBeLessThan(expected.refs.length);
    expect(list.pages.map((page) => page.url).sort(), 'each URL once').toEqual(urls);
    for (const page of list.pages) expect(page.id, page.url).toBe(pageId(page.url));
    const urlOf = new Map(list.pages.map((page) => [page.id, page.url]));
    const refs = (entries: Ref[]): string[] => entries.map((ref: Ref) => `${refKey(ref)} ${ref.url}`).sort();
    expect(refs(list.index.map((entry: EvIndex) => ({ read: entry.read, position: entry.position, url: urlOf.get(entry.id)! }))), 'every read and position reference').toEqual(refs(expected.refs));
    expect(list.index.every((entry: EvIndex) => entry.mark === 'competitor')).toBe(true);
    const mouse = 'buffalo-new-york-united-states--mouse-exterminator-near-me';
    const mouseIndex = list.index.filter((entry: EvIndex) => entry.read === mouse);
    expect(mouseIndex.filter((entry: EvIndex) => entry.position > 10), 'page-2 cap').toHaveLength(8);
    expect(mouseIndex.filter((entry: EvIndex) => entry.position <= 10), 'page 1 untouched by the page-2 cap').toHaveLength(expected.refs.filter((ref: Ref) => ref.read === mouse && ref.position <= 10).length);
    const tasks = JSON.parse(fs.readFileSync(path.join(out, 'content-parsing-tasks.json'), 'utf8')) as { url: string }[];
    expect(tasks).toEqual(list.pages.map((page) => ({ url: page.url })));
    expect(expected.omitted.map((ref: Ref) => ref.read)).toEqual([mouse]);
    expect(omittedOf(result.stdout), 'run log names the omitted ranks').toEqual(refs(expected.omitted));
    expect(list).toEqual(readYaml<ParseList>(path.join(evRec('buffalo'), 'parse-list.yaml')));
    expect(tasks).toEqual(JSON.parse(fs.readFileSync(path.join(evRec('buffalo'), 'content-parsing-tasks.json'), 'utf8')));
  });

  test('geo-reads-leave-ia-plan F3: build-parse-list refuses a blank reads: key on a geo entry as PAGE_PLAN_INVALID and writes nothing', () => {
    // A writer's or editor's bare `reads:` (YAML null) on a geo row reaches build-parse-list.ts through its documented
    // --plan input; the shared plan parser stays strict for every consumer but the IA checker, which names the route.
    const dir = tempDir('ev-grl-f3');
    const scope = readYaml<PagePlan>(scopeFile('buffalo'));
    const alden = '/locations/buffalo-ny/alden';
    const planFile = path.join(dir, 'scope.yaml');
    writeYaml(planFile, { routes: scope.routes.map((entry: PlanEntry) => (entry.route === alden ? ({ ...entry, reads: null } as unknown as PlanEntry) : entry)) });
    const deliverables = tempDir('ev-grl-f3-out');
    const result = wf('build-parse-list.ts', ['--plan', planFile, '--competition', readRun('buffalo'), '--marks', marksOf('buffalo'), ...target(deliverables, 'buffalo')]);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('PAGE_PLAN_INVALID');
    const out = evOut(deliverables, 'buffalo');
    expect(fs.existsSync(out) ? fs.readdirSync(out) : [], 'no file written').toEqual([]);
  });

  test('[we-c2] a read with an unmarked saved position is refused naming the read, and nothing is written (criterion 2)', () => {
    const deliverables = tempDir('ev-c2');
    const read = 'buffalo-new-york-united-states--ant-exterminator';
    const marks = readYaml<Marks>(marksOf('buffalo')).marks;
    const dropped = marks.find((mark: Mark) => mark.read === read && mark.position > 10)!;
    const file = path.join(deliverables, 'competitors.yaml');
    writeYaml(file, { marks: marks.filter((mark: Mark) => mark !== dropped) });
    const result = buildParseList('buffalo', deliverables, 'buffalo', [], file);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('MARKS_INVALID');
    expect(result.stderr).toContain(`${read}#${dropped.position}`);
    const out = evOut(deliverables, 'buffalo');
    expect(fs.existsSync(out) ? fs.readdirSync(out) : [], 'no file written').toEqual([]);
  });

  test('[we-c3] the recorded Buffalo responses replay at $0 and give digests with the listed fields, opaque sorted ids and no rank (criterion 3)', () => {
    const deliverables = tempDir('ev-c3');
    const out = stageEvidence('buffalo', deliverables);
    const list = readYaml<ParseList>(path.join(out, 'parse-list.yaml'));
    const rows = fs
      .readdirSync(evRec('buffalo'))
      .filter((file: string) => file.startsWith('manifest-'))
      .flatMap((file: string) => (JSON.parse(fs.readFileSync(path.join(evRec('buffalo'), file), 'utf8')) as { tasks: ManifestRow[] }).tasks);
    const answered = rows.filter((row: ManifestRow) => row.state === 'answered').map((row: ManifestRow) => row.fingerprint);
    const vendorFailed = rows.filter((row: ManifestRow) => row.state === 'failed' && row.task_status !== undefined).map((row: ManifestRow) => row.fingerprint);
    expect(new Set(answered).size, 'each page answered once').toBe(answered.length);
    expect([...new Set([...answered, ...vendorFailed])].sort(), 'the recording covers the parse list').toEqual(list.pages.map((page) => page.id).sort());

    const replay = tempDir('ev-c3-replay');
    fs.copyFileSync(path.join(out, 'content-parsing-tasks.json'), path.join(replay, 'content-parsing-tasks.json'));
    for (const id of answered) fs.copyFileSync(path.join(out, `content-parsing-${id}.json`), path.join(replay, `content-parsing-${id}.json`));
    const fetched = spawnSync(
      'bun',
      [path.join(ROOT, 'integrations', '_runner.ts'), 'dataforseo', 'content-parsing', '--input', path.join(replay, 'content-parsing-tasks.json'), '--out', replay, '--max-cost', '0.01'],
      { cwd: ROOT, encoding: 'utf8', env: { ...process.env, DATAFORSEO_LOGIN: 'replay', DATAFORSEO_PASSWORD: 'replay' } }
    );
    if (vendorFailed.length === 0) {
      expect(fetched.status, fetched.stderr).toBe(0);
      expect(JSON.parse(fetched.stdout) as { reused: number; answered: number; spent: number }).toMatchObject({ reused: list.pages.length, answered: 0, spent: 0 });
    }

    const result = buildDigests(deliverables, 'buffalo');
    expect(result.status, result.stderr).toBe(0);
    const digests = readYaml<{ digests: Digest[] }>(path.join(out, 'digests.yaml')).digests;
    expect(digests.map((digest: Digest) => digest.id), 'one digest per page, sorted by id').toEqual(list.pages.map((page) => page.id).sort());
    const excerptChars = (JSON.parse(fs.readFileSync(WF_DEFAULTS, 'utf8')) as Defaults).excerpt_chars.value;
    for (const digest of digests) {
      expect(Object.keys(digest).sort()).toEqual(['excerpt', 'flags', 'headings', 'id', 'usable']);
      expect(Object.keys(digest.flags).sort()).toEqual(['price', 'question', 'steps', 'table']);
      for (const heading of digest.headings) {
        expect(Object.keys(heading).sort()).toEqual(['id', 'level', 'text', 'words']);
        expect(heading.id.startsWith(`${digest.id}.`), heading.id).toBe(true);
      }
      expect(digest.excerpt.length).toBeLessThanOrEqual(excerptChars);
    }
    expect(digests.some((digest: Digest) => digest.usable)).toBe(true);
    const leaked = keysDeep(digests).filter((key: string) => ['position', 'mark', 'read'].includes(key));
    expect(leaked, 'no rank or mark in the model-read digest').toEqual([]);
    expect(digests).toEqual(readYaml<{ digests: Digest[] }>(path.join(evRec('buffalo'), 'digests.yaml')).digests);
    const reads = readYaml<ReadCountsFile>(path.join(out, 'reads.yaml')).reads;
    const sides = usableSides(list, digests);
    expect(reads.map((entry) => [entry.read, entry.usable_page1, entry.usable_page2])).toEqual(list.reads.map((read: string) => [read, sides.get(read)!.p1, sides.get(read)!.p2]));
    expect(reads).toEqual(readYaml<ReadCountsFile>(path.join(evRec('buffalo'), 'reads.yaml')).reads);
  });

  test('[we-c3a] a page whose parse holds no main content is not usable, a vendor-failed page is not usable, and a missing response is refused (criterion 3)', () => {
    const recorded = readYaml<{ digests: Digest[] }>(path.join(evRec('buffalo'), 'digests.yaml')).digests;
    const source = recorded.find((digest: Digest) => digest.usable)!;
    const body = JSON.parse(fs.readFileSync(path.join(evRec('buffalo'), `content-parsing-${source.id}.json`), 'utf8')) as {
      tasks: { result: { items: { page_content: { main_topic: unknown[] } }[] | null }[] }[];
    };
    const noMain = structuredClone(body);
    noMain.tasks[0]!.result[0]!.items![0]!.page_content.main_topic = [];
    const noItems = structuredClone(body);
    noItems.tasks[0]!.result[0]!.items = null;
    const pages = { control: handUrl('control'), noMain: handUrl('no-main'), noItems: handUrl('no-items'), failed: handUrl('vendor-failed'), missing: handUrl('missing') };
    const stage = (label: string, urls: string[]): { deliverables: string; out: string } => {
      const deliverables = tempDir(label);
      const out = evOut(deliverables, 'hand');
      writeYaml(path.join(out, 'parse-list.yaml'), {
        reads: ['hand-a'],
        pages: urls.map((url: string) => ({ id: pageId(url), url })),
        index: urls.map((url: string, index: number) => ({ id: pageId(url), read: 'hand-a', position: index + 1, mark: 'competitor' }))
      });
      fs.writeFileSync(path.join(out, `content-parsing-${pageId(pages.control)}.json`), JSON.stringify(body), 'utf8');
      fs.writeFileSync(path.join(out, `content-parsing-${pageId(pages.noMain)}.json`), JSON.stringify(noMain), 'utf8');
      fs.writeFileSync(path.join(out, `content-parsing-${pageId(pages.noItems)}.json`), JSON.stringify(noItems), 'utf8');
      fs.writeFileSync(
        path.join(out, 'manifest-20261117T000000Z-hand.json'),
        JSON.stringify({
          integration: 'dataforseo',
          profile: 'local',
          created: '2026-11-17T00:00:00.000Z',
          totals: { spent: 0, highest_single_cost: null, cost_state: 'exact' },
          tasks: [{ task: { url: pages.failed }, endpoint: CP_ENDPOINT, fingerprint: pageId(pages.failed), state: 'failed', cost: 0, attempts: [], task_status: 40501, error: 'task 40501 hand' }]
        }),
        'utf8'
      );
      return { deliverables, out };
    };
    const ok = stage('ev-c3a', [pages.control, pages.noMain, pages.noItems, pages.failed]);
    const result = buildDigests(ok.deliverables, 'hand');
    expect(result.status, result.stderr).toBe(0);
    const usable = new Map(readYaml<{ digests: Digest[] }>(path.join(ok.out, 'digests.yaml')).digests.map((digest: Digest) => [digest.id, digest.usable]));
    expect(usable.get(pageId(pages.control)), 'control').toBe(true);
    expect(usable.get(pageId(pages.noMain)), 'no main content').toBe(false);
    expect(usable.get(pageId(pages.noItems)), 'no items').toBe(false);
    expect(usable.get(pageId(pages.failed)), 'vendor-failed').toBe(false);

    // A later retry that fails account-wide (no task status) says nothing about the page: the vendor failure stands.
    fs.writeFileSync(
      path.join(ok.out, 'manifest-20261117T010000Z-retry.json'),
      JSON.stringify({
        integration: 'dataforseo',
        profile: 'local',
        created: '2026-11-17T01:00:00.000Z',
        totals: { spent: 0, highest_single_cost: 0, cost_state: 'exact' },
        tasks: [{ task: { url: pages.failed }, endpoint: CP_ENDPOINT, fingerprint: pageId(pages.failed), state: 'failed', cost: 0, attempts: [{ time: '2026-11-17T01:00:00.000Z', cost: 0, http_status: 401 }], http_status: 401, error: 'dataforseo account-wide failure: http 401' }]
      }),
      'utf8'
    );
    const retried = buildDigests(ok.deliverables, 'hand');
    expect(retried.status, retried.stderr).toBe(0);
    expect(readYaml<{ digests: Digest[] }>(path.join(ok.out, 'digests.yaml')).digests.find((digest: Digest) => digest.id === pageId(pages.failed))?.usable, 'vendor-failed after an account-wide retry').toBe(false);

    const missing = stage('ev-c3a-missing', [pages.control, pages.missing]);
    const refused = buildDigests(missing.deliverables, 'hand');
    expect(refused.status, refused.stderr).toBe(1);
    expect(refused.stderr).toContain('RESPONSE_MISSING');
    expect(refused.stderr).toContain(pages.missing);
    expect(fs.existsSync(path.join(missing.out, 'digests.yaml')), 'no digests written').toBe(false);
  });

  test('[we-c4] the counts mark punished only when all three thresholds hold, inconclusive below the floor, and not_offered by the record rule (criterion 4)', () => {
    const hand = handEvidence('ev-c4');
    const result = countTopics(hand.deliverables, 'hand', hand.topics(HAND_GOOD), hand.business, 'local');
    expect(result.status, result.stderr).toBe(0);
    const counts = countsOf(hand.deliverables);
    const a = HAND_READS.a;
    expect(topicOf(counts, a, 'pricing'), 'all three hold at the exact boundary 3/5; unusable pages ignored').toEqual(handCounts('pricing', 5, 5, 0, 3, { punished: true }));
    expect(topicOf(counts, a, 'guarantee'), 'one winner').toEqual(handCounts('guarantee', 5, 5, 1, 5));
    expect(topicOf(counts, a, 'same-day'), 'page-2 share 2/5').toEqual(handCounts('same-day', 5, 5, 0, 2));
    expect(topicOf(counts, HAND_READS.b, 'pricing'), 'read B: b1 counts on its own page 1, 4 usable winners').toEqual(handCounts('pricing', 4, 5, 1, 0, { inconclusive: true }));
    expect(topicOf(counts, a, 'termites'), 'service with no record offering').toEqual(handCounts('termites', 5, 5, 0, 1, { not_offered: true }));
    expect(topicOf(counts, a, 'bedbug heat'), 'alias of a record offering').toEqual(handCounts('bedbug heat', 5, 5, 0, 1));
    expect(topicOf(counts, a, 'tick spray'), 'never_page service with no record').toEqual(handCounts('tick spray', 5, 5, 0, 1));
    expect(topicOf(counts, a, 'bed bug info'), 'record name').toEqual(handCounts('bed bug info', 5, 5, 0, 1));
    expect(topicOf(counts, a, 'faq'), 'no service').toEqual(handCounts('faq', 5, 5, 1, 0));

    const otherRead = handTopic(a, 'stray', ['d1']);
    const unknownHeading = { read: a, topic: 'ghost', heading_ids: [`${pageId(handUrl('a1'))}.9`] };
    const unknownKey = { ...handTopic(a, 'weighted', ['a1']), weight: 2 };
    for (const [label, entry, names] of [
      ['heading of another read', otherRead, [a, handHeading('d1')]],
      ['unknown heading', unknownHeading, [a, unknownHeading.heading_ids[0]!]],
      ['unknown key', unknownKey, ['weight', 'wireframe evidence']]
    ] as [string, object, string[]][]) {
      const bad = handEvidence(`ev-c4-${label.replace(/ /g, '-')}`);
      const refused = countTopics(bad.deliverables, 'hand', bad.topics([entry]), bad.business, 'local');
      expect(refused.status, `${label}: ${refused.stderr}`).toBe(1);
      expect(refused.stderr, label).toContain('TOPIC_MAP_INVALID');
      for (const name of names) expect(refused.stderr, label).toContain(name);
      expect(fs.existsSync(path.join(evOut(bad.deliverables, 'hand'), 'counts.yaml')), `${label}: no counts written`).toBe(false);
    }
  });

  test('[we-c5] every threshold and cap comes from wireframe-defaults.json with its source, a change changes the outcome, and a cap below the floor is refused (criterion 5)', () => {
    const defaults = JSON.parse(fs.readFileSync(WF_DEFAULTS, 'utf8')) as Defaults;
    expect(Object.keys(defaults).sort()).toEqual([...DEFAULT_KEYS].sort());
    for (const key of DEFAULT_KEYS) {
      expect(Object.keys(defaults[key]).sort(), key).toEqual(['source', 'value']);
      expect(typeof defaults[key].value, key).toBe('number');
      expect(defaults[key].source.trim().length, key).toBeGreaterThan(0);
    }

    const capped = tempDir('ev-c5-cap');
    const cap2 = buildParseList('buffalo', capped, 'buffalo', ['--defaults', writeDefaults(capped, { parse_cap_page2: 7 })]);
    expect(cap2.status, cap2.stderr).toBe(0);
    const expected7 = expectedParse('buffalo', 8, 7).omitted;
    expect(expected7).toHaveLength(4);
    expect(omittedOf(cap2.stdout)).toEqual(expected7.map((ref: Ref) => `${refKey(ref)} ${ref.url}`).sort());

    for (const key of ['parse_cap_page1', 'parse_cap_page2'] as const) {
      const dir = tempDir(`ev-c5-${key}`);
      const refused = buildParseList('buffalo', dir, 'buffalo', ['--defaults', writeDefaults(dir, { [key]: 4 })]);
      expect(refused.status, `${key}: ${refused.stderr}`).toBe(1);
      expect(refused.stderr).toContain('DEFAULTS_INVALID');
      expect(refused.stderr).toContain(key);
      expect(refused.stderr).toContain('punish_min_usable_side');
      const out = evOut(dir, 'buffalo');
      expect(fs.existsSync(out) ? fs.readdirSync(out) : [], `${key}: no file written`).toEqual([]);
    }

    for (const [change, expected] of [
      [{ punish_min_usable_side: 6 }, handCounts('pricing', 5, 5, 0, 3, { inconclusive: true })],
      [{ punish_page2_share: 0.7 }, handCounts('pricing', 5, 5, 0, 3)]
    ] as [Partial<Record<DefaultKey, number>>, TopicCounts][]) {
      const hand = handEvidence('ev-c5-counts');
      const result = countTopics(hand.deliverables, 'hand', hand.topics(HAND_GOOD), hand.business, 'local', ['--defaults', writeDefaults(hand.deliverables, change)]);
      expect(result.status, result.stderr).toBe(0);
      expect(topicOf(countsOf(hand.deliverables), HAND_READS.a, 'pricing'), JSON.stringify(change)).toEqual(expected);
    }

    const committed = tempDir('ev-c5-thin');
    const out = stageEvidence('buffalo', committed);
    const digested = buildDigests(committed, 'buffalo');
    expect(digested.status, digested.stderr).toBe(0);
    const list = readYaml<ParseList>(path.join(out, 'parse-list.yaml'));
    const sides = usableSides(list, readYaml<{ digests: Digest[] }>(path.join(out, 'digests.yaml')).digests);
    const thinMin = defaults.thin_min_usable_page1.value;
    expect(thinOf(digested.stdout), 'THIN lines at the committed value').toEqual(list.reads.filter((read: string) => sides.get(read)!.p1 < thinMin).sort());
    for (const read of list.reads) expect(defaults.thin_min_usable_page1.source, 'source cites the Buffalo recorded counts').toContain(`${read} ${sides.get(read)!.p1}`);
    const raised = tempDir('ev-c5-thin-raised');
    stageEvidence('buffalo', raised);
    const highest = Math.max(...[...sides.values()].map((side) => side.p1));
    const thinAll = buildDigests(raised, 'buffalo', ['--defaults', writeDefaults(raised, { thin_min_usable_page1: highest + 1 })]);
    expect(thinAll.status, thinAll.stderr).toBe(0);
    expect(thinOf(thinAll.stdout), 'every read thin above the highest count').toEqual([...list.reads].sort());

    const short = tempDir('ev-c5-excerpt');
    const shortOut = stageEvidence('buffalo', short);
    const excerpted = buildDigests(short, 'buffalo', ['--defaults', writeDefaults(short, { excerpt_chars: 50 })]);
    expect(excerpted.status, excerpted.stderr).toBe(0);
    const excerpts = readYaml<{ digests: Digest[] }>(path.join(shortOut, 'digests.yaml')).digests.map((digest: Digest) => digest.excerpt);
    expect(excerpts.every((excerpt: string) => excerpt.length <= 50)).toBe(true);
    expect(readYaml<{ digests: Digest[] }>(path.join(evRec('buffalo'), 'digests.yaml')).digests.some((digest: Digest) => digest.excerpt.length > 50), 'the committed excerpts are longer').toBe(true);
  });

  test('[we-c6] one national and one e-commerce read give a parse list, digests and counts from committed marks and one recorded batch each (criterion 6)', () => {
    for (const name of ['national', 'ecommerce'] as const) {
      const deliverables = tempDir(`ev-c6-${name}`);
      const out = stageEvidence(name, deliverables);
      const list = readYaml<ParseList>(path.join(out, 'parse-list.yaml'));
      expect(list.reads, name).toHaveLength(1);
      expect(list, name).toEqual(readYaml<ParseList>(path.join(evRec(name), 'parse-list.yaml')));
      expect(fs.readdirSync(evRec(name)).filter((file: string) => file.startsWith('manifest-')), `${name}: one recorded batch`).toHaveLength(1);
      const digested = buildDigests(deliverables, name);
      expect(digested.status, `${name}: ${digested.stderr}`).toBe(0);
      expect(readYaml<{ digests: Digest[] }>(path.join(out, 'digests.yaml')), name).toEqual(readYaml<{ digests: Digest[] }>(path.join(evRec(name), 'digests.yaml')));
      expect(readYaml<ReadCountsFile>(path.join(out, 'reads.yaml')), name).toEqual(readYaml<ReadCountsFile>(path.join(evRec(name), 'reads.yaml')));
      const counted = countTopics(deliverables, name, path.join(evRec(name), 'topic-map.yaml'), CASES[name].business, CASES[name].route);
      expect(counted.status, `${name}: ${counted.stderr}`).toBe(0);
      const counts = readYaml<CountsFile>(path.join(out, 'counts.yaml'));
      expect(counts, name).toEqual(readYaml<CountsFile>(path.join(evRec(name), 'counts.yaml')));
      expect(counts.reads.map((entry) => entry.read), name).toEqual(list.reads);
      expect(counts.reads.every((entry) => entry.topics.length > 0), name).toBe(true);
    }
  });

  test('[we-c6a] the committed Buffalo scope is the page plan cut to the Buffalo office reads, its read-less pages and its geo pages (criterion 6a)', () => {
    const scope = readYaml<PagePlan>(scopeFile('buffalo'));
    expect(scope).toEqual(scopeOf('buffalo'));
    const plan = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const readsPlan = readYaml<ReadsPlan>(path.join(readRun('buffalo'), 'reads-plan.yaml'));
    const officeReads = readsPlan.reads.filter((read: PlannedRead) => read.office === 'buffalo-ny').map((read: PlannedRead) => read.id);
    expect(officeReads).toHaveLength(BUFFALO_OFFICE_READS);
    expect(scope.routes).toHaveLength(42);
    expect([...new Set(scope.routes.flatMap((entry: PlanEntry) => entry.reads ?? []))].sort(), 'every Buffalo office read and no other').toEqual([...officeReads].sort());
    const geo = (entries: PlanEntry[]): PlanEntry[] => entries.filter((entry: PlanEntry) => entry.page_role === 'geo_area' && entry.office === 'buffalo-ny');
    expect(geo(scope.routes)).toHaveLength(16);
    expect(geo(scope.routes)).toEqual(geo(plan.routes));
    const home = readsPlan.reads.find((read: PlannedRead) => read.office === 'buffalo-ny' && read.pages.includes('city/buffalo'))!.id;
    for (const entry of geo(scope.routes)) expect(entry.reads, `${entry.route} geo entry carries no reads`).toBeUndefined();
    expect(scope.routes.some((entry: PlanEntry) => (entry.reads ?? []).includes(home)), 'the office home read still comes through non-geo entries').toBe(true);
    expect(scope.routes.filter((entry: PlanEntry) => entry.reads === undefined).flatMap((entry: PlanEntry) => entry.pages ?? []).sort(), 'read-less pages').toEqual([
      'city/buffalo/flies',
      'city/buffalo/ticks',
      'service/flies',
      'service/ticks'
    ]);
    const list = readYaml<ParseList>(path.join(evRec('buffalo'), 'parse-list.yaml'));
    expect(list.reads, 'geo and read-less pages add no read').toEqual(expectedParse('buffalo').reads);
    for (const name of ['national', 'ecommerce'] as const) {
      expect(readYaml<PagePlan>(scopeFile(name)), name).toEqual(scopeOf(name));
      expect(new Set(readYaml<PagePlan>(scopeFile(name)).routes.flatMap((entry: PlanEntry) => entry.reads ?? [])).size, name).toBe(1);
    }
  });

  test('[we-c7] the evidence stage is listed as real and replays on the Buffalo scope and both synthetic fixtures (criterion 7)', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string; provenance: string }[] };
    expect(table.stages[4]).toMatchObject({ n: 5, name: 'evidence', mode: 'real' });
    expect(table.stages[4]!.provenance).toContain('wireframe-evidence');
    for (const name of EV_CASES) {
      const deliverables = tempDir(`ev-c7-${name}`);
      const out = stageEvidence(name, deliverables);
      const digested = buildDigests(deliverables, name);
      expect(digested.status, `${name}: ${digested.stderr}`).toBe(0);
      const counted = countTopics(deliverables, name, path.join(evRec(name), 'topic-map.yaml'), CASES[name].business, CASES[name].route);
      expect(counted.status, `${name}: ${counted.stderr}`).toBe(0);
      for (const file of ['parse-list.yaml', 'digests.yaml', 'reads.yaml', 'counts.yaml']) {
        expect(readYaml<object>(path.join(out, file)), `${name} ${file}`).toEqual(readYaml<object>(path.join(evRec(name), file)));
      }
      const checked = wf('check-evidence.ts', target(deliverables, name));
      expect(checked.status, `${name}: ${checked.stderr}`).toBe(0);
    }
  });

  test('[we-c8] evidence YAML sits under deliverables/architecture/evidence/<project>/, refuses one unknown key naming wireframe evidence, and vendor keys outside the shape still parse (criterion 8)', () => {
    const deliverables = tempDir('ev-c8');
    const out = stageEvidence('national', deliverables, 'p');
    expect(buildDigests(deliverables, 'p').status).toBe(0);
    const counted = countTopics(deliverables, 'p', path.join(evRec('national'), 'topic-map.yaml'), CASES.national.business, CASES.national.route);
    expect(counted.status, counted.stderr).toBe(0);
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
    const written = walk(deliverables);
    expect(written.filter((file: string) => path.dirname(file) !== out), 'nothing outside the evidence folder').toEqual([]);
    for (const file of ['parse-list.yaml', 'digests.yaml', 'reads.yaml', 'counts.yaml']) expect(written, file).toContain(path.join(out, file));
    const control = wf('check-evidence.ts', target(deliverables, 'p'));
    expect(control.status, control.stderr).toBe(0);

    const planted: [string, (value: Record<string, unknown>) => void, string][] = [
      ['parse-list.yaml', (value) => { value.extra_key = 1; }, 'extra_key'],
      ['digests.yaml', (value) => { value.extra_key = 1; }, 'extra_key'],
      ['digests.yaml', (value) => { ((value.digests as Digest[])[0]!.headings[0] as unknown as Record<string, unknown>).nested_key = 1; }, 'nested_key'],
      ['reads.yaml', (value) => { value.extra_key = 1; }, 'extra_key'],
      ['counts.yaml', (value) => { value.extra_key = 1; }, 'extra_key']
    ];
    for (const [file, plant, key] of planted) {
      const copy = tempDir('ev-c8-key');
      const copyOut = evOut(copy, 'p');
      fs.mkdirSync(copyOut, { recursive: true });
      for (const entry of fs.readdirSync(out)) fs.copyFileSync(path.join(out, entry), path.join(copyOut, entry));
      const value = readYaml<Record<string, unknown>>(path.join(copyOut, file));
      plant(value);
      writeYaml(path.join(copyOut, file), value);
      const refused = wf('check-evidence.ts', target(copy, 'p'));
      expect(refused.status, `${file} ${key}: ${refused.stderr}`).toBe(1);
      for (const name of [file, key, 'wireframe evidence']) expect(refused.stderr, `${file} ${key}`).toContain(name);
    }

    const vendor = tempDir('ev-c8-vendor');
    const vendorOut = stageEvidence('national', vendor, 'p');
    const usable = readYaml<{ digests: Digest[] }>(path.join(evRec('national'), 'digests.yaml')).digests.find((digest: Digest) => digest.usable)!;
    const file = path.join(vendorOut, `content-parsing-${usable.id}.json`);
    const body = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      vendor_top?: number;
      tasks: { vendor_task?: number; result: { items: { vendor_item?: number; page_content: { vendor_content?: number; main_topic: Record<string, unknown>[] } }[] }[] }[];
    };
    body.vendor_top = 1;
    body.tasks[0]!.vendor_task = 1;
    const item = body.tasks[0]!.result[0]!.items[0]!;
    item.vendor_item = 1;
    item.page_content.vendor_content = 1;
    item.page_content.main_topic[0]!.vendor_heading = 1;
    fs.writeFileSync(file, JSON.stringify(body), 'utf8');
    const digested = buildDigests(vendor, 'p');
    expect(digested.status, digested.stderr).toBe(0);
    expect(readYaml<{ digests: Digest[] }>(path.join(vendorOut, 'digests.yaml'))).toEqual(readYaml<{ digests: Digest[] }>(path.join(evRec('national'), 'digests.yaml')));
  });
});

// Stage 6: wireframes (wireframe-skill-revamp). Scripts are spawned, never imported, so a missing or broken
// wireframe module cannot break stages 1-5. Hand cases build the model outputs (cards and sidecars) in the test
// from the real prep outputs and run every script for real; recorded cases replay one arch-create-wireframe run
// per case from fixtures/ia-spine/wireframes/<case>/ (recorded by scripts/capture-wireframes.ts).
const WF_REC = path.join(FIXTURES, 'wireframes');
const BATCH_SKILL = path.join(ROOT, '.claude', 'skills', 'arch-template-build-batch');
const READER_DIR = path.join(ROOT, '.claude', 'skills', '_shared', 'libraries', 'wireframe');
const LOCK_OFFERED = 'Wasp removal service';
const LOCK_NOT_OFFERED = 'Termite control service';
const BUF_READ = 'buffalo-new-york-united-states--';
const READ_OF: Record<string, string> = {
  'bed-bugs': `${BUF_READ}bed-bug-exterminator`,
  ants: `${BUF_READ}ant-exterminator`,
  bees: `${BUF_READ}bee-removal-near-me`,
  wasps: `${BUF_READ}wasp-exterminator`,
  mosquitoes: `${BUF_READ}mosquito-control-near-me`
};

type WfCase = 'buffalo' | 'national' | 'ecommerce';
type WfReadRef = { id: string; query: string; place: string };
type WfCall = { use: 'sections' | 'facts_only'; rationale: string };
type WfEvidence = { kind: 'read'; read: WfReadRef; call?: WfCall } | { kind: 'facts_only'; reason: string };
type WfLockFact = { key: string; offered: boolean };
type WfPage = {
  route: string;
  page_role: string;
  template_type: string;
  stem: string;
  services: string[];
  locks: WfLockFact[];
  disclosures: string[];
  office?: string;
  area?: string;
  evidence: WfEvidence;
};
type WfUnit = { read: WfReadRef; usable_page1: number; routes: string[]; services: string[]; locks: WfLockFact[]; card: string; digests: Digest[] };
type WfCardTopic = { topic: string; service?: string; heading_ids: string[]; heading_directive?: string; resolution_brief: string; required_topics: string[] };
type WfCard = { read: string; call: WfCall; topics: WfCardTopic[] };
type WfSource = { kind: string; ref: string };
type WfSection = { section_id: string; source: WfSource; required_topics: { topic: string; source: WfSource }[]; heading_directive?: string; resolution_brief: string; word_ceiling: number | null };
type WfLock = { key: string; section_id?: string; dropped?: { reason: string; section_id?: string } };
type WfProhibitedTopic = { topic: string; reason: string; source: string; counts?: Record<string, number>; reads?: string[]; borrowed?: boolean; rationale?: string };
type WfProhibitedSection = { section_id: string; reason: string; source: string };
type WfPageBrief = {
  route: string;
  stem: string;
  office?: string;
  page_role?: string;
  services?: string[];
  area?: string;
  evidence: WfEvidence;
  required_sections: WfSection[];
  prohibited_topics: WfProhibitedTopic[];
  prohibited_sections: WfProhibitedSection[];
  locks: WfLock[];
};
type WfStemBrief = { stem: string; template_type: string; routes: string[]; blocks: string[]; required_sections: WfSection[]; prohibited_sections: WfProhibitedSection[] };
type WfSidecarSection = { id: string; source_tier: string; source_name: string; topics: string[]; resolution_brief: string };
type WfWaiver = { section_id: string; source_tier: string; source_name: string; reason: string; template: string; read?: string; counts?: Record<string, number>; ref?: string };
type WfSidecar = { stem: string; template_type: string; base_stem?: string; routes: string[]; blocks: string[]; sections: WfSidecarSection[]; omission_waivers: WfWaiver[]; borrowed_bans: { route: string; topic: string; rationale: string }[]; punished_bans?: { route: string; topic: string; rationale: string }[] };
type WfGate = { verdict: 'PASS' | 'FAIL'; codes: string[]; details: string[]; reports: string[] };
type WfStep = { step: string; exit: number; stdout: string };
type WfSet = { root: string; deliverables: string; project: string; business: string; evidence: string; wireframes: string; specs: string; scope: string; competition: string; ia: string };
type WfSplit = { route: string; suffix: string };

const WF_CASES: WfCase[] = ['buffalo', 'national', 'ecommerce'];
const WF_ROUTE: Record<WfCase, 'local' | 'national' | 'ecommerce'> = { buffalo: 'local', national: 'national', ecommerce: 'ecommerce' };

const wfRouteKey = (route: string): string => (route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, ''));
const wfPaths = (w: string) => ({
  stemList: (stem: string): string => path.join(w, 'wireframes', `${stem}.md`),
  stemBrief: (stem: string): string => path.join(w, 'wireframes', 'briefs', `${stem}.yaml`),
  pageBrief: (stem: string, route: string): string => path.join(w, 'wireframes', 'briefs', stem, `${wfRouteKey(route)}.yaml`),
  sidecar: (stem: string): string => path.join(w, '_section-source-map', `${stem}.yaml`),
  overrides: path.join(w, 'overrides.yaml')
});
const editYaml = <T>(file: string, change: (value: T) => object): void => writeYaml(file, change(readYaml<T>(file)));
const expectOk = (result: Run, label: string): void => expect(result.status, `${label}\n${result.stdout}\n${result.stderr}`).toBe(0);
const tagged = (stdout: string, tag: string): string[] =>
  stdout
    .split('\n')
    .flatMap((line: string) => new RegExp(`^${tag}:? (\\S+)`).exec(line.trim())?.slice(1, 2) ?? [])
    .sort();
const stemListIds = (file: string): string[] =>
  fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line: string) => /^\d+\. ([a-z0-9-]+)\s*$/.exec(line)?.slice(1, 2) ?? []);
const filesUnder = (root: string): string[] =>
  fs.statSync(root).isDirectory()
    ? (fs.readdirSync(root, { recursive: true }) as string[]).map((file: string) => path.join(root, file)).filter((file: string) => fs.statSync(file).isFile())
    : [root];
const snapshot = (dir: string): Record<string, string> =>
  Object.fromEntries(filesUnder(dir).sort().map((file: string) => [path.relative(dir, file), fs.readFileSync(file, 'utf8')]));
const productHits = (roots: string[], names: string[], skip: string[] = []): string[] =>
  roots
    .flatMap(filesUnder)
    .filter((file: string) => !skip.some((part: string) => file.includes(part)))
    .flatMap((file: string) => {
      const text = fs.readFileSync(file, 'utf8');
      return names.filter((name: string) => text.includes(name)).map((name: string) => `${path.relative(ROOT, file)}: ${name}`);
    });

const planUnits = (set: WfSet): Run =>
  wf('plan-units.ts', ['--plan', set.scope, '--competition', set.competition, '--business', set.business, ...target(set.deliverables, set.project), '--specs', set.specs]);
const checkPrep = (set: WfSet): Run => wf('check-prep.ts', ['--evidence', set.evidence, '--business', set.business, '--wireframes', set.wireframes]);
const poolCards = (set: WfSet): Run => wf('pool-cards.ts', ['--evidence', set.evidence]);
const borrowCandidates = (set: WfSet): Run => wf('borrow-candidates.ts', ['--evidence', set.evidence]);
const assemble = (set: WfSet): Run => wf('assemble-wireframes.ts', ['--evidence', set.evidence, '--wireframes', set.wireframes, '--business', set.business]);
const gateRun = (set: WfSet): Run => wf('verify-section-traceability.ts', ['--wireframes', set.wireframes, '--evidence', set.evidence, '--business', set.business, '--json']);
const gateOf = (result: Run): WfGate => JSON.parse(result.stdout) as WfGate;
const routeFacts = (set: WfSet): WfPage[] => readYaml<{ pages: WfPage[] }>(path.join(set.evidence, 'route-facts.yaml')).pages;
const cardFile = (set: WfSet, read: string): string => path.join(set.evidence, 'cards', `${read}.yaml`);

function factOf(set: WfSet, route: string): WfPage {
  const page = routeFacts(set).find((entry: WfPage) => entry.route === route);
  if (page === undefined) throw new Error(`route-facts.yaml has no ${route}`);
  return page;
}

function pageBriefFile(w: string, route: string): string {
  const dir = path.join(w, 'wireframes', 'briefs');
  const hits = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry: fs.Dirent) => entry.isDirectory())
    .map((entry: fs.Dirent) => path.join(dir, entry.name, `${wfRouteKey(route)}.yaml`))
    .filter((file: string) => fs.existsSync(file));
  expect(hits, `one page brief for ${route}`).toHaveLength(1);
  return hits[0]!;
}

const pageBrief = (set: WfSet, route: string): WfPageBrief => readYaml<WfPageBrief>(pageBriefFile(set.wireframes, route));

// The committed Buffalo scope cut to home, the Buffalo landing page, one geo page and the hub and city pages
// of the named services, with the landing page holding one offered and one not-offered GBP lock.
function handScope(services: string[]): PagePlan {
  const keep = (entry: PlanEntry): boolean =>
    entry.page_role === 'home' ||
    entry.route === '/locations/buffalo-ny' ||
    entry.route === '/locations/buffalo-ny/amherst' ||
    ((entry.page_role === 'service' || entry.page_role === 'city_service') && services.includes((entry.services ?? [])[0] ?? ''));
  return {
    routes: readYaml<PagePlan>(scopeFile('buffalo'))
      .routes.filter(keep)
      .map((entry: PlanEntry) => (entry.route === '/locations/buffalo-ny' ? { ...entry, locks: [LOCK_OFFERED, LOCK_NOT_OFFERED] } : entry))
  };
}

function handSet(services: string[]): WfSet {
  const root = tempDir('wireframes');
  const deliverables = path.join(root, 'deliverables');
  const business = path.join(root, 'business');
  fs.cpSync(path.join(BUFFALO, 'business'), business, { recursive: true });
  editYaml<{ offices: { name: string; secondary_categories: string[] }[] }>(path.join(business, 'facts', 'gbp-profiles.yaml'), (gbp) => ({
    offices: gbp.offices.map((office) => (office.name === 'buffalo-ny' ? { ...office, secondary_categories: [LOCK_OFFERED, LOCK_NOT_OFFERED] } : office))
  }));
  const scope = path.join(root, 'scope.yaml');
  writeYaml(scope, handScope(services));
  const competition = path.join(root, 'reads');
  fs.cpSync(readRun('buffalo'), competition, { recursive: true });
  const evidence = evOut(deliverables, 'buffalo');
  fs.cpSync(evRec('buffalo'), evidence, { recursive: true });
  const wireframes = path.join(deliverables, 'architecture', 'wireframes', 'buffalo');
  return { root, deliverables, project: 'buffalo', business, evidence, wireframes, specs: path.join(root, 'unit-specs'), scope, competition, ia: path.join(iaRun('buffalo'), 'ia.md') };
}

function copySet(set: WfSet): WfSet {
  const root = tempDir('wireframes-copy');
  fs.cpSync(set.root, root, { recursive: true });
  const move = (file: string): string => path.join(root, path.relative(set.root, file));
  return { ...set, root, deliverables: move(set.deliverables), business: move(set.business), evidence: move(set.evidence), wireframes: move(set.wireframes), specs: move(set.specs), scope: move(set.scope), competition: move(set.competition) };
}

// The batch worker's output, built from each unit input: two consensus topics on a real heading of the read, plus one topic per lock.
function writeCards(set: WfSet): void {
  const dir = path.join(set.evidence, 'units');
  for (const file of fs.readdirSync(dir)) {
    const unit = readYaml<WfUnit>(path.join(dir, file));
    const heading = unit.digests.flatMap((digest: Digest) => (digest.usable ? digest.headings : []))[0];
    if (heading === undefined) throw new Error(`${file} has no usable heading`);
    const topic = (text: string, brief: string, required: string[] = []): WfCardTopic => ({ topic: text, heading_ids: [heading.id], resolution_brief: brief, required_topics: required });
    writeYaml(cardFile(set, unit.read.id), {
      read: unit.read.id,
      call: { use: 'sections', rationale: 'The digests show enough usable competitors to build sections.' },
      topics: [
        topic('treatment cost', 'Give the price range and what moves it.', ['inspection visit']),
        topic('safety for pets', 'Say whether the treatment is safe around pets.'),
        ...unit.locks.map((lock: WfLockFact) => topic(lock.key, `Say how ${lock.key.toLowerCase()} is booked here.`))
      ]
    });
  }
}

function pool(set: WfSet, route: 'local' | 'national' | 'ecommerce' = 'local'): void {
  expectOk(poolCards(set), 'pool-cards');
  expectOk(countTopics(set.deliverables, set.project, path.join(set.evidence, 'topic-map.yaml'), set.business, route), 'count-topics');
}

// The finalize model's sidecars, built from route facts and cards: card topics on service-intro, offered locks on
// services-grid, local-area on stems with an office service page, not-offered locks waived on the record.
function writeSidecars(set: WfSet, split: WfSplit | null = null): void {
  const pages = routeFacts(set);
  const stemOf = (page: WfPage): string => (split !== null && page.route === split.route ? `${page.stem}-${split.suffix}` : page.stem);
  const lockKeys = new Set(pages.flatMap((page: WfPage) => page.locks.map((lock: WfLockFact) => lock.key)));
  const section = (id: string, tier: string, name: string, topics: string[] = []): WfSidecarSection => ({
    id,
    source_tier: tier,
    source_name: name,
    topics,
    resolution_brief: `Open the ${id} section with what this visitor checks first.`
  });
  for (const stem of [...new Set(pages.map(stemOf))]) {
    const members = pages.filter((page: WfPage) => stemOf(page) === stem);
    const reads = [...new Set(members.flatMap((page: WfPage) => (page.evidence.kind === 'read' ? [page.evidence.read.id] : [])))];
    const topics = [...new Set(reads.flatMap((read: string) => readYaml<WfCard>(cardFile(set, read)).topics.map((entry: WfCardTopic) => entry.topic)))].filter((topic: string) => !lockKeys.has(topic));
    const locks = members.flatMap((page: WfPage) => page.locks);
    const offered = [...new Set(locks.filter((lock: WfLockFact) => lock.offered).map((lock: WfLockFact) => lock.key))];
    const notOffered = [...new Set(locks.filter((lock: WfLockFact) => !lock.offered).map((lock: WfLockFact) => lock.key))];
    const first = members[0]!;
    const sidecar: WfSidecar = {
      stem,
      template_type: first.template_type,
      ...(stem === first.stem ? {} : { base_stem: first.stem }),
      routes: members.map((page: WfPage) => page.route),
      blocks: [],
      sections: [
        section('hero', 'default', 'hero'),
        topics.length > 0 ? section('service-intro', 'consensus', `${reads[0]}#${topics[0]}`, topics) : section('service-intro', 'default', 'service-intro'),
        ...(offered.length > 0 ? [section('services-grid', 'lock', offered[0]!, offered)] : []),
        ...(members.some((page: WfPage) => page.page_role === 'city_service' || page.area !== undefined) ? [section('local-area', 'client_fact', 'locations/buffalo-ny/geo-areas.md')] : []),
        section('faq', 'default', 'faq'),
        section('cta-banner', 'default', 'cta-banner')
      ],
      borrowed_bans: [],
      omission_waivers: notOffered.map((key: string) => ({
        section_id: 'services-grid',
        source_tier: 'client_fact',
        source_name: key,
        reason: 'No service record offers this GBP category.',
        template: first.template_type,
        ref: 'services/'
      }))
    };
    writeYaml(wfPaths(set.wireframes).sidecar(stem), sidecar);
  }
}

// Marks counts rows punished (no winner has the topic, page 2 has it at 4 of 5 usable pages).
function punish(set: WfSet, cells: { read: string; topic: string }[]): void {
  const file = path.join(set.evidence, 'counts.yaml');
  const counts = readYaml<CountsFile>(file);
  for (const cell of cells) {
    expect(counts.reads.find((entry) => entry.read === cell.read)?.topics.some((row: TopicCounts) => row.topic === cell.topic), `${cell.read} counts ${cell.topic}`).toBe(true);
  }
  writeYaml(file, {
    reads: counts.reads.map((entry) => ({
      read: entry.read,
      topics: entry.topics.map((row: TopicCounts) =>
        cells.some((cell) => cell.read === entry.read && cell.topic === row.topic) ? { ...row, usable_page1: 5, usable_page2: 5, winners_with: 0, page2_with: 4, punished: true, inconclusive: false } : row
      )
    }))
  });
}

function handFinal(services: string[]): WfSet {
  const set = handSet(services);
  expectOk(planUnits(set), 'plan-units');
  writeCards(set);
  pool(set);
  writeSidecars(set);
  expectOk(assemble(set), 'assemble');
  return set;
}

const NIAGARA = 'niagara-falls-ny';
const NIAGARA_LANDING = `/locations/${NIAGARA}`;
const NIAGARA_WASPS = `/wasps/${NIAGARA}`;

// The hand set with a second office: the Niagara Falls landing (no saved read) and its wasp city page in place of
// Buffalo's, on the recorded Buffalo wasp read, so the service-location stem holds two offices' pages with a read each.
function twoOfficeSet(): WfSet {
  const set = handSet(['ants', 'wasps']);
  const ia = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes;
  const iaEntry = (route: string): PlanEntry => {
    const entry = ia.find((candidate: PlanEntry) => candidate.route === route);
    if (entry === undefined) throw new Error(`the Buffalo IA plan has no ${route}`);
    return entry;
  };
  editYaml<PagePlan>(set.scope, (plan) => ({
    routes: [...plan.routes.filter((entry: PlanEntry) => entry.route !== '/wasps/buffalo-ny'), { ...iaEntry(NIAGARA_LANDING), reads: [] }, { ...iaEntry(NIAGARA_WASPS), reads: [READ_OF.wasps!] }]
  }));
  return set;
}

const pageBriefsOf = (set: WfSet): WfPageBrief[] => {
  const dir = path.join(set.wireframes, 'wireframes', 'briefs');
  return filesUnder(dir)
    .filter((file: string) => path.dirname(file) !== dir)
    .map((file: string) => readYaml<WfPageBrief>(file));
};

// Every consensus or rare source of a page brief names that page's own read, and every locations/<office>/ ref its own office.
function expectOwnSources(set: WfSet): void {
  const seen = new Set<string>();
  for (const brief of pageBriefsOf(set)) {
    const page = factOf(set, brief.route);
    const read = page.evidence.kind === 'read' ? page.evidence.read.id : null;
    for (const section of brief.required_sections)
      for (const source of [section.source, ...section.required_topics.map((topic) => topic.source)]) {
        const where = `${brief.route} ${section.section_id}: ${source.kind} ${source.ref}`;
        if (source.kind === 'consensus' || source.kind === 'rare') {
          expect(source.ref.startsWith(`${read}#`), `${where} (own read ${read})`).toBe(true);
          seen.add(`${brief.route} read`);
        }
        if (source.ref.startsWith('locations/')) {
          expect(source.ref.startsWith(`locations/${page.office}/`), `${where} (own office ${page.office})`).toBe(true);
          seen.add(`${brief.route} office`);
        }
      }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['/ants/buffalo-ny read', '/ants/buffalo-ny office', `${NIAGARA_WASPS} read`, `${NIAGARA_WASPS} office`]));
}

const AMHERST = '/locations/buffalo-ny/amherst';
const CHEEKTOWAGA = '/locations/buffalo-ny/cheektowaga';
const AREA_TOPIC_END = ", this page's own area";
const areaTopic = (area: string): string => `Local facts about ${area}${AREA_TOPIC_END}`;
type WfAreaTopic = { section_id: string; topic: string; source: WfSource };
const areaTopicsOf = (sections: readonly WfSection[]): WfAreaTopic[] =>
  sections.flatMap((section: WfSection) =>
    section.required_topics.filter((entry) => entry.topic.endsWith(AREA_TOPIC_END)).map((entry): WfAreaTopic => ({ section_id: section.section_id, topic: entry.topic, source: entry.source }))
  );

// The hand set for ants and wasps with a second geo page: Cheektowaga beside Amherst, both on the geo service-area stem.
function twoAreaSet(): WfSet {
  const set = handSet(['ants', 'wasps']);
  const extra = readYaml<PagePlan>(scopeFile('buffalo')).routes.find((entry: PlanEntry) => entry.route === CHEEKTOWAGA);
  if (extra === undefined) throw new Error(`the Buffalo scope has no ${CHEEKTOWAGA}`);
  editYaml<PagePlan>(set.scope, (plan) => ({ routes: [...plan.routes, extra] }));
  return set;
}

function wireTwoAreaSet(set: WfSet): WfSet {
  expectOk(planUnits(set), 'plan-units');
  writeCards(set);
  pool(set);
  writeSidecars(set);
  return set;
}

const wfRec = (name: WfCase): string => path.join(WF_REC, name);
const recDeliverable = (root: string, kind: 'evidence' | 'wireframes', name: WfCase): string => path.join(root, 'deliverables', 'architecture', kind, name);
const recRun = (name: WfCase, kind: 'evidence' | 'wireframes'): string => recDeliverable(path.join(wfRec(name), 'run'), kind, name);
const stepsOf = (name: WfCase): WfStep[] => (JSON.parse(fs.readFileSync(path.join(wfRec(name), 'meta.json'), 'utf8')) as { steps: WfStep[] }).steps;

function replaySet(name: WfCase): WfSet {
  expect(fs.existsSync(wfRec(name)), `recording ${path.relative(ROOT, wfRec(name))}`).toBe(true);
  const root = tempDir(`wf-replay-${name}`);
  const deliverables = path.join(root, 'deliverables');
  const business = path.join(root, 'business');
  fs.cpSync(name === 'buffalo' ? path.join(BUFFALO, 'business') : path.join(FIXTURES, name, 'business'), business, { recursive: true });
  if (name === 'buffalo') fs.copyFileSync(path.join(wfRec(name), 'inputs', 'gbp-profiles.yaml'), path.join(business, 'facts', 'gbp-profiles.yaml'));
  const evidence = evOut(deliverables, name);
  fs.cpSync(evRec(name), evidence, { recursive: true });
  return {
    root,
    deliverables,
    project: name,
    business,
    evidence,
    wireframes: path.join(deliverables, 'architecture', 'wireframes', name),
    specs: path.join(root, 'unit-specs'),
    scope: name === 'buffalo' ? path.join(wfRec(name), 'inputs', 'scope.yaml') : scopeFile(name),
    competition: readRun(name),
    ia: path.join(iaRun(name), 'ia.md')
  };
}

// Reruns every script on the recording's inputs and model outputs (cards, sidecars) and checks the script outputs equal the recording.
function replayFrom(name: WfCase, seed: string | null): { set: WfSet; assembled: Run } {
  const set = replaySet(name);
  expectOk(planUnits(set), `${name} plan-units`);
  const recEvidence = recRun(name, 'evidence');
  expect(readYaml<object>(path.join(set.evidence, 'route-facts.yaml'))).toEqual(readYaml<object>(path.join(recEvidence, 'route-facts.yaml')));
  expect(snapshot(path.join(set.evidence, 'units'))).toEqual(snapshot(path.join(recEvidence, 'units')));
  fs.cpSync(path.join(recEvidence, 'cards'), path.join(set.evidence, 'cards'), { recursive: true });
  pool(set, WF_ROUTE[name]);
  fs.cpSync(path.join(recRun(name, 'wireframes'), '_section-source-map'), path.join(set.wireframes, '_section-source-map'), { recursive: true });
  if (seed !== null) fs.cpSync(path.join(seed, 'wireframes'), path.join(set.wireframes, 'wireframes'), { recursive: true });
  const assembled = assemble(set);
  expectOk(assembled, `${name} assemble`);
  expect(snapshot(path.join(set.wireframes, 'wireframes'))).toEqual(snapshot(path.join(recRun(name, 'wireframes'), 'wireframes')));
  return { set, assembled };
}

const replays = new Map<WfCase, { set: WfSet; assembled: Run }>();
const replayOf = (name: WfCase): { set: WfSet; assembled: Run } => {
  const known = replays.get(name);
  if (known !== undefined) return known;
  const made = replayFrom(name, null);
  replays.set(name, made);
  return made;
};

function expectReplayPasses(name: WfCase): WfSet {
  const { set } = replayOf(name);
  const w = wfPaths(set.wireframes);
  const stems = fs.readdirSync(path.join(set.wireframes, 'wireframes')).filter((file: string) => file.endsWith('.md')).map((file: string) => file.slice(0, -3));
  expect(stems.length).toBeGreaterThan(0);
  for (const stem of stems) {
    const hookPath = `.spec/workspaces/website/deliverables/architecture/wireframes/${name}/wireframes/${stem}.md`;
    const verdict = validateSectionContract(hookPath, fs.readFileSync(w.stemList(stem), 'utf8'));
    expect(verdict.allowed, `${stem}: ${verdict.message}`).toBe(true);
  }
  const gate = gateRun(set);
  expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);
  expect(gateOf(gate).verdict).toBe('PASS');
  return set;
}

describe('stage 6: wireframes', () => {
  test('[wf-c2] the gate passes a hand set, refuses each fault naming the page and field, and refuses nothing for a hero directive or digest overlap', () => {
    const set = handFinal(['ants', 'bees', 'wasps', 'mosquitoes']);
    const pass = gateRun(set);
    expect(pass.status, `${pass.stdout}\n${pass.stderr}`).toBe(0);
    expect(gateOf(pass).verdict).toBe('PASS');

    const antsCity = '/ants/buffalo-ny';
    const antsStem = factOf(set, '/ants').stem;
    const homeStem = factOf(set, '/').stem;
    const editPage = (copy: WfSet, route: string, change: (brief: WfPageBrief) => WfPageBrief): void => editYaml<WfPageBrief>(pageBriefFile(copy.wireframes, route), change);
    const editSection = (copy: WfSet, route: string, id: RegExp, change: (section: WfSection) => WfSection): void =>
      editPage(copy, route, (brief) => {
        expect(brief.required_sections.some((section) => id.test(section.section_id)), `${route} has ${id}`).toBe(true);
        return { ...brief, required_sections: brief.required_sections.map((section) => (id.test(section.section_id) ? change(section) : section)) };
      });
    const editRoutes = (copy: WfSet, stem: string, change: (routes: string[]) => string[]): void => {
      const w = wfPaths(copy.wireframes);
      editYaml<WfStemBrief>(w.stemBrief(stem), (brief) => ({ ...brief, routes: change(brief.routes) }));
      editYaml<WfSidecar>(w.sidecar(stem), (sidecar) => ({ ...sidecar, routes: change(sidecar.routes) }));
    };
    const antExcerpt = readYaml<WfUnit>(path.join(set.evidence, 'units', `${READ_OF.ants}.yaml`)).digests.find((digest: Digest) => digest.usable && digest.excerpt.length >= 80)!.excerpt.slice(0, 80);

    const faults: { code: string; route: string; field: string; apply: (copy: WfSet) => void }[] = [
      {
        code: 'UNADDRESSED_LOCK',
        route: '/locations/buffalo-ny',
        field: 'locks',
        apply: (copy) =>
          editPage(copy, '/locations/buffalo-ny', (brief) => {
            expect(brief.locks.some((lock) => lock.key === LOCK_OFFERED && lock.section_id !== undefined), 'offered lock is kept').toBe(true);
            return { ...brief, locks: brief.locks.map((lock) => (lock.key === LOCK_OFFERED ? { key: LOCK_OFFERED, dropped: { reason: 'not_offered' } } : lock)) };
          })
      },
      {
        code: 'SOURCE_UNRESOLVED',
        route: antsCity,
        field: 'required_topics',
        apply: (copy) =>
          editSection(copy, antsCity, /^service-intro$/, (section) => {
            expect(section.required_topics.length, 'service-intro has required topics').toBeGreaterThan(0);
            return { ...section, required_topics: section.required_topics.map((topic, index) => (index === 0 ? { ...topic, source: { kind: 'consensus', ref: `${READ_OF.ants}#no such topic` } } : topic)) };
          })
      },
      {
        code: 'ROUTE_STEM_MISSING',
        route: '/ants',
        field: 'routes',
        apply: (copy) => {
          editRoutes(copy, antsStem, (routes) => routes.filter((route) => route !== '/ants'));
          fs.rmSync(pageBriefFile(copy.wireframes, '/ants'));
        }
      },
      { code: 'ROUTE_STEM_AMBIGUOUS', route: '/ants', field: 'routes', apply: (copy) => editRoutes(copy, homeStem, (routes) => [...routes, '/ants']) }
    ];
    for (const fault of faults) {
      const copy = copySet(set);
      fault.apply(copy);
      const refused = gateRun(copy);
      expect(refused.status, `${fault.code}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
      const gate = gateOf(refused);
      expect(gate.verdict).toBe('FAIL');
      expect(gate.codes, fault.code).toContain(fault.code);
      expect(
        gate.details.some((detail: string) => detail.includes(fault.code) && detail.includes(fault.route) && detail.includes(fault.field)),
        `${fault.code} names ${fault.route} and ${fault.field}\n${gate.details.join('\n')}`
      ).toBe(true);
    }

    const judged = copySet(set);
    editSection(judged, antsCity, /^hero(-|$)/, (section) => ({ ...section, heading_directive: 'Ant Exterminator In Buffalo' }));
    editSection(judged, antsCity, /^service-intro$/, (section) => ({ ...section, resolution_brief: antExcerpt }));
    const allowed = gateRun(judged);
    expect(allowed.status, `${allowed.stdout}\n${allowed.stderr}`).toBe(0);
    expect(gateOf(allowed).verdict).toBe('PASS');
  });

  test('[wf-c3] a thin read is a unit with a logged count, prep closes, and its brief records the model call with a rationale', () => {
    const set = handSet(['bed-bugs', 'ants']);
    const planned = planUnits(set);
    expectOk(planned, 'plan-units');
    const thin = ['/bed-bugs', '/bed-bugs/buffalo-ny'];
    const bedBugsRead = READ_OF['bed-bugs']!;
    const bedBugs = readYaml<ReadCountsFile>(path.join(set.evidence, 'reads.yaml')).reads.find((entry) => entry.read === bedBugsRead)!;
    expect(bedBugs.thin, 'the bed-bug read is thin').toBe(true);
    for (const route of thin) {
      expect(planned.stdout).toContain(`READ_NOTE ${route} ${bedBugsRead} usable_page1 ${bedBugs.usable_page1}`);
      expect(factOf(set, route).evidence.kind).toBe('read');
    }
    expect(readYaml<WfUnit>(path.join(set.evidence, 'units', `${bedBugsRead}.yaml`)).usable_page1, 'the unit input carries the count').toBe(bedBugs.usable_page1);
    const prep = checkPrep(set);
    expect(prep.status, `${prep.stdout}\n${prep.stderr}`).toBe(0);

    writeCards(set);
    const factsOnly: WfCall = { use: 'facts_only', rationale: 'Two usable competitors are too few to build sections from.' };
    editYaml<WfCard>(cardFile(set, bedBugsRead), (card) => ({ ...card, call: factsOnly, topics: [] }));
    pool(set);
    writeSidecars(set);
    expectOk(assemble(set), 'assemble');
    for (const route of thin) {
      const brief = pageBrief(set, route);
      expect(brief.evidence).toMatchObject({ kind: 'read', call: factsOnly });
      for (const section of brief.required_sections) {
        expect(section.word_ceiling, `${route} ${section.section_id} word ceiling`).toBeNull();
        expect(section.required_topics.filter((topic) => topic.source.kind === 'consensus' || topic.source.kind === 'rare'), `${route} ${section.section_id} evidence topics`).toEqual([]);
      }
    }
    for (const route of ['/ants', '/ants/buffalo-ny']) expect(pageBrief(set, route).evidence).toMatchObject({ kind: 'read', call: { use: 'sections' } });

    const refusals: [string, (card: WfCard) => object][] = [
      ['missing call', ({ call: _call, ...rest }: WfCard) => rest],
      ['blank rationale', (card: WfCard) => ({ ...card, call: { use: 'sections', rationale: ' ' } })]
    ];
    for (const [label, change] of refusals) {
      const copy = copySet(set);
      editYaml<WfCard>(cardFile(copy, READ_OF.ants!), change);
      const refused = assemble(copy);
      expect(refused.status, `${label}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
      const said = `${refused.stdout}\n${refused.stderr}`;
      expect(said.includes('WIREFRAME_INVALID') && said.includes(cardFile(copy, READ_OF.ants!)) && said.includes('call'), `${label} is the card reader's refusal\n${said}`).toBe(true);
    }
  });

  test('[wf-c4] a disclosure without text names its pages at prep; a trust gap is a report until a section cites it', () => {
    const set = handFinal(['ants']);
    const trustFile = path.join(set.business, 'facts', 'trust.yaml');
    const trust = readYaml<Record<string, unknown>>(trustFile);

    writeYaml(trustFile, { ...trust, disclosures: [{ text: '', page_types: ['SERVICE-LOCATION'] }] });
    const named = routeFacts(set)
      .filter((page: WfPage) => page.template_type === 'SERVICE-LOCATION')
      .map((page: WfPage) => page.route)
      .sort();
    expect(named.length).toBeGreaterThan(0);
    const prep = checkPrep(set);
    expect(prep.status, `${prep.stdout}\n${prep.stderr}`).toBe(1);
    expect(tagged(prep.stdout, 'DISCLOSURE_TEXT_MISSING')).toEqual(named);
    expect(prep.stdout).toContain('disclosures[0]');

    writeYaml(trustFile, Object.fromEntries(Object.entries(trust).filter(([key]) => key !== 'guarantees')));
    const reported = gateRun(set);
    expect(reported.status, `${reported.stdout}\n${reported.stderr}`).toBe(0);
    expect(gateOf(reported).reports.some((line: string) => line.includes('TRUST_FACT_GAP') && line.includes('guarantees'))).toBe(true);

    editYaml<WfPageBrief>(pageBriefFile(set.wireframes, '/ants/buffalo-ny'), (brief) => ({
      ...brief,
      required_sections: brief.required_sections.map((section) =>
        section.section_id === 'service-intro'
          ? { ...section, required_topics: [...section.required_topics, { topic: 'service commitment', source: { kind: 'client_fact', ref: 'facts/trust.yaml#guarantees' } }] }
          : section
      )
    }));
    const failed = gateRun(set);
    expect(failed.status, `${failed.stdout}\n${failed.stderr}`).toBe(1);
    const gate = gateOf(failed);
    expect(gate.codes).toContain('TRUST_FACT_GAP');
    expect(gate.details.some((detail: string) => detail.includes('TRUST_FACT_GAP') && detail.includes('/ants/buffalo-ny') && detail.includes('required_topics')), gate.details.join('\n')).toBe(true);
  });

  test('[wf-c4a] a finalize rerun names exactly the pages whose brief changed, and an unchanged rerun names none', () => {
    const set = handFinal(['ants', 'mosquitoes']);
    editYaml<WfCard>(cardFile(set, READ_OF.mosquitoes!), (card) => ({
      ...card,
      topics: card.topics.map((topic) => (topic.topic === 'treatment cost' ? { ...topic, required_topics: [...topic.required_topics, 'standing water'] } : topic))
    }));
    const ofRead = routeFacts(set)
      .filter((page: WfPage) => page.evidence.kind === 'read' && page.evidence.read.id === READ_OF.mosquitoes)
      .map((page: WfPage) => page.route)
      .sort();
    expect(ofRead).toEqual(['/mosquitoes', '/mosquitoes/buffalo-ny']);
    const second = assemble(set);
    expectOk(second, 'assemble after the card change');
    expect(tagged(second.stdout, 'CHANGED')).toEqual(ofRead);
    const third = assemble(set);
    expectOk(third, 'unchanged assemble');
    expect(tagged(third.stdout, 'CHANGED')).toEqual([]);
  });

  test('[wf-c5] captcha-skipped and unread pages get facts-only briefs with no residue, and carry the model-picked borrowed bans with counts, reads and a rationale', () => {
    const set = handSet(['ants', 'bees', 'wasps', 'mosquitoes', 'flies', 'ticks']);
    editYaml<{ skipped_pages: Record<string, number>; unread_pages: Record<string, number> }>(path.join(set.competition, 'report.yaml'), (report) => ({
      ...report,
      skipped_pages: { 'city/buffalo/ticks': 1 },
      unread_pages: Object.fromEntries(Object.entries(report.unread_pages).filter(([key]) => key !== 'city/buffalo/ticks'))
    }));
    expectOk(planUnits(set), 'plan-units');
    expect(factOf(set, '/ticks/buffalo-ny').evidence).toMatchObject({ kind: 'facts_only', reason: 'captcha_skipped' });
    expect(factOf(set, '/flies/buffalo-ny').evidence).toMatchObject({ kind: 'facts_only', reason: 'unread' });
    const prep = checkPrep(set);
    expect(prep.status, `${prep.stdout}\n${prep.stderr}`).toBe(0);
    expect(prep.stdout).not.toContain('/ticks/buffalo-ny');
    expect(prep.stdout).not.toContain('/flies/buffalo-ny');

    writeCards(set);
    pool(set);
    const cityStem = factOf(set, '/flies/buffalo-ny').stem;
    const readPages = routeFacts(set)
      .filter((page: WfPage) => page.stem === cityStem && page.evidence.kind === 'read')
      .map((page: WfPage) => page.route)
      .sort();
    expect(readPages).toEqual(['/ants/buffalo-ny', '/bees/buffalo-ny', '/mosquitoes/buffalo-ny', '/wasps/buffalo-ny']);
    punish(set, [
      ...['ants', 'bees', 'wasps'].map((service: string) => ({ read: READ_OF[service]!, topic: 'safety for pets' })),
      ...['ants', 'bees'].map((service: string) => ({ read: READ_OF[service]!, topic: 'treatment cost' }))
    ]);
    const banning = (services: string[]): string => services.map((service: string) => READ_OF[service]!).sort().join(',');
    const candidates = borrowCandidates(set);
    expectOk(candidates, 'borrow-candidates');
    for (const route of ['/flies/buffalo-ny', '/ticks/buffalo-ny']) {
      expect(candidates.stdout).toContain(`BORROW_CANDIDATE ${route} safety for pets 3/4 ${banning(['ants', 'bees', 'wasps'])}`);
      expect(candidates.stdout).toContain(`BORROW_CANDIDATE ${route} treatment cost 2/4 ${banning(['ants', 'bees'])}`);
    }
    expect(candidates.stdout).not.toContain('BORROW_CANDIDATE /ants/buffalo-ny');

    writeSidecars(set);
    const picks = [
      { route: '/flies/buffalo-ny', topic: 'safety for pets', rationale: 'Most read pages of this stem rank without it.' },
      { route: '/ticks/buffalo-ny', topic: 'treatment cost', rationale: 'Half the read pages drop it and the ticks page has no price facts.' }
    ];
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(cityStem), (sidecar) => ({ ...sidecar, borrowed_bans: picks }));
    const assembled = assemble(set);
    expectOk(assembled, 'assemble');
    expect(tagged(assembled.stdout, 'FACTS_ONLY')).toEqual(expect.arrayContaining(['/flies/buffalo-ny', '/ticks/buffalo-ny']));
    const flies = pageBrief(set, '/flies/buffalo-ny');
    expect(flies.evidence.kind).toBe('facts_only');
    expect(flies.prohibited_topics.filter((topic) => topic.borrowed === true)).toEqual([
      expect.objectContaining({ topic: 'safety for pets', reason: 'punished', borrowed: true, counts: { banning_pages: 3, read_pages: 4 }, reads: banning(['ants', 'bees', 'wasps']).split(','), rationale: picks[0]!.rationale })
    ]);
    const ticks = pageBrief(set, '/ticks/buffalo-ny');
    expect(ticks.evidence.kind).toBe('facts_only');
    expect(ticks.prohibited_topics.filter((topic) => topic.borrowed === true)).toEqual([
      expect.objectContaining({ topic: 'treatment cost', reason: 'punished', borrowed: true, counts: { banning_pages: 2, read_pages: 4 }, reads: banning(['ants', 'bees']).split(','), rationale: picks[1]!.rationale })
    ]);
    const passed = gateRun(set);
    expect(passed.status, `${passed.stdout}\n${passed.stderr}`).toBe(0);

    for (const bad of [
      { route: '/flies/buffalo-ny', topic: 'no such topic', rationale: 'A topic no read page bans.' },
      { route: '/ants/buffalo-ny', topic: 'safety for pets', rationale: 'A read page borrows nothing.' }
    ]) {
      const copy = copySet(set);
      editYaml<WfSidecar>(wfPaths(copy.wireframes).sidecar(cityStem), (sidecar) => ({ ...sidecar, borrowed_bans: [...picks, bad] }));
      const gate = gateRun(copy);
      expect(gate.status, `${bad.route} ${bad.topic}\n${gate.stdout}\n${gate.stderr}`).toBe(1);
      expect(gateOf(gate).details.some((detail: string) => detail.includes('SOURCE_UNRESOLVED') && detail.includes(bad.route) && detail.includes('borrowed_bans')), gateOf(gate).details.join('\n')).toBe(true);
      const refused = assemble(copy);
      expect(refused.status, `${bad.route} ${bad.topic}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
    }
  });

  test('[wf-c11] overrides apply to base and split stems, back a lock drop, and a stale override halts prep and assemble before any write', () => {
    const set = handSet(['ants', 'bees', 'wasps', 'mosquitoes']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    punish(set, [{ read: READ_OF.ants!, topic: 'treatment cost' }]);
    const cityStem = factOf(set, '/ants/buffalo-ny').stem;
    const landingStem = factOf(set, '/locations/buffalo-ny').stem;
    const splitStem = `${cityStem}-seasonal`;
    writeSidecars(set, { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' });
    const w = wfPaths(set.wireframes);
    writeYaml(w.overrides, {
      [cityStem]: { required_sections: ['testimonials'], prohibited_sections: ['faq'], required_topics: { 'service-intro': ['treatment cost'] }, prohibited_topics: ['safety for pets'] },
      [landingStem]: { prohibited_sections: ['services-grid'] }
    });
    expectOk(assemble(set), 'assemble');

    const ants = pageBrief(set, '/ants/buffalo-ny');
    const intro = ants.required_sections.find((section) => section.section_id === 'service-intro');
    expect(intro?.required_topics).toContainEqual(expect.objectContaining({ topic: 'treatment cost', source: expect.objectContaining({ kind: 'operator' }) }));
    expect(ants.prohibited_topics.some((topic) => topic.topic === 'treatment cost'), 'the operator keeps a punished topic').toBe(false);
    const banned = ants.prohibited_topics.filter((topic) => topic.topic === 'safety for pets');
    expect(banned).toHaveLength(1);
    expect(banned[0]!.reason).toBe('operator');
    expect(Object.keys(banned[0]!).sort(), 'no evidence fields on an operator ban').toEqual(['reason', 'source', 'topic']);
    for (const stem of [cityStem, splitStem]) {
      const brief = readYaml<WfStemBrief>(w.stemBrief(stem));
      const ids = brief.required_sections.map((section) => section.section_id);
      expect(brief.prohibited_sections.map((section) => section.section_id), stem).toContain('faq');
      expect(ids, stem).not.toContain('faq');
      expect(stemListIds(w.stemList(stem)), stem).toEqual(ids);
      expect(brief.required_sections.find((section) => section.section_id === 'testimonials'), stem).toMatchObject({ source: { kind: 'operator' }, required_topics: [], word_ceiling: null });
    }
    const landing = pageBrief(set, '/locations/buffalo-ny');
    expect(landing.locks).toContainEqual({ key: LOCK_OFFERED, dropped: { reason: 'operator', section_id: 'services-grid' } });
    const gate = gateRun(set);
    expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);

    const before = snapshot(path.join(set.wireframes, 'wireframes'));
    for (const stale of [{ 'no-such-stem': { prohibited_sections: ['faq'] } }, { [cityStem]: { prohibited_sections: ['no-such-section'] } }]) {
      writeYaml(w.overrides, stale);
      const prep = checkPrep(set);
      expect(prep.status, JSON.stringify(stale)).toBe(1);
      expect(`${prep.stdout}${prep.stderr}`).toContain('OVERRIDE_STALE');
      const refused = assemble(set);
      expect(refused.status, JSON.stringify(stale)).toBe(1);
      expect(`${refused.stdout}${refused.stderr}`).toContain('OVERRIDE_STALE');
      expect(snapshot(path.join(set.wireframes, 'wireframes')), 'briefs unchanged').toEqual(before);
    }
  });

  test('[wf-c13] prohibited_sections and required_topics keys naming a section of the stem or split sidecar apply at prep, assemble and the gate; a typo, a section the stem lacks, a non-library required_sections id and an unknown stem halt OVERRIDE_STALE', () => {
    const set = handSet(['ants', 'bees', 'wasps', 'mosquitoes']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    const cityStem = factOf(set, '/ants/buffalo-ny').stem;
    const landingStem = factOf(set, '/locations/buffalo-ny').stem;
    const splitStem = `${cityStem}-seasonal`;
    writeSidecars(set, { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' });
    const w = wfPaths(set.wireframes);
    const ownId = 'pest-facts';
    const splitId = 'season-facts';
    const libraries = ['section-patterns.md', 'national-section-patterns.md', 'ecommerce-section-patterns.md'].map((name: string) =>
      fs.readFileSync(path.join(ROOT, '.claude', 'skills', 'arch-create-wireframe', 'libraries', name), 'utf8')
    );
    for (const id of [ownId, splitId]) expect(libraries.some((text: string) => text.includes(`\`${id}\``)), `${id} is no library id`).toBe(false);
    const addSection = (stem: string, id: string): void =>
      editYaml<WfSidecar>(w.sidecar(stem), (sidecar) => ({
        ...sidecar,
        sections: [...sidecar.sections, { id, source_tier: 'client_fact', source_name: 'locations/buffalo-ny/geo-areas.md', topics: [], resolution_brief: `Give the ${id} this visitor checks.` }]
      }));
    addSection(cityStem, ownId);
    addSection(splitStem, splitId);
    const topic = 'local pest calendar';
    const stemIds = (stem: string): string[] => readYaml<WfStemBrief>(w.stemBrief(stem)).required_sections.map((section) => section.section_id);
    const operatorTopic = (sections: WfSection[], id: string): boolean =>
      sections.some((section) => section.section_id === id && section.required_topics.some((entry) => entry.topic === topic && entry.source.kind === 'operator'));

    const applying = [
      { topicsOn: { stem: cityStem, route: '/ants/buffalo-ny', id: ownId }, banned: { stem: splitStem, id: splitId } },
      { topicsOn: { stem: splitStem, route: '/mosquitoes/buffalo-ny', id: splitId }, banned: { stem: cityStem, id: ownId } }
    ];
    for (const { topicsOn, banned } of applying) {
      const label = `${cityStem}: required_topics ${topicsOn.id}, prohibited_sections ${banned.id}`;
      writeYaml(w.overrides, { [cityStem]: { required_topics: { [topicsOn.id]: [topic] }, prohibited_sections: [banned.id] } });
      const prep = checkPrep(set);
      expectOk(prep, `prep with sidecars present, ${label}`);
      expect(prep.stdout).toContain('PREP_OK');
      expectOk(assemble(set), `assemble, ${label}`);
      expect(operatorTopic(readYaml<WfStemBrief>(w.stemBrief(topicsOn.stem)).required_sections, topicsOn.id), `${topicsOn.stem} stem brief, ${label}`).toBe(true);
      expect(operatorTopic(pageBrief(set, topicsOn.route).required_sections, topicsOn.id), `${topicsOn.route} page brief, ${label}`).toBe(true);
      expect(stemIds(banned.stem), label).not.toContain(banned.id);
      expect(stemListIds(w.stemList(banned.stem)), label).not.toContain(banned.id);
      expect(readYaml<WfStemBrief>(w.stemBrief(banned.stem)).prohibited_sections.map((section) => section.section_id), label).toContain(banned.id);
      expect(stemIds(topicsOn.stem === cityStem ? splitStem : cityStem), label).not.toContain(topicsOn.id);
      const gate = gateRun(set);
      expect(gate.status, `${label}\n${gate.stdout}\n${gate.stderr}`).toBe(0);
      expect(gateOf(gate).verdict).toBe('PASS');
    }

    const before = snapshot(path.join(set.wireframes, 'wireframes'));
    const staleLines = (text: string): string[] => text.split('\n').filter((line: string) => line.includes('OVERRIDE_STALE'));
    const halting: { overrides: object; key: string }[] = [
      { overrides: { [cityStem]: { required_topics: { 'pest-fact': [topic] } } }, key: `${cityStem}.required_topics.pest-fact` },
      { overrides: { [cityStem]: { prohibited_sections: ['pest-fcts'] } }, key: `${cityStem}.prohibited_sections.pest-fcts` },
      { overrides: { [landingStem]: { required_topics: { [ownId]: [topic] } } }, key: `${landingStem}.required_topics.${ownId}` },
      { overrides: { [splitStem]: { prohibited_sections: [ownId] } }, key: `${splitStem}.prohibited_sections.${ownId}` },
      { overrides: { [cityStem]: { required_sections: [ownId] } }, key: `${cityStem}.required_sections.${ownId}` },
      { overrides: { 'no-such-stem': { prohibited_sections: [ownId], required_topics: { 'no-such-section': [topic] } } }, key: 'no-such-stem' }
    ];
    for (const { overrides, key } of halting) {
      writeYaml(w.overrides, overrides);
      const prep = checkPrep(set);
      expect(prep.status, `prep ${key}`).toBe(1);
      const assembled = assemble(set);
      expect(assembled.status, `assemble ${key}`).toBe(1);
      expect(snapshot(path.join(set.wireframes, 'wireframes')), `briefs unchanged, ${key}`).toEqual(before);
      const gate = gateRun(set);
      expect(gate.status, `gate ${key}`).toBe(1);
      const callers: [string, string[]][] = [
        ['prep', staleLines(`${prep.stdout}${prep.stderr}`)],
        ['assemble', staleLines(`${assembled.stdout}${assembled.stderr}`)],
        ['gate', staleLines(gateOf(gate).details.join('\n'))]
      ];
      for (const [caller, lines] of callers) {
        expect(lines, `${caller} ${key}`).toHaveLength(1);
        expect(lines[0], `${caller} ${key}`).toContain(key);
        expect(lines[0], `${caller} ${key}: no section id line for an unknown stem`).not.toContain('no-such-stem.');
      }
    }
  });

  test('[wf-p1] punish-shaped counts drop no lock and ban no topic by themselves, and an unhosted lock without a waiver still stops assembly (criterion 1)', () => {
    const set = handSet(['ants']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    const landingPage = factOf(set, '/locations/buffalo-ny');
    expect(landingPage.evidence.kind, 'landing page has a read').toBe('read');
    const landingRead = landingPage.evidence.kind === 'read' ? landingPage.evidence.read.id : '';
    punish(set, [
      { read: landingRead, topic: LOCK_OFFERED },
      { read: READ_OF.ants!, topic: 'treatment cost' }
    ]);
    writeSidecars(set);
    expectOk(assemble(set), 'assemble');

    const landing = pageBrief(set, '/locations/buffalo-ny');
    expect(landing.locks, 'the punished lock stays hosted').toContainEqual({ key: LOCK_OFFERED, section_id: 'services-grid' });
    const ants = pageBrief(set, '/ants/buffalo-ny');
    expect(ants.prohibited_topics.some((topic) => topic.topic === 'treatment cost'), 'assembly wrote no ban').toBe(false);
    expect(ants.required_sections.some((section) => section.required_topics.some((topic) => topic.topic === 'treatment cost')), 'the punished topic stays hosted').toBe(true);

    // Unhosted, unwaivered and offered still halts LOCK_UNHOSTED.
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(landingPage.stem), (sidecar) => ({
      ...sidecar,
      sections: sidecar.sections.map((section) => (section.id === 'services-grid' ? { ...section, topics: section.topics.filter((topic) => topic !== LOCK_OFFERED) } : section))
    }));
    const refused = assemble(set);
    expect(refused.status).toBe(1);
    expect(`${refused.stdout}${refused.stderr}`).toContain('LOCK_UNHOSTED');
  });

  test('[wf-p2] punished sidecar picks write the bans and lock drops, each recording the counts weighed (criterion 1)', () => {
    const set = handSet(['ants']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    const landingPage = factOf(set, '/locations/buffalo-ny');
    const landingRead = landingPage.evidence.kind === 'read' ? landingPage.evidence.read.id : '';
    const counts = readYaml<CountsFile>(path.join(set.evidence, 'counts.yaml'));
    const rowOf = (read: string, topic: string): TopicCounts => counts.reads.find((entry) => entry.read === read)!.topics.find((entry) => entry.topic === topic)!;
    const weighed = rowOf(landingRead, LOCK_OFFERED);
    const antsStem = factOf(set, '/ants/buffalo-ny').stem;
    writeSidecars(set);
    const rationale = 'No winning page holds it and the record is thin.';
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(antsStem), (sidecar) => ({ ...sidecar, punished_bans: [{ route: '/ants/buffalo-ny', topic: 'safety for pets', rationale }] }));
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(landingPage.stem), (sidecar) => ({
      ...sidecar,
      omission_waivers: [
        ...sidecar.omission_waivers,
        {
          section_id: 'services-grid',
          source_tier: 'lock',
          source_name: LOCK_OFFERED,
          reason: 'No winner holds it and page 2 carries it consistently.',
          template: landingPage.template_type,
          read: landingRead,
          counts: { usable_page1: weighed.usable_page1, usable_page2: weighed.usable_page2, winners_with: weighed.winners_with, page2_with: weighed.page2_with }
        }
      ]
    }));
    expectOk(assemble(set), 'assemble');

    const ants = pageBrief(set, '/ants/buffalo-ny');
    const ban = ants.prohibited_topics.find((topic) => topic.topic === 'safety for pets');
    expect(ban, 'the punished pick lands in prohibited_topics').toBeDefined();
    const banRow = rowOf(READ_OF.ants!, 'safety for pets');
    expect(ban).toEqual({
      topic: 'safety for pets',
      reason: 'punished',
      source: `counts.yaml#${READ_OF.ants}`,
      counts: { usable_page1: banRow.usable_page1, usable_page2: banRow.usable_page2, winners_with: banRow.winners_with, page2_with: banRow.page2_with },
      reads: [READ_OF.ants],
      rationale
    });
    expect(pageBrief(set, '/locations/buffalo-ny').locks, 'the waiver drops the lock').toContainEqual({ key: LOCK_OFFERED, dropped: { reason: 'punished' } });
    const passed = gateRun(set);
    expect(passed.status, `${passed.stdout}\n${passed.stderr}`).toBe(0);

    // A pick naming no counts row of the page's read, a blank reason, a route the stem does not hold or a lock key is refused with no write.
    const badPicks: { stem: string; pick: { route: string; topic: string; rationale: string } }[] = [
      { stem: antsStem, pick: { route: '/ants/buffalo-ny', topic: 'no such topic', rationale: 'Names no counts row of the read.' } },
      { stem: antsStem, pick: { route: '/ants/buffalo-ny', topic: 'treatment cost', rationale: ' ' } },
      { stem: antsStem, pick: { route: '/wasps/buffalo-ny', topic: 'safety for pets', rationale: 'A route the stem does not hold.' } },
      { stem: landingPage.stem, pick: { route: '/locations/buffalo-ny', topic: LOCK_OFFERED, rationale: 'A lock key takes a waiver, not a ban.' } }
    ];
    for (const bad of badPicks) {
      const copy = copySet(set);
      const before = snapshot(path.join(copy.wireframes, 'wireframes'));
      editYaml<WfSidecar>(wfPaths(copy.wireframes).sidecar(bad.stem), (sidecar) => ({ ...sidecar, punished_bans: [bad.pick] }));
      const refused = assemble(copy);
      expect(refused.status, `${bad.pick.topic}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
      expect(`${refused.stdout}${refused.stderr}`, bad.pick.topic).toContain('SOURCE_UNRESOLVED');
      expect(snapshot(path.join(copy.wireframes, 'wireframes')), `${bad.pick.topic} wrote nothing`).toEqual(before);
    }
  });

  test('[wf-p3] the gate accepts a punished drop or ban naming a real read, topic and reason whatever the share, and refuses a missing one (criterion 2)', () => {
    const set = handSet(['ants']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set);
    expectOk(assemble(set), 'assemble');
    const landingPage = factOf(set, '/locations/buffalo-ny');
    const landingRead = landingPage.evidence.kind === 'read' ? landingPage.evidence.read.id : '';
    const landingStem = landingPage.stem;

    // A ban entry naming a real read and topic with a reason passes whatever the punished share says.
    editYaml<WfPageBrief>(pageBriefFile(set.wireframes, '/ants/buffalo-ny'), (brief) => ({
      ...brief,
      prohibited_topics: [
        ...brief.prohibited_topics,
        {
          topic: 'treatment cost',
          reason: 'punished',
          source: `counts.yaml#${READ_OF.ants}`,
          counts: { usable_page1: 5, usable_page2: 5, winners_with: 3, page2_with: 0 },
          reads: [READ_OF.ants],
          rationale: 'The session judged the topic off this page.'
        }
      ]
    }));
    // A lock drop backed by a waiver naming the page's own read, the key and a reason passes whatever the share says.
    const goodWaiver = {
      section_id: 'services-grid',
      source_tier: 'lock',
      source_name: LOCK_OFFERED,
      reason: 'The session weighed the counts and dropped it.',
      template: landingPage.template_type,
      read: landingRead,
      counts: { usable_page1: 4, usable_page2: 4, winners_with: 2, page2_with: 1 }
    };
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(landingStem), (sidecar) => ({ ...sidecar, omission_waivers: [...sidecar.omission_waivers, goodWaiver] }));
    editYaml<WfPageBrief>(pageBriefFile(set.wireframes, '/locations/buffalo-ny'), (brief) => ({
      ...brief,
      locks: brief.locks.map((lock) => (lock.key === LOCK_OFFERED ? { key: LOCK_OFFERED, dropped: { reason: 'punished' } } : lock))
    }));
    const accepted = gateRun(set);
    expect(accepted.status, `${accepted.stdout}\n${accepted.stderr}`).toBe(0);

    // Ban entries naming a missing read, a missing topic or a blank reason are refused.
    const badBans: [string, WfProhibitedTopic][] = [
      ['missing read', { topic: 'treatment cost', reason: 'punished', source: 'counts.yaml#no-such-read', reads: ['no-such-read'], rationale: 'Names a read counts.yaml lacks.' }],
      ['missing topic', { topic: 'no such topic', reason: 'punished', source: `counts.yaml#${READ_OF.ants}`, reads: [READ_OF.ants], rationale: 'Names a topic counts.yaml lacks.' }],
      ['blank reason', { topic: 'treatment cost', reason: 'punished', source: `counts.yaml#${READ_OF.ants}`, reads: [READ_OF.ants], rationale: ' ' }]
    ];
    for (const [label, entry] of badBans) {
      const copy = copySet(set);
      editYaml<WfPageBrief>(pageBriefFile(copy.wireframes, '/ants/buffalo-ny'), (brief) => ({ ...brief, prohibited_topics: [...brief.prohibited_topics, entry] }));
      const refused = gateRun(copy);
      expect(refused.status, `${label}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
      expect(refused.stdout, label).toContain('SOURCE_UNRESOLVED');
    }

    // A drop backed by a waiver naming no read, a read the page does not draw on, or a blank reason, and a drop with no waiver, are refused.
    const badDrops: [string, object | null][] = [
      ['a read the page does not draw on', { ...goodWaiver, read: 'no-such-read' }],
      ['no read', { ...goodWaiver, read: undefined }],
      ['blank reason', { ...goodWaiver, reason: ' ' }],
      ['no waiver', null]
    ];
    for (const [label, waiver] of badDrops) {
      const copy = copySet(set);
      editYaml<WfSidecar>(wfPaths(copy.wireframes).sidecar(landingStem), (sidecar) => ({
        ...sidecar,
        omission_waivers: [
          ...sidecar.omission_waivers.filter((waiver) => !(waiver.source_tier === 'lock' && waiver.source_name === LOCK_OFFERED)),
          ...(waiver === null ? [] : [waiver as WfWaiver])
        ]
      }));
      const refused = gateRun(copy);
      expect(refused.status, `${label}\n${refused.stdout}\n${refused.stderr}`).toBe(1);
    }
  });

  test('[wf-p4] assembly and traceability refuse a blank reason on a not-offered lock waiver', () => {
    const set: WfSet = handFinal(['ants']);
    expectOk(gateRun(set), 'traceability');
    const stem: string = factOf(set, '/locations/buffalo-ny').stem;
    editYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(stem), (sidecar: WfSidecar) => ({
      ...sidecar,
      omission_waivers: sidecar.omission_waivers.map((waiver: WfWaiver) => (waiver.source_name === LOCK_NOT_OFFERED ? { ...waiver, reason: ' ' } : waiver))
    }));
    const before: Record<string, string> = snapshot(path.join(set.wireframes, 'wireframes'));
    const assembled: Run = assemble(set);
    expect(assembled.status, `${assembled.stdout}\n${assembled.stderr}`).toBe(1);
    expect(snapshot(path.join(set.wireframes, 'wireframes')), 'briefs unchanged').toEqual(before);
    const gated: Run = gateRun(set);
    expect(gated.status, `${gated.stdout}\n${gated.stderr}`).toBe(1);
  });

  test('[wf-f1] required topics survive an operator-added section on base and split stems', () => {
    const set: WfSet = handSet(['ants', 'mosquitoes']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set, { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' });
    const stem: string = factOf(set, '/ants/buffalo-ny').stem;
    const topic: string = 'Verified customer experiences';
    const required: { topic: string; source: WfSource }[] = [{ topic, source: { kind: 'operator', ref: `overrides.yaml#${stem}.required_topics.testimonials` } }];
    writeYaml(wfPaths(set.wireframes).overrides, { [stem]: { required_sections: ['testimonials'], required_topics: { testimonials: [topic] } } });
    expectOk(assemble(set), 'assemble');
    for (const route of ['/ants/buffalo-ny', '/mosquitoes/buffalo-ny']) {
      const page: WfPageBrief = pageBrief(set, route);
      const brief: WfStemBrief = readYaml<WfStemBrief>(wfPaths(set.wireframes).stemBrief(page.stem));
      for (const sections of [page.required_sections, brief.required_sections]) {
        expect(sections.find((section: WfSection) => section.section_id === 'testimonials')!.required_topics, route).toEqual(required);
      }
    }
    expectOk(gateRun(set), 'traceability');
  });

  test('[psb-c1] every page brief section takes its sidecar section brief, and a sidecar brief edit reaches every page brief of that stem', () => {
    const split: WfSplit = { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' };
    const geo = '/locations/buffalo-ny/amherst';
    const set: WfSet = handSet(['ants', 'mosquitoes']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set, split);
    const w = wfPaths(set.wireframes);
    // The split sidecar resolves service-intro in its own words, so a page reading its base stem's text shows.
    const splitStem = `${factOf(set, split.route).stem}-${split.suffix}`;
    const splitText = 'Say what changes for this pest in the warm months first.';
    editYaml<WfSidecar>(w.sidecar(splitStem), (sidecar) => ({ ...sidecar, sections: sidecar.sections.map((section) => (section.id === 'service-intro' ? { ...section, resolution_brief: splitText } : section)) }));
    const baseIntro = readYaml<WfSidecar>(w.sidecar(factOf(set, split.route).stem)).sections.find((section: WfSidecarSection) => section.id === 'service-intro')!;
    expect(baseIntro.resolution_brief, 'the base stem keeps its own service-intro text').not.toBe(splitText);
    expectOk(assemble(set), 'assemble');
    expect(readYaml<WfPageBrief>(w.pageBrief(splitStem, split.route)).required_sections.find((section) => section.section_id === 'service-intro')?.resolution_brief, `${split.route} takes its own sidecar`).toBe(splitText);
    const stems: string[] = fs.readdirSync(path.join(set.wireframes, '_section-source-map')).map((file: string) => file.replace(/\.yaml$/, ''));
    const briefedRoutes = (stem: string): string[] => readYaml<WfSidecar>(w.sidecar(stem)).routes.filter((route: string) => fs.existsSync(w.pageBrief(stem, route))).sort();
    // A section is live on a page when a card topic of the page's read lands in it.
    const live = (section: WfSection): boolean => section.required_topics.some((topic) => topic.source.kind === 'consensus' || topic.source.kind === 'rare');
    const liveRoutes: string[] = [];
    for (const stem of stems) {
      const sidecar: WfSidecar = readYaml<WfSidecar>(w.sidecar(stem));
      for (const route of briefedRoutes(stem)) {
        const brief: WfPageBrief = readYaml<WfPageBrief>(w.pageBrief(stem, route));
        for (const section of brief.required_sections) {
          const own: WfSidecarSection | undefined = sidecar.sections.find((entry: WfSidecarSection) => entry.id === section.section_id);
          expect(own, `${route} ${section.section_id} sidecar section`).toBeDefined();
          expect(section.resolution_brief, `${route} ${section.section_id}`).toBe(own!.resolution_brief);
          if (live(section)) liveRoutes.push(route);
        }
      }
    }
    // The geo page holds no card section now: geo pages are facts-only (no_read) under geo-pages-own-stem.
    for (const route of [split.route, '/ants/buffalo-ny', '/ants', '/mosquitoes']) expect(liveRoutes, `${route} has a live card section`).toContain(route);

    const stem: string = factOf(set, '/ants').stem;
    const routes: string[] = briefedRoutes(stem);
    expect(routes.filter((route: string) => liveRoutes.includes(route)).length, `${stem} has several pages with live cards`).toBeGreaterThan(1);
    const text = 'Settle what the visitor came to check before anything else.';
    editYaml<WfSidecar>(w.sidecar(stem), (sidecar) => ({ ...sidecar, sections: sidecar.sections.map((section) => (section.id === 'service-intro' ? { ...section, resolution_brief: text } : section)) }));
    const rerun: Run = assemble(set);
    expectOk(rerun, 'assemble after the sidecar edit');
    expect(tagged(rerun.stdout, 'CHANGED')).toEqual(routes);
    for (const route of routes) expect(readYaml<WfPageBrief>(w.pageBrief(stem, route)).required_sections.find((section) => section.section_id === 'service-intro')?.resolution_brief, route).toBe(text);
  });

  test('[psb-c2] a card sub-point equal to a page ban or a stem operator topic is not emitted from the card, and the other sub-points stay', () => {
    const set: WfSet = handSet(['ants']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    const antsRead: string = READ_OF.ants!;
    editYaml<WfCard>(cardFile(set, antsRead), (card) => ({
      ...card,
      topics: card.topics.map((topic) => (topic.topic === 'treatment cost' ? { ...topic, required_topics: ['inspection visit', 'follow-up visit', 'safety for pets', 'standing water'] } : topic))
    }));
    pool(set);
    // The evidence ban: the ants read's counts row for 'safety for pets' says not offered.
    editYaml<CountsFile>(path.join(set.evidence, 'counts.yaml'), (counts) => ({
      reads: counts.reads.map((entry) => (entry.read === antsRead ? { ...entry, topics: entry.topics.map((row: TopicCounts) => (row.topic === 'safety for pets' ? { ...row, not_offered: true } : row)) } : entry))
    }));
    writeSidecars(set);
    const cityStem: string = factOf(set, '/ants/buffalo-ny').stem;
    expect(factOf(set, '/ants').stem, 'the hub sits on another stem').not.toBe(cityStem);
    writeYaml(wfPaths(set.wireframes).overrides, { [cityStem]: { prohibited_topics: ['follow-up visit'], required_topics: { faq: ['inspection visit'] } } });
    expectOk(assemble(set), 'assemble');

    const topicsOf = (brief: WfPageBrief): { section: string; topic: string; kind: string }[] =>
      brief.required_sections.flatMap((section: WfSection) => section.required_topics.map((topic) => ({ section: section.section_id, topic: topic.topic, kind: topic.source.kind })));
    const city: WfPageBrief = pageBrief(set, '/ants/buffalo-ny');
    expect(city.prohibited_topics.map((topic) => topic.topic)).toEqual(expect.arrayContaining(['follow-up visit', 'safety for pets']));
    const cityTopics = topicsOf(city);
    for (const banned of ['follow-up visit', 'safety for pets']) expect(cityTopics.filter((entry) => entry.topic === banned), `${banned} on the city page`).toEqual([]);
    expect(cityTopics.filter((entry) => entry.topic === 'inspection visit'), 'the operator entry once, in faq').toEqual([{ section: 'faq', topic: 'inspection visit', kind: 'operator' }]);
    for (const kept of ['treatment cost', 'standing water']) expect(cityTopics.filter((entry) => entry.topic === kept), `${kept} on the city page`).toEqual([{ section: 'service-intro', topic: kept, kind: 'consensus' }]);

    // The hub shares the read but not the city stem's overrides: only its own evidence ban leaves its sub-points.
    const hubTopics = topicsOf(pageBrief(set, '/ants'));
    expect(hubTopics.filter((entry) => entry.topic === 'safety for pets'), 'safety for pets on the hub').toEqual([]);
    for (const kept of ['treatment cost', 'inspection visit', 'follow-up visit', 'standing water']) expect(hubTopics.filter((entry) => entry.topic === kept), `${kept} on the hub`).toEqual([{ section: 'service-intro', topic: kept, kind: 'consensus' }]);
    expectOk(gateRun(set), 'traceability');
  });

  test('[wf-c12] a card with an unknown key stops assembly naming wireframing, and no product file names the old brief keys', () => {
    const set = handSet(['ants']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set);
    editYaml<WfCard>(cardFile(set, READ_OF.ants!), (card) => ({ ...card, must_cover: [] }));
    const refused = assemble(set);
    expect(refused.status).toBe(1);
    const said = `${refused.stdout}${refused.stderr}`;
    expect(said).toContain('must_cover');
    expect(said).toContain('unknown key');
    expect(said).toContain('rerun wireframing');
    const oldKeys = [['must', 'include'], ['banned', 'topics']].map((parts: string[]) => parts.join('_'));
    expect(productHits([WF_SKILL, BATCH_SKILL, READER_DIR], oldKeys)).toEqual([]);
  });

  test('[wf-c13] route facts give every local page its own office, else its landing office, else its parent office, and each page brief carries that office', () => {
    const set = twoOfficeSet();
    expectOk(planUnits(set), 'plan-units');
    const offices = Object.fromEntries(routeFacts(set).map((page: WfPage) => [page.route, page.office ?? null]));
    expect(offices).toEqual({
      '/': null,
      '/ants': null,
      '/wasps': null,
      '/locations/buffalo-ny': 'buffalo-ny',
      '/locations/buffalo-ny/amherst': 'buffalo-ny',
      '/ants/buffalo-ny': 'buffalo-ny',
      [NIAGARA_LANDING]: NIAGARA,
      [NIAGARA_WASPS]: NIAGARA
    });
    writeCards(set);
    pool(set);
    writeSidecars(set);
    expectOk(assemble(set), 'assemble');
    const briefed = Object.fromEntries(pageBriefsOf(set).map((brief: WfPageBrief) => [brief.route, brief.office ?? null]));
    for (const [route, office] of Object.entries(offices)) if (office !== null || route in briefed) expect(briefed[route], route).toBe(office);
    const gate = gateRun(set);
    expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);
  });

  test('[wf-c14] two offices sharing a stem: each page brief names only its own read and its own office records, a stale office stops assembly naming plan-units.ts, and an <office> stem ref resolves per office', () => {
    const set = twoOfficeSet();
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set);
    const prepared = copySet(set);
    const passes = (copy: WfSet): void => {
      const gate = gateRun(copy);
      expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);
    };
    const refuses = (copy: WfSet, prefix: string, part: string): void => {
      const gate = gateRun(copy);
      expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(1);
      expect(
        gateOf(gate).details.some((detail: string) => detail.startsWith(prefix) && detail.includes(part)),
        `${prefix} ... ${part}\n${gateOf(gate).details.join('\n')}`
      ).toBe(true);
    };
    const w = (copy: WfSet) => wfPaths(copy.wireframes);
    const cityStem = factOf(set, '/ants/buffalo-ny').stem;
    const hubStem = factOf(set, '/ants').stem;
    const editSidecarSection = (copy: WfSet, stem: string, id: string, change: (section: WfSidecarSection) => WfSidecarSection): void =>
      editYaml<WfSidecar>(w(copy).sidecar(stem), (sidecar) => {
        expect(sidecar.sections.some((section) => section.id === id), `${stem} has ${id}`).toBe(true);
        return { ...sidecar, sections: sidecar.sections.map((section) => (section.id === id ? change(section) : section)) };
      });

    // The recorded sidecar form: the local-area ref names the first office.
    expectOk(assemble(set), 'assemble');
    expectOwnSources(set);
    passes(set);

    // The §Local Area literal: the stem brief keeps <office>, which resolves once per office of the stem's pages.
    const literal = copySet(prepared);
    editSidecarSection(literal, cityStem, 'local-area', (section) => ({ ...section, source_name: 'locations/<office>/geo-areas.md' }));
    expectOk(assemble(literal), 'assemble <office>');
    expectOwnSources(literal);
    expect(readYaml<WfStemBrief>(w(literal).stemBrief(cityStem)).required_sections.find((section) => section.section_id === 'local-area')?.source).toEqual({
      kind: 'client_fact',
      ref: 'locations/<office>/geo-areas.md'
    });
    passes(literal);
    const missingOffice = copySet(literal);
    fs.rmSync(path.join(missingOffice.business, 'locations', NIAGARA, 'geo-areas.md'));
    refuses(missingOffice, `SOURCE_UNRESOLVED: ${cityStem} source:`, NIAGARA);
    const noOffice = copySet(literal);
    editYaml<WfStemBrief>(w(noOffice).stemBrief(hubStem), (brief) => ({
      ...brief,
      required_sections: brief.required_sections.map((section, index) => (index === 0 ? { ...section, source: { kind: 'client_fact', ref: 'locations/<office>/geo-areas.md' } } : section))
    }));
    refuses(noOffice, `SOURCE_UNRESOLVED: ${hubStem} source:`, '<office>');

    // A page brief default resolves to a library id or its section's own id, nothing else.
    const strayDefault = copySet(set);
    editYaml<WfPageBrief>(pageBriefFile(strayDefault.wireframes, NIAGARA_LANDING), (brief) => ({
      ...brief,
      required_sections: brief.required_sections.map((section, index) => (index === 0 ? { ...section, source: { kind: 'default', ref: 'no-such-section' } } : section))
    }));
    refuses(strayDefault, `SOURCE_UNRESOLVED: ${NIAGARA_LANDING} source:`, 'no-such-section');

    // Route facts with no office on a page citing locations/: assembly stops naming plan-units.ts.
    const stale = copySet(prepared);
    editYaml<{ pages: WfPage[] }>(path.join(stale.evidence, 'route-facts.yaml'), (facts) => ({
      pages: facts.pages.map(({ office, ...page }: WfPage) => (page.route === NIAGARA_WASPS ? page : { ...page, ...(office === undefined ? {} : { office }) }))
    }));
    const stopped = assemble(stale);
    expect(stopped.status).toBe(1);
    const said = `${stopped.stdout}${stopped.stderr}`;
    expect(said).toContain('EVIDENCE_STALE');
    expect(said).toContain(NIAGARA_WASPS);
    expect(said).toContain('plan-units.ts');
    expect(said).not.toContain('pool-cards.ts');

    const directLocationFact = copySet(prepared);
    const coverageRef = 'locations/coverage.md';
    fs.writeFileSync(path.join(directLocationFact.business, coverageRef), '# Service coverage\nWasp removal is offered across the Buffalo service area.\n');
    editSidecarSection(directLocationFact, hubStem, 'service-intro', (section) => ({ ...section, source_tier: 'client_fact', source_name: coverageRef }));
    const directStop = assemble(directLocationFact);
    expect(directStop.status, `${directStop.stdout}\n${directStop.stderr}`).toBe(1);
    expect(directStop.stderr).toContain('EVIDENCE_STALE');
    expect(directStop.stderr).toContain('plan-units.ts');

    // Any other client_fact ref on a page with no office keeps the sidecar ref.
    const otherFact = copySet(prepared);
    editSidecarSection(otherFact, hubStem, 'hero', (section) => ({ ...section, source_tier: 'client_fact', source_name: 'facts/gbp-profiles.yaml' }));
    expectOk(assemble(otherFact), 'assemble other client_fact');
    expect(pageBrief(otherFact, '/ants').required_sections.find((section) => section.section_id === 'hero')?.source).toEqual({ kind: 'client_fact', ref: 'facts/gbp-profiles.yaml' });
  });

  test('[wf-a1] every page brief copies services and page_role from its route facts, and each geo page brief names its own area with one local-area topic for it on the section source', () => {
    const set = wireTwoAreaSet(twoAreaSet());
    expectOk(assemble(set), 'assemble');
    const briefs = pageBriefsOf(set);
    expect(briefs.length).toBeGreaterThan(0);
    for (const brief of briefs) {
      const page = factOf(set, brief.route);
      expect(brief.services, `${brief.route} services`).toEqual(page.services);
      expect(brief.page_role, `${brief.route} page_role`).toBe(page.page_role);
      expect(brief.area, `${brief.route} area`).toBe(page.area);
      if (page.area === undefined) {
        expect(areaTopicsOf(brief.required_sections), brief.route).toEqual([]);
        continue;
      }
      const localArea = brief.required_sections.find((section: WfSection) => section.section_id === 'local-area');
      expect(localArea, `${brief.route} local-area`).toBeDefined();
      expect(areaTopicsOf(brief.required_sections), brief.route).toEqual([{ section_id: 'local-area', topic: areaTopic(page.area), source: localArea!.source }]);
    }
    // Copying a stem member's services or page_role instead of the page's own would pass on a stem whose pages agree.
    const serviceStem = factOf(set, '/ants').stem;
    expect(new Set(briefs.filter((brief: WfPageBrief) => brief.stem === serviceStem).map((brief: WfPageBrief) => JSON.stringify(brief.services))).size).toBeGreaterThan(1);

    const landing = pageBrief(set, '/locations/buffalo-ny');
    const [amherst, cheektowaga] = [pageBrief(set, AMHERST), pageBrief(set, CHEEKTOWAGA)];
    expect(amherst.stem).toBe(cheektowaga.stem);
    expect(amherst.stem, 'geo pages keep their own stem off the landing stem').not.toBe(landing.stem);
    expect(landing.page_role).not.toBe(amherst.page_role);
    expect(landing.area).toBeUndefined();
    expect(areaTopicsOf(landing.required_sections)).toEqual([]);
    expect(amherst.area).not.toBe(cheektowaga.area);
    expect(areaTopicsOf(amherst.required_sections)).not.toEqual(areaTopicsOf(cheektowaga.required_sections));
    // The stem brief, which a page without a brief reads, holds no area topic.
    expect(areaTopicsOf(readYaml<WfStemBrief>(wfPaths(set.wireframes).stemBrief(landing.stem)).required_sections)).toEqual([]);
    const gate = gateRun(set);
    expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);
  });

  test('[wf-a2] a stem holding a page with an area and no local-area fails the gate AREA_SECTION_MISSING, and a set with no facts/local.md assembles and passes', () => {
    const fresh = twoAreaSet();
    fs.rmSync(path.join(fresh.business, 'facts', 'local.md'));
    const noLocal = wireTwoAreaSet(fresh);
    expectOk(assemble(noLocal), 'assemble without facts/local.md');
    expect(areaTopicsOf(pageBrief(noLocal, AMHERST).required_sections)).toHaveLength(1);
    const pass = gateRun(noLocal);
    expect(pass.status, `${pass.stdout}\n${pass.stderr}`).toBe(0);

    const missing = wireTwoAreaSet(twoAreaSet());
    const areaStem = factOf(missing, AMHERST).stem;
    expect(routeFacts(missing).filter((page: WfPage) => page.stem === areaStem).map((page: WfPage) => page.page_role)).not.toContain('city_service');
    editYaml<WfSidecar>(wfPaths(missing.wireframes).sidecar(areaStem), (sidecar) => ({ ...sidecar, sections: sidecar.sections.filter((section: WfSidecarSection) => section.id !== 'local-area') }));
    expectOk(assemble(missing), 'assemble without local-area');
    expect(areaTopicsOf(pageBrief(missing, AMHERST).required_sections)).toEqual([]);
    const gate = gateRun(missing);
    expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(1);
    expect(gateOf(gate).codes).toEqual(['AREA_SECTION_MISSING']);
    expect(gateOf(gate).details.some((detail: string) => detail.startsWith(`AREA_SECTION_MISSING: ${areaStem} sections:`)), gateOf(gate).details.join('\n')).toBe(true);
  });

  test('[wf-c9] no skill or blueprint file names the removed competitor research', () => {
    const removed = [
      ['Web', 'Search'].join(''),
      ['ia', 'sections.yaml'].join('-'),
      ['_section', 'research.yaml'].join('-'),
      ['ia', 'extraction'].join('_'),
      ['ia', 'gap'].join('_'),
      ['max_competitors', 'per_template'].join('_'),
      ['max_total', 'research_pages'].join('_'),
      ['page-section', 'intelligence'].join('-'),
      ['research', 'status'].join('_'),
      ['domain', 'only'].join('_'),
      ['domain', 'only'].join('-')
    ];
    const blueprints = IA_BLUEPRINTS.map((file: string) => path.join(BLUEPRINT_DIR, file));
    expect(productHits([WF_SKILL, BATCH_SKILL, ...blueprints], removed)).toEqual([]);
  });

  test('[wf-c7] the skill scripts hold no stem-list parser of their own', () => {
    expect(fs.existsSync(path.join(READER_DIR, 'wireframe.ts')), 'shared reader').toBe(true);
    const scripts = fs.readdirSync(WF_SCRIPTS).filter((file: string) => file.endsWith('.ts')).map((file: string) => path.join(WF_SCRIPTS, file));
    expect(productHits(scripts, [['##', 'Sections'].join(' ')])).toEqual([]);
  });

  test('[wf-c1] the recorded Buffalo run replays: lists pass the hook, home exists, every page has one brief, locks are hosted or waived, gate passes', () => {
    const set = expectReplayPasses('buffalo');
    const w = wfPaths(set.wireframes);
    expect(fs.existsSync(w.stemList('home')), 'home stem').toBe(true);
    const counts = readYaml<CountsFile>(path.join(set.evidence, 'counts.yaml'));
    const withFacts = routeFacts(set).filter(
      (page: WfPage) => page.evidence.kind === 'read' || page.services.length > 0 || page.locks.length > 0 || page.disclosures.length > 0 || page.office !== undefined
    );
    expect(withFacts.length).toBeGreaterThan(0);
    for (const page of withFacts) {
      const file = pageBriefFile(set.wireframes, page.route);
      const brief = readYaml<WfPageBrief>(file);
      expect(path.relative(path.join(set.wireframes, 'wireframes', 'briefs'), file).split(path.sep)[0], `${page.route} brief folder`).toBe(brief.stem);
      const sidecar = readYaml<WfSidecar>(w.sidecar(brief.stem));
      for (const lock of brief.locks) {
        if (lock.dropped === undefined) {
          expect(brief.required_sections.map((section) => section.section_id), `${page.route} ${lock.key}`).toContain(lock.section_id!);
          expect(sidecar.sections.find((section) => section.id === lock.section_id)?.topics, `${page.route} ${lock.key}`).toContain(lock.key);
          continue;
        }
        const waiver = sidecar.omission_waivers.find((entry) => entry.source_name === lock.key);
        expect(waiver, `${page.route} ${lock.key} waiver`).toBeDefined();
        if (waiver!.source_tier === 'lock') {
          const row = counts.reads.find((entry) => entry.read === waiver!.read)?.topics.find((entry: TopicCounts) => entry.topic === lock.key);
          expect(waiver!.counts).toEqual({ usable_page1: row!.usable_page1, usable_page2: row!.usable_page2, winners_with: row!.winners_with, page2_with: row!.page2_with });
        } else {
          expect(waiver!.source_tier).toBe('client_fact');
          expect(waiver!.ref, `${page.route} ${lock.key} record path`).toBeDefined();
        }
      }
    }
  });

  test('[wf-c3-recorded] the recorded Buffalo prep closed without stopping, logged the thin read count, and the thin pages briefs record the model call', () => {
    const { set } = replayOf('buffalo');
    const steps = stepsOf('buffalo');
    expect(steps.find((step: WfStep) => step.step === 'prep-gate')?.exit).toBe(0);
    expect(steps.some((step: WfStep) => step.step.startsWith('accept')), 'no acceptance step').toBe(false);
    const replayed = planUnits(set);
    expectOk(replayed, 'plan-units');
    const bedBugsRead = READ_OF['bed-bugs']!;
    const bedBugs = readYaml<ReadCountsFile>(path.join(set.evidence, 'reads.yaml')).reads.find((entry) => entry.read === bedBugsRead)!;
    for (const route of ['/bed-bugs', '/bed-bugs/buffalo-ny']) {
      expect(replayed.stdout).toContain(`READ_NOTE ${route} ${bedBugsRead} usable_page1 ${bedBugs.usable_page1}`);
      const evidence = pageBrief(set, route).evidence;
      expect(evidence.kind, route).toBe('read');
      const call = evidence.kind === 'read' ? evidence.call : undefined;
      expect(['sections', 'facts_only'], `${route} call`).toContain(call!.use);
      expect((call?.rationale ?? '').trim().length, `${route} rationale`).toBeGreaterThan(0);
    }
  });

  test('[wf-c4a-recorded] withheld pages added after wireframing joined through the batch tools, and the finalize rerun names every changed brief', () => {
    const steps = stepsOf('buffalo');
    for (const name of ['reconcile-add', 'sync-units']) expect(steps.find((step: WfStep) => step.step === name)?.exit, name).toBe(0);
    const firstScope = readYaml<PagePlan>(path.join(wfRec('buffalo'), 'inputs', 'scope-first.yaml')).routes.map((entry: PlanEntry) => entry.route);
    const withheld = readYaml<PagePlan>(path.join(wfRec('buffalo'), 'inputs', 'scope.yaml'))
      .routes.map((entry: PlanEntry) => entry.route)
      .filter((route: string) => !firstScope.includes(route));
    expect(withheld.length).toBeGreaterThan(0);
    const first = recDeliverable(path.join(wfRec('buffalo'), 'first'), 'wireframes', 'buffalo');
    const briefsOf = (w: string): Map<string, string> =>
      new Map(
        filesUnder(path.join(w, 'wireframes', 'briefs'))
          .filter((file: string) => path.dirname(file) !== path.join(w, 'wireframes', 'briefs'))
          .map((file: string) => [readYaml<WfPageBrief>(file).route, fs.readFileSync(file, 'utf8')])
      );
    const before = briefsOf(first);
    const after = briefsOf(recRun('buffalo', 'wireframes'));
    for (const route of withheld) {
      expect(before.has(route), `${route} absent before`).toBe(false);
      expect(after.has(route), `${route} briefed after`).toBe(true);
    }
    const changed = [...before.keys()].filter((route: string) => after.get(route) !== before.get(route)).sort();
    const { assembled } = replayFrom('buffalo', first);
    expect(tagged(assembled.stdout, 'CHANGED')).toEqual(changed);
  });

  test('[wf-a3] the recorded Buffalo first round reassembles from its own inputs and model outputs to the committed first/ stem lists and briefs', () => {
    const firstRoot = path.join(wfRec('buffalo'), 'first');
    const set: WfSet = { ...replaySet('buffalo'), scope: path.join(wfRec('buffalo'), 'inputs', 'scope-first.yaml') };
    fs.rmSync(set.evidence, { recursive: true, force: true });
    fs.cpSync(recDeliverable(firstRoot, 'evidence', 'buffalo'), set.evidence, { recursive: true });
    expectOk(planUnits(set), 'buffalo first plan-units');
    pool(set, WF_ROUTE.buffalo);
    const recorded = recDeliverable(firstRoot, 'wireframes', 'buffalo');
    fs.cpSync(path.join(recorded, '_section-source-map'), path.join(set.wireframes, '_section-source-map'), { recursive: true });
    expectOk(assemble(set), 'buffalo first assemble');
    expect(snapshot(path.join(set.wireframes, 'wireframes'))).toEqual(snapshot(path.join(recorded, 'wireframes')));
  });

  test('[wf-c5a] every recorded Buffalo geo page brief is facts-only (no_read) on the service-area stem', () => {
    const { set } = replayOf('buffalo');
    const scope = readYaml<PagePlan>(set.scope).routes;
    const geo = scope.filter((entry: PlanEntry) => entry.page_role === 'geo_area');
    expect(geo.length).toBeGreaterThan(0);
    for (const entry of geo) {
      const brief = pageBrief(set, entry.route);
      expect(brief.evidence, `${entry.route} evidence`).toEqual({ kind: 'facts_only', reason: 'no_read' });
    }
  });

  test('[wf-c5b] every recorded Buffalo office service page has the local-area section', () => {
    const { set } = replayOf('buffalo');
    const w = wfPaths(set.wireframes);
    const cityPages = routeFacts(set).filter((page: WfPage) => page.page_role === 'city_service');
    expect(cityPages.length).toBeGreaterThan(0);
    for (const page of cityPages) {
      const brief = pageBrief(set, page.route);
      expect(brief.required_sections.map((section) => section.section_id), page.route).toContain('local-area');
      expect(readYaml<WfStemBrief>(w.stemBrief(brief.stem)).required_sections.map((section) => section.section_id), brief.stem).toContain('local-area');
    }
  });

  test('[wf-c6a] the recorded Buffalo lock with no record offering is logged, hosted by no section, and waived on the record', () => {
    const { set, assembled } = replayOf('buffalo');
    const notOffered = routeFacts(set).flatMap((page: WfPage) => page.locks.filter((lock: WfLockFact) => !lock.offered).map((lock: WfLockFact) => ({ route: page.route, key: lock.key })));
    expect(notOffered.length).toBeGreaterThan(0);
    for (const { route, key } of notOffered) {
      expect(assembled.stdout).toContain(`LOCK_NOT_OFFERED ${route} ${key}`);
      const brief = pageBrief(set, route);
      expect(brief.locks).toContainEqual({ key, dropped: { reason: 'not_offered' } });
      const sidecar = readYaml<WfSidecar>(wfPaths(set.wireframes).sidecar(brief.stem));
      expect(sidecar.sections.some((section) => section.topics.includes(key)), `${key} hosted`).toBe(false);
      expect(sidecar.omission_waivers).toContainEqual(expect.objectContaining({ source_tier: 'client_fact', source_name: key, ref: expect.any(String) }));
    }
  });

  test('[wf-c8] the recorded national and e-commerce runs replay to stem lists and briefs the gate passes', () => {
    for (const name of ['national', 'ecommerce'] as WfCase[]) expectReplayPasses(name);
  });

  test('[psb-c3] on the recorded replays and the recorded Buffalo first round, every page brief section takes its sidecar section brief', () => {
    const sets: { label: string; wireframes: string }[] = [
      ...WF_CASES.map((name: WfCase) => ({ label: name, wireframes: replayOf(name).set.wireframes })),
      { label: 'buffalo first', wireframes: recDeliverable(path.join(wfRec('buffalo'), 'first'), 'wireframes', 'buffalo') }
    ];
    for (const { label, wireframes } of sets) {
      const w = wfPaths(wireframes);
      const briefs: string = path.join(wireframes, 'wireframes', 'briefs');
      const files: string[] = filesUnder(briefs).filter((file: string) => path.dirname(file) !== briefs);
      expect(files.length, `${label} page briefs`).toBeGreaterThan(0);
      const differs: string[] = files.flatMap((file: string) => {
        const brief: WfPageBrief = readYaml<WfPageBrief>(file);
        const sidecar: WfSidecar = readYaml<WfSidecar>(w.sidecar(brief.stem));
        return brief.required_sections
          .filter((section: WfSection) => section.source.kind !== 'operator')
          .filter((section: WfSection) => section.resolution_brief !== sidecar.sections.find((entry: WfSidecarSection) => entry.id === section.section_id)?.resolution_brief)
          .map((section: WfSection) => `${brief.route} ${section.section_id}`);
      });
      expect(differs, `${label}: page brief sections whose brief is not the sidecar's`).toEqual([]);
    }
  });

  test('[wf-c10] stages.json lists stage 6 wireframes as real and every case is recorded', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages.find((stage) => stage.n === 6)).toMatchObject({ n: 6, name: 'wireframes', mode: 'real' });
    for (const name of WF_CASES) expect(fs.existsSync(path.join(wfRec(name), 'meta.json')), name).toBe(true);
  });
});

// ---------- plan-units pins: national and e-commerce scopes stay byte-equal ----------

// plan-units output on the recorded national and e-commerce replay scopes before geo-pages-own-stem: route-facts.yaml
// and units/ are the recordings (byte-equal at framework 682e96b9e); stdout, manifest.yaml and _batch-assignments.yaml
// are in plan-units-before/<label>/ with the run root written as <root>. Buffalo rows went with the borrows mechanism.
const PLAN_UNITS_BEFORE = path.join(FIXTURES, 'plan-units-before');
const PLAN_UNITS_SCOPES: readonly { label: string; name: WfCase; scope: () => string; evidence: () => string }[] = [
  { label: 'national', name: 'national', scope: () => scopeFile('national'), evidence: () => recRun('national', 'evidence') },
  { label: 'ecommerce', name: 'ecommerce', scope: () => scopeFile('ecommerce'), evidence: () => recRun('ecommerce', 'evidence') }
];

describe('[gsp-c2] plan-units output on the geo-free scopes stays byte-equal (geo-service-pages criterion 2)', () => {
  for (const { label, name, scope, evidence } of PLAN_UNITS_SCOPES) {
    test(`${label}: plan-units output is byte-equal to its output before geo-pages-own-stem`, () => {
      const set = { ...replaySet(name), scope: scope() };
      const result = planUnits(set);
      expectOk(result, `${label} plan-units`);
      const before = (file: string): string => fs.readFileSync(path.join(PLAN_UNITS_BEFORE, label, file), 'utf8');
      const rooted = (text: string): string => text.replaceAll(set.root, '<root>');
      expect(fs.readFileSync(path.join(set.evidence, 'route-facts.yaml'), 'utf8'), 'route-facts.yaml').toBe(fs.readFileSync(path.join(evidence(), 'route-facts.yaml'), 'utf8'));
      expect(snapshot(path.join(set.evidence, 'units')), 'units/').toEqual(snapshot(path.join(evidence(), 'units')));
      expect(rooted(result.stdout), 'stdout').toBe(before('stdout.txt'));
      expect(rooted(fs.readFileSync(path.join(set.specs, 'manifest.yaml'), 'utf8')), 'manifest.yaml').toBe(before('manifest.yaml'));
      expect(rooted(fs.readFileSync(path.join(set.specs, '_batch-assignments.yaml'), 'utf8')), '_batch-assignments.yaml').toBe(before('_batch-assignments.yaml'));
    });
  }
});

// ---------- geo-pages-own-stem: geo pages take BASE_STEMS with facts-only evidence ----------

describe('[gso] geo-pages-own-stem: geo pages resolve to their own stems (criteria 1-5)', () => {
  const GEO_AREA = '/locations/buffalo-ny/alden';
  const GEO_SERVICE = `${GEO_AREA}/bed-bugs`;
  const geoService = (over: Partial<PlanEntry> = {}): PlanEntry => ({
    route: GEO_SERVICE, page_role: 'geo_service', office: 'buffalo-ny', area: 'Alden', services: ['bed-bugs'], parent: { route: '/locations/buffalo-ny' }, ...over
  });
  const gsoRow = (route: string): string => `│   │   └── 🔧 Bed Bug Exterminator in Alden | ${route} | SERVICE-AREA-COMBO | SERVICE-AREA-COMBO | "bed bug exterminator alden"`;
  const gsoChecked = (dir: string): Run => checkPlan(dir, recordedInputs('buffalo'));
  const gsoUnitRoutes = (set: WfSet): string[] =>
    fs.readdirSync(path.join(set.evidence, 'units')).flatMap((file: string) => readYaml<WfUnit>(path.join(set.evidence, 'units', file)).routes);

  test('[gso-c1] on the committed Buffalo page plan every geo_area page takes stem service-area with facts_only no_read evidence, and no page carries borrowed_from', () => {
    const base = replaySet('buffalo');
    // The committed page plan's full geo set: the cut evidence scope (criterion 4's scope) plus the
    // Sanborn and Niagara Falls geo entries, whose places need no row in the buffalo-office reads.yaml.
    const geoFull = path.join(base.root, 'gso-scope-geo.yaml');
    writeYaml(geoFull, {
      routes: [
        ...readYaml<PagePlan>(scopeFile('buffalo')).routes,
        ...readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes.filter(
          (entry: PlanEntry) => entry.page_role === 'geo_area' && entry.office !== 'buffalo-ny'
        )
      ]
    });
    const set = { ...base, scope: geoFull };
    const geo = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml')).routes.filter((entry: PlanEntry) => entry.page_role === 'geo_area');
    expect(geo.length).toBe(25);
    const result = planUnits(set);
    expectOk(result, 'plan-units on the committed-plan geo scope');
    for (const entry of geo) {
      const page = factOf(set, entry.route);
      expect(page.stem, `${entry.route} stem`).toBe('service-area');
      expect(page.evidence, `${entry.route} evidence`).toEqual({ kind: 'facts_only', reason: 'no_read' });
      expect(result.stdout, `${entry.route} FACTS_ONLY line`).toContain(`FACTS_ONLY ${entry.route} no_read`);
    }
    for (const page of routeFacts(set)) {
      expect(page.evidence, `${page.route} borrowed_from`).not.toHaveProperty('borrowed_from');
    }
  });

  test('[gso-c2] a geo_service entry takes stem service-area-combo with the same facts-only evidence and is in no unit', () => {
    const base = replaySet('buffalo');
    const scope = readYaml<PagePlan>(base.scope).routes;
    const scopeFile = path.join(base.root, 'gso-scope.yaml');
    writeYaml(scopeFile, {
      routes: [
        ...scope,
        {
          route: GEO_SERVICE, name: 'Bed Bug Exterminator in Alden', type: 'SERVICE-AREA-COMBO', page_type: 'SERVICE-AREA-COMBO',
          keyword: 'bed bug exterminator alden', tree_parent: GEO_AREA,
          page_role: 'geo_service', office: 'buffalo-ny', area: 'Alden', services: ['bed-bugs'], parent: { route: '/locations/buffalo-ny' }
        }
      ]
    });
    const set = { ...base, scope: scopeFile };
    const result = planUnits(set);
    expectOk(result, 'plan-units with a geo_service entry');
    const page = factOf(set, GEO_SERVICE);
    expect(page).toMatchObject({ page_role: 'geo_service', template_type: 'SERVICE-AREA-COMBO', office: 'buffalo-ny', area: 'Alden' });
    expect(page.stem).toBe('service-area-combo');
    expect(page.evidence).toEqual({ kind: 'facts_only', reason: 'no_read' });
    expect(gsoUnitRoutes(set), 'no unit holds the geo_service page').not.toContain(GEO_SERVICE);
    expect(result.stdout).not.toContain(`READ_NOTE ${GEO_SERVICE} `);
    expect(result.stdout).toContain(`FACTS_ONLY ${GEO_SERVICE} no_read`);
  });

  test('[gso-c3] the page plan reader refuses an entry carrying a borrows key as an unknown key', () => {
    const dir = withRow('buffalo', 'gso-borrows-key', gsoRow(GEO_SERVICE), geoService());
    fs.writeFileSync(
      path.join(dir, 'page-plan.yaml'),
      dump({
        routes: readYaml<PagePlan>(path.join(dir, 'page-plan.yaml')).routes.map(
          (entry: PlanEntry): PlanEntry => (entry.route === GEO_SERVICE ? ({ ...entry, borrows: '/bed-bugs/buffalo-ny' } as PlanEntry) : entry)
        )
      })
    );
    const result = gsoChecked(dir);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain('PAGE_PLAN_INVALID');
    expect(result.stderr).toContain('borrows');
  });

  test('[gso-c3] stamp-page-plan writes no borrows key, and a geo_service entry naming a service its office has no city_service page for is refused naming it', () => {
    const dir = withRow('buffalo', 'gso-stamp', gsoRow(GEO_SERVICE), geoService());
    const stamped = readYaml<PagePlan>(path.join(dir, 'page-plan.yaml')).routes;
    for (const entry of stamped) expect(entry, `${entry.route} borrows`).not.toHaveProperty('borrows');
    fs.writeFileSync(
      path.join(dir, 'page-plan.yaml'),
      dump({
        routes: stamped.map(
          (entry: PlanEntry): PlanEntry => (entry.route === GEO_SERVICE ? { ...entry, services: ['unicorns'] } : entry)
        )
      })
    );
    const result = gsoChecked(dir);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toMatch(/SERVICES_MISMATCH [^:\n]+: [^\n]*\bunicorns\b/);
  });

  test('[gso-c3] a geo_service row cannot stand in for its office city_service row', () => {
    const cityService = '/bed-bugs/buffalo-ny';
    const recorded = readYaml<PagePlan>(path.join(iaRun('buffalo'), 'page-plan.yaml'));
    const cityPages = recorded.routes.find((entry: PlanEntry) => entry.route === cityService)!.pages!;
    const dir = withRow('buffalo', 'gso-missing-city-service', gsoRow(GEO_SERVICE), geoService({ pages: cityPages }));
    const iaFile = path.join(dir, 'ia.md');
    const planFile = path.join(dir, 'page-plan.yaml');
    const lines = fs.readFileSync(iaFile, 'utf8').split('\n');
    fs.writeFileSync(iaFile, lines.filter((line: string) => !line.includes(` | ${cityService} | `)).join('\n'));
    const plan = readYaml<PagePlan>(planFile);
    writeYaml(planFile, { routes: plan.routes.filter((entry: PlanEntry) => entry.route !== cityService) });

    const result = gsoChecked(dir);
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toContain(`SERVICES_MISMATCH ${GEO_SERVICE}: services [bed-bugs]`);
  });

  test('[gso-c4] the plan-units-before folders keep only the national and ecommerce rows', () => {
    expect(fs.readdirSync(PLAN_UNITS_BEFORE).sort()).toEqual(['ecommerce', 'national']);
    expect(fs.existsSync(path.join(PLAN_UNITS_BEFORE, 'buffalo')), 'buffalo before folder').toBe(false);
    expect(fs.existsSync(path.join(PLAN_UNITS_BEFORE, 'buffalo-first')), 'buffalo-first before folder').toBe(false);
  });

  test('[gso-c5] every geo page brief of the re-recorded Buffalo set sits in a sidecar whose base stem is service-area', () => {
    const { set } = replayOf('buffalo');
    const w = wfPaths(set.wireframes);
    const scope = readYaml<PagePlan>(set.scope).routes;
    const geo = scope.filter((entry: PlanEntry) => entry.page_role === 'geo_area').map((entry: PlanEntry) => entry.route);
    expect(geo.length).toBeGreaterThan(0);
    for (const route of geo) {
      const brief = pageBrief(set, route);
      const sidecar = readYaml<WfSidecar>(w.sidecar(brief.stem));
      expect(sidecar.base_stem ?? sidecar.stem, `${route} sidecar base stem`).toBe('service-area');
      expect(sidecar.routes, `${route} sidecar membership`).toContain(route);
    }
  });
});

// ---------- stage 7: SEO planning ----------

type SeoMetaRecord = { route: string; title: string; description: string; h1: string; primary_keyword: string };
type SeoSources = { routes: Record<string, Record<string, { section: string } | { fact: string }>> };
type SeoEntity = { '@type': string | string[]; '@id': string };
type SeoPlanBlock = { templates: Record<string, { graph: SeoEntity[] }>; routes: Record<string, { template: string }> };
const seoMeta = require('../../skills/_shared/libraries/meta-slice/meta-mapping.js') as {
  parseMetaMapping: (markdown: string) => Map<string, SeoMetaRecord>;
  normalizeRouteKey: (route: string) => string;
};
const SEO_REC = path.join(FIXTURES, 'seo-planning');
const SEO_CHECK = path.join(ROOT, '.claude', 'skills', 'test-audit-technical-seo', 'scripts', 'check-seo-plan.ts');
const SEO_FILES = { meta: 'meta-mapping.md', schema: 'schema-recommendations.md' };
const seoOut = (name: WfCase): string => path.join(SEO_REC, name, 'output');
const seoPlanRoutes = (set: WfSet): string[] => readYaml<{ routes: { route: string }[] }>(set.scope).routes.map((entry: { route: string }) => entry.route);
const seoCheck = (set: WfSet, deliverables: string): Run =>
  run(SEO_CHECK, ['--plan', set.scope, '--wireframes', set.wireframes, '--business', set.business, '--deliverables', deliverables]);
const seoCopy = (name: WfCase): string => {
  const dir = tempDir(`seo-${name}`);
  for (const file of Object.values(SEO_FILES)) fs.copyFileSync(path.join(seoOut(name), file), path.join(dir, file));
  return dir;
};
const seoBlock = (marker: string): RegExp => new RegExp(`(<!--\\s*${marker}\\s*-->[\\s\\S]*?\`\`\`json\\s*\\n)([\\s\\S]*?)(\\n\`\`\`)`);
function seoEditBlock<T>(dir: string, marker: string, change: (value: T) => T): void {
  const file = path.join(dir, SEO_FILES.schema);
  const text = fs.readFileSync(file, 'utf8');
  const found = text.match(seoBlock(marker));
  expect(found, `${marker} block in ${file}`).not.toBeNull();
  fs.writeFileSync(file, text.replace(seoBlock(marker), (_all: string, head: string, body: string, tail: string) => `${head}${JSON.stringify(change(JSON.parse(body) as T), null, 2)}${tail}`));
}
const seoSplit = (line: string): string[] => line.split(/(?<!\\)\|/).slice(1, -1).map((cell: string) => cell.trim());
const seoSameRoute = (cell: string, route: string): boolean => seoMeta.normalizeRouteKey(cell.replace(/`/g, '')) === seoMeta.normalizeRouteKey(route);
// Edits the Quick Reference Table row of one route; returns null to drop the row.
function seoEditRow(dir: string, route: string, change: (cells: string[], header: string[]) => string[] | null): void {
  const file = path.join(dir, SEO_FILES.meta);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const headerAt = lines.findIndex((line: string) => /\|\s*page url\s*\|/i.test(line));
  expect(headerAt, 'quick reference header').toBeGreaterThan(-1);
  const header = seoSplit(lines[headerAt]!).map((cell: string) => cell.toLowerCase());
  let edited = 0;
  const out = lines.flatMap((line: string, index: number): string[] => {
    if (index <= headerAt + 1 || !line.trim().startsWith('|')) return [line];
    const cells = seoSplit(line);
    if (cells.length !== header.length || !seoSameRoute(cells[0]!, route)) return [line];
    edited += 1;
    const next = change(cells, header);
    return next === null ? [] : [`| ${next.join(' | ')} |`];
  });
  expect(edited, `rows for ${route}`).toBeGreaterThan(0);
  fs.writeFileSync(file, out.join('\n'));
}
const seoSourceKey = (sources: SeoSources, route: string): string => {
  const key = Object.keys(sources.routes).find((candidate: string) => seoSameRoute(candidate, route));
  expect(key, `sources for ${route}`).toBeDefined();
  return key!;
};
// The first plan route with a section id that only another stem holds, and that id.
const seoForeignSection = (set: WfSet): { route: string; section: string } => {
  const wireframes = readWireframes(set.wireframes);
  const all = [...wireframes.stems.values()].flatMap((stem) => stem.list);
  const found = seoPlanRoutes(set)
    .map((route: string) => {
      const own = new Set(joinRoute(wireframes, route).sections);
      return { route, section: all.find((id: string) => !own.has(id)) };
    })
    .find((entry) => entry.section !== undefined);
  expect(found, 'a plan route with a section of another stem').toBeDefined();
  return { route: found!.route, section: found!.section! };
};
const seoLines = (result: Run, code: string): string[] => result.stdout.split('\n').filter((line: string) => line.includes(code));
const expectSeoRefusal = (result: Run, code: string, route: string): void => {
  expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
  expect(seoLines(result, code).some((line: string) => line.includes(route)), `${code} naming ${route} in:\n${result.stdout}\n${result.stderr}`).toBe(true);
};

describe('stage 7: SEO planning', () => {
  for (const name of WF_CASES) {
    test(`[seo-c1] ${name} recorded plan passes the planning check on the replayed wireframes`, () => {
      const handoff = JSON.parse(fs.readFileSync(path.join(SEO_REC, name, 'handoff.json'), 'utf8')) as { inputs: Record<string, string | boolean> };
      expect(Object.keys(handoff.inputs)).toEqual(expect.arrayContaining(['page_plan_path', 'wireframes_path', 'business_data_path']));
      expect(Object.keys(handoff.inputs)).not.toContain('ia_path');
      const { set } = replayOf(name);
      const result = seoCheck(set, seoOut(name));
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      expect(result.stdout).toContain('SEO_PLAN_OK');
      const mapping = seoMeta.parseMetaMapping(fs.readFileSync(path.join(seoOut(name), SEO_FILES.meta), 'utf8'));
      for (const route of seoPlanRoutes(set)) {
        const record = mapping.get(seoMeta.normalizeRouteKey(route));
        expect(record, `meta-mapping row for ${route}`).toBeDefined();
        for (const field of ['title', 'description', 'h1'] as const) expect(record![field].trim(), `${route} ${field}`).not.toBe('');
      }
    });

    test(`[seo-c2] ${name} the planning check refuses a missing section, a missing fact and a missing H1, naming each page`, () => {
      const { set } = replayOf(name);
      const routes = seoPlanRoutes(set);
      const first = routes[0]!;
      const last = routes[routes.length - 1]!;
      const firstEntity = (sources: SeoSources): string => Object.keys(sources.routes[seoSourceKey(sources, first)]!)[0]!;
      const setSource = (dir: string, route: string, source: { section: string } | { fact: string }): void =>
        seoEditBlock<SeoSources>(dir, 'schema-sources:v1', (sources) => {
          const key = seoSourceKey(sources, route);
          const entity = Object.keys(sources.routes[key]!)[0]!;
          return { routes: { ...sources.routes, [key]: { ...sources.routes[key]!, [entity]: source } } };
        });
      const blankH1 = (dir: string, route: string): void => {
        const file = path.join(dir, SEO_FILES.meta);
        fs.writeFileSync(file, fs.readFileSync(file, 'utf8').split('\n').filter((line: string) => !/^\|\s*\*\*H1\*\*/i.test(line)).join('\n'));
        seoEditRow(dir, route, (cells, header) => cells.map((cell: string, index: number) => (header[index] === 'h1' ? '' : cell)));
      };

      const foreign = seoForeignSection(set);
      // A one-route plan (ecommerce) puts both combined faults on its only page, as before.
      const other = routes.find((route: string) => route !== foreign.route) ?? last;
      const section = seoCopy(name);
      setSource(section, foreign.route, { section: foreign.section });
      expectSeoRefusal(seoCheck(set, section), 'SEO_PLAN_SECTION_MISSING', foreign.route);

      const missingFile = seoCopy(name);
      setSource(missingFile, last, { fact: 'facts/no-such-record.yaml' });
      expectSeoRefusal(seoCheck(set, missingFile), 'SEO_PLAN_FACT_MISSING', last);

      const missingKey = seoCopy(name);
      setSource(missingKey, last, { fact: 'facts/trust.yaml#no_such_key' });
      expectSeoRefusal(seoCheck(set, missingKey), 'SEO_PLAN_FACT_MISSING', last);

      const h1 = seoCopy(name);
      blankH1(h1, last);
      expectSeoRefusal(seoCheck(set, h1), 'SEO_PLAN_H1_MISSING', last);

      const page = seoCopy(name);
      seoEditRow(page, last, () => null);
      expectSeoRefusal(seoCheck(set, page), 'SEO_PLAN_PAGE_MISSING', last);

      const unsourced = seoCopy(name);
      seoEditBlock<SeoSources>(unsourced, 'schema-sources:v1', (sources) => {
        const key = seoSourceKey(sources, first);
        const { [firstEntity(sources)]: _dropped, ...rest } = sources.routes[key]!;
        return { routes: { ...sources.routes, [key]: rest } };
      });
      expectSeoRefusal(seoCheck(set, unsourced), 'SEO_PLAN_SOURCE_MISSING', first);

      const faq = seoCopy(name);
      const faqId = '[page-url]#seo-spine-faq';
      seoEditBlock<SeoPlanBlock>(faq, 'schema-plan:v1', (plan) => {
        const binding = Object.entries(plan.routes).find(([route]) => seoSameRoute(route, first));
        expect(binding, `schema plan route ${first}`).toBeDefined();
        const template = binding![1].template;
        return { ...plan, templates: { ...plan.templates, [template]: { graph: [...plan.templates[template]!.graph, { '@type': 'FAQPage', '@id': faqId }] } } };
      });
      seoEditBlock<SeoSources>(faq, 'schema-sources:v1', (sources) => {
        const key = seoSourceKey(sources, first);
        return { routes: { ...sources.routes, [key]: { ...sources.routes[key]!, [faqId]: { section: joinRoute(readWireframes(set.wireframes), first).sections[0]! } } } };
      });
      expectSeoRefusal(seoCheck(set, faq), 'SEO_PLAN_FAQPAGE', first);

      const both = seoCopy(name);
      setSource(both, foreign.route, { section: foreign.section });
      blankH1(both, other);
      const together = seoCheck(set, both);
      expectSeoRefusal(together, 'SEO_PLAN_SECTION_MISSING', foreign.route);
      expectSeoRefusal(together, 'SEO_PLAN_H1_MISSING', other);
    });

    test(`[seo-c7] ${name} the planning check refuses two plan routes sharing one H1, naming both`, () => {
      const { set } = replayOf(name);
      const routes = seoPlanRoutes(set);
      // Fault lines name the route by text, so the pair must share no substring overlap (the / route is inside every route).
      const pair = routes.flatMap((a: string) => routes.filter((b: string) => a !== b && !b.includes(a)).map((b: string): [string, string] => [a, b]))[0];
      const namesRoute = (line: string, route: string): boolean => new RegExp(`(^|\\s)${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(line);
      // A non-plan row with the same H1 is not a duplicate: the gate judges plan routes only.
      const extra = seoCopy(name);
      {
        const file = path.join(extra, SEO_FILES.meta);
        const lines = fs.readFileSync(file, 'utf8').split('\n');
        const headerAt = lines.findIndex((line: string) => /\|\s*page url\s*\|/i.test(line));
        const firstRow = headerAt + 2;
        const clone = seoSplit(lines[firstRow]!);
        clone[0] = '/not-in-page-plan';
        lines.splice(firstRow + 1, 0, `| ${clone.join(' | ')} |`);
        fs.writeFileSync(file, lines.join('\n'));
      }
      const outside = seoCheck(set, extra);
      expect(outside.status, `${outside.stdout}\n${outside.stderr}`).toBe(0);
      if (pair === undefined) return;
      const [a, b] = pair;
      const donor = seoMeta.parseMetaMapping(fs.readFileSync(path.join(seoOut(name), SEO_FILES.meta), 'utf8')).get(seoMeta.normalizeRouteKey(a))!.h1;
      const dup = seoCopy(name);
      seoEditRow(dup, b, (cells, header) => cells.map((cell: string, index: number) => (header[index] === 'h1' ? donor : cell)));
      const result = seoCheck(set, dup);
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      const dupLines = seoLines(result, 'SEO_PLAN_H1_DUPLICATE');
      expect(dupLines.length, `SEO_PLAN_H1_DUPLICATE lines in:\n${result.stdout}\n${result.stderr}`).toBeGreaterThan(0);
      for (const route of [a, b]) expect(dupLines.some((line: string) => namesRoute(line, route)), `code naming ${route} in:\n${result.stdout}`).toBe(true);
    });
  }

  test('[seo-c4] planning writes no content cluster map and no live file names it', () => {
    const names = [['content-cluster', 'map'].join('-'), ['content', 'cluster', 'map'].join('_')];
    const recorded = (file: string): boolean => file.endsWith('.jsonl') || file.split(path.sep).includes('recordings') || file.startsWith(SEO_REC + path.sep);
    const files = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry: fs.Dirent): string[] => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === 'node_modules' || recorded(file) ? [] : files(file);
        return /\.(md|ts|js|yaml|yml|json)$/.test(entry.name) && !recorded(file) ? [file] : [];
      });
    const hits = [path.join(ROOT, '.claude'), path.join(ROOT, 'docs')].flatMap(files).flatMap((file: string) => {
      const text = fs.readFileSync(file, 'utf8');
      return names.filter((name: string) => text.includes(name)).map((name: string) => `${path.relative(ROOT, file)}: ${name}`);
    });
    expect(hits).toEqual([]);
    const subroutine = path.join(ROOT, '.claude', 'skills', 'test-audit-technical-seo', 'subroutines', 'planning', `${names[0]}ping.md`);
    expect(fs.existsSync(subroutine), path.relative(ROOT, subroutine)).toBe(false);
    const outputs = [
      ...WF_CASES.map((name: WfCase) => seoOut(name)),
      ...['producer-local', 'producer-national', 'producer-ecommerce'].map((stage: string) => path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'schema-spine', 'recordings', stage, 'output'))
    ];
    for (const dir of outputs) {
      expect(fs.existsSync(path.join(dir, SEO_FILES.meta)), `${path.relative(ROOT, dir)} holds a recorded meta-mapping`).toBe(true);
      expect(fs.existsSync(path.join(dir, `${names[0]}.md`)), path.relative(ROOT, dir)).toBe(false);
    }
  });

  // seo-targets-ia-keyword criterion 1: the keyword check reads the stamped plan's keyword per route.
  test('[seo-c8] the planning check holds primary_keyword and the title tag to the stamped plan keyword', () => {
    const root = tempDir('seo-keyword');
    const wireframes = path.join(root, 'w');
    const business = path.join(root, 'business');
    const deliverables = path.join(root, 'deliverables');
    for (const dir of [path.join(wireframes, 'wireframes'), business, deliverables]) fs.mkdirSync(dir, { recursive: true });
    type Row = { route: string; keyword: string; primary: string; title: string };
    const rows: Row[] = [
      { route: '/bed-bugs/lockport-ny', keyword: 'bed bug exterminator lockport', primary: 'Bed Bug Exterminator, Lockport', title: 'BED-BUG Exterminator - Lockport, NY - Call Us Today!' },
      { route: '/bed-bugs/amherst-ny', keyword: 'bed bug exterminator amherst', primary: 'bed bug exterminator amherst', title: 'Bed Bug Exterminator - Lockport, NY - Call Us Today!' },
      { route: '/bed-bugs/clarence-ny', keyword: 'bed bug exterminator clarence', primary: 'bed bug exterminator near me', title: 'Bed Bug Exterminator - Clarence, NY - Call Us Today!' },
      { route: '/privacy', keyword: '-', primary: 'privacy policy', title: 'Privacy - Buffalo Exterminators' }
    ];
    const entry = (row: Row): Record<string, string> => ({ route: row.route, name: row.route, type: 'SERVICE', page_type: 'SERVICE', keyword: row.keyword });
    const plan = path.join(root, 'page-plan.yaml');
    fs.writeFileSync(plan, dump({ routes: rows.map(entry) }));
    const cell = (value: string): string => value.replace(/\|/g, '\\|');
    fs.writeFileSync(
      path.join(deliverables, SEO_FILES.meta),
      [
        '## Quick Reference Table',
        '',
        '| Page URL | Title Tag | Meta Description | H1 |',
        '|----------|-----------|------------------|----|',
        ...rows.map((row: Row) => `| ${row.route} | ${cell(row.title)} | Description of ${row.route}. | Heading for ${row.route} |`),
        '',
        ...rows.flatMap((row: Row) => ['', `### ${row.route}`, '', '| Field | Value | Source |', '|-------|-------|--------|', `| **URL** | ${row.route} | - |`, `| **Target Keyword** | ${row.primary} | - |`])
      ].join('\n')
    );
    const block = (marker: string, value: object): string => `<!-- ${marker} -->\n\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\`\n`;
    fs.writeFileSync(
      path.join(deliverables, SEO_FILES.schema),
      [
        block('schema-plan:v1', { plan_format: 'schema-plan/v1', scope: 'local', producer_revision: 'seo-c8@1', tokens: [], templates: {}, routes: {} }),
        block('schema-sources:v1', { routes: {} })
      ].join('\n')
    );
    const checkWith = (planFile: string): Run => run(SEO_CHECK, ['--plan', planFile, '--wireframes', wireframes, '--business', business, '--deliverables', deliverables]);

    const result = checkWith(plan);
    const output = `${result.stdout}\n${result.stderr}`;
    expect(result.status, output).toBe(1);
    const faults = result.stdout.split('\n').filter((line: string) => line.trim() !== '');
    expect(faults.every((line: string) => line.startsWith('SEO_PLAN_KEYWORD ')), output).toBe(true);
    const faulted = (route: string): boolean => faults.some((line: string) => line.split(' ')[1] === route);
    expect(faulted('/bed-bugs/amherst-ny'), `wrong-place title tag faults:\n${output}`).toBe(true);
    expect(faulted('/bed-bugs/clarence-ny'), `read-query primary_keyword faults:\n${output}`).toBe(true);
    expect(faulted('/bed-bugs/lockport-ny'), `case and punctuation are ignored:\n${output}`).toBe(false);
    expect(faulted('/privacy'), `a - plan keyword is skipped:\n${output}`).toBe(false);

    const unstamped = path.join(root, 'unstamped.yaml');
    fs.writeFileSync(unstamped, dump({ routes: rows.map((row: Row) => { const { keyword: _dropped, ...rest } = entry(row); return rest; }) }));
    const refused = checkWith(unstamped);
    expect(refused.status, `${refused.stdout}\n${refused.stderr}`).toBe(2);
    expect(refused.stderr).toContain('stamp-page-plan.ts');
  });

  test('[seo-c6] stages.json lists SEO planning as stage 7 and every case is recorded', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages.find((stage) => stage.n === 7)).toMatchObject({ n: 7, name: 'SEO planning', mode: 'real' });
    for (const name of WF_CASES) expect(fs.existsSync(path.join(SEO_REC, name, 'meta.json')), name).toBe(true);
  });
});

// office-coordinates-reach-schema criterion 4: the re-recorded Buffalo plan, injected with no
// coordinates in the facts, carries each storefront route's record coordinates and no SAB geo.
describe('stage 7: office coordinates in the recorded Buffalo plan (office-coordinates criterion 4)', () => {
  type Geo = { latitude: string; longitude: string };
  type Injected = Record<string, { template: string; graph: Record<string, unknown>[] }>;
  const INJECTOR = path.join(ROOT, '.claude', 'skills', '_shared', 'scripts', 'inject-schema-facts.ts');
  const geoIn = (value: unknown): Geo[] => {
    if (Array.isArray(value)) return value.flatMap(geoIn);
    if (typeof value !== 'object' || value === null) return [];
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.flatMap(([key, child]: [string, unknown]): Geo[] => (key === 'geo' ? [child as Geo, ...geoIn(child)] : geoIn(child)));
  };
  const sameCoordinates = (geo: Geo, coordinates: { latitude: number; longitude: number }): boolean =>
    Number(geo.latitude) === coordinates.latitude && Number(geo.longitude) === coordinates.longitude;

  test('LOCATION and HOME routes carry record coordinates, SERVICE-AREA routes carry no geo, and no [LAT]/[LONG] is left', () => {
    const md = path.join(seoOut('buffalo'), SEO_FILES.schema);
    const routes = readYaml<{ routes: { route: string; type: string; offices?: { office: string }[] }[] }>(path.join(FIXTURES, 'wireframes', 'buffalo', 'inputs', 'scope.yaml')).routes;
    const facts = path.join(tempDir('seo-geo'), 'facts.json');
    fs.writeFileSync(facts, JSON.stringify({ tokens: {}, routes: Object.fromEntries(routes.map((entry) => [entry.route, {}])) }));
    const injected = run(INJECTOR, [md, facts]);
    expect(injected.status, `${md}: ${injected.stderr}`).toBe(0);
    const graphs = JSON.parse(injected.stdout) as Injected;
    const record = load(fs.readFileSync(SAVED_COORDINATES, 'utf8')) as OfficeCoordinates;
    const storefronts = record.offices.flatMap((row) => (row.coordinates === null ? [] : [row.coordinates]));
    expect(storefronts.length).toBe(2);
    for (const entry of routes) {
      const bound = graphs[entry.route]!;
      expect(JSON.stringify(bound.graph).match(/\[(lat|long)\]/gi) ?? [], `residual coordinates token on ${entry.route}`).toEqual([]);
      const geo = geoIn(bound.graph);
      if (['SERVICE-AREA', 'SERVICE-AREA-COMBO'].includes(entry.type)) {
        expect(geo, `${entry.route} (${bound.template}) carries no geo`).toEqual([]);
        continue;
      }
      if (entry.type === 'HOME' || entry.type === 'LOCATION') expect(geo.length, `${entry.route} carries geo`).toBeGreaterThan(0);
      const own = (entry.offices ?? []).map((office) => record.offices.find((row) => row.name === office.office)!.coordinates!);
      for (const g of geo) {
        const allowed = entry.type === 'LOCATION' ? own : storefronts;
        expect(allowed.some((coordinates) => sameCoordinates(g, coordinates)), `${entry.route} geo ${JSON.stringify(g)} is its office's record coordinates`).toBe(true);
      }
    }
  });
});

// ---------- stage 8: write-content prep ----------

type WcpLink = { to_route: string; href?: string; anchor_text: string };
type WcpSpec = {
  unit_id: string;
  unit_type: string;
  route: string;
  inputs: {
    seo: { title: string; description: string; keywords: string[]; h1?: string };
    sections?: string[] | null;
    internal_links: WcpLink[];
    target_word_count?: number | null;
    page_brief?: { stem: string; blocks: unknown; prohibited_topics: unknown; prohibited_sections: unknown };
  };
  sections?: Record<string, Record<string, unknown>>;
  status: string;
};
type WcpPlanEntry = { route: string; parent?: { route: string; lock?: string } };
const CARRY = path.join(ROOT, '.claude', 'skills', 'write-content', 'scripts', 'carry-wireframe-briefs.ts');
const BUFFALO_PARENT = '/locations/buffalo-ny';
const KEPT_LOCK = { key: 'Wasp removal service', section_id: 'services-grid' };
const DROPPED_LOCK = 'Termite control service';
const wcpUnitId = (route: string): string => (route === '/' ? 'home' : route.replace(/^\/+|\/+$/g, '').replace(/\//g, '--'));
const wcpSpecFile = (specs: string, route: string): string => path.join(specs, `${wcpUnitId(route)}.yaml`);
const wcpRead = (specs: string, route: string): WcpSpec => readYaml<WcpSpec>(wcpSpecFile(specs, route));
const wcpSnapshot = (specs: string): Record<string, string> =>
  Object.fromEntries(fs.readdirSync(specs).sort().map((file: string) => [file, fs.readFileSync(path.join(specs, file), 'utf8')]));
const wcpMeta = (dir: string): Map<string, SeoMetaRecord> => seoMeta.parseMetaMapping(fs.readFileSync(path.join(dir, SEO_FILES.meta), 'utf8'));

// The page plan of the case; Buffalo's copy links its first two children of the buffalo-ny landing page up to one kept and one dropped lock.
function wcpPlan(name: WfCase, set: WfSet): { plan: string; kept: string | null; dropped: string | null } {
  const scope = readYaml<{ routes: WcpPlanEntry[] }>(set.scope);
  if (name !== 'buffalo') return { plan: set.scope, kept: null, dropped: null };
  const children = scope.routes.filter((entry: WcpPlanEntry) => entry.parent?.route === BUFFALO_PARENT).map((entry: WcpPlanEntry) => entry.route);
  expect(children.length, `children of ${BUFFALO_PARENT}`).toBeGreaterThan(1);
  const [kept, dropped] = [children[0]!, children[1]!];
  const lockOf = (route: string): string | null => (route === kept ? KEPT_LOCK.key : route === dropped ? DROPPED_LOCK : null);
  const plan = path.join(tempDir('wcp-plan'), 'page-plan.yaml');
  fs.writeFileSync(
    plan,
    dump({
      ...scope,
      routes: scope.routes.map((entry: WcpPlanEntry) => {
        const lock = lockOf(entry.route);
        return lock === null ? entry : { ...entry, parent: { ...entry.parent!, lock } };
      })
    })
  );
  return { plan, kept, dropped };
}

// The specs prep writes before the carry step: route, unit type, SEO title and description, and one plain parent link.
// The home spec holds a framing key the carry keeps, and stale values the carry replaces.
function wcpSpecs(set: WfSet, meta: string, plan: string): string {
  const specs = tempDir('wcp-specs');
  const rows = wcpMeta(meta);
  const wireframes = readWireframes(set.wireframes);
  for (const entry of readYaml<{ routes: WcpPlanEntry[] }>(plan).routes) {
    const row = rows.get(seoMeta.normalizeRouteKey(entry.route))!;
    const home = entry.route === '/';
    const first = joinRoute(wireframes, entry.route).sections[0]!;
    const spec: WcpSpec = {
      unit_id: wcpUnitId(entry.route),
      unit_type: home ? 'core-homepage' : 'service-page',
      route: entry.route,
      inputs: {
        seo: { title: row.title, description: row.description, keywords: [row.primary_keyword], ...(home ? { h1: 'stale h1' } : {}) },
        ...(home ? { sections: null, target_word_count: 900 } : {}),
        internal_links: entry.parent === undefined ? [] : [{ to_route: entry.parent.route, anchor_text: 'parent page' }]
      },
      ...(home ? { sections: { [first]: { headline: 'kept framing', brief: { resolution_brief: 'stale brief' } } } } : {}),
      status: 'pending'
    };
    fs.writeFileSync(wcpSpecFile(specs, entry.route), dump(spec));
  }
  return specs;
}

const carry = (set: WfSet, meta: string, plan: string, specs: string, units: string[]): Run =>
  run(CARRY, ['--wireframes', set.wireframes, '--meta-mapping', path.join(meta, SEO_FILES.meta), '--page-plan', plan, '--specs', specs, ...units]);

// child-links-from-the-tree: the hand set with a second geo page appended after Amherst (plan order is not route order),
// Amherst's parent link on the landing page's kept lock, and child-links enabled on every stem but the service-location stem.
type ClLink = WcpLink & { keyword?: string; section?: string; rel?: string };
type ClEntry = PlanEntry & { name: string; keyword: string; tree_parent?: string };
type ClInputs = WcpSpec['inputs'] & { office_type?: string };
const CL = 'child-links';
const CL_LANDING = '/locations/buffalo-ny';
const CL_AMHERST = '/locations/buffalo-ny/amherst';
const CL_ALDEN = '/locations/buffalo-ny/alden';
const CL_HUB = '/ants';
const CL_CITY = '/ants/buffalo-ny';
const CL_ENABLED = ['/', CL_LANDING, CL_AMHERST, CL_HUB];
const CL_GONE = '/no-longer-a-child';

function clSet(): WfSet {
  const set = handSet(['ants']);
  const alden = readYaml<PagePlan>(scopeFile('buffalo')).routes.find((entry: PlanEntry) => entry.route === CL_ALDEN)!;
  editYaml<PagePlan>(set.scope, (plan) => ({
    routes: [...plan.routes.map((entry: PlanEntry) => (entry.route === CL_AMHERST ? { ...entry, parent: { route: CL_LANDING, lock: KEPT_LOCK.key } } : entry)), alden]
  }));
  expectOk(planUnits(set), 'plan-units');
  writeCards(set);
  pool(set);
  writeSidecars(set);
  writeYaml(wfPaths(set.wireframes).overrides, Object.fromEntries(CL_ENABLED.map((route: string) => [factOf(set, route).stem, { required_sections: [CL] }])));
  expectOk(assemble(set), 'assemble');
  return set;
}

// Prep's specs, plus a prep link from the landing page to Amherst and a stale child-links row the carry replaces.
function clSpecs(set: WfSet): string {
  const specs = wcpSpecs(set, seoOut('buffalo'), set.scope);
  editYaml<WcpSpec>(wcpSpecFile(specs, CL_LANDING), (spec) => ({
    ...spec,
    inputs: { ...spec.inputs, internal_links: [...spec.inputs.internal_links, { to_route: CL_AMHERST, anchor_text: 'prep anchor' }, { to_route: CL_GONE, anchor_text: 'Gone', section: CL }] }
  }));
  return specs;
}

const clBuilt: { set: WfSet; specs: string; carried: Run }[] = [];
const clCarried = (): { set: WfSet; specs: string; carried: Run } => {
  if (clBuilt.length === 0) {
    const set = clSet();
    const specs = clSpecs(set);
    clBuilt.push({ set, specs, carried: carry(set, seoOut('buffalo'), set.scope, specs, []) });
  }
  return clBuilt[0]!;
};
const clPlan = (set: WfSet): ClEntry[] => readYaml<{ routes: ClEntry[] }>(set.scope).routes;
const clEntry = (set: WfSet, route: string): ClEntry => clPlan(set).find((entry: ClEntry) => entry.route === route)!;
const clInputs = (specs: string, route: string): ClInputs => wcpRead(specs, route).inputs as ClInputs;
const clLinks = (specs: string, route: string): ClLink[] => clInputs(specs, route).internal_links as ClLink[];
const clTagged = (specs: string, route: string): ClLink[] => clLinks(specs, route).filter((link: ClLink) => link.section === CL);
const clRow = (entry: ClEntry): ClLink => ({ to_route: entry.route, href: entry.route, anchor_text: entry.name, keyword: entry.keyword, section: CL });

describe('stage 8: write-content prep', () => {
  for (const name of WF_CASES) {
    test(`[wcp-c1] ${name} prep carries each page's wireframe briefs, section list, H1 and lock links into its unit spec`, () => {
      const { set } = replayOf(name);
      const { plan, kept, dropped } = wcpPlan(name, set);
      const specs = wcpSpecs(set, seoOut(name), plan);
      const result = carry(set, seoOut(name), plan, specs, []);
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);

      const wireframes = readWireframes(set.wireframes);
      const rows = wcpMeta(seoOut(name));
      const routes = readYaml<{ routes: WcpPlanEntry[] }>(plan).routes;
      for (const entry of routes) {
        const view = joinRoute(wireframes, entry.route);
        const spec = wcpRead(specs, entry.route);
        expectCarriedSpec(spec, view, rows.get(seoMeta.normalizeRouteKey(entry.route))!.h1);
        if (entry.parent !== undefined) expect(spec.inputs.internal_links.filter((link: WcpLink) => link.to_route === entry.parent!.route), entry.route).toHaveLength(1);
      }

      if (routes.some((entry: WcpPlanEntry) => entry.route === '/')) {
        const home = wcpRead(specs, '/');
        expect(joinRoute(wireframes, '/').stem).toBe('home');
        expect(home.unit_type).toBe('core-homepage');
        expect(home.sections?.[joinRoute(wireframes, '/').sections[0]!]?.headline).toBe('kept framing');
      }

      if (kept !== null && dropped !== null) {
        const parentLink = (route: string): WcpLink[] => wcpRead(specs, route).inputs.internal_links.filter((link: WcpLink) => link.to_route === BUFFALO_PARENT);
        expect(parentLink(kept)).toEqual([expect.objectContaining({ to_route: BUFFALO_PARENT, href: `${BUFFALO_PARENT}#${KEPT_LOCK.section_id}` })]);
        expect(parentLink(dropped)).toEqual([expect.objectContaining({ to_route: BUFFALO_PARENT, href: BUFFALO_PARENT })]);
      }
    });
  }

  test('[wcp-c2] prep refuses a route with no stem, a page with no H1 row and an unknown lock, writing no spec, and re-specs only the named units', () => {
    const { set } = replayOf('buffalo');
    const { plan, kept } = wcpPlan('buffalo', set);
    const expectRefused = (result: Run, code: string, route: string, specs: string, before: Record<string, string>): void => {
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(1);
      expect(`${result.stdout}\n${result.stderr}`).toContain(code);
      expect(`${result.stdout}\n${result.stderr}`).toContain(route);
      expect(wcpSnapshot(specs)).toEqual(before);
    };

    const stemless = wcpSpecs(set, seoOut('buffalo'), plan);
    const extra = { ...wcpRead(stemless, '/'), unit_id: 'no-such-page', route: '/no-such-page' };
    fs.writeFileSync(wcpSpecFile(stemless, '/no-such-page'), dump(extra));
    const stemlessBefore = wcpSnapshot(stemless);
    expectRefused(carry(set, seoOut('buffalo'), plan, stemless, []), 'ROUTE_STEM_MISSING', '/no-such-page', stemless, stemlessBefore);

    const meta = seoCopy('buffalo');
    seoEditRow(meta, kept!, () => null);
    const noH1 = wcpSpecs(set, seoOut('buffalo'), plan);
    const noH1Before = wcpSnapshot(noH1);
    expectRefused(carry(set, meta, plan, noH1, []), 'H1', kept!, noH1, noH1Before);

    const badPlan = path.join(tempDir('wcp-badlock'), 'page-plan.yaml');
    const scope = readYaml<{ routes: WcpPlanEntry[] }>(plan);
    fs.writeFileSync(badPlan, dump({ ...scope, routes: scope.routes.map((entry: WcpPlanEntry) => (entry.route === kept ? { ...entry, parent: { ...entry.parent!, lock: 'No such lock' } } : entry)) }));
    const badLock = wcpSpecs(set, seoOut('buffalo'), badPlan);
    const badLockBefore = wcpSnapshot(badLock);
    expectRefused(carry(set, seoOut('buffalo'), badPlan, badLock, []), 'No such lock', kept!, badLock, badLockBefore);

    const rewrite = wcpSpecs(set, seoOut('buffalo'), plan);
    const rewriteBefore = wcpSnapshot(rewrite);
    const only = carry(set, seoOut('buffalo'), plan, rewrite, [wcpUnitId(kept!)]);
    expect(only.status, `${only.stdout}\n${only.stderr}`).toBe(0);
    const after = wcpSnapshot(rewrite);
    expect(Object.keys(after).filter((file: string) => after[file] !== rewriteBefore[file])).toEqual([`${wcpUnitId(kept!)}.yaml`]);
  });

  test('[clt-c1] child-links ends every enabled stem list and page brief; a stem without the entry has no such section', () => {
    const { set } = clCarried();
    const w = wfPaths(set.wireframes);
    for (const route of CL_ENABLED) {
      expect(stemListIds(w.stemList(factOf(set, route).stem)).at(-1), route).toBe(CL);
      expect(pageBrief(set, route).required_sections.at(-1)?.section_id, route).toBe(CL);
    }
    expect(stemListIds(w.stemList(factOf(set, CL_CITY).stem))).not.toContain(CL);
    expectOk(gateRun(set), 'traceability');
  });

  test('[clt-c1] carry writes one child-links row per tree child in plan order, replacing prep and stale rows to the same targets', () => {
    const { set, specs, carried } = clCarried();
    expectOk(carried, 'carry');
    const children = (route: string): ClLink[] => clPlan(set).filter((entry: ClEntry) => entry.tree_parent === route).map(clRow);
    expect(children(CL_LANDING).map((row: ClLink) => row.to_route), 'plan order').toEqual([CL_AMHERST, CL_ALDEN]);
    expect(children(CL_HUB).map((row: ClLink) => row.to_route)).toEqual([CL_CITY]);
    for (const route of [CL_LANDING, CL_HUB]) expect(clTagged(specs, route), route).toEqual(children(route));
    expect(clLinks(specs, CL_LANDING).filter((link: ClLink) => link.to_route === CL_AMHERST || link.to_route === CL_GONE)).toEqual([clRow(clEntry(set, CL_AMHERST))]);
  });

  test('[clt-c1] a childless page links its tree parent once, tagged rel: parent, keeping the lock fragment; a childless root gets no row', () => {
    const { set, specs } = clCarried();
    const parentRow = (href: string): ClLink => ({ ...clRow(clEntry(set, CL_LANDING)), href, rel: 'parent' });
    expect(clTagged(specs, CL_AMHERST)).toEqual([parentRow(`${CL_LANDING}#${KEPT_LOCK.section_id}`)]);
    expect(clTagged(specs, CL_ALDEN)).toEqual([parentRow(CL_LANDING)]);
    // Each geo page is also a town page whose parent_route is the landing page, so its one untagged parent link stays beside the tagged row.
    for (const route of [CL_AMHERST, CL_ALDEN]) expect(clLinks(specs, route).filter((link: ClLink) => link.to_route === CL_LANDING).map((link: ClLink) => link.section ?? null), route).toEqual([null, CL]);
    expect(clInputs(specs, '/').sections).toContain(CL);
    expect(clTagged(specs, '/')).toEqual([]);
  });

  test('[clt-c1] a stem without the entry gets no section and no rows', () => {
    const { specs } = clCarried();
    expect(clInputs(specs, CL_CITY).sections).not.toContain(CL);
    // The city page is a city_service town page: the carry adds its parent_route link to the service page (writers-write-full-unique-pages).
    expect(clLinks(specs, CL_CITY)).toEqual([
      { to_route: CL_LANDING, anchor_text: 'parent page' },
      { to_route: CL_HUB, anchor_text: clEntry(clCarried().set, CL_HUB).name }
    ]);
  });

  test('[clt-c1] removing the override clears carried child-links rows and the brief on the next carry', () => {
    const set: WfSet = clSet();
    const specs: string = clSpecs(set);
    const meta: string = seoOut('buffalo');
    const ordinaryLink: WcpLink = { to_route: CL_HUB, anchor_text: 'Ant control' };
    editYaml<WcpSpec>(wcpSpecFile(specs, CL_LANDING), (spec) => ({
      ...spec,
      inputs: { ...spec.inputs, internal_links: [...spec.inputs.internal_links, ordinaryLink] }
    }));
    const units: string[] = [wcpUnitId(CL_LANDING)];
    expectOk(carry(set, meta, set.scope, specs, units), 'carry with child-links');
    expect(clTagged(specs, CL_LANDING)).toHaveLength(2);
    expect(wcpRead(specs, CL_LANDING).sections).toHaveProperty(CL);

    writeYaml(wfPaths(set.wireframes).overrides, {});
    expectOk(assemble(set), 'assemble without child-links');
    expectOk(carry(set, meta, set.scope, specs, units), 'carry without child-links');
    const spec: WcpSpec = wcpRead(specs, CL_LANDING);
    expect(spec.inputs.sections).not.toContain(CL);
    expect({ briefPresent: Object.hasOwn(spec.sections!, CL), links: spec.inputs.internal_links }).toEqual({ briefPresent: false, links: [ordinaryLink] });
  });

  test('[clt-c4] the carried child-links section brief is the pattern purpose', () => {
    const { specs } = clCarried();
    const purpose = sectionPatterns().get(CL);
    expect(purpose).toBeDefined();
    for (const route of CL_ENABLED) expect(wcpRead(specs, route).sections?.[CL]?.brief, route).toMatchObject({ resolution_brief: purpose });
  });

  test('[clt-c4] carry writes inputs.office_type verbatim from the office landing entry, only on a page whose brief holds an office', () => {
    const { set, specs } = clCarried();
    expect(pageBrief(set, CL_AMHERST).office).toBe('buffalo-ny');
    expect(pageBrief(set, CL_HUB).office).toBeUndefined();
    for (const route of [CL_LANDING, CL_AMHERST, CL_CITY]) expect(clInputs(specs, route).office_type, route).toBe('plb');
    for (const route of ['/', CL_HUB]) expect(Object.keys(clInputs(specs, route)), route).not.toContain('office_type');
    const sabPlan = path.join(tempDir('cl-sab'), 'page-plan.yaml');
    writeYaml(sabPlan, { routes: clPlan(set).map((entry: ClEntry) => (entry.route === CL_LANDING ? { ...entry, offices: entry.offices!.map((office) => ({ ...office, office_type: 'sab' })) } : entry)) });
    const sab = clSpecs(set);
    expectOk(carry(set, seoOut('buffalo'), sabPlan, sab, [wcpUnitId(CL_AMHERST)]), 'sab carry');
    expect(clInputs(sab, CL_AMHERST).office_type).toBe('sab');
  });

  test('[clt-c1] every spec names each to_route once among its child-links rows and once among its other rows, and a second carry run and a one-unit rewrite run match the first run', () => {
    const { set, specs } = clCarried();
    // A town page keeps one untagged parent_route link beside a child-links row to the same route (writers-write-full-unique-pages).
    for (const entry of clPlan(set)) {
      for (const tagged of [true, false]) {
        const routes = clLinks(specs, entry.route).filter((link: ClLink) => (link.section === CL) === tagged).map((link: ClLink) => link.to_route);
        expect(routes, `${entry.route} ${tagged ? 'child-links' : 'untagged'}`).toEqual([...new Set(routes)]);
      }
    }
    const first = wcpSnapshot(specs);
    expectOk(carry(set, seoOut('buffalo'), set.scope, specs, []), 'second carry');
    expect(wcpSnapshot(specs)).toEqual(first);
    const fresh = clSpecs(set);
    expectOk(carry(set, seoOut('buffalo'), set.scope, fresh, [wcpUnitId(CL_LANDING)]), 'rewrite carry');
    expect(wcpRead(fresh, CL_LANDING)).toEqual(wcpRead(specs, CL_LANDING));
  });

  test('[wcp-a1] the Buffalo carry gives each geo page spec its own area topic in the local-area section brief, and the landing spec none', () => {
    const { set } = replayOf('buffalo');
    const { plan } = wcpPlan('buffalo', set);
    const specs = wcpSpecs(set, seoOut('buffalo'), plan);
    expectOk(carry(set, seoOut('buffalo'), plan, specs, []), 'carry');
    const wireframes = readWireframes(set.wireframes);
    const areaPages = routeFacts(set).filter((page: WfPage) => page.area !== undefined);
    expect(areaPages.length).toBeGreaterThan(1);
    const topicsOf = (route: string): { topic: string; source: WfSource }[] =>
      ((wcpRead(specs, route).sections?.['local-area']?.brief as { required_topics: { topic: string; source: WfSource }[] } | undefined)?.required_topics ?? []).filter((entry) =>
        entry.topic.endsWith(AREA_TOPIC_END)
      );
    for (const page of areaPages) {
      const source = joinRoute(wireframes, page.route).page_brief?.required_sections.find((section) => section.section_id === 'local-area')?.source;
      expect(source, `${page.route} local-area source`).toBeDefined();
      expect(topicsOf(page.route), page.route).toEqual([{ topic: areaTopic(page.area!), source: source! }]);
    }
    expect(topicsOf(BUFFALO_PARENT)).toEqual([]);
  });

  test('[wcp-c7] stages.json lists write-content prep as stage 8', () => {
    const table = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'stages.json'), 'utf8')) as { stages: { n: number; name: string; mode: string }[] };
    expect(table.stages.find((stage) => stage.n === 8)).toMatchObject({ n: 8, name: 'write-content prep', mode: 'real' });
  });
});

// writers-write-full-unique-pages criterion 4: carry marks town pages with inputs.sibling_place.parent_route.
// The hand page plan reuses the child-links set's routes with page-plan roles changed: /ants is a merged
// service-and-city entry, Alden a city_service town page, /ants/buffalo-ny a geo_service page (both parented
// on the office landing page, which is not their parent_route) and Amherst a geo_area page with a parent.
type WfuInputs = ClInputs & { sibling_place?: { parent_route: string } };
const WFU_SERVICE = CL_HUB;

function wfuPlan(set: WfSet, change: (entry: ClEntry) => ClEntry = (entry) => entry): string {
  const role = (entry: ClEntry): ClEntry => {
    if (entry.route === WFU_SERVICE) return { ...entry, page_role: 'city_service', pages: ['service/ants', 'city/buffalo/ants'], services: ['ants'] };
    if (entry.route === CL_ALDEN) return { ...entry, page_role: 'city_service', pages: ['city/buffalo/alden/ants'], services: ['ants'], parent: { route: CL_LANDING } };
    if (entry.route === CL_CITY) {
      const { pages: _pages, ...rest } = entry;
      return { ...rest, page_role: 'geo_service', services: ['ants'], parent: { route: CL_LANDING } };
    }
    return entry;
  };
  const plan = path.join(tempDir('wfu-plan'), 'page-plan.yaml');
  writeYaml(plan, { routes: clPlan(set).map((entry: ClEntry) => change(role(entry))) });
  return plan;
}

const wfuInputs = (specs: string, route: string): WfuInputs => wcpRead(specs, route).inputs as WfuInputs;
const wfuUntagged = (specs: string, route: string, to: string): ClLink[] => clLinks(specs, route).filter((link: ClLink) => link.section === undefined && link.to_route === to);

describe('[wfu-c4] carry marks town pages with inputs.sibling_place (writers-write-full-unique-pages criterion 4)', () => {
  const built: { set: WfSet; plan: string; specs: string; carried: Run }[] = [];
  const carried = (): { set: WfSet; plan: string; specs: string; carried: Run } => {
    if (built.length === 0) {
      const set = clSet();
      const plan = wfuPlan(set);
      const specs = clSpecs(set);
      built.push({ set, plan, specs, carried: carry(set, seoOut('buffalo'), plan, specs, []) });
    }
    return built[0]!;
  };

  test('[wfu-c4] geo_area takes its parent.route; city_service and geo_service town pages take the route holding service/<slug>', () => {
    const { specs, carried: run } = carried();
    expectOk(run, 'carry');
    expect(wfuInputs(specs, CL_AMHERST).sibling_place).toEqual({ parent_route: CL_LANDING });
    expect(wfuInputs(specs, CL_ALDEN).sibling_place).toEqual({ parent_route: WFU_SERVICE });
    expect(wfuInputs(specs, CL_CITY).sibling_place).toEqual({ parent_route: WFU_SERVICE });
  });

  test('[wfu-c4] the merged service-and-city entry, home and the office landing page carry no sibling_place', () => {
    const { specs } = carried();
    for (const route of [WFU_SERVICE, '/', CL_LANDING]) expect(Object.keys(wfuInputs(specs, route)), route).not.toContain('sibling_place');
  });

  test('[wfu-c4] each marked spec holds one untagged link to parent_route, beside a child-links row to the same route', () => {
    const { set, specs } = carried();
    expect(wfuUntagged(specs, CL_AMHERST, CL_LANDING)).toEqual([{ to_route: CL_LANDING, href: `${CL_LANDING}#${KEPT_LOCK.section_id}`, anchor_text: 'parent page' }]);
    expect(clTagged(specs, CL_AMHERST).map((link: ClLink) => link.to_route)).toEqual([CL_LANDING]);
    const added: ClLink = { to_route: WFU_SERVICE, anchor_text: clEntry(set, WFU_SERVICE).name };
    expect(wfuUntagged(specs, CL_ALDEN, WFU_SERVICE)).toEqual([added]);
    expect(wfuUntagged(specs, CL_CITY, WFU_SERVICE)).toEqual([added]);
  });

  test('[wfu-c4] a geo_area entry with no parent stops the carry with exit 1 naming the route, writing no spec', () => {
    const { set } = carried();
    const plan = wfuPlan(set, (entry: ClEntry) => {
      if (entry.route !== CL_AMHERST) return entry;
      const { parent: _parent, ...rest } = entry;
      return rest;
    });
    const specs = clSpecs(set);
    const before = wcpSnapshot(specs);
    const run = carry(set, seoOut('buffalo'), plan, specs, []);
    expect(run.status, `${run.stdout}\n${run.stderr}`).toBe(1);
    expect(run.stderr).toContain(CL_AMHERST);
    expect(wcpSnapshot(specs)).toEqual(before);
  });

  test('[wfu-c4] a town page whose service no route holds as service/<slug> stops the carry with exit 1 naming the route', () => {
    const { set } = carried();
    const plan = wfuPlan(set, (entry: ClEntry) => (entry.route === WFU_SERVICE ? { ...entry, pages: ['city/buffalo/ants'] } : entry));
    const specs = clSpecs(set);
    const before = wcpSnapshot(specs);
    const run = carry(set, seoOut('buffalo'), plan, specs, [wcpUnitId(CL_ALDEN)]);
    expect(run.status, `${run.stdout}\n${run.stderr}`).toBe(1);
    expect(run.stderr).toContain(CL_ALDEN);
    expect(wcpSnapshot(specs)).toEqual(before);
  });

  test('[wfu-c4] a re-carry after the entry stops being a town page drops sibling_place', () => {
    const { set } = carried();
    const specs = clSpecs(set);
    expectOk(carry(set, seoOut('buffalo'), wfuPlan(set), specs, [wcpUnitId(CL_ALDEN)]), 'marked carry');
    expect(wfuInputs(specs, CL_ALDEN).sibling_place).toEqual({ parent_route: WFU_SERVICE });
    const unmarked = wfuPlan(set, (entry: ClEntry) => (entry.route === CL_ALDEN ? { ...entry, page_role: 'hub' } : entry));
    expectOk(carry(set, seoOut('buffalo'), unmarked, specs, [wcpUnitId(CL_ALDEN)]), 'unmarked carry');
    expect(Object.keys(wfuInputs(specs, CL_ALDEN))).not.toContain('sibling_place');
  });
});

// ---------- joined run (serp-wireframe-e2e) ----------

type E2eUnit = { unit_id: string; unit_type: string; path: string; spec_path: string; source_paths: string[]; route: string; title: string; status: string; batch_id: string; batch_sequence: number };
type E2eManifest = { blueprint: string; skill: string; output_dir: string; inventory_generation: number; total_units: number; batching: { parallel_max: number; total_batches: number }; units: E2eUnit[]; rewrite?: { unit_ids: string[]; prep_run: string } };
type E2eLane = { dir: string; manifest: string; assignments: string };
type E2ePlan = { routes: (PlanEntry & WcpPlanEntry)[] };
const LANE = path.join(ROOT, '.claude', 'skills', '_shared', 'scripts', 'batch-lane.ts');
const WRITER = 'write-batch';
const WF_WORKER = 'arch-template-build-batch';
const E2E_CAP = 8;
const e2eRec = (round: 'first' | 'run', kind: 'evidence' | 'wireframes'): string => recDeliverable(path.join(wfRec('buffalo'), round), kind, 'buffalo');
const e2eIds = (routes: string[]): string[] => routes.map(wcpUnitId).sort();
const e2eManifestIds = (file: string): string[] => readYaml<{ units: { unit_id: string }[] }>(file).units.map((unit: { unit_id: string }) => unit.unit_id);
const e2eUnfinished = (lane: E2eLane): string[] => [...unfinishedUnits(lane.dir, readYaml<E2eManifest>(lane.manifest))].sort();
const e2eLines = (stdout: string): string[] => stdout.split('\n').filter((line: string) => line.trim() !== '');

// batch-lane.ts takes paths under its repo root, so the lanes it reconciles live in a scratch repo whose .claude is the real tree.
function e2eRepo(): string {
  const repo = createScratchRepo('ia-spine-e2e-');
  scratch.push(repo.root);
  return repo.root;
}
const lane = (repo: string, args: string[]): Run => {
  const result = spawnSync('bun', [LANE, ...args], { cwd: repo, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: repo } });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};
function e2eInRepo(set: WfSet, repo: string): WfSet {
  const root = path.join(repo, '.temp', 'set');
  fs.cpSync(set.root, root, { recursive: true });
  const move = (file: string): string => path.join(root, path.relative(set.root, file));
  return { ...set, root, deliverables: move(set.deliverables), business: move(set.business), evidence: move(set.evidence), wireframes: move(set.wireframes), specs: move(set.specs) };
}

// The fields of a joined route view the write-content carry copies into a unit spec, plus the parent's locks its link reads.
const e2eCarried = (w: Wireframes, route: string, parent: string | undefined): string => {
  const view: RouteView = joinRoute(w, route);
  return JSON.stringify({
    stem: view.stem,
    sections: view.sections,
    blocks: view.stem_brief.blocks,
    prohibited_topics: view.page_brief?.prohibited_topics ?? [],
    prohibited_sections: (view.page_brief ?? view.stem_brief).prohibited_sections,
    briefs: sectionBriefs(view),
    parent_locks: parent === undefined ? [] : joinRoute(w, parent).locks
  });
};

// A finished write-content inventory over the specs: one row and one page per unit, batches of E2E_CAP, every outcome
// recorded complete through one write-batch attempt.
function e2eWriterLane(dir: string, specs: string, routes: string[]): E2eLane {
  const units: E2eUnit[] = routes.map((route: string, index: number): E2eUnit => {
    const id = wcpUnitId(route);
    return { unit_id: id, unit_type: wcpRead(specs, route).unit_type, path: `pages/${id}.md`, spec_path: wcpSpecFile(specs, route), source_paths: [], route, title: id, status: 'complete', batch_id: `b${Math.floor(index / E2E_CAP) + 1}`, batch_sequence: index % E2E_CAP };
  });
  const batchIds = [...new Set(units.map((unit: E2eUnit) => unit.batch_id))];
  for (const unit of units) {
    fs.mkdirSync(path.join(dir, 'out', 'pages'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'out', unit.path), `# ${unit.unit_id}\n\nPage for ${unit.route}.\n`);
  }
  const manifest = path.join(dir, 'manifest.yaml');
  const assignments = path.join(dir, 'assignments.yaml');
  writeYaml(manifest, { blueprint: 'website', skill: 'write-content', output_dir: 'out', inventory_generation: 1, total_units: units.length, batching: { parallel_max: 5, total_batches: batchIds.length }, units } satisfies E2eManifest);
  writeYaml(assignments, {
    config: { parallel_max: 5, units_per_agent_per_round: E2E_CAP, total_units: units.length, total_batches: batchIds.length },
    batches: batchIds.map((id: string) => {
      const members = units.filter((unit: E2eUnit) => unit.batch_id === id).map((unit: E2eUnit) => unit.unit_id);
      return { batch_id: id, unit_ids: members, unit_count: members.length };
    })
  });
  const handoff = path.join(dir, 'seed.json');
  const log = path.join(dir, 'seed.md');
  const pageOf = (unit: E2eUnit): string => path.join(dir, 'out', unit.path);
  fs.writeFileSync(handoff, JSON.stringify({ $schema: 'handoff-v1', id: 'seed', mode: 'blueprint', skill: WRITER, inputs: { manifest_path: manifest }, outputs: { log_path: log }, work: { batchId: 'b1', items: units.map((unit: E2eUnit) => ({ unit_id: unit.unit_id, path: pageOf(unit) })) } }));
  fs.writeFileSync(log, `---\n${dump({ skill: WRITER, result: 'DONE', coverage: 'complete', units: units.map((unit: E2eUnit) => ({ unit_id: unit.unit_id, result: 'done', outputs: [pageOf(unit)], findings: [] })) })}---\n\n# seed log\n`);
  evaluateAttempt(handoff, log);
  return { dir, manifest, assignments };
}

// The write-content prep base specs (the stage 8 stand-in for the prep model part) with the output path reconcile reads.
function e2eSpecs(set: WfSet, plan: string, specs: string): string {
  fs.cpSync(wcpSpecs(set, seoOut('buffalo'), plan), specs, { recursive: true });
  for (const entry of readYaml<E2ePlan>(plan).routes) editYaml<WcpSpec>(wcpSpecFile(specs, entry.route), (spec) => ({ ...spec, output_relpath: `pages/${spec.unit_id}.md`, title: spec.unit_id }));
  return specs;
}

describe('joined run (serp-wireframe-e2e)', () => {
  test('[e2e-c2] a withheld service page added back to the plan reaches a page brief and a unit spec, and voids only the write-content units whose inputs changed', () => {
    // Before: the first round on the plan without the cockroach pages, wireframed and written.
    const repo = e2eRepo();
    const set: WfSet = { ...e2eInRepo(replaySet('buffalo'), repo), scope: path.join(wfRec('buffalo'), 'inputs', 'scope-first.yaml') };
    fs.rmSync(set.evidence, { recursive: true });
    fs.cpSync(e2eRec('first', 'evidence'), set.evidence, { recursive: true });
    fs.cpSync(e2eRec('first', 'wireframes'), set.wireframes, { recursive: true });
    expectOk(planUnits(set), 'first plan-units');
    expect(snapshot(path.join(set.evidence, 'units'))).toEqual(snapshot(path.join(e2eRec('first', 'evidence'), 'units')));
    const beforeW = path.join(tempDir('e2e-before'), 'wireframes');
    fs.cpSync(set.wireframes, beforeW, { recursive: true });
    const firstRoutes = readYaml<E2ePlan>(set.scope).routes.map((entry) => entry.route);
    const specs = e2eSpecs(set, set.scope, path.join(repo, '.temp', 'write-specs'));
    expectOk(carry(set, seoOut('buffalo'), set.scope, specs, []), 'first carry');
    const writer = e2eWriterLane(path.join(repo, '.temp', 'writer'), specs, firstRoutes);
    expect(e2eUnfinished(writer), 'first write finished').toEqual([]);

    // The hand page-plan edit standing in for IA targeted output: the withheld entries inserted where IA writes them.
    const full = readYaml<E2ePlan>(path.join(wfRec('buffalo'), 'inputs', 'scope.yaml'));
    const withheld = full.routes.filter((entry) => !firstRoutes.includes(entry.route));
    expect(withheld.map((entry) => entry.route)).toEqual(['/cockroaches', '/cockroaches/buffalo-ny']);
    const at = full.routes.findIndex((entry) => entry.route === withheld[0]!.route);
    const firstEntries = readYaml<E2ePlan>(set.scope).routes;
    const plan = path.join(set.root, 'page-plan.yaml');
    writeYaml(plan, { ...readYaml<E2ePlan>(set.scope), routes: [...firstEntries.slice(0, at), ...withheld, ...firstEntries.slice(at)] });
    expect(readYaml<E2ePlan>(plan)).toEqual(full);
    const after: WfSet = { ...set, scope: plan };

    // Evidence on saved parses: build-digests refuses a task with no saved response, so no fetch is needed.
    expectOk(wf('build-parse-list.ts', ['--plan', plan, '--competition', readRun('buffalo'), '--marks', marksOf('buffalo'), ...target(after.deliverables, after.project)]), 'build-parse-list');
    expect(readYaml<object>(path.join(after.evidence, 'parse-list.yaml'))).toEqual(readYaml<object>(path.join(e2eRec('run', 'evidence'), 'parse-list.yaml')));
    expectOk(buildDigests(after.deliverables, after.project), 'build-digests');

    // Wireframing: new units into a scratch inventory, joined to the live one by reconcile --add.
    const scratchSpecs = path.join(tempDir('e2e-rerun'), 'unit-specs');
    expectOk(planUnits({ ...after, specs: scratchSpecs }), 'plan-units');
    expect(snapshot(path.join(after.evidence, 'units'))).toEqual(snapshot(path.join(e2eRec('run', 'evidence'), 'units')));
    const live = e2eManifestIds(path.join(set.specs, 'manifest.yaml'));
    const added = e2eManifestIds(path.join(scratchSpecs, 'manifest.yaml')).filter((id: string) => !live.includes(id));
    expect(added).toEqual(['buffalo-new-york-united-states--cockroach-exterminator']);
    const addSpecs = added.map((id: string): string => {
      const file = path.join(set.specs, 'added', `${id}.yaml`);
      writeYaml(file, { ...readYaml<object>(path.join(after.evidence, 'units', `${id}.yaml`)), unit_id: id, unit_type: 'read-card', output_relpath: `cards/${id}.yaml` });
      return file;
    });
    const wfAdd = lane(repo, ['reconcile', path.join(set.specs, 'manifest.yaml'), path.join(set.specs, '_batch-assignments.yaml'), '--skill', WF_WORKER, '--add', addSpecs.join(',')]);
    expectOk(wfAdd, 'wireframing reconcile --add');
    expect(e2eLines(wfAdd.stdout)).toEqual(added);
    expect(e2eManifestIds(path.join(set.specs, 'manifest.yaml')).sort()).toEqual([...live, ...added].sort());

    // The recorded round-2 cards and finalize sidecars, then assembly over the first-round wireframes.
    fs.cpSync(path.join(e2eRec('run', 'evidence'), 'cards'), path.join(after.evidence, 'cards'), { recursive: true });
    pool(after);
    fs.cpSync(path.join(e2eRec('run', 'wireframes'), '_section-source-map'), path.join(after.wireframes, '_section-source-map'), { recursive: true });
    const assembled = assemble(after);
    expectOk(assembled, 'assemble');
    expect(snapshot(path.join(after.wireframes, 'wireframes'))).toEqual(snapshot(path.join(e2eRec('run', 'wireframes'), 'wireframes')));
    const newRoutes = tagged(assembled.stdout, 'NEW');
    const changedRoutes = tagged(assembled.stdout, 'CHANGED');
    expect(newRoutes).toEqual(withheld.map((entry) => entry.route).sort());

    // CHANGED is every first-round page whose brief changed (kit/contracts.md), so it holds every page whose carried
    // inputs differ in the shared reader, and some page is untouched.
    const before = readWireframes(beforeW);
    const now = readWireframes(after.wireframes);
    const parentOf = new Map(full.routes.map((entry) => [entry.route, entry.parent?.route]));
    const differs = firstRoutes.filter((route: string) => e2eCarried(before, route, parentOf.get(route)) !== e2eCarried(now, route, parentOf.get(route))).sort();
    const briefOf = (w: Wireframes, route: string): string => JSON.stringify(joinRoute(w, route).page_brief);
    expect(changedRoutes).toEqual(firstRoutes.filter((route: string) => briefOf(before, route) !== briefOf(now, route)).sort());
    expect(differs.filter((route: string) => !changedRoutes.includes(route)), 'a page whose carried inputs differ is CHANGED').toEqual([]);
    const untouched = firstRoutes.filter((route: string) => !changedRoutes.includes(route));
    expect(untouched.length, 'a first-round page the add leaves alone').toBeGreaterThan(0);
    // Whether the rerun re-picks or re-sources a section on a first-round page is the model's choice. A brief can
    // change in a field the carry drops (a section's source), so CHANGED may hold pages whose carried inputs match.
    const voided = e2eIds([...newRoutes, ...changedRoutes]);

    // write-content prep in rewrite mode: base specs for the added pages, the carry over added and changed pages,
    // the rewrite mark on the changed ones, and reconcile --add of the added specs.
    const rewriteIds = e2eIds(changedRoutes);
    const respec = [...newRoutes, ...changedRoutes];
    const fresh = e2eSpecs(after, plan, path.join(repo, '.temp', 'fresh-specs'));
    for (const route of newRoutes) fs.copyFileSync(wcpSpecFile(fresh, route), wcpSpecFile(specs, route));
    expectOk(carry(after, seoOut('buffalo'), plan, specs, e2eIds(respec)), 'rewrite carry');
    editYaml<E2eManifest>(writer.manifest, (manifest) => ({ ...manifest, rewrite: { unit_ids: rewriteIds, prep_run: 'e2e-c2' } }));
    const writerAdd = lane(repo, ['reconcile', writer.manifest, writer.assignments, '--skill', WRITER, '--add', newRoutes.map((route: string) => wcpSpecFile(specs, route)).join(',')]);
    expectOk(writerAdd, 'write-content reconcile --add');
    expect(e2eLines(writerAdd.stdout).sort()).toEqual(voided);

    // Only the added and changed units are unfinished; each added page has its brief and a carried spec.
    expect(e2eUnfinished(writer)).toEqual(voided);
    const rows = wcpMeta(seoOut('buffalo'));
    for (const route of newRoutes) {
      expect(fs.existsSync(pageBriefFile(after.wireframes, route)), `${route} page brief`).toBe(true);
      expectCarriedSpec(wcpRead(specs, route), joinRoute(now, route), rows.get(seoMeta.normalizeRouteKey(route))!.h1);
    }
  });

  test('[e2e-c3] a project wireframed in the old format reads in the new format after the rerun, and every write-content outcome is voided', () => {
    const set = replaySet('buffalo');
    const recorded = path.join(e2eRec('run', 'wireframes'), 'wireframes');
    const stems = fs.readdirSync(recorded).filter((file: string) => file.endsWith('.md')).map((file: string) => file.slice(0, -3)).filter((stem: string) => stem !== 'home');
    expect(stems.length).toBeGreaterThan(0);
    // The old format: stem lists, old-tier sidecars, the notes file, no briefs folder and no homepage wireframe.
    for (const stem of stems) {
      const list = path.join(set.wireframes, 'wireframes', `${stem}.md`);
      fs.mkdirSync(path.dirname(list), { recursive: true });
      fs.copyFileSync(path.join(recorded, `${stem}.md`), list);
      const ids = stemListIds(list);
      writeYaml(wfPaths(set.wireframes).sidecar(stem), {
        sections: ids.map((id: string, index: number) => ({ id, source_tier: index === ids.length - 1 ? 'ia_gap' : 'ia_extraction', source_name: id })),
        omission_waivers: []
      });
    }
    fs.writeFileSync(path.join(set.wireframes, '_wireframe-notes.md'), '# Wireframe notes\n\nOld-format run.\n');
    expect(fs.existsSync(path.join(set.wireframes, 'wireframes', 'briefs'))).toBe(false);
    const routes = readYaml<E2ePlan>(set.scope).routes.map((entry) => entry.route);
    const specs = e2eSpecs(replayOf('buffalo').set, set.scope, tempDir('e2e-old-specs'));
    const writer = e2eWriterLane(tempDir('e2e-writer'), specs, routes);
    expect(e2eUnfinished(writer), 'old write finished').toEqual([]);

    // Before the rerun the shared reader and the carry refuse the old format.
    expect(() => readWireframes(set.wireframes)).toThrow(WireframeError);
    expect(() => readWireframes(set.wireframes)).toThrow('LAYOUT_INVALID');
    const untouched = wcpSnapshot(specs);
    const refused = carry(set, seoOut('buffalo'), set.scope, specs, []);
    expect(refused.status, `${refused.stdout}\n${refused.stderr}`).toBe(1);
    expect(wcpSnapshot(specs)).toEqual(untouched);

    // The stage 6 recorded new-format output laid over it, then assembly and the gate.
    expectOk(planUnits(set), 'plan-units');
    fs.cpSync(path.join(e2eRec('run', 'evidence'), 'cards'), path.join(set.evidence, 'cards'), { recursive: true });
    pool(set);
    fs.cpSync(path.join(e2eRec('run', 'wireframes'), '_section-source-map'), path.join(set.wireframes, '_section-source-map'), { recursive: true });
    expectOk(assemble(set), 'assemble');
    expect(snapshot(path.join(set.wireframes, 'wireframes'))).toEqual(snapshot(recorded));
    const gate = gateRun(set);
    expect(gate.status, `${gate.stdout}\n${gate.stderr}`).toBe(0);
    const now = readWireframes(set.wireframes);
    for (const route of routes) expect(joinRoute(now, route).route).toBe(route);

    // write-content prep re-specs every page, so every recorded outcome is voided through its input revision.
    const respec: string[] = [];
    expectOk(carry(set, seoOut('buffalo'), set.scope, specs, respec), 'carry');
    expect(e2eUnfinished(writer)).toEqual(e2eIds(routes));
  });

  test('[e2e-c4] split stems sharing a template type reach write-content as separate unit specs with the stem of each route', () => {
    const split: WfSplit = { route: '/mosquitoes/buffalo-ny', suffix: 'seasonal' };
    const other = '/ants/buffalo-ny';
    const set = handSet(['ants', 'mosquitoes']);
    expectOk(planUnits(set), 'plan-units');
    writeCards(set);
    pool(set);
    writeSidecars(set, split);
    expectOk(assemble(set), 'assemble');
    const expected = new Map([
      [split.route, `${factOf(set, split.route).stem}-${split.suffix}`],
      [other, factOf(set, other).stem]
    ]);
    const w = wfPaths(set.wireframes);
    const types = [...expected.values()].map((stem: string) => readYaml<WfStemBrief>(w.stemBrief(stem)).template_type);
    expect(new Set(types).size, `one template_type for ${[...expected.values()].join(', ')}`).toBe(1);

    const specs = e2eSpecs(set, set.scope, tempDir('e2e-split-specs'));
    expectOk(carry(set, seoOut('buffalo'), set.scope, specs, []), 'carry');
    expect(new Set([...expected.keys()].map((route: string) => wcpSpecFile(specs, route))).size).toBe(2);
    for (const [route, stem] of expected) {
      const spec = wcpRead(specs, route);
      expect(spec.inputs.page_brief?.stem, route).toBe(stem);
      expect(spec.inputs.sections, route).toEqual(stemListIds(w.stemList(stem)));
    }
    const wireframes = readWireframes(set.wireframes);
    const rows = wcpMeta(seoOut('buffalo'));
    for (const entry of readYaml<E2ePlan>(set.scope).routes) expectCarriedSpec(wcpRead(specs, entry.route), joinRoute(wireframes, entry.route), rows.get(seoMeta.normalizeRouteKey(entry.route))!.h1);
  });
});
