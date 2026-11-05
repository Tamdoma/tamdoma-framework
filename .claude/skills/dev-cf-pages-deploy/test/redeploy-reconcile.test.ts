import { expect, test } from "bun:test";
import { existsSync } from "fs";
import { mkdir, readFile, readdir, writeFile } from "fs/promises";
import path from "path";
import { closeCycleSite } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { publishSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { networkControlRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { republishSite } from "../../admin-satellite-republish/scripts/republish";
import { currentBuildInputHashes, writeBuildRecord } from "../../_shared/libraries/build-record";
import type { DeployPending } from "../scripts/libraries/contracts";
import {
  NETWORK_ID,
  setupNetwork,
  runNetworkDeploy,
  setHandoffInputs,
  readOfflineCalls,
  readOfflineWorkers,
  type NetFixture,
} from "./_helpers/network-fixture";
import { setOfflineControls, type OfflineControls } from "./offline-cloudflare";

const clearKill = (fixture: NetFixture) =>
  setOfflineControls(fixture.offline, { liveness: {}, kill_parent_after: null });

const OLD_VERSION = "11111111-1111-1111-1111-111111111111";
const NEW_VERSION = "22222222-2222-2222-2222-222222222222";
const ATTEMPT = "attempt-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

const wranglerCalls = async (fixture: NetFixture, pattern: RegExp, fromIndex = 0) =>
  (await readOfflineCalls(fixture.offline)).slice(fromIndex).filter(
    (call) => call.kind === "wrangler" && pattern.test(call.detail),
  );

const unmatchedCalls = async (fixture: NetFixture) =>
  (await readOfflineCalls(fixture.offline)).filter((call) => call.unmatched);

const snapshotRevisions = async (fixture: NetFixture, siteId: string): Promise<string[]> => {
  const dir = path.join(fixture.specRoot, "workspaces", "seo", "satellite-network", NETWORK_ID, "deployed", siteId, "revisions");
  return existsSync(dir) ? readdir(dir) : [];
};

const pendingPath = (fixture: NetFixture, siteId: string) =>
  path.join(fixture.siteRoot(siteId), "09-deploy", "deploy_pending.json");

const writePending = async (fixture: NetFixture, siteId: string, overrides: Partial<DeployPending> = {}) => {
  const pending: DeployPending = {
    attempt_id: ATTEMPT,
    prior_state: "live",
    previous_version_id: OLD_VERSION,
    attempted_dist_tree_hash: await fixture.distHash(siteId),
    attempted_build_record_hash: await fixture.buildRecordHash(siteId),
    worker_name: fixture.workerName(siteId),
    started_at: "2026-05-09T00:00:00.000Z",
    uploaded_version_id: NEW_VERSION,
    ...overrides,
  };
  await mkdir(path.dirname(pendingPath(fixture, siteId)), { recursive: true });
  await writeFile(pendingPath(fixture, siteId), JSON.stringify(pending, null, 2));
};

type OfflineWorkerState = {
  name: string;
  versions: { id: string; number: number; annotations: Record<string, string | null>; metadata: { created_on: string } }[];
  deployments: { id: string; number: number; versions: { version_id: string; percentage: number }[]; created_on: string; annotations: Record<string, string | null> }[];
};

const mutateWorkerState = async (fixture: NetFixture, mutate: (workers: OfflineWorkerState[]) => void): Promise<void> => {
  const state = JSON.parse(await readFile(fixture.offline.state_path, "utf8")) as { workers: OfflineWorkerState[] };
  mutate(state.workers);
  await writeFile(fixture.offline.state_path, JSON.stringify(state, null, 2));
};

const activateVersion = (workers: OfflineWorkerState[], workerName: string, versionId: string, tag: string | null, createdOn = "2026-05-09T01:00:00.000Z") => {
  let worker = workers.find((entry) => entry.name === workerName);
  if (worker === undefined) {
    worker = { name: workerName, versions: [], deployments: [] } as OfflineWorkerState;
    workers.push(worker);
  }
  worker.versions.push({ id: versionId, number: worker.versions.length + 1, annotations: { "workers/tag": tag, "workers/message": null }, metadata: { created_on: createdOn } });
  worker.deployments.push({ id: "deployment-" + versionId, number: worker.deployments.length + 1, versions: [{ version_id: versionId, percentage: 100 }], created_on: createdOn, annotations: { "workers/message": null } });
};

const writeDeployLog = async (fixture: NetFixture, siteId: string, versionId: string, recordHash: string | null) => {
  const siteRoot = fixture.siteRoot(siteId);
  const log = {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-pending-run",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: siteId,
    network_id: NETWORK_ID,
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: fixture.workerName(siteId),
    _deployment_id: versionId,
    cf_pages_preview_url: null,
    domain: siteId + ".net-deploy.test",
    live_url: "https://" + siteId + ".net-deploy.test/",
    _deployed_dist_tree_hash: await fixture.distHash(siteId),
    _deployed_build_record_hash: recordHash,
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:30:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://" + siteId + ".net-deploy.test/", title: siteId, duration_seconds: 0 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:30:00.000Z",
  };
  await writeFile(path.join(siteRoot, "09-deploy", "deploy_log.json"), JSON.stringify(log, null, 2));
};

const siteStateOf = async (fixture: NetFixture, siteId: string) =>
  (await fixture.readLedger()).sites.find((site) => site.site_id === siteId)?.current_state;

const deployEntriesFor = (ledger: Awaited<ReturnType<NetFixture["readLedger"]>>, siteId: string, status: string) =>
  ledger.phase_log.filter((entry) => entry.phase === "09-deploy" && entry.site_id === siteId && entry.status === status);

test("redeploy deploys only the open-cycle site via tagged versions; peers byte-unchanged", async () => {
  const fixture = await setupNetwork("redeploy-happy", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
    { siteId: "site-2", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", deployedDistHash: "current" },
    { siteId: "site-3", state: "handed_off", domainStatus: "configured", deployedVersionId: "44444444-4444-4444-4444-444444444444" },
  ]);
  const workersBefore = await readOfflineWorkers(fixture.offline);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await unmatchedCalls(fixture)).toHaveLength(0);

  const ledger = await fixture.readLedger();
  expect(ledger.sites.find((site) => site.site_id === "site-1")?.current_state).toBe("live");
  const completed = deployEntriesFor(ledger, "site-1", "completed");
  expect(completed.at(-1)?.output_hash).toBe(await fixture.distHash("site-1"));
  expect(ledger.update_cycles?.[0].sites.find((site) => site.site_id === "site-1")?.state).toBe("deployed");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([await fixture.buildRecordHash("site-1")]);

  const uploads = await wranglerCalls(fixture, /^versions upload /);
  const activates = await wranglerCalls(fixture, /^versions deploy /);
  expect(uploads).toHaveLength(1);
  expect(activates).toHaveLength(1);
  expect(uploads[0].detail).toContain("--tag");
  const workers = await readOfflineWorkers(fixture.offline);
  const site1 = workers.find((worker) => worker.name === fixture.workerName("site-1"));
  // The activated spec carries the version id the upload answer printed.
  expect(activates[0].detail).toContain((site1?.versions.at(-1)?.id ?? "missing") + "@100%");
  expect(site1?.versions.at(-1)?.tag).not.toBeNull();
  expect(site1?.deployments.at(-1)?.version_id).toBe(site1?.versions.at(-1)?.id);
  // Peers: no deploy touch, remote state identical.
  const peersAfter = workers.filter((worker) => worker.name !== fixture.workerName("site-1"));
  const peersBefore = workersBefore.filter((worker) => worker.name !== fixture.workerName("site-1"));
  expect(peersAfter).toEqual(peersBefore);
  expect(await wranglerCalls(fixture, /site-2|site-3/)).toHaveLength(0);
});

test("preflight failure on a live redeploy returns the site to live", async () => {
  const fixture = await setupNetwork("redeploy-stale", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ]);
  await writeFile(path.join(fixture.siteRoot("site-1"), "07-build", "dist", "index.html"), "<title>mutated</title>");
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("STALE_BUILD_DETECTED");
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  expect(await wranglerCalls(fixture, /^versions /)).toHaveLength(0);
});

test("hash-identical update publishes the snapshot and closes without any wrangler call", async () => {
  const fixture = await setupNetwork("hash-identical", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "same" },
  ]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await wranglerCalls(fixture, /.+/)).toHaveLength(0);
  const ledger = await fixture.readLedger();
  expect(ledger.update_cycles?.[0].sites[0].state).toBe("deployed");
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([await fixture.buildRecordHash("site-1")]);
});

test("kill after versions deploy reconciles the receipt with no second upload or deploy", async () => {
  const fixture = await setupNetwork("kill-post-deploy", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ], { liveness: {}, kill_parent_after: "versions deploy" });
  const killed = await runNetworkDeploy(fixture);
  expect(killed.exitCode).not.toBe(0);
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);

  const rerun = await runNetworkDeploy(fixture);
  expect(rerun.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  expect(await wranglerCalls(fixture, /^versions upload /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);
  // Reconcile reads the active deployment and the attempt tag back.
  expect(await wranglerCalls(fixture, /^deployments status /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions view /)).toHaveLength(1);
  const ledger = await fixture.readLedger();
  expect(deployEntriesFor(ledger, "site-1", "completed")).toHaveLength(2);
  expect(ledger.update_cycles?.[0].sites[0].state).toBe("deployed");
});

test("kill between upload and deploy returns to prior state and deploys once", async () => {
  const fixture = await setupNetwork("kill-mid-upload", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ], { liveness: {}, kill_parent_after: "versions upload" });
  const killed = await runNetworkDeploy(fixture);
  expect(killed.exitCode).not.toBe(0);
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);

  await clearKill(fixture);
  const rerun = await runNetworkDeploy(fixture);
  expect(rerun.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  const workers = await readOfflineWorkers(fixture.offline);
  const worker = workers.find((entry) => entry.name === fixture.workerName("site-1"));
  // The orphaned upload persists but only one activation ever happened.
  expect(worker?.deployments).toHaveLength(2);
  expect(worker?.deployments.at(-1)?.version_id).toBe(worker?.versions.at(-1)?.id);
});

test("unrelated active version halts DEPLOY_RECONCILE_UNRELATED_VERSION naming both ids", async () => {
  const fixture = await setupNetwork("unrelated-version", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ]);
  await writePending(fixture, "site-1");
  const foreign = "55555555-5555-5555-5555-555555555555";
  await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), foreign, null));

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const output = run.stderr + run.stdout;
  expect(output).toContain("NETWORK_INCOMPLETE");
  expect(output).toContain("DEPLOY_RECONCILE_UNRELATED_VERSION");
  expect(output).toContain(foreign);
  expect(output).toContain(OLD_VERSION);
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
});

test("liveness 503 leaves pending; a 200 rerun finishes without redeploy", async () => {
  const fixture = await setupNetwork("liveness-503", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ], { liveness: { "site-1.net-deploy.test": { status: 503, html: "down" } }, kill_parent_after: null });
  const failed = await runNetworkDeploy(fixture);
  expect(failed.exitCode).toBe(1);
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  const ledgerAfter = await fixture.readLedger();
  expect(deployEntriesFor(ledgerAfter, "site-1", "failed").at(-1)?.error).toBe("DEPLOY_PENDING_RECONCILIATION");

  await setOfflineControls(fixture.offline, { liveness: { "site-1.net-deploy.test": { status: 200, html: "<title>up</title><link rel=\"canonical\" href=\"https://site-1.net-deploy.test/\">" } }, kill_parent_after: null });
  const rerun = await runNetworkDeploy(fixture);
  expect(rerun.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);
});

test("dist change while pending halts DEPLOY_RECONCILE_DIST_CHANGED", async () => {
  const fixture = await setupNetwork("dist-drift-pending", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ]);
  await writePending(fixture, "site-1");
  await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), NEW_VERSION, ATTEMPT));
  await writeFile(path.join(fixture.siteRoot("site-1"), "07-build", "dist", "index.html"), "<title>post-attempt drift</title>");

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  expect(run.stderr + run.stdout).toContain("DEPLOY_RECONCILE_DIST_CHANGED");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
});

test("recorded-id first publication reconciles; unrecorded resets and redeploys; foreign recorded id halts UNRESOLVED", async () => {
  const recorded = await setupNetwork("reconcile-recorded", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(recorded, "site-1", { prior_state: "domain_ready", previous_version_id: null, uploaded_version_id: NEW_VERSION });
  await mutateWorkerState(recorded, (workers) => activateVersion(workers, fixtureWorker(recorded), NEW_VERSION, null));
  const ok = await runNetworkDeploy(recorded);
  expect(ok.exitCode).toBe(0);
  expect(await siteStateOf(recorded, "site-1")).toBe("live");
  expect(await wranglerCalls(recorded, /^deploy /)).toHaveLength(0);

  // Unrecorded first publication (#562): the pending record carries no version
  // id while an active version was created after the attempt started. The
  // reconcile resets and the same run deploys again; the unproven active
  // version is never adopted.
  const unrecorded = await setupNetwork("reconcile-unrecorded", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(unrecorded, "site-1", { prior_state: "domain_ready", previous_version_id: null, uploaded_version_id: null });
  await mutateWorkerState(unrecorded, (workers) => activateVersion(workers, fixtureWorker(unrecorded), NEW_VERSION, null, "2999-01-01T00:00:00.000Z"));
  // The pending record is the unchanged pre-change shape (legacy recovery,
  // no migration): exactly the eight DeployPending fields.
  const pendingRecord = JSON.parse(await readFile(pendingPath(unrecorded, "site-1"), "utf8")) as Record<string, unknown>;
  expect(Object.keys(pendingRecord).sort()).toEqual([
    "attempt_id", "attempted_build_record_hash", "attempted_dist_tree_hash",
    "prior_state", "previous_version_id", "started_at", "uploaded_version_id", "worker_name",
  ].sort());

  const rerun = await runNetworkDeploy(unrecorded);
  expect(rerun.exitCode).toBe(0);
  expect(await siteStateOf(unrecorded, "site-1")).toBe("live");
  expect(existsSync(pendingPath(unrecorded, "site-1"))).toBe(false);
  // Reset, then exactly one fresh flat deploy over the existing Worker.
  expect(await wranglerCalls(unrecorded, /^deploy /)).toHaveLength(1);
  expect(await wranglerCalls(unrecorded, /^versions /)).toHaveLength(0);
  const workersAfter = await readOfflineWorkers(unrecorded.offline);
  const workerAfter = workersAfter.find((worker) => worker.name === fixtureWorker(unrecorded));
  expect(workerAfter?.deployments).toHaveLength(2);
  expect(workerAfter?.deployments.at(-1)?.version_id).toBe("ver-2");
  const log = JSON.parse(await readFile(path.join(unrecorded.siteRoot("site-1"), "09-deploy", "deploy_log.json"), "utf8")) as { _deployment_id: string | null };
  expect(log._deployment_id).toBe("ver-2");
  expect(log._deployment_id).not.toBe(NEW_VERSION);
  const ledger = await unrecorded.readLedger();
  expect(deployEntriesFor(ledger, "site-1", "failed").at(-1)?.error).toBe("DEPLOY_PENDING_RECONCILIATION");
  expect(deployEntriesFor(ledger, "site-1", "completed")).toHaveLength(1);
  const logText = await readFile(path.join(unrecorded.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: deployed");

  // Same reset when the fresh deploy prints no version id: the log records
  // null, still never the unproven active version.
  const unrecordedNoid = await setupNetwork("reconcile-unrecorded-noid", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(unrecordedNoid, "site-1", { prior_state: "domain_ready", previous_version_id: null, uploaded_version_id: null });
  await mutateWorkerState(unrecordedNoid, (workers) => activateVersion(workers, fixtureWorker(unrecordedNoid), NEW_VERSION, null, "2999-01-01T00:00:00.000Z"));
  await setOfflineControls(unrecordedNoid.offline, {
    liveness: {},
    kill_parent_after: null,
    wrangler_answers: [{ argv: ["deploy"], replace: { "Current Version ID: ver-2\n": "" } }],
  } as OfflineControls);
  const rerunNoid = await runNetworkDeploy(unrecordedNoid);
  expect(rerunNoid.exitCode).toBe(0);
  expect(await siteStateOf(unrecordedNoid, "site-1")).toBe("live");
  expect(await wranglerCalls(unrecordedNoid, /^deploy /)).toHaveLength(1);
  const noidLog = JSON.parse(await readFile(path.join(unrecordedNoid.siteRoot("site-1"), "09-deploy", "deploy_log.json"), "utf8")) as { _deployment_id: string | null };
  expect(noidLog._deployment_id).toBeNull();

  const foreign = await setupNetwork("reconcile-foreign", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(foreign, "site-1", { prior_state: "domain_ready", previous_version_id: null, uploaded_version_id: "99999999-9999-9999-9999-999999999999" });
  await mutateWorkerState(foreign, (workers) => activateVersion(workers, fixtureWorker(foreign), NEW_VERSION, null, "2999-01-01T00:00:00.000Z"));
  const unresolvedForeign = await runNetworkDeploy(foreign);
  expect(unresolvedForeign.exitCode).toBe(1);
  expect(unresolvedForeign.stderr + unresolvedForeign.stdout).toContain("DEPLOY_RECONCILE_UNRESOLVED");
  expect(unresolvedForeign.stderr + unresolvedForeign.stdout).toContain("NETWORK_INCOMPLETE");
});

test("pending with no deployment resets and publishes normally", async () => {
  const fixture = await setupNetwork("pending-no-deploy", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: "77777777-7777-7777-7777-777777777777" },
  ]);
  // A pre-existing deployment older than the attempt is not ours.
  await writePending(fixture, "site-1", { prior_state: "domain_ready", previous_version_id: null, uploaded_version_id: null, started_at: "2999-01-01T00:00:00.000Z" });
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(1);
});

const fixtureWorker = (fixture: NetFixture): string => fixture.workerName("site-1");

test("post-step crashes rerun the remaining finishing steps with no second deploy", async () => {
  for (const stage of ["activation", "live-transition", "snapshot", "cycle-close"] as const) {
    const fixture = await setupNetwork("post-step-" + stage, [
      { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
    ]);
    await writePending(fixture, "site-1");
    await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), NEW_VERSION, ATTEMPT));
    const recordHash = await fixture.buildRecordHash("site-1");
    if (stage === "live-transition" || stage === "snapshot" || stage === "cycle-close") {
      process.env.TAMDOMA_TEST_SPEC_ROOT = fixture.specRoot;
      await writeDeployLog(fixture, "site-1", NEW_VERSION, recordHash);
      await updateNetworkLedger(fixture.ledgerPath, (ledger) => {
        const sites = ledger.sites.map((site) => site.site_id === "site-1" ? { ...site, current_state: "live" } : site);
        return {
          ...ledger,
          sites,
          phase_log: [...ledger.phase_log, {
            phase: "09-deploy", site_id: "site-1", started_at: "2026-05-09T00:30:00.000Z", completed_at: "2026-05-09T00:31:00.000Z",
            status: "completed" as const, input_hash: "", output_hash: recordHash === null ? "" : recordHash, deliverables: [], error: null,
          }],
        };
      });
    }
    if (stage === "snapshot" || stage === "cycle-close") {
      await publishSnapshot(NETWORK_ID, "site-1", fixture.siteRoot("site-1"), {
        revision: recordHash,
        dist_tree_hash: await fixture.distHash("site-1"),
        version_id: NEW_VERSION,
        deployed_at: "2026-05-09T00:32:00.000Z",
      });
    }
    if (stage === "cycle-close") {
      await updateNetworkLedger(fixture.ledgerPath, (ledger) => closeCycleSite(ledger, "cycle-1", "site-1", "deployed"));
    }

    const callsBefore = (await readOfflineCalls(fixture.offline)).length;
    const run = await runNetworkDeploy(fixture);
    expect(run.exitCode, stage).toBe(0);
    expect(await wranglerCalls(fixture, /^(deploy|versions upload|versions deploy) /, callsBefore), stage).toHaveLength(0);
    expect(existsSync(pendingPath(fixture, "site-1")), stage).toBe(false);
    expect(await siteStateOf(fixture, "site-1"), stage).toBe("live");
    const ledger = await fixture.readLedger();
    expect(ledger.update_cycles?.[0].sites[0].state, stage).toBe("deployed");
    expect(await snapshotRevisions(fixture, "site-1"), stage).toEqual([recordHash]);
    expect(deployEntriesFor(ledger, "site-1", "completed"), stage).toHaveLength(stage === "activation" ? 2 : 2);
  }
});

test("edited source with missing snapshot halts SNAPSHOT_SOURCE_CHANGED naming the input", async () => {
  const fixture = await setupNetwork("snapshot-drift", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, deployedDistHash: "current" },
  ]);
  await writeFile(path.join(fixture.siteRoot("site-1"), "01-persona", "persona.json"), JSON.stringify({ business_name: "edited post-deploy" }));
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  expect(run.stderr + run.stdout).toContain("SNAPSHOT_SOURCE_CHANGED");
  expect(run.stderr + run.stdout).toContain("persona");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: failed");
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(await wranglerCalls(fixture, /^(deploy|versions) /)).toHaveLength(0);
});

test("clean rerun republishes a missing snapshot and reports already_deployed", async () => {
  const fixture = await setupNetwork("snapshot-repair", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, deployedDistHash: "current" },
  ]);
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([await fixture.buildRecordHash("site-1")]);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: already_deployed");
  expect(await wranglerCalls(fixture, /^(deploy|versions upload|versions deploy) /)).toHaveLength(0);
});

test("interrupted first build resumes unfinished sites only", async () => {
  // site-1 crashed after its first activation (pending records the new
  // version); site-2 never started. The rerun finishes site-1 from the
  // receipt and deploys site-2 exactly once. No update cycle is open.
  const fixture = await setupNetwork("resume-interrupted", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(fixture, "site-1", { prior_state: "domain_ready", previous_version_id: null });
  await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), NEW_VERSION, null));

  const rerun = await runNetworkDeploy(fixture);
  expect(rerun.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(await siteStateOf(fixture, "site-2")).toBe("live");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  const deploys = await wranglerCalls(fixture, /^deploy /);
  expect(deploys).toHaveLength(1);
  const workers = await readOfflineWorkers(fixture.offline);
  const site2 = workers.find((worker) => worker.name === fixture.workerName("site-2"));
  expect(site2?.deployments).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(0);
});


test("a reconcile-halted site is captured while remaining sites still deploy", async () => {
  // No cycle: both sites are affected. site-1's pending reconcile halts on an
  // unrelated active version; site-2 still first-deploys. The run ends
  // NETWORK_INCOMPLETE naming site-1 with its specific code.
  const fixture = await setupNetwork("reconcile-capture", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: OLD_VERSION },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(fixture, "site-1");
  const foreign = "55555555-5555-5555-5555-555555555555";
  await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), foreign, null));

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const output = run.stderr + run.stdout;
  expect(output).toContain("NETWORK_INCOMPLETE");
  expect(output).toContain("DEPLOY_RECONCILE_UNRELATED_VERSION");
  expect(output).toContain(foreign);
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  expect(await siteStateOf(fixture, "site-2")).toBe("live");
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(1);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: failed");
  expect(logText).toContain("DEPLOY_RECONCILE_UNRELATED_VERSION");
  expect(logText).toContain("site-2: deployed");
  const ledger = await fixture.readLedger();
  expect(deployEntriesFor(ledger, "site-1", "failed").at(-1)?.error).toBe("DEPLOY_PENDING_RECONCILIATION");
  expect(await wranglerCalls(fixture, /^(deploy|versions upload|versions deploy) .*site-1/)).toHaveLength(0);
});

test("a reconcile-halted pending holder outside the affected set forces NETWORK_INCOMPLETE", async () => {
  // Only site-2's cycle entry is open, so site-1 is not affected. Its pending
  // file still reconciles first, halts on the unrelated active version, and
  // the run can never report DONE with a site left deploying + pending.
  const fixture = await setupNetwork("pending-holder-halt", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: OLD_VERSION },
    { siteId: "site-2", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", openCycle: "older" },
  ]);
  await writePending(fixture, "site-1");
  const foreign = "55555555-5555-5555-5555-555555555555";
  await mutateWorkerState(fixture, (workers) => activateVersion(workers, fixture.workerName("site-1"), foreign, null));

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const output = run.stderr + run.stdout;
  expect(output).toContain("NETWORK_INCOMPLETE");
  expect(output).toContain("DEPLOY_RECONCILE_UNRELATED_VERSION");
  expect(output).not.toContain("DONE");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  expect(await siteStateOf(fixture, "site-2")).toBe("live");
  // The unaffected deployable site still completed its tagged redeploy.
  expect(await wranglerCalls(fixture, /^versions upload /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);
  const ledger = await fixture.readLedger();
  expect(ledger.update_cycles?.[0].sites.find((site) => site.site_id === "site-2")?.state).toBe("deployed");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: failed");
});

test("skip-liveness halt rerun performs liveness without the flag and re-halts with it", async () => {
  const fixture = await setupNetwork("skipped-rerun", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ]);
  await setHandoffInputs(fixture, { skip_liveness_check: true });

  const first = await runNetworkDeploy(fixture);
  expect(first.exitCode).toBe(1);
  expect(first.stderr + first.stdout).toContain("LIVENESS_SKIPPED");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);

  // Rerun still passing the flag: the skipped prior log is not recorded, so
  // the reconcile finishes the log and re-halts LIVENESS_SKIPPED.
  const second = await runNetworkDeploy(fixture);
  expect(second.exitCode).toBe(1);
  expect(second.stderr + second.stdout).toContain("LIVENESS_SKIPPED");
  expect(second.stderr + second.stdout).toContain("NETWORK_INCOMPLETE");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);

  // Rerun without the flag: real liveness runs and the deploy completes.
  await setHandoffInputs(fixture, { skip_liveness_check: undefined });
  const third = await runNetworkDeploy(fixture);
  expect(third.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  const log = JSON.parse(await readFile(path.join(fixture.siteRoot("site-1"), "09-deploy", "deploy_log.json"), "utf8")) as {
    liveness_check: { skipped: boolean; status_code?: number };
  };
  expect(log.liveness_check.skipped).toBe(false);
  expect(log.liveness_check.status_code).toBe(200);
  expect(await wranglerCalls(fixture, /^versions upload /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);
  const ledger = await fixture.readLedger();
  expect(ledger.update_cycles?.[0].sites[0].state).toBe("deployed");
});

test("pending first deployment whose Worker was never created reconciles through the recorded 10007 answer", async () => {
  const fixture = await setupNetwork("pending-never-created", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(fixture, "site-1", {
    prior_state: "domain_ready",
    previous_version_id: null,
    uploaded_version_id: null,
  });
  // Real 4.54.0 answers deployments status on a missing Worker with code
  // 10007; readActiveDeployment must treat it as absent, not as a failure.
  const status = await Bun.spawn({
    cmd: ["wrangler", "deployments", "status", "--name", fixture.workerName("site-1"), "--json"],
    env: { ...process.env, PATH: fixture.offline.bin_dir + ":" + process.env.PATH },
    stdout: "pipe",
    stderr: "pipe",
  });
  const statusStderr = await new Response(status.stderr).text();
  await status.exited;
  expect(statusStderr).toContain("[code: 10007]");

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  // Reset reconciliation left a failed entry, then the fresh deploy completed.
  const ledger = await fixture.readLedger();
  expect(deployEntriesFor(ledger, "site-1", "failed").at(-1)?.error).toBe("DEPLOY_PENDING_RECONCILIATION");
  expect(deployEntriesFor(ledger, "site-1", "completed")).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions /)).toHaveLength(0);
});

test("a deployments status failure that is not the absent-worker answer still halts", async () => {
  const fixture = await setupNetwork("status-denied", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(fixture, "site-1", {
    prior_state: "domain_ready",
    previous_version_id: null,
    uploaded_version_id: null,
  });
  await setOfflineControls(fixture.offline, {
    liveness: {},
    kill_parent_after: null,
    wrangler_answers: [
      { argv: ["deployments", "status"], set: { exit_code: 1, stderr: "Authentication error [code: 9109]" } },
    ],
  } as OfflineControls);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const output = run.stderr + run.stdout;
  expect(output).toContain("NETWORK_INCOMPLETE");
  expect(output).toContain("WRANGLER_PROJECT_FAILED");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  const deployError = JSON.parse(
    await readFile(path.join(fixture.siteRoot("site-1"), "09-deploy", "deploy_error.json"), "utf8"),
  ) as { error_code: string; wrangler_invocations: { args: string[]; stderr: string }[] };
  expect(deployError.error_code).toBe("WRANGLER_PROJECT_FAILED");
  expect(deployError.wrangler_invocations.some((invocation) => invocation.args[0] === "deployments")).toBe(true);
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(0);
});

test("a changed recorded versions deploy exit code halts and pending holds the uploaded version id", async () => {
  const fixture = await setupNetwork("deploy-exit-break", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, openCycle: "older" },
  ]);
  await setOfflineControls(fixture.offline, {
    liveness: {},
    kill_parent_after: null,
    wrangler_answers: [{ argv: ["versions", "deploy"], set: { exit_code: 1 } }],
  } as OfflineControls);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const output = run.stderr + run.stdout;
  expect(output).toContain("WRANGLER_DEPLOY_FAILED");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  const pending = JSON.parse(await readFile(pendingPath(fixture, "site-1"), "utf8")) as DeployPending;
  const workers = await readOfflineWorkers(fixture.offline);
  const uploaded = workers.find((worker) => worker.name === fixture.workerName("site-1"))?.versions.at(-1);
  expect(pending.uploaded_version_id).toBe(uploaded?.id);
  expect(pending.uploaded_version_id).not.toBeNull();
});

// url-serving leaf (brief criterion 5): reconciling an activated pending
// reaches the shared finish path, and a failing URL smoke stops it from
// reaching live — the served page's canonical is not itself.
test("reconcile of an activated pending is stopped by the URL smoke before live", async () => {
  const fixture = await setupNetwork("reconcile-url-smoke", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: null },
  ]);
  await writePending(fixture, "site-1", {
    prior_state: "domain_ready",
    previous_version_id: null,
    uploaded_version_id: NEW_VERSION,
  });
  await mutateWorkerState(fixture, (workers) => {
    activateVersion(workers, fixture.workerName("site-1"), NEW_VERSION, null);
  });
  // Answers 200 so liveness passes, but carries no canonical: every emitted
  // URL the smoke fetches fails the self-canonical rule.
  await setOfflineControls(fixture.offline, {
    liveness: { "site-1.net-deploy.test": { status: 200, html: "<title>no canonical</title>" } },
    kill_parent_after: null,
  });

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("URL_SMOKE_FAILED");
  expect(await siteStateOf(fixture, "site-1")).toBe("deploying");
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(true);
  const deployError = JSON.parse(
    await readFile(path.join(fixture.siteRoot("site-1"), "09-deploy", "deploy_error.json"), "utf8"),
  ) as { error_code: string };
  expect(deployError.error_code).toBe("URL_SMOKE_FAILED");
});

test("no-baseline cycle entry: first deploy runs the real path and closes the entry deployed", async () => {
  const fixture = await setupNetwork("predeploy-cycle", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null, openCycle: "none" },
  ]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await unmatchedCalls(fixture)).toHaveLength(0);

  const ledger = await fixture.readLedger();
  expect(ledger.sites.find((site) => site.site_id === "site-1")?.current_state).toBe("live");
  const entry = ledger.update_cycles?.[0].sites.find((site) => site.site_id === "site-1");
  expect(entry?.state).toBe("deployed");

  // The never-deployed entry must not take the hash-identical shortcut: one
  // real flat deploy call (first deploys carry no versions pipeline) and a
  // published snapshot.
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions /)).toHaveLength(0);
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([await fixture.buildRecordHash("site-1")]);
});

test("republished live site with changed dist deploys through the live cycle branch", async () => {
  const fixture = await setupNetwork("republish-redeploy", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, deployedDistHash: "current" },
  ]);

  // republishSite resolves the ledger and deployed snapshot under the control
  // root (TAMDOMA_TEST_SPEC_ROOT), so the fixture ledger is mirrored there,
  // republish runs against the real script, and the result is copied back.
  const deployedDistHash = await fixture.distHash("site-1");
  const savedSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  try {
    process.env.TAMDOMA_TEST_SPEC_ROOT = fixture.specRoot;
    const controlLedgerPath = path.join(networkControlRoot(NETWORK_ID), "ledger.json");
    await publishSnapshot(NETWORK_ID, "site-1", fixture.siteRoot("site-1"), {
      revision: await fixture.buildRecordHash("site-1"),
      dist_tree_hash: deployedDistHash,
      version_id: OLD_VERSION,
      deployed_at: "2026-05-09T00:30:00.000Z",
    });
    await mkdir(path.dirname(controlLedgerPath), { recursive: true });
    await writeFile(controlLedgerPath, await readFile(fixture.ledgerPath, "utf8"));
    const republished = await republishSite(NETWORK_ID, "site-1", "2026-05-09T00:40:00.000Z");
    expect(republished.outcome).toBe("republished");
    await writeFile(fixture.ledgerPath, await readFile(controlLedgerPath, "utf8"));
  } finally {
    if (savedSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpecRoot;
  }
  const ledgerWithCycle = await fixture.readLedger();
  const cycleEntry = ledgerWithCycle.update_cycles?.[0].sites.find((site) => site.site_id === "site-1");
  expect(cycleEntry?.state).toBe("open");
  expect((cycleEntry as { baseline_dist_tree_hash?: string } | undefined)?.baseline_dist_tree_hash).toBe(deployedDistHash);

  // Operator rebuild: dist changes and the build record + site-render receipt
  // move with it, so preflight freshness holds against the new dist.
  await writeFile(
    path.join(fixture.siteRoot("site-1"), "07-build", "dist", "index.html"),
    '<!doctype html><title>site-1 v2</title>'
    + '<link rel="canonical" href="https://site-1.net-deploy.test/">'
    + '<meta property="og:url" content="https://site-1.net-deploy.test/">'
    + "<p>site-1 rebuilt</p>",
  );
  const rebuiltDistHash = await fixture.distHash("site-1");
  const rebuiltRecordHash = await writeBuildRecord(fixture.siteRoot("site-1"), {
    _schema_version: "1.0.0",
    site_id: "site-1",
    renderer_version: "1.0.0",
    site_url: "https://site-1.net-deploy.test",
    dist_tree_hash: rebuiltDistHash,
    input_hashes: await currentBuildInputHashes(fixture.siteRoot("site-1")),
    built_at: "2026-05-09T00:41:00.000Z",
  });
  await updateNetworkLedger(fixture.ledgerPath, (ledger) => ({
    ...ledger,
    phase_log: [
      ...ledger.phase_log,
      {
        phase: "site-render",
        site_id: "site-1",
        started_at: "2026-05-09T00:41:00.000Z",
        completed_at: "2026-05-09T00:41:00.000Z",
        status: "completed" as const,
        input_hash: "",
        output_hash: rebuiltDistHash,
        deliverables: [],
        error: null,
      },
    ],
  }));

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(run.stderr + run.stdout).not.toContain("LEDGER_STATE_CONTRACT_VIOLATION");
  expect(await unmatchedCalls(fixture)).toHaveLength(0);
  expect(await siteStateOf(fixture, "site-1")).toBe("live");
  const ledger = await fixture.readLedger();
  expect(ledger.update_cycles?.[0].sites.find((site) => site.site_id === "site-1")?.state).toBe("deployed");
  expect(deployEntriesFor(ledger, "site-1", "completed").at(-1)?.output_hash).toBe(rebuiltDistHash);
  // The live open-cycle path is the versions pipeline: one tagged upload and
  // one activation, no flat deploy.
  expect(await wranglerCalls(fixture, /^versions upload /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^versions deploy /)).toHaveLength(1);
  expect(await wranglerCalls(fixture, /^deploy /)).toHaveLength(0);
  expect(existsSync(pendingPath(fixture, "site-1"))).toBe(false);
  expect(await snapshotRevisions(fixture, "site-1")).toEqual([rebuiltRecordHash]);
});

test("preflight failure keeps 09-deploy and the recorded deploy log path in place", async () => {
  const fixture = await setupNetwork("preflight-keeps-deploy-dir", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: OLD_VERSION, deployedDistHash: "current", openCycle: "older" },
  ]);
  // Dist drifts after the recorded build: preflight halts STALE_BUILD_DETECTED
  // before any wrangler call.
  await writeFile(
    path.join(fixture.siteRoot("site-1"), "07-build", "dist", "index.html"),
    "<title>stale</title>",
  );
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("STALE_BUILD_DETECTED");
  // Only the version probe ran; no mutating deploy or upload call happened.
  expect(await wranglerCalls(fixture, /^(deploy|versions) /)).toHaveLength(0);
  const deployDir = path.join(fixture.siteRoot("site-1"), "09-deploy");
  expect(existsSync(deployDir)).toBe(true);
  expect((await readdir(fixture.siteRoot("site-1"))).some((name) => name.startsWith("09-deploy.failed"))).toBe(false);
  const ledger = await fixture.readLedger();
  const row = ledger.sites.find((site) => site.site_id === "site-1") as { deploy_log?: string };
  expect(typeof row.deploy_log).toBe("string");
  expect(existsSync(row.deploy_log as string)).toBe(true);
  expect(existsSync(path.join(deployDir, "deploy_error.json"))).toBe(true);
});
