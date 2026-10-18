# Stray rule files

## Question
Q1: When the enforcement `rules/` folder holds a file that is not a registered rule, does the engine keep refusing every Skill call, or does it load only the registered rules and never load the stray file?
- Keep the current refusal: any unregistered file in `rules/` blocks every Skill call until someone deletes it.
- Load each registered rule from its own file (`rules/<id>.ts`). A file outside the registry is never loaded or run. A registered rule that is missing or fails to load still blocks every Skill call, and the framework's own tests refuse a shipped rule file that is not registered.

### Carries
- Closed lock: `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md` lines 5-6, operator 2026-09-13: "fail closed (A). A load failure, a missing registered rule, or an unexpected file makes `loadRules` throw; the existing pretool catch turns that into a block whose message names the file and the error. The refusal returns to the calling agent as a tool error, the phase is not stopped, and the agent repairs the rule and retries without the operator."
- Lock (agent-latitude): "expected items, found none" fails.
- Related: [retired files](../../framework-update-clean/forks/retired-files.md).
- Lock (agent-latitude check-retirement Taken 2a, operator 2026-10-16): "the operator decides every change to what blocks; nothing changes by itself".

## Findings
- `engine.ts:61-80` requires every `.ts` file in `rules/` before checking its id, so a stray file's top-level code runs, then the unregistered id throws and `pretool-skill` blocks every Skill call (#283 error text) (A).
- The `new-rules-pilot` branch deletes `rules/pending-halt.ts` and its registry entry (`engine.ts:27` on main). Any consumer that keeps that file after updating past it hits the #283 block again (A).
- Update 2026-10-17 (A): that deletion is now on main (`e5c0d452d`) and in release `fe615c77c`, which lacks `pending-halt.ts`. A stamped consumer's unedited copy leaves through installed-owned removal. A markerless consumer's copy stays, and after adoption every Skill call blocks, until framework-update-clean's retired-file-removal lands (unedited copies) or this fork's change is approved (edited copies too).
- The retired-files fix keeps locally edited files, so an edited retired rule file stays and still blocks under the current refusal (A).
- Every shipped rule file name equals its id (`rules/` listing against `RULE_PRIORITIES`, `engine.ts:24-40`) (A).
- Tests `.claude/hooks/tests/engine.test.ts:91-97` (rogue file throws) and `:107-113` (two files, one id) pin the current behavior. Changing the lock changes them (A).
- Adding a consumer rule already requires editing `RULE_PRIORITIES` in `engine.ts`. A rule file added without that edit is refused today and would go unloaded under the second option (A).
- B agrees on the mechanism: choose paths from the registry before any require, check the requested id and run function, and compare the shipped folder with the registry both ways in the framework tests ([forks-B](../../framework-update-clean/slots/forks-B.md) D1) (A,B).
- B: this changes what blocks, which the operator decides under agent-latitude check-retirement Taken 2a ([forks-B](../../framework-update-clean/slots/forks-B.md) Q1). A agrees, and B accepts keeping it pending without holding the update work ([forks-rebuttal-B](../../framework-update-clean/slots/forks-rebuttal-B.md) R2).
- The four #283 rules are absent from every release tree from genesis `b8026b2b4` (2026-09-18) on, so release-history retirement cannot remove them, and the trust lock forbids main history (B R1, A checked). Loading only registered rules is the one fix in reach that stops them blocking (A).
- A locally edited stale rule is kept by the updater and reported, never deleted on the strength of a loader error (B R2).
- A's recommendation for the operator: load only registered rules. Until the operator decides, the refusal stays.

## Taken
Operator answer 2026-10-18 (not autopilot). Operator 2026-10-18, verbatim: "q2 - yes, whatever you recommend. I'm always in for refactoring and cutting extra pointless bloat code, instead of adding something new  for the sake of it", confirmed 06:10Z "Q2 yes".

- Load only registered rules: the engine picks each rule path from the registry (`rules/<id>.ts`) before any require, so a file outside the registry is never loaded or run. A registered rule that is missing or fails to load still blocks every Skill call. (A,B)
- The framework's own tests compare the shipped `rules/` folder with the registry both ways, so a shipped rule file that is not registered fails the tests. (B D1)
- The tests that pin the old refusal (`.claude/hooks/tests/engine.test.ts:91-97`, `:107-113`) change with this decision, citing this answer. (A)
- The scan-and-throw code for unexpected files is removed, not kept beside the new path (operator: cut bloat). (A)

Rejected: keep the refusal (blocks every Skill call for one stale file, operator).
