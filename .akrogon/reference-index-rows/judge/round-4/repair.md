# Judge repair — reference-index-rows — round 4

round: 4
verdict: `.akrogon/reference-index-rows/judge/round-4/verdict.md`
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge_base: 05de8ad095080108599b60980ac63814dea1e9e2
pre_repair_head: 6b21697a5e35c32ddc7840e4c2b505e82d5c1d9f
repair_commit: f596387babd9eedfafd84afa15d1f1586de1f9af
re_verified_at: 7e3d0211330520a27427e79746a74d813e005a1c
seat: framework-verifier-0, role=repair-round-4, attempt 2

spend: total=2957127 tokens (input=66, cache-write=211552, cache-read=2720841, output=24668), harness=Claude Code, source field `message.usage` summed over the 33 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/6918aed0-bf97-4a5a-b49d-e3700a1d2a5d.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `6918aed0-bf97-4a5a-b49d-e3700a1d2a5d`, role=repair-round-4, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.

## Why this artifact is written in attempt 2

Attempt 1 landed the four accepted repairs in `f596387b` and re-verified the round-1 repair proof in
`7e3d0211`, then was retired mid-flight before committing this proof artifact. No repair code changed
in attempt 2. Every acceptance check below was re-run from scratch in this worktree at branch `HEAD`
`7e3d0211` rather than carried from the attempt-1 transcript, and every one reproduces, so each
checkbox names the attempt-1 commit that made the change.

Nothing outside this item's judge artifacts was written by either attempt:

```
$ git --no-pager diff --name-only 6b21697a HEAD
.akrogon/reference-index-rows/judge/round-1/repair.md
.akrogon/reference-index-rows/judge/round-1/verdict.md
.akrogon/reference-index-rows/judge/round-2/verdict.md
.akrogon/reference-index-rows/judge/round-3/verdict.md
$ git --no-pager diff --name-only 6b21697a HEAD -- .akrogon/reference-index-rows/judge/reports/ | wc -l
0
$ git status --porcelain
(empty)
```

No hunter report was edited and no rejected finding was erased. `F-framework-judge-0-22`,
`-23`, `-24`, `F-framework-judge-1-10` and `-11` are the verdict's five `reject` rows; all five are
upheld `CHECKED` blocks that route no repair action, and none of them is touched here.

## Fixes

- [x] F-framework-judge-0-19 f596387babd9eedfafd84afa15d1f1586de1f9af Filed acceptance, both halves re-run at `7e3d0211`. Retraction gone: `grep -Fq 'That claim does not reproduce' .akrogon/reference-index-rows/judge/round-1/repair.md` → no match, so the finding's `&& exit 1 || exit 0` form gives `exit=0` (it gave `exit=1` at `dad00299`). Paired state check, the acceptance script `F-J3` filed as its `Fix and acceptance` with its `/not chained|documented preload|not package-script chained/` exemption intact: at `HEAD` → `bad=0`, `ok: every unregistered indexed test row carries the qualifier`, `exit=0`; against `git show afd9dbe9:.claude/docs/reference-index.md` → `bad=3` naming exactly `.claude/hooks/tests/test-satellite-token-output-contract.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-edge-registration.ts`, `3 unregistered indexed test rows lack the qualifier`, `exit=1`. The `F-judge-0-J3` bullet at `round-1/repair.md:81` now reads "**Attempt-2 correction, revised in round 4 under `F-framework-judge-0-19`:** attempt 1 recorded this as green under the script `F-J3` filed as its `Fix and acceptance` … and that line reproduces", records that attempt 2 re-ran the unscoped `Evidence` sweep instead, and keeps the scoped acceptance the round-1 repair added. The `:659` `test-lock-ownership.ts` row is left untouched, and the bullet states its inherited attribution.
- [x] F-framework-judge-0-20 f596387babd9eedfafd84afa15d1f1586de1f9af Filed acceptance re-run at `7e3d0211`: ``test "$(grep -oE 'lists [0-9]+ paths' .akrogon/reference-index-rows/judge/round-1/repair.md)" = "lists $(grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l) paths"`` → `exit=0`. The two sides print `lists 20 paths` and `20`. Nothing else in the bullet moved: its conclusion that no index consumer reads the Purpose column is unchanged.
- [x] F-framework-judge-0-21 f596387babd9eedfafd84afa15d1f1586de1f9af Filed acceptance re-run at `7e3d0211`: ``test "$(sed -n 's/^merge_base: //p' .akrogon/reference-index-rows/judge/round-1/repair.md)" = "$(git merge-base main HEAD)"`` → `exit=0`, both sides `05de8ad095080108599b60980ac63814dea1e9e2`. Verdict-widened scope — every stale post-rebase identity field in this item's committed judge artifacts — measured across all five: `git merge-base --is-ancestor <value> HEAD` → `exit=0` for every `code_sha`, `merge_base`, `last_code_commit`, `pre_repair_head`, `repair_commit` and `re_verified_at` in `round-1/verdict.md` (`8ed48fcc`, `05de8ad0`), `round-2/verdict.md` (`1a8ea1ea`, `05de8ad0`, `e5401989`), `round-3/verdict.md` (`910fc079`, `05de8ad0`, `e5401989`), `round-1/repair.md` (`05de8ad0`, `afd9dbe9`, `e5401989`, `f596387b`) and `round-2/repair.md` (`05de8ad0`, `e7ebe157`). The `587b98de` base-index comparisons in the bodies are left as run, per the verdict's bound: `git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:.claude/docs/reference-index.md main:.claude/docs/reference-index.md` → `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` three times, and `git merge-base --is-ancestor 587b98de HEAD` → `exit=0`.
- [x] F-framework-judge-1-9 f596387babd9eedfafd84afa15d1f1586de1f9af Filed acceptance, all three clauses re-run at `7e3d0211`. Header `code_sha` equals `git rev-parse 611c43cd^`: both `910fc0793651487ea58941e31fe4a201fef53764`, `exit=0`; `merge_base` `05de8ad0`, `last_code_commit` `e5401989`. Every current-provenance SHA is an ancestor of `611c43cd`: `git merge-base --is-ancestor <c> 611c43cd` → `exit=0` for `910fc079`, `05de8ad0` and `e5401989`. The three patch-ID pairs still match: `c934a85e`≡`910fc079` → `b01183f7005d0726e3cc90a739d2fa4738c64419`, `077180ff`≡`e5401989` → `f52d69c69abb9988145192b5466b6ca367fade46`, `29693ce8`≡`a6aed9a0` → `7e9a807029760fb80233f8e85ad942e601f5d057`. The required on-branch mapping is `round-3/verdict.md` `## Post-rebase revision mapping`, twelve rows including checkpoint terminal `29693ce8` → `a6aed9a0`; the same section was added to `round-1/verdict.md` (six rows) and `round-2/verdict.md` (seven rows) under `F-framework-judge-0-21`. All 25 mapping rows verified mechanically by me: for each row, `git --no-pager show <recorded>` and `git --no-pager show <on-branch>` piped to `git patch-id --stable` produce the same id, that id equals the third cell, and the on-branch side is an ancestor of `HEAD` — 25 `OK`, 0 `BAD`. No round-3 disposition, reason or evidence text moved.

## Regressions checked in the repair delta

The delta `6b21697a..7e3d0211` is four markdown files, all under
`.akrogon/reference-index-rows/judge/`. No implementation path, no runtime path and no test file
changed, so the reachable regression surface is the chunk's own contract set plus the two executing
index consumers.

All four `chunk-01.md` `## Verification` commands re-run in this worktree at `7e3d0211`, the two
discriminating ones also against the base index:

```
V1 row proof              @HEAD exit=0 (counts 1,1,1)   @git show 587b98de:… exit=1
V2 drift audit            exit=0
   {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2","head_ref":"worktree-reference-index-rows",
    "rows":[],"unscriptable_reasons":[]}
V3 anchored Purpose greps @HEAD exit=0                  @git show 587b98de:… exit=1
V4 pathset                .claude/docs/reference-index.md alone, exit=0
```

Index consumers, both green at `7e3d0211`:

```
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   → Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         → Results: 30 passed, 0 failed
```

Two inherited gaps stay open, unchanged by a delta that touched no code. They are the verdict's open
gaps 1 and 2: `bun .claude/hooks/tests/test-satellite-token-location-gate.ts` → `2 passed, 3 failed`
on the `js-yaml@5.4.1` Bun auto-install `SyntaxError`, and the `quality.ts gate` `architecture` step
red for the missing `.dependency-cruiser-known-violations.json` baseline recorded at
`.akrogon/reference-index-rows/verification.md:16-28`.

Verdict open gaps 3 and 4 are not repair items and are left for the next hunt round as the verdict
routes them: `verification.md:3` `revision: 2da00b85…` is an unmeasured premise, and the round-1 and
round-2 verdict bodies have not been hunted since the
rebase. This repair rewrote only those two files' identity fields and appended their mapping sections;
it made no claim about their body text.

Correction, round 5 (`F-framework-judge-1-12`, `F-framework-judge-0-25`): the sentence above
originally read that no seat had established a consumer for `verification.md`'s `revision:` field.
That was false when written. The consumer is the reconciler's `verification` step, whose
`revision-fingerprint` proof rule is declared at
`issues/.scripts/reconciler/step-table.ts:149-154 at akrogon e7ce93cd13ea72cc31aa530074fa23a1184b333d`
and evaluated by `checkFingerprint` at
`issues/.scripts/reconciler/proof-rules.ts:209-228 at akrogon e7ce93cd13ea72cc31aa530074fa23a1184b333d`;
it compares the named revision's non-`.akrogon` tree against the branch head's, the exclusion being
`codeTreeListing`'s `!/\t\.akrogon$/` filter at
`issues/.scripts/reconciler/proof-reader.ts:126-138 at akrogon e7ce93cd13ea72cc31aa530074fa23a1184b333d`.
Each range is exact at the revision named beside it, in the repository
`/home/ivan/Work/infra/akrogon`; that repository is tracked and its line numbers shift at later
revisions, so each range is read with
`git -C /home/ivan/Work/infra/akrogon show <rev>:<path>` and not against its working tree. The stale
pin the sentence deferred was measured and repaired in round 5.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
does not change persistent lifecycle state.
