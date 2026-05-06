import { expect, test } from "bun:test";
import { stat } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";
import { idempotencySnapshot } from "./_fixtures/idempotency-snapshot";

test("second run returns already anonymized without mutating dist", async () => {
  const fixture = await buildDistFixture("idempotency", "seed-idem");
  await runPipeline(fixture.handoffPath);
  const before = await idempotencySnapshot(fixture.distPath);
  const reportStat = await stat(`${fixture.root}/07-build/anonymizer-report.json`);
  const result = await runPipeline(fixture.handoffPath);
  expect(result.status).toBe("already_anonymized");
  expect(await idempotencySnapshot(fixture.distPath)).toBe(before);
  expect((await stat(`${fixture.root}/07-build/anonymizer-report.json`)).mtimeMs).toBe(reportStat.mtimeMs);
});
