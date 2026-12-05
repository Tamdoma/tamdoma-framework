# Akrogon lean-review routing rebuttal (slot C)

Rebuttal to `issues/chart/lean-tests/slots/akrogon-review-merged.md`.

## Agreed facts / Placement / Sources

none.

## Disagreements (X1–X3)

- **X1 · Q2 recommendation (two lines):**
  - **Strongest measured reason for my side:** `test:emdash-conversion` took **611.0 s** (`satellite-render-test-audit/implementation/check-verify-1796454253573-3835749.log`, setting the 11-min merge wall) while **94% of merged leaves (490 of 521)** never touched `dev-build-emdash`, so once `1a` + `4a` shrink `core-lane-b` and `rest-c`, emdash will dominate unrelated merges even more heavily if N1 keeps it.
  - **Accepted from B and D:** Drop path-gating for `hooks:selftest` (221 s), `test:variant-parity` (188 s), and `test:sb-hero-first-paint` (180 s) — M2 proves they save zero wall time today (`core-lane-b` 459 s, `rest-c` 446 s) — and keep full merge verify for now with **D's shadow-mode emdash selector trial** (rather than shipping a hand-kept map over 22 process-spawning emdash test files, M3, before `1a` + `4a` + N1 finish).

- **X2 · Q1 resume trigger:** none. *(Accepting D + B: stay paused until the operator confirms after akrogon's `implement-seat-restart` and `inline-plan-steps` merge, and flip `issues/config.yaml` to `implement: inline` at re-handoff with smaller contracts right before `akrogon unpause`.)*

- **X3 · P7 placement:** none. *(Conceding to B and D after M8 surfaced the existing `issues/chart/test-cost/forks/browser-cost.md` decision: record P7 as a finding in `lean-tests/forks/flaky.md` and measure Chromium launch seconds only after `1a` + `4a` land.)*
