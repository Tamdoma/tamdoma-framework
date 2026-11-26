import { afterEach, expect } from "bun:test";
import { existsSync } from "fs";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { LEGACY_BUILD_PHASE } from "../../../_shared/libraries/build-record";
import { networkLedgerPath } from "../../../../workspaces/seo/satellite-network/lib/network-paths";
import { updateNetworkLedger, writeSiteState } from "../../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { buildRecordPath, currentBuildInputHashes, writeBuildRecord } from "../../../_shared/libraries/build-record";
import { treeHash } from "../../../_shared/libraries/tree-hash";
import { BUILD_REPORT_PATH, BUILD_SUMMARY_PATH } from "../../scripts/libraries/paths";
import type { SiteState } from "../../../../workspaces/seo/satellite-network/lib/site-state";

const fixtureRoots: string[] = [];
afterEach(async () => {
  for (const root of fixtureRoots.splice(0)) {
    await rm(root, { recursive: true, force: true });
    expect(existsSync(root)).toBe(false);
  }
});

// The fake wrangler lives at <fixture root>/.claude/tools/pages-wrangler/
// node_modules/.bin/wrangler, the path production resolves for the pages
// lane. Each fixture binds that tool root in-process via TAMDOMA_WRANGLER_ROOT
// (withFixtureWranglerRoot); spawned runs use CLAUDE_PROJECT_DIR instead,
// with repoRoot() feeding the default pagesWranglerRoot(repoRoot()) branch.
export const pagesWranglerToolDir = (root: string): string => path.join(root, ".claude", "tools", "pages-wrangler");

// A PATH holding bun and node but no wrangler anywhere; optional extra dirs
// (a planted decoy) are appended after the system dirs.
export const pathWithoutWrangler = (extraDirs: readonly string[] = []): string => {
  return ["/usr/bin", path.dirname(process.execPath), path.dirname(Bun.which("node") ?? "/usr/bin/node"), ...extraDirs]
    .filter((dir, index, dirs) => dirs.indexOf(dir) === index)
    .join(path.delimiter);
};

// A fake executable named <name> that drops a marker when run; the return is
// the directory to prepend on PATH.
export const plantDecoy = async (root: string, name: string): Promise<string> => {
  const decoyDir = path.join(root, "decoy-bin");
  await mkdir(decoyDir, { recursive: true });
  const decoy = path.join(decoyDir, name);
  const marker = path.join(root, `decoy-${name}-was-called`);
  await writeFile(decoy, `#!/usr/bin/env sh\necho decoy > "${marker}"\nexit 42\n`);
  await chmod(decoy, 0o755);
  return decoyDir;
};
export type WranglerStub =
  | { kind: "replay" }
  | { kind: "none" }
  | { kind: "static"; stdout: string; stderr?: string; exit?: number };

export type Fixture = {
  root: string;
  siteRoot: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
  handoffPath: string;
  binDir: string;
  wranglerCallsPath: string;
};

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

export const wranglerShimInvocation = (shimPath: string): { sh: string; cmd: string } => ({ sh: `"${process.execPath}" "${shimPath}" "$@"`, cmd: `"${process.execPath}" "${shimPath}" %*` });

export const createFixture = async (name: string, options: { dryRun?: boolean; skipLiveness?: boolean; state?: SiteState; siteId?: string; strategy?: "round_robin" | "sticky"; hostingLabel?: string; wrangler?: WranglerStub } = {}): Promise<Fixture> => {
  const siteId = options.siteId ?? "site-1";
  const networkId = "test-network-2026-q2";
  const root = await mkdtemp(path.join(os.tmpdir(), `dev-cf-pages-deploy-${name}-`));
  fixtureRoots.push(root);
  const networkRoot = path.join(root, "network");
  const siteRoot = path.join(networkRoot, siteId);
  const dist = path.join(siteRoot, "07-build", "dist");
  const configPath = path.join(networkRoot, "config.json");
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(root, ".spec");
  const ledgerPath = networkLedgerPath(networkId);
  const handoffPath = path.join(root, "handoff.json");
  const binDir = path.join(pagesWranglerToolDir(root), "node_modules", ".bin");
  const wranglerCallsPath = path.join(root, "wrangler-calls.log");
  await mkdir(path.join(dist, "_astro"), { recursive: true });
  await writeFile(path.join(dist, "index.html"), [
    "<!doctype html>",
    "<html><head>",
    "<meta name=\"generator\" content=\"Astro v5\">",
    "<style>.inline-only{letter-spacing:0}</style>",
    "<link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\">",
    "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\"}</script>",
    `<link rel="canonical" href="https://${siteId}.example.test/">`,
    `<meta property="og:url" content="https://${siteId}.example.test/">`,
    "</head><body data-astro-cid-a=\"x\">",
    "<main data-role=\"service-grid\"><section class=\"bg-red flex card\">Hello</section><section class=\"text-blue grid inline-only sm:bg-red w-[10px]\">World</section></main>",
    "<svg class=\"icon text-blue\"><style>.icon{display:block}</style></svg>",
    "<script src=\"/_astro/app.abc123.js\"></script>",
    "</body></html>",
  ].join(""));
  await writeFile(path.join(dist, "_astro", "style.abc123.css"), ".bg-red{color:red}.flex{display:flex}.card:hover{color:blue}.text-blue,.grid{display:grid}.icon{width:1rem}@media (min-width: 640px){.sm\\:bg-red{color:red}}@supports (display:grid){.w-\\[10px\\]{width:10px}}");
  await writeFile(path.join(dist, "_astro", "app.abc123.js"), "document.body.classList.add(\"bg-red\"); document.body.className = \"flex card\"; document.body.setAttribute(\"class\", \"text-blue grid\");");
  await writeFile(
    path.join(dist, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + `  <url><loc>https://${siteId}.example.test/</loc></url>\n</urlset>\n`,
  );
  const distHash = await treeHash(dist, []);
  await writeJson(path.join(siteRoot, BUILD_SUMMARY_PATH), { status: "ok" });
  await writeJson(path.join(siteRoot, BUILD_REPORT_PATH), { output_dist_hash: distHash });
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
        phase: LEGACY_BUILD_PHASE,
        site_id: siteId,
        started_at: "2026-05-09T00:00:00.000Z",
        completed_at: "2026-05-09T00:00:01.000Z",
        status: "completed",
        input_hash: "",
        output_hash: distHash,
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
    id: "site-fixture-h1",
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
  const stub = options.wrangler ?? { kind: "replay" };
  if (stub.kind !== "none") {
    // Satellite and pitch sites are always new Workers: the first-deploy
    // case unless the test overrides WRANGLER_REPLAY_CASE. Every argv is
    // logged so tests prove this binary, not a PATH wrangler, ran.
    const body = stub.kind === "static"
      ? `printf '%s' ${JSON.stringify(stub.stdout)}\nprintf '%s' ${JSON.stringify(stub.stderr ?? "")} >&2\nexit ${stub.exit ?? 0}`
      : `WRANGLER_REPLAY_CASE="\${WRANGLER_REPLAY_CASE:-p1-deploy-first}" ${wranglerShimInvocation(shimPath).sh}`;
    await writeFile(path.join(binDir, "wrangler.cmd"), `@echo off\r\necho %* >> "${wranglerCallsPath}"\r\n${wranglerShimInvocation(shimPath).cmd}\r\n`);
    const shimWrapperPath = path.join(binDir, "wrangler");
    await writeFile(shimWrapperPath, `#!/usr/bin/env sh\necho "$@" >> "${wranglerCallsPath}"\n${body}\n`);
    await chmod(shimWrapperPath, 0o755);
  }
  return { root, siteRoot, networkRoot, configPath, ledgerPath, handoffPath, binDir, wranglerCallsPath };
};

// Production resolves the pages wrangler through wranglerRoot():
// TAMDOMA_WRANGLER_ROOT is returned as-is, so an in-process run binds the
// fixture's tool root for its duration only. repoRoot() itself keeps the
// real root: canonical "/<repo-rel>" handoff inputs resolve through it.
export const withFixtureWranglerRoot = async <T>(fixture: { root: string }, run: () => Promise<T>): Promise<T> => {
  const previous = process.env.TAMDOMA_WRANGLER_ROOT;
  process.env.TAMDOMA_WRANGLER_ROOT = pagesWranglerToolDir(fixture.root);
  try {
    return await run();
  } finally {
    if (previous === undefined) {
      delete process.env.TAMDOMA_WRANGLER_ROOT;
    } else {
      process.env.TAMDOMA_WRANGLER_ROOT = previous;
    }
  }
};

export type ShutdownFixture = {
  root: string;
  siteRoot: string;
  deployLogPath: string;
  handoffPath: string;
  binDir: string;
  outputLogPath: string;
  wranglerCallsPath: string;
  wranglerConfigPath: string;
};

// Shutdown fixture: a deployed site's dist with one client anchor, a complete
// deploy receipt and a link-removal-only handoff. No ledger is written; the
// receipt is the source of truth. `receiptAccountId` sets cf_account_id to a
// value that can differ from the env-resolved account (CF_TEST_ACCOUNT_ID).
export const createShutdownFixture = async (name: string, options: { receiptAccountId?: string; dryRun?: boolean; logWranglerCalls?: boolean } = {}): Promise<ShutdownFixture> => {
  const root = await mkdtemp(path.join(os.tmpdir(), `dev-cf-pages-deploy-shutdown-${name}-`));
  fixtureRoots.push(root);
  const siteRoot = path.join(root, "network", "site-1");
  const dist = path.join(siteRoot, "07-build", "dist");
  const handoffPath = path.join(root, "shutdown-handoff.json");
  const outputLogPath = path.join(root, "shutdown.log");
  const binDir = path.join(pagesWranglerToolDir(root), "node_modules", ".bin");
  const wranglerCallsPath = path.join(root, "wrangler-calls.log");
  const wranglerConfigPath = path.join(root, "wrangler-config.jsonc");
  await mkdir(dist, { recursive: true });
  await writeFile(path.join(dist, "index.html"), '<!doctype html><title>site-1</title><link rel="canonical" href="https://site-1.example.test/"><a href="https://client.example.test/">Client</a>');
  const distHash = await treeHash(dist, []);
  const deployLogPath = path.join(siteRoot, "09-deploy", "deploy_log.json");
  await writeJson(deployLogPath, {
    _schema_version: "1.1.0",
    _deploy_run_id: "deploy-prior-site-1",
    _deployer_skill_version: "1.0.0",
    _wrangler_version: "4.54.0",
    _deploy_log_parser_version: "1.0.0",
    site_id: "site-1",
    network_id: "test-network-2026-q2",
    dry_run: false,
    cf_hosting_label: "pool-a",
    cf_account_id: options.receiptAccountId ?? "acc-1",
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
    hosting_platform: "cloudflare_workers",
    cf_pages_project_name: null,
    cf_worker_name: "test-network-2026-q2-site-1",
    _deployment_id: "dep-1",
    cf_pages_preview_url: null,
    domain: "site-1.example.test",
    live_url: "https://site-1.example.test/",
    _deployed_dist_tree_hash: distHash,
    deploy_at_planned: null,
    deploy_at_actual: "2026-05-09T00:00:00.000Z",
    quota_check: { project_count: 1, hard_limit: 25, warn_threshold_pct: 80, warning: null },
    liveness_check: { skipped: false, attempts: 1, status_code: 200, url: "https://site-1.example.test/", title: "site-1", duration_seconds: 0 },
    url_smoke: { skipped: false, urls_checked: 1, duration_seconds: 0 },
    wrangler_invocations: [],
    iso_timestamp: "2026-05-09T00:00:00.000Z",
  });
  await writeJson(handoffPath, {
    $schema: "handoff-v1",
    id: "site-fixture-h2",
    inputs: {
      mode: "link-removal-only",
      site_id: "site-1",
      site_root: siteRoot,
      deploy_log_path: deployLogPath,
      dry_run: options.dryRun === true,
      routes: [{
        slug: "home",
        route_path: "/",
        dist_file: "index.html",
        live_url: "https://site-1.example.test/",
        client_links: [{ url: "https://client.example.test/", anchor_text: "Client", position: "body" }],
      }],
    },
    outputs: { log_path: outputLogPath },
  });
  await mkdir(binDir, { recursive: true });
  const shimPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "wrangler-shim.mjs");
  await writeFile(path.join(binDir, "wrangler.cmd"), `@echo off\r\nif not defined WRANGLER_REPLAY_CASE set WRANGLER_REPLAY_CASE=p1-deploy-existing\r\n${wranglerShimInvocation(shimPath).cmd}\r\n`);
  const shimWrapperPath = path.join(binDir, "wrangler");
  // The shutdown Worker already exists: the existing-deploy case unless the
  // test overrides WRANGLER_REPLAY_CASE. When logWranglerCalls is set the
  // wrapper records every argv (including the direct `--version` spawn that
  // bypasses the runner's invocation list).
  // Capture the generated --config payload so tests assert the real assets
  // fields shutdown hands to wrangler (the work dir is removed on exit).
  const captureBody = `(while [ $# -gt 0 ]; do\nif [ "$1" = "--config" ] && [ -n "$2" ]; then cp "$2" "${wranglerConfigPath}"; shift; fi\nshift\ndone)\n`;
  const wrapperBody = (options.logWranglerCalls === true
    ? `echo "$@" >> "${wranglerCallsPath}"\n` : "")
    + captureBody
    + `WRANGLER_REPLAY_CASE="\${WRANGLER_REPLAY_CASE:-p1-deploy-existing}" ${wranglerShimInvocation(shimPath).sh}`;
  await writeFile(shimWrapperPath, `#!/usr/bin/env sh\n${wrapperBody}\n`);
  await chmod(shimWrapperPath, 0o755);
  return { root, siteRoot, deployLogPath, handoffPath, binDir, outputLogPath, wranglerCallsPath, wranglerConfigPath };
};

// Renderer-contract (ledger 0.4.0) fixture: a real build record over the dist
// tree and a completed site-render receipt replace the 0.3.0 build artifacts.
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
