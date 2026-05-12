#!/usr/bin/env bun

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { loadIntegrationConfig } from './_internal/config';
import { loadRegistry } from './_internal/registry';

function ensureExists(repoRoot: string, relativePath: string): void {
  if (!fs.existsSync(path.join(repoRoot, relativePath))) {
    throw new Error(`Missing required file: ${relativePath}`);
  }
}

function assertImportBoundary(source: string, sourceLabel: string, integration: string): void {
  const importPattern = new RegExp(`${integration}/([^'\"\\n]+)`, 'g');
  let match: RegExpExecArray | null;
  while ((match = importPattern.exec(source)) !== null) {
    const suffix = match[1] ?? '';
    if (suffix.startsWith('index')) {
      continue;
    }
    throw new Error(`${sourceLabel} must only import integrations/${integration}/index, found integrations/${integration}/${suffix}`);
  }
}

async function main(): Promise<void> {
  const repoRoot = process.cwd();
  ensureExists(repoRoot, 'integrations/docs/README.md');
  ensureExists(repoRoot, 'integrations/docs/app-api-contract.md');
  ensureExists(repoRoot, 'integrations/docs/http-runner.md');
  ensureExists(repoRoot, 'integrations/docs/cli-shellout.md');
  ensureExists(repoRoot, 'integrations/docs/add-integration.md');

  if (fs.existsSync(path.join(repoRoot, 'integrations', 'README.md'))) {
    throw new Error('Unexpected integrations/README.md found; canonical overview is integrations/docs/README.md');
  }

  const registry = await loadRegistry(repoRoot);
  for (const [integration, module] of Object.entries(registry)) {
    const config = loadIntegrationConfig(repoRoot, integration);
    if (config.kind === 'cli-shellout') {
      for (const file of ['README.md', 'SETUP.md', 'config.yaml', 'secret-env.md']) {
        ensureExists(repoRoot, `integrations/${integration}/${file}`);
      }
      continue;
    }

    for (const command of ['doctor', 'project', 'pull', 'resolve']) {
      if (!module.commands[command]) {
        throw new Error(`Integration "${integration}" is missing command "${command}"`);
      }
      ensureExists(repoRoot, `integrations/${integration}/commands/${command}.ts`);
    }
    ensureExists(repoRoot, `integrations/${integration}/README.md`);
    ensureExists(repoRoot, `integrations/${integration}/index.ts`);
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
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
