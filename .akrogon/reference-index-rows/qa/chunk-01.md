# QA report: chunk 01

revision: db7c1c596dc573ca18c321a0bc8b45032e06d260

The `## Verification` command set this report covers is the one in
`.akrogon/reference-index-rows/chunk-01.md` at the revision pinned above. The original QA run
(`10f06402`) covered the superseded set that `077180ff` replaced; every check below was re-run at the
pinned revision by the round-2 repair seat.

## Result

PASS

## Checks

| Check | Status | Evidence |
|---|---|---|
| Reference-index drift audit | PASS (no-regression check only, not the row proof) | `rows: []`; the audit reports `rows: []` for this branch whether or not the three rows exist |
| Satellite-token test rows | PASS | The exactly-one-row check `test "$(grep -cF "\| \`$p\` \|" .claude/docs/reference-index.md)" = 1` over the three test paths → `exit=0`; the same check against `git show 587b98de:.claude/docs/reference-index.md` → `exit=1` |
| Purpose anchors | PASS | The two row-anchored greps at `chunk-01.md:34`, each anchored on its own row key → `exit=0`; the same pair against `git show 587b98de:.claude/docs/reference-index.md` → `exit=1` |
| Implementation pathset | PASS | Excluding `.akrogon/reference-index-rows/`, the merge-base diff contains only `.claude/docs/reference-index.md` |
| Completion headings | PASS | The eight required chunk headings `## Goal`, `## Read first`, `## Symbols to change`, `## Owned paths`, `## Must not change`, `## Verification`, `## Acceptance criteria`, `## Ownership` are present in `chunk-01.md` |

## Drift audit output

```json
{
  "base_ref": "587b98de829152fa9d83c3fe458f8f9bc3c57859",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
```

## Verification commands

The four commands in `chunk-01.md` `## Verification` at `db7c1c596dc573ca18c321a0bc8b45032e06d260`
were re-run in this worktree: row proof `exit=0`, drift audit `exit=0`, anchored Purpose greps
`exit=0`, implementation pathset `exit=0`. The two discriminating commands were also run against
`git show 587b98de:.claude/docs/reference-index.md`, where both exit 1. `git --no-pager diff --check`
exited successfully.
