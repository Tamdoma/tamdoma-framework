# Judge repair — reference-index-rows — round 6

round: 6
verdict: `.akrogon/reference-index-rows/judge/round-6/verdict.md` at `651f254c7cf8c127b342f0ca22eb9e43cbf7b2c6`
repair commits: `9383ab06a155651a775543c07e3d9c0b7f9ff214` (all three fixes) and
`e163ec2171bc964ecf9b821f5242672f5b7f152d` (re-pin of the `verification.md` gate record after the
second rebase)
branch: worktree-reference-index-rows
merge base with `main`: `97f9481eb31834b637a1dcd6d323b5b5d20361ef`
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-repair-round-6, attempt 2
re-verified at branch head `936d63b37905cc0b3ccecb42cbe7970ae844c4cc`

The round-6 verdict's table carries five `accept` rows routing to three fixes and four `confirmed`
rows; its header line `findings: 9 — 4 accept, 0 reject, 5 confirmed` splits the same nine the other
way. The table is the routing surface and `## Routing` names the same five accept rows, so this repair
covers all five. The header discrepancy is recorded here, not corrected: editing a committed verdict is
outside this step. All three fixes landed as `9383ab06a155651a775543c07e3d9c0b7f9ff214`, which touches
four files, all under `.akrogon/reference-index-rows/`. No implementation path moved.

Attempt 1 of this step recorded the same three fixes against the pre-rebase commit ids
`6ccf5a204f0a6603db816aa5d108898375028861` (repair) and `326813f558eafadd0de84ecf61a2340c4ba3adb6`
(verdict). The branch was rebased after that attempt, so neither id resolves on this branch
(`git merge-base --is-ancestor 6ccf5a20 HEAD` → exit 1). This revision names the branch-reachable
commits carrying the identical content and re-runs every acceptance check at the current head; every
SHA below is a full 40-character commit that is both an ancestor of `936d63b3` and a descendant of the
merge base `97f9481e`.

External citations name revisions of the repository `/home/ivan/Work/infra/akrogon`, which is not this
branch's history; every such range below is read with
`git -C /home/ivan/Work/infra/akrogon show <rev>:<path>` and not against that repository's working
tree, whose head has moved again since the verdict
(`0ca543434293f98069041dbab5be85a70da7d930` now, `f66d01b74138d93cf351532f437d2e80650fd841` at the
verdict).

## Fixes

- [x] F-framework-judge-0-31 e163ec2171bc964ecf9b821f5242672f5b7f152d `.akrogon/reference-index-rows/verification.md:26` no longer names `587b98de` as "its merge base" and no longer quotes an output that does not reproduce. The fix landed at `9383ab06a155651a775543c07e3d9c0b7f9ff214` and was re-pinned to the post-rebase merge base and record revision at `e163ec2171bc964ecf9b821f5242672f5b7f152d`, which is the content verified here. Line 26 now carries two commands pinned to the record's own `revision:` (line 3, `4e7fef2c758993175cff86abf157e02a47927e2f`) and to the merge base named on line 5 (`97f9481eb31834b637a1dcd6d323b5b5d20361ef`): `git --no-pager diff --name-only 97f9481eb31834b637a1dcd6d323b5b5d20361ef 4e7fef2c758993175cff86abf157e02a47927e2f -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` → no output, `exit=0`, and `git --no-pager diff --name-only 97f9481eb31834b637a1dcd6d323b5b5d20361ef 4e7fef2c758993175cff86abf157e02a47927e2f -- . ':!.akrogon/'` → `.claude/docs/reference-index.md`, `exit=0`. Both were re-run at `936d63b3` and both quoted outputs are the outputs of the run. The finding's acceptance, also re-run at `936d63b3`: `grep -c '587b98de HEAD' .akrogon/reference-index-rows/verification.md` → `0`, and `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD -- . ':!.akrogon/')" = '.claude/docs/reference-index.md'` → `exit=0` with `git merge-base main HEAD` → `97f9481eb31834b637a1dcd6d323b5b5d20361ef`. The two surviving `587b98de` references are at lines 51 and 53, the base-index blob comparisons the finding explicitly excludes; `grep -n '587b98de' .akrogon/reference-index-rows/verification.md` returns those two lines and no other.
- [x] F-framework-judge-1-15 e163ec2171bc964ecf9b821f5242672f5b7f152d Same line, same commits; this finding's narrower remedy is the one applied. Line 26 contains no `587b98de`, the targeted current-base gate-configuration command is the first command quoted there, and it exits 0 with no output — re-run above at `936d63b3`. The verdict routes this finding and `F-framework-judge-0-31` to one fix and both acceptance checks are green.
- [x] F-framework-judge-0-32 9383ab06a155651a775543c07e3d9c0b7f9ff214 All three unpinned cross-repo citations carry the revision at which their range is exact, in the finding's own `<path>:<start>-<end> at akrogon <rev>` form, and the false unpinnability sentence is gone. `.akrogon/reference-index-rows/judge/round-4/repair.md` pins `step-table.ts:149-154` and `proof-rules.ts:209-228` to `e7ce93cd13ea72cc31aa530074fa23a1184b333d` and adds the `proof-reader.ts:126-138` citation for the `.akrogon` exclusion at the same revision; `round-5/repair.md` `## Fixes` bullet 1 pins `proof-rules.ts:216-235` and `proof-reader.ts:126-138` to `2f34b72b960c7b7ac786f86e2b650aa566afaf5a`, and bullet 4 replaces the unpinnability claim with the measured per-revision shift (`209` at `e7ce93cd…`, `216` at `2f34b72b…`, `218` at `1c55deabf6cacbaaa849cdd5c58cec4f00042597`). Acceptance, run at `936d63b3` over every citation actually present in the two files rather than a fixed list — `grep -ohE '[a-z-]+\.ts:[0-9]+-[0-9]+ at akrogon [0-9a-f]{40}' round-4/repair.md round-5/repair.md | sort -u`, then `git -C /home/ivan/Work/infra/akrogon show <rev>:issues/.scripts/reconciler/<file> | sed -n '<start>p'` for each →
  ```
  proof-reader.ts:126-138 at 2f34b72b960c7b7ac786f86e2b650aa566afaf5a  =>  export function codeTreeListing(context: ReconcilerContext, item: ItemRef, revision: string): string | undefined {
  proof-reader.ts:126-138 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>  export function codeTreeListing(context: ReconcilerContext, item: ItemRef, revision: string): string | undefined {
  proof-rules.ts:209-228 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>  function checkFingerprint(
  proof-rules.ts:216-235 at 2f34b72b960c7b7ac786f86e2b650aa566afaf5a  =>  function checkFingerprint(
  step-table.ts:149-154 at e7ce93cd13ea72cc31aa530074fa23a1184b333d  =>    verification: {
  ```
  Every start line prints the declaration of the thing its sentence names, and the set is exactly five with no unpinned citation left over. `grep -c 'unversioned external line number' .akrogon/reference-index-rows/judge/round-5/repair.md` → `0`.
- [x] F-framework-judge-1-16 9383ab06a155651a775543c07e3d9c0b7f9ff214 Same commit; this finding's pin is the one applied to the `round-4/repair.md` citation. Its acceptance, both halves, re-run at `936d63b3`: `git -C /home/ivan/Work/infra/akrogon show e7ce93cd13ea72cc31aa530074fa23a1184b333d:issues/.scripts/reconciler/proof-rules.ts | sed -n '209p;228p'` → `function checkFingerprint(` and `}`, with `awk 'NR>=209 && /^}/ {print NR; exit}'` → `228`, so the complete function sits at `209-228`; and `git -C /home/ivan/Work/infra/akrogon show e7ce93cd13ea72cc31aa530074fa23a1184b333d:issues/.scripts/reconciler/proof-reader.ts | sed -n '126,138p' | grep -n 'akrogon$'` → `11:    .filter((line) => line.length > 0 && !/\t\.akrogon$/.test(line))`, so the pinned range contains the exclusion. The finding proposed citing `proof-reader.ts:124-138`; the committed citation is `126-138`, the function's exact bounds at that revision, which contains the same filter line and additionally satisfies `F-framework-judge-0-32`'s requirement that a cited start line be the declaration line. `124` is not a declaration line and would have failed that check.
- [x] F-framework-judge-0-33 9383ab06a155651a775543c07e3d9c0b7f9ff214 The second, smaller remedy is applied, which is the one the verdict accepts: `.akrogon/reference-index-rows/chunk-01.md:10` `## Read first` now names `.akrogon/reference-index-rows/verification.md` `## Corrections to creation-locked design lines` beside `design.md`, so a seat sent to the locked scope reaches the retraction of the false negative-testing discharge and the "four-column" error. Acceptance, re-run at `936d63b3`: `grep -c 'Corrections to creation-locked design lines' .akrogon/reference-index-rows/chunk-01.md` → `1`. The first remedy — applying both corrections to `design.md:46` and `:56` — is not applied: `design.md` is creation-locked and the amendment ruling `verification.md:36-39` names has still not been sought, which is outside this seat's authority. `grep -c 'four-column' .akrogon/reference-index-rows/design.md` → `1` and `grep -c 'satisfied by the drift audit itself' .akrogon/reference-index-rows/design.md` → `1` are therefore unchanged by design, and the amendment route stays open as the verdict's third carried gap records.

## Confirmed findings, no repair

`F-framework-judge-0-34`, `F-framework-judge-0-35`, `F-framework-judge-0-36` and
`F-framework-judge-1-17` are `CHECKED` blocks the verdict confirms. A confirmed block routes no repair
action, so none was taken and none is claimed. No finding was rejected this round, no hunter report
was edited, and no rejected finding was erased.

## Regression check over the repair delta

`git --no-pager diff --name-only 651f254c7cf8c127b342f0ca22eb9e43cbf7b2c6 9383ab06a155651a775543c07e3d9c0b7f9ff214`
touches four files, all under `.akrogon/reference-index-rows/`: `verification.md`, `chunk-01.md`,
`judge/round-4/repair.md`, `judge/round-5/repair.md`.
`git --no-pager diff --name-only 651f254c7cf8c127b342f0ca22eb9e43cbf7b2c6 HEAD -- . ':!.akrogon/'` →
no output, so no implementation path moved and the chunk contract's four verification commands plus
the two reachable index-reading hook tests are the reachable surface. All green, re-run at
`936d63b37905cc0b3ccecb42cbe7970ae844c4cc`:

```
$ V1 exactly-one-row proof                      @HEAD  counts 1 1 1  exit=0
$ V1 @ git show 587b98de:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 97f9481e:.claude/docs/reference-index.md   exit=1
$ V2 bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
      exit=0  {"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef",
               "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
$ V3 anchored Purpose greps                     @HEAD  exit=0
$ V4 implementation pathset                     exit=0  (.claude/docs/reference-index.md alone)
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         Results: 30 passed, 0 failed
$ git status --porcelain                        (empty apart from the uncommitted .evidence/ receipt)
```

Both discriminating commands stay red against the pre-fix index at `587b98de` and at the current
merge base `97f9481e`, so the contract set still measures what it names.

This round edited `verification.md`, whose `revision:` field the reconciler's `revision-fingerprint`
rule reads, so the fingerprint was re-measured at the current head. It still passes, because every
path this round changed is under `.akrogon/` and `codeTreeListing` excludes that subtree:

```
$ a=$(git ls-tree --full-tree 4e7fef2c758993175cff86abf157e02a47927e2f | grep -v $'\t\.akrogon$')
$ b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$')
$ [ "$a" = "$b" ]
FINGERPRINT MATCH at HEAD 936d63b37905cc0b3ccecb42cbe7970ae844c4cc
$ git merge-base --is-ancestor 4e7fef2c758993175cff86abf157e02a47927e2f HEAD ; echo $?
0
```

## Open items not repaired this round

Carried from the verdict's `## Open verification gaps carried forward`, unchanged and not repair
items:

1. The `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`,
   and the missing `.dependency-cruiser-known-violations.json` baseline behind the red
   `quality.ts gate` `architecture` step. Both inherited, neither filed as a finding.
2. `verification.md:7-10`'s gate run, now recorded at `4e7fef2c`, is still reproduced only by the seat
   that ran it. It goes to the next round as a premise to measure, not as a finding.
3. `design.md:46` and `:56` still carry the two wrong lines. The amendment ruling required to change
   the creation-locked file has not been sought; `F-framework-judge-0-33` is repaired on its
   read-first pointer remedy only.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
mutates no persistent lifecycle state.

spend: total=1628557 tokens (input=46, cache-write=127884, cache-read=1480195, output=20432), harness=Claude Code, source field `message.usage` summed over the 23 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/b683fad2-4e5e-496a-9653-d60f83bcd3ba.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `b683fad2-4e5e-496a-9653-d60f83bcd3ba`, role=judge-repair-round-6, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.
