import { expect, test } from "bun:test";
import { appendFile, readFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

test("dom permutation remains off by default and halts on first-child css when enabled", async () => {
  const fixture = await buildDistFixture("dom-permutation-risk", "seed-permute", { dom_permutation_enabled: true });
  await appendFile(`${fixture.distPath}/_astro/style.abc123.css`, " main :first-child{outline:0}");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("PERMUTATION_BREAKS_SEMANTIC");
  expect(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")).toContain("PERMUTATION_BREAKS_SEMANTIC");
});

test("enabled dom permutation with no targets emits warning", async () => {
  const fixture = await buildDistFixture("dom-permutation-no-targets", "seed-permute-empty", { dom_permutation_enabled: true });
  await Bun.write(`${fixture.distPath}/index.html`, "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body><section class=\"bg-red\">Hello</section><script src=\"/_astro/app.abc123.js\"></script></body></html>");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8"));
  expect(report.warnings).toContain("DOM_PERMUTATION_NO_TARGETS");
});

test("legal dom permutation passes the structural guard and remains deterministic", async () => {
  const baseline = await buildDistFixture("dom-permutation-baseline", "seed-permute");
  await Bun.write(`${baseline.distPath}/index.html`, "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body><main data-permutable=\"true\"><section class=\"bg-red flex\">One</section><article class=\"text-blue grid\">Two</article></main><script src=\"/_astro/app.abc123.js\"></script></body></html>");
  await runPipeline(baseline.handoffPath);
  const baselineReport = JSON.parse(await readFile(`${baseline.root}/07-build/anonymizer-report.json`, "utf8"));

  const permutedA = await buildDistFixture("dom-permutation-success-a", "seed-permute", { dom_permutation_enabled: true });
  await Bun.write(`${permutedA.distPath}/index.html`, "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body><main data-permutable=\"true\"><section class=\"bg-red flex\">One</section><article class=\"text-blue grid\">Two</article></main><script src=\"/_astro/app.abc123.js\"></script></body></html>");
  await runPipeline(permutedA.handoffPath);
  const permutedAReport = JSON.parse(await readFile(`${permutedA.root}/07-build/anonymizer-report.json`, "utf8"));
  const permutedAHtml = await readFile(`${permutedA.distPath}/index.html`, "utf8");

  const permutedB = await buildDistFixture("dom-permutation-success-b", "seed-permute", { dom_permutation_enabled: true });
  await Bun.write(`${permutedB.distPath}/index.html`, "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body><main data-permutable=\"true\"><section class=\"bg-red flex\">One</section><article class=\"text-blue grid\">Two</article></main><script src=\"/_astro/app.abc123.js\"></script></body></html>");
  await runPipeline(permutedB.handoffPath);

  expect(permutedAReport.dom_shape_hash).not.toBe(baselineReport.dom_shape_hash);
  expect(await readFile(`${permutedB.distPath}/index.html`, "utf8")).toBe(permutedAHtml);
});

test("dom permutation halts on first-child css inside inline style blocks", async () => {
  const fixture = await buildDistFixture("dom-permutation-inline-risk", "seed-permute-inline", { dom_permutation_enabled: true });
  await Bun.write(`${fixture.distPath}/index.html`, "<!doctype html><html><head><style>main :first-child{outline:0}</style><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body><main data-permutable=\"true\"><section class=\"bg-red flex\">One</section><article class=\"text-blue grid\">Two</article></main><script src=\"/_astro/app.abc123.js\"></script></body></html>");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("PERMUTATION_BREAKS_SEMANTIC");
});
