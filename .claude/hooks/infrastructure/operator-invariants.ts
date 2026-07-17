import * as fs from 'fs';
import * as path from 'path';
import Ajv2020 from 'ajv/dist/2020';
import * as yaml from 'js-yaml';
import {
  repoRelativePath,
  resolveInRepo,
  resolveRepoPathField
} from './paths';
import type { OperatorInvariantDeclaration } from '../types/contracts';

export interface InvariantApplicabilityContext {
  phase?: string;
  skill?: string;
  scope?: string;
  phaseOrder?: string[];
}

export interface LoadActiveInvariantsOptions {
  fileExists?: (repoRelativePath: string) => boolean;
  readFile?: (repoRelativePath: string) => string;
  listFiles?: (repoRelativePath: string) => string[];
}

export interface ResolvedInvariantRef {
  id: string;
  repoRelativePath: string;
  inWorkspace: boolean;
}

const INVARIANT_ID_PATTERN = /^INV-[0-9]+$/;
const SUPPORTED_RECIPE_KINDS: ReadonlySet<string> = new Set(['artifact-matrix', 'artifact-presence']);

function defaultFileExists(relativePath: string): boolean {
  return fs.existsSync(resolveRepoPathField(relativePath));
}

function defaultReadFile(relativePath: string): string {
  return fs.readFileSync(resolveRepoPathField(relativePath), 'utf8');
}

function defaultListFiles(relativePath: string): string[] {
  return fs.readdirSync(resolveRepoPathField(relativePath));
}

function invariantsDir(workspace: string): string {
  return `.spec/workspaces/${workspace}/orchestrator/invariants`;
}

function isResolvedInsideDir(baseAbsolute: string, candidateAbsolute: string): boolean {
  const relative = path.relative(baseAbsolute, candidateAbsolute);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function schemaPath(): string {
  return '.claude/schemas/operator-invariant.schema.yaml';
}

function loadSchema(): Record<string, unknown> {
  return yaml.load(defaultReadFile(schemaPath())) as Record<string, unknown>;
}

// Mirrors operator-invariant.schema.yaml: superseded_by is required exactly when status is "superseded".
interface ParsedDeclarationBase {
  id: string;
  declared_at: OperatorInvariantDeclaration['declared_at'];
  applies_to?: OperatorInvariantDeclaration['applies_to'];
  verify_recipe: OperatorInvariantDeclaration['verify_recipe'];
}

type ParsedDeclarationFrontmatter =
  | (ParsedDeclarationBase & { status: 'active'; superseded_by?: string })
  | (ParsedDeclarationBase & { status: 'superseded'; superseded_by: string });

const validateDeclaration = new Ajv2020({ allErrors: true, strict: false }).compile<ParsedDeclarationFrontmatter>(loadSchema());

function parseFrontmatter(content: string, sourcePath: string): Record<string, unknown> {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  const raw = match ? match[1] : normalized;
  const parsed = yaml.load(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`INV_INVALID_DECLARATION: ${sourcePath} must contain YAML object frontmatter`);
  }
  return parsed as Record<string, unknown>;
}

function recipeKind(raw: Record<string, unknown>): string {
  const recipe = raw.verify_recipe;
  if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe)) {
    return '';
  }
  const kind = (recipe as Record<string, unknown>).kind;
  return typeof kind === 'string' ? kind : '';
}

function parseDeclaration(content: string, sourcePath: string): OperatorInvariantDeclaration {
  const raw = parseFrontmatter(content, sourcePath);
  const kind = recipeKind(raw);
  if (!SUPPORTED_RECIPE_KINDS.has(kind)) {
    throw new Error(`INV_UNSUPPORTED_RECIPE_KIND: ${sourcePath} uses verify_recipe.kind ${kind || 'undefined'}`);
  }
  if (!validateDeclaration(raw)) {
    const detail = (validateDeclaration.errors || [])
      .map((error) => `${error.instancePath || '/'} ${error.message || ''}`.trim())
      .join('; ');
    throw new Error(`INV_INVALID_DECLARATION: ${sourcePath}: ${detail}`);
  }
  const parsed: ParsedDeclarationFrontmatter = raw;
  if (parsed.status === 'active') {
    return {
      id: parsed.id,
      declared_at: parsed.declared_at,
      applies_to: parsed.applies_to,
      status: 'active',
      verify_recipe: parsed.verify_recipe,
      path: sourcePath
    };
  }
  return {
    id: parsed.id,
    declared_at: parsed.declared_at,
    applies_to: parsed.applies_to,
    status: 'superseded',
    superseded_by: parsed.superseded_by,
    verify_recipe: parsed.verify_recipe,
    path: sourcePath
  };
}

export function resolveInvariantRef(workspace: string, ref: string): ResolvedInvariantRef {
  const expectedDir = invariantsDir(workspace);
  if (INVARIANT_ID_PATTERN.test(ref)) {
    return {
      id: ref,
      repoRelativePath: `${expectedDir}/${ref}.md`,
      inWorkspace: true
    };
  }

  const normalized = repoRelativePath(ref);
  const repoRootAbsolute = path.resolve(resolveInRepo());
  const inputAbsolute = path.isAbsolute(ref) ? path.resolve(ref) : path.resolve(resolveRepoPathField(normalized));
  const normalizedAbsolute = repoRelativePath(inputAbsolute);
  const inRepo = inputAbsolute === repoRootAbsolute
    || isResolvedInsideDir(repoRootAbsolute, inputAbsolute)
    || normalizedAbsolute === '.spec'
    || normalizedAbsolute.startsWith('.spec/');
  const canonicalRepoRelativePath = inRepo ? normalizedAbsolute : normalized;
  const id = path.basename(canonicalRepoRelativePath, '.md');
  const expectedDirAbsolute = path.resolve(resolveRepoPathField(expectedDir));
  return {
    id,
    repoRelativePath: canonicalRepoRelativePath,
    inWorkspace: inRepo && isResolvedInsideDir(expectedDirAbsolute, inputAbsolute) && INVARIANT_ID_PATTERN.test(id)
  };
}

export function loadActiveInvariants(workspace: string, options: LoadActiveInvariantsOptions = {}): OperatorInvariantDeclaration[] {
  const fileExists = options.fileExists || defaultFileExists;
  const readFile = options.readFile || defaultReadFile;
  const listFiles = options.listFiles || defaultListFiles;
  const relativeDir = invariantsDir(workspace);

  if (!fileExists(relativeDir)) {
    return [];
  }

  return listFiles(relativeDir)
    .filter((fileName) => /^INV-[0-9]+\.md$/.test(fileName))
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }))
    .map((fileName) => {
      const relativePath = `${relativeDir}/${fileName}`;
      const declaration = parseDeclaration(readFile(relativePath), relativePath);
      const expectedId = path.basename(fileName, '.md');
      if (declaration.id !== expectedId) {
        throw new Error(`INV_INVALID_DECLARATION: ${relativePath} id ${declaration.id} does not match filename ${expectedId}`);
      }
      return declaration;
    });
}

function includesWhenPresent(values: string[] | undefined, value: string | undefined): boolean {
  return values === undefined || values.length === 0 || (value !== undefined && values.includes(value));
}

function isAtOrAfterPhase(ctx: InvariantApplicabilityContext, fromPhase: string, explicitFromPhase: boolean): boolean {
  if (ctx.phase === undefined) {
    return true;
  }

  if (ctx.phaseOrder !== undefined) {
    const fromIndex = ctx.phaseOrder.indexOf(fromPhase);
    const currentIndex = ctx.phaseOrder.indexOf(ctx.phase);
    if (fromIndex !== -1 && currentIndex !== -1) {
      return currentIndex >= fromIndex;
    }
  }

  return explicitFromPhase ? ctx.phase === fromPhase : true;
}

export function applicableTo(inv: OperatorInvariantDeclaration, ctx: InvariantApplicabilityContext): boolean {
  const appliesTo = inv.applies_to;
  const explicitFromPhase = appliesTo?.from_phase !== undefined;
  const fromPhase = appliesTo?.from_phase || inv.declared_at.phase;
  return isAtOrAfterPhase(ctx, fromPhase, explicitFromPhase) &&
    includesWhenPresent(appliesTo?.phases, ctx.phase) &&
    includesWhenPresent(appliesTo?.skills, ctx.skill) &&
    includesWhenPresent(appliesTo?.scopes, ctx.scope);
}

export function activeApplicableRefs(
  workspace: string,
  ctx: InvariantApplicabilityContext,
  declarations = loadActiveInvariants(workspace)
): string[] {
  return declarations
    .filter((declaration) => applicableTo(declaration, ctx))
    .map((declaration) => declaration.id);
}

export function releasedBySupersession(
  activeRefs: string[],
  candidateRefs: string[],
  declarations: OperatorInvariantDeclaration[]
): string[] {
  const declarationById = new Map(declarations.map((declaration) => [declaration.id, declaration]));
  const candidateSet = new Set(candidateRefs);
  return activeRefs.filter((ref) => {
    const declaration = declarationById.get(ref);
    return declaration?.status === 'superseded' &&
      declaration.superseded_by !== undefined &&
      candidateSet.has(declaration.superseded_by) &&
      declarationById.has(declaration.superseded_by);
  });
}

export function invalidSupersessionRefs(declarations: OperatorInvariantDeclaration[]): string[] {
  const declarationById = new Map(declarations.map((declaration) => [declaration.id, declaration]));
  return declarations
    .filter((declaration) =>
      declaration.status === 'superseded' &&
      (declaration.superseded_by === undefined || !declarationById.has(declaration.superseded_by))
    )
    .map((declaration) => declaration.id);
}
