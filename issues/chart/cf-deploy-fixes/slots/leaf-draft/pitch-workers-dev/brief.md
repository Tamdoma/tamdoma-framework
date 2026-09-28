# Brief: pitch-workers-dev

## What
When a pitch target is a `*.workers.dev` host, the wrangler config sets `workers_dev: true` with no custom-domain route. Custom domains keep today's behaviour.

## Why
`dev-cf-pages-deploy/scripts/deploy-core.ts:231-241` hard-codes `workersDev: false`, and both pitch call sites (`:520-524`, `:698-706`) pass the target as `customDomains: [run.domain]`. Cloudflare rejects a workers.dev host as a custom domain, so the pitch never goes live (#97).

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. `writeWorkersWranglerConfig` receives the target host class. A `*.workers.dev` host writes `workers_dev: true` and no custom domain or route. Any other host writes today's config.
2. Both pitch call sites pass the class. A workers.dev host whose first label differs from the worker name halts with a named code before any Cloudflare call.
3. Offline tests in `dev-cf-pages-deploy/test`: a workers.dev target yields `workers_dev: true` and no routes, a custom domain yields today's config. Negative case: the mismatched first label halts.
4. The skill's test suite passes and the report records the command and exit code.
5. The configured `checks` commands from `issues/config.yaml` pass.
