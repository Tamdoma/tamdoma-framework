import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import type {
  IntegrationAuthConfig,
  IntegrationCliConfig,
  IntegrationConfig,
  IntegrationProfileConfig,
  IntegrationStatus
} from './types';

const VALID_STATUSES = new Set<IntegrationStatus>(['active', 'planned', 'disabled']);
const ROOT_FIELDS = new Set(['integration', 'status', 'profiles', 'auth', 'commands', 'cli', 'settings']);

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

function validateProfile(raw: unknown, field: string): IntegrationProfileConfig {
  const profile = ensureObject(raw, field);
  const credentials = ensureObject(profile.credentials, `${field}.credentials`);
  return {
    ...profile,
    env_file: typeof profile.env_file === 'string' ? profile.env_file.trim() : undefined,
    credentials: {
      ...credentials,
      api_key_env: ensureString(credentials.api_key_env, `${field}.credentials.api_key_env`)
    }
  };
}

function validateProfiles(raw: unknown): Record<string, IntegrationProfileConfig> {
  const rawProfiles = ensureObject(raw, 'profiles');
  const profileEntries = Object.entries(rawProfiles);
  if (profileEntries.length === 0) {
    throw new Error('Invalid config field "profiles": expected at least one profile');
  }

  const profiles: Record<string, IntegrationProfileConfig> = {};
  for (const [profileName, profileValue] of profileEntries) {
    if (!profileName.trim()) {
      throw new Error('Invalid config field "profiles": profile key must be non-empty');
    }
    profiles[profileName] = validateProfile(profileValue, `profiles.${profileName}`);
  }
  return profiles;
}

function validateAuth(
  raw: unknown,
  profiles: Record<string, IntegrationProfileConfig> | undefined
): IntegrationAuthConfig {
  const auth = ensureObject(raw, 'auth');
  if (!profiles) {
    throw new Error('Invalid config field "auth": requires declared profiles');
  }

  const rawBaseUrls = ensureObject(auth.base_urls, 'auth.base_urls');
  const baseUrls: Record<string, string> = {};
  for (const [profileName, value] of Object.entries(rawBaseUrls)) {
    if (!(profileName in profiles)) {
      throw new Error(`Invalid config field "auth.base_urls": "${profileName}" is not a declared profile`);
    }
    baseUrls[profileName] = ensureString(value, `auth.base_urls.${profileName}`);
  }
  for (const profileName of Object.keys(profiles)) {
    if (!(profileName in baseUrls)) {
      throw new Error(`Invalid config field "auth.base_urls": missing base URL for profile "${profileName}"`);
    }
  }

  const exchangePath = auth.exchange_path === undefined ? undefined : ensureString(auth.exchange_path, 'auth.exchange_path');
  if (exchangePath !== undefined && !exchangePath.startsWith('/')) {
    throw new Error('Invalid config field "auth.exchange_path": expected leading slash');
  }
  const tokenField = auth.token_field === undefined ? undefined : ensureString(auth.token_field, 'auth.token_field');

  return {
    base_path: ensureString(auth.base_path, 'auth.base_path'),
    required_scopes: ensureStringArray(auth.required_scopes, 'auth.required_scopes'),
    base_urls: baseUrls,
    ...(exchangePath !== undefined ? { exchange_path: exchangePath } : {}),
    ...(tokenField !== undefined ? { token_field: tokenField } : {})
  };
}

function validateCommands(raw: unknown): string[] {
  const commands = ensureStringArray(raw, 'commands');
  if (commands.length === 0) {
    throw new Error('Invalid config field "commands": expected at least one command');
  }
  if (new Set(commands).size !== commands.length) {
    throw new Error('Invalid config field "commands": duplicate command names');
  }
  if (!commands.includes('doctor')) {
    throw new Error('Invalid config field "commands": command-bearing integrations must declare "doctor"');
  }
  return commands;
}

function validateCli(raw: unknown): IntegrationCliConfig {
  const cli = ensureObject(raw, 'cli');
  const setupDoc = ensureString(cli.setup_doc, 'cli.setup_doc');
  if (setupDoc !== 'SETUP.md') {
    throw new Error(`Invalid config field "cli.setup_doc": expected SETUP.md`);
  }
  return {
    package: ensureString(cli.package, 'cli.package'),
    binary: ensureString(cli.binary, 'cli.binary'),
    pinned_version: ensureString(cli.pinned_version, 'cli.pinned_version'),
    setup_doc: 'SETUP.md'
  };
}

export function getIntegrationConfigPath(repoRoot: string, integration: string): string {
  return path.join(repoRoot, 'integrations', integration, 'config.yaml');
}

export function validateIntegrationConfig(raw: unknown, sourceLabel = 'config.yaml'): IntegrationConfig {
  const config = ensureObject(raw, sourceLabel);
  for (const key of Object.keys(config)) {
    if (!ROOT_FIELDS.has(key)) {
      throw new Error(`Invalid config field "${key}": unknown root field`);
    }
  }

  const integration = ensureString(config.integration, 'integration');
  const status = ensureString(config.status, 'status') as IntegrationStatus;
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`Invalid config field "status": expected one of active, planned, disabled`);
  }

  const profiles = config.profiles === undefined ? undefined : validateProfiles(config.profiles);
  const auth = config.auth === undefined ? undefined : validateAuth(config.auth, profiles);
  const commands = config.commands === undefined ? undefined : validateCommands(config.commands);
  const cli = config.cli === undefined ? undefined : validateCli(config.cli);
  const settings = config.settings === undefined ? undefined : { ...ensureObject(config.settings, 'settings') };

  return {
    integration,
    status,
    ...(profiles ? { profiles } : {}),
    ...(auth ? { auth } : {}),
    ...(commands ? { commands } : {}),
    ...(cli ? { cli } : {}),
    ...(settings ? { settings } : {})
  };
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
