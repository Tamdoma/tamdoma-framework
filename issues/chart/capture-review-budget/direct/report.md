# Direct report: capture-review-budget

- Base dfc0e1251368cc91816ab46d9a947900e90fee1d, head 3c62efc4f6477f4c41cbae3fb9e56732a0341012.
- Changed: `.claude/hooks/tests/capture-review.test.ts` timeout 120_000 -> 300_000 ms and its comment's runtimes (forks/budget.md). Assertions unchanged. Commit carries a `Test-Change:` trailer citing check-verify-1795303721306-2347232.log (136709.57 ms against 120000 ms on dfc0e125).
- Proof: `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-review-budget/direct --name capture-review -- bun test ./.claude/hooks/tests/capture-review.test.ts` on 3c62efc4f6477f4c41cbae3fb9e56732a0341012: exit 0, 1 pass, 24.75 s, log direct/check-capture-review-1795304043235-234780.log. An earlier run with a filter missing `./` exited 1 without running a test (direct/check-capture-review-1795304011113-228999.log), a wrong command, not a result.
- Under-load proof: `akrogon verify --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-review-budget/direct` on 3c62efc4: verify 0, merge green, 16m59s wall (log packed in direct/evidence.tar.zst).
- Known limitation: a slower host could still exceed 300 s; the replay consumer's own speed is out of scope (CHART.md Off route).
