import * as fs from 'fs';
import * as path from 'path';

/**
 * Copies the part of .claude/skills that hooks read into a temp project root:
 * each skill folder's own files (SKILL.md, verification-gates.json) and its
 * subroutines. Scripts, kits, renderers and test data stay behind, so the copy
 * and its removal in afterAll stay small under a loaded verify.
 */
export function copySkillDefinitions(sourceRoot: string, projectRoot: string): void {
  const source: string = path.join(sourceRoot, '.claude', 'skills');
  fs.cpSync(source, path.join(projectRoot, '.claude', 'skills'), {
    recursive: true,
    filter: (entryPath: string): boolean => {
      const [, entry, ...rest]: string[] = path.relative(source, entryPath).split(path.sep);
      if (entry === undefined || entry === 'subroutines') return true;
      return rest.length === 0 && fs.statSync(entryPath).isFile();
    }
  });
}
