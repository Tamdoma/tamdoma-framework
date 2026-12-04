import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createTempProjectRoot, type TempProjectRoot } from "../../../hooks/tests/harness/temp-project-root";
import { resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import { main, type NetworkConfig, type ObservationsFile, type ProvidersFile } from "../scripts/build-providers";

interface ExclusionEntry {
  domain?: string;
  name?: string;
  reason?: string;
}

interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

interface NetworkPaths {
  root: string;
  configPath: string;
  listPath: string;
  outDir: string;
  obsPath: string;
}

const FIXTURES: string = join(import.meta.dir, "fixtures");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function runCli(argv: string[]): CliResult {
  let stdout = "";
  let stderr = "";
  const code: number = main(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

function baseConfig(name: string): NetworkConfig {
  return readJson<NetworkConfig>(join(FIXTURES, name));
}

// Synthetic two-city network: one Austin provider on a subdomain host of a
// listed domain, plus near-misses that must stay (a host that only ends with
// the listed domain's text, a name that only contains the listed name).
function syntheticObservations(): ObservationsFile {
  const observations: ObservationsFile = structuredClone(readJson<ObservationsFile>(join(FIXTURES, "observations-two-cities.json")));
  for (const observation of observations.observations) {
    if (observation.target_city === "Austin" && observation.name === "Capital City Plumbing") {
      observation.website = { ...observation.website, value: "https://booking.capital-city-plumbing.example.com/schedule" };
    }
    if (observation.target_city === "Denver" && observation.name === "Wash Park Plumbing") {
      observation.website = { ...observation.website, value: "https://www.xcapital-city-plumbing.example.com" };
    }
    if (observation.target_city === "Denver" && observation.name === "Capitol Hill Rooter") {
      observation.name = "Hill Country Rooter Pros";
    }
  }
  return observations;
}

const LISTED: ExclusionEntry[] = [
  { domain: "WWW.Capital-City-Plumbing.example.com", reason: "agency client" },
  { name: "  hill   country ROOTER " }
];

// Canonical layout: <root>/<network_id>/satellite-network-config.json, list at
// <root>/excluded-providers.json.
function canonicalNetwork(dir: string, config: NetworkConfig, observations: ObservationsFile): NetworkPaths {
  const root: string = join(dir, ".spec", "workspaces", "seo", "satellite-network");
  const configDir: string = join(root, config.network_id);
  mkdirSync(configDir, { recursive: true });
  const configPath: string = join(configDir, "satellite-network-config.json");
  writeFileSync(configPath, JSON.stringify(config));
  const outDir: string = join(dir, "seo", "satellite-network", config.network_id, "00-network");
  mkdirSync(outDir, { recursive: true });
  const obsPath: string = join(outDir, "provider-observations.json");
  writeFileSync(obsPath, JSON.stringify(observations));
  return { root, configPath, listPath: join(root, "excluded-providers.json"), outDir, obsPath };
}

function writeList(path: string, entries: ExclusionEntry[]): void {
  writeFileSync(path, JSON.stringify({ entries }));
}

function buildArgv(paths: NetworkPaths, min: number): string[] {
  return ["--network-config", paths.configPath, "--observations", paths.obsPath, "--output-dir", paths.outDir, "--min-providers", String(min)];
}

function checkArgv(paths: NetworkPaths, min: number): string[] {
  return ["--check", "--network-config", paths.configPath, "--output-dir", paths.outDir, "--min-providers", String(min)];
}

function providerNames(file: ProvidersFile): string[] {
  return file.geographies.flatMap((geography) => [
    ...geography.providers.map((provider) => provider.name),
    ...geography.ranking.order,
    ...geography.ranking.evidence.map((entry) => entry.provider)
  ]);
}

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so every network dir lives inside one
// temp project root the env binds for the in-process runs.
let project: TempProjectRoot | null = null;
function projectRoot(): string {
  if (project === null) {
    project = createTempProjectRoot("provider-exclusion-");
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

function withDir(run: (dir: string) => void): void {
  const dir: string = mkdtempSync(join(projectRoot(), "run-"));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("criterion 1: listed businesses are dropped before count and ranking", () => {
  test("a domain-listed subdomain host and a name-listed business are absent, near-misses stay, drops are printed", () => {
    withDir((dir) => {
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), syntheticObservations());
      writeList(paths.listPath, LISTED);
      const result: CliResult = runCli(buildArgv(paths, 10));
      expect(result.code, result.stderr).toBe(0);
      const file: ProvidersFile = readJson<ProvidersFile>(join(paths.outDir, "providers.json"));
      const names: string[] = providerNames(file);
      expect(names).not.toContain("Capital City Plumbing");
      expect(names).not.toContain("Hill Country Rooter");
      expect(names).toContain("Wash Park Plumbing");
      expect(names).toContain("Hill Country Rooter Pros");
      const austin = file.geographies.find((geography) => geography.target_city === "Austin");
      expect(austin?.providers.length).toBe(10);
      expect(result.stdout).toContain("Capital City Plumbing");
      expect(result.stdout).toContain("Hill Country Rooter");
      expect(result.stdout).not.toContain("Wash Park Plumbing");
    });
  });
});

describe("criterion 2: a late addition is STALE and rebuilds without new research", () => {
  test("--check exits 4 STALE after the list grows, the rebuild drops the business and leaves observations untouched", () => {
    withDir((dir) => {
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), syntheticObservations());
      expect(runCli(buildArgv(paths, 10)).code).toBe(0);
      expect(runCli(checkArgv(paths, 10)).stdout).toBe("OK providers.json\n");
      writeList(paths.listPath, [{ name: "Lone Star Plumbing Co" }]);
      const observationsBefore: Buffer = readFileSync(paths.obsPath);
      const check: CliResult = runCli(checkArgv(paths, 10));
      expect(check.code, check.stdout + check.stderr).toBe(4);
      expect(check.stdout).toBe("STALE providers.json\n");
      const rebuild: CliResult = runCli(buildArgv(paths, 10));
      expect(rebuild.code, rebuild.stderr).toBe(0);
      expect(providerNames(readJson<ProvidersFile>(join(paths.outDir, "providers.json")))).not.toContain("Lone Star Plumbing Co");
      expect(readFileSync(paths.obsPath).equals(observationsBefore)).toBe(true);
      expect(runCli(checkArgv(paths, 10)).stdout).toBe("OK providers.json\n");
    });
  });
});

describe("criterion 3: an exclusion that drops a city under min_providers", () => {
  test("--check exits 3 naming the city on a single verdict line", () => {
    withDir((dir) => {
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), syntheticObservations());
      expect(runCli(buildArgv(paths, 12)).code).toBe(0);
      writeList(paths.listPath, [{ name: "Lone Star Plumbing Co" }]);
      const check: CliResult = runCli(checkArgv(paths, 12));
      expect(check.code, check.stdout + check.stderr).toBe(3);
      expect(check.stdout).toBe("MISSING providers Austin\n");
    });
  });

  test("a fresh build halts PROVIDER_SEARCH_INSUFFICIENT naming the excluded count", () => {
    withDir((dir) => {
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), syntheticObservations());
      writeList(paths.listPath, [{ name: "Lone Star Plumbing Co" }]);
      const result: CliResult = runCli(buildArgv(paths, 12));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDER_SEARCH_INSUFFICIENT:");
      expect(result.stderr).toContain("Austin");
      expect(result.stderr).toContain("1 excluded");
    });
  });

  test("a city short with no exclusion in it still halts exit 1 under --check", () => {
    withDir((dir) => {
      const observations: ObservationsFile = syntheticObservations();
      observations.observations = observations.observations.filter((o) => !(o.target_city === "Denver" && o.name === "Five Points Plumbing"));
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), observations);
      const check: CliResult = runCli(checkArgv(paths, 12));
      expect(check.code).toBe(1);
      expect(check.stderr).toContain("HALT: PROVIDER_SEARCH_INSUFFICIENT:");
      expect(check.stdout).not.toContain("MISSING providers");
    });
  });
});

describe("criterion 4: client-listed and unparsable-website halts", () => {
  test("a domain entry matching the client's own site halts naming the entry", () => {
    withDir((dir) => {
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), syntheticObservations());
      writeList(paths.listPath, [{ domain: "acme-plumbing.example.com" }]);
      const result: CliResult = runCli(buildArgv(paths, 10));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: EXCLUDED_PROVIDER_IS_CLIENT:");
      expect(result.stderr).toContain("acme-plumbing.example.com");
    });
  });

  test("a name entry matching the client halts on a network with no review city", () => {
    withDir((dir) => {
      const config: NetworkConfig = baseConfig("config-no-review.json");
      const paths: NetworkPaths = canonicalNetwork(dir, config, { network_id: config.network_id, observations: [] });
      writeList(paths.listPath, [{ name: "acme  PLUMBING" }]);
      const result: CliResult = runCli(buildArgv(paths, 10));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: EXCLUDED_PROVIDER_IS_CLIENT:");
      expect(result.stderr).toContain("acme  PLUMBING");
    });
  });

  test("a provider website that does not parse as a URL halts PROVIDERS_SCHEMA_INVALID naming the provider when a domain entry exists", () => {
    withDir((dir) => {
      const observations: ObservationsFile = syntheticObservations();
      const target = observations.observations.find((o) => o.target_city === "Austin" && o.name === "Zilker Drain and Pipe");
      if (target === undefined) throw new Error("fixture lacks Zilker Drain and Pipe");
      target.website = { ...target.website, value: "zilker drain and pipe" };
      const paths: NetworkPaths = canonicalNetwork(dir, baseConfig("config-two-review-cities.json"), observations);
      writeList(paths.listPath, [{ domain: "unrelated.example.org" }]);
      const result: CliResult = runCli(buildArgv(paths, 10));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDERS_SCHEMA_INVALID:");
      expect(result.stderr).toContain("Zilker Drain and Pipe");
    });
  });
});

describe("criterion 5: no list, or a config outside the canonical layout, builds as on main", () => {
  // providers.json written by main (f491e9678) build-providers.ts for
  // syntheticObservations() + config-two-review-cities.json at --min-providers 12.
  const MAIN_BASELINE: string = readFileSync(join(FIXTURES, "providers-exclusion-main-baseline.json"), "utf8");

  test("a canonical-layout network with no list file writes the no-list build and prints only the write line", () => {
    withDir((dir) => {
      const config: NetworkConfig = baseConfig("config-two-review-cities.json");
      const observations: ObservationsFile = syntheticObservations();
      const paths: NetworkPaths = canonicalNetwork(dir, config, observations);
      const result: CliResult = runCli(buildArgv(paths, 12));
      expect(result.code, result.stderr).toBe(0);
      const outputPath: string = join(paths.outDir, "providers.json");
      expect(result.stdout).toBe(`wrote ${outputPath}\n`);
      expect(readFileSync(outputPath, "utf8")).toBe(MAIN_BASELINE);
    });
  });

  test("a control/ config folder ignores a list at its parent", () => {
    withDir((dir) => {
      const config: NetworkConfig = baseConfig("config-two-review-cities.json");
      const observations: ObservationsFile = syntheticObservations();
      mkdirSync(join(dir, "net", "control"), { recursive: true });
      const configPath: string = join(dir, "net", "control", "satellite-network-config.json");
      writeFileSync(configPath, JSON.stringify(config));
      writeList(join(dir, "net", "excluded-providers.json"), LISTED);
      const obsPath: string = join(dir, "provider-observations.json");
      writeFileSync(obsPath, JSON.stringify(observations));
      const outDir: string = join(dir, "out");
      const result: CliResult = runCli(["--network-config", configPath, "--observations", obsPath, "--output-dir", outDir, "--min-providers", "12"]);
      expect(result.code, result.stderr).toBe(0);
      expect(readFileSync(join(outDir, "providers.json"), "utf8")).toBe(MAIN_BASELINE);
    });
  });

  test("a config file not named satellite-network-config.json ignores a list at its root", () => {
    withDir((dir) => {
      const config: NetworkConfig = baseConfig("config-two-review-cities.json");
      const observations: ObservationsFile = syntheticObservations();
      mkdirSync(join(dir, "root", config.network_id), { recursive: true });
      const configPath: string = join(dir, "root", config.network_id, "network-config.json");
      writeFileSync(configPath, JSON.stringify(config));
      writeList(join(dir, "root", "excluded-providers.json"), LISTED);
      const obsPath: string = join(dir, "provider-observations.json");
      writeFileSync(obsPath, JSON.stringify(observations));
      const outDir: string = join(dir, "out");
      const result: CliResult = runCli(["--network-config", configPath, "--observations", obsPath, "--output-dir", outDir, "--min-providers", "12"]);
      expect(result.code, result.stderr).toBe(0);
      expect(readFileSync(join(outDir, "providers.json"), "utf8")).toBe(MAIN_BASELINE);
    });
  });
});
