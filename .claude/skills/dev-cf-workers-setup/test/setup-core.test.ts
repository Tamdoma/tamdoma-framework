import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync } from "fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { dump, load } from "js-yaml";
import deployHandoffSchema from "../../dev-cf-workers-deploy/data/deploy-handoff.schema.json";
import setupReadinessSchema from "../data/setup-readiness.schema.json";
import { buildReadiness, runSetup } from "../scripts/setup-core";
import { validateWithSchema } from "../scripts/libraries/json-schema";
import { repoRelativePath, repoRoot, resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import { logFactsContextForLogPath, readLogFacts } from "../../../hooks/infrastructure/log-facts";
import { openDeclaredOutputWindow } from "../../../hooks/infrastructure/hook-state";
import { normalizeRepoRelative } from "../../../hooks/infrastructure/paths";

// Dispatch context for the log-facts reader: TAMDOMA_TEST_SPEC_ROOT is pinned
// to the fixture root so the window's handoff path and log_path resolve inside
// the fixture, then a window+dispatch is seeded for the action's own handoff.
const seedSetupDispatchContext = (root: string, label: string, handoffPath: string, logPath: string): void => {
  process.env.TAMDOMA_TEST_SPEC_ROOT = root;
  openDeclaredOutputWindow(normalizeRepoRelative(handoffPath), {
    handoff_path: handoffPath,
    exact_paths: [normalizeRepoRelative(logPath)],
    directory_roots: [],
  }, Date.now(), {
    session_id: `sess-${label}`,
    skill: "dev-cf-workers-setup",
    log_path: logPath,
  });
};

const setupLogBody = async (logPath: string): Promise<string> =>
  (await readFile(logPath, "utf8")).trimStart();

const expectSetupDoneFacts = async (logPath: string): Promise<void> => {
  const context = logFactsContextForLogPath(logPath);
  expect(context, `no dispatch context resolved for ${logPath}`).not.toBeNull();
  const facts = readLogFacts(logPath, context);
  expect(facts.skill).toBe("dev-cf-workers-setup");
  expect(facts.outcome).toBe("DONE");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
  expect(await setupLogBody(logPath)).toStartWith("DONE\n");
};

const expectSetupFailedFacts = async (logPath: string, code: string): Promise<void> => {
  expect(existsSync(logPath), `no log at ${logPath}`).toBe(true);
  const context = logFactsContextForLogPath(logPath);
  expect(context, `no dispatch context resolved for ${logPath}`).not.toBeNull();
  const facts = readLogFacts(logPath, context);
  expect(facts.skill).toBe("dev-cf-workers-setup");
  expect(facts.outcome).toBe("FAILED");
  expect(facts.coverage).toEqual({ kind: "complete" });
  expect(facts.units).toEqual([]);
  const body = await setupLogBody(logPath);
  expect(body).toStartWith("FAILED\n");
  expect(body).toContain(`HALT: ${code}:`);
  expect(body).toContain("Phase: ");
};

const checkoutRoot: string = path.resolve(import.meta.dir, "..", "..", "..", "..");

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;
const fixtureRoots: string[] = [];

type Fixture = {
  root: string;
  registryPath: string;
  doctorHandoffPath: string;
  repairHandoffPath: string;
  smokeHandoffPath: string;
  provisionHandoffPath: string;
  guardedGoLivePath: string;
  readinessPath: string;
  envTemplatePath: string;
  operatorGuidancePath: string;
  logsDir: string;
};

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

const writeYaml = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, dump(value, { lineWidth: 120, noRefs: true }));
};

const createFixture = async (name: string): Promise<Fixture> => {
  const root = await mkdtemp(path.join(tmpdir(), `dev-cf-workers-setup-${name}-`));
  fixtureRoots.push(root);
  const logsDir = path.join(root, "logs");
  const registryPath = path.join(root, ".spec", "shared", "infrastructure", "deploy-accounts.yaml");
  const doctorHandoffPath = path.join(root, "doctor-handoff.json");
  const repairHandoffPath = path.join(root, "repair-handoff.json");
  const smokeHandoffPath = path.join(root, "smoke-handoff.json");
  const provisionHandoffPath = path.join(root, "provision-handoff.json");
  const guardedGoLivePath = path.join(root, "guarded-go-live.json");
  const readinessPath = path.join(logsDir, "setup-readiness.json");
  const envTemplatePath = path.join(logsDir, "setup.env.local.template");
  const operatorGuidancePath = path.join(logsDir, "setup-operator-guidance.md");
  await rm(root, { recursive: true, force: true });
  await mkdir(path.join(root, "project"), { recursive: true });
  await writeYaml(registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
        github_token_env: "GITHUB_REPO_TOKEN",
      },
    ],
  });
  await writeJson(doctorHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h1",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "doctor",
      registry_path: registryPath,
      dry_run: true,
    },
    outputs: {
      log_path: path.join(logsDir, "doctor.log"),
      readiness_path: readinessPath,
      env_template_path: envTemplatePath,
      operator_guidance_path: operatorGuidancePath,
    },
  });
  await writeJson(repairHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h2",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "repair_registry",
      registry_path: registryPath,
      account: {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
        build_token_uuid_env: "CF_WORKERS_BUILD_TOKEN_UUID",
        github_token_env: "GITHUB_REPO_TOKEN",
      },
    },
    outputs: {
      log_path: path.join(logsDir, "repair.log"),
      env_template_path: envTemplatePath,
    },
  });
  await writeJson(smokeHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h3",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "smoke_handoff",
      registry_path: registryPath,
      approved_public_hostname: "smoke.example.test",
      smoke: {
        project_root: path.join(root, "project"),
        project_config_path: path.join(root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
        prep_handoff_path: path.join(root, "workers-smoke-prep.json"),
        bring_up_handoff_path: path.join(root, "workers-smoke-bring-up.json"),
        workspace: "website",
        account_label: "primary",
        repo_owner: "tamdoma",
        repo_name: "fixture-site",
        repo_id: "987654",
        worker_name: "fixture-site",
        production_branch: "main",
        compatibility_date: "2026-06-11",
        build_command: "bun run build",
        output_dir: "./dist",
        repo_subdirectory: "/",
        workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
        zone_id: "zone-1",
        custom_domains: ["smoke.example.test"],
        canonical_host: "smoke.example.test",
      },
    },
    outputs: { log_path: path.join(logsDir, "smoke-handoff.log") },
  });
  await writeJson(guardedGoLivePath, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h4",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "guarded_smoke",
      registry_path: registryPath,
      deploy_handoff_path: path.join(root, "go-live.json"),
    },
    outputs: { log_path: path.join(logsDir, "guarded-go-live.log") },
  });
  await writeJson(provisionHandoffPath, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h5",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "provision_handoff",
      registry_path: registryPath,
      dry_run: true,
      provision: {
        project_root: path.join(root, "project"),
        project_config_path: path.join(root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
        prep_handoff_path: path.join(root, "workers-prep.json"),
        workspace: "website",
        account_label: "primary",
        repo_owner: "tamdoma",
        repo_name: "fixture-site",
        repo_visibility: "private",
        worker_name: "fixture-site",
        production_branch: "main",
        compatibility_date: "2026-06-11",
        build_command: "bun run build",
        output_dir: "./dist",
        repo_subdirectory: "/",
        workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
        zone_id: "zone-1",
        custom_domains: ["www.example.test"],
        canonical_host: "www.example.test",
      },
    },
    outputs: { log_path: path.join(logsDir, "provision-handoff.log") },
  });
  await writeJson(path.join(root, "go-live.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h6",
    inputs: {
      deploy_action: "go_live",
    },
    outputs: { log_path: path.join(logsDir, "go-live.log") },
  });
  return { root, registryPath, doctorHandoffPath, repairHandoffPath, smokeHandoffPath, provisionHandoffPath, guardedGoLivePath, readinessPath, envTemplatePath, operatorGuidancePath, logsDir };
};

const mockCloudflareSuccess = (zones: Array<{ id: string; name: string }> = [{ id: "zone-1", name: "example.test" }]): void => {
  globalThis.fetch = (async (url) => {
    const target = String(url);
    if (target.includes("/zones?")) return new Response(JSON.stringify({
      success: true,
      result: zones,
      result_info: { page: 1, per_page: 50, count: zones.length, total_count: zones.length, total_pages: 1 },
    }), { status: 200 });
    if (target.includes("/builds/tokens")) return new Response(JSON.stringify({ success: true, result: [{ build_token_uuid: "token-uuid" }] }), { status: 200 });
    return new Response(JSON.stringify({ success: true, result: [] }), { status: 200 });
  }) as unknown as typeof fetch;
};

beforeEach(() => {
  process.env.CF_WORKERS_ACCOUNT_ID = "account-1";
  delete process.env.CF_WORKERS_API_TOKEN;
  delete process.env.GITHUB_REPO_TOKEN;
  globalThis.fetch = (async () => {
    throw new Error("unexpected fetch in setup dry-run fixture");
  }) as unknown as typeof fetch;
});

afterEach(async () => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
  for (const root of fixtureRoots.splice(0)) {
    await rm(root, { recursive: true, force: true });
    expect(existsSync(root)).toBe(false);
  }
});

test("doctor emits four-class readiness without secret values", async () => {
  const fixture = await createFixture("doctor");
  seedSetupDispatchContext(fixture.root, "doctor", fixture.doctorHandoffPath, path.join(fixture.logsDir, "doctor.log"));
  await runSetup(fixture.doctorHandoffPath);
  const readiness = JSON.parse(await readFile(fixture.readinessPath, "utf8")) as {
    items: Array<{ id: string; class: string; status: string; derived_value: string | null; doc_anchor_url: string }>;
    summary: Record<string, number>;
  };
  const envTemplate = await readFile(fixture.envTemplatePath, "utf8");
  const operatorGuidance = await readFile(fixture.operatorGuidancePath, "utf8");
  const log = await readFile(path.join(fixture.logsDir, "doctor.log"), "utf8");

  expect(validateWithSchema(setupReadinessSchema, readiness)).toBe(true);
  expect(readiness.items.some((item) => item.class === "automated")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_secret")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_approval")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_dashboard_action")).toBe(true);
  expect(readiness.items.every((item) => item.doc_anchor_url.startsWith("https://"))).toBe(true);
  expect(readiness.items.find((item) => item.id === "primary.bun_env_visibility.CF_WORKERS_ACCOUNT_ID")).toMatchObject({
    class: "automated",
    status: "pass",
    derived_value: "CF_WORKERS_ACCOUNT_ID:visible-to-bun",
  });
  expect(readiness.items.find((item) => item.id === "primary.bun_env_visibility.CF_WORKERS_API_TOKEN")).toMatchObject({
    class: "operator_secret",
    status: "action_required",
  });
  expect(readiness.items.find((item) => item.id === "primary.github_token_env")).toMatchObject({
    class: "operator_dashboard_action",
    status: "action_required",
  });
  expect(readiness.items.find((item) => item.id === "cloudflare.permission_name_drift")).toMatchObject({
    class: "operator_dashboard_action",
    status: "action_required",
  });
  expect(envTemplate).toContain("CF_WORKERS_ACCOUNT_ID=");
  expect(envTemplate).toContain("CF_WORKERS_API_TOKEN=");
  expect(envTemplate).not.toContain("GITHUB_REPO_TOKEN=");
  expect(envTemplate).not.toContain("account-1");
  expect(operatorGuidance).toContain("Cloudflare Rulesets-backed permission labels");
  expect(log).toContain("Bun env visibility: CF_WORKERS_ACCOUNT_ID:present");
  expect(JSON.stringify(readiness)).not.toContain("account-1");
  await expectSetupDoneFacts(path.join(fixture.logsDir, "doctor.log"));
});

test("doctor reports manual repo provisioning when github_token_env is absent", async () => {
  const fixture = await createFixture("manual-repo");
  await writeYaml(fixture.registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  });

  const readiness = await buildReadiness(fixture.registryPath, true);

  expect(readiness.items.find((item) => item.id === "primary.github_token_env")).toMatchObject({
    class: "operator_dashboard_action",
    status: "action_required",
  });
});

test("doctor reports automated repo provisioning when github_token_env resolves", async () => {
  const fixture = await createFixture("github-token-present");
  process.env.GITHUB_REPO_TOKEN = "secret-github-token";

  const readiness = await buildReadiness(fixture.registryPath, true);

  expect(readiness.items.find((item) => item.id === "primary.github_token_env")).toMatchObject({
    class: "operator_dashboard_action",
    status: "pass",
    derived_value: "GITHUB_REPO_TOKEN:present",
  });
  expect(JSON.stringify(readiness)).not.toContain("secret-github-token");
});

test("doctor derives GitHub owner and private repo through gh api probes", async () => {
  const fixture = await createFixture("github-probes");
  const endpoints: string[] = [];
  const readiness = await buildReadiness(fixture.registryPath, false, {
    project_root: path.join(fixture.root, "project"),
    project_config_path: path.join(fixture.root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prep_handoff_path: path.join(fixture.root, "workers-smoke-prep.json"),
    bring_up_handoff_path: path.join(fixture.root, "workers-smoke-bring-up.json"),
    workspace: "website",
    account_label: "primary",
    repo_owner: "tamdoma",
    repo_name: "fixture-site",
    repo_id: "987654",
    worker_name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["smoke.example.test"],
    canonical_host: "smoke.example.test",
  }, async (endpoint) => {
    endpoints.push(endpoint);
    if (endpoint === "users/tamdoma") return { ok: true, value: { id: 123456, login: "tamdoma" } };
    if (endpoint === "repos/tamdoma/fixture-site") return { ok: true, value: { id: 987654, full_name: "tamdoma/fixture-site", private: true } };
    return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
  });

  expect(endpoints).toEqual([
    "users/tamdoma",
    "repos/tamdoma/fixture-site",
  ]);
  expect(readiness.items.find((item) => item.id === "primary.github_provider_account_id")).toMatchObject({
    class: "automated",
    status: "pass",
    derived_value: "123456",
  });
  expect(readiness.items.find((item) => item.id === "primary.github_private_repo_access")).toMatchObject({
    class: "automated",
    status: "pass",
    derived_value: "987654",
  });
});

test("repair_registry replaces placeholder registry values and writes env template", async () => {
  const fixture = await createFixture("repair-registry");
  await writeYaml(fixture.registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "PLACEHOLDER_ACCOUNT",
        cf_api_token_env: "PLACEHOLDER_TOKEN",
        github_owner: "placeholder",
        github_provider_account_id: "0",
        workers_dev_subdomain: "placeholder",
      },
    ],
  });

  seedSetupDispatchContext(fixture.root, "repair-registry", fixture.repairHandoffPath, path.join(fixture.logsDir, "repair.log"));
  await runSetup(fixture.repairHandoffPath);
  const registry = load(await readFile(fixture.registryPath, "utf8")) as { accounts: Array<{ cf_api_token_env: string; build_token_uuid_env: string }> };
  const envTemplate = await readFile(fixture.envTemplatePath, "utf8");
  const log = await readFile(path.join(fixture.logsDir, "repair.log"), "utf8");

  expect(registry.accounts[0]).toMatchObject({
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    build_token_uuid_env: "CF_WORKERS_BUILD_TOKEN_UUID",
    github_token_env: "GITHUB_REPO_TOKEN",
  });
  expect(envTemplate).toContain("CF_WORKERS_API_TOKEN=");
  expect(log).toContain("Bun env visibility: CF_WORKERS_API_TOKEN:missing");
  await expectSetupDoneFacts(path.join(fixture.logsDir, "repair.log"));
});

test("doctor maps private repo 404 to an operator GitHub readiness item", async () => {
  const fixture = await createFixture("github-repo-404");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess();
  const readiness = await buildReadiness(fixture.registryPath, false, {
    project_root: path.join(fixture.root, "project"),
    project_config_path: path.join(fixture.root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prep_handoff_path: path.join(fixture.root, "workers-smoke-prep.json"),
    bring_up_handoff_path: path.join(fixture.root, "workers-smoke-bring-up.json"),
    workspace: "website",
    account_label: "primary",
    repo_owner: "tamdoma",
    repo_name: "fixture-site",
    repo_id: "987654",
    worker_name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["smoke.example.test"],
    canonical_host: "smoke.example.test",
  }, async (endpoint) => {
    if (endpoint === "repos/tamdoma/fixture-site") return { ok: false, command: "gh api repos/tamdoma/fixture-site", message: "HTTP 404: Not Found" };
    if (endpoint === "users/tamdoma") return { ok: true, value: { id: 123456, login: "tamdoma" } };
    return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
  });

  expect(readiness.items.find((item) => item.id === "primary.github_private_repo_access")).toMatchObject({
    class: "operator_secret",
    status: "action_required",
  });
});

test("doctor keeps GitHub owner id repair as operator approval", async () => {
  const fixture = await createFixture("classifier-no-regression");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess();
  const readiness = await buildReadiness(fixture.registryPath, false, undefined, async (endpoint) => endpoint === "users/tamdoma" ? ({
    ok: true,
    value: { id: 999999, login: "tamdoma" },
  }) : ({
    ok: false,
    command: `gh api ${endpoint}`,
    message: "unexpected endpoint",
  }));

  expect(readiness.items.find((item) => item.id === "primary.github_provider_account_id")).toMatchObject({
    class: "operator_approval",
    status: "action_required",
    derived_value: "999999",
  });
});

test("doctor blocks when Cloudflare zone discovery returns no zones", async () => {
  const fixture = await createFixture("missing-zone");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess([]);

  const readiness = await buildReadiness(fixture.registryPath, false, undefined, async (endpoint) => endpoint === "users/tamdoma" ? ({
    ok: true,
    value: { id: 123456, login: "tamdoma" },
  }) : ({
    ok: false,
    command: `gh api ${endpoint}`,
    message: "unexpected endpoint",
  }));

  expect(readiness.items.find((item) => item.id === "primary.zone_discovery")).toMatchObject({
    class: "blocked_external_state",
    status: "blocked",
  });
});

test("doctor raises setup halt for missing Cloudflare token permission", async () => {
  const fixture = await createFixture("missing-token-permission");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ success: false, errors: [{ code: 9109, message: "permission denied" }] }), { status: 403 })) as unknown as typeof fetch;

  await expect(buildReadiness(fixture.registryPath, false, undefined, async () => ({
    ok: true,
    value: { id: 123456, login: "tamdoma" },
  }))).rejects.toThrow("PROVIDER_ACCESS_FAILED");
});

test("smoke_handoff reserves the prep-owned project config and writes prep plus bring_up handoffs", async () => {
  const fixture = await createFixture("smoke");
  seedSetupDispatchContext(fixture.root, "smoke", fixture.smokeHandoffPath, path.join(fixture.logsDir, "smoke-handoff.log"));
  await runSetup(fixture.smokeHandoffPath);
  const smokeHandoff = JSON.parse(await readFile(fixture.smokeHandoffPath, "utf8")) as {
    inputs: { smoke: { project_config_path: string; prep_handoff_path: string; bring_up_handoff_path: string } };
  };
  const prepHandoff = JSON.parse(await readFile(smokeHandoff.inputs.smoke.prep_handoff_path, "utf8")) as { inputs: { deploy_action: string; repo_subdirectory: string } };
  const bringUpHandoff = JSON.parse(await readFile(smokeHandoff.inputs.smoke.bring_up_handoff_path, "utf8")) as { inputs: { deploy_action: string } };

  expect(existsSync(smokeHandoff.inputs.smoke.project_config_path)).toBe(false);
  expect(validateWithSchema(deployHandoffSchema, prepHandoff)).toBe(true);
  expect(validateWithSchema(deployHandoffSchema, bringUpHandoff)).toBe(true);
  expect(prepHandoff.inputs.deploy_action).toBe("prep");
  expect(prepHandoff.inputs.repo_subdirectory).toBe("/");
  expect(bringUpHandoff.inputs.deploy_action).toBe("bring_up");
  await expectSetupDoneFacts(path.join(fixture.logsDir, "smoke-handoff.log"));
});

test("the generated smoke bring_up handoff records its outcome through the deploy writer", async () => {
  const fixture = await createFixture("smoke-bringup-outcome");
  seedSetupDispatchContext(fixture.root, "smoke-bringup-outcome", fixture.smokeHandoffPath, path.join(fixture.logsDir, "smoke-handoff.log"));
  await runSetup(fixture.smokeHandoffPath);
  const smokeHandoff = JSON.parse(await readFile(fixture.smokeHandoffPath, "utf8")) as {
    inputs: { smoke: { bring_up_handoff_path: string } };
  };
  const bringUpPath = smokeHandoff.inputs.smoke.bring_up_handoff_path;
  const bringUpHandoff = JSON.parse(await readFile(bringUpPath, "utf8")) as {
    id?: string;
    inputs: Record<string, unknown>;
    outputs: { log_path: string };
  };
  // The generated JSON inherits the smoke input paths verbatim; a real
  // operator passes repo-relative paths and generation propagates them. This
  // fixture hands absolute paths, so the copy is rewritten to the relative
  // form an operator's handoff carries — same content, deploy-consumable
  // shape — before driving it through the real deploy runner.
  process.env.CLAUDE_PROJECT_DIR = fixture.root;
  process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(fixture.root, ".spec");
  resetRepoRootCache();
  const relativized = {
    ...bringUpHandoff,
    inputs: {
      ...bringUpHandoff.inputs,
      project_root: repoRelativePath(String(bringUpHandoff.inputs.project_root)),
      project_config_path: repoRelativePath(String(bringUpHandoff.inputs.project_config_path)),
      registry_path: repoRelativePath(fixture.registryPath),
    },
    outputs: { log_path: repoRelativePath(bringUpHandoff.outputs.log_path) },
  };
  await writeFile(bringUpPath, JSON.stringify(relativized, null, 2) + "\n");
  // An invalid config at the reserved path stops the run before any
  // external call with INVALID_CONFIG, mirroring the review diagnostic.
  const configAbs = path.join(fixture.root, String(relativized.inputs.project_config_path));
  await mkdir(path.dirname(configAbs), { recursive: true });
  await writeFile(configAbs, "{}\n");
  const { runBringUp } = await import("../../dev-cf-workers-deploy/scripts/deploy-core");
  // The generated project config is reserved, never written; an invalid
  // file there halts INVALID_CONFIG before any external call. The defect
  // this proves:
  // with no id on the generated handoff the outcome writer throws
  // UnresolvedLogFacts, the INVALID_CONFIG halt and its FAILED outcome are
  // lost, and nothing is readable at the log path.
  await expect(runBringUp(repoRelativePath(bringUpPath))).rejects.toMatchObject({ code: "INVALID_CONFIG" });
  const facts = readLogFacts(bringUpHandoff.outputs.log_path, null);
  expect(facts.outcome).toBe("FAILED");
  const body = (await readFile(bringUpHandoff.outputs.log_path, "utf8")).trimStart();
  expect(body).toContain("HALT: INVALID_CONFIG:");
});

test("provision_handoff reserves the prep-owned project config and writes a production prep handoff", async () => {
  const fixture = await createFixture("provision");
  process.env.GITHUB_REPO_TOKEN = "secret-github-token";
  seedSetupDispatchContext(fixture.root, "provision", fixture.provisionHandoffPath, path.join(fixture.logsDir, "provision-handoff.log"));

  await runSetup(fixture.provisionHandoffPath);
  const setupHandoff = JSON.parse(await readFile(fixture.provisionHandoffPath, "utf8")) as {
    inputs: { provision: { project_config_path: string; prep_handoff_path: string } };
  };
  const prepHandoff = JSON.parse(await readFile(setupHandoff.inputs.provision.prep_handoff_path, "utf8")) as { inputs: { deploy_action: string; repo_id: string; dry_run?: boolean } };
  const log = await readFile(path.join(fixture.logsDir, "provision-handoff.log"), "utf8");

  expect(existsSync(setupHandoff.inputs.provision.project_config_path)).toBe(false);
  expect(validateWithSchema(deployHandoffSchema, prepHandoff)).toBe(true);
  expect(prepHandoff.inputs.deploy_action).toBe("prep");
  expect(prepHandoff.inputs.repo_id).toBe("987654");
  expect(prepHandoff.inputs.dry_run).toBe(false);
  expect(log).toContain("Repo id: 987654");
  expect(JSON.stringify(prepHandoff)).not.toContain("secret-github-token");
  await expectSetupDoneFacts(path.join(fixture.logsDir, "provision-handoff.log"));
});

test("provision_handoff preserves manual repo_id when github_token_env is absent", async () => {
  const fixture = await createFixture("provision-manual");
  const registry = load(await readFile(fixture.registryPath, "utf8")) as { accounts: Array<{ github_token_env?: string }> };
  delete registry.accounts[0].github_token_env;
  await writeYaml(fixture.registryPath, registry);
  const handoff = JSON.parse(await readFile(fixture.provisionHandoffPath, "utf8")) as {
    inputs: { provision: { repo_id?: string } };
  };
  handoff.inputs.provision.repo_id = "manual-987654";
  await writeJson(fixture.provisionHandoffPath, handoff);

  await runSetup(fixture.provisionHandoffPath);
  const prepHandoff = JSON.parse(await readFile(path.join(fixture.root, "workers-prep.json"), "utf8")) as { inputs: { repo_id: string } };

  expect(prepHandoff.inputs.repo_id).toBe("manual-987654");
});

test("provision_handoff does not create an absent repo without explicit greenfield policy", async () => {
  const fixture = await createFixture("provision-resolve-only");
  process.env.GITHUB_REPO_TOKEN = "secret-github-token";
  const handoff = JSON.parse(await readFile(fixture.provisionHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.provisionHandoffPath, handoff);
  const methods: string[] = [];
  globalThis.fetch = (async (_url, init) => {
    methods.push(init?.method ?? "GET");
    return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
  }) as unknown as typeof fetch;

  await expect(runSetup(fixture.provisionHandoffPath)).rejects.toThrow("GITHUB_REPO_RESOLVE_FAILED");

  expect(methods).toEqual(["GET"]);
});

test("provision_handoff creates an absent repo only with explicit greenfield policy", async () => {
  const fixture = await createFixture("provision-create-policy");
  process.env.GITHUB_REPO_TOKEN = "secret-github-token";
  const handoff = JSON.parse(await readFile(fixture.provisionHandoffPath, "utf8")) as {
    inputs: { provision: { repo_create_policy?: string } };
  };
  handoff.inputs.provision.repo_create_policy = "create-then-read-id";
  await writeJson(fixture.provisionHandoffPath, handoff);

  await runSetup(fixture.provisionHandoffPath);
  const prepHandoff = JSON.parse(await readFile(path.join(fixture.root, "workers-prep.json"), "utf8")) as { inputs: { repo_id: string } };

  expect(prepHandoff.inputs.repo_id).toBe("987654");
});

test("smoke_handoff refuses public hostname writes without matching approval", async () => {
  const fixture = await createFixture("smoke-approval");
  const handoff = JSON.parse(await readFile(fixture.smokeHandoffPath, "utf8")) as { inputs: { approved_public_hostname: string } };
  handoff.inputs.approved_public_hostname = "other.example.test";
  await writeJson(fixture.smokeHandoffPath, handoff);

  await expect(runSetup(fixture.smokeHandoffPath)).rejects.toThrow("MISSING_APPROVAL");
});

test("smoke_handoff refuses extra custom domains outside the approved hostname", async () => {
  const fixture = await createFixture("smoke-extra-domain");
  const handoff = JSON.parse(await readFile(fixture.smokeHandoffPath, "utf8")) as {
    inputs: {
      approved_public_hostname: string;
      smoke: {
        custom_domains: string[];
        canonical_host: string;
      };
    };
  };
  handoff.inputs.smoke.custom_domains = ["smoke.example.test", "extra.example.test"];
  await writeJson(fixture.smokeHandoffPath, handoff);

  await expect(runSetup(fixture.smokeHandoffPath)).rejects.toThrow("MISSING_APPROVAL");
});

test("guarded_smoke refuses go_live", async () => {
  const fixture = await createFixture("guarded");
  seedSetupDispatchContext(fixture.root, "guarded", fixture.guardedGoLivePath, path.join(fixture.logsDir, "guarded-go-live.log"));
  await expect(runSetup(fixture.guardedGoLivePath)).rejects.toThrow("GO_LIVE_REFUSED");
  const log = await readFile(path.join(fixture.logsDir, "guarded-go-live.log"), "utf8");
  expect(log).toContain("HALT: GO_LIVE_REFUSED");
  await expectSetupFailedFacts(path.join(fixture.logsDir, "guarded-go-live.log"), "GO_LIVE_REFUSED");
});

test("a guarded_smoke success leaves a DONE facts log", async () => {
  const success = await createFixture("guarded-success");
  await writeJson(path.join(success.root, "deploy-prep.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h7",
    inputs: { deploy_action: "prep" },
    outputs: { log_path: path.join(success.logsDir, "deploy-prep.log") },
  });
  const successHandoff = path.join(success.root, "guarded-success.json");
  const successLog = path.join(success.logsDir, "guarded-success.log");
  await writeJson(successHandoff, {
    $schema: "handoff-v1",
    id: "workers-setup-core-h8",
    skill: "dev-cf-workers-setup",
    inputs: {
      setup_action: "guarded_smoke",
      registry_path: success.registryPath,
      deploy_handoff_path: path.join(success.root, "deploy-prep.json"),
    },
    outputs: { log_path: successLog },
  });
  const realSpawn = Bun.spawn;
  Bun.spawn = (() => ({
    exited: Promise.resolve(0),
    stdout: new ReadableStream({ start: (controller) => controller.close() }),
    stderr: new ReadableStream({ start: (controller) => controller.close() }),
  })) as unknown as typeof Bun.spawn;
  try {
    seedSetupDispatchContext(success.root, "guarded-success", successHandoff, successLog);
    await runSetup(successHandoff);
  } finally {
    Bun.spawn = realSpawn;
  }
  await expectSetupDoneFacts(successLog);
});

test("a non-halt setup error leaves no log and removes an earlier DONE log", async () => {
  const failing = await createFixture("doctor-non-halt");
  const failingLog = path.join(failing.logsDir, "doctor.log");
  await mkdir(failing.logsDir, { recursive: true });
  await writeFile(failingLog, "DONE\nLog: stale\n");
  await writeFile(failing.registryPath, "{ not valid yaml ::::");

  const error = await runSetup(failing.doctorHandoffPath).then(
    () => { throw new Error("expected non-halt doctor error"); },
    (caught: unknown) => caught,
  );

  expect(error).not.toMatchObject({ name: "SetupHalt" });
  expect(error).not.toMatchObject({ name: "DeployHalt" });
  expect(existsSync(failingLog)).toBe(false);
});

test("doctor reports zero secret and blocked counts with repo_id", async () => {
  const fixture = await createFixture("readiness-by-operation-c1");
  await writeYaml(fixture.registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  });
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess();
  const readiness = await buildReadiness(fixture.registryPath, false, {
    project_root: path.join(fixture.root, "project"),
    project_config_path: path.join(fixture.root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prep_handoff_path: path.join(fixture.root, "workers-smoke-prep.json"),
    bring_up_handoff_path: path.join(fixture.root, "workers-smoke-bring-up.json"),
    workspace: "website",
    account_label: "primary",
    repo_owner: "tamdoma",
    repo_name: "fixture-site",
    repo_id: "987654",
    worker_name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["smoke.example.test"],
    canonical_host: "smoke.example.test",
  }, async (endpoint) => {
    if (endpoint === "users/tamdoma") return { ok: true, value: { id: 123456, login: "tamdoma" } };
    if (endpoint === "repos/tamdoma/fixture-site") return { ok: true, value: { id: 987654, full_name: "tamdoma/fixture-site", private: true } };
    return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
  });

  expect(readiness.summary.operator_secret).toBe(0);
  expect(readiness.summary.blocked_external_state).toBe(0);
});

test("doctor keeps missing cf_api_token_env as operator_secret", async () => {
  const fixture = await createFixture("readiness-by-operation-c2");

  const readiness = await buildReadiness(fixture.registryPath, true);

  expect(readiness.items.find((item) => item.id === "primary.cf_api_token_env")).toMatchObject({
    class: "operator_secret",
    status: "action_required",
  });
});

test("doctor keeps github_token_env as dashboard action with and without repo_id", async () => {
  const fixture = await createFixture("readiness-by-operation-c3");
  const smoke = {
    project_root: path.join(fixture.root, "project"),
    project_config_path: path.join(fixture.root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prep_handoff_path: path.join(fixture.root, "workers-smoke-prep.json"),
    bring_up_handoff_path: path.join(fixture.root, "workers-smoke-bring-up.json"),
    workspace: "website",
    account_label: "primary",
    repo_owner: "tamdoma",
    repo_name: "fixture-site",
    repo_id: "987654",
    worker_name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["smoke.example.test"],
    canonical_host: "smoke.example.test",
  };

  const withoutRepo = await buildReadiness(fixture.registryPath, true);
  const withoutRepoItems = withoutRepo.items.filter((item) => item.id === "primary.github_token_env");
  expect(withoutRepoItems).toHaveLength(1);
  expect(withoutRepoItems[0]).toMatchObject({ class: "operator_dashboard_action", status: "action_required" });

  const withSmokeRepo = await buildReadiness(fixture.registryPath, true, smoke);
  const withSmokeItems = withSmokeRepo.items.filter((item) => item.id === "primary.github_token_env");
  expect(withSmokeItems).toHaveLength(1);
  expect(withSmokeItems[0]).toMatchObject({ class: "operator_dashboard_action", status: "pass", derived_value: "repo_id:987654" });

  const withProvisionRepo = await buildReadiness(fixture.registryPath, true, undefined, undefined, {
    project_root: path.join(fixture.root, "project"),
    project_config_path: path.join(fixture.root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml"),
    prep_handoff_path: path.join(fixture.root, "workers-prep.json"),
    workspace: "website",
    account_label: "primary",
    repo_owner: "tamdoma",
    repo_name: "fixture-site",
    repo_id: "987654",
    repo_visibility: "private",
    worker_name: "fixture-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["www.example.test"],
    canonical_host: "www.example.test",
  });
  const withProvisionItems = withProvisionRepo.items.filter((item) => item.id === "primary.github_token_env");
  expect(withProvisionItems).toHaveLength(1);
  expect(withProvisionItems[0]).toMatchObject({ class: "operator_dashboard_action", status: "pass", derived_value: "repo_id:987654" });

  await writeYaml(fixture.registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  });

  const absentWithoutRepo = await buildReadiness(fixture.registryPath, true);
  const absentWithoutItems = absentWithoutRepo.items.filter((item) => item.id === "primary.github_token_env");
  expect(absentWithoutItems).toHaveLength(1);
  expect(absentWithoutItems[0]).toMatchObject({ class: "operator_dashboard_action", status: "action_required" });

  const absentWithRepo = await buildReadiness(fixture.registryPath, true, smoke);
  const absentWithItems = absentWithRepo.items.filter((item) => item.id === "primary.github_token_env");
  expect(absentWithItems).toHaveLength(1);
  expect(absentWithItems[0]).toMatchObject({ class: "operator_dashboard_action", status: "pass", derived_value: "repo_id:987654" });
});

const zonePage = (zones: Array<{ id: string; name: string }>, page: number, totalPages: number): object => ({
  success: true,
  result: zones,
  result_info: { page, per_page: 50, count: zones.length, total_count: totalPages * zones.length, total_pages: totalPages },
});

const zonesNumbered = (start: number, count: number): Array<{ id: string; name: string }> =>
  Array.from({ length: count }, (_, index) => ({ id: `zone-${start + index}`, name: `z${start + index}.example.test` }));

const ownerOnlyGhApi = async (endpoint: string): Promise<{ ok: true; value: object } | { ok: false; command: string; message: string }> => {
  if (endpoint.startsWith("user/installations")) return { ok: true, value: { installations: [] } };
  if (endpoint === "users/tamdoma") return { ok: true, value: { id: 123456, login: "tamdoma" } };
  return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
};

test("doctor pages every zone page for a 150-zone account", async () => {
  const fixture = await createFixture("zone-paging");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  const zoneRequests: string[] = [];
  globalThis.fetch = (async (url) => {
    const target = new URL(String(url));
    if (!target.pathname.endsWith("/zones")) {
      return new Response(JSON.stringify({ success: true, result: [] }), { status: 200 });
    }
    zoneRequests.push(target.search);
    const page = Number(target.searchParams.get("page"));
    return new Response(JSON.stringify(zonePage(zonesNumbered((page - 1) * 50 + 1, 50), page, 3)), { status: 200 });
  }) as unknown as typeof fetch;

  const readiness = await buildReadiness(fixture.registryPath, false, undefined, ownerOnlyGhApi);

  expect(zoneRequests).toHaveLength(3);
  for (const [index, search] of zoneRequests.entries()) {
    const params = new URLSearchParams(search);
    expect(params.get("account.id")).toBe("account-1");
    expect(params.get("per_page")).toBe("50");
    expect(params.get("page")).toBe(String(index + 1));
  }
  const discovery = readiness.items.find((item) => item.id === "primary.zone_discovery");
  expect(discovery).toMatchObject({ class: "automated", status: "pass" });
  for (let n = 1; n <= 150; n += 1) expect(discovery?.derived_value).toContain(`z${n}.example.test`);
});

test("doctor requests one zones page when total_pages is one", async () => {
  const fixture = await createFixture("zone-single-page");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  const zoneRequests: string[] = [];
  globalThis.fetch = (async (url) => {
    const target = new URL(String(url));
    if (!target.pathname.endsWith("/zones")) {
      return new Response(JSON.stringify({ success: true, result: [] }), { status: 200 });
    }
    zoneRequests.push(target.search);
    return new Response(JSON.stringify(zonePage(zonesNumbered(1, 50), 1, 1)), { status: 200 });
  }) as unknown as typeof fetch;

  const readiness = await buildReadiness(fixture.registryPath, false, undefined, ownerOnlyGhApi);

  expect(zoneRequests).toHaveLength(1);
  expect(readiness.items.find((item) => item.id === "primary.zone_discovery")).toMatchObject({ status: "pass" });
});

test("doctor halts PROVIDER_ACCESS_FAILED on unusable zone pages", async () => {
  const fixture = await createFixture("zone-failures");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  const handoff = JSON.parse(await readFile(fixture.doctorHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.doctorHandoffPath, handoff);
  const doctorLogPath = path.join(fixture.logsDir, "doctor.log");
  const zoneSearchFrom = (url: string): string => new URL(url).search;

  const variants: Array<{ label: string; pageResponse: (page: number) => Response; page: number; evidence: string }> = [
    {
      label: "later-page-http-failure",
      pageResponse: (page) => page === 1
        ? new Response(JSON.stringify(zonePage(zonesNumbered(1, 50), 1, 3)), { status: 200 })
        : new Response(JSON.stringify({ success: false, errors: [{ code: 9109, message: "gateway denied" }] }), { status: 403 }),
      page: 2,
      evidence: "9109",
    },
    {
      label: "page-without-result-info",
      pageResponse: (page) => page === 1
        ? new Response(JSON.stringify(zonePage(zonesNumbered(1, 50), 1, 3)), { status: 200 })
        : new Response(JSON.stringify({ success: true, result: zonesNumbered(51, 50) }), { status: 200 }),
      page: 2,
      evidence: "result_info",
    },
    {
      label: "total-pages-not-positive",
      pageResponse: () => new Response(JSON.stringify({
        success: true,
        result: zonesNumbered(1, 50),
        result_info: { page: 1, total_pages: 0 },
      }), { status: 200 }),
      page: 1,
      evidence: "total_pages",
    },
  ];

  for (const variant of variants) {
    await rm(fixture.readinessPath, { force: true });
    await rm(doctorLogPath, { force: true });
    const fetches: string[] = [];
    globalThis.fetch = (async (url) => {
      const target = new URL(String(url));
      if (!target.pathname.endsWith("/zones")) {
        return new Response(JSON.stringify({ success: true, result: [] }), { status: 200 });
      }
      fetches.push(zoneSearchFrom(String(url)));
      const page = Number(target.searchParams.get("page"));
      return variant.pageResponse(page);
    }) as unknown as typeof fetch;

    const error = await runSetup(fixture.doctorHandoffPath).then(
      () => { throw new Error(`${variant.label}: runSetup resolved unexpectedly`); },
      (caught: unknown) => caught as { code?: string; phase?: string; message?: string },
    );
    expect(error.code, variant.label).toBe("PROVIDER_ACCESS_FAILED");
    expect(error.phase, variant.label).toContain("cf-zone-list");
    expect(error.phase, variant.label).toContain(String(variant.page));
    const log = await readFile(doctorLogPath, "utf8");
    expect(log, variant.label).toContain("HALT: PROVIDER_ACCESS_FAILED");
    expect(log, variant.label).toContain(variant.evidence);
    expect(existsSync(fixture.readinessPath), `${variant.label}: no zone_discovery pass item`).toBe(false);
  }
});

test("doctor emits no github_app_installation item and never calls user/installations", async () => {
  const fixture = await createFixture("no-app-probe");
  const endpoints: string[] = [];
  const ghApi = async (endpoint: string): Promise<{ ok: true; value: object } | { ok: false; command: string; message: string }> => {
    endpoints.push(endpoint);
    if (endpoint === "users/tamdoma") return { ok: true, value: { id: 123456, login: "tamdoma" } };
    if (endpoint.startsWith("user/installations")) return { ok: false, command: `gh api ${endpoint}`, message: "HTTP 403: must authenticate with an access token authorized to a GitHub App" };
    return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
  };

  for (const dryRun of [false, true]) {
    endpoints.length = 0;
    const readiness = await buildReadiness(fixture.registryPath, dryRun, undefined, ghApi);
    expect(readiness.items.some((item) => item.id.includes("github_app_installation"))).toBe(false);
    expect(endpoints.some((endpoint) => endpoint.startsWith("user/installations"))).toBe(false);
    expect(readiness.items.find((item) => item.id === "doc_anchor.cloudflare-github-app")).toMatchObject({
      class: "automated",
      status: "pass",
    });
  }
});

const specRootFor = (root: string): string => path.join(root, ".spec");

const runSetupSubprocess = async (handoffArg: string, specRoot: string): Promise<{ exitCode: number; stdout: string; stderr: string }> => {
  const env: Record<string, string | undefined> = { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot };
  delete env.CLAUDE_PROJECT_DIR;
  const child = Bun.spawn(
    [process.execPath, path.join(checkoutRoot, ".claude", "skills", "dev-cf-workers-setup", "scripts", "run-setup.ts"), handoffArg],
    { cwd: path.join(checkoutRoot, ".claude"), env, stdout: "pipe", stderr: "pipe" },
  );
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
};

test("run-setup resolves /.spec/... handoff paths under TAMDOMA_TEST_SPEC_ROOT", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "setup-boundary-doctor-"));
  fixtureRoots.push(root);
  const specRoot = specRootFor(root);
  const registryAbsolute = path.join(root, "real-registry.yaml");
  const registryBody = {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  };
  await writeYaml(path.join(specRoot, "shared", "infrastructure", "deploy-accounts.yaml"), registryBody);
  await writeYaml(registryAbsolute, registryBody);
  process.env.CF_WORKERS_API_TOKEN = "token-1";

  await writeJson(path.join(specRoot, "setup", "doctor-spec.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h9",
    inputs: {
      setup_action: "doctor",
      registry_path: "/.spec/shared/infrastructure/deploy-accounts.yaml",
      dry_run: true,
    },
    outputs: {
      log_path: "/.spec/logs/doctor.log",
      readiness_path: "/.spec/logs/setup-readiness.json",
      env_template_path: "/.spec/logs/setup.env.local.template",
      operator_guidance_path: "/.spec/development/logs/dev-cf-workers-setup/2026-01-05-setup-operator-guidance.md",
    },
  });
  const specRun = await runSetupSubprocess("/.spec/setup/doctor-spec.json", specRoot);
  expect(specRun.exitCode, specRun.stderr).toBe(0);
  for (const relative of ["logs/doctor.log", "logs/setup-readiness.json", "logs/setup.env.local.template", "development/logs/dev-cf-workers-setup/2026-01-05-setup-operator-guidance.md"]) {
    expect(existsSync(path.join(specRoot, relative)), relative).toBe(true);
  }
  expect(existsSync("/spec")).toBe(false);

  await writeJson(path.join(specRoot, "setup", "doctor-abs.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h10",
    inputs: {
      setup_action: "doctor",
      registry_path: registryAbsolute,
      dry_run: true,
    },
    outputs: {
      log_path: "/.spec/logs/doctor-abs.log",
      readiness_path: "/.spec/logs/setup-readiness-abs.json",
      env_template_path: "/.spec/logs/setup-abs.env.local.template",
      operator_guidance_path: "/.spec/development/logs/dev-cf-workers-setup/2026-01-05-setup-abs-guidance.md",
    },
  });
  const absRun = await runSetupSubprocess("/.spec/setup/doctor-abs.json", specRoot);
  expect(absRun.exitCode, absRun.stderr).toBe(0);
  const absReadiness = JSON.parse(await readFile(path.join(specRoot, "logs", "setup-readiness-abs.json"), "utf8")) as { registry_path: string };
  expect(absReadiness.registry_path).toBe(registryAbsolute);
});

test("run-setup smoke_handoff writes generated handoffs at resolved /.spec/... targets with declared contents", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "setup-boundary-smoke-"));
  fixtureRoots.push(root);
  const specRoot = specRootFor(root);
  await writeYaml(path.join(specRoot, "shared", "infrastructure", "deploy-accounts.yaml"), {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
      },
    ],
  });
  await writeJson(path.join(specRoot, "setup", "smoke.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h11",
    inputs: {
      setup_action: "smoke_handoff",
      registry_path: "/.spec/shared/infrastructure/deploy-accounts.yaml",
      approved_public_hostname: "smoke.example.test",
      smoke: {
        project_root: "/.temp/smoke-project",
        project_config_path: "/.spec/workspaces/website/infrastructure/deploy.yaml",
        prep_handoff_path: "/.spec/setup/generated-prep.json",
        bring_up_handoff_path: "/.spec/setup/generated-bring-up.json",
        workspace: "website",
        account_label: "primary",
        repo_owner: "tamdoma",
        repo_name: "fixture-site",
        repo_id: "987654",
        worker_name: "fixture-site",
        production_branch: "main",
        compatibility_date: "2026-06-11",
        build_command: "bun run build",
        output_dir: "./dist",
        repo_subdirectory: "/",
        workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
        zone_id: "zone-1",
        custom_domains: ["smoke.example.test"],
        canonical_host: "smoke.example.test",
      },
    },
    outputs: { log_path: "/.spec/logs/smoke-handoff.log" },
  });

  const run = await runSetupSubprocess("/.spec/setup/smoke.json", specRoot);
  expect(run.exitCode, run.stderr).toBe(0);

  const prepPath = path.join(specRoot, "setup", "generated-prep.json");
  const bringUpPath = path.join(specRoot, "setup", "generated-bring-up.json");
  expect(existsSync(prepPath)).toBe(true);
  expect(existsSync(bringUpPath)).toBe(true);
  expect(existsSync("/spec")).toBe(false);
  const prep = JSON.parse(await readFile(prepPath, "utf8")) as { inputs: Record<string, unknown>; outputs: { log_path: string } };
  const bringUp = JSON.parse(await readFile(bringUpPath, "utf8")) as { inputs: Record<string, unknown>; outputs: { log_path: string } };
  expect(prep.inputs.project_root).toBe("/.temp/smoke-project");
  expect(prep.inputs.project_config_path).toBe("/.spec/workspaces/website/infrastructure/deploy.yaml");
  expect(prep.inputs.deploy_action).toBe("prep");
  expect(prep.outputs.log_path).toBe("/.spec/logs/workers-smoke-prep.log");
  expect(bringUp.inputs.deploy_action).toBe("bring_up");
  expect(bringUp.inputs.project_root).toBe("/.temp/smoke-project");
  expect(bringUp.inputs.project_config_path).toBe("/.spec/workspaces/website/infrastructure/deploy.yaml");
  expect(bringUp.inputs.registry_path).toBe("/.spec/shared/infrastructure/deploy-accounts.yaml");
  expect(bringUp.outputs.log_path).toBe("/.spec/logs/workers-smoke-bring-up.log");
});

test("guarded_smoke spawns the deploy runner from the repo root with the declared handoff path", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "setup-guarded-spawn-"));
  fixtureRoots.push(root);
  const specRoot = specRootFor(root);
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
  await writeYaml(path.join(specRoot, "shared", "infrastructure", "deploy-accounts.yaml"), {
    _schema_version: "1.0.0",
    accounts: [],
  });
  await writeJson(path.join(specRoot, "setup", "deploy-prep.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h12",
    inputs: { deploy_action: "prep" },
    outputs: { log_path: "/.spec/logs/deploy-prep.log" },
  });
  await writeJson(path.join(specRoot, "setup", "guarded-prep.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h13",
    inputs: {
      setup_action: "guarded_smoke",
      registry_path: "/.spec/shared/infrastructure/deploy-accounts.yaml",
      deploy_handoff_path: "/.spec/setup/deploy-prep.json",
    },
    outputs: { log_path: "/.spec/logs/guarded-prep.log" },
  });
  const calls: Array<{ cmd: string[]; cwd: string | undefined }> = [];
  const realSpawn = Bun.spawn;
  Bun.spawn = ((input: Parameters<typeof Bun.spawn>[0], options: { cwd?: string } = {}) => {
    calls.push({ cmd: (Array.isArray(input) ? input : input.cmd).map(String), cwd: options.cwd });
    return {
      exited: Promise.resolve(0),
      stdout: new ReadableStream({ start: (controller) => controller.close() }),
      stderr: new ReadableStream({ start: (controller) => controller.close() }),
    };
  }) as unknown as typeof Bun.spawn;
  try {
    await runSetup("/.spec/setup/guarded-prep.json");
  } finally {
    Bun.spawn = realSpawn;
  }

  expect(calls).toHaveLength(1);
  expect(calls[0].cmd).toEqual([
    "bun",
    path.join(checkoutRoot, ".claude", "skills", "dev-cf-workers-deploy", "scripts", "run-prep.ts"),
    "/.spec/setup/deploy-prep.json",
  ]);
  expect(calls[0].cwd).toBe(repoRoot());
});

test("run-setup guarded_smoke resolves the deploy handoff and starts the repo-root runner", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "setup-boundary-guarded-"));
  fixtureRoots.push(root);
  const specRoot = specRootFor(root);
  await writeYaml(path.join(specRoot, "shared", "infrastructure", "deploy-accounts.yaml"), {
    _schema_version: "1.0.0",
    accounts: [],
  });
  const guardedInputs = (deployHandoffPath: string): object => ({
    $schema: "handoff-v1",
    id: "workers-setup-core-h14",
    inputs: {
      setup_action: "guarded_smoke",
      registry_path: "/.spec/shared/infrastructure/deploy-accounts.yaml",
      deploy_handoff_path: deployHandoffPath,
    },
    outputs: { log_path: "/.spec/logs/guarded.log" },
  });

  await writeJson(path.join(specRoot, "setup", "go-live.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h15",
    inputs: { deploy_action: "go_live" },
    outputs: { log_path: "/.spec/logs/go-live.log" },
  });
  await writeJson(path.join(specRoot, "setup", "guarded-go-live.json"), guardedInputs("/.spec/setup/go-live.json"));
  const refused = await runSetupSubprocess("/.spec/setup/guarded-go-live.json", specRoot);
  expect(refused.exitCode).not.toBe(0);
  expect(await readFile(path.join(specRoot, "logs", "guarded.log"), "utf8")).toContain("HALT: GO_LIVE_REFUSED");

  await rm(path.join(specRoot, "logs", "guarded.log"), { force: true });
  await writeJson(path.join(specRoot, "setup", "bad-prep.json"), {
    $schema: "handoff-v1",
    id: "workers-setup-core-h16",
    inputs: { deploy_action: "prep", deliberately_invalid: true },
    outputs: { log_path: "/.spec/logs/bad-prep.log" },
  });
  await writeJson(path.join(specRoot, "setup", "guarded-prep.json"), guardedInputs("/.spec/setup/bad-prep.json"));
  const attempted = await runSetupSubprocess("/.spec/setup/guarded-prep.json", specRoot);
  expect(attempted.exitCode).not.toBe(0);
  const log = await readFile(path.join(specRoot, "logs", "guarded.log"), "utf8");
  expect(log).toContain("SMOKE_FAILED");
  expect(log).toContain("INVALID_HANDOFF");
  expect(log).not.toContain("ENOENT");
});
