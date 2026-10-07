# Brief: finished-site-review

## What
Inside development-render-verify, an agent reviews the rendered finished site and owns every form judgment on the built site. It reuses the test-audit-design-impeccable rendered-review method. Its inputs are:
- The approved component library, for component internals.
- The page mockup where one exists.
- The approved composition otherwise.

It judges whether approved colors are delivered, section rhythm after conditional sections drop out, missing needed actions, writer-shape fit and the look and wording of generated status pages. Each finding goes to the owning producer and never stops the phase as a HALT.

It consumes from dist-root-binding the completed-build identity and route inventory through `inputs.dist_root`. The review covers exactly the published build's pages.

## Why
#141, #171, #140: form rules were enforced by fixed scripts that halt on legitimate designs. Form judgments need an agent that sees the finished pages next to the approved design.

## Done-criteria
1. development-render-verify runs the review on every route in the built inventory read from `inputs.dist_root`, and a missing, empty or wrong `dist_root` stops it with a named error and no fallback.
2. On a known-unacceptable built fixture (an approved section color not delivered, a service page missing a needed contact action, a price list flattened into prose), the review reports each problem as a finding naming page, judgment and owning producer. On a known-acceptable built fixture it reports none.
3. Findings are recorded for repair by their producer, and the phase continues. No review finding becomes a HALT.
4. The report states what the two fixture cases leave unproven.
5. One real review run is recorded with source, revision, date and capture command. Finding routing and recording run on that replay in the leaf's own tests.
