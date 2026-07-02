import fs from 'node:fs';
import path from 'node:path';
import * as dotenv from 'dotenv';
import type { IntegrationConfig, ResolvedProfile } from './types';

interface ResolveProfileOptions {
  repoRoot: string;
  config: IntegrationConfig;
  args: Record<string, string | boolean>;
  ambientEnv?: NodeJS.ProcessEnv;
  allowMissingCredentials?: boolean;
}

export function normalizeEnv(env: NodeJS.ProcessEnv | Record<string, string | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string') {
      out[key] = value;
    }
  }
  return out;
}

function parseEnvFile(repoRoot: string, envFile: string | undefined): Record<string, string> {
  if (!envFile) return {};
  const fullPath = path.resolve(repoRoot, envFile);
  if (!fs.existsSync(fullPath)) return {};
  return dotenv.parse(fs.readFileSync(fullPath, 'utf8'));
}

export function resolveIntegrationProfile({
  repoRoot,
  config,
  args,
  ambientEnv = process.env,
  allowMissingCredentials = false
}: ResolveProfileOptions): ResolvedProfile {
  const profiles = config.profiles;
  if (!profiles) {
    throw new Error(`Integration "${config.integration}" does not declare profiles`);
  }
  const profileNames = Object.keys(profiles);
  const requestedProfile = typeof args.profile === 'string'
    ? args.profile.trim()
    : typeof ambientEnv.TAMDOMA_PROFILE === 'string' && ambientEnv.TAMDOMA_PROFILE.trim()
      ? ambientEnv.TAMDOMA_PROFILE.trim()
      : profileNames.length === 1
        ? profileNames[0]!
        : 'local';

  const profileConfig = profiles[requestedProfile];
  if (!profileConfig) {
    throw new Error(`Unknown profile "${requestedProfile}" for integration "${config.integration}"`);
  }

  const envValues = {
    ...parseEnvFile(repoRoot, profileConfig.env_file),
    ...normalizeEnv(ambientEnv)
  };

  const apiKeyEnv = profileConfig.credentials.api_key_env;
  const apiKey = envValues[apiKeyEnv] ?? null;
  if (!allowMissingCredentials && !apiKey) {
    throw new Error(`Missing required credential env var: ${apiKeyEnv}`);
  }

  return {
    name: requestedProfile,
    apiKey,
    apiKeyEnv,
    envValues,
    missingCredentialEnv: apiKey ? null : apiKeyEnv,
    config: profileConfig
  };
}
