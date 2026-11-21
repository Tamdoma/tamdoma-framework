# Final shape: full-suite-load-flakes, A's picks (autopilot), 2026-11-19

Corrections from rebuttals are marked [B Dn] or [C].

## F1 git-fixture (M1, step-commit.test.ts)
Pick K1(b): the test's temp repo disables git's background work at init (auto maintenance and auto gc), so no detached git child writes into `.git` while a case renames it. The forced-failure case keeps its rename. [B D5: no second repo, it needs a repoRoot rebind] Done-criterion: with git tracing on (GIT_TRACE2) over the file's run, no detached maintenance/gc/repack child is started by the fixture's commits at head; at base the trace shows one. [B D6: criterion asserts the trace, not config keys] The five named cases pass at head.

## F2 suite-floors (M2)
Pick K2(a) with C's chainTest part: `test:technical-page-inventory` and `test:homepage-design` get a `bun test --timeout` floor sized from a measured run under `systemd-run --user --scope -p CPUQuota=15%` (merge-gate operator rule 2026-10-10). site-design-chain tests 1-3 use the existing `chainTest` with a limit sized the same way, so a timeout kills the process tree. [C] One leaf, three suites (A,B; C accepts with the chainTest condition). Proof: each named case red at base under the throttle, green at head under the same throttle, durations recorded. The O(N) diff rewrite and other suites are out. design-prep home rebind rides the homepage floor (C read its 5,024 ms timeout; B did not) [B D1].

## F3 routes-teardown (M3)
Pick K3(a) for route-buckets.test.ts only: each test removes its own copied fixture in its `finally` (kit-fixture-dispose shape), so no 5 s hook deadline applies. served-rest-routes.test.ts stays as is: its shared `beforeAll` server fits no per-test disposal and no red names its `afterAll` [B D2, C]. Recorded only. Proof: a removal slowed past 5 s fails the base in the hook and passes at head.

## F4 astro-readiness (M4)
Pick: the kit launcher (`startLocalEmDash`, kit copy and byte-identical site copy) starts the Astro dev child itself instead of `astro dev --background`, which removes Astro's fixed 30 s cap. It keeps: the `bunx astro dev` command text [C], stopping an existing server first (fb4406ee0, local-dev.test.ts replace case) [B D7, C], the child's output in `.astro/dev.log` named in every rejection [B D7], removal of `.emdash/wrangler.local.jsonc` on rejection, and `astro dev stop/status/logs` working on the started server. Readiness is the origin accepting a connection, or child exit (reject) (C listen; fewer Astro internals; B accepts). A hung child: the launcher takes a deadline from its caller and on expiry kills the child and rejects naming `.astro/dev.log` [B D7, C]; "Open for the plan: the default for callers that pass none and its named source, and whether to keep `ASTRO_DEV_BACKGROUND` so Astro writes its lock". Proof: a stub `astro` on PATH that listens after 31 s rejects at base and resolves at head; existing local-dev and fixture-dispose cases stay green.

## Off route / recorded only
- M5 foundation-split: covered by open leaf phase-stamp-race/phase-stamp-fixtures (#740, plan.synthesis); the test stays red until it merges [B D3]. C's standing dissent: the validator's mixed-clock compare stays a live defect; recorded only for that chart's owner.
- Other 11-19 merge reds (sha 6e484602f; c3 WebSockets; consent-ad-signals legacy-fail; check-design-instructions; fragment arrival) and served-rest-routes: recorded only [B D9].

## Split
Four independent leaves under one issue, no blocked-by: step-commit-quiet-git, suite-load-floors, route-buckets-disposal, emdash-start-deadline.
