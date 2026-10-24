# Merged notes: lanes

Merged by A from lanes-A.md, -B.md, -C.md (2026-10-19).

## Framing (B,C; A concedes)
The carried arithmetic assumes 45 s captures. After sharing and the session, meta is estimated at about 90-110 s (C). The rest-b remnant stays near 235 s, because its heavy members are Playwright and Astro builds, not blepsis (C). Lane layout is decided from post-fix measured times, not today's (B,C). A's proposal to probe the proposed layout now is withdrawn: it would measure a workload that stops existing (B,C).

## Q1 meta (A,B,C)
Move the whole `test:meta-content-coverage` script to one direct core member. One name moves from rest-b to core, and exact-once reachability is kept. Rejected: stay in rest-b, which adds about 90-110 s to the pole (A,B,C). Split by file, which means new script names and upkeep for every new file, at most about 30 s gain (B,C).

## Q2 remnant
- B,C: two sequential lists balanced by measured duration (rest-b and a new rest-c). The emdash-kit unit→e2e pair stays together in order, so the alias pin holds without edits (verify-aliases.test.ts:519-536). Browser-heavy members are spread across both lists (C). Gain about 46 s (pole 235 → rest-a about 190).
- A (minority): move the three heaviest members out as core members, with the emdash pair moved together. B,C reject it: the pin requires e2e in a rest lane, each extracted member becomes a silent single-member pole, and it adds more parallel roots than two lists. A accepts two lists.
- Rejected (A,B,C): one list as the target (leaves about 46 s). All 44 in parallel (C): unbounded browser load, and Bun has no concurrency bound.
- Pitfall (C): playback-lane.test.ts hard-codes lane names, so adding rest-c updates those pins in the same diff.

## Q3 fast (A,B,C)
Keep fast before core. Of 271 merge runs, 134 are red and 78 of those end under 150 s with core not run (C, verify-runs.jsonl). Selftest under browser load was rejected in verify-speed. Not reopened in this chart.

## Q4 probes and keep rule
- No new probe before the taken leaves land (B,C). The counted core run (spawn-cost 3a) is the original-state baseline (A,B,C).
- B: after capture and session changes exist, before changing lane aliases, run a targeted control (complete rest-b plus rest-a, cf-workers-deploy, playback-probe in parallel) against a candidate (meta, the two lists, same background) on an isolated host. Keep moves only if the wall improves beyond noise with the same verdicts.
- C: use the transport leaf's own merge log as the post-fix lane table, with one targeted concurrent run only if a move is close. Keep rule: the target lane is the pole by at least 40 s, the saving stays at least 30 s after inflating moved members by the historical 1.4x (rest-a 235 s alone vs 327 s in core), and the merge verify is green with no member inflating past the old pole.
- A,B,C: a red that appears only under the new parallelism drops the move. It is never retried or relaxed.

## Q5 regrowth (A,B,C)
Record only, no ceiling, no new collector. Merge logs already carry per-script Done times, and verify-runs.jsonl links them. The lanes leaf's evidence includes the post-change lane table (C). Ceilings fire on noise: playback-probe took 45 s in one green log and 105 s in two others (C).

## Q6 leaves (differs)
- B: two leaves in total: blepsis session, then one framework leaf doing sharing, then transport, then lanes inside it. One full framework merge.
- A: three leaves: blepsis session; framework capture-sharing plus lanes; framework transport (blocked-by blepsis).
- C: four leaves in merge order: framework capture sharing (independent, lands now); framework transport (blocked-by blepsis); framework lanes (package.json only, sized from transport's merge log); plus the blepsis session leaf. Each framework merge check is that leaf's acceptance measurement.
- A's view now: A's three-leaf split sizes lanes on pre-session numbers, which the framing rejects. That leaves B (one framework merge, gain waits for blepsis) against C (biggest gain lands first, each gain attributed, three framework merges).

## Open questions
- End state (A, C MQ1): after this chart the pole is rest-a at about 190 s. Is rest-a in this chart or a later one?
- Bounded-concurrency runner (C MQ2): package.json lists are the mechanism for this chart unless the operator asks otherwise.
- Rebalance owner (C MQ5): the next chart, triggered by merge time, unless the operator names another.
