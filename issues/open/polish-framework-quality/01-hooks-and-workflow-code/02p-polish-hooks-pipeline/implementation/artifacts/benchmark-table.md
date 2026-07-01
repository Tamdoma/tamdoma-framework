# Benchmark Table — polish-hooks-pipeline

Protocol: N=15 real `bun <entry>` process spawns per entry, median wall time, payload shapes from `test-hook-runtime-overhead.ts`, `TAMDOMA_TEST_MODE=true`, worktree cwd. Ceilings from `.claude/settings.json`. Raw captures: bench-baseline.tsv, bench-after.tsv, bench-ab-result.tsv.

| Entry | Ceiling | Before median (ms) | After median (ms) | Δ | Headroom after (ms) |
|---|---|---|---|---|---|
| userprompt-controls | 5s | 72.7 | 75.0 | +2.3* | 4925 |
| index (Write) | 5s | 80.4 | 79.4 | −1.0 | 4921 |
| index (Edit) | 5s | 78.4 | 80.2 | +1.8* | 4920 |
| pretool-task | 8s | 213.2 | 210.7 | −2.5 | 7789 |
| pretool-skill | 8s | 224.4 | 193.0 | −31.4 | 7807 |
| pretool-read | 3s | 81.5 | 75.1 | −6.4 | 2925 |
| pretool-bash-astro-init | 3s | 64.1 | 56.8 | −7.3 | 2943 |
| posttool-task | 8s | 79.2 | 77.8 | −1.4 | 7922 |
| posttool-skill | 8s | 131.6 | 129.8 | −1.8 | 7870 |
| posttool-read | 3s | 76.9 | 75.2 | −1.7 | 2925 |

\* Per the plan's noise protocol, the two first-pass regressions were re-measured with same-session interleaved A/B runs (baseline checkout vs polished worktree, alternating spawns, N=15 each): userprompt-controls Δ=+0.3ms, index (Edit) Δ=+1.0ms — flat within process-spawn noise. No entry's headroom moved measurably against its ceiling; minimum headroom across all entries is ≥2.9s.

`test-hook-runtime-overhead.ts`: 7/7 green before and after; the non-registration assertions for pretool-grep.ts / posttool-git-executor.ts are untouched.
