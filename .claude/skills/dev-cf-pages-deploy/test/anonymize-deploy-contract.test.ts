import { afterEach, beforeEach, expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { runPerSiteDeploy } from "../scripts/deploy-core";
import { createFixture } from "./_helpers/site-fixture";

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.CF_TEST_ACCOUNT_ID = "acc-1";
  process.env.CF_TEST_API_TOKEN = "super-secret-token";
  process.env.CF_TEST_ACCOUNT_ID_B = "acc-2";
  process.env.CF_TEST_API_TOKEN_B = "other-secret-token";
});

afterEach(() => {
  process.env = { ...originalEnv };
});

test("real anonymizer run's recorded hash is accepted by deploy preflight", async () => {
  const fixture = await createFixture("anonymize-contract-accept", { dryRun: true });
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: Array<{ output_hash: string }> };
  const report = JSON.parse(await readFile(`${fixture.siteRoot}/07-build/anonymizer-report.json`, "utf8")) as { output_dist_hash: string };
  expect(ledger.phase_log[0].output_hash).toBe(report.output_dist_hash);
  const log = await runPerSiteDeploy(fixture.handoffPath);
  expect(log.dry_run).toBe(true);
  expect(log._deployed_dist_tree_hash).toBe(report.output_dist_hash);
});

test("deleted anonymize ledger entry halts MISSING_RECORDED_HASH", async () => {
  const fixture = await createFixture("anonymize-contract-missing", { dryRun: true });
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: Array<Record<string, unknown>> };
  ledger.phase_log = [];
  await writeFile(fixture.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
  await expect(runPerSiteDeploy(fixture.handoffPath)).rejects.toThrow("MISSING_RECORDED_HASH");
});

test("tampered anonymize output_hash halts STALE_BUILD_DETECTED", async () => {
  const fixture = await createFixture("anonymize-contract-tampered", { dryRun: true });
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: Array<{ output_hash: string }> };
  ledger.phase_log[0].output_hash = "0".repeat(64);
  await writeFile(fixture.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
  await expect(runPerSiteDeploy(fixture.handoffPath)).rejects.toThrow("STALE_BUILD_DETECTED");
});
