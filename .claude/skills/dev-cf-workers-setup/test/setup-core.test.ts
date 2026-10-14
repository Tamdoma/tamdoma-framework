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
    inputs: {
      setup_action: "guarded_smoke",
      registry_path: registryPath,
      deploy_handoff_path: path.join(root, "go-live.json"),
    },
    outputs: { log_path: path.join(logsDir, "guarded-go-live.log") },
  });
  await writeJson(provisionHandoffPath, {
    $schema: "handoff-v1",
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
    if (target.includes("/zones?")) return new Response(JSON.stringify({ success: true, result: zones }), { status: 200 });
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

test("doctor derives GitHub owner, private repo, and app access through gh api probes", async () => {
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
    if (endpoint === "user/installations") {
      return {
        ok: true,
        value: {
          installations: [{
            id: 42,
            app_slug: "cloudflare-workers-and-pages",
            account: { login: "tamdoma" },
            repository_selection: "selected",
          }],
        },
      };
    }
    if (endpoint === "user/installations/42/repositories") {
      return {
        ok: true,
        value: {
          repositories: [{ id: 987654, full_name: "tamdoma/fixture-site", private: true }],
        },
      };
    }
    return { ok: false, command: `gh api ${endpoint}`, message: "unexpected endpoint" };
  });

  expect(endpoints).toEqual([
    "users/tamdoma",
    "repos/tamdoma/fixture-site",
    "user/installations",
    "user/installations/42/repositories",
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
  expect(readiness.items.find((item) => item.id === "primary.github_app_installation")).toMatchObject({
    class: "automated",
    status: "pass",
    derived_value: "cloudflare-workers-and-pages:tamdoma/fixture-site",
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
    if (endpoint === "user/installations") return { ok: true, value: { installations: [] } };
    return { ok: true, value: { id: 123456, login: "tamdoma" } };
  });

  expect(readiness.items.find((item) => item.id === "primary.github_private_repo_access")).toMatchObject({
    class: "operator_secret",
    status: "action_required",
  });
});

test("doctor reports missing Cloudflare GitHub App installation", async () => {
  const fixture = await createFixture("github-app-missing");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess();
  const readiness = await buildReadiness(fixture.registryPath, false, undefined, async (endpoint) => {
    if (endpoint === "user/installations") return { ok: true, value: { installations: [] } };
    return { ok: true, value: { id: 123456, login: "tamdoma" } };
  });

  expect(readiness.items.find((item) => item.id === "primary.github_app_installation")).toMatchObject({
    class: "operator_dashboard_action",
    status: "action_required",
    derived_value: null,
  });
});

test("doctor reports selected GitHub App installation without smoke repo access", async () => {
  const fixture = await createFixture("github-app-selected-repo-missing");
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
    if (endpoint === "user/installations") {
      return {
        ok: true,
        value: {
          installations: [{
            id: 42,
            app_slug: "cloudflare-workers-and-pages",
            account: { login: "tamdoma" },
            repository_selection: "selected",
          }],
        },
      };
    }
    if (endpoint === "user/installations/42/repositories") return { ok: true, value: { repositories: [] } };
    if (endpoint === "repos/tamdoma/fixture-site") return { ok: true, value: { id: 987654, full_name: "tamdoma/fixture-site", private: true } };
    return { ok: true, value: { id: 123456, login: "tamdoma" } };
  });

  expect(readiness.items.find((item) => item.id === "primary.github_app_installation")).toMatchObject({
    class: "operator_dashboard_action",
    status: "action_required",
    derived_value: "cloudflare-workers-and-pages:selected-repositories",
  });
});

test("doctor keeps GitHub owner id repair as operator approval", async () => {
  const fixture = await createFixture("classifier-no-regression");
  process.env.CF_WORKERS_API_TOKEN = "token-1";
  mockCloudflareSuccess();
  const readiness = await buildReadiness(fixture.registryPath, false, undefined, async (endpoint) => endpoint === "user/installations" ? {
    ok: true,
    value: { installations: [] },
  } : ({
    ok: true,
    value: { id: 999999, login: "tamdoma" },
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

  const readiness = await buildReadiness(fixture.registryPath, false, undefined, async (endpoint) => endpoint === "user/installations" ? {
    ok: true,
    value: { installations: [] },
  } : ({
    ok: true,
    value: { id: 123456, login: "tamdoma" },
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
});

test("provision_handoff reserves the prep-owned project config and writes a production prep handoff", async () => {
  const fixture = await createFixture("provision");
  process.env.GITHUB_REPO_TOKEN = "secret-github-token";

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
  await expect(runSetup(fixture.guardedGoLivePath)).rejects.toThrow("GO_LIVE_REFUSED");
  const log = await readFile(path.join(fixture.logsDir, "guarded-go-live.log"), "utf8");
  expect(log).toContain("HALT: GO_LIVE_REFUSED");
});

test("doctor reports zero secret and blocked counts with repo_id and failing app probe", async () => {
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
    if (endpoint === "user/installations") return { ok: false, command: "gh api user/installations", message: "HTTP 401: Bad credentials" };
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
