# Direct plan: capture-review-budget

1. Raise the timeout of "satellite record keeps the prior fixture when the verifier exits nonzero" in `.claude/hooks/tests/capture-review.test.ts` from 120_000 to 300_000 ms (forks/budget.md), assertions unchanged, and correct the comment's runtimes to the observed ones. Commit with a `Test-Change:` trailer citing the real output (check-verify-1795303721306-2347232.log, 136709.57 ms against 120000 ms on dfc0e125).
2. Proof: the test file passes alone through `akrogon run-check --holder <chart>/direct`; `akrogon verify --holder <chart>/direct` on the rebased head runs checks and merge_checks under real load.
