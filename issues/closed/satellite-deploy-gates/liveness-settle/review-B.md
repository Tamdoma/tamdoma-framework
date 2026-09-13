# Review B: liveness-settle

Base: 7e08439ca36c5556af144e1f16444f9591fad6b6
Reviewed head: b9f3209f (15 files, +150/−70)

## Verification evidence

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 51 pass, 1 skip (credential-gated smoke), 0 fail (run by B post-implementation).
- `bun run hooks:parity` — 13 pass. `bun run contracts:verify` — ok (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `bun x tsc --noEmit --strict ...` over deploy-core, liveness, preflight, post-deploy, both test files — clean.
- `bun -e "lookup('localhost',{all:true})"` — returns array; settle's `records.length > 0` is correct on this runtime.
- Baseline HEAD reproduced red: 17 fails without the two out-of-brief fixes (wrangler shim exec bit, `assertWranglerVersion` spawn env). Both fixes are minimal and match the documented env pattern (quickref: explicit env of PATH + CF vars).
- `grep -rn liveness_check_required` — zero hits in code/contracts/schema/examples/fixture; remaining hits are historical `issues/chart/` planning records.
- No AREA.md files in the diff; area-path check vacuous.

## Criteria check

1. Settle after binding, before probe: `checkLiveness` runs the `lookup(domain)` loop after skip/dry-run short-circuits and before the first `fetch`; both lanes call it after `deployWorker` binds `customDomains`. ✓
2. `liveness_check_attempts` + `liveness_settle_timeout_sec` in contracts and schema; default window 60×30s timeout = 1800s floor. ✓
3. `liveness_check_required` removed from all four surfaces. ✓
4. One `checkLiveness`; `checkPitchLiveness` and duplicate `titleFromHtml` deleted. ✓
5. `LIVENESS_SETTLE_TIMEOUT` added to HALT_CODES and regenerated enum; e2e asserts `deploy_error.json` `error_code` and ledger `phase_log` error. ✓
6. Tests cover settle success-after-failures, settle timeout with zero fetches, configured attempts (exactly 2 fetches), and both lanes through the shared loop (pitch-subfolder test asserts the pitch URL is fetched). ✓

## Findings

None. No Fix, no Nit.

Notes (not findings): `LivenessDeps.lookup` types records as `unknown[]` since only `.length` is consumed — honest minimal typing. `deps.sleep` serves both settle poll and probe backoff — test-only surface, production defaults to `Bun.sleep`. Settle treats any lookup error as unresolved — bounded by the deadline, correct for DNS propagation waits.

## Verdict

ready
