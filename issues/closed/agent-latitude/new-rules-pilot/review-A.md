# Review A: new-rules-pilot (check.review, initial)

- Base: `07eda7897` (AKROGON_BASE). Reviewed head: `1c19aadd1`. This is an empty `Test-Change:` trailer commit with the same tree as `54f93dfb3`.
- Inputs read: `brief.md`, `design.md`, `plan.md` (with IN-1 to IN-7), `implementation/report.md`, `labels-old.md`, `labels-new.md`, the "Pilot result addition 2026-10-17" section of `issues/chart/agent-latitude/forks/pilot.md`, and the diff (111 files).
- Verdict: **nits**.

## Verification on the reviewed head

The quick-round fix changed `log-facts.ts` and `frontmatter-utils.ts`. The T1 and T2 proofs import these files, and the last proof runs were on `e3f34d783`, so every criterion proof was rerun at `1c19aadd1`:

| criterion | check line |
|---|---|
| 1, 2 | `check review-a-t1: 0 .../implementation/check-review-a-t1-1792253912781-3991943.log` (294 pass) |
| 5, 8 | `check review-a-t2: 0 .../implementation/check-review-a-t2-1792253913222-4007405.log` (14 pass) |
| 4 | `check review-a-t3: 0 .../implementation/check-review-a-t3-1792253914849-4008306.log` (7 pass) |
| 6, 7, 8 | `check review-a-t4t5: 0 .../implementation/check-review-a-t4t5-1792253915687-4011652.log` (23 pass) |
| 7 | `check review-a-link-plan: 0 .../implementation/check-review-a-link-plan-1792253916159-4013749.log` |
| quick-round fix | `check review-a-logfacts: 0 .../implementation/check-review-a-logfacts-1792253915920-4013231.log` (33 pass; this includes the batch.parent case and the `page-kind-ghost` refusal) |

`akrogon verify` is green on the `54f93dfb3` tree, as the report records. The move into `check.review` accepted it.

## Criterion 9 under the operator's quick-round rule

- **Replay.** I read the replay log (`check replay-local-plans: 0`). It shows 16 refused logs and all 16 now admitted. I also checked whether a second rule refused the same logs, because most of them are over the 2400-character log-size limit.
  - Across all trial sessions, `[BLOCK][log-size]` appears only in `6f38bf`, at session:1032-1034 on r2-b12. The report already keeps that round.
  - In the default `balanced` profile, log-size only warns (`validation-profile.ts:50`). So no other replayed log was also refused by log-size.
  - The text "local_plans lists subroutine ids with no file" appears only in the sessions of new 6f38bf, fa960a, C5 and C7. Old C4's refusal was matched from its log, through the replay. This matches the operator's note that 1 of the old 6 rounds had this cause.
- **Totals.** Old 6 − 1 = 5, and new 11 − 7 = 4, so 4 < 5. The C5 receipt at `54f93dfb3` says `caught`, `body_hash_mismatch`, on `site-1/rita-ranch`. C6 is a miss in both arms, which the rule reports apart. The labels show no defect accepted. Criterion 10 is read as the rule says: `check criterion10-quick-round: 0`, and the diff from `e3f34d783` to `54f93dfb3` contains only the fix's four files.
- The pass rule holds as the operator wrote it.

## Docs and AREA

- `.claude/skills/AREA.md` (37 lines) adds one pointer, `.claude/skills/_shared/libraries/artifact-contract.ts`, and that path exists. The other unresolved tokens in the listing are pre-existing skill-relative file names and field names. None of them comes from this diff.
- Leftover-term grep:
  - `pending_halt` and `pending-halt` remain only in tests (N1, N2).
  - `verified_inputs` remains only in producers and fixtures. Admission ignores it, per D3 (N3).
  - The old link-plan schema path has no references left.
- `handoff-schema.md:176` states the new admission rule correctly.
- `_shared/log-facts-contract.md:12` describes `local_plans` more narrowly than the code now behaves (N4).

## Fixes

None.

## Nits

- **N1.** `.claude/hooks/tests/harness/fixtures/posttool-skill-baseline.json` still has the case `skill_halt_sets_pending_halt`, with the description "should set pending halt state". D14 lists this baseline for deletion. The case only asserts `exitCode: 0`, so it passes today and catches nothing about halt state.
  - Deferred because nothing fails and nothing is wrong today.
  - Promote to a Fix if a harness check reads the case name or description as behavior.
- **N2.** `.claude/hooks/tests/subagent-stop-handler.test.ts:530` still reads `pending_halt` in `halted || noGrowth`. D14 lists it. The `halted` branch can no longer be true, so the test passes only through `noGrowth`.
  - Deferred because the assertion still guards the no-progression outcome.
  - Promote to a Fix if `noGrowth` turns out not to cover the veto case.
- **N3.** Producers still write `verified_inputs`, for example `_shared/scripts/batch-size-fit.ts:92`, `record-composition-spine.ts` and `record-mockup-bundle.ts`. `types/contracts.ts:157` keeps the optional field. D3 admits and ignores the key, so the behavior is correct. The key is dead weight in every handoff these producers write.
  - Promote to a Fix if a reader treats the key as meaningful again.
- **N4.** `_shared/log-facts-contract.md:12`, which `renderLogFactsContract()` renders and `execution-log.md` points skills to, says each `local_plans` id "must resolve to `.claude/skills/<skill>/subroutines/...`". Since `54f93dfb3`, an id also resolves under the skill's `batch.parent`.
  - No refusal follows from obeying the narrower text, and the trial batch workers already list parent ids. So there is no consequence today.
  - Promote to a Fix if a batch worker drops or rewrites parent ids citing this line, and that costs a round.
- **N5.** The pass margin is one round. If the disputed labels fa960a R4 and C3 R1 (`labels-new.md`) counted as form only, the new total would be 6 against the old 5. The rule is applied with the reviewer's labels as written: real defect, low confidence. The C5 probe at the new head had its rounds left unlabelled and was used for the catch only, as the rule allows.
  - Promote to a Fix if the operator relabels either disputed round.
- **N6.** The report header names `54f93dfb3` as the committed head. The head is now `1c19aadd1`, an empty trailer commit with the same tree. This is not material to verification.

## Operator actions

None.
