# Judge repair — reference-index-rows — round 6

round: 6
verdict: `.akrogon/reference-index-rows/judge/round-6/verdict.md` at `326813f558eafadd0de84ecf61a2340c4ba3adb6`
repair commit: `6ccf5a204f0a6603db816aa5d108898375028861`
branch: worktree-reference-index-rows
merge base with `main`: `05de8ad095080108599b60980ac63814dea1e9e2`
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-repair-round-6, attempt 1

The round-6 verdict accepts four findings routing to three fixes and confirms five. All three fixes
landed as the single commit `6ccf5a204f0a6603db816aa5d108898375028861`, which touches four files, all
under `.akrogon/reference-index-rows/`. No implementation path moved.

External citations name revisions of the repository `/home/ivan/Work/infra/akrogon`, which is not
this branch's history; every such range below is read with
`git -C /home/ivan/Work/infra/akrogon show <rev>:<path>` and not against that repository's working
tree, whose head has moved again since the verdict (`b259653a87b7ab317aec9af5bac8ba75156cc07a`).

## Fixes

- [x] F-framework-judge-0-31 6ccf5a204f0a6603db816aa5d108898375028861 `.akrogon/reference-index-rows/verification.md:26` no longer names `587b98de` as the merge base and no longer quotes an output that does not reproduce. It now carries two commands pinned to the record's own `revision:` and to the merge base on line 5: `git --no-pager diff --name-only 05de8ad095080108599b60980ac63814dea1e9e2 0dedd832361388f48928b764be2b51c6d0b679d8 -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` → no output, `exit=0`, and `git --no-pager diff --name-only 05de8ad095080108599b60980ac63814dea1e9e2 0dedd832361388f48928b764be2b51c6d0b679d8 -- . ':!.akrogon/'` → `.claude/docs/reference-index.md`, `exit=0`. Both were re-run at the repair commit and both quoted outputs are the outputs of the run. The finding's acceptance: `grep -c '587b98de HEAD' .akrogon/reference-index-rows/verification.md` → `0`, and `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD -- . ':!.akrogon/')" = '.claude/docs/reference-index.md'` → `exit=0`. The two surviving `587b98de` references at lines 51 and 53 are the base-index blob comparisons the finding explicitly excludes; `grep -n '587b98de' verification.md` returns those two lines and no other.
- [x] F-framework-judge-1-15 6ccf5a204f0a6603db816aa5d108898375028861 Same line, same commit; this finding's narrower remedy is the one applied. Line 26 contains no `587b98de`, the targeted current-base gate-configuration command is the first command quoted there, and it exits 0 with no output. The verdict routes this finding and `F-framework-judge-0-31` to one fix and both acceptance checks are green above.
- [x] F-framework-judge-0-32 6ccf5a204f0a6603db816aa5d108898375028861 All three unpinned cross-repo citations now carry the revision at which their range is exact, in the finding's own `<path>:<start>-<end> at akrogon <rev>` form, and the false unpinnability sentence is gone. `.akrogon/reference-index-rows/judge/round-4/repair.md:86-100`, whose three citations sit at lines `89-95`, pins `step-table.ts:149-154` and `proof-rules.ts:209-228` to `e7ce93cd13ea72cc31aa530074fa23a1184b333d` and adds the `proof-reader.ts:126-138` citation for the `.akrogon` exclusion at the same revision; `round-5/repair.md` `## Fixes` bullet 1 pins `proof-rules.ts:216-235` and `proof-reader.ts:126-138` to `2f34b72b960c7b7ac786f86e2b650aa566afaf5a`; bullet 4 pins its own `step-table.ts` line `150` and `proof-reader.ts:136` measurements to that same revision and replaces the unpinnability claim with the measured per-revision shift (`209` at `e7ce93cd…`, `216` at `2f34b72b…`, `218` at `1c55deabf6cacbaaa849cdd5c58cec4f00042597`). Acceptance, run over every citation actually present in the two files rather than a list: `grep -ohE '[a-z-]+\.ts:[0-9]+-[0-9]+ at akrogon [0-9a-f]{40}' round-4/repair.md round-5/repair.md | sort -u`, then `git -C /home/ivan/Work/infra/akrogon show <rev>:issues/.scripts/reconciler/<file> | sed -n '<start>p'` for each →
  ```
  proof-reader.ts:126-138 at 2f34b72b960c7b7ac786f86e2b650aa566afaf5a  =>  export function codeTreeListing(context: ReconcilerContext, item: ItemRef, revision: string): string | undefined {
  proof-reader.ts:126-138 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>  export function codeTreeListing(context: ReconcilerContext, item: ItemRef, revision: string): string | undefined {
  proof-rules.ts:209-228 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>  function checkFingerprint(
  proof-rules.ts:216-235 at 2f34b72b960c7b7ac786f86e2b650aa566afaf5a  =>  function checkFingerprint(
  step-table.ts:149-154 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>    verification: {
  ```
  Every start line prints the declaration of the thing its sentence names. `grep -c 'unversioned external line number' .akrogon/reference-index-rows/judge/round-5/repair.md` → `0`.
- [x] F-framework-judge-1-16 6ccf5a204f0a6603db816aa5d108898375028861 Same commit; this finding's pin is the one applied to the `round-4/repair.md` citation. Its acceptance, both halves: `git -C /home/ivan/Work/infra/akrogon show e7ce93cd13ea72cc31aa530074fa23a1184b333d:issues/.scripts/reconciler/proof-rules.ts | sed -n '209p;228p'` → `function checkFingerprint(` and `}`, with `awk 'NR>=209 && /^}/ {print NR; exit}'` → `228`, so the complete function sits at `209-228`; and `git -C /home/ivan/Work/infra/akrogon show e7ce93cd13ea72cc31aa530074fa23a1184b333d:issues/.scripts/reconciler/proof-reader.ts | sed -n '126,138p' | grep -n 'akrogon$'` → `11:    .filter((line) => line.length > 0 && !/\t\.akrogon$/.test(line))`, so the pinned range contains the exclusion. The finding proposed citing `proof-reader.ts:124-138`; the committed citation is `126-138`, the function's exact bounds at that revision, which contains the same filter line and additionally satisfies `F-framework-judge-0-32`'s requirement that a cited start line be the declaration line. `124` is not a declaration line and would have failed that check.
- [x] F-framework-judge-0-33 6ccf5a204f0a6603db816aa5d108898375028861 The second, smaller remedy is applied, which is the one the verdict accepts: `.akrogon/reference-index-rows/chunk-01.md` `## Read first` now names `verification.md` `## Corrections to creation-locked design lines` beside `design.md`, so a seat sent to the locked scope reaches the retraction of the false negative-testing discharge and the "four-column" error. Acceptance: `grep -c 'Corrections to creation-locked design lines' .akrogon/reference-index-rows/chunk-01.md` → `1`. The first remedy — applying both corrections to `design.md:46` and `:56` — is not applied: `design.md` is creation-locked and the amendment ruling `verification.md:36-38` names has still not been sought, which is outside this seat's authority. `grep -c 'four-column' design.md` → `1` and `grep -c 'satisfied by the drift audit itself' design.md` → `1` are therefore unchanged by design, and the amendment route stays open as the verdict's third carried gap records.

## Confirmed findings, no repair

`F-framework-judge-0-34`, `F-framework-judge-0-35`, `F-framework-judge-0-36` and
`F-framework-judge-1-17` are `CHECKED` blocks the verdict confirms. A confirmed block routes no
repair action, so none was taken and none is claimed. No finding was rejected this round, no hunter
report was edited, and no rejected finding was erased.

## Regression check over the repair delta

`git --no-pager diff --name-only 326813f5 6ccf5a20` touches four files, all under
`.akrogon/reference-index-rows/`: `verification.md`, `chunk-01.md`, `judge/round-4/repair.md`,
`judge/round-5/repair.md`. `git --no-pager diff --name-only 326813f5 HEAD -- . ':!.akrogon/'` → no
output, so no implementation path moved and the chunk contract's four verification commands plus the
two reachable index-reading hook tests are the reachable surface. All green at the repair commit:

```
$ V1 exactly-one-row proof                      @HEAD  counts 1 1 1  exit=0
$ V1 @ git show 587b98de:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 05de8ad0:.claude/docs/reference-index.md   exit=1
$ V2 bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
      exit=0  {"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2",
               "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
$ V3 anchored Purpose greps                     @HEAD  exit=0
$ V4 implementation pathset                     exit=0  (.claude/docs/reference-index.md alone)
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         Results: 30 passed, 0 failed
$ git status --porcelain                        (empty)
```

Both discriminating commands stay red against both unfixed base indexes, so the contract set still
measures what it names.

This round edited `verification.md`, whose `revision:` field the reconciler's `revision-fingerprint`
rule reads, so the fingerprint was re-measured after the commit. It still passes, because every path
this round changed is under `.akrogon/` and `codeTreeListing` excludes that subtree:

```
$ a=$(git ls-tree --full-tree 0dedd832361388f48928b764be2b51c6d0b679d8 | grep -v $'\t\.akrogon$')
$ b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$')
$ [ "$a" = "$b" ]
FINGERPRINT MATCH at HEAD 6ccf5a204f0a6603db816aa5d108898375028861
$ git merge-base --is-ancestor 0dedd832361388f48928b764be2b51c6d0b679d8 HEAD ; echo $?
0
```

## Open items not repaired this round

Carried from the verdict's `## Open verification gaps carried forward`, unchanged and not repair
items:

1. The `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`,
   and the missing `.dependency-cruiser-known-violations.json` baseline behind the red
   `quality.ts gate` `architecture` step. Both inherited, neither filed as a finding.
2. `verification.md:7-9`'s gate run at `0dedd832` is still reproduced only by the seat that ran it. It
   goes to the next round as a premise to measure, not as a finding.
3. `design.md:46` and `:56` still carry the two wrong lines. The amendment ruling required to change
   the creation-locked file has not been sought; `F-framework-judge-0-33` is repaired on its
   read-first pointer remedy only.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
mutates no persistent lifecycle state.

spend: total=3881402 tokens (input=86, cache-write=187582, cache-read=3652397, output=41337), harness=Claude Code, source field `message.usage` summed over the 43 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/731e1cae-8461-40e0-9fdf-e37598af1e48.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `731e1cae-8461-40e0-9fdf-e37598af1e48`, role=judge-repair-round-6, seat=framework-verifier-0, attempt 1, measured immediately before this artifact's commit.
