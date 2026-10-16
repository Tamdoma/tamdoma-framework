import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type {
  DeployAccountsRegistry,
  EmdashEntryProof,
  EmdashPlacement,
  EmdashPreflightEvidence,
  ProjectDeployConfig,
  ResolvedEmdashAccount,
} from "./contracts";
import type { CfRestClient } from "./cf-rest";
import { DeployHalt, halt } from "./halt-codes";
import { readSecret } from "../../../_shared/libraries/secret-env";
import { assertWranglerVersion } from "./wrangler-runner";

export type EmdashBindingKind = "d1" | "r2" | "kv" | "images" | "send_email";

export type EmdashBinding = { kind: EmdashBindingKind; name: string };

export const EMDASH_REQUIRED_BINDINGS: readonly EmdashBinding[] = [
  { kind: "d1", name: "DB" },
  { kind: "r2", name: "MEDIA" },
  { kind: "kv", name: "SESSION" },
  { kind: "images", name: "IMAGES" },
  { kind: "send_email", name: "EMAIL" },
];

export const EMDASH_DRILL_BINDINGS: readonly EmdashBinding[] = EMDASH_REQUIRED_BINDINGS.filter(
  (binding) => binding.name !== "EMAIL",
);

// Kit-fixed worker entry. The adapter overwrites main in its generated config,
// so the project value is convention, not input. The kit owns src/worker.ts.
export const EMDASH_WORKER_MAIN = "./src/worker.ts";

export type EmdashWranglerInput = {
  name: string;
  compatibilityDate: string;
  d1Name: string;
  d1Id: string;
  mediaBucket: string;
  kvId: string;
  placement: EmdashPlacement;
  siteUrl: string;
  crons: string[];
  workersDev: boolean;
  routes: string[];
};

export type EmdashDrillInput = {
  name: string;
  compatibilityDate: string;
  d1Name: string;
  d1Id: string;
  mediaBucket: string;
  kvId: string;
  siteUrl: string;
};

export type EmdashWranglerConfig = {
  name: string;
  main: string;
  compatibility_date: string;
  d1_databases: Array<{ binding: string; database_name: string; database_id: string }>;
  kv_namespaces: Array<{ binding: string; id: string }>;
  r2_buckets: Array<{ binding: string; bucket_name: string }>;
  images: { binding: string };
  send_email?: Array<{ name: string }>;
  vars: { EMDASH_SITE_URL: string };
  triggers: { crons: string[] };
  placement?: EmdashPlacement;
  compatibility_flags: string[];
  observability: { enabled: true };
  workers_dev: boolean;
  routes: Array<{ pattern: string; custom_domain: true }>;
};

type RenderedBindingIds = { d1Id: string; d1Name: string; mediaBucket: string; kvId: string };

const assertBindingIds = (input: RenderedBindingIds): void => {
  if (input.d1Id.length === 0) {
    halt("INVALID_CONFIG", "emdash render requires the allocated D1 database id", "validation/emdash-render", { member: "d1Id" });
  }
  if (input.kvId.length === 0) {
    halt("INVALID_CONFIG", "emdash render requires the allocated session KV namespace id", "validation/emdash-render", { member: "kvId" });
  }
  if (input.mediaBucket.length === 0) {
    halt("INVALID_CONFIG", "emdash render requires the media R2 bucket name", "validation/emdash-render", { member: "mediaBucket" });
  }
};

const bindingEntries = (input: RenderedBindingIds, includeEmail: boolean): Pick<
  EmdashWranglerConfig,
  "d1_databases" | "kv_namespaces" | "r2_buckets" | "images" | "send_email"
> => ({
  d1_databases: [{ binding: "DB", database_name: input.d1Name, database_id: input.d1Id }],
  kv_namespaces: [{ binding: "SESSION", id: input.kvId }],
  r2_buckets: [{ binding: "MEDIA", bucket_name: input.mediaBucket }],
  images: { binding: "IMAGES" },
  ...(includeEmail ? { send_email: [{ name: "EMAIL" }] } : {}),
});

export const renderEmdashWranglerConfig = (input: EmdashWranglerInput): EmdashWranglerConfig => {
  assertBindingIds(input);
  return {
    name: input.name,
    main: EMDASH_WORKER_MAIN,
    compatibility_date: input.compatibilityDate,
    ...bindingEntries(input, true),
    vars: { EMDASH_SITE_URL: input.siteUrl },
    triggers: { crons: input.crons },
    placement: input.placement,
    compatibility_flags: ["nodejs_compat"],
    observability: { enabled: true },
    workers_dev: input.workersDev,
    routes: input.routes.map((hostname) => ({ pattern: hostname, custom_domain: true })),
  };
};

export const renderEmdashDrillConfig = (input: EmdashDrillInput): EmdashWranglerConfig => {
  assertBindingIds(input);
  return {
    name: input.name,
    main: EMDASH_WORKER_MAIN,
    compatibility_date: input.compatibilityDate,
    ...bindingEntries(input, false),
    vars: { EMDASH_SITE_URL: input.siteUrl },
    triggers: { crons: [] },
    compatibility_flags: ["nodejs_compat"],
    observability: { enabled: true },
    workers_dev: true,
    routes: [],
  };
};

const DEFAULT_WORKER_SECRET_ENVS = ["EMDASH_OAUTH_GITHUB_CLIENT_ID", "EMDASH_OAUTH_GITHUB_CLIENT_SECRET"] as const;

const EMDASH_ENV_DOC_HINT = " (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)";

export const resolveEmdashAccount = (
  registry: DeployAccountsRegistry,
  config: ProjectDeployConfig,
): ResolvedEmdashAccount => {
  const entry = registry.accounts.find((account) => account.label === config.account_label)
    ?? halt("INVALID_CONFIG", "account_label not found in deploy registry", "validation/preflight", { account_label: config.account_label });
  const senderDomainEnv = entry.emdash?.email_sender_domain_env
    ?? halt("INVALID_CONFIG", "account registry entry has no emdash.email_sender_domain_env", "validation/preflight", { account_label: config.account_label });
  const senderDomain = readSecret(senderDomainEnv);
  if (!senderDomain.ok) {
    halt("EMDASH_SENDER_DOMAIN_INVALID", `${senderDomainEnv} must hold the agency sender domain${EMDASH_ENV_DOC_HINT}`, "validation/emdash-preflight", { env_var: senderDomainEnv });
  }
  return {
    senderDomain: senderDomain.value,
    workerSecretEnvs: [...(entry.emdash?.worker_secret_envs ?? DEFAULT_WORKER_SECRET_ENVS)],
  };
};

type DeployedBindingList = {
  d1_databases?: Array<{ binding?: string; database_id?: string }>;
  kv_namespaces?: Array<{ binding?: string; id?: string }>;
  r2_buckets?: Array<{ binding?: string; bucket_name?: string }>;
  images?: { binding?: string };
  send_email?: Array<{ name?: string }>;
};

const bindingPresent = (config: DeployedBindingList, binding: EmdashBinding): boolean => {
  switch (binding.kind) {
    case "d1":
      return (config.d1_databases ?? []).some((entry) => entry.binding === binding.name && (entry.database_id ?? "").length > 0);
    case "kv":
      return (config.kv_namespaces ?? []).some((entry) => entry.binding === binding.name && (entry.id ?? "").length > 0);
    case "r2":
      return (config.r2_buckets ?? []).some((entry) => entry.binding === binding.name && (entry.bucket_name ?? "").length > 0);
    case "images":
      return config.images?.binding === binding.name;
    case "send_email":
      return (config.send_email ?? []).some((entry) => entry.name === binding.name);
  }
};

const readJsonFile = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as T;
  } catch {
    return null;
  }
};

export const assertEmdashDeployedConfig = async (
  projectRoot: string,
  requiredBindings: readonly EmdashBinding[],
): Promise<EmdashEntryProof> => {
  const phase = "validation/emdash-entry-proof";
  const receiptPath = path.resolve(projectRoot, ".wrangler/deploy/config.json");
  const receipt = await readJsonFile<{ configPath?: string }>(receiptPath);
  const configPathField = receipt?.configPath;
  if (configPathField === undefined) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "deploy receipt .wrangler/deploy/config.json missing configPath", phase, { receipt_path: receiptPath });
  }
  const resolvedConfigPath = path.resolve(path.dirname(receiptPath), configPathField);
  const expectedConfigPath = path.resolve(projectRoot, "dist/server/wrangler.json");
  if (resolvedConfigPath !== expectedConfigPath || !existsSync(resolvedConfigPath)) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "deploy receipt configPath does not resolve to an existing dist/server/wrangler.json", phase, {
      config_path: configPathField,
      resolved_config_path: resolvedConfigPath,
    });
  }
  const deployed = await readJsonFile<{ main?: string } & DeployedBindingList>(resolvedConfigPath);
  if (deployed === null || deployed.main === undefined) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "dist/server/wrangler.json missing main", phase, { config_path: resolvedConfigPath });
  }
  const mainField = deployed.main;
  const resolvedMain = path.resolve(path.dirname(resolvedConfigPath), mainField);
  if (!existsSync(resolvedMain)) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "dist/server/wrangler.json main file does not exist", phase, { main: mainField });
  }
  const workerEntry = path.resolve(projectRoot, "src/worker.ts");
  if (!existsSync(workerEntry)) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "src/worker.ts does not exist", phase, { worker_entry: workerEntry });
  }
  for (const binding of requiredBindings) {
    if (!bindingPresent(deployed, binding)) {
      halt("EMDASH_ENTRY_PROOF_FAILED", `deployed config is missing required binding ${binding.name}`, phase, { binding: binding.name, kind: binding.kind });
    }
  }
  return {
    config_path: resolvedConfigPath,
    main: resolvedMain,
    bindings: requiredBindings.map((binding) => binding.name),
  };
};

const PERMISSION_MISSING_10000 = /(^|\D)10000(\D|$)/;

export const toPermissionHalt = (error: unknown, permission: string): never => {
  if (error instanceof DeployHalt) {
    const status = error.context.status;
    if (status === 401 || status === 403 || PERMISSION_MISSING_10000.test(error.message)) {
      halt("EMDASH_TOKEN_PERMISSION_MISSING", `Cloudflare API token is missing ${permission}`, error.phase, {
        permission,
        ...(status === undefined ? {} : { status }),
      });
    }
  }
  throw error;
};

export const translateAllocationFailure = (error: unknown, surface: string): never => {
  if (error instanceof DeployHalt) {
    if (PERMISSION_MISSING_10000.test(error.message)) {
      halt("EMDASH_TOKEN_PERMISSION_MISSING", `Cloudflare API token is missing permission for ${surface}`, error.phase, { permission: surface });
    }
    throw error;
  }
  halt(
    "EMDASH_RESOURCE_CREATE_FAILED",
    error instanceof Error ? error.message : String(error),
    "bring_up/allocation",
    { surface },
  );
};

export const assertNoSiteUrlRefusal = (body: string): void => {
  if (/set\s+siteurl/i.test(body)) {
    halt("EMDASH_ENTRY_PROOF_FAILED", "setup page refused with a missing siteUrl", "validation/emdash-entry-proof");
  }
};

const DRY_RUN_GZIP_CAP_KIB = 10240;

export const parseDryRunGzipSize = (stdout: string): { gzipKib: number; withinCap: boolean } => {
  const match = stdout.match(/gzip:\s*([\d.]+)\s*KiB/i);
  if (match === null) {
    halt("EMDASH_BUILD_FAILED", "wrangler dry-run output has no gzip KiB figure", "validation/emdash-preflight");
  }
  const gzipKib = Number.parseFloat(match[1]);
  return { gzipKib, withinCap: gzipKib <= DRY_RUN_GZIP_CAP_KIB };
};

const readSurface = async <T>(permission: string, read: () => Promise<T>): Promise<T> => {
  try {
    return await read();
  } catch (error) {
    return toPermissionHalt(error, permission);
  }
};

export const emdashWranglerPin = async (): Promise<string> =>
  (await readFile(new URL("../../data/wrangler-emdash-version.txt", import.meta.url), "utf8")).trim();

const senderZoneCandidates = (senderDomain: string): string[] => {
  const labels = senderDomain.split(".");
  const candidates: string[] = [];
  for (let drop = 0; drop <= labels.length - 2; drop += 1) {
    candidates.push(labels.slice(drop).join("."));
  }
  return candidates;
};

export const resolveSenderZoneId = async (client: CfRestClient, senderDomain: string): Promise<string> => {
  for (const candidate of senderZoneCandidates(senderDomain)) {
    const zoneId = await readSurface("Zone Read", () => client.zoneByName(candidate));
    if (zoneId !== null) return zoneId;
  }
  halt("EMDASH_SENDER_DOMAIN_INVALID", "Cloudflare zone not found for the sender domain", "validation/emdash-preflight", {
    sender_domain: senderDomain,
  });
};

export const runEmdashPreflight = async (
  client: CfRestClient,
  account: ResolvedEmdashAccount,
  projectRoot: string,
): Promise<EmdashPreflightEvidence> => {
  const phase = "validation/emdash-preflight";
  const subscriptions = await readSurface("Billing Read", () => client.accountSubscriptions());
  const workersPaid = subscriptions.some((entry) => entry.rate_plan.id === "workers_paid" && entry.state === "Paid");
  if (!workersPaid) halt("EMDASH_PLAN_MISSING", "account lacks a paid Workers plan", phase, { plan: "workers_paid" });
  const imagesPaid = subscriptions.some(
    (entry) => entry.product.name === "prod_stream" && entry.rate_plan.id.startsWith("images_") && entry.state === "Paid",
  );
  if (!imagesPaid) halt("EMDASH_PLAN_MISSING", "account lacks a paid Images plan", phase, { plan: "images" });

  await readSurface("Workers Scripts Edit", () => client.listWorkerScripts());
  const d1Databases = await readSurface("D1 Edit", () => client.listD1Databases());
  await readSurface("R2 Edit", () => client.listR2Buckets());
  await readSurface("Workers KV Storage Edit", () => client.listKvNamespaces());
  await readSurface("Access: Apps and Policies Edit", () => client.listAccessApps());
  await readSurface("Access: Service Tokens Edit", () => client.listAccessServiceTokens());

  const senderZoneId = await resolveSenderZoneId(client, account.senderDomain);
  const subdomains = await readSurface("Email Sending Edit", () => client.listEmailSendingSubdomains(senderZoneId));
  const senderEnabled = subdomains.some((entry) => entry.name === account.senderDomain && entry.enabled === true);
  if (!senderEnabled) {
    halt("EMDASH_SENDER_DOMAIN_INVALID", "sender domain is not an enabled email sending subdomain", phase, { sender_domain: account.senderDomain });
  }

  for (const envName of account.workerSecretEnvs) {
    const secret = readSecret(envName);
    if (!secret.ok) {
      halt("EMDASH_SECRET_ENV_MISSING", `${envName} must be set for the worker secret${EMDASH_ENV_DOC_HINT}`, phase, { env_var: envName });
    }
  }

  const wranglerVersion = await emdashWranglerPin();
  await assertWranglerVersion(wranglerVersion, projectRoot);

  return {
    workers_paid: true,
    images_paid: true,
    sender_domain: account.senderDomain,
    secret_envs: account.workerSecretEnvs,
    wrangler_version: wranglerVersion,
    d1_count: d1Databases.length,
  };
};
