# Brief 2 report: deploy consumer (state-authority)

Changed files and reasons:
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` — deleted the private 3-edge `Set`; `assertTransition` delegates to `canTransitionSiteState`; `transitionSite`'s `to` widened to `SiteState`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` — requires `site.current_state === "domain_ready"`, else `halt("LEDGER_STATE_CONTRACT_VIOLATION", ..., "validation/preflight", { expected_state, actual_state })`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` — `recordDeployFailure` rolls `deploying` back to `domain_ready`.
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/halt-codes.ts` — `LEDGER_STATE_NOT_BUILT` removed, `LEDGER_STATE_CONTRACT_VIOLATION` added in place.
- `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json` — regenerated via `bun run skills:generate-schemas`; enum diff is exactly the code swap.
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` — halt-code swap; success path line updated to `domain_ready -> deploying -> live` (same surface, now accurate).
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — per-fixture `TAMDOMA_TEST_SPEC_ROOT`, ledger written at `networkLedgerPath(networkId)`, site advanced `planned → built → audited → domain_ready` via the real `writeSiteState` (stops at `options.state`; `deploying` supported; unreachable states throw). Two environment fixes required for a green run on Linux: `binDir` made absolute (Bun does not resolve relative PATH entries) and `chmod 0o755` on the wrangler shim (Bun reports non-executable files as ENOENT).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — `assertWranglerVersion` passes `env: { PATH: process.env.PATH }` to `Bun.spawn`; without an explicit env Bun resolves `cmd` against the startup PATH, so test-set PATH was ignored. Same pattern the runner already uses.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — `LEDGER_STATE_NOT_BUILT` expectations → `LEDGER_STATE_CONTRACT_VIOLATION` (two existing sites plus one new `planned`-state case); `built` → `domain_ready` expectations in dry-run and pitch tests; dry-run test renamed.

Tests run:
- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 48 pass, 1 skip (real-Cloudflare smoke), 0 fail.
- `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6 bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — ok (pre-existing warnings only).
- `test:migrate-deploy-workers:typecheck` via `bunx tsc` (bare `tsc` not on PATH) — clean, exit 0.
- `grep -rn LEDGER_STATE_NOT_BUILT .claude/` — zero hits.

Known limitations:
- `SKILL.md` still says failures "roll `deploying` back to `built`" and the skill-contract test asserts that string; updating it was outside the brief's change list, so the doc line is now stale relative to `domain_ready` rollback.
- The wrangler-shim/PATH fixes were needed because the suite could not spawn the shim on Linux at baseline (17 pre-existing failures on main checkout); they are test-environment fixes, not behavior changes.

Unverified criteria: none.
