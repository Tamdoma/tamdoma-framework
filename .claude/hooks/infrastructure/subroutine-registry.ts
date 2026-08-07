import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { normalizePath, resolveInClaude } from './paths';
import type { InputManifest } from '../types/contracts';

export interface CanonicalSubroutines {
  entries: string[];
  warnings: string[];
  errors: string[];
}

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

export type SubroutineHandoffOutputModeResult =
  | { status: 'file-missing'; path: string }
  | { status: 'frontmatter-unparseable'; path: string; error: string }
  | { status: 'absent-default'; path: string }
  | { status: 'log-only'; path: string };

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

export function loadSubroutineOutputsWrittenResult(skillName: string, subroutineId: string): SubroutineOutputsWrittenResult {
  const subroutinePath = resolveSubroutinePath(skillName, subroutineId);
  if (!fs.existsSync(subroutinePath)) {
    return { status: 'file-missing', path: subroutinePath };
  }

  try {
    const content = fs.readFileSync(subroutinePath, 'utf8');
    const fm = extractFrontmatter(content);
    if (!fm) {
      return { status: 'absent', path: subroutinePath };
    }
    if (isFrontmatterError(fm)) {
      return { status: 'frontmatter-unparseable', path: subroutinePath, error: fm._error };
    }
    if (!Object.prototype.hasOwnProperty.call(fm, 'outputs_written')) {
      return { status: 'absent', path: subroutinePath };
    }
    if (!Array.isArray(fm.outputs_written)) {
      return { status: 'frontmatter-unparseable', path: subroutinePath, error: 'outputs_written must be an array' };
    }
    return { status: 'present', path: subroutinePath, entries: fm.outputs_written as OutputsWrittenEntry[] };
  } catch (e) {
    return { status: 'frontmatter-unparseable', path: subroutinePath, error: (e as Error).message };
  }
}

export function loadSubroutineOutputsWritten(skillName: string, subroutineId: string): OutputsWrittenEntry[] {
  const result = loadSubroutineOutputsWrittenResult(skillName, subroutineId);
  return result.status === 'present' ? result.entries : [];
}

export function loadSubroutineHandoffOutputMode(
  skillName: string,
  subroutineId: string
): SubroutineHandoffOutputModeResult {
  const subroutinePath = resolveSubroutinePath(skillName, subroutineId);
  if (!fs.existsSync(subroutinePath)) {
    return { status: 'file-missing', path: subroutinePath };
  }

  const content = fs.readFileSync(subroutinePath, 'utf8');
  const fm = extractFrontmatter(content);
  if (!fm) {
    return { status: 'absent-default', path: subroutinePath };
  }
  if (isFrontmatterError(fm)) {
    return { status: 'frontmatter-unparseable', path: subroutinePath, error: fm._error };
  }
  if (!Object.prototype.hasOwnProperty.call(fm, 'handoff_output_mode')) {
    return { status: 'absent-default', path: subroutinePath };
  }
  if (fm.handoff_output_mode !== 'log-only') {
    return {
      status: 'frontmatter-unparseable',
      path: subroutinePath,
      error: 'handoff_output_mode must be log-only when provided'
    };
  }
  return { status: 'log-only', path: subroutinePath };
}

export function getCanonicalSubroutines(handoff: { subroutines?: unknown } | null | undefined): CanonicalSubroutines {
  if (!handoff) {
    return { entries: [], warnings: [], errors: [] };
  }

  if (handoff.subroutines === undefined) {
    return { entries: [], warnings: [], errors: [] };
  }

  if (!Array.isArray(handoff.subroutines)) {
    return { entries: [], warnings: [], errors: ['subroutines must be an array of subroutine id strings when provided'] };
  }

  const entries: string[] = [];
  const errors: string[] = [];

  for (let index = 0; index < handoff.subroutines.length; index++) {
    const value = handoff.subroutines[index];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`subroutines[${index}] must be a non-empty string`);
      continue;
    }
    entries.push(value);
  }

  return { entries, warnings: [], errors };
}

export function loadSubroutineInputs(skillName: string, subroutineId: string): InputManifest | null {
  const subroutinePath = resolveSubroutinePath(skillName, subroutineId);

  if (!fs.existsSync(subroutinePath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(subroutinePath, 'utf8');
    const fm = extractFrontmatter(content);
    if (!fm) return null;

    if (isFrontmatterError(fm)) {
      console.warn(`[validate-handoff-schema] Could not parse subroutine frontmatter for ${skillName}/${subroutineId}: ${fm._error}`);
      return null;
    }

    const inputs = fm.inputs;
    if (!inputs || typeof inputs !== 'object') return null;

    return inputs as InputManifest;
  } catch (e) {
    console.warn(`[validate-handoff-schema] Could not load subroutine inputs for ${skillName}/${subroutineId}: ${(e as Error).message}`);
    return null;
  }
}
