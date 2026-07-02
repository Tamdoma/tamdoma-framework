#!/usr/bin/env bun

import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import * as yaml from "js-yaml";
import { loadRegistry } from "../../../../../../integrations/_internal/registry";
import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../index";
import {
  assertConsumerCoverage,
  assertNoDrift,
  collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs,
  collectActiveIntegrationProfileCredentialNamesFromConfigs,
  collectActiveIntegrationSettingsEnvNamesFromConfigs,
  collectDeployAccountEnvNamesFromRegistry,
  collectResolveSecretNamesFromSource,
  collectSecretEnvNamesFromValue,
  computeIndexDrift,
  parseExampleKeys,
} from "./verify-secret-env-index-shared";
import type { CoverageExpectation, DeclaredNameSources, DeployAccountsYaml } from "./verify-secret-env-index-shared";
import { runSelfTest } from "./verify-secret-env-index-self-test";

export {
  assertConsumerCoverage,
  collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs,
  collectActiveIntegrationProfileCredentialNamesFromConfigs,
  collectActiveIntegrationSettingsEnvNamesFromConfigs,
  collectDeployAccountEnvNamesFromRegistry,
  collectResolveSecretNamesFromSource,
  collectSecretEnvNamesFromValue,
  computeIndexDrift,
  parseExampleKeys,
} from "./verify-secret-env-index-shared";
export type { SecretEnvDriftReport } from "./verify-secret-env-index-shared";

// Maintenance note: new credential-resolution mechanism => add a reader + a coverage row.

const LIVE_COVERAGE_EXPECTATIONS: readonly CoverageExpectation[] = [
  { source: "resolveSecretLiterals", names: ["AHREFS_API_KEY", "MONKEY_INDEXER_API_KEY"] },
  { source: "deployAccounts", names: ["TAMDOMA_CF_ACCOUNT_ID", "TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN", "TAMDOMA_GITHUB_REPO_TOKEN"] },
  { source: "frameworkDefaultSecrets", names: ["TAMDOMA_ELEVENLABS_API_KEY"] },
  { source: "integrationProfileCredentials", names: ["SEO_SPIDER_SSH_KEY_PATH", "LENS_PROJECT_API_KEY_LOCAL", "LENS_PROJECT_API_KEY_PROD"] },
  { source: "integrationSettingsEnvs", names: ["LENS_PROJECT_ID_LOCAL", "LENS_PROJECT_ID_PROD", "SEO_SPIDER_SSH_HOST", "SEO_SPIDER_SSH_USER"] },
  { source: "integrationDocumentedCredentialEnvs", names: ["LENS_PARTNER_API_KEY_LOCAL", "LENS_PARTNER_API_KEY_PROD"] },
];

const normalizeRepoPath = (value: string): string => value.replace(/\\/g, "/");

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

function collectResolveSecretNames(repoRoot: string): Set<string> {
  const names = new Set<string>();
  for (const repoPath of [...listFiles(repoRoot, ".claude", ".ts"), ...listFiles(repoRoot, "integrations", ".ts")]) {
    const source = fs.readFileSync(path.join(repoRoot, repoPath), "utf8");
    if (!source.includes("resolveSecret")) continue;
    for (const name of collectResolveSecretNamesFromSource(source, repoPath)) {
      names.add(name);
    }
  }
  return names;
}

function collectBrowserPackSecretEnvNames(repoRoot: string): Set<string> {
  const names = new Set<string>();
  for (const repoPath of listFiles(repoRoot, ".claude/browser-packs", "pack.yaml")) {
    const parsed = yaml.load(fs.readFileSync(path.join(repoRoot, repoPath), "utf8"));
    for (const name of collectSecretEnvNamesFromValue(parsed)) {
      names.add(name);
    }
  }
  return names;
}

function readDeployAccounts(repoRoot: string): DeployAccountsYaml {
  const registryPath = path.join(repoRoot, ".spec", "shared", "infrastructure", "deploy-accounts.yaml");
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

async function collectDeclaredNames(repoRoot: string): Promise<DeclaredNameSources> {
  const registry = await loadRegistry(repoRoot);
  const configs = Object.values(registry).map((entry) => entry.config);
  const sources = {
    resolveSecretLiterals: collectResolveSecretNames(repoRoot),
    browserPackSecretEnv: collectBrowserPackSecretEnvNames(repoRoot),
    deployAccounts: collectDeployAccountEnvNamesFromRegistry(readDeployAccounts(repoRoot)),
    frameworkDefaultSecrets: new Set(Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)),
    integrationProfileCredentials: collectActiveIntegrationProfileCredentialNamesFromConfigs(configs),
    integrationSettingsEnvs: collectActiveIntegrationSettingsEnvNamesFromConfigs(configs),
    integrationDocumentedCredentialEnvs: collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs(configs),
  };
  assertConsumerCoverage(sources, LIVE_COVERAGE_EXPECTATIONS);
  return sources;
}

async function runCli(): Promise<void> {
  const selfTestOnly = process.argv.includes("--self-test");
  runSelfTest();
  if (selfTestOnly) return;

  const repoRoot = process.cwd();
  const declaredNames = unionDeclaredNameSources(await collectDeclaredNames(repoRoot));
  const exampleKeys = parseExampleKeys(fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8"), ".env.example");
  assertNoDrift(computeIndexDrift(declaredNames, exampleKeys));
  console.log("secret-env index verifier ok");
}

if (import.meta.main) {
  await runCli();
}
