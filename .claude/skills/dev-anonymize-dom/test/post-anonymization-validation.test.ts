import { expect, test } from "bun:test";
import { appendFile, readFile } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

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
  expect(await readFile(reportPath, "utf8")).toContain("generator_fingerprints_absent");
  await appendFile(`${fixture.distPath}/index.html`, "<script src=\"/_astro/residual.js\"></script>");
  await expect(verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })).rejects.toThrow("VERIFY_FAILED");
});

test("standalone post-anonymization validation rejects malformed failure artifact when present", async () => {
  const fixture = await buildDistFixture("post-validation-failure-schema", "seed-post-validation-failure");
  await runPipeline(fixture.handoffPath);
  await Bun.write(`${fixture.root}/07-build/anonymizer-failure.json`, "{}\n");
  await expect(verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })).rejects.toThrow("VERIFY_FAILED");
});
