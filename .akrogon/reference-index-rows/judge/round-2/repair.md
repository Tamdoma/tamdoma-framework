# Judge repair — reference-index-rows — round 2

round: 2
verdict: `.akrogon/reference-index-rows/judge/round-2/verdict.md`
branch: worktree-reference-index-rows
worktree: /home/ivan/Work/infra/akrogon-repos/framework/issues/worktrees/reference-index-rows
merge_base: 587b98de829152fa9d83c3fe458f8f9bc3c57859
pre_repair_head: a16789c6b56b0fa2d30cbf599d503fc48ebd8f0e
repair_commits: db7c1c596dc573ca18c321a0bc8b45032e06d260, b8f410dbcb049e9d41815cd10ee635ed45142bdd
seat: framework-verifier-0, role=repair-round-2, attempt 1 (repairs landed), attempt 2 (independent re-verification, `## Attempt 2 re-verification`)

spend: total=2281422 tokens (input=62, cache-write=123770, cache-read=2138372, output=19218), harness=Claude Code, source field `message.usage` summed over the 31 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/195848c9-fd40-401e-b3b5-85643d76e99e.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `195848c9-fd40-401e-b3b5-85643d76e99e`, role=repair-round-2, seat=framework-verifier-0, attempt 1, measured immediately before this artifact's commit.

spend: total=1816758 tokens (input=52, cache-write=105397, cache-read=1692389, output=18920), harness=Claude Code, source field `message.usage` summed over the 26 assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/8e53a84a-76dc-42ba-8d43-2487bafa2c68.jsonl`. No `costUSD` field is recorded for this session, so no USD figure exists to report. Model `claude-opus-5[1m]`, session `8e53a84a-76dc-42ba-8d43-2487bafa2c68`, role=repair-round-2, seat=framework-verifier-0, attempt 2, measured immediately before this artifact's commit.

## Fixes

- [x] F-framework-judge-0-8 b8f410dbcb049e9d41815cd10ee635ed45142bdd (also db7c1c596dc573ca18c321a0bc8b45032e06d260) — the finding's acceptance probe, red at `a16789c6` and green at `b8f410db`: `bun -e '...QA revision pin vs HEAD chunk-01.md blob...'` → at `a16789c6` `no revision pin in the QA report`, `exit=1`; at `b8f410db` `pinned_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024 head_blob=20e80e345b4cabb76ea4660b96f6203bcc0e6024`, `exit=0`. `qa/chunk-01.md` was rewritten at the repaired revision: it now carries `revision: db7c1c596dc573ca18c321a0bc8b45032e06d260`, the `:11` audit row is labelled "no-regression check only, not the row proof" with the reason it cannot prove the criterion, the `:12` satellite-token row now states the exactly-one-row check actually run (`grep -cF "| \`$p\` |" ... = 1`) instead of the old presence-only claim, and the `:13` Purpose-anchor row now cites the two row-anchored greps at `chunk-01.md:34`. All four current `## Verification` commands were re-run by this seat at `db7c1c59` before the report was written: row proof `exit=0`, drift audit `exit=0`, anchored Purpose greps `exit=0`, pathset `exit=0`; the two discriminating commands against `git show 587b98de:.claude/docs/reference-index.md` → `exit=1` and `exit=1`.
- [x] F-framework-judge-1-3 db7c1c596dc573ca18c321a0bc8b45032e06d260 — the finding's acceptance check: `grep -F '| Satellite token reference-index rows | PASS |' .akrogon/reference-index-rows/chunk-01.md | grep -Fq '.akrogon/reference-index-rows/judge/round-1/repair.md'` → `exit=0` at `db7c1c59`; the same command at `a16789c6` → `exit=1`. The checkpoint's `### Verification state` proof cell now reads `` `.akrogon/reference-index-rows/qa/chunk-01.md`, `.akrogon/reference-index-rows/judge/round-1/repair.md` ``, so a successor resuming from the checkpoint reaches the committed repair proof. Per the verdict's routing this is applied as the union with `F-framework-judge-0-8`, not alone: the QA artifact was corrected as well, so `qa/chunk-01.md:12,30` no longer overstate what was run.
- [x] F-framework-judge-0-9 db7c1c596dc573ca18c321a0bc8b45032e06d260 — the finding's acceptance check: `grep -q 'design.md:56' .akrogon/reference-index-rows/verification.md && grep -q 'design.md:46' .akrogon/reference-index-rows/verification.md` → `exit=1` at `a16789c6`, `exit=0` at `db7c1c59`. A `## Corrections to creation-locked design lines` section was appended to `.akrogon/reference-index-rows/verification.md` carrying both corrections verbatim from `judge/round-1/repair.md:33-34`, each naming its `design.md` line and the command that measures it: for `design.md:56` the exactly-one-row check (`exit=0` at `HEAD`, `exit=1` against `git show 587b98de:.claude/docs/reference-index.md`), for `design.md:46` `sed -n '23,24p' .claude/docs/reference-index.md` → `| Path | Purpose | Related Docs |` and `|---|---|---|`, three columns. `design.md` is byte-unchanged: `git --no-pager diff a16789c6..HEAD -- .akrogon/reference-index-rows/design.md` produces no output. No amendment ruling was sought, because the verdict authorised this branch explicitly and it settles the choice without a question.

- [x] F-framework-judge-0-10 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-10 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-0-11 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-11 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-0-12 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-12 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-0-13 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-0-13 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-1-4 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-4 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-1-5 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-5 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.
- [x] F-framework-judge-1-6 0c73f04613b1ca55223de69ef0df3b7c7e848315 No code change required by the committed verdict, judge/round-2/verdict.md row F-framework-judge-1-6 and its Repair routing section. The accepted CHECKED evidence remains applicable: the repair delta changes only item artifacts, as verified in this commit under Regressions checked in the repair delta and Attempt 2 re-verification.

Seven accepted `CHECKED` blocks — `F-framework-judge-0-10`, `F-framework-judge-0-11`, `F-framework-judge-0-12`, `F-framework-judge-0-13`, `F-framework-judge-1-4`, `F-framework-judge-1-5`, `F-framework-judge-1-6` — route no repair action per the verdict's `## Repair routing`, and none was taken. No hunter report was edited by this seat and no rejected finding was erased; `git --no-pager diff --name-only a16789c6..HEAD -- .akrogon/reference-index-rows/judge/reports/` produces no output, and `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md` → `1`.

## Regressions checked in the repair delta

The delta is `git --no-pager diff a16789c6..HEAD`: `chunk-01.md` (one proof cell), `verification.md`
(one appended section) and `qa/chunk-01.md` (rewritten). No path outside
`.akrogon/reference-index-rows/` changed, so no runtime, `issues/.scripts/`, test or index path is in
the delta.

- `git --no-pager diff --name-only a16789c6..HEAD -- . ':!.akrogon/reference-index-rows/'` → no output.
- All four `chunk-01.md` `## Verification` commands re-run at `db7c1c59`: row proof `exit=0`, drift
  audit `exit=0` with `{"base_ref":"587b98de829152fa9d83c3fe458f8f9bc3c57859","head_ref":"worktree-reference-index-rows","rows":[],"unscriptable_reasons":[]}`, anchored Purpose greps `exit=0`, pathset `exit=0`.
- Implementation pathset unchanged at `HEAD`:
  `test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'` → `exit=0`.
- `git --no-pager diff --check a16789c6..HEAD` → no output, `exit=0`.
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

- `git --no-pager diff --name-only a16789c6..HEAD -- . ':!.akrogon/reference-index-rows/'` → no output.
- `git --no-pager diff --name-only a16789c6..HEAD` → `chunk-01.md`, `judge/round-2/repair.md`,
  `qa/chunk-01.md`, `verification.md` only.
- `git --no-pager diff --name-only a16789c6..HEAD -- .akrogon/reference-index-rows/judge/reports/` → no
  output; no hunter report was edited. `grep -c 'F-judge-1-J2' .akrogon/reference-index-rows/judge/round-1/repair.md`
  → `1`; no rejected finding was erased.
- `git --no-pager diff --name-only a16789c6..HEAD -- .akrogon/reference-index-rows/design.md` → no
  output; the creation-locked design is byte-unchanged.
- `git --no-pager diff --check a16789c6..HEAD` → no output, `exit=0`.
- `git status --porcelain` → empty before this attempt's edit.

The verdict's three open gaps are unchanged: attempt 2 made no code change, so the inherited
`js-yaml` resolution defect behind `test-satellite-token-location-gate.ts` and the inherited
`.dependency-cruiser-known-violations.json` baseline both stand exactly as recorded.

## Status

A completed repair returns this item to a fresh hunt round. It does not certify merge readiness and it
changes no persistent lifecycle state.
