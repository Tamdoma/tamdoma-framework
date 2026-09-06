# Judge repair — reference-index-rows — round 4

round: 4
verdict: `.akrogon/reference-index-rows/judge/round-4/verdict.md`
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge_base: 97f9481eb31834b637a1dcd6d323b5b5d20361ef
pre_repair_head: 58554612f215ba07807ed67302c5654290feecb6
repair_commits: eaad9849aadc33b98f0ad41f590e86920c4c9527, db3372c8a1d6efc7b5288fdda374153022cb533b
re_verified_at: db3372c8a1d6efc7b5288fdda374153022cb533b
seat: framework-verifier-0, role=repair-round-4, attempt 3

spend: total=7231848 tokens (input=136, cache-write=209182, cache-read=6950500, output=72030), harness=Claude Code, source field `message.usage` summed over the 68 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/c8d02a18-550f-4f55-8ad6-02608206de04.jsonl`. `grep -c '"costUSD":'` on that transcript → `0`, so the harness records no USD figure for this session and none is reported. Model `claude-opus-5[1m]`, session `c8d02a18-550f-4f55-8ad6-02608206de04`, role=repair-round-4, seat=framework-verifier-0, attempt 3, measured immediately before this artifact's commit. Attempt 2's figure was total=2957127 tokens on session `6918aed0-bf97-4a5a-b49d-e3700a1d2a5d`.

## Why the recorded SHAs have been repinned

Attempt 1 landed the four accepted repairs and re-verified the round-1 repair proof, then was retired
before committing this artifact. Attempt 2 wrote this artifact and named those two commits. The item
branch has since been rebuilt a second time, so both are unreachable from
`worktree-reference-index-rows` and every checkbox named a commit that is not on the item branch,
which the step's own rule forbids — commit each repair before naming its SHA.

Two generations of the same three commits, one stable patch id per row:

| Recorded in attempt 2 | On-branch now | Stable patch id |
|---|---|---|
| `6b21697a` (pre-repair head) | `58554612f215ba07807ed67302c5654290feecb6` | `77f4c3de16cec861cd622af80f61e2506bb3b5c2` |
| `f596387b` (round-4 repair) | `eaad9849aadc33b98f0ad41f590e86920c4c9527` | `2a3a90f7905f904e4b8a9b3e188bda8a9aa1f6c5` |
| `7e3d0211` (round-1 re-verification) | `6a76733e42cc73e85d7c7c91806b7994eb45621d` | `fa947a2dcb02e0bbd30f3e57939d929d26c47144` |

```
$ for c in 6b21697a 58554612 f596387b eaad9849 7e3d0211 6a76733e; do \
    git --no-pager diff "$c^" "$c" | git patch-id --stable; done
77f4c3de16cec861cd622af80f61e2506bb3b5c2 0000000000000000000000000000000000000000
77f4c3de16cec861cd622af80f61e2506bb3b5c2 0000000000000000000000000000000000000000
2a3a90f7905f904e4b8a9b3e188bda8a9aa1f6c5 0000000000000000000000000000000000000000
2a3a90f7905f904e4b8a9b3e188bda8a9aa1f6c5 0000000000000000000000000000000000000000
fa947a2dcb02e0bbd30f3e57939d929d26c47144 0000000000000000000000000000000000000000
fa947a2dcb02e0bbd30f3e57939d929d26c47144 0000000000000000000000000000000000000000
```

The three superseded revisions are named only in that table; `git cat-file -t` → `commit` for all
three, so the table still resolves, and `git merge-base --is-ancestor <c> HEAD` → exit 1 for all
three, which is why none of them appears in a `## Fixes` row.

## Attempt 3 re-verification and repair

Every acceptance check below was re-run from scratch in this worktree rather than carried from an
earlier transcript. Two of the four reproduced green and needed no new change:
`F-framework-judge-0-19` and `F-framework-judge-0-20`, whose repairs live in `eaad9849` and were not
disturbed by the rebase or by rounds 5-7.

The other two were **red** at branch `HEAD` `1e3e8516` when this attempt started, because the second
rebase invalidated exactly the identity fields they exist to correct:

```
$ sed -n 's/^code_sha: //p' .akrogon/reference-index-rows/judge/round-3/verdict.md
910fc0793651487ea58941e31fe4a201fef53764
$ git rev-parse 30ec6f95^
c2ebc468e897c6d910d1de61e21f95dbda722035
$ for c in 8ed48fcc 1a8ea1ea 910fc079 e5401989 05de8ad0; do \
    git merge-base --is-ancestor $c HEAD && echo "$c ancestor" || echo "$c NOT-ancestor"; done
8ed48fcc NOT-ancestor
1a8ea1ea NOT-ancestor
910fc079 NOT-ancestor
e5401989 NOT-ancestor
05de8ad0 ancestor
```

`db3372c8a1d6efc7b5288fdda374153022cb533b` repairs that. It repins `code_sha`, `merge_base` and
`last_code_commit` in `round-1/verdict.md`, `round-2/verdict.md` and `round-3/verdict.md` to the
current generation, and extends each `## Post-rebase revision mapping` table from two columns to
three so every row now carries the original revision, the superseded rebase-1 revision, and the
on-branch revision against one stable patch id. `round-1/repair.md` and `round-2/repair.md` — the
other two files in this finding's accepted scope — were already repinned by their own rounds at
`1c872c81` and `1e3e8516`, so this attempt verified them and changed nothing in them.

The repair is bounded to the five artifacts the verdict's accepted scope names. The round-4 through
round-7 verdict headers also carry pre-rebase revisions; they are outside this finding's scope, each
belongs to its own round, and none is repaired here.

## Fixes

- [x] F-framework-judge-0-19 eaad9849aadc33b98f0ad41f590e86920c4c9527 Filed acceptance, both halves re-run at `db3372c8`. Retraction gone: `grep -Fq 'That claim does not reproduce' .akrogon/reference-index-rows/judge/round-1/repair.md` → no match, so the finding's `&& exit 1 || exit 0` form gives `exit=0`. Paired state check, the acceptance script `F-J3` filed as its `Fix and acceptance` with its `/not chained|documented preload|not package-script chained/` exemption intact: at `HEAD` → `bad=0`, `ok: every unregistered indexed test row carries the qualifier`, `exit=0`; against `git show 45c517af:.claude/docs/reference-index.md` (the on-branch equivalent of the pre-fix `afd9dbe9`, same index blob `6d9a4ce162437975a1b9c2d771a904b7e5ad6694`) → `bad=3` naming exactly `.claude/hooks/tests/test-satellite-token-output-contract.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-edge-registration.ts`, `3 unregistered indexed test rows lack the qualifier`, `exit=1`. The corrected `F-judge-0-J3` bullet is at `.akrogon/reference-index-rows/judge/round-1/repair.md`, introduced by `git --no-pager show eaad9849 -- .akrogon/reference-index-rows/judge/round-1/repair.md`. The `:659` `test-lock-ownership.ts` row is untouched: `grep -nF '| \`.claude/hooks/tests/test-lock-ownership.ts\` |' .claude/docs/reference-index.md` → `659:… when run with its documented preload command. …`.
- [x] F-framework-judge-0-20 eaad9849aadc33b98f0ad41f590e86920c4c9527 Filed acceptance re-run at `db3372c8`: ``test "$(grep -oE 'lists [0-9]+ paths' .akrogon/reference-index-rows/judge/round-1/repair.md)" = "lists $(grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l) paths"`` → `exit=0`. The two sides print `lists 20 paths` and `20`. The `21`→`20` edit is in `eaad9849`: `git --no-pager show eaad9849 -- .akrogon/reference-index-rows/judge/round-1/repair.md` shows the single-line change. Nothing else in the bullet moved; its conclusion that no index consumer reads the Purpose column is unchanged.
- [x] F-framework-judge-0-21 db3372c8a1d6efc7b5288fdda374153022cb533b Filed acceptance re-run at `db3372c8`: ``test "$(sed -n 's/^merge_base: //p' .akrogon/reference-index-rows/judge/round-1/repair.md)" = "$(git merge-base main HEAD)"`` → `exit=0`, both sides `97f9481eb31834b637a1dcd6d323b5b5d20361ef`. Verdict-widened scope — every stale post-rebase identity field in this item's committed judge artifacts — measured across all five files by extracting every 40-hex value from the `code_sha`, `merge_base`, `last_code_commit`, `pre_repair_head`, `repair_commit(s)` and `re_verified_at` lines of `round-{1,2,3}/verdict.md` and `round-{1,2}/repair.md` and running `git merge-base --is-ancestor <value> HEAD`: 13 distinct values, `exit=0` for every one — `00f5fedc`, `1d48bea8`, `363b4aad`, `45c517af`, `4b3fd875`, `59e163f1`, `760dd95a`, `97f9481e`, `9d5f188b`, `c2ebc468`, `cad332c2`, `cc7360b2`, `e52ba818`. The same sweep before `db3372c8` returned `NOT-ancestor` for `8ed48fcc`, `1a8ea1ea`, `910fc079` and `e5401989`. The `587b98de` base-index comparisons in the bodies are left as run, per the verdict's bound: `git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` → `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times, and `git merge-base --is-ancestor` → `exit=0` for `587b98de`, `05de8ad0`, `97f9481e` and `55deabad`.
- [x] F-framework-judge-1-9 db3372c8a1d6efc7b5288fdda374153022cb533b Filed acceptance, all three clauses re-run at `db3372c8`. Header `code_sha` equals `git rev-parse 30ec6f95^` (`30ec6f95` being the on-branch round-3 verdict commit): both `c2ebc468e897c6d910d1de61e21f95dbda722035`, `exit=0`; `merge_base` `97f9481e`, `last_code_commit` `760dd95a`, which is `git --no-pager log -1 --format=%H -- . ':!.akrogon'`. Every current-provenance SHA is an ancestor of `30ec6f95`: `git merge-base --is-ancestor <c> 30ec6f95` → `exit=0` for `c2ebc468`, `97f9481e` and `760dd95a`. The required on-branch mapping is `round-3/verdict.md` `## Post-rebase revision mapping`, twelve rows now carrying three generations each; the same section in `round-1/verdict.md` (six rows) and `round-2/verdict.md` (seven rows) was extended the same way under `F-framework-judge-0-21`. All 25 mapping rows verified mechanically by me at `db3372c8`: for each row, `git --no-pager show <original>`, `git --no-pager show <superseded>` and `git --no-pager show <on-branch>` piped to `git patch-id --stable` produce the same id, that id equals the fourth cell, and the on-branch side is an ancestor of `HEAD` — 25 `OK`, 0 `BAD`. All 38 superseded revisions still resolve: `git cat-file -t` → `commit` for every one. No round-1, round-2 or round-3 disposition, reason or evidence text moved: `git --no-pager diff -U0 1e3e8516 db3372c8 | grep -cE '^[-+]\| F-'` → `0`, and the diff hunks are confined to the header lines and the mapping sections.

## Regressions checked in the repair delta

The delta `1e3e8516..db3372c8` is three markdown files, all under
`.akrogon/reference-index-rows/judge/`. No implementation path, no runtime path and no test file
changed, so the reachable regression surface is the chunk's own contract set plus the two executing
index consumers.

```
$ git --no-pager diff --name-only 1e3e8516 HEAD
.akrogon/reference-index-rows/judge/round-1/verdict.md
.akrogon/reference-index-rows/judge/round-2/verdict.md
.akrogon/reference-index-rows/judge/round-3/verdict.md
$ git --no-pager diff --name-only 1e3e8516 HEAD -- .akrogon/reference-index-rows/judge/reports/ | wc -l
0
$ git status --porcelain
(empty)
```

No hunter report was edited and no rejected finding was erased. `F-framework-judge-0-22`, `-23`,
`-24`, `F-framework-judge-1-10` and `-11` are the verdict's five `reject` rows; all five are upheld
`CHECKED` blocks that route no repair action, and none of them is touched here.

All four `chunk-01.md` `## Verification` commands re-run in this worktree at `db3372c8`, the two
discriminating ones also against the base index:

```
V1 row proof              @HEAD exit=0 (counts 1,1,1)   @git show 587b98de:… exit=1 (counts 0,0,0)
V2 drift audit            exit=0
   {"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef","head_ref":"worktree-reference-index-rows",
    "rows":[],"unscriptable_reasons":[]}
V3 anchored Purpose greps @HEAD exit=0                  @git show 587b98de:… exit=1
V4 pathset                .claude/docs/reference-index.md alone, exit=0
```

Index consumers, both green at `db3372c8`:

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
routes them: `verification.md:3`'s `revision:` pin, and the round-1 and round-2 verdict bodies, which
have not been hunted since the rebase. This repair rewrote only those two files' identity fields and
their mapping sections; it made no claim about their body text.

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
