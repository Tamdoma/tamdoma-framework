# QA report: chunk 01

revision: 9383ab06a155651a775543c07e3d9c0b7f9ff214
chunk_blob: e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c

The `## Verification` command set this report covers is the one in
`.akrogon/reference-index-rows/chunk-01.md` at the revision pinned above. The original QA run
(`10f06402`) covered the superseded set that `077180ff` replaced; every check below was re-run at the
pinned revision by the round-2 repair seat. The branch has been rebased twice since those attempts, so
the two earlier pins `db7c1c59` and `33fbf061` are no longer reachable from it. The pin above is the
branch-reachable revision whose `.akrogon/reference-index-rows/chunk-01.md` is the blob at `HEAD`:
`git rev-parse 9383ab06:.akrogon/reference-index-rows/chunk-01.md` and
`git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` both return `chunk_blob` above. That
blob differs from the one at `33fbf061` only in one added `## Read first` bullet; the `## Verification`
section is byte-identical across the two (`sha256` of the section in both blobs →
`ebe01b7352991d835ce86a31aa646e5098a8a47a3f1a284d1acedd9c75541646`), so the four commands this report
covers are unchanged. `chunk_blob` is the rebase-stable form of the same pin: a rebase rewrites
`revision:` but not the blob id.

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
  "base_ref": "97f9481eb31834b637a1dcd6d323b5b5d20361ef",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
```

`base_ref` is `git merge-base main HEAD`, which the branch resolves to `97f9481e` after the second
rebase. Earlier runs of the same command recorded `587b98de` and then `05de8ad0` as main advanced. The
`rows: []` result is unchanged in all three and remains a no-regression check only.

## Verification commands

The four commands in `chunk-01.md` `## Verification` at `9383ab06a155651a775543c07e3d9c0b7f9ff214`
were re-run in this worktree: row proof `exit=0`, drift audit `exit=0`, anchored Purpose greps
`exit=0`, implementation pathset `exit=0`. The two discriminating commands were also run against
`git show 587b98de:.claude/docs/reference-index.md`, where both exit 1. `git --no-pager diff --check`
exited successfully.
