import * as fs from 'fs';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { resolveInClaude } from './paths';
import type { InputManifest } from '../types/contracts';

export function resolveSubroutinePath(skillName: string, subroutineId: string): string {
  return resolveInClaude('skills', skillName, 'subroutines', `${subroutineId}.md`);
}

export function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  return fs.existsSync(resolveSubroutinePath(skillName, subroutineId));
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
