# Judge repair — reference-index-rows — round 5

round: 5
verdict: `.akrogon/reference-index-rows/judge/round-5/verdict.md` at `0dedd832361388f48928b764be2b51c6d0b679d8`
repair commit: `c37ae440179876f6d19d640be443e8739c0736de`
branch: worktree-reference-index-rows
merge base with `main`: `05de8ad095080108599b60980ac63814dea1e9e2`
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-repair-round-5, attempt 2

Attempt 1 of this step landed the four accepted fixes as `c37ae440` and stalled before writing this
artifact. Attempt 2 re-ran every acceptance check and the chunk contract's verification commands
against the committed tree rather than accepting attempt 1's transcript. All four fixes hold, so the
repair commit is named unchanged and no new code commit was needed.

## Fixes

- [x] F-framework-judge-0-25 c37ae440179876f6d19d640be443e8739c0736de `revision:` at `.akrogon/reference-index-rows/verification.md:3` repinned `2da00b85…` → `0dedd832…` and the stale merge base on line 5 corrected `587b98de…` → `05de8ad0…`. Fingerprint probe reproducing `checkFingerprint` (`proof-rules.ts:216-235 at akrogon 2f34b72b960c7b7ac786f86e2b650aa566afaf5a`) over `codeTreeListing` (`proof-reader.ts:126-138 at akrogon 2f34b72b960c7b7ac786f86e2b650aa566afaf5a`), each range exact at the revision named beside it in the repository `/home/ivan/Work/infra/akrogon`: `a=$(git ls-tree --full-tree 0dedd832… | grep -v $'\t\.akrogon$'); b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$'); [ "$a" = "$b" ]` → `MATCH exit=0`. `git merge-base --is-ancestor 0dedd832… HEAD` → `exit=0`. `git merge-base main HEAD` → `05de8ad095080108599b60980ac63814dea1e9e2`, matching line 5. `grep -c 2da00b85 verification.md` → `0`; `grep -c 587b98de829152fa9d83c3fe458f8f9bc3c57859 verification.md` → `0`. Gate re-run at branch head, `cd issues/.scripts && bun run quality`, reproduces the recorded signature exactly: `Quality command failed: {"step":"architecture", … "status":1, "stderr":"ERROR: Can't open '.dependency-cruiser-known-violations.json' for reading. Does it exist?"}` with `architecture` the only failing step, and the green step counts matching `verification.md` line for line — `step=format targets=752`, `step=typecheck sourceFiles=745`, `step=lint resultFiles=745`, `step=test-self-unit selected=0/14 completed=0`, `step=test-self-full selected=0/15 completed=0`, `step=build completed=33 outputs=33`, `step=dead-code resolvedProjectAndEntryFiles=745`, `step=duplication sources=395`. The run's tracked build outputs under `issues/run/quality/` were restored with `git restore issues/run/quality/`; `git status --porcelain` → empty.
- [x] F-framework-judge-0-26 c37ae440179876f6d19d640be443e8739c0736de The three universal reachability sentences in `round-{1,2,3}/verdict.md` `## Post-rebase revision mapping` are replaced with statements bounded to the `Recorded here` column of each file's own mapping table. `grep -nE 'revisions? this file named is (now unreachable|reachable)|every revision this file named is now unreachable|none of the revisions this file named is reachable' round-{1,2,3}/verdict.md` → no match, `exit=1`. The replacements are measured true: every `Recorded here` cell is unreachable — `git merge-base --is-ancestor <cell> HEAD` → `exit=1` for all 25 cells (round-1 6, round-2 7, round-3 12) — while `git merge-base --is-ancestor 587b98de HEAD` → `exit=0` and `git merge-base --is-ancestor 55deabad HEAD` → `exit=0`, the two out-of-column revisions the new text names as unaffected.
- [x] F-framework-judge-1-13 c37ae440179876f6d19d640be443e8739c0736de `.akrogon/reference-index-rows/judge/round-1/repair.md:52` now reads "Every SHA this file names is reachable from the item branch except the two pre-rebase revisions named in the patch-id equivalence above", so the universal no longer contradicts the exceptions three lines below it. Exhaustive sweep over the file, not the sentence's own list: `grep -oE '\b[0-9a-f]{8,40}\b' round-1/repair.md | sort -u`, filtered to `git cat-file -t` → `commit`, then `git merge-base --is-ancestor <sha> HEAD` on each → `exit=1` for exactly `015ef442` and `077180ff`, `exit=0` for the other twelve (`02fc5568`, `05de8ad0`, `55deabad`, `587b98de`, `611c43cd`, `8ed48fcc`, `afd9dbe9`, `e5401989`, `f596387b` and the three long forms). The two exceptions are exactly the pair the patch-id equivalence names, so the bounded sentence is exhaustively true. The mapping tables were not touched.
- [x] F-framework-judge-1-12 c37ae440179876f6d19d640be443e8739c0736de Two surfaces. The pin is repaired under `F-framework-judge-0-25` above, following that finding's remedy rather than this one's: recording the on-branch patch-equivalent `230d5259` would leave the proof `failed`, since `git ls-tree --full-tree 230d5259` → `.claude=c8ee538e` against head's `.claude=556ff21a`. The false no-consumer premise at `round-4/repair.md:80-84` is corrected in place — `sed -n '81,82p'` now reads "`verification.md:3` `revision: 2da00b85…` is an unmeasured premise", with the "no seat has established a consumer for" clause removed, and a correction paragraph at `round-4/repair.md:86-92` names the consumer: the `revision-fingerprint` rule declared at `issues/.scripts/reconciler/step-table.ts:149-154` and evaluated by `checkFingerprint` at `proof-rules.ts:209-228`. Both sites read at `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/`, at revision `2f34b72b960c7b7ac786f86e2b650aa566afaf5a` of that repository. The declaration resolves — `grep -n 'revision-fingerprint' step-table.ts` → line `150`, inside the cited range — and `checkFingerprint`'s body confirms the non-`.akrogon` tree comparison the correction describes, `codeTreeListing` filtering on `/\t\.akrogon$/` at `proof-reader.ts:136`. The `checkFingerprint` range is the one inaccuracy at that revision: `grep -n '^function checkFingerprint' proof-rules.ts` → line `216`, so the function spans `216-235` there, not the `209-228` the paragraph carries from the round-5 verdict's own accept reason. Correction, round 6 (`F-framework-judge-0-32`, `F-framework-judge-1-16`): the reason recorded here for leaving the citation unpinned — that `/home/ivan/Work/infra/akrogon/` is outside this branch's history, so the shift between the verdict's read and this one cannot be established — is false. That path is a git repository, both files are tracked in it, and the shift is measurable per revision: `checkFingerprint` starts at `209` at `e7ce93cd13ea72cc31aa530074fa23a1184b333d`, at `216` at `2f34b72b960c7b7ac786f86e2b650aa566afaf5a` and at `218` at `1c55deabf6cacbaaa849cdd5c58cec4f00042597`. Both this bullet's ranges and the `round-4/repair.md` paragraph's are now pinned to the revision at which each is exact. The paragraph's substantive claim, that the consumer exists and compares non-`.akrogon` trees, is true at both ranges' function.

## Rejected findings

The five `reject` rows in the round-5 verdict route no repair and none was made. `F-framework-judge-0-27`,
`-28`, `-30` and `F-framework-judge-1-14` are `CHECKED` blocks the verdict upheld.
`F-framework-judge-0-29` is the one block whose `Result` the verdict does not uphold; the defect it
dismissed is repaired above under `F-framework-judge-1-13`. No hunter report was edited and no
rejected finding was erased.

## Regression check over the repair delta

`git --no-pager diff --name-only 0dedd832 c37ae440` touches six files, all under
`.akrogon/reference-index-rows/`. No implementation path moved, so the chunk contract's four
verification commands are the reachable surface and all four are green at the repair commit:

```
$ V1 exactly-one-row proof                      @HEAD  exit=0
$ V1 @ git show 587b98de:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 05de8ad0:.claude/docs/reference-index.md   exit=1
$ V2 bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
                                                exit=0  "rows": [], base_ref 05de8ad0…
$ V3 anchored Purpose greps                     @HEAD  exit=0
$ V4 implementation pathset                     exit=0  (.claude/docs/reference-index.md alone)
```

V4 was first run while the gate's regenerated artifacts were still in the tree and returned `exit=1`
with 35 extra `issues/run/quality/` paths. That is the gate side effect `verification.md`
`## Side effects of the gate run` already records; after `git restore issues/run/quality/` the check
returns `exit=0` with `.claude/docs/reference-index.md` as the sole path. No committed path changed.

## Open items not repaired this round

Carried from the verdict's `## Open verification gaps carried forward`, unchanged and not repair
items:

1. The `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`,
   and the missing `.dependency-cruiser-known-violations.json` baseline behind the red
   `quality.ts gate` `architecture` step. Both are inherited and neither was filed as a finding.
2. `design.md:46` "four-column" and `design.md:56`'s negative-testing sentence. `design.md` is
   creation-locked and both corrections are recorded at `verification.md:34-56`. Applying them needs
   an amendment ruling that has not been sought, so they stay a premise for a later round.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
mutates no persistent lifecycle state.

spend: total=2222469 tokens (input=62, cache-write=245900, cache-read=1953251, output=23256), harness=Claude Code, source field `message.usage` summed over the 31 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/f11b46bc-f01f-4003-a0d9-fa0925ee0c79.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `f11b46bc-f01f-4003-a0d9-fa0925ee0c79`, role=judge-repair-round-5, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.
