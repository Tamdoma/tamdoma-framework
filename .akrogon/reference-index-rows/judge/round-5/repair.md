# Judge repair — reference-index-rows — round 5

round: 5
verdict: `.akrogon/reference-index-rows/judge/round-5/verdict.md` at `d986f928a22b6353c55802040991d74ca51d030a`
branch: worktree-reference-index-rows
merge base with `main`: `97f9481eb31834b637a1dcd6d323b5b5d20361ef`
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
pre_repair_head: `4e7fef2c758993175cff86abf157e02a47927e2f`
repair_commits: `b3dd2b14af13c92ac6356e2117e91ffc2530cd97` (attempt 2 prose and pin fixes, on branch),
`e163ec2171bc964ecf9b821f5242672f5b7f152d` (attempt 3 gate re-run and repin)
re_verified_at: `e163ec2171bc964ecf9b821f5242672f5b7f152d`
seat: framework-verifier-0, role=judge-repair-round-5, attempt 3

## Why the recorded SHAs are repinned

Attempts 1 and 2 landed the four accepted repairs and named the verdict commit `0dedd832…` and the
repair commit `c37ae440…`. The item branch has since been rebuilt a second time, so both objects are
unreachable from `worktree-reference-index-rows` and every checkbox named a commit that is not on the
item branch, which the step's own rule forbids — commit each repair before naming its SHA. The merge
base moved with the same rebase, from `05de8ad0…` to `97f9481eb31834b637a1dcd6d323b5b5d20361ef`.

Two generations of the same two commits, one stable patch id per row:

| Recorded in attempt 2 | On-branch now | Stable patch id |
|---|---|---|
| `0dedd832` (round-5 verdict) | `d986f928a22b6353c55802040991d74ca51d030a` | `1d5eb253e1ff52b15810ace460275d05114c0c6e` |
| `c37ae440` (round-5 repair) | `b3dd2b14af13c92ac6356e2117e91ffc2530cd97` | `8816db0820d35bfc396ce6b388472e445fb76346` |
| `6f878f10` (round-5 hunt head) | `a2181490bfb689f57fefa9743be5394a7e557456` | `52bd6787d5b1d0ebafba585b8090e832571aa6d0` |

```
$ for c in 0dedd832 d986f928 c37ae440 b3dd2b14 6f878f10 a2181490; do \
    git --no-pager diff "$c^" "$c" | git patch-id --stable; done
1d5eb253e1ff52b15810ace460275d05114c0c6e 0000000000000000000000000000000000000000
1d5eb253e1ff52b15810ace460275d05114c0c6e 0000000000000000000000000000000000000000
8816db0820d35bfc396ce6b388472e445fb76346 0000000000000000000000000000000000000000
8816db0820d35bfc396ce6b388472e445fb76346 0000000000000000000000000000000000000000
52bd6787d5b1d0ebafba585b8090e832571aa6d0 0000000000000000000000000000000000000000
52bd6787d5b1d0ebafba585b8090e832571aa6d0 0000000000000000000000000000000000000000
```

The three superseded revisions are named only in that table; `git cat-file -t` → `commit` for all
three, so the table still resolves, and `git merge-base --is-ancestor <c> HEAD` → exit 1 for all three,
which is why none of them appears in a `## Fixes` row. `git merge-base --is-ancestor <c> HEAD` → exit 0
for `d986f928`, `b3dd2b14`, `a2181490`, `e163ec21`, `4e7fef2c` and `97f9481e`.

## Attempt 3 re-verification and repair

Every acceptance check below was re-run from scratch in this worktree at branch `HEAD`
`e163ec2171bc964ecf9b821f5242672f5b7f152d`, not carried from an earlier transcript.

Two of the four reproduced green and needed no new change — `F-framework-judge-0-26` and
`F-framework-judge-1-13`, whose prose repairs live in `b3dd2b14` and were not disturbed by the second
rebase.

The other two were **red** when this attempt started, because the second rebase invalidated exactly
the pin they exist to correct. At `4e7fef2c` the `revision:` field named `0dedd832…`, which is not an
ancestor of `HEAD` and whose non-`.akrogon` tree differs from head's on `issues`, so the
`revision-fingerprint` proof was `failed` again:

```
$ git merge-base --is-ancestor 0dedd832361388f48928b764be2b51c6d0b679d8 HEAD ; echo $?
1
$ diff <(git ls-tree --full-tree 0dedd832 | grep -v $'\t\.akrogon$') \
       <(git ls-tree --full-tree 4e7fef2c | grep -v $'\t\.akrogon$')
10c10
< 040000 tree 505579b2827bcd51947c5feaa36972a27ede6390	issues
---
> 040000 tree 87169a04ebd6539210a9ef5f98ed1e91e128865f	issues
$ git --no-pager diff --name-only 0dedd832 4e7fef2c -- issues/
issues/.scripts/issue-master-liveness.ts
$ git merge-base main HEAD
97f9481eb31834b637a1dcd6d323b5b5d20361ef
```

So the recorded gate run again predated the code that would merge, and line 5's merge base was stale
a second time. The gate was re-run twice at branch head and `verification.md` repinned as
`e163ec2171bc964ecf9b821f5242672f5b7f152d`.

## Fixes

- [x] F-framework-judge-0-25 e163ec2171bc964ecf9b821f5242672f5b7f152d The gate was re-run at branch head, `cd issues/.scripts && bun run quality`, twice with `HEAD` at `4e7fef2c758993175cff86abf157e02a47927e2f` and a clean tree. Both runs are byte-identical — `diff run1.log run2.log` → no output, exit 0 — and both end `architecture` red with the recorded signature: `Quality command failed: {"step":"architecture","operation":"…/node_modules/.bin/dependency-cruiser","args":["--config","…/quality/dependency-cruiser.config.cjs","--output-type","json","--output-to","issues/run/quality/architecture/dependency-cruiser-report.json","--ignore-known",".dependency-cruiser-known-violations.json","…/issues/.scripts"],"cwd":"/home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows","status":1,"signal":null,"stdout":"","stderr":"\n  ERROR: Can't open '.dependency-cruiser-known-violations.json' for reading. Does it exist?\n…"}`, `error: script "quality" exited with code 1`. `architecture` is the only failing step and the green step counts reproduce `verification.md:14` line for line — `step=format targets=752`, `step=typecheck sourceFiles=745`, `step=lint resultFiles=745`, `step=test-self-unit selected=0/14 changedSources=0 completed=0`, `step=test-self-full selected=0/15 changedSources=0 completed=0`, `step=build completed=33 outputs=33`, `step=dead-code resolvedProjectAndEntryFiles=745`, `step=duplication sources=395`. `verification.md:3` is repinned `0dedd832…` → `4e7fef2c758993175cff86abf157e02a47927e2f`, the two `## Red runs` commit cells with it, and line 5's merge base corrected `05de8ad0…` → `97f9481eb31834b637a1dcd6d323b5b5d20361ef` (`git merge-base main HEAD` → that value). Line 26's two commands, which the record states are measured at its own `revision:` against the merge base on line 5, were re-run over the new range and both quoted outputs are the outputs of the run: `git --no-pager diff --name-only 97f9481e… 4e7fef2c… -- issues/.scripts/quality.ts .dependency-cruiser-known-violations.json .dependency-cruiser-softened-edge-census.json` → no output, `exit=0`, and the same range `-- . ':!.akrogon/'` → `.claude/docs/reference-index.md` alone, `exit=0`. Fingerprint probe reproducing `checkFingerprint` (`proof-rules.ts:216-235 at akrogon 2f34b72b960c7b7ac786f86e2b650aa566afaf5a`) over `codeTreeListing` (`proof-reader.ts:126-138 at akrogon 2f34b72b960c7b7ac786f86e2b650aa566afaf5a`), run after the repair commit: `a=$(git ls-tree --full-tree 4e7fef2c… | grep -v $'\t\.akrogon$'); b=$(git ls-tree --full-tree $(git rev-parse HEAD) | grep -v $'\t\.akrogon$'); [ "$a" = "$b" ]` → `FINGERPRINT MATCH at HEAD e163ec2171bc964ecf9b821f5242672f5b7f152d`, and `git merge-base --is-ancestor 4e7fef2c… HEAD` → `exit=0`. `grep -c 0dedd832 verification.md` → `0`; `grep -n 05de8ad0 verification.md` → no match. The two surviving `587b98de` references at lines 51 and 53 are the base-index blob comparisons round 6 excluded and they still resolve: `git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` returns `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times. The run's tracked build outputs under `issues/run/quality/` were restored with `git restore issues/run/quality/`; `git status --porcelain` → empty.
- [x] F-framework-judge-1-12 e163ec2171bc964ecf9b821f5242672f5b7f152d Two surfaces, and both hold at branch head. The pin is repaired under `F-framework-judge-0-25` above, following that finding's remedy rather than this one's: the on-branch patch-equivalent this finding proposed recording is unreachable in the current generation and would in any case leave the proof `failed`, since a commit predating `e5401989`'s successor has a different non-`.akrogon` tree from head's — measured this round as `issues=505579b2` against head's `issues=87169a04`. The false no-consumer premise is corrected in place and the correction was verified afresh at `HEAD`: `grep -c 'no seat has established a consumer' .akrogon/reference-index-rows/judge/round-4/repair.md` → `0`, and the correction paragraph names the consumer with every citation pinned to the revision at which its range is exact, `git -C /home/ivan/Work/infra/akrogon show <rev>:issues/.scripts/reconciler/<file> | sed -n '<start>p'` for each citation actually present in `round-4/repair.md` and this file → `step-table.ts:149-154 at e7ce93cd13ea72cc31aa530074fa23a1184b333d` ⇒ `  verification: {`, `proof-rules.ts:209-228 at e7ce93cd…` ⇒ `function checkFingerprint(`, `proof-rules.ts:216-235 at 2f34b72b960c7b7ac786f86e2b650aa566afaf5a` ⇒ `function checkFingerprint(`, `proof-reader.ts:126-138 at e7ce93cd…` and `at 2f34b72b…` ⇒ `export function codeTreeListing(context: ReconcilerContext, item: ItemRef, revision: string): string | undefined {`. The declaration itself resolves: `git -C /home/ivan/Work/infra/akrogon show e7ce93cd…:issues/.scripts/reconciler/step-table.ts | sed -n '149,154p'` → the `verification:` row carrying `proof: { kind: 'revision-fingerprint', path: '.akrogon/{slug}/verification.md', field: 'revision' }`. That is the consumer, unchanged by the rebase.
- [x] F-framework-judge-0-26 b3dd2b14af13c92ac6356e2117e91ffc2530cd97 Reproduces green at branch head; no new change was needed. The three universal reachability sentences in `round-{1,2,3}/verdict.md` `## Post-rebase revision mapping` are still absent: `grep -nE 'revisions? this file named is (now unreachable|reachable)|every revision this file named is now unreachable|none of the revisions this file named is reachable' round-{1,2,3}/verdict.md` → no match, `exit=1`. The bounded replacements are re-measured true at `HEAD` `e163ec21`, per row of each file's own mapping table rather than by the sentence's own list: for all 25 rows (round-1 6, round-2 7, round-3 12) the `Recorded here` and superseded cells give `git merge-base --is-ancestor <cell> HEAD` → `exit=1` and the `On-branch now` cell gives `exit=0` — `recorded_reachable(bad)=0 on_branch_unreachable(bad)=0` for each of the three files. The out-of-column revisions the text names as unaffected are all still ancestors: `git merge-base --is-ancestor <c> HEAD` → `exit=0` for `587b98de`, `05de8ad0`, `97f9481e` and `55deabad`, and `git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` → `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times, so the base-index comparisons still discriminate. The mapping tables' `On-branch now` column and the header identity fields were repinned for the second rebase by `db3372c8a1d6efc7b5288fdda374153022cb533b` under round 4; the bounded sentences this finding installed were not rewritten and are what the sweep above measures.
- [x] F-framework-judge-1-13 b3dd2b14af13c92ac6356e2117e91ffc2530cd97 Reproduces green at branch head; no new change was needed. `.akrogon/reference-index-rows/judge/round-1/repair.md` no longer carries the universal — `grep -c 'Every SHA this file names is reachable from the item branch' round-1/repair.md` → `0` — and the bounded statement in its place reads "Every checkbox below now names `760dd95ae7c1b0de159b3e43ea40c0a69092b4fe`, which is reachable from branch `HEAD`. The four superseded revisions are named only in this equivalence table". Both halves are measured true at `HEAD` by an exhaustive sweep over the file, not over the sentence's own list: `grep -oE '\b[0-9a-f]{8,40}\b' round-1/repair.md | sort -u`, filtered to `git cat-file -t` → `commit`, then `git merge-base --is-ancestor <sha> HEAD` on each → `exit=0` for `02fc5568`, `05de8ad0`, `363b4aad`, `45c517af`, `55deabad`, `587b98de`, `6a76733e`, `760dd95a`, `97f9481e`, `b3dd2b14` and their long forms; `exit=1` for `015ef442`, `077180ff`, `afd9dbe9`, `e5401989` — exactly the four the equivalence table names, and they appear in no `## Fixes` row. The mapping table itself was not touched by this finding. One unreachable SHA in that file sits outside this finding's surface and is reported under `## Open items not repaired this round`.

## Rejected findings

The five `reject` rows in the round-5 verdict route no repair and none was made. `F-framework-judge-0-27`,
`-28`, `-30` and `F-framework-judge-1-14` are `CHECKED` blocks the verdict upheld.
`F-framework-judge-0-29` is the one block whose `Result` the verdict does not uphold; the defect it
dismissed is repaired above under `F-framework-judge-1-13`. No hunter report was edited and no
rejected finding was erased.

## Regression check over the repair delta

`git --no-pager diff --name-only 4e7fef2c e163ec21` touches one file,
`.akrogon/reference-index-rows/verification.md`. `git --no-pager diff --name-only 4e7fef2c HEAD -- . ':!.akrogon/'`
→ no output, so no implementation path moved and the chunk contract's four verification commands plus
the two reachable index-reading hook tests are the reachable surface. All green at the repair commit:

```
$ V1 exactly-one-row proof                      @HEAD  counts 1 1 1  exit=0
$ V1 @ git show 587b98de:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 05de8ad0:.claude/docs/reference-index.md   exit=1
$ V1 @ git show 97f9481e:.claude/docs/reference-index.md   exit=1
$ V2 bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
      exit=0  {"base_ref":"97f9481eb31834b637a1dcd6d323b5b5d20361ef",
               "head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}
$ V3 anchored Purpose greps                     @HEAD  exit=0
$ V4 implementation pathset                     exit=0  (.claude/docs/reference-index.md alone)
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         Results: 30 passed, 0 failed
$ git status --porcelain                        (empty)
```

V1 stays red against all three base indexes, so the contract's row proof still discriminates. V2's
`base_ref` follows the moved merge base and still reports zero rows, which is the no-regression result
`chunk-01.md` `## Verification` names; row presence is proved by V1, not by V2.

This round edited `verification.md`, whose `revision:` field the reconciler's `revision-fingerprint`
rule reads, so the fingerprint was re-measured after the commit and passes — every path this round
changed is under `.akrogon/` and `codeTreeListing` excludes that subtree.

## Open items not repaired this round

1. Carried unchanged: the `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind
   `test-satellite-token-location-gate.ts`, and the missing
   `.dependency-cruiser-known-violations.json` baseline behind the red `quality.ts gate`
   `architecture` step. Both inherited; neither was filed as a finding.
2. `design.md:46` "four-column" and `design.md:56`'s negative-testing sentence still stand.
   `design.md` is creation-locked and both corrections are recorded at `verification.md:34-56`;
   round 6 repaired `F-framework-judge-0-33` on its read-first pointer remedy only. The amendment
   ruling required to change the locked file has still not been sought.
3. Not a round-5 finding and not repaired here, recorded so a hunter can file it against the right
   surface: `.akrogon/reference-index-rows/judge/round-1/repair.md` names `f596387b` as attempt 3's
   `re_verified_at`, and `git merge-base --is-ancestor f596387b HEAD` → `exit=1`, so that file carries
   a fifth unreachable revision outside its equivalence table. It is round-1's own identity surface,
   last re-verified by `1c872c81ffe01224fd190effac74704922e864b9`, not a surface `F-framework-judge-1-13`
   routes.
4. Also not a round-5 finding: `verification.md:24` states that
   `.dependency-cruiser-softened-edge-census.json` is "read at `quality.ts:216`".
   `grep -n 'softened-edge-census' issues/.scripts/quality.ts` → no match at `HEAD`, and
   `git --no-pager diff --stat 0dedd832 HEAD -- issues/.scripts/quality.ts` → no output, so the file
   is unchanged since the record was written and the citation was wrong when written. This attempt
   changed lines 3, 5, 9, 10 and 26 of that file only; line 24 is untouched and goes to the next hunt
   round.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
mutates no persistent lifecycle state.

spend: total=6396864 tokens (input=134, cache-write=225704, cache-read=6102546, output=68480), harness=Claude Code, source field `message.usage` summed over the 67 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/c44b4bea-21c7-4392-bbff-996061e5b386.jsonl`. `grep -c '"costUSD":'` on that transcript → `0`, so the harness records no USD figure for this session and none is reported. Model `claude-opus-5[1m]`, session `c44b4bea-21c7-4392-bbff-996061e5b386`, role=judge-repair-round-5, seat=framework-verifier-0, attempt 3, measured immediately before this artifact's commit. Attempt 2's figure was total=2222469 tokens on session `f11b46bc-f01f-4003-a0d9-fa0925ee0c79`.
