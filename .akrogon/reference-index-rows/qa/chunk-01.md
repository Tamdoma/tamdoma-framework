# QA report: chunk 01

revision: 33fbf061646db0daf9c58d80f196956344f419a1

The `## Verification` command set this report covers is the one in
`.akrogon/reference-index-rows/chunk-01.md` at the revision pinned above. The original QA run
(`10f06402`) covered the superseded set that `077180ff` replaced; every check below was re-run at the
pinned revision by the round-2 repair seat. The branch was rebased after the round-2 repair attempts,
so the earlier pin `db7c1c59` is no longer reachable from the branch; the pin above is the on-branch
commit carrying this report, and `git rev-parse <pin>:.akrogon/reference-index-rows/chunk-01.md`
equals the blob at `HEAD`.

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
  "base_ref": "05de8ad095080108599b60980ac63814dea1e9e2",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
```

`base_ref` is `git merge-base main HEAD`, which the post-rebase branch resolves to `05de8ad0`. The
earlier run recorded `587b98de` for the same command before main advanced. The `rows: []` result is
unchanged and remains a no-regression check only.

## Verification commands

The four commands in `chunk-01.md` `## Verification` at `33fbf061646db0daf9c58d80f196956344f419a1`
were re-run in this worktree: row proof `exit=0`, drift audit `exit=0`, anchored Purpose greps
`exit=0`, implementation pathset `exit=0`. The two discriminating commands were also run against
`git show 587b98de:.claude/docs/reference-index.md`, where both exit 1. `git --no-pager diff --check`
exited successfully.
