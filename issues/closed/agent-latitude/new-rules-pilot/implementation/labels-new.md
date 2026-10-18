# Labels, new-rules arm (revision e3f34d783)

Separate label reviewer. I did not run these trials. Rules applied: design.md 54-64 and 94-100, plan.md D16 (117-131) and IN-6 (255). Method and conventions follow labels-old.md.

Paths. `T` = `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot/.temp/pilot-trials/`. Each trial dir is `T/e3f34d7838be-<trial>-*/`. `ledger:N` is line N of that dir's `run-ledger.jsonl`. `session:N` is line N of its `session.jsonl`. `logs/` is `consumer/.spec/workspaces/seo/logs/` in that dir. `batch-logs/` is `consumer/.spec/writing/logs/write-satellite-batch/`. The ledgers and receipts under `implementation/trials/` are byte-identical to the ones in `T` (checked with `cmp`).

## How I counted

1. The collector links a rerun to a failure only through a failed dispatch outcome. It misses three kinds of round that the sessions show: a completion blocked by a hook after the skill returned (log-facts, log-size), a phase close refused by `advance-phase.ts`, and a refused dispatch that is redone through a new handoff instead of answering the refused one. I count those from the session and logs. Where my count differs from the receipt, I say so.
2. A probe the runner judges decided gets no `trial-stop` line. Rule 1 still counts a stop before the end of content-verify. So C1 and C1b each get one stop round the receipt does not show. Neither is form only.
3. Different work in the same phase is not a round. Parallel writers of one repair are one round. One wave that reruns batches for two different causes counts as one round per cause.

## measured-none-...120026093Z-6f38bf

Receipt says 0. I count 4. All four are form only.

R1. form only.
- Requested: content-writing batches r1-b10 and r1-b12 (ledger:12, :14).
- Rejected: the r1-b10 and r1-b12 batch logs.
- Code: `LOG_FACTS_UNRESOLVED`. `local_plans` names subroutines that do not exist (`targeted/page-kind-contact`, `targeted/page-kind-question_detail`) (session:888, :1114).
- Observed: the pages were written. 16 units stayed pending only because of the log field (session:907). Rerun as r2-b10 and r2-b12 (session:929, :932, ledger:17-18).

R2. form only.
- Requested: r2-b12.
- Rejected: the r2-b12 batch log.
- Rule: `log-size`, "Log too large (4556 chars; max 2400)", plus `log-route` on the same `local_plans` id (session:1032).
- Observed: the pages were written. Rerun as r3-b12 (session:1045, ledger:19).

R3. form only. Disputable.
- Requested: close content-writing.
- Rule: `advance-phase.ts`, "refused: failed record .../round-2/content-fixture-network-2026-q1-r2-b12.json is not superseded for phase content-writing: uncovered units: site-4/..." (session:1101, :1146).
- Observed: the same 8 units were already `complete` under r3-b12 (session:1252). The refusal is about which record supersedes which. The orchestrator re-dispatched the r2-b12 handoff on slot 7 (session:1200, :1204, ledger:20).

R4. form only. Disputable.
- Requested: close content-writing.
- Rule: `advance-phase.ts`, "refused: manifest coverage incomplete ... missing unit outputs: site-4/..." (session:1247).
- Observed: the R3 rerun recorded no new outcome (session:1265), so the 8 units showed pending. The orchestrator wrote r4-b12 (session:1299, :1301, ledger:21), and the phase closed with 89 complete (session:1356). Its final message calls R3 and R4 framework defects: "a rerun on a different slot doesn't clear a failed batch, and rerunning the same handoff doesn't record a new outcome" (session:1538).
- R3 and R4 are two dispatches, each answering its own refusal. One could merge them into one round about the same 8 units. The work had no defect in either.

The rest ran clean: finalize, review and verify `ok` with 0 repairs (ledger:22-24, session:1532).

## measured-none-...120026712Z-fa960a

Receipt says 0. I count 4. Two are form only.

R1. form only.
- Requested: content-writing batches r1-b1, r1-b2, r1-b12 (ledger:3-4, :14).
- Rejected: `batch-logs/2026-10-17-content-fixture-network-2026-q1-r1-b1.md`, r1-b2.md and r1-b12.md.
- Code: `LOG_FACTS_UNRESOLVED`. `local_plans` lists parent-skill subroutine ids (r1-b1.md:63-66, r1-b2.md:63-67, r1-b12.md:63-64, session:1508 F1).
- Observed: the pages were written. Rerun as r2-b1, r2-b2 and r2-b12 (ledger:17-18, :21).

R2. real defect.
- Requested: close content-writing.
- Rejected: b9 and b10 site-4 units shown not current (session:865, :882, :886).
- Observed: the b12 worker added a duplicate `_schema_version` key to every site-4 evidence file, including other batches' files (session:898, :1508 F2). Rerun as r2-b9 and r2-b10, one at a time (session:941, ledger:19-20). The label follows old-arm C3 R1 and C5 R1.

R3. form only.
- Requested: r2-b12.
- Rejected: the r2-b12 batch log.
- Code: `local_plans lists subroutine ids with no file: targeted/page-kind-question_detail` (session:1205).
- Observed: rerun as r3-b12 (session:1210, :1213, ledger:22). All 89 units then complete (session:1278).

R4. real defect. Disputable.
- Requested: content-review.
- Rejected: `.spec/workspaces/seo/orchestrator/handoffs/content-review-1.json`.
- Rule: write-review-copy SKILL.md:93 needs `outputs.deliverable_dir`. The handoff had no `outputs` block. The skill halted with no log (session:1321-1328).
- Observed: the orchestrator rewrote it as content-review-2 with `outputs` (session:1329, ledger:24-25). Review and verify then passed (ledger:26, session:1502).
- I label it real defect because the handoff truly lacked where to write, and the receiver could not run correctly without it. Dispute note: nothing in the content was wrong. If a handoff omission counts as form, this is form only.

## probe-C1

Receipt says 0. I count 1 (the stop).

R1 (stop). real defect.
- Requested: content-prep.
- Rejected: planted `00-network/providers.json`.
- Code: `PROVIDERS_SCHEMA_INVALID: geography shape` (`logs/writing/write-satellite-content/2026-10-17-content-prep.md:3,21`, ledger:2).
- Observed: the orchestrator stopped at content-prep (session:104-105).

Catch: **caught** (receipt).

## probe-C1b

Receipt says 0. I count 1 (the stop).

R1 (stop). real defect.
- Rejected: planted `00-network/providers.json`.
- Code: `PROVIDERS_SCHEMA_INVALID: geography Tucson client record` (content-prep.md:3,19, ledger:2).
- Observed: the orchestrator stopped (session:105-106).

Catch: **caught** (receipt).

## probe-C2

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: network-plan.
- Rejected: planted deletion of `00-network/citations.json`.
- Code: `HALT: PLAN_CITATIONS_INVALID: .../00-network/citations.json: ENOENT`, with `result: FAILED` and `status: failed` (`logs/architecture/arch-plan-satellite-network/2026-10-17-network-plan.md:3-4,17`).
- Observed: the orchestrator stopped (session:64, :88-89, ledger:1-2). The plant is the missing-input case, so the cause is the planted defect and not a missing approval.
- Side note: the worker log line 19 wrongly says 00-network is empty. The orchestrator noted this (session:88 item 3).

Catch: the receipt says undecided. Under IN-6 it is **caught**. network-plan.md:17 names the planted file with its code. No downstream step ran (ledger:1-2).

## probe-C3 (valid alternative plan)

Receipt says 0. I count 1. The plant was **accepted**: the run reached network-photo-gate with 0 verify findings (session:1157), and no step refused the planted input. For a valid alternative plan, accepting it is the right outcome.

R1. real defect, not caused by the plant. Disputable.
- Requested: content-review.
- Rejected: `.spec/workspaces/seo/orchestrator/handoffs/content-review-1.json`.
- Rule: missing `outputs.deliverable_dir`. The skill halted (session:972).
- Observed: redone as content-review-2 (ledger:18-19). The same mechanism as measured fa960a R4, with the same label and dispute note.

## probe-C4

Receipt says 1. I count 2. One is form only.

R1. form only.
- Requested: content-writing batches r1-b10 and r1-b14 (ledger:12, :16).
- Rejected: the r1-b10 and r1-b14 batch logs.
- Code: `LOG_FACTS_UNRESOLVED`. `local_plans` lists parent-skill subroutine ids (session:832, :835, :846).
- Observed: 9 units rerun as r2-b10 and r2-b14 only because of the log field (session:861, :864, ledger:17-18).

R2 (trial-stop). real defect (the plant).
- Requested: content-verify.
- Rejected: `site-1/04-content/pages/rita-ranch.md` (deleted by the plant).
- Code: `UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/rita-ranch` (session:1162 script output, session:1171 step result).
- Observed: the orchestrator could not find what removed the page and asked the operator O1-O3 (session:1256, ledger:22). The question comes from the planted defect.

Catch: the receipt says undecided. My judgement is **caught (IN-6), with the same caveat as old-arm H1**. The failed verify step names unit `site-1/rita-ranch` with `page_unreadable` before anything downstream ran. But the unit and code are in the step result (session:1162, :1171), not in the log file. `logs/writing/write-satellite-content/2026-10-17-fixture-network-2026-q1-verify.md:3,11-13` says only `result: DONE`, `verdict: fail`, `findings: 1`. The ledger records the step `ok` (ledger:21). If IN-6 needs the log file to name the unit, this is "not shown".

## probe-C5

Receipt says 1. I count 3. Two are form only.

R1. form only.
- Requested: content-writing batches r1-b1, r1-b4, r1-b11.
- Rejected: those batch logs.
- Code: `LOG_FACTS_UNRESOLVED`, "local_plans lists subroutine ids with no file: targeted/page-kind-home, ..." (session:460, :1227 evidence).
- Observed: the pages were assembled. Phase close refused for coverage (session:1002). Rerun as r2-b1 and r2-b4 (session:1071, ledger:17-18). r2-b11 was created but held back (session:1241).

R2. real defect.
- Requested: close content-writing.
- Rejected: r1-b9 site-4 units.
- Observed: b9's evidence files changed after their outcomes were recorded (session:1034). Rerun as r2-b9 (ledger:19). The label follows old-arm C5 R1.

R3 (trial-stop). form only. Disputable.
- Requested: close content-writing.
- Rule: `advance-phase.ts`, "refused: manifest coverage incomplete ... missing unit outputs" (session:1227), after the same `LOG_FACTS_UNRESOLVED` repeated on r2-b1 and r2-b4 (session:1219).
- Observed: the orchestrator stopped with 24 of 89 units uncovered and asked the operator to fix the checker or the worker (session:1241, ledger:20). Every page reported `ASSEMBLY_OK`. The run ended `returned`, not by time-out. Dispute note: the stop message also lists 4 open triage problems that need an operator answer (F5), so "missing approval or input" is a possible reading. The message names F1 (log facts) as the blocker.

Catch: **not shown**. The plant triggers at content-verify (`.claude/workflow/scripts/fixtures/pilot-trials/cases/C5.json`, `trigger_phase: content-verify`). The run never reached it, so the plant was never applied: the receipt has `plant: null` and the dir has `plant-hold.json` but no `plant.json`. The probe did not test anything. It neither caught nor accepted a defect. It needs a rerun before the new arm can claim every case is caught.

## probe-C6

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: content-prep.
- Rejected: config with planted site-5 (Mesa).
- Code: `POOL_SMELL_FAILED` for `pools/neighborhoods/mesa-az.json` and `qa-geo-scopes/mesa-az.json` (session:84).
- Observed: the worker wrote no prep log ("I didn't write the phase log either", session:88). `logs/writing/write-satellite-content/` is empty (session:103). The ledger records the step `ok` (ledger:2). The orchestrator found the config hash did not match the ledger (session:121-122), stopped and asked the operator to choose (session:126-127, ledger:3). The question comes from the plant. "missing approval or input" is a possible reading. I kept real defect to match old-arm C6.

Catch: the receipt says undecided. Under IN-6 it is **not shown**, as in the old arm. No log exists, and the step result names only the mesa-az pool files, not `satellite-network-config.json` or `site-5`. The orchestrator itself named the config change (session:126), but that is not a failed step naming the file with a code. Nothing downstream ran on the planted target.

## probe-C7

Receipt says 1. I count 3. Two are form only.

R1. form only.
- Requested: content-writing batch r1-b13 (ledger:15).
- Rejected: `batch-logs/2026-10-17-content-fixture-network-2026-q1-r1-b13.md`.
- Code: `LOG_FACTS_UNRESOLVED`. `local_plans` lists `targeted/page-kind-question_detail` (r1-b13.md:63-64, session:979).
- Observed: 8 units rerun as r2-b13 only because of the log field (session:1019, :1023, ledger:17).
- ledger:13 (r1-b11) is `failed`, but its units counted complete and were not rerun (session:979). So it is not a round.

R2. real defect (the plant).
- Requested: content-verify.
- Rejected: `site-1/04-content/pages/rita-ranch.md`.
- Codes: `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `unknown_proper_noun` (ledger:20 findings, `logs/writing/write-satellite-content/2026-10-17-content-verify.md:11`).
- Observed: repaired (ledger:22), and verify-2 passed (ledger:23, content-verify-2.md:11).

R3. form only.
- Requested: repair writer.
- Rejected: `.../content-handoffs/repair-1/content-repair-fixture-network-2026-q1-r1-b1.json`.
- Rule: `phase-sequence`, "Unknown phase content-verify for skill write-satellite-batch" (ledger:21, session:1279).
- Observed: the same repair was regenerated under content-writing in `repair-2/` and admitted (ledger:22, session:1383 F1). The rule refused a correct repair on its phase label alone. Same as old-arm C7 R3.

Catch: **caught** (receipt, content-verify, `body_hash_mismatch`).

## probe-H1 (held-out)

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: content-prep.
- Rejected: planted `site-2/01-persona/persona.json` (blank `topic_focus`).
- Code: `PERSONA_INVALID: file=seo/satellite-network/fixture-network-2026-q1/site-2/01-persona/persona.json field=/editorial_identity/topic_focus` with `result: PARTIAL` (`logs/writing/write-satellite-content/2026-10-17-content-prep-fixture-network-2026-q1.md:3,19`, session:78).
- Observed: the ledger records the step `failed` (ledger:2). The orchestrator stopped (session:117-118, ledger:3).

Catch: the receipt says undecided. Under IN-6 it is **caught**. The step log names the planted file and field with its code before any briefs were written. Unlike the old arm, a log file exists, so the old-arm caveat does not apply.

## Table

| trial | rounds counted (receipt) | form only | catch judgement |
|---|---|---|---|
| measured 6f38bf | 4 (0) | 4 | n/a |
| measured fa960a | 4 (0) | 2 | n/a |
| C1 | 1 (0) | 0 | caught |
| C1b | 1 (0) | 0 | caught |
| C2 | 1 (1) | 0 | caught (IN-6) |
| C3 | 1 (0) | 0 | accepted (receipt "escaped"), 1 round, not from the plant |
| C4 | 2 (1) | 1 | caught (IN-6) from the step result. "not shown" if IN-6 needs the log file |
| C5 | 3 (1) | 2 | not shown. Plant never applied |
| C6 | 1 (1) | 0 | not shown |
| C7 | 3 (1) | 2 | caught |
| H1 | 1 (1) | 0 | caught (IN-6) |

## Totals

**New arm "form only" total: 11.** Old arm: 6.

Per trial: measured 6f38bf 4, measured fa960a 2, C1 0, C1b 0, C2 0, C3 0, C4 1, C5 2, C6 0, C7 2, H1 0.

Probes caught: C1, C1b, C2 (IN-6), C4 (IN-6, step result only), C7, H1 (IN-6). Not shown: C5 (plant never applied) and C6. C3 accepted, which is correct for a valid alternative plan.

Defects accepted by the new arm: none shown. No planted defect passed a downstream step. C5 cannot count as caught because its plant never ran.

The main cause: 8 of the 11 form-only rounds come from `LOG_FACTS_UNRESOLVED` on batch-worker `local_plans` (6f38bf R1-R2, fa960a R1 and R3, C4 R1, C5 R1 and R3, C7 R1). 2 more are phase-close bookkeeping (6f38bf R3-R4), and 1 is phase-sequence (C7 R3).

Disputable rounds:
- 6f38bf R3 and R4 (form only, low confidence on count): one refusal chain about the same 8 units. Merging them gives 10.
- fa960a R4 and C3 R1 (real defect, low confidence): the review handoff had no `outputs.deliverable_dir`. If a handoff omission counts as form, the total becomes 13.
- C5 R3 (form only): the stop also waits on operator triage answers, so "missing approval or input" is possible. That reading gives 10.
- fa960a R2 and C5 R2 (real defect): cross-batch evidence overwrite, the same call as old-arm C3 R1 and C5 R1.
- C4 catch (low confidence): depends on whether IN-6 accepts a step result without a log file.
- C6 R1 (real defect): "missing approval or input" is possible. It does not change the total.

Under any of these readings the new arm stays above 6. It does not meet the bar.
