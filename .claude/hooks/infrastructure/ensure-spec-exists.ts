/**
 * ENSURE .SPEC EXISTS HOOK
 *
 * Auto-creates .spec/ from template if it doesn't exist.
 * Called before any Write/Edit/Task operation.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  resolveInClaude,
  resolveInRepo,
  rootSpecDir,
  rootSpecPath,
  specPath,
  workspaceSpecDir,
  isWorkspaceScoped,
  activeWorkspace,
  ensureDirExists,
} from './paths';
import { parseYamlObject } from './frontmatter-utils';

function copyFolderSync(src: string, dest: string): void {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyFolderSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function normalizeRelativeDir(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = String(value).trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/');
  if (!normalized) {
    return null;
  }

  const withoutLeading = normalized.replace(/^\/+/, '').replace(/\/+$/, '');
  return withoutLeading || null;
}

function ensureActiveWorkspaceArtifactRoot(): boolean {
  const workspace = activeWorkspace();
  if (!workspace) {
    return false;
  }

  const manifestPath = resolveInClaude('workspaces', workspace, 'manifest.yaml');
  if (!fs.existsSync(manifestPath)) {
    return false;
  }

  const parsed = parseYamlObject(fs.readFileSync(manifestPath, 'utf8'));
  const scope = parsed.scope === 'global' ? 'global' : 'named';
  if (scope !== 'named') {
    return false;
  }

  const artifactRoot = normalizeRelativeDir(parsed.default_artifact_root ?? null);
  if (!artifactRoot) {
    return false;
  }

  const artifactRootPath = resolveInRepo(...artifactRoot.split('/'));
  const existed = fs.existsSync(artifactRootPath);
  ensureDirExists(artifactRootPath);
  return !existed;
}

/**
 * Ensure .spec/ exists before any operation.
 * Policy:
 * - Root .spec uses the full template (control-plane files stay root-scoped).
 * - Active workspace runtime state is seeded lazily with only execution-state surfaces.
 */
export function ensureSpecExists(): { created: boolean; warning?: string } {
  let created = false;
  const specConfig = rootSpecPath('config.md');
  const templatePath = resolveInClaude('workflow', '.spec-template');

  if (!fs.existsSync(specConfig)) {
    if (fs.existsSync(templatePath)) {
      copyFolderSync(templatePath, rootSpecDir());
      created = true;
      console.log('[hook] Auto-created root .spec/ from template');
    } else {
      return { created: false, warning: 'Template not found' };
    }
  }

  if (isWorkspaceScoped()) {
    const workspaceSpecRoot = workspaceSpecDir();
    const workspaceStatePath = specPath('orchestrator', 'state.md');
    const templateStatePath = path.join(templatePath, 'orchestrator', 'state.md');

    ensureDirExists(path.join(workspaceSpecRoot, 'orchestrator', 'handoffs'));
    ensureDirExists(path.join(workspaceSpecRoot, 'deliverables'));
    ensureDirExists(path.join(workspaceSpecRoot, 'logs'));

    if (!fs.existsSync(workspaceStatePath) && fs.existsSync(templateStatePath)) {
      ensureDirExists(path.dirname(workspaceStatePath));
      fs.copyFileSync(templateStatePath, workspaceStatePath);
      created = true;
      console.log('[hook] Seeded workspace runtime state from template');
    }

    if (ensureActiveWorkspaceArtifactRoot()) {
      created = true;
      console.log('[hook] Ensured workspace artifact root exists');
    }
  }

  return { created };
}
