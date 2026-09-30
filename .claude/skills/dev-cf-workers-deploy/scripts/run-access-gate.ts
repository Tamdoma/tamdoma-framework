#!/usr/bin/env bun

import { readFile, writeFile } from "fs/promises";
import path from "path";
import { load } from "js-yaml";
import { closeGate, openGate, pathFreezePlan, proveGate, workerGatePlan } from "./libraries/access-gate";
import type { GatePlan, GateRecord } from "./libraries/access-gate";
import { createCfRestClient, type CfRestClient } from "./libraries/cf-rest";
import type { DeployAccountsRegistry, ProjectDeployConfig } from "./libraries/contracts";
import { resolveAccount } from "./libraries/env-resolver";
import { DeployHalt, halt } from "./libraries/halt-codes";
import { validateForHalt } from "./libraries/json-schema";
import { redact } from "../../_shared/libraries/secret-env";

const PHASE = "access-gate";

const readSchema = async (url: URL): Promise<object> => {
  const schema = JSON.parse(await readFile(url, "utf8")) as Record<string, unknown>;
  delete schema.$id;
  return schema;
};

const registrySchema = await readSchema(new URL("../data/deploy-accounts.schema.json", import.meta.url));
const projectDeploySchema = await readSchema(new URL("../data/project-deploy.schema.json", import.meta.url));

const readRegistry = async (registryPath: string): Promise<DeployAccountsRegistry> => {
  const value = load(await readFile(registryPath, "utf8"));
  const validation = validateForHalt(registrySchema, value);
  if (!validation.ok) {
    halt("INVALID_CONFIG", `deploy accounts registry schema validation failed: ${validation.errors}`, PHASE, {
      registry_path: registryPath,
    });
  }
  return value as DeployAccountsRegistry;
};

const readProjectConfig = async (configPath: string): Promise<ProjectDeployConfig> => {
  const value = load(await readFile(configPath, "utf8"));
  const validation = validateForHalt(projectDeploySchema, value);
  if (!validation.ok) {
    halt("INVALID_CONFIG", `project deploy config schema validation failed: ${validation.errors}`, PHASE, {
      config_path: configPath,
    });
  }
  return value as ProjectDeployConfig;
};

const resolveWorkerTag = async (client: CfRestClient, workerName: string): Promise<string> =>
  (await client.listWorkerScripts()).find((script) => script.id === workerName)?.tag ??
  halt("INVALID_CONFIG", "worker script not found in the account", PHASE, { worker_name: workerName });

export type CheckOptions = {
  plan: "worker" | "paths";
  adminEmailEnv: string;
  allow: string[];
  bypass: string[];
  projectRoot: string;
  projectConfigPath: string;
  registryPath: string;
};

export type CloseOptions = { projectConfigPath: string; registryPath: string };

export type RunResult = { recordPath: string; record: GateRecord };

export type RunDeps = { createClient?: typeof createCfRestClient; fetch?: typeof globalThis.fetch };

export const runCheck = async (options: CheckOptions, deps?: RunDeps): Promise<RunResult> => {
  const resolvedProjectConfigPath = path.resolve(options.projectRoot, options.projectConfigPath);
  const recordPath = path.join(path.dirname(resolvedProjectConfigPath), "access-gate.json");
  const registry = await readRegistry(path.resolve(options.registryPath));
  const config = await readProjectConfig(resolvedProjectConfigPath);
  const adminEmail = process.env[options.adminEmailEnv] ?? "";
  if (adminEmail.trim().length === 0) {
    halt("INVALID_CONFIG", "admin email must be non-empty", PHASE, { env_var: options.adminEmailEnv });
  }
  const account = resolveAccount(registry, config);
  const client = (deps?.createClient ?? createCfRestClient)(account, false);
  const plan: GatePlan =
    options.plan === "worker"
      ? workerGatePlan(await resolveWorkerTag(client, config.worker.name), adminEmail, config.worker.workers_dev_url)
      : pathFreezePlan(config.worker.canonical_host, options.allow, options.bypass, adminEmail, config);
  const { record, credentials } = await openGate(client, plan, recordPath);
  await proveGate(record, credentials, { fetch: deps?.fetch ?? globalThis.fetch });
  await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");
  await closeGate(client, record, recordPath);
  return { recordPath, record };
};

export const runClose = async (options: CloseOptions, deps?: Pick<RunDeps, "createClient">): Promise<RunResult> => {
  const resolvedProjectConfigPath = path.resolve(options.projectConfigPath);
  const recordPath = path.join(path.dirname(resolvedProjectConfigPath), "access-gate.json");
  const registry = await readRegistry(path.resolve(options.registryPath));
  const config = await readProjectConfig(resolvedProjectConfigPath);
  const record = JSON.parse(await readFile(recordPath, "utf8")) as GateRecord;
  const account = resolveAccount(registry, config);
  const client = (deps?.createClient ?? createCfRestClient)(account, false);
  await closeGate(client, record, recordPath);
  return { recordPath, record };
};

const USAGE =
  "usage: run-access-gate.ts check --plan worker|paths --admin-email-env <NAME> [--allow <path>...] [--bypass <path>...] --project-root <dir> --project-config <path> --registry <path>\n" +
  "       run-access-gate.ts close --project-config <path> --registry <path>";

type ParsedArgs = { command: "check"; options: CheckOptions } | { command: "close"; options: CloseOptions };

const takeValue = (args: string[], index: number): string | null => {
  const value = args[index + 1];
  return value === undefined || value.startsWith("--") ? null : value;
};

const parseCheck = (args: string[]): CheckOptions | null => {
  let plan: "worker" | "paths" | null = null;
  let adminEmailEnv: string | null = null;
  let projectRoot: string | null = null;
  let projectConfigPath: string | null = null;
  let registryPath: string | null = null;
  const allow: string[] = [];
  const bypass: string[] = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--plan") {
      const value = takeValue(args, index);
      if (value !== "worker" && value !== "paths") return null;
      plan = value;
      index += 1;
    } else if (arg === "--allow" || arg === "--bypass") {
      const value = takeValue(args, index);
      if (value === null) return null;
      (arg === "--allow" ? allow : bypass).push(value);
      index += 1;
    } else if (arg === "--admin-email-env" || arg === "--project-root" || arg === "--project-config" || arg === "--registry") {
      const value = takeValue(args, index);
      if (value === null) return null;
      if (arg === "--admin-email-env") adminEmailEnv = value;
      else if (arg === "--project-root") projectRoot = value;
      else if (arg === "--project-config") projectConfigPath = value;
      else registryPath = value;
      index += 1;
    } else {
      return null;
    }
  }
  if (plan === null || adminEmailEnv === null || projectRoot === null || projectConfigPath === null || registryPath === null) {
    return null;
  }
  if (plan === "paths" && allow.length === 0) return null;
  return { plan, adminEmailEnv, allow, bypass, projectRoot, projectConfigPath, registryPath };
};

const parseClose = (args: string[]): CloseOptions | null => {
  let projectConfigPath: string | null = null;
  let registryPath: string | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--project-config" || arg === "--registry") {
      const value = takeValue(args, index);
      if (value === null) return null;
      if (arg === "--project-config") projectConfigPath = value;
      else registryPath = value;
      index += 1;
    } else {
      return null;
    }
  }
  return projectConfigPath === null || registryPath === null ? null : { projectConfigPath, registryPath };
};

const parseArgs = (args: string[]): ParsedArgs | null => {
  const [command, ...rest] = args;
  if (command === "check") {
    const options = parseCheck(rest);
    return options === null ? null : { command, options };
  }
  if (command === "close") {
    const options = parseClose(rest);
    return options === null ? null : { command, options };
  }
  return null;
};

const main = async (): Promise<void> => {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed === null) {
    console.error(USAGE);
    process.exit(1);
  }
  try {
    if (parsed.command === "check") {
      const result = await runCheck(parsed.options);
      console.log(`record: ${result.recordPath}`);
      console.log(`proved ${result.record.proofs.prove?.checks.length ?? 0} checks; closed at ${result.record.closed_at ?? "unknown"}`);
    } else {
      const result = await runClose(parsed.options);
      console.log(`record: ${result.recordPath}`);
      console.log(`closed at ${result.record.closed_at ?? "unknown"}`);
    }
  } catch (error) {
    if (error instanceof DeployHalt) {
      console.error(redact(error.message));
      process.exit(1);
    }
    throw error;
  }
};

if (import.meta.main) await main();
