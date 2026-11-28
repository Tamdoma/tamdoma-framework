# Slot C Rebuttal: fresh-domain-retry (fork retry-shape)

## Points where slots differ

### Q2 · Smoke retry budget (2a vs 2b) — **Drop 2b in favor of 2a**

- **Reason:**
  1. **Window evidence undermines 2b's fixed ~97 s cap:** `INTAKE.md` `#913` cleared in "~2 minutes" (`~120 s`) and `#920` cleared "a few minutes later" with no measured upper bound. Hardcoding a ~97 s wait list in `url-smoke` risks halting `NETWORK_INCOMPLETE` on real 2–4 minute propagations, and capping round count to `waits.length` prevents an operator from extending it via `liveness_check_attempts`.
  2. **One home per fact & less code:** `checkUrlSmoke` (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts:130`) already reuses `infrastructure.liveness_check_timeout_seconds`. Reusing `liveness_check_attempts` (default `60`) and `liveness_check_backoff_seconds` (default `30`) keeps one shared budget across both post-deploy probes, drops the hardcoded wait array and `Math.min` capping rules, and works automatically with `test/_helpers/site-fixture.ts:140` (`backoff: 0`) and `test/_helpers/network-fixture.ts:324-326` (`backoff: 0`, `attempts: 2`).
  3. **Acceptable lasting-`5xx` cost:** `dev-cf-pages-deploy` deploys pure static-assets Workers (`renderWorkersStaticAssetsConfig`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts:262, 581`), so artifact/config bugs answer `307`, `404`, or bad canonical and halt on round 1. A lasting `5xx` is a Cloudflare-side failure, where matching `checkLiveness`'s existing ~30-minute budget (one wave budget per site, not per URL) is consistent.

## Disagreements with merged notes

### Q2 · Round exit condition under 2a when a permanent failure is already recorded

- **Fact:** Under 2a (up to `59 × 30 s` ≈ 29.5 min of sleeps), continuing to retry `retryable` (`5xx`/thrown) URLs after round 1 has already recorded a permanent failure (`3xx`, `4xx`, or foreign canonical) burns up to 30 minutes even though `checkUrlSmoke` is already guaranteed to halt `URL_SMOKE_FAILED`.
- **Evidence:** `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts:153-184` (`checkUrlSmoke` halts `URL_SMOKE_FAILED` whenever `failures.length > 0`) and `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts:152-154` (defaults `60` attempts, `30 s` backoff).
- **Consequence if built as written:** A site with a deterministic `307`/`404`/canonical defect on one URL and a persistent `500` on another stalls ~30 minutes before reporting the failure. Ending the round loop when `retryable.length === 0 || failures.length > 0 || attempt >= attempts` (promoting remaining `retryable` entries to `failures`) removes the stall in one clause while leaving the `#920` path (`failures.length === 0`) untouched.

## Everything else

No disagreement.
