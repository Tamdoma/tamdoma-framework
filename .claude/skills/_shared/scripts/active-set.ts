#!/usr/bin/env bun
// Active-set reader: the single definition of which mockup artifacts a project
// walk acts on. Reads the declared plan (_variant-assignments.yaml) and the
// recorded selection (workspace state.md); never takes a directory census.
//
// Usage:
//   active-set.ts --variants-dir <dir> [--assignments <yaml>] [--state <state.md>]
// Prints the JSON active set. Exit 0.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { load as loadYaml } from 'js-yaml';
import { extractFrontmatter, isFrontmatterError } from '../../../hooks/infrastructure/frontmatter-utils';
import { normalizeRepoRelative, specPath } from '../../../hooks/infrastructure/paths';
import { resolveRepoPathField } from '../libraries/repo-paths';
import { readMockupDependencies, type MockupDependency } from './mockup-dependencies';

export type ActiveProvenance = 'planned' | 'operator';
export interface ActiveArtifact {
  path: string;              // variantsDir-relative artifact path
  hash: string | null;       // sha256 of file bytes; null when missing
  provenance: ActiveProvenance;
  missing: boolean;
}
export interface SelectionRecord {
  selected_artifact_path: string;
  selected_artifact_hash: string;
  selection_log: Array<{ words: string; date: string; source: string }>;
}
export interface ActiveSetResult { selection: SelectionRecord | null; artifacts: ActiveArtifact[]; }

export interface RetiredDesign {
  path: string;              // repo-relative retired artifact path
  retired_at: string;        // ISO timestamp of the retiring selection
}

interface VariantEntry { id: string; path: string; }

const sha256File = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

const normalizeSlashes = (path: string): string => path.replace(/\\/g, '/');

const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();

export class MockupsLayoutError extends Error {
  readonly code = 'MOCKUPS_FLAT_DIR';

  constructor(variantsDir: string) {
    super(`${variantsDir} is the flat mockups directory and holds no _variant-assignments.yaml; mockups belong in deliverables/design/mockups/<project>/`);
    this.name = 'MockupsLayoutError';
  }
}

export const isFlatMockupsDir = (dir: string): boolean => normalizeSlashes(resolve(dir)).endsWith('/deliverables/design/mockups');

// variantsDir-resolved absolute form of a declared or selected artifact path.
// Declared paths are variantsDir-relative; repo-relative or absolute forms are
// also accepted for selection paths.
const resolveArtifactAbs = (variantsDir: string, artifactPath: string): string => {
  const normalized = normalizeSlashes(artifactPath.trim());
  if (normalized.startsWith('/.spec/')) return resolveRepoPathField(normalized);
  if (normalized.startsWith('.spec/')) return resolveRepoPathField(normalized);
  if (isAbsolute(normalized)) return normalized;
  return resolve(variantsDir, normalized);
};

// Explicit path, then the in-dir default, then the workspace-derived plan at
// context/design/<project>/unit-specs/ when variantsDir sits under
// .spec/workspaces/<ws>/deliverables/design/mockups/<project>/.
const resolveAssignmentsPath = (variantsDir: string, assignmentsPath?: string): string | undefined => {
  if (assignmentsPath !== undefined) return resolveRepoPathField(assignmentsPath);
  const inDir = join(variantsDir, '_variant-assignments.yaml');
  if (existsSync(inDir)) return inDir;
  if (isFlatMockupsDir(variantsDir)) throw new MockupsLayoutError(variantsDir);
  const normalized = normalizeSlashes(resolve(variantsDir));
  const match = normalized.match(/^(.*\.spec\/workspaces\/[^/]+)\/deliverables\/design\/mockups\/([^/]+)$/);
  if (match === null) return undefined;
  const derived = join(match[1], 'context', 'design', match[2], 'unit-specs', '_variant-assignments.yaml');
  return existsSync(derived) ? derived : undefined;
};

const parseVariants = (assignmentsPath: string | undefined): VariantEntry[] => {
  if (assignmentsPath === undefined || !isFile(assignmentsPath)) return [];
  const parsed = loadYaml(readFileSync(assignmentsPath, 'utf8'));
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { variants?: unknown }).variants)) return [];
  return ((parsed as { variants: unknown[] }).variants).flatMap((entry): VariantEntry[] => {
    if (typeof entry !== 'object' || entry === null) return [];
    const record = entry as Record<string, unknown>;
    const id = [record.id, record.unit_id].find((value): value is string => typeof value === 'string' && value !== '') ?? '';
    const path = typeof record.path === 'string' && record.path !== '' ? record.path : (id === '' ? '' : id + '.html');
    return path === '' ? [] : [{ id, path }];
  });
};

const readSelection = (statePath: string): SelectionRecord | null => {
  if (!isFile(statePath)) return null;
  const frontmatter = extractFrontmatter(readFileSync(statePath, 'utf8'));
  if (frontmatter === null || isFrontmatterError(frontmatter)) return null;
  const pathValue = frontmatter.selected_artifact_path;
  if (typeof pathValue !== 'string' || pathValue === '') return null;
  const hashValue = frontmatter.selected_artifact_hash;
  const logValue = frontmatter.selection_log;
  return {
    selected_artifact_path: pathValue,
    selected_artifact_hash: typeof hashValue === 'string' ? hashValue : '',
    selection_log: Array.isArray(logValue)
      ? logValue.flatMap((row) => {
        if (typeof row !== 'object' || row === null) return [];
        const record = row as Record<string, unknown>;
        return [{
          words: typeof record.words === 'string' ? record.words : '',
          date: typeof record.date === 'string' ? record.date : '',
          source: typeof record.source === 'string' ? record.source : '',
        }];
      })
      : [],
  };
};

export function readActiveSet(args: { variantsDir: string; assignmentsPath?: string; statePath?: string }): ActiveSetResult {
  const variantsDir = resolve(resolveRepoPathField(args.variantsDir));
  const assignmentsPath = resolveAssignmentsPath(variantsDir, args.assignmentsPath);
  const variants = parseVariants(assignmentsPath);
  const statePath = args.statePath ?? specPath('orchestrator', 'state.md');
  const selection = readSelection(statePath);

  const toArtifact = (path: string, provenance: ActiveProvenance): ActiveArtifact => {
    const abs = resolveArtifactAbs(variantsDir, path);
    return isFile(abs)
      ? { path, hash: sha256File(abs), provenance, missing: false }
      : { path, hash: null, provenance, missing: true };
  };

  if (selection === null) {
    const retired = readRetiredPathSet({ statePath });
    return {
      selection: null,
      artifacts: variants
        .filter((variant) => !retired.has(normalizeRepoRelative(resolveArtifactAbs(variantsDir, variant.path))))
        .map((variant) => toArtifact(variant.path, 'planned')),
    };
  }

  const selectedAbs = resolveArtifactAbs(variantsDir, selection.selected_artifact_path);
  const matched = variants.find((variant) =>
    variant.path === selection.selected_artifact_path
    || resolveArtifactAbs(variantsDir, variant.path) === selectedAbs);
  const lastSource = selection.selection_log.length === 0
    ? ''
    : selection.selection_log[selection.selection_log.length - 1].source;
  const provenance: ActiveProvenance = matched !== undefined || (lastSource !== 'operator' && lastSource !== 'imported') ? 'planned' : 'operator';
  const rel = relative(variantsDir, selectedAbs);
  const path = rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
    ? normalizeSlashes(rel)
    : selection.selected_artifact_path;
  return { selection, artifacts: [toArtifact(path, provenance)] };
}

// Exclusion source: the retired designs recorded by select-mockup.ts.
// Returns [] when no workspace state or no retirement is recorded.
export function readRetiredSet(args: { statePath?: string } = {}): RetiredDesign[] {
  const statePath = args.statePath ?? specPath('orchestrator', 'state.md');
  if (!isFile(statePath)) return [];
  const frontmatter = extractFrontmatter(readFileSync(statePath, 'utf8'));
  if (frontmatter === null || isFrontmatterError(frontmatter)) return [];
  const value: unknown = frontmatter.retired_designs;
  if (!Array.isArray(value)) return [];
  return value.flatMap((row): RetiredDesign[] => {
    if (typeof row !== 'object' || row === null) return [];
    const record = row as Record<string, unknown>;
    return typeof record.path === 'string' && record.path !== '' && typeof record.retired_at === 'string'
      ? [{ path: record.path, retired_at: record.retired_at }]
      : [];
  });
}

// Normalized retired-path set for membership tests.
export function readRetiredPathSet(args: { statePath?: string } = {}): Set<string> {
  return new Set(readRetiredSet(args).map((row) => normalizeRepoRelative(row.path)));
}

export function selectedArtifactDeps(variantsDir: string, artifactPath: string): Array<{ path: string; sha256: string }> {
  const root: string = resolve(resolveRepoPathField(variantsDir));
  const htmlPath: string = resolveArtifactAbs(root, artifactPath);
  return readMockupDependencies(htmlPath, root)
    .filter((dependency: MockupDependency): boolean => dependency.status === 'present' && dependency.path !== htmlPath)
    .map((dependency: MockupDependency): { path: string; sha256: string } => ({ path: normalizeSlashes(relative(root, dependency.path)), sha256: sha256File(dependency.path) }));
}

const usage = 'usage: active-set.ts --variants-dir <dir> [--assignments <yaml>] [--state <state.md>]';

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const index = args.indexOf(name);
    return index === -1 ? undefined : args[index + 1];
  };
  const variantsDir = flag('--variants-dir');
  if (variantsDir === undefined) {
    process.stderr.write(usage + '\n');
    process.exit(2);
  }
  const result = readActiveSet({
    variantsDir,
    assignmentsPath: flag('--assignments'),
    statePath: flag('--state'),
  });
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}
