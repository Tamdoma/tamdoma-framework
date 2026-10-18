# Brief: account-access

## What
Pages preflight stops calling `wrangler whoami --json`. The account-scoped Workers scripts list read (`GET /accounts/<resolved_account_id>/workers/scripts`, same token Wrangler gets) becomes the one access check. It is split from the quota math so deploy preflight and shutdown preflight both run it. Its response is parsed at the boundary. Shutdown refuses a receipt account id that differs from the resolved id before that read. The Pages pin stays 4.54.0 (A,B).

## Why
Wrangler 4.54.0 refuses `whoami --json` (recorded at `.claude/skills/dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-whoami-json/`), so every real satellite deploy halts in preflight (#185). The dry run skips the call (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:137`), and the test fakes invent a whoami body (`test/_helpers/wrangler-shim.mjs:13`, `test/offline-cloudflare/index.ts:158`), so no test saw it. Shutdown resolves the account from env and never compares it with its receipt (`scripts/libraries/env-resolver.ts:5-14`, `scripts/shutdown-core.ts:162-167`) (B F1).

## Done-criteria
1. A non-dry deploy preflight and a non-dry shutdown preflight issue no `whoami` argv and pass when the scripts list answers a valid envelope, including an empty `result` list.
2. A denied scripts list (401, code 10000, as recorded for the restricted token) halts deploy and shutdown preflight before any Wrangler write, with the status and the redacted body.
3. A 200 whose envelope is malformed (no `success: true` or a non-array `result`) halts. It is not read as an empty account.
4. Shutdown with a receipt `cf_account_id` that differs from the resolved account id halts before the scripts read and before any Wrangler call.
5. Quota math is unchanged: the existing quota cases pass on the same read.
