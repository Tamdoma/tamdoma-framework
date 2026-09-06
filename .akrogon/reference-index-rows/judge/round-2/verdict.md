# Judge verdict — reference-index-rows — round 2

round: 2
code_sha: 4b3fd8755b3a72bfc1c2cfd0fbb4ef21919379c9
merge_base: 97f9481eb31834b637a1dcd6d323b5b5d20361ef
last_code_commit: 760dd95ae7c1b0de159b3e43ea40c0a69092b4fe
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
seat: framework-verifier-0, role=judge-verdict-round-2, attempt 1
reports judged: `.akrogon/reference-index-rows/judge/reports/judge-0.md` `## C2`, `.akrogon/reference-index-rows/judge/reports/judge-1.md` `## C2`

spend: total=3004777 tokens (input=72, cache-write=159094, cache-read=2819369, output=26242), harness=Claude Code, source field `message.usage` summed over the 36 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/a606eb46-0c9f-4771-8302-bd8c2879cada.jsonl`. The harness records no `costUSD` field for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `a606eb46-0c9f-4771-8302-bd8c2879cada`, role=judge-verdict-round-2, seat=framework-verifier-0, attempt 1, measured immediately before this verdict's commit.

## Finding ids

Round 2's dispatch id scheme resolves the round-1 `F-J` collision: judge-0 files
`F-framework-judge-0-<n>` continuing from 8, judge-1 files `F-framework-judge-1-<n>` continuing from 3.
Ids are used below exactly as the hunter reports name them. judge-0's `## C2` preamble note that its
round-1 `F-J1..F-J7` are the same blocks the round-1 verdict qualifies as `judge-0/F-J1..F-J7`
reproduces against that verdict and is not a finding.

## Randomly re-run evidence line

Selection was mechanical over the ten filed blocks:

```
$ bun -e 'const ids=[...10 ids...]; const i=Math.floor(Math.random()*ids.length); ...'
RANDOM_PICK_INDEX=5 ID=F-framework-judge-0-13
```

Re-ran every evidence item of `F-framework-judge-0-13`:

```
$ grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l
20
$ sed -n '58,64p' issues/.scripts/lifecycle/grounding-scan.ts
// An index row's first cell is a backticked repo-relative path (`audit-reference-index-drift.ts`
// parses the same shape). A line that is not one — prose, a table header, a separator — is not a row
// and is never filtered out.
function indexRowPath(line: string): string | null {
  const row = /^\|\s*`([^`]+)`\s*\|/.exec(line.trim());
  return row === null ? null : row[1];
}
$ sed -n '64,65p;155p;195p' issues/.scripts/reference-index-row-manifest.ts
  if (parsed.length !== 1) fail(key, `malformed entry: ${field} must be one reference-index row`);
  if (parsed[0].path !== key) fail(key, `malformed entry: ${field} first cell disagrees with key`);
  return lines.filter((line) => line.text === text).length;
    ).length;
$ bun .claude/hooks/tests/test-extension-selection-flow.ts
Results: 6 passed, 0 failed          exit=0
$ bun .claude/hooks/tests/test-merge-docs-scripts.ts
Results: 30 passed, 0 failed
$ test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'
exit=0
```

The line reproduces item for item, including the 20-path count and the two quoted parser
excerpts. No block is voided for non-reproducing evidence.

## Verdict

| Finding | Disposition | Reason | Evidence |
|---|---|---|---|
| F-framework-judge-0-8 | accept | The checkpoint's `### Verification state` names `qa/chunk-01.md` as the item's single proof, and that report's claim at `:30` — "The four commands in `chunk-01.md` `## Verification` exited successfully" — is an unpinned moving reference. `077180ff` replaced three of those four commands, so read at `HEAD` the sentence asserts that the discriminating row proof and the two row-anchored Purpose greps were run, when the QA seat ran the superseded set. I widen the filed `Where` after re-reading the QA report in full: `:12` is a third stale line, not just `:11` and `:13`. It reads "Each requested path occurs exactly once", but the command the QA seat actually ran was `grep -Fq "$p"`, a presence check that cannot establish "exactly once". The underlying state is sound — I re-ran all four current commands green myself — so this is a correct conclusion resting on a proof that no longer supports it. | `grep -c '^revision:' .akrogon/reference-index-rows/qa/chunk-01.md` → `0`, grep exit 1: no revision pin. `git --no-pager log --oneline e2c22ad9..df2af312 -- .akrogon/reference-index-rows/qa/` → no output; `git --no-pager log -1 --format='%H %s' -- .akrogon/reference-index-rows/qa/chunk-01.md` → `10f06402e9dc2c5d97a3c2524d2f64cd552eaf7f docs(reference-index-rows): add chunk QA report`. Widening evidence: `git show 10f06402:.akrogon/reference-index-rows/chunk-01.md` `## Verification` bullet 2 is `for p in ...; do grep -Fq "$p" .claude/docs/reference-index.md \|\| exit 1; done`, against `qa/chunk-01.md:12` "occurs exactly once". Attribution reproduces: `git --no-pager blame -L 13,13` and `-L 30,30` on the QA report → `10f06402e` for both, inherited, with the staleness introduced by `077180ff`. Hashes at `HEAD` match the filed values: `qa/chunk-01.md` `853cadb836e98b7e6be3eee455cfcacdedf604b85317d796579b48920dd3090d`, `chunk-01.md` `85bc39b65367636477d465e7e984df083ad9f75b669d793d9cd63a29d19b13c1`. |
| F-framework-judge-1-3 | accept | Same root cause as `F-framework-judge-0-8`, filed independently by the second seat and upheld on its own evidence: the completion checkpoint's `PASS` row cites only the pre-repair QA, so a successor resuming from the checkpoint never reaches the committed repair proof. Accepted as a distinct block because its remedy is the other half of the fix — the checkpoint's proof cell, not the QA artifact. Its proposed acceptance check is narrower than the defect (citing `repair.md` leaves `qa/chunk-01.md:12,30` overstating what was run), so repair applies the union of both fixes, not this one alone. | `sed -n '74,77p' .akrogon/reference-index-rows/chunk-01.md` → `### Verification state`, the header, the separator, and `\| Satellite token reference-index rows \| PASS \| \`.akrogon/reference-index-rows/qa/chunk-01.md\` \|`, the sole proof cell. `git --no-pager log -1 --format='%H %s' -- .akrogon/reference-index-rows/qa/chunk-01.md` → `10f06402e9dc...`, which precedes `077180ff`. The three qualifier additions the QA cannot cover are visible at `.claude/docs/reference-index.md:654-656`, each ending "Run directly with `bun <path>`; not chained into `hooks:selftest`.". Attribution reproduces as filed: the proof cell is inherited from `2da00b859`, not introduced by `077180ff`. |
| F-framework-judge-0-9 | accept | The round-1 verdict routed the two creation-locked corrections to one of two named surfaces: a ruling to amend `design.md`, or the item's own verification record. The repair took neither. No ruling was sought, `design.md` is byte-unchanged, `verification.md` was not touched, and both corrections live only in `judge/round-1/repair.md:33-34`, a round-scoped judge artifact. The consequence is not cosmetic: `design.md:56` is this item's discharge of the creation-locked standing line "Mandatory negative and edge-case tests", and it still discharges it with the claim that the drift audit "fails on both a missing row and a spurious one" — the claim round 1 proved false and accepted as false. `design.md:46` still says "four-column" against a three-column table. Nothing outside the judge folder contradicts either. The finding is charged to the repair's routing choice, not to the design text. | `git --no-pager log --oneline e2c22ad9..HEAD -- .akrogon/reference-index-rows/design.md .akrogon/reference-index-rows/verification.md` → no output; neither file changed. `grep -rn 'design.md:56\|design.md:46' .akrogon/reference-index-rows/ \| grep -v '/judge/'` → no output; no correction pointer exists outside the judge folder. `grep -rn 'four-column' .akrogon/reference-index-rows/ \| grep -v '/judge/'` → `design.md:46` only. `sed -n '23,24p' .claude/docs/reference-index.md` → `\| Path \| Purpose \| Related Docs \|` and `\|---\|---\|---\|`, three columns. Hashes at `HEAD` match the filed values: `design.md` `19f4252dc0c5fb1fd79ceeb19f5deb5600da42ffc36cb9218924b518e4839441`, `verification.md` `0a4296d7992c95f1fc20a68ea3f616d23f4c1c86008e5a027211fbf039c27db4`. |
| F-framework-judge-0-10 | accept | CHECKED block upheld; no repair action. The repair's central claim holds: the item now has an acceptance set that a revert of the index edits turns red, which the pre-repair set did not. The block's `Result` is correctly bounded to the four commands run in this worktree at this revision and explicitly disclaims the QA artifact, which is the defect its sibling block files. | All four commands re-run by this seat at `f579310f`: row proof `exit=0`, audit `exit=0`, anchored Purpose greps `exit=0`, pathset `exit=0`. The two discriminating ones re-pointed at `git show 587b98de:.claude/docs/reference-index.md`: row proof `exit=1` (`grep -cF` returns `0` for all three paths there), anchored greps `exit=1`. Audit output byte-identical to the filed value: `{"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`. |
| F-framework-judge-1-4 | accept | CHECKED block upheld; no repair action. Independently reproduces the same discrimination result as `F-framework-judge-0-10` from a second seat, and its `Result` correctly states the carried premise's actual limit rather than claiming the audit proves row presence. | Row probe over `HEAD` → counts `1,1,1`, `exit=0`; over `git show 587b98de:.claude/docs/reference-index.md` → `0,0,0`, `exit=1`. Live audit `exit=0` with `"rows": []`. Same runs as the row above, executed once by this seat and cited for both blocks. |
| F-framework-judge-0-11 | accept | CHECKED block upheld on its `Result`, with one bounded discrepancy recorded and no repair action. The three item rows each carry the sibling qualifier, each is a single row of three cells, and the qualifier's "not chained into `hooks:selftest`" half is measured true for all three. My re-run of the sweep returns `lacking_qualifier=1`, not the filed `0`; the one row is the inherited `.claude/hooks/tests/test-lock-ownership.ts` at `:659`, which discloses its invocation route in different words ("when run with its documented preload command") that my literal `not chained into` detector does not match. That is a difference in qualifier-detection wording on an inherited row, not a disagreement about the three rows under review, so the `Result` stands. The block's handling of the red location-gate run is correct: the invocation form is right and the failure is the inherited `js-yaml` environment defect. | My sweep over every indexed `.claude/hooks/tests/test-*.ts` row against the concatenation of all `package.json` scripts → `total_indexed_test_rows=50 lacking_qualifier=1`, the single row being `.claude/hooks/tests/test-lock-ownership.ts`; `sed -n '659p' .claude/docs/reference-index.md` shows its own qualifier wording. Cell and uniqueness count over the five touched rows reproduces exactly: `verify-satellite-tokens.mjs rows=1 line=91 cells=3`, `verification-gates.json rows=1 line=92 cells=3`, `test-satellite-token-output-contract.ts rows=1 line=654 cells=3`, `test-satellite-token-location-gate.ts rows=1 line=655 cells=3`, `test-satellite-token-edge-registration.ts rows=1 line=656 cells=3`. Direct runs reproduce: `6 passed, 0 failed`; `2 passed, 3 failed`; `3 passed, 0 failed`. `grep -o 'test-satellite-token-[a-z-]*' package.json` → no match, so none of the three is package-script chained. |
| F-framework-judge-1-5 | accept | CHECKED block upheld; no repair action. Same measurement from the second seat, and its `Result` is correctly bounded — it claims the qualifier states the registration and invocation route, and explicitly does not claim the three tests are green in an uninstalled worktree. | Direct runs as above. `grep -n 'js-yaml' package.json` → `106: "js-yaml": "^4.1.1"`; `grep -n 'js-yaml' bun.lock` → `115: "js-yaml": ["js-yaml@4.1.1", ...]`, so the repository pin is major 4 and the `js-yaml@5.4.1` resolution is Bun auto-install in a worktree with no `node_modules`, exactly as filed. |
| F-framework-judge-1-6 | accept | CHECKED block upheld; no repair action. The checkpoint names the three-column table, and A4/A5 are tied to their row keys rather than file-global literals, so neither can be satisfied by another row. Static tracing was the right method for the two source claims: the verifier's identity check is a program entry path with no safe local invocation, and I re-read both sources in full rather than accepting the trace. | `sed -n '23,24p' .claude/docs/reference-index.md` → three-column header. Anchored A4/A5 greps `exit=0` at `HEAD`, `exit=1` against the base index. `sed -n '14,30p' .claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` shows `await assertSameFileIdentity(tokensPath, canonicalPath);` before `readFile` and `loadSatelliteTokens`, with the helper doing `realpath` on both paths and throwing `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE`. `verification-gates.json:11` `args` are `["--tokens-path", "${deliverable_dir}/tokens.yaml", "--canonical-path", "${output_path}/05-design-system/tokens.yaml"]`, byte-identical to the anchor string in the `:92` row. `grep -c 'four-column' .akrogon/reference-index-rows/chunk-01.md` → `0`. |
| F-framework-judge-0-12 | accept | CHECKED block upheld on its `Result`, with the counts recorded as method-dependent and no repair action. This closes round-1 open gap 2 with a measurement rather than a reading: the index states no Related-column completeness rule anywhere, and inherited rows would violate one in quantity if it existed. My independent extraction returns `related_complete=32 related_incomplete=18` against the filed `34/16`; the gap is quoted-path extraction heuristics, which the block itself bounds its `Result` to, and every named example reproduces at the filed magnitude. The `SKILL.md` omission is therefore within the file's established convention and correctly withdrawn rather than filed. | `sed -n '3p' .claude/docs/reference-index.md` → "This index helps merge-time documentation maintenance and explain-time lookup. Use it to narrow which framework files and docs to inspect before doing broader searches." — no completeness rule; the only column definition in the file is the `:23` header. My sweep → `indexed_hook_test_rows_on_disk=50 related_complete=32 related_incomplete=18`, with `test-blueprint-checkpoint-cadence.ts missing=2`, `test-write-lane-reachability.ts missing=6`, `test-hooks-selftest-hermeticity.ts missing=4` — all three named examples reproduce at the exact filed counts. |
| F-framework-judge-0-13 | accept | CHECKED block upheld; no repair action. This was the randomly selected line and it reproduced item for item. The collateral answer for this round is `no`: every consumer that parses index rows reads the first cell or the row key, so a sentence appended inside a Purpose cell is unreachable. The block's own correction of the repair's misquoted `grep -rln` output ("two hook tests" against an actual 20 paths) is right, and my re-run confirms 20. | See "Randomly re-run evidence line" above. |

## Repair routing

Three accepted defect findings route to repair. Seven accepted CHECKED blocks route nothing. None
requires a change under `.claude/`, `issues/.scripts/` or any runtime path; all three are in this
item's own records.

- `F-framework-judge-0-8` + `F-framework-judge-1-3` — LOW — one root cause, one repair. Re-run the
  four current `chunk-01.md` `## Verification` commands and rewrite `qa/chunk-01.md` at the repaired
  revision: add a `revision:` line naming the commit whose `chunk-01.md` was run, replace the `:11`
  audit row's status text with the no-regression label the chunk now uses, correct `:12` so its
  claim matches the exactly-one-row command actually run, and replace the `:13` evidence with the
  two row-anchored greps. Then add the committed repair proof to the checkpoint's
  `### Verification state` cell alongside the QA report, which is `F-framework-judge-1-3`'s own
  acceptance check. Both acceptance checks must go green:
  the `revision:`-pin probe filed under `F-framework-judge-0-8`, and
  `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'`.
- `F-framework-judge-0-9` — LOW — append a "Corrections to creation-locked design lines" section to
  `.akrogon/reference-index-rows/verification.md` carrying the two corrections already derived
  verbatim at `judge/round-1/repair.md:33-34`, each naming `design.md:46` / `design.md:56` and the
  command that measures it. This is the branch the round-1 verdict already authorised, applied to the
  file it named. Editing `design.md` stays out of bounds without a ruling, and I do not settle that
  lifecycle-authority question here either. Acceptance:
  `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md`,
  which exits 1 at `f579310f` and 0 after the append.

## Final duty

Findings are accepted, so this is not a clean verdict and the item returns to repair. The final duty
was still run and is recorded here.

### Reference index

`issues/config.yaml:5-11` declares `grounding.index: .claude/docs/reference-index.md` with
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

Zero rows, so nothing is inline-repair eligible by row key and no ambiguous row exists to rule on.
Because `F-framework-judge-0-10` re-confirms this output is uninformative for this branch, I ran the
drift check directly against the index as well rather than resting on the script:

```
$ git --no-pager diff --name-status --find-renames 587b98de HEAD -- .claude/docs/ .claude/skills/ .claude/workflow/ .claude/hooks/
M	.claude/docs/reference-index.md
```

One changed indexed path, `modified`, and it carries its own index row. No added, deleted or renamed
indexed path exists in the range, so no row is owed. The direct check agrees with the script's empty
result for a reason the script did not establish.

### Documentation

Skipped, correctly, and unchanged since round 1. The whole change is the grounding index itself,
repairing rows that describe already-merged behaviour. It moves no agent- or user-facing contract,
convention, routing, schema, guide or subroutine, and the rewritten Purpose cells replace stale prose
in place rather than standing beside it. `git --no-pager diff --name-status 587b98de HEAD -- .claude/`
returns `M .claude/docs/reference-index.md` alone, so no other `.claude/` passage is made untrue. The
round-2 repair delta `077180ff` added qualifier sentences inside three Purpose cells of that same
index and touched nothing else under `.claude/`. No documentation commit is warranted, so none was
made.

### Commits between the code SHA and this verdict

```
$ git --no-pager log --name-only --format='%H %s' 077180ff..HEAD
f579310f docs(reference-index-rows): add judge-1 round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-1.md
c6ed3302 docs(reference-index-rows): judge hunt round 2 report
  .akrogon/reference-index-rows/judge/reports/judge-0.md
df2af312 docs(reference-index-rows): judge repair round 1
  .akrogon/reference-index-rows/judge/round-1/repair.md
$ git --no-pager log -1 --format='%H %s' -- .claude/
077180ffd809e056fa5044c9574a76aadfa0bcfa repair(reference-index-rows): ...
```

Every commit after the last code-touching commit — `077180ff` as recorded, `e5401989` on the branch
today — writes only this item's own folder. The code SHA ruled on is branch HEAD before this seat's
commits, `1a8ea1eab4af68a92b80ccc41703097421b31d65` (recorded at the time as `f579310f`; see
`## Post-rebase revision mapping`). The only commit this seat makes is this verdict artifact
under `.akrogon/reference-index-rows/judge/round-2/`. `git status --porcelain` was empty before it.

## Verification coverage and unresolved gaps

The changed surface is one file and five row edits, three of which gained a qualifier sentence in the
round-1 repair. Every one is covered by an accepted CHECKED block: `F-framework-judge-1-6` for
`:91-92`, `F-framework-judge-0-11` for `:654-656` row shape and qualifier text,
`F-framework-judge-0-10` and `F-framework-judge-1-4` for the acceptance set's discrimination, and
`F-framework-judge-0-13` for the pathset and consumer reachability. I executed rather than traced
wherever the path could be run — all four `## Verification` commands at `HEAD` and the two
discriminating ones against the base index, the qualifier sweep, the cell and uniqueness count, the
three satellite-token tests, the two index-reading hook tests, and the Related-column measurement —
and re-read `verify-satellite-tokens.mjs`, `verification-gates.json`, `grounding-scan.ts` and
`reference-index-row-manifest.ts` in full rather than accepting the hunters' traces. Both hunters
reported the checkpoint as `wrong` and both are upheld; the two seats' checkpoint audit windows chain
without a gap, judge-0 `e2c22ad9..df2af312` and judge-1 `2da00b85..df2af312`, and both name a fixed
terminal revision rather than `HEAD`.

Three gaps stay open and are recorded rather than closed:

1. **The location-gate test does not pass in this worktree.** Carried from round-1 open gap 1 and
   re-measured here: `bun .claude/hooks/tests/test-satellite-token-location-gate.ts` →
   `Results: 2 passed, 3 failed`, all three failures raised by
   `SyntaxError: Missing 'default' export in module '.../js-yaml@5.4.1@@@1/dist/js-yaml.mjs'` before
   the verifier runs. `package.json:106` and `bun.lock:115` both pin major 4, so Bun auto-install in
   a worktree with no `node_modules` resolved a wrong major. Inherited and not introduced here;
   `git --no-pager diff --name-only 587b98de HEAD -- package.json .claude/hooks/tests/test-satellite-token-location-gate.ts`
   returns zero paths. Consequence unchanged: the `:655` row's Purpose text is verified against the
   test source, not against a green run.
2. **The `quality.ts gate` `architecture` step stays red** on the inherited missing
   `.dependency-cruiser-known-violations.json` baseline recorded at `verification.md:9-28`. Unchanged
   by every commit on this branch, none of which adds a source file or gate configuration.
3. **Round-1 open gap 2 is closed, not carried.** `F-framework-judge-0-12` measured it: the index
   defines no Related-column completeness contract, and inherited rows would violate one in quantity
   if it did. It needs no further round.

The round-1 finding-id collision is resolved by this round's dispatch scheme and is no longer open.

## Post-rebase revision mapping

Added in round 4 under `F-framework-judge-0-21`, and repinned in round 4 attempt 3 after a second
rebase. The item branch has been rebuilt twice since this verdict was written, so the merge base moved
from `587b98de` to `05de8ad0` and then to `97f9481e`, and each rebuild left the previous generation's
revisions unreachable from `worktree-reference-index-rows`. The header identity fields above name the
current generation. Quoted command transcripts and the `587b98de` base-index comparisons in the body
are left exactly as they were run: `587b98de`, `05de8ad0` and `97f9481e` are all still ancestors of
`HEAD`, and
`git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:… main:…` returns the same
blob `92636810d6cf54c5cfad2c9d8cfe7140b8628c64` four times, so those comparisons still resolve and
still discriminate.

Each row below is one commit in three generations sharing one stable patch id, from
`git --no-pager show <c> | git patch-id --stable`. Only the `On-branch now` column is reachable from
`HEAD`; the two superseded columns still resolve as objects (`git cat-file -t` → `commit`) so the
older text can be traced.

| Recorded here | Superseded (rebase 1) | On-branch now | Stable patch id |
|---|---|---|---|
| `f579310f` | `1a8ea1ea` | `4b3fd8755b3a72bfc1c2cfd0fbb4ef21919379c9` | `a94d44aa439032bf2d601a35939c6338057a98b6` |
| `077180ff` | `e5401989` | `760dd95ae7c1b0de159b3e43ea40c0a69092b4fe` | `f52d69c69abb9988145192b5466b6ca367fade46` |
| `c6ed3302` | `ddfc62f4` | `77c7c9ba2e65074628dc0796eda19b0630ac970c` | `a1379cb8e32626eba12b3a9fa3add679fc54f746` |
| `df2af312` | `a7cc7edd` | `ab15f0e79f674514906d81a8a14f61e130459542` | `c68c65f94db2fe71936b7632c064c2561b5e3be9` |
| `10f06402` | `c79272d8` | `c73e712d35f309826e8a337a7d792b86a98579d0` | `102d9fd078e5e7180bfa8e9192eb06c520b27464` |
| `2da00b85` | `230d5259` | `f251cff1fc15dc09a32da1cc1ce46a0a058cf819` | `730a30265373170c05cb856cd48a665df88c0027` |
| `e2c22ad9` | `bc151299` | `6ff81ae630e5ce11165d4f6e46d820e5635ed26d` | `5cbd6964bf986665e3eede746d5f7acd696f6562` |

No disposition, reason or evidence text in this verdict was changed.
