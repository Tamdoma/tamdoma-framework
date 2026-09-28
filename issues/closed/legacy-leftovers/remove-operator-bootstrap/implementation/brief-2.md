# Brief U2: remove the blueprint pins and fixture row 8

## 1. Goal

Remove the two `test-satellite-network-blueprint.ts` pins and coordination fixture row 8 as one atomic edit. Plan D2, D3.

## 2. Numbered acceptance criteria

- C1: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` no longer contains `admin-bootstrap-operator-ds`, the row-8 probe branch is gone, and the count reads `rows.length >= 8`. Verify: `grep -n` for the name returns nothing in that file; read the probe block.
- C2: `coordination-ask-registry.md` has no row 8 and keeps rows 1-7 plus 9. Verify: read the table.
- C3: The changed-test command in section 7 passes in this worktree.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/legacy-leftovers/remove-operator-bootstrap/plan.md` (D2, D3)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines 100-115 (absent-tokens list), 448-476 (probe block)
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md` (full file, 13 lines)
- Pattern to copy: the neighboring probe branches (`row.row === 7`, `row.row === 9`) show the shape; delete only the row-8 branch.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`:
  1. Delete line 110 `  'admin-bootstrap-operator-ds',` from `V2_ABSENT_TOKENS`.
  2. Delete line 469 `    if (row.row === 8) return !includesAll(runbook, ['admin-bootstrap-operator-ds', 'idempotent no-op']);`.
  3. Line 474: `rows.length >= 9` becomes `rows.length >= 8`. Keep the row-9 branch (`:470`) unchanged; row numbers are stable ids, no renumber.
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md`: delete the `| 8 | operator-design-system | ... |` row line. Keep the header, separator, and rows 1-7 and 9 byte-identical.

No prerequisites landed before this unit. No interfaces needed. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch the runbook. Reason: U3 owns it; the row-8 probe deletion is what keeps the blueprint test green after U3 removes the runbook text. Exception: none.
- Do not renumber row 9 to 8. Reason: plan D3 keeps row ids stable; renumber is churn. Exception: a revised brief from B.
- Do not touch any other file. Reason: overlapping edits break the cherry-pick. Exception: none.
- Do not run the full suite or any test beyond section 7. Reason: the full suite belongs to B after all units land. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Restated: runbook and renumbering are out so the atomic D3 edit stays exact; no other files so picks stay clean; only the section 7 command runs here; scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Confirm red (C1, C2): `grep -n "admin-bootstrap-operator-ds" .claude/workflow/scripts/test-satellite-network-blueprint.ts` prints lines 110 and 469; the fixture file shows row 8.
2. Edit (C1): delete the `:110` list entry, the `:469` probe branch, and set `:474` to `>= 8`.
3. Edit (C2): delete fixture row 8.
4. Confirm green (C1, C2): the same `grep -n` returns nothing; `grep -c "^| [0-9]"` on the fixture prints 8 and `grep "^| 9 |"` still matches.
5. Run the section 7 command (C3). If it fails resolving a module, run `bun install` once, then retry.
6. Commit only owned paths: `git add <the two files> && git commit -m "remove-operator-bootstrap-u2: drop blueprint pins and fixture row 8"`. Return the commit ID.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Only this, with the exact base value:

```bash
export AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the name grep on the blueprint script is empty, the fixture holds rows 1-7 plus 9, the section 7 command passes, and the chunk is committed. Paste the before/after grep outputs and the test command output. If the section 7 command fails on files outside section 4, paste the failure and report it as a limitation instead of repairing it.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
