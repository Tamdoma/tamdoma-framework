# Leaf final check B: corrected drafts

Slot B, 2026-11-19. Changed lines only. Defects only.

## step-commit-quiet-git

none

## suite-load-floors

- T1 Minor. Criteria 1 and 2 now also require the whole scripts to pass unthrottled at head. `test:satellite-network` holds a known unfixed intermittent red outside this leaf (assemble parity C6, `issues/chart/unnamed-verify-reds/CHART.md:30`), and this host ran at load 37 today. Add: an unthrottled red in a case this leaf did not touch is reported with its name and does not fail the criterion.
## route-buckets-disposal

- T2 Criterion 1 allows "a committed case", but Owned is still only `route-buckets.test.ts`. The precedent witness (`dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`) is a separate file that spawns child `bun test` runs, and it needed an entry in the `EXCLUDED` set of `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`, which scans all of `.claude/skills`. A witness of that shape here would edit two files outside Owned. Either add the witness file and that exclusion line to Owned, or bind the proof to the throttled-run form.
- T3 The throttled-run form has its own limit: the first route-buckets case carries a 60 s deadline (`route-buckets.test.ts:104`). A throttle strong enough to push a removal past 5 s may also push that case past 60 s at head. The criterion should judge the named hook failure per case, as suite-load-floors now does.

## emdash-start-deadline

none on the changed lines. The optional deadline with a default changes no caller, and the default has a named source. One fact for the plan, not a defect: `fixture-dispose.test.ts` has a case that relies on `startLocalEmDash` rejecting when `bunx` is absent from PATH. A pre-start `bunx astro dev stop` must keep that rejection. Criterion 3 already covers it through `bun run test:emdash-kit`.

## Most important

T2: the route-buckets proof needs either wider ownership or the throttled form stated as the only one.
