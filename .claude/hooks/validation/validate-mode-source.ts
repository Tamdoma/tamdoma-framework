import * as fs from 'fs';
import { extractFrontmatter } from './validate-yaml-frontmatter';
import { activeWorkspace, rootSpecPath, specPath } from '../infrastructure/paths';

export const MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD = 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD';
export const MODE_DRIFT_WORKSPACE_VS_CONFIG = 'MODE_DRIFT_WORKSPACE_VS_CONFIG';

export type ModeDriftCode =
  | typeof MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD
  | typeof MODE_DRIFT_WORKSPACE_VS_CONFIG;

export interface ModeDriftResult {
  allowed: boolean;
  code: ModeDriftCode | null;
  message: string;
}

function readFrontmatter(filePath: string): Record<string, unknown> | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const frontmatter = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
  if (!frontmatter || frontmatter._error) {
    return null;
  }

  return frontmatter;
}

function scalarValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return String(value).trim().replace(/^["']|["']$/g, '');
}

function allow(): ModeDriftResult {
  return {
    allowed: true,
    code: null,
    message: 'Mode source valid'
  };
}

function block(code: ModeDriftCode, message: string): ModeDriftResult {
  return {
    allowed: false,
    code,
    message
  };
}

export function validateModeSource(): ModeDriftResult {
  const rootStatePath = rootSpecPath('orchestrator', 'state.md');
  const rootFrontmatter = readFrontmatter(rootStatePath);

  const rootDefinesMode = rootFrontmatter !== null && Object.prototype.hasOwnProperty.call(rootFrontmatter, 'mode');
  const rootMode = scalarValue(rootFrontmatter?.mode);
  if (rootDefinesMode) {
    return block(
      MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD,
      `Root activation sentinel must not define mode. Remove mode: ${rootMode ?? 'null'} from ${rootStatePath}.`
    );
  }

  const workspace = activeWorkspace();
  if (!workspace) {
    return allow();
  }

  const configPath = rootSpecPath('config.md');
  const workspaceStatePath = specPath('orchestrator', 'state.md');
  const configMode = scalarValue(readFrontmatter(configPath)?.mode);
  const workspaceFrontmatter = readFrontmatter(workspaceStatePath);
  const workspaceMode = scalarValue(workspaceFrontmatter?.mode);

  if (configMode === null || workspaceFrontmatter === null) {
    return allow();
  }

  if (configMode !== workspaceMode) {
    return block(
      MODE_DRIFT_WORKSPACE_VS_CONFIG,
      `Workspace runtime mode (${workspaceMode}) must match authoritative config mode (${configMode}). Files: ${workspaceStatePath}, ${configPath}.`
    );
  }

  return allow();
}
