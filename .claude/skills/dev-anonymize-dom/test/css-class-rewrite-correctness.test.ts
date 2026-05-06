import { expect, test } from "bun:test";
import { readFile, readdir } from "fs/promises";
import path from "path";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("html css svg and js class references are rewritten together", async () => {
  const fixture = await buildDistFixture("css-rewrite", "seed-css");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8"));
  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  const cssDir = path.join(fixture.distPath, report.asset_dir_prefix);
  const cssFile = (await readdir(cssDir)).find((entry) => entry.endsWith(".css")) as string;
  const css = await readFile(path.join(cssDir, cssFile), "utf8");
  expect(html).toContain(`_${report.class_hash_prefix}_`);
  expect(css).toContain(`.${report.class_hash_prefix}`.replace(".", "._"));
  expect(html).not.toContain("bg-red");
  expect(html).not.toContain("inline-only");
  expect(html).not.toContain("sm:bg-red");
  expect(html).not.toContain("w-[10px]");
  expect(css).not.toContain("sm\\:bg-red");
  expect(css).not.toContain("w-\\[10px\\]");
});
