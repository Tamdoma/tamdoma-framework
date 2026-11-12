# Rebuttal: inline-completion, slot C

Evidence detail: slots/work-C-inline-rebuttal.md. All evidence practitioner tier, live code and docs at HEAD, read 2026-11-12, unless named.

## Verdict

e over c, only with D3's lock: e removes both defects and loses nothing that works today; c buys record-based completion for a route the contract says does not exist and still needs a new terminal contract.

## Confirmed facts

- None, except one refinement: invoke-contract.md says the script writes its log, but no script of the 9 writes a log-facts log. The contract sentence is real; its claim about the scripts is false in code today.

## Options

- D1, e's cost line overstates the loss against today and overstates the script route. A Skill call on dev-build-emdash or dev-build-redirects today finalizes blocked at launch, so gates, step-commit, progression and checkpoint arming never run; e loses nothing working. Against c, e forgoes making them run. On the Bash route, only emdash's gates actually run, inside its own run-gates.ts; redirects has no gates anywhere; and no commit or checkpoint-arm path exists on the Bash route at all, since every step-commit caller requires a dispatch record (.claude/hooks/posttool/skill-completion.ts, advance-phase and hook-state-checkpoint callers). So "those come from the script route today" is true for emdash gates only. The missing commit and checkpoint arming for checkpoint:true script-lane phases is a pre-existing gap, not created by e, but e makes the Skill call permanently unable to fill it. The fork should accept that knowingly or name it out of scope.
- D2, none on rejecting a, b, d, and forking the two handoff skills.
- D3, e as stated covers today's 9, not the #586 class. The lane:script and inline sets are exactly equal at HEAD (contracts-verify.ts SCRIPT_LANE_SKILLS, all 9 frontmatters), but nothing enforces that identity: a skill omitting both `context:` and `lane:` passes contracts-verify, opens no record, and posttool still prints recordless NO_LOG. The typed-entry fork's possible inline positional entry is exactly such a case unless it is script lane. e needs one lock to close the class: contracts-verify enforces inline if and only if lane: script, or rule 1 from c (no record and no `output-type` produces nothing) stays as the backstop. I prefer the contracts enforcement, because it makes the identity e relies on representable instead of adding a second runtime predicate.

## Pitfalls

- D4, the merged pitfall remover for e will fail as written. Nothing mechanical completes a Bash-route script run. Its only consumer, currentPhaseDoneLogPath in validate-phase-sequence.ts, needs a handoff JSON plus a log-facts log, and validate-log-route.ts blocks the orchestrator's Write of that log at the canonical path when no window or record exists. So the probe cannot show log-facts status logs covering emdash and redirects. e does not worsen this, but the done-criterion should be the probe that can pass: all 9 skills through the Skill tool print nothing and leave no record, window or pending entry, and the Bash route's completion reading is named as existing breakage outside this fork or fixed with it, not assumed covered.
- None on the delayed-NO_LOG and hidden-missing-log pitfalls.

## Evidence and points where slots differ

- None.
