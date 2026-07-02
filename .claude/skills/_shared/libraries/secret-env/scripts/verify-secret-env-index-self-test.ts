import { strict as assert } from "node:assert";
import type { IntegrationConfig } from "../../../../../../integrations/_internal/types";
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
  sorted,
  VERIFY_SECRET_ENV_SELF_TEST_PATH,
} from "./verify-secret-env-index-shared";
import type { DeclaredNameSources, DeployAccountsYaml } from "./verify-secret-env-index-shared";

function assertThrows(callback: () => void, expectedMessage: string): void {
  try {
    callback();
  } catch (error) {
    assert(error instanceof Error && error.message.includes(expectedMessage), `Expected throw containing ${expectedMessage}`);
    return;
  }
  throw new Error(`Expected throw containing ${expectedMessage}`);
}

export function runSelfTest(): void {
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

  const activeIntegration: IntegrationConfig = {
    integration: "active",
    status: "active",
    profiles: {
      local: { credentials: { api_key_env: "ACTIVE_API_KEY" } },
    },
    settings: { project_id_env: "APP_PROJECT_ID" },
  };
  const plannedIntegration: IntegrationConfig = {
    ...activeIntegration,
    integration: "planned",
    status: "planned",
    profiles: {
      local: { credentials: { api_key_env: "PLANNED_API_KEY" } },
    },
  };
  const configOnlyIntegration: IntegrationConfig = {
    integration: "config-only",
    status: "active",
  };
  assert.deepEqual(
    [...collectActiveIntegrationProfileCredentialNamesFromConfigs([activeIntegration, plannedIntegration, configOnlyIntegration])],
    ["ACTIVE_API_KEY"],
  );

  const perProfileSettingsIntegration: IntegrationConfig = {
    integration: "per-profile",
    status: "active",
    settings: {
      project_id_env: { local: "APP_PROJECT_ID_LOCAL", prod: "APP_PROJECT_ID_PROD" },
      unrelated_setting: "not-an-env-name",
    },
  };
  assert.deepEqual(
    sorted(collectActiveIntegrationSettingsEnvNamesFromConfigs([activeIntegration, plannedIntegration, perProfileSettingsIntegration, configOnlyIntegration])),
    ["APP_PROJECT_ID", "APP_PROJECT_ID_LOCAL", "APP_PROJECT_ID_PROD"],
  );
  assertThrows(
    () => collectActiveIntegrationSettingsEnvNamesFromConfigs([{
      integration: "malformed",
      status: "active",
      settings: { project_id_env: 7 },
    }]),
    'integration "malformed" settings.project_id_env: expected a non-empty env var name string',
  );
  assertThrows(
    () => collectActiveIntegrationSettingsEnvNamesFromConfigs([{
      integration: "malformed",
      status: "active",
      settings: { project_id_env: { local: "" } },
    }]),
    'integration "malformed" settings.project_id_env.local: expected a non-empty env var name string',
  );

  const documentedCredentialsIntegration: IntegrationConfig = {
    integration: "documented",
    status: "active",
    settings: { documented_credential_envs: ["PARTNER_KEY_LOCAL", "PARTNER_KEY_PROD"] },
  };
  assert.deepEqual(
    sorted(collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs([documentedCredentialsIntegration, activeIntegration, plannedIntegration, configOnlyIntegration])),
    ["PARTNER_KEY_LOCAL", "PARTNER_KEY_PROD"],
  );
  assertThrows(
    () => collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs([{
      integration: "malformed",
      status: "active",
      settings: { documented_credential_envs: "PARTNER_KEY" },
    }]),
    'integration "malformed" settings.documented_credential_envs: expected a string array',
  );
  assertThrows(
    () => collectActiveIntegrationDocumentedCredentialEnvNamesFromConfigs([{
      integration: "malformed",
      status: "active",
      settings: { documented_credential_envs: [""] },
    }]),
    'integration "malformed" settings.documented_credential_envs: expected a non-empty env var name string',
  );

  const sources: DeclaredNameSources = {
    resolveSecretLiterals: new Set(["LIVE_API_KEY"]),
    browserPackSecretEnv: new Set(),
    deployAccounts: new Set(["CF_ACCOUNT_ID"]),
    frameworkDefaultSecrets: new Set(["ELEVENLABS_API_KEY"]),
    integrationProfileCredentials: new Set(["ACTIVE_API_KEY"]),
    integrationSettingsEnvs: new Set(["APP_PROJECT_ID"]),
    integrationDocumentedCredentialEnvs: new Set(["PARTNER_KEY_LOCAL"]),
  };
  assertConsumerCoverage(sources, [{ source: "resolveSecretLiterals", names: ["LIVE_API_KEY"] }]);
  assertThrows(
    () => assertConsumerCoverage(sources, [{ source: "resolveSecretLiterals", names: ["UNCOVERED_API_KEY"] }]),
    "resolveSecretLiterals reader missed known consumer names: UNCOVERED_API_KEY",
  );

  console.log("secret-env index verifier self-test ok");
}
