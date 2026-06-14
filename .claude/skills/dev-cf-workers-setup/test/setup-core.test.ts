import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { dump, load } from "js-yaml";
import projectDeploySchema from "../../dev-cf-workers-deploy/data/project-deploy.schema.json";
import setupReadinessSchema from "../data/setup-readiness.schema.json";
import { buildReadiness, runSetup } from "../scripts/setup-core";
import { validateWithSchema } from "../scripts/libraries/json-schema";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

type Fixture = {
  root: string;
  registryPath: string;
  doctorHandoffPath: string;
  smokeHandoffPath: string;
  guardedGoLivePath: string;
  readinessPath: string;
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
  const root = path.join(".temp", "dev-cf-workers-setup-tests", `${name}-${process.pid}-${Date.now()}`);
  const logsDir = path.join(root, "logs");
  const registryPath = path.join(root, ".spec", "shared", "infrastructure", "deploy-accounts.yaml");
  const doctorHandoffPath = path.join(root, "doctor-handoff.json");
  const smokeHandoffPath = path.join(root, "smoke-handoff.json");
  const guardedGoLivePath = path.join(root, "guarded-go-live.json");
  const readinessPath = path.join(logsDir, "setup-readiness.json");
  await rm(root, { recursive: true, force: true });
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
    },
  });
  await writeJson(smokeHandoffPath, {
    $schema: "handoff-v1",
    inputs: {
      setup_action: "smoke_handoff",
      registry_path: registryPath,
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
        root_directory: "/",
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
  await writeJson(path.join(root, "go-live.json"), {
    $schema: "handoff-v1",
    inputs: {
      deploy_action: "go_live",
    },
    outputs: { log_path: path.join(logsDir, "go-live.log") },
  });
  return { root, registryPath, doctorHandoffPath, smokeHandoffPath, guardedGoLivePath, readinessPath, logsDir };
};

beforeEach(() => {
  process.env.CF_WORKERS_ACCOUNT_ID = "account-1";
  delete process.env.CF_WORKERS_API_TOKEN;
  globalThis.fetch = (async () => {
    throw new Error("unexpected fetch in setup dry-run fixture");
  }) as unknown as typeof fetch;
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("doctor emits five-class readiness without secret values", async () => {
  const fixture = await createFixture("doctor");
  await runSetup(fixture.doctorHandoffPath);
  const readiness = JSON.parse(await readFile(fixture.readinessPath, "utf8")) as {
    items: Array<{ class: string; status: string; derived_value: string | null }>;
    summary: Record<string, number>;
  };

  expect(validateWithSchema(setupReadinessSchema, readiness)).toBe(true);
  expect(readiness.items.some((item) => item.class === "automated")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_secret")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_approval")).toBe(true);
  expect(readiness.items.some((item) => item.class === "operator_dashboard_action")).toBe(true);
  expect(readiness.items.some((item) => item.class === "blocked_external_state")).toBe(true);
  expect(JSON.stringify(readiness)).not.toContain("account-1");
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
    root_directory: "/",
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

test("smoke_handoff writes schema-valid project config and prep plus bring_up handoffs", async () => {
  const fixture = await createFixture("smoke");
  await runSetup(fixture.smokeHandoffPath);
  const smokeHandoff = JSON.parse(await readFile(fixture.smokeHandoffPath, "utf8")) as {
    inputs: { smoke: { project_config_path: string; prep_handoff_path: string; bring_up_handoff_path: string } };
  };
  const projectConfig = load(await readFile(smokeHandoff.inputs.smoke.project_config_path, "utf8"));
  const prepHandoff = JSON.parse(await readFile(smokeHandoff.inputs.smoke.prep_handoff_path, "utf8")) as { inputs: { deploy_action: string } };
  const bringUpHandoff = JSON.parse(await readFile(smokeHandoff.inputs.smoke.bring_up_handoff_path, "utf8")) as { inputs: { deploy_action: string } };

  expect(validateWithSchema(projectDeploySchema, projectConfig)).toBe(true);
  expect(prepHandoff.inputs.deploy_action).toBe("prep");
  expect(bringUpHandoff.inputs.deploy_action).toBe("bring_up");
  expect(JSON.stringify(projectConfig)).not.toContain("CF_WORKERS_API_TOKEN");
});

test("guarded_smoke refuses go_live", async () => {
  const fixture = await createFixture("guarded");
  await expect(runSetup(fixture.guardedGoLivePath)).rejects.toThrow("GO_LIVE_REFUSED");
  const log = await readFile(path.join(fixture.logsDir, "guarded-go-live.log"), "utf8");
  expect(log).toContain("HALT: GO_LIVE_REFUSED");
});
