import { expect, test } from "bun:test";
import * as babelParser from "@babel/parser";
import { readFile, writeFile } from "fs/promises";
import { getAttr, parseHtml, walkHtml } from "../libraries/dom-utils";
import { AnonymizerHaltError } from "../libraries/halt";
import { hashCssClasses } from "../scripts/hash-css-classes";
import { buildDistFixture, defaultConfig } from "./_fixtures/build-dist-fixture";

type ScriptSnapshot = {
  caseName: string;
  text: string;
};

const scriptsIn = (source: string): ScriptSnapshot[] => {
  const scripts: ScriptSnapshot[] = [];
  walkHtml(parseHtml(source), (node) => {
    if (node.tagName === "script") {
      scripts.push({
        caseName: getAttr(node, "data-case")?.value ?? "",
        text: (node.childNodes ?? []).map((child) => child.value ?? child.data ?? "").join(""),
      });
    }
  });
  return scripts;
};

const captureHalt = async (run: Promise<unknown>): Promise<AnonymizerHaltError> => {
  try {
    await run;
  } catch (error) {
    if (error instanceof AnonymizerHaltError) return error;
    throw error;
  }
  throw new Error("Expected anonymizer halt");
};

test("checked html rewrites executable inline scripts and preserves inert scripts", async () => {
  const fixture = await buildDistFixture("inline-script-routing", "seed-inline-routing");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await writeFile(`${fixture.distPath}/index.html`, [
    "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body>",
    "<main class=\"bg-red card flex\"></main>",
    "<script data-case=\"json\" type=\"application/ld+json\">{\"class\":\"bg-red\"}</script>",
    "<script data-case=\"src\" src=\"/remote.js\">document.body.classList.add(\"bg-red\");</script>",
    "<script data-case=\"src-empty\" src=\"\">document.body.classList.add(\"bg-red\");</script>",
    "<script data-case=\"importmap\" type=\"importmap\">{\"imports\":{\"bg-red\":\"/x.js\"}}</script>",
    "<script data-case=\"unknown\" type=\"application/x-custom\">document.querySelector(\".bg-red\");</script>",
    "<script data-case=\"mime\" type=\" TEXT/JAVASCRIPT \">document.querySelector(\".card\");</script>",
    "<script data-case=\"module\" type=\"module\">document.querySelector(\".flex\");</script>",
    "<script data-case=\"executable\">document.querySelectorAll(\".bg-red, .card\");document.body.classList.add(\"flex\");</script>",
    "</body></html>",
  ].join(""));

  const result = await hashCssClasses(fixture.distPath, "seed-inline-routing", config);
  const scripts = Object.fromEntries(scriptsIn(await readFile(`${fixture.distPath}/index.html`, "utf8")).map((script) => [script.caseName, script.text]));
  expect(scripts.json).toBe('{"class":"bg-red"}');
  expect(scripts.src).toBe('document.body.classList.add("bg-red");');
  expect(scripts["src-empty"]).toBe('document.body.classList.add("bg-red");');
  expect(scripts.importmap).toBe('{"imports":{"bg-red":"/x.js"}}');
  expect(scripts.unknown).toBe('document.querySelector(".bg-red");');
  expect(scripts.mime).toContain(`.${result.mapping.card}`);
  expect(scripts.module).toContain(`.${result.mapping.flex}`);
  expect(scripts.executable).toContain(`.${result.mapping["bg-red"]}, .${result.mapping.card}`);
  expect(scripts.executable).toContain(`classList.add(\"${result.mapping.flex}\")`);
});

test("inline script halts identify the page and all-script ordinal", async () => {
  const fixture = await buildDistFixture("inline-script-ordinal", "seed-inline-ordinal");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await writeFile(`${fixture.distPath}/index.html`, [
    "<!doctype html><html><head></head><body>",
    "<script type=\"application/ld+json\">{}</script>",
    "<script src=\"/remote.js\"></script>",
    "<script type=\"application/x-custom\">ignored</script>",
    "<script>document.body.classList.add(dynamicClass);</script>",
    "</body></html>",
  ].join(""));

  const error = await captureHalt(hashCssClasses(fixture.distPath, "seed-inline-ordinal", config));
  expect(error.errorContext.path).toBe("index.html#inline-script-4");
});

test("inline selector literals are encoded without creating a raw-text terminator", async () => {
  const fixture = await buildDistFixture("inline-script-escaped-literal", "seed-inline-escaped");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  const html = String.raw`<!doctype html><html><head><link rel="stylesheet" href="/_astro/style.abc123.css"></head><body><main class="bg-red"></main><script data-case="escaped">document.querySelector('[data-x="<\/script>"] .bg-red');</script></body></html>`;
  await writeFile(`${fixture.distPath}/index.html`, html);

  await hashCssClasses(fixture.distPath, "seed-inline-escaped", config);
  const scripts = scriptsIn(await readFile(`${fixture.distPath}/index.html`, "utf8"));
  expect(scripts).toHaveLength(1);
  expect(scripts[0].text).not.toContain("<");
  expect(scripts[0].text).toContain("\\u003c/script>");
  expect(() => babelParser.parse(scripts[0].text, { sourceType: "unambiguous" })).not.toThrow();
});

test("foreign-content inline scripts halt on non-text children", async () => {
  const fixture = await buildDistFixture("inline-script-foreign-content", "seed-inline-foreign");
  const config = defaultConfig(fixture.ledgerPath) as ReturnType<typeof defaultConfig> as never;
  await writeFile(`${fixture.distPath}/index.html`, "<!doctype html><html><head></head><body><svg><script><g></g></script></svg></body></html>");

  const error = await captureHalt(hashCssClasses(fixture.distPath, "seed-inline-foreign", config));
  expect(error.errorContext.path).toBe("index.html#inline-script-1");
  expect(error.errorContext.location).toBe("non-text-child");
});
