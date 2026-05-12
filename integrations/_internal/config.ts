import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import type {
  CliShelloutConfig,
  CliShelloutIntegrationConfig,
  HttpRunnerIntegrationConfig,
  IntegrationConfig,
  IntegrationKind,
  IntegrationProfileConfig,
  IntegrationStatus
} from './types';

const VALID_STATUSES = new Set<IntegrationStatus>(['active', 'planned', 'disabled']);
const VALID_KINDS = new Set<IntegrationKind>(['http-runner', 'cli-shellout']);

function ensureObject(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid config field "${field}": expected object`);
  }
  return value as Record<string, unknown>;
}

function ensureString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Invalid config field "${field}": expected non-empty string`);
  }
  return value.trim();
}

function ensureStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string' || entry.trim() === '')) {
    throw new Error(`Invalid config field "${field}": expected non-empty string array`);
  }
  return value.map((entry) => entry.trim());
}

function validateProfile(profileName: string, raw: unknown, field: string): IntegrationProfileConfig {
  const profile = ensureObject(raw, field);
  const credentials = ensureObject(profile.credentials, `${field}.credentials`);
  return {
    ...profile,
    base_url: ensureString(profile.base_url, `${field}.base_url`),
    env_file: typeof profile.env_file === 'string' ? profile.env_file.trim() : undefined,
    credentials: {
      ...credentials,
      api_key_env: ensureString(credentials.api_key_env, `${field}.credentials.api_key_env`)
    }
  };
}

function validateBaseConfig(config: Record<string, unknown>): {
  integration: string;
  kind: IntegrationKind;
  status: IntegrationStatus;
} {
  const integration = ensureString(config.integration, 'integration');
  const kind = ensureString(config.kind, 'kind') as IntegrationKind;
  if (!VALID_KINDS.has(kind)) {
    throw new Error(`Invalid config field "kind": expected one of http-runner, cli-shellout`);
  }
  const status = ensureString(config.status, 'status') as IntegrationStatus;
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`Invalid config field "status": expected one of active, planned, disabled`);
  }
  return { integration, kind, status };
}

function validateHttpRunnerConfig(
  config: Record<string, unknown>,
  base: { integration: string; kind: 'http-runner'; status: IntegrationStatus }
): HttpRunnerIntegrationConfig {
  const rawProfiles = ensureObject(config.profiles, 'profiles');
  const profileEntries = Object.entries(rawProfiles);
  if (profileEntries.length === 0) {
    throw new Error('Invalid config field "profiles": expected at least one profile');
  }

  const profiles: Record<string, IntegrationProfileConfig> = {};
  for (const [profileName, profileValue] of profileEntries) {
    if (!profileName.trim()) {
      throw new Error('Invalid config field "profiles": profile key must be non-empty');
    }
    profiles[profileName] = validateProfile(profileName, profileValue, `profiles.${profileName}`);
  }

  const agentApi = ensureObject(config.agent_api, 'agent_api');
  const app = ensureObject(config.app ?? {}, 'app');

  return {
    ...base,
    profiles,
    agent_api: {
      base_path: ensureString(agentApi.base_path, 'agent_api.base_path'),
      required_scopes: ensureStringArray(agentApi.required_scopes, 'agent_api.required_scopes')
    },
    app
  };
}

function validateCliShelloutConfig(
  config: Record<string, unknown>,
  base: { integration: string; kind: 'cli-shellout'; status: IntegrationStatus }
): CliShelloutIntegrationConfig {
  const cli = ensureObject(config.cli, 'cli');
  const setupDoc = ensureString(cli.setup_doc, 'cli.setup_doc');
  if (setupDoc !== 'SETUP.md') {
    throw new Error(`Invalid config field "cli.setup_doc": expected SETUP.md`);
  }
  const validatedCli: CliShelloutConfig = {
    package: ensureString(cli.package, 'cli.package'),
    binary: ensureString(cli.binary, 'cli.binary'),
    pinned_version: ensureString(cli.pinned_version, 'cli.pinned_version'),
    setup_doc: 'SETUP.md'
  };

  return {
    ...base,
    cli: validatedCli
  };
}

export function getIntegrationConfigPath(repoRoot: string, integration: string): string {
  return path.join(repoRoot, 'integrations', integration, 'config.yaml');
}

export function validateIntegrationConfig(raw: unknown, sourceLabel = 'config.yaml'): IntegrationConfig {
  const config = ensureObject(raw, sourceLabel);
  const base = validateBaseConfig(config);
  if (base.kind === 'http-runner') {
    return validateHttpRunnerConfig(config, base);
  }
  return validateCliShelloutConfig(config, base);
}

export function loadIntegrationConfig(repoRoot: string, integration: string): IntegrationConfig {
  const configPath = getIntegrationConfigPath(repoRoot, integration);
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing integration config: ${path.relative(repoRoot, configPath)}`);
  }
  const raw = fs.readFileSync(configPath, 'utf8');
  const parsed = yaml.load(raw);
  return validateIntegrationConfig(parsed, path.relative(repoRoot, configPath));
}
