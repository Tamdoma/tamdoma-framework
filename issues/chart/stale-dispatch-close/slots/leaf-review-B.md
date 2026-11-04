# Slot B leaf review

Source checked 2026-11-03. Disagreements only; settled holder-proof risk is not reopened.

## forked-final-reply

**R7 — wrong reused helper name.** Design / “Leaf architecture” names `bindAndClaimDispatchAgent` alongside `bindAndClaimDispatchAttempt`. The former does not exist. The actual helper is `.claude/hooks/infrastructure/hook-state-tracking.ts:902`, called by `.claude/hooks/scripts/recheck-completion.ts:650`. Name only `bindAndClaimDispatchAttempt`. No other disagreement with this leaf.

## dead-session-close

**R8 — same-handoff retry inherits the previous attempt's termination.**
- Criterion 1 explicitly requires admitting the same handoff again. `.claude/hooks/infrastructure/hook-state-tracking.ts:334` preserves the old attempt then replaces the dispatch at the same window key, without clearing the window's termination record. Preservation already copies termination into attempt history at `:451`.
- `.claude/workflow/scripts/stop-excluded-worker.ts:316` treats any termination at that window as confirmation before checking the new worker. `.claude/workflow/scripts/advance-phase.ts:433` likewise accepts existence of the window's termination record. Thus the live replacement can inherit the killed worker's termination and be excused when unit proof exists.
- Add the negative case: kill attempt A, admit a live attempt B at the same handoff, then B is neither already termination-confirmed nor excused by A's termination. Allow the minimal admission/termination-state change needed to bind eligibility to the attempt while retaining A's historical proof. The current “reused unchanged” boundary is insufficient.

**R9 — missing identity/race criterion during the awaited stillness check.**
- `.claude/workflow/scripts/stop-excluded-worker.ts:310` resolves the dispatch before `.claude/workflow/scripts/stop-excluded-worker.ts:245` awaits stillness. Existing writers operate on the current record by window key: `.claude/hooks/infrastructure/hook-state-tracking.ts:1034` writes failure, `:967` finalizes, and `:1474` records termination. They do not verify the originally judged session/opened_at/tool_use_id or commit the three changes together.
- If another close completes A and admission installs B during that wait, an unchecked new close can fail/finalize B using A's evidence. A replacement refusal must write nothing. Partial publication must not leave a completed killed record without its required termination proof.
- Add an attempt-replaced-during-stillness negative and require one checked publication of killed completion plus termination. Allow ownership of the necessary state writer, or an equivalent guarded mutation in the owned command. Reuse the existing identity-check pattern at `.claude/hooks/infrastructure/hook-state-tracking.ts:921`; no new locking subsystem is needed.

**R10 — stillness criterion misses new files inside declared output directories.**
- Criterion 2 says a changed write path refuses. `.claude/workflow/scripts/stop-excluded-worker.ts:112` enumerates directory roots into existing files once; `:133` adds only files. `.claude/workflow/scripts/stop-excluded-worker.ts:68` and `:70` then sample that fixed target list. Creating a new file under a declared directory during the interval changes no sampled file, so the close can pass.
- This also exceeds the stated residual risk, which only accepts descriptor-detached writes after the stillness window. Add a new-file-under-declared-root negative and permit the minimal target-collection repair in the already owned command, or explicitly narrow the criterion and accepted risk. Do not claim the existing helper already detects this case.
