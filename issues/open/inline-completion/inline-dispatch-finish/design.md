# Design: inline-dispatch-finish

## Binding decisions, verbatim

Source: chart dispatch-contract (issues/chart/dispatch-contract/). The fork was answered by slot A under full autopilot, and its `## Taken` says so. Operator words are marked as the operator's. Slot tags inside a copied text name the slots that hold that point.

**forks/signposts.md (original in issues/chart/form-delivery/forks/signposts.md), A's picks under autopilot 2026-11-12 and the operator's words that bind this leaf:**

- Operator, 2026-11-12, verbatim: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- 1a. Remove a whole class of failures first, ranked by harm: silent production loss (forms, billable records), then failures that stop a run late, then run time, then tokens. Tie-break one: a fix other fixes depend on goes first. Tie-break two, the operator's 2026-11-12 words: of two fixes, the one that leaves fewer parts wins.
- 3a. Replace a fragile or duplicated part with one simpler part that does the same job. A doc, test or check that encodes the defect is changed with the fix, not kept as a proof. Removing an entry an operator types goes to the needs sheet first. Guards that existed only for a removed part go with it, and the leaf names what still catches the failure.
- 4a. Fix the producer so the bad output cannot be made. Every change to what blocks stays the operator's decision (2026-10-16, issues/chart/agent-latitude/forks/check-retirement.md Taken 2a) and goes to the needs sheet.
- 5a. A real reply or real platform behavior, recorded once and kept as a fixture; documented shapes alone never count. Every paid or model-judged proof names its run limit. N1 (paid budget) is pending, so this leaf makes no paid call and launches no model.
- 7a. For an internal fact, one named record wins and every other place derives from it.

**forks/inline-completion.md, `## Taken`, copied whole:**

A's pick, 2026-11-12, under full autopilot (round printed in A's terminal; not operator words): f.

- After a Skill call on an inline skill (registry: no `context: fork`), `posttool-skill.ts` runs no completion and prints nothing. A recordless inline call therefore leaves nothing; an inline handoff dispatch keeps its record and declared-output window open while it works.
- An inline handoff skill's Return ends with one command that completes its own dispatch: `recheck-completion.ts` gains an inline replay kind (selected by the record's skill being inline and unclaimed) that runs the skill's applicable verification gates, judges the landed log and calls the existing `completeDispatchResult` once, claiming the attempt. dev-build-emdash's gate line and dev-build-redirects' Return change to that command; the plan picks the selector form (`--step` with the existing selector, or the handoff path) inside recheck-completion's existing rules.
- Forked and pinned paths, including pending-inline for a forked pinned skill the host ran inline, stay unchanged.
- Reason: signpost 3a (replace the fragile inferred interval with one existing part), 1a tie-break (fewer parts): no new script, hook or terminal rule; the forgotten-step case is already caught by advance-phase's unfinished-record refusal naming the recheck command.
- Rejected: c (the last inline run never completes, nested calls and operator answers close it early, needs a new terminal contract); e (the two handoff skills lose gates, checkpoint, phase advance, step-commit and their log write); fork the two handoff skills (breaks dev-build-emdash's mid-run operator asks, a subagent per run); a, b, d alone (rejected by all slots at notes).
- Binding pitfall removers, carried into the leaf: (1) an inline handoff record left open is refused by `advance-phase.ts` with the recheck command, shown by a done-criterion; (2) running the completion command twice completes once, the second refuses as claimed; (3) the rule keys on the registry's forked fact, so an inline skill declaring neither `context` nor `lane` is covered without a lane lock; (4) forked killed-run notice tests keep passing; (5) the fixture-only test "inline positional dispatch defers on the frontmatter pin" is deleted with its reason, and the leaf names the test that still covers a forked pinned skill the host ran inline.
- Final-shape check, 2026-11-12 (slots/inline-completion-final-check-{B,C,D}.md): all three accept f with corrections, adopted as binding (they restate peer findings and add no mechanism beyond them, so no further check):
  - K1 (B,C,D): the inline kind claims the exact attempt with the existing `claimDispatch` inside recheck-completion's lease lock, then calls `completeDispatchResult` with `recheck: true`; it never uses the fork-only `bindAndClaimDispatchAttempt` or fabricates worker evidence. An unclaimed record with `recheck: true` returns null (`skill-completion.ts:198-203`), and the ordinary claim path lease-scopes progression to the admission session (B).
  - K2 (B,C,D): the inline kind is selected before the unclaimed fork branch and also owns a claimed inline record finalized blocked ("killed run: no log on disk"); such a record re-judges on the plain completer call, never `replayForkCompletion`. A passed completion refuses a re-run ("completion already passed"); a blocked one re-judges, so pitfall (2) reads: a second run after a pass refuses, a run after a blocked attempt judges again. Done-criterion: missing log, then landed log, then a passing replay with no worker identity (B).
  - K3 (B,C): the command uses the existing selector: `recheck-completion.ts --step <phase>` (blueprint, the handoff's `phase`) or `--step <skill>` (direct), as `replayCommand` already builds; no handoff-path form. recheck runs gates before the lock, so dev-build-emdash's separate `run-verification-gates.ts --handoff` line goes (C).
  - K4 (B,C,D): posttool keeps its bookkeeping for inline skills (`stampDispatchForked(window_key, false)`, `captureSkillResponse`, slot release); only completion and printing are suppressed. `isNeverForked`, `advance-phase.ts` and `stop-excluded-worker.ts` read the stamp (D).
  - K5 (B,C,D): pitfall (1) was wrong: a lone open record hits the zero-completed refusal ("this phase advances from its completion") before `recordReplayHint`. The leaf adds the existing `recordReplayHint` to that refusal (message only, no change to what blocks), and a done-criterion shows, per routing kind used by the two skills (plain phase, checkpoint approve), that the forgotten Return surfaces with the recheck command.
  - K6 (B): an operator SKIP or a pre-existing live gate can advance a checkpoint phase and sweep an open inline record without Return (`resolveGateTransition`, `transientSkipTarget`). Behavior stays as is: a skip is the operator's own action. A new refusal would change what blocks (N4) and is not added.
  - K7 (B,C,D): the declared-output window expires after one hour (`DECLARED_OUTPUT_WINDOW_TTL_MS`) and direct records are pruned after one hour, as for every dispatch, forked included. Under f the inline run gets the same limit (today its window closes at launch). The leaf names the limit and a done-criterion shows a run past expiry fails visibly in both modes (refused write or recheck naming the expiry), with no retention widening.
  - K8 (D): with no tool output, an inline skill's HALT or failed status is judged from log facts only (`matchHaltSignal` needs tool output); the leaf states it.
  - K9 (D C6, probe by A 2026-11-12): an open inline record widens overlap only if another skill is admitted mid-run. Search of dev-build-emdash and dev-build-redirects SKILL.md and subroutines for Skill dispatch found only `bun` script calls; limits: a doc search, not a run. Any hold is reported by this chart's hold-report fork.
  - Rejected C's contracts lock (an inline handoff skill must name the completion command in Return): K5's hint already surfaces a forgotten or missing Return at phase close, so the lock adds a check for a failure already caught.
- Dissent standing at pick: D kept forking the two handoff skills open as fewest parts (rebuttal R5), without weighing emdash's operator asks; C preferred e with a contracts lock (rebuttal D3), which B and D's breakage findings answer. D withdrew the fork-the-two dissent at the final check. No standing dissent.

- Leaf review, 2026-11-12 (slots/leaf-review-{B,C,D}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (B,C,D): K5's hint also goes on advance-phase's checkpoint-phase refusal (`decide`, "is a checkpoint phase"), since a forgotten Return arms no gate and checkpoint approve is then a plain prompt. Done-criterion: the refusal names the recheck command for a plain and a checkpoint phase.
  - L2 (C,D): K7 corrected: in blueprint mode the kept current-slot record lets a run past one hour finish; in direct mode the pruned record makes the log write fail ("no dispatched handoff context") and recheck refuse as unknown step. No message names expiry.
  - L3 (B,D): after a pass, a rerun refuses as "completion already passed" while the record survives (direct mode, checkpoint phase) and with recheck's existing unknown-step refusal after a blueprint advance deleted it. Direct mode verifies and commits but has no progression.
  - L4 (B): remover (5) withdrawn: the test "inline positional dispatch defers on the frontmatter pin and reconciles to verified" uses a `context: fork` fixture skill, so it covers a forked positional skill the host ran inline and stays.
  - L5 (C): the inline kind ranks ahead of the killed kind; posttool still delivers notices queued by other dispatches; the `forked: false` stamp applies to admitted records only (B,C).
  - L6 (D): a blocked killed finish closes the window, so recovery is a new Skill call; a re-judge passes only for a log already on disk.
```text
1f (inline handoff skill)
Skill call -> record + window
posttool: nothing
  ... skill works ...
Return: recheck (inline kind)
  gates, log, finish once
```

**Excluded binding decisions:** none. Every line of the copied `## Taken` belongs to this leaf. The typed-entry fork's new `/admin-mini-blueprint` entry is an inline positional skill and is covered by criterion 1 once it lands; this leaf does not wait for it.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How its rules apply here:

- No auth, backend, secret or outside call is involved. Those lines do not apply.
- This is a bug fix. Criterion 1 shows its test red at the base (the launch-time NO_LOG notice and the closed window, as B's scratch run showed) and green after. Criteria 2 and 3 are new behavior: each shows one deliberate break turning its test red (the inline kind removed from `replayKind`, the claim skipped, `recordReplayHint` removed from each refusal), shown once and reverted. Criterion 4 states behavior the leaf keeps from today's expiry rules; its break is the inline record exempted from direct pruning, turning the direct case red. (C,D)
- Cheapest sufficient proof at the real boundary: the hooks' own test files with temporary state and repos, driving `posttool-skill.ts` and `recheck-completion.ts` as their existing tests do, and `advance-phase.ts` through its decision tests. No model session runs. The two skills' SKILL.md Return lines are proven by function: a test reads each SKILL.md and runs the command it names against a fixture dispatch, never by matching wording.
- No test is deleted. The Taken's remover (5) rested on the test "inline positional dispatch defers on the frontmatter pin and reconciles to verified" being fixture-only; its fixture skill `test-positional-pin` declares `context: fork` (`posttool-skill.test.ts` `resetFixture`), so it covers a forked positional skill the host ran inline and stays (correction from leaf review, B). The handoff-skill pending-inline tests ("inline pinned dispatch defers completion into pending_inline_completions", "inline deferral reconciles to verified on the next Skill dispatch with one completion", "deferred inline completion delivers its result on the next Skill PreToolUse") stay. The forked killed-run tests ("killed run closes the declared-output window", "killed completion stdout contains only its result JSON", "foreground killed run delivers a no-log result as PostToolUse additionalContext") stay unchanged.
- Recorded-output rule: SKILL.md Return text is model-facing. The leaf makes no claim about what a model does with it beyond the command existing and working; the Return line is the skill's own last step, as the gate line is today. No recording reads these two SKILL.md files.
- No machinery is built.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/posttool/posttool-skill.ts`: for a skill the registry marks inline, keep `stampDispatchForked(window_key, false)`, `captureSkillResponse` and slot release, and skip completion and every printed result.
- `.claude/hooks/scripts/recheck-completion.ts`: the inline replay kind in `replayKind` and its branch in `main`, ranked ahead of the killed kind and the unclaimed fork branch, so a claimed inline record finalized blocked never reaches `replayForkCompletion` (C); claim through `claimDispatch` inside the existing lease lock, then `completeDispatchResult(..., { recheck: true })`; a passed record refuses as "completion already passed".
- `.claude/workflow/scripts/advance-phase.ts` `decide`: the checkpoint-phase refusal (line 839 at aeb0b7f825) and the zero-completed refusal (line 865) append `recordReplayHint` for the phase's open record. (D)
- `.claude/skills/dev-build-emdash/SKILL.md`: the `run-verification-gates.ts --handoff` line goes, the Return ends with the recheck command.
- `.claude/skills/dev-build-redirects/SKILL.md`: the Return ends with the recheck command.
- `.claude/hooks/tests/posttool-skill.test.ts`, `lost-receipt-replay.test.ts` (recheck cases), `phase-advance-decisions.test.ts` (plain and checkpoint-phase refusals), `validate-log-route.test.ts` or the file the plan names for criterion 4. (D)

Literal interfaces, unchanged:

- `recheck-completion.ts --step <phase|skill>` and the output of `replayCommand`.
- `completeDispatchResult`, `claimDispatch`, `bindAndClaimDispatchAttempt` (still fork-only).
- `DECLARED_OUTPUT_WINDOW_TTL_MS` and direct-record pruning.

State the change alters, and who relies on it:

- An inline handoff dispatch record now stays unclaimed until its Return. `isNeverForked`, `advance-phase.ts` and `stop-excluded-worker.ts` read the `forked: false` stamp, which is still written (K4).
- No sweep completes or kills an open unclaimed record (C final check, point 2). An operator SKIP, or an approve through a gate armed earlier, can still advance and sweep it (K6), unchanged. A checkpoint approve with no armed gate stays a plain prompt (`handleCheckpoint` returns false), so the forgotten Return surfaces through advance-phase's checkpoint-phase refusal (B,C).
- `takeCompletionNotices` still drains other dispatches' queued notices on an inline Skill PostToolUse; that is delivery of their results, kept (C).
- The open window lets nested writes under the declared path until the window closes or expires, as for a forked dispatch (C final check, point 2).

Named limits:

- The one-hour window and direct-record expiry apply to an inline run as to a forked one (K7). In direct mode the run fails visibly through the refused log write; in blueprint mode the kept current-slot record lets it finish (C,D). No recheck message names the expiry: no fact is left to build one from (D).
- A blocked killed finish closes the declared-output window, as for a forked killed run. The skill then cannot write its log through the hooks, so the ordinary recovery is a new Skill call; a re-judge passes only for a log already on disk by then, and criterion 2's test writes it as a fixture (D).
- HALT or a failed status of an inline skill is judged from log facts only, since `matchHaltSignal` needs tool output (K8).
- K9: the two skills dispatch no other skill (document search, not a run).

Exclusions, with their owners:

- Commit after overlap and hold reporting: the hold-report issue (`held-file-list`).
- A contracts-verify lock that an inline handoff skill's Return names the command: rejected in the Taken.
- The other seven inline skills' SKILL.md files: no edit, they have no record to complete.

Dependencies: none. No `blocked-by`, no input, no grant.
