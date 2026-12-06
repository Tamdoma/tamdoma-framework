# speed-set notes, slot B

## Q1. Pick (b), narrowed to C1, C3, C7

Cost: three small leaves, each `blocked-by` its owner.

- C1 holds, smaller. `release-drop.test.ts:86` spawns `framework:verify:cheap` inside `test:stop-census`. In 36 green cheap logs it averages 43.1 s, and `test:satellite-fixture-network` follows at 29.2 s. Median cheap wall is 39.1 s (`timings.jsonl`). The gain is about 10 s a run, near 1 h weekly.
- C7 holds for one test. In 7 days 40 of 103 merge verifies were rescued (`verify-runs.jsonl`). `capture's settle bound survives…` was rescued 10 times, 3 after deploy-cause-fixes merged (12-06 03:20). deploy-trim-area restored that case with no fix (`report.md:776-785`). The second flake is already fixed inside emdash-trim-area (`report.md:80,169`), not yet landed.
- C3 is plausible. Two `private browser boundary` tests run 56 to 57 s each, and the file wraps whole font checks in `.rejects` (`chain-capture-private-browser.test.ts:313,407,421`). It cuts wall only once verify-area-lanes makes the heavy chain serial. Today `test:emdash-conversion` (747 s) sets the wall.
- Rejected (a). C2: typecheck (13.3 s) sits under three slower cheap members, so no wall gain, and candidate code could write the cache. C8: emdash-trim-area kept the `local-dev*` files (`report.md:157`), and V2 measures that lane.
- Rejected (c): no charted leaf covers C1 or the settle flake.
- Pitfalls. C1 needs a `package.json` line, and verify-area-collapse keeps the `test:stop-census` token direct in `:cheap` (`design.md:160`). Move only the nested case to core, after collapse. C3: the static ban is a source-shape pin, which lean-tests deletes. Fix measured sites only.

## Q2. Pick (a), charting only C6 render here

- B5 belongs to lean-website-blueprint. lean-walk-control keeps slots as they are (`forks/advance.md:30`).
- `verification-gates.ts` travels with `run-gates.ts`: lean-astro-lane moves emdash gates to one shared runner (`forks/runs.md:6`).
- Too small to chart: D1 (1 to 3 min weekly) and C5 capture (13.55 timed minutes across nine 134-route reviews, map-D.md:42).
- C6: `render-sites.ts:931` is a serial per-site loop. Leave out `run-network.ts`: deploy is a live lane (N6).
- Rejected (b): collides with handed contracts. Rejected (c): C6 has no owner.
- Pitfalls. A chart with no map can lose intake, so each line carries its measure. Concurrency in tests brings back load flakes, so tests keep 1.

## Q3. Pick (a): 6 now

- Five unblocked trim leaves sit in plan.synthesis, held only by seats.
- A land holds the repo (akrogon `admission.ts:341`), so extra seats cannot load a merge verify.
- Rejected (b): V3 lands last.
- Cost: more tokens.
- Pitfall: my map's `wait_ms` guard trips by design. Replace it: revert if merged leaves a day do not rise, or final red passes 24% (25 of 103) over 20 merges, or `ejected` attempts rise.

## Q4. Pick (b): K2 only

- verify-lane-ledger owns `run-verify-stages.ts` and rewrites member spawning (`design.md:53`). It is blocked by verify-area-collapse, so a deadline there lands last or is rewritten.
- akrogon has no run deadline: `run-check.ts`, `verify.ts` and `land.ts` hold only `AKROGON_RESCUE_DEADLINE_MS` and `TimeoutStopSec=5`. One deadline there covers every repo.
- Rejected (a): two guards for one failure.
- Pitfall: K2 waits in akrogon's queue, and no seat may kill another leaf's run (LESSONS.md:4). Send it with the 12-06 hang.

## Ownership check

- C1: shared-workflow-trim-area (`design.md:240`, `plan.md:9`) and verify-area-collapse (`scripts` block, `design.md:158`).
- C2: verify-area-collapse.
- C3: satellite-chain-trim-area, satellite-render-trim-area, satellite-plan-trim-area, deploy-trim-area, emdash-trim-area.
- C7: deploy-trim-area, emdash-trim-area.
- C8: satellite-plan-trim-area, emdash-trim-area, emdash-shared-setup.
- B3: verify-lane-ledger.
- lean-batch-context and lean-website-blueprint own by the split only: no map, no leaves.

## Done-criteria

- C1 (blocked-by shared-workflow-trim-area, verify-area-collapse): median cheap wall over 20 leaf runs, before and after. With `dropScoreboardRefs` broken, merge verify still goes red.
- C3 (blocked-by each file's trim leaf): solo seconds per rewritten test, before and after. Each rewritten assertion fails when its call resolves.
- C7 (blocked-by deploy-trim-area): red under the forced cause, green after. Rescues of that title go from 10 weekly to 0 over 100 merges.
- C6 (blocked-by satellite-render-trim-area): minutes for a 6-site render, before and after, with identical dist and ledger. A failing site halts with the same record.

## Missed

- M1: who takes the cheap floor left after C1?
- M2: K1 is the largest measured item (37 h in 8.4 days). No question weighs it.
