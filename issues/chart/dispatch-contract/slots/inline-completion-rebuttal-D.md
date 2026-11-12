# Rebuttal, fork inline-completion, slot D

Read 2026-11-12 at HEAD d8314d882d. All evidence below is tier better-than-training (code and docs read today) unless marked. Paths are under `.claude/`.

## Confirmed facts
One disagreement, with the last line ("both defects come from a Skill call on a route the contract says does not exist").

- R1 True for the 7 admin positional skills. Not true for dev-build-emdash and dev-build-redirects. For those two, the Skill dispatch is the route every other surface uses, and the script-lane paragraph is the odd one out:
  - They are blueprint phases: 3 phases in `extensions/redirect-continuity/extension.yaml:15-45` and 6 in `extensions/emdash-cms/extension.yaml:7-42`. 6 of the 9 declare `checkpoint: true`.
  - `skills/dev-build-redirects/SKILL.md:69-78` carries the ten `!` inject-context page lines on `$ARGUMENTS`, and its "## Dispatch" section says "Load and validate the handoff before any work". `workflow/orchestrator/invoke-contract.md` (paragraph before the script-lane one) describes those page lines as what a handoff skill loaded by the Skill tool carries.
  - `hooks/tests/pretool-skill.test.ts:1480-1546` dispatches dev-build-redirects handoffs through the Skill pretool.
  - No hook reads the frontmatter `lane` key. Its only reader is `workflow/scripts/contracts-verify.ts:388`.

## Options
- R2 Option e, cost line. The probe answer is: nothing completes a script-lane run invoked by Bash today. Under e the two handoff skills lose all of the following, because each hangs off a dispatch record and its posttool completion:
  - Blocking gates. `skills/dev-build-emdash/verification-gates.json` declares blocking gates (`default-404`, `markdown-leak-dist`, more). Gates run only in `posttool/skill-completion.ts` (`consumeVerificationGates`), from a completion.
  - The checkpoint gate. It is set from the completion path (`hooks/infrastructure/hook-state-checkpoint.ts:162-184`). With no completion, the 6 checkpoint phases never open their gate.
  - Phase advance. A phase that is neither checkpoint nor parallel advances only from its completion. `workflow/scripts/advance-phase.ts:860-866` refuses with "this phase advances from its completion" when the phase has zero completed records. The 3 non-checkpoint phases would be stuck.
  - Step-commit. All three entry points commit from dispatch records' frozen lists (`posttool/skill-completion.ts:461`, `hook-state-checkpoint.ts:518`, `advance-phase.ts:934-941`). No record means nothing is committed.
  - The only script-lane code in the hooks is the JSON status log reader (`hooks/infrastructure/log-facts.ts:326-345`). It converts a log into facts for a caller that already has a completion. It completes nothing.
- R3 Option e, a second cost not listed. With no record, a log written through the Write tool is refused: `hooks/validation/validate-log-route.ts:99-104` blocks with `log-facts-context-missing` when the log path is not the declared output of a dispatched handoff. A log written by a script through Bash is not affected. Lower confidence: I did not check which of the two skills' routes write through Write.
- R4 Option c, cost line: accepted as written. B's finding that the last inline run never completes is the real cost, and I did not have it in my blind notes.
- R5 "Make the two inline handoff skills forked", rejected by A and B because it "contradicts their script-lane contract". I disagree with that reason. Per R1 the script-lane contract for these two is already contradicted by their own SKILL.md, by both extensions and by the pretool tests. The subagent cost is the same cost the other 68 handoff skills pay. Forking completes at SubagentStop on the existing path and needs no terminal contract. I keep it open as the option with the fewest parts for the two handoff skills.
- a, b, d: none.

## Evidence
None, apart from the additions above.

## Pitfalls
- R6 The pitfall "under e, a script-lane handoff run could lose gates or step-commit" is not removed by the named probe. The probe result is R2: it loses them, plus the checkpoint gate and phase advance.
- R7 The done-criterion "all 9 script-lane skills called through the Skill tool print nothing and leave no record, window or pending entry" is right for the 7 and wrong for the 2. For the 2 it would assert the loss in R2.

## Points where slots differ
- Rule-1 predicate: I accept A and B's "no record and no pin". A recordless unpinned call can never pass a log check, because a log write needs a dispatched handoff (R3). So `output-type` adds nothing.
- Forking the two handoff skills: see R5.

## Verdict, e versus c
e for the 7 positional skills only (it equals rule 1 of c). For dev-build-emdash and dev-build-redirects e is wrong, because it removes their gates, checkpoints, phase advance and commits. For those two, fork them (fewest parts), or take c with an explicit terminal step in place of the interval finder.
