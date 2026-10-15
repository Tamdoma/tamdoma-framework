state: inconsistent
command:
  - bun
  - test
  - --timeout=30000
  - --parallel=4
  - ./.claude/skills/dev-render-satellite/test/
cwd: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard
scope: whole-folder (dev-render-satellite/test/)
material: "TMPDIR=/tmp; first run inside parallel `bun run test:changed` fan-out; retry run standalone"
leaf_revision: b7aa23ca4
log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-render-satellite.log
run:
  complete: true
retry:
  log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-render-satellite.log
  complete: true
  outcome: pass
units:
  - runner: bun test
    file: .claude/skills/dev-render-satellite/test/e2e.test.ts
    name: "dev-render-satellite e2e suite: ~20 units (chrome-copy lane, renders all sites, header_nav/hero geometry, mobile smoke, structural matrix, contact page, pinned offsets, rerender deterministic, site-nav, operator-photos, fixture variant assignment, renderer_upgrade, --dev-source)"
    leaf:
      outcome: fail
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/first-run-render-satellite.log
    retry:
      outcome: pass
      log: /home/ivan/Work/infra/tamdoma/framework/issues/open/backlink-audit-run/service-coverage/coverage-unavailable-guard/implementation/logs/retry-render-satellite.log
    verdict: unverified
