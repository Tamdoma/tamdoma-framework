# Round 1 merged: phase-completion (HEAD e12399723)

Sources: round1-A.md, round1-B.md, round1-fable.md. Tags: (A), (B), (F), (all).

## Agreed facts
- (all) Root cause of #48: progression resolves the dispatched phase (`matchedIdx`, posttool-core.ts:148-163) and then advances the snapshot's current phase instead (posttool-core.ts:392, hook-state-checkpoint.ts:316-345). Nothing compares the two. Stale, out-of-order and prior-phase completions are one bug.
- (all) A dispatch identity already exists (hook-state-core.ts:125-141, skill-completion.ts:189). Duplicate completion of one dispatch is already refused by the claim (hook-state-tracking.ts:232-242) (F).
- (B) The stale check must run before every side effect, not only the counter write: checkpoint arming, cohort marking, Git signals (posttool-core.ts:333-366,380-390).
- (all) Per-item multiplicity cannot be inferred by the hook. It must be declared. (F) The #48 satellite phases were dispatched per site but declared single-dispatch (satellite-network.md:32-34,44-52). C1 already reshapes those phases.
- (A, F) Two writers of `current_phase_index` exist: the hook and the orchestrator's hand edits (parallel.md:401, orchestrator.md:34). The hand edit is also how the #48 workaround bypasses a checkpoint.
- (all) Harness scratch is per session. Main and worker hook payloads carry the same `scratchpad_dir` (window-caller-identity fixtures :5). No Claude Code doc promises per-fork scratch (B, F: hooks, skills, sub-agents pages read 2026-09-26). Same-name and distinct-name forks share it.
- (all) isolated-variant-workers isolated briefs and outputs, not working scratch.

## Q24 completion-correlation
- (A, F) Recommended: (1) compare-and-set on the dispatch's own phase, checked first, before any side effect (B's ordering). (2) The hook advances only single-dispatch phases. A per-item or batch phase declares `parallelizable: true` and never advances from a completion. (3) One advance entry for everything else, `advance-phase --from <phase>`, lock-covered, idempotent, used by the orchestrator after the gate accepts (C3 "18a") and by checkpoint approval. The orchestrator stops editing the counter by hand.
- (B) Alternative: freeze a completion target in the dispatch record (run id, phase-attempt id, assigned unit ids) and close phases through a unit inventory. Covers different runs of one blueprint and attempt replacement explicitly.
- (A, F) against B's alternative: the gate, not the hook, is acceptance (C3 "18a"), so a hook-side unit ledger would advance on coverage. It also needs an orchestrator-written expected list, which moves the orchestrator's decision rather than removing it. The unit inventory already exists in the batch manifest for parallelizable phases.

## Q25 private-scratch
- (all) The framework gives each dispatch its own directory. Documenting only is rejected. #51 shows forks do not coordinate.
- (F) Path: `<os.tmpdir()>/tamdoma/<handoff.id>/`, created by inject-context and printed in the Handoff section (inject-context.ts:240). handoff.id is unique per dispatch, and same-handoff concurrency is refused by the window key. (A) had pretool allocate it. (B) had it stored in the dispatch record. (F)'s form needs no new record.
- (F, B) Injection alone only steers. (F) The class is removed by a write rule: a Write or Edit from a fork (stdin carries agent_id) whose path is under `scratchpad_dir` is blocked, and the message names the injected path. (B) Bash writes are not covered by that rule. The guarantee is "supported framework scratch writes are per dispatch", not an OS sandbox.
- (B) Positional skills have no inject line. The write rule still catches them. They get no injected path.

## New fork
- Q26 (F): hook state, dispatch records, the checkpoint gate and state.md resolve per checkout, not per session (hook-state-core.ts:188,193, paths.ts:159-167). Two sessions on one checkout share all of it, and a second bind overwrites the first session's dispatch (hook-state-tracking.ts:187-201). Options: one live session per checkout via a lease in hook state (removes the class), or session-scope every record (guards it). (F) recommends the lease. This also answers B's "different runs, concurrent sessions" cases for Q24.

## Replay proof (merged)
Real hook entry points on a temp repo (harness at hooks/tests/subagent-stop-completion.test.ts:9-22) plus one live subscription run for host ordering (B T6).
- R1 stale: completion for p0 while state is p1. Counter, checkpoint, cohort and Git signals unchanged.
- R2 partial: no log, then residue log. No advance.
- R3 retry: one unit fails the gate, re-dispatch, late stop of the old attempt. No advance. `advance-phase --from p1` moves once, a second call is a no-op.
- R4 per-item: three parallelizable completions in any order move the counter zero times. The same three mis-declared single-dispatch reproduce #48.
- R5 two sessions: the second session is refused on the checkout (per Q26).
- R6 scratch: two same-name and two distinct-name forks write the same relative name under their injected paths. Different paths, both hashes intact. A fork Write under `scratchpad_dir` is blocked.

## After B rebuttal (A's disposition)
- D1 accepted in a smaller form: the CAS also requires the completing dispatch to have opened after the current phase was entered. state.md records `phase_entered_at`, and the dispatch record already has `opened_at` (hook-state-core.ts:137). That rejects a delayed completion from a restart or an earlier attempt at the same phase name without a new identity field. Q26 stays open. It does not replace this check.
- D2 accepted: the close command checks the phase's declared unit inventory (the batch manifest) and each unit's current outcome, not only that a command was called.
- D3 accepted, correcting merge Q24: an execution phase closes on qualified generation outcomes, so finalize and the gate can run. A gate phase closes on its own accepted verdict. Checkpoint approval stays with the operator.
- D4 accepted: scratch is keyed by the dispatch identity (session_id plus tool_use_id, skill-completion.ts:189), allocated at dispatch and stored on the dispatch record, not `<handoff.id>`.
- D5 accepted: delivery must reach every supported fork, not only inject-context users. The write rule also blocks writes into another dispatch's framework scratch directory. Bash is stated as not covered.
- D6 accepted: shared scratch is observed for main and worker and for the reported same-name forks. Distinct-name sharing is unproved. Neither naming case is relied on, and the replay tests both.
