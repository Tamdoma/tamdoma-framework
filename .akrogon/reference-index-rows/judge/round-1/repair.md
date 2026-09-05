# Judge repair — reference-index-rows — round 1

round: 1
verdict: `.akrogon/reference-index-rows/judge/round-1/verdict.md`
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge_base: 05de8ad095080108599b60980ac63814dea1e9e2
pre_repair_head: afd9dbe9 (`repair(reference-index-rows): verdict finding ids to parser-legal F- form`)
repair_commit: e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb
re_verified_at: 611c43cd6ef55a4649a142a12edef1ea6c2dc795
seat: framework-verifier-0, role=repair-round-1, attempt 2

spend: total=3427320 tokens (input=88, cache-write=179037, cache-read=3197837, output=50358), harness=Claude Code, source field `message.usage` summed over the 44 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/9e9f8963-b987-46de-a5d4-238b31dff1df.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `9e9f8963-b987-46de-a5d4-238b31dff1df`, role=repair-round-1, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.

## Why this artifact was rewritten in attempt 2

Attempt 1 landed the five repairs and recorded them against SHAs `015ef442` and `077180ff`. The item
branch was rebuilt afterwards, so those two commits are no longer reachable from
`worktree-reference-index-rows`; they survive only on `origin/worktree-reference-index-rows`, which has
diverged (`git merge-base --is-ancestor HEAD origin/worktree-reference-index-rows` → `no`, and the
reverse → `no`). Every checkbox therefore named a commit that is not on the item branch, which the
step's own rule forbids: commit each repair before naming its SHA.

The repair content itself did not move. The branch-reachable commits carry byte-identical patches:

```
$ git --no-pager diff e5401989^ e5401989 | git patch-id --stable
f52d69c69abb9988145192b5466b6ca367fade46 0000...
$ git --no-pager diff 077180ff^ 077180ff | git patch-id --stable
f52d69c69abb9988145192b5466b6ca367fade46 0000...
$ git --no-pager diff afd9dbe9^ afd9dbe9 | git patch-id --stable
a10114282492809b0d4bc227a98da92362dc9dd2 0000...
$ git --no-pager diff 015ef442^ 015ef442 | git patch-id --stable
a10114282492809b0d4bc227a98da92362dc9dd2 0000...
```

So `e5401989` ≡ `077180ff` and `afd9dbe9` ≡ `015ef442`. This attempt re-ran every acceptance check
against branch `HEAD` `611c43cd` rather than trusting the attempt-1 transcript; each result below is a
fresh run in this worktree. Attempt 2 recorded one attempt-1 evidence line as non-reproducing; round 4
measured that as wrong, and the correction is under `F-judge-0-J3`.

## Fixes

- [x] F-judge-0-J1 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb ``for p in .claude/hooks/tests/test-satellite-token-output-contract.ts .claude/hooks/tests/test-satellite-token-location-gate.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts; do test "$(grep -cF "| \`$p\` |" .claude/docs/reference-index.md)" = 1 || exit 1; done`` → `exit=0` at `611c43cd`; the same loop pointed at `git show 587b98de:.claude/docs/reference-index.md` → `exit=1`. The check discriminates the fixed state from the unfixed one, which the audit does not. `brief.md:22` done-criterion 6, `chunk-01.md:44` A6 and the `chunk-01.md:32` verification bullet all name this check; the audit bullet is kept at `chunk-01.md:33` and labelled a no-regression check with the reason it cannot prove the criterion. No-regression re-run: `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows | grep -Fq '"rows": []'` → `exit=0`.
- [x] F-judge-0-J2 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb `grep -c 'source of truth for row drift' .akrogon/reference-index-rows/chunk-01.md` → prints `0`, `exit=1` (no match), the finding's stated acceptance. The replacement premise at `chunk-01.md:58` reads "The merge-base audit does not prove row presence: measured; ... Row presence is proved by the exactly-one-row check in `## Verification`, which exits 1 against the base index and 0 against `HEAD`" — which is what the F-judge-0-J1 line above measures.
- [x] F-judge-0-J3 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb Acceptance, scoped to the three rows the chunk owns: ``for p in <the three test paths>; do grep -F "| \`$p\` |" .claude/docs/reference-index.md | grep -Fq 'not chained into `hooks:selftest`' || exit 1; done`` → `exit=0` at `611c43cd`, `exit=1` against `git show 587b98de:.claude/docs/reference-index.md`. `sed -n '654,656p' .claude/docs/reference-index.md` shows each Purpose cell ending ``Run directly with `bun <path>`; not chained into `hooks:selftest`.``, the sibling qualifier convention used at `reference-index.md:659` and `:663`. Qualifier text measured, not assumed: `bun .claude/hooks/tests/test-satellite-token-output-contract.ts` → `Results: 6 passed, 0 failed` and `bun .claude/hooks/tests/test-satellite-token-edge-registration.ts` → `Results: 3 passed, 0 failed`, both with no preload; `bun .claude/hooks/tests/test-satellite-token-location-gate.ts` → `Results: 2 passed, 3 failed` on the inherited `js-yaml@5.4.1` environment defect recorded as verdict open gap 1, unchanged by this repair. **Attempt-2 correction, revised in round 4 under `F-framework-judge-0-19`:** attempt 1 recorded this as green under the script `F-J3` filed as its `Fix and acceptance`, reporting `ok: every unregistered indexed test row carries the qualifier`, and that line reproduces. The filed script exempts a row matching `/not chained\|documented preload\|not package-script chained/`, and re-run it returns `bad=0`, `ok: every unregistered indexed test row carries the qualifier`, `exit=0` against `HEAD`, and `bad=3` naming exactly the three chunk rows against `git show afd9dbe9:.claude/docs/reference-index.md`, `exit=1`. Attempt 2 re-ran a different check — the unscoped sweep from the `F-J3` `Evidence` block, which drops that exemption and which the finding did not file as its acceptance — and on that basis wrongly recorded attempt 1's line as non-reproducing. The unscoped sweep at `611c43cd` gives `total_indexed_test_rows=50 unregistered=4`, then `1 unregistered indexed test rows lack the qualifier` / `.claude/hooks/tests/test-lock-ownership.ts`, `exit=1`, because `:659` carries the qualifier convention in its sibling "documented preload" form. That row is inherited, not chunk-introduced: `git --no-pager log --oneline -S 'test-lock-ownership.ts' -- .claude/docs/reference-index.md` → `02fc5568 fix(fixture-live-coupling): resolve review findings`, it is present in the base index (`grep -cF` → `1`), and this branch does not touch it (`git --no-pager diff -U0 587b98de HEAD -- .claude/docs/reference-index.md | grep -E '^[+-]' | grep -c 'test-lock-ownership'` → `0`). It sits outside the chunk's owned write path of five row edits, so it is correctly left alone. The verdict's remedy for this finding was "add the sibling qualifier convention to the three new Purpose cells inside the chunk's owned write path", and the scoped check above is that remedy's acceptance.
- [x] F-judge-0-J4 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb The `chunk-01.md:34` verification bullet is two greps, each anchored on its own row key plus the full Purpose prefix. Against `611c43cd`: `exit=0`. Against `git show 587b98de:.claude/docs/reference-index.md`: `exit=1`. The replaced form, `grep -Fq 'canonical-path' .claude/docs/reference-index.md`, was satisfied by the added `:655` row alone, per the verdict's evidence for this finding; the anchored form cannot be, because it matches the verifier row's key and prefix together.
- [x] F-judge-1-J1 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb `grep -c 'four-column' .akrogon/reference-index-rows/chunk-01.md` → prints `0`, `exit=1` (no match); at `afd9dbe9` the same command returned `3`, at lines 5, 18 and 60. Column count re-measured against the file rather than carried: `sed -n '23,24p' .claude/docs/reference-index.md` → `| Path | Purpose | Related Docs |` and `|---|---|---|`, and a cell count over all five touched rows returns `cells=3` for each. `design.md:46` carries the same wrong count and is creation-locked; see `## Creation-locked text` below.
- [x] F-judge-0-J5 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb No repair action; the verdict accepts this CHECKED block as upheld. Confirmed the repair leaves the `:91` and `:92` Purpose cells alone: `git --no-pager diff -U0 e5401989^ e5401989 -- .claude/docs/reference-index.md` produces the single hunk header `@@ -654,3 +654,3 @@`, so lines 654-656 are the only ones the repair touched in that file.
- [x] F-judge-0-J6 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb No repair action beyond the F-judge-0-J3 qualifier, which lands inside the same three Purpose cells. A1-A3 re-measured at `611c43cd`: `rows=1 cells=3` for each of the three test-path keys and for both Purpose-cell keys, and `sed -n '653p'` is `.claude/hooks/tests/test-satellite-network-paths.ts`, so the three rows still sit at `:654-656` immediately after their topical sibling.
- [x] F-judge-0-J7 e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb No repair action. A7 re-run at `611c43cd`: `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'` → `exit=0`.

`F-judge-1-J2` is the verdict's one rejected finding. It is left as filed in `.akrogon/reference-index-rows/judge/reports/judge-1.md`; nothing was erased and no hunter report was edited by this seat.

## Creation-locked text

Two accepted findings name lines in `design.md`, which is creation-locked. The verdict routed the
choice to the repair seat: obtain a ruling to amend the design, or record the correction in the item's
own verification record. Attempt 1 took neither, recording both corrections only here. Round 2 filed
that as `F-framework-judge-0-9` and repaired it by appending
`## Corrections to creation-locked design lines` to `.akrogon/reference-index-rows/verification.md`,
where both corrections now live with their measuring commands. `design.md` remains byte-unchanged by
this round: `git --no-pager diff afd9dbe9..e5401989 -- .akrogon/reference-index-rows/design.md`
produces no output.

The two corrections, as derived in this round:

1. `design.md:56`, from F-judge-0-J1. The sentence "The negative and edge-case testing line is satisfied by the drift audit itself, which fails on both a missing row and a spurious one" is false in both halves. `audit-reference-index-drift.ts` diffs `merge-base(main, HEAD)..HEAD` restricted to the indexed scopes, and `rowForChange` (`issues/.scripts/reference-index-change-classifier.ts:129-152`) returns `null` for every `modified` entry; the three test files entered the tree in `55deabad`, an ancestor of the merge base, so they never appear in the branch diff. The audit therefore returns `rows: []` for a missing row, and no classifier path emits a row for a spurious index entry unless the file was deleted in the same range. Corrected text: "The negative and edge-case testing line is satisfied by the exactly-one-row check in `chunk-01.md` `## Verification`, which exits 1 against `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`. The drift audit is a no-regression check only; it returns `rows: []` for this branch in both states."
2. `design.md:46`, from F-judge-1-J1. "New rows follow the four-column shape" should read "three-column shape". The table header at `.claude/docs/reference-index.md:23` is `| Path | Purpose | Related Docs |`.

## Regressions checked in the repair delta

The delta is `git --no-pager diff afd9dbe9..e5401989`: three Purpose cells in
`.claude/docs/reference-index.md` and text in `brief.md` and `chunk-01.md`. No runtime path, no
`issues/.scripts/` path and no test file changed.

- All four `chunk-01.md` `## Verification` commands re-run at `611c43cd` in this worktree: row proof `exit=0`, audit no-regression `exit=0`, both anchored Purpose greps `exit=0`, pathset `exit=0`.
- Row shape unchanged: a cell count over the five touched rows returns `rows=1 cells=3` for each key, so the appended qualifier did not split a cell.
- The branch's whole change to the index is still the five row edits: `git --no-pager diff -U0 587b98de HEAD -- .claude/docs/reference-index.md` shows two removed and five added lines, all of them the verifier row, the gate row and the three test rows.
- Index consumers reachable from the changed file: `grep -rln 'reference-index' .claude/hooks issues/.scripts package.json` lists 20 paths. Attempt 1 described this as "two hook tests", which is wrong and is corrected here. The two under `.claude/hooks` are tests and both are green at `611c43cd` — `bun .claude/hooks/tests/test-extension-selection-flow.ts` → `Results: 6 passed, 0 failed`, `bun .claude/hooks/tests/test-merge-docs-scripts.ts` → `Results: 30 passed, 0 failed`. The rest are `issues/.scripts` consumers, and none of them reads the column this repair changed: row parsing keys on the first cell only, `issues/.scripts/lifecycle/grounding-scan.ts:61-64` `indexRowPath` matching ``/^\|\s*`([^`]+)`\s*\|/``, with the comment at `:58-60` recording that `audit-reference-index-drift.ts` parses the same shape. The repair appends text inside the Purpose cell, the second column, and adds no row and no path key.
- The `quality.ts gate` `architecture` step stays red for the inherited missing `.dependency-cruiser-known-violations.json` baseline recorded at `.akrogon/reference-index-rows/verification.md:9-28`. That is unchanged by this repair, which adds no source file and no gate configuration.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
changes no persistent lifecycle state.
