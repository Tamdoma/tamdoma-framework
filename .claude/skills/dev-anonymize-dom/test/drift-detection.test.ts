import { expect, test } from "bun:test";
import { appendFile, readFile, writeFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("changed anonymized dist halts as drift", async () => {
  const fixture = await buildDistFixture("drift-detection", "seed-drift");
  await runPipeline(fixture.handoffPath);
  await appendFile(`${fixture.distPath}/index.html`, "<!-- changed -->");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("DIST_DRIFT_DETECTED");
  expect(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")).toContain("DIST_DRIFT_DETECTED");
});

test("idempotency exclusion extra allows ignored drift to proceed", async () => {
  const fixture = await buildDistFixture("drift-excluded", "seed-drift-excluded", { idempotency_exclusion_extra: ["ignored.txt"] });
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.distPath}/ignored.txt`, "operator note");
  expect((await runPipeline(fixture.handoffPath)).status).toBe("already_anonymized");
});
