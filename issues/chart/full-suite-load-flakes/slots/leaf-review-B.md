# Leaf review B: full-suite-load-flakes drafts

Slot B, 2026-11-19. Disagreements only, read as the implementer.

## ISSUE.md

none

## step-commit-quiet-git

none. Note only: both criteria name the test file, but the file is the leaf's subject, so I do not count it.

## suite-load-floors

- S1 Criterion 2's proof cannot be green at head as written. The proof is `bun run test:satellite-network` under `CPUQuota=15%`. That suite holds other cases with limits sized near their measured unthrottled durations (the `chainTest` case in `site-design-chain.test.ts` at 12 s, and the chain cases chain-recorded-audit sized at 3x measured, `issues/closed/merge-verify-time/chain-recorded-audit/implementation/report.md:10`). They will time out under the same throttle, so the script exits non-zero at head. Design line "read results from the runner's exit code or junit" makes this worse. Fix: both criteria judge the named cases only, read per case from `--reporter=junit`, and say the script's exit code under the throttle is not a done signal. The same applies to criterion 1's two scripts.
- S2 Missing risk note. `chainTest` runs a nested `bun test --isolate` (`chain-test.ts`), and tests 1-3 spawn subprocesses. LESSONS:184 records a permanent stall for that combination under `bun run --sequential`. `test:satellite-network` runs in the parallel core lane (`package.json:184`), so it is likely fine, but the design should name the lesson so the plan checks it.

## route-buckets-disposal

- R1 Both criteria prove through "a scratch edit (not committed) ... through `akrogon run-check`". `akrogon run-check --help` shows only `--name --leaf --holder -- <argv>`. Nothing says it runs a dirty tree. If it runs the leaf's committed tree, the proof cannot be made. kit-fixture-dispose solved this with a committed witness (`fixture-dispose.test.ts`). Either state that run-check accepts a dirty worktree, with the source, or change the proof to a committed witness.
- R2 Criterion 2 says every copy is removed "whether the test passes or fails". A `finally` does not run when Bun kills a timed-out case. kit-fixture-dispose excluded that (`brief.md:13`, no claim after timeout or forced kill). Add the same exclusion, or the criterion cannot be met.
- R3 Brief says the copied fixture "includes an installed `node_modules`". I did not find that in `helpers/index.ts` `copyFixture` and did not verify it. Mark the source or drop the clause.

## emdash-start-deadline

Corrections check: `ASTRO_DEV_BACKGROUND=1` is stated as required in brief, fork text and facts. The slow real config under an agent env var is criterion 1. The PATH stub is excluded with the reason. All three landed correctly. The lock path `.astro/dev.json` is right (`astro/dist/core/dev/lockfile.js:6`).

- E1 Criterion 1 says base rejects "with Astro's `failed to start within 30s`". The launcher at base spawns with `stdout: "inherit"` and throws its own message, `... exited 1 in <path> before <origin> listened; see .../.astro/dev.log` (`kit/emdash/local-dev.ts:91-107`). Astro's line is not in the rejection. Reword: base rejects with exit code 1 after about 30 s, and Astro's line appears in the run output.
- E2 Ownership is too narrow for the open deadline question. The design lists consumers as "tests, helpers". The 32 call sites also include shipped scripts: `dev-build-emdash/scripts/{crawl-compare,export,fill-local,gate-script-execution,spine}.ts` and `admin-emdash-fleet/test/live-probe.ts` (`git grep -c "startLocalEmDash("`, 2026-11-19). "Which callers pass their own" deadline would edit files outside Owned. Bind one of: the deadline is optional with a default so no caller changes, or the listed callers are owned.
- E3 Missing binding decision: what a caller with no deadline gets. If the default is "no deadline", a hung child hangs the five shipped scripts forever, which final-shape F4 meant to prevent. If it is a number, the leaf needs its source. Leaving this to the plan leaves the main behavior for operators undecided.
- E4 Criteria 1 and 3 name test locations: "own test in `.claude/skills/dev-build-astro/test/emdash-kit/`", "`local-dev.test.ts` and `fixture-dispose.test.ts`". The brief's rule flags that. The script name `bun run test:emdash-kit` is enough.
- E5 Criterion 2 "no Astro process left for that project" needs an observable. `astro dev status` reporting none (as criterion 1 uses) would do. A process scan by project path is fragile.

## Most important

Fix before handoff: S1 (throttled suite exit cannot be green), R1 (run-check with an uncommitted edit), E2 and E3 (caller ownership and the default deadline).
