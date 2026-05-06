import { expect, test } from "bun:test";
import { appendFile, readFile, readdir, writeFile } from "fs/promises";
import path from "path";
import { runPipeline } from "../scripts/run-pipeline";
import { sha8 } from "../libraries/site-prng";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("asset directory and inner filenames are rewritten with no residual astro references", async () => {
  const fixture = await buildDistFixture("asset-rename", "seed-asset");
  const binaryAsset = Buffer.from([0, 255, 1, 254, 2, 253]);
  await writeFile(`${fixture.distPath}/_astro/logo.abc123.png`, binaryAsset);
  await appendFile(`${fixture.distPath}/_astro/style.abc123.css`, ".hero{background:url(\"./logo.abc123.png\")}");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8"));
  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  const assetFiles = await readdir(path.join(fixture.distPath, report.asset_dir_prefix));
  expect(html).not.toContain("_astro/");
  for (const entry of assetFiles) {
    const bytes = await readFile(path.join(fixture.distPath, report.asset_dir_prefix, entry));
    expect(entry).toContain(`.${sha8(Buffer.concat([bytes, Buffer.from("seed-asset")]))}.`);
  }
  const logoFile = assetFiles.find((entry) => entry.endsWith(".png")) as string;
  const cssFile = assetFiles.find((entry) => entry.endsWith(".css")) as string;
  const css = await readFile(path.join(fixture.distPath, report.asset_dir_prefix, cssFile), "utf8");
  expect(await readFile(path.join(fixture.distPath, report.asset_dir_prefix, logoFile))).toEqual(binaryAsset);
  expect(css).toContain(`./${logoFile}`);
  expect(css).not.toContain("logo.abc123.png");
});
