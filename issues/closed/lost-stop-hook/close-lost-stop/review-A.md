# Review A: close-lost-stop

Base reviewed: `e01fc9d3f14f8101930502c1ecd30c6a9b6837e1` (= origin/main)
Head reviewed: `99a0649dd1a3cb1d8cc9a7dba8037a21ebfb2ee1` (tests `be56d00af` + product `99a0649dd`, 7 files, +458/-80)

## Verification evidence

- `akrogon verify` run `0ef7073b-b0d7-4899-ad42-31486423c57a` on `99a0649dd`: `cheap` green, status 0 (`~/.akrogon/verify-passes/0ef7073b-*/`).
- Criterion greens on the head's content: `ls-lrr-green2` (8 pass), `ls-par-green`, `ls-eer-green`, `ls-ssh-green` (1 pass each), `ls-files-green` (135), `ls-pruned2` (18), `ls-recheck-regress` (324), `ls-stop-regress` (119), `ls-rest-regress` (198), `ls-verify-cheap` (0). All criterion greens postdate every product and test edit (the last product edit — the verbatim `still running` refusal and `source.agentId` guard key — precedes `ls-pruned2`, `ls-recheck-regress`, `ls-rest-regress`; every test edit is inside `be56d00af`).
- `report.md` names the changed files, run names, receipt and base/head; its account matches the branch.
- Docs: no documented behavior changed — `invoke-contract.md` and `.claude/hooks/AREA.md` describe the replay routes and the ledger at a level unchanged by this leaf (verified by grep: no doc names `no recorded stop`, `no lifecycle evidence` or the old gate). No `AREA.md` sits in the diff.

## Product diff read

- `recheck-completion.ts`: D1 latest-event-is-stop split on all three routes; D2 resume guard inside `legacyTerminalEvidence` keyed on `source.agentId` with the `still running` refusal bypassing `postInspection` (so the deferred route prints it verbatim — confirmed necessary by `ls-pruned`/`ls-pruned2`); `taskStopWithoutLedgerStop` and the unreachable rejudge refusals deleted; `rejudgeLatestWorkerStop` reads the caller-passed entry; header comment updated.
- `hook-state-tracking.ts`: single `judged_latest_event_index` comparison; the `-1`-means-any-start special case is gone by design (judged position already names the start).
- `subagentstop-skill.ts`: `refreshLease` moved after `recordAgentStop`, before `resolveDispatchByAgent` — held and suspended stops still refresh; a payload that fails validation returns `noop` without refreshing, consistent with 2b.

## Findings

### F1 — Fix: criterion 1's claimed-record handback leg has no test that exercises it

`lost-stop c1: a claimed record whose ledger holds only its start completes on a handback transcript` (`lost-receipt-replay.test.ts`) names a handback transcript but seeds `workerTranscript(seed.worker, 'done', TERMINAL_TS)`, which writes a fingerprint + `end_turn` text line — a never-offered *final-reply* transcript, not a `SubagentHandback` exchange. The record's `suspended_stop.agent_transcript_path` therefore points at a final reply, and the code path exercised is the final-reply branch of `legacyTerminalEvidence`, not the `handbackMessage !== null` early return on a claimed record.

- Source: the leaf's own criterion — criterion 1 names "an unbound and a claimed record for a transcript ending on the worker's handback"; plan C1 repeats "claimed `[start]` + handback → `completed`". The unbound+handback shape is proven by `c1a`; claimed+final-reply is proven by c1b as written; claimed+handback by nothing.
- Consequence today: a defect specific to the claimed-record handback path (e.g., `workerTranscript()` returning `suspended_stop.agent_transcript_path` while the handback early-return misreads it, or the guard's `source.agentId` lookup diverging for bound records) passes every committed test.
- Criterion: 1 (named scenario unproven).

Repair shape: swap c1b's fixture to `handbackWorkerTranscript` (which exists in the same file and writes the real handback exchange) at a derived or `suspended_stop`-pointed path, keeping the same assertions; or add the claimed+handback case alongside the (useful, unplanned) claimed+final-reply coverage.

## Nits

- N1: c1b's name misdescribes the seeded fixture (folded into F1's repair either way — the name should match whatever transcript it seeds).
- N2: `lost-stop c2` bundles two resume-guard refusals in one test (equal-ms and `[start,stop,start]`); consistent with the file's existing multi-arm cases, no consequence.

## Verdict

`fix` — F1 is a criterion-named scenario with no covering test. Repairs needed only for F1 (+N1 incidentally).
