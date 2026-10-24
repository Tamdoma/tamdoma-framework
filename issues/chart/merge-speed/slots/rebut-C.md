# Rebuttal: merge-speed opening map, seat C

Disagreements only.

## D1: The merged pool arithmetic mixes load bases and hides the real fork, which is width

Merged map, lanes: "A's arithmetic: 414 s of rest work / 3 ≈ 138 s, so core ≈ 140 s." The 414 s is A's idle-host run (rest 192.2 + 132.3 + 89.4). In real merge logs the same three lanes sum to about 487 s (205.5 + 151.3 + 130.9, declined-guide log; B's seven-run ranges give the same total within a few seconds). On the merge basis, any width-3 layout, pool or lists, has a floor near 487 / 3 ≈ 162 s, not 140 s. B's own single move plus F3 sleep removal already predicts about 162 s for rest-a, which is that floor.

So at today's width, a pool beats well-balanced lists only by scheduling slack. Its real gain is removing hand balancing, not wall time. The wall-time fork the merged map does not state is rest concurrency width: 3 workers today versus 4 or more. Width 4 on merge numbers gives rest work near 119 s, at which point cf-workers-deploy (111-115 s in merges) sets core. Pool versus lists and width 3 versus 4 are separate choices with separate load risks, and projections for either must use one load basis. The same mixing appears in stages: selftest "32-77 s" and fast costing "58-103 s" take their low ends from A's idle run (selftest 31.9 s, fast 58.1 s); in merge logs fast is 71-103 s.

## D2: C's O1 is mis-tagged as B's move between three lists

Merged map, lanes: "Move whole scripts between the existing three lists (B, after F3; C's O1 as fallback)." My O1 was not that. It split rest-a into two lists, creating a fourth rest lane, and moved `test:variant-parity` out of rest-b, expecting core about 115-130 s. B's move keeps three lanes and predicts 175/151/161 s. Merging the two drops the width-4 list option, which is the cheapest way to test D1's width question without writing a runner.

## D3: The one fast-stopped red was a selftest red, not a cheap red

Merged map, stages, presents cheap staying as the gate that keeps early rejection, and cites "(C)" for 1 of 7 recent reds stopping in fast. That run is hosting-inventory, 2026-10-19 19:47 UTC, 79 s. Its log shows cheap green in 25.78 s, then `hooks:selftest` red with 2 failures in 49.14 s. So in the only sampled case where fast saved a core run, selftest earned the saving and cheap did not.

This corrects my map too, which called cheap "the gate that actually catches cheap reds fast." I still hold moving selftest into core against B's keep, on the corrected trade: in the 22-run current-shape sample the move saves roughly 45-77 s on each of 15 green verifies and loses about 205 s of core work on the 1 selftest-red verify. That is a net gain on this sample, and it stays probe-gated for load flakes. But the fork should be priced with the selftest-red case counted, not with cheap as the proven catcher.

## D4: Batching is not a live difference, and one attribution to C is wrong

Merged map, "Where slots differ," keeps batching as an open disagreement with C ranking it the largest lever. I withdraw that ranking for this chart. The akrogon merge-stacks chart, handed off 2026-10-19, took stack-fate 1a "delete member stacking" and states its destination as every turn landing the holder alone. My K3 was written without that chart and asked why batching stopped; A and B answered it. Reopening a one-day-old explicit decision is an operator reversal, not a fork this map should carry as contested.

Separate tag error in "What sets the wall": "site-client-target's red and green ran on the identical tree, a 629 s attempt (B,C)." My map wrote only that the 629 s attempt held two verifies. The identical-tree claim is B's evidence, not a line C wrote.

## D5: Two forks from map-C are missing in the merged map

- Red cost inside core. The merged reds section states every-failure-shown as settled for all slots. My K4 O2 forked it: let a first red member stop members that have not started, while running members finish and report. I recommended keeping the current behaviour until lanes and stages land, but the fork exists, it conflicts with the verify-speed lock, and a pool runner is exactly where the choice would be made. Dropping it from the merged map decides it silently.
- `test:browser-owner` inside cheap. It is 13.8 s of cheap's 26 s and is a real browser suite, and cheap is also the leaf-level check in `issues/config.yaml`. The stages fork prices cheap as a 26 s gate without asking whether a browser suite belongs in the gate at all. Moving it to core makes the gate about 12 s and is independent of where selftest runs.
