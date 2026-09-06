# Judge repair — reference-index-rows — round 2

round: 2
verdict: `.akrogon/reference-index-rows/judge/round-2/verdict.md`
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge_base: 97f9481eb31834b637a1dcd6d323b5b5d20361ef
pre_repair_head: cc7360b2a75fe21b7cca3ba108e12b8b11db3946 (`docs(reference-index-rows): judge verdict round 2`)
repair_commits: 00f5fedc8d64435d1c90476853ee2085d6de1049, 9d5f188b5c708be80fc1f43ec4f84b3a670ffbbe, 1d48bea82194c5280b9206c981755cc0c5c3e986, cad332c214bc6a12deb63e3ee049517cfdd3d02e, e52ba8184ce840d8f23a53bd8077df03504c9db5
seat: framework-verifier-0, role=repair-round-2, attempt 1 (repairs landed), attempt 2 (independent re-verification, `## Attempt 2 re-verification`), attempt 3 (post-rebase re-verification and SHA repair, `## Attempt 3 re-verification`), attempt 4 (second-rebase re-verification and QA repin, `## Attempt 4 re-verification`)

The branch has now been rebuilt twice since attempt 1, so the SHAs recorded by attempts 1-2 and again
by attempt 3 are all dangling objects, unreachable from `worktree-reference-index-rows`. The repair
content has not moved; only the revisions naming it have. Three generations of the same four commits,
verified by stable patch id:

| Generation | checkpoint cell + design corrections | QA rewrite and pin | no-change record | post-rebase QA repin |
|---|---|---|---|---|
| attempt 1 | — | `db7c1c59` | `0c73f046` | — |
| attempts 2-3 | `02ff389d` | `33fbf061` | `a6aed9a0` | `b67d8e84` |
| attempt 4, on-branch now | `00f5fedc` | `9d5f188b` | `1d48bea8` | `cad332c2` |

```
$ for c in 02ff389d 00f5fedc; do git --no-pager diff "$c^" "$c" | git patch-id --stable; done
678c02833d582dcf3739634c7fd28f06e57188eb 0000000000000000000000000000000000000000
678c02833d582dcf3739634c7fd28f06e57188eb 0000000000000000000000000000000000000000
$ for c in 33fbf061 9d5f188b; do git --no-pager diff "$c^" "$c" | git patch-id --stable; done
90b9bf27fa19e261b6bc03c9c0905056751909ce 0000000000000000000000000000000000000000
90b9bf27fa19e261b6bc03c9c0905056751909ce 0000000000000000000000000000000000000000
$ for c in a6aed9a0 1d48bea8; do git --no-pager diff "$c^" "$c" | git patch-id --stable; done
7e9a807029760fb80233f8e85ad942e601f5d057 0000000000000000000000000000000000000000
7e9a807029760fb80233f8e85ad942e601f5d057 0000000000000000000000000000000000000000
$ for c in b67d8e84 cad332c2; do git --no-pager diff "$c^" "$c" | git patch-id --stable; done
9eba02e933df2d6de499fb27f0de6fa3544e6a4c 0000000000000000000000000000000000000000
9eba02e933df2d6de499fb27f0de6fa3544e6a4c 0000000000000000000000000000000000000000
$ for c in e7ebe157 cc7360b2; do git --no-pager diff "$c^" "$c" | git patch-id --stable; done
9804b3f7f175ffc7de071d9d81712ef4cc328010 0000000000000000000000000000000000000000
9804b3f7f175ffc7de071d9d81712ef4cc328010 0000000000000000000000000000000000000000
```

Every superseded SHA in the table still resolves (`git cat-file -t` → `commit` for `a16789c6`,
`db7c1c59`, `b8f410db`, `0c73f046`, `48bb6743`, `e7ebe157`, `02ff389d`, `33fbf061`, `a6aed9a0`,
`b67d8e84`) and none is an ancestor of `HEAD`, which is why none appears in a `## Fixes` row. Every
SHA a `## Fixes` row names is an ancestor:
`for c in 00f5fedc 9d5f188b 1d48bea8 cad332c2 e52ba818 9383ab06 cc7360b2 587b98de 05de8ad0 97f9481e; do git merge-base --is-ancestor "$c" HEAD && echo "$c ancestor"; done`
prints `ancestor` for all ten.

`git merge-base main HEAD` moved from `587b98de` to `05de8ad0` and now to `97f9481e`. The
`587b98de:` base-index comparisons quoted throughout this file are unaffected:
`git rev-parse 587b98de:.claude/docs/reference-index.md 05de8ad0:… 97f9481e:…` returns the same blob
`92636810d6cf54c5cfad2c9d8cfe7140b8628c64` three times, so the file those commands read is
byte-identical across all three merge bases and they still discriminate.

spend: total=2281422 tokens (input=62, cache-write=123770, cache-read=2138372, output=19218), harness=Claude Code, source field `message.usage` summed over the 31 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/195848c9-fd40-401e-b3b5-85643d76e99e.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `195848c9-fd40-401e-b3b5-85643d76e99e`, role=repair-round-2, seat=framework-verifier-0, attempt 1, measured immediately before this artifact's commit.

spend: total=1816758 tokens (input=52, cache-write=105397, cache-read=1692389, output=18920), harness=Claude Code, source field `message.usage` summed over the 26 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/8e53a84a-76dc-42ba-8d43-2487bafa2c68.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `8e53a84a-76dc-42ba-8d43-2487bafa2c68`, role=repair-round-2, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.

## Fixes

- [x] F-framework-judge-0-8 e52ba8184ce840d8f23a53bd8077df03504c9db5 (repair landed at `9d5f188b`, repinned after rebase 1 at `cad332c2`, repinned after rebase 2 at `e52ba818`) — the finding's acceptance probe, red at `cc7360b2` and at `363b4aad`, green at `e52ba818`: `PIN=$(sed -n 's/^revision: //p' .akrogon/reference-index-rows/qa/chunk-01.md); git merge-base --is-ancestor "$PIN" HEAD; test "$(git rev-parse $PIN:.akrogon/reference-index-rows/chunk-01.md)" = "$(git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md)"` → at `cc7360b2` the QA report has no `revision:` line at all (`git show cc7360b2:.akrogon/reference-index-rows/qa/chunk-01.md | grep -c '^revision:'` → `0`, grep `exit=1`); at `363b4aad` `pin=33fbf061…`, `is-ancestor exit=1`, `pinned_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024 head_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`, `exit=1`; at `e52ba818` `pin=9383ab06a155651a775543c07e3d9c0b7f9ff214`, `is-ancestor exit=0`, `pinned_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c head_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`, `exit=0`. `qa/chunk-01.md` carries the round-2 rewrite unchanged: the audit row labelled "no-regression check only, not the row proof" with the reason it cannot prove the criterion, the satellite-token row stating the exactly-one-row check actually run (`grep -cF "| \`$p\` |" ... = 1`) instead of the old presence-only claim, and the Purpose-anchor row citing the two row-anchored greps at `chunk-01.md:34`. The finding filed those three as `:11`, `:12` and `:13`; this attempt's repin added seven lines above them, so they now sit at `:28`, `:29` and `:30`, and the filed `:30` sentence ("The four commands in `chunk-01.md` `## Verification` …") is now at `:51`. All four current `## Verification` commands were re-run by this seat at `e52ba818`: row proof `exit=0`, drift audit `exit=0`, anchored Purpose greps `exit=0`, pathset `exit=0`; the two discriminating commands against `git show 587b98de:.claude/docs/reference-index.md` → `exit=1` and `exit=1`.
- [x] F-framework-judge-1-3 00f5fedc8d64435d1c90476853ee2085d6de1049 — the finding's acceptance check: `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'` → `exit=0` at `00f5fedc` and at `e52ba818`; the same command against `git show cc7360b2:.akrogon/reference-index-rows/chunk-01.md` → `exit=1`. The checkpoint's `### Verification state` proof cell now reads `` `.akrogon/reference-index-rows/qa/chunk-01.md`, `.akrogon/reference-index-rows/judge/round-1/repair.md` ``, so a successor resuming from the checkpoint reaches the committed repair proof. Per the verdict's routing this is applied as the union with `F-framework-judge-0-8`, not alone: the QA artifact was corrected as well, so the two lines the finding filed as `qa/chunk-01.md:12,30` — now `:29` and `:51` after this attempt's repin added seven lines above them — no longer overstate what was run.
- [x] F-framework-judge-0-9 00f5fedc8d64435d1c90476853ee2085d6de1049 — the finding's acceptance check: `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md` → `exit=0` at `00f5fedc` and at `e52ba818`; against `git show cc7360b2:.akrogon/reference-index-rows/verification.md` → `exit=1`. A `## Corrections to creation-locked design lines` section was appended to `.akrogon/reference-index-rows/verification.md` carrying both corrections verbatim from `judge/round-1/repair.md:33-34`, each naming its `design.md` line and the command that measures it: for `design.md:56` the exactly-one-row check (`exit=0` at `HEAD`, `exit=1` against `git show 587b98de:.claude/docs/reference-index.md`), for `design.md:46` `sed -n '23,24p' .claude/docs/reference-index.md` → `| Path | Purpose | Related Docs |` and `|---|---|---|`, three columns. `design.md` is byte-unchanged: `git --no-pager diff --name-only cc7360b2..1d48bea8 -- .akrogon/reference-index-rows/design.md` produces no output, and so does the same command over `e52ba818^..e52ba818`. No amendment ruling was sought, because the verdict authorised this branch explicitly and it settles the choice without a question.

- [x] F-framework-judge-0-10 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-10 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-0-11 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-11 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-0-12 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-12 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-0-13 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-13 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-1-4 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-4 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-1-5 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-5 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.
- [x] F-framework-judge-1-6 1d48bea82194c5280b9206c981755cc0c5c3e986 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-6 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta, and re-verified at e52ba818 under Attempt 4 re-verification.

Seven accepted `CHECKED` blocks — `F-framework-judge-0-10`, `F-framework-judge-0-11`, `F-framework-judge-0-12`, `F-framework-judge-0-13`, `F-framework-judge-1-4`, `F-framework-judge-1-5`, `F-framework-judge-1-6` — route no repair action per the verdict's `## Repair routing`, and none was taken. No hunter report was edited by this seat and no rejected finding was erased; `git --no-pager diff --name-only cc7360b2..1d48bea8 -- .akrogon/reference-index-rows/judge/reports/` produces no output, and so does the same command over `e52ba818^..e52ba818`, and `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md` → `1`.

## Regressions checked in the repair delta

The delta is `git --no-pager diff cc7360b2..1d48bea8` plus attempt 3's `cad332c2` and attempt 4's
`e52ba818`: `chunk-01.md` (one proof cell), `verification.md` (one appended section) and
`qa/chunk-01.md` (rewritten, then repinned twice). No path outside `.akrogon/reference-index-rows/`
changed, so no runtime, `issues/.scripts/`, test or index path is in the delta.

- `git --no-pager diff --name-only cc7360b2..1d48bea8` → `chunk-01.md`, `judge/round-2/repair.md`, `qa/chunk-01.md`, `verification.md` only.
- `git --no-pager diff --name-only cc7360b2..1d48bea8 -- . ':!.akrogon/reference-index-rows/'` → no output. `git --no-pager show --stat e52ba818` → `.akrogon/reference-index-rows/qa/chunk-01.md` alone, 17 insertions and 10 deletions.
- All four `chunk-01.md` `## Verification` commands re-run at `e52ba818`: row proof `exit=0`, drift
  audit `exit=0` with `{"base_ref": "97f9481eb31834b637a1dcd6d323b5b5d20361ef", "head_ref": "worktree-reference-index-rows", "rows": [], "unscriptable_reasons": []}`, anchored Purpose greps `exit=0`, pathset `exit=0`.
- Implementation pathset unchanged at `HEAD`:
  `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'` → `exit=0`.
- `git --no-pager diff --check cc7360b2..1d48bea8` → no output, `exit=0`; `git --no-pager diff --check e52ba818^..e52ba818` → no output, `exit=0`.
- The verdict's three open gaps are unchanged by this repair, which touches no code: the
  `test-satellite-token-location-gate.ts` `js-yaml` environment defect (open gap 1) and the
  `quality.ts gate` `architecture` baseline (open gap 2, `verification.md:9-28`) are both inherited
  and outside this delta; round-1 open gap 2 stays closed by `F-framework-judge-0-12`.

## Attempt 2 re-verification

Attempt 1 landed all three repairs and committed this artifact at `48bb67435c30cab8785be19ad2566f159183c9c3`;
it was recorded failed for a missed heartbeat, not for a failed fix. Attempt 2 re-ran every acceptance
check and every contract verification command from scratch at `48bb6743` rather than accepting the
attempt-1 record. Nothing needed a further code change, so no new repair commit exists and no `## Fixes`
line changed.

This section is attempt 2's record. Its revision names `48bb6743` and `db7c1c59` are pre-rebase and no
longer reachable from the branch; the diff ranges in it were rewritten by attempt 3 from
`a16789c6..HEAD` to the then-current range `e7ebe157..a6aed9a0`, and attempt 3 re-ran every
one of these commands itself at the post-rebase `HEAD` rather than carrying the attempt-2 result
forward. The second rebase made `e7ebe157..a6aed9a0` unreachable in turn; its on-branch equivalent is
`cc7360b2..1d48bea8`, per the generation table at the top of this file. See
`## Attempt 3 re-verification` and `## Attempt 4 re-verification`.

Acceptance checks, all three green at `48bb6743`:

- `F-framework-judge-0-8` — revision-pin probe: `revision:` in `qa/chunk-01.md` is
  `db7c1c596dc573ca18c321a0bc8b45032e06d260`;
  `git rev-parse db7c1c59:.akrogon/reference-index-rows/chunk-01.md` and
  `git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md` both →
  `20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `exit=0`. The pinned revision's `chunk-01.md` is the one
  at `HEAD`, so the QA report covers the current `## Verification` set.
- `F-framework-judge-1-3` —
  `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'`
  → `exit=0`.
- `F-framework-judge-0-9` —
  `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md`
  → `exit=0`.

The four `chunk-01.md` `## Verification` commands at `48bb6743`, with the discriminating pair also run
against `git show 587b98de:.claude/docs/reference-index.md`:

- row proof → `exit=0` at `HEAD`, `exit=1` against the base index.
- drift audit → `exit=0`, output
  `{"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`.
- anchored Purpose greps → `exit=0` at `HEAD`, `exit=1` against the base index.
- implementation pathset → `exit=0`.

Repair-delta regression re-checks at `48bb6743`:

- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- . ':!.akrogon/reference-index-rows/'` → no output.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0` → `chunk-01.md`, `judge/round-2/repair.md`,
  `qa/chunk-01.md`, `verification.md` only.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- .akrogon/reference-index-rows/judge/reports/` → no
  output; no hunter report was edited. `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `1`; no rejected finding was erased.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- .akrogon/reference-index-rows/design.md` → no
  output; the creation-locked design is byte-unchanged.
- `git --no-pager diff --check e7ebe157..a6aed9a0` → no output, `exit=0`.
- `git status --porcelain` → empty before this attempt's edit.

The verdict's three open gaps are unchanged: attempt 2 made no code change, so the inherited
`js-yaml` resolution defect behind `test-satellite-token-location-gate.ts` and the inherited
`.dependency-cruiser-known-violations.json` baseline both stand exactly as recorded.

## Attempt 3 re-verification

This section is attempt 3's record, written before the second rebase. Every revision it names —
`e7ebe157`, `02ff389d`, `33fbf061`, `a6aed9a0`, `b67d8e84` — is now unreachable from the branch; map
each through the generation table at the top of this file to its on-branch equivalent. Attempt 4
re-ran every command in this section itself at the post-rebase `HEAD` rather than carrying the
attempt-3 result forward, and found one of them red. See `## Attempt 4 re-verification`.

Attempts 1 and 2 were both recorded failed for a missed heartbeat, not for a failed fix. Between them
and this attempt the branch was rebased, so attempt 3 could not carry either record forward: every
revision those attempts named is now a dangling object. Attempt 3 re-ran every acceptance check and
every contract verification command at the post-rebase `HEAD`, repaired the one thing the rebase
broke, and rewrote the identity fields and `## Fixes` SHAs to on-branch commits.

### What the rebase broke, and the repair

`qa/chunk-01.md` carried `revision: db7c1c596dc573ca18c321a0bc8b45032e06d260`, which
`git merge-base --is-ancestor db7c1c59 HEAD` reports is **not** an ancestor of the branch. The pin
therefore named an unreachable commit that `git gc` would delete, so `F-framework-judge-0-8`'s
acceptance probe was no longer reproducible for a successor even though the underlying QA text was
correct. Repaired at `b67d8e84dcce4a696a3a4e8e1516349db2058140`: the pin is now
`33fbf061646db0daf9c58d80f196956344f419a1`, the on-branch commit that carries this QA report, and its
`chunk-01.md` blob is byte-identical to the one at `HEAD`. The same commit updates the report's quoted
audit `base_ref` from `587b98de` to `05de8ad0`, which is what `git merge-base main HEAD` now resolves
to after main advanced; the `rows: []` result is unchanged.

`587b98de` itself is still an ancestor of `HEAD` (`git merge-base --is-ancestor 587b98de HEAD` →
`exit=0`), so every base-index comparison in this artifact still resolves and still discriminates.

### Acceptance checks, re-run at `b67d8e84` with their red counterfactual at `e7ebe157`

- `F-framework-judge-0-8` — revision-pin probe:
  `PIN=$(sed -n 's/^revision: //p' .akrogon/reference-index-rows/qa/chunk-01.md); test "$(git rev-parse $PIN:.akrogon/reference-index-rows/chunk-01.md)" = "$(git rev-parse HEAD:.akrogon/reference-index-rows/chunk-01.md)"`
  → `pin=33fbf061646db0daf9c58d80f196956344f419a1`,
  `pinned_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024 head_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`,
  `exit=0`; `git merge-base --is-ancestor 33fbf061 HEAD` → `exit=0`. Red counterfactual:
  `git show e7ebe157:.akrogon/reference-index-rows/qa/chunk-01.md | grep -c '^revision:'` → `0`, grep
  `exit=1`, so the pre-repair QA report carried no pin at all.
- `F-framework-judge-1-3` —
  `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'`
  → `exit=0` at `HEAD` and at `02ff389d`; the same command against
  `git show e7ebe157:.akrogon/reference-index-rows/chunk-01.md` → `exit=1`.
- `F-framework-judge-0-9` —
  `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md`
  → `exit=0` at `HEAD` and at `02ff389d`; against `git show e7ebe157:.akrogon/reference-index-rows/verification.md`
  → `exit=1`.

### The four `chunk-01.md` `## Verification` commands at `b67d8e84`

The two discriminating commands were also pointed at `git show 587b98de:.claude/docs/reference-index.md`:

- row proof → `exit=0` at `HEAD`, `exit=1` against the base index.
- drift audit → `exit=0`, output
  `{"base_ref": "05de8ad095080108599b60980ac63814dea1e9e2", "head_ref": "worktree-reference-index-rows", "rows": [], "unscriptable_reasons": []}`;
  the `| grep -Fq '"rows": []'` form → `exit=0`.
- anchored Purpose greps → `exit=0` at `HEAD`, `exit=1` against the base index.
- implementation pathset →
  `git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/'`
  → `.claude/docs/reference-index.md` alone, `test` → `exit=0`. The pathset still holds against the
  advanced merge base `05de8ad0`, not only against the old `587b98de`.

### Repair-delta regression re-checks

The round-2 repair delta is `e7ebe157..a6aed9a0` plus this attempt's `b67d8e84`.

- `git --no-pager diff --name-only e7ebe157..a6aed9a0` → `chunk-01.md`, `judge/round-2/repair.md`,
  `qa/chunk-01.md`, `verification.md` only.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- . ':!.akrogon/reference-index-rows/'` → no
  output. `git --no-pager show --stat b67d8e84` → `.akrogon/reference-index-rows/qa/chunk-01.md`
  alone. No path outside this item's folder is in the round-2 repair delta.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- .akrogon/reference-index-rows/judge/reports/`
  → no output; no hunter report was edited by this seat in any attempt. The later report changes on
  this branch belong to the round-3 hunt commits `35fc7b84` and `910fc079`, outside the repair delta.
- `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md` → `1`; no rejected
  finding was erased.
- `git --no-pager diff --name-only e7ebe157..a6aed9a0 -- .akrogon/reference-index-rows/design.md` → no
  output; the creation-locked design is byte-unchanged, and attempt 3 did not touch it either.
- `git --no-pager diff --check e7ebe157..a6aed9a0` → no output, `exit=0`.
- `git status --porcelain` → empty before this attempt's first edit.

The verdict's three open gaps are unchanged. Attempt 3 made no code change — its one commit rewrites
an item record — so the inherited `js-yaml` resolution defect behind
`test-satellite-token-location-gate.ts` and the inherited `.dependency-cruiser-known-violations.json`
baseline both stand exactly as recorded, and round-1 open gap 2 stays closed by
`F-framework-judge-0-12`.

spend: total=2524262 tokens (input=70, cache-write=241758, cache-read=2258931, output=23503), harness=Claude Code, source field `message.usage` summed over the 35 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/d302b0f6-4b33-40ec-b2d3-b245cf151866.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `d302b0f6-4b33-40ec-b2d3-b245cf151866`, role=repair-round-2, seat=framework-verifier-0, attempt 3, measured immediately before this artifact's commit.

## Attempt 4 re-verification

Attempts 1 and 2 were recorded failed for a missed heartbeat, not for a failed fix, and so were the
first two attempts of this dispatch series. Since attempt 3 the branch was rebuilt a second time and
rounds 4-7 landed, so attempt 4 carried nothing forward: every acceptance check, every contract
verification command and every regression check below was re-run in this worktree, starting from
branch `HEAD` `363b4aade58445802594c6ae75c207af8008fb31`.

### What broke, and the repair

`F-framework-judge-0-8`'s acceptance probe was **red** at `363b4aad`, for two reasons at once:

1. The QA report's pin `33fbf061` was no longer an ancestor of the branch
   (`git merge-base --is-ancestor 33fbf061 HEAD` → `exit=1`), so it named a commit `git gc` would
   delete — the same failure attempt 3 repaired, recreated by the second rebase.
2. The pin no longer identified the current chunk either. The round-6 repair `9383ab06` added one
   `## Read first` bullet to `chunk-01.md`, moving its blob from `20e80e34…` to `e28f919c…`, so
   `git rev-parse 33fbf061:.akrogon/reference-index-rows/chunk-01.md` and
   `git rev-parse HEAD:…` no longer matched. This half is new in attempt 4; attempt 3 left it green.

Repaired at `e52ba8184ce840d8f23a53bd8077df03504c9db5`, one file, `qa/chunk-01.md`:

- `revision:` is now `9383ab06a155651a775543c07e3d9c0b7f9ff214`, the branch-reachable revision whose
  `chunk-01.md` is the blob at `HEAD`.
- A `chunk_blob: e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c` field was added beside it. A rebase rewrites
  `revision:` but never the blob id, so this is the same pin in a rebase-stable form and a successor
  can re-establish the revision from it after any future rebuild.
- The report's claim that it covers the current four commands is measured, not assumed: the
  `## Verification` section of the old pin's blob and of the `HEAD` blob hash identically —
  `for b in 20e80e345b4cabb76ea4660b96f6203bcc0e6024 e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c; do git show "$b" | sed -n '/^## Verification$/,/^## Acceptance criteria$/p' | sha256sum; done`
  prints `ebe01b7352991d835ce86a31aa646e5098a8a47a3f1a284d1acedd9c75541646  -` twice. The two blobs
  differ only in the added `## Read first` bullet.
- The quoted drift-audit `base_ref` was repinned from `05de8ad0` to `97f9481e`, which is what
  `git merge-base main HEAD` now returns; `rows: []` is unchanged.

### Acceptance checks at `e52ba818`, with their red counterfactuals

- `F-framework-judge-0-8` — `pin=9383ab06a155651a775543c07e3d9c0b7f9ff214`,
  `git merge-base --is-ancestor "$pin" HEAD` → `exit=0`,
  `pinned_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c head_blob=e28f919c6ca6dd31687e80c1d5efb8a8b18f7a7c`,
  `test` → `exit=0`; the `chunk_blob` field equals `head_blob` → `exit=0`. Red at `363b4aad`
  (`is-ancestor exit=1`, `pinned_blob=20e80e34… head_blob=e28f919c…`, `exit=1`) and red at
  `cc7360b2` (`grep -c '^revision:'` → `0`, `exit=1`).
- `F-framework-judge-1-3` —
  `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'`
  → `exit=0`; the same command against `git show cc7360b2:…chunk-01.md` → `exit=1`.
- `F-framework-judge-0-9` —
  `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md`
  → `exit=0`; against `git show cc7360b2:…verification.md` → `exit=1`.

### The four `chunk-01.md` `## Verification` commands at `e52ba818`

```
V1 row proof              exit=0    (same loop against git show 587b98de:… → exit=1)
V2 audit no-regression    exit=0    base_ref 97f9481eb31834b637a1dcd6d323b5b5d20361ef, "rows": []
V3 anchored Purpose greps exit=0    (both against git show 587b98de:… → exit=1)
V4 pathset                exit=0    (diff names .claude/docs/reference-index.md alone)
```

### Reachable regressions in the repair delta

The delta is item records only, so no runtime path is reachable from it. Measured anyway at
`e52ba818`, unchanged from every prior attempt:

- `bun .claude/hooks/tests/test-satellite-token-output-contract.ts` → `Results: 6 passed, 0 failed`;
  `…test-satellite-token-edge-registration.ts` → `Results: 3 passed, 0 failed`;
  `…test-satellite-token-location-gate.ts` → `Results: 2 passed, 3 failed`, the inherited
  `js-yaml@5.4.1` environment defect recorded as verdict open gap 1.
- The two hook-test index consumers: `bun .claude/hooks/tests/test-extension-selection-flow.ts` →
  `Results: 6 passed, 0 failed`; `bun .claude/hooks/tests/test-merge-docs-scripts.ts` →
  `Results: 30 passed, 0 failed`.
- `grep -rln 'reference-index' .claude/hooks issues/.scripts package.json | wc -l` → `20`.
- `git --no-pager diff --name-only e52ba818^..e52ba818 -- .akrogon/reference-index-rows/judge/reports/`
  → no output; no hunter report was edited. `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `1`; the rejected finding is intact.
- `git --no-pager diff --name-only e52ba818^..e52ba818 -- .akrogon/reference-index-rows/design.md` → no
  output; the creation-locked design is still byte-unchanged.
- `git status --porcelain` → empty before this attempt's first edit.

The verdict's three open gaps are unchanged: this attempt touches one item record and no code, so the
inherited `js-yaml` resolution defect and the inherited `.dependency-cruiser-known-violations.json`
baseline stand exactly as recorded, and round-1 open gap 2 stays closed by `F-framework-judge-0-12`.

### One defect observed and left to its own round

`.akrogon/reference-index-rows/verification.md:3` carries `revision: 0dedd832361388f48928b764be2b51c6d0b679d8`,
which `git merge-base --is-ancestor 0dedd832 HEAD` → `exit=1` reports is not on the branch, and its
`:5` merge base still reads `05de8ad0` where `git merge-base main HEAD` now returns `97f9481e`. That
is the same class of rebase damage repaired here, but on a record that rounds 5 and 6 own
(`b3dd2b14 repair(reference-index-rows): repin verification gate revision`), not round 2. No round-2
accepted finding names it and neither `F-framework-judge-0-9`'s acceptance check nor any contract
command depends on it, so it is recorded here and left alone rather than repaired out of scope.

spend: total=4149052 tokens (input=92, cache-write=182415, cache-read=3927334, output=39211), harness=Claude Code, source field `message.usage` summed over the 46 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/58bc27b4-b41a-41a6-8079-e25aaa409345.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `58bc27b4-b41a-41a6-8079-e25aaa409345`, role=repair-round-2, seat=framework-verifier-0, attempt 4, measured immediately before this artifact's commit.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
changes no persistent lifecycle state.
