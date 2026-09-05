# Judge verdict — reference-index-rows — round 5

round: 5
code_sha: 6f878f1068b20716873379a78e608017c2c04485
merge_base: 05de8ad095080108599b60980ac63814dea1e9e2
last_code_commit: e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-verdict-round-5, attempt 2
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C5`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C5`

spend: total=2832210 tokens (input=76, cache-write=164009, cache-read=2635473, output=32652), harness=Claude Code, source field `message.usage` summed over the 38 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/e7b9213e-99a0-48a8-84c1-b33f8524d5ac.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `e7b9213e-99a0-48a8-84c1-b33f8524d5ac`, role=judge-verdict-round-5, seat=framework-verifier-0, attempt 2, measured immediately before this verdict's commit.

## Finding ids

Ids are used below exactly as the hunter reports name them: judge-0 files `F-framework-judge-0-25`
through `-30`, judge-1 files `F-framework-judge-1-12` through `-14`. Nine blocks: four defect blocks
and five `CHECKED` blocks.

## Disposition of `CHECKED` blocks in this table

The round-3 and round-4 convention is kept and restated so the table reads alone. A `CHECKED` block
whose result is upheld takes `reject` in the routing column, and its reason records that the check is
upheld and routes no repair. `reject` here means "no repair action", never "the check is false".
`judge-proofs.ts` `repairStatus` requires a `- [x] <id> <40-hex commit>` line in the round's `## Fixes`
for every `accept` id, so marking a confirmed premise `accept` would cost a repair commit that fixes
nothing. Each `reject` row carries my own re-run of that block's evidence.

`F-framework-judge-0-29` is the one `CHECKED` block whose `Result` I do not uphold. It still takes
`reject` under the same rule — no repair routes from it — because the defect it dismissed is accepted
under `F-framework-judge-1-13` and is repaired there. The reason column says so explicitly.

## Randomly re-run evidence line

Selection was mechanical over the nine filed blocks, using kernel entropy as the random source:

```
$ printf '%s\n' F-framework-judge-0-25 F-framework-judge-0-26 F-framework-judge-0-27 \
    F-framework-judge-0-28 F-framework-judge-0-29 F-framework-judge-0-30 \
    F-framework-judge-1-12 F-framework-judge-1-13 F-framework-judge-1-14 \
  | shuf --random-source=<(head -c 100000 /dev/urandom) -n 1
F-framework-judge-0-28
```

`F-framework-judge-0-28`'s evidence line is a per-row check over the three `## Post-rebase revision
mapping` tables: for each row, `git show <recorded>|git patch-id --stable` equals
`git show <on-branch>|git patch-id --stable`, equals the third cell, with the on-branch commit an
ancestor of `HEAD` and the recorded commit not. I rewrote the check from the block's description
rather than reusing any script the seat left behind, and ran it at `6f878f10`:

```
$ bash mapcheck.sh
.akrogon/reference-index-rows/judge/round-1/verdict.md rows=6
.akrogon/reference-index-rows/judge/round-2/verdict.md rows=7
.akrogon/reference-index-rows/judge/round-3/verdict.md rows=12
mapping rows OK=25 BAD=0
```

The line reproduces exactly — same row counts per file, same `OK=25 BAD=0`. The block stands.

## Disputed facts measured

Both seats filed against `.akrogon/reference-index-rows/verification.md:3` and proposed incompatible
remedies. I measured the code trees myself rather than choosing between the two accounts:

```
$ for r in 2da00b85 230d5259 e5401989 6f878f10; do git ls-tree --full-tree $r | grep -E '\t(\.claude|issues)$'; done
2da00b85  .claude=c8ee538e issues=0e2b9951
230d5259  .claude=c8ee538e issues=505579b2
e5401989  .claude=556ff21a issues=505579b2
6f878f10  .claude=556ff21a issues=505579b2
$ git merge-base --is-ancestor 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd HEAD ; echo $?
1
```

`checkFingerprint` (`/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/proof-rules.ts:209-228`)
compares `codeTreeListing(named)` against `codeTreeListing(branchHead)` for the `revision:` field the
`verification` row declares at `step-table.ts:149-154`. `230d5259`, the on-branch patch-equivalent
`F-framework-judge-1-12` proposes recording, still differs from head on `.claude`, so that remedy
leaves the proof `failed`. `F-framework-judge-0-25`'s remedy — re-run the gate at branch head and
repin `revision:` — is the one that satisfies the rule, and it governs the repair.

The second dispute is `.akrogon/reference-index-rows/judge/round-1/repair.md:52`: `F-framework-judge-0-29`
reads "Every SHA this file names is reachable from the item branch" as exact because two exceptions
follow it, while `F-framework-judge-1-13` reads it as a false universal. The sentence names a
universal that the same paragraph contradicts three lines later, which is the identical defect shape
`F-framework-judge-0-26` filed against the three verdict paragraphs and which I accepted there. One
standard applies to both, so the sentence is a defect and `F-framework-judge-1-13` carries it.

## Reference index

`bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` →
`{"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`.
Zero rows, so there is no row to repair and no ambiguous row to rule on. This is a no-regression check
only, as `chunk-01.md` `## Verification` states; row presence is proved by the exactly-one-row check,
run below.

## Documentation rule

No documentation update is called for. The four accepted findings are all defects in this item's own
committed proof artifacts — a stale revision pin and three false universal sentences. No
agent- or user-facing contract, convention, routing rule, schema, guide, subroutine, or indexed file
moves, so nothing under `docs/` or `README.md` is stale as a result.

## Verification output

All commands run in this worktree, on `worktree-reference-index-rows`, at `6f878f10`.

```
$ V1 exactly-one-row proof                     @HEAD exit=0
$ V1 @ git show 587b98de:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 05de8ad0:.claude/docs/reference-index.md   exit=1
$ V2 bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
                                               exit=0  "rows": []
$ V3 anchored Purpose greps                    @HEAD exit=0
$ V4 implementation pathset                    exit=0  (.claude/docs/reference-index.md alone)
$ bash mapcheck.sh                             rows=6 / 7 / 12, mapping rows OK=25 BAD=0
$ identity-field ancestry sweep over judge/round-{1,2,3}/verdict.md, round-{1,2,4}/repair.md,
  round-4/verdict.md                           identity fields=21 bad=0
$ grep -nE 'revisions? this file named is (now unreachable|reachable)' round-{1,2,3}/verdict.md
  round-1/verdict.md:175  round-2/verdict.md:206  round-3/verdict.md:228
$ git --no-pager diff --name-only dad00299 6f878f10 -- . ':!.akrogon/'      (no output)
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         Results: 30 passed, 0 failed
```

## Open verification gaps carried forward

1. `.akrogon/reference-index-rows/verification.md:3` records a gate run of a tree that predates
   `e5401989`, this item's only code commit. The re-run required by `F-framework-judge-0-25` is the
   repair, and until it lands the item has no gate evidence covering the code that would merge.
2. Inherited and unchanged this round, neither filed as a finding by either seat: the
   `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`, and
   the missing `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate`
   `architecture` step recorded at `verification.md:16-28`.
3. `design.md:46` still reads "four-column" and `design.md:56` still discharges the negative-testing
   line with a claim the round-1 verdict proved false. `design.md` is creation-locked and both
   corrections are recorded at `verification.md:34-56`. Neither seat established a consumer of the
   locked design text, so this stays a premise for a later round, not a finding.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-25 | accept | The `verification` step's proof rule requires `verification.md`'s `revision:` field to name a revision whose non-`.akrogon` tree equals the branch head's; `2da00b85` is not even an ancestor of `HEAD`, and its tree differs from head on both `.claude` and `issues`. The recorded gate run therefore predates `e5401989`, the item's only code commit, so the committed gate evidence does not cover the code that would merge. Remedy as filed: re-run `cd issues/.scripts && bun run quality` at branch head, repin `revision:`, and correct the stale `merge base with main 587b98de…` on the same line to `05de8ad0…`. | `git merge-base --is-ancestor 2da00b85… HEAD` → exit 1; `git ls-tree --full-tree` → `2da00b85 .claude=c8ee538e issues=0e2b9951` vs `6f878f10 .claude=556ff21a issues=505579b2`; rule at `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/step-table.ts:149-154` with `checkFingerprint` at `proof-rules.ts:209-228` read at `6f878f10` |
| F-framework-judge-0-26 | accept | The mapping paragraph added by `f596387b` asserts every revision the file named is now unreachable, and each of the three files refutes it two sentences later with "`587b98de` is still an ancestor of `HEAD`". A reader repairing a future rebase from this text gets "repin everything" instead of "repin what the rebase orphaned". The three sentences are replaced with the measured statement, bounded to the revisions the mapping tables list. | `grep -nE 'revisions? this file named is (now unreachable\|reachable)'` → `round-1/verdict.md:175`, `round-2/verdict.md:206`, `round-3/verdict.md:228` at `6f878f10`; `git merge-base --is-ancestor 587b98de HEAD` → exit 0, and the identity-field sweep returns `identity fields=21 bad=0`, so reachable revisions are named in all three files |
| F-framework-judge-1-13 | accept | Same defect class as `F-framework-judge-0-26` and it carries the surface `-26` does not: `round-1/repair.md:52` states "Every SHA this file names is reachable from the item branch" and names `015ef442` and `077180ff` as unreachable three lines below, in the same paragraph. One standard applies to both surfaces. Repair bounds the four sentences to what the tables measure; the tables themselves are correct and are not touched. | `sed -n '52,57p' .akrogon/reference-index-rows/judge/round-1/repair.md` at `6f878f10` shows the universal and its contradiction in one paragraph; `bash mapcheck.sh` → `mapping rows OK=25 BAD=0`, so only the prose is wrong |
| F-framework-judge-1-12 | accept | Files the same stale pin as `F-framework-judge-0-25` and adds one surface `-25` does not: `round-4/repair.md:80-84` records the premise that no seat established a consumer for the field, which is false — `step-table.ts:150` is that consumer. Accepted for the defect and for that correction only. The filed remedy is superseded: recording the on-branch patch-equivalent `230d5259` does not satisfy the fingerprint rule, because `230d5259`'s `.claude` tree is `c8ee538e` against head's `556ff21a`. Repair follows `F-framework-judge-0-25`'s remedy for the pin. | `sed -n '76,90p' .akrogon/reference-index-rows/judge/round-4/repair.md` at `6f878f10` carries the no-consumer premise; `git ls-tree --full-tree 230d5259` → `.claude=c8ee538e`, head `6f878f10` → `.claude=556ff21a` |
| F-framework-judge-0-27 | reject | `CHECKED` upheld, no repair action. I re-ran all three round-4 acceptance checks and widened the ancestry sweep past the block's five files to seven, and found no unreachable identity field. | `grep -Fq 'That claim does not reproduce' round-1/repair.md` → absent; `merge_base` field `05de8ad0…` equals `git merge-base main HEAD`; ancestry sweep over `round-{1,2,3}/verdict.md`, `round-{1,2,4}/repair.md`, `round-4/verdict.md` → `identity fields=21 bad=0` |
| F-framework-judge-0-28 | reject | `CHECKED` upheld, no repair action. This is the round's randomly selected evidence line; I rewrote the check from the block's description and it reproduces exactly. | `bash mapcheck.sh` → `rows=6`, `rows=7`, `rows=12`, `mapping rows OK=25 BAD=0` at `6f878f10` |
| F-framework-judge-0-29 | reject | No repair action routes from this block, but its `Result` is not upheld. The block's mechanical evidence reproduces — the exhaustive ancestry sweep returns exactly the two exceptions the text names — yet it concludes the universal sentence "survives", which cannot hold beside `F-framework-judge-0-26`'s own standard applied to an identically shaped sentence. The sentence is a defect and is repaired under `F-framework-judge-1-13`. | `git merge-base --is-ancestor` → `015ef442` and `077180ff` exit 1, the other six exit 0, matching the block's evidence; `sed -n '52,57p' round-1/repair.md` shows the universal and the two exceptions in one paragraph |
| F-framework-judge-0-30 | reject | `CHECKED` upheld, no repair action. The window changes no path outside the item folder and all four contract commands stay green and stay discriminating against both base indexes. | `git --no-pager diff --name-only dad00299 6f878f10 -- . ':!.akrogon/'` → empty; V1 exit 0 at HEAD and exit 1 against both `587b98de:` and `05de8ad0:` base indexes; V2 `"rows": []`; V3 exit 0; V4 exit 0; `test-extension-selection-flow.ts` 6 passed, `test-merge-docs-scripts.ts` 30 passed |
| F-framework-judge-1-14 | reject | `CHECKED` upheld, no repair action. The five index edits still meet the filed contract and the round-4 fixes reproduce; I re-ran the row proof, the Purpose probe and the pathset check rather than accepting the block's transcript. | V1 counts `1 1 1` exit 0 at HEAD, `0 0 0` exit 1 against `587b98de:.claude/docs/reference-index.md` and against `05de8ad0:…`; V3 exit 0 at HEAD; V4 prints `.claude/docs/reference-index.md` alone; `mapping rows OK=25 BAD=0` |

Four accepted findings route to repair at
`.akrogon/reference-index-rows/judge/round-5/repair.md`. No code change is required by any of them:
every accepted fix lands in `.akrogon/reference-index-rows/`, so no further hunt is triggered by the
repair's pathset. This verdict certifies nothing about merge readiness and mutates no lifecycle state.
