# Inline completion

## Question

Q1: When is an inline skill (no `context: fork`) judged complete, and what does a Skill call that has no dispatch record print?

Today `posttool-skill.ts` `main` defers completion only when an effort pin exists (`getSkillEffortPin`, fork-only). Commit e00fd7e461 (2026-09-29, inline-effort-unpin U1) removed `effort` from the 7 inline positional skills and from the inline handoff skill dev-build-redirects, and `contracts-verify.ts` now refuses `effort` without `context: fork`. So every inline skill reaches `completeDispatch` at PostToolUse, which for an inline skill is its launch: a recordless positional launch prints `blocked: NO_LOG` (#586), and an inline handoff dispatch (dev-build-emdash, dev-build-redirects) is completed, and its declared-output window closed, before its work.

Options on the table from the opening map:
- a: a Skill call with no dispatch record and no declared `output-type` produces no completion at all (D; C and B close variants).
- b: the existing inline deferral is selected by "the skill is inline" instead of by a pin, so every inline skill, with or without a record, completes at the next Skill PreToolUse or the reconcile CLI (A).
- c: both: recordless inline skills with no declared output produce nothing; inline handoff dispatches defer by the inline rule.
- d: suppress only the NO_LOG line when there is no record (rejected by C and D in the map: it hides killed-run notices and real missing logs of forked positional skills).

### Carries

- Inline skills carry no effort pin: commit e00fd7e461 and `contracts-verify.ts` `collectSkillFrontmatterFindings` ("effort pinned without context: fork").
- Exactly-once completion, early stops, denied launches, lost receipts and slot release ordering stay as decided: issues/chart/lost-completion-replay/forks/lost-receipt.md Taken (2026-11-02), issues/chart/pipeline-plumbing/forks/plumbing-rules.md Taken (2026-10-28).
- `completeDispatchResult(null, …)` is still used by recovery and killed-run notices (B,C, map).
- Signposts 3a (replace a fragile part with one simpler part; guards that existed only for a removed part go with it), 4a (no new block), 1a tie-break (fewer parts wins).
- Related fork in this chart: forks/typed-entry.md may add an inline positional operator entry; whatever this fork decides applies to it.

## Findings

Blind notes slots/inline-completion-{A,B,C,D}.md, merged in slots/inline-completion-merged.md, rebuttals slots/inline-completion-rebuttal-{B,C,D}.md, all read 2026-11-12 at HEAD d8314d882d.

- better-than-training, `posttool-skill.ts` `main`: deferral only when an effort pin exists; inline skills cannot carry one (`contracts-verify.ts`, commit e00fd7e461), so every inline skill is judged at launch (A,B,C,D). B reproduced both defects on the real hook in scratch: recordless positional prints NO_LOG; dev-build-emdash and dev-build-redirects end `window_open:false`, `completed:true`, `outcome:blocked`, `pending:{}`.
- better-than-training, `effort-evidence.ts` `findInlineInterval`: an inline interval closes only at the next Skill call or operator prompt; end of turn and end of transcript leave it open, and the reconcile CLI cannot finish the last run; nested calls and mid-skill operator answers close it early (B,D). This removes option c's boundary.
- better-than-training, nothing completes a Bash-run script lane: `lifecycle-posttool.ts` Bash case only records background launches, `log-facts.ts` only parses status logs (B F1, D R2, C D1). Under option e the two handoff skills lose gates (`consumeVerificationGates`), the checkpoint gate (`hook-state-checkpoint.ts:162-184`), phase advance (`advance-phase.ts:860-866` "this phase advances from its completion"), step-commit, and their log Write (`validate-log-route.ts` `log-facts-context-missing`); emdash's Return gate command refuses with no live record (B F2-F4, D R2-R3). This removes option e for the two handoff skills.
- better-than-training, the 9 inline skills equal the 9 `lane: script` skills, but no hook reads `lane` and nothing enforces the identity (C D3, D R1). The two handoff skills are blueprint phases dispatched by the Skill tool (`extensions/emdash-cms/extension.yaml`, `extensions/redirect-continuity/extension.yaml`, `pretool-skill.test.ts:1480-1546`), so the script-lane paragraph of invoke-contract.md is the outlier for them (D R1).
- better-than-training, `dev-build-emdash` asks the operator mid-run (`subroutines/launch/go-live-ready.md`, `end-offer/end-offer.md`), read by A 2026-11-12: forking it would break those asks.
- better-than-training, `recheck-completion.ts` already completes one exact dispatch attempt from a Bash command through `completeDispatchResult` under the lease lock, claiming once; `advance-phase.ts` `recordReplayHint` already prints `replayCommand(record)` (that recheck command) for every unfinished record, read by A 2026-11-12. `replayKind` has no inline kind: an unclaimed record replays through the fork route, which needs a worker.
- Predicate for the silent case: no record and no pin (A,B,D) vs no record and no `output-type` (C at notes); D's rebuttal: a recordless call can never pass a log check, so `output-type` adds nothing. Under the taken option the predicate is the registry fact "not forked", which covers every inline skill.

### Observations (free, local, 2026-11-12)

- O1 base tests: `bun test ./.claude/hooks/tests/{posttool-skill,phase-advance-decisions,lost-receipt-replay,checkpoint-skip}.test.ts` from the repo root, local user (A), repo aeb0b7f825, bun 1.4.4: 20, 125, 21 and 15 pass, 0 fail; cleanup none needed (`git status --porcelain .claude` empty after); limits: run alone, not inside hooks:selftest.
- O2 the bug on the real hook (B, slots/inline-completion-B.md F2, F3): disposable repo symlinking the real dev-build-emdash and dev-build-redirects skill folders, a dispatch and window opened with the real hook-state API, `Launching skill: <name>` with no log through the real posttool hook: `window_open:false`, `completed:true`, `outcome:blocked`, `pending:{}`, killed-run NO_LOG notice; a recordless inline positional probe skill printed NO_LOG; temporary directories removed; limits: posttool path only, no pretool admission or model run.

## Taken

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

