# Map C: halt-prose-match (#545)

## How the signal flows today

`completeDispatchResult` reads `evidence = toolOutput ?? terminalEvidence`. For a forked worker that is the whole handback or last assistant message (subagentstop-skill.ts, `terminalEvidence: recorded.handback ?? lastAssistantMessage`). For a recheck it is `'Log: <path>\n' + terminal.evidence` (recheck-completion.ts). The evaluator runs an ordered chain: delivery failure, skill failure, killed run (no log), then log facts (`result: FAILED`, residue), then `haltOrFailedMatch = evidence.match(/HALT:[^\n]*|status:\s*failed/i)`, then gates. The match becomes `failure_evidence` on the dispatch record, which advance-phase.ts refuses until superseded or accepted. A halt's structured form is the log: log-facts.ts knows only DONE, PARTIAL, FAILED, and maps a JSON stamp `status: halt` to FAILED. So the prose match is the one free-text decider in the chain.

## Material forks

F1. Anchor or remove the prose halt signal.
- O1 (pick): anchor both alternatives to a line start with the multiline flag, HALT case-sensitive: `/^HALT:[^\n]*/m` and `/^status:\s*failed\s*$/im`. Reason: the boilerplate HALT protocol fixes the format `HALT: [REASON_CODE]: [details]` on its own line, so a line-start uppercase match is the protocol's structured form, not free prose; "no halt:" mid-sentence can never match. Cost: one regex, one negative test, one positive test for a halt on line 2. Precedent in-tree: check-context-acceptance.ts uses `/^HALT:/m`, satellite-trial-ledger.ts uses `^status:\s*(failed|partial)...$/im`.
- O2: drop the prose match entirely and let the log decide (4a read strictly). Rejected: it drops a real signal. A halting worker that wrote a DONE log earlier, or a direct-mode skill with no log, is caught today only by the prose line. completion-result-notice.test.ts "HALT" case (DONE log plus `HALT: MISSING_INPUT: [scope]`) and dispatch-outcome.test.ts:237 pin that behaviour.
- O3: match only the first line of the evidence. Rejected: recheck-completion.ts prepends `Log: <path>\n`, so a real halt sits on line 2 of every replay and would be missed.

F2. One matcher or three copies. batch-lane.ts:461 and satellite-trial-ledger.ts:169 carry the same unanchored `/HALT:/i` on gate logs, run-fixtures.ts:5077 a fourth. A gate log that says "no halt:" fails `GATE_LOG_HALTED` the same way.
- O1 (pick): export one `haltSignal(text)` from a hooks infrastructure module and import it in batch-lane.ts and satellite-trial-ledger.ts. Both already import hooks infrastructure (batch-lane.ts imports parseLogFacts, satellite-trial-ledger.ts imports hash-canonical). Reason: lesson 2026-09-29 "one rule implemented twice and drifted". Cost: two import edits, no behaviour change beyond the anchor.
- O2: fix skill-completion.ts only. Cheaper now, leaves the same defect on gate logs.

F3. Does `recordSkillHalt` follow the anchor? It calls `analyzeToolOutput`, whose `HALT_MISSING_INPUT_PATTERN` is also unanchored and case-insensitive (posttool-core.ts:279). It only fills missing-input names once the main match fired, so it cannot block alone. Pick: anchor it the same way for one rule, low cost. The `missing-halt` WARN heuristic beside it is noise and out of scope.

## What each option could break or invite later

- O1 with the `m` flag still matches a `HALT:` line at column 0 inside a fenced code block a worker quotes. Narrower than today, same class. A fix that strips fences adds parsing for a case nobody has reported.
- Case-sensitive HALT: no skill script or doc emits lowercase `halt:` as a signal (grep over .claude/skills, 2026-11-04). The boilerplate's own status line reads `HALT - MISSING INPUTS` with a hyphen and never matched the colon form; run-internal-gate-function-proof.ts:517 accepts `[:—-]`. Widening to the hyphen would make a worker's "HALT - none" status line a failure. Keep the colon.
- `status: failed` anchored to a whole line: failure-path-close.test.ts:470 feeds `Log: ...\nstatus: failed\nSITEMAP_INVALID...` and expects STATUS_FAILED, so the line form is the shipped shape. A trailing-text form (`status: failed because ...`) would stop matching; no emitter of that form found.
- fork-terminal-stop.test.ts:1153 and phase-advance-replays.test.ts:1551 use `HALT: MISSING_INPUT: [scope]\nstatus: failed`; with line anchors the earliest match is still the HALT line, so the HALT code wins as before.
- The stuck r8 record on sbb-greenwich needs no leaf action (5a). After the fix, `recheck-completion.ts` re-judges the same transcript and the record clears; the operator's re-dispatch already superseded it.

## Practitioner questions and pitfalls

- A worker that halts and also writes a DONE log is a contract breach; the prose line is the only catch. Keep that in the test name so a later cleanup does not read it as dead code.
- The blocked notice prints `HALT — file: none` with an em dash; a worker quoting that notice never contains `HALT:` and never re-triggers. Keep the notice format.
- Workers writing a `Status:` input-validation block at column 0 (boilerplate "INPUT VALIDATION" template) print `Status: ALL VERIFIED`, which never matched and still will not.
- Test coupling: tests pin uppercase line-start fixtures only; add the negative "passed with no halt: ..." case and a lowercase `halt:` line-start case asserting pass.

## Evidence

- Better-than-training, inspected 2026-11-04: skill-completion.ts `completeDispatchResult` (evidence source, evaluator order, lines 196-420), `recordSkillHalt`; posttool-core.ts `analyzeToolOutput`, `HALT_MISSING_INPUT_PATTERN`; log-facts.ts `OUTCOME_VALUES`, `JSON_FAILED_STATUSES`; subagentstop-skill.ts terminalEvidence; recheck-completion.ts `toolOutput: 'Log: ' + ...`; advance-phase.ts failure_evidence reads; batch-lane.ts gate-log rule; satellite-trial-ledger.ts:169; check-context-acceptance.ts:492; common-boilerplate.md "HALT Protocol" and "INPUT VALIDATION" sections; tests completion-result-notice, failure-path-close, dispatch-outcome, fork-terminal-stop, phase-advance-replays, declared-output-window.
- Operator: #545 observation and reply text, workaround (re-dispatch as new round).
- Git: the regex line dates from 9017ffd5b5 (subagent-stop completion) and afe70c7c63; no later change.

## Fog

- Whether any skill's forked handback legitimately puts explanatory prose before a `HALT:` line at column 0 on a later line. O1 handles it, O3 would not; no transcript inspected.
- Whether the `missing-halt` WARN heuristic in analyzeToolOutput ever fires usefully. Out of scope unless the leaf touches that function.
