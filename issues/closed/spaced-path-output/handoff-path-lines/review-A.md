# Review A: handoff-path-lines

Date: 2026-10-21
Base: `aa152acfca91d39e8a6784ca3b981d8bb5b141c5`
Reviewed head: `5f2b2a46410233fa1ac22ab540803fbbcf2578af`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the full 27-file diff against brief criteria C1–C3, design decisions D1–D5 and the report. No debate artifacts exist for this leaf.

The producer change is minimal: `emitHandoffs` drops the count from `order` and prints `join(handoffDirAbs, file) + '\n'`. Un-splittable lines are correct under Q1c since no repo reader or documented contract needs the count, and orchestrator handoffs are consumed by path only.

All eleven code readers now take the whole trimmed `.json` line with no space cut anywhere, matching Q2b. The one remaining `split(' ')[0]` at `schema-spine/scripts/capture.ts:235` reads `pgrep -af` output, not batch-lane stdout; correctly left alone.

Recorded deterministic outputs (`scripts.json`, `create.txt`) agree with the new emit format exactly. No transcripts were re-recorded; D4 held. `missing-fact` and `missing-record` scripts.json hold no steps and needed no edit.

Reader sweep beyond the design list found `run-context-acceptance.ts` and `lib/blueprint-run.ts` enumerate the handoff directory rather than parse stdout, and `verify-network.json`'s `WRITTEN <path> 0` line is gate-repairs' format, correctly excluded. Doc search finds the `<path> <unit-count>` format described only for gate-repairs (`WRITTEN`), which did not change.

The `OPERATOR_DISPOSITION:` line in repair stdout cannot end in `.json`, so the pure `.json` filter keeps it out of the file list while the header and tests pin it as still emitted.

## Verification

Proof logs sit under `implementation/` in this leaf; the green runs on the committed head were read and consistent with the report.

- C1: `check-batch-scripts-spaced-1792605434003-342154.log` green on head; earlier `check-batch-scripts-spaced-1792605221124-172434.log` shows the red run (old format `.json 2` lines) proving the test binds the change.
- C2: `check-run-fixtures-spaced-1792605436644-343442.log` green on head; `check-run-fixtures-spaced-1792605287979-190126.log` shows the red run. The case's emitted-vs-printed set comparison covers the C2a/C2b per-invocation requirement.
- C3: `check-c3-typecheck-1792605445142-344775.log` green; B additionally ran the planned combined command (`check-c3-readers-1792605615171-491021.log`, green). Independent sweep above confirms the reader universe.
- Replayed checks: `check-client-voice-ecom-1792605451333-348584.log` (34 tests) and `check-batch-scripts-full-1792605468090-351600.log` (96 tests) green on head.
- Required configured check: `check-cheap-1792605517924-357394.log` from `akrogon verify` exit 0 on the committed head.

## Test-Change trailers

For `aa152acf..5f2b2a46`, every changed test/fixture path carries a trailer under akrogon's path rule (tests, `fixtures/` segments, `*.test.*`, `scripts.json`, `create.txt`). New cases cite criteria 1 and 2; recorded-output edits cite the Q1c/Q2b contract change; the gate-log Summary edit cites the parseLogFacts requirement it restores. Trailer contents match the diff.

Commits: `803f39dd4` (2 trailers), `5f2b2a46` (16 trailers). Working tree clean; head ahead of origin/main by 2.
