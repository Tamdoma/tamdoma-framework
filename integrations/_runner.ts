#!/usr/bin/env bun

import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { exchangeAgentSession, resolveAuthBaseUrl } from './_internal/auth';
import { describeError } from './_internal/errors';
import { normalizeEnv, resolveIntegrationProfile } from './_internal/profiles';
import { loadRegistry } from './_internal/registry';
import type {
  IntegrationCommand,
  IntegrationCommandResult,
  IntegrationConfig,
  IntegrationContext,
  IntegrationModule
} from './_internal/types';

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

interface BuildContextInput {
  repoRoot: string;
  integration: string;
  command: string;
  args: Record<string, string | boolean>;
  ambientEnv: NodeJS.ProcessEnv;
  config: IntegrationConfig;
  module: IntegrationModule;
}

async function buildCommandContext(input: BuildContextInput): Promise<{
  context: IntegrationContext;
  isCredentialTolerant: boolean;
}> {
  const isCredentialTolerant = input.command === 'doctor' ||
    (input.module.credentialTolerantCommands?.includes(input.command) ?? false);
  const isArtifactScoped = input.module.artifactScopedCommands?.includes(input.command) ?? false;
  const settings = input.config.settings ?? {};
  const resolvedProfile = input.config.profiles
    ? resolveIntegrationProfile({
        repoRoot: input.repoRoot,
        config: input.config,
        args: input.args,
        ambientEnv: input.ambientEnv,
        allowMissingCredentials: isCredentialTolerant
      })
    : null;

  assertWriteAcknowledgement(input.command, input.args, input.module.writeCommands);
  const profile = resolvedProfile?.name ?? 'default';
  const envValues = resolvedProfile?.envValues ?? normalizeEnv(input.ambientEnv);
  const artifactDir = await resolveArtifactDir(input.repoRoot, input.integration, isArtifactScoped, () =>
    input.module.resolveArtifactId
      ? input.module.resolveArtifactId({ settings, profile, envValues, config: input.config })
      : input.integration
  );
  const context: IntegrationContext = {
    integration: input.integration,
    profile,
    args: input.args,
    artifactDir,
    apiKey: resolvedProfile?.apiKey ?? null,
    envValues,
    settings,
    missingCredentialEnv: resolvedProfile?.missingCredentialEnv ?? null,
    config: input.config
  };
  if (resolvedProfile) context.apiKeyEnv = resolvedProfile.apiKeyEnv;
  return { context, isCredentialTolerant };
}

interface PrepareCommandInput {
  command: string;
  context: IntegrationContext;
  module: IntegrationModule;
  isCredentialTolerant: boolean;
}

async function prepareCommand(input: PrepareCommandInput): Promise<IntegrationCommand> {
  const { config } = input.context;
  if (config.auth) {
    input.context.baseUrl = resolveAuthBaseUrl(config.auth, input.context.profile);
    input.context.basePath = config.auth.base_path;
    input.context.requiredScopes = config.auth.required_scopes;
  }

  const preparer = input.module.preSessionCommandPreparers?.[input.command];
  const commandHandler = preparer ? await preparer(input.context) : input.module.commands[input.command];
  if (!config.auth || input.isCredentialTolerant) return commandHandler;

  const exchange = await exchangeAgentSession({
    baseUrl: input.context.baseUrl!,
    basePath: config.auth.base_path,
    apiKey: input.context.apiKey!,
    scopes: config.auth.required_scopes,
    settings: input.context.settings,
    profile: input.context.profile,
    envValues: input.context.envValues,
    config,
    buildExchangePayload: input.module.buildExchangePayload!
  });
  input.context.agentToken = exchange.agentToken;
  input.context.grantedScopes = exchange.grantedScopes;
  return commandHandler;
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

  const { context, isCredentialTolerant } = await buildCommandContext({
    repoRoot,
    integration,
    command,
    args,
    ambientEnv,
    config,
    module
  });
  const commandHandler = await prepareCommand({ command, context, module, isCredentialTolerant });
  return commandHandler(context);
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
