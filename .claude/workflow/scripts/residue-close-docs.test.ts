/**
 * accepted-residue-close doc agreement (criterion 4).
 *
 * The advance-phase header, residue-triage.md and invoke-contract.md all name
 * the recheck command as the close after an accepted residue and name the
 * bare `advance-phase.ts --from` close. Assertions cover only literal command
 * references; the meaning of each statement is reviewed against the code, not
 * by phrase matching (check-issue's prose-wording rule).
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';

const SOURCE_ROOT = process.cwd();

const SURFACES: Array<{ name: string; path: string; section?: RegExp }> = [
  { name: 'advance-phase.ts header', path: '.claude/workflow/scripts/advance-phase.ts', section: /^(#!.*\n)?\/\*\*[\s\S]*?\*\// },
  { name: 'residue-triage.md', path: '.claude/workflow/orchestrator/residue-triage.md' },
  { name: 'invoke-contract.md', path: '.claude/workflow/orchestrator/invoke-contract.md' }
];

function read(name: string, relPath: string, section?: RegExp): string {
  const content = fs.readFileSync(path.join(SOURCE_ROOT, relPath), 'utf8');
  if (section === undefined) return content;
  const match = section.exec(content);
  expect(match, `${name} carries its header comment`).not.toBeNull();
  return match![0];
}

for (const surface of SURFACES) {
  test(`${surface.name} names recheck-completion.ts as the close after residue acceptance`, () => {
    const text = read(surface.name, surface.path, surface.section);
    expect(text, `${surface.name} names the recheck command`).toContain('recheck-completion.ts');
  });

  test(`${surface.name} names the bare advance-phase --from close`, () => {
    const text = read(surface.name, surface.path, surface.section);
    expect(text, `${surface.name} names the bare --from command`).toContain('advance-phase.ts --from');
  });
}
