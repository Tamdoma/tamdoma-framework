import { afterEach, expect } from "bun:test";
import { existsSync } from "fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { createHash } from "crypto";
import { treeHash } from "../../../_shared/libraries/tree-hash";
import { currentBuildInputHashes, writeBuildRecord } from "../../../_shared/libraries/build-record";
import {
  installOfflineCloudflare,
  readOfflineCalls,
  readOfflineWorkers,
  type OfflineCloudflare,
  type OfflineControls,
  type OfflineWorld,
} from "../offline-cloudflare";

// Three levels above _helpers -> test -> dev-cf-pages-deploy -> skills -> .claude -> repo.
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..", "..");
const fixtureRoots: string[] = [];
afterEach(async () => {
  for (const root of fixtureRoots.splice(0)) {
    await rm(root, { recursive: true, force: true });
    expect(existsSync(root)).toBe(false);
  }
});
const CONTROL_CONFIG_PATH = path.join(
  REPO_ROOT,
  ".claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json",
);
const RUN_NETWORK_SCRIPT = path.join(REPO_ROOT, ".claude/skills/dev-cf-pages-deploy/scripts/run-network.ts");

export const NETWORK_ID = "net-deploy-2026-q1";
export const ZONE = "net-deploy.test";
const NOW = "2026-05-09T00:00:00.000Z";
const H64 = "e".repeat(64);

export type SiteSpec = {
  siteId: string;
  state: "domain_ready" | "deploying" | "live" | "handed_off" | "halted";
  domainStatus: "purchased" | "configured" | "planned";
  // Deployed publication marker: seeds the offline worker and prior deploy
  // artifacts. Null for never-deployed sites.
  deployedVersionId: string | null;
  // Hash recorded as deployed (09-deploy completed output_hash + prior log +
  // site._deployed_dist_tree_hash). Use the current dist hash when the site is
  // live at the current build, or an older hash for a stale/cycle redeploy.
  // Hash recorded as deployed (09-deploy completed output_hash + prior log +
  // site._deployed_dist_tree_hash). "current" resolves to this run's dist hash.
  deployedDistHash?: string | "current";
  // "same" opens a cycle entry whose baseline equals the current dist (hash-
  // identical update); "older" opens one with a stale baseline (redeploy);
  // "none" opens the never-deployed baseline form (predeploy dilutor swap).
  openCycle?: "same" | "older" | "none";
  distTag?: string;
  // Purchase-log account binding (purchase-account-deploy): the account id
  // recorded in 08-domain/purchase_log.json, and the ledger/deploy-log account
  // fields of a deployed site. Defaults to acc-1, the CF_TEST_ACCOUNT_ID env.
  purchaseAccountId?: string;
  // Ledger cf_account_id only, for sites that never went live (e.g. a pending
  // holder from a prior interrupted run). Defaults to purchaseAccountId.
  ledgerAccountId?: string;
};

export type NetFixture = {
  root: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
  handoffPath: string;
  statusPath: string;
  specRoot: string;
  offline: OfflineCloudflare;
  siteRoot: (siteId: string) => string;
  workerName: (siteId: string) => string;
  distHash: (siteId: string) => Promise<string>;
  buildRecordHash: (siteId: string) => Promise<string>;
  readLedger: () => Promise<NetworkLedgerLike>;
};

export type NetworkLedgerLike = {
  _schema_version: string;
  sites: { site_id: string; current_state: string; cf_hosting_label?: string; cf_account_id?: string; domain: { name: string; status: string } | null }[];
  phase_log: { phase: string; site_id: string | null; status: string; error: string | null; output_hash: string }[];
  update_cycles?: { cycle_id: string; sites: { site_id: string; state: string }[] }[];
};

export const siteDomain = (siteId: string): string => siteId + "." + ZONE;
export const workerNameFor = (siteId: string): string => NETWORK_ID + "-" + siteId;

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value, null, 2) + "\n");
};

const siteType = (index: number): string =>
  (["partner_business", "info_or_blog", "review_or_comparison", "local_qa"] as const)[index % 4];

export const setupNetwork = async (
  name: string,
  specs: SiteSpec[],
  controls: OfflineControls = { liveness: {}, kill_parent_after: null },
  options: { poolExtra?: { cf_hosting_label: string; account_id: string; account_id_env: string; api_token_env: string }[] } = {},
): Promise<NetFixture> => {
  const root = await mkdtemp(path.join(os.tmpdir(), "network-deploy-tests-" + name + "-"));
  fixtureRoots.push(root);
  const networkRoot = path.join(root, "network");
  const specRoot = path.join(root, ".spec");
  const configPath = path.join(networkRoot, "satellite-network-config.json");
  const ledgerPath = path.join(networkRoot, "ledger.json");
  const handoffPath = path.join(root, "handoff.json");
  const statusPath = path.join(networkRoot, "STATUS.html");

  const world: OfflineWorld = {
    account_id: "acc-1",
    zones: [{ name: ZONE, name_servers: ["a.ns.cloudflare.com", "b.ns.cloudflare.com"] }],
    workers: specs
      .filter((spec) => spec.deployedVersionId !== null)
      .map((spec) => ({ name: workerNameFor(spec.siteId), deployed_version_id: spec.deployedVersionId })),
  };
  // The spawned deploy binds CLAUDE_PROJECT_DIR to <root>/offline (see
  // runNetworkDeploy), so repoRoot() = that dir and pagesWranglerRoot
  // lands the stub at <root>/offline/.claude/tools/pages-wrangler.
  const offline = await installOfflineCloudflare(path.join(root, "offline"), world, controls, path.join(root, "offline", ".claude", "tools", "pages-wrangler"));

  const distHashes = new Map<string, string>();
  const buildHashes = new Map<string, string>();
  for (const spec of specs) {
    const siteRoot = path.join(networkRoot, spec.siteId);
    const dist = path.join(siteRoot, "07-build", "dist");
    await mkdir(dist, { recursive: true });
    const tag = spec.distTag ?? "v1";
    const siteUrl = "https://" + siteDomain(spec.siteId) + "/";
    await writeFile(path.join(dist, "index.html"),
      "<!doctype html><title>" + spec.siteId + " " + tag + "</title>"
      + '<link rel="canonical" href="' + siteUrl + '">'
      + '<meta property="og:url" content="' + siteUrl + '">'
      + "<p>" + spec.siteId + "</p>");
    await writeFile(path.join(dist, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "  <url><loc>" + siteUrl + "</loc></url>\n</urlset>\n");
    await writeJson(path.join(siteRoot, "01-persona", "persona.json"), { business_name: spec.siteId });
    const distHash = await treeHash(dist, []);
    distHashes.set(spec.siteId, distHash);
    buildHashes.set(spec.siteId, await writeBuildRecord(siteRoot, {
      _schema_version: "1.0.0",
      site_id: spec.siteId,
      renderer_version: "1.0.0",
      site_url: "https://" + siteDomain(spec.siteId),
      dist_tree_hash: distHash,
      input_hashes: await currentBuildInputHashes(siteRoot),
    }));
    if (spec.domainStatus !== "planned") {
      await writeJson(path.join(siteRoot, "08-domain", "purchase_log.json"), {
        domain: siteDomain(spec.siteId),
        cf_assigned_hosting_account_id: spec.purchaseAccountId ?? "acc-1",
        propagation_check: { all_resolved: true },
      });
    }
  }

  const resolveDeployedHash = (spec: SiteSpec): string =>
    spec.deployedDistHash === "current"
      ? (distHashes.get(spec.siteId) as string)
      : spec.deployedDistHash ?? sha256("old-dist-" + spec.siteId);
  const sites = specs.map((spec, index) => {
    const deployedHash = spec.deployedVersionId !== null ? resolveDeployedHash(spec) : H64;
    return {
      site_id: spec.siteId,
      site_type: siteType(index),
      current_state: spec.state,
      artifact_root: "seo/satellite-network/" + NETWORK_ID + "/" + spec.siteId,
      domain: { mode: "new", name: siteDomain(spec.siteId), status: spec.domainStatus },
      drip_state: "pending",
      drip_last_run_ts: null,
      last_updated_at: NOW,
      ...(spec.deployedVersionId === null && spec.ledgerAccountId === undefined ? {} : {
        cf_hosting_label: "pool-a",
        cf_account_id: spec.ledgerAccountId ?? spec.purchaseAccountId ?? "acc-1",
        cf_account_id_env: "CF_TEST_ACCOUNT_ID",
        cf_api_token_env: "CF_TEST_API_TOKEN",
        hosting_platform: "cloudflare_workers",
        cf_pages_project_name: null,
        cf_worker_name: workerNameFor(spec.siteId),
        _deployed_dist_tree_hash: deployedHash,
        live_url: "https://" + siteDomain(spec.siteId) + "/",
        deploy_log: path.join(networkRoot, spec.siteId, "09-deploy", "deploy_log.json"),
      }),
      ...(spec.state === "handed_off" ? { handed_off: true } : {}),
      ...(spec.state === "halted" ? { halt_reason: "fixture halt" } : {}),
    };
  });

  const phaseLog: object[] = [];
  for (const spec of specs) {
    phaseLog.push({
      phase: "site-render",
      site_id: spec.siteId,
      started_at: NOW,
      completed_at: NOW,
      status: "completed",
      input_hash: "",
      output_hash: distHashes.get(spec.siteId),
      deliverables: [],
      error: null,
    });
    if (spec.deployedVersionId !== null) {
      const deployedHash = resolveDeployedHash(spec);
      phaseLog.push({
        phase: "09-deploy",
        site_id: spec.siteId,
        started_at: NOW,
        completed_at: NOW,
        status: "completed",
        input_hash: "",
        output_hash: deployedHash,
        deliverables: [path.join(networkRoot, spec.siteId, "09-deploy", "deploy_log.json")],
        error: null,
      });
      await writeJson(path.join(networkRoot, spec.siteId, "09-deploy", "deploy_log.json"), {
        _schema_version: "1.1.0",
        _deploy_run_id: "deploy-prior-" + spec.siteId,
        _deployer_skill_version: "1.0.0",
        _wrangler_version: "4.54.0",
        _deploy_log_parser_version: "1.0.0",
        site_id: spec.siteId,
        network_id: NETWORK_ID,
        dry_run: false,
        cf_hosting_label: "pool-a",
        cf_account_id: spec.ledgerAccountId ?? spec.purchaseAccountId ?? "acc-1",
        cf_account_id_env: "CF_TEST_ACCOUNT_ID",
        cf_api_token_env: "CF_TEST_API_TOKEN",
        hosting_platform: "cloudflare_workers",
        cf_pages_project_name: null,
        cf_worker_name: workerNameFor(spec.siteId),
        _deployment_id: spec.deployedVersionId,
        cf_pages_preview_url: null,
        domain: siteDomain(spec.siteId),
        live_url: "https://" + siteDomain(spec.siteId) + "/",
        _deployed_dist_tree_hash: deployedHash,
        // A site deployed at an older dist has no record hash we can claim; only
        // sites deployed at the current dist (deployedDistHash set) bind it.
        _deployed_build_record_hash: spec.deployedDistHash === "current" ? buildHashes.get(spec.siteId) : null,
        deploy_at_planned: null,
        deploy_at_actual: NOW,
        quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
        liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://" + siteDomain(spec.siteId) + "/", title: spec.siteId, duration_seconds: 0 },
        wrangler_invocations: [],
        iso_timestamp: NOW,
      });
    }
  }

  const openSites = specs.filter((spec) => spec.openCycle !== undefined);
  const updateCycles = openSites.length === 0 ? [] : [{
    cycle_id: "cycle-1",
    opened_at: NOW,
    sites: openSites.map((spec) => ({
      site_id: spec.siteId,
      suggestions_sha256: sha256("suggestions-" + spec.siteId),
      ...(spec.openCycle === "none"
        ? { baseline: "none" }
        : {
            baseline_revision: sha256("baseline-rev-" + spec.siteId),
            baseline_dist_tree_hash: spec.openCycle === "same"
              ? distHashes.get(spec.siteId)
              : sha256("old-dist-" + spec.siteId),
          }),
      ideas: [],
      state: "open",
    })),
    gate_intent: null,
  }];

  await writeJson(ledgerPath, {
    _schema_version: "0.4.0",
    network_id: NETWORK_ID,
    config_hash: "fixture-config-hash",
    current_state: "deploying",
    created_at: NOW,
    updated_at: NOW,
    sites,
    phase_log: phaseLog,
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: updateCycles,
  });

  const config = JSON.parse(await readFile(CONTROL_CONFIG_PATH, "utf8")) as Record<string, unknown>;
  config.network_id = NETWORK_ID;
  config.sites = specs.map((spec, index) => ({
    site_id: spec.siteId,
    site_type: siteType(index),
    working_title: spec.siteId,
    persona_angle: spec.siteId + " fixture angle",
    target_city: "Tucson",
    target_keywords: [spec.siteId + " keyword"],
    domain: { mode: "new", preferred_name: siteDomain(spec.siteId) },
  }));
  config.infrastructure = {
    registrar: "cloudflare",
    hosting: "cloudflare_workers",
    rotation_strategy: "balanced",
    cf_hosting_pool: [
      {
        cf_hosting_label: "pool-a",
        account_id: "acc-1",
        account_id_env: "CF_TEST_ACCOUNT_ID",
        api_token_env: "CF_TEST_API_TOKEN",
      },
      ...(options.poolExtra ?? []),
    ],
    cf_deploy_rotation_strategy: "round_robin",
    cf_api_max_retries: 0,
    cf_api_initial_backoff_seconds: 0,
    cf_api_max_backoff_seconds: 1,
    cf_worker_name_template: "<network_id>-<site_id>",
    cf_workers_compatibility_date: "2026-06-14",
    liveness_check_timeout_seconds: 1,
    liveness_check_backoff_seconds: 0,
    liveness_check_attempts: 2,
    liveness_settle_timeout_sec: 5,
    cf_account_project_hard_limit: 25,
  };
  await writeJson(configPath, config);

  await writeJson(handoffPath, {
    $schema: "handoff-v1",
    id: "network-fixture-h1",
    inputs: {
      deploy_mode: "satellite-network",
      network_config_path: configPath,
      ledger_path: ledgerPath,
      network_root: networkRoot,
    },
    outputs: { log_path: path.join(root, "network-deploy.log") },
  });

  return {
    root,
    networkRoot,
    configPath,
    ledgerPath,
    handoffPath,
    statusPath,
    specRoot,
    offline,
    siteRoot: (siteId) => path.join(networkRoot, siteId),
    workerName: workerNameFor,
    distHash: async (siteId) => treeHash(path.join(networkRoot, siteId, "07-build", "dist"), []),
    buildRecordHash: async (siteId) => sha256(await readFile(path.join(networkRoot, siteId, "07-build", "build-record.json"), "utf8")),
    readLedger: async () => JSON.parse(await readFile(ledgerPath, "utf8")) as NetworkLedgerLike,
  };
};

export type RunResult = { exitCode: number; stdout: string; stderr: string };

export const runNetworkDeploy = async (fixture: NetFixture, extraEnv: Record<string, string> = {}): Promise<RunResult> => {
  const env: Record<string, string> = {
    ...process.env,
    // CLAUDE_PROJECT_DIR binds repoRoot() to the offline root, whose
    // .claude/tools/pages-wrangler/node_modules/.bin/wrangler holds the
    // fake. TAMDOMA_WRANGLER_ROOT is stripped first so the spawned run
    // always takes the default tool-folder branch; extraEnv callers may
    // still set PATH (a decoy dir proves the tool binary, not PATH, ran).
    CLAUDE_PROJECT_DIR: path.join(fixture.offline.bin_dir, ".."),
    TAMDOMA_TEST_SPEC_ROOT: fixture.specRoot,
    CF_TEST_ACCOUNT_ID: "acc-1",
    CF_TEST_API_TOKEN: "test-token",
    CF_TEST_ACCOUNT_ID_B: "acc-2",
    CF_TEST_API_TOKEN_B: "test-token-b",
    ...extraEnv,
  };
  delete env["TAMDOMA_WRANGLER_ROOT"];
  const proc = Bun.spawn({
    cmd: ["bun", "--preload", fixture.offline.preload_path, RUN_NETWORK_SCRIPT, fixture.handoffPath],
    cwd: REPO_ROOT,
    env,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
};

// Merge optional inputs (dry_run, skip_liveness_check, ...) into the fixture
// handoff; pass undefined to remove a key.
export const setHandoffInputs = async (fixture: NetFixture, inputs: Record<string, boolean | string | undefined>): Promise<void> => {
  const handoff = JSON.parse(await readFile(fixture.handoffPath, "utf8")) as { inputs: Record<string, unknown> };
  handoff.inputs = { ...handoff.inputs, ...inputs };
  await writeFile(fixture.handoffPath, JSON.stringify(handoff, null, 2) + "\n");
};

export { readOfflineCalls, readOfflineWorkers };
export type { OfflineCloudflare, OfflineControls };
