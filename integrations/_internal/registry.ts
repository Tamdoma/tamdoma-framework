import type { Dirent } from 'node:fs';
import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IntegrationModule } from './types';
import { loadIntegrationConfig } from './config';

function isIntegrationDir(entry: Dirent): boolean {
  return entry.isDirectory() && !entry.name.startsWith('_') && entry.name !== 'docs' && entry.name !== 'tests';
}

function validateCommandArray(
  slug: string,
  fieldName: string,
  value: unknown,
  commands: Record<string, unknown>
): void {
  if (value === undefined) {
    return;
  }
  if (!Array.isArray(value) || value.some((command) => typeof command !== 'string' || command.trim() === '')) {
    throw new Error(`${slug}: module.${fieldName} must be a string array`);
  }
  for (const command of value) {
    if (!(command in commands)) {
      throw new Error(`${slug}: module.${fieldName} contains unknown command "${command}"`);
    }
  }
}

function validateModuleShape(slug: string, moduleValue: unknown): IntegrationModule {
  if (!moduleValue || typeof moduleValue !== 'object' || Array.isArray(moduleValue)) {
    throw new Error(`${slug}: default export must be an object`);
  }

  const moduleRecord = moduleValue as Record<string, unknown>;
  if (typeof moduleRecord.integration !== 'string' || moduleRecord.integration.trim() === '') {
    throw new Error(`${slug}: module.integration must be a non-empty string`);
  }
  if (moduleRecord.integration !== slug) {
    throw new Error(`${slug}: module.integration must match directory name`);
  }
  if (!moduleRecord.commands || typeof moduleRecord.commands !== 'object' || Array.isArray(moduleRecord.commands)) {
    throw new Error(`${slug}: module.commands must be an object`);
  }
  if (
    !Array.isArray(moduleRecord.writeCommands) ||
    moduleRecord.writeCommands.some((command) => typeof command !== 'string' || command.trim() === '')
  ) {
    throw new Error(`${slug}: module.writeCommands must be a string array`);
  }
  validateCommandArray(slug, 'degradedCommands', moduleRecord.degradedCommands, moduleRecord.commands);
  validateCommandArray(slug, 'artifactScopedCommands', moduleRecord.artifactScopedCommands, moduleRecord.commands);
  if (typeof moduleRecord.buildExchangePayload !== 'function') {
    throw new Error(`${slug}: module.buildExchangePayload must be a function`);
  }
  if (
    'resolveArtifactId' in moduleRecord &&
    moduleRecord.resolveArtifactId !== undefined &&
    typeof moduleRecord.resolveArtifactId !== 'function'
  ) {
    throw new Error(`${slug}: module.resolveArtifactId must be a function when provided`);
  }

  return moduleRecord as IntegrationModule;
}

export async function loadRegistry(repoRoot: string): Promise<Record<string, IntegrationModule>> {
  const integrationsRoot = path.join(repoRoot, 'integrations');
  const entries = await readdir(integrationsRoot, { withFileTypes: true });
  const registry: Record<string, IntegrationModule> = {};
  const discoveredSlugs = new Map<string, string>();
  const errors: string[] = [];

  for (const entry of entries.filter(isIntegrationDir).sort((left, right) => left.name.localeCompare(right.name))) {
    const slug = entry.name;
    const configPath = path.join(integrationsRoot, slug, 'config.yaml');
    try {
      await access(configPath);
    } catch {
      continue;
    }

    try {
      const config = loadIntegrationConfig(repoRoot, slug);
      if (config.integration !== slug) {
        throw new Error(`${slug}: config.integration must match directory name`);
      }
      if (config.kind === 'cli-shellout') {
        const existingDir = discoveredSlugs.get(config.integration);
        if (existingDir) {
          throw new Error(`${slug}: duplicate integration slug "${config.integration}" also declared by "${existingDir}"`);
        }
        discoveredSlugs.set(config.integration, slug);
        registry[config.integration] = {
          integration: config.integration,
          commands: {},
          writeCommands: [],
          buildExchangePayload: () => ({})
        };
        continue;
      }

      const indexPath = path.join(integrationsRoot, slug, 'index.ts');
      const importedModule = (await import(pathToFileURL(indexPath).href)) as { default?: unknown };
      if (importedModule.default === undefined) {
        throw new Error(`${slug}: module does not use export default`);
      }

      const module = validateModuleShape(slug, importedModule.default);
      const existingDir = discoveredSlugs.get(module.integration);
      if (existingDir) {
        throw new Error(`${slug}: duplicate integration slug "${module.integration}" also declared by "${existingDir}"`);
      }

      discoveredSlugs.set(module.integration, slug);
      registry[module.integration] = module;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `${slug}: failed to load module`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Integration registry failed:\n- ${errors.join('\n- ')}`);
  }

  return registry;
}
