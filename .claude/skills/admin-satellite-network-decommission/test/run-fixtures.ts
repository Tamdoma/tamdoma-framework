#!/usr/bin/env bun

import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { runTeardown, TeardownHalt } from "../scripts/teardown-core";
import tearDownReportSchema from "../kit/tear-down-report.schema.json";

interface CaseResult {
  readonly name: string;
  readonly status: "pass" | "fail";
  readonly tier: "tier1" | "tier2";
}

type TestRun = () => Promise<void>;

const fixtureSource = path.resolve(".claude", "skills", "admin-satellite-network-decommission", "test", "fixtures", "teardown-fixture");
const peerMockRoot = path.resolve(".claude", "skills", "admin-satellite-network-decommission", "test", "fixtures", "peer-skill-mocks");
const tempRoot = path.resolve(".temp", "admin-satellite-network-decommission");
const fixtureNow = "2026-05-09T12:00:00.000Z";
const fixtureLater = "2026-06-10T12:00:00.000Z";
const ajv = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });
addFormats(ajv);

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(message);
};

const readJson = async <T>(filePath: string): Promise<T> =>
  JSON.parse(await readFile(filePath, "utf8")) as T;

const writeJson = async (filePath: string, value: object): Promise<void> =>
  writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);

const fileExists = async (filePath: string): Promise<boolean> =>
  stat(filePath).then((value) => value.isFile(), () => false);

const canonicalRepoPath = (filePath: string): string =>
  `/${path.relative(process.cwd(), path.resolve(filePath)).replace(/\\/g, "/")}`;

const resetCase = async (name: string): Promise<{ readonly networkRoot: string; readonly archiveRoot: string; readonly logPath: string }> => {
  const root = path.join(tempRoot, name);
  await rm(root, { recursive: true, force: true });
  await mkdir(root, { recursive: true });
  const networkRoot = path.join(root, "network");
  const archiveRoot = path.join(root, "archives");
  await cp(fixtureSource, networkRoot, { recursive: true });
  await mkdir(archiveRoot, { recursive: true });
  return { networkRoot, archiveRoot, logPath: path.join(root, "framework-log.md") };
};

const handoffPath = async (
  root: string,
  inputs: Record<string, string | number | boolean | undefined>,
  logPath: string,
): Promise<string> => {
  const filePath = path.join(root, `handoff-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  await writeJson(filePath, {
    $schema: "handoff-v1",
    inputs,
    outputs: { log_path: logPath },
    user_confirmation: { proceed: true, confirmed_at: fixtureNow },
  });
  return filePath;
};

const runWithInputs = async (
  name: string,
  inputs: Record<string, string | number | boolean | undefined>,
): Promise<{ readonly networkRoot: string; readonly archiveRoot: string; readonly logPath: string }> => {
  const paths = await resetCase(name);
  const filePath = await handoffPath(path.dirname(paths.logPath), { network_root: paths.networkRoot, archive_root: paths.archiveRoot, ...inputs }, paths.logPath);
  await runTeardown(filePath);
  return paths;
};

const expectHalt = async (name: string, code: string, run: TestRun, tier: "tier1" | "tier2" = "tier1"): Promise<CaseResult> => {
  try {
    await run();
    return { name, status: "fail", tier };
  } catch (error) {
    if (error instanceof TeardownHalt && error.code === code) return { name, status: "pass", tier };
    throw error;
  }
};

const pass = async (name: string, tier: "tier1" | "tier2", run: TestRun): Promise<CaseResult> => {
  await run();
  return { name, status: "pass", tier };
};

const stage1 = async (name: string): Promise<{ readonly networkRoot: string; readonly archiveRoot: string; readonly logPath: string }> =>
  runWithInputs(name, { action: "stage_1", confirm: true, now: fixtureNow });

const stage2 = async (name: string, networkRoot: string, archiveRoot: string, logPath: string, extras: Record<string, string | number | boolean | undefined> = {}): Promise<void> => {
  const filePath = await handoffPath(path.dirname(logPath), {
    action: "stage_2",
    confirm: true,
    now: fixtureLater,
    network_root: networkRoot,
    archive_root: archiveRoot,
    ...extras,
  }, logPath);
  await runTeardown(filePath);
};

const mutateLinkPlanVersion = async (networkRoot: string): Promise<void> => {
  const filePath = path.join(networkRoot, "sites", "site-a", "04-content", "link-plan.json");
  const plan = await readJson<Record<string, string>>(filePath);
  await writeJson(filePath, { ...plan, schema_version: "9.9.9" });
};

const removeDeployLogs = async (networkRoot: string): Promise<void> => {
  for (const siteId of ["site-a", "site-b", "site-c"]) {
    await rm(path.join(networkRoot, "sites", siteId, "09-deploy", "deploy_log.json"), { force: true });
  }
};

const readLedger = async (networkRoot: string): Promise<{ readonly tear_down_state: string; readonly tear_down_archive_path: string }> =>
  readJson<{ readonly tear_down_state: string; readonly tear_down_archive_path: string }>(path.join(networkRoot, "ledger.json"));

const writeWorkerDeployCredentials = async (networkRoot: string, siteId: string): Promise<void> => {
  const deployLogPath = path.join(networkRoot, "sites", siteId, "09-deploy", "deploy_log.json");
  const deployLog = await readJson<Record<string, unknown>>(deployLogPath);
  await writeJson(deployLogPath, {
    ...deployLog,
    cf_account_id_env: "CF_TEST_ACCOUNT_ID",
    cf_api_token_env: "CF_TEST_API_TOKEN",
  });
};

const run = async (): Promise<readonly CaseResult[]> => {
  await rm(tempRoot, { recursive: true, force: true });
  await mkdir(tempRoot, { recursive: true });
  process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE = "1";
  process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT = path.join(peerMockRoot, "deployer-mock.ts");
  process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = path.join(peerMockRoot, "domain-purchaser-mock.ts");
  process.env.TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT = path.join(peerMockRoot, "cf-pages-archive-mock.ts");
  process.env.TAMDOMA_TEARDOWN_CF_WORKERS_DELETE_ENTRYPOINT = path.join(peerMockRoot, "cf-workers-delete-mock.ts");
  process.env.TAMDOMA_TEARDOWN_BROWSER_CORE_ENTRYPOINT = path.join(peerMockRoot, "browser-core-mock.ts");
  process.env.TAMDOMA_TEARDOWN_BROWSER_CORE_LOG = path.join(tempRoot, "browser-core.jsonl");
  const results: CaseResult[] = [];

  results.push(await pass("legacy Pages tear-down report schema remains valid", "tier1", async () => {
    const valid = ajv.validate(tearDownReportSchema, {
      _schema_version: "1.0.0",
      network_id: "teardown-fixture",
      stage: "stage_2",
      status: "archived",
      archive_path: "/archives/teardown-fixture",
      snapshot_manifest_path: "/archives/teardown-fixture/manifest.snapshot.sha256",
      started_at: fixtureNow,
      completed_at: fixtureLater,
      expected_ranking_impact_window_days: { value: 45, source: "research_default" },
      sites: [{
        site_id: "site-a",
        link_removed: true,
        link_removed_at: fixtureNow,
        deploy_log_path: "sites/site-a/09-deploy/deploy_log.json",
      }],
      domains: [{
        site_id: "site-a",
        domain: "site-a.example.test",
        purchase_id: "purchase-site-a",
        retirement_mode: "let_expire",
        auto_renew_status: "unknown",
        warning: null,
      }],
      cf_pages_projects: [{
        site_id: "site-a",
        project_name: "teardown-fixture-site-a",
        operations: [{
          operation: "rename_project",
          status: "succeeded",
          manual_followup: null,
          operator_acceptance: null,
        }],
      }],
      warnings: [],
    }) as boolean;
    assert(valid, ajv.errorsText());
  }));

  results.push(await expectHalt("missing handoff path", "MISSING_INPUT", async () => {
    await runTeardown(undefined);
  }));

  results.push(await expectHalt("invalid handoff schema", "INVALID_HANDOFF", async () => {
    const root = path.join(tempRoot, "invalid");
    await mkdir(root, { recursive: true });
    const filePath = path.join(root, "handoff.json");
    await writeJson(filePath, { $schema: "wrong", inputs: {}, outputs: {} });
    await runTeardown(filePath);
  }));

  results.push(await expectHalt("missing confirm", "MISSING_CONFIRM", async () => {
    const paths = await resetCase("missing-confirm");
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_1", network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
  }));

  results.push(await expectHalt("fixture clock rejected outside fixture mode", "MISSING_FIXTURE_ENV", async () => {
    const prior = process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE;
    delete process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE;
    const paths = await resetCase("fixture-env");
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_1", confirm: true, now: fixtureNow, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    try {
      await runTeardown(filePath);
    } finally {
      process.env.TAMDOMA_TEARDOWN_FIXTURE_MODE = prior;
    }
  }));

  results.push(await expectHalt("schema version skew", "LINK_PLAN_SCHEMA_UNSUPPORTED", async () => {
    const paths = await resetCase("schema-skew");
    await mutateLinkPlanVersion(paths.networkRoot);
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_1", confirm: true, now: fixtureNow, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
  }));

  results.push(await expectHalt("live verify failure simulation", "LIVE_VERIFY_FAILED", async () => {
    await runWithInputs("live-verify-failure", { action: "stage_1", confirm: true, now: fixtureNow, simulate_live_verify_failure: true });
  }));

  results.push(await expectHalt("default stage 1 deployer entrypoint", "CONNECTOR_FAILED", async () => {
    const paths = await resetCase("default-stage1-deployer-entrypoint");
    const prior = process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT;
    delete process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT;
    let stage1Error: Error | undefined;
    try {
      const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_1", confirm: true, now: fixtureNow, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
      await runTeardown(filePath);
    } catch (error) {
      stage1Error = error instanceof Error ? error : new Error("stage 1 threw a non-error value");
    } finally {
      if (prior === undefined) {
        delete process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT;
      } else {
        process.env.TAMDOMA_TEARDOWN_DEPLOYER_ENTRYPOINT = prior;
      }
    }
    const ledger = await readJson<{ readonly tear_down_state: string }>(path.join(paths.networkRoot, "ledger.json"));
    assert(ledger.tear_down_state === "stage_1_running", "default deployer entrypoint should fail after stage_1_running");
    assert(stage1Error instanceof TeardownHalt, "stage 1 should halt with TeardownHalt");
    const entrypoint = stage1Error.context.entrypoint;
    assert(typeof entrypoint === "string" && entrypoint.endsWith(path.join("dev-cf-pages-deploy", "scripts", "run-per-site.ts")), "halt context should name the default deployer entrypoint");
    throw stage1Error;
  }));

  results.push(await pass("stage 1 happy path and snapshot immutability", "tier1", async () => {
    const paths = await stage1("stage1-happy");
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "cooldown", "stage 1 should enter cooldown");
    const manifest = await readFile(path.join(ledger.tear_down_archive_path, "manifest.snapshot.sha256"), "utf8");
    assert(manifest.includes("network-config.json"), "manifest should include network config");
    assert(manifest.includes("sites/site-a/public/index.html"), "manifest should include site html");
  }));

  results.push(await pass("canonical handoff root and log path fields", "tier1", async () => {
    const paths = await resetCase("canonical-roots");
    const filePath = await handoffPath(path.dirname(paths.logPath), {
      action: "stage_1",
      confirm: true,
      now: fixtureNow,
      network_root: canonicalRepoPath(paths.networkRoot),
      archive_root: canonicalRepoPath(paths.archiveRoot),
    }, canonicalRepoPath(paths.logPath));
    await runTeardown(filePath);
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "cooldown", "canonical roots should enter cooldown");
    assert(await fileExists(paths.logPath), "canonical log path should be written");
  }));

  results.push(await expectHalt("snapshot tampering refusal", "SNAPSHOT_HASH_MISMATCH", async () => {
    const paths = await stage1("snapshot-tamper");
    const ledger = await readLedger(paths.networkRoot);
    await writeFile(path.join(ledger.tear_down_archive_path, "snapshot", "network-config.json"), "tampered\n");
    await stage2("snapshot-tamper", paths.networkRoot, paths.archiveRoot, paths.logPath);
  }));

  results.push(await pass("connector handoff shape smoke", "tier2", async () => {
    const paths = await stage1("connector-shape");
    await stage2("connector-shape", paths.networkRoot, paths.archiveRoot, paths.logPath);
    const ledger = await readLedger(paths.networkRoot);
    const handoffRoot = path.join(ledger.tear_down_archive_path, "_handoffs");
    const deployHandoff = await readJson<{ readonly inputs: { readonly mode: string; readonly public_path: string } }>(path.join(handoffRoot, "deploy-link-removed__site-a.json"));
    const domainHandoff = await readJson<{ readonly inputs: { readonly mode: string; readonly purchase_log_path: string } }>(path.join(handoffRoot, "retire-domain__site-a.json"));
    const archiveHandoff = await readJson<{ readonly inputs: { readonly mode: string; readonly project_name: string } }>(path.join(handoffRoot, "archive-cf-pages-project__site-a.json"));
    assert(deployHandoff.inputs.mode === "link-removal-only" && deployHandoff.inputs.public_path.endsWith(path.join("public", "index.html")), "deployer handoff should use link-removal-only mode");
    assert(domainHandoff.inputs.mode === "retire-domain" && domainHandoff.inputs.purchase_log_path.endsWith(path.join("08-domain", "purchase_log.json")), "domain handoff should reference purchase log");
    assert(archiveHandoff.inputs.mode === "archive-project" && archiveHandoff.inputs.project_name.length > 0, "archive handoff should name the legacy Pages project");
  }));

  results.push(await pass("mixed platform stage 2 dispatch", "tier2", async () => {
    const paths = await stage1("mixed-platform-stage2");
    const configPath = path.join(paths.networkRoot, "network-config.json");
    const config = await readJson<{ sites: Array<Record<string, unknown>> }>(configPath);
    config.sites[1] = {
      ...config.sites[1],
      hosting_platform: "cloudflare_workers",
      cf_worker_name: "teardown-fixture-site-b-worker",
    };
    await writeJson(configPath, config);
    await writeWorkerDeployCredentials(paths.networkRoot, "site-b");
    await stage2("mixed-platform-stage2", paths.networkRoot, paths.archiveRoot, paths.logPath);
    const ledger = await readLedger(paths.networkRoot);
    const report = await readJson<{ cf_pages_projects: Array<{ hosting_platform: string; worker_name: string | null; project_name: string | null }> }>(path.join(ledger.tear_down_archive_path, "tear-down-report.json"));
    const handoff = await readJson<{ inputs: { cf_account_id_env: string; cf_api_token_env: string } }>(path.join(ledger.tear_down_archive_path, "_handoffs", "delete-cf-worker__site-b.json"));
    assert(report.cf_pages_projects.some((entry) => entry.hosting_platform === "cloudflare_workers" && entry.worker_name === "teardown-fixture-site-b-worker"), "report should include Worker deletion row");
    assert(await fileExists(path.join(ledger.tear_down_archive_path, "_handoffs", "delete-cf-worker__site-b.json")), "stage 2 should write Worker delete handoff");
    assert(handoff.inputs.cf_account_id_env === "CF_TEST_ACCOUNT_ID" && handoff.inputs.cf_api_token_env === "CF_TEST_API_TOKEN", "Worker delete handoff should carry deploy credential env names");
  }));

  results.push(await pass("browser-core invocation-shape lane", "tier2", async () => {
    await rm(process.env.TAMDOMA_TEARDOWN_BROWSER_CORE_LOG ?? "", { force: true });
    await stage1("browser-core-shape");
    const log = await readFile(process.env.TAMDOMA_TEARDOWN_BROWSER_CORE_LOG ?? "", "utf8");
    assert(log.includes('"command":"navigate"'), "browser-core mock should record navigate");
    assert(log.includes('"command":"eval"'), "browser-core mock should record eval");
  }));

  results.push(await expectHalt("cooldown refusal", "COOLDOWN_NOT_ELAPSED", async () => {
    const paths = await stage1("cooldown-refusal");
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_2", confirm: true, now: fixtureNow, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
  }, "tier2"));

  results.push(await expectHalt("stage 2 retryable failure", "STAGE_2_FAILED", async () => {
    const paths = await stage1("stage2-failure");
    await stage2("stage2-failure", paths.networkRoot, paths.archiveRoot, paths.logPath, { simulate_stage2_failure: true });
  }, "tier2"));

  results.push(await expectHalt("cf archive partial failure", "STAGE_2_FAILED", async () => {
    const paths = await stage1("archive-partial-failure");
    await stage2("archive-partial-failure", paths.networkRoot, paths.archiveRoot, paths.logPath, { simulate_archive_partial_failure: true });
  }, "tier2"));

  results.push(await expectHalt("missing stage 2 connector env", "CONNECTOR_FAILED", async () => {
    const paths = await stage1("missing-stage2-connector-env");
    const prior = process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
    delete process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
    let stage2Error: Error | undefined;
    try {
      await stage2("missing-stage2-connector-env", paths.networkRoot, paths.archiveRoot, paths.logPath);
    } catch (error) {
      stage2Error = error instanceof Error ? error : new Error("stage 2 threw a non-error value");
    } finally {
      if (prior === undefined) {
        delete process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
      } else {
        process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = prior;
      }
    }
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "cooldown", "missing connector env should leave ledger retryable in cooldown");
    throw stage2Error ?? new Error("stage 2 should fail without required connector env");
  }, "tier2"));

  results.push(await expectHalt("bad stage 2 connector entrypoint", "CONNECTOR_FAILED", async () => {
    const paths = await stage1("bad-stage2-connector-entrypoint");
    const badEntryPoint = path.join(path.dirname(paths.logPath), "bad-domain-connector.ts");
    await writeFile(badEntryPoint, "#!/usr/bin/env bun\nprocess.exit(1);\n");
    const prior = process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
    process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = badEntryPoint;
    let stage2Error: Error | undefined;
    try {
      await stage2("bad-stage2-connector-entrypoint", paths.networkRoot, paths.archiveRoot, paths.logPath);
    } catch (error) {
      stage2Error = error instanceof Error ? error : new Error("stage 2 threw a non-error value");
    } finally {
      if (prior === undefined) {
        delete process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
      } else {
        process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = prior;
      }
    }
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "stage_2_failed", "bad connector entrypoint should leave ledger retryable in stage_2_failed");
    const logLines = (await readFile(path.join(ledger.tear_down_archive_path, "tear-down.log.jsonl"), "utf8")).trim().split(/\r?\n/);
    const failureEntry = logLines.map((line) => JSON.parse(line) as { _schema_version: string; event: string }).find((entry) => entry.event === "stage_2_connector_failed");
    assert(failureEntry?._schema_version === "1.0.0", "stage 2 connector failure log should keep tear-down log schema version 1.0.0");
    throw stage2Error ?? new Error("stage 2 should fail with bad connector entrypoint");
  }, "tier2"));

  results.push(await expectHalt("missing stage 2 connector output", "CONNECTOR_FAILED", async () => {
    const paths = await stage1("missing-stage2-connector-output");
    const noOutputEntryPoint = path.join(path.dirname(paths.logPath), "no-output-domain-connector.ts");
    await writeFile(noOutputEntryPoint, "#!/usr/bin/env bun\nprocess.exit(0);\n");
    const prior = process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
    process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = noOutputEntryPoint;
    let stage2Error: Error | undefined;
    try {
      await stage2("missing-stage2-connector-output", paths.networkRoot, paths.archiveRoot, paths.logPath);
    } catch (error) {
      stage2Error = error instanceof Error ? error : new Error("stage 2 threw a non-error value");
    } finally {
      if (prior === undefined) {
        delete process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT;
      } else {
        process.env.TAMDOMA_TEARDOWN_DOMAIN_PURCHASER_ENTRYPOINT = prior;
      }
    }
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "stage_2_failed", "missing connector output should leave ledger retryable in stage_2_failed");
    throw stage2Error ?? new Error("stage 2 should fail when connector output is missing");
  }, "tier2"));

  results.push(await pass("stage 2 happy path", "tier2", async () => {
    const paths = await stage1("stage2-happy");
    await stage2("stage2-happy", paths.networkRoot, paths.archiveRoot, paths.logPath);
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "archived", "stage 2 should archive ledger");
    const report = await readJson<{ domains: readonly { auto_renew_status: string }[]; expected_ranking_impact_window_days: { readonly value: number; readonly source: string } }>(path.join(ledger.tear_down_archive_path, "tear-down-report.json"));
    assert(report.domains.some((domain) => domain.auto_renew_status === "on"), "auto-renew warning evidence expected");
    assert(report.expected_ranking_impact_window_days.value === 45, "ranking impact default should stay fixed at the cited default");
    assert(report.expected_ranking_impact_window_days.source === "research_default", "ranking impact source should be research_default");
  }));

  results.push(await pass("manifest byte identity across normalized roots", "tier2", async () => {
    const left = await stage1("manifest-left");
    const right = await stage1("manifest-right");
    const leftLedger = await readLedger(left.networkRoot);
    const rightLedger = await readLedger(right.networkRoot);
    const leftManifest = await readFile(path.join(leftLedger.tear_down_archive_path, "manifest.snapshot.sha256"), "utf8");
    const rightManifest = await readFile(path.join(rightLedger.tear_down_archive_path, "manifest.snapshot.sha256"), "utf8");
    assert(leftManifest === rightManifest, "manifest should be byte-identical for the same fixture network");
    assert(leftManifest.includes("\\") === false, "manifest should not contain Windows path separators");
  }));

  results.push(await pass("abort during cooldown with restore", "tier2", async () => {
    const paths = await stage1("abort-restore");
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "abort", restore_link: true, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "aborted", "abort should update ledger");
    const html = await readFile(path.join(paths.networkRoot, "sites", "site-a", "public", "index.html"), "utf8");
    assert(html.includes("CLIENT-LINK-SIGNATURE"), "restore should redeploy original payload");
    const restoreHandoff = await readJson<{ readonly inputs: { readonly mode: string; readonly restore_source_path: string } }>(path.join(ledger.tear_down_archive_path, "_handoffs", "restore-link__site-a.json"));
    assert(restoreHandoff.inputs.mode === "restore-link" && restoreHandoff.inputs.restore_source_path.includes("snapshot"), "restore should use deployer handoff with snapshot source");
    const deployLog = await readJson<{ readonly mode: string; readonly link_removed: boolean }>(path.join(paths.networkRoot, "sites", "site-a", "09-deploy", "deploy_log.json"));
    assert(deployLog.mode === "restore-link" && deployLog.link_removed === false, "restore deploy log should record restored link state");
  }));

  results.push(await pass("abort during cooldown without restore", "tier2", async () => {
    const paths = await stage1("abort-no-restore");
    const stage1Ledger = await readLedger(paths.networkRoot);
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "abort", network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
    const ledger = await readLedger(paths.networkRoot);
    assert(ledger.tear_down_state === "aborted", "abort should update ledger without restore");
    assert(await fileExists(path.join(stage1Ledger.tear_down_archive_path, "_handoffs", "restore-link__site-a.json")) === false, "default abort should not invoke restore deployer");
  }));

  results.push(await pass("cancel pending without deploy logs", "tier2", async () => {
    const paths = await resetCase("cancel-pending");
    await removeDeployLogs(paths.networkRoot);
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "cancel_pending", network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
    const ledger = await readJson<{ tear_down_state: string }>(path.join(paths.networkRoot, "ledger.json"));
    assert(ledger.tear_down_state === "archived", "pending network should archive");
  }));

  results.push(await expectHalt("double tear-down archived refusal", "NETWORK_ALREADY_ARCHIVED", async () => {
    const paths = await resetCase("double-teardown");
    await writeJson(path.join(paths.networkRoot, "ledger.json"), { network_id: "teardown-fixture-2026-q2", tear_down_state: "archived" });
    const filePath = await handoffPath(path.dirname(paths.logPath), { action: "stage_1", confirm: true, now: fixtureNow, network_root: paths.networkRoot, archive_root: paths.archiveRoot }, paths.logPath);
    await runTeardown(filePath);
  }));

  return results;
};

const results = await run();
for (const result of results) console.log(`${result.status.toUpperCase()} ${result.tier} ${result.name}`);
const failed = results.filter((result) => result.status === "fail");
if (failed.length > 0) throw new Error(`fixture failures: ${failed.map((result) => result.name).join(", ")}`);
