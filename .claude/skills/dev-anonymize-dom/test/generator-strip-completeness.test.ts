import { expect, test } from "bun:test";
import { readFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("generator metadata and framework data attributes are stripped", async () => {
  const fixture = await buildDistFixture("generator-strip", "seed-strip");
  await runPipeline(fixture.handoffPath);
  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  expect(html).not.toContain("generator");
  expect(html).not.toContain("data-astro-cid");
  expect(html).toContain("application/ld+json");
});
