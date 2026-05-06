import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("corrupted manifest halts instead of silently rerunning", async () => {
  const fixture = await buildDistFixture("manifest-corrupted", "seed-manifest");
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.root}/07-build/anonymizer-report.json`, "{");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("MANIFEST_CORRUPTED");
  expect(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")).toContain("MANIFEST_CORRUPTED");
});

test("schema-invalid manifest halts as corrupted", async () => {
  const fixture = await buildDistFixture("manifest-schema-invalid", "seed-manifest-schema");
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.root}/07-build/anonymizer-report.json`, JSON.stringify({ _schema_version: "1.0.0", status: "ok" }));
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("MANIFEST_CORRUPTED");
});
