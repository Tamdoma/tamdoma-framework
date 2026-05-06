import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { hashCssClasses } from "../scripts/hash-css-classes";
import { buildDistFixture, defaultConfig } from "./_fixtures/build-dist-fixture";

test("safe js class apis rewrite and ambiguous js halts with location", async () => {
  const fixture = await buildDistFixture("js-safe", "seed-js");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await hashCssClasses(fixture.distPath, "seed-js", config);
  expect(await readFile(`${fixture.distPath}/_astro/app.abc123.js`, "utf8")).not.toContain("bg-red");

  const ambiguous = await buildDistFixture("js-ambiguous", "seed-js-ambiguous");
  await writeFile(`${ambiguous.distPath}/_astro/app.abc123.js`, "document.body.classList.add(dynamicClass);");
  await expect(hashCssClasses(ambiguous.distPath, "seed-js-ambiguous", config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  const unknown = await buildDistFixture("js-unknown-class-api", "seed-js-unknown");
  await writeFile(`${unknown.distPath}/_astro/app.abc123.js`, "document.body.classList.replace(\"bg-red\", \"flex\");");
  await expect(hashCssClasses(unknown.distPath, "seed-js-unknown", config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  const computed = await buildDistFixture("js-computed-class-api", "seed-js-computed");
  await writeFile(`${computed.distPath}/_astro/app.abc123.js`, "document.body[\"classList\"].add(\"bg-red\");");
  await expect(hashCssClasses(computed.distPath, "seed-js-computed", config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  const computedMethod = await buildDistFixture("js-computed-class-method", "seed-js-computed-method");
  await writeFile(`${computedMethod.distPath}/_astro/app.abc123.js`, "document.body.classList[\"add\"](\"bg-red\");");
  await expect(hashCssClasses(computedMethod.distPath, "seed-js-computed-method", config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  const unknownApi = await buildDistFixture("js-add-class-api", "seed-js-addclass");
  await writeFile(`${unknownApi.distPath}/_astro/app.abc123.js`, "document.body.addClass(\"bg-red\");");
  await expect(hashCssClasses(unknownApi.distPath, "seed-js-addclass", config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
});
