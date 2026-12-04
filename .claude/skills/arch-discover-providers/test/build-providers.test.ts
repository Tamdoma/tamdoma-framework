import { afterAll, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { buildProviders, HaltError, main, validateProviders } from "../scripts/build-providers";
import { createTempProjectRoot, type TempProjectRoot } from "../../../hooks/tests/harness/temp-project-root";
import { resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import { assertValidSatelliteConfig, type SatelliteNetworkConfig } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { satelliteConfigFixture } from "../../../hooks/tests/harness/satellite-config-fixture";

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so the fixture copies the CLI consumes
// stage inside one temp project root the env binds for the in-process runs.
let project: TempProjectRoot | null = null;
function projectRoot(): string {
  if (project === null) {
    project = createTempProjectRoot("build-providers-");
    cpSync(join(import.meta.dir, "fixtures"), join(project.root, "fixtures"), { recursive: true });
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

function fixturesDir(): string {
  return join(projectRoot(), "fixtures");
}
const SCHEMAS = join(import.meta.dir, "..", "schemas");
const REPO_ROOT = join(import.meta.dir, "..", "..", "..", "..");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function fixture<T>(name: string): T {
  return readJson<T>(join(fixturesDir(), name));
}

function runCli(argv: string[]): { code: number; stdout: string; stderr: string } {
  let stdout = "";
  let stderr = "";
  const code = main(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

function tempDir(): string {
  return mkdtempSync(join(projectRoot(), "run-"));
}

interface ProvidersFile {
  _schema_version: string;
  network_id: string;
  active: boolean;
  client: { name: string; website: string };
  geographies: Array<{
    target_city: string;
    providers: Array<{ name: string; website: { value: string; source_url: string; observed_at: string }; google_business_profile: unknown }>;
    ranking: { criterion: string; label?: string; direction: string; evidence: Array<{ provider: string; value: number }>; order: string[] };
  }>;
}

interface Observation {
  name: string;
  google_business_profile: unknown;
  maps_read?: unknown;
  [key: string]: unknown;
}

interface MapsReadRecord {
  url: string;
  observed_at: string;
  outcome: 'profile' | 'no_listing';
}

interface SourcedValue {
  value: string | number;
  source_url: string;
  observed_at: string;
}

const PROFILE_URL = 'https://www.google.com/maps/place/Acme+Plumbing+Austin';
const READ: MapsReadRecord = { url: PROFILE_URL, observed_at: '2026-09-22', outcome: 'profile' };

function mapsFixture(mutate: (observation: Observation) => void): ObservationsFile {
  const observations = structuredClone(fixture<ObservationsFile>('observations-two-cities.json'));
  const acme = observations.observations.find((o) => o.name === 'Acme Plumbing' && o.target_city === 'Austin')!;
  mutate(acme);
  return observations;
}

function buildWith(fixture2: ObservationsFile): ProvidersFile {
  return buildProviders(fixture2, fixture('config-two-review-cities.json'), { minProviders: 12 });
}

function expectHalt(fn: () => unknown, code: string, contains?: string): void {
  try {
    fn();
    expect.unreachable(`expected HaltError ${code}`);
  } catch (error) {
    expect(error).toBeInstanceOf(HaltError);
    expect((error as HaltError).code).toBe(code);
    if (contains !== undefined) expect((error as HaltError).message).toContain(contains);
  }
}

interface ObservationsFile {
  network_id: string;
  observations: Observation[];
}

function builtTwoCities(): ProvidersFile {
  return buildProviders(fixture("observations-two-cities.json"), fixture("config-two-review-cities.json"), { minProviders: 12 });
}

describe("providers.schema.json", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(readJson<object>(join(SCHEMAS, "providers.schema.json")));
  const valid = builtTwoCities();

  test("accepts the built providers.json shape", () => {
    expect(validate(valid)).toBe(true);
  });

  test.each([
    ["wrong _schema_version", (doc: ProvidersFile) => { doc._schema_version = "2.0.0"; }],
    ["missing source_url", (doc: ProvidersFile) => { delete (doc.geographies[0].providers[0] as { website: Record<string, unknown> }).website.source_url; }],
    ["active file with zero geographies", (doc: ProvidersFile) => { doc.geographies = []; }]
  ])("rejects %s", (_name, mutate) => {
    const doc = structuredClone(valid);
    mutate(doc);
    expect(validate(doc)).toBe(false);
  });

  test.each([
    ["order not sorted by evidence", (doc: ProvidersFile) => { doc.geographies[0].ranking.order.reverse(); }],
    ["dangling order name", (doc: ProvidersFile) => { doc.geographies[0].ranking.order.push("Ghost Plumbing"); }],
    ["duplicate provider names case-insensitively", (doc: ProvidersFile) => { doc.geographies[0].providers[1].name = doc.geographies[0].providers[0].name.toUpperCase(); }],
    ["non-permutation order", (doc: ProvidersFile) => { doc.geographies[0].ranking.order = doc.geographies[0].ranking.order.slice(1); }],
    ["missing evidence entry", (doc: ProvidersFile) => { doc.geographies[0].ranking.evidence = doc.geographies[0].ranking.evidence.slice(1); }],
    ["duplicate evidence entry", (doc: ProvidersFile) => { const e = doc.geographies[0].ranking.evidence; e.push({ ...e[0] }); }],
    // provider-ranking-contract: evidence for a provider that has no value
    // under the criterion violates membership just like a missing entry.
    ["evidence entry for an unrankable provider", (doc: ProvidersFile) => {
      const denver = doc.geographies.find((g) => g.target_city === 'Denver')!;
      denver.ranking.evidence.push({ provider: 'Aurora Budget Plumbing', value: 4.0, source_url: 'https://maps.example/aurora', observed_at: '2026-08-05' });
    }],
    // An unrankable provider may not sit ahead of a ranked one in order.
    ["unrated provider ordered before ranked providers", (doc: ProvidersFile) => {
      const denver = doc.geographies.find((g) => g.target_city === 'Denver')!;
      denver.ranking.order = ['Aurora Budget Plumbing', ...denver.ranking.order.filter((n) => n !== 'Aurora Budget Plumbing')];
    }]
  ])("rejects %s", (_name, mutate) => {
    const doc = structuredClone(valid);
    mutate(doc);
    expect(() => validateProviders(doc)).toThrow(HaltError);
    try {
      validateProviders(doc);
    } catch (error) {
      expect((error as HaltError).code).toBe("PROVIDERS_SCHEMA_INVALID");
    }
  });

  // provider-ranking-contract: the stored evidence array order is not part
  // of the rule, and the unrated tail keeps the order the dossier lists it
  // in — both stay accepted.
  test("evidence storage order and unrated tail order are not part of the rule", () => {
    const doc = structuredClone(valid);
    const denver = doc.geographies.find((g) => g.target_city === 'Denver')!;
    denver.ranking.evidence = [...denver.ranking.evidence].reverse();
    expect(() => validateProviders(doc)).not.toThrow();
    const second = structuredClone(denver.providers.find((p) => p.name === 'Aurora Budget Plumbing')!);
    second.name = 'Second Unrated Plumbing';
    denver.providers.push(second);
    denver.ranking.order.push('Second Unrated Plumbing');
    expect(() => validateProviders(doc)).not.toThrow();
  });
});

describe("provider-observations.schema.json", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(readJson<object>(join(SCHEMAS, "provider-observations.schema.json")));

  test("accepts the observations fixture shape including maps_read", () => {
    expect(validate(fixture("observations-two-cities.json"))).toBe(true);
  });

  test.each([
    ["an unknown outcome", (o: Observation) => { (o.maps_read as MapsReadRecord).outcome = 'partial' as 'profile'; }],
    ["a record missing url", (o: Observation) => { delete (o.maps_read as Partial<MapsReadRecord>).url; }],
    ["a record missing observed_at", (o: Observation) => { delete (o.maps_read as Partial<MapsReadRecord>).observed_at; }],
    ["an extra record field", (o: Observation) => { (o.maps_read as Record<string, unknown>).note = 'agent note'; }]
  ])("rejects %s", (_name, mutate) => {
    const observations = mapsFixture(mutate);
    expect(validate(observations)).toBe(false);
  });
});

describe("maps_read contract", () => {
  test("a read timestamp without a date shape halts schema validation", () => {
    const observations: ObservationsFile = mapsFixture((observation: Observation): void => {
      (observation.maps_read as MapsReadRecord).observed_at = 'not a date';
    });
    expectHalt(() => buildWith(observations), 'PROVIDERS_SCHEMA_INVALID', 'observed_at');
  });

  test("a no_listing observation with all-null Google fields builds", () => {
    const file = builtTwoCities();
    for (const geography of file.geographies) {
      const budget = geography.providers.find((p) => p.name === 'Aurora Budget Plumbing');
      if (geography.target_city !== 'Denver') continue;
      expect(budget?.google_rating).toBeNull();
      expect(budget?.google_review_count).toBeNull();
      expect(budget?.google_business_profile).toBeNull();
      expect((budget as { maps_read?: MapsReadRecord }).maps_read?.outcome).toBe('no_listing');
      expect(geography.ranking.order.at(-1)).toBe('Aurora Budget Plumbing');
    }
    validateProviders(file);
  });

  test("a profile read with count 0 and null rating builds", () => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    const target = observations.observations.find((o) => o.name === 'Austin Pro Plumbers' && o.target_city === 'Austin')!;
    target.google_rating = null;
    (target.google_review_count as SourcedValue).value = 0;
    const file = buildWith(observations);
    const provider = file.geographies[0].providers.find((p) => p.name === 'Austin Pro Plumbers')!;
    expect(provider.google_rating).toBeNull();
    validateProviders(file);
  });

  test.each([
    ["absent", (o: Observation) => { delete o.maps_read; }],
    ["null", (o: Observation) => { o.maps_read = null; }]
  ])("a review-city observation with %s maps_read halts PROVIDER_MAPS_READ_MISSING", (_name, mutate) => {
    expectHalt(() => buildWith(mapsFixture(mutate)), 'PROVIDER_MAPS_READ_MISSING', 'Acme Plumbing');
  });

  test.each([
    ["profile read with null google_business_profile", (o: Observation) => { o.google_business_profile = null; }, 'google_business_profile'],
    ["profile read with null google_review_count", (o: Observation) => { o.google_review_count = null; }, 'google_review_count'],
    ["profile read with null rating above 0 reviews", (o: Observation) => { o.google_rating = null; }, 'google_rating'],
    ["profile read whose rating source_url is not the read URL", (o: Observation) => { (o.google_rating as SourcedValue).source_url = 'https://profiles.example/acme'; }, 'google_rating'],
    ["profile read whose count source_url is not the read URL", (o: Observation) => { (o.google_review_count as SourcedValue).source_url = 'https://profiles.example/acme'; }, 'google_review_count'],
    ["profile read whose profile value is not the read URL", (o: Observation) => { (o.google_business_profile as SourcedValue).value = 'https://www.google.com/maps/place/Other+Co'; }, 'google_business_profile'],
    ["profile read whose profile source_url is not the read URL", (o: Observation) => { (o.google_business_profile as SourcedValue).source_url = 'https://profiles.example/acme'; }, 'google_business_profile'],
    // Isolates a malformed read URL while the GBP fields stay valid: under
    // GBP-first ordering the binding halt still reports the malformed record.
    ["profile read with a URL outside the accepted GBP form", (o: Observation) => { (o.maps_read as MapsReadRecord).url = 'https://www.google.com/search?q=acme'; }, 'maps_read']
  ])("%s halts PROVIDER_MAPS_READ_INVALID", (_name, mutate, field) => {
    expectHalt(() => buildWith(mapsFixture(mutate)), 'PROVIDER_MAPS_READ_INVALID', field);
  });

  test.each([
    ["a non-null google_rating", 'google_rating'],
    ["a non-null google_review_count", 'google_review_count'],
    ["a non-null google_business_profile", 'google_business_profile']
  ])("a no_listing read with %s halts PROVIDER_MAPS_READ_INVALID", (_name, field) => {
    const observations = mapsFixture((o) => {
      (o.maps_read as MapsReadRecord).outcome = 'no_listing';
    });
    expectHalt(() => buildWith(observations), 'PROVIDER_MAPS_READ_INVALID', field);
  });

  test("the read checks halt before ranking, not after", () => {
    const observations = mapsFixture((o) => { delete o.maps_read; });
    const denver = observations.observations.find((o) => o.name === 'Acme Plumbing' && o.target_city === 'Denver')!;
    denver.google_rating = null;
    (denver.google_review_count as SourcedValue).value = 0;
    try {
      buildWith(observations);
      expect.unreachable('expected PROVIDER_MAPS_READ_MISSING before CLIENT_NOT_RANKABLE');
    } catch (error) {
      expect((error as HaltError).code).toBe('PROVIDER_MAPS_READ_MISSING');
      expect((error as HaltError).code).not.toBe('CLIENT_NOT_RANKABLE');
    }
  });
});

describe("build-providers --check", () => {
  test("a resumed build uses the persisted ranking and passes preflight", () => {
    const dir: string = tempDir();
    const obsPath: string = join(dir, 'provider-observations.json');
    const configPath: string = join(fixturesDir(), 'config-two-review-cities.json');
    const args: string[] = ['--network-config', configPath, '--output-dir', dir];
    try {
      writeFileSync(obsPath, readFileSync(join(fixturesDir(), 'observations-two-cities.json')));
      writeFileSync(join(dir, 'operator-ranking.json'), readFileSync(join(fixturesDir(), 'operator-ranking-valid.json')));
      expect(runCli(['--check', ...args]).code).toBe(4);
      const built: ReturnType<typeof runCli> = runCli([...args, '--observations', obsPath]);
      expect(built.code, built.stderr).toBe(0);
      const current: ReturnType<typeof runCli> = runCli(['--check', ...args]);
      expect(current.code, current.stdout + current.stderr).toBe(0);
      const dossier: ProvidersFile = readJson<ProvidersFile>(join(dir, 'providers.json'));
      expect(dossier.geographies.every((geography) => geography.ranking.criterion === 'response_time_minutes')).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  function writeNetwork(dir: string, observations: unknown, providers: ProvidersFile | null): { configPath: string; obsPath: string; outDir: string } {
    const outDir = join(dir, '00-network');
    mkdirSync(outDir, { recursive: true });
    const configPath = join(fixturesDir(), 'config-two-review-cities.json');
    let obsPath = join(outDir, 'provider-observations.json');
    if (observations !== null) writeFileSync(obsPath, JSON.stringify(observations));
    if (providers !== null) writeFileSync(join(outDir, 'providers.json'), JSON.stringify(providers));
    return { configPath, obsPath, outDir };
  }

  const checkArgv = (paths: { configPath: string; obsPath: string; outDir: string }) => [
    '--check', '--network-config', paths.configPath, '--observations', paths.obsPath, '--output-dir', paths.outDir
  ];

  test("exits 0 when providers.json matches a build of the current observations", () => {
    const dir = tempDir();
    try {
      const providers = builtTwoCities();
      const paths = writeNetwork(dir, fixture('observations-two-cities.json'), providers);
      const result = runCli(checkArgv(paths));
      expect(result.code, result.stderr).toBe(0);
      expect(result.stdout).toContain('OK');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 3 when provider-observations.json is absent", () => {
    const dir = tempDir();
    try {
      const paths = writeNetwork(dir, null, builtTwoCities());
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(3);
      expect(result.stdout).toContain('provider-observations.json');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 3 when a review-city observation lacks a read record", () => {
    const dir = tempDir();
    try {
      const observations = mapsFixture((o) => { delete o.maps_read; });
      const paths = writeNetwork(dir, observations, builtTwoCities());
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(3);
      expect(result.stdout).toContain('maps_read');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 4 when providers.json is absent but observations are complete", () => {
    const dir = tempDir();
    try {
      const paths = writeNetwork(dir, fixture('observations-two-cities.json'), null);
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(4);
      expect(result.stdout).toContain('providers.json');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 4 when providers.json is stale against the current observations", () => {
    const dir = tempDir();
    try {
      const providers = builtTwoCities();
      const mutated = mapsFixture((o) => { (o.facts as unknown[]).push({ claim: 'new fact', source_url: 'https://s.example', observed_at: '2026-09-23' }); });
      const paths = writeNetwork(dir, mutated, providers);
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(4);
      expect(result.stdout).toContain('STALE');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 1 surfacing a build halt verbatim", () => {
    const dir = tempDir();
    try {
      const paths = writeNetwork(dir, fixture('observations-null-client.json'), null);
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('HALT: CLIENT_NOT_RANKABLE:');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("exits 1 when a read record contradicts its Google fields", () => {
    const dir = tempDir();
    try {
      const observations = mapsFixture((o) => { o.google_rating = null; });
      const paths = writeNetwork(dir, observations, null);
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('HALT: PROVIDER_MAPS_READ_INVALID:');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  test("does not write providers.json", () => {
    const dir = tempDir();
    try {
      const paths = writeNetwork(dir, fixture('observations-two-cities.json'), builtTwoCities());
      rmSync(join(paths.outDir, 'providers.json'));
      const result = runCli(checkArgv(paths));
      expect(result.code).toBe(4);
      expect(existsSync(join(paths.outDir, 'providers.json'))).toBe(false);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});

describe("two-city fixture", () => {
  test("builds one geography per city in evidence order", () => {
    const file = builtTwoCities();
    expect(file.active).toBe(true);
    expect(file.geographies.map((g) => g.target_city)).toEqual(["Austin", "Denver"]);
    for (const geography of file.geographies) {
      const names = geography.providers.map((p) => p.name);
      expect([...geography.ranking.order].sort()).toEqual([...names].sort());
      expect(new Set(geography.ranking.order).size).toBe(names.length);
    }
  });

  test("a client ranked third by its evidence builds with that order", () => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    const austin = observations.observations.filter((o) => o.target_city === "Austin");
    const client = austin.find((o) => o.name === "Acme Plumbing")!;
    (client.google_rating as { value: number }).value = 4.65;
    const file = buildProviders(observations, fixture("config-two-review-cities.json"), { minProviders: 12 });
    const geography = file.geographies.find((g) => g.target_city === "Austin")!;
    expect(geography.ranking.order[2]).toBe("Acme Plumbing");
    expect(geography.ranking.evidence.find((e) => e.provider === "Acme Plumbing")?.value).toBe(4.65);
    validateProviders(file);
  });

  test("a tie between the client and another provider builds without halting", () => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    const austin = observations.observations.filter((o) => o.target_city === "Austin");
    const client = austin.find((o) => o.name === "Acme Plumbing")!;
    (client.google_rating as { value: number }).value = (austin.find((o) => o.name !== "Acme Plumbing")!.google_rating as { value: number }).value;
    const file = buildProviders(observations, fixture("config-two-review-cities.json"), { minProviders: 12 });
    const geography = file.geographies.find((g) => g.target_city === "Austin")!;
    expect(geography.ranking.order.length).toBe(austin.length);
    validateProviders(file);
  });

  test("repeat CLI runs write byte-identical output", () => {
    const dirA = tempDir();
    const dirB = tempDir();
    try {
      const argv = (dir: string) => [
        "--network-config", join(fixturesDir(), "config-two-review-cities.json"),
        "--observations", join(fixturesDir(), "observations-two-cities.json"),
        "--output-dir", dir
      ];
      expect(runCli(argv(dirA)).code).toBe(0);
      expect(runCli(argv(dirB)).code).toBe(0);
      const a = readFileSync(join(dirA, "providers.json"));
      const b = readFileSync(join(dirB, "providers.json"));
      expect(a.equals(b)).toBe(true);
    } finally {
      rmSync(dirA, { recursive: true, force: true });
      rmSync(dirB, { recursive: true, force: true });
    }
  });

  // site-client-target: provider discovery and the dossier keep client.website
  // on client.primary_site even when sites carry client_target_url.
  test("a validated config carrying client_target_url still emits client.website === primary_site", () => {
    const config = satelliteConfigFixture() as SatelliteNetworkConfig & {
      client: { primary_site: string };
      sites: Array<{ site_id: string; client_target_url?: string }>;
    };
    config.sites[0].client_target_url = config.client.primary_site + "/locations/branch-a/";
    config.sites[3].client_target_url = config.client.primary_site + "/locations/branch-b/";
    assertValidSatelliteConfig(config, "fixture config");
    const twoCities = JSON.parse(JSON.stringify(fixture<Record<string, unknown>>("config-two-review-cities.json"))) as {
      client: { primary_site: string };
      sites: Array<{ client_target_url?: string }>;
    };
    twoCities.sites[0].client_target_url = twoCities.client.primary_site + "/locations/branch-a/";
    const file = buildProviders(fixture("observations-two-cities.json"), twoCities as never, { minProviders: 12 });
    expect(file.client.website).toBe(twoCities.client.primary_site);
  });
});

describe("halts", () => {
  const baseArgv = (observations: string, dir: string, extra: string[] = []) => [
    "--network-config", join(fixturesDir(), "config-two-review-cities.json"),
    "--observations", join(fixturesDir(), observations),
    "--output-dir", dir,
    ...extra
  ];

  test("a trailing client writes its evidence-earned order", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-client-trails.json", dir));
      expect(result.code, result.stderr).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      const austin = file.geographies.find((g) => g.target_city === "Austin")!;
      expect(austin.ranking.order[0]).toBe("Austin Pro Plumbers");
      expect(austin.ranking.order[1]).toBe("Acme Plumbing");
      const denver = file.geographies.find((g) => g.target_city === "Denver")!;
      expect(denver.ranking.order[0]).toBe("Acme Plumbing");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("null client value under the chosen criterion halts", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-null-client.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: CLIENT_NOT_RANKABLE:");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("under-min_providers geography halts PROVIDER_SEARCH_INSUFFICIENT naming city and count", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-under-min.json", dir, ["--min-providers", "12"]));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDER_SEARCH_INSUFFICIENT:");
      expect(result.stderr).toContain("Austin");
      expect(result.stderr).toContain("3");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // satellite-research-counts: the provider minimum has no source; without an
  // explicit --min-providers flag the build does not halt on the count, but a
  // review city still must carry its client observation (B-F1).
  test("no --min-providers flag builds under-count cities without halting", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-below-min.json", dir));
      expect(result.code, result.stderr).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      expect(file.geographies.map((geography) => geography.target_city).sort()).toEqual(["Austin", "Denver"]);
      expect(result.stderr).not.toContain("PROVIDER_SEARCH_INSUFFICIENT");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("no --min-providers flag still fails a review city missing its client observation", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-under-min.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDERS_SCHEMA_INVALID:");
      expect(result.stderr).toContain("Denver");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("operator_ranking", () => {
  const argv = (ranking: string, dir: string) => [
    "--network-config", join(fixturesDir(), "config-two-review-cities.json"),
    "--observations", join(fixturesDir(), "observations-two-cities.json"),
    "--output-dir", dir,
    "--operator-ranking", join(fixturesDir(), ranking)
  ];

  test("valid override writes the file with that criterion and direction", () => {
    const dir = tempDir();
    try {
      const result = runCli(argv("operator-ranking-valid.json", dir));
      expect(result.code).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      for (const geography of file.geographies) {
        expect(geography.ranking.criterion).toBe("response_time_minutes");
        expect(geography.ranking.direction).toBe("asc");
        expect(geography.ranking.order[0]).toBe("Acme Plumbing");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("malformed override halts PROVIDERS_SCHEMA_INVALID", () => {
    const dir = tempDir();
    try {
      const result = runCli(argv("operator-ranking-malformed.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDERS_SCHEMA_INVALID:");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("an override ranking the client mid-order writes that evidence order", () => {
    const dir = tempDir();
    try {
      const result = runCli(argv("operator-ranking-losing.json", dir));
      expect(result.code, result.stderr).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      for (const geography of file.geographies) {
        const expected = [...geography.ranking.evidence]
          .sort((a, b) => a.value - b.value || a.provider.localeCompare(b.provider))
          .map((entry) => entry.provider);
        expect(geography.ranking.order).toEqual(expected);
      }
      // Losing override: Austin Pro Plumbers' 12 beats Acme's 45 in Austin;
      // Denver's evidence legitimately ranks Acme first — either way, order is
      // the evidence sort, not client position.
      expect(file.geographies.find((g) => g.target_city === "Austin")!.ranking.order.indexOf("Acme Plumbing")).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("google_business_profile (plan D9)", () => {
  const GBP_SOURCE = { source_url: "https://maps.example.com/acme-plumbing", observed_at: "2026-09-22" };

  // GBP shape accepts exactly the two profile URL forms; the read record and
  // its source_url move with the mutated value so the observation stays a
  // valid profile read (providers-maps-read).
  const buildWithGbp = (gbp: unknown): ProvidersFile => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    const acme = observations.observations[0];
    acme.google_business_profile = gbp;
    const read = acme.maps_read as MapsReadRecord;
    read.url = (gbp as SourcedValue).value as string;
    (gbp as SourcedValue).source_url = read.url;
    (acme.google_rating as SourcedValue).source_url = read.url;
    (acme.google_review_count as SourcedValue).source_url = read.url;
    return buildProviders(observations, fixture("config-two-review-cities.json"), { minProviders: 12 });
  };

  test("the fixture's no_listing provider keeps a null profile", () => {
    const file = builtTwoCities();
    const denver = file.geographies.find((g) => g.target_city === 'Denver')!;
    expect(denver.providers.find((p) => p.name === 'Aurora Budget Plumbing')?.google_business_profile).toBeNull();
  });

  test("maps place URL passes through", () => {
    const gbp = { value: "https://www.google.com/maps/place/Acme+Plumbing+Austin/data=!4m7", ...GBP_SOURCE };
    const file = buildWithGbp(gbp);
    const acme = file.geographies[0].providers.find((p) => p.name === "Acme Plumbing");
    expect(acme?.google_business_profile).toEqual(gbp);
  });

  test("maps search URL with api=1, query, and query_place_id passes", () => {
    const gbp = {
      value: "https://www.google.com/maps/search/?api=1&query=Acme+Plumbing+Austin&query_place_id=ChIJN1t_tDeuEmsRUsoyG83frY4",
      ...GBP_SOURCE
    };
    const file = buildWithGbp(gbp);
    const acme = file.geographies[0].providers.find((p) => p.name === "Acme Plumbing");
    expect(acme?.google_business_profile).toEqual(gbp);
  });

  test.each([
    ["generic search URL without api and place params", "https://www.google.com/maps/search/?query=Acme+Plumbing"],
    ["missing query_place_id", "https://www.google.com/maps/search/?api=1&query=Acme+Plumbing"],
    ["wrong host", "https://maps.google.com/maps/place/Acme+Plumbing"],
    ["plain website URL", "https://www.acme-plumbing.example.com/gbp"]
  ])("non-null %s halts naming the provider", (_name, value) => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    observations.observations[0].google_business_profile = { value, ...GBP_SOURCE };
    try {
      buildProviders(observations, fixture("config-two-review-cities.json"), { minProviders: 12 });
      expect.unreachable("buildProviders should have halted");
    } catch (error) {
      expect(error).toBeInstanceOf(HaltError);
      expect((error as HaltError).message).toContain("Acme Plumbing");
    }
  });

  test("missing key halts PROVIDERS_SCHEMA_INVALID", () => {
    const observations = structuredClone(fixture<ObservationsFile>("observations-two-cities.json"));
    delete observations.observations[0].google_business_profile;
    try {
      buildProviders(observations, fixture("config-two-review-cities.json"), { minProviders: 12 });
      expect.unreachable("buildProviders should have halted");
    } catch (error) {
      expect(error).toBeInstanceOf(HaltError);
      expect((error as HaltError).code).toBe("PROVIDERS_SCHEMA_INVALID");
    }
  });

  test("frozen file with a non-null invalid URL fails validateProviders", () => {
    const doc = structuredClone(builtTwoCities());
    const gbp = { value: "https://www.bing.com/maps?q=acme", ...GBP_SOURCE };
    doc.geographies[0].providers[0].google_business_profile = gbp;
    const read = doc.geographies[0].providers[0].maps_read as unknown as MapsReadRecord;
    read.url = gbp.value;
    gbp.source_url = gbp.value;
    try {
      validateProviders(doc);
      expect.unreachable("validateProviders should have halted");
    } catch (error) {
      expect((error as HaltError).code).toBe("PROVIDERS_GBP_INVALID");
      expect((error as HaltError).message).toContain("Acme Plumbing");
    }
  });
});

describe("ranking label (criterion-label)", () => {
  test("default build writes label 'Google rating' on every geography", () => {
    const file = builtTwoCities();
    for (const geography of file.geographies) {
      expect(geography.ranking.label).toBe("Google rating");
    }
  });

  test("operator_ranking with a nonblank label copies it into the dossier", () => {
    const ranking = { ...fixture<Record<string, unknown>>("operator-ranking-valid.json"), label: "response time" };
    const file = buildProviders(fixture("observations-two-cities.json"), fixture("config-two-review-cities.json"), { minProviders: 12, operatorRanking: ranking as never });
    for (const geography of file.geographies) {
      expect(geography.ranking.label).toBe("response time");
    }
  });

  test.each([
    ["absent", (ranking: Record<string, unknown>) => { delete ranking.label; }],
    ["blank", (ranking: Record<string, unknown>) => { ranking.label = "   "; }]
  ])("operator_ranking with %s label halts PROVIDERS_SCHEMA_INVALID before the inactive return and writes no file", (_name, strip) => {
    const dir = tempDir();
    try {
      const ranking = { ...fixture<Record<string, unknown>>("operator-ranking-valid.json") };
      strip(ranking);
      const rankingPath = join(dir, "ranking.json");
      writeFileSync(rankingPath, JSON.stringify(ranking));
      const result = runCli([
        "--network-config", join(fixturesDir(), "config-no-review.json"),
        "--observations", join(fixturesDir(), "observations-two-cities.json"),
        "--output-dir", join(dir, "out"),
        "--operator-ranking", rankingPath
      ]);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDERS_SCHEMA_INVALID:");
      expect(result.stderr).toContain("label");
      expect(existsSync(join(dir, "out", "providers.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test.each([
    ["fixture-network", ".claude/workspaces/seo/satellite-network/test/fixture-network"],
    ["fixture-network-bookstore", ".claude/workspaces/seo/satellite-network/test/fixture-network-bookstore"]
  ])("recorded operator ranking for %s carries a label the build accepts", (_name, rel) => {
    // research-worker-commands cutover: the consumed fixture files stage
    // inside the project root; the repo tree paths would be refused.
    const fixtureRoot = join(projectRoot(), "fixture-trees", rel);
    mkdirSync(join(fixtureRoot, "control"), { recursive: true });
    mkdirSync(join(fixtureRoot, "00-network"), { recursive: true });
    cpSync(join(REPO_ROOT, rel, "control", "satellite-network-config.json"), join(fixtureRoot, "control", "satellite-network-config.json"));
    for (const file of ["provider-observations.json", "operator-ranking.json"]) {
      cpSync(join(REPO_ROOT, rel, "00-network", file), join(fixtureRoot, "00-network", file));
    }
    const dir = tempDir();
    try {
      const result = runCli([
        "--network-config", join(fixtureRoot, "control", "satellite-network-config.json"),
        "--observations", join(fixtureRoot, "00-network", "provider-observations.json"),
        "--output-dir", dir,
        "--min-providers", "8",
        "--operator-ranking", join(fixtureRoot, "00-network", "operator-ranking.json")
      ]);
      expect(result.code, result.stderr).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      for (const geography of file.geographies) {
        expect(geography.ranking.label).toBe("Google rating");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("inactive network", () => {
  test("no-review-site config writes {active:false, geographies:[]}", () => {
    const dir = tempDir();
    try {
      const result = runCli([
        "--network-config", join(fixturesDir(), "config-no-review.json"),
        "--observations", join(fixturesDir(), "observations-two-cities.json"),
        "--output-dir", dir
      ]);
      expect(result.code).toBe(0);
      const file = readJson<ProvidersFile>(join(dir, "providers.json"));
      expect(file.active).toBe(false);
      expect(file.geographies).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
