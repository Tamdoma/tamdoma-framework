state: inconsistent
command:
  - bun
  - test
  - ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/regression/concurrent-ledger-write.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/renderer-deploy-contract.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts
  - ./.claude/skills/dev-cf-pages-deploy/test/subroutines/validation/liveness.test.ts
cwd: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard
scope: whole-folder (8-file list in package.json test:cf-pages-deploy)
material: "TMPDIR=/tmp; first run inside parallel `bun run test:changed` fan-out; retry run standalone"
leaf_revision: b7aa23ca4
log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-cf-pages-deploy.log
run:
  complete: true
retry:
  log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-cf-pages-deploy.log
  complete: true
  outcome: pass
units:
  - runner: bun test
    file: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
    name: "recorded-id first publication reconciles; unrecorded and foreign ones halt UNRESOLVED"
    leaf:
      outcome: fail
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-cf-pages-deploy.log
    retry:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-cf-pages-deploy.log
    verdict: unverified
  - runner: bun test
    file: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
    name: "post-step crashes rerun the remaining finishing steps with no second deploy"
    leaf:
      outcome: fail
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-cf-pages-deploy.log
    retry:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-cf-pages-deploy.log
    verdict: unverified
  - runner: bun test
    file: .claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts
    name: "skip-liveness halt rerun performs liveness without the flag and re-halts with it"
    leaf:
      outcome: fail
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-cf-pages-deploy.log
    retry:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-cf-pages-deploy.log
    verdict: unverified
