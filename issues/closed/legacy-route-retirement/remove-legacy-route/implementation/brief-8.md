# Brief 8: scanners and small workspace tests

## 1. Goal

Drop the deleted v1 manifest from scanners and smoke lists and clear
the remaining small search-term hits. Checklist C3.3, C3.5, C3.15, C3.16.

## 2. Numbered acceptance criteria

1. `hooks/scripts/scan-section-shape-alignment.ts:90-96`: the v1
   manifest entry removed from `BLUEPRINTS` (the scanner reads each
   file; v2 has no section-shape row).
2. `hooks/tests/scan-section-shape-alignment.test.ts`: `blueprintRows()`
   drops the v1 entry; any blueprint-count assertion updated exactly.
3. `test-audit-design-impeccable/test/run-fixtures.ts:275`: the seo
   blueprint smoke entry dropped (v2 uses no impeccable-audit
   phases); any smoke-count assertion updated exactly.
4. `satellite-network/test/satellite-ledger-write-paths.test.ts:12`:
   the `atomic-ledger.ts` allowlist line dropped.
5. `satellite-network/test/update-cycle.test.ts:254-257`: the `legacy`
   variable renamed (suggested `frozen030`); the 0.3.0 no-cycle
   assertion unchanged.
6. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` (~85-100,
  `validateBlueprintRows`)
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts`
  (`blueprintRows`)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`
  (~270-280, `runBlueprintSmoke`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the remaining `BLUEPRINTS` entries and smoke
  entries; delete lines, change nothing else.

## 4. Change list and needed interfaces

- Edit the six files in criteria 1-5 (five files; criterion counts
  the scanner plus its test).
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not change scanner, smoke, or test logic beyond list
  membership, the allowlist line, and the variable rename.
- Do not touch other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: logic changes risk unrelated suites; scope
  changes need B. Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 6 setup).
2. Scanner + test edits (criteria 1-2).
3. Smoke-list edit (criterion 3).
4. Write-paths + update-cycle edits (criteria 4-5).
5. Section 7 command (criterion 6).

Advisory: about 6 files, under 28 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
