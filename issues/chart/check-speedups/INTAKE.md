# Intake: check-speedups

## Scope

Destination: framework (registered root /home/ivan/Work/infra/tamdoma/framework). Two independent speed outcomes, proposed as two parallel leaves of one issue:

- I1: `framework:verify:cheap` runs its members concurrently instead of one after another.
- I2: the playback-probe pause-persistence test stops burning a full 60 s poll deadline on every run.

## Provenance

- Operator: door session 2026-10-25, pane wA:pMT, messages quoted below.

## Source: operator 2026-10-25 open

I need you to find me an inefficiency in the framework that we can improve by at least 20%. One small thing that will either improve the cost, the speed or the quality or all three, or just the two. Use slot b and slot c consultants (they're already active in this herdr tab). Once you discuss it and find it, before charting tell me what it is, and then I'll decide if this will be autopilot mode.

## Source: operator 2026-10-25 full list

We can use all slots suggestions, so make all 3 of you agents debate them and then we can get a full list, not just one thing.

## Source: operator 2026-10-25 C second run

ok, can you ask slot C to do it's own second run on ideas and debates? The reason why I'm asking is that I was using a wrong model in pi, i've now turned it back to wonder-full from meta muse. But you can still use the old C if there's something useful in there.

## Source: operator 2026-10-25 selection and mode

1a | 2b

(Answering the door's list: 1a = chart I1 and I2; 2b = autopilot.)

## Agent findings

Full maps, the merged list and both rebuttals are in `slots/` (map-A.md, map-B.md, map-C.md from C's first run on another model, map-C2.md, map-merged.md, map-rebuttal-B.md, map-rebuttal-C.md).

- Merge verify today is ~245 s (7 post-rebalance runs, `issues/verify-runs.jsonl`); solo cheap 26.7 s and core 214.9 s (`issues/closed/verify-revisit/verify-lanes-rebalance/implementation/report.md`, "Commands and full-run results"). No candidate cuts total merge verify by 20% (A,B,C).
- I1: C measured `bun run --parallel --no-exit-on-error` over cheap's 20 members today at 14.1 s vs 26.7 s sequential, with the same five pre-existing failing members in the shared tree (map-rebuttal-C.md point 6). B measured a two-lane variant on nine members at −39.6% (map-B.md). `test:browser-owner` is 13.4 s of cheap. Leaf cheap runs a median 4 times per leaf (A, `issues/timings.jsonl`).
- I2: `test:playback-probe` takes 98.2 s idle, of which the test `pause persistence observes the page re-entry callback inside the window` (`playback-probe.test.ts`) takes 68.1 s; `pagePoll` waits up to 60 s and returns a miss without failing, then a retry click succeeds (map-C2.md C1). `issues/chart/leaf-speed/forks/flaky-tests.md` recorded 5 strict red runs from a playback-probe pause/CDP timeout.
- Rejected with evidence: merge bounces (already fixed by fixture-flakes, 0 of 11 red since 2026-10-24T22:00Z), stage collapse (~7%), same-tree verify reuse (3%), flaky list (no single 20% flake), token cost (no current ledger), I3 networkidle (uninstrumented, product semantics), I4 in-suite parallel (~3-8% of merge wall).
