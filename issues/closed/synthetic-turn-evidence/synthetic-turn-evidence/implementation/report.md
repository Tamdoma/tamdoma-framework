# Implementation report: synthetic-turn-evidence

Run form: serial-solo (one unit, one wave), A implemented inline. No workers, no sub-briefs, no covered launches; no grants in `readiness.yaml`, no count lines.

## Refresh

- Prior base: `47712a18d4`, prior head: `85efb909a3` (planning test commit).
- Rebased onto `origin/main` `bba2d70e53`; test commit replayed as `085dc194f4`. No conflicts.
- New base: `bba2d70e53`. Committed head: `785582d1f0`.

## Changed files

- `.claude/hooks/infrastructure/effort-evidence.ts` — `collectObserved` filters entries whose `message.model` is `"<synthetic>"` before the collection loop; `assistantMessages` = filtered length (commit `785582d1f`). Module header comment gained the skip sentence planned in plan.md D6.
- `.claude/hooks/tests/effort-evidence.test.ts` — `syntheticEntry()` helper + 8 cases (commit `085dc194f4`, planned in plan.synthesis, `Test-Change` trailer present).

No other file touched. `classifyEvidence`, `readTranscriptEntries`, `inspectWorkerTranscript` unchanged; `satellite-trial.ts` `assistantUsage` untouched per the design exclusion.

## Proof results (all on head `785582d1f`, each run once)

| Criterion | Command (`akrogon run-check --name`) | Result |
|-----------|-------------------------------------|--------|
| 1 | `c1-verified -- bun test --timeout=30000 --isolate -t 'synth-c1' ./.claude/hooks/tests/effort-evidence.test.ts` | green, 2/2. `check c1-verified: 0 implementation/check-c1-verified-1795028165357-3803944.log` |
| 2 | `c2-mismatch -- bun test -t 'synth-c2' ./.claude/hooks/tests/effort-evidence.test.ts` (same flags) | green, 4/4 incl. `model-mismatch`/`effort-mismatch` reason pins. `check c2-mismatch: 0 implementation/check-c2-mismatch-1795028165562-3804054.log` |
| 3 | `c3-nomodel -- bun test -t 'synth-c3' ./.claude/hooks/tests/effort-evidence.test.ts` | green, 3/3 (`no-model-request` fork+inline closed, `unverified` open). `check c3-nomodel: 0 implementation/check-c3-nomodel-1795028168188-3805408.log` |
| 4 (new case) | `c4-ended-synthetic -- bun test -t 'synth-c4' ./.claude/hooks/tests/effort-evidence.test.ts` | green. `check c4-ended-synthetic: 0 implementation/check-c4-ended-synthetic-1795028168397-3805498.log` |
| 4 (existing cases) | `c4-ended-existing -- bun test -t 'ended-c' ./.claude/hooks/tests/pruned-child-replay.test.ts` | green, 5/5 (`ended-c1`…`ended-c5`), 1.68s. `check c4-ended-existing: 0 implementation/check-c4-ended-existing-1795028172564-3806688.log` |
| whole file | `synth-all -- bun test ./.claude/hooks/tests/effort-evidence.test.ts` | green, 52/52 — sanity run between the fix edit and the product commit. `check synth-all: 0 implementation/check-synth-all-1795028156115-3800285.log` |

Wall times: every proof above ran in seconds; `akrogon verify` below ran ~2 min foreground (all `checks` entries green, receipt `verify leaf 785582d1f00739080da0f98d679a3337e6f48699: green`).

`akrogon verify` on committed head `785582d1f`: **green** (cheap suite: install, own-modules guard, `framework:verify:cheap`).

## Base-red evidence (from plan.synthesis, unchanged)

`c1-red`, `c3-red` failed at base exactly as predicted (`verified`/`no-model-request` expected, `mismatch` received); `c2-break` over-skip and `c4-break` read-time strip demonstrated the protection cases catch their violations. Logs under `implementation/check-*.log`.

## Known limitations

- An all-synthetic **fork** transcript classifies `no-model-request` only when the stop's `lastAssistantMessage` equals the synthetic text (e.g. `"No response requested."`); otherwise `unverified`. Consistent with locked design decision B; recorded in plan.md.
- No end-to-end run, per the design interpretation.
