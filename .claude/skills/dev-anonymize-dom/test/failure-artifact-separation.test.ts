import { expect, test } from "bun:test";
import { readFile, writeFile, stat } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

const exists = async (path: string): Promise<boolean> => stat(path).then(() => true).catch(() => false);

test("pipeline failure writes failure artifact and no success artifacts", async () => {
  const fixture = await buildDistFixture("failure-separation", "seed-failure");
  await writeFile(`${fixture.distPath}/_astro/app.abc123.js`, "document.body.classList.add(dynamicClass);");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  expect(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")).toContain("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  expect(await exists(`${fixture.root}/07-build/anonymizer-summary.json`)).toBe(false);
  expect(await exists(`${fixture.distPath}`)).toBe(false);
});

test("successful run removes stale failure artifact before writing success artifacts", async () => {
  const fixture = await buildDistFixture("failure-artifact-stale-success", "seed-stale-failure");
  await writeFile(`${fixture.root}/07-build/anonymizer-failure.json`, `${JSON.stringify({
    _schema_version: "1.0.0",
    site_id: "old-site",
    failed_pass: "old-pass",
    error_code: "OLD_FAILURE",
    error_context: {},
    failed_dist_path: `${fixture.root}/07-build/dist.failed.old`,
    status: "failed",
  }, null, 2)}\n`);
  await runPipeline(fixture.handoffPath);
  expect(await exists(`${fixture.root}/07-build/anonymizer-failure.json`)).toBe(false);
  expect(await readFile(`${fixture.root}/07-build/anonymizer-summary.json`, "utf8")).toContain("\"status\": \"ok\"");
});

test("already anonymized rerun removes stale failure artifact", async () => {
  const fixture = await buildDistFixture("failure-artifact-stale-already", "seed-stale-already");
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.root}/07-build/anonymizer-failure.json`, `${JSON.stringify({
    _schema_version: "1.0.0",
    site_id: "old-site",
    failed_pass: "old-pass",
    error_code: "OLD_FAILURE",
    error_context: {},
    failed_dist_path: `${fixture.root}/07-build/dist.failed.old`,
    status: "failed",
  }, null, 2)}\n`);
  const result = await runPipeline(fixture.handoffPath);
  expect(result.status).toBe("already_anonymized");
  expect(await exists(`${fixture.root}/07-build/anonymizer-failure.json`)).toBe(false);
});
