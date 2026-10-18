# Design: account-access

## Binding decisions, verbatim

### Whoami replacement
Verbatim from [whoami-replacement](../../../../chart/satellite-deploy-truth/forks/whoami-replacement.md) `## Taken`:

2026-10-18, A's pick in autopilot (not an operator answer).

Delete `assertWhoami`. The account-scoped Workers scripts list read (`GET /accounts/<resolved_account_id>/workers/scripts`, same token Wrangler gets) becomes the one access check, split from the quota math so deploy preflight and shutdown preflight both run it. Its envelope is parsed at the boundary: a valid empty list passes, a denied read or a malformed success halts. Shutdown refuses a receipt account id that differs from the resolved id before the access read. The Pages pin stays 4.54.0. (A,B)

Reason: the access sensor already exists one step later. Removing the broken call removes the whole class, with no new argv, no recording and nothing to re-capture at a `cf` move.

Rejected: parse plain whoami text (unstable format, new recording), bump the Pages pin (still fails on `accounts[]`, re-capture of every recording), a separate token-verify call (proves nothing about the account), trusting env alone (leaves shutdown without access evidence).

Proof: the 2026-10-16 capture run's read-only Workers scripts list, full identity through the production Pages resolver, 200 ([capture-run-report](../../../../chart/satellite-deploy-truth/../shared-contracts/slots/capture-run-report.md) permission table). Limits: it proves the read and the identity, not the new parser.

### Other satellite-deploy-truth decisions
Excluded: owned by the sibling leaves dilutor-liveness, pages-replay, url-serving.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Outside stage: the Cloudflare REST read. Tests answer it through the offline world's existing REST preload (`.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/`). Its valid envelopes, the denial (401, code 10000) and the malformed 200 are labelled synthetic contract fixtures. The 2026-10-16 capture report proves only the operation, the identity and the observed status and code, not a response body. The receipt drift is a hand-written negative. (A,B F6)
- Proof record: the 2026-10-16 read-only scripts list on the production Pages resolver identity (`proofs`). No new live call, no grant.
- Each criterion's deliberate break: restore the whoami call (criterion 1 red), map a 401 to an empty list (criterion 2 red), accept a missing `success` (criterion 3 red), drop the receipt comparison (criterion 4 red).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` (`assertWhoami` removed, `assertProjectQuota` split into the access read plus quota math, `runShutdownPreflight`), `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (receipt binding), `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight.md` and `subroutines/phases/shutdown.md` (whoami lines), their tests, halt codes if a new one is needed.

Literal interfaces: `requestCloudflareWorkersApi`, `resolveAccount`, the receipt fields `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`, the purchase comparison at `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:159` (unchanged).

States and their consumers: none new.

Exclusions: the test fakes' whoami branches (pages-replay removes them), a pin bump, the `cf` CLI move, the Workers deploy skill.

Dependencies: none.

Open for the plan: whether shutdown's access read reuses the quota helper's request or a shared helper both call.
