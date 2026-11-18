/**
 * accepted-residue-close doc agreement (criterion 4).
 *
 * The advance-phase header, residue-triage.md and invoke-contract.md all name
 * the recheck command as the close after an accepted residue, and all state
 * that a bare `advance-phase.ts --from` runs no route-bound verification
 * gates and no shared promotion.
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

  test(`${surface.name} states a bare advance-phase --from runs no route-bound gates and no promotion`, () => {
    const text = read(surface.name, surface.path, surface.section);
    expect(text, `${surface.name} names the bare --from close`).toContain('advance-phase.ts --from');
    expect(text, `${surface.name} states route-bound gates never run`).toContain('route-bound verification gates');
    expect(text, `${surface.name} states promotion never runs`).toContain('shared promotion');
  });
}
