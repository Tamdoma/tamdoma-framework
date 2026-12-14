#!/usr/bin/env bun
/**
 * Root .env.example index verifier.
 *
 * env-example-drift prevents an operator copying .env.example and missing a
 * credential that code resolves (resolveSecret literals, browser-pack
 * secret_env, deploy accounts, framework defaults, integration profiles and
 * settings), or keeping a key nothing reads any more. Accepts the keys in any
 * order, with comments and blank lines between them.
 *
 * env-example-parse prevents a committed .env.example carrying a real value,
 * a duplicate key or a malformed line. Accepts KEY= with an empty value only.
 *
 * consumer-coverage prevents a reader silently dropping names after a code
 * change, which would make the drift check pass on a shrunken name set.
 * Accepts readers finding more names than LIVE_COVERAGE_EXPECTATIONS lists.
 *
 * The per-source collect failures (unreadable registry, invalid deploy-accounts
 * example, unparsable pack.yaml or source file) prevent a source being skipped
 * and its names treated as absent. Accepts test files, which are excluded from
 * the resolveSecret scan.
 */

import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import * as yaml from "js-yaml";
import { loadRegistry } from "../../../../../../integrations/_internal/registry";
import type { IntegrationConfig } from "../../../../../../integrations/_internal/types";
import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../index";
import {
  assertConsumerCoverage,
  assertNoDrift,
  collectDeployAccountEnvNamesFromRegistry,
  collectIntegrationProfileCredentialNamesFromConfigs,
  collectIntegrationSettingsEnvNamesFromConfigs,
  collectResolveSecretNamesFromSource,
  collectSecretEnvNamesFromValue,
  computeIndexDrift,
  parseExampleKeys,
} from "./verify-secret-env-index-shared";
import type { CoverageExpectation, DeclaredNameSources, DeployAccountsYaml } from "./verify-secret-env-index-shared";
import { runSelfTest } from "./verify-secret-env-index-self-test";

export {
  assertConsumerCoverage,
  collectDeployAccountEnvNamesFromRegistry,
  collectIntegrationProfileCredentialNamesFromConfigs,
  collectIntegrationSettingsEnvNamesFromConfigs,
  collectResolveSecretNamesFromSource,
  collectSecretEnvNamesFromValue,
  computeIndexDrift,
  parseExampleKeys,
} from "./verify-secret-env-index-shared";
export type { SecretEnvDriftReport } from "./verify-secret-env-index-shared";

// Maintenance note: new credential-resolution mechanism => add a reader + a coverage row.

const LIVE_COVERAGE_EXPECTATIONS: readonly CoverageExpectation[] = [
  { source: "resolveSecretLiterals", names: ["AHREFS_API_KEY", "MONKEY_INDEXER_API_KEY", "PRIMEINDEXER_API_KEY"] },
  { source: "deployAccounts", names: ["TAMDOMA_CF_ACCOUNT_ID", "TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN", "TAMDOMA_GITHUB_REPO_TOKEN"] },
  { source: "frameworkDefaultSecrets", names: ["TAMDOMA_ELEVENLABS_API_KEY"] },
  { source: "integrationProfileCredentials", names: ["SEO_SPIDER_SSH_KEY_PATH", "LENS_PROJECT_API_KEY_PROD", "LENS_PARTNER_API_KEY_PROD", "PORTAL_CLIENT_API_KEY_PROD", "PORTAL_PARTNER_API_KEY_PROD"] },
  { source: "integrationSettingsEnvs", names: ["LENS_PROJECT_ID_PROD", "SEO_SPIDER_SSH_HOST", "SEO_SPIDER_SSH_USER"] },
];

const normalizeRepoPath = (value: string): string => value.replace(/\\/g, "/");

interface CheckFailure {
  name: string;
  message: string;
}

function listFiles(repoRoot: string, relativeRoot: string, extension: string): string[] {
  const absoluteRoot = path.join(repoRoot, relativeRoot);
  const entries = fs.readdirSync(absoluteRoot, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const absolutePath = path.join(absoluteRoot, entry.name);
    const repoPath = normalizeRepoPath(path.relative(repoRoot, absolutePath));
    if (entry.isDirectory()) {
      files.push(...listFiles(repoRoot, repoPath, extension));
      continue;
    }
    if (entry.isFile() && repoPath.endsWith(extension)) {
      files.push(repoPath);
    }
  }
  return files;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function collectResolveSecretNames(repoRoot: string): Set<string> {
  const names = new Set<string>();
  const errors: string[] = [];
  for (const repoPath of [...listFiles(repoRoot, ".claude", ".ts"), ...listFiles(repoRoot, "integrations", ".ts")]) {
    const source = fs.readFileSync(path.join(repoRoot, repoPath), "utf8");
    if (!source.includes("resolveSecret")) continue;
    try {
      for (const name of collectResolveSecretNamesFromSource(source, repoPath)) {
        names.add(name);
      }
    } catch (error) {
      errors.push(`${repoPath}: ${describeError(error)}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
  return names;
}

function collectBrowserPackSecretEnvNames(repoRoot: string): Set<string> {
  const names = new Set<string>();
  const errors: string[] = [];
  for (const repoPath of listFiles(repoRoot, ".claude/browser-packs", "pack.yaml")) {
    try {
      const parsed = yaml.load(fs.readFileSync(path.join(repoRoot, repoPath), "utf8"));
      for (const name of collectSecretEnvNamesFromValue(parsed)) {
        names.add(name);
      }
    } catch (error) {
      errors.push(`${repoPath}: ${describeError(error)}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }
  return names;
}

function readDeployAccounts(repoRoot: string): DeployAccountsYaml {
  const registryPath = path.join(repoRoot, ".claude", "skills", "dev-cf-workers-deploy", "data", "deploy-accounts.example.yaml");
  const schemaPath = path.join(repoRoot, ".claude", "skills", "dev-cf-workers-deploy", "data", "deploy-accounts.schema.json");
  const parsed = yaml.load(fs.readFileSync(registryPath, "utf8"));
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });
  const validate = ajv.compile(schema);
  if (!validate(parsed)) {
    throw new Error(`${normalizeRepoPath(path.relative(repoRoot, registryPath))}: ${ajv.errorsText(validate.errors)}`);
  }
  return parsed as DeployAccountsYaml;
}

function unionDeclaredNameSources(sources: DeclaredNameSources): Set<string> {
  return new Set(Object.values(sources).flatMap((source) => [...source]));
}

interface DeclaredNameResult {
  sources: DeclaredNameSources;
  failures: CheckFailure[];
}

async function collectDeclaredNames(repoRoot: string): Promise<DeclaredNameResult> {
  const failures: CheckFailure[] = [];
  const collect = (name: string, collectSource: () => Set<string>): Set<string> => {
    try {
      return collectSource();
    } catch (error) {
      failures.push({ name, message: describeError(error) });
      return new Set<string>();
    }
  };

  const configs = await loadRegistry(repoRoot)
    .then((registry) => Object.values(registry).map((entry) => entry.config))
    .catch((error: unknown) => {
      failures.push({ name: "integration-registry", message: describeError(error) });
      return [] as IntegrationConfig[];
    });

  const sources: DeclaredNameSources = {
    resolveSecretLiterals: collect("resolve-secret-literals", () => collectResolveSecretNames(repoRoot)),
    browserPackSecretEnv: collect("browser-pack-secret-env", () => collectBrowserPackSecretEnvNames(repoRoot)),
    deployAccounts: collect("deploy-accounts", () => collectDeployAccountEnvNamesFromRegistry(readDeployAccounts(repoRoot))),
    frameworkDefaultSecrets: new Set(Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)),
    integrationProfileCredentials: collect("integration-profile-credentials", () => collectIntegrationProfileCredentialNamesFromConfigs(configs)),
    integrationSettingsEnvs: collect("integration-settings-envs", () => collectIntegrationSettingsEnvNamesFromConfigs(configs)),
  };
  try {
    assertConsumerCoverage(sources, LIVE_COVERAGE_EXPECTATIONS);
  } catch (error) {
    failures.push({ name: "consumer-coverage", message: describeError(error) });
  }
  return { sources, failures };
}

async function runCli(): Promise<void> {
  const selfTestOnly = process.argv.includes("--self-test");
  runSelfTest();
  if (selfTestOnly) return;

  const repoRoot = process.cwd();
  const { sources, failures } = await collectDeclaredNames(repoRoot);
  const declaredNames = unionDeclaredNameSources(sources);
  let exampleKeys = new Set<string>();
  try {
    exampleKeys = parseExampleKeys(fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8"), ".env.example");
  } catch (error) {
    failures.push({ name: "env-example-parse", message: describeError(error) });
  }
  try {
    assertNoDrift(computeIndexDrift(declaredNames, exampleKeys));
  } catch (error) {
    failures.push({ name: "env-example-drift", message: describeError(error) });
  }

  for (const failure of failures) console.log(`FAIL ${failure.name}: ${failure.message}`);
  if (failures.length > 0) {
    throw new Error(`secret-env index verifier failures: ${failures.map((failure) => failure.name).join(", ")}`);
  }
  console.log("secret-env index verifier ok");
}

if (import.meta.main) {
  await runCli();
}
