import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { dump, load } from "js-yaml";
import setupReadinessSchema from "../data/setup-readiness.schema.json";
import docAnchors from "../data/doc-anchors.json";
import deployAccountsSchema from "../../dev-cf-workers-deploy/data/deploy-accounts.schema.json";
import projectDeploySchema from "../../dev-cf-workers-deploy/data/project-deploy.schema.json";
import { readJsonFile, writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import { readSecret } from "../../_shared/libraries/secret-env";
import { provisionRepository, resolveGithubToken } from "../../dev-cf-workers-deploy/scripts/libraries/repo-provision";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { assertValidSchema } from "./libraries/json-schema";
import { SetupHalt, halt } from "./libraries/setup-halt-codes";
import {
  DeployAccount,
  DeployAccountInput,
  DeployAccountsRegistry,
  ProjectDeployConfig,
  ProvisionProjectInput,
  ReadinessClass,
  SetupHandoff,
  SetupReadiness,
  SetupReadinessItem,
  SmokeProjectInput,
} from "./libraries/setup-contracts";
import { createCfSetupClient } from "./libraries/cf-setup";

type ReadinessItemDraft = Omit<SetupReadinessItem, "doc_anchor_url" | "doc_anchor_status">;

type GhApiResult<T> =
  | { ok: true; value: T }
  | { ok: false; command: string; message: string };

type GhApiRunner = <T>(endpoint: string) => Promise<GhApiResult<T>>;

type GithubOwner = {
  id: number;
  login: string;
};

type GithubRepo = {
  id: number;
  full_name: string;
  private: boolean;
};

type GithubInstallations = {
  installations: Array<{
    id: number;
    app_slug: string;
    account: {
      login: string;
    };
    repository_selection: "all" | "selected";
  }>;
};

type GithubInstallationRepositories = {
  repositories: GithubRepo[];
};

const cloudflareGithubAppSlug = "cloudflare-workers-and-pages";
const officialDocUrl = /^https:\/\/(developers\.cloudflare\.com|docs\.github\.com)\//;
const docAnchorMap = docAnchors.anchors as Record<string, string>;

const readYaml = async <T>(filePath: string, schema: object): Promise<T> => {
  const value = load(await readFile(filePath, "utf8"));
  assertValidSchema(schema, value, filePath);
  return value as T;
};

const writeYaml = async <T>(filePath: string, value: T, schema: object): Promise<void> => {
  assertValidSchema(schema, value, filePath);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, dump(value, { lineWidth: 120, noRefs: true }));
};

const readRegistry = async (registryPath: string, phase: string): Promise<DeployAccountsRegistry> => {
  if (!existsSync(registryPath)) {
    halt("INVALID_CONFIG", `deploy account registry missing at ${registryPath}: run setup_action repair_registry with inputs.account to bootstrap it`, phase, { registry_path: registryPath });
  }
  return readYaml<DeployAccountsRegistry>(registryPath, deployAccountsSchema);
};

const parseHandoff = async (handoffPath: string): Promise<SetupHandoff> => {
  const handoff = await readJsonFile<SetupHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") halt("INVALID_HANDOFF", "expected handoff-v1", "validation/preflight");
  if (handoff.outputs.log_path.length === 0) halt("INVALID_HANDOFF", "missing outputs.log_path", "validation/preflight");
  return handoff;
};

const writeDone = async (logPath: string, lines: string[]): Promise<void> => {
  await mkdir(path.dirname(logPath), { recursive: true });
  await writeFile(logPath, `DONE\n${lines.join("\n")}\n`);
};

const withDocAnchor = (item: ReadinessItemDraft): SetupReadinessItem => {
  const docAnchorUrl = docAnchorMap[item.doc_anchor_key];
  if (docAnchorUrl === undefined) halt("PROVIDER_UI_API_DRIFT", `missing doc anchor ${item.doc_anchor_key}`, "phases/doctor");
  if (!officialDocUrl.test(docAnchorUrl)) halt("PROVIDER_UI_API_DRIFT", `non-official doc anchor ${item.doc_anchor_key}`, "phases/doctor");
  return {
    ...item,
    doc_anchor_url: docAnchorUrl,
    doc_anchor_status: "official_url_configured",
  };
};

const withDocAnchors = (items: ReadinessItemDraft[]): SetupReadinessItem[] =>
  items.map(withDocAnchor);

const parseGhJson = <T>(value: string, command: string): GhApiResult<T> => {
  try {
    return { ok: true, value: JSON.parse(value) as T };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { ok: false, command, message: `GitHub CLI returned malformed JSON: ${value}` };
  }
};

const defaultGhApi: GhApiRunner = async <T>(endpoint: string): Promise<GhApiResult<T>> => {
  const command = `gh api ${endpoint}`;
  const process = Bun.spawn(["gh", "api", endpoint], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    process.exited,
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ]);
  if (exitCode !== 0) return { ok: false, command, message: stderr.length > 0 ? stderr : stdout };
  return parseGhJson<T>(stdout, command);
};

const classCounts = (items: SetupReadinessItem[]): Record<ReadinessClass, number> => ({
  automated: items.filter((item) => item.class === "automated").length,
  operator_secret: items.filter((item) => item.class === "operator_secret").length,
  operator_approval: items.filter((item) => item.class === "operator_approval").length,
  operator_dashboard_action: items.filter((item) => item.class === "operator_dashboard_action").length,
  blocked_external_state: items.filter((item) => item.class === "blocked_external_state").length,
});

const accountEnvVars = (account: DeployAccount): string[] => [
  account.cf_account_id_env,
  account.cf_api_token_env,
  ...(account.build_token_uuid_env === undefined ? [] : [account.build_token_uuid_env]),
  ...(account.github_token_env === undefined ? [] : [account.github_token_env]),
];

const registryEnvVars = (registry: DeployAccountsRegistry): string[] =>
  [...new Set(registry.accounts.flatMap(accountEnvVars))].sort();

const envTemplateContents = (envVars: string[]): string =>
  [
    "# Local-only Cloudflare Workers setup env template.",
    "# Fill values in an untracked .env or shell session; this template stores names only.",
    ...envVars.map((envVar) => `${envVar}=`),
    "",
  ].join("\n");

const writeEnvTemplate = async (registry: DeployAccountsRegistry, envTemplatePath: string): Promise<void> => {
  await mkdir(path.dirname(envTemplatePath), { recursive: true });
  await writeFile(envTemplatePath, envTemplateContents(registryEnvVars(registry)));
};

const bunVisibilityLines = (registry: DeployAccountsRegistry): string[] =>
  registryEnvVars(registry).map((envVar) => `Bun env visibility: ${envVar}:${readSecret(envVar).ok ? "present" : "missing"}`);

const envVisibilityItems = (account: DeployAccount): ReadinessItemDraft[] =>
  accountEnvVars(account).map((envVar) => {
    const secret = readSecret(envVar);
    return {
      id: `${account.label}.bun_env_visibility.${envVar}`,
      class: secret.ok ? "automated" : "operator_secret",
      status: secret.ok ? "pass" : "action_required",
      derived_value: secret.ok ? `${envVar}:visible-to-bun` : null,
      ask_reason: secret.ok ? null : `Expose ${envVar} to the Bun process before rerunning setup; do not paste the value into a framework file.`,
      doc_anchor_key: "cloudflare-api-tokens",
      next_command: secret.ok ? null : `$env:${envVar} = "..."`,
    };
  });

const secretItem = (account: DeployAccount, field: "cf_account_id_env" | "cf_api_token_env" | "build_token_uuid_env", required: boolean): ReadinessItemDraft => {
  const envVar = account[field];
  if (envVar === undefined) {
    return {
      id: `${account.label}.${field}`,
      class: "automated",
      status: "pass",
      derived_value: "optional:derive-from-cloudflare",
      ask_reason: null,
      doc_anchor_key: "cloudflare-workers-builds",
      next_command: null,
    };
  }
  const secret = readSecret(envVar);
  return secret.ok
    ? {
      id: `${account.label}.${field}`,
      class: "automated",
      status: "pass",
      derived_value: `${envVar}:present`,
      ask_reason: null,
      doc_anchor_key: "cloudflare-api-tokens",
      next_command: null,
    }
    : {
      id: `${account.label}.${field}`,
      class: required ? "operator_secret" : "automated",
      status: required ? "action_required" : "pass",
      derived_value: null,
      ask_reason: required ? `Expose ${envVar} in the invoking shell; do not paste the value into a framework file.` : null,
      doc_anchor_key: "cloudflare-api-tokens",
      next_command: required ? `$env:${envVar} = \"...\"` : null,
    };
};

const githubTokenItem = (account: DeployAccount): ReadinessItemDraft => {
  if (account.github_token_env === undefined) {
    return {
      id: `${account.label}.github_token_env`,
      class: "operator_dashboard_action",
      status: "action_required",
      derived_value: null,
      ask_reason: "Create or choose the GitHub repository manually, push the production branch, and provide the numeric repo_id before prep.",
      doc_anchor_key: "github-repository-api",
      next_command: "Use the manual repo_id path, or add github_token_env to enable provision_handoff.",
    };
  }
  const secret = readSecret(account.github_token_env);
  return secret.ok
    ? {
      id: `${account.label}.github_token_env`,
      class: "automated",
      status: "pass",
      derived_value: `${account.github_token_env}:present`,
      ask_reason: null,
      doc_anchor_key: "github-api-auth",
      next_command: null,
    }
    : {
      id: `${account.label}.github_token_env`,
      class: "operator_secret",
      status: "action_required",
      derived_value: null,
      ask_reason: `Expose ${account.github_token_env} in the invoking shell; do not paste the value into a framework file.`,
      doc_anchor_key: "github-api-auth",
      next_command: `$env:${account.github_token_env} = \"...\"`,
    };
};

const accountItems = (account: DeployAccount): ReadinessItemDraft[] => [
  secretItem(account, "cf_account_id_env", true),
  secretItem(account, "cf_api_token_env", true),
  secretItem(account, "build_token_uuid_env", false),
  githubTokenItem(account),
  ...envVisibilityItems(account),
  {
    id: `${account.label}.future_mutating_token_scope`,
    class: "blocked_external_state",
    status: "blocked",
    derived_value: null,
    ask_reason: "Read-only probes cannot prove every future Worker route/custom-domain mutation permission.",
    doc_anchor_key: "cloudflare-workers-domains",
    next_command: "Run the guarded smoke before treating this account as production-ready.",
  },
  {
    id: `${account.label}.smoke_approval`,
    class: "operator_approval",
    status: "action_required",
    derived_value: "prep+bring_up-only",
    ask_reason: "Approve a disposable hostname/repo smoke before any public provider mutation.",
    doc_anchor_key: "cloudflare-workers-builds",
    next_command: "dev-cf-workers-setup smoke_handoff",
  },
];

const githubFailureItem = (id: string, result: { command: string; message: string }, docAnchorKey: string): ReadinessItemDraft => ({
  id,
  class: "operator_secret",
  status: "action_required",
  derived_value: null,
  ask_reason: `Authenticate GitHub CLI and rerun this probe. Last command: ${result.command}. ${result.message.trim()}`,
  doc_anchor_key: docAnchorKey,
  next_command: "gh auth status || gh auth login",
});

const githubOwnerItems = async (account: DeployAccount, dryRun: boolean, ghApi: GhApiRunner): Promise<ReadinessItemDraft[]> => {
  if (dryRun) {
    return [{
      id: `${account.label}.github_provider_account_id`,
      class: "automated",
      status: "pass",
      derived_value: `${account.github_owner}:dry-run-owner-id`,
      ask_reason: null,
      doc_anchor_key: "github-api-auth",
      next_command: null,
    }];
  }

  const owner = await ghApi<GithubOwner>(`users/${encodeURIComponent(account.github_owner)}`);
  if (!owner.ok) return [githubFailureItem(`${account.label}.github_provider_account_id`, owner, "github-api-auth")];
  const derivedId = String(owner.value.id);
  return [{
    id: `${account.label}.github_provider_account_id`,
    class: derivedId === account.github_provider_account_id ? "automated" : "operator_approval",
    status: derivedId === account.github_provider_account_id ? "pass" : "action_required",
    derived_value: derivedId,
    ask_reason: derivedId === account.github_provider_account_id ? null : "Approve repairing github_provider_account_id to the authenticated GitHub owner id.",
    doc_anchor_key: "github-api-auth",
    next_command: derivedId === account.github_provider_account_id ? null : "dev-cf-workers-setup repair_registry",
  }];
};

const githubRepoItems = async (account: DeployAccount, dryRun: boolean, smoke: SmokeProjectInput | undefined, ghApi: GhApiRunner): Promise<ReadinessItemDraft[]> => {
  if (smoke === undefined) return [];
  if (dryRun) {
    return [{
      id: `${account.label}.github_private_repo_access`,
      class: "automated",
      status: "pass",
      derived_value: `${smoke.repo_owner}/${smoke.repo_name}:dry-run-repo-id`,
      ask_reason: null,
      doc_anchor_key: "github-api-auth",
      next_command: null,
    }];
  }

  const repoPath = `${encodeURIComponent(smoke.repo_owner)}/${encodeURIComponent(smoke.repo_name)}`;
  const repo = await ghApi<GithubRepo>(`repos/${repoPath}`);
  if (!repo.ok) return [githubFailureItem(`${account.label}.github_private_repo_access`, repo, "github-api-auth")];
  return [{
    id: `${account.label}.github_private_repo_access`,
    class: "automated",
    status: "pass",
    derived_value: String(repo.value.id),
    ask_reason: null,
    doc_anchor_key: "github-api-auth",
    next_command: null,
  }];
};

const githubAppItems = async (account: DeployAccount, dryRun: boolean, smoke: SmokeProjectInput | undefined, ghApi: GhApiRunner): Promise<ReadinessItemDraft[]> => {
  if (dryRun) {
    return [{
      id: `${account.label}.github_app_installation`,
      class: "operator_dashboard_action",
      status: "action_required",
      derived_value: null,
      ask_reason: "Dry-run mode does not prove the Cloudflare Workers and Pages GitHub App installation.",
      doc_anchor_key: "cloudflare-github-app",
      next_command: `Open https://github.com/apps/${cloudflareGithubAppSlug}/installations/new`,
    }];
  }

  const installations = await ghApi<GithubInstallations>("user/installations");
  if (!installations.ok) return [githubFailureItem(`${account.label}.github_app_installation`, installations, "cloudflare-github-app")];
  const installation = installations.value.installations.find((entry) =>
    entry.app_slug === cloudflareGithubAppSlug && entry.account.login.toLowerCase() === account.github_owner.toLowerCase());
  if (installation === undefined) {
    return [{
      id: `${account.label}.github_app_installation`,
      class: "operator_dashboard_action",
      status: "action_required",
      derived_value: null,
      ask_reason: "Install the Cloudflare Workers and Pages GitHub App for this owner, then rerun setup.",
      doc_anchor_key: "cloudflare-github-app",
      next_command: `Open https://github.com/apps/${cloudflareGithubAppSlug}/installations/new`,
    }];
  }
  if (installation.repository_selection === "all" || smoke === undefined) {
    return [{
      id: `${account.label}.github_app_installation`,
      class: "automated",
      status: "pass",
      derived_value: `${cloudflareGithubAppSlug}:${installation.repository_selection}`,
      ask_reason: null,
      doc_anchor_key: "cloudflare-github-app",
      next_command: null,
    }];
  }

  const repositories = await ghApi<GithubInstallationRepositories>(`user/installations/${installation.id}/repositories`);
  if (!repositories.ok) return [githubFailureItem(`${account.label}.github_app_installation`, repositories, "cloudflare-github-app")];
  const fullName = `${smoke.repo_owner}/${smoke.repo_name}`.toLowerCase();
  const repo = repositories.value.repositories.find((entry) => entry.full_name.toLowerCase() === fullName);
  return [{
    id: `${account.label}.github_app_installation`,
    class: repo === undefined ? "operator_dashboard_action" : "automated",
    status: repo === undefined ? "action_required" : "pass",
    derived_value: repo === undefined ? `${cloudflareGithubAppSlug}:selected-repositories` : `${cloudflareGithubAppSlug}:${repo.full_name}`,
    ask_reason: repo === undefined ? "Grant the Cloudflare Workers and Pages GitHub App access to the selected smoke repository." : null,
    doc_anchor_key: "cloudflare-github-app",
    next_command: repo === undefined ? `Open https://github.com/apps/${cloudflareGithubAppSlug}/installations/new` : null,
  }];
};

const githubProbeItems = async (account: DeployAccount, dryRun: boolean, smoke: SmokeProjectInput | undefined, ghApi: GhApiRunner): Promise<ReadinessItemDraft[]> =>
  [
    ...await githubOwnerItems(account, dryRun, ghApi),
    ...await githubRepoItems(account, dryRun, smoke, ghApi),
    ...await githubAppItems(account, dryRun, smoke, ghApi),
  ];

const docAnchorItems = (): ReadinessItemDraft[] =>
  Object.entries(docAnchorMap).map(([key, url]) => ({
    id: `doc_anchor.${key}`,
    class: "automated",
    status: "pass",
    derived_value: url,
    ask_reason: null,
    doc_anchor_key: key,
    next_command: null,
  }));

const permissionDriftItem = (): ReadinessItemDraft => ({
  id: "cloudflare.permission_name_drift",
  class: "operator_dashboard_action",
  status: "action_required",
  derived_value: "Rulesets API permissions can appear as Config Settings, Transform Rules, Origin, Zone Rulesets, or Account Rulesets depending on the Cloudflare surface.",
  ask_reason: "Review the current Cloudflare permission reference before granting mutating route/domain access; dashboard permission labels drift across Rulesets-backed features.",
  doc_anchor_key: "cloudflare-token-permissions",
  next_command: "Review Cloudflare token permissions before editing the Workers Builds token scope.",
});

const zoneItems = (account: DeployAccount, zones: Array<{ id: string; name: string }>, smoke: SmokeProjectInput | undefined): ReadinessItemDraft[] => {
  if (zones.length === 0) {
    return [{
      id: `${account.label}.zone_discovery`,
      class: "blocked_external_state",
      status: "blocked",
      derived_value: null,
      ask_reason: "No Cloudflare zones are visible to the current token/account; setup cannot propose a disposable public hostname.",
      doc_anchor_key: "cloudflare-workers-domains",
      next_command: "Add or select a Cloudflare zone, then rerun dev-cf-workers-setup doctor.",
    }];
  }

  const primaryZone = zones[0]!;
  const proposedHostname = smoke === undefined ? `smoke.${primaryZone.name}` : smoke.canonical_host;
  return [
    {
      id: `${account.label}.zone_discovery`,
      class: "automated",
      status: "pass",
      derived_value: zones.map((zone) => zone.name).join(","),
      ask_reason: null,
      doc_anchor_key: "cloudflare-workers-domains",
      next_command: null,
    },
    {
      id: `${account.label}.disposable_hostname_proposal`,
      class: "operator_approval",
      status: "action_required",
      derived_value: proposedHostname,
      ask_reason: "Approve this disposable hostname before setup writes smoke handoffs containing public hostname fields.",
      doc_anchor_key: "cloudflare-workers-domains",
      next_command: `Set inputs.approved_public_hostname to ${proposedHostname} before smoke_handoff.`,
    },
  ];
};

const readinessStatus = (items: SetupReadinessItem[]): SetupReadiness["status"] =>
  items.some((item) => item.status === "blocked")
    ? "blocked"
    : items.some((item) => item.status === "action_required")
      ? "needs_operator"
      : "ready";

export const buildReadiness = async (
  registryPath: string,
  dryRun: boolean,
  smoke: SmokeProjectInput | undefined = undefined,
  ghApi: GhApiRunner = defaultGhApi,
): Promise<SetupReadiness> => {
  const registry = await readRegistry(registryPath, "phases/doctor");
  const probeItems = await Promise.all(registry.accounts.map(async (account) => {
    const accountId = readSecret(account.cf_account_id_env);
    const apiToken = readSecret(account.cf_api_token_env);
    if (!accountId.ok || !apiToken.ok) return [];
    const client = createCfSetupClient(apiToken.value, dryRun);
    await client.listWorkerScripts(accountId.value);
    await client.listBuildTokens(accountId.value);
    const zones = await client.listZones(accountId.value);
    return [
      {
        id: `${account.label}.cloudflare_read_probes`,
        class: "automated" as const,
        status: "pass" as const,
        derived_value: dryRun ? "dry-run-probes-shaped" : "workers-scripts-build-tokens-and-zones-readable",
        ask_reason: null,
        doc_anchor_key: "cloudflare-workers-builds",
        next_command: null,
      },
      ...zoneItems(account, zones, smoke),
    ];
  }));
  const githubItems = await Promise.all(registry.accounts.map(async (account) => await githubProbeItems(account, dryRun, smoke, ghApi)));
  const items = withDocAnchors(registry.accounts.flatMap(accountItems).concat(probeItems.flat(), githubItems.flat(), docAnchorItems(), [permissionDriftItem()]));
  const readiness: SetupReadiness = {
    _schema_version: "1.0.0",
    status: readinessStatus(items),
    generated_at: new Date().toISOString(),
    registry_path: registryPath,
    items,
    summary: classCounts(items),
  };
  assertValidSchema(setupReadinessSchema, readiness, "setup-readiness");
  return readiness;
};

const writeOperatorGuidance = async (
  guidancePath: string,
  readiness: SetupReadiness,
  envTemplatePath: string,
): Promise<void> => {
  const actionItems = readiness.items.filter((item) => item.status !== "pass");
  const docLines = Object.entries(docAnchorMap).map(([key, url]) => `- ${key}: ${url}`);
  await mkdir(path.dirname(guidancePath), { recursive: true });
  await writeFile(guidancePath, [
    "# Cloudflare Workers Setup Guidance",
    "",
    `Env template: ${envTemplatePath}`,
    "",
    "## Pending Actions",
    "",
    ...(actionItems.length === 0
      ? ["- None."]
      : actionItems.map((item) => `- ${item.id}: ${item.ask_reason ?? item.derived_value ?? item.status} (${item.doc_anchor_url})`)),
    "",
    "## Permission Drift Check",
    "",
    "Cloudflare Rulesets-backed permission labels can appear as Config Settings, Transform Rules, Origin, Zone Rulesets, or Account Rulesets. Check the current Cloudflare permission reference before granting mutating Worker route or custom-domain access.",
    "",
    "## Doc Anchors",
    "",
    ...docLines,
    "",
  ].join("\n"));
};

const upsertAccount = (registry: DeployAccountsRegistry, account: DeployAccountInput): DeployAccountsRegistry => ({
  _schema_version: "1.0.0",
  accounts: registry.accounts.some((entry) => entry.label === account.label)
    ? registry.accounts.map((entry) => entry.label === account.label ? account : entry)
    : [...registry.accounts, account],
});

const runRegistryRepair = async (handoff: SetupHandoff, envTemplatePath: string): Promise<string[]> => {
  if (handoff.inputs.account === undefined) halt("INVALID_HANDOFF", "repair_registry requires inputs.account", "prep/registry-repair");
  const registry = existsSync(handoff.inputs.registry_path)
    ? await readYaml<DeployAccountsRegistry>(handoff.inputs.registry_path, deployAccountsSchema)
    : { _schema_version: "1.0.0" as const, accounts: [] };
  const repaired = upsertAccount(registry, handoff.inputs.account);
  await writeYaml(handoff.inputs.registry_path, repaired, deployAccountsSchema);
  await writeEnvTemplate(repaired, envTemplatePath);
  return [
    `Registry: ${handoff.inputs.registry_path}`,
    `Env template: ${envTemplatePath}`,
    ...bunVisibilityLines(repaired),
  ];
};

type DeployProjectInput = SmokeProjectInput | (ProvisionProjectInput & { repo_id: string });

const projectConfigFromProject = (project: DeployProjectInput): ProjectDeployConfig => ({
  _schema_version: "1.0.0",
  account_label: project.account_label,
  repo: {
    owner: project.repo_owner,
    name: project.repo_name,
    id: project.repo_id,
  },
  worker: {
    name: project.worker_name,
    production_branch: project.production_branch,
    compatibility_date: project.compatibility_date,
    build_command: project.build_command,
    output_dir: project.output_dir,
    root_directory: project.root_directory,
    workers_dev_url: project.workers_dev_url,
    zone_id: project.zone_id,
    custom_domains: project.custom_domains,
    canonical_host: project.canonical_host,
    workers_dev_post_go_live: "keep_enabled",
    ...(project.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: project.build_poll_budget_seconds }),
  },
  builds: {},
  go_live: {
    durability_model: "config_declared",
  },
});

const writePrepHandoff = async (project: DeployProjectInput, logPath: string, dryRun: boolean): Promise<void> => {
  await writeJsonAtomic(project.prep_handoff_path, {
    $schema: "handoff-v1",
    objective: dryRun ? "emit guarded Workers smoke deploy config" : "emit Workers deploy config with provisioned GitHub repo_id",
    inputs: {
      deploy_action: "prep",
      project_root: project.project_root,
      project_config_path: project.project_config_path,
      workspace: project.workspace,
      account_label: project.account_label,
      repo_owner: project.repo_owner,
      repo_name: project.repo_name,
      repo_id: project.repo_id,
      worker_name: project.worker_name,
      production_branch: project.production_branch,
      compatibility_date: project.compatibility_date,
      build_command: project.build_command,
      output_dir: project.output_dir,
      root_directory: project.root_directory,
      workers_dev_url: project.workers_dev_url,
      zone_id: project.zone_id,
      custom_domains: project.custom_domains,
      canonical_host: project.canonical_host,
      ...(project.build_poll_budget_seconds === undefined ? {} : { build_poll_budget_seconds: project.build_poll_budget_seconds }),
      dry_run: dryRun,
    },
    outputs: { log_path: path.join(path.dirname(logPath), dryRun ? "workers-smoke-prep.log" : "workers-prep.log") },
  }, {});
};

const runSmokeHandoff = async (handoff: SetupHandoff): Promise<string[]> => {
  if (handoff.inputs.smoke === undefined) halt("INVALID_HANDOFF", "smoke_handoff requires inputs.smoke", "prep/smoke-handoff");
  const smoke = handoff.inputs.smoke;
  const approvedPublicHostname = handoff.inputs.approved_public_hostname;
  if (approvedPublicHostname !== smoke.canonical_host || smoke.custom_domains.length !== 1 || smoke.custom_domains[0] !== approvedPublicHostname) {
    halt("MISSING_APPROVAL", "smoke_handoff requires inputs.approved_public_hostname to be the only custom domain and match inputs.smoke.canonical_host", "prep/smoke-handoff", {
      approved_public_hostname: approvedPublicHostname,
      canonical_host: smoke.canonical_host,
      custom_domains: smoke.custom_domains,
    });
  }
  const config = projectConfigFromProject(smoke);
  await writeYaml(smoke.project_config_path, config, projectDeploySchema);
  await writePrepHandoff(smoke, handoff.outputs.log_path, true);
  await writeJsonAtomic(smoke.bring_up_handoff_path, {
    $schema: "handoff-v1",
    objective: "run guarded Workers smoke bring_up",
    inputs: {
      deploy_action: "bring_up",
      project_root: smoke.project_root,
      project_config_path: smoke.project_config_path,
      registry_path: handoff.inputs.registry_path,
      dry_run: true,
    },
    outputs: { log_path: path.join(path.dirname(handoff.outputs.log_path), "workers-smoke-bring-up.log") },
  }, {});
  return [smoke.project_config_path, smoke.prep_handoff_path, smoke.bring_up_handoff_path];
};

const runProvisionHandoff = async (handoff: SetupHandoff): Promise<string[]> => {
  if (handoff.inputs.provision === undefined) halt("INVALID_HANDOFF", "provision_handoff requires inputs.provision", "prep/provision-handoff");
  const provision = handoff.inputs.provision;
  const registry = await readRegistry(handoff.inputs.registry_path, "prep/provision-handoff");
  const account = registry.accounts.find((entry) => entry.label === provision.account_label) ?? halt("INVALID_CONFIG", "account_label not found in deploy registry", "prep/provision-handoff", { account_label: provision.account_label });
  const githubToken = resolveGithubToken(account);
  const repoId = githubToken === null
    ? provision.repo_id ?? halt("INVALID_HANDOFF", "provision_handoff without github_token_env requires inputs.provision.repo_id", "prep/provision-handoff")
    : (await provisionRepository({
      owner: provision.repo_owner,
      name: provision.repo_name,
      project_root: provision.project_root,
      production_branch: provision.production_branch,
      github_token: githubToken,
      dry_run: handoff.inputs.dry_run === true,
      policy: provision.repo_create_policy === "create-then-read-id"
        ? { mode: "create-then-read-id", visibility: provision.repo_visibility }
        : { mode: "resolve-only" },
    })).repo_id;
  const project = { ...provision, repo_id: repoId };
  const config = projectConfigFromProject(project);
  await writeYaml(project.project_config_path, config, projectDeploySchema);
  await writePrepHandoff(project, handoff.outputs.log_path, false);
  return [project.project_config_path, project.prep_handoff_path, `Repo id: ${repoId}`];
};

const runGuardedSmoke = async (handoff: SetupHandoff): Promise<string> => {
  if (handoff.inputs.deploy_handoff_path === undefined) halt("INVALID_HANDOFF", "guarded_smoke requires inputs.deploy_handoff_path", "validation/guarded-smoke");
  const deployHandoff = await readJsonFile<{ inputs: { deploy_action: string } }>(handoff.inputs.deploy_handoff_path);
  if (deployHandoff.inputs.deploy_action === "go_live") halt("GO_LIVE_REFUSED", "setup smoke may only run prep or bring_up", "validation/guarded-smoke");
  const script = deployHandoff.inputs.deploy_action === "prep"
    ? ".claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts"
    : deployHandoff.inputs.deploy_action === "bring_up"
      ? ".claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts"
      : halt("INVALID_HANDOFF", "expected deploy_action prep or bring_up", "validation/guarded-smoke");
  const process = Bun.spawn(["bun", script, handoff.inputs.deploy_handoff_path], { stdout: "pipe", stderr: "pipe" });
  const [exitCode, stdout, stderr] = await Promise.all([
    process.exited,
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
  ]);
  if (exitCode !== 0) halt("SMOKE_FAILED", stderr.length > 0 ? stderr : stdout, "validation/guarded-smoke", { exit_code: exitCode });
  return handoff.inputs.deploy_handoff_path;
};

export const runSetup = async (handoffPath: string): Promise<void> => {
  const handoff = await parseHandoff(handoffPath);
  const readinessPath = handoff.outputs.readiness_path ?? path.join(path.dirname(handoff.outputs.log_path), "setup-readiness.json");
  const envTemplatePath = handoff.outputs.env_template_path ?? path.join(path.dirname(handoff.outputs.log_path), "setup.env.local.template");
  const operatorGuidancePath = handoff.outputs.operator_guidance_path ?? path.join(path.dirname(handoff.outputs.log_path), "setup-operator-guidance.md");
  const dryRun = handoff.inputs.dry_run === true;
  try {
    if (handoff.inputs.setup_action === "doctor") {
      const readiness = await buildReadiness(handoff.inputs.registry_path, dryRun, handoff.inputs.smoke);
      const registry = await readRegistry(handoff.inputs.registry_path, "phases/doctor");
      await writeJsonAtomic(readinessPath, readiness, setupReadinessSchema);
      await writeEnvTemplate(registry, envTemplatePath);
      await writeOperatorGuidance(operatorGuidancePath, readiness, envTemplatePath);
      await writeDone(handoff.outputs.log_path, [
        `Readiness: ${readinessPath}`,
        `Env template: ${envTemplatePath}`,
        `Operator guidance: ${operatorGuidancePath}`,
        ...bunVisibilityLines(registry),
      ]);
      return;
    }
    if (handoff.inputs.setup_action === "repair_registry") {
      const repairedLines = await runRegistryRepair(handoff, envTemplatePath);
      await writeDone(handoff.outputs.log_path, repairedLines);
      return;
    }
    if (handoff.inputs.setup_action === "smoke_handoff") {
      const generated = await runSmokeHandoff(handoff);
      await writeDone(handoff.outputs.log_path, generated.map((entry) => `Generated: ${entry}`));
      return;
    }
    if (handoff.inputs.setup_action === "provision_handoff") {
      const generated = await runProvisionHandoff(handoff);
      await writeDone(handoff.outputs.log_path, generated.map((entry) => `Generated: ${entry}`));
      return;
    }
    const smokePath = await runGuardedSmoke(handoff);
    await writeDone(handoff.outputs.log_path, [`Smoke: ${smokePath}`]);
  } catch (error) {
    if (error instanceof SetupHalt || error instanceof DeployHalt) {
      await writeDone(handoff.outputs.log_path, [`HALT: ${error.message}`, `Phase: ${error.phase}`]);
    }
    throw error;
  }
};
