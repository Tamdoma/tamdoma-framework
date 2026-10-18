# Slot B rebuttal: dispatch-records

Probe row references use the logs in the brief's `scratchpad/probe-dr/` directory. Source references are repository-relative. Locks remain unchanged.

1. **X1 — Agree:** no unconditional residue-verdicts dependency if replay only reuses the shared completer's current rules. Depend on that leaf if the acceptance contract promises its new disposition behavior.

2. **X2 — Agree:** phase-close reconciliation can supply the explicit recovery path from `forks-B.md:49`. I did not require a separate command.

3. **X3 — Disagree: no running child does not establish finality.** `p6-fork.log:14` records the fork's SubagentStop at 18:47:10.339 with only the fork itself running. Row 15 records the **same fork resuming 21 ms later**. Row 16 is another stop without a running child. Its own successful handback arrives only at row 18, followed by the final stop at row 20. The proposed rule would close at row 14 while execution remains resumable. This is an observed counterexample, independent of the unobserved X4 race or missing logger rows.

   **Change wanted:** remove B's agreement from the sentence “A stop with no such work running ends the run.” Require terminal evidence beyond the absence of running children. Include the worker's successful handback where applicable, with a separately established rule for modes without handback. Closure still runs through that worker's SubagentStop and the shared completer. Matching assistant text to `last_assistant_message` can establish that a turn's transcript arrived, but cannot make that turn terminal. Do not transfer retry ownership from either premature p6 stop.

4. **X4 — Disagree with accepting a permanently open record without recovery.** Preserving the reservation while terminal status is uncertain is correct. Calling it “still running” forever is not. The proposed retained stop snapshot cannot change after the child finishes. Today's replay excludes unclaimed records (`.claude/hooks/scripts/recheck-completion.ts:59-71`), which is exactly the state a suspension should retain. Merely adding an exact-attempt selector does not make it recoverable.

   **Change wanted:** retain the correlated stop evidence and let the existing replay re-evaluate an unclaimed suspended attempt against later, authoritative lifecycle evidence. Invoke completion only if that evidence proves the worker terminal, otherwise report unresolved terminal status. Keep the worker's stop as the closure event. Do not substitute elapsed time or disappearance from the task list. Specify this recovery case in the leaf contract. The supplied logs do not establish that another stop is guaranteed after the proposed race.

5. **F1 — Disagree: direct-child tracking does not prove nested work is covered.** `p10-bgbash.log:8` shows fork `a9d813455d4e72a30` waiting on shell `b8d6j46tp`. At row 10 the session list contains the running shell but **omits the waiting fork**. The fork resumes at row 11 and hands back at row 13. Thus the asserted invariant “a child that waits on its own work stays listed running” is false for this observed waiting worker. H3 does not test a three-level delegation chain.

   **Change wanted:** remove the nested-coverage claim. If running work remains part of the classifier, retain ownership through descendants or unresolved child lifecycle records. A direct child's absence is insufficient proof that its branch ended. Prove the nested case before claiming coverage.

6. **F2 — Disagree: generic error plus absent completion is not a denial sensor.** D2's claim that execution errors cannot match assumes the failure hook always finishes. It does not: `.claude/hooks/posttool/posttool-failure-skill.ts:91-103` catches completion errors and exits. The completer claims before its later work (`.claude/hooks/posttool/skill-completion.ts:185-199`), so a failed completion can leave a claimed record without `completed_at`. The proposed predicate does not even exclude that state. Missing receipt processing also remains distinct from proof that execution never began (`forks-B.md:53-55`).

   **Change wanted:** require positive, correlated evidence of pre-execution denial. Preserve ambiguous errors and any observed execution or completion claim. Either supply host evidence establishing a denial-specific result classification, or narrow the sensor to the denial cases that can actually be established. Add the execution-error/failed-completion case to validation. Successful denial samples cannot prove the reverse implication that every matching error was a denial.

7. **F3 — Disagree: check-retirement 2a does not make replay operator-only.** `issues/chart/agent-latitude/forks/check-retirement.md:36` reserves changes to what blocks for the operator. Running unchanged checks again does not retire or demote them. My replay proposal (`forks-B.md:35-37`) contains no operator-only caller restriction.

   **Change wanted:** remove the `(A,B)` attribution and the claimed implication from 2a. Permit an authorized parent to invoke the same evidence-preserving replay, or record operator-only invocation as A's additional pick with B dissent.

8. **F4 — Disagree with presenting unrecorded host facts as demonstrated by these logs.** `p5-denied.log:1-3` and `p8-manual-deny.log:1-2` contain hook events, not the claimed `tool_result` entries. They do not show the denial strings or `is_error` fields. The 143 auto denials are not in these logs. Likewise, p6/p9 hook rows do not contain transcript `stop_reason` values or the binary's mode gate and three-reprompt limit. `p7-typed-interactive.log:1-2` shows expansion fields but neither the hook's blocking response nor its displayed refusal.

   **Change wanted:** cite the exact transcript rows, captured hook response and binary extract supporting H1, H2, H3 and H5, or label those statements as A's additional observations awaiting attached evidence. Keep the explicit limit that auto-denied Skill was not captured. The positive lifecycle counterexamples above remain established by the supplied logs.

9. **F5 — Disagree with the main-lane-only inference in D2.** `.claude/skills/meta-batch-slot-1/SKILL.md:17` proves that this slot renders its worker inline. It does not prove that every registered handoff Skill call originates in the main lane. H6 itself establishes that subagent tool events need caller-aware transcript attribution.

   **Change wanted:** describe nested Skill denial as an explicit unsupported case if A chooses that scope. Do not claim it is unreachable from this renderer alone. Covering it requires correlating the result in the actual calling agent's transcript, rather than assuming the supplied main-session path contains it.
