# Brief: placement-mix-rule

## What

The rendered-review reviewer rule stops failing a site pair because both sites use the same set of photo placement types; the `photo` finding stays for concrete photo defects. The photo-gate placement instructions tell the placement agent to choose each placement by page fit and to vary placements across sites where pages allow, and state the same rule the reviewer applies.

## Why

The photo-gate instructions tell the placement agent to mix all four placement types across pages and sites, while the reviewer fails every site whose set of placement types equals a peer's, so a network that follows the instructions fails every site and the gate halts `PHOTO_REPAIR_REQUIRED` with no repair route (#340). Four types give only 15 sets, and one-photo sites only 4.

## Done-criteria

1. `rendered-satellite-review.md` holds no rule that fails a site or emits a `photo` finding because two sites share a placement-type set, mix or count, and its Step 4 `photo` finding row covers only a concrete defect visible in one placed entry, named by `entry_index`, never placement-type sameness. (A,C)
2. The placement rule in `photo-gate.md` "Placement agent instructions" and the reviewer's photo rule state the same rule: placements are chosen by page fit, varied across sites where pages allow, and placement-type sameness alone is never a failure.
