import { chmod, mkdir, rm, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { treeHash } from "../../scripts/libraries/dist-tree-hash";

export type Fixture = {
  root: string;
  siteRoot: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
  handoffPath: string;
  binDir: string;
};

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

export const createFixture = async (name: string, options: { dryRun?: boolean; skipLiveness?: boolean; state?: string; siteId?: string; strategy?: "round_robin" | "sticky"; hostingLabel?: string } = {}): Promise<Fixture> => {
  const siteId = options.siteId ?? "site-1";
  const root = path.join(".temp", "dev-cf-pages-deploy-tests", `${name}-${process.pid}-${Date.now()}`);
  const networkRoot = path.join(root, "network");
  const siteRoot = path.join(networkRoot, siteId);
  const dist = path.join(siteRoot, "07-build", "dist");
  const configPath = path.join(networkRoot, "config.json");
  const ledgerPath = path.join(networkRoot, "ledger.json");
  const handoffPath = path.join(root, "handoff.json");
  const binDir = path.join(root, "bin");
  await rm(root, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await writeFile(path.join(dist, "index.html"), "<!doctype html><title>ok</title>");
  await writeFile(path.join(dist, "_headers"), "/*\n  X-Robots-Tag: noindex\n");
  const distHash = await treeHash(dist);
  await writeJson(path.join(siteRoot, "07-build", "anonymizer-summary.json"), {
    _schema_version: "1.0.0",
    site_id: siteId,
    dom_shape_hash: "0".repeat(64),
    asset_dir_prefix: "_assets",
    class_hash_prefix: "abcd",
    inner_filename_count: 1,
    status: "ok",
  });
  await writeJson(path.join(siteRoot, "07-build", "anonymizer-report.json"), { output_dist_hash: distHash });
  await writeJson(path.join(siteRoot, "08-domain", "purchase_log.json"), {
    domain: `${siteId}.example.test`,
    cf_assigned_hosting_account_id: "acc-1",
    propagation_check: { all_resolved: true },
  });
  await writeJson(configPath, {
    network_id: "test-network-2026-q2",
    infrastructure: {
      cf_hosting_pool: [
        {
          cf_hosting_label: "pool-a",
          account_id: "acc-1",
          account_id_env: "CF_TEST_ACCOUNT_ID",
          api_token_env: "CF_TEST_API_TOKEN",
        },
        {
          cf_hosting_label: "pool-b",
          account_id: "acc-2",
          account_id_env: "CF_TEST_ACCOUNT_ID_B",
          api_token_env: "CF_TEST_API_TOKEN_B",
        },
      ],
      cf_deploy_rotation_strategy: options.strategy ?? "round_robin",
      cf_api_max_retries: 1,
      cf_api_initial_backoff_seconds: 1,
      cf_api_max_backoff_seconds: 1,
      cf_pages_project_name_template: "<network_id>-<site_id>",
      liveness_check_timeout_seconds: 1,
      liveness_check_backoff_seconds: 0,
      liveness_check_attempts: 2,
      liveness_settle_timeout_sec: 5,
      cf_account_project_hard_limit: 25,
      cf_worker_name_template: "<network_id>-<site_id>",
      cf_workers_compatibility_date: "2026-06-14",
    },
    per_site_overrides: [],
  });
  await writeJson(ledgerPath, {
    _schema_version: "0.3.0",
    network_id: "test-network-2026-q2",
    config_hash: "hash",
    current_state: "approved",
    created_at: "2026-05-09T00:00:00.000Z",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [
      {
        site_id: siteId,
        current_state: options.state ?? "built",
        site_type: "partner_business",
        artifact_root: `seo/satellite-network/test-network-2026-q2/${siteId}`,
        domain: { mode: "new", name: `${siteId}.example.test`, status: "configured" },
        drip_state: "pending",
        drip_last_run_ts: null,
        last_updated_at: "2026-05-09T00:00:00.000Z",
        ...(options.hostingLabel ? { cf_hosting_label: options.hostingLabel } : {}),
      },
    ],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
  });
  await writeJson(handoffPath, {
    $schema: "handoff-v1",
    objective: "Deploy one site",
    inputs: {
      deploy_mode: "satellite",
      site_id: siteId,
      site_root: siteRoot,
      network_root: networkRoot,
      network_config_path: configPath,
      ledger_path: ledgerPath,
      dry_run: options.dryRun === true,
      skip_liveness_check: options.skipLiveness === true,
    },
    outputs: {
      log_path: path.join(siteRoot, "09-deploy", "deploy.log"),
    },
  });
  await mkdir(binDir, { recursive: true });
  const shimPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "wrangler-shim.mjs");
  await writeFile(path.join(binDir, "wrangler.cmd"), `@echo off\r\nbun "${shimPath}" %*\r\n`);
  await writeFile(path.join(binDir, "wrangler"), `#!/usr/bin/env sh\nbun "${shimPath}" "$@"\n`);
  await chmod(path.join(binDir, "wrangler"), 0o755);
  return { root, siteRoot, networkRoot, configPath, ledgerPath, handoffPath, binDir };
};
