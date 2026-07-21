import { expect, test } from "bun:test";
import { appendFile, readFile, writeFile } from "fs/promises";
import { AnonymizerHaltError } from "../libraries/halt";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildDistFixture, structuralFixtureHtml } from "./_fixtures/build-dist-fixture";

test("standalone post-anonymization validation emits report and fails residual references", async () => {
  const fixture = await buildDistFixture("post-validation", "seed-post-validation");
  await runPipeline(fixture.handoffPath);
  const reportPath = `${fixture.root}/verification-report.json`;
  expect(await readFile(`${fixture.root}/07-build/verification-report.json`, "utf8")).toContain("generator_fingerprints_absent");
  await verifyPostAnonymization(fixture.distPath, {
    artifactRoot: `${fixture.root}/07-build`,
    ledgerPath: fixture.ledgerPath,
    emitReportPath: reportPath,
  });
  const report = await readFile(reportPath, "utf8");
  expect(report).toContain("generator_fingerprints_absent");
  expect(report).toContain("html_structure_intact");
  expect(report).toContain("stylesheets_resolvable");
  await appendFile(`${fixture.distPath}/index.html`, "<script src=\"/_astro/residual.js\"></script>");
  await expect(verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })).rejects.toThrow("VERIFY_FAILED");
});

test("standalone post-anonymization validation rejects malformed failure artifact when present", async () => {
  const fixture = await buildDistFixture("post-validation-failure-schema", "seed-post-validation-failure");
  await runPipeline(fixture.handoffPath);
  await Bun.write(`${fixture.root}/07-build/anonymizer-failure.json`, "{}\n");
  await expect(verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })).rejects.toThrow("VERIFY_FAILED");
});

test("standalone validation rejects missing and unresolvable active stylesheets with page context", async () => {
  const missing = await buildDistFixture("post-validation-missing-stylesheet", "seed-missing-stylesheet");
  await runPipeline(missing.handoffPath);
  const missingHtml = await readFile(`${missing.distPath}/index.html`, "utf8");
  await writeFile(`${missing.distPath}/index.html`, missingHtml.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g, ""));
  let missingError: AnonymizerHaltError | undefined;
  try {
    await verifyPostAnonymization(missing.distPath, { artifactRoot: `${missing.root}/07-build`, ledgerPath: missing.ledgerPath });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) missingError = error;
  }
  expect(missingError?.errorCode).toBe("VERIFY_FAILED");
  expect(missingError?.errorContext.reason).toBe("stylesheets_resolvable");
  expect(missingError?.errorContext.page).toBe("index.html");

  const unresolved = await buildDistFixture("post-validation-unresolved-stylesheet", "seed-unresolved-stylesheet");
  await runPipeline(unresolved.handoffPath);
  const unresolvedHtml = await readFile(`${unresolved.distPath}/index.html`, "utf8");
  await writeFile(`${unresolved.distPath}/index.html`, unresolvedHtml.replace(/(<link\b[^>]*rel="stylesheet"[^>]*href=")[^"]+/, "$1/missing.css"));
  await expect(verifyPostAnonymization(unresolved.distPath, {
    artifactRoot: `${unresolved.root}/07-build`,
    ledgerPath: unresolved.ledgerPath,
  })).rejects.toThrow("VERIFY_FAILED");

  const traversal = await buildDistFixture("post-validation-stylesheet-traversal", "seed-stylesheet-traversal");
  await runPipeline(traversal.handoffPath);
  await writeFile(`${traversal.root}/outside.css`, "body{display:block}");
  const traversalHtml = await readFile(`${traversal.distPath}/index.html`, "utf8");
  await writeFile(`${traversal.distPath}/index.html`, traversalHtml.replace(/(<link\b[^>]*rel="stylesheet"[^>]*href=")[^"]+/, "$1../../outside.css"));
  await expect(verifyPostAnonymization(traversal.distPath, {
    artifactRoot: `${traversal.root}/07-build`,
    ledgerPath: traversal.ledgerPath,
  })).rejects.toThrow("VERIFY_FAILED");
});

test("standalone validation rejects raw structural corruption repaired by the parser", async () => {
  const fixture = await buildDistFixture("post-validation-structural-corruption", "seed-structural-validation");
  await runPipeline(fixture.handoffPath);
  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  await writeFile(`${fixture.distPath}/index.html`, html.replace(/<body[^>]*>/, ""));
  let structuralError: AnonymizerHaltError | undefined;
  try {
    await verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) structuralError = error;
  }
  expect(structuralError?.errorContext.reason).toBe("html_structure_intact");
  expect(structuralError?.errorContext.page).toBe("index.html");
});

test("standalone validation rejects the observed corruption fixture", async () => {
  const fixture = await buildDistFixture("post-validation-observed-corruption", "seed-observed-validation");
  await writeFile(`${fixture.distPath}/index.html`, structuralFixtureHtml.observedCorrupt);
  let structuralError: AnonymizerHaltError | undefined;
  try {
    await verifyPostAnonymization(fixture.distPath, {
      artifactRoot: `${fixture.root}/07-build`,
      ledgerPath: fixture.ledgerPath,
      requireSuccessArtifacts: false,
    });
  } catch (error) {
    if (error instanceof AnonymizerHaltError) structuralError = error;
  }
  expect(structuralError?.errorCode).toBe("VERIFY_FAILED");
  expect(structuralError?.errorContext.reason).toBe("html_structure_intact");
  expect(structuralError?.errorContext.page).toBe("index.html");
});
