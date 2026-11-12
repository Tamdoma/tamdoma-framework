# Inline-completion rebuttal B

Verdict: prefer c over e as written. c still needs a proved terminal boundary; e removes required admission/completion machinery without an existing script-route replacement.

## Confirmed facts

None disputed, except the inference that documenting a Bash route means that route already supplies framework completion. The nine-skill/script-lane equivalence and invoke-contract quotation are accurate.

## Option e and its cost

- F1: reject “those [gates and step-commit] come from the script route today.” A foreground Bash return completes one process; no inspected consumer completes the encompassing handoff. `posttool-read.ts:main` only refreshes the lease. `.claude/settings.json` routes Bash to `lifecycle-posttool.ts`, whose Bash case only records background-shell launches. `log-facts.ts:convertJsonLog/parseLogFacts/readLogFacts` parses outcomes; it does not claim a dispatch, run gates, freeze files, commit, or progress a phase. Evidence: better-than-training, named current code/settings, read 2026-11-12.
- F2: e actively breaks EmDash's documented final gate step. `dev-build-emdash/SKILL.md`, Return, requires `run-verification-gates.ts --handoff $ARGUMENTS`. That command's `main` returns 1 with `refused: no live dispatch record` when e has omitted admission. Its selector-based recordless mode does not invent the missing admission identity and is not the command this skill names. Individual script checks are not a replacement for attempt-bound framework gate receipts. Evidence: better-than-training, those two sources and `dev-build-emdash/verification-gates.json`, read 2026-11-12.
- F3: e also breaks the ordinary handoff log Write required by **both** skills. `logFactsContextForLogPath` resolves context only from an active output window or dispatch record. `validateLogRoute` rejects a nonempty structured skill log without that context as `log-facts-context-missing`. Removing both records and windows therefore makes the final log fail, unless it bypasses the Write lane through Bash, which still supplies no completion. Evidence: better-than-training, `log-facts.ts:logFactsContextForLogPath`, `validate-log-route.ts:validateLogRoute`, both SKILL Return sections, read 2026-11-12.
- F4: losing step-commit is not merely losing a redundant posttool call. `declared-output-window.ts:openDeclaredOutputAuthority` captures the admission baseline; `skill-completion.ts:commitVerifiedStepOutputs` freezes owned files and invokes the commit. The scripts inspected do not invoke these operations. With e, phase/checkpoint commit code has no replacement frozen candidates; ordinary `advance-phase.ts:decide` also refuses a non-manifest/non-gate phase without a completed admitted record: `this phase advances from its completion`. Evidence: better-than-training, named functions plus script-source reference search, read 2026-11-12.
- F5: “no change to what blocks” is false for e's full behavior, even if its initial pretool validation stays. F2/F3 introduce later refusals, and removing record-bound verification/progression changes enforcement. Fixing that requires an admitted script execution/completion route, or explicit removal of guarantees. Neither is already supplied by the two-Bash-call paragraph. Evidence: better-than-training, F1-F4; operator direction carried in merged notes, read 2026-11-12.

## Other options, evidence and pitfalls

None disputed. Keep the confirmed launch bug, the recordless-output-type correction, forked missing-log notices, and c's unresolved final/nested/approval boundaries. The proposed “probe what completes Bash today” is necessary, but its premise is now refuted by the inspected consumers; it cannot be marked resolved from status-log parsing alone.

## Needed correction

Replace e's coverage claim with the missing work: one explicit admitted script-run boundary that supplies identity/baseline and calls the existing completer at true terminal return. That could ultimately be simpler than c's inferred intervals, but it is a new producer/lifecycle design to chart, not the no-record/no-window shortcut currently proposed. Evidence: better-than-training, F1-F4; engineering judgment, 2026-11-12.
