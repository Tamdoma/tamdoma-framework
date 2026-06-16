import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync } from "fs";
import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { dump, load } from "js-yaml";
import deployErrorSchema from "../data/deploy-error.schema.json";
import { checkLiveness, runBringUp, runGoLive, runPrep } from "../scripts/deploy-core";
import { createCfRestClient } from "../scripts/libraries/cf-rest";
import { createGithubRestClient } from "../scripts/libraries/github-rest";
import { provisionRepository } from "../scripts/libraries/repo-provision";
import { validateWithSchema } from "../scripts/libraries/json-schema";
import { DeployHalt } from "../scripts/libraries/halt-codes";

const originalEnv = { ...process.env };
const originalFetch = globalThis.fetch;

type Fixture = {
  root: string;
  projectRoot: string;
  registryPath: string;
  projectConfigPath: string;
  prepHandoffPath: string;
  bringUpHandoffPath: string;
  goLiveHandoffPath: string;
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
  const root = path.join(".temp", "dev-cf-workers-deploy-tests", `${name}-${process.pid}-${Date.now()}`);
  const projectRoot = path.join(root, "project");
  const logsDir = path.join(root, "logs");
  const registryPath = path.join(root, ".spec", "shared", "infrastructure", "deploy-accounts.yaml");
  const projectConfigPath = path.join(root, ".spec", "workspaces", "website", "infrastructure", "deploy.yaml");
  const prepHandoffPath = path.join(root, "prep-handoff.json");
  const bringUpHandoffPath = path.join(root, "bring-up-handoff.json");
  const goLiveHandoffPath = path.join(root, "go-live-handoff.json");
  await rm(root, { recursive: true, force: true });
  await mkdir(projectRoot, { recursive: true });
  await writeYaml(registryPath, {
    _schema_version: "1.0.0",
    accounts: [
      {
        label: "primary",
        cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
        cf_api_token_env: "CF_WORKERS_API_TOKEN",
        build_token_uuid_env: "CF_WORKERS_BUILD_TOKEN_UUID",
        github_owner: "tamdoma",
        github_provider_account_id: "123456",
        workers_dev_subdomain: "tamdoma",
        github_token_env: "GITHUB_REPO_TOKEN",
      },
    ],
  });
  await writeJson(prepHandoffPath, {
    $schema: "handoff-v1",
    objective: "emit Workers deploy config",
    inputs: {
      deploy_action: "prep",
      project_root: projectRoot,
      project_config_path: projectConfigPath,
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
      custom_domains: ["www.example.test", "example.test"],
      canonical_host: "www.example.test",
      dry_run: true,
    },
    outputs: { log_path: path.join(logsDir, "prep.log") },
  });
  await writeJson(bringUpHandoffPath, {
    $schema: "handoff-v1",
    objective: "bring up Workers deploy",
    inputs: {
      deploy_action: "bring_up",
      project_root: projectRoot,
      project_config_path: projectConfigPath,
      registry_path: registryPath,
      dry_run: true,
    },
    outputs: { log_path: path.join(logsDir, "bring-up.log") },
  });
  await writeJson(goLiveHandoffPath, {
    $schema: "handoff-v1",
    objective: "go live on custom domain",
    inputs: {
      deploy_action: "go_live",
      project_root: projectRoot,
      project_config_path: projectConfigPath,
      registry_path: registryPath,
      confirm_cutover: true,
      dry_run: true,
    },
    outputs: { log_path: path.join(logsDir, "go-live.log") },
  });
  return { root, projectRoot, registryPath, projectConfigPath, prepHandoffPath, bringUpHandoffPath, goLiveHandoffPath, logsDir };
};

beforeEach(() => {
  process.env.CF_WORKERS_ACCOUNT_ID = "account-1";
  process.env.CF_WORKERS_API_TOKEN = "super-secret-workers-token";
  process.env.CF_WORKERS_BUILD_TOKEN_UUID = "build-token-1";
  process.env.GITHUB_REPO_TOKEN = "super-secret-github-token";
  globalThis.fetch = (async () => {
    throw new Error("unexpected fetch in dry-run fixture");
  }) as unknown as typeof fetch;
});

afterEach(() => {
  process.env = { ...originalEnv };
  globalThis.fetch = originalFetch;
});

test("prep writes preview-safe wrangler config and project deploy config", async () => {
  const fixture = await createFixture("prep");
  const evidence = await runPrep(fixture.prepHandoffPath);
  const wranglerConfig = JSON.parse(await readFile(path.join(fixture.projectRoot, "wrangler.jsonc"), "utf8")) as Record<string, unknown>;
  expect(evidence.deploy_action).toBe("prep");
  expect(evidence.forbidden_routing_keys_present).toEqual([]);
  expect(Object.keys(wranglerConfig)).not.toContain("routes");
  expect(Object.keys(wranglerConfig)).not.toContain("custom_domains");
  expect(Object.keys(wranglerConfig)).not.toContain("workers_dev");
  expect(await readFile(fixture.projectConfigPath, "utf8")).toContain("account_label: primary");
  expect(existsSync(path.join(fixture.logsDir, "workers-prep.json"))).toBe(true);
});

test("prep persists optional build poll budget", async () => {
  const fixture = await createFixture("poll-budget");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { build_poll_budget_seconds?: number } };
  handoff.inputs.build_poll_budget_seconds = 1800;
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(fixture.prepHandoffPath);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: { build_poll_budget_seconds?: number } };
  expect(config.worker.build_poll_budget_seconds).toBe(1800);
});

test("prep persists optional liveness routes", async () => {
  const fixture = await createFixture("liveness-routes");
  const handoff = JSON.parse(await readFile(fixture.prepHandoffPath, "utf8")) as { inputs: { liveness_routes?: string[] } };
  handoff.inputs.liveness_routes = ["/v/a", "/v/b"];
  await writeJson(fixture.prepHandoffPath, handoff);
  await runPrep(fixture.prepHandoffPath);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { worker: { liveness_routes?: string[] } };
  expect(config.worker.liveness_routes).toEqual(["/v/a", "/v/b"]);
});

test("liveness defaults to root route for workers.dev and canonical host origins", async () => {
  const requests: string[] = [];
  globalThis.fetch = (async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
  }) as unknown as typeof fetch;
  const workersDev = await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/"], "validation/workers-dev-liveness");
  const canonical = await checkLiveness("https://www.example.test", ["/"], "validation/custom-domain-liveness");
  expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/", "https://www.example.test/"]);
  expect(workersDev.skipped).toBe(false);
  expect(canonical.skipped).toBe(false);
  if (!workersDev.skipped) {
    expect(workersDev.url).toBe("https://fixture-site.tamdoma.workers.dev/");
    expect(workersDev.status_code).toBe(200);
    expect(workersDev.routes).toEqual([{ path: "/", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) }]);
  }
  if (!canonical.skipped) expect(canonical.url).toBe("https://www.example.test/");
});

test("liveness passes declared routes when root returns 404", async () => {
  const requests: string[] = [];
  globalThis.fetch = (async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: String(url).endsWith("/") ? 404 : 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  const evidence = await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/v/a", "/v/b"], "validation/workers-dev-liveness");
  expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/v/a", "https://fixture-site.tamdoma.workers.dev/v/b"]);
  expect(evidence.skipped).toBe(false);
  if (!evidence.skipped) {
    expect(evidence.url).toBe("https://fixture-site.tamdoma.workers.dev/v/a");
    expect(evidence.status_code).toBe(200);
    expect(evidence.attempts).toBe(1);
    expect(evidence.routes).toEqual([
      { path: "/v/a", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) },
      { path: "/v/b", status_code: 200, attempts: 1, duration_seconds: expect.any(Number) },
    ]);
  }
});

test("liveness halts on the first failing route with path context", async () => {
  const requests: string[] = [];
  globalThis.fetch = (async (url: Parameters<typeof fetch>[0]) => {
    requests.push(String(url));
    return new Response("<html></html>", { status: String(url).endsWith("/v/b") ? 404 : 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  try {
    await checkLiveness("https://fixture-site.tamdoma.workers.dev/", ["/v/a", "/v/b", "/v/c"], "validation/workers-dev-liveness");
  } catch (error) {
    expect(error).toBeInstanceOf(DeployHalt);
    expect((error as DeployHalt).code).toBe("LIVENESS_HTTP_ERROR");
    expect((error as DeployHalt).context.path).toBe("/v/b");
    expect(requests).toEqual(["https://fixture-site.tamdoma.workers.dev/v/a", "https://fixture-site.tamdoma.workers.dev/v/b"]);
    return;
  }
  throw new Error("expected liveness halt");
});

test("bring_up and go_live call sites pass configured liveness routes to the shared evaluator", async () => {
  const source = await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "scripts", "deploy-core.ts"), "utf8");
  expect(source).toContain('await checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], "validation/workers-dev-liveness")');
  expect(source).toContain('await checkLiveness(`https://${config.worker.canonical_host}`, config.worker.liveness_routes ?? ["/"], "validation/custom-domain-liveness")');
});

test("bring_up dry run writes build evidence with redacted wrangler invocation surface", async () => {
  const fixture = await createFixture("bring-up");
  await runPrep(fixture.prepHandoffPath);
  const evidence = await runBringUp(fixture.bringUpHandoffPath);
  expect(evidence.deploy_action).toBe("bring_up");
  expect(evidence.dry_run).toBe(true);
  expect(evidence.production_trigger_uuid).toBe("dry-run-deploy-production");
  expect(evidence.preview_trigger_uuid).toBe("dry-run-deploy-preview-branches");
  expect(evidence.wrangler_invocations[0].args).toEqual(["deploy", "--config", path.join(fixture.projectRoot, "wrangler.jsonc")]);
  expect(JSON.stringify(evidence)).not.toContain("super-secret-workers-token");
});

test("go_live dry run previews domain actions without requiring config-sync completion", async () => {
  const fixture = await createFixture("go-live-dry-run");
  await runPrep(fixture.prepHandoffPath);
  const evidence = await runGoLive(fixture.goLiveHandoffPath);
  expect(evidence.deploy_action).toBe("go_live");
  expect(evidence.durability_model).toBe("config_declared");
  expect(evidence.dns_preview.map((entry) => entry.hostname)).toEqual(["www.example.test", "example.test"]);
  expect(evidence.custom_domain_results.every((entry) => entry.status === "dry_run_config_declared")).toBe(true);
  expect(evidence.liveness_check.skipped).toBe(true);
});

test("go_live live mode halts until config-sync smoke evidence is recorded", async () => {
  const fixture = await createFixture("go-live-smoke-gate");
  await runPrep(fixture.prepHandoffPath);
  const handoff = JSON.parse(await readFile(fixture.goLiveHandoffPath, "utf8")) as { inputs: { dry_run?: boolean } };
  delete handoff.inputs.dry_run;
  await writeJson(fixture.goLiveHandoffPath, handoff);
  await expect(runGoLive(fixture.goLiveHandoffPath)).rejects.toThrow("CONFIG_SYNC_SMOKE_REQUIRED");
});

test("go_live dry run supports api-preserved domain attach", async () => {
  const fixture = await createFixture("go-live-api-preserved");
  await runPrep(fixture.prepHandoffPath);
  const config = load(await readFile(fixture.projectConfigPath, "utf8")) as { go_live: { durability_model: string } };
  config.go_live.durability_model = "api_preserved";
  await writeYaml(fixture.projectConfigPath, config);
  const evidence = await runGoLive(fixture.goLiveHandoffPath);
  expect(evidence.deploy_action).toBe("go_live");
  expect(evidence.durability_model).toBe("api_preserved");
  expect(evidence.custom_domain_results.every((entry) => entry.status === "active")).toBe(true);
});

test("missing account token halts before external mutation", async () => {
  const fixture = await createFixture("missing-env");
  await runPrep(fixture.prepHandoffPath);
  delete process.env.CF_WORKERS_API_TOKEN;
  await expect(runBringUp(fixture.bringUpHandoffPath)).rejects.toThrow("MISSING_ENV");
});

test("REST dry run performs no fetch for mutating methods", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  }) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, true);
  const status = await client.attachCustomDomain({
    _schema_version: "1.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      root_directory: "/",
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  }, "www.example.test");
  expect(status).toBe("active");
  expect(fetches).toBe(0);
});

test("REST canonical redirect skips mutation when only the canonical host exists", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("{}", { status: 500 });
  }) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  const status = await client.createCanonicalRedirect({
    _schema_version: "1.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      root_directory: "/",
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  });
  expect(status).toBe("skipped_no_redirect_hosts");
  expect(fetches).toBe(0);
});

test("REST live mode maps missing GitHub App setup to a prerequisite halt", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 1000, message: "repository not connected" }],
    }), { status: 200 })) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.connectRepository({
    _schema_version: "1.0.0",
    account_label: "primary",
    repo: { owner: "tamdoma", name: "fixture-site", id: "987654" },
    worker: {
      name: "fixture-site",
      production_branch: "main",
      compatibility_date: "2026-06-11",
      build_command: "bun run build",
      output_dir: "./dist",
      root_directory: "/",
      workers_dev_url: "https://fixture-site.tamdoma.workers.dev/",
      zone_id: "zone-1",
      custom_domains: ["www.example.test"],
      canonical_host: "www.example.test",
      workers_dev_post_go_live: "disable_after_config_sync",
    },
    builds: {},
    go_live: { durability_model: "api_preserved" },
  })).rejects.toThrow("GITHUB_APP_NOT_CONNECTED");
});

test("REST trigger failures use the Builds trigger halt", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({
      success: false,
      result: {},
      errors: [{ code: 2000, message: "trigger failed" }],
    }), { status: 200 })) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.triggerBuild("trigger-1", "main")).rejects.toThrow("BUILDS_TRIGGER_FAILED");
});

test("REST build polling normalizes Cloudflare build_outcome", async () => {
  const bodies = [
    { success: true, result: { status: "initializing", build_outcome: null } },
    { success: true, result: { status: "running", build_outcome: null } },
    { success: true, result: { status: "stopped", build_outcome: "success" } },
    { success: true, result: { status: "stopped", build_outcome: "fail" } },
    { success: true, result: { status: "stopped", build_outcome: "cancelled" } },
  ];
  globalThis.fetch = (async () =>
    new Response(JSON.stringify(bodies.shift()), { status: 200 })) as unknown as typeof fetch;
  const client = createCfRestClient({
    label: "primary",
    cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    cf_api_token_env: "CF_WORKERS_API_TOKEN",
    github_owner: "tamdoma",
    github_provider_account_id: "123456",
    workers_dev_subdomain: "tamdoma",
    resolved_account_id: "account-1",
    resolved_api_token: "super-secret-workers-token",
    resolved_build_token_uuid: "build-token-1",
  }, false);
  await expect(client.buildStatus("build-1")).resolves.toBe("pending");
  await expect(client.buildStatus("build-1")).resolves.toBe("pending");
  await expect(client.buildStatus("build-1")).resolves.toBe("success");
  await expect(client.buildStatus("build-1")).resolves.toBe("failed");
  await expect(client.buildStatus("build-1")).resolves.toBe("canceled");
});

test("GitHub REST resolves the REST numeric repo id, not the GraphQL node id", async () => {
  const requests: Array<{ url: string; version: string | null }> = [];
  globalThis.fetch = (async (url, init) => {
    const headers = new Headers(init?.headers);
    requests.push({ url: String(url), version: headers.get("X-GitHub-Api-Version") });
    return new Response(JSON.stringify({ id: 987654, node_id: "R_kgDOfixture", full_name: "tamdoma/fixture-site" }), { status: 200 });
  }) as unknown as typeof fetch;

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).resolves.toBe("987654");
  expect(requests).toEqual([{ url: "https://api.github.com/repos/tamdoma/fixture-site", version: "2022-11-28" }]);
});

test("GitHub REST resolve failures redact token-bearing response bodies", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: "super-secret-github-token is invalid" }), { status: 401 })) as unknown as typeof fetch;

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).rejects.toThrow("<redacted>");
  await expect(client.resolveRepoId("tamdoma", "fixture-site")).rejects.not.toThrow("super-secret-github-token");
});

test("GitHub REST create returns the verified read-back repo id", async () => {
  const requests: Array<{ method: string; url: string }> = [];
  globalThis.fetch = (async (url, init) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    requests.push(request);
    if (request.url === "https://api.github.com/users/tamdoma") {
      return new Response(JSON.stringify({ type: "Organization" }), { status: 200 });
    }
    if (request.url === "https://api.github.com/orgs/tamdoma/repos") {
      return new Response(JSON.stringify({ id: 111111, full_name: "tamdoma/fixture-site" }), { status: 201 });
    }
    if (request.url === "https://api.github.com/repos/tamdoma/fixture-site") {
      return new Response(JSON.stringify({ id: 987654, full_name: "tamdoma/fixture-site" }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: "unexpected request" }), { status: 500 });
  }) as unknown as typeof fetch;

  const client = createGithubRestClient("super-secret-github-token", false, async () => {});
  await expect(client.createRepo("tamdoma", "fixture-site", "private")).resolves.toBe("987654");
  expect(requests).toEqual([
    { method: "GET", url: "https://api.github.com/users/tamdoma" },
    { method: "POST", url: "https://api.github.com/orgs/tamdoma/repos" },
    { method: "GET", url: "https://api.github.com/repos/tamdoma/fixture-site" },
  ]);
});

test("repo provisioning refuses user-owner create when the token user differs", async () => {
  const requests: Array<{ method: string; url: string }> = [];
  const gitArgs: string[][] = [];
  globalThis.fetch = (async (url, init) => {
    const request = { method: init?.method ?? "GET", url: String(url) };
    requests.push(request);
    if (request.url === "https://api.github.com/repos/tamdoma/fixture-site") {
      return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
    }
    if (request.url === "https://api.github.com/users/tamdoma") {
      return new Response(JSON.stringify({ type: "User" }), { status: 200 });
    }
    if (request.url === "https://api.github.com/user") {
      return new Response(JSON.stringify({ login: "different-user" }), { status: 200 });
    }
    return new Response(JSON.stringify({ message: "unexpected request" }), { status: 500 });
  }) as unknown as typeof fetch;

  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    policy: { mode: "create-then-read-id", visibility: "private" },
    git: async (args) => {
      gitArgs.push(args);
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  })).rejects.toThrow("GITHUB_REPO_CREATE_FAILED");

  expect(requests).toEqual([
    { method: "GET", url: "https://api.github.com/repos/tamdoma/fixture-site" },
    { method: "GET", url: "https://api.github.com/users/tamdoma" },
    { method: "GET", url: "https://api.github.com/user" },
  ]);
  expect(gitArgs).toEqual([]);
});

test("repo provisioning creates an absent repo and performs the initial production push", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    policy: { mode: "create-then-read-id", visibility: "private" },
    client: {
      getRepo: async () => null,
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "", stderr: "" };
      if (args[0] === "push") return { exit_code: 0, stdout: "pushed", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: true, pushed: true });
  expect(gitArgs.map((args) => args[0])).toEqual(["rev-parse", "ls-remote", "push"]);
  expect(JSON.stringify(gitArgs)).not.toContain("--force");
  expect(JSON.stringify(gitArgs)).not.toContain("--force-with-lease");
});

test("repo provisioning treats an already-current existing repo as an idempotent no-op", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "local-head\trefs/heads/main\n", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: false, pushed: false });
  expect(gitArgs.map((args) => args[0])).toEqual(["rev-parse", "ls-remote"]);
});

test("repo provisioning fast-forwards an existing repo when local HEAD is strictly ahead", async () => {
  const gitArgs: string[][] = [];
  const result = await provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      gitArgs.push(args);
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "remote-head\trefs/heads/main\n", stderr: "" };
      if (args[0] === "merge-base") return { exit_code: 0, stdout: "", stderr: "" };
      if (args[0] === "push") return { exit_code: 0, stdout: "pushed", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  });

  expect(result).toEqual({ repo_id: "987654", created: false, pushed: true });
  expect(gitArgs.map((args) => args[0])).toEqual(["rev-parse", "ls-remote", "merge-base", "push"]);
  expect(JSON.stringify(gitArgs)).not.toContain("--force");
  expect(JSON.stringify(gitArgs)).not.toContain("--force-with-lease");
});

test("repo provisioning refuses diverged remote production branches", async () => {
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "super-secret-github-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => {
      if (args[0] === "rev-parse") return { exit_code: 0, stdout: "local-head\n", stderr: "" };
      if (args[0] === "ls-remote") return { exit_code: 0, stdout: "remote-head\trefs/heads/main\n", stderr: "" };
      if (args[0] === "merge-base") return { exit_code: 1, stdout: "", stderr: "" };
      return { exit_code: 1, stdout: "", stderr: "unexpected git command" };
    },
  })).rejects.toThrow("GITHUB_PUSH_FAILED");
});

test("repo provisioning redacts token-bearing spawned git output", async () => {
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "unique-git-output-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => args[0] === "rev-parse"
      ? { exit_code: 0, stdout: "local-head\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "remote rejected unique-git-output-token" },
  })).rejects.toThrow("remote rejected <redacted>");
  await expect(provisionRepository({
    owner: "tamdoma",
    name: "fixture-site",
    project_root: ".",
    production_branch: "main",
    github_token: "unique-git-output-token",
    dry_run: false,
    client: {
      getRepo: async () => ({ id: 987654, full_name: "tamdoma/fixture-site" }),
      resolveRepoId: async () => "987654",
      createRepo: async () => "987654",
    },
    git: async (args) => args[0] === "rev-parse"
      ? { exit_code: 0, stdout: "local-head\n", stderr: "" }
      : { exit_code: 1, stdout: "", stderr: "remote rejected unique-git-output-token" },
  })).rejects.not.toThrow("unique-git-output-token");
});

test("deploy error schema halt enum matches runtime halt codes", async () => {
  const { HALT_CODES } = await import("../scripts/libraries/halt-codes");
  const quickref = await readFile(path.join(".claude", "skills", "dev-cf-workers-deploy", "kit", "quickref.md"), "utf8");
  expect(deployErrorSchema.properties.error_code.enum.sort()).toEqual([...HALT_CODES].sort());
  for (const code of HALT_CODES) expect(quickref).toContain(code);
  expect(validateWithSchema(deployErrorSchema, {
    _schema_version: "1.0.0",
    error_code: "CUTOVER_NOT_CONFIRMED",
    error_message: "CUTOVER_NOT_CONFIRMED: go_live requires explicit cutover confirmation",
    phase: "validation/dns-cutover-preview",
    _deploy_run_id: "go-live-1",
    iso_timestamp: "2026-06-11T00:00:00.000Z",
  })).toBe(true);
});
