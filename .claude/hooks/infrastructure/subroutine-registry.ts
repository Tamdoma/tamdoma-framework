import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { normalizePath, resolveInClaude } from './paths';
import { getSkillByName } from './skill-registry';
import { phaseRouteForSkill } from './phase-actor';
import type { ParsedPhase } from './phase-actor';
import type { InputManifest } from '../types/contracts';
import type { Frontmatter } from '../types';

export type DeclaredOutputShape = 'file' | 'directory';

export interface OutputsWrittenEntry {
  path?: unknown;
  ownership?: unknown;
  description?: unknown;
}

export type SubroutineOutputsWrittenResult =
  | { status: 'file-missing'; path: string }
  | { status: 'frontmatter-unparseable'; path: string; error: string }
  | { status: 'absent'; path: string }
  | { status: 'present'; path: string; entries: OutputsWrittenEntry[] };

export function resolveSubroutinePath(skillName: string, subroutineId: string, resolutionRoot?: string): string {
  if (resolutionRoot) {
    return path.join(resolutionRoot, '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);
  }
  return resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
}

export function subroutineFileExists(skillName: string, subroutineId: string, resolutionRoot?: string): boolean {
  return fs.existsSync(resolveSubroutinePath(skillName, subroutineId, resolutionRoot));
}

function recursiveMarkdownFiles(root: string): string[] {
  const pending: string[] = [root];
  const files: string[] = [];
  while (pending.length > 0) {
    const directory = pending.pop() as string;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) pending.push(entryPath);
      else if (entry.isFile() && entry.name.endsWith('.md')) files.push(entryPath);
    }
  }
  return files;
}

export function canonicalSubroutineMarkdownFiles(
  resolutionRoot?: string
): Array<{ skill: string; subroutine: string; path: string }> {
  const skillsRoot = resolutionRoot
    ? path.join(resolutionRoot, '.claude', 'skills')
    : resolveInClaude('skills');
  return fs.readdirSync(skillsRoot, { withFileTypes: true }).flatMap((skillEntry) => {
    if (!skillEntry.isDirectory() || skillEntry.name.startsWith('_')) return [];
    const subroutinesRoot = path.join(skillsRoot, skillEntry.name, 'subroutines');
    if (!fs.existsSync(subroutinesRoot)) return [];
    return recursiveMarkdownFiles(subroutinesRoot).map((filePath) => ({
      skill: skillEntry.name,
      subroutine: path.relative(subroutinesRoot, filePath).replace(/\.md$/, '').split(path.sep).join('/'),
      path: filePath
    }));
  }).sort((left, right) => left.path.localeCompare(right.path));
}

export function substituteTemplateSegments(templatePath: string, inputs: Record<string, unknown> | null | undefined): string {
  return templatePath.replace(/\[([^\]]+)\]/g, (match: string, rawKey: string) => {
    const key = rawKey.trim();
    const value = inputs?.[key];
    return typeof value === 'string' && value.trim() !== '' ? value : match;
  });
}

export function declaredOutputShape(rawPath: string): DeclaredOutputShape {
  return rawPath.trim().endsWith('/') ? 'directory' : 'file';
}

export function normalizeDeclaredOutputPath(outputPath: string): string {
  return normalizePath(outputPath).replace(/\/+$/, '');
}

export function outputPathSatisfiesDeclaredPath(
  declaredPath: string,
  shape: DeclaredOutputShape,
  targetPath: string
): boolean {
  const normalizedDeclared = normalizeDeclaredOutputPath(declaredPath);
  const normalizedTarget = normalizeDeclaredOutputPath(targetPath);

  if (normalizedDeclared === '' || normalizedTarget === '') {
    return false;
  }

  return shape === 'file'
    ? normalizedTarget === normalizedDeclared
    : normalizedTarget === normalizedDeclared || normalizedTarget.startsWith(`${normalizedDeclared}/`);
}

export type SubroutineFrontmatterRead =
  | { status: 'file-missing'; path: string }
  | { status: 'no-frontmatter'; path: string }
  | { status: 'frontmatter-unparseable'; path: string; error: string }
  | { status: 'read-failed'; path: string; error: string }
  | { status: 'ok'; path: string; frontmatter: Frontmatter };

export function readSubroutineFrontmatter(skillName: string, subroutineId: string): SubroutineFrontmatterRead {
  const subroutinePath = resolveSubroutinePath(skillName, subroutineId);
  if (!fs.existsSync(subroutinePath)) {
    return { status: 'file-missing', path: subroutinePath };
  }
  try {
    const content = fs.readFileSync(subroutinePath, 'utf8');
    const fm = extractFrontmatter(content);
    if (!fm) {
      return { status: 'no-frontmatter', path: subroutinePath };
    }
    if (isFrontmatterError(fm)) {
      return { status: 'frontmatter-unparseable', path: subroutinePath, error: fm._error };
    }
    return { status: 'ok', path: subroutinePath, frontmatter: fm };
  } catch (e) {
    return { status: 'read-failed', path: subroutinePath, error: (e as Error).message };
  }
}

export function loadSubroutineOutputsWrittenResult(skillName: string, subroutineId: string): SubroutineOutputsWrittenResult {
  const read = readSubroutineFrontmatter(skillName, subroutineId);
  if (read.status === 'file-missing') {
    return { status: 'file-missing', path: read.path };
  }
  if (read.status === 'no-frontmatter') {
    return { status: 'absent', path: read.path };
  }
  if (read.status === 'frontmatter-unparseable') {
    return { status: 'frontmatter-unparseable', path: read.path, error: read.error };
  }
  if (read.status === 'read-failed') {
    return { status: 'frontmatter-unparseable', path: read.path, error: read.error };
  }
  if (!Object.prototype.hasOwnProperty.call(read.frontmatter, 'outputs_written')) {
    return { status: 'absent', path: read.path };
  }
  if (!Array.isArray(read.frontmatter.outputs_written)) {
    return { status: 'frontmatter-unparseable', path: read.path, error: 'outputs_written must be an array' };
  }
  return { status: 'present', path: read.path, entries: read.frontmatter.outputs_written as OutputsWrittenEntry[] };
}

export function loadSubroutineOutputsWritten(skillName: string, subroutineId: string): OutputsWrittenEntry[] {
  const result = loadSubroutineOutputsWrittenResult(skillName, subroutineId);
  return result.status === 'present' ? result.entries : [];
}

export function resolveRouteEntries(
  skillName: string,
  phase: ParsedPhase | null,
  routeOverride?: string
): { route: string | null; entries: string[] } {
  // The phase route belongs to the phase's own skill alone: a repairs_with
  // batch skill resolving a gate phase reads no route from it.
  const route = routeOverride ?? (phase === null ? null : phaseRouteForSkill(phase, skillName) ?? null);
  if (route === null) {
    return { route: null, entries: [] };
  }
  const skill = getSkillByName(skillName);
  return { route, entries: skill?.routes?.[route] ?? [] };
}

/**
 * Declared types for every gate-bindable key of one skill: SKILL.md inputs,
 * then each subroutine's inputs and outputs declarations. A key mapped to a
 * type string is declared-typed, a key mapped to undefined is declared without
 * a type, and an absent key is undeclared. First declaration wins.
 */
export function loadDeclaredArgTypes(skillDir: string): Map<string, string | undefined> {
  const types = new Map<string, string | undefined>();
  const record = (entry: unknown): void => {
    if (typeof entry !== 'object' || entry === null) return;
    const { key, type } = entry as { key?: unknown; type?: unknown };
    if (typeof key !== 'string' || key === '') return;
    if (!types.has(key)) types.set(key, typeof type === 'string' ? type : undefined);
  };
  const recordInputs = (inputs: unknown): void => {
    if (typeof inputs !== 'object' || inputs === null) return;
    const manifest = inputs as { required?: unknown; optional?: unknown; variants?: unknown };
    for (const group of [manifest.required, manifest.optional]) {
      if (Array.isArray(group)) group.forEach(record);
    }
    if (Array.isArray(manifest.variants)) {
      for (const variant of manifest.variants) {
        if (typeof variant === 'object' && variant !== null) {
          const required = (variant as { required?: unknown }).required;
          if (Array.isArray(required)) required.forEach(record);
        }
      }
    }
  };

  const skillFile = path.join(skillDir, 'SKILL.md');
  if (fs.existsSync(skillFile)) {
    const frontmatter = extractFrontmatter(fs.readFileSync(skillFile, 'utf8'));
    if (!isFrontmatterError(frontmatter)) recordInputs(frontmatter?.inputs);
  }

  // Subroutines resolve relative to the skillDir's own root, so a caller
  // asking about a source checkout reads that checkout's declarations.
  const skillName = path.basename(skillDir);
  const resolutionRoot = path.resolve(skillDir, '..', '..', '..');
  for (const file of canonicalSubroutineMarkdownFiles(resolutionRoot)) {
    if (file.skill !== skillName) continue;
    const frontmatter = extractFrontmatter(fs.readFileSync(file.path, 'utf8'));
    if (isFrontmatterError(frontmatter) || !frontmatter) continue;
    recordInputs(frontmatter.inputs);
    if (Array.isArray(frontmatter.outputs)) frontmatter.outputs.forEach(record);
  }
  return types;
}

export type SubroutineInputsRead =
  | { kind: 'inputs'; manifest: InputManifest }
  | { kind: 'no-inputs' }
  | { kind: 'missing'; file: string }
  | { kind: 'unparseable'; file: string; cause: string };

export function readSubroutineInputs(skillName: string, subroutineId: string): SubroutineInputsRead {
  const read = readSubroutineFrontmatter(skillName, subroutineId);
  switch (read.status) {
    case 'file-missing':
      return { kind: 'missing', file: read.path };
    case 'no-frontmatter':
      return { kind: 'no-inputs' };
    case 'frontmatter-unparseable':
    case 'read-failed':
      return { kind: 'unparseable', file: read.path, cause: read.error };
    case 'ok': {
      const inputs = read.frontmatter.inputs;
      if (inputs === undefined || inputs === null) return { kind: 'no-inputs' };
      if (typeof inputs !== 'object' || Array.isArray(inputs)) {
        return { kind: 'unparseable', file: read.path, cause: 'inputs must be a mapping' };
      }
      return { kind: 'inputs', manifest: inputs as InputManifest };
    }
  }
}

export function loadSubroutineInputs(skillName: string, subroutineId: string): InputManifest | null {
  const read = readSubroutineFrontmatter(skillName, subroutineId);
  if (read.status === 'file-missing') {
    return null;
  }
  if (read.status === 'no-frontmatter') {
    return null;
  }
  if (read.status === 'frontmatter-unparseable') {
    console.warn(`[validate-handoff-schema] Could not parse subroutine frontmatter for ${skillName}/${subroutineId}: ${read.error}`);
    return null;
  }
  if (read.status === 'read-failed') {
    console.warn(`[validate-handoff-schema] Could not load subroutine inputs for ${skillName}/${subroutineId}: ${read.error}`);
    return null;
  }
  const inputs = read.frontmatter.inputs;
  if (!inputs || typeof inputs !== 'object') return null;
  return inputs as InputManifest;
}

export class ReceivingContractError extends Error {
  readonly code = 'RECEIVING_CONTRACT_UNLOADABLE';

  constructor(readonly skill: string, readonly route: string, readonly file: string, cause: string) {
    super(`RECEIVING_CONTRACT_UNLOADABLE: ${skill} ${route} ${file}: ${cause}`);
    this.name = 'ReceivingContractError';
  }
}

export type ReceivingManifest =
  | { kind: 'manifest'; manifest: InputManifest; file: string }
  | { kind: 'none' };

function skillReceivingManifest(skill: string): ReceivingManifest {
  const info = getSkillByName(skill);
  return info?.inputs ? { kind: 'manifest', manifest: info.inputs, file: info.path } : { kind: 'none' };
}

/**
 * The receiving procedure's own declared inputs: the route's first entry when the
 * route lists subroutines, else SKILL.md. A first entry without inputs falls back
 * to SKILL.md. Throws ReceivingContractError when the first entry cannot load.
 * Drafts must select through this same function so resolver and admission can
 * never drift apart.
 */
export function resolveReceivingManifest(skill: string, route: string | null): ReceivingManifest {
  const entry = route === null ? undefined : getSkillByName(skill)?.routes?.[route]?.[0];
  if (route === null || entry === undefined) return skillReceivingManifest(skill);
  const read = readSubroutineInputs(skill, entry);
  switch (read.kind) {
    case 'inputs':
      return { kind: 'manifest', manifest: read.manifest, file: resolveSubroutinePath(skill, entry) };
    case 'no-inputs':
      return skillReceivingManifest(skill);
    case 'missing':
      throw new ReceivingContractError(skill, route, read.file, 'receiving procedure file is missing');
    case 'unparseable':
      throw new ReceivingContractError(skill, route, read.file, read.cause);
  }
}
