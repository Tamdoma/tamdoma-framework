import type { Dirent } from 'node:fs';
import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { IntegrationConfig, IntegrationModule, IntegrationRegistryEntry } from './types';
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

function validateCommandPreparerMap(
  slug: string,
  value: unknown,
  commands: Record<string, unknown>
): void {
  if (value === undefined) return;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${slug}: module.preSessionCommandPreparers must be an object`);
  }
  for (const [command, preparer] of Object.entries(value)) {
    if (!(command in commands)) {
      throw new Error(`${slug}: module.preSessionCommandPreparers contains unknown command "${command}"`);
    }
    if (typeof preparer !== 'function') {
      throw new Error(`${slug}: module.preSessionCommandPreparers.${command} must be a function`);
    }
  }
}

function validateDeclaredCommands(
  slug: string,
  commands: Record<string, unknown>,
  declaredCommands: readonly string[]
): void {
  const declared = [...declaredCommands].sort();
  const exported = Object.keys(commands).sort();
  if (declared.length === exported.length && declared.every((command, index) => command === exported[index])) return;
  throw new Error(
    `${slug}: module commands [${exported.join(', ')}] must exactly match declared config commands [${declared.join(', ')}]`
  );
}

function validateModuleShape(slug: string, moduleValue: unknown, config: IntegrationConfig): IntegrationModule {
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

  validateDeclaredCommands(slug, moduleRecord.commands as Record<string, unknown>, config.commands ?? []);

  validateCommandArray(slug, 'artifactScopedCommands', moduleRecord.artifactScopedCommands, moduleRecord.commands);
  validateCommandArray(slug, 'credentialTolerantCommands', moduleRecord.credentialTolerantCommands, moduleRecord.commands);
  validateCommandPreparerMap(slug, moduleRecord.preSessionCommandPreparers, moduleRecord.commands as Record<string, unknown>);

  if (config.auth) {
    if (typeof moduleRecord.buildExchangePayload !== 'function') {
      throw new Error(`${slug}: module.buildExchangePayload must be a function for auth-declaring integrations`);
    }
  } else if (moduleRecord.buildExchangePayload !== undefined) {
    throw new Error(`${slug}: module.buildExchangePayload requires a declared auth block`);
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

export async function loadRegistry(repoRoot: string): Promise<Record<string, IntegrationRegistryEntry>> {
  const integrationsRoot = path.join(repoRoot, 'integrations');
  const entries = await readdir(integrationsRoot, { withFileTypes: true });
  const registry: Record<string, IntegrationRegistryEntry> = {};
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
      const existingDir = discoveredSlugs.get(config.integration);
      if (existingDir) {
        throw new Error(`${slug}: duplicate integration slug "${config.integration}" also declared by "${existingDir}"`);
      }
      discoveredSlugs.set(config.integration, slug);

      if (!config.commands) {
        registry[config.integration] = { config, module: null };
        continue;
      }

      const indexPath = path.join(integrationsRoot, slug, 'index.ts');
      const importedModule = (await import(pathToFileURL(indexPath).href)) as { default?: unknown };
      if (importedModule.default === undefined) {
        throw new Error(`${slug}: module does not use export default`);
      }

      const module = validateModuleShape(slug, importedModule.default, config);
      registry[config.integration] = { config, module };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `${slug}: failed to load module`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Integration registry failed:\n- ${errors.join('\n- ')}`);
  }

  return registry;
}
