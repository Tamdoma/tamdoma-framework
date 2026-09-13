# How is hook state reset between cases?

## Question
Does the harness gain a per-case reset of hook state under the sandbox spec root, or does each file reset manually?

### Carries
- Seed finding 4: hand-rolled runners are why harness fixes do not propagate.

## Findings
- checkpoint-gate, git-messages, git-signal-queue failures are shared `.spec/orchestrator/.hook-state.json` leaking between cases (A, reproduced singly).
- A recommends harness-level reset. B raised no mechanism.

- B rebuttal: automatic per-case reset breaks files that intentionally share state across cases (test-parallel-tracker.ts:28-52 lifecycle, test-checkpoint-gate.ts:19-30 persistence case). B recommends an opt-in  harness export called in per-file setup. A accepts.

## Resolution
Operator 2026-09-12: `4a`. A `resetHookState()` helper exported from the harness, called explicitly by files that need a clean slate. Reason: automatic per-case reset breaks the two files that share state across cases on purpose. Foreclosed: automatic reset before every case. Note: under the bun:test runner (runner-contract decision) the helper may be invoked from a preload-level hook; see that decision for the final form.
