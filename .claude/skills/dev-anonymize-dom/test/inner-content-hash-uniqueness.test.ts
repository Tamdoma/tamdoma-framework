import { expect, test } from "bun:test";
import { readFile, readdir } from "fs/promises";
import path from "path";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("inner filename hashes do not collide across ten seeds", async () => {
  const fixtures = await Promise.all(Array.from({ length: 10 }, (_, index) => buildDistFixture(`inner-${index}`, `inner-${index}`)));
  for (const fixture of fixtures) await runPipeline(fixture.handoffPath);
  const allFiles: string[] = [];
  for (const fixture of fixtures) {
    const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8"));
    allFiles.push(...await readdir(path.join(fixture.distPath, report.asset_dir_prefix)));
  }
  expect(new Set(allFiles).size).toBe(allFiles.length);
});
