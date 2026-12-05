# Implementation Report

Leaf: stop-census
Finished: 2026-12-04

## Units

| # | Unit | Commit | Status |
|---|------|--------|--------|
| 1 | The read-only census machinery in `.claude/scoreboard/` | e859190382 + 3cdf169191 (test-fix correction) + 24b29f294d (retired-code correction) | landed |
| 2 | The release-build drop of `.claude/scoreboard` | 09a76ccadc | landed |
| 3 | The committed machine census `.claude/scoreboard/census.md` | 08bc21e00b | landed |
| 4 | The committed mixed-code read `.claude/scoreboard/mixed-read.md` | 8588d80a17 | landed |

## Evidence

- Planned red tests committed at 3399e0aaea before any implementation: `check-stop-census-red-*.log` (bun, node, run_in_band lanes — the run_in_band lane is the plain-script red evidence).
- The unit's own proof commands for every unit ran green on the committed tree: `check-stop-census-unit-tests-*.log` (29 planned cases, 27 pass + the two artifact cases red before wave 2), `check-stop-census-typecheck-*.log`, `check-stop-census-lint-*.log` on the lane.
- The live census scan ran twice on this machine, minutes-scale as expected: `check-stop-census-live-scan-1796344554283-3355579.log` (first run, exposed the retired-code naming defect), `check-stop-census-live-scan-2-1796344652288-3359748.log` (the run whose output is committed as census.md, byte-identical to the artifact).
- The mixed-code read proof: `check-stop-census-u4-mixed-1796346316986-3460104.log` (1 pass 0 fail on the mixed-read artifact case).
- Final full file: `check-stop-census-final-tests-1796346379226-3469602.log` — 29 pass 0 fail across both test files.
- Leaf verify: `verify leaf 8588d80a17fd9e80643d3b09bfeb5563593925c5: green` with `check-cheap-1796346441458-3472106.log` covering `test:stop-census` inside `framework:verify:cheap`.
- The release test suite on the leaf head: `check-stop-census-release-suite-1796346590395-3490432.log` (`bun run test:factory-update` then `bun run test:factory-update-proofs`, both 0 fail — the `.claude/scoreboard` drop ships nowhere).

## Follow-ups

- U1 documented the D7s repeat-normalization never firing on real handoffs (the `.json` suffix makes the round segment non-trailing); this is deliberate per the fork's two-numbers-not-merged rule, but the numbers it produces (repeat dispatches dominated by same-handoff redispatches) deserve the consumer's eye when the scoreboard is read.
- Three mixed-read reasons carry `evidence thin` (ledger-only stops without transcripts). The samples' `file: null` case arose because ledger-only stops can lack a session transcript; if the consumer wants full evidence, scan could pair ledger rows with ledger-carried file paths in a later pass.
- Ledger-only repos (no transcript consumer) are not auto-discovered by the CLI; pass `--ledger-root` for those.

## Deviations

- The planned test file carried two duplicate `transcriptLines` keys (the later winning); fixed in 3cdf169191 with a Test-Change trailer per the test-correction procedure — zero behavior change, both keys were empty arrays.
- The class table's retired spec-bash shorthand expansion was wrong in two entries (`spec-bash-unresolved` for `spec-bash-write-unresolved`); fixed in 24b29f294d against the removal commit's source and confirmed by the live census's unlabelled line.

## check.fix round 1 — 2026-12-04

Review B handed F1, F2, F3, F5; B repaired F4 itself. A wrote four red reproduction tests first (`a09dfac17c` F1, `dc09591245` F2, `e316aaff08` F5 correction citing plan D7 and the real session, `c2e73f20a2` F3), each shown red on the head before the fix: `check-fix-rf1-red-*` (exit 1), `check-fix-rf2-red-*` (exit 1), `check-fix-rf5-red-*` (exit 1), `check-fix-rf3-red-*` (exit 1). Repairs delegated to two workers on disjoint paths:

- W1 `52921b74e5` (after rebase): cross-pool dedupe (F1), final usage snapshots per message id (F2), `.json`-aware round normalization (F5). Lane proof `check-fix-w1-tests-1796348428113-3734924.log` — 31 pass 0 fail.
- W2 `7476cb7ace` (after rebase): release build strips `test:stop-census` from the shipped package.json when `.claude/scoreboard` is dropped (F3). `check-fix-w2-release-exec-final-1796351397173-737780.log` — the cheap lane executes green on a release tree.
- Census artifact refreshed after F1/F5 (`095ef4df9b`): 528 deduped stops, repeats now counted; byte-identical to `check-fix-census-refresh-scan-1796348739904-3751072.log`. mixed-read.md untouched — dedupe removes duplicate counting, never events; every sampled stop identity still names a real refusal.

Refresh: branch rebased onto origin/main `d37d1f5fc9`; prior head `7476cb7ace` chain, new head `6e98a3077e`.

End proof on the rebased head `6e98a3077e280d81e5dc5e35e1425b9b303200dc`:
- `check-fix-final-tests-1796351467120-756233.log` — 31 pass 0 fail.
- `check-fix-final-release-drop-1796351499592-756421.log` — both cases pass including the minutes-scale cheap-lane execution.
- `check-fix-release-suite-1796351613288-770312.log` — factory-update and factory-update-proofs green serially (the parallel-run interference W2 hit is not the leaf's diff; controlled A/B fixture runs passed identically with and without the rewrite, and the harness clones committed content only).
- `verify leaf 6e98a3077e: green` (`check-cheap-1796351650820-810658.log`).

Wall time: census live scan ~3 minutes per run; the release-exec cheap lane ~30 s inside the test; factory suites ~25 minutes serial inside the worker.
