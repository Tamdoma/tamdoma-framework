# Slot B final-shape check

Draft paths below are relative to the brief's `scratchpad/dr/` directory. Seven amendments are carried through. LR1 remains open only for the new legacy-record exception.

1. **LR1 — Disagree with the legacy exception.** Locations: `issues/chart/dispatch-records/forks/terminal-evidence.md:52`, `completion-replay/design.md:23`, `:59`, `completion-replay/brief.md:10`, `:14`, and the copied amendment in `fork-terminal-stop/design.md:30`. A transcript ending on the worker's successful handback does not establish the other Q1 conditions. In `issues/chart/dispatch-records/probes/hook-logs/p12-nest.log`, the child resumes at row 28, the parent's handback succeeds at row 32, and the parent stops at row 34 while the child is still running. The child stops only at row 35. The parent's successful handback result is transcript line 33 at 19:18:41.183, before that child stop at 19:18:42.482. During that interval the proposed legacy rule would allow completion although the ledger rule correctly refuses it. This does not depend on assuming new work after an accepted terminal stop.

   **Change wanted:** remove handback alone as sufficient legacy terminal evidence. Require enough correlated evidence to establish the same worker-stop and owned-work conditions as Q1, or report unresolved. A complete attributed transcript proving no owned background launches can support a narrower recovery case, but a transcript with launches cannot bypass their terminal evidence. Update criteria 1 and 5 and their proof inputs accordingly, and retain a negative case for successful handback with an unresolved child. The amended latest-stop ordering and own-resume rejection in `completion-replay/brief.md:12` otherwise carry LR1 correctly.

2. **LR8 — Agree:** `retry-ownership/design.md:20`, `:46` and `brief.md:18` authorize the exact page through verified work-item coverage and keep uncovered pages held. `resolveStepOutputs` supplies declared paths, not the coverage verdict.

3. **LR2 — Agree:** terminal-evidence amendment R2, `completion-replay/design.md:53` and `brief.md:13` include `opened_at`, recheck identity under the lock and refuse an unusable archived attempt.

4. **LR3 — Agree:** never-started-dispatch amendment R1, `denied-dispatch/design.md:49`, `:52` and `brief.md:13` separate caller from worker identity and locate the denial stamp correctly.

5. **LR4 — Agree:** terminal-evidence amendment R3 and `fork-terminal-stop/design.md:52-53` retain recorded rule-field values, source the full handback input from the same transcript, omit permitted missing metadata and separate synthetic cases.

6. **LR5 — Agree:** terminal-evidence amendment R4, `fork-terminal-stop/brief.md:14`, `:17` and `completion-replay/brief.md:14` preserve the successful report through refused handbacks and use it for both live completion and replay.

7. **LR6 — Agree:** never-started-dispatch amendment R2 and `denied-dispatch/design.md:47`, `:53`, `:61` include the forwarding/caller sites and one identity-checked retirement that preserves evidence without supplying coverage.

8. **LR7 — Agree:** retry-ownership amendment R1, `retry-ownership/design.md:45` and `brief.md:17` retain admission work identity and prohibit transfer across another phase entry, skill or workspace walk.
