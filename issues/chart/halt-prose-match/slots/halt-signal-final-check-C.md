# Final-shape check C: fork halt-signal (1a, 2a, 3a)

Checked 2026-11-04 against the code. Verdict: the shape holds on (1), (2) and (4); three concrete gaps under (3) and one wording hazard.

(1) Real failure paths still block, with the evidence each path feeds the matcher:
- inline: `toolOutput` `Log: <path>\nstatus: failed\nSITEMAP_INVALID...` (failure-path-close.test.ts): whole-line `status: failed` on line 2 matches under `/m`; code STATUS_FAILED since the earliest matching line is not `HALT:`.
- fork handback: subagentstop-skill.ts passes `recorded.handback ?? lastAssistantMessage`; effort-evidence.ts `handbackMessage = finalCallMessage` and recheck-completion.ts `evidence: entry.handback?.message ?? latestStop.message ?? last_assistant_message` carry the raw message with no prefix, so a protocol line sits at column 0.
- recheck: `toolOutput: 'Log: ' + logPath + '\n' + terminalEvidence` puts the halt on line 2; `/m` is required and 1a has it.
- no-log-path halt: gate-repair-verdict.test.ts feeds `terminalEvidence: kept` with `argsPath: ''`; every kept line starts with `HALT:` and the result ladder in `completeDispatchResult` reaches the HALT branch before NO_LOG, unchanged.
- gate log with no facts: batch-lane.ts gate rule on `logs/halted.md` (`HALT: VARIANTS_CONVERGED` at column 0 in the body) still yields GATE_LOG_HALTED before `parseLogFacts` runs.

(2) The #545 reply ("passed with no halt: the repairs envelope ...") has lowercase `halt:` mid-line and no `status: failed` line; no match, DONE log, passes.

(3) Readers the Taken text leaves unconverted or misconverts as written:
- D1 satellite-trial-ledger.ts `admittedOutcome`: its whole-line regex also fails on `status: partial` and `result: FAILED|PARTIAL`. The matcher returns only a halt or failed line, so "every reader imports the one matcher" must keep that partial/result branch beside the import or `logFailed` narrows silently.
- D2 run-internal-gate-function-proof.ts `HALT_RE = /^HALT\s*[:—-]/` accepts em dash and hyphen on live assistant text. Converting it to the colon-only matcher narrows that proof; 2a's "every reader" wording pulls it in unless the leaf names it out.
- D3 test-audit-satellite-network/test/run-fixtures.ts gate-log assertion keeps the old `/HALT:|status:\s*failed/i` as a negative check; a benign "no halt:" in a gate log would fail that fixture. Convert or name it out. check-context-acceptance.ts `/^HALT:/m` already equals the HALT half and needs no change.

(4) Tests that must keep passing, checked: completion-result-notice (HALT notice carries `MISSING_INPUT` and `scope`, so 2a's names-from-matched-line must still parse `[scope]` from `HALT: MISSING_INPUT: [scope]`), dispatch-outcome (HALT and `Log:\nstatus: failed`), failure-path-close (STATUS_FAILED, not HALT, for a status-only reply), fork-terminal-stop (`HALT: ...\nstatus: failed` handback blocks with the HALT line), phase-advance-replays (handback `HALT: MISSING_INPUT units`, no brackets: code HALT with null field must stay blocked), declared-output-window, business-record-lane-resume, gate-repair-verdict kept lines. None contradicted. Hazard: hook-runtime-overhead.test.ts calls `analyzeToolOutput` directly with `skill: x\nHALT: MISSING_INPUT: [...]` and reads `halt.missingInputs`, so `analyzeToolOutput` must stay exported with that shape and its `HALT_MISSING_INPUT_PATTERN` must become line-anchored multiline, not first-line.
