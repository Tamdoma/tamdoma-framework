import { expect, test } from "bun:test";
import { readFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";
import { idempotencySnapshot } from "./_fixtures/idempotency-snapshot";

test("two equivalent inputs with same seed produce identical output tree hash", async () => {
  const left = await buildDistFixture("determinism-left", "same-seed");
  const right = await buildDistFixture("determinism-right", "same-seed");
  await runPipeline(left.handoffPath);
  await runPipeline(right.handoffPath);
  expect(await idempotencySnapshot(left.distPath)).toEqual(await idempotencySnapshot(right.distPath));
  expect(await readFile(`${left.root}/07-build/anonymizer-summary.json`, "utf8")).toContain("\"status\": \"ok\"");
});
