state: inconsistent
command:
  - bun
  - test
  - ./.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts
cwd: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard
scope: single file
material: "TMPDIR=/tmp; first run inside parallel `bun run test:changed` fan-out; retry run standalone"
leaf_revision: b7aa23ca4
log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-analytics-selftest-aggregation.log
run:
  complete: true
retry:
  log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-analytics-selftest-aggregation.log
  complete: true
  outcome: pass
units:
  - runner: bun test
    file: .claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts
    name: "verify-gtm-import --self-test names two failing fixtures"
    leaf:
      outcome: fail
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-analytics-selftest-aggregation.log
    retry:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-analytics-selftest-aggregation.log
    verdict: unverified
