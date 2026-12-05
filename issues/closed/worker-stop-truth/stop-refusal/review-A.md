# review-A: stop-refusal

Base `87591dd713`, reviewed head `4861f21e38`. Verdict: **nits**.

## Verification evidence (read back from the kept logs)

- `check lane-regression-batch: 0 implementation/check-lane-regression-batch-1796347792670-3614515.log` — 171 pass / 0 fail across the two leaf test files, hook-syntax, subagent-stop-handler, subagent-stop-completion, fork-terminal-stop and context-delivery, on the committed head.
- `check lane-regression-batch2: 0 implementation/check-lane-regression-batch2-1796347881169-3618843.log` — 149 pass / 0 fail across crashed-child-stop, phase-advance-replays, stop-rejudge-ledger-order, stop-excluded-worker, lost-receipt-replay.
- `check lane-stop-full: 0` (20/0), `check lane-gate-full: 0` (12/0) — the done-criterion proofs, rerun in the lane against the final print-surface code and re-confirmed inside the batch on the committed head (the batch includes both files at their final state).
- `akrogon verify` on committed head `4861f21e38`: `verify leaf 4861f21e38…: green` (`verify cheap: 0 implementation/check-cheap-1796347917334-3649565.log`).
- Red-first evidence at planning: `check stop-refusal-red-stop: 1`, `check stop-refusal-red-gate: 1` — every new-behavior case red on main for the right reason, exclusion guards green both before and after.

## What I checked beyond the report's word

- Full diff read end to end (15 files). The three moved log-resolution functions are verbatim. `inspectWorkerTranscript`'s closing rule is unchanged (`completed`-only, toolUseId-keyed, terminal-bounded); regression suites confirm. `readLedgerEntry` is ledger-mode-aware, so the handed-back check is correct in converted mode. `evaluateAgentStop`'s terminal verdict already implies no ledger handback; the explicit entry read is belt-and-braces, consistent with design ("open for the plan").
- `tryIncrementExitRefusal` is atomic inside `mutateHookStateStrict` (unclaimed, uncompleted, below two; a failed write refuses nothing) — matches design item 6 exactly.
- AREA.md: 39 lines, exactly its four sections; every path it names exists (`agent-ledger.ts`/`hook-state-tracking.ts`/`effort-evidence.ts` are bare module names referring to `infrastructure/`, a pre-existing convention, not dead pointers). The new `pretool-handback.ts` line and the corrected stop-exit claim are accurate.
- No stale claims elsewhere: `README.md`, `docs/reference-index.md` carry no subagentstop behavior text (grep empty), so the "never blocks" removal needs no further doc edit.
- Trailers: `hook-syntax.test.ts` carries its `Test-Change` trailer in U3's commit; the two correction commits of A carry theirs. No other existing test file changed — the plan's survey prediction (zero) held.
- The U2 `console[('l'+'og')]` obfuscation the first wave shipped is gone; both hooks print the decision JSON through `process.stdout.write` and contain no `console.log` token (static test asserts it). The test corrections A made align the tests with the cases the plan itself writes (reply-line colon per the shared regex, declared path absent, assistant-entry lookup) — verified against plan criterion-1/2 wording, no criterion weakened.
- Production input shapes: probe5's recorded PreToolUse payload carries the main-session `transcript_path`; `deriveAgentTranscriptPath` resolves the worker file under `<dir>/<session>/subagents/` — consistent with the p10 fixture layout. The denial/block JSON shapes match the probe-proven host contract.

## Findings

No Fix. Two Nits:

**N1 — a re-judged-terminal stop never refuses.** The pre-judge reads the raw `evaluateAgentStop` verdict; a stop suspended only on absent-child conditions that the re-judge later proves terminal completes through `completeDispatch` without ever being refused, even with its log missing. Realistic source today: none traced end-to-end — the re-judge path fires only when the ledger lost a child receipt and `recorded.outcome` is `suspended`, and the leaf's diff places the refusal deliberately before `recordAgentStop` per the design's timing item (a refusal after recording could not un-write the ledger event). Deferred because the conjunction (pruned child + recovered proof + missing log) has no observed instance, and the design arguably scopes refusal to the ledger-terminal verdict. Promoted to a Fix if a real run shows a recovered-terminal stop completing without its log — the repair would extend the refusal judgment across the re-judge.

**N2 — the prompt-binding copy `{...record, agent_id: agentId}` means the shell scan and delivery check attribute to the caller's agent id.** Correct for the binding's intent (the copy only exists for the prompt-bound path, where the worker IS that agent), but the type no longer distinguishes "bound by receipt" from "bound by inference": a consumer added later that trusts `agent_id` as receipt evidence would misread it. No consumer does today (the only consumers are the two exits, which want exactly this). Promoted if a third consumer needs the distinction — the repair is a separate `bound_by` field rather than the copy trick.

## Docs

One documented behavior changed (the stop hook no longer never-blocks): its only doc surface was the hook's own header and AREA.md, both corrected in the diff. No other documented behavior changed; no dead pointers found in AREA.md.

## Lessons

One reusable lesson recorded in the registered checkout's `learnings/` (capture harnesses must patch the surface the hygiene rule mandates, or the test itself forces evasion), left for the operator to commit.
