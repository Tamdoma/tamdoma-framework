import { chmod, mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { NetworkConfig } from "../../../dev-anonymize-dom/libraries/contracts";
import { runPipelineFromParts } from "../../../dev-anonymize-dom/scripts/run-pipeline";
import { networkLedgerPath } from "../../../../workspaces/seo/satellite-network/lib/network-paths";
import { updateNetworkLedger, writeSiteState } from "../../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { buildRecordPath, currentBuildInputHashes, writeBuildRecord } from "../../../_shared/libraries/build-record";
import { treeHash } from "../../../_shared/libraries/tree-hash";
import type { SiteState } from "../../../../workspaces/seo/satellite-network/lib/site-state";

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

export const createFixture = async (name: string, options: { dryRun?: boolean; skipLiveness?: boolean; state?: SiteState; siteId?: string; strategy?: "round_robin" | "sticky"; hostingLabel?: string } = {}): Promise<Fixture> => {
  const siteId = options.siteId ?? "site-1";
  const networkId = "test-network-2026-q2";
  const root = path.join(".temp", "dev-cf-pages-deploy-tests", `${name}-${process.pid}-${Date.now()}`);
  const networkRoot = path.join(root, "network");
  const siteRoot = path.join(networkRoot, siteId);
  const dist = path.join(siteRoot, "07-build", "dist");
  const configPath = path.join(networkRoot, "config.json");
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, ".spec");
  const ledgerPath = networkLedgerPath(networkId);
  const handoffPath = path.join(root, "handoff.json");
  const binDir = path.resolve(root, "bin");
  await rm(root, { recursive: true, force: true });
  await mkdir(path.join(dist, "_astro"), { recursive: true });
  await writeFile(path.join(dist, "index.html"), [
    "<!doctype html>",
    "<html><head>",
    "<meta name=\"generator\" content=\"Astro v5\">",
    "<style>.inline-only{letter-spacing:0}</style>",
    "<link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\">",
    "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\"}</script>",
    "</head><body data-astro-cid-a=\"x\">",
    "<main data-role=\"service-grid\"><section class=\"bg-red flex card\">Hello</section><section class=\"text-blue grid inline-only sm:bg-red w-[10px]\">World</section></main>",
    "<svg class=\"icon text-blue\"><style>.icon{display:block}</style></svg>",
    "<script src=\"/_astro/app.abc123.js\"></script>",
    "</body></html>",
  ].join(""));
  await writeFile(path.join(dist, "_astro", "style.abc123.css"), ".bg-red{color:red}.flex{display:flex}.card:hover{color:blue}.text-blue,.grid{display:grid}.icon{width:1rem}@media (min-width: 640px){.sm\\:bg-red{color:red}}@supports (display:grid){.w-\\[10px\\]{width:10px}}");
  await writeFile(path.join(dist, "_astro", "app.abc123.js"), "document.body.classList.add(\"bg-red\"); document.body.className = \"flex card\"; document.body.setAttribute(\"class\", \"text-blue grid\");");
  const anonymizerConfig: NetworkConfig = {
    structural_similarity_threshold: 0.6,
    class_hash_length: 8,
    asset_dir_prefix_format: "_a-<site-hash>",
    reversibility_map_emit: false,
    dom_permutation_enabled: false,
    network_filename_ledger_path: path.join(root, "filename-ledger.json"),
    idempotency_exclusion_extra: [],
  };
  await runPipelineFromParts(dist, `seed-${siteId}`, anonymizerConfig, siteId);
  const report = JSON.parse(await readFile(path.join(siteRoot, "07-build", "anonymizer-report.json"), "utf8")) as { output_dist_hash: string };
  await writeJson(path.join(siteRoot, "08-domain", "purchase_log.json"), {
    domain: `${siteId}.example.test`,
    cf_assigned_hosting_account_id: "acc-1",
    propagation_check: { all_resolved: true },
  });
  await writeJson(configPath, {
    network_id: networkId,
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
      liveness_check_required: true,
      cf_account_project_hard_limit: 25,
      cf_worker_name_template: "<network_id>-<site_id>",
      cf_workers_compatibility_date: "2026-06-14",
    },
    per_site_overrides: [],
  });
  await writeJson(ledgerPath, {
    _schema_version: "0.3.0",
    network_id: networkId,
    config_hash: "hash",
    current_state: "approved",
    created_at: "2026-05-09T00:00:00.000Z",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [
      {
        site_id: siteId,
        current_state: "planned",
        site_type: "partner_business",
        artifact_root: `seo/satellite-network/test-network-2026-q2/${siteId}`,
        domain: { mode: "new", name: `${siteId}.example.test`, status: "configured" },
        drip_state: "pending",
        drip_last_run_ts: null,
        last_updated_at: "2026-05-09T00:00:00.000Z",
        ...(options.hostingLabel ? { cf_hosting_label: options.hostingLabel } : {}),
      },
    ],
    phase_log: [
      {
        phase: "per-site-dom-anonymize",
        site_id: siteId,
        started_at: "2026-05-09T00:00:00.000Z",
        completed_at: "2026-05-09T00:00:01.000Z",
        status: "completed",
        input_hash: "",
        output_hash: report.output_dist_hash,
        deliverables: [],
        error: null,
      },
    ],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: [],
  });
  const targetState = options.state ?? "domain_ready";
  const advanceChain: SiteState[] = ["built", "audited", "domain_ready", "deploying"];
  if (targetState !== "planned" && !advanceChain.includes(targetState)) {
    throw new Error(`fixture cannot reach site state: ${targetState}`);
  }
  for (const state of advanceChain.slice(0, advanceChain.indexOf(targetState) + 1)) {
    await writeSiteState(networkId, siteId, state);
  }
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
  const shimWrapperPath = path.join(binDir, "wrangler");
  await writeFile(shimWrapperPath, `#!/usr/bin/env sh\nbun "${shimPath}" "$@"\n`);
  await chmod(shimWrapperPath, 0o755);
  return { root, siteRoot, networkRoot, configPath, ledgerPath, handoffPath, binDir };
};

// Renderer-contract (ledger 0.4.0) fixture: a real build record over the dist
// tree and a completed site-render receipt replace the anonymizer artifacts.
export const createRendererFixture = async (name: string, options: Parameters<typeof createFixture>[1] = {}): Promise<Fixture> => {
  const fixture = await createFixture(name, options);
  const siteId = options.siteId ?? "site-1";
  const dist = path.join(fixture.siteRoot, "07-build", "dist");
  const record = {
    _schema_version: "1.0.0" as const,
    site_id: siteId,
    renderer_version: "1.0.0",
    site_url: `https://${siteId}.example.test`,
    dist_tree_hash: await treeHash(dist, []),
    input_hashes: await currentBuildInputHashes(fixture.siteRoot),
    built_at: "2026-05-09T00:00:00.000Z",
  };
  await writeBuildRecord(fixture.siteRoot, record);
  const ledger = JSON.parse(await readFile(fixture.ledgerPath, "utf8")) as Record<string, unknown>;
  ledger._schema_version = "0.4.0";
  ledger.phase_log = [
    {
      phase: "site-render",
      site_id: siteId,
      started_at: "2026-05-09T00:00:00.000Z",
      completed_at: "2026-05-09T00:00:01.000Z",
      status: "completed",
      input_hash: "",
      output_hash: record.dist_tree_hash,
      deliverables: [buildRecordPath(fixture.siteRoot)],
      error: null,
    },
  ];
  await writeJson(fixture.ledgerPath, ledger);
  // updateNetworkLedger validates the flipped 0.4.0 document on write.
  await updateNetworkLedger(fixture.ledgerPath, (current) => current);
  return fixture;
};
