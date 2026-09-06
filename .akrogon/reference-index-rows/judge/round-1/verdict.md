# Judge verdict — reference-index-rows — round 1

round: 1
code_sha: 59e163f15c4a7c1ec18f8c2570d716b027c1c9c6
merge_base: 97f9481eb31834b637a1dcd6d323b5b5d20361ef
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-verdict-round-1, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md`, `.akrogon/reference-index-rows/judge/reports/judge-1.md`

spend: total=4059469 tokens (input=96, cache-write=194971, cache-read=3821094, output=43308), harness=Claude Code, source field `message.usage` summed over the 48 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/1e01b1ee-af0d-48f0-80d5-fc312d334438.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `1e01b1ee-af0d-48f0-80d5-fc312d334438`, role=judge-verdict-round-1, seat=framework-verifier-0, attempt 1, measured immediately before the verdict commit.

## Finding id disambiguation

Both hunters used the prefix `F-J` and both numbered from 1, so `F-J1` and `F-J2` each name two
different findings. The table qualifies every id with its report file: `judge-0/F-Jn` and
`judge-1/F-Jn`. This is a reporting collision to fix in a later round, not a finding against the
implementation.

## Randomly re-run evidence line

Selection was mechanical over the nine filed blocks:
`bun -e 'const ids=[...9 ids...]; const i=Math.floor(Math.random()*ids.length); ...'` →
`RANDOM_PICK_INDEX=6 ID=judge0/F-J7`.

Re-ran all three evidence items of `judge-0/F-J7`:

```
=== E1 ===
$ git --no-pager diff --name-status --find-renames 587b98de worktree-reference-index-rows -- .claude/
M	.claude/docs/reference-index.md
exit=0
=== E2 ===
$ test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'
exit=0
=== E3 (classifier reachability, parseReferenceIndexRows over base and head index) ===
base firstSameParentFileRow= .claude/hooks/tests/test-blueprint-checkpoint-cadence.ts totalRows= 653
head firstSameParentFileRow= .claude/hooks/tests/test-blueprint-checkpoint-cadence.ts totalRows= 656
```

The line reproduces exactly, including the claim that `findSiblingPrecedent` returns the same row for
parent `.claude/hooks/tests/` before and after the insertion. No block is voided for
non-reproducing evidence.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-judge-0-J1 | accept | The acceptance audit cannot discriminate for this item, so brief done-criterion 6, chunk acceptance A6 and the `design.md:56` negative-test discharge all rest on a false premise. `rowForChange` (`issues/.scripts/reference-index-change-classifier.ts:129-152`) returns `null` for every `modified` entry, and the only in-scope merge-base..HEAD entry is `.claude/docs/reference-index.md` itself, which is `M`. The three test files entered the tree in `55deabad`, an ancestor of the merge base, so they never appear in the branch diff. The second half of the `design.md:56` claim is false in general too: no classifier path emits a row for a spurious index entry unless the file was deleted in the same range. | Own discriminating probe, calling `auditReferenceIndexDriftFromInputs` with the **unfixed base** index and the real diff entries: `base index contains rows: test-satellite-token-output-contract.ts=false test-satellite-token-location-gate.ts=false test-satellite-token-edge-registration.ts=false` then `AUDIT(base index, real diff entries) -> {"base_ref":"587b98de","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`. Same `rows: []` as the live run. `git --no-pager diff --name-status --find-renames 587b98de HEAD -- .claude/docs/ .claude/skills/ .claude/workflow/ .claude/hooks/` → `M	.claude/docs/reference-index.md`, one line. Attribution reproduces: `git --no-pager blame -L 56,56 -- .akrogon/reference-index-rows/design.md` → `0d30ec960`. |
| F-judge-0-J2 | accept | The chunk's weakest-first premise records the vacuous audit as `checked` and as the source of truth for row drift. The quoted output cannot establish the premise, and this is the exact claim the QA report leans on first, so a successor re-uses the audit as drift proof and gets the same uninformative green. | Carried sentence at `.akrogon/reference-index-rows/chunk-01.md:58`, verbatim: "The merge-base audit is the source of truth for row drift: checked; it reports base `587b98de` and `\"rows\": []`." Read against the judge-0/F-J1 probe above. `sha256sum .akrogon/reference-index-rows/chunk-01.md` → `ab40e34f559a001a3684d07c07e324ac00ef270c2f8281140d0c231d7224998d`, byte-identical to `git show e2c22ad9:.akrogon/reference-index-rows/chunk-01.md \| sha256sum`. Attribution: `git --no-pager blame -L 58,58` → `2da00b859`. `.akrogon/reference-index-rows/qa/chunk-01.md:11` → `\| Reference-index drift audit \| PASS \| ``rows: []`` \|`. |
| F-judge-0-J3 | accept | The three new rows open "Regression test for ..." and sit under the covering row at `:635`, which states the suite is "run by `hooks:selftest`; the individually indexed tests below are the contract-bearing cases." None of the three is chained into any package script, so the index tells a merge-time reader these contracts are enforced when nothing runs them. The index already carries a qualifier convention for exactly this case at `:659` and `:663`; the three new rows omit it. Row text is item-introduced, so the finding is correctly charged to this chunk. | Own sweep over every indexed `.claude/hooks/tests/test-*.ts` row against the concatenation of all `package.json` scripts: `UNREGISTERED: .claude/hooks/tests/test-satellite-token-output-contract.ts`, `UNREGISTERED: .claude/hooks/tests/test-satellite-token-location-gate.ts`, `UNREGISTERED: .claude/hooks/tests/test-satellite-token-edge-registration.ts`, `UNREGISTERED: .claude/hooks/tests/test-lock-ownership.ts`, `total_indexed_test_rows=50 unregistered=4`. `sed -n '635p'` returns the covering row quoted above. `hooks:selftest` chains 93 test paths, none of them the three. Attribution: `git --no-pager log --oneline -S 'test-satellite-token-output-contract.ts' --all -- .claude/docs/reference-index.md` → `23413423`, on this branch. |
| F-judge-0-J4 | accept | Chunk acceptance A4's check is the file-global `grep -Fq 'canonical-path' .claude/docs/reference-index.md`, and the same chunk added row `:655` whose Purpose contains that literal. A4 is now satisfied by `:655` alone, so reverting the `:91` Purpose rewrite would still report green. The command no longer discriminates the thing A4 names. A5 is unaffected. | `grep -Fn 'canonical-path' .claude/docs/reference-index.md` → two hits, `91:` (the verifier row) and `655:` (the new location-gate test row). `grep -Fn '${output_path}/05-design-system/tokens.yaml' .claude/docs/reference-index.md` → one hit, `92:`. Attribution: `chunk-01.md:34` authored on this branch in `9f3c6c51`. |
| F-judge-1-J1 | accept | The reference index table has three columns, not four. `chunk-01.md:60` carries "four-column table shape" as a preserved invariant, and the same wrong count also appears at `chunk-01.md:5`, `chunk-01.md:18` and `design.md:46`. A successor resuming from the checkpoint would demand the wrong row schema. The filed `Where` names only `chunk-01.md:60`; I widen it to all four occurrences after re-reading the surrounding text. | `sed -n '23,24p' .claude/docs/reference-index.md` → `\| Path \| Purpose \| Related Docs \|` and `\|---\|---\|---\|`, three columns. All three added rows at `:654-656` carry three cells. `grep -rn 'four-column' .akrogon/reference-index-rows/` → `design.md:46`, `chunk-01.md:5`, `chunk-01.md:18`, `chunk-01.md:60` (plus the two hunter reports). |
| F-judge-0-J5 | accept | CHECKED block upheld; no repair action. Both rewritten Purpose cells state what their sources do, and the block's `Result` is correctly bounded to the text-versus-source comparison rather than claiming the gate fires in a live phase run. | Re-read of both sources: `verify-satellite-tokens.mjs` calls `await assertSameFileIdentity(tokensPath, canonicalPath);` at line 25, then `readFile` at 26 and `loadSatelliteTokens(...)` at 27, with the identity helper at `:14-19` doing `realpath` on both paths and throwing `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE`. `verification-gates.json` `args` are `["--tokens-path", "${deliverable_dir}/tokens.yaml", "--canonical-path", "${output_path}/05-design-system/tokens.yaml"]`; the anchor string in the `:92` row is byte-identical to that argument value. |
| F-judge-0-J6 | accept | CHECKED block upheld on its `Result`; no repair action. A1-A3 hold: one row per test path, correct cell shape, placed among the `.claude/hooks/tests/` siblings next to the topically adjacent `test-satellite-network-paths.ts`, with Related cells whose paths all exist. The block's own prose says "four-column shape", which is the same wrong count judge-1/F-J1 files; that mislabel does not change the `Result`, and the repair for it is already routed. The block also says "six distinct Related paths"; the union across the three rows is seven, which I state for the record and which does not change the `Result` either. | `grep -cF` on each of the three row keys → `1` each, no duplicates. `test -e` over the seven distinct Related paths (`satellite-tokens.md`, `shared-promotion.ts`, `satellite-network.md`, `verify-satellite-tokens.mjs`, `verification-gates.json`, `phase-input-map.json`, `satellite-network/README.md`) → all OK. Placement confirmed at `:654-656`, immediately after `:653` `test-satellite-network-paths.ts`. |
| F-judge-0-J7 | accept | CHECKED block upheld; no repair action. A7 holds and the collateral answer is `no`. This was the randomly selected line and it reproduced item-for-item, including the classifier reachability trace. | See "Randomly re-run evidence line" above. Additionally `git --no-pager diff --stat 587b98de..HEAD` shows `.claude/docs/reference-index.md` as the single non-`.akrogon/` path, 7 lines changed. |
| F-judge-1-J2 | reject | The block's `Result` asserts three things and the third is false: "the weakest audit premise survives". The audit returns `rows: []` against the **unfixed** base index too, so it cannot confirm that premise — judge-0/F-J1, which I reproduced independently. The block's other two clauses (five content requirements met, implementation pathset intact) do reproduce and are separately upheld under judge-0/F-J5, F-J6 and F-J7, so nothing is lost by rejecting this block as filed. Rejected for asserting a confirmation its evidence does not establish, not for a wrong content check. | Same probe as judge-0/F-J1: `AUDIT(base index, real diff entries) -> {"rows":[],"unscriptable_reasons":[]}` with `test-satellite-token-output-contract.ts=false test-satellite-token-location-gate.ts=false test-satellite-token-edge-registration.ts=false` in that base index. Live run `bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows` → same `rows: []`, exit 0. Static trace of `verify-satellite-tokens.mjs:25-27` reproduces as filed. |

## Repair routing

Four accepted defect findings route to repair. Three accepted CHECKED blocks route nothing.

- judge-0/F-J1 — MEDIUM — replace the vacuous acceptance check in brief done-criterion 6, chunk
  acceptance A6 and the `chunk-01.md:32` verification command with a check that exits 1 against
  `git show 587b98de:.claude/docs/reference-index.md` and 0 against `HEAD`, and correct
  `design.md:56`. `design.md` is creation-locked; the repair seat must either obtain a ruling to
  amend that line or record the correction in the item's own verification record instead of
  editing the locked design. I do not settle that here because it is a lifecycle-authority
  question, not a code question.
- judge-0/F-J2 — LOW — rewrite the `chunk-01.md:58` premise to what was actually measured.
- judge-0/F-J3 — LOW — add the sibling qualifier convention to the three new Purpose cells inside
  the chunk's owned write path. Wiring the three tests into `package.json` is the better repair and
  is out of this chunk's owned paths; it needs its own item.
- judge-0/F-J4 — LOW — scope the A4 grep to the verifier row key.
- judge-1/F-J1 — LOW — replace "four-column" with "three-column" at `chunk-01.md:5,18,60` and
  `design.md:46`, subject to the same creation-lock question as judge-0/F-J1 for the design line.

None of the five requires a change under `.claude/`, `issues/.scripts/` or any runtime path. The
implementation itself is correct as filed; every accepted defect is in the item's own contract,
verification and checkpoint text, plus three Purpose-cell qualifiers inside the already-owned write
path.

## Final duty

Run in this worktree, on `worktree-reference-index-rows`, at `8ed48fcc` (recorded at the time as
`3c628bc8`; see `## Post-rebase revision mapping`).

### Reference index

`issues/config.yaml` declares `grounding.index: .claude/docs/reference-index.md` with
`indexed_scopes` `.claude/docs/`, `.claude/skills/`, `.claude/workflow/`, `.claude/hooks/`, and the
repo carries `issues/.scripts/audit-reference-index-drift.ts`, so the script path applies.

```
$ bun issues/.scripts/audit-reference-index-drift.ts --worktree reference-index-rows
{
  "base_ref": "587b98de829152fa9d83c3fe458f8f9bc3c57859",
  "head_ref": "worktree-reference-index-rows",
  "rows": [],
  "unscriptable_reasons": []
}
exit 0
```

Zero rows, so there is nothing to inline-repair by row key and no ambiguous row to rule on.

Because judge-0/F-J1 proves this output is uninformative for this branch, I ran the drift check
directly against the index as well rather than resting on the script:

```
$ git --no-pager diff --name-status --find-renames 587b98de HEAD -- .claude/docs/ .claude/skills/ .claude/workflow/ .claude/hooks/
M	.claude/docs/reference-index.md
```

One changed indexed path, `modified`, and it carries its own index row at
`.claude/docs/reference-index.md:442`. No added, deleted or renamed indexed path exists in the
range, so no row is owed. The direct check agrees with the script's empty result for a reason the
script did not establish.

### Documentation

Skipped, correctly. The whole change is the grounding index itself, repairing rows that describe
already-merged behaviour. It moves no agent- or user-facing contract, convention, routing, schema,
guide or subroutine, and the two rewritten Purpose cells make previously stale prose current rather
than leaving new text beside old. The `.claude/` doc set carries no other passage made untrue by
this change: `git --no-pager diff --name-status 587b98de HEAD -- .claude/` returns the index alone.
No documentation commit is warranted, so none was made.

### Commits between the code SHA and this verdict

```
$ git --no-pager log --oneline 3c628bc8..HEAD
(no output)
```

None. The code SHA ruled on is branch HEAD, `8ed48fcc170fe426d8d400b7ff5707691647bb2a`. The only
commit this seat makes is this verdict artifact under `.akrogon/reference-index-rows/judge/round-1/`,
which is this item's own folder.

## Verification coverage and unresolved gaps

Changed surface is one file and five row edits; every one is covered by an accepted CHECKED block
(judge-0/F-J5 for `:91-92`, judge-0/F-J6 for `:654-656`) plus judge-0/F-J7 for the pathset. I
re-read `verify-satellite-tokens.mjs`, `verification-gates.json`, the classifier and the audit
script in full rather than accepting the hunters' traces.

Two gaps stay open and are recorded rather than closed:

1. **The location-gate test does not pass in this worktree.** judge-1 reported it as unrunnable and
   left it as a gap; I ran it and got a result, so the gap is now measured rather than unknown.
   `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-location-gate.ts`
   → `Results: 2 passed, 3 failed`. All three failures carry one cause,
   `SyntaxError: Missing 'default' export in module '/home/ivan/.cache/.bun/install/cache/js-yaml@5.4.1@@@1/dist/js-yaml.mjs'`,
   raised before the verifier runs. `ls -d node_modules` → `No such file or directory`, and
   `package.json:106` declares `"js-yaml": "^4.1.1"`, so Bun auto-install resolved a wrong major.
   This is an environment defect, inherited and not introduced here:
   `git --no-pager diff --name-only 587b98de HEAD -- package.json .claude/hooks/tests/test-satellite-token-location-gate.ts`
   returns zero paths. The other two tests pass in the same worktree
   (`6 passed, 0 failed` and `3 passed, 0 failed`). Consequence: the `:655` row's Purpose text was
   verified against the test source, not against a green run of that test.
2. **The `test-satellite-token-output-contract.ts` Related cell omits
   `.claude/skills/design-create-design-system/SKILL.md`**, which the test reads. judge-0 carried
   this as an unproven concern on its `Verification:` line because it found no stated rule that the
   Related column must be complete. I did not find one either, so it is not filed as a finding. It
   belongs in the next round as a premise to measure: does the index define Related-column
   completeness as a contract, or as a curated subset?

The finding-id collision noted at the top of this file is a third open item, for the reconciler
rather than for repair: two reports in one round each shipped `F-J1` and `F-J2`.

## Post-rebase revision mapping

Added in round 4 under `F-framework-judge-0-21`, and repinned in round 4 attempt 3 after a second
rebase. The item branch has been rebuilt twice since this verdict was written, so the merge base moved
from `587b98de` to `05de8ad0` and then to `97f9481e`, and each rebuild left the previous generation's
revisions unreachable from `worktree-reference-index-rows`. The header identity fields above name the
current generation. Quoted command transcripts and the `587b98de` base-index comparisons in the body
are left exactly as they were run: `587b98de`, `05de8ad0`, `97f9481e` and `55deabad` are all still
ancestors of `HEAD`, and
`git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` returns the same
blob `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times, so those comparisons still resolve and
still discriminate.

Each row below is one commit in three generations sharing one stable patch id, from
`git --no-pager show <c> | git patch-id --stable`. Only the `On-branch now` column is reachable from
`HEAD`; the two superseded columns still resolve as objects (`git cat-file -t` → `commit`) so the
older text can be traced.

| Recorded here | Superseded (rebase 1) | On-branch now | Stable patch id |
|---|---|---|---|
| `3c628bc8` | `8ed48fcc` | `59e163f15c4a7c1ec18f8c2570d716b027c1c9c6` | `2722c8ab1a82d4f36464159bda98996963ee9c1d` |
| `2da00b85` | `230d5259` | `f251cff1fc15dc09a32da1cc1ce46a0a058cf819` | `730a30265373170c05cb856cd48a665df88c0027` |
| `e2c22ad9` | `bc151299` | `6ff81ae630e5ce11165d4f6e46d820e5635ed26d` | `5cbd6964bf986665e3eede746d5f7acd696f6562` |
| `23413423` | `50472491` | `e3f284fb136a80944a376a427478f903aeb5046e` | `2408b87df39366e3a5a3bce568fae61b687c23c0` |
| `0d30ec96` | `4b92bbb2` | `8bf75c36bfcf08fd33f3fb38df6f08058887b215` | `a996479709baf4edb34efa51f10766045cced8a2` |
| `9f3c6c51` | `a7d519cc` | `4b26e41f117aaff1067e2e7dfb08de8b0d46ee8c` | `935209900d76152810090182c9f8580405327d30` |

No disposition, reason or evidence text in this verdict was changed.
