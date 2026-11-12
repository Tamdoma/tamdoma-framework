import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { runPerSiteDeploy } from "../scripts/deploy-core";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { buildRecordPath, currentBuildInputHashes, writeBuildRecord } from "../../_shared/libraries/build-record";
import { BUILD_SUMMARY_PATH } from "../scripts/libraries/paths";
import { createFixture, createRendererFixture, withFixtureWranglerRoot, type Fixture } from "./_helpers/site-fixture";

const originalEnv = { ...process.env };

beforeEach(() => {
  process.env.CF_TEST_ACCOUNT_ID = "acc-1";
  process.env.CF_TEST_API_TOKEN = "super-secret-token";
});

afterEach(() => {
  process.env = { ...originalEnv };
});

const appendBytes = async (filePath: string): Promise<void> => {
  const prior = await readFile(filePath, "utf8").catch(() => "");
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, prior + "\n");
};

const expectDeployHalt = async (fixture: Fixture, code: string, named?: string): Promise<void> => {
  try {
    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  } catch (error) {
    const message = (error as Error).message;
    expect(message).toContain(code);
    if (named !== undefined) expect(message).toContain(named);
    return;
  }
  throw new Error("deploy accepted a site it should have refused");
};

test("renderer build record accepted by deploy preflight", async () => {
  const fixture = await createRendererFixture("renderer-accept", { dryRun: true });
  const log = await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  const record = JSON.parse(await readFile(buildRecordPath(fixture.siteRoot), "utf8")) as { dist_tree_hash: string };
  expect(log.dry_run).toBe(true);
  expect(log._deployed_dist_tree_hash).toBe(record.dist_tree_hash);
});

test("renderer site with already_anonymized summary and no record is refused", async () => {
  const fixture = await createRendererFixture("renderer-summary-no-record", { dryRun: true });
  await writeFile(
    path.join(fixture.siteRoot, BUILD_SUMMARY_PATH),
    JSON.stringify({ status: "already_anonymized", generator_metadata_found: false }) + "\n",
  );
  await rm(buildRecordPath(fixture.siteRoot));
  await expectDeployHalt(fixture, "BUILD_RECORD_INVALID");
});

test("legacy site with a build record and no summary is refused", async () => {
  const fixture = await createFixture("legacy-record-no-summary", { dryRun: true });
  await writeBuildRecord(fixture.siteRoot, {
    _schema_version: "1.0.0",
    site_id: "site-1",
    renderer_version: "1.0.0",
    site_url: "https://site-1.example.test",
    dist_tree_hash: "0".repeat(64),
    input_hashes: await currentBuildInputHashes(fixture.siteRoot),
    built_at: "2026-05-09T00:00:00.000Z",
  });
  await rm(path.join(fixture.siteRoot, BUILD_SUMMARY_PATH));
  try {
    await withFixtureWranglerRoot(fixture, () => runPerSiteDeploy(fixture.handoffPath));
  } catch {
    return;
  }
  throw new Error("deploy accepted a legacy site with no anonymizer summary");
});

test("dist byte changed after build is refused STALE_BUILD_DETECTED", async () => {
  const fixture = await createRendererFixture("renderer-dist-byte", { dryRun: true });
  await appendBytes(path.join(fixture.siteRoot, "07-build", "dist", "index.html"));
  await expectDeployHalt(fixture, "STALE_BUILD_DETECTED");
});

test("tampered build-record dist hash is refused STALE_BUILD_DETECTED", async () => {
  const fixture = await createRendererFixture("renderer-record-hash", { dryRun: true });
  const record = JSON.parse(await readFile(buildRecordPath(fixture.siteRoot), "utf8")) as Record<string, unknown>;
  record.dist_tree_hash = "0".repeat(64);
  await writeFile(buildRecordPath(fixture.siteRoot), JSON.stringify(record, null, 2) + "\n");
  await expectDeployHalt(fixture, "STALE_BUILD_DETECTED");
});

test("ledger without a completed site-render entry halts MISSING_RECORDED_HASH", async () => {
  const fixture = await createRendererFixture("renderer-missing-hash", { dryRun: true });
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: ledger.phase_log.filter((entry) => entry.phase !== "site-render"),
  }));
  await expectDeployHalt(fixture, "MISSING_RECORDED_HASH");
});

// C22 deploy half: each recorded input mutation is refused naming the input.
const staleInputCase = async (
  name: string,
  mutate: (siteRoot: string) => Promise<void>,
  named: string,
): Promise<void> => {
  const fixture = await createRendererFixture(name, { dryRun: true });
  await mutate(fixture.siteRoot);
  await expectDeployHalt(fixture, "STALE_BUILD_DETECTED", named);
};

test("tokens changed after build is refused naming tokens", async () => {
  await staleInputCase("renderer-stale-tokens", (siteRoot) =>
    appendBytes(path.join(siteRoot, "05-design-system", "tokens.yaml")), "tokens");
});

test("variant assignment changed after build is refused naming variant_assignment", async () => {
  await staleInputCase("renderer-stale-variant", (siteRoot) =>
    appendBytes(path.join(siteRoot, "07-build", "variant-assignment.json")), "variant_assignment");
});

test("page schema changed after build is refused naming page_schema", async () => {
  await staleInputCase("renderer-stale-schema", (siteRoot) =>
    appendBytes(path.join(siteRoot, "02-schema", "schema.json")), "page_schema");
});

test("content page changed after build is refused naming content", async () => {
  await staleInputCase("renderer-stale-content", (siteRoot) =>
    appendBytes(path.join(siteRoot, "04-content", "pages", "index.md")), "content");
});

test("one image byte changed after build is refused naming images", async () => {
  await staleInputCase("renderer-stale-image", (siteRoot) =>
    appendBytes(path.join(siteRoot, "06-images", "image-manifest.json")), "images");
});

test("ledger domain changed after build is refused naming site_url", async () => {
  const fixture = await createRendererFixture("renderer-stale-domain", { dryRun: true });
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    sites: ledger.sites.map((site) =>
      site.site_id === "site-1" && site.domain !== null
        ? { ...site, domain: { ...site.domain, name: "renamed-domain.example" } }
        : site),
  }));
  await expectDeployHalt(fixture, "STALE_BUILD_DETECTED", "site_url");
});
