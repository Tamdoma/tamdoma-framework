#!/usr/bin/env bun

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describeError } from './_internal/errors';
import { loadRegistry } from './_internal/registry';

const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;

function ensureExists(repoRoot: string, relativePath: string): void {
  if (!fs.existsSync(path.join(repoRoot, relativePath))) {
    throw new Error(`Missing required file: ${relativePath}`);
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertImportBoundary(source: string, sourceLabel: string, integration: string): void {
  const importPattern = new RegExp(`${escapeRegExp(integration)}/([^'\"\\n]+)`, 'g');
  let match = importPattern.exec(source);
  while (match !== null) {
    const suffix = match[1] ?? '';
    if (!suffix.startsWith('index')) {
      throw new Error(`${sourceLabel} must only import integrations/${integration}/index, found integrations/${integration}/${suffix}`);
    }
    match = importPattern.exec(source);
  }
}

async function main(): Promise<void> {
  const repoRoot = process.cwd();
  ensureExists(repoRoot, 'integrations/docs/README.md');
  ensureExists(repoRoot, 'integrations/docs/app-api-contract.md');
  ensureExists(repoRoot, 'integrations/docs/integration-contract.md');
  ensureExists(repoRoot, 'integrations/docs/add-integration.md');

  if (fs.existsSync(path.join(repoRoot, 'integrations', 'README.md'))) {
    throw new Error('Unexpected integrations/README.md found; canonical overview is integrations/docs/README.md');
  }

  const registry = await loadRegistry(repoRoot);
  for (const [integration, { config, module }] of Object.entries(registry)) {
    ensureExists(repoRoot, `integrations/${integration}/README.md`);

    if (config.profiles) {
      for (const [profileName, profile] of Object.entries(config.profiles)) {
        if (!ENV_NAME_PATTERN.test(profile.credentials.api_key_env)) {
          throw new Error(
            `Integration "${integration}" profile "${profileName}" declares invalid credential env name "${profile.credentials.api_key_env}"`
          );
        }
      }
    }

    if (config.commands) {
      ensureExists(repoRoot, `integrations/${integration}/index.ts`);
      for (const command of config.commands) {
        ensureExists(repoRoot, `integrations/${integration}/commands/${command}.ts`);
      }
    }

    if (config.cli) {
      ensureExists(repoRoot, `integrations/${integration}/${config.cli.setup_doc}`);
    }

    if (!module) {
      ensureExists(repoRoot, `integrations/${integration}/secret-env.md`);
    }
  }

  const runnerSource = fs.readFileSync(path.join(repoRoot, 'integrations', '_runner.ts'), 'utf8');
  for (const integration of Object.keys(registry)) {
    assertImportBoundary(runnerSource, 'integrations/_runner.ts', integration);
  }

  if (fs.existsSync(path.join(repoRoot, '.claude', 'integrations'))) {
    throw new Error('Unexpected integration code found under .claude/integrations');
  }

  console.log('integrations: ok');
}

main().catch((error) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
