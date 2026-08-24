import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { AnonymizerHaltError } from "../libraries/halt";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildDistFixture, type FixturePaths } from "./_fixtures/build-dist-fixture";

const STYLE_ELEMENTS = /<style\b[^>]*>[\s\S]*?<\/style>/g;
const STYLESHEET_LINKS = /<link\b[^>]*rel="stylesheet"[^>]*>/g;
const FIRST_LINK_HREF = /(<link\b[^>]*rel="stylesheet"[^>]*href=")[^"]+/;
const DANGLING_LINK = "<link rel=\"stylesheet\" href=\"/missing.css\">";
const SECOND_DANGLING_LINK = "<link rel=\"stylesheet\" href=\"/missing-second.css\">";

const stripStyles = (html: string): string => html.replace(STYLE_ELEMENTS, "");
const stripLinks = (html: string): string => html.replace(STYLESHEET_LINKS, "");
const addDanglingLink = (html: string): string => html.replace("</head>", `${DANGLING_LINK}${SECOND_DANGLING_LINK}</head>`);
const danglingOnly = (html: string): string => stripStyles(stripLinks(html)).replace("</head>", `${DANGLING_LINK}</head>`);
const inlinePlusDangling = (html: string): string => stripLinks(html).replace("</head>", `${DANGLING_LINK}</head>`);
const whitespaceOnly = (html: string): string =>
  stripLinks(html).replace(STYLE_ELEMENTS, (style) => style.replace(/>[\s\S]*<\/style>$/, ">   </style>"));
const svgStyleOnly = (html: string): string =>
  stripLinks(html).replace(/(<head\b[^>]*>[\s\S]*?)<style\b[^>]*>[\s\S]*?<\/style>/, "$1");
const remoteOnly = (html: string): string =>
  stripLinks(html).replace("</head>", "<link rel=\"stylesheet\" href=\"https://cdn.example.com/site.css\"></head>");
const traversal = (html: string): string => html.replace(FIRST_LINK_HREF, "$1../../outside.css");

const prepare = async (name: string, mutate: (html: string) => string): Promise<FixturePaths> => {
  const fixture = await buildDistFixture(name, `seed-${name}`);
  await runPipeline(fixture.handoffPath);
  const indexPath = `${fixture.distPath}/index.html`;
  await writeFile(indexPath, mutate(await readFile(indexPath, "utf8")));
  return fixture;
};

const verify = (fixture: FixturePaths): Promise<unknown> =>
  verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath });

const haltOf = async (fixture: FixturePaths): Promise<AnonymizerHaltError> => {
  const outcome = await verify(fixture).then(() => null, (error: unknown) => error);
  if (outcome instanceof AnonymizerHaltError) return outcome;
  if (outcome === null) throw new Error("expected VERIFY_FAILED halt, verification passed");
  throw outcome;
};

test("inline-only page passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-inline-only", stripLinks);
  await verify(fixture);
});

test("sole resolvable local link passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-local-only", stripStyles);
  await verify(fixture);
});

test("remote-only page passes stylesheet verification", async () => {
  const fixture = await prepare("stylesheet-remote-only", (html) => remoteOnly(stripStyles(html)));
  await verify(fixture);
});

test("genuinely styleless page fails with the styleless detail", async () => {
  const fixture = await prepare("stylesheet-styleless", (html) => stripLinks(stripStyles(html)));
  const halt = await haltOf(fixture);
  expect(halt.errorCode).toBe("VERIFY_FAILED");
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.page).toBe("index.html");
  expect(halt.errorContext.detail).toBe("no applied inline style or stylesheet link");
});

test("whitespace-only style elements do not count as applied CSS", async () => {
  const fixture = await prepare("stylesheet-whitespace-only", whitespaceOnly);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("no applied inline style or stylesheet link");
});

test("SVG-nested style counts as applied CSS", async () => {
  const fixture = await prepare("stylesheet-svg-style-only", svgStyleOnly);
  await verify(fixture);
});

test("sole dangling local link fails and names the href", async () => {
  const fixture = await prepare("stylesheet-dangling-sole", danglingOnly);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css");
});

test("dangling link beside a resolving link still fails", async () => {
  const fixture = await prepare("stylesheet-mixed", addDanglingLink);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css, /missing-second.css");
});

test("inline style does not excuse a dangling link", async () => {
  const fixture = await prepare("stylesheet-inline-plus-dangling", inlinePlusDangling);
  const halt = await haltOf(fixture);
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: /missing.css");
});

test("local href escaping dist stays a failure naming the reference", async () => {
  const fixture = await prepare("stylesheet-traversal", traversal);
  await writeFile(`${fixture.root}/outside.css`, "body{display:block}");
  const halt = await haltOf(fixture);
  expect(halt.errorContext.reason).toBe("stylesheets_resolvable");
  expect(halt.errorContext.detail).toBe("unresolvable stylesheet hrefs: ../../outside.css");
});
