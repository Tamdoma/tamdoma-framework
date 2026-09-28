# Brief: pitch-workers-dev

## What
When a pitch target is a `*.workers.dev` host, the wrangler config sets `workers_dev: true` with no custom-domain route. Custom domains keep today's behaviour.

## Why
`dev-cf-pages-deploy/scripts/deploy-core.ts:231-241` hard-codes `workersDev: false`, and the pitch call at `:702-706` passes the workers.dev target as `customDomains: [run.domain]` (B). Cloudflare rejects a workers.dev host as a custom domain, so the pitch never goes live (#97).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `writeWorkersWranglerConfig` receives the target host class. A `*.workers.dev` host writes `workers_dev: true` and no custom domain or route. Any other host writes today's config.
2. The pitch call in `runPerPitchDeploy` passes the host class. The satellite `runSingleSiteDeploy` call (`:520`) keeps its custom-domain behaviour. A pitch workers.dev host whose first label differs from the worker name halts with a named code before any Cloudflare call. (B)
3. Offline tests in `dev-cf-pages-deploy/test/deploy-core.test.ts`: a workers.dev target yields `workers_dev: true` and no routes, a custom domain yields today's config. Negative case: the mismatched first label halts.
4. `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`, added to `package.json` as `test:cf-pages-deploy`, and `bun run test:migrate-deploy-workers:typecheck` pass. The report records both commands and exit codes. (both)
5. The configured `checks` commands from `issues/config.yaml` pass.
