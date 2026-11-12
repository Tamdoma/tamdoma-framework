# Merged notes: inline-completion

Merged by A, 2026-11-12, from inline-completion-A.md, -B.md, -C.md, -D.md. Tags name the slots that wrote the line.

## Confirmed facts

- An inline handoff dispatch (dev-build-emdash, dev-build-redirects) is claimed, its declared-output window closed, recorded "killed run: no log on disk" and finalized blocked NO_LOG at launch: B ran both real skills through the real posttool hook in disposable repos (`window_open:false`, `completed:true`, `outcome:blocked`, `pending:{}`); A, C, D by code path.
- Cause: e00fd7e461 (2026-09-29) removed inline pins; `posttool-skill.ts` still selects deferral by pin (A,B,C,D).
- A recordless inline positional launch prints NO_LOG, including one declaring `output-type: log` (B, scratch run); all 7 at HEAD declare no `output-type` (B,C,D).
- `findInlineInterval` closes an inline interval only at the next Skill call or an operator prompt; end of turn, `cost-state` and end of transcript leave it open, and the reconcile CLI uses the same finder, so it cannot finish the last inline run (B, transcript probe). No session-end or phase-advance drain exists (C,D).
- A nested Skill call or a mid-skill operator answer would close the interval early (B,D).
- New, A (read after the notes, 2026-11-12): the 9 inline skills are exactly the 9 `lane: script` skills (7 admin positional, dev-build-emdash, dev-build-redirects; `contracts-verify.ts` keeps the audited `SCRIPT_LANE_SKILLS` set). `.claude/workflow/orchestrator/invoke-contract.md` says: "A `lane: script` skill is run by the orchestrator itself as two Bash calls: run the script, read the log. No `Skill` call, no forked worker." C asked the same question in its notes (section 5). So both defects come from a Skill call on a route the contract says does not exist, which the hooks treat as a dispatch.

## Options

- c (A,B,C,D in the blind notes): recordless unpinned call produces no completion (A,B; C,D say recordless with no `output-type`); a call with a record and no forked receipt defers through pending-inline, with `expected` made optional and effort evidence built only when a pin exists (A,B,C,D). Cost: nullable pin through the evidence paths (A,B,C,D); the window stays open the whole inline run (C,D); the terminal boundary is unsolved: the last inline run never completes, nested calls and operator answers close it early (B,C,D). Each needs a new contract decision (B).
- e (A, new): a Skill call on a `lane: script` skill is not a dispatch. Pretool keeps its validation of the call (no change to what blocks) but opens no record and no declared-output window; posttool runs no completion and prints nothing for it. The call only loads the skill's instructions, which already run the script by Bash and read its log, the route invoke-contract names. Reason: it removes both defects and every terminal-boundary question, adds no deferral support, keeps pending-inline for its real job (a forked, pinned skill the host ran inline), and follows the existing contract (signposts 3a, 1a tie-break). Cost: a Skill call on a script-lane handoff skill no longer gets record-based gates or step-commit from posttool; those come from the script route today, which must be checked to cover it.
- a alone (rejected by A,B,C,D): leaves inline handoff dispatches judged at launch.
- b alone (rejected by A,B,C,D): moves the false NO_LOG later for recordless calls.
- d (rejected by A,B,C,D): hides real killed-run notices (tests in `posttool-skill.test.ts` assert them, C).
- make the two inline handoff skills forked (D asks, A and B reject): costs a subagent per run and contradicts their script-lane contract.

## Evidence

- better-than-training: `posttool-skill.ts` `main`, `skill-completion.ts` `completeDispatchResult`, `closeSkillDeclaredOutputWindow`, `finalizeDispatchRecord`, `pretool-skill.ts` `reconcilePendingInline`, `reconcileOneInline`, `effort-evidence.ts` `findInlineInterval`, `hook-state-core.ts` `PendingInlineCompletion` (A,B,C,D), read 2026-11-12.
- better-than-training: B's two scratch runs (real skills, real posttool hook) and B's transcript probe, 2026-11-12.
- better-than-training: `invoke-contract.md` script-lane paragraph, `contracts-verify.ts` lane check (A), read 2026-11-12.
- better-than-training: `git show e00fd7e461` (A,B,C,D).

## Pitfalls and what removes them

- A delayed NO_LOG passes as a fix (B). Removed by a done-criterion: all 9 script-lane skills called through the Skill tool print nothing and leave no record, window or pending entry.
- A real missing log of a forked skill gets hidden (B,C,D). Removed: forked and pinned paths are unchanged; the killed-run notice tests keep passing.
- Under e, a script-lane handoff run could lose gates or step-commit that only posttool gave it. Removed by a probe before handoff: show what completes a script-lane run invoked by Bash today (`log-facts.ts` script-lane status logs and its consumer) and that it covers dev-build-emdash and dev-build-redirects.
- Under c, the last inline run never completes and nested calls close it early (B,C,D). Removed only by a new terminal contract; e does not have this pitfall.

## Points where slots differ

- Rule-1 predicate under c: no record and no pin (A,B) vs no record and no `output-type` (C,D).
- Whether the two inline handoff skills should be forked (D asks; A,B reject).
- e was written by A after reading the notes; no peer has judged it yet.
