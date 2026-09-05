# Judge verdict — reference-index-rows — round 4

round: 4
code_sha: f49a7926268d97c1792d1f49389ca203b718abec
merge_base: 05de8ad095080108599b60980ac63814dea1e9e2
last_code_commit: e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-verdict-round-4, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C4`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C4`

spend: total=5713655 tokens (input=122, cache-write=204349, cache-read=5475490, output=33694), harness=Claude Code, source field `message.usage` summed over the 61 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/bfed8394-e390-4388-9cf0-9f69d04a658b.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `bfed8394-e390-4388-9cf0-9f69d04a658b`, role=judge-verdict-round-4, seat=framework-verifier-0, attempt 1, measured immediately before this verdict's commit.

## Finding ids

Ids are used below exactly as the hunter reports name them: judge-0 files `F-framework-judge-0-19`
through `-24`, judge-1 files `F-framework-judge-1-9` through `-11`. Nine blocks: four defect blocks
and five `CHECKED` blocks.

## Disposition of `CHECKED` blocks in this table

The round-3 convention is kept and is stated again so the table is readable alone. A `CHECKED` block
that survives verification takes `reject` in the routing column, and its reason records that the
check is upheld and routes no repair. `reject` here means "no repair action", never "the check is
false". `judge-proofs.ts` `repairStatus` requires a `- [x] <id> <40-hex commit>` line in the round's
`## Fixes` for every `accept` id, so marking a confirmed premise `accept` would cost a boilerplate
repair commit that fixes nothing. Each `reject` row below carries my own re-run of that block's
evidence.

## Randomly re-run evidence line

Selection was mechanical over the nine filed blocks, using kernel entropy as the random source:

```
$ printf '%s\n' F-framework-judge-0-19 F-framework-judge-0-20 F-framework-judge-0-21 \
    F-framework-judge-0-22 F-framework-judge-0-23 F-framework-judge-0-24 \
    F-framework-judge-1-9 F-framework-judge-1-10 F-framework-judge-1-11 \
  | shuf -n 1 --random-source=<(head -c 4096 /dev/urandom)
F-framework-judge-0-24
```

Re-ran every evidence item of `F-framework-judge-0-24` in this worktree at `f49a7926`:

```
$ git --no-pager diff --name-only a6aed9a0 dad00299 -- . ':!.akrogon/'
(no output)
$ git --no-pager log --oneline "$(git merge-base main HEAD)"..HEAD -- issues/.scripts/lifecycle/execution-policy.ts
(no output)
$ git --no-pager log --oneline 29693ce8..HEAD -- issues/.scripts/lifecycle/execution-policy.ts
05de8ad0 docs: drop the stale pass-context comment; dispatch prompts carry the packet inline
$ git --no-pager show --stat 05de8ad0 -- issues/.scripts/lifecycle/execution-policy.ts
 issues/.scripts/lifecycle/execution-policy.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
   (the hunk is one comment line rewritten; no statement changed)
$ git --no-pager diff --name-only "$(git merge-base main HEAD)" HEAD
.akrogon/reference-index-rows/{brief.md,chunk-01.md,design.md,judge/reports/judge-0.md,
  judge/reports/judge-1.md,judge/round-1/repair.md,judge/round-1/verdict.md,
  judge/round-2/repair.md,judge/round-2/verdict.md,judge/round-3/verdict.md,qa/chunk-01.md,
  questions/…,rulings/…,verification.md}  and  .claude/docs/reference-index.md
$ bun .claude/hooks/tests/test-extension-selection-flow.ts   → Results: 6 passed, 0 failed
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts         → Results: 30 passed, 0 failed
```

Every item reproduces. The block is not voided.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-19 | accept | Confirmed, and the mechanism is exactly as filed. The `F-J3` block files two different scripts: its `Evidence` sweep lists unregistered rows with no exemption, while its `Fix and acceptance` script — the one that decides red or green — exempts a row matching `/not chained\|documented preload\|not package-script chained/`. `test-lock-ownership.ts:659` carries "when run with its documented preload command", so the filed acceptance exempts it by construction. Attempt 1 named "The finding's sweep script" and quoted that script's own red-before and green-after messages, and both reproduce item for item. `round-1/repair.md:46` therefore records a sound acceptance as non-reproducing, on the committed proof a later verifier reads to judge whether the round-1 repair landed, and it points that reader at `:659`, an inherited row outside the chunk's owned write path. It also reads against `F-framework-judge-0-11`, which the round-2 verdict accepted. Severity floor respected: I re-read the whole bullet and the widening is that the same sentence is asserted a second time in the commit message of `de7c43d3`, which the repair cannot rewrite; the repair fixes the artifact and the verdict record carries the correction for the message. | Filed `F-J3` acceptance script re-run by me at `f49a7926`: `bad=0`, `ok: every unregistered indexed test row carries the qualifier`, `exit=0`; the same script against `git show afd9dbe9:.claude/docs/reference-index.md`: `bad=3` naming exactly `test-satellite-token-output-contract.ts`, `test-satellite-token-location-gate.ts`, `test-satellite-token-edge-registration.ts`, `exit=1`. The variant attempt 2 re-ran (exemption dropped): `total_indexed_test_rows=50 unregistered=4`, `.claude/hooks/tests/test-lock-ownership.ts`, `lacking=1`, `exit=1`. `grep -nF '\| \`.claude/hooks/tests/test-lock-ownership.ts\` \|' .claude/docs/reference-index.md` → `659:… when run with its documented preload command. …`. Attempt-1 text read directly from history: `git show a7cc7edd:.akrogon/reference-index-rows/judge/round-1/repair.md` line 18 says "The finding's sweep script … Red before, at `015ef442`: `3 unregistered indexed test rows lack the qualifier` … Green after, at `077180ff`: `ok: …`", which is the filed acceptance script's output, not the unscoped sweep's. `afd9dbe9` ≡ `015ef442` by `git patch-id --stable` (`a10114282492809b0d4bc227a98da92362dc9dd2` both). Content hash of the file judged: `git show dad00299:.akrogon/reference-index-rows/judge/round-1/repair.md \| sha256sum` → `822343be2b2f3de745038829940f65e1d7cda822cb7f9156e9448176195f8573`, matching the hunter's pin. |
| F-framework-judge-0-20 | accept | Confirmed. `round-1/repair.md:80` is the one bullet whose stated purpose is correcting a wrong number, and its replacement number is wrong. The bullet's conclusion — that no index consumer reads the Purpose column — is separately sound and is not disturbed; only the count moves. Attribution as filed: the line was introduced in this window by `de7c43d3`, and the same command returning `20` was already on record in `F-framework-judge-0-13` one round earlier. | `grep -rln 'reference-index' .claude/hooks issues/.scripts package.json \| wc -l` → `20`, run by me at `f49a7926`. Cross-checked against the tracked tree at two revisions: `git grep -l 'reference-index' HEAD -- .claude/hooks issues/.scripts package.json \| wc -l` → `20` and the same at `611c43cd` → `20`. `sed -n '80p' … \| grep -oE 'lists [0-9]+ paths'` → `lists 21 paths`. |
| F-framework-judge-0-21 | accept | Confirmed, and I am widening it. As filed, `round-1/repair.md:7` keeps `merge_base: 587b98de` while the same commit repinned `pre_repair_head`, `repair_commit` and `re_verified_at` on the stated grounds that the rebase invalidated them, and the sibling `round-2/repair.md:7` was corrected to `05de8ad0` in the same window, so two repair proofs on one branch state different merge bases. Re-reading the named field across every committed artifact shows the defect is wider than one line: `round-1/verdict.md:5` and `round-2/verdict.md:5` also carry `merge_base: 587b98de`, and their `code_sha` values `3c628bc8` and `f579310f` are not ancestors of `HEAD`. The severity floor rule applies — the reviewer described a narrower version — so the accepted repair scope is every stale post-rebase identity field in this item's committed judge artifacts, not `round-1/repair.md:7` alone. Bounded correctly by the hunter on one point I confirm: the `587b98de` base-index comparisons in the bodies stay as they are, because main did not touch the index while advancing. | `sed -n '7p' .akrogon/reference-index-rows/judge/round-1/repair.md` → `merge_base: 587b98de829152fa9d83c3fe458f8f9bc3c57859`; `git merge-base main HEAD` → `05de8ad095080108599b60980ac63814dea1e9e2`; `git merge-base main a7cc7edd` → `05de8ad0…`. `grep -n '^merge_base:' round-{1,2}/repair.md` → `587b98de…` and `05de8ad0…`. `git --no-pager blame -L 7,7` → `a7cc7edd4`, so the line is inherited and what is charged is leaving it. Blob identity that keeps the body comparisons valid: `git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… main:…` → `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` three times. Widening measured by me: `grep -n '^code_sha:\|^merge_base:' judge/round-*/verdict.md` → `round-1/verdict.md:4 3c628bc8…`, `:5 587b98de…`, `round-2/verdict.md:4 f579310f…`, `:5 587b98de…`, `round-3/verdict.md:4 c934a85e…`, `:5 587b98de…`; `git merge-base --is-ancestor` against `HEAD` → exit 1 for `3c628bc8`, `f579310f` and `c934a85e`. |
| F-framework-judge-0-22 | reject | No repair action; the `CHECKED` block is upheld. The premise every artifact in this window rests on — that moving the merge base from `587b98de` to `05de8ad0` leaves the four `## Verification` commands green and leaves the two discriminating ones red against the unfixed index — reproduces item for item under my own runs. The `Result` is correctly bounded to commands run in this worktree at this revision and makes no delivery or execution claim beyond them. | All four commands re-run by me at `f49a7926`: V1 row proof `@HEAD` counts `1 1 1`, `exit=0`; `@587b98de` counts `0 0 0`, `exit=1`; `@05de8ad0` counts `0 0 0`, `exit=1`. V2 `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` → `{"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`, `exit=0`. V3 anchored Purpose greps `@HEAD exit=0`, `@587b98de exit=1`. V4 pathset prints `.claude/docs/reference-index.md` alone, `exit=0`. `git --no-pager diff --check "$(git merge-base main HEAD)" HEAD` → `exit=0`; `git status --porcelain` → empty. |
| F-framework-judge-0-23 | reject | No repair action; the `CHECKED` block is upheld. The QA repin lands on a branch-reachable commit, the finding's own acceptance probe still discriminates, and the pin resolves uniquely because `chunk-01.md` has not changed since `02ff389d`. The one wording residual the block records and declines to file — `qa/chunk-01.md:9` calling `33fbf061` "the on-branch commit carrying this report" when `b67d8e84` edited the report again — I re-read and agree is not a proven problem: the pin's stated job is naming a `chunk-01.md` revision and it does that correctly. | Probe re-run by me at `f49a7926`: `pin 33fbf061646db0daf9c58d80f196956344f419a1`, `pinned-blob 20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `head-blob 20e80e345b4cabb76ea4660b96f6203bcc0e6024` MATCH, `pin_ancestor_exit=0`; `git merge-base --is-ancestor db7c1c59 HEAD` → `exit=1` (the pin the rebase broke). `git --no-pager log --oneline -- .akrogon/reference-index-rows/chunk-01.md` → `02ff389d e5401989 230d5259 a7d519cc`. Content hash of the pinned artifact: `git show dad00299:.akrogon/reference-index-rows/qa/chunk-01.md \| sha256sum` → `c360662f2735bfc8a7914c399003b085dadab564bf318d3ed63b54c48e055cfb`, matching the hunter's pin. |
| F-framework-judge-0-24 | reject | No repair action; the `CHECKED` block is upheld. This is the block drawn for the mandatory random evidence re-run this round, and every item of its evidence reproduces, including the two index-consumer hook tests. The collateral answer for round 4 is `no`: the window changes no path outside the item folder, and `issues/.scripts/lifecycle/execution-policy.ts` is inherited from the advanced merge base `05de8ad0` and is a comment-only change, not branch work. | See `## Randomly re-run evidence line` above for the full transcript, run by me at `f49a7926`. |
| F-framework-judge-1-9 | accept | Confirmed. `round-3/verdict.md` states its `code_sha`, merge base, last code commit and checkpoint terminal at pre-rebase revisions, none of which is an ancestor of the current branch, so its branch-provenance account and checkpoint chain are stale even though every substantive disposition it recorded remains valid. This is the same defect class as `F-framework-judge-0-21` on a different artifact and is routed to the same repair; the widened scope recorded under that row covers `round-1/verdict.md` and `round-2/verdict.md` as well. Constraint on the repair, added here: correct the identity fields and add the on-branch mapping only — no round-3 disposition, reason or evidence text moves. | Run by me at `f49a7926`: `git rev-parse 611c43cd^` → `910fc0793651487ea58941e31fe4a201fef53764`, against the file's `code_sha: c934a85efeaebb662625d8f059eae1e917108fbc`; `git merge-base c934a85e 611c43cd` → `587b98de…` only. `git --no-pager log -1 --format='%H %s' -- .claude/` → `e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb`, not the filed `077180ff`. `git merge-base --is-ancestor <c> HEAD` → exit 1 for `c934a85e`, `077180ff` and `29693ce8`. Patch-id equivalences all reproduce: `c934a85e`≡`910fc079` (`b01183f7005d0726e3cc90a739d2fa4738c64419`), `077180ff`≡`e5401989` (`f52d69c69abb9988145192b5466b6ca367fade46`), `29693ce8`≡`a6aed9a0` (`7e9a807029760fb80233f8e85ad942e601f5d057`). |
| F-framework-judge-1-10 | reject | No repair action; the `CHECKED` block is upheld. The repaired QA pin is branch-reachable and resolves the same `chunk-01.md` blob as `HEAD`, and the completion checkpoint is byte-identical across the prior terminal revision, its on-branch patch-equivalent, and the current terminal revision, so the carry-over survived the rebase unchanged. | Run by me at `f49a7926`: `pin=33fbf061…`, `pin_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `head_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `qa_pin_ancestor_exit=0`. `git rev-parse <r>:.akrogon/reference-index-rows/chunk-01.md` → `20e80e345b4cabb76ea4660b96f6203bcc0e6024` at each of `29693ce8`, `a6aed9a0` and `dad00299`; `git diff --quiet 29693ce8 dad00299 -- .akrogon/reference-index-rows/chunk-01.md` → `exit=0`; `git merge-base --is-ancestor a6aed9a0 dad00299` → `exit=0`. Checkpoint content hash `d2ee2743b81c19d9df50c7c4d7b66eab2dcd5233097ee96cbb807049579e7b23` matches the hunter's pin. |
| F-framework-judge-1-11 | reject | No repair action; the `CHECKED` block is upheld, and I extended it rather than accepting its `Result` as stated. The block's own evidence is cardinality and anchored greps, which establish the row text; its `Result` asserts all seven done-criteria remain met, and criteria 4 and 5 are claims about the text matching the code, so I re-read both sources instead of inferring it from the greps. They match. The location-gate test's `2 passed, 3 failed` is the inherited `js-yaml@5.4.1` Bun auto-install defect, unchanged by this branch, and stays an open gap rather than a finding. | Row probe run by me at `f49a7926`: current `1 1 1` `exit=0`; against `git show 587b98de:.claude/docs/reference-index.md` `0 0 0` `exit=1`; against a mutated index with the first row duplicated `2 1 1` `exit=1`. Anchored Purpose pair `@HEAD exit=0`, `@587b98de exit=1`. Pathset prints `.claude/docs/reference-index.md` alone, `exit=0`. Drift audit `base_ref 05de8ad0…`, `"rows": []`, `"unscriptable_reasons": []`, `exit=0`. Sources re-read by me: `verify-satellite-tokens.mjs:21-27` calls `assertSameFileIdentity(tokensPath, canonicalPath)` before `readFile` and `loadSatelliteTokens`, and `:14-19` resolves both paths through `realpath` and throws `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE`; `verification-gates.json:11` passes `"--canonical-path", "${output_path}/05-design-system/tokens.yaml"`, byte-identical to the anchor string in the `:92` row. Tests: `test-satellite-token-output-contract.ts` → `6 passed, 0 failed`; `test-satellite-token-edge-registration.ts` → `3 passed, 0 failed`; `test-satellite-token-location-gate.ts` → `2 passed, 3 failed` on `SyntaxError: Missing 'default' export in module '…/js-yaml@5.4.1@@@1/dist/js-yaml.mjs'`. Consumers: `6 passed, 0 failed` and `30 passed, 0 failed`. |

## Repair routing

Four findings are accepted and route to repair, so this round does not end the stage and no clean
verdict is issued. Three of the four — `F-framework-judge-0-21`, `F-framework-judge-1-9` and the
widened scope recorded under `-21` — are one defect class on four artifacts and should be repaired
together.

## Final duty

Run in this worktree, on `worktree-reference-index-rows`, before this verdict's commit.

### Reference index

`issues/config.yaml:5-13` declares `grounding.index: .claude/docs/reference-index.md` and the repo
carries `issues/.scripts/audit-reference-index-drift.ts`, so the script path applies.

```
$ bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
{
  "base_ref": "05de8ad095080108599b60980ac63814dea1e9e2",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
exit=0
```

Zero rows, so there is nothing to inline-repair by row key and no ambiguous row to rule on. Because
`F-J1` established in round 1 that this audit cannot discriminate for this item, I did not stop at
the empty array and ran the drift check by hand as well. The only changed path inside
`grounding.indexed_scopes` between the merge base and the head is
`.claude/docs/reference-index.md` itself:

```
$ git --no-pager diff --name-status "$(git merge-base main HEAD)" HEAD -- \
    .claude/docs/ .claude/skills/ .claude/workflow/ .claude/hooks/ .claude/schemas/ .claude/shared/
M	.claude/docs/reference-index.md
$ grep -nF '| `.claude/docs/reference-index.md`' .claude/docs/reference-index.md
442:| `.claude/docs/reference-index.md` | Lookup map from framework files to purposes and related docs. | `---` |
```

That path carries exactly one row, its Purpose is still true after the change, and its Related cell
is `---`, so no linked doc is put at risk. No index edit was made by this seat.

### Documentation

Skipped, and the reason is measured rather than assumed. The change is a documentation repair inside
the index itself; it moves no contract, convention, routing rule, schema, guide or subroutine, and it
records behaviour that already shipped. The two rewritten Purpose cells describe
`verify-satellite-tokens.mjs` and `verification-gates.json`, and no other document describes them:

```
$ grep -rln 'verify-satellite-tokens\|SATELLITE_TOKEN_PATH_DIVERGENCE\|satellite-tokens-schema' \
    .claude/docs .claude/workflow README.md
.claude/docs/reference-index.md
$ ls docs
(no such directory)
$ grep -rn 'satellite' README.md
(no output)
```

No passage outside the index is made untrue, so no documentation commit is warranted and none was
made.

### Commits between the code SHA and this verdict

The code SHA ruled on is branch HEAD before this seat's commits,
`f49a7926268d97c1792d1f49389ca203b718abec`. The last commit touching a non-item path is
`e5401989cf95e0450b91fdf1e3c4b8ca9440ccdb`, and every commit after it writes only
`.akrogon/reference-index-rows/`:

```
$ git --no-pager diff --name-only e5401989 HEAD -- . ':!.akrogon/reference-index-rows/'
(no output)
$ git --no-pager log --name-only --format='%H %s' e5401989..HEAD
f49a7926 docs(reference-index-rows): add judge-1 round 4 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
4ceeea6a docs(reference-index-rows): judge hunt round 4 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
dad00299 docs(reference-index-rows): judge repair round 2 attempt 3 post-rebase re-verification
  .akrogon/reference-index-rows/judge/round-2/repair.md
b67d8e84 repair(reference-index-rows): repin QA report to an on-branch revision after rebase
  .akrogon/reference-index-rows/qa/chunk-01.md
de7c43d3 docs(reference-index-rows): judge repair round 1 attempt 2 re-verification
  .akrogon/reference-index-rows/judge/round-1/repair.md
611c43cd docs(reference-index-rows): judge verdict round 3
  .akrogon/reference-index-rows/judge/round-3/verdict.md
910fc079 docs(reference-index-rows): judge hunt round 3 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
35fc7b84 docs(reference-index-rows): add judge-1 round 3 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
a6aed9a0 Record accepted no-change checks in the repair proof
  .akrogon/reference-index-rows/judge/round-2/repair.md
8da087f2 docs(reference-index-rows): judge repair round 2 attempt 2 re-verification
  .akrogon/reference-index-rows/judge/round-2/repair.md
a3fee587 docs(reference-index-rows): judge repair round 2
  .akrogon/reference-index-rows/judge/round-2/repair.md
33fbf061 repair(reference-index-rows): pin QA report to the repaired verification set
  .akrogon/reference-index-rows/qa/chunk-01.md
02ff389d repair(reference-index-rows): checkpoint proof cell and creation-locked design corrections
  .akrogon/reference-index-rows/chunk-01.md
  .akrogon/reference-index-rows/verification.md
e7ebe157 docs(reference-index-rows): judge verdict round 2
  .akrogon/reference-index-rows/judge/round-2/verdict.md
1a8ea1ea docs(reference-index-rows): add judge-1 round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
ddfc62f4 docs(reference-index-rows): judge hunt round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
a7cc7edd docs(reference-index-rows): judge repair round 1
  .akrogon/reference-index-rows/judge/round-1/repair.md
```

No code commit exists after the code SHA, so no further hunt is owed on that ground. The only commit
this seat makes is this verdict artifact under `.akrogon/reference-index-rows/judge/round-4/`.
`git status --porcelain` was empty before it, `.evidence/` being gitignored. No hunter report was
edited by this seat.

## Verification coverage and unresolved gaps

The changed implementation surface is still one file and five row edits, and it has not moved since
`e5401989`. I re-measured that surface here rather than carrying round 3's result: the three test
rows and both Purpose cells by the row and anchored-grep probes against `HEAD`, `587b98de` and
`05de8ad0`, the duplicate half of A6 by a mutated index, the implementation pathset by the merge-base
diff, both Purpose cells against the code they describe by reading `verify-satellite-tokens.mjs` and
`verification-gates.json`, and the two index consumers by their hook tests. I executed rather than
traced everywhere the path could be run; nothing this round required a static-only reading.

Round 4's window contains no code change, so the review surface was the committed proof artifacts.
All nine blocks reproduce, and the content hashes each hunter pinned match what is in the tree.

Four gaps stay open.

1. **The location-gate test does not pass in this worktree.** `bun .claude/hooks/tests/test-satellite-token-location-gate.ts`
   → `2 passed, 3 failed` on `SyntaxError: Missing 'default' export in module
   '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.1@@@1/dist/js-yaml.mjs'`, thrown before the
   verifier runs, while the repo pins major 4. Inherited, unchanged by this branch, and unchanged
   this round.
2. **The `quality.ts gate` `architecture` step is red.** The `.dependency-cruiser-known-violations.json`
   baseline is absent from `main` and from `HEAD`, so the step is red for any checkout in this
   worktree. Attribution and commands are recorded at
   `.akrogon/reference-index-rows/verification.md:16-28`. Inherited and unchanged this round.
3. **`verification.md:3` pins a pre-rebase revision.** It reads
   `revision: 2da00b8596b4fc0d5ae72628f0acc7aaef4a2ecd`, which `git merge-base --is-ancestor` reports
   is not on the branch. judge-0 raised this on its `Verification:` line as an unproven concern and
   filed nothing because it could not establish a consumer. It is the same defect class as the two
   accepted staleness findings; I did not fold it into them because no seat has measured it, so it
   goes to the next round as a premise to measure rather than into this table.
4. **Round-1 and round-2 verdict headers were not audited by either seat this round.** I measured
   them while widening `F-framework-judge-0-21` and both carry stale identity fields. They are
   covered by that finding's accepted scope, but no hunter has reviewed those two files' bodies since
   the rebase, so their body claims remain unverified against the current graph.
