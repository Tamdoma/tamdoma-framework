import { expect, test } from "bun:test";
import { existsSync } from "fs";
import { chmod, mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { DeployPending } from "../scripts/libraries/contracts";
import { logFactsContextForLogPath, readLogFacts } from "../../../hooks/infrastructure/log-facts";
import { openDeclaredOutputWindow } from "../../../hooks/infrastructure/hook-state";
import { normalizeRepoRelative, rootSpecPath } from "../../../hooks/infrastructure/paths";
const snapshotRoot = (fixture: NetFixture, siteId: string): string =>
  path.join(fixture.specRoot, "workspaces", "seo", "satellite-network", NETWORK_ID, "deployed", siteId);
import {
  NETWORK_ID,
  setupNetwork,
  runNetworkDeploy,
  setHandoffInputs,
  readOfflineCalls,
  readOfflineWorkers,
  type NetFixture,
} from "./_helpers/network-fixture";
import { pathWithoutWrangler, plantDecoy } from "./_helpers/site-fixture";

const deployCalls = async (fixture: NetFixture, kind: RegExp) =>
  (await readOfflineCalls(fixture.offline)).filter((call) => call.kind === "wrangler" && kind.test(call.detail));

const unmatched = async (fixture: NetFixture) =>
  (await readOfflineCalls(fixture.offline)).filter((call) => call.unmatched);

const siteState = async (fixture: NetFixture, siteId: string) =>
  (await fixture.readLedger()).sites.find((site) => site.site_id === siteId)?.current_state;

// The dispatch-context reader resolves a log's skill/unit context from hook
// state. Seed one window+dispatch for the fixture's log path, backed by a
// handoff JSON under the fixture spec root (parseHandoffFile resolves
// `/.spec/...` there). The dispatched skill is the deploy skill and the
// handoff carries no work.items, so the reader requires units: [].
const seedDispatchContext = async (label: string, logPath: string): Promise<void> => {
  const handoffPath = `/.spec/orchestrator/handoffs/${label}.json`;
  const handoff = {
    skill: "dev-cf-pages-deploy",
    mode: "direct",
    inputs: {},
    outputs: { log_path: logPath },
  };
  const handoffDisk = rootSpecPath("orchestrator", "handoffs", `${label}.json`);
  await mkdir(path.dirname(handoffDisk), { recursive: true });
  await writeFile(handoffDisk, JSON.stringify(handoff), "utf8");
  openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), {
    handoff_path: handoffPath,
    exact_paths: [normalizeRepoRelative(logPath)],
    directory_roots: [],
  }, Date.now(), {
    session_id: `sess-${label}`,
    skill: "dev-cf-pages-deploy",
    log_path: logPath,
  });
};

test("satellite-network deploys every domain-ready affected site in order and renders STATUS", async () => {
  const fixture = await setupNetwork("deploy-all", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-3", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const ledger = await fixture.readLedger();
  for (const siteId of ["site-1", "site-2", "site-3"]) {
    expect(ledger.sites.find((site) => site.site_id === siteId)?.current_state).toBe("live");
    expect(ledger.phase_log.some((entry) => entry.phase === "09-deploy" && entry.site_id === siteId && entry.status === "completed")).toBe(true);
    expect(existsSync(path.join(fixture.siteRoot(siteId), "09-deploy", "deploy_log.json"))).toBe(true);
  }
  // First publications use wrangler deploy once each; no versions pipeline.
  const deploys = await deployCalls(fixture, /^deploy /);
  expect(deploys).toHaveLength(3);
  expect(await deployCalls(fixture, /^versions/)).toHaveLength(0);
  // Preflight proves access with the REST scripts list; no whoami argv exists.
  expect(await deployCalls(fixture, /^whoami/)).toHaveLength(0);
  expect(await unmatched(fixture)).toHaveLength(0);
  expect(existsSync(fixture.statusPath)).toBe(true);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("DONE");
  // C16: first deploy publishes one snapshot revision per site, closing nothing.
  for (const siteId of ["site-1", "site-2", "site-3"]) {
    expect(existsSync(snapshotRoot(fixture, siteId))).toBe(true);
  }
});

test("the replay producer's direct reconciliation handoff drives the CLI to a clean exit", async () => {
  const fixture = await setupNetwork("replay-producer", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  // The real producer output: run-satellite-update-replay writes this exact
  // document beside the evidence dir and passes it to the CLI. The handoff
  // shape check that matters is the producer's own — the inputs/outputs
  // paths are re-pointed at this offline fixture the way the consumer
  // layout resolves them (absolute paths resolve verbatim).
  const { networkDeployHandoff } = await import("../../../../.claude/workflow/scripts/run-satellite-update-replay");
  const produced = networkDeployHandoff(
    { consumer: { root: fixture.specRoot }, networkId: NETWORK_ID } as never,
    "replay-proof",
  );
  const document = {
    $schema: "handoff-v1",
    ...produced,
    inputs: {
      deploy_mode: "satellite-network",
      network_config_path: fixture.configPath,
      ledger_path: fixture.ledgerPath,
      network_root: fixture.networkRoot,
    },
    outputs: { log_path: path.join(fixture.root, "network-deploy.log") },
  };
  const { writeFile: writeDoc } = await import("fs/promises");
  await writeDoc(fixture.handoffPath, JSON.stringify(document, null, 2) + "\n");
  const run = await runNetworkDeploy(fixture);
  // Defect F6: with no id on the producer's document the success outcome
  // write throws handoff_id is missing and the CLI exits 1 after the deploy
  // work itself succeeded.
  if (run.exitCode !== 0) console.error("replay-producer exit " + run.exitCode + ": " + run.stderr.slice(0, 400));
  expect(run.exitCode).toBe(0);
  expect(run.stderr).not.toContain("handoff_id is missing");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("DONE");
});

test("unready and halted sites are skipped, listed and fail the run with NETWORK_INCOMPLETE", async () => {
  const fixture = await setupNetwork("skip-unready", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "planned", deployedVersionId: null },
    { siteId: "site-3", state: "halted", domainStatus: "configured", deployedVersionId: null },
  ]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  expect(await siteState(fixture, "site-1")).toBe("live");
  expect(await siteState(fixture, "site-2")).toBe("domain_ready");
  expect(await siteState(fixture, "site-3")).toBe("halted");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("FAILED");
  expect(logText).toContain("site-2");
  expect(logText).toContain("site-3");
  expect(await deployCalls(fixture, /^deploy /)).toHaveLength(1);
});

test("a site failure appends a failed entry and completes no network", async () => {
  const fixture = await setupNetwork("site-failure", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  // Mutate site-2 dist after its build record so preflight refuses it.
  await writeFile(path.join(fixture.siteRoot("site-2"), "07-build", "dist", "index.html"), "<title>drift</title>");
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  const ledger = await fixture.readLedger();
  expect(ledger.phase_log.some((entry) => entry.phase === "09-deploy" && entry.site_id === "site-2" && entry.status === "failed" && entry.error === "STALE_BUILD_DETECTED")).toBe(true);
  expect(await siteState(fixture, "site-1")).toBe("live");
  expect(await siteState(fixture, "site-2")).toBe("domain_ready");
  expect(await deployCalls(fixture, /^deploy /)).toHaveLength(1);
});

test("rerun skips sites already deployed at their current dist hash", async () => {
  const fixture = await setupNetwork("rerun-skip", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  expect((await runNetworkDeploy(fixture)).exitCode).toBe(0);
  const before = await readFile(fixture.ledgerPath, "utf8");
  const callsBefore = (await readOfflineCalls(fixture.offline)).length;
  const rerun = await runNetworkDeploy(fixture);
  expect(rerun.exitCode).toBe(0);
  const calls = (await readOfflineCalls(fixture.offline)).slice(callsBefore).filter((call) => call.kind === "wrangler");
  // Only read calls are expected on the second run; no activating commands.
  expect(calls.filter((call) => /^(deploy|versions upload|versions deploy) /.test(call.detail))).toHaveLength(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: already_deployed");
  expect(logText).toContain("site-2: already_deployed");
  expect(await readFile(fixture.ledgerPath, "utf8")).toBe(before);
});

test("post-gate ledger domain change refuses the site with STALE_BUILD_DETECTED naming site_url", async () => {
  const fixture = await setupNetwork("domain-drift", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { sites: { domain: { name: string } | null }[] };
  ledger.sites[0].domain = { ...(ledger.sites[0].domain as object), name: "moved." + "net-deploy.test" };
  await writeFile(fixture.ledgerPath, JSON.stringify(ledger, null, 2));
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("STALE_BUILD_DETECTED");
  const ledgerAfter = await fixture.readLedger();
  expect(ledgerAfter.phase_log.some((entry) => entry.error === "STALE_BUILD_DETECTED")).toBe(true);
  expect(await deployCalls(fixture, /^deploy /)).toHaveLength(0);
});

test("deploying site without pending record fails instead of blind redeploy", async () => {
  const fixture = await setupNetwork("orphan-deploying", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: "ver-old-1" },
  ]);
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
});


test("network dry-run mutates no ledger, pending record, or remote state", async () => {
  // site-1 holds a pending record and is not affected (only site-2's cycle
  // entry is open): a dry run skips the reconcile loop, so it cannot reset the
  // ledger, clear the pending file, or call remote status.
  const fixture = await setupNetwork("dry-run", [
    { siteId: "site-1", state: "deploying", domainStatus: "configured", deployedVersionId: "ver-old-1" },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null, openCycle: "same" },
  ]);
  const pending: DeployPending = {
    attempt_id: "attempt-dry-run",
    prior_state: "live",
    previous_version_id: "ver-old-1",
    attempted_dist_tree_hash: await fixture.distHash("site-1"),
    attempted_build_record_hash: "",
    worker_name: fixture.workerName("site-1"),
    started_at: "2026-05-09T00:00:00.000Z",
    uploaded_version_id: null,
  };
  const site1PendingPath = path.join(fixture.siteRoot("site-1"), "09-deploy", "deploy_pending.json");
  await mkdir(path.dirname(site1PendingPath), { recursive: true });
  await writeFile(site1PendingPath, JSON.stringify(pending, null, 2));
  await setHandoffInputs(fixture, { dry_run: true });
  const ledgerBefore = await readFile(fixture.ledgerPath, "utf8");
  const pendingBefore = await readFile(site1PendingPath, "utf8");
  const workersBefore = await readOfflineWorkers(fixture.offline);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("DONE");
  expect(logText).toContain("site-2: deployed");
  expect(await readFile(fixture.ledgerPath, "utf8")).toBe(ledgerBefore);
  expect(await readFile(site1PendingPath, "utf8")).toBe(pendingBefore);
  expect(await siteState(fixture, "site-1")).toBe("deploying");
  expect(existsSync(path.join(fixture.siteRoot("site-2"), "09-deploy", "deploy_pending.json"))).toBe(false);
  expect(await readOfflineWorkers(fixture.offline)).toEqual(workersBefore);
  expect(await readOfflineCalls(fixture.offline)).toHaveLength(0);
});

test("a STATUS render failure is recorded in the run log instead of claiming the artifact", async () => {
  const fixture = await setupNetwork("status-render-fails", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  await mkdir(fixture.statusPath, { recursive: true });

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await siteState(fixture, "site-1")).toBe("live");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("DONE");
  expect(logText).toContain("STATUS_RENDER_FAILED");
  expect(logText).not.toContain("STATUS: ");
});

const networkLogPath = (fixture: NetFixture): string => path.join(fixture.root, "network-deploy.log");

test("run-network log resolves DONE through the dispatch-context reader", async () => {
  const fixture = await setupNetwork("log-facts-done", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  await seedDispatchContext("network-deploy-done", networkLogPath(fixture));
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logPath = networkLogPath(fixture);
  const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
  expect(facts.outcome).toBe("DONE");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
});

type WorkerState = {
  name: string;
  versions: { id: string; number: number; annotations: Record<string, string | null>; metadata: { created_on: string } }[];
  deployments: { id: string; number: number; versions: { version_id: string; percentage: number }[]; created_on: string; annotations: Record<string, string | null> }[];
};

const activateOfflineVersion = async (fixture: NetFixture, siteId: string, versionId: string): Promise<void> => {
  const state = JSON.parse(await readFile(fixture.offline.state_path, "utf8")) as { workers: WorkerState[] };
  let worker = state.workers.find((entry) => entry.name === fixture.workerName(siteId));
  if (worker === undefined) {
    worker = { name: fixture.workerName(siteId), versions: [], deployments: [] } as WorkerState;
    state.workers.push(worker);
  }
  worker.versions.push({ id: versionId, number: worker.versions.length + 1, annotations: { "workers/tag": null, "workers/message": null }, metadata: { created_on: "2026-05-09T01:00:00.000Z" } });
  worker.deployments.push({ id: "deployment-" + versionId, number: worker.deployments.length + 1, versions: [{ version_id: versionId, percentage: 100 }], created_on: "2026-05-09T01:00:00.000Z", annotations: { "workers/message": null } });
  await writeFile(fixture.offline.state_path, JSON.stringify(state, null, 2));
};

// Criterion 1 (#555): on a round-robin pool whose ledger sites carry no hosting
// labels, one stalled earlier site must not shift any later site off the
// account its purchase log recorded — through the network lane, the per-site
// lane and pending reconciliation alike. Deploy prep binds the purchase log's
// cf_assigned_hosting_account_id; rotation and labels are not read.
test("deploy binds each site's purchase-log account across all three lanes", async () => {
  const pendingVersion = "ver-p2";
  const fixture = await setupNetwork("purchase-binding", [
    // The earlier site never went live: no purchase log, no labels written.
    { siteId: "site-1", state: "domain_ready", domainStatus: "planned", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null, purchaseAccountId: "acc-2" },
    { siteId: "site-3", state: "domain_ready", domainStatus: "configured", deployedVersionId: null, purchaseAccountId: "acc-1" },
    // Pending reconcile of an acc-2 purchase: entering through prepareRun must
    // bind acc-2, not the round-robin label count.
    { siteId: "site-4", state: "deploying", domainStatus: "configured", deployedVersionId: null, purchaseAccountId: "acc-2" },
  ], { liveness: {}, kill_parent_after: null }, {
    poolExtra: [{
      cf_hosting_label: "pool-b",
      account_id: "acc-2",
      account_id_env: "CF_TEST_ACCOUNT_ID_B",
      api_token_env: "CF_TEST_API_TOKEN_B",
    }],
  });
  const site4PendingPath = path.join(fixture.siteRoot("site-4"), "09-deploy", "deploy_pending.json");
  await mkdir(path.dirname(site4PendingPath), { recursive: true });
  await writeFile(site4PendingPath, JSON.stringify({
    attempt_id: "attempt-acc2",
    prior_state: "domain_ready",
    previous_version_id: null,
    attempted_dist_tree_hash: await fixture.distHash("site-4"),
    attempted_build_record_hash: await fixture.buildRecordHash("site-4"),
    worker_name: fixture.workerName("site-4"),
    started_at: "2026-05-09T00:00:00.000Z",
    uploaded_version_id: pendingVersion,
  }, null, 2));
  await activateOfflineVersion(fixture, "site-4", pendingVersion);

  const run = await runNetworkDeploy(fixture);
  // site-1 stays not_ready; the run fails on it alone while the purchased
  // sites still deploy on their own accounts.
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: not_ready");
  expect(logText).toContain("site-2: deployed");
  expect(logText).toContain("site-3: deployed");
  // The reconciled pending holder reports already_deployed in the site loop.
  expect(logText).toContain("site-4: already_deployed");

  const ledger = await fixture.readLedger();
  for (const [siteId, account, label] of [["site-2", "acc-2", "pool-b"], ["site-3", "acc-1", "pool-a"], ["site-4", "acc-2", "pool-b"]] as const) {
    const site = ledger.sites.find((entry) => entry.site_id === siteId);
    expect(site?.current_state).toBe("live");
    expect(site?.cf_account_id).toBe(account);
    expect(site?.cf_hosting_label).toBe(label);
    const deployLog = JSON.parse(await readFile(path.join(fixture.siteRoot(siteId), "09-deploy", "deploy_log.json"), "utf8")) as { cf_account_id: string; cf_hosting_label: string };
    expect(deployLog.cf_account_id).toBe(account);
    expect(deployLog.cf_hosting_label).toBe(label);
  }
  expect(existsSync(site4PendingPath)).toBe(false);
  // The real account reached the Cloudflare boundary: site-2's preflight read
  // the acc-2 scripts list, not acc-1's.
  const calls = await readOfflineCalls(fixture.offline);
  expect(calls.some((call) => call.kind === "fetch" && call.detail.includes("/accounts/acc-2/workers/scripts"))).toBe(true);
  expect(await unmatched(fixture)).toHaveLength(0);
});

// deploy-edge-report criterion 3: reply lines name only sites whose edge
// this run checked and found failing. site-1 is programmed passing through
// the per-URL answers seam (301/308 to the exact apex); site-2 keeps the
// default world answer (200 without redirect), the #855 failure mode.
test("reply lines name only failing edges this run checked", async () => {
  const fixture = await setupNetwork("edge-reply-lines", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ], {
    liveness: {},
    kill_parent_after: null,
    answers: {
      "http://site-1.net-deploy.test/": { status: 301, location: "https://site-1.net-deploy.test/" },
      "https://www.site-1.net-deploy.test/": { status: 308, location: "https://site-1.net-deploy.test/" },
    },
  });
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  const lines = logText.split("\n");
  const passingLine = lines.find((line) => line.startsWith("site-1:"));
  const failingLine = lines.find((line) => line.startsWith("site-2:"));
  // A passing edge adds no edge line: the line is exactly the existing shape.
  expect(passingLine).toBe("site-1: deployed");
  // A failing edge is named with its failing answers, keeping the prefix.
  expect(failingLine).toBeDefined();
  expect(failingLine as string).toMatch(/^site-2: deployed/);
  expect(failingLine as string).toContain("edge:");
  expect(failingLine as string).toContain("http 200");
  expect(failingLine as string).toContain("www 200");
  // Both sites still end live; the failing edge never gates the deploy.
  expect(await siteState(fixture, "site-1")).toBe("live");
  expect(await siteState(fixture, "site-2")).toBe("live");
});

// deploy-edge-report criterion 3: a hash-identical redeploy runs no check, so
// a failing edge_check in the stored log is never printed as this run's edge.
test("a hash-identical redeploy prints no edge line even when the stored log holds a failing edge", async () => {
  const fixture = await setupNetwork("edge-hash-identical", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", deployedDistHash: "current", openCycle: "same" },
  ]);
  const storedPath = path.join(fixture.siteRoot("site-1"), "09-deploy", "deploy_log.json");
  const stored = JSON.parse(await readFile(storedPath, "utf8")) as Record<string, unknown>;
  stored.edge_check = {
    skipped: false,
    http: { url: "http://site-1.net-deploy.test/", pass: false, status_code: 200, location: null },
    www: { url: "https://www.site-1.net-deploy.test/", pass: false, unresolved: "NXDOMAIN" },
  };
  await writeFile(storedPath, JSON.stringify(stored, null, 2) + "\n");
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  const line = logText.split("\n").find((entry) => entry.startsWith("site-1:"));
  expect(line).toBe("site-1: deployed");
});

test("run-network failed log resolves FAILED through the dispatch-context reader", async () => {
  const fixture = await setupNetwork("log-facts-failed", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "domain_ready", domainStatus: "planned", deployedVersionId: null },
  ]);
  await seedDispatchContext("network-deploy-failed", networkLogPath(fixture));
  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  const logPath = networkLogPath(fixture);
  const facts = readLogFacts(logPath, logFactsContextForLogPath(logPath));
  expect(facts.outcome).toBe("FAILED");
  expect(facts.coverage).toEqual({ kind: "complete" });
});

// project-wrangler leaf (brief criterion 4): the spawned network deploy runs
// the fixture-root .bin fake, never a PATH wrangler.

// rebuilt-attempt-reset: a site owes a replacement deploy while its ledger
// holds a DEPLOY_RESET_SUPERSEDED reset entry after its last completed
// 09-deploy entry (marker text written literally; the predicate lives in
// update-cycle.ts and is covered there).
const RESET_PREFIX = "DEPLOY_RESET_SUPERSEDED:";

const appendDeployEntries = async (fixture: NetFixture, siteId: string, entries: { status: "completed" | "failed"; error: string | null; output_hash?: string }[]): Promise<void> => {
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as { phase_log: object[] };
  for (const entry of entries) {
    ledger.phase_log.push({
      phase: "09-deploy",
      site_id: siteId,
      started_at: "2026-05-09T02:00:00.000Z",
      completed_at: "2026-05-09T02:01:00.000Z",
      status: entry.status,
      input_hash: "",
      output_hash: entry.output_hash ?? "",
      deliverables: [],
      error: entry.error,
    });
  }
  await writeFile(fixture.ledgerPath, JSON.stringify(ledger, null, 2));
};

test("a site owing a deploy deploys even when it is outside the affected set", async () => {
  // Only site-2's cycle entry is open, so site-1 is not affected. site-1's
  // reset marker still makes it a deploy candidate: it flat-deploys from
  // domain_ready and its marker is then cleared by the completed entry.
  const fixture = await setupNetwork("debt-outside-affected", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
    { siteId: "site-2", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", openCycle: "older" },
  ]);
  await appendDeployEntries(fixture, "site-1", [{ status: "failed", error: RESET_PREFIX + "attempt-stuck-1" }]);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  expect(await siteState(fixture, "site-1")).toBe("live");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: deployed");
  expect(logText).toContain("site-2: deployed");
  expect(await deployCalls(fixture, /^deploy /)).toHaveLength(1);
  const ledger = await fixture.readLedger();
  expect(ledger.phase_log.some((entry) => typeof entry.error === "string" && entry.error.startsWith(RESET_PREFIX))).toBe(true);
  expect(ledger.phase_log.at(-1)?.status).toBe("completed");
});

test("a site owing a deploy is deployed even when its rebuilt dist equals the last completed deploy hash", async () => {
  // site-1 is live at the current build with an open hash-identical cycle
  // and a reset marker: neither the loop's already_deployed shortcut nor the
  // hash-identical update path may skip it.
  const fixture = await setupNetwork("debt-hash-identical", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", deployedDistHash: "current", openCycle: "same" },
  ]);
  await appendDeployEntries(fixture, "site-1", [{ status: "failed", error: RESET_PREFIX + "attempt-stuck-2" }]);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: deployed");
  expect(logText).not.toContain("already_deployed");
  // The redeploy took the live versions pipeline, not the zero-call
  // hash-identical update.
  expect(await deployCalls(fixture, /^versions upload /)).toHaveLength(1);
  expect(await deployCalls(fixture, /^versions deploy /)).toHaveLength(1);
  const ledger = await fixture.readLedger();
  expect(ledger.update_cycles?.[0].sites[0].state).toBe("deployed");
});

test("a site owing a deploy that is not in a deployable state is reported, not deployed", async () => {
  const fixture = await setupNetwork("debt-not-deployable", [
    { siteId: "site-1", state: "halted", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333" },
    { siteId: "site-2", state: "live", domainStatus: "configured", deployedVersionId: "44444444-4444-4444-4444-444444444444", openCycle: "older" },
  ]);
  await appendDeployEntries(fixture, "site-1", [{ status: "failed", error: RESET_PREFIX + "attempt-stuck-3" }]);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(1);
  expect(run.stderr + run.stdout).toContain("NETWORK_INCOMPLETE");
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: not_ready");
  expect(logText).toContain("site-2: deployed");
  // No mutating deploy call ran for the halted site's worker.
  expect((await deployCalls(fixture, /^(deploy|versions upload|versions deploy) .*site-1/)).length).toBe(0);
});

test("a legacy DEPLOY_PENDING_RECONCILIATION entry after the last completed deploy creates no debt", async () => {
  // A built network's old reconcile record must not start owing a deploy:
  // the site stays already_deployed and no mutating wrangler call runs.
  const fixture = await setupNetwork("legacy-entry-no-debt", [
    { siteId: "site-1", state: "live", domainStatus: "configured", deployedVersionId: "33333333-3333-3333-3333-333333333333", deployedDistHash: "current" },
  ]);
  await appendDeployEntries(fixture, "site-1", [{ status: "failed", error: "DEPLOY_PENDING_RECONCILIATION" }]);

  const run = await runNetworkDeploy(fixture);
  expect(run.exitCode).toBe(0);
  const logText = await readFile(path.join(fixture.root, "network-deploy.log"), "utf8");
  expect(logText).toContain("site-1: already_deployed");
  expect(await deployCalls(fixture, /^(deploy|versions upload|versions deploy) /)).toHaveLength(0);
});

// pages-wrangler-home criterion 3, spawned lane: the bound repo's tool
// folder supplies wrangler even with a different root .bin version and a
// wrangler decoy first on a PATH otherwise free of it; TAMDOMA_WRANGLER_ROOT
// is stripped inside runNetworkDeploy so the unset branch is what runs.
test("network deploy runs the offline tool-folder wrangler, never root .bin or PATH", async () => {
  const fixture = await setupNetwork("wrangler-local-bin", [
    { siteId: "site-1", state: "domain_ready", domainStatus: "configured", deployedVersionId: null },
  ]);
  const offlineRoot = path.join(fixture.offline.bin_dir, "..");
  const rootBinDir = path.join(offlineRoot, "node_modules", ".bin");
  await mkdir(rootBinDir, { recursive: true });
  const rootBinMarker = path.join(fixture.root, "root-bin-was-called");
  await writeFile(path.join(rootBinDir, "wrangler"), `#!/usr/bin/env sh\necho root-bin > "${rootBinMarker}"\nprintf 'wrangler 9.9.9\n'\n`);
  await chmod(path.join(rootBinDir, "wrangler"), 0o755);
  const decoyDir = await plantDecoy(fixture.root, "wrangler");
  const run = await runNetworkDeploy(fixture, { PATH: [decoyDir, pathWithoutWrangler()].join(path.delimiter) });
  expect(run.exitCode).toBe(0);
  expect(await siteState(fixture, "site-1")).toBe("live");
  expect((await deployCalls(fixture, /--version/)).length).toBeGreaterThan(0);
  expect(existsSync(rootBinMarker)).toBe(false);
  expect(existsSync(path.join(fixture.root, "decoy-wrangler-was-called"))).toBe(false);
});
