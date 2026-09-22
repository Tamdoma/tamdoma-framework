import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { buildProviders, HaltError, main, validateProviders } from "../scripts/build-providers";

const FIXTURES = join(import.meta.dir, "fixtures");
const SCHEMAS = join(import.meta.dir, "..", "schemas");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function fixture<T>(name: string): T {
  return readJson<T>(join(FIXTURES, name));
}

function runCli(argv: string[]): { code: number; stdout: string; stderr: string } {
  let stdout = "";
  let stderr = "";
  const code = main(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "build-providers-"));
}

interface ProvidersFile {
  _schema_version: string;
  network_id: string;
  active: boolean;
  client: { name: string; website: string };
  geographies: Array<{
    target_city: string;
    providers: Array<{ name: string; website: { value: string; source_url: string; observed_at: string } }>;
    ranking: { criterion: string; direction: string; evidence: Array<{ provider: string; value: number }>; order: string[] };
  }>;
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
    ["order[0] not client", (doc: ProvidersFile) => { doc.geographies[0].ranking.order.reverse(); }],
    ["dangling order name", (doc: ProvidersFile) => { doc.geographies[0].ranking.order.push("Ghost Plumbing"); }],
    ["duplicate provider names case-insensitively", (doc: ProvidersFile) => { doc.geographies[0].providers[1].name = doc.geographies[0].providers[0].name.toUpperCase(); }],
    ["non-permutation order", (doc: ProvidersFile) => { doc.geographies[0].ranking.order = doc.geographies[0].ranking.order.slice(1); }],
    ["missing evidence entry", (doc: ProvidersFile) => { doc.geographies[0].ranking.evidence = doc.geographies[0].ranking.evidence.slice(1); }]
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
});

describe("provider-observations.schema.json", () => {
  test("accepts the observations fixture shape", () => {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(readJson<object>(join(SCHEMAS, "provider-observations.schema.json")));
    expect(validate(fixture("observations-two-cities.json"))).toBe(true);
  });
});

describe("two-city fixture", () => {
  test("builds one geography per city with client strictly first", () => {
    const file = builtTwoCities();
    expect(file.active).toBe(true);
    expect(file.geographies.map((g) => g.target_city)).toEqual(["Austin", "Denver"]);
    for (const geography of file.geographies) {
      const names = geography.providers.map((p) => p.name);
      expect(geography.ranking.order[0]).toBe("Acme Plumbing");
      expect([...geography.ranking.order].sort()).toEqual([...names].sort());
      expect(new Set(geography.ranking.order).size).toBe(names.length);
    }
  });

  test("repeat CLI runs write byte-identical output", () => {
    const dirA = tempDir();
    const dirB = tempDir();
    try {
      const argv = (dir: string) => [
        "--network-config", join(FIXTURES, "config-two-review-cities.json"),
        "--observations", join(FIXTURES, "observations-two-cities.json"),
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
});

describe("halts", () => {
  const baseArgv = (observations: string, dir: string, extra: string[] = []) => [
    "--network-config", join(FIXTURES, "config-two-review-cities.json"),
    "--observations", join(FIXTURES, observations),
    "--output-dir", dir,
    ...extra
  ];

  test("trailing client halts CLIENT_NOT_RANKABLE with the comparison table on stdout", () => {
    const dir = tempDir();
    try {
      const result = runCli(baseArgv("observations-client-trails.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: CLIENT_NOT_RANKABLE:");
      expect(result.stdout).toContain("Acme Plumbing");
      expect(result.stdout).toContain("Austin Pro Plumbers");
      expect(result.stdout).toContain("4.8");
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
      const result = runCli(baseArgv("observations-under-min.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: PROVIDER_SEARCH_INSUFFICIENT:");
      expect(result.stderr).toContain("Austin");
      expect(result.stderr).toContain("3");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("operator_ranking", () => {
  const argv = (ranking: string, dir: string) => [
    "--network-config", join(FIXTURES, "config-two-review-cities.json"),
    "--observations", join(FIXTURES, "observations-two-cities.json"),
    "--output-dir", dir,
    "--operator-ranking", join(FIXTURES, ranking)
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

  test("losing override halts CLIENT_NOT_RANKABLE", () => {
    const dir = tempDir();
    try {
      const result = runCli(argv("operator-ranking-losing.json", dir));
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: CLIENT_NOT_RANKABLE:");
      expect(result.stdout).toContain("Acme Plumbing");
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
        "--network-config", join(FIXTURES, "config-no-review.json"),
        "--observations", join(FIXTURES, "observations-two-cities.json"),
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
