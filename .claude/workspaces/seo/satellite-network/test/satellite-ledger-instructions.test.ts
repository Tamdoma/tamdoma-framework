import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from 'bun:test';

// D10 invariant: instruction files must route ledger mutations through satellite-ledger-cli.ts,
// never through Write or Edit against a ledger path.
const repoRoot = join(import.meta.dir, '..', '..', '..', '..', '..');
// Imperative "Write"/"Edit" plus a ledger path token. Lowercase "writes"/"updates" in prose
// descriptions are not tool instructions; "update"/"patch" alone do not name the Write tool.
const writeVerb = /\b(Write|Edit)\b/;
const ledgerTerm = /ledger\.json|ledger_path|ledger-path|ledger file|the ledger|ledger domain record|tear_down_state|stage_2_ready_at|link_removed_at_by_site|stage_2_progress/i;
const exempt = /satellite-ledger-cli|ledger updates are proposed|budget ledger|by hand/i;

function* instructionFiles(dir: string): Generator<string> {
  for (const entry of readdirSync(join(repoRoot, dir), { withFileTypes: true })) {
    const rel = dir + '/' + entry.name;
    if (entry.isDirectory()) yield* instructionFiles(rel);
    else if (entry.name.endsWith('.md') && (entry.name === 'SKILL.md' || dir.split('/').includes('subroutines'))) yield rel;
  }
}

test('no SKILL.md or subroutine instructs a Write or Edit to a ledger path outside satellite-ledger-cli.ts', () => {
  const violations: string[] = [];
  for (const file of instructionFiles('.claude/skills')) {
    const lines = readFileSync(join(repoRoot, file), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (ledgerTerm.test(line) && writeVerb.test(line) && !exempt.test(line)) {
        violations.push(file + ':' + (index + 1) + ': ' + line.trim());
      }
    });
    // A subroutine whose own purpose is updating the ledger is a violation regardless of line phrasing.
    if (file.endsWith('/update-ledger.md') && !readFileSync(join(repoRoot, file), 'utf8').includes('satellite-ledger-cli')) {
      violations.push(file + ': file scope');
    }
  }
  expect(violations).toEqual([]);
});
