# Judge verdict — reference-index-rows — round 6

round: 6
code_sha: 19099d98560dac3365318c1b1e50bb98c6861a6d
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge base with `main`: `05de8ad095080108599b60980ac63814dea1e9e2`
seat: framework-verifier-0, role=judge-verdict-round-6, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C6`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C6`
findings: 9 — 4 accept, 0 reject, 5 confirmed

`code_sha` is branch HEAD before this seat's own commits. `git --no-pager diff --name-only 90d1a12d HEAD`
lists only `.akrogon/reference-index-rows/judge/reports/judge-{0,1}.md`, so no commit between the
round-5 repair commit and this code SHA touches code, docs or the index.

spend: total=3600987 tokens (input=88, cache-write=175073, cache-read=3392232, output=33594), harness=Claude Code, source field `message.usage` summed over the 44 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/f36ed491-78a8-4091-97d9-9aafbaeeb1d1.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `f36ed491-78a8-4091-97d9-9aafbaeeb1d1`, measured immediately before this artifact's commit.

## Randomly selected evidence line re-run

Selection was drawn over the nine finding ids in this round with
`printf '%s\n' <ids> | shuf -n1 --random-source=<(od -An -tu1 -N64 /dev/urandom)` → `F-framework-judge-1-16`.

Its evidence line claims `checkFingerprint` at `218-237` in the external checkout, the four
per-revision ranges `e7ce93cd 209-228`, `65a7b736 213-232`, `2f34b72b 216-235`, `1c55deab 218-237`,
the complete function at `209-228` in `e7ce93cd`, and the `.akrogon` exclusion in
`proof-reader.ts:124-138` at `e7ce93cd`. Re-run:

```
$ A=/home/ivan/Work/infra/akrogon; git -C $A rev-parse HEAD
f66d01b74138d93cf351532f437d2e80650fd841
$ git -C $A show d349243a:issues/.scripts/reconciler/proof-rules.ts | grep -n '^function checkFingerprint'
218:function checkFingerprint(
$ git -C $A show d349243a:issues/.scripts/reconciler/proof-rules.ts | awk 'NR>=218 && /^}/ {print "end="NR; exit}'
end=237
$ for r in e7ce93cd 65a7b736 2f34b72b 1c55deab; do s=$(git -C $A show $r:issues/.scripts/reconciler/proof-rules.ts | grep -n '^function checkFingerprint' | cut -d: -f1); e=$(git -C $A show $r:issues/.scripts/reconciler/proof-rules.ts | awk -v s="$s" 'NR>=s && /^}/ {print NR; exit}'); echo "$r start=$s end=$e"; done
e7ce93cd start=209 end=228
65a7b736 start=213 end=232
2f34b72b start=216 end=235
1c55deab start=218 end=237
$ git -C $A show e7ce93cd:issues/.scripts/reconciler/proof-rules.ts | sed -n '209p;228p'
function checkFingerprint(
}
$ git -C $A show e7ce93cd:issues/.scripts/reconciler/proof-reader.ts | sed -n '124,138p' | grep -n 'akrogon'
2:// the item artifacts under `.akrogon/` from the verification fingerprint.
13:    .filter((line) => line.length > 0 && !/\t\.akrogon$/.test(line))
$ git -C $A rev-parse e7ce93cd13ea72cc31aa530074fa23a1184b333d
e7ce93cd13ea72cc31aa530074fa23a1184b333d
```

Every value in the line reproduces. The block stands. The external repository head has moved twice
since the two hunters read it (`1c3a5386` for judge-0, `d349243a` for judge-1, `f66d01b7` now), which
is itself independent support for the finding the line backs.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-31 | accept | `verification.md:26` names `587b98de` as "its merge base" while line 5 of the same file, repaired by `c37ae440`, names `05de8ad0`, and the quoted seven-path output does not reproduce. The line is the attribution evidence for the item's only red gate step, so a merge reader following it cannot tell whether this branch moved gate configuration. Graded MEDIUM per the higher of the two seats, severity being a floor. I re-read the whole `## Attribution of the red step` section for wider consequences: lines 20-24 and the `quality.ts` line references all still reproduce, so the defect is bounded to line 26. | `git merge-base main HEAD` → `05de8ad095080108599b60980ac63814dea1e9e2`; `git --no-pager diff --name-only 587b98de HEAD \| wc -l` → `20`; same command filtered `grep -v '^\.akrogon/'` → `.claude/docs/reference-index.md` and `issues/.scripts/lifecycle/execution-policy.ts`, the second under the tree the sentence claims is untouched; `git --no-pager diff --name-only 05de8ad0 HEAD \| grep -v '^\.akrogon/'` → `.claude/docs/reference-index.md` alone. Section re-read: `git cat-file -t HEAD:.dependency-cruiser-known-violations.json` and `main:` both `fatal: path … does not exist`, `ls` → no such file, `git log --diff-filter=D --all` → `55deabad add issues`, `git branch -a --contains 55deabad` → contains `main`, `sed -n '199,220p' issues/.scripts/quality.ts` → `--ignore-known` at 201 and the baseline identity assertion at 212. |
| F-framework-judge-1-15 | accept | Same defect as `F-framework-judge-0-31`, filed independently against the same line with the same attribution to `bc151299`. Accepted on its own evidence; it routes to the same repair. Its proposed remedy — a targeted current-base gate-configuration check — is a valid narrower fix than judge-0's. | Same commands as the row above; both seats' quoted path counts reproduce at the revisions each names (`20` at `HEAD`, judge-1's `19` at `0dedd832`, which differs only by the two report commits landed since). |
| F-framework-judge-0-32 | accept | Three cross-repo citations carry no revision pin and all three now resolve to the wrong function, and the round-5 repair states as settled fact that pinning is impossible because the path is "outside this branch's history". That reason is false: `/home/ivan/Work/infra/akrogon` is a git repository, both files are tracked, and the shift is measurable per revision. The false premise is the persisting part — it tells the next reader not to repin. Verified at the akrogon head current at judgment time, which is a third revision beyond either hunter's read. | `git -C /home/ivan/Work/infra/akrogon rev-parse --is-inside-work-tree` → `true`; `rev-parse HEAD` → `f66d01b74138d93cf351532f437d2e80650fd841`; `grep -n '^function checkFingerprint' proof-rules.ts` → `218`, function ends `237`; `grep -n '^export function codeTreeListing' proof-reader.ts` → `130`; `sed -n '209p' proof-rules.ts` → `const verification: ProofVerdict = landed === undefined ? …`, inside `checkChunkCompletion`, not the function the paragraph describes; `grep -c 'proof-rules.ts:209-228'` → `1` in each of `round-4/repair.md` and `round-5/repair.md`; `grep -c 'unversioned external line number' round-5/repair.md` → `1`. Per-revision exactness confirmed under the random re-run above. |
| F-framework-judge-1-16 | accept | Same defect class as `F-framework-judge-0-32`, scoped to the `round-4/repair.md:89-91` citation. Its evidence line was this round's randomly selected re-run and reproduced in full. Its remedy pins `e7ce93cd13ea72cc31aa530074fa23a1184b333d`, at which `209-228` is exact; judge-0's remedy repins to the current range instead. Either satisfies the `Where` rule; repair picks one and applies it to all three citations. | The full re-run block above. Additionally `git -C /home/ivan/Work/infra/akrogon show 1c55deab:…/proof-reader.ts \| grep -n '^export function codeTreeListing'` → `126`, so `round-5/repair.md`'s `126-138` was exact at `1c55deab` and is stale now. |
| F-framework-judge-0-33 | accept | `design.md:46` calls the table "four-column" when it has three, and `design.md:56` discharges the mandatory standing negative-and-edge-case line with a claim round 1 proved false and `chunk-01.md` `## Verification` now contradicts outright. Rounds 4 and 5 deferred this for want of an established consumer; this round measures it and the answer does not clear the sentence. There is no mechanical consumer, but `chunk-01.md:9` `## Read first` names `design.md` as the locked scope and names no file carrying the retraction, so an instructed reader reaches the false text and never its correction. Accepted at LOW: the remedy inside this seat's authority is the read-first pointer, since applying the corrections to creation-locked `design.md` needs an amendment ruling not yet sought. | `grep -c 'four-column' design.md` → `1`; `grep -c 'satisfied by the drift audit itself' design.md` → `1`; `sed -n '23,24p' .claude/docs/reference-index.md` → `\| Path \| Purpose \| Related Docs \|` and `\|---\|---\|---\|`, three columns; `grep -c '^### Method rules\|^## Amendment' design.md` → `0` and `itemDecisions` at `/home/ivan/Work/infra/akrogon/issues/.scripts/reconciler/packet.ts:92-107` at akrogon `f66d01b74138d93cf351532f437d2e80650fd841` selects only `### Method rules` and `## Amendment*`, so nothing mechanical carries the wrong lines; `sed -n '9p' chunk-01.md` → `- .akrogon/reference-index-rows/{brief.md,design.md} — locked scope and decisions.`; `grep -c 'verification.md' chunk-01.md` → `0`. |
| F-framework-judge-0-34 | confirmed | The `revision-fingerprint` premise holds, and it still holds at this round's code SHA rather than only at the window end the block names. I reproduced `codeTreeListing`'s filter by hand against `19099d98` rather than replaying the seat's script. The block's `Result` is correctly bounded: it disclaims the unmeasured gate run at `verification.md:7-9` instead of asserting it, which is the bound the `CHECKED` rule requires. | `a=$(git ls-tree --full-tree 0dedd832… \| grep -v $'\t\.akrogon$'); b=$(git ls-tree --full-tree $(git rev-parse HEAD) \| grep -v $'\t\.akrogon$'); [ "$a" = "$b" ]` → `FINGERPRINT MATCH at HEAD 19099d98560dac3365318c1b1e50bb98c6861a6d`; `git merge-base --is-ancestor 0dedd832… HEAD` → `ancestor_exit=0`; `grep -n '^revision:' verification.md` → `3:revision: 0dedd832361388f48928b764be2b51c6d0b679d8`; rule declaration `grep -n 'revision-fingerprint' issues/.scripts/reconciler/step-table.ts` → `150` at akrogon `f66d01b74138d93cf351532f437d2e80650fd841`. |
| F-framework-judge-0-35 | confirmed | Both bounded-provenance repairs are exhaustively true, not true only of the lists they name. I re-ran the sweep independently rather than accepting the seat's script output: the commit-token counts, the zero-bad `Recorded here` reachability, and the exact two-commit unreachable set in `round-1/repair.md` all reproduce, and the old universal phrasing is gone from all three verdicts. | Commit-resolving tokens per file: `round-1/verdict.md` `20`, `round-2/verdict.md` `24`, `round-3/verdict.md` `32`; `Recorded here` cells `6`, `7`, `12`, `mapping_total=25 mapping_bad=0` with `git merge-base --is-ancestor <cell> HEAD` non-zero for every cell; `git merge-base --is-ancestor 587b98de HEAD` → `0` and `55deabad` → `0`, the two out-of-column revisions the replacement text names as unaffected; `grep -nE 'revisions? this file named is (now unreachable\|reachable)…' round-{1,2,3}/verdict.md` → `grep_exit=1`; sweep over `round-1/repair.md` → exactly `UNREACHABLE 015ef442` and `UNREACHABLE 077180ff`; `sed -n '52p' round-1/repair.md` → the bounded sentence. |
| F-framework-judge-0-36 | confirmed | The window changed nothing outside the item folder and the contract set is still green and still discriminating. I extended the check past the block's window end to this round's code SHA and the answer is unchanged. | `git --no-pager diff --name-only 4d01aaef 90d1a12d -- . ':!.akrogon/'` → empty; `git --no-pager diff --name-only 90d1a12d HEAD -- . ':!.akrogon/'` → empty, the two commits in that span being the hunters' own reports; V1 at `HEAD` counts `1,1,1` exit 0 and exit 1 against both `git show 587b98de:` and `git show 05de8ad0:` base indexes; V2 → `{"base_ref":"05de8ad095080108599b60980ac63814dea1e9e2","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}` exit 0; V3 exit 0; V4 exit 0; `bun .claude/hooks/tests/test-extension-selection-flow.ts` → `6 passed, 0 failed`; `bun .claude/hooks/tests/test-merge-docs-scripts.ts` → `30 passed, 0 failed`; `git status --porcelain` → empty. |
| F-framework-judge-1-17 | confirmed | The four round-5 repairs work in substance and all seven done-criteria still hold. The block's own required random re-run and its mapping and contract probes reproduce under my independent run. Its `Result` correctly separates proof-text defects from implementation regressions, which matches what I measured: no implementation path moved this round. | Mapping row counts `6`, `7`, `12` with `mapping_ok=25 mapping_bad=0`; `587b98de` and `55deabad` both `ancestor_exit=0`; fingerprint `MATCH` with `revision_ancestor_exit=0` and `merge_base=05de8ad0…`; V1 `1,1,1` exit 0 at head against `0,0,0` exit 1 at both base indexes; V2 `"rows": []`; V3 and V4 exit 0 with `.claude/docs/reference-index.md` the sole implementation path. |

## Verification coverage against changed surfaces

The delta this round covers, `4d01aaef200cacad7bc7f800f3f8d7c274c0be32..19099d98560dac3365318c1b1e50bb98c6861a6d`,
touches no path outside `.akrogon/reference-index-rows/`. The only implementation surface the item
ever changed, `.claude/docs/reference-index.md`, is unchanged since the round-1 repair and its four
contract commands are re-run green above, with both discriminating commands red against both base
indexes. Both reachable index-reading hook tests pass. No changed surface is unverified.

## Reference index and documentation ruling

Not a clean verdict, so the final duty's docs-and-index gate does not gate a release this round. The
index check was still run as part of contract verification:
`bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` returns
`"rows": []` with `base_ref` `05de8ad095080108599b60980ac63814dea1e9e2`, so the script reports no
changed indexed path between the merge base and head and there is no row to repair and no ambiguous
row to rule on. `config.yaml` declares `grounding.index` and the script is present, so the scripted
path applied and no manual drift check was substituted. No documentation update is called for by this
round: every accepted finding is a defect in this item's own committed proof text under
`.akrogon/reference-index-rows/`, and none of them moves an agent- or user-facing contract,
convention, routing rule, schema, guide, subroutine, or an indexed file's linked docs.

## Open verification gaps carried forward

1. The `js-yaml@5.4.1` Bun auto-install `SyntaxError` behind `test-satellite-token-location-gate.ts`
   and the missing `.dependency-cruiser-known-violations.json` baseline behind the red
   `quality.ts gate` `architecture` step. Both are inherited, both reproduce, neither is filed as a
   finding. Carried unchanged from round 5.
2. `verification.md:7-9` records a `quality.ts gate` run at `0dedd832` that only the seat which ran it
   has reproduced. A hunting seat cannot reproduce it without writing tracked artifacts under
   `issues/run/quality/`, which voids a hunter's review, so the item's only gate evidence still rests
   on a single unrepeated run. Raised by judge-0's `C6` verification line as an unproven concern; it
   goes to the next round as a premise to measure, not as a finding.
3. `design.md`'s two creation-locked corrections still require an amendment ruling that has not been
   sought. `F-framework-judge-0-33` is accepted on its second, smaller remedy only; the amendment
   route stays open.

## Routing

Accept rows route to repair at `.akrogon/reference-index-rows/judge/round-6/repair.md`:
`F-framework-judge-0-31` with `F-framework-judge-1-15` as one fix, `F-framework-judge-0-32` with
`F-framework-judge-1-16` as one fix, and `F-framework-judge-0-33`. Confirmed rows route no repair. No
finding was rejected this round. No accepted finding was repaired during this verdict step, no hunter
report was edited, and no lifecycle state was merged or mutated.
