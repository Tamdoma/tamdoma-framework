#!/usr/bin/env bun

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { exchangeAgentSession, resolveAuthBaseUrl } from './_internal/auth';
import { describeError } from './_internal/errors';
import { normalizeEnv, resolveIntegrationProfile } from './_internal/profiles';
import { loadRegistry } from './_internal/registry';
import type { IntegrationCommandResult, IntegrationContext } from './_internal/types';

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

export function assertWriteAcknowledgement(
  command: string,
  args: Record<string, string | boolean>,
  writeCommands: string[]
): void {
  if (!writeCommands.includes(command)) return;
  const confirmed = String(args['agent-acknowledged-write'] ?? '').trim().toLowerCase();
  if (confirmed !== 'true') {
    throw new Error(`Command "${command}" requires --agent-acknowledged-write true`);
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

  const entry = registry[integration];
  if (!entry) {
    throw new Error(`Unknown integration "${integration}"`);
  }

  const { config, module } = entry;
  if (config.status === 'disabled') {
    throw new Error(`Integration "${integration}" is disabled`);
  }
  if (!module) {
    throw new Error(`Integration "${integration}" does not expose runner commands`);
  }
  if (!module.commands[command]) {
    throw new Error(`Unknown command "${command}" for integration "${integration}"`);
  }

  const isCredentialTolerant = command === 'doctor' || (module.credentialTolerantCommands?.includes(command) ?? false);
  const isArtifactScoped = module.artifactScopedCommands?.includes(command) ?? false;
  const settings = config.settings ?? {};

  // Question one: does this integration have credentials? Declared profiles
  // enforce the credential env for every command except credential-tolerant
  // ones (doctor plus module-declared bootstrap commands), which resolve
  // without the key and handle their own credential checks.
  const resolvedProfile = config.profiles
    ? resolveIntegrationProfile({ repoRoot, config, args, ambientEnv, allowMissingCredentials: isCredentialTolerant })
    : null;

  assertWriteAcknowledgement(command, args, module.writeCommands);

  const profile = resolvedProfile?.name ?? 'default';
  const envValues = resolvedProfile?.envValues ?? normalizeEnv(ambientEnv);
  const apiKey = resolvedProfile?.apiKey ?? null;

  const artifactDir = await resolveArtifactDir(repoRoot, integration, isArtifactScoped, () =>
    module.resolveArtifactId
      ? module.resolveArtifactId({
          settings,
          profile,
          envValues,
          config
        })
      : integration
  );

  const context: IntegrationContext = {
    integration,
    profile,
    args,
    artifactDir,
    apiKey,
    envValues,
    settings,
    missingCredentialEnv: resolvedProfile?.missingCredentialEnv ?? null,
    config
  };
  if (resolvedProfile) {
    context.apiKeyEnv = resolvedProfile.apiKeyEnv;
  }

  // Question two: does this command need an HTTP session? Session exchange
  // runs only when the config declares auth, and never for credential-tolerant
  // commands, which perform their own exchange when they need one.
  if (config.auth) {
    const baseUrl = resolveAuthBaseUrl(config.auth, profile);
    context.baseUrl = baseUrl;
    context.basePath = config.auth.base_path;
    context.requiredScopes = config.auth.required_scopes;

    if (!isCredentialTolerant) {
      const exchange = await exchangeAgentSession({
        baseUrl,
        basePath: config.auth.base_path,
        apiKey: apiKey!,
        scopes: config.auth.required_scopes,
        settings,
        profile,
        envValues,
        config,
        buildExchangePayload: module.buildExchangePayload!
      });
      context.agentToken = exchange.agentToken;
      context.grantedScopes = exchange.grantedScopes;
    }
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
