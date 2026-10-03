#!/usr/bin/env bun

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describeError } from './_internal/errors';
import { loadRegistry } from './_internal/registry';
import type { IntegrationRegistryEntry } from './_internal/types';

const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;

interface CheckFailure {
  name: string;
  message: string;
}

function ensureExists(repoRoot: string, relativePath: string): void {
  if (!fs.existsSync(path.join(repoRoot, relativePath))) {
    throw new Error(`Missing required file: ${relativePath}`);
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&');
}

function collectImportBoundaryViolations(source: string, integration: string): string[] {
  const importPattern = new RegExp(`${escapeRegExp(integration)}/([^'"\\n]+)`, 'g');
  const violations: string[] = [];
  let match = importPattern.exec(source);
  while (match !== null) {
    const suffix = match[1] ?? '';
    if (!suffix.startsWith('index')) {
      violations.push(suffix);
    }
    match = importPattern.exec(source);
  }
  return violations;
}

async function main(): Promise<void> {
  const repoRoot = process.cwd();
  const failures: CheckFailure[] = [];
  const record = (name: string, check: () => void): void => {
    try {
      check();
    } catch (error) {
      failures.push({ name, message: describeError(error) });
    }
  };

  for (const docPath of [
    'integrations/docs/README.md',
    'integrations/docs/app-api-contract.md',
    'integrations/docs/integration-contract.md',
    'integrations/docs/add-integration.md'
  ]) {
    record(docPath, () => ensureExists(repoRoot, docPath));
  }

  record('integrations/README.md', () => {
    if (fs.existsSync(path.join(repoRoot, 'integrations', 'README.md'))) {
      throw new Error('Unexpected integrations/README.md found; canonical overview is integrations/docs/README.md');
    }
  });

  let registry: Record<string, IntegrationRegistryEntry> = {};
  try {
    registry = await loadRegistry(repoRoot);
  } catch (error) {
    failures.push({ name: 'integration-registry', message: describeError(error) });
  }

  for (const [integration, { config, module }] of Object.entries(registry)) {
    record(`integrations/${integration}/README.md`, () => ensureExists(repoRoot, `integrations/${integration}/README.md`));

    if (config.profiles) {
      for (const [profileName, profile] of Object.entries(config.profiles)) {
        record(`integrations/${integration} profile "${profileName}" api_key_env`, () => {
          if (!ENV_NAME_PATTERN.test(profile.credentials.api_key_env)) {
            throw new Error(
              `Integration "${integration}" profile "${profileName}" declares invalid credential env name "${profile.credentials.api_key_env}"`
            );
          }
        });
      }
    }

    if (config.commands) {
      record(`integrations/${integration}/index.ts`, () => ensureExists(repoRoot, `integrations/${integration}/index.ts`));
      for (const command of config.commands) {
        record(`integrations/${integration}/commands/${command}.ts`, () => ensureExists(repoRoot, `integrations/${integration}/commands/${command}.ts`));
      }
    }

    if (config.cli) {
      record(`integrations/${integration}/${config.cli.setup_doc}`, () => ensureExists(repoRoot, `integrations/${integration}/${config.cli.setup_doc}`));
    }

    if (!module) {
      record(`integrations/${integration}/secret-env.md`, () => ensureExists(repoRoot, `integrations/${integration}/secret-env.md`));
    }
  }

  const runnerSource = fs.readFileSync(path.join(repoRoot, 'integrations', '_runner.ts'), 'utf8');
  for (const integration of Object.keys(registry)) {
    const violations = collectImportBoundaryViolations(runnerSource, integration);
    for (const suffix of violations) {
      failures.push({
        name: `import-boundary/${integration}`,
        message: `integrations/_runner.ts must only import integrations/${integration}/index, found integrations/${integration}/${suffix}`
      });
    }
  }

  record('.claude/integrations', () => {
    if (fs.existsSync(path.join(repoRoot, '.claude', 'integrations'))) {
      throw new Error('Unexpected integration code found under .claude/integrations');
    }
  });

  for (const failure of failures) console.error(`FAIL ${failure.name}: ${failure.message}`);
  if (failures.length > 0) {
    throw new Error(`integrations verify failures: ${failures.map((failure) => failure.name).join(', ')}`);
  }
  console.log('integrations: ok');
}

main().catch((error) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
