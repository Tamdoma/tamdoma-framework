# Brief: homepage-chain-recording

## What

Build the capture command that records the homepage chain from one real run, run it once as the chart's single paid test, and put the homepage stages in the satellite fixture spine. (A,B)

The run uses a throwaway copy of two fixture sites. It goes through:
1. display copy for both sites, and the network plan;
2. site-1's design;
3. a planted look-alike: site-1's composition, CSS and fonts bound to site-2's content with a palette distinct from site-1's, placed as site-2's saved design, so the unchanged build and design-system audit pass; (A,B)
4. build, audit and screenshot capture;
5. network review, which should name the pair, and the real verify issuing site-2's repair request; (A,B)
6. site-2's one repair;
7. rebuild, audit and recapture of both homepages; (A,B)
8. re-review, and the real verify accepting both sites. (A,B)

The recordings feed spine stages S1 to S5.

Consumes, from the four product leaves:
- the `display-copy` route (`home-display-copy`);
- renderer `1.11.0` and its design hash (`design-render-path`);
- the design phase, skill and revision bound (`homepage-design-route`);
- the `homepage-variety` review unit and verify (`network-variety-review`).

## Why

Standing design requires model stages in a chain spine to replay output from one real run. A product leaf may not build its own proof runner. The operator allowed one paid test in total (2026-10-23, "how much will these tests cost? just do one test"). So one leaf owns the recording machinery and the one run, and it places every homepage stage in the spine after the product code exists. (A,B)

## Done-criteria

1. The capture command runs its rounds through the existing `launchSkillSessionAsync` and `checkChildTier` (`lib/session-trace`) inside a `createReplayConsumer` consumer, each session with its own working root and log.
   - Sessions within a round run side by side.
   - Rounds run in order, because each round reads the files the previous round wrote.
   - Before each round it sums the recorded `total_cost_usd` and stops once that passes USD 15.
   - It removes the run root and its trust entries on success and on failure, and checks they are gone.
2. Deliberate breaks:
   - A capture started from a dirty worktree, or without the grant literal, stops before any launch.
   - A run whose spend line is below the recorded spend stops before the next round.
3. The one paid run completes the sequence in What under this leaf's grant.
   - The planted look-alike passes the unchanged build and audit and reaches review. If it cannot, the run stops and reports, and no gate is bypassed. (A,B)
   - The review names the planted site-1/site-2 pair, and verify issues the repair request for site-2.
   - The repair runs once on site-2, and both homepages are rebuilt and recaptured before re-review. (A,B)
   - The re-review clears the pair, and verify records acceptance for both sites. (A,B)
   - Each recording keeps source revision, date, capture command and the session's `total_cost_usd`.
4. Spine stages S1 `per-site-display-copy`, S2 `network-design-plan`, S3 `per-site-homepage-design` and S5 `network-variety-review` (model, recorded), and S4 `per-site-homepage-render` (script, real), run in the satellite fixture spine (`bun run test:satellite-fixture-network`) over those recordings through their real consumers.
   - The negative and repaired sequences replay in order, each with its exact design, build, capture, findings and repair inputs. (A,B)
   - The planted look-alike stays as a hand-written negative input.
   - Removing the planted pair from the recorded S5 findings turns the spine red.
5. The implementation report states the run's total spend and elapsed time from the recorded `total_cost_usd` and log times. It also states what stays unproven:
   - the review's judgement at the 10-site target size;
   - any look-alike other than the planted one.

## Repair scope and final proof

A bug found in another leaf's code during the paid run is fixed in this branch only when no locked decision changes, no feature is added and no acceptance rule changes. Each such fix gets a fail-first test in the owning code's own tests.

A fix that changes a model-facing input (instructions, templates, model pin, input data, output contract) invalidates the recordings of every stage it feeds. Those stages need a fresh run, which the grant's one-run bound does not cover, so the leaf stops and reports.

The final proof runs the spine at the final commit over recordings still valid under the recorded-output rule.
