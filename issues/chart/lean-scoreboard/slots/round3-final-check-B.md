# Round 3 final check: slot B

2026-12-03. Disagreements and conditions only. "Real rows" are rows with `test_run == null` in the two consumer ledgers on this machine.

## 1. Cap reading

No misreading of "no wait at 70". One note: 100 is A's number, not the operator's, and it is 43% above 70. My 96 was the worst case, where two context-wide charts rerun all 5 jobs (bench-final-check-3-B.md). Tell the operator the number 100 once, in plain words, in the next summary.

## 2. Class table

- **H1 Ledger code `orchestrator-work` hides a protection code. Worst-error type.** Its 5 real rows split by the bracket code in `diagnostic`: 3 `[orchestrator-write]` (mixed) and 2 `[user-phase-write]` (protection). A reader that classes by the ledger `code` field would count 2 protection stops as mixed. Rule for the readers fork: for ledger rows, take the code from the diagnostic prefix, not from `code`. The table's ledger count for `user-phase-write` is 2, not "-".
- **H2 `log-route` as form hides possible real defects. Split it by sub-code.** The message carries a sub-code (`.claude/hooks/validation/validate-log-route.ts:45-47`). Real rows: 3 `log-facts-unresolved` ("coverage has invalid form", "inventory must be a YAML list of strings") are form. 2 `log-facts-context-missing` ("log_path is not the declared output of a dispatched handoff") are not format: a log with no dispatch behind it can be a real defect. 1 `log-route-skill-unknown`. Class `log-facts-context-missing` and `log-route-file-missing` as mixed. Keep the rest form.
- **H3 `undeclared-agent` is not a form rule. Class it mixed.** It refuses an Agent launch from a fork whose skill does not declare the tool (`.claude/hooks/pretool/pretool-agent.ts:50-52`). Both real rows are `write-review-copy` trying to launch an Agent. That is a limit on what a fork may start, not a path, format or shape rule. Counted as form it becomes a class cut under signposts 5a, whose approved classes are "wording/format/shape checks, repeated type checks, checks whose part is deleted". Two rows: read whole.
- **H4 `spec-path` and `legacy:malformed-structured-path` are the same stops seen from two sources.** All 37 real `spec-path` rows start with `BLOCKED:` and at least 23 carry "Malformed structured context path". When the reader merges transcript and ledger counts for one consumer, it must dedupe by tool-use id (ledger `attempt`), or these count twice. The malformed family can be classed form by its message, without a sampled read.

Checked and accepted: the four retired codes have no non-test source on main (`grep -rl` over `.claude/hooks`), and the four removal commits exist. `495a69e623` is dated 2026-11-23, one day after the table says. `browser-path-policy` is a tool-choice rule (`.claude/hooks/infrastructure/browser-policy.ts`). `user-phase-write` is the business-record write guard (`business-write-gate.ts`).

For information: 34 block codes exist in hook source on main that the table does not list, for example `worker-binary-write`, `checkpoint-override-refused`, `manifest-path-outside-spec`. None appeared in the real rows I checked. The "unlabelled" line covers them.

## 3. Retired class and version split

Right, with three conditions.

- **J1 Freeze the retired list at the baseline date.** A code that lean-check-classes removes later must keep its baseline class in the baseline census. If it moves to retired after the fact, the baseline shrinks and the cut shows no gain.
- **J2 Split the dispatch count the same way.** Rates per 100 dispatches for live codes are only fair inside one version group. Later charts compare against the newest group.
- **J3 The version is readable by script.** Consumers commit `framework: update to release <sha>`. Consumer 1 has four such commits between 2026-11-09 and 2026-11-28 (`git log --grep='framework: update'`). Each block gets the release in force at its `ts`. Consumers with no ledger code (my rebuttal D3) fall in the oldest group.

One wording point: "never a cut target" is right for the lean charts. The retired line still measures stops that consumers on old versions keep hitting, 126 of 288. Report it as the gain from updating consumers, an input to lean-ship-deletions.
