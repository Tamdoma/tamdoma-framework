import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { haltCodes, StatusHalt } from './halt-codes';

export interface FoundationSchemaPaths {
  ledger: string;
  networkConfig: string;
}

export type SkillDataFile = 'icons.json' | 'network-state.schema.json' | 'risk-register-defaults.json' | 'status-read.schema.json' | 'status.css';

export function foundationSchemaPaths(): FoundationSchemaPaths {
  const paths = {
    ledger: join(repoRoot(), '.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'ledger.schema.json'),
    networkConfig: join(repoRoot(), '.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'satellite-network-config.schema.json')
  };
  const missing = Object.values(paths).filter((path) => !existsSync(path));
  if (missing.length > 0) throw new StatusHalt(haltCodes.foundationSchemaNotFound, missing.join(','));
  return paths;
}

export function skillDataPath(fileName: SkillDataFile): string {
  const path = join(skillRoot(), 'data', fileName);
  if (!existsSync(path)) throw new StatusHalt(haltCodes.missingInput, path);
  return path;
}

function skillRoot(): string {
  return dirname(dirname(dirname(fileURLToPath(import.meta.url))));
}

function repoRoot(): string {
  return dirname(dirname(dirname(skillRoot())));
}
