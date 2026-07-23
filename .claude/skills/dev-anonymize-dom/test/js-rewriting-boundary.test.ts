import { expect, test } from "bun:test";
import * as babelParser from "@babel/parser";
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

test("selector class sinks rewrite recoverable string literals", async () => {
  const fixture = await buildDistFixture("js-selector-sinks", "seed-js-selectors");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await writeFile(`${fixture.distPath}/_astro/app.abc123.js`, [
    "document.querySelector('.bg-red > [data-kind=primary]:not(.card)');",
    "document[\"querySelectorAll\"]('.flex, #hero');",
    "document?.querySelector('.card');",
    "document?.[\"querySelector\"]?.('.flex');",
    "document.body?.classList.add('bg-red');",
    "document.body?.setAttribute('class', 'flex');",
    "document[querySelector]('.bg-red');",
  ].join("\n"));

  const result = await hashCssClasses(fixture.distPath, "seed-js-selectors", config);
  const output = await readFile(`${fixture.distPath}/_astro/app.abc123.js`, "utf8");
  expect(output).toContain(`.${result.mapping["bg-red"]} > [data-kind=primary]:not(.${result.mapping.card})`);
  expect(output).toContain(`.${result.mapping.flex}, #hero`);
  expect(output).toContain(`document?.querySelector(\".${result.mapping.card}\")`);
  expect(output).toContain(`document?.[\"querySelector\"]?.(\".${result.mapping.flex}\")`);
  expect(output).toContain(`document.body?.classList.add('${result.mapping["bg-red"]}')`);
  expect(output).toContain(`document.body?.setAttribute('class', '${result.mapping.flex}')`);
  expect(output).toContain("document[querySelector]('.bg-red')");
  expect(() => babelParser.parse(output, { sourceType: "unambiguous" })).not.toThrow();
});

test("optional class property guards rewrite safe calls and halt unsafe reads", async () => {
  const fixture = await buildDistFixture("js-optional-class-properties", "seed-js-optional-class-properties");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await writeFile(`${fixture.distPath}/_astro/app.abc123.js`, [
    "document.body.classList?.add('bg-red');",
    "document.body.classList.add?.('card');",
  ].join("\n"));

  const result = await hashCssClasses(fixture.distPath, "seed-js-optional-class-properties", config);
  const output = await readFile(`${fixture.distPath}/_astro/app.abc123.js`, "utf8");
  expect(output).toContain(`classList?.add('${result.mapping["bg-red"]}')`);
  expect(output).toContain(`classList.add?.('${result.mapping.card}')`);
  expect(() => babelParser.parse(output, { sourceType: "unambiguous" })).not.toThrow();

  for (const [name, source] of [
    ["js-optional-class-list-read", "const value = document.body?.classList;"],
    ["js-optional-class-name-read", "const value = document.body?.className;"],
  ] as const) {
    const ambiguous = await buildDistFixture(name, name);
    const ambiguousConfig = defaultConfig(ambiguous.ledgerPath) as ReturnType<typeof defaultConfig> as never;
    await writeFile(`${ambiguous.distPath}/_astro/app.abc123.js`, source);
    await expect(hashCssClasses(ambiguous.distPath, name, ambiguousConfig)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  }
});

test("ambiguous and unsupported selector class sinks halt", async () => {
  const cases = [
    ["js-selector-template", "document.querySelector(`.bg-red`);"],
    ["js-selector-missing", "document.querySelector();"],
    ["js-selector-invalid", "document.querySelector('[');"],
    ["js-matches-api", "document.body.matches('.bg-red');"],
    ["js-computed-matches-api", "document.body[\"matches\"]('.bg-red');"],
    ["js-optional-matches-api", "document.body?.matches('.bg-red');"],
    ["js-closest-api", "document.body.closest(dynamicSelector);"],
    ["js-class-name-api", "document.getElementsByClassName('bg-red');"],
  ] as const;

  for (const [name, source] of cases) {
    const fixture = await buildDistFixture(name, name);
    const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
    await writeFile(`${fixture.distPath}/_astro/app.abc123.js`, source);
    await expect(hashCssClasses(fixture.distPath, name, config)).rejects.toThrow("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  }
});
