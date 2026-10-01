#!/usr/bin/env bun
/**
 * launch-core.ts -- pre-OAuth launch preflight and post-conversion pin check.
 *
 * U2 skeleton: exports CodedError (copied from scripts/import.ts),
 * runLaunchPreflight and assertEmdashPin. U4 extends this file at the
 * clearly-marked gated-launch placeholder with runLaunch/recoverGateClose.
 *
 * runLaunchPreflight validates the registry and deploy config exactly once
 * before use, resolves the account by deploy config account_label, halts
 * LAUNCH_PREFLIGHT_FAILED naming env var names only when any registry
 * emdash key (email_sender_domain_env, admin_email_env, footer_label_env)
 * is missing or its env value is empty, halts naming the missing role and
 * dir when public/images/brand/ lacks logo.* or favicon.*, halts pointing
 * to the L10 join extension when evidence launch.json records a verified
 * import unless worker.runtime is already emdash (rerun pass), then writes
 * worker.runtime: emdash (and review.mode: off when a review block exists)
 * into deploy.yaml, writes preflight.json to the evidence dir, and prints
 * the workers.dev OAuth callback plus the verified-email note. It reads no
 * EMDASH_OAUTH_GITHUB_* value and calls no Cloudflare API.
 *
 * assertEmdashPin reads <projectRoot>/package.json dependencies and passes
 * any exact equal emdash + @emdash-cms/cloudflare pair, halting
 * EMDASH_PIN_INVALID on a range or unequal pair.
 *
 * Failure codes: LAUNCH_PREFLIGHT_FAILED, EMDASH_PIN_INVALID.
 */

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { dump as dumpYaml, load as loadYaml } from "js-yaml";
import { readSecret } from "../../_shared/libraries/secret-env";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";

export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface RunLaunchPreflightInput {
  projectRoot: string;
  registryPath: string;
  deployConfigPath: string;
  evidenceDir: string;
}

export interface RunLaunchPreflightResult {
  callbackUrl: string;
  evidencePath: string;
  deployConfigPath: string;
}

const EMDASH_ENV_KEYS = ["email_sender_domain_env", "admin_email_env", "footer_label_env"] as const;
type EmdashEnvKey = (typeof EMDASH_ENV_KEYS)[number];

const parseYamlFile = (raw: string, label: string): unknown => {
  try {
    return loadYaml(raw);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", label + " is not valid YAML/JSON: " + message);
  }
};

// Minimal structural validation, called exactly once per file before use.
// Full project-deploy schema requires worker.emdash when runtime is emdash
// and custom_domains minItems 1, but preflight itself writes runtime before
// the emdash block lands and runs before go-live domains exist, so it
// accepts those intermediate states.
const validateRegistry = (raw: unknown): DeployAccountsRegistry => {
  if (!isRecord(raw)) throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry must be an object");
  if (raw["_schema_version"] !== "1.0.0") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry _schema_version must be 1.0.0");
  }
  const accounts = raw["accounts"];
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry accounts must be a non-empty array");
  }
  for (const entry of accounts) {
    if (!isRecord(entry) || typeof entry["label"] !== "string" || entry["label"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account label must be a non-empty string");
    }
    if (typeof entry["workers_dev_subdomain"] !== "string" || entry["workers_dev_subdomain"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account " + JSON.stringify(entry["label"]) + " has no workers_dev_subdomain");
    }
    if (entry["emdash"] !== undefined && !isRecord(entry["emdash"])) {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "registry account " + JSON.stringify(entry["label"]) + " emdash must be an object");
    }
  }
  return raw as unknown as DeployAccountsRegistry;
};

const validateDeployConfig = (raw: unknown): ProjectDeployConfig => {
  if (!isRecord(raw)) throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config must be an object");
  if (raw["_schema_version"] !== "4.0.0") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config _schema_version must be 4.0.0");
  }
  if (typeof raw["account_label"] !== "string" || raw["account_label"] === "") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config has no account_label string");
  }
  const worker = raw["worker"];
  if (!isRecord(worker) || typeof worker["name"] !== "string" || worker["name"] === "") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config worker.name must be a non-empty string");
  }
  if (worker["runtime"] !== undefined && worker["runtime"] !== "static" && worker["runtime"] !== "emdash") {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config worker.runtime must be static or emdash");
  }
  const review = raw["review"];
  if (review !== undefined) {
    if (!isRecord(review) || (review["mode"] !== "on" && review["mode"] !== "off")) {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config review.mode must be on or off");
    }
    if (typeof review["wrapper_path"] !== "string" || review["wrapper_path"] === "") {
      throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "deploy config review.wrapper_path must be a non-empty string");
    }
  }
  return raw as unknown as ProjectDeployConfig;
};

export async function runLaunchPreflight(input: RunLaunchPreflightInput): Promise<RunLaunchPreflightResult> {
  const projectRoot = path.resolve(input.projectRoot);
  const registryPath = path.resolve(input.registryPath);
  const deployConfigPath = path.resolve(input.deployConfigPath);
  const evidenceDir = path.resolve(input.evidenceDir);

  // Validate registry + deploy config exactly once before use.
  const registry = validateRegistry(parseYamlFile(await readFile(registryPath, "utf8"), registryPath));
  const config = validateDeployConfig(parseYamlFile(await readFile(deployConfigPath, "utf8"), deployConfigPath));

  const account = registry.accounts.find((entry) => entry.label === config.account_label);
  if (account === undefined) {
    throw new CodedError(
      "LAUNCH_PREFLIGHT_FAILED",
      "account_label " + JSON.stringify(config.account_label) + " not found in registry",
    );
  }

  // Import guard: a verified import means later offers join via L10, except
  // the rerun that already wrote worker.runtime: emdash.
  const launchJsonPath = path.join(evidenceDir, "launch.json");
  if (existsSync(launchJsonPath)) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await readFile(launchJsonPath, "utf8")) as unknown;
    } catch {
      parsed = null;
    }
    const verification = isRecord(parsed) && isRecord(parsed["import"])
      ? (parsed["import"] as Record<string, unknown>)["verification"]
      : undefined;
    if (verification === "verified" && config.worker.runtime !== "emdash") {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "launch.json records a verified import; later offers use the L10 emdash-offer-join extension, not a rerun of this launch",
      );
    }
  }

  // Env-name checks: names only, never values.
  let adminEnvName = "";
  const emdashBlock = (account.emdash ?? {}) as Record<string, unknown>;
  for (const key of EMDASH_ENV_KEYS) {
    const envName = emdashBlock[key as string] as unknown;
    if (typeof envName !== "string" || envName.length === 0) {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "registry account " + JSON.stringify(account.label) + " has no emdash." + (key as string),
      );
    }
    if ((key as string) === "admin_email_env") adminEnvName = envName;
    const secret = readSecret(envName);
    if (!secret.ok) {
      throw new CodedError(
        "LAUNCH_PREFLIGHT_FAILED",
        "env var " + envName + " is not set (named by registry emdash." + (key as string) + ")",
      );
    }
  }

  // Brand files: any logo.* and favicon.* under public/images/brand/.
  const brandDir = path.join(projectRoot, "public", "images", "brand");
  let brandFiles: string[] = [];
  try {
    brandFiles = await readdir(brandDir);
  } catch {
    brandFiles = [];
  }
  const hasLogo = brandFiles.some((name) => /^logo\..+/.test(name));
  const hasFavicon = brandFiles.some((name) => /^favicon\..+/.test(name));
  if (!hasLogo) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "logo file missing: " + brandDir + " needs logo.*");
  }
  if (!hasFavicon) {
    throw new CodedError("LAUNCH_PREFLIGHT_FAILED", "favicon file missing: " + brandDir + " needs favicon.*");
  }

  const workerName = config.worker.name;
  const subdomain = account.workers_dev_subdomain;
  const callbackUrl = "https://" + workerName + "." + subdomain + ".workers.dev/_emdash/api/auth/oauth/github/callback";

  // Persist runtime + review mode. No schema re-validation on write: the
  // emdash deploy block lands later, and the brief requires only these keys.
  const nextConfig = {
    ...config,
    worker: { ...config.worker, runtime: "emdash" as const },
    ...(config.review === undefined ? {} : { review: { ...config.review, mode: "off" as const } }),
  };
  await writeFile(deployConfigPath, dumpYaml(nextConfig, { lineWidth: 120, noRefs: true }));

  await mkdir(evidenceDir, { recursive: true });
  const evidencePath = path.join(evidenceDir, "preflight.json");
  const evidence = {
    worker: workerName,
    subdomain,
    callbackUrl,
    accountLabel: account.label,
    envVars: [...EMDASH_ENV_KEYS].map((key) => {
      const name = emdashBlock[key as string] as unknown;
      return typeof name === "string" ? name : key;
    }),
    runtime: "emdash",
    ...(nextConfig.review === undefined ? {} : { reviewMode: nextConfig.review.mode }),
    iso_timestamp: new Date().toISOString(),
  };
  await writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");

  console.log("OAuth callback: " + callbackUrl);
  console.log(
    "The agency admin's GitHub account must carry the admin email (" + adminEnvName + ") as a verified email.",
  );

  return { callbackUrl, evidencePath, deployConfigPath };
}

const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;

export function assertEmdashPin(projectRoot: string): { emdash: string; cloudflare: string } {
  const pkgPath = path.join(path.resolve(projectRoot), "package.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(pkgPath, "utf8")) as unknown;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("EMDASH_PIN_INVALID", "package.json unreadable: " + message);
  }
  const deps = isRecord(parsed) && isRecord(parsed["dependencies"])
    ? (parsed["dependencies"] as Record<string, unknown>)
    : null;
  const emdash = deps?.["emdash"];
  const cloudflare = deps?.["@emdash-cms/cloudflare"];
  if (typeof emdash !== "string" || typeof cloudflare !== "string" || emdash === "" || cloudflare === "") {
    throw new CodedError("EMDASH_PIN_INVALID", "package.json dependencies must pin exact equal emdash and @emdash-cms/cloudflare versions");
  }
  if (!EXACT_VERSION.test(emdash) || !EXACT_VERSION.test(cloudflare)) {
    throw new CodedError(
      "EMDASH_PIN_INVALID",
      "emdash pin must be exact, got emdash=" + JSON.stringify(emdash) + " cloudflare=" + JSON.stringify(cloudflare),
    );
  }
  if (emdash !== cloudflare) {
    throw new CodedError(
      "EMDASH_PIN_INVALID",
      "emdash pin must be equal, got emdash=" + JSON.stringify(emdash) + " cloudflare=" + JSON.stringify(cloudflare),
    );
  }
  return { emdash, cloudflare };
}

// U4: gated launch section
// U4 owns runLaunch, recoverGateClose, and all gate/bringup/import logic.
// This U2 skeleton ends here; do not implement launch logic above this line.
