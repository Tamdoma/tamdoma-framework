# Final check: framework-speed-wins (slot C)

## `forks/speed-set.md`
- `forks/speed-set.md:38` (`Correction 2026-12-06`): still names one leaf (`heavy-rejects-timing`) instead of the split into `rejects-swap-landed` and `rejects-swap-rest` (`ISSUE.md:3-4`), which both designs quote verbatim.

## `deploy-settle-flake`
- none (all paths/lines verified: `deploy-core.test.ts:9523`, `unchanged-output.ts:932-946,1009-1016`, `report.md:13`, and the cited `technical-seo-spine` log containing `rejected-beacon`).

## `rejects-swap-landed`
- Missing blocker (`brief.md:5`): edits `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (61 live `.rejects` sites), the same 9,598-line file `deploy-settle-flake/brief.md:5` edits. Add `blocked-by: deploy-settle-flake` so the live flake lands first without colliding.
- `design.md:32` (`brief.md:5`): `.then(() => null, (e) => e)` only fails on resolution when the original assertion rejects `null` (and does not guard a falsy rejection). Capture with a unique sentinel (`const NO_REJECTION = Symbol()`) and assert `expect(outcome).not.toBe(NO_REJECTION)` before the error assertion.

## `rejects-swap-rest`
- Same sentinel gap at `design.md:32` (`brief.md:5`). Open trim-leaf blocker list verified complete (`hook-guard-test-audit` holds 0 `.rejects`; `verify-area-lanes` edits only `package.json`).
