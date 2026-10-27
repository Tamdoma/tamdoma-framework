# Map A (written before reading B and C)

Measured 2026-10-26 from issues/timings.jsonl, issues/merge-attempts.jsonl, .claude/settings.json.

- Per-tool hooks: each hook process takes 26-39 ms (bun startup 4 ms), two per Read/Bash call. Under 1% of a model turn. Rejected.
- Current blocking checks are only `cheap` (leaf, now parallel) and merge `verify` (median 339 s since 10-10). Old named checks (test_changed 15-17 min, live-replay 30-55 min 100% red, selftest) no longer run. Prior chart check-speedups found no 20% cut to merge verify.
- Merge verify red rate 48% over 543 runs since 10-10, but 0 red merge attempts in 13 since 2026-10-24T22:00 (fixture-flakes fix). Locked as fixed.
- Leaves since 10-14 (265 reaching merge): check.fix visits mean 1.21 (93 with 0, 93 with 1, 79 with 2+); 86 of 265 needed 2+ merge visits; 37 of 265 visited `failed` (14%).
- View: tests are no longer the main wall cost. Agent turns (plan.synthesis, implement, review, fix rounds) dominate. The 20-50% lever is fewer fix rounds and fewer failed leaves, which needs cause data I do not have yet.
