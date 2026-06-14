import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { resolveInClaude } from './paths';
import type { InputManifest } from '../types/contracts';

export interface CanonicalSubroutines {
  entries: string[];
  warnings: string[];
  errors: string[];
}

export function resolveSubroutinePath(skillName: string, subroutineId: string, resolutionRoot?: string): string {
  if (resolutionRoot) {
    return path.join(resolutionRoot, '.claude', 'skills', skillName, 'subroutines', `${subroutineId}.md`);
  }
  return resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
}

export function subroutineFileExists(skillName: string, subroutineId: string, resolutionRoot?: string): boolean {
  return fs.existsSync(resolveSubroutinePath(skillName, subroutineId, resolutionRoot));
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
