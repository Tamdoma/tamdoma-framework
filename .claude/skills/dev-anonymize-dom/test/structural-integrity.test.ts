import { expect, test } from "bun:test";
import { readFile, stat, writeFile } from "fs/promises";
import { collectStructuralSignature, parseHtml, parseHtmlFragment, serializeHtmlChecked, walkHtml } from "../libraries/dom-utils";
import { AnonymizerHaltError } from "../libraries/halt";
import { runPipeline, stylesheetCounts, verifyStylesheetCounts } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildDistFixture, structuralFixtureHtml } from "./_fixtures/build-dist-fixture";

const exists = async (filePath: string): Promise<boolean> => stat(filePath).then(() => true).catch(() => false);

const captureStylesheetCountError = (expected: Map<string, number>, actual: Map<string, number>): AnonymizerHaltError => {
  try {
    verifyStylesheetCounts(expected, actual);
  } catch (error) {
    if (error instanceof AnonymizerHaltError) return error;
    throw error;
  }
  throw new Error("Expected stylesheet count verification to halt");
};

test("structural scanner ignores tag-like text in comments and raw-text elements", () => {
  const source = "<!doctype html><html><head><script>const value = '</head><body>';</script><!-- </head><body> --></head><body><main>Content</main></body></html>";
  const signature = collectStructuralSignature(source);
  expect(signature.valid).toBe(true);
  expect(signature.close.head).toBe(1);
  expect(signature.open.body).toBe(1);
  expect(signature.open.main).toBe(1);
  expect(signature.close.main).toBe(1);
});

test("malformed-comment hypothesis is scanner-invalid without counting embedded fake tags", () => {
  const signature = collectStructuralSignature(structuralFixtureHtml.malformedCommentHypothesis);
  expect(signature.valid).toBe(false);
  expect(signature.errors).toContain("unterminated_comment");
  expect(signature.close.head).toBe(0);
  expect(signature.open.body).toBe(0);
  expect(signature.open.header).toBe(0);
});

test("checked serializer rejects element deletion and reparenting with pass attribution", () => {
  const deletionDocument = parseHtml(structuralFixtureHtml.deletionReparenting);
  walkHtml(deletionDocument, (node) => {
    node.childNodes = node.childNodes?.filter((child) => child.tagName !== "header");
  });
  let deletionError: AnonymizerHaltError | undefined;
  try {
    serializeHtmlChecked(structuralFixtureHtml.deletionReparenting, deletionDocument, {
      passName: "test-pass",
      pagePath: "index.html",
      policy: { kind: "tree-identical" },
      parseSource: parseHtml,
    });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) deletionError = error;
  }
  expect(deletionError?.errorCode).toBe("STRUCTURAL_INTEGRITY_VIOLATION");
  expect(deletionError?.failedPass).toBe("test-pass");
  expect(deletionError?.errorContext.page).toBe("index.html");

  const reparentDocument = parseHtml(structuralFixtureHtml.deletionReparenting);
  let mainNode: ReturnType<typeof parseHtml> | undefined;
  let headerNode: ReturnType<typeof parseHtml> | undefined;
  walkHtml(reparentDocument, (node) => {
    if (node.tagName === "main") mainNode = node;
    if (node.tagName === "header") headerNode = node;
  });
  walkHtml(reparentDocument, (node) => {
    node.childNodes = node.childNodes?.filter((child) => child.tagName !== "main");
  });
  headerNode!.childNodes = [...(headerNode!.childNodes ?? []), mainNode!];
  expect(() => serializeHtmlChecked(structuralFixtureHtml.deletionReparenting, reparentDocument, {
    passName: "test-pass",
    pagePath: "index.html",
    policy: { kind: "tree-identical" },
    parseSource: parseHtml,
  })).toThrow("STRUCTURAL_INTEGRITY_VIOLATION");
});

test("checked fragment serializer rejects element deletion with pass attribution", () => {
  const source = "<svg><g></g></svg>";
  const document = parseHtmlFragment(source);
  walkHtml(document, (node) => {
    node.childNodes = node.childNodes?.filter((child) => child.tagName !== "g");
  });
  let error: AnonymizerHaltError | undefined;
  try {
    serializeHtmlChecked(source, document, {
      passName: "hash-css-classes",
      pagePath: "icon.svg",
      policy: { kind: "tree-identical" },
      parseSource: parseHtmlFragment,
    });
  } catch (caught) {
    if (caught instanceof AnonymizerHaltError) error = caught;
    else throw caught;
  }
  expect(error?.errorCode).toBe("STRUCTURAL_INTEGRITY_VIOLATION");
  expect(error?.failedPass).toBe("hash-css-classes");
  expect(error?.errorContext.page).toBe("icon.svg");
});

test("observed structural corruption quarantines the dist with producing-pass context", async () => {
  const fixture = await buildDistFixture("observed-structural-corruption", "seed-corrupt");
  await writeFile(`${fixture.distPath}/index.html`, structuralFixtureHtml.observedCorrupt);
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow("STRUCTURAL_INTEGRITY_VIOLATION");
  const failure = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-failure.json`, "utf8")) as {
    failed_pass: string;
    error_code: string;
    error_context: { page: string };
  };
  expect(failure.failed_pass).toBe("strip-generator-fingerprints");
  expect(failure.error_code).toBe("STRUCTURAL_INTEGRITY_VIOLATION");
  expect(failure.error_context.page).toBe("index.html");
  expect(await exists(fixture.distPath)).toBe(false);
  expect(await exists(`${fixture.root}/07-build/anonymizer-summary.json`)).toBe(false);
  expect(await exists(`${fixture.root}/07-build/anonymizer-report.json`)).toBe(false);
});

test("intact multi-stylesheet fixture completes the full pipeline", async () => {
  const fixture = await buildDistFixture("intact-multi-stylesheet", "seed-intact");
  await writeFile(`${fixture.distPath}/index.html`, structuralFixtureHtml.intactMultiStylesheet);
  await writeFile(`${fixture.distPath}/extra.css`, "header{display:block}");
  expect((await runPipeline(fixture.handoffPath)).status).toBe("ok");
  const verification = JSON.parse(await readFile(`${fixture.root}/07-build/verification-report.json`, "utf8")) as {
    checks: Record<string, boolean>;
  };
  expect(verification.checks.html_structure_intact).toBe(true);
  expect(verification.checks.stylesheets_resolvable).toBe(true);
});

test("stylesheet count baseline rejects partial loss and page-key drift in both directions", async () => {
  const fixture = await buildDistFixture("stylesheet-count-baseline", "seed-stylesheet-baseline");
  await writeFile(`${fixture.distPath}/index.html`, structuralFixtureHtml.intactMultiStylesheet);
  await writeFile(`${fixture.distPath}/extra.css`, "header{display:block}");
  const twoStylesheets = await stylesheetCounts(fixture.distPath);
  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  await writeFile(`${fixture.distPath}/index.html`, html.replace('<link rel="stylesheet" href="/extra.css">', ""));
  const oneStylesheet = await stylesheetCounts(fixture.distPath);

  const partialLoss = captureStylesheetCountError(twoStylesheets, oneStylesheet);
  expect(partialLoss.errorCode).toBe("STRUCTURAL_INTEGRITY_VIOLATION");
  expect(partialLoss.failedPass).toBe("stylesheet-count-baseline");
  expect(partialLoss.errorContext).toEqual({
    page: "index.html",
    expected_stylesheet_count: "2",
    actual_stylesheet_count: "1",
  });

  const partialAddition = captureStylesheetCountError(oneStylesheet, twoStylesheets);
  expect(partialAddition.errorContext.expected_stylesheet_count).toBe("1");
  expect(partialAddition.errorContext.actual_stylesheet_count).toBe("2");

  const missingActualPage = captureStylesheetCountError(twoStylesheets, new Map<string, number>());
  expect(missingActualPage.errorContext.expected_stylesheet_count).toBe("2");
  expect(missingActualPage.errorContext.actual_stylesheet_count).toBe("missing");

  const missingExpectedPage = captureStylesheetCountError(new Map<string, number>(), twoStylesheets);
  expect(missingExpectedPage.errorContext.expected_stylesheet_count).toBe("missing");
  expect(missingExpectedPage.errorContext.actual_stylesheet_count).toBe("2");
});

test("standalone svg keeps its authored svg root through the full pipeline", async () => {
  const fixture = await buildDistFixture("standalone-svg-root-preserved", "seed-svg");
  const svgPath = `${fixture.distPath}/icon.svg`;
  await writeFile(svgPath, "<svg class=\"icon\"><style>.icon{display:block}</style></svg>");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8")) as {
    class_hash_prefix: string;
    class_token_snapshot: string[];
  };
  const mappedClass = `_${report.class_hash_prefix}_${report.class_token_snapshot.indexOf("icon").toString(36)}`;
  expect(await readFile(svgPath, "utf8")).toBe(`<svg class="${mappedClass}"><style>.${mappedClass}{display:block}</style></svg>`);
});

test("standalone svg executable inline scripts halt with path attribution", async () => {
  const fixture = await buildDistFixture("standalone-svg-inline-script", "seed-svg-script");
  await writeFile(`${fixture.distPath}/icon.svg`, "<svg><script>document.querySelector('.bg-red')</script></svg>");

  let halt: AnonymizerHaltError | undefined;
  try {
    await runPipeline(fixture.handoffPath);
  } catch (error) {
    if (error instanceof AnonymizerHaltError) halt = error;
    else throw error;
  }
  expect(halt?.errorCode).toBe("JS_AMBIGUOUS_CLASS_CONSTRUCTION");
  expect(halt?.errorContext.path).toBe("icon.svg#inline-script-1");
});

test("post-anonymization verification rejects a promoted svg root", async () => {
  const fixture = await buildDistFixture("promoted-svg-root", "seed-svg-promoted");
  await writeFile(`${fixture.distPath}/icon.svg`, "<svg class=\"icon\"></svg>");
  await runPipeline(fixture.handoffPath);
  await writeFile(`${fixture.distPath}/icon.svg`, "<html><head></head><body><svg></svg></body></html>");
  let halt: AnonymizerHaltError | undefined;
  try {
    await verifyPostAnonymization(fixture.distPath, {
      artifactRoot: `${fixture.root}/07-build`,
      ledgerPath: fixture.ledgerPath,
    });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) halt = error;
    else throw error;
  }
  expect(halt?.errorCode).toBe("VERIFY_FAILED");
  expect(halt?.errorContext.reason).toBe("svg_root_preserved");
  expect(halt?.errorContext.path).toBe("icon.svg");
  expect(halt?.errorContext.actual_root).toBe("html");
});
