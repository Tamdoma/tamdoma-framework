/**
 * ENSURE .SPEC EXISTS HOOK
 *
 * Auto-creates .spec/ from template if it doesn't exist.
 * Called before any Write/Edit/Agent operation.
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
  if (parsed.scope === 'global') {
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

interface PatchArchiveMigration {
  migrated: boolean;
  archivedFiles: number;
}

interface PatchArchiveFile {
  sourcePath: string;
  destinationPath: string;
}

export class PatchArchiveCollisionError extends Error {
  constructor(
    public readonly sourcePath: string,
    public readonly destinationPath: string,
  ) {
    super(`Patch archive collision between ${sourcePath} and ${destinationPath}`);
    this.name = 'PatchArchiveCollisionError';
  }
}

export class PatchArchiveResidueError extends Error {
  constructor(public readonly residuePath: string) {
    super(`Unexpected legacy learnings residue at ${residuePath}`);
    this.name = 'PatchArchiveResidueError';
  }
}

function listFilesRecursively(directoryPath: string): string[] {
  return fs.readdirSync(directoryPath, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap((entry) => {
      const entryPath = path.join(directoryPath, entry.name);
      return entry.isDirectory() ? listFilesRecursively(entryPath) : [entryPath];
    });
}

function filesHaveEqualBytes(leftPath: string, rightPath: string): boolean {
  return fs.readFileSync(leftPath).equals(fs.readFileSync(rightPath));
}

function assertNoPatchArchiveCollisions(archiveFiles: PatchArchiveFile[]): void {
  for (const archiveFile of archiveFiles) {
    if (
      fs.existsSync(archiveFile.destinationPath)
      && (!fs.statSync(archiveFile.destinationPath).isFile()
        || !filesHaveEqualBytes(archiveFile.sourcePath, archiveFile.destinationPath))
    ) {
      throw new PatchArchiveCollisionError(archiveFile.sourcePath, archiveFile.destinationPath);
    }
  }
}

export function migratePatchArchive(): PatchArchiveMigration {
  const legacyRoot = rootSpecPath('learnings');
  if (!fs.existsSync(legacyRoot)) {
    return { migrated: false, archivedFiles: 0 };
  }

  const legacyPatchesRoot = path.join(legacyRoot, 'patches');
  const correctionsPath = path.join(legacyRoot, 'corrections.md');
  const sourceFiles = listFilesRecursively(legacyRoot);
  const residuePath = sourceFiles.find((sourcePath) => {
    const relativePath = path.relative(legacyRoot, sourcePath);
    return relativePath !== 'corrections.md'
      && !relativePath.startsWith(`patches${path.sep}`);
  });
  if (residuePath) {
    throw new PatchArchiveResidueError(residuePath);
  }

  const archiveFiles: PatchArchiveFile[] = sourceFiles
    .filter((sourcePath) => sourcePath !== correctionsPath)
    .map((sourcePath) => ({
      sourcePath,
      destinationPath: rootSpecPath('patches', path.relative(legacyPatchesRoot, sourcePath)),
    }));

  assertNoPatchArchiveCollisions(archiveFiles);

  for (const archiveFile of archiveFiles) {
    if (!fs.existsSync(archiveFile.destinationPath)) {
      ensureDirExists(path.dirname(archiveFile.destinationPath));
      fs.copyFileSync(archiveFile.sourcePath, archiveFile.destinationPath);
    }
  }

  for (const archiveFile of archiveFiles) {
    if (!filesHaveEqualBytes(archiveFile.sourcePath, archiveFile.destinationPath)) {
      throw new PatchArchiveCollisionError(archiveFile.sourcePath, archiveFile.destinationPath);
    }
  }

  fs.rmSync(legacyRoot, { recursive: true });
  return { migrated: true, archivedFiles: archiveFiles.length };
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
  const migratedFrontmatter = frontmatterMatch[2].replace(/^mode:\s*[^\r\n]*\r?\n?/m, '');
  const migratedContent = `${frontmatterMatch[1]}${migratedFrontmatter}${content.slice(frontmatterMatch[1].length + frontmatterMatch[2].length)}`;
  fs.writeFileSync(statePath, migratedContent, 'utf8');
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

  migratePatchArchive();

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
