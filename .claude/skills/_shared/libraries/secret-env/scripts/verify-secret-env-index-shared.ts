import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import { isPackSecretEnvReference, isPlainRecord } from "../../../../../hooks/infrastructure/pack-manifest-shared";
import type { IntegrationConfig } from "../../../../../../integrations/_internal/types";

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

export type DeployAccountsYaml = {
  _schema_version: "1.0.0";
  accounts: Array<Record<string, string>>;
};

export type SecretEnvDriftReport = {
  missingFromExample: string[];
  extraInExample: string[];
};

export type DeclaredNameSources = {
  resolveSecretLiterals: Set<string>;
  browserPackSecretEnv: Set<string>;
  deployAccounts: Set<string>;
  frameworkDefaultSecrets: Set<string>;
  integrationProfileCredentials: Set<string>;
  integrationSettingsEnvs: Set<string>;
  integrationDocumentedCredentialEnvs: Set<string>;
};

export type CoverageExpectation = {
  source: keyof DeclaredNameSources;
  names: readonly string[];
};

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;
const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;
export const VERIFY_SECRET_ENV_SELF_TEST_PATH = ".claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env.ts";

export const sorted = (values: Iterable<string>): string[] => [...values].sort((left, right) => left.localeCompare(right));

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

export function collectDeployAccountEnvNamesFromRegistry(registry: DeployAccountsYaml): Set<string> {
  const names = new Set<string>();
  for (const account of registry.accounts) {
    for (const [key, value] of Object.entries(account)) {
      if (key.endsWith("_env")) names.add(value);
    }
  }
  return names;
}

export function collectActiveIntegrationProfileCredentialNamesFromConfigs(configs: readonly IntegrationConfig[]): Set<string> {
  const names = new Set<string>();
  for (const config of configs) {
    if (config.status !== "active" || !config.profiles) continue;
    for (const profile of Object.values(config.profiles)) {
      names.add(profile.credentials.api_key_env);
    }
  }
  return names;
}

function ensureSettingsEnvName(value: unknown, label: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label}: expected a non-empty env var name string`);
  }
  return value.trim();
}

export function collectActiveIntegrationSettingsEnvNamesFromConfigs(configs: readonly IntegrationConfig[]): Set<string> {
  const names = new Set<string>();
  for (const config of configs) {
    if (config.status !== "active" || !config.settings) continue;
    for (const [key, value] of Object.entries(config.settings)) {
      if (!key.endsWith("_env")) continue;
      const label = `integration "${config.integration}" settings.${key}`;
      if (isPlainRecord(value)) {
        for (const [profileName, profileValue] of Object.entries(value)) {
          names.add(ensureSettingsEnvName(profileValue, `${label}.${profileName}`));
        }
        continue;
      }
      names.add(ensureSettingsEnvName(value, label));
    }
  }
  return names;
}

export function collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs(configs: readonly IntegrationConfig[]): Set<string> {
  const names = new Set<string>();
  for (const config of configs) {
    if (config.status !== "active" || !config.settings) continue;
    const declared = config.settings.documented_credential_envs;
    if (declared === undefined) continue;
    const label = `integration "${config.integration}" settings.documented_credential_envs`;
    if (!Array.isArray(declared)) {
      throw new Error(`${label}: expected a string array`);
    }
    for (const entry of declared) {
      names.add(ensureSettingsEnvName(entry, label));
    }
  }
  return names;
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

export function assertNoDrift(report: SecretEnvDriftReport): void {
  if (report.missingFromExample.length > 0 || report.extraInExample.length > 0) {
    throw new Error(formatDriftMessage(report));
  }
}
