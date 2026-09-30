import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const SCRIPT = join(import.meta.dir, "..", "..", "scripts", "verify-emdash-queries.ts");
const FIXTURES = join(import.meta.dir, "negative", "queries");

const NEGATIVE_CODES = [
  "CACHE_SET_OUTSIDE_ROUTE",
  "SHARED_LOADER_WITHOUT_HINT",
  "SITE_SETTINGS_BATCH_READ",
  "LOCALS_DB_READ",
  "UNBOUNDED_LISTING",
  "ID_ARRAY_FILTER",
  "FETCH_IN_LOOP",
] as const;

const ALL_CODES = new Set<string>(NEGATIVE_CODES);

type Run = { status: number | null; output: string };

const run = (fixture: string): Run => {
  const result = spawnSync("bun", [SCRIPT, join(FIXTURES, fixture)], {
    encoding: "utf8",
    timeout: 30_000,
  });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout + result.stderr };
};

const findings = (output: string): string[] =>
  output
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[A-Z_]+:/.test(line) && ALL_CODES.has(line.split(":", 1)[0]));

for (const code of NEGATIVE_CODES) {
  test("negative fixture " + code + " exits 1 with exactly " + code, () => {
    const { status, output } = run(code);
    expect(status).toBe(1);
    const found = findings(output);
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found.map((line) => line.split(":", 1)[0]))).toEqual(new Set([code]));
  });
}

test("identifier-backed ID array fails with ID_ARRAY_FILTER", () => {
  const { status, output } = run("ID_ARRAY_FILTER");
  expect(status).toBe(1);
  expect(findings(output).some((line) => line.startsWith("ID_ARRAY_FILTER:src/pages/locations.astro:"))).toBe(
    true
  );
});

test("valid fixture exits 0 with no findings", () => {
  const { status, output } = run("_valid");
  expect(status).toBe(0);
  expect(findings(output)).toEqual([]);
});

test("unrelated function param does not silence outer ID array", () => {
  const { status, output } = run("ID_ARRAY_FILTER_SCOPE_PARAM");
  expect(status).toBe(1);
  const found = findings(output);
  expect(found.length).toBeGreaterThan(0);
  expect(new Set(found.map((line) => line.split(":", 1)[0]))).toEqual(new Set(["ID_ARRAY_FILTER"]));
});

test("unrelated block const does not silence outer ID array", () => {
  const { status, output } = run("ID_ARRAY_FILTER_SCOPE_BLOCK");
  expect(status).toBe(1);
  const found = findings(output);
  expect(found.length).toBeGreaterThan(0);
  expect(new Set(found.map((line) => line.split(":", 1)[0]))).toEqual(new Set(["ID_ARRAY_FILTER"]));
});

test("inner scalar shadow stays silent", () => {
  const { status, output } = run("_valid_inner_scalar");
  expect(status).toBe(0);
  expect(findings(output)).toEqual([]);
});
