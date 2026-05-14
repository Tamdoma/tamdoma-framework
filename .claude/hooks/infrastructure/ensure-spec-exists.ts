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

interface LegacyRootModeMigration {
  migrated: boolean;
  mode: string | null;
}

const MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD = 'MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD';

function legacyRootModeMigrationAlreadyLogged(): boolean {
  const correctionsPath = rootSpecPath('learnings', 'corrections.md');
  if (!fs.existsSync(correctionsPath)) {
    return false;
  }

  const content = fs.readFileSync(correctionsPath, 'utf8');
  return new RegExp(`(^|\\n)${MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD} \\|`).test(content);
}

function appendCorrectionLog(mode: string): void {
  const correctionsPath = rootSpecPath('learnings', 'corrections.md');
  ensureDirExists(path.dirname(correctionsPath));
  const line = `${MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD} | ${new Date().toISOString()} | stripped mode: ${mode || 'null'} | path: .spec/orchestrator/state.md\n`;
  fs.appendFileSync(correctionsPath, line, 'utf8');
}

function migrateLegacyRootMode(): LegacyRootModeMigration {
  const statePath = rootSpecPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return { migrated: false, mode: null };
  }

  const content = fs.readFileSync(statePath, 'utf8');
  const frontmatterMatch = content.match(/^(---\r?\n)([\s\S]*?)(\r?\n---)/);
  if (!frontmatterMatch) {
    return { migrated: false, mode: null };
  }

  const modeMatch = frontmatterMatch[2].match(/^mode:\s*([^\r\n]*)\r?\n?/m);
  if (!modeMatch) {
    return { migrated: false, mode: null };
  }

  const mode = modeMatch[1].trim().replace(/^["']|["']$/g, '');
  if (legacyRootModeMigrationAlreadyLogged()) {
    return { migrated: false, mode };
  }

  const migratedFrontmatter = frontmatterMatch[2].replace(/^mode:\s*[^\r\n]*\r?\n?/m, '');
  const migratedContent = `${frontmatterMatch[1]}${migratedFrontmatter}${content.slice(frontmatterMatch[1].length + frontmatterMatch[2].length)}`;
  fs.writeFileSync(statePath, migratedContent, 'utf8');
  appendCorrectionLog(mode);
  console.log('[hook] Migrated legacy root state: stripped mode:');
  return { migrated: true, mode };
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
    const templateStatePath = resolveInClaude('workflow', 'templates', 'workspace-state-template.md');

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

  if (process.env.TAMDOMA_TEST_DISABLE_MODE_SOURCE_MIGRATION !== '1') {
    migrateLegacyRootMode();
  }

  return { created };
}

export { migrateLegacyRootMode };
