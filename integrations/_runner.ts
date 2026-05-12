#!/usr/bin/env bun

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { loadIntegrationConfig } from './_internal/config';
import { describeError } from './_internal/errors';
import { resolveIntegrationProfile } from './_internal/http-runner/profile';
import { loadRegistry } from './_internal/registry';
import { exchangeAgentSession } from './_internal/http-runner/session';
import type { IntegrationCommandResult } from './_internal/types';

export function parseCliArgs(argv: string[]): {
  integration: string;
  command: string;
  args: Record<string, string | boolean>;
} {
  const positionals: string[] = [];
  const args: Record<string, string | boolean> = {};

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]!;
    if (!token.startsWith('--')) {
      positionals.push(token);
      continue;
    }

    const key = token.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }

  const [integration, command] = positionals;
  if (!integration || !command) {
    throw new Error('Usage: bun integrations/_runner.ts <integration> <command> [--flags]');
  }

  return { integration, command, args };
}

export function assertWriteGuard(
  command: string,
  args: Record<string, string | boolean>,
  writeCommands: string[]
): void {
  if (!writeCommands.includes(command)) return;
  const confirmed = String(args['confirmed-by-user'] ?? '').trim().toLowerCase();
  if (confirmed !== 'true') {
    throw new Error(`Command "${command}" requires --confirmed-by-user true`);
  }
}

export async function resolveArtifactDir(
  repoRoot: string,
  integration: string,
  isArtifactScoped: boolean,
  resolveArtifactId?: () => string
): Promise<string> {
  const baseDir = path.join(repoRoot, '.temp', 'integrations', integration);
  const artifactId = isArtifactScoped && resolveArtifactId ? resolveArtifactId() : null;
  const artifactDir = artifactId ? path.join(baseDir, artifactId) : baseDir;
  await fs.mkdir(artifactDir, { recursive: true });
  return artifactDir;
}

export async function runIntegrationCli(
  argv: string[],
  options: {
    cwd?: string;
    ambientEnv?: NodeJS.ProcessEnv;
  } = {}
): Promise<IntegrationCommandResult> {
  const repoRoot = options.cwd ?? process.cwd();
  const ambientEnv = options.ambientEnv ?? process.env;
  const { integration, command, args } = parseCliArgs(argv);
  const registry = await loadRegistry(repoRoot);

  const module = registry[integration];
  if (!module) {
    throw new Error(`Unknown integration "${integration}"`);
  }

  const config = loadIntegrationConfig(repoRoot, integration);
  if (config.status === 'disabled') {
    throw new Error(`Integration "${integration}" is disabled`);
  }
  if (config.kind !== 'http-runner') {
    throw new Error(`Integration "${integration}" does not expose runner commands`);
  }
  if (!module.commands[command]) {
    throw new Error(`Unknown command "${command}" for integration "${integration}"`);
  }
  const isDegraded = module.degradedCommands?.includes(command) ?? false;
  const isArtifactScoped = module.artifactScopedCommands?.includes(command) ?? false;

  const resolvedProfile = resolveIntegrationProfile({
    repoRoot,
    config,
    args,
    ambientEnv,
    allowMissingCredentials: isDegraded
  });

  assertWriteGuard(command, args, module.writeCommands);

  if (!isDegraded && !resolvedProfile.apiKey) {
    throw new Error(`Missing required credential env var: ${resolvedProfile.apiKeyEnv}`);
  }

  const artifactDir = await resolveArtifactDir(repoRoot, integration, isArtifactScoped, () =>
    module.resolveArtifactId
      ? module.resolveArtifactId({
          appConfig: config.app,
          profile: resolvedProfile.name,
          envValues: resolvedProfile.envValues,
          config
        })
      : integration
  );

  const context = {
    integration,
    profile: resolvedProfile.name,
    baseUrl: resolvedProfile.baseUrl,
    basePath: config.agent_api.base_path,
    args,
    artifactDir,
    requiredScopes: config.agent_api.required_scopes,
    apiKey: resolvedProfile.apiKey,
    apiKeyEnv: resolvedProfile.apiKeyEnv,
    envValues: resolvedProfile.envValues,
    appConfig: config.app,
    missingCredentialEnv: resolvedProfile.missingCredentialEnv,
    config
  };

  if (!isDegraded && resolvedProfile.apiKey) {
    const exchange = await exchangeAgentSession({
      baseUrl: resolvedProfile.baseUrl,
      basePath: config.agent_api.base_path,
      apiKey: resolvedProfile.apiKey,
      scopes: config.agent_api.required_scopes,
      appConfig: config.app,
      profile: resolvedProfile.name,
      envValues: resolvedProfile.envValues,
      config,
      buildExchangePayload: module.buildExchangePayload
    });
    Object.assign(context, {
      agentToken: exchange.agentToken,
      grantedScopes: exchange.grantedScopes
    });
  }

  return module.commands[command](context);
}

if (import.meta.main) {
  runIntegrationCli(process.argv.slice(2))
    .then((result) => {
      console.log(JSON.stringify(result, null, 2));
      if (result.ok === false) {
        process.exitCode = 1;
      }
    })
    .catch((error) => {
      console.error(describeError(error));
      process.exitCode = 1;
    });
}
