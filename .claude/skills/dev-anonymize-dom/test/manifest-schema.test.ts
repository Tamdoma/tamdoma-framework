import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import summarySchema from "../schemas/anonymizer-summary.schema.json";
import reportSchema from "../schemas/anonymizer-report.schema.json";
import failureSchema from "../schemas/anonymizer-failure.schema.json";
import { validateWithSchema } from "../libraries/json-schema";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("summary and report validate against schemas", async () => {
  const fixture = await buildDistFixture("manifest-schema", "seed-schema");
  await runPipeline(fixture.handoffPath);
  expect(validateWithSchema(summarySchema, JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-summary.json`, "utf8")))).toBe(true);
  expect(validateWithSchema(reportSchema, JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8")))).toBe(true);
});

test("canonical handoff path fields resolve under the repo root", async () => {
  const fixture = await buildDistFixture("canonical-handoff-path-fields", "seed-canonical");
  const canonicalDistPath = `/${fixture.distPath.replace(/\\/g, "/")}`;
  const canonicalConfigPath = `/${fixture.configPath.replace(/\\/g, "/")}`;
  const canonicalLogPath = `/${fixture.root.replace(/\\/g, "/")}/run.log`;
  await writeFile(fixture.handoffPath, `${JSON.stringify({
    $schema: "handoff-v1",
    inputs: {
      dist_path: canonicalDistPath,
      site_seed: "seed-canonical",
      network_config_path: canonicalConfigPath,
      site_id: "canonical-handoff-path-fields",
    },
    outputs: {
      log_path: canonicalLogPath,
    },
  }, null, 2)}\n`);
  await runPipeline(fixture.handoffPath);
  expect(validateWithSchema(summarySchema, JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-summary.json`, "utf8")))).toBe(true);
  expect(await readFile(`${fixture.root}/run.log`, "utf8")).toContain("status: ok");
});

test("failure validates against schema", async () => {
  const fixture = await buildDistFixture("failure-schema", "seed-failure-schema");
  await Bun.write(`${fixture.distPath}/_astro/app.abc123.js`, "document.body.classList.add(dynamicClass);");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  expect(validateWithSchema(failureSchema, JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")))).toBe(true);
});
