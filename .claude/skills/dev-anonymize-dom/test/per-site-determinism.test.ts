import { expect, test } from "bun:test";
import { readFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";
import { idempotencySnapshot } from "./_fixtures/idempotency-snapshot";

test("ten site seeds produce deterministic but distinct anonymizer fingerprints", async () => {
  const fixtures = await Promise.all(Array.from({ length: 10 }, (_, index) => buildDistFixture(`per-site-${index}`, `seed-${index}`)));
  for (const fixture of fixtures) await runPipeline(fixture.handoffPath);
  const reports = await Promise.all(fixtures.map(async (fixture) => JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8"))));
  expect(new Set(reports.map((report) => report.asset_dir_prefix)).size).toBe(10);
  expect(new Set(reports.map((report) => report.class_hash_prefix)).size).toBe(10);
  expect(reports.every((report) => typeof report.dom_shape_hash === "string" && report.dom_shape_hash.length === 64)).toBe(true);
  expect(reports.every((report) => Array.isArray(report.class_token_snapshot) && report.class_token_snapshot.length > 0)).toBe(true);
  expect(new Set(await Promise.all(fixtures.map((fixture) => idempotencySnapshot(fixture.distPath)))).size).toBe(10);
});
