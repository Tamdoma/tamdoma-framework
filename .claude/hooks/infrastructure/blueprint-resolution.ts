import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError, parseYamlObject } from './frontmatter-utils';
import { activeWorkspace, resolveInClaude, resolveInWorkspacePackage, resolveRepoPathField } from './paths';

const GLOBAL_PACKAGE = 'global';

export type BlueprintScope = 'workspace' | 'global';
export type WorkspacePackageScope = 'named' | 'global';

export interface ResolvedBlueprint {
  name: string;
  path: string;
  scope: BlueprintScope;
  workspace: string | null;
  artifact_root: string | null;
  planning_root: string | null;
  workspace_package: string;
  workspace_scope: WorkspacePackageScope;
  qualified_name: string;
}

export interface ReadableBlueprint extends ResolvedBlueprint {
  content: string;
}

export interface ListedBlueprint extends ResolvedBlueprint {
  conflict: boolean;
  conflict_paths?: string[];
  display_name: string;
}

export interface BlueprintCreationConflict {
  name: string;
  workspace: string | null;
  paths: string[];
}

interface WorkspaceManifest {
  name: string;
  scope: WorkspacePackageScope;
  default_artifact_root: string | null;
  default_planning_root: string | null;
}

function normalizeBlueprintName(name: string): string {
  const normalized = String(name || '').trim().replace(/^["']|["']$/g, '');
  return normalized.endsWith('.md') ? normalized.slice(0, -3) : normalized;
}

function normalizePackageName(name: string): string {
  return String(name || '').trim().replace(/^["']|["']$/g, '');
}

function normalizeRelativeDir(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = String(value).trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/');
  if (!normalized) {
    return null;
  }

  const withoutLeading = normalized.replace(/^\/+/, '');
  if (!withoutLeading) {
    return null;
  }

  return withoutLeading.endsWith('/') ? withoutLeading : `${withoutLeading}/`;
}

function blueprintFilename(name: string): string {
  return `${normalizeBlueprintName(name)}.md`;
}

function parseBlueprintReference(input: string): { packageName: string | null; blueprintName: string } | null {
  const normalized = normalizeBlueprintName(input);
  if (!normalized) {
    return null;
  }

  const parts = normalized.split('/');
  if (parts.length === 1) {
    return { packageName: null, blueprintName: parts[0] };
  }

  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  return {
    packageName: normalizePackageName(parts[0]),
    blueprintName: parts[1]
  };
}

function isReservedGlobalBlueprint(name: string): boolean {
  return normalizeBlueprintName(name) === '_template';
}

function packageRootDir(): string {
  return resolveInClaude('workspaces');
}

function packageBlueprintDir(packageName: string): string | null {
  return resolveInWorkspacePackage(packageName, 'blueprints');
}

function packageBlueprintPath(packageName: string, name: string): string | null {
  const dirPath = packageBlueprintDir(packageName);
  return dirPath ? path.join(dirPath, blueprintFilename(name)) : null;
}

function packageManifestPath(packageName: string): string | null {
  return resolveInWorkspacePackage(packageName, 'manifest.yaml');
}

function readWorkspaceManifest(packageName: string): WorkspaceManifest | null {
  const manifestPath = packageManifestPath(packageName);
  if (!manifestPath || !fs.existsSync(manifestPath)) {
    return null;
  }

  try {
    const parsed = parseYamlObject(fs.readFileSync(manifestPath, 'utf8'));
    const name = normalizePackageName(String(parsed.name ?? packageName));
    const scope = parsed.scope === 'global' ? 'global' : 'named';

    return {
      name,
      scope,
      default_artifact_root: normalizeRelativeDir(parsed.default_artifact_root ?? null),
      default_planning_root: normalizeRelativeDir(parsed.default_planning_root ?? null)
    };
  } catch {
    return null;
  }
}

function existingBlueprintPath(packageName: string, name: string): string | null {
  const candidate = packageBlueprintPath(packageName, name);
  return candidate && fs.existsSync(candidate) ? candidate : null;
}

function validatePlacement(
  manifest: WorkspaceManifest,
  blueprintPath: string
): Omit<ResolvedBlueprint, 'name' | 'path'> | null {
  let artifactRoot = manifest.default_artifact_root;
  let planningRoot = manifest.default_planning_root;
  let workspacePackage = manifest.name;
  let workspaceScope = manifest.scope;

  try {
    const frontmatter = extractFrontmatter(fs.readFileSync(blueprintPath, 'utf8'));
    if (isFrontmatterError(frontmatter)) {
      return null;
    }

    if (frontmatter) {
      workspacePackage = normalizePackageName(String(frontmatter.workspace_package ?? workspacePackage));
      workspaceScope = frontmatter.workspace_scope === 'global' ? 'global' : manifest.scope;
      artifactRoot = normalizeRelativeDir(frontmatter.artifact_root ?? artifactRoot);
      planningRoot = normalizeRelativeDir(frontmatter.planning_root ?? planningRoot);
    }
  } catch {
    return null;
  }

  if (!workspacePackage || workspacePackage !== manifest.name) {
    return null;
  }

  if (workspaceScope === 'named') {
    const expectedArtifactRoot = `${manifest.name}/`;
    if (artifactRoot !== expectedArtifactRoot) {
      return null;
    }
  } else {
    if (!artifactRoot || artifactRoot === './' || artifactRoot === '.' || artifactRoot === 'global/' || artifactRoot === '/') {
      return null;
    }
  }

  return {
    artifact_root: artifactRoot,
    planning_root: planningRoot,
    workspace_package: workspacePackage,
    workspace_scope: workspaceScope,
    scope: workspaceScope === 'named' ? 'workspace' : 'global',
    workspace: workspaceScope === 'named' ? workspacePackage : null,
    qualified_name: `${workspacePackage}/${normalizeBlueprintName(path.basename(blueprintPath, '.md'))}`
  };
}

function buildResolvedBlueprint(
  packageName: string,
  name: string,
  resolvedPath: string,
  manifest: WorkspaceManifest
): ResolvedBlueprint | null {
  const placement = validatePlacement(manifest, resolvedPath);
  if (!placement) {
    return null;
  }

  return {
    name: normalizeBlueprintName(name),
    path: resolvedPath,
    scope: placement.scope,
    workspace: placement.workspace,
    artifact_root: placement.artifact_root,
    planning_root: placement.planning_root,
    workspace_package: placement.workspace_package,
    workspace_scope: placement.workspace_scope,
    qualified_name: placement.qualified_name
  };
}

function resolveBlueprintInPackage(name: string, packageName: string, snapshot: Map<string, WorkspaceManifest>): ResolvedBlueprint | null {
  if (!packageName) {
    return null;
  }

  const manifest = snapshot.get(packageName);
  if (!manifest) {
    return null;
  }

  if (isReservedGlobalBlueprint(name) && packageName !== GLOBAL_PACKAGE) {
    return null;
  }

  const resolvedPath = existingBlueprintPath(packageName, name);
  if (!resolvedPath) {
    return null;
  }

  return buildResolvedBlueprint(packageName, name, resolvedPath, manifest);
}

function snapshotWorkspacePackages(): Map<string, WorkspaceManifest> {
  const active = activeWorkspace();
  const rootDir = packageRootDir();
  if (!fs.existsSync(rootDir)) {
    return new Map();
  }

  const entries = fs.readdirSync(rootDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => normalizePackageName(entry.name))
    .filter((packageName) => Boolean(packageName))
    .map((packageName) => ({ packageName, manifest: readWorkspaceManifest(packageName) }))
    .filter((entry): entry is { packageName: string; manifest: WorkspaceManifest } => Boolean(entry.manifest))
    .sort((left, right) => {
      if (active && left.packageName === active) return -1;
      if (active && right.packageName === active) return 1;
      if (left.packageName === GLOBAL_PACKAGE && right.packageName !== GLOBAL_PACKAGE) return 1;
      if (right.packageName === GLOBAL_PACKAGE && left.packageName !== GLOBAL_PACKAGE) return -1;
      return left.packageName.localeCompare(right.packageName);
    });

  return new Map<string, WorkspaceManifest>(entries.map((entry): [string, WorkspaceManifest] => [entry.packageName, entry.manifest]));
}

function listWorkspacePackages(): string[] {
  return Array.from(snapshotWorkspacePackages().keys());
}

function listBlueprintFiles(packageName: string, manifest: WorkspaceManifest): ResolvedBlueprint[] {
  const dirPath = packageBlueprintDir(packageName);
  if (!dirPath || !fs.existsSync(dirPath)) {
    return [];
  }

  return fs.readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md') && !entry.name.startsWith('_'))
    .map((entry) => buildResolvedBlueprint(packageName, entry.name.slice(0, -3), path.join(dirPath, entry.name), manifest))
    .filter((entry): entry is ResolvedBlueprint => Boolean(entry))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function resolveBlueprint(name: string): ResolvedBlueprint | null {
  const reference = parseBlueprintReference(name);
  if (!reference) {
    return null;
  }

  const snapshot = snapshotWorkspacePackages();

  if (reference.packageName) {
    return resolveBlueprintInPackage(reference.blueprintName, reference.packageName, snapshot);
  }

  if (isReservedGlobalBlueprint(reference.blueprintName)) {
    return resolveBlueprintInPackage(reference.blueprintName, GLOBAL_PACKAGE, snapshot);
  }

  const workspace = activeWorkspace();
  if (workspace) {
    const workspaceResolved = resolveBlueprintInPackage(reference.blueprintName, workspace, snapshot);
    if (workspaceResolved) {
      return workspaceResolved;
    }
  }

  const globalResolved = resolveBlueprintInPackage(reference.blueprintName, GLOBAL_PACKAGE, snapshot);
  if (globalResolved) {
    return globalResolved;
  }

  if (!workspace) {
    return null;
  }

  const crossPackageMatches = Array.from(snapshot.keys())
    .filter((packageName) => packageName !== workspace && packageName !== GLOBAL_PACKAGE)
    .map((packageName) => resolveBlueprintInPackage(reference.blueprintName, packageName, snapshot))
    .filter((resolved): resolved is ResolvedBlueprint => Boolean(resolved));

  // Bare blueprint names remain deterministic: only resolve cross-package
  // when exactly one non-active package defines that slug.
  if (crossPackageMatches.length === 1) {
    return crossPackageMatches[0];
  }

  return null;
}

export function readBlueprint(name: string): ReadableBlueprint | null {
  const resolved = resolveBlueprint(name);
  if (!resolved) {
    return null;
  }

  try {
    return {
      ...resolved,
      content: fs.readFileSync(resolved.path, 'utf8')
    };
  } catch {
    return null;
  }
}

// Blueprint identity is canonical, not textual. A handoff may name the active
// blueprint by bare name, qualified package/name, or the repo path batch-lane
// copies from the plan manifest; all forms pass only when they resolve to the
// same blueprint file. Anything else, including an unresolvable handoff value,
// is a mismatch.
function blueprintFileKey(ref: string): string | null {
  const resolved = resolveBlueprint(ref);
  if (resolved !== null) return resolved.path;
  const trimmed = ref.trim().replace(/^\/+/, '');
  if (!trimmed.endsWith('.md') || trimmed.includes('..')) return null;
  const abs = resolveRepoPathField('/' + trimmed);
  return fs.existsSync(abs) ? abs : null;
}

export function sameBlueprintIdentity(handoffBlueprint: string, resolvedBlueprint: string): boolean {
  if (handoffBlueprint === resolvedBlueprint) return true;
  const handoffPath = blueprintFileKey(handoffBlueprint);
  if (handoffPath === null) return false;
  const resolvedPath = blueprintFileKey(resolvedBlueprint);
  if (resolvedPath === null) return false;
  return handoffPath === resolvedPath;
}

export function listAvailableBlueprints(): ListedBlueprint[] {
  const snapshot = snapshotWorkspacePackages();
  const entries = Array.from(snapshot.entries()).flatMap(([packageName, manifest]) => listBlueprintFiles(packageName, manifest));
  const pathsBySlug = new Map<string, string[]>();

  for (const entry of entries) {
    const paths = pathsBySlug.get(entry.name) ?? [];
    paths.push(entry.path);
    pathsBySlug.set(entry.name, paths);
  }

  return entries.map((entry) => {
    const conflictPaths = pathsBySlug.get(entry.name) ?? [];
    const conflict = conflictPaths.length > 1;

    return {
      ...entry,
      conflict,
      conflict_paths: conflict ? conflictPaths : undefined,
      display_name: conflict ? entry.qualified_name : entry.name
    };
  });
}

export function getBlueprintCreationConflict(name: string): BlueprintCreationConflict | null {
  const reference = parseBlueprintReference(name);
  if (!reference) {
    return null;
  }

  if (reference.packageName) {
    const resolvedPath = existingBlueprintPath(reference.packageName, reference.blueprintName);
    return resolvedPath
      ? {
          name: normalizeBlueprintName(reference.blueprintName),
          workspace: activeWorkspace(),
          paths: [resolvedPath]
        }
      : null;
  }

  const packages = listWorkspacePackages();
  const paths = packages
    .map((packageName) => existingBlueprintPath(packageName, reference.blueprintName))
    .filter((candidate): candidate is string => Boolean(candidate));

  return paths.length > 0
    ? {
        name: normalizeBlueprintName(reference.blueprintName),
        workspace: activeWorkspace(),
        paths
      }
    : null;
}
