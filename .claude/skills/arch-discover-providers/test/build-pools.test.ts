import { afterAll, describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { main } from "../scripts/build-pools";
import { buildProviders } from "../scripts/build-providers";
import { stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { createTempProjectRoot, type TempProjectRoot } from "../../../hooks/tests/harness/temp-project-root";
import { resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import { writeAllEligible } from "./fit-helpers";
import { writeBoundOwnership } from "./ownership-helpers";
import { configHash } from "../../arch-plan-satellite-network/scripts/dilutor-contract";
import { requiredPoolCounts, type GenerateInput } from "../../arch-differentiate-satellite-anatomy/scripts/generate-sitemap";
import { assignPersonaCell, type BlacklistCell, type PersonaCell } from "../../arch-define-entity/scripts/generate-persona";
import { geoKey, siteGeography, siteRegion, type PoolPaths } from "../../../workspaces/seo/satellite-network/lib/pool-paths";
import { seedDrawnAboutTitles } from './about-titles-helpers';

const FIXTURES = join(import.meta.dir, "fixtures");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function fixture<T>(name: string): T {
  return readJson<T>(join(FIXTURES, name));
}

async function runCli(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await main(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so every fixture dir lives inside one
// temp project root the env binds for the in-process runs.
let project: TempProjectRoot | null = null;
function projectRoot(): string {
  if (project === null) {
    project = createTempProjectRoot("build-pools-");
    resetRepoRootCache();
  }
  process.env.CLAUDE_PROJECT_DIR = project.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(project.root, ".spec");
  resetRepoRootCache();
  return project.root;
}
afterAll(() => {
  project?.cleanup();
  resetRepoRootCache();
});

function tempDir(): string {
  return mkdtempSync(join(projectRoot(), "run-"));
}

interface SourcedString { value: string; source_url: string; observed_at: string }
interface SlugEntry extends SourcedString { page_kind: string; route_key: string }
interface QuestionEntry { question: string; slug: string; group: string; source_url: string; observed_at: string }
interface GeoEntry extends SourcedString { geo_key: string }
interface PageRecordEntry {
  subject: string; title: string; slug: string; group: string;
  page_kind: string; route_key: string; source_url: string; observed_at: string;
}
interface ProbeEntry { http_status: number; final_url: string; fetched_title: string; probed_at: string }
interface CitationEntry { url: string; title: string; publisher?: string; source_url: string; observed_at: string; probe: ProbeEntry }

interface ChoiceRecord { choice: string; reason: string; evidence: string }

interface ObsFile {
  network_id: string;
  name_topics: SourcedString[];
  slug_pools: SlugEntry[];
  qa_questions: QuestionEntry[];
  qa_topics: SourcedString[];
  neighborhoods: GeoEntry[];
  qa_geo_scopes: GeoEntry[];
  page_records: PageRecordEntry[];
  citations: CitationEntry[];
  choices?: ChoiceRecord[];
}

interface ConfigSite { site_id: string; site_type: string; target_city: string; region?: string }
interface ConfigFile {
  network_id: string;
  client: { industry: string };
  geography: { city: string; region: string; country: string };
  sites: ConfigSite[];
}

const validObs = (): ObsFile => fixture<ObsFile>("observations-pools.json");
const validConfig = (): ConfigFile => fixture<ConfigFile>("config-pools.json");

// provider-site-citations: build-pools reads <output dir>/providers.json on
// every citation build, append and non-EMPTY check. The staging helper builds
// a valid dossier through the real build-providers over synthetic observations
// (no hand-copied host list): client Acme Plumbing on www.acmeplumbing.example
// plus two ranked providers, Desert Peak Plumbing on www.desertpeakplumbing.example
// and Copper State Rooter on www.copperstaterooter.example.
const PROVIDER_CITY = "Testville";
const PROVIDER_HOSTS = {
  client: "www.acmeplumbing.example",
  desertPeak: "www.desertpeakplumbing.example",
  copperState: "www.copperstaterooter.example"
};

function writeTestProviders(dir: string): void {
  const source = { source_url: "https://profiles.example/x", observed_at: "2026-09-26" };
  const entry = (name: string, host: string, rating: number, count: number): Record<string, unknown> => {
    const mapsUrl = "https://www.google.com/maps/place/Synthetic-" + host;
    const mapsSource = { source_url: mapsUrl, observed_at: "2026-09-26" };
    return {
      target_city: PROVIDER_CITY,
      name,
      website: { value: "https://" + host + "/", ...source },
      city: { value: PROVIDER_CITY, ...source },
      google_rating: { value: rating, ...mapsSource },
      google_review_count: { value: count, ...mapsSource },
      google_business_profile: { value: mapsUrl, ...mapsSource },
      maps_read: { url: mapsUrl, observed_at: "2026-09-26", outcome: "profile" },
      facts: []
    };
  };
  const observations = {
    network_id: "pool-providers-fixture-2026",
    observations: [
      entry("Acme Plumbing", PROVIDER_HOSTS.client, 4.8, 300),
      entry("Desert Peak Plumbing", PROVIDER_HOSTS.desertPeak, 4.9, 500),
      entry("Copper State Rooter", PROVIDER_HOSTS.copperState, 4.7, 200)
    ]
  };
  const config = {
    network_id: "pool-providers-fixture-2026",
    client: { name: "Acme Plumbing", industry: "plumbing", primary_site: "https://" + PROVIDER_HOSTS.client + "/" },
    geography: { city: PROVIDER_CITY, region: "AZ", country: "US" },
    sites: [{ site_id: "review-1", site_type: "review_or_comparison", target_city: PROVIDER_CITY }]
  };
  const providers = buildProviders(observations, config, {});
  mkdirSync(outputDir(dir), { recursive: true });
  writeFileSync(join(outputDir(dir), "providers.json"), stableJsonForHash(providers as never), "utf8");
}

// --output-dir is the 00-network directory itself; pools resolve under <dir>/pools.
function outputDir(dir: string): string {
  return join(dir, "00-network");
}

function writeTemp(dir: string, name: string, value: unknown): string {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  return path;
}

async function runBuild(obs: ObsFile, config: ConfigFile, dir: string): Promise<{ code: number; stdout: string; stderr: string }> {
  writeTestProviders(dir);
  return await runCli([
    "--network-config", writeTemp(dir, "config.json", config),
    "--observations", writeTemp(dir, "observations.json", obs),
    "--output-dir", outputDir(dir)
  ]);
}

interface HaltExpect {
  code: string;
  matches: RegExp[];
}

// Every negative case is a structuredClone mutation of the valid fixture pair.
// mutate === undefined runs the valid pair unchanged (used for red proofs).
async function expectHalt(mutate: ((doc: ObsFile) => void) | undefined, expected: HaltExpect, config?: ConfigFile): Promise<void> {
  const dir = tempDir();
  try {
    const doc = validObs();
    if (mutate !== undefined) mutate(doc);
    const result = await runBuild(doc, config ?? validConfig(), dir);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`HALT: ${expected.code}:`);
    for (const match of expected.matches) expect(result.stderr).toMatch(match);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function walkFiles(root: string, base = ""): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    return entry.isDirectory() ? walkFiles(path, join(base, entry.name)) : [join(base, entry.name)];
  });
}

// Sorted path+content digest of an output tree; equal digest means zero bytes moved.
function treeHash(root: string): string {
  const hash = createHash("sha256");
  for (const rel of walkFiles(root)) {
    hash.update(rel);
    hash.update(readFileSync(join(root, rel)));
  }
  return hash.digest("hex");
}

// Mirror of build-pools' planSites bogus paths: the persona cell and the
// counted needs stay identical to what the script itself computes.
const TEST_BOGUS_POOL_PATHS: PoolPaths = {
  name_pool_dir: '/nonexistent/name-pools',
  slug_pool_dir: '/nonexistent/slug-pools',
  name_topics: { kind: 'network', name_topics_path: '/nonexistent/name-topics.json' },
  qa_questions_path: '/nonexistent/qa-questions.json',
  qa_topics_path: '/nonexistent/qa-topics.json',
  neighborhoods_path: '/nonexistent/neighborhoods.json',
  qa_geo_scopes_path: '/nonexistent/qa-geo-scopes.json',
  page_records_path: '/nonexistent/page-records.json'
};

interface PlanQaNeed {
  questions: number;
  topics: number;
  scopes: Map<string, number>;
  // network-distinct-slugs: per-site needs for the pools the exclusion
  // consumes without replacement — neighborhoods per geo and the about slug
  // file — plus topic_cluster, whose slug pool keeps per-site-max sizing.
  neighborhoods: Map<string, number>;
  about: number;
  topicCluster: number;
  questionDetail: number;
}

// Per-site QA needs exactly as expectedFiles computes them: persona cells in
// config order under the live config hash, then requiredPoolCounts.
function planQaNeeds(config: ConfigFile): Map<string, PlanQaNeed> {
  const seedHash = configHash(config);
  const blacklist: BlacklistCell[] = [];
  const out = new Map<string, PlanQaNeed>();
  for (const site of config.sites) {
    const geo = siteGeography(config, site);
    const seed = `${seedHash}|${site.site_id}`;
    const cell: PersonaCell = assignPersonaCell({
      niche: config.client.industry,
      geography: `${site.target_city}, ${siteRegion(site, config.geography.region)}`,
      site_type: site.site_type as never,
      seed,
      archetype_blacklist: blacklist,
      identity_blacklist: [],
      pool_paths: TEST_BOGUS_POOL_PATHS
    });
    blacklist.push({ brand_archetype: cell.brand_archetype, temperament: cell.temperament });
    const input: GenerateInput = {
      site_type: site.site_type as never,
      niche: config.client.industry,
      geography: geo,
      seed,
      persona_path: '/nonexistent/persona.json',
      providers_path: '/nonexistent/providers.json',
      pool_paths: TEST_BOGUS_POOL_PATHS
    };
    const need: PlanQaNeed = { questions: 0, topics: 0, scopes: new Map(), neighborhoods: new Map(), about: 0, topicCluster: 0, questionDetail: 0 };
    for (const entry of requiredPoolCounts(input, cell)) {
      if (entry.pool === 'qa_questions') need.questions = entry.count;
      else if (entry.pool === 'qa_topics') need.topics = entry.count;
      else if (entry.pool === 'qa_geo_scopes') need.scopes.set(geoKey(geo), entry.count);
      else if (entry.pool === 'neighborhoods') need.neighborhoods.set(geoKey(geo), entry.count);
      else if (entry.pool === 'slug' && entry.page_kind === 'about') need.about = entry.count;
      else if (entry.pool === 'slug' && entry.page_kind === 'topic_cluster') need.topicCluster = entry.count;
      else if (entry.pool === 'slug' && entry.page_kind === 'question_detail') need.questionDetail = entry.count;
    }
    out.set(site.site_id, need);
  }
  return out;
}

function letters(index: number): string {
  let out = '';
  let value = index;
  do {
    out = String.fromCharCode(97 + (value % 26)) + out;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return out;
}

function sourced(value: string): SourcedString {
  return { value, source_url: 'https://pools.example.com/obs', observed_at: '2026-09-26' };
}

// Sizes QA observations to the summed network need the way the frozen pools
// must serve it: sites share the question and topic files without
// replacement, every topic group holds enough questions for the largest
// single-site draw, and each geo file carries the summed scope count of its
// sites. Non-QA observations pass through unchanged.
function padQaObs(doc: ObsFile, config: ConfigFile): void {
  const needs = planQaNeeds(config);
  const qaSites = [...needs.values()].filter((need) => need.topics > 0);
  if (qaSites.length > 0) {
    const groupSize = Math.max(...qaSites.map((need) => Math.ceil(need.questions / need.topics)));
    const topicCount = qaSites.reduce((sum, need) => sum + need.topics, 0)
      + Math.max(...qaSites.map((need) => need.topics));
    const topics = Array.from({ length: topicCount }, (_v, index) => 'Pad Topic ' + letters(index));
    doc.qa_topics = topics.map(sourced);
    doc.qa_questions = topics.flatMap((topic, groupIndex) =>
      Array.from({ length: groupSize }, (_v, itemIndex) => ({
        question: 'Pad question ' + letters(groupIndex) + ' ' + letters(itemIndex) + '?',
        slug: 'pad-q-' + letters(groupIndex) + '-' + letters(itemIndex),
        group: topic,
        source_url: 'https://pools.example.com/obs',
        observed_at: '2026-09-26'
      })));
  }
  const scopeNeed = new Map<string, number>();
  const hoodNeed = new Map<string, number>();
  for (const site of config.sites) {
    const geo = siteGeography(config, site);
    const key = geoKey(geo);
    hoodNeed.set(key, 1);
    scopeNeed.set(key, (scopeNeed.get(key) ?? 0) + (needs.get(site.site_id)?.scopes.get(key) ?? 0));
  }
  for (const [key, count] of scopeNeed) {
    const have = doc.qa_geo_scopes.filter((entry) => entry.geo_key === key).length;
    for (let index = have; index < count; index += 1) {
      doc.qa_geo_scopes.push({ ...sourced('Pad Scope ' + key + ' ' + letters(index)), geo_key: key });
    }
  }
  for (const [key, count] of hoodNeed) {
    const have = doc.neighborhoods.filter((entry) => entry.geo_key === key).length;
    for (let index = have; index < count; index += 1) {
      doc.neighborhoods.push({ ...sourced('Pad Borough ' + key + ' ' + letters(index)), geo_key: key });
    }
  }
  // question_detail's slug file is a dead pool (drawn values come from
  // qa-questions records) but expectedFiles still requires it at the
  // largest single-site count — pad slug_pools to the max need.
  const questionDetailMax = Math.max(0, ...[...needs.values()].map((need) => need.questionDetail));
  if (questionDetailMax > 0) {
    const have = doc.slug_pools.filter((entry) => entry.page_kind === 'question_detail' && entry.route_key === 'default').length;
    for (let index = have; index < questionDetailMax; index += 1) {
      doc.slug_pools.push({
        value: 'pad-question-detail-' + letters(index),
        page_kind: 'question_detail',
        route_key: 'default',
        source_url: 'https://pools.example.com/obs',
        observed_at: '2026-09-26'
      });
    }
  }
}

describe("valid build", () => {
  test("writes every expected pool file plus citations", async () => {
    const dir = tempDir();
    try {
      const result = await runBuild(validObs(), validConfig(), dir);
      expect(result.code).toBe(0);
      const rel = walkFiles(outputDir(dir)).sort();
      expect(rel).toEqual([
        "citations.json",
        "providers.json",
        "pools/name-topics.json",
        "pools/neighborhoods/phoenix-az.json",
        "pools/neighborhoods/tucson-az.json",
        "pools/qa-geo-scopes/phoenix-az.json",
        "pools/qa-geo-scopes/tucson-az.json",
        "pools/page-records.json",
        "pools/qa-questions.json",
        "pools/qa-topics.json",
        "pools/slug-pools/about/default.json",
        "pools/slug-pools/blog_post/family_owned.json",
        "pools/slug-pools/geo_cluster/default.json",
        "pools/slug-pools/question_detail/default.json",
        "pools/slug-pools/service/family_owned.json",
        "pools/slug-pools/service_city/family_owned.json",
        "pools/slug-pools/topic_cluster/default.json"
      ].sort());
      expect(rel.every((path) => statSync(join(outputDir(dir), path)).isFile())).toBe(true);
      // contact-route: recorded observations still list contact slug entries;
      // the build skips them, provisioning no contact pool file.
      expect(existsSync(join(outputDir(dir), "pools/slug-pools/contact/default.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("negative cases (plan C7)", () => {
  test("citation without source_url halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      delete (doc.citations[0] as Record<string, unknown>).source_url;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  // research-sourced-facts criterion 1: publisher is required and nonblank —
  // the missing-name case the #921 recurrence pinned fail-first.
  test("citation without publisher halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      delete (doc.citations[0] as Record<string, unknown>).publisher;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test("citation with a blank publisher halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.citations[0].publisher = "";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  // check.repair F1: minLength alone accepts a whitespace-only publisher;
  // the blank refusal covers every string without a non-space character.
  test("citation with a whitespace-only publisher halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.citations[0].publisher = " \t";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test("a citation with a publisher freezes citations.json carrying that name", async () => {
    const dir = tempDir();
    try {
      const result = await runBuild(validObs(), validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      const frozen = readJson<{ citations: Array<{ url: string; publisher?: string }> }>(join(outputDir(dir), "citations.json"));
      const obs = validObs();
      for (const citation of obs.citations) {
        const entry = frozen.citations.find((frozenCitation) => frozenCitation.url === citation.url);
        expect(entry?.publisher, 'frozen citation carries the observed publisher').toBe(citation.publisher);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("slug pool below need names kind plus have plus need", async () => {
    await expectHalt((doc) => {
      doc.slug_pools = doc.slug_pools.filter((entry) => !(entry.page_kind === "service" && entry.route_key === "family_owned"));
      doc.slug_pools.push(...[0, 1].map((index) => ({
        value: `service-family-owned-0${index + 1}`,
        page_kind: "service",
        route_key: "family_owned",
        source_url: "https://pools.example.com/obs",
        observed_at: "2026-09-26"
      })));
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/slug pool service\/family_owned/, /have 2/, /need 4/] });
  });

  test("fresh network with no persona plus nonexistent pool paths computes needs and halts", async () => {
    const dir = tempDir();
    try {
      const obs = validObs();
      obs.network_id = "fresh-pools-2026";
      const config: ConfigFile = {
        network_id: "fresh-pools-2026",
        client: { industry: "plumbing" },
        geography: { city: "Reno", region: "NV", country: "US" },
        sites: [
          { site_id: "site-1", site_type: "partner_business", target_city: "Reno" },
          { site_id: "site-2", site_type: "local_qa", target_city: "Boise", region: "ID" }
        ]
      };
      const result = await runBuild(obs, config, dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOL_COUNT_INSUFFICIENT:");
      expect(result.stderr).toMatch(/slug pool service\/luxury/);
      expect(result.stderr).toMatch(/have 0/);
      expect(result.stderr).toMatch(/need 4/);
      // providers.json is the staged input the build reads, not a build write.
      expect(walkFiles(outputDir(dir))).toEqual(["providers.json"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("duplicate slug halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[1].value = doc.slug_pools[0].value;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/not unique case-insensitively/] });
  });

  test("page kind outside vocab halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[0].page_kind = "wizard";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/wizard/, /outside PAGE_KINDS/] });
  });

  test.each(["slug", "group"])("question missing %s halts POOLS_SCHEMA_INVALID", async (field) => {
    await expectHalt((doc) => {
      if (field === "slug") {
        doc.qa_questions[0].slug = "Bad Slug!";
      } else {
        delete (doc.qa_questions[0] as Record<string, unknown>).group;
      }
    }, { code: "POOLS_SCHEMA_INVALID", matches: [] });
  });

  test("empty observations halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.name_topics = [];
      doc.slug_pools = [];
      doc.qa_questions = [];
      doc.qa_topics = [];
      doc.neighborhoods = [];
      doc.qa_geo_scopes = [];
      doc.page_records = [];
      doc.citations = [];
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/every pool array plus citations has zero entries/] });
  });

  test("two-city network missing one neighborhoods file names the geo key", async () => {
    await expectHalt((doc) => {
      doc.neighborhoods = doc.neighborhoods.filter((entry) => entry.geo_key !== "phoenix-az");
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/neighborhoods phoenix-az/, /have 0/, /need 1/] });
  });

  test("split route keys with one route pool missing names kind plus route", async () => {
    await expectHalt((doc) => {
      doc.slug_pools = doc.slug_pools.filter((entry) => entry.route_key !== "family_owned");
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/slug pool service\/family_owned/, /have 0/, /need 4/] });
  });

  // network-distinct-slugs criterion 4/5 at build: the about slug file is
  // shared without replacement, so its need is the sum over every site that
  // draws it. Two entries cover any single site but not the three-site
  // network — the #564 shape, caught before the first completed plan.
  test("an about pool below the summed slug need names kind plus have plus need", async () => {
    await expectHalt((doc) => {
      doc.slug_pools = doc.slug_pools.filter((entry) => entry.page_kind !== "about");
      doc.slug_pools.push(...["about-zero", "about-one"].map((value) => ({
        value,
        page_kind: "about",
        route_key: "default",
        source_url: "https://pools.example.com/obs",
        observed_at: "2026-09-26"
      })));
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/slug pool about\/default/, /have 2/, /need 3/] });
  });

  // Same property on neighborhoods: two Tucson partners share one file and
  // draw service_city without replacement, so a file sized to site-1's need
  // alone is short by site-2's.
  test("a neighborhoods file below the summed service_city need names geo key plus have plus need", async () => {
    const config: ConfigFile = {
      network_id: "hood-summed-need-2026",
      client: { industry: "plumbing" },
      geography: { city: "Tucson", region: "AZ", country: "US" },
      sites: [
        { site_id: "site-1", site_type: "partner_business", target_city: "Tucson" },
        { site_id: "site-2", site_type: "partner_business", target_city: "Tucson" }
      ]
    };
    const needs = planQaNeeds(config);
    const c1 = needs.get("site-1")!.neighborhoods.get("tucson-az") ?? 0;
    const c2 = needs.get("site-2")!.neighborhoods.get("tucson-az") ?? 0;
    expect(c1, "site-1 should draw service_city neighborhoods").toBeGreaterThan(0);
    expect(c2, "site-2 should draw service_city neighborhoods").toBeGreaterThan(0);
    await expectHalt((doc) => {
      doc.network_id = "hood-summed-need-2026";
      doc.slug_pools = doc.slug_pools.filter((entry) => entry.page_kind === "about" || entry.route_key !== "family_owned");
      for (const archetype of ["family_owned", "local_expert", "luxury", "eco", "disruptor", "master_practitioner", "patient_teacher", "field_veteran", "methodical_diagnostician", "clinical", "editorial", "pragmatic"]) {
        const stem = archetype.replace(/_/g, "-");
        for (const kind of ["service", "service_city", "blog_post"]) {
          for (let i = 0; i < 10; i += 1) {
            doc.slug_pools.push({
              value: `${kind.replace(/_/g, "-")}-${stem}-${i}`,
              page_kind: kind,
              route_key: archetype,
              source_url: "https://pools.example.com/obs",
              observed_at: "2026-09-26"
            });
          }
        }
      }
      doc.neighborhoods = doc.neighborhoods.filter((entry) => entry.geo_key !== "tucson-az");
      for (let i = 0; i < c1; i += 1) {
        doc.neighborhoods.push({ ...sourced(`Pad Borough tucson ${i}`), geo_key: "tucson-az" });
      }
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/neighborhoods tucson-az/, new RegExp(`have ${c1}`), new RegExp(`need ${c1 + c2}`)] }, config);
  });

  // Keep-max guard for kinds whose pool value never becomes a URL slug:
  // topic_cluster's slug file sizes to the largest single-site draw, not
  // the sum, so entries at the max must pass.
  test("a topic_cluster slug pool at the max per-site need passes", async () => {
    const dir = tempDir();
    try {
      const config: ConfigFile = {
        network_id: "tc-max-need-2026",
        client: { industry: "plumbing" },
        geography: { city: "Tucson", region: "AZ", country: "US" },
        sites: [
          { site_id: "site-1", site_type: "local_qa", target_city: "Phoenix" },
          { site_id: "site-2", site_type: "local_qa", target_city: "Tucson" }
        ]
      };
      const needs = planQaNeeds(config);
      const max = Math.max(needs.get("site-1")!.topicCluster, needs.get("site-2")!.topicCluster);
      const obs = validObs();
      obs.network_id = config.network_id;
      padQaObs(obs, config);
      obs.slug_pools = obs.slug_pools.filter((entry) => entry.page_kind !== "topic_cluster");
      for (let i = 0; i < max; i += 1) {
        obs.slug_pools.push({
          value: `topic-cluster-${letters(i)}-${i}`,
          page_kind: "topic_cluster",
          route_key: "default",
          source_url: "https://pools.example.com/obs",
          observed_at: "2026-09-26"
        });
      }
      const result = await runBuild(obs, config, dir);
      expect(result.code, `build should pass with ${max} topic_cluster entries: ` + result.stderr).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});


describe("page records (plan D4)", () => {
  test("dangling article group names the child slug and group", async () => {
    await expectHalt((doc) => {
      doc.page_records.push({
        subject: "orphan plumbing topic", title: "Orphan Plumbing Topic", slug: "orphan-plumbing-topic",
        group: "Missing Group", page_kind: "article", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/orphan-plumbing-topic/, /Missing Group/, /dangling/] });
  });

  test("duplicate record title halts case-insensitively", async () => {
    await expectHalt((doc) => {
      doc.page_records[4].title = doc.page_records[0].title.toUpperCase();
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/record title duplicates/i] });
  });

  // satellite-research-counts: a pattern hit on a record title is evidence at
  // the aggregate gate (V7 P14), not a per-record halt.
  test("formulaic record title builds with the hit printed as evidence", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.page_records[0].title = "Top 7 Water Heaters";
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain("POOL_SMELL_EVIDENCE");
      expect(result.stdout).toMatch(/formulaic pattern: Top 7 Water Heaters/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("reserved record slug halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.page_records[0].slug = "sitemap";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/sitemap/, /reserved/] });
  });

  test("combined records below summed need names file plus have plus need", async () => {
    await expectHalt((doc) => {
      const hubs = ["Water Heaters", "Drain Care", "Emergency Leaks"];
      doc.page_records = [
        ...hubs.map((group, index) => ({
          subject: "short pool hub " + index, title: "Short Pool Hub " + index, slug: "short-pool-hub-" + index,
          group, page_kind: "topic_hub", route_key: "editorial",
          source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
        })),
        ...[0, 1, 2].flatMap((index) => hubs.map((group) => ({
          subject: "short pool child " + index + " " + group, title: "Short Pool Child " + index + " " + group,
          slug: "short-pool-child-" + index + "-" + group.toLowerCase().replace(/\s+/g, "-"),
          group, page_kind: "article", route_key: "editorial",
          source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
        })))
      ];
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/page-records\.json/, /have 12/, /need 14/] });
  });

  // satellite-research-counts: the 3-article/2-comparison group minimums have
  // no source; a thin group builds and prints its count for the session.
  test("topic_hub group below minimum builds and prints its count", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.page_records.push({
        subject: "isolated sewer group", title: "Isolated Sewer Group", slug: "isolated-sewer-group",
        group: "Sewer Lines", page_kind: "topic_hub", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
      doc.page_records.push({
        subject: "lone sewer child", title: "Lone Sewer Child", slug: "lone-sewer-child",
        group: "Sewer Lines", page_kind: "article", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain("POOLS_EVIDENCE");
      expect(result.stdout).toMatch(/Sewer Lines/);
      expect(result.stdout).toMatch(/1 article records? below minimum 3/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("record route_key outside default or archetypes halts", async () => {
    await expectHalt((doc) => {
      doc.page_records[0].route_key = "mystery";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/route_key mystery/, /not default or a BRAND_ARCHETYPES entry/] });
  });
});

// satellite-research-counts: phrase patterns and the 0.05 repetition share
// print as POOL_SMELL_EVIDENCE for the research session; only an exact
// duplicate still halts POOL_SMELL_FAILED.
describe("pool smell gate (plan D)", () => {
  test("top-N slug builds with the pattern hit printed as evidence", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.slug_pools[0].value = "top-5-leak-detection-tools";
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain("POOL_SMELL_EVIDENCE");
      expect(result.stdout).toMatch(/pools\/slug-pools\/service\/family_owned\.json/);
      expect(result.stdout).toMatch(/formulaic pattern/);
      expect(result.stderr).not.toContain("POOL_SMELL_FAILED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("formulaic blog_post slug builds with evidence printed", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.slug_pools[14].value = "top-5-pipe-repair";
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/formulaic pattern: top-5-pipe-repair/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("repeated five-word question prefix builds with the share printed as evidence", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      const prefix = "Which plumber handles emergency leak";
      for (const [index, tail] of ["repairs today", "this week", "near me", "in phoenix"].entries()) {
        doc.qa_questions[index].question = `${prefix} ${tail}?`;
      }
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain("POOL_SMELL_EVIDENCE");
      expect(result.stdout).toMatch(/pools\/qa-questions\.json/);
      expect(result.stdout).toMatch(/phrase repetition above threshold/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // Slug values dedupe earlier in checkPoolFile; question text reaches the
  // smell gate's kept exact-duplicate branch.
  test("an exact duplicate pool value still halts POOL_SMELL_FAILED with zero writes", async () => {
    await expectHalt((doc) => {
      doc.qa_questions[1].question = doc.qa_questions[0].question;
    }, { code: "POOL_SMELL_FAILED", matches: [/duplicate pool phrase/] });
  });
});

describe("probe-gated citation rejection (plan D2/D3/D4)", () => {
  const probeFor = (http_status: number, url: string, fetched_title: string): ProbeEntry => ({
    http_status,
    final_url: url,
    fetched_title,
    probed_at: "2026-09-26"
  });

  test("citation without probe halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      delete (doc.citations[0] as Record<string, unknown>).probe;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test("cloudflare page plus 403 plus 404 halt POOLS_SOURCE_REJECTED naming all three urls and reasons", async () => {
    await expectHalt((doc) => {
      doc.citations[0].probe = probeFor(200, doc.citations[0].url, "Attention Required! | Cloudflare");
      doc.citations[1].probe = probeFor(403, doc.citations[1].url, "Forbidden");
      doc.citations.push({
        url: "https://gone.example.com/guide",
        title: "Local guide",
        publisher: "Example Guide Desk",
        source_url: "https://gone.example.com/guide",
        observed_at: "2026-09-26",
        probe: probeFor(404, "https://gone.example.com/guide", "404 Not Found")
      });
    }, {
      code: "POOLS_SOURCE_REJECTED",
      matches: [
        /codes\.example\.com\/plumbing-code -> bot-check:attention required/,
        /water\.example\.com\/conservation -> http-status-403/,
        /gone\.example\.com\/guide -> http-status-404/
      ]
    });
  });

  test("empty title rejects with its reason", async () => {
    await expectHalt((doc) => {
      doc.citations[1].probe = probeFor(200, doc.citations[1].url, "");
    }, {
      code: "POOLS_SOURCE_REJECTED",
      matches: [/water\.example\.com\/conservation -> empty-title/]
    });
  });

  // satellite-research-counts: a 2xx citation whose fetched title carries an
  // error-page token passes and prints the token for the research session;
  // non-2xx status and bot-check tokens still reject.
  test("2xx citation with an error-page title token builds with the token printed", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations[0].probe = probeFor(200, doc.citations[0].url, "Page Not Found");
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/codes\.example\.com\/plumbing-code -> error-page:not found/);
      expect(result.stderr).not.toContain("POOLS_SOURCE_REJECTED");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("session title never gates; frozen citations.json uses the fetched title", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations[0].title = "Attention Required!";
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(0);
      const frozen = readJson<{ citations: Array<{ url: string; title: string }> }>(join(outputDir(dir), "citations.json"));
      const entry = frozen.citations.find((citation) => citation.url === "https://codes.example.com/plumbing-code");
      expect(entry?.title).toBe("Uniform Plumbing Code");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("2xx reCAPTCHA interstitial title halts POOLS_SOURCE_REJECTED naming the url with reason bot-check:checking your browser", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations.push({
        url: "https://walled.example.com/research",
        title: "Plumbing research",
        publisher: "Example Research Desk",
        source_url: "https://walled.example.com/research",
        observed_at: "2026-09-26",
        probe: probeFor(200, "https://walled.example.com/research", "Checking Your Browser - reCAPTCHA")
      });
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOLS_SOURCE_REJECTED:");
      expect(result.stderr).toMatch(/walled\.example\.com\/research -> bot-check:checking your browser/);
      // providers.json is the staged input the build reads, not a build write.
      expect(walkFiles(outputDir(dir))).toEqual(["providers.json"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("reCAPTCHA article title builds and keeps the fetched title in citations.json", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations.push({
        url: "https://google.example.com/recaptcha-browser-guide",
        title: "reCAPTCHA docs",
        publisher: "Example Browser Guide Desk",
        source_url: "https://google.example.com/recaptcha-browser-guide",
        observed_at: "2026-09-26",
        probe: probeFor(200, "https://google.example.com/recaptcha-browser-guide", "Browser compatibility guide | reCAPTCHA")
      });
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(0);
      const frozen = readJson<{ citations: Array<{ url: string; title: string }> }>(join(outputDir(dir), "citations.json"));
      const entry = frozen.citations.find((citation) => citation.url === "https://google.example.com/recaptcha-browser-guide");
      expect(entry?.title).toBe("Browser compatibility guide | reCAPTCHA");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// satellite-research-counts criterion 4: keep-or-rewrite decisions recorded
// by the pool research session ride pool-observations.json; the schema accepts
// the record (function checks only — the model's verdict itself is unproven).
describe("research session choice records", () => {
  test("a choices record passes the schema and the build reads it", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.choices = [{
        choice: "keep",
        reason: "top-N phrasing matches real SERP titles for the niche",
        evidence: "formulaic pattern: top-5-leak-detection-tools"
      }];
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/decisions recorded: 1/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a choices record with a blank reason fails the schema", async () => {
    await expectHalt((doc) => {
      doc.choices = [{ choice: "keep", reason: "", evidence: "formulaic pattern: x" }];
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test.each(["reason", "evidence"] as const)("a choices record with whitespace-only %s fails the schema", async (field: "reason" | "evidence"): Promise<void> => {
    await expectHalt((doc: ObsFile): void => {
      doc.choices = [{ choice: "keep", reason: "sourced wording", evidence: "formulaic pattern: x", [field]: " \t\n " }];
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });
});

// Criterion 4's semantic inspection consumes this test's printed step-7 text;
// only fixed references are asserted — prose quality is judged, never token-matched.
describe("discovery step 7 worker instructions (plan D5, corrected)", () => {
  test("discovery step 7 prints its text and names the fixed references", () => {
    const lines = readFileSync(
      join(import.meta.dir, "..", "subroutines", "discovery", "search-pools-citations.md"),
      "utf8"
    ).split("\n");
    const start = lines.findIndex((line) => line.startsWith("7. "));
    const end = lines.findIndex((line) => line.startsWith("8. "));
    const step = lines.slice(start, end).join("\n");
    expect(step.length).toBeGreaterThan(0);
    expect(step).toContain("POOLS_SOURCE_REJECTED");
    expect(step).toContain("probe-source.ts");
    console.log(step);
  });
});

describe("--check preflight (plan C9)", () => {
  // The real pipeline order: pools build, then the fit step seeds eligibility,
  // then --check reads it. No ledger exists yet, so the seed path is absent.
  async function buildOnce(dir: string): Promise<void> {
    const result = await runBuild(validObs(), validConfig(), dir);
    if (result.code !== 0) throw new Error("setup build failed: " + result.stderr);
    writeBoundOwnership(join(dir, "config.json"), outputDir(dir));
    await seedDrawnAboutTitles(join(dir, "config.json"), outputDir(dir));
    await writeAllEligible(join(dir, "config.json"), outputDir(dir), join(dir, "ledger.json"), "2026-09-26T00:00:00.000Z");
  }

  async function check(dir: string): Promise<{ code: number; stdout: string; stderr: string }> {
    return await runCli([
      "--network-config", join(dir, "config.json"),
      "--output-dir", outputDir(dir),
      "--check",
      "--pages", "plan"
    ]);
  }

  test("full pass exits 0 with every byte unchanged", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(0);
      expect(result.stdout).toContain("OK 16 files pass");
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("one missing file halts FROZEN_POOLS_INVALID with zero writes", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      rmSync(join(outputDir(dir), "pools", "qa-topics.json"));
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toMatch(/qa-topics\.json: file missing/);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("one count-failing file halts FROZEN_POOLS_INVALID with zero writes", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const topicsPath = join(outputDir(dir), "pools", "name-topics.json");
      const doc = readJson<Record<string, unknown>>(topicsPath);
      doc.topics = [];
      writeFileSync(topicsPath, JSON.stringify(doc, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toMatch(/name-topics\.json: size 0 below need 1/);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // network-distinct-slugs criterion 4 at --check: the frozen about file
  // covers any single site (have 2) but not the summed network need (3),
  // so the preflight halts with file, size and need.
  test("a frozen about pool below the summed need halts FROZEN_POOLS_INVALID naming size and need", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const aboutPath = join(outputDir(dir), "pools", "slug-pools", "about", "default.json");
      const doc = readJson<{ slugs: string[] }>(aboutPath);
      doc.slugs = doc.slugs.slice(0, 2);
      writeFileSync(aboutPath, JSON.stringify(doc, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toContain("slug pool about/default: size 2 below need 3");
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("frozen formulaic value passes --check with the hit printed as evidence", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const topicsPath = join(outputDir(dir), "pools", "name-topics.json");
      const doc = readJson<Record<string, unknown>>(topicsPath);
      doc.topics = ["Top 5 Repairs", ...(doc.topics as string[]).slice(1)];
      writeFileSync(topicsPath, JSON.stringify(doc, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain("POOL_SMELL_EVIDENCE");
      expect(result.stdout).toMatch(/pools\/name-topics\.json/);
      expect(result.stdout).toMatch(/formulaic pattern: Top 5 Repairs/);
      expect(result.stderr).not.toContain("POOL_SMELL_FAILED");
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  async function buildOnceWith(dir: string, config: ConfigFile, mutateObs?: (doc: ObsFile) => void): Promise<void> {
    const obs = validObs();
    obs.network_id = config.network_id;
    if (mutateObs !== undefined) mutateObs(obs);
    const result = await runBuild(obs, config, dir);
    if (result.code !== 0) throw new Error("setup build failed: " + result.stderr);
    writeBoundOwnership(join(dir, "config.json"), outputDir(dir));
    await seedDrawnAboutTitles(join(dir, "config.json"), outputDir(dir));
    await writeAllEligible(join(dir, "config.json"), outputDir(dir), join(dir, "ledger.json"), "2026-09-26T00:00:00.000Z");
  }

  // qa-disjoint-draws criterion 3: a shared QA pool sizes to the summed
  // network need, so a file big enough for any single site but smaller than
  // the sum halts the preflight naming the pool, the need and the have.
  test("a QA pool big enough for one site but below the network need halts --check naming pool, size and need", async () => {
    const dir = tempDir();
    try {
      const config: ConfigFile = {
        network_id: 'qa-summed-need-2026',
        client: { industry: 'plumbing' },
        geography: { city: 'Tucson', region: 'AZ', country: 'US' },
        sites: [
          { site_id: "site-1", site_type: "local_qa", target_city: "Phoenix" },
          { site_id: "site-2", site_type: "local_qa", target_city: "Tucson" }
        ]
      };
      const needs = planQaNeeds(config);
      const singleNeeds = [needs.get("site-1")!.questions, needs.get("site-2")!.questions];
      const summed = singleNeeds[0] + singleNeeds[1];
      const have = Math.max(...singleNeeds);
      expect(have).toBeGreaterThanOrEqual(singleNeeds[0]);
      expect(have).toBeGreaterThanOrEqual(singleNeeds[1]);
      expect(have).toBeLessThan(summed);
      await buildOnceWith(dir, config, (doc) => padQaObs(doc, config));

      const questionsPath = join(outputDir(dir), "pools", "qa-questions.json");
      const questions = readJson<{ questions: unknown[] }>(questionsPath);
      questions.questions = questions.questions.slice(0, have);
      writeFileSync(questionsPath, JSON.stringify(questions, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toContain(`qa-questions.json: size ${have} below need ${summed}`);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // qa-disjoint-draws criterion 4: totals pass every file gate but the topic
  // groups left after the first site draws cannot cover the second site's
  // questions, so the draw preview halts naming the site and its need/have.
  test("sufficient totals with thin topic groups halt --check naming site, need and have", async () => {
    const dir = tempDir();
    try {
      // Find a city whose needs let the first site draw while every group
      // left over for the second is too thin: g must cover site-1's ratio and
      // the summed gate, but t2 * g must stay below q2.
      let config: ConfigFile | null = null;
      let n1: PlanQaNeed | null = null;
      let n2: PlanQaNeed | null = null;
      let groupSize = 0;
      const cities = ["Boise", "Reno", "Tempe", "Mesa", "Flagstaff", "Chandler", "Scottsdale", "Gilbert", "Glendale", "Peoria", "Surprise", "Yuma", "Salem", "Eugene", "Bend", "Twin Falls"];
      for (const city of cities) {
        const candidate: ConfigFile = {
          network_id: 'qa-capacity-2026',
          client: { industry: 'plumbing' },
          geography: { city: 'Tucson', region: 'AZ', country: 'US' },
          sites: [
            { site_id: "site-1", site_type: "local_qa", target_city: "Phoenix" },
            { site_id: "site-2", site_type: "local_qa", target_city: city }
          ]
        };
        const needs = planQaNeeds(candidate);
        const one = needs.get("site-1")!;
        const two = needs.get("site-2")!;
        const lower = Math.max(Math.ceil(one.questions / one.topics), Math.ceil((one.questions + two.questions) / (one.topics + two.topics)));
        const upper = Math.floor((two.questions - 1) / two.topics);
        if (lower <= upper) {
          config = candidate;
          n1 = one;
          n2 = two;
          groupSize = lower;
          break;
        }
      }
      expect(config, "no candidate city gives a first-feasible/second-thin split; extend the list").not.toBeNull();
      await buildOnceWith(dir, config!, (doc) => padQaObs(doc, config!));

      const topicCount = n1!.topics + n2!.topics;
      const topics = Array.from({ length: topicCount }, (_v, index) => 'Thin Topic ' + letters(index));
      writeFileSync(join(outputDir(dir), "pools", "qa-topics.json"), JSON.stringify({
        _schema_version: "0.1.0",
        niche: 'plumbing',
        topics,
        sources: ["https://pools.example.com/obs"]
      }, null, 2) + "\n");
      writeFileSync(join(outputDir(dir), "pools", "qa-questions.json"), JSON.stringify({
        _schema_version: "2.0.0",
        questions: topics.flatMap((topic, groupIndex) =>
          Array.from({ length: groupSize }, (_v, itemIndex) => ({
            question: 'Thin question ' + letters(groupIndex) + ' ' + letters(itemIndex) + '?',
            slug: 'thin-q-' + letters(groupIndex) + '-' + letters(itemIndex),
            group: topic
          }))),
        sources: ["https://pools.example.com/obs"]
      }, null, 2) + "\n");
      // Site-1 owns its n1.topics groups and site-2 the rest. Site-2 also owns
      // site-1's spare questions (taken round-robin from the ends of site-1's
      // groups), the leftover the theme-blind draw gave it, so totals stay
      // sufficient and only site-2's group capacity is thin.
      const slug = (groupIndex: number, itemIndex: number): string => 'thin-q-' + letters(groupIndex) + '-' + letters(itemIndex);
      const spare = n2!.questions - n2!.topics * groupSize;
      const spareSlugs = Array.from({ length: spare }, (_v, index) => slug(index % n1!.topics, groupSize - 1 - Math.floor(index / n1!.topics)));
      const groupSlugs = (from: number, to: number): string[] => topics.slice(from, to).flatMap((_t, offset) => Array.from({ length: groupSize }, (_v, itemIndex) => slug(from + offset, itemIndex)));
      writeBoundOwnership(join(dir, "config.json"), outputDir(dir), [
        { site_id: "site-1", record_ids: [], qa_topics: topics.slice(0, n1!.topics), qa_question_slugs: groupSlugs(0, n1!.topics).filter((entry) => !spareSlugs.includes(entry)) },
        { site_id: "site-2", record_ids: [], qa_topics: topics.slice(n1!.topics), qa_question_slugs: [...groupSlugs(n1!.topics, topicCount), ...spareSlugs] }
      ]);
      await seedDrawnAboutTitles(join(dir, "config.json"), outputDir(dir));

      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOL_DRAWS_FAILED:");
      expect(result.stderr).toContain("site-2: QA_TOPIC_GROUP_CAPACITY");
      expect(result.stderr).toContain(`need ${n2!.questions}`);
      expect(result.stderr).toContain(`have ${n2!.topics * groupSize}`);
      // topic-stock-contract criterion 5: the failed draw
      // keeps its code and its line names site, page kind, need and have.
      expect(result.stderr).toContain(`site-2: QA_TOPIC_GROUP_CAPACITY page_kind question_detail need ${n2!.questions} have ${n2!.topics * groupSize}`);
      expect(result.stderr).not.toContain("site-1: QA_TOPIC_GROUP_CAPACITY");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // qa-disjoint-draws criterion 5: the research instructions state the summed
  // network need for the QA pools, the per-group capacity, and the remedy.
  test("pool research instructions state the network need for the QA pools", () => {
    const doc = readFileSync(join(import.meta.dir, "..", "subroutines", "discovery", "search-pools-citations.md"), "utf8");
    for (const token of ["qa_questions", "qa_topics", "qa_geo_scopes", "local_qa", "POOL_COUNT_INSUFFICIENT", "POOL_DRAWS_FAILED"]) {
      expect(doc, `search-pools-citations.md should name ${token}`).toContain(token);
    }
  });
});

// provider-site-citations criterion 1: a fresh build drops every citation on
// a ranked provider's or the client's site (host or subdomain, url or
// probe.final_url), printing one line per drop, and keeps unrelated hosts.
describe("provider-site citation drops (criterion 1)", () => {
  const probeFor = (url: string, finalUrl: string): ProbeEntry => ({
    http_status: 200,
    final_url: finalUrl,
    fetched_title: "Guide",
    probed_at: "2026-09-26"
  });
  const citation = (url: string, finalUrl: string): CitationEntry => ({
    url,
    title: "Guide",
    publisher: "Example Desk",
    source_url: url,
    observed_at: "2026-09-26",
    probe: probeFor(url, finalUrl)
  });

  const DROPPED = {
    catalog: "https://catalog.desertpeakplumbing.example/programs/5101",
    bareHost: "https://desertpeakplumbing.example/",
    clientSite: "https://www.acmeplumbing.example/careers",
    redirected: "https://guide-central.example/desert-peak-review"
  };
  const KEPT = {
    unrelated: "https://hazards.example.com/lead-in-water",
    nearMiss: "https://notdesertpeakplumbing.example/reviews"
  };

  async function buildWithDrops(dir: string): Promise<{ code: number; stdout: string; stderr: string }> {
    const obs = validObs();
    obs.citations.push(
      citation(DROPPED.catalog, DROPPED.catalog),
      citation(DROPPED.bareHost, DROPPED.bareHost),
      citation(DROPPED.clientSite, DROPPED.clientSite),
      // The observation URL is unrelated; only the probe's final URL lands on
      // a provider site.
      citation(DROPPED.redirected, "https://www.copperstaterooter.example/landing"),
      citation(KEPT.unrelated, KEPT.unrelated),
      // A superstring without a host boundary is not the provider's site.
      citation(KEPT.nearMiss, KEPT.nearMiss)
    );
    return await runBuild(obs, validConfig(), dir);
  }

  test("a fresh build drops provider-site and client-site citations and keeps unrelated ones", async () => {
    const dir = tempDir();
    try {
      const result = await buildWithDrops(dir);
      expect(result.code, result.stderr).toBe(0);
      const written = readJson<{ citations: Array<{ url: string }>; sources: string[]; item_sources: Record<string, unknown> }>(
        join(outputDir(dir), "citations.json")
      );
      const urls = written.citations.map((entry) => entry.url);
      for (const url of Object.values(DROPPED)) {
        expect(urls, url + " leaves citations").not.toContain(url);
        expect(written.sources, url + " leaves sources").not.toContain(url);
        expect(written.item_sources, url + " leaves item_sources").not.toHaveProperty(url);
      }
      expect(urls).toContain(KEPT.unrelated);
      expect(urls, "a superstring host without a dot boundary is not a subdomain").toContain(KEPT.nearMiss);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("one line per drop names the url and the provider", async () => {
    const dir = tempDir();
    try {
      const result = await buildWithDrops(dir);
      expect(result.code, result.stderr).toBe(0);
      const dropLines = result.stdout.split("\n").filter((line) => line.startsWith("drop citation "));
      expect(dropLines.length, "one line per dropped citation: " + result.stdout).toBe(4);
      expect(result.stdout).toContain(DROPPED.catalog);
      expect(result.stdout).toContain("Desert Peak Plumbing");
      expect(result.stdout).toContain(DROPPED.clientSite);
      expect(result.stdout).toContain("Acme Plumbing");
      expect(result.stdout).toContain(DROPPED.redirected);
      expect(result.stdout).toContain("Copper State Rooter");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// provider-site-citations criterion 3: a citations build or a --check that
// finds citations halts naming the missing file when providers.json is absent.
describe("providers.json requirement (criterion 3)", () => {
  test("a citations build without providers.json halts naming the file", async () => {
    const dir = tempDir();
    try {
      const result = await runCli([
        "--network-config", writeTemp(dir, "config.json", validConfig()),
        "--observations", writeTemp(dir, "observations.json", validObs()),
        "--output-dir", outputDir(dir)
      ]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT:");
      expect(result.stderr).toContain("providers.json");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a --check over frozen citations without providers.json halts naming the file", async () => {
    const dir = tempDir();
    try {
      const built = await runBuild(validObs(), validConfig(), dir);
      expect(built.code, "setup build passes: " + built.stderr).toBe(0);
      rmSync(join(outputDir(dir), "providers.json"));
      const result = await runCli([
        "--network-config", join(dir, "config.json"),
        "--output-dir", outputDir(dir),
        "--check",
        "--pages", "plan"
      ]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("providers.json");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
