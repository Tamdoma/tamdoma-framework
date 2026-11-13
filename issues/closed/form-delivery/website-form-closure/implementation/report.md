# Implementation Report — website-form-closure (check.fix, slot A)

Head: `aeb2ec49ec` on `website-form-closure` (base `21c0a3a14f`). Reviewed base was `b0af6392815c`, reviewed head `1cb1af3df8`; handed-off base/head are the rebased `21c0a3a14f`/`aeb2ec49ec` (refresh moved the branch onto redirects commits with no file overlap; rebase clean). B repaired four of its own findings (F3, F4, F5, F7); this round covers the three B handed to A: F1 (test-expectation changes for the production default path), F2 (test expectation: gate ordering before review_deploy side effects), F6 (missing timeout test cases).

## F1 — gate must halt on the production default path (commit `37d99b7296`)

`runFormDeliveryGate` no longer returns early when `verify === undefined`; a missing or empty dist now halts `FORM_DELIVERY_DIST_MISSING` before DNS mutates, on every path (injected fake or production module import). Test premise corrections:

- `commitFixtureProject`, `prepareReviewDeployFixture`, `prepareConfirmedGoLiveConfig`, `prepareLiveGoLiveFixture` seed an inert `dist/favicon.svg` so the suite's 94 legacy no-dep calls don't halt on a missing dist; the favicon is untracked under `.gitignore` so bring-up's clean-tree check still passes, and non-HTML so noindex scans stay neutral.
- All existing `DIST_MISSING` tests `rm` the seeded dist first.
- A `test.each` over `bring_up`/`review_deploy`/`go_live` covers the default-verifier path (go_live uses `installDnsRecordsFetch` + `createCfRestClient` stub).
- The missing-tree test seeds its dist after commit; the sitemap `BUILD_OUTPUT_MISSING` case now expects `FORM_DELIVERY_DIST_MISSING` (phase `phases/bring-up`, `build_path: "./dist"`) since the form gate runs first.

## F2 — gate ordering before review_deploy side effects (commit `37d99b7296`)

The review_deploy gate moved to immediately after `readProjectConfig`/dryRun — before registry read, remote resolve, and every config/wrangler write. The `FORM_DELIVERY_FAILED` test now asserts no remote resolve call and unchanged `config/wrangler.jsonc`. `subroutines/phases/review-deploy.md` wording updated to match.

## F6 — timeout verdict test cases (commits `bf7bde9fde`, `4e7df93d2`)

Two new cases in `verify-form-delivery.test.ts`: `navigation_timeout` (page with `while(true){}` script) and `submit_timeout` (preventDefault form whose action is `api.botpoison.com`, so the poll never sees a POST). The nav case exposed a real product defect, fixed in the same commit:

- **D1.** Playwright's own `page.goto` timeout starves under `**/*` route interception when the page's main thread is blocked — proven live, the CLI hung forever with no report. `navigate()` races `page.goto` against a side-channel `setTimeout` (NAV+5s), so a wedged page yields `navigation_timeout` within the deadline. Applied to both goto sites (initial nav and post-submit reload).
- **D2.** A wedged run leaves native work that defers `process.exit` while the event loop still runs (Bun defers exit; even `process.abort` and a self-`SIGKILL` fuse stall). The exit path detects `navigation_timeout` in the report and dies synchronously via `spawnSync` kill, since callers consume the report, not the exit code. The test accepts any non-zero exit.
- **D3.** Close paths race a 5s cap (`page.close`, `context.tracing.stop`, `context.close`, `browser.close`); `stopBrowsersByProfiles` reaps the profile tree under our runtime dir since `browser.close()` only kills the main process and renderer/gpu children inherit the CLI's pipes and hold EOF forever.
- **D4.** `ServedSite.close` now destroys keep-alive sockets via `server.closeAllConnections()` on the underlying `http.Server` before `close()` — the first cut called it on the wrong type (skills:typecheck caught it).

## Verification

- `bun test --isolate --timeout=120000 .claude/skills/_shared/libraries/form-delivery/` — **19 pass / 0 fail** on `aeb2ec49ec` (`check-fd-suite-postrebase-*`).
- `bun test --isolate --timeout=300000 .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — **442 pass / 0 fail** on `aeb2ec49ec` (`check-deploy-core-postrebase-*`).
- `bun run hooks:typecheck` — clean.
- `akrogon verify` — **green** on `aeb2ec49ec`.
- Deliberate-break proofs: `check-f6-break-navtimeout-*` (old goto-only code timed the test out at 60s — the live hang), `check-f6-break-submittimeout-*` (timeout classify neutered → 1 fail).

## Refresh

Rebased `website-form-closure` onto `origin/main` `21c0a3a14f` (prior base `b0af6392815c`, prior head `4e7df93d2`; new head `aeb2ec49ec`). The three new main commits touch redirect-continuity files only — no overlap with leaf files — but the focused proofs and verify were rerun on the new head per the refresh rule.

## check.fix round 2 — F7 (commit `0ea28c255` test, `a52352eb6` fix)

B's round-2 re-check repaired F8 itself (watchdog timers now cleared on settle — `abb0df1fb6`/`e5438f5aa0`) and handed A one item:

- **F7**: the navigation-timeout test accepted any nonzero exit, hiding that the wedged path aborted (SIGABRT 134) instead of exiting 1 per plan D1. Test corrected to `expect(result.exit).toBe(1)`; shown red first (`check-f7-red-exit1-*`: expected 1, received 134). Product fix removes the abort/kill wedged path entirely — the profile reaper (added in the same repair) frees the event loop, so `process.exit(1)` now works on a wedged page (verified: navstall CLI exits 1, report still carries `navigation_timeout`). The unreferenced self-kill fuse stays as last-resort insurance against an exit stall.

Round-2 verification on `a52352eb6`: library suite **20 pass / 0 fail** (`check-fd-suite-f7-*`), focused deploy gate **20 pass / 0 fail** (`check-deploy-gate-f7-*`), `hooks:typecheck` clean, `akrogon verify` **green**.

## check.fix round 3 — merge-red repair (commit `154e44671e`)

Merge attempt `fd540e4a-2001-4f2a-a15b-aae2f2dc36ae` rejected on head `de4b2d04f7`; reproducing command was `bun run framework:verify` (hooks selftest + library suite). Three reds, all with direct causes in this leaf:

- **M1** (`validate-handoff-schema.test.ts`): `global/_template:development-build-verify` fails the handoff census — `build-verify`'s required `output_path` is `path_class: workspace-artifact-root`, and the global workspace has no physical artifact root, so no valid encoding exists on `_template`. Repair: added `global/_template:development-build-verify` to `AUTHORIZED_SKIPS` with the structural reason (shipped workspace blueprints resolve it under their own root). No contract weakened.
- **M2** (`producer-consumer-bindings.test.ts`): expected `operatorFindings` still listed `website/technical-seo-fix | redirect-rebuild | analytics_config_path`; this leaf supplies that key via `extension.yaml` per criterion 6. Removed the stale row.
- **M3** (`verify-form-delivery.test.ts`): `submit_timeout` returned `no_post` at ~4.8 s under merge-suite load — the fixture started its `api.botpoison.com` poll inside the submit listener, so under load the first routed fetch landed after the 2 s settle window and `lastBotpoisonActivity` was stale. The poll now starts at page load (matching a real Botpoison challenge page), keeping the activity stamp fresh before `submitStart` exists. Isolated runs of the old fixture stayed green; the red only appeared under the full run's contention.

Round-3 verification on `154e44671e`: `check-m1-file-*` 298 pass / 0 fail; `check-m2-file-*` 23 pass / 0 fail; `check-m3-green-*` 20 pass / 0 fail; `akrogon verify` **green**. Red receipts: `check-m1-repro-*`, `check-m2-repro-*`, and the merge's own `check-verify-1794536144322-730379.log` for M3 (isolated repro stayed green — timing-dependent, root-caused above).

## check.fix round 4 — merge-red M3 recurrence (commits `63e1b18edd` test, `de0263e88b` fix)

Merge attempt `a129c565` (head `26dc98dd3b` on `edbc3b57f5`) red again on the same `submit_timeout` case: `no_post` at 4159 ms — 4 consecutive full-suite runs of the load-start poll stayed green, but the merge workload reproduced the early settle once more. The earlier fixture fix addressed when polling starts, not where the activity is measured. Root cause, traced this round:

- `lastBotpoisonActivity` was stamped inside the `**/*` route handler, which Playwright dispatches serially. Under merge-suite load that dispatch lagged over a second, so `now - lastBotpoisonActivity >= 1000` was satisfied while the page was still polling — a timestamp-of-delivery problem, not a page-activity problem.
- Product fix: `page.on('request')` stamps activity and increments `botpoisonInflight` at issue time; `requestfinished`/`requestfailed` decrement it. The settle condition now also requires `botpoisonInflight === 0`. Delivery stalls can only delay finish events, which keeps inflight high and blocks the settle — the safe direction. Dead pages settle at 2 s as before.
- Fixture: `setInterval(10 ms)` polling keeps requests continuously in flight across the 15 s deadline.

Round-4 verification on `de0263e88b`: four consecutive full library suites 20 pass / 0 fail (`check-m3-r2-suite-{1..4}-*`), final `check-m3-r2-final-*` 20/20, `hooks:typecheck` clean, `akrogon verify` **green**. Red evidence is the merge run's own `check-verify-1794540909416-2837708.log`.

## check.fix round 5 — merge-red M4 (commit `f6e5cfd0cd`)

Merge attempt `4ff51c72` (head `de0263e88b` on `edbc3b57f5`) red twice more: first on `test:motion-probe` (inconsistent — passed on the unchanged-head retry), then on `test:satellite-update-discard` case `a corrupted staged T is rebuilt and the run finishes clean`, a 5071 ms Bun-default-timeout failure with no leaf cause (`check-verify-1794542805558-*`). Known-red comparison `fail`: the base `edbc3b57f5` holds a whole-green merge receipt, so a covered base red cannot apply.

Reproduction of the narrow command `bun test --isolate ./.claude/skills/admin-satellite-discard/test/` was green three times (52/52, ~8.5 s total) — the failure is load-dependent. The case copies a snapshot tree, runs the real discard CLI and asserts end state; under the full merge suite's parallel load it exceeds Bun's 5 s default. Repair: explicit `30_000` case timeout on that one case — a test-premise correction (real observed workload), no assertion, fixture or product change.

Round-5 verification on `f6e5cfd0cd`: `check-m4-green-*` 52 pass / 0 fail; `akrogon verify` **green**. M3's submit_timeout passed in both merge runs this round (16.7 s and 17.0 s), confirming the round-4 repair under real workload.

## Files changed this round

- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts` — navigate watchdog, racing closes, profile reaper, wedged-exit path, ServedSite close
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` — two timeout cases
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — gate early-return removed; review_deploy gate reorder
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — fixture dist seeding, DIST_MISSING coverage, ordering assertion
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` — ordering wording
