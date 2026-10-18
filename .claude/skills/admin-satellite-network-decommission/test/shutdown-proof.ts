#!/usr/bin/env bun

// D12 offline shutdown proof: runs both ledger-contract fixtures through the real
// teardown entry and the real deploy run-per-site entry with real parsers, then
// covers the four negative cases. No deployer override is set; only the external
// boundary connectors are mocked. Every step runs; the final line names each
// failure. Importing this module only exposes steps + runSteps (import.meta.main).

import { cp, mkdir, mkdtemp, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import path from "node:path";
import { runTeardown, TeardownHalt } from "../scripts/teardown-core";
import { resolveShutdownRoutes, ShutdownResolvedRoute } from "../scripts/link-resolution";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { runPerNetwork } from "../../cast-satellite-status-report/scripts/run-per-network";
import { gatherNetworkState } from "../../cast-satellite-status-report/scripts/gather-network-state";
import type { StatusHandoff } from "../../cast-satellite-status-report/scripts/lib/state-types";

const FIXTURE_NOW = "2026-05-09T12:00:00.000Z";
const COOLDOWN_DAYS = 30;

interface SiteConfigEntry {
  readonly site_id: string;
}

interface LedgerState {
  readonly network_id: string;
  readonly tear_down_state: string;
  readonly stage_2_ready_at?: string;
  readonly tear_down_archive_path?: string;
  readonly sites?: readonly { site_id: string }[];
}

interface Receipt {
  readonly _deployed_dist_tree_hash: string;
  readonly _deployed_build_record_hash?: string | null;
  readonly _deployment_id?: string | null;
  readonly cf_hosting_label: string;
  readonly cf_account_id: string;
  readonly cf_account_id_env: string;
  readonly cf_api_token_env: string;
  readonly hosting_platform: string;
  readonly cf_pages_project_name: string | null;
  readonly cf_worker_name: string | null;
  readonly domain: string;
  readonly live_url: string;
  readonly link_removed?: boolean;
  readonly link_removed_at?: string | null;
  readonly dry_run?: boolean;
}

interface DeployErrorFile {
  readonly error_code: string;
}

interface SitePreRun {
  readonly siteId: string;
  readonly distHash: string;
  readonly contentHash: string | null;
  readonly personaHash: string | null;
  readonly receipt: Receipt;
}

interface RunDirs {
  readonly root: string;
  readonly networkRoot: string;
  readonly archiveRoot: string;
  readonly logPath: string;
  readonly tmpRoot: string;
}

const repoRoot = process.cwd();
const fixtureBase = path.join(repoRoot, ".claude", "skills", "admin-satellite-network-decommission", "test", "fixtures");
const peerMockRoot = path.join(fixtureBase, "peer-skill-mocks");
const runPerSiteEntry = path.join(repoRoot, ".claude", "skills", "dev-cf-pages-deploy", "scripts", "run-per-site.ts");
// Expected resolved routes per site for networks whose 0.2.0 plans scope the
// shutdown to placement targets. Sites absent from the map resolve every page.
const EXPECTED_ROUTE_SLUGS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  "shutdown-proof-v2-2026-q2": {
    "site-1": ["home", "services", "contact", "new-article"],
    "site-2": ["home"],
    "site-3": ["best-drain-cleaners"],
  },
};

const fixtures: readonly { readonly name: string; readonly source: string }[] = [
  { name: "teardown-fixture-0-4-0", source: path.join(fixtureBase, "teardown-fixture") },
  { name: "network-0-3-0", source: path.join(fixtureBase, "shutdown-proof", "network-0-3-0") },
  { name: "network-0-2-0", source: path.join(fixtureBase, "shutdown-proof", "network-0-2-0") },
];

let proofRoot = "";
let currentStep = "init";

const check = (name: string, condition: boolean, evidence: Record<string, unknown>): void => {
  if (!condition) {
    throw new Error(`${currentStep}.${name}: ${JSON.stringify(evidence)}`);
  }
};

const readJson = async <T>(filePath: string): Promise<T> =>
  JSON.parse(await readFile(filePath, "utf8")) as T;

const writeJson = async (filePath: string, value: object): Promise<void> =>
  writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);

const hashOrNull = async (dirPath: string): Promise<string | null> =>
  stat(dirPath).then((value) => (value.isDirectory() ? treeHash(dirPath, []) : null), () => null);

const readLedgerState = async (networkRoot: string): Promise<LedgerState> =>
  readJson<LedgerState>(path.join(networkRoot, "ledger.json"));

const writeLedgerState = async (networkRoot: string, patch: Record<string, unknown>): Promise<void> => {
  const ledgerPath = path.join(networkRoot, "ledger.json");
  const ledger = JSON.parse(await readFile(ledgerPath, "utf8")) as Record<string, unknown>;
  await writeJson(ledgerPath, { ...ledger, ...patch });
};

// Criterion 3 probes: the real status entry point against the same fixture
// the teardown ran on. config/ledger/site paths are logged so the proof names
// what each reader resolved; the status site root is asserted to equal
// teardown's <network_root>/sites/<id>.
const statusHandoff = (networkRoot: string): StatusHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "per-network",
    network_id: "status-refresh",
    network_root: networkRoot,
    frozen_time_iso: FIXTURE_NOW,
  },
  outputs: {
    output_path: path.join(networkRoot, "STATUS.html"),
    log_path: path.join(networkRoot, "status-refresh.log.json"),
  },
});

const LIFECYCLE_RECOMMENDATIONS = [
  "Resolve halt reason",
  "Review audit failure",
  "Deploy site",
  "Monitor maintenance cadence",
] as const;

const assertStatus = async (
  dirs: RunDirs,
  ids: readonly string[],
  opts: { expected: string | null; suppression: boolean },
): Promise<void> => {
  const ledger = await readLedgerState(dirs.networkRoot);
  const configPath = path.join(dirs.networkRoot, "network-config.json");
  const ledgerPath = path.join(dirs.networkRoot, "ledger.json");
  console.log(`status.paths config=${configPath} ledger=${ledgerPath} sites=${ids.map((id) => path.join(dirs.networkRoot, "sites", id)).join(",")}`);
  const handoff = statusHandoff(dirs.networkRoot);
  const state = gatherNetworkState(handoff);
  check("status.teardown-field", state.teardown === (ledger.tear_down_state ?? null), {
    ledger: ledger.tear_down_state, gathered: state.teardown,
  });
  for (const site of state.sites) {
    check(`status.${site.site_id}.shared-site-root`, site.artifact_root === path.join(dirs.networkRoot, "sites", site.site_id), {
      site_id: site.site_id, resolved: site.artifact_root, teardown: path.join(dirs.networkRoot, "sites", site.site_id),
    });
  }
  const result = runPerNetwork(handoff);
  check("status.written", result.written, { result });
  const html = await readFile(path.join(dirs.networkRoot, "STATUS.html"), "utf8");
  check("status.names-network", html.includes(ledger.network_id), { network_id: ledger.network_id });
  if (opts.expected === null) {
    check("status.no-teardown-value", !html.includes("Teardown: stage_1_running") && !html.includes("Teardown: cooldown"), { expected: opts.expected });
  } else {
    check("status.teardown-shown", html.includes(`Teardown: ${opts.expected}`), { expected: opts.expected });
  }
  if (opts.suppression) {
    for (const needle of LIFECYCLE_RECOMMENDATIONS) {
      check(`status.suppresses.${needle}`, !html.includes(needle), { expected: opts.expected, needle });
    }
    check("status.teardown-recommendation", html.includes(`Teardown ${opts.expected}`), { expected: opts.expected });
  }
};

const receiptPath = (networkRoot: string, siteId: string): string =>
  path.join(networkRoot, "sites", siteId, "09-deploy", "deploy_log.json");

const siteIds = async (networkRoot: string): Promise<readonly string[]> => {
  const config = await readJson<{ sites: readonly SiteConfigEntry[] }>(path.join(networkRoot, "network-config.json"));
  return config.sites.map((site) => site.site_id);
};

const prepareRun = async (name: string, fixtureSource: string): Promise<RunDirs> => {
  const root = path.join(proofRoot, name);
  const networkRoot = path.join(root, "network");
  const archiveRoot = path.join(root, "archives");
  const tmpRoot = path.join(root, "tmp");
  await cp(fixtureSource, networkRoot, { recursive: true });
  await mkdir(archiveRoot, { recursive: true });
  await mkdir(tmpRoot, { recursive: true });
  return { root, networkRoot, archiveRoot, logPath: path.join(root, "framework-log.md"), tmpRoot };
};

const writeTeardownHandoff = async (dirs: RunDirs, name: string, inputs: Record<string, unknown>): Promise<string> => {
  const filePath = path.join(dirs.root, `handoff-${name}.json`);
  await writeJson(filePath, {
    $schema: "handoff-v1",
    inputs: { network_root: dirs.networkRoot, archive_root: dirs.archiveRoot, ...inputs },
    outputs: { log_path: dirs.logPath },
  });
  return filePath;
};

const teardownWithTmp = async (dirs: RunDirs, name: string, inputs: Record<string, unknown>): Promise<void> => {
  process.env.TMPDIR = dirs.tmpRoot;
  try {
    await runTeardown(await writeTeardownHandoff(dirs, name, inputs));
  } finally {
    process.env.TMPDIR = path.join(proofRoot, "tmp");
  }
};

const expectHalt = async (name: string, code: string, run: () => Promise<void>): Promise<void> => {
  try {
    await run();
  } catch (error) {
    check(`${name}.halt-code`, error instanceof TeardownHalt && error.code === code, {
      expected: code,
      actual: error instanceof TeardownHalt ? error.code : String(error),
    });
    return;
  }
  check(`${name}.halted`, false, { expected: code, actual: "no error" });
};

const stripTags = (html: string): string => html.replace(/<[^>]*>/g, "");

const anchorHrefs = (html: string): readonly string[] =>
  Array.from(html.matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)).map((match) => match[1] ?? match[2] ?? "");

const snapshotPreRun = async (dirs: RunDirs, ids: readonly string[]): Promise<readonly SitePreRun[]> =>
  Promise.all(ids.map(async (siteId) => ({
    siteId,
    distHash: await treeHash(path.join(dirs.networkRoot, "sites", siteId, "07-build", "dist"), []),
    contentHash: await hashOrNull(path.join(dirs.networkRoot, "sites", siteId, "04-content")),
    personaHash: await hashOrNull(path.join(dirs.networkRoot, "sites", siteId, "01-persona")),
    receipt: await readJson<Receipt>(receiptPath(dirs.networkRoot, siteId)),
  })));

const workCopies = async (dirs: RunDirs, siteId: string): Promise<readonly string[]> => {
  const entries = await readdir(dirs.tmpRoot, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && entry.name.startsWith(`shutdown-${siteId}-`))
    .map((entry) => path.join(dirs.tmpRoot, entry.name))
    .sort();
};

const isoInstant = (value: unknown): boolean =>
  typeof value === "string" && Number.isNaN(new Date(value).getTime()) === false;

const assertStage1Site = async (dirs: RunDirs, pre: SitePreRun): Promise<readonly ShutdownResolvedRoute[]> => {
  const siteRoot = path.join(dirs.networkRoot, "sites", pre.siteId);
  const resolved = await resolveShutdownRoutes(siteRoot, receiptPath(dirs.networkRoot, pre.siteId));
  check(`${pre.siteId}.routes-resolved`, resolved.ok, { site_id: pre.siteId, resolution: resolved.ok === false ? resolved : "ok" });
  if (!resolved.ok) return [];
  const networkId = (await readJson<{ network_id: string }>(path.join(dirs.networkRoot, "network-config.json"))).network_id;
  const expectedSlugs = EXPECTED_ROUTE_SLUGS[networkId]?.[pre.siteId];
  if (expectedSlugs !== undefined) {
    check(`${pre.siteId}.placement-scoped-routes`, resolved.routes.length === expectedSlugs.length && expectedSlugs.every((slug, index) => resolved.routes[index].slug === slug), {
      site_id: pre.siteId,
      expected: expectedSlugs,
      actual: resolved.routes.map((route) => route.slug),
    });
  }
  const clientUrls = new Set(resolved.routes.flatMap((route) => route.client_links.map((link) => link.url)));

  const copies = await workCopies(dirs, pre.siteId);
  check(`${pre.siteId}.one-work-copy`, copies.length === 1, { site_id: pre.siteId, copies });
  const workDist = path.join(copies[0], "dist");
  const postReceipt = await readJson<Receipt>(receiptPath(dirs.networkRoot, pre.siteId));
  check(`${pre.siteId}.work-copy-hash-equals-receipt`, (await treeHash(workDist, [])) === postReceipt._deployed_dist_tree_hash, {
    site_id: pre.siteId,
    receipt_hash: postReceipt._deployed_dist_tree_hash,
  });

  for (const route of resolved.routes) {
    const original = await readFile(path.join(siteRoot, "07-build", "dist", route.dist_file), "utf8");
    const edited = await readFile(path.join(workDist, route.dist_file), "utf8");
    const originalHrefs = anchorHrefs(original);
    const editedHrefs = anchorHrefs(edited);
    const dilutors = originalHrefs.filter((href) => !clientUrls.has(href));
    check(`${pre.siteId}.${route.slug}.dilutor-present-source`, dilutors.length > 0, { site_id: pre.siteId, slug: route.slug, hrefs: originalHrefs });
    check(`${pre.siteId}.${route.slug}.client-hrefs-absent`, route.client_links.every((link) => edited.includes(link.url) === false), {
      site_id: pre.siteId, slug: route.slug, urls: route.client_links.map((link) => link.url),
    });
    check(`${pre.siteId}.${route.slug}.anchor-text-kept`, route.client_links.every((link) => edited.includes(link.anchor_text)), {
      site_id: pre.siteId, slug: route.slug, texts: route.client_links.map((link) => link.anchor_text),
    });
    check(`${pre.siteId}.${route.slug}.tag-stripped-equal`, stripTags(original) === stripTags(edited), { site_id: pre.siteId, slug: route.slug, dist_file: route.dist_file });
    check(`${pre.siteId}.${route.slug}.dilutor-survives`, dilutors.every((href) => editedHrefs.includes(href)), {
      site_id: pre.siteId, slug: route.slug, dilutors, edited_hrefs: editedHrefs,
    });
  }

  check(`${pre.siteId}.source-dist-untouched`, (await treeHash(path.join(siteRoot, "07-build", "dist"), [])) === pre.distHash, { site_id: pre.siteId });
  if (pre.contentHash !== null) {
    check(`${pre.siteId}.content-untouched`, (await treeHash(path.join(siteRoot, "04-content"), [])) === pre.contentHash, { site_id: pre.siteId });
  }
  if (pre.personaHash !== null) {
    check(`${pre.siteId}.persona-untouched`, (await treeHash(path.join(siteRoot, "01-persona"), [])) === pre.personaHash, { site_id: pre.siteId });
  }

  const preserved: readonly (keyof Receipt)[] = [
    "cf_hosting_label", "cf_account_id", "cf_account_id_env", "cf_api_token_env",
    "hosting_platform", "cf_pages_project_name", "cf_worker_name", "domain", "live_url",
  ];
  for (const field of preserved) {
    check(`${pre.siteId}.receipt-preserves-${String(field)}`, postReceipt[field] === pre.receipt[field], {
      site_id: pre.siteId, field, expected: pre.receipt[field], actual: postReceipt[field],
    });
  }
  check(`${pre.siteId}.build-record-hash-preserved`, postReceipt._deployed_build_record_hash === pre.receipt._deployed_build_record_hash, {
    site_id: pre.siteId, expected: pre.receipt._deployed_build_record_hash, actual: postReceipt._deployed_build_record_hash,
  });
  check(`${pre.siteId}.link-removed-flag`, postReceipt.link_removed === true, { site_id: pre.siteId });
  check(`${pre.siteId}.link-removed-at-parsable`, isoInstant(postReceipt.link_removed_at), { site_id: pre.siteId, actual: postReceipt.link_removed_at });
  check(`${pre.siteId}.deployment-id-null`, postReceipt._deployment_id === null, { site_id: pre.siteId, actual: postReceipt._deployment_id });
  check(`${pre.siteId}.receipt-dry-run`, postReceipt.dry_run === true, { site_id: pre.siteId });
  return resolved.routes;
};

const runHappyPath = async (fixtureName: string, fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun(`${fixtureName}-stage12`, fixtureSource);
  const ids = await siteIds(dirs.networkRoot);
  const pre = await snapshotPreRun(dirs, ids);
  await teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true });

  const ledger = await readLedgerState(dirs.networkRoot);
  check("ledger-cooldown", ledger.tear_down_state === "cooldown", { state: ledger.tear_down_state });
  check("ledger-ready-at", isoInstant(ledger.stage_2_ready_at), { stage_2_ready_at: ledger.stage_2_ready_at });

  await assertStatus(dirs, ids, { expected: "cooldown", suppression: true });
  for (const running of ["stage_1_running", "stage_2_failed"] as const) {
    await writeLedgerState(dirs.networkRoot, { tear_down_state: running });
    await assertStatus(dirs, ids, { expected: running, suppression: true });
  }
  await writeLedgerState(dirs.networkRoot, { tear_down_state: "cooldown" });
  const archivePath = ledger.tear_down_archive_path ?? "";
  const manifest = await readFile(path.join(archivePath, "manifest.snapshot.sha256"), "utf8");
  check("snapshot-manifest-sites", ids.every((id) => manifest.includes(`sites/${id}/`)), { sites: ids });
  check("snapshot-manifest-config", manifest.includes("network-config.json"), {});

  for (const site of pre) {
    await assertStage1Site(dirs, site);
  }

  await expectHalt("early-stage-2", "COOLDOWN_NOT_ELAPSED", () =>
    teardownWithTmp(dirs, "stage-2-early", { action: "stage_2", confirm: true, now: FIXTURE_NOW, dry_run: true }));

  const laterNow = new Date(new Date(FIXTURE_NOW).getTime() + (COOLDOWN_DAYS + 1) * 24 * 60 * 60 * 1000).toISOString();
  await teardownWithTmp(dirs, "stage-2", { action: "stage_2", confirm: true, now: laterNow, dry_run: true });
  const finalLedger = await readLedgerState(dirs.networkRoot);
  check("ledger-archived", finalLedger.tear_down_state === "archived", { state: finalLedger.tear_down_state });

  await assertStatus(dirs, ids, { expected: "archived", suppression: true });
};

const runAbortRestore = async (fixtureName: string, fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun(`${fixtureName}-abort`, fixtureSource);
  const ids = await siteIds(dirs.networkRoot);
  await assertStatus(dirs, ids, { expected: null, suppression: false });
  await snapshotPreRun(dirs, ids);
  await teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true });
  const stage1Ledger = await readLedgerState(dirs.networkRoot);
  check("abort.ledger-cooldown", stage1Ledger.tear_down_state === "cooldown", { state: stage1Ledger.tear_down_state });
  const archivePath = stage1Ledger.tear_down_archive_path ?? "";
  const stage1Copies = new Map(await Promise.all(ids.map(async (siteId) => [siteId, await workCopies(dirs, siteId)] as const)));
  await teardownWithTmp(dirs, "abort", { action: "abort", restore_link: true, dry_run: true });
  const ledger = await readLedgerState(dirs.networkRoot);
  check("abort.ledger-aborted", ledger.tear_down_state === "aborted", { state: ledger.tear_down_state });

  await assertStatus(dirs, ids, { expected: "aborted", suppression: false });

  for (const siteId of ids) {
    const before = stage1Copies.get(siteId) ?? [];
    const fresh = (await workCopies(dirs, siteId)).filter((copy) => before.includes(copy) === false);
    check(`abort.${siteId}.fresh-copy`, fresh.length === 1, { site_id: siteId, fresh });
    const latestCopyHash = await treeHash(path.join(fresh[0], "dist"), []);
    const snapshotDistHash = await treeHash(path.join(archivePath, "snapshot", "sites", siteId, "07-build", "dist"), []);
    check(`abort.${siteId}.restore-hash-equals-snapshot`, latestCopyHash === snapshotDistHash, {
      site_id: siteId, work_copy: latestCopyHash, snapshot: snapshotDistHash,
    });
    const receipt = await readJson<Receipt>(receiptPath(dirs.networkRoot, siteId));
    check(`abort.${siteId}.receipt-link-false`, receipt.link_removed === false, { site_id: siteId, link_removed: receipt.link_removed });
    check(`abort.${siteId}.receipt-timestamp-null`, receipt.link_removed_at === null, { site_id: siteId, link_removed_at: receipt.link_removed_at });
  }
};

const tamperCase = async (fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun("negative-tamper", fixtureSource);
  const firstSite = (await siteIds(dirs.networkRoot))[0];
  const distFile = path.join(dirs.networkRoot, "sites", firstSite, "07-build", "dist", "index.html");
  await writeFile(distFile, `${await readFile(distFile, "utf8")}<!-- tampered -->\n`);
  await expectHalt("tamper.connector", "CONNECTOR_FAILED", () =>
    teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true }));
  const deployError = await readJson<DeployErrorFile>(path.join(dirs.networkRoot, "sites", firstSite, "09-deploy", "deploy_error.json"));
  check("tamper.evidence-code", deployError.error_code === "SHUTDOWN_BASELINE_MISMATCH", { error_code: deployError.error_code });
};

const bogusModeCase = async (fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun("negative-bogus-mode", fixtureSource);
  const firstSite = (await siteIds(dirs.networkRoot))[0];
  const siteRoot = path.join(dirs.networkRoot, "sites", firstSite);
  const handoffPath = path.join(dirs.root, "bogus-mode-handoff.json");
  await writeJson(handoffPath, {
    $schema: "handoff-v1",
    inputs: {
      mode: "bogus",
      site_id: firstSite,
      site_root: siteRoot,
      deploy_log_path: receiptPath(dirs.networkRoot, firstSite),
      dry_run: true,
      routes: [],
    },
    outputs: { log_path: path.join(dirs.root, "bogus-mode-out.json") },
  });
  const result = await new Promise<{ exitCode: number | null; stderr: string }>((resolve) => {
    const child = spawn(process.execPath, [runPerSiteEntry, handoffPath], { cwd: repoRoot, env: process.env, stdio: ["ignore", "pipe", "pipe"] });
    const stderr: Buffer[] = [];
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("close", (exitCode) => resolve({ exitCode, stderr: Buffer.concat(stderr).toString("utf8") }));
  });
  check("bogus-mode.exit-nonzero", result.exitCode !== 0, { exit_code: result.exitCode, stderr: result.stderr });
  const deployError = await readJson<DeployErrorFile>(path.join(siteRoot, "09-deploy", "deploy_error.json"));
  check("bogus-mode.evidence-code", deployError.error_code === "SHUTDOWN_UNKNOWN_MODE", { error_code: deployError.error_code });
};

const unsupportedPlanCase = async (fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun("negative-plan-version", fixtureSource);
  const firstSite = (await siteIds(dirs.networkRoot))[0];
  const planPath = path.join(dirs.networkRoot, "sites", firstSite, "04-content", "link-plan.json");
  const plan = await readJson<Record<string, unknown>>(planPath);
  await writeJson(planPath, { ...plan, schema_version: "9.9.9" });
  await expectHalt("plan-version", "LINK_PLAN_SCHEMA_UNSUPPORTED", () =>
    teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true }));
};

const missingSlugCase = async (fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun("negative-missing-slug", fixtureSource);
  const firstSite = (await siteIds(dirs.networkRoot))[0];
  const planPath = path.join(dirs.networkRoot, "sites", firstSite, "04-content", "link-plan.json");
  const plan = await readJson<{ pages: { slug: string }[] }>(planPath);
  const pages = plan.pages.map((page, index) => (index === 0 ? { ...page, slug: "missing-from-sitemap" } : page));
  await writeJson(planPath, { ...plan, pages });
  await expectHalt("missing-slug", "LINK_TARGET_UNRESOLVED", () =>
    teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true }));
};

// Criterion 4: after a real stage-1 transition, a status run on a deliberately
// invalid config returns its code and changes nothing committed by teardown
// nor the STATUS bytes already written.
const invalidConfigRefreshCase = async (fixtureSource: string): Promise<void> => {
  const dirs = await prepareRun("status-invalid-config", fixtureSource);
  const ids = await siteIds(dirs.networkRoot);
  await teardownWithTmp(dirs, "stage-1", { action: "stage_1", confirm: true, now: FIXTURE_NOW, dry_run: true });
  await assertStatus(dirs, ids, { expected: "cooldown", suppression: true });

  const ledgerPath = path.join(dirs.networkRoot, "ledger.json");
  const statusPath = path.join(dirs.networkRoot, "STATUS.html");
  const committedLedger = await readFile(ledgerPath, "utf8");
  const priorStatus = await readFile(statusPath, "utf8");
  await writeJson(path.join(dirs.networkRoot, "network-config.json"), { network_id: "status-invalid" });

  let errorCode = "";
  try {
    runPerNetwork(statusHandoff(dirs.networkRoot));
  } catch (error) {
    errorCode = (error as { code?: string }).code ?? String(error);
  }
  check("invalid-config.code", errorCode === "INVALID_NETWORK_CONFIG", { code: errorCode });
  check("invalid-config.ledger-unchanged", (await readFile(ledgerPath, "utf8")) === committedLedger, {});
  check("invalid-config.status-unchanged", (await readFile(statusPath, "utf8")) === priorStatus, {});
  const tempLeftovers = (await readdir(dirs.networkRoot)).filter((name) => name.startsWith("STATUS.html.tmp"));
  check("invalid-config.no-partial-write", tempLeftovers.length === 0, { leftovers: tempLeftovers });
};

export interface ProofStep {
  readonly name: string;
  readonly run: () => Promise<void>;
}

interface StepResult {
  readonly name: string;
  readonly status: "pass" | "fail";
  readonly error: string | null;
}

export const steps: readonly ProofStep[] = [
  ...fixtures.flatMap((fixture) => [
    { name: `${fixture.name}.stage1-cooldown-stage2`, run: () => runHappyPath(fixture.name, fixture.source) },
    { name: `${fixture.name}.abort-restore`, run: () => runAbortRestore(fixture.name, fixture.source) },
  ]),
  { name: "status.invalid-config", run: () => invalidConfigRefreshCase(fixtures[0].source) },
  { name: "negative.tampered-dist", run: () => tamperCase(fixtures[0].source) },
  { name: "negative.unknown-mode", run: () => bogusModeCase(fixtures[0].source) },
  { name: "negative.plan-version", run: () => unsupportedPlanCase(fixtures[0].source) },
  { name: "negative.missing-slug", run: () => missingSlugCase(fixtures[0].source) },
];

export const runSteps = async (
  stepList: readonly ProofStep[],
): Promise<{ readonly results: readonly StepResult[]; readonly exitCode: number }> => {
  const results: StepResult[] = [];
  for (const step of stepList) {
    currentStep = step.name;
    try {
      await step.run();
      results.push({ name: step.name, status: "pass", error: null });
      console.log(`PASS ${step.name}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      results.push({ name: step.name, status: "fail", error: message });
      console.log(`FAIL ${step.name} ${message}`);
    }
  }
  const failed = results.filter((result) => result.status === "fail");
  return { results, exitCode: failed.length > 0 ? 1 : 0 };
};

const main = async (): Promise<void> => {
  proofRoot = await mkdtemp(path.join(tmpdir(), "shutdown-proof-"));
  await mkdir(path.join(proofRoot, "tmp"), { recursive: true });
  process.env.TMPDIR = path.join(proofRoot, "tmp");
  process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE = "1";
  process.env.CF_TEST_ACCOUNT_ID = "acc-1";
  process.env.CF_TEST_API_TOKEN = "test-token";
  process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = path.join(peerMockRoot, "domain-purchaser-mock.ts");
  process.env.TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT = path.join(peerMockRoot, "cf-pages-archive-mock.ts");
  process.env.TAMDOMA_TEARDOWN_CF_WORKERS_DELETE_ENTRYPOINT = path.join(peerMockRoot, "cf-workers-delete-mock.ts");
  process.env.TAMDOMA_TEARDOWN_PAGE_MEASURE_MODULE = path.join(peerMockRoot, "page-measure-mock.ts");
  process.env.TAMDOMA_TEARDOWN_PAGE_MEASURE_LOG = path.join(proofRoot, "page-measure.jsonl");
  delete process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT;

  console.log(`PROOF_ROOT ${proofRoot}`);
  const { results, exitCode } = await runSteps(steps);
  if (exitCode !== 0) {
    const failed = results.filter((result) => result.status === "fail");
    console.error(`SHUTDOWN_PROOF FAIL ${failed.map((result) => `${result.name}: ${result.error}`).join("; ")}`);
    process.exit(exitCode);
  }
  console.log(`SHUTDOWN_PROOF PASS root=${proofRoot}`);
};

if (import.meta.main) await main();
