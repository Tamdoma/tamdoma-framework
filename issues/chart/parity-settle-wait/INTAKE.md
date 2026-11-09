# Intake: parity-settle-wait

## Scope

pending map by fresh A (issues/seeds/579-verify-variant-parity-self-test-fails.md)

## Provenance

- GitHub: Tamdoma/tamdoma-framework#579
- Operator: door pane t3k 2026-11-09

## Source: Tamdoma/tamdoma-framework#579

# verify-variant-parity self-test fails intermittently inside framework:verify: native tail/reveal opacity reads 0 after a fixed 300 ms wait (suspected)

Source: Tamdoma/tamdoma-framework#579
URL: https://github.com/Tamdoma/tamdoma-framework/issues/579

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

During akrogon merge verification on 2026-11-08, `bun run framework:verify` failed in the `test:variant-parity` unit on heads that pass it when the unit runs alone. Self-test output:

```
[FAIL] fixture fail-fallback-never-runs: expected failure on "forced-fallback:scenario:tail/reveal", got: native:scenario:tail/reveal, forced-fallback:scenario:tail/reveal
native:scenario:tail/reveal — opacity end: expected 1, got 0
```

- Seen in two different leaves' merges: `replan-fit-selection` (its review-B.md, around line 145) and `swap-candidate-reshare` (merge attempt `c441b002-290f-405f-8ef4-ad05082d9d5f`, rerun receipt `6b55114c-93dd-4bde-8fbf-8da938acf8fe`, head `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`, kept log `implementation/check-verify-1794156039207-757318.log`).
- On the same head, `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` passed twice when run alone (slot A's check.fix pass).
- The base had a green full receipt (`e2b98866-f045-42fe-966d-212accca2c89`, head `e051323b1fcc9d18464105ec4163bd7896a441fd`).
- Effect: `swap-candidate-reshare` bounced from merge to check.fix twice (about 30 minutes) with no code change before a green run landed it at 16:54Z.

Other units failed once in the same runs and passed on unchanged-head reruns (the discard unit, 48 pass / 2 fail / 1 error then 50 / 0; `test:remote-image` "no network attempts during build: GET /; GET /" in `repair-brief-projection`'s merge). They are context only, not part of this report.

## Location

`.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`, fixture `.claude/skills/dev-build-astro/test/variant-parity-fixtures/fail-fallback-never-runs`, run as `test:variant-parity` inside `bun run framework:verify` (akrogon merge verify).

## Reproduction

Intermittent: run `bun run framework:verify` on a busy machine (akrogon merge verify with other seats working). Seen in 2 of the day's 5 merge runs that reached this unit. Not reproduced by running the unit alone (2 of 2 green). Exact frequency not provided.

## Expected behavior

The fixture `fail-fallback-never-runs` fails only on `forced-fallback:scenario:tail/reveal` (its `expect.json`), and the native path passes, regardless of machine load.

## Urgency

Bounces correct leaves out of merge and costs a full suite rerun each time (the suite already takes 30-60 minutes per merge, #199). Workaround: rerun; the leaf lands once a run comes up green.

## Suspected cause

The scenario's end value is read once after fixed waits, so a slow browser under load misses it. In `record.json` the `tail/reveal` scenario scrolls, then waits a fixed 300 ms (`{ "type": "wait", "args": { "ms": 300 } }`), and `runScenario` (`verify-variant-parity.ts` around lines 150-170) reads `opacity` once right after. The fixture's `.anim` uses `transition: opacity 200ms linear` (`dist/index.html` line 12) and the native path depends on `animation-timeline: view()` support (line 26). Navigation also waits a fixed 200 ms after load (`verify-variant-parity.ts` around line 246). With the full suite competing for CPU, the native reveal plausibly has not reached opacity 1 within that window, so native fails too and the fixture's "fails only on forced-fallback" expectation misfires. Contributing condition: fixed-time waits with no settle or retry before the end reading.
Whose view: agent.
Files read: `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` (lines 97-111, 142-170, 212-263), `test/variant-parity-fixtures/fail-fallback-never-runs/record.json`, `expect.json`, `dist/index.html`, the two leaves' review-B.md evidence.
Not inspected: the playwright/browser version and CPU load during the failing runs; a failing run's trace zip (`<out>/native-main-trace.zip`) would confirm or disprove whether the transition was still running at the read.
Related reports: Tamdoma/tamdoma-framework#577 and #578 (other tests that fail only inside the full suite, different mechanisms); #199 (closed, suite duration). Searched Tamdoma/tamdoma-framework, states all, queries "variant-parity flaky", "verify-variant-parity", "fail-fallback-never-runs", "remote-image network" (limit 10 each) and the filing account's reports since 2026-11-06 (limit 40).

## Source: operator door pane t3k 2026-11-09

Operator: "we still have 3 issues open"

A's round (door pane t3k 2026-11-09): "Q1 · What should I do? O1: Do #564 and #579 on autopilot, then nudge the watcher (recommended). O2: Do all three on autopilot; #576 still needs your approval for the paid test and your model pick. O3: Only #564." Reply key `q1 o1`.

Operator: "o2 - I approve all the tests immediately. Use slot b as a consultant."

## Agent findings

none yet
