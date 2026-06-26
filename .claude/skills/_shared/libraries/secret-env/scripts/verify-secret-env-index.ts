#!/usr/bin/env bun

import { strict as assert } from "node:assert";
import fs from "node:fs";
import path from "node:path";
import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import Ajv2020 from "ajv/dist/2020";
import * as yaml from "js-yaml";
import { isPackSecretEnvReference, isPlainRecord } from "../../../../../hooks/infrastructure/pack-manifest-shared";
import { loadIntegrationConfig } from "../../../../../../integrations/_internal/config";
import { loadRegistry } from "../../../../../../integrations/_internal/registry";
import type { IntegrationConfig } from "../../../../../../integrations/_internal/types";
import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../index";

// Maintenance note: new credential-resolution mechanism => add a reader + a coverage row.

type BabelNode = {
  type: string;
  callee?: BabelNode;
  arguments?: BabelNode[];
  name?: string;
  value?: string;
};

type BabelPath = {
  node: BabelNode;
};

type DeployAccountsYaml = {
  _schema_version: "1.0.0";
  accounts: Array<Record<string, string>>;
};

export type SecretEnvDriftReport = {
  missingFromExample: string[];
  extraInExample: string[];
};

type DeclaredNameSources = {
  resolveSecretLiterals: Set<string>;
  browserPackSecretEnv: Set<string>;
  deployAccounts: Set<string>;
  frameworkDefaultSecrets: Set<string>;
  httpRunnerIntegrationCredentials: Set<string>;
};

type CoverageExpectation = {
  source: keyof DeclaredNameSources;
  names: readonly string[];
};

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;
const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;
const VERIFY_SECRET_ENV_SELF_TEST_PATH = ".claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts";

const LIVE_COVERAGE_EXPECTATIONS: readonly CoverageExpectation[] = [
  { source: "resolveSecretLiterals", names: ["AHREFS_API_KEY", "MONKEY_INDEXER_API_KEY"] },
  { source: "deployAccounts", names: ["TAMDOMA_CF_ACCOUNT_ID", "TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN", "TAMDOMA_GITHUB_REPO_TOKEN"] },
  { source: "frameworkDefaultSecrets", names: ["TAMDOMA_ELEVENLABS_API_KEY"] },
  { source: "httpRunnerIntegrationCredentials", names: ["SEO_SPIDER_SSH_KEY_PATH", "LENS_PROJECT_API_KEY_LOCAL", "LENS_PROJECT_API_KEY_PROD"] },
];

const normalizeRepoPath = (value: string): string => value.replace(/\\/g, "/");

const sorted = (values: Iterable<string>): string[] => [...values].sort((left, right) => left.localeCompare(right));

export function computeIndexDrift(declaredNames: Set<string>, exampleKeys: Set<string>): SecretEnvDriftReport {
  return {
    missingFromExample: sorted([...declaredNames].filter((name) => !exampleKeys.has(name))),
    extraInExample: sorted([...exampleKeys].filter((name) => !declaredNames.has(name))),
  };
}

export function assertConsumerCoverage(sources: DeclaredNameSources, expectations: readonly CoverageExpectation[]): void {
  for (const expectation of expectations) {
    const actual = sources[expectation.source];
    const missing = expectation.names.filter((name) => !actual.has(name));
    if (missing.length > 0) {
      throw new Error(`${expectation.source} reader missed known consumer names: ${missing.join(", ")}`);
    }
  }
}

export function parseExampleKeys(source: string, sourcePath: string): Set<string> {
  const keys = new Set<string>();
  const lines = source.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (line === "" || line.startsWith("#")) continue;

    const equalsIndex = line.indexOf("=");
    if (equalsIndex < 1) {
      throw new Error(`${sourcePath}:${index + 1}: expected KEY= entry`);
    }

    const key = line.slice(0, equalsIndex).trim();
    const value = line.slice(equalsIndex + 1).trim();
    if (!ENV_NAME_PATTERN.test(key)) {
      throw new Error(`${sourcePath}:${index + 1}: invalid env var name "${key}"`);
    }
    if (value.length > 0) {
      throw new Error(`${sourcePath}:${index + 1}: committed .env.example values must be empty`);
    }
    if (keys.has(key)) {
      throw new Error(`${sourcePath}:${index + 1}: duplicate env var name "${key}"`);
    }
    keys.add(key);
  }
  return keys;
}

const isExcludedResolveSecretFile = (repoPath: string): boolean =>
  repoPath === VERIFY_SECRET_ENV_SELF_TEST_PATH
  || repoPath.endsWith(".test.ts")
  || repoPath.includes("/test/")
  || repoPath.includes("/scripts/test/");

export function collectResolveSecretNamesFromSource(source: string, repoPath: string): Set<string> {
  if (isExcludedResolveSecretFile(repoPath)) return new Set();

  const ast = babelParser.parse(source, { sourceType: "unambiguous", plugins: ["jsx", "typescript"] });
  const names = new Set<string>();
  traverse(ast, {
    CallExpression(pathRef: BabelPath) {
      const node = pathRef.node;
      if (node.callee?.type !== "Identifier" || node.callee.name !== "resolveSecret") return;
      const firstArgument = node.arguments?.[0];
      if (firstArgument?.type === "StringLiteral" && ENV_NAME_PATTERN.test(firstArgument.value ?? "")) {
        names.add(firstArgument.value as string);
      }
    },
  });
  return names;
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

export function collectSecretEnvNamesFromValue(value: unknown): Set<string> {
  if (isPackSecretEnvReference(value)) {
    return typeof value.secret_env === "string" ? new Set([value.secret_env]) : new Set();
  }
  if (Array.isArray(value)) {
    return new Set(value.flatMap((entry) => [...collectSecretEnvNamesFromValue(entry)]));
  }
  if (isPlainRecord(value)) {
    return new Set(Object.values(value).flatMap((entry) => [...collectSecretEnvNamesFromValue(entry)]));
  }
  return new Set();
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

export function collectDeployAccountEnvNamesFromRegistry(registry: DeployAccountsYaml): Set<string> {
  const names = new Set<string>();
  for (const account of registry.accounts) {
    for (const [key, value] of Object.entries(account)) {
      if (key.endsWith("_env")) names.add(value);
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

export function collectActiveHttpRunnerCredentialNamesFromConfigs(configs: readonly IntegrationConfig[]): Set<string> {
  const names = new Set<string>();
  for (const config of configs) {
    if (config.status !== "active" || config.kind !== "http-runner") continue;
    for (const profile of Object.values(config.profiles)) {
      names.add(profile.credentials.api_key_env);
    }
  }
  return names;
}

async function collectActiveIntegrationCredentialNames(repoRoot: string): Promise<Set<string>> {
  const registry = await loadRegistry(repoRoot);
  const configs = Object.keys(registry).map((integration) => loadIntegrationConfig(repoRoot, integration));
  return collectActiveHttpRunnerCredentialNamesFromConfigs(configs);
}

function unionDeclaredNameSources(sources: DeclaredNameSources): Set<string> {
  return new Set(Object.values(sources).flatMap((source) => [...source]));
}

async function collectDeclaredNames(repoRoot: string): Promise<DeclaredNameSources> {
  const sources = {
    resolveSecretLiterals: collectResolveSecretNames(repoRoot),
    browserPackSecretEnv: collectBrowserPackSecretEnvNames(repoRoot),
    deployAccounts: collectDeployAccountEnvNamesFromRegistry(readDeployAccounts(repoRoot)),
    frameworkDefaultSecrets: new Set(Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)),
    httpRunnerIntegrationCredentials: await collectActiveIntegrationCredentialNames(repoRoot),
  };
  assertConsumerCoverage(sources, LIVE_COVERAGE_EXPECTATIONS);
  return sources;
}

function formatDriftMessage(report: SecretEnvDriftReport): string {
  const lines = ["root .env.example is out of sync with declared credential names"];
  if (report.missingFromExample.length > 0) {
    lines.push(`missing from .env.example: ${report.missingFromExample.join(", ")}`);
  }
  if (report.extraInExample.length > 0) {
    lines.push(`extra in .env.example: ${report.extraInExample.join(", ")}`);
  }
  return lines.join("\n");
}

function assertNoDrift(report: SecretEnvDriftReport): void {
  if (report.missingFromExample.length > 0 || report.extraInExample.length > 0) {
    throw new Error(formatDriftMessage(report));
  }
}

function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

function runSelfTest(): void {
  assert.deepEqual(computeIndexDrift(new Set(["A", "B"]), new Set(["B", "C"])), {
    missingFromExample: ["A"],
    extraInExample: ["C"],
  });
  assert.deepEqual(computeIndexDrift(new Set(["A", "B"]), new Set(["A", "B"])), {
    missingFromExample: [],
    extraInExample: [],
  });
  assertThrows(() => assertNoDrift({ missingFromExample: ["A"], extraInExample: [] }), "missing from .env.example: A");
  assertThrows(() => assertNoDrift({ missingFromExample: [], extraInExample: ["C"] }), "extra in .env.example: C");
  assert.deepEqual([...parseExampleKeys("A=\n# comment\nB=\n", ".env.example")], ["A", "B"]);
  assertThrows(() => parseExampleKeys("A=value\n", ".env.example"), ".env.example:1: committed .env.example values must be empty");

  const resolveFixture = 'const apiKey = resolveSecret("LIVE_API_KEY", ".env");';
  assert.deepEqual([...collectResolveSecretNamesFromSource(resolveFixture, ".claude/skills/example/scripts/run.ts")], ["LIVE_API_KEY"]);
  assert.deepEqual([...collectResolveSecretNamesFromSource(resolveFixture, VERIFY_SECRET_ENV_SELF_TEST_PATH)], []);
  assert.deepEqual([...collectResolveSecretNamesFromSource('resolveSecret("SECRET_ENV_FIXTURE");', VERIFY_SECRET_ENV_SELF_TEST_PATH)], []);

  assert.deepEqual([...collectSecretEnvNamesFromValue({ secret_env: "SITE_PASSWORD" })], ["SITE_PASSWORD"]);
  assert.deepEqual([...collectSecretEnvNamesFromValue({ secret_env: { input: "password_env_name" } })], []);

  const syntheticDeployRegistry: DeployAccountsYaml = {
    _schema_version: "1.0.0",
    accounts: [{
      label: "fixture",
      cf_account_id_env: "CF_ACCOUNT_ID",
      cf_api_token_env: "CF_API_TOKEN",
      github_owner: "owner",
      github_provider_account_id: "1",
      workers_dev_subdomain: "fixture",
      future_token_env: "CF_FUTURE_TOKEN",
    }],
  };
  assert.deepEqual(sorted(collectDeployAccountEnvNamesFromRegistry(syntheticDeployRegistry)), [
    "CF_ACCOUNT_ID",
    "CF_API_TOKEN",
    "CF_FUTURE_TOKEN",
  ]);

  const activeHttpRunner: IntegrationConfig = {
    integration: "active",
    kind: "http-runner",
    status: "active",
    profiles: {
      local: { base_url: "http://localhost", credentials: { api_key_env: "ACTIVE_API_KEY" } },
    },
    agent_api: { base_path: "/agent", required_scopes: ["none"] },
    app: { project_id_env: "APP_PROJECT_ID" },
  };
  const inactiveHttpRunner: IntegrationConfig = {
    ...activeHttpRunner,
    integration: "planned",
    status: "planned",
    profiles: {
      local: { base_url: "http://localhost", credentials: { api_key_env: "PLANNED_API_KEY" } },
    },
  };
  assert.deepEqual([...collectActiveHttpRunnerCredentialNamesFromConfigs([activeHttpRunner, inactiveHttpRunner])], ["ACTIVE_API_KEY"]);

  const sources: DeclaredNameSources = {
    resolveSecretLiterals: new Set(["LIVE_API_KEY"]),
    browserPackSecretEnv: new Set(),
    deployAccounts: new Set(["CF_ACCOUNT_ID"]),
    frameworkDefaultSecrets: new Set(["ELEVENLABS_API_KEY"]),
    httpRunnerIntegrationCredentials: new Set(["ACTIVE_API_KEY"]),
  };
  assertConsumerCoverage(sources, [{ source: "resolveSecretLiterals", names: ["LIVE_API_KEY"] }]);
  assertThrows(
    () => assertConsumerCoverage(sources, [{ source: "resolveSecretLiterals", names: ["UNCOVERED_API_KEY"] }]),
    "resolveSecretLiterals reader missed known consumer names: UNCOVERED_API_KEY",
  );

  console.log("secret-env index verifier self-test ok");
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
