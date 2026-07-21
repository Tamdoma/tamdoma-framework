import { expect, test } from "bun:test";
import { readFile, stat, writeFile } from "fs/promises";
import { collectStructuralSignature, parseHtml, serializeHtmlChecked, walkHtml } from "../libraries/dom-utils";
import { AnonymizerHaltError } from "../libraries/halt";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture, structuralFixtureHtml } from "./_fixtures/build-dist-fixture";

const exists = async (filePath: string): Promise<boolean> => stat(filePath).then(() => true).catch(() => false);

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
  })).toThrow("STRUCTURAL_INTEGRITY_VIOLATION");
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

test("standalone svg keeps the existing unchecked serialization behavior", async () => {
  const fixture = await buildDistFixture("standalone-svg-behavior", "seed-svg");
  const svgPath = `${fixture.distPath}/icon.svg`;
  await writeFile(svgPath, "<svg class=\"icon\"><style>.icon{display:block}</style></svg>");
  await runPipeline(fixture.handoffPath);
  const report = JSON.parse(await readFile(`${fixture.root}/07-build/anonymizer-report.json`, "utf8")) as {
    class_hash_prefix: string;
    class_token_snapshot: string[];
  };
  const mappedClass = `_${report.class_hash_prefix}_${report.class_token_snapshot.indexOf("icon").toString(36)}`;
  expect(await readFile(svgPath, "utf8")).toBe(`<html><head></head><body><svg class="${mappedClass}"><style>.${mappedClass}{display:block}</style></svg></body></html>`);
});
