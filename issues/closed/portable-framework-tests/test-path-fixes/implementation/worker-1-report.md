Changed files and reasons:
- .claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts: added exported wranglerShimInvocation builder returning { sh: '"<execPath>" "<shim>" "$@"', cmd: '"<execPath>" "<shim>" %*' }; re-pointed all four generated invocation sites (createFixture replay sh body and wrangler.cmd, createShutdownFixture wrapperBody sh tail and wrangler.cmd) to it. The static-stub printf body does not invoke bun and was left unchanged; all prefix lines (WRANGLER_REPLAY_CASE defaults, calls-log echo, --config capture block, env assignments) kept verbatim.
- .claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts: extended the site-fixture import with wranglerShimInvocation; writeWranglerWrapper now appends wranglerShimInvocation(shimPath).sh/.cmd after its env-set prefixes.

Tests run:
- akrogon run-check --name deploy-core-wrangler-tests -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts -t 'wrangler runs the project-local binary|every generated wrapper' -> 2 pass, 0 fail. check deploy-core-wrangler-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/test-path-fixes/implementation/check-deploy-core-wrangler-tests-1794608035886-2650099.log
- akrogon run-check --name shutdown-core-wrangler-test -- bun test ./.claude/skills/dev-cf-pages-deploy/test/shutdown-core.test.ts -t 'shutdown runs the project-local wrangler' -> 1 pass, 0 fail. check shutdown-core-wrangler-test: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/portable-framework-tests/test-path-fixes/implementation/check-shutdown-core-wrangler-test-1794608038360-2652705.log
- Criterion-3 regex check: grep -nE 'bun[[:space:]]+["'\'']\$\{' over both files -> no matches (exit 1).

Known limitations: none known.

Unverified criteria: none.
