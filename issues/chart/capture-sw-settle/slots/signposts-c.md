# Signposts missed angles (slot C)

## Disagreements with A's draft (evidence-backed)

1. **Signpost 2 (`2a` over-broad; conflicts with the operator's `CPUQuota=15%` deadline rule).**
   - `2a` bans all raised deadlines/timeouts alongside retries and global `--timeout`. The operator's 2026-10-10 rule (`issues/chart/full-suite-load-flakes/forks/astro-readiness.md`, section `Taken (correction, 2026-11-19, leaf review)`) foreclosed retries and a *global* `--timeout`, **not** measured-floor deadlines: `LOCAL_EMDASH_START_DEADLINE_MS` (`240_000` ms in `kit/emdash/local-dev.ts`, pinned by `local-dev-deadline.test.ts`) was sized by that rule.
   - Evidence in `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`: both `startLocalEmDash resolves after listen on 127.0.0.1 and localhost` and `startLocalEmDash listens on the requested origin when the project already has a server` run `createFixtureRoot` (`bun install --backend=copyfile`) **plus two sequential `startLocalEmDash` starts** (each with a 240 s deadline) inside one `300_000` ms test timeout. Under load, two valid starts can exceed 300 s without any race bug.
   - **Pick instead:** Keep `2a`'s ban on retries, blind timeout bumps, and global `--timeout`, **but allow measured-floor (`CPUQuota=15%`) per-test or deadline adjustments when a budget is provably tighter than the work it wraps**, only after ruling out a race or leak.

2. **Signpost 3 (`3a` alone is a trap while all red logs are missing).**
   - Both intakes confirm every flip's red log is gone (`akrogon log` returns `nomatch`), so neither chart has the real failure message yet.
   - Evidence: on Nov 19 `emdash-start-deadline` proved a synthetic 31 s slow-config fixture (`astro-readiness.md`, section `Proofs`) and passed merge verify, yet `emdash-kit` flaked 7 more times across 4 entries in the next 9 days (`akrogon flaky`). A synthetic forced-race test can easily target the wrong race when the true failure text was never observed.
   - **Pick instead:** Combine `3a` and `3b` when red logs are absent: require a load/contention reproduction (e.g. `CPUQuota=15%` or repeated concurrent runs) to observe the real failure mode before locking the cause, **plus** a deterministic red-first test for CI and review.

3. **Signpost 1 (`1a`'s "48 h" join filter splits same-suite siblings).**
   - `emdash-start-flakes` is a multi-test suite, not one test: post-Nov-19 `akrogon flaky` shows `rejects at its deadline and leaves no child on the port` (4x, Nov 24–25), `resolves after listen` (Nov 24), `(script) test:e2e:emdash-kit` (Nov 24), and `already has a server` (Nov 28). Likewise `deploy-core.test.ts` has a Nov 23 sibling (`capture reset asset rejects naming its URL and settles every handler`), and `kit/emdash/local-dev.ts` now carries `startProductionEmDash` (merged 2026-11-29) duplicating `stopChild`/`hasLiveGroupMembers`/`accepts`.
   - **Pick instead:** Scope `1a` to the two handed mechanisms (`captureSite` rejection/settle and `startLocalEmDash` + its `emdash-kit` callers), letting same-cause siblings from the post-Nov-19 flip history and `startProductionEmDash` join when the same fix removes them.

## Missing session-wide questions

- **Q7. Are verify-harness / lane / shared-fixture edits in bounds?** Signpost 4 contrasts only product code vs test files. Both charts sit inside `package.json` verify lanes (`test:cf-workers-deploy` runs `--parallel=3 --timeout=30000` in `framework:core-lane-a`; `test:emdash-kit` runs without `--timeout` in `framework:verify:rest-a`), and share `sharedCaptureBrowser` or `_shared/libraries/fixture-install/index.mjs`. Decide up front whether `package.json` lane/parallelism flags and shared test harnesses are editable or off-limits.
- **Q8. Open-leaf overlap with `emdash-static-parity`.** `issues/open/emdash-static-parity/static-head-and-urls` (active 2026-11-29) owns `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts`, `adapters.test.ts`, and `worker-redirects.test.ts` (`seed-fits-emdash` is also open). Decide whether `emdash-start-flakes` stays off `e2e.spec.ts` (or takes a `blocked-by` edge if `test:e2e:emdash-kit` joins). This also gives `6a` (`capture-sw-settle` first) a concrete contention reason beyond handed order.
- **Q9. Dual-runtime and mirror invariants.** `kit/emdash/local-dev.ts` must stay byte-identical to `test/emdash-kit/site/src/emdash/local-dev.ts` (`local-dev.test.ts`, `kit copy is byte-identical`) **and** run under Node via `e2e.spec.ts`'s partial `globalThis.Bun` shim (`write`, `spawn`, `spawnSync` only — commit `d12017a6a2` broke `test:e2e:emdash-kit` when `Bun.sleep` entered `local-dev.ts`). State as a session rule that fixes preserve dual-runtime compatibility, byte-identical kit mirrors, and full production gate semantics.

## Missing hard limits

- **No weakened production contracts:** `captureSite` (`unchanged-output.ts`) is a live deploy gate and must still fail naming the registered service worker URL and settle handlers; `startLocalEmDash` must still enforce a bounded deadline, remove `.emdash/wrangler.local.jsonc`, and leave no live child in the project dir.
- **Zero leaked processes or repo-tree scratch:** Both charts spawn headless Chromium or detached Astro/wrangler process groups and temp fixtures; every test and proof must clean up all child processes and scratch dirs, keep `createFixtureRoot` outside the git repo with `--backend=copyfile`, and never touch consumer repos or external networks.
- **Node shim compatibility & mirror sync on `local-dev.ts`:** No unshimmed `Bun.*` APIs in `kit/emdash/local-dev.ts`, and keep `test/emdash-kit/site/src/emdash/local-dev.ts` byte-identical in the same leaf.

## Needs sheet gaps (vs draft's "none")

Confirming no API key, external account, approval, or paid run is needed, **but "local `bun test` only" understates local runtime prerequisites** that proofs depend on:
- **Playwright Chromium + Node runner:** `capture-sw-settle` launches Playwright headless Chromium inside `bun test`; `test:e2e:emdash-kit` runs Playwright under Node plus `bunx astro dev` (workerd) and `bun install --frozen-lockfile --backend=copyfile` (requires a populated local Bun package cache if offline).
- **Load-throttling tool for reproduction/floor sizing:** Confirm `systemd-run --user -p CPUQuota=15%` (the repo's established floor tool) works on this host, or name the fallback stress command before mapping proofs.
- **Watcher handoff check:** The operator requested notifying `w-framework` after handoff; note that `w-framework` was blocked on a prompt dialog on 2026-11-19 (`full-suite-load-flakes/CHART.md`, section `Autopilot`), so verify its pane is ready before sending.
