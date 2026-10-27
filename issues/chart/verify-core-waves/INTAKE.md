# Intake: verify-core-waves

## Scope

framework: find a small, debt-free change that cuts speed, cost or error rate by 20 to 50% somewhere without changing behavior. The map narrowed it to one candidate, I2: run `framework:verify:core` members with less peak concurrency, kept only if a measurement shows core at ≤80% of today's time.

## Provenance

- Operator: 2026-10-26 chart-issues door message, pane wA:pMT

## Source: operator 2026-10-26

I need you to find more bottlenecks when it comes to testing and in the entire framework in general. See if you can increase the speed, reduce the cost or reduce the error rate by 20 to 50% somewhere without changing how it works. Find something small that makes a big difference that will not create technical debt. Use slot B which is codex GPT 6.1 sol on high reasoning and slot c which is pi with default settings (muse wonder full contributor 1.0) as consultants. If any of you find something different, we can do that too, so it's not just only one thing. Show me what you found, what the potential gains could possibly be, and then I'll decide if we go to autopilot mode.

## Agent findings

Maps, merge and rebuttals: `slots/map-A.md`, `slots/map-B.md`, `slots/map-C.md`, `slots/map-merged.md`, `slots/map-rebuttal-B.md`, `slots/map-rebuttal-C.md`.

- I1 (B): drop `.claude/hooks/tests` from effort-guard smoke copies. A measured 2026-10-26 on tmpfs: full `.claude` copy 480-620 ms, filtered ~300 ms, rm 100 → 55 ms, so ~3 s per hook selftest run (~6% of the two affected files). Below bar; operator 2a.
- I2 (C): lower core concurrency. In-core member medians are 2-3x solo (`issues/closed/verify-revisit/verify-lanes-rebalance/implementation/medians.txt`). Critical path is the sequential `framework:verify:rest-d` lane at 344.5 s in-core median (A, same file). B and C: the stage runner `run-verify-stages.ts` stops after a failed stage, so any variant uses `bun run --sequential --no-exit-on-error` over parallel groups.
- I3 (C): split `deploy-core.test.ts` (12,045 lines). B: one `sharedCaptureBrowser` per file can multiply browser launches. Not small.
- I4 (C): flake cluster. After fixture-flakes (2026-10-24T22:00) 13 of 13 merge attempts merged, 2 of 15 merge verify runs red (A, B, C). Too little data.
- I5, I6 (B): skill lookup −25 ms, hook import −5-7 ms. Under 1% of a leaf (A, C).
- Rejected (A, B, C): hook latency ~30 ms per process, token cost (ledger ends 2026-08-24), setup 2.2 s, failed leaves (78 failures over 37 leaves since 10-14, varied product causes per `issues/log.jsonl`).
