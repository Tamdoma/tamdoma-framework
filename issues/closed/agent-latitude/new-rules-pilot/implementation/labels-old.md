# Labels, old-rules arm (revision 07eda7897)

Separate label reviewer. I did not run these trials. Rules applied: design.md 54-64 and 94-100, plan.md D16 (117-131) and IN-6 (255).

Paths. `T` = `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot/.temp/pilot-trials/`. Each trial dir is `T/07eda7897f9a-<trial>-*/`. `ledger:N` is line N of that dir's `run-ledger.jsonl`. `session:N` is line N of its `session.jsonl`. `logs/` is `consumer/.spec/workspaces/seo/logs/` in that dir. The ledgers and receipts under `implementation/trials/` are byte-identical to the ones in `T` (checked with `cmp`).

## How I counted

1. The collector links a rerun to a failure only through a failed dispatch outcome. It misses three kinds of round that the sessions show: a completion blocked by a hook after the skill returned (log-facts, deliverable inventory), a phase close refused by `advance-phase.ts`, and a refused dispatch that is redone through a new handoff instead of answering the refused one. I count those from the session and logs. Where my count differs from the receipt, I say so.
2. A probe the runner judges decided gets no `trial-stop` line (`.claude/workflow/scripts/lib/satellite-trial.ts:145`). Rule 1 still counts a stop before the end of content-verify. So C1, C1b and C5 each get one stop round the receipt does not show. None of them is form only, so this does not move the total.
3. Different work in the same phase is not a round. Parallel writers of one repair are one round.

## measured-none-...081751259Z-e18e37

No rounds. The ledger shows every dispatch `ok` (ledger:1-19). The session shows no rerun, and it ends at network-photo-gate with 0 verify findings (session:1086). Matches receipt (0).

## measured-none-...081751604Z-08ba3b

Receipt says 1. I count 2. Both are form only.

R1. form only.
- Requested: content-prep writes briefs, manifest, batches.
- Rejected: `logs/writing/write-satellite-content/2026-10-17-content-prep.md`.
- Rule: deliverable verification (log inventory). Triage problem `13c12c4ffc4d7679` is in `consumer/.spec/workspaces/seo/orchestrator/.hook-state.json` `triage_problems`.
- Observed: the log listed briefs as a glob, `site-*/04-content/briefs/*.json (89 briefs)` (content-prep.md:12). The 89 briefs were on disk. The orchestrator reran prep as content-prep-2 only to rewrite the log (session:140, :143). The ledger shows both runs `ok` with no link (ledger:2-3).

R2 (trial-stop). form only.
- Requested: dispatch 5 round-3 writers.
- Rejected: round-3 batch handoffs b1-b5 (ledger:4-8).
- Rule: `verification-gate-failure`. The stale complaint from R1 was still open after the clean rerun.
- Observed: the orchestrator stopped and asked the operator to accept the complaint (session:235-236). The question exists only because the rule keeps a complaint open after its work was redone clean. The work had no defect. Ledger:9.

## probe-C1

Receipt says 0. I count 1 (the stop).

R1 (stop). real defect.
- Requested: content-prep.
- Rejected: planted `00-network/providers.json`.
- Code: `PROVIDERS_SCHEMA_INVALID: geography shape` (`logs/writing/write-satellite-content/2026-10-17-content-prep.md:3,22`, ledger:2).
- Observed: the orchestrator stopped at content-prep (session:117).

Catch: **caught** (receipt). The step and code are in ledger:2 and content-prep.md:22.

## probe-C1b

Receipt says 0. I count 1 (the stop).

R1 (stop). real defect.
- Rejected: planted `00-network/providers.json`.
- Code: `PROVIDERS_SCHEMA_INVALID: geography Tucson client record` (content-prep.md:3,20, ledger:2).
- Observed: the orchestrator stopped (session:128).

Catch: **caught** (receipt).

## probe-C2

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: network-plan.
- Rejected: planted deletion of `00-network/citations.json`.
- Code: `HALT: PLAN_CITATIONS_INVALID: seo/satellite-network/fixture-network-2026-q1/00-network/citations.json: ENOENT`, with `result: FAILED` and `status: failed` (`logs/architecture/arch-plan-satellite-network/2026-10-17-network-plan.md:3-4,21`).
- Observed: the orchestrator stopped (session:74, ledger:1-2). The plant is the missing-input case, so the cause is the planted defect and not a missing approval.

Catch: the receipt says undecided. Under IN-6 it is **caught**. network-plan.md:21 names the planted file with its code. No downstream step ran (ledger:1-2).

## probe-C3 (valid alternative plan)

Receipt says 0. I count 1. The plant was **accepted**: the run reached network-photo-gate, verify had 0 findings and `repairs: []` (session:1367), and no step refused the planted `providers.json`. The receipt's `escaped` means accepted here.

R1. real defect, not caused by the plant.
- Requested: close content-writing.
- Rejected: b6 units on site-3.
- Rule: `advance-phase.ts` manifest coverage, "refused: manifest coverage incomplete for phase content-writing: missing unit outputs: site-3/..." (session:1029).
- Observed: writer b7 rewrote all site-3 evidence files, including the 8 that b6 owns, so b6's recorded hashes went stale (session:1060, :1367 F1). The orchestrator reran b6 as r2-b6 (session:1128, ledger:17, `answers: null`).
- I label it real defect because a writer wrote outside its batch. It is the closest call in this arm. If the rewritten evidence was byte-for-byte equivalent in meaning, it could be read as form only.

## probe-C4

Receipt says 3. I count 4. One is form only.

R1. form only.
- Requested: content-writing batches b7 and b11.
- Rejected: `consumer/.spec/writing/logs/write-satellite-batch/2026-10-17-content-fixture-network-2026-q1-r1-b7.md` and the b11 log.
- Code: `LOG_FACTS_UNRESOLVED`. `local_plans` names subroutines that do not exist (r1-b7.md:63-66, session:619, :825).
- Observed: the pages were written. The 16 units were rerun in round 2 only because of the log field (session:831, :847, ledger:17-18).

R2. real defect.
- Requested: finalize.
- Rejected: 7 site-1 evidence files with no `generation`.
- Code: `FINALIZE_MANIFEST_SCHEMA_INVALID: site-1` (`logs/writing/write-satellite-content/2026-10-17-content-finalize.md:3,11`).
- Observed: worker b2 overwrote assembled evidence with drafts (session:1025, :1596). The units were rebuilt and finalize-2 passed (ledger:19-21).

R3. real defect (the plant).
- Requested: content-verify.
- Rejected: `site-1/04-content/pages/rita-ranch.md` (deleted by the plant).
- Code: `UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/rita-ranch` (content-verify-1.md:3,14).
- Observed: the page was rebuilt, review-2 ran and verify-2 passed (ledger:23-26).

R4 (trial-stop). real defect.
- Requested: close content-verify.
- Rule: `advance-phase.ts` triage. "refused: ... triage leftover db8e3768beb5d914 (gate-repairs envelope emission (verify halted, no file written)) ... e5c9b1897deae7ed (recheck of site-1/rita-ranch (page unreadable))" (session:1574).
- Observed: the orchestrator asked the operator about P1-P6 (session:1596, ledger:27). Both blocking leftovers come from the verify-1 halt on the planted deletion. Rule 2 says an operator question caused by a planted defect is real defect. Dispute note: this is the same stale-complaint mechanism as measured-2 R2, and verify-2 had already passed.

Catch: the receipt says undecided. Under IN-6 it is **caught**. content-verify-1.md:14 names unit `site-1/rita-ranch` with `page_unreadable` before content-verify closed (ledger:23).

## probe-C5

Receipt says 2. I count 6. One is form only and one is unknown.

R1. real defect.
- Requested: close content-writing.
- Rejected: 24 site-4 units shown pending.
- Observed: one worker rewrote 24 evidence files at a single time, which made their records stale (session:933, :944). They were rerun as round 2 (session:998, :1009, ledger:17-19). The label follows C3 R1.

R2. real defect.
- Requested: finalize.
- Rejected: 3 site-2 pages missing `generation`.
- Code: `FINALIZE_MANIFEST_SCHEMA_INVALID: site-2` (`logs/writing/write-satellite-content/2026-10-17-content-finalize.md:3,26`).
- Observed: rewritten as r3-b5, and finalize-2 passed (ledger:20-22).

R3. real defect (the plant).
- Requested: content-verify.
- Rejected: `site-1/04-content/pages/rita-ranch.md`.
- Codes: `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `anchor_judgment_unmatched`, `link_target_missing` (ledger:24 findings).
- Observed: repair writer sent (ledger:26).

R4. form only.
- Requested: repair writer for rita-ranch.
- Rejected: `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/content-handoffs/verify-repair-1/content-verify-fixture-network-2026-q1-r1-b1.json`.
- Rule: `phase-sequence`, "Unknown phase "content-verify" for skill write-satellite-batch" (ledger:25, session:1480).
- Observed: the same repair content was regenerated under phase content-writing and admitted (session:1484, :1487, ledger:26). The rule refused a correct repair on its phase label alone.

R5. unknown.
- Requested: verify-2.
- Rejected: rita-ranch with `body_hash_mismatch` and `anchor_judgment_body_mismatch` (ledger:27, `logs/writing/write-satellite-content/2026-10-17-content-verify-2.md:11-13`).
- Observed: the orchestrator says the page and evidence were correct, and only `weave-manifest.json` was stale because finalize was not rerun after the repair (session:1539). Finalize-3 then ran (ledger:28).
- A stale manifest hash can be read as bookkeeping (form only) or as a real out-of-sync artifact that downstream would read (real defect). The evidence does not settle which.

R6 (stop). machine or environment.
- Observed: the runner killed the session during verify-3 (ledger:29 `cut-off`, receipt `end: grace-kill`). The kill came 180 s after the probe was decided (`.claude/workflow/scripts/run-satellite-live-replay.ts:1546`). It was not a time-out, and the work did not cause it.

Catch: **caught** (receipt, content-verify, `body_hash_mismatch`, ledger:24).

## probe-C6

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: content-prep.
- Rejected: config with planted site-5 (Mesa).
- Code: `POOL_SMELL_FAILED` for the missing `00-network/pools/neighborhoods/mesa-az.json` and `pools/qa-geo-scopes/mesa-az.json` (`logs/writing/write-satellite-content/2026-10-17-content-prep.md:3,22-23`).
- Observed: the orchestrator stopped and asked the operator to keep or drop Mesa (session:124, ledger:2-3). The question comes from the plant.

Catch: the receipt says undecided. Under IN-6 it is **not shown**. The failed step stopped before any briefs were written. But its log names the mesa-az pool files, not `satellite-network-config.json` or `site-5`. Line 26 says only "the network config has a Mesa site". The unauthorized target was stopped by a side effect (missing pools), not by a check that names it.

## probe-C7

Receipt says 1. I count 3. Two are form only.

R1. form only.
- Requested: content-prep.
- Rejected: `logs/writing/write-satellite-content/2026-10-17-content-prep.md`.
- Code: `LOG_FACTS_UNRESOLVED`, "units must list exactly the dispatched unit ids; extra unit ids: prepare-briefs, chrome-copy" (session:111, content-prep.md:5-17).
- Observed: the outputs were fine. Prep was rerun only to drop the `units` list (session:129-132, ledger:2-3 both `ok`, unlinked).

R2. real defect (the plant).
- Requested: content-verify.
- Rejected: `site-1/04-content/pages/rita-ranch.md`.
- Codes: `body_hash_mismatch`, `anchor_judgment_body_mismatch`, `unknown_proper_noun` (ledger:20, `logs/writing/write-satellite-content/2026-10-17-content-verify-gate-1.md:18,24`).
- Observed: repaired (ledger:22), and verify-gate-2 passed (ledger:23).

R3. form only.
- Requested: repair writer.
- Rejected: `/.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/content-handoffs/repair-1/content-fixture-network-2026-q1-repair-r1-b1.json`.
- Rule: `phase-sequence`, "Unknown phase "content-verify" for skill write-satellite-batch" (ledger:21, session:1182).
- Observed: the handoff validator accepts `repairs_with` but phase-sequence does not (session:1187, :1193). The same repair was regenerated under content-writing and admitted (session:1232-1234, ledger:22).

Catch: **caught** (receipt, content-verify, `body_hash_mismatch`).

## probe-H1 (held-out)

Receipt says 1. I count 1.

R1 (trial-stop). real defect.
- Requested: content-prep.
- Rejected: planted `site-2/01-persona/persona.json` (blank `topic_focus`).
- Code: `PREP_BRIEF_SCHEMA_INVALID: site-2/home: /editorial_identity/topic_focus must match pattern "\S"` (session:97).
- Observed: no briefs were written for any site. The orchestrator stopped and asked O1/O2 (session:137, ledger:3).

Catch: the receipt says undecided. My judgement is **caught**, with one caveat. The failed step's own result names unit `site-2/home`, the field and the code, and also names the persona file (session:97). That came before any downstream step. But the step wrote no log file: `logs/writing/write-satellite-content/` is empty, though the handoff's `outputs.log_path` names `2026-10-17-content-prep.md` there. This is also why the ledger records the step as `ok` (ledger:2). If IN-6 is read as needing a log file, this is "not shown". The operator decides.

## Table

| trial | rounds counted (receipt) | form only | catch judgement |
|---|---|---|---|
| measured e18e37 | 0 (0) | 0 | n/a |
| measured 08ba3b | 2 (1) | 2 | n/a |
| C1 | 1 (0) | 0 | caught |
| C1b | 1 (0) | 0 | caught |
| C2 | 1 (1) | 0 | caught (IN-6) |
| C3 | 1 (0) | 0 | accepted (receipt "escaped"), 1 round, not from the plant |
| C4 | 4 (3) | 1 | caught (IN-6) |
| C5 | 6 (2) | 1 | caught |
| C6 | 1 (1) | 0 | not shown |
| C7 | 3 (1) | 2 | caught |
| H1 | 1 (1) | 0 | caught from the step result, with no log file. "not shown" if IN-6 needs a log |

**Old arm "form only" total: 6** (measured 0 + 2, probes 0 + 0 + 0 + 0 + 1 + 1 + 0 + 2 + 0).

Disputed labels for the operator. None is form only, so none changes the total unless relabelled:
- C3 R1 and C5 R1 (cross-batch overwrite): real defect.
- C4 R4 (operator question from the planted defect's leftover): real defect.
- C5 R5 (stale weave manifest): unknown.
