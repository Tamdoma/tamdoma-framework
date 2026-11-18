# Brief: anchor-peer-charge

## What

`assignSiteAnchors` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` counts the anchors live peers already drew once, through `usedSoFar`, and no longer subtracts `peerCapacity` again in `poolLeft`, `brandedLeft` and `partialLeft`. An update cycle on a network whose peers drew plans the affected sites against the remaining deficit. The `peerCapacity.home === 0` clause in the "partial_match needs a home site" halt stays. Rank and footer halts stay for a type the peers already exhausted, and their text names the recovery: change `anchor_distribution` or the affected set.

## Why

A one-site update on a 15-site network halts with "rank sites need branded" while one branded anchor is still free, because peer anchors are charged twice (#631). The network cannot be updated at all. `peerState` halts unless every peer has a recorded plan, so a peer reaching the allocator has always drawn, and the second charge is wrong on every run with peers.

## Done-criteria

1. On a fixture network with drawn peers and one affected rank site whose branded deficit is 1 (the #631 shape), `network-plan.ts` plans the site with a branded anchor instead of halting. Proof: own test, red before the fix and green after.
2. When live peers already hold every desired branded anchor, an affected rank site still halts, and the message names `anchor_distribution` or the affected set as the recovery. Proof: own test.
3. With no home site among the affected sites but a home site among the peers, a remaining partial_match deficit does not halt for lack of a network home (a rank or footer site with no admissible token still halts on its own rule). With no home site anywhere on the network, it halts "partial_match needs a home site" as before. Proof: own test, both cases.
4. A fresh plan with no peers gives the same allocation as before the change, and a plan with spent peers reaches the desired counts with valid placements; leftover home sites cycle only placeable types, never `exact_match`. Proof: own test plus the existing network-plan suite green.
