# Brief: gate-anchors-labels

## What
Gate 12 resolves an in-page fragment against the ids in its route's approved mockup markup as well as writer heading slugs, and its writer inventory reads the landing copy's field roles, so a structural section label is structure while the display heading, bridge and note bodies stay required copy.

## Why
Gate 12 knows only anchors made from copy headings and treats every Markdown heading as visible copy, so a correct landing page fails with `unresolved-ref` on CTAs to mockup form ids and `unbound-unit` on its section labels, and the operator has to accept a FAILED validation (#278).

## Done-criteria
1. A landing page whose copy follows the landing copy contract and whose CTAs link to form section ids in the approved mockup passes Gate 12 with no `unresolved-ref` for those CTAs and no `unbound-unit` for its section labels.
2. Removing the anchor target from the mockup while keeping its CTA gives `unresolved-ref`.
3. Removing a visible display heading while keeping its section label gives a finding.
4. The bridge line and note bodies stay required: removing one gives a finding.
5. The recorded real composition of the composition spine still passes Gate 12.
6. The extracted-entries check reads the same role-aware writer inventory.
