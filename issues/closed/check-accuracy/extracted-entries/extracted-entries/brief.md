# Brief: extracted-entries

## What
The extracted-entries check passes correct, complete extracted data: secondary units are checked against their own extraction contract, components load from the project's component root through the shared loader, writer units come from the shared role-aware inventory, field roles come from the shared vocabulary, and Markdown values are compared as rendered copy and link relations.

## Why
On a landing page whose data holds all writer copy, the check reported 46 findings, halted on secondary legal pages, resolved components from the map folder, matched image fields and extractor keys against writer copy, and misread Markdown values, so `src/data/_approved/` was never saved (#288). This leaf consumes three outputs: the state- and root-aware Props loader from component-loader, the role-aware writer inventory from gate-anchors-labels and the vocabulary field roles from coverage-roles.

## Done-criteria
1. A complete landing extraction with secondary legal pages, integrated images, Markdown FAQ and consent links, notes and a bridge line passes with zero findings when run from the project root with the component map left in the deliverables folder.
2. A secondary unit with no composition is checked against its extraction contract, and missing secondary data fails. Neither halts the run.
3. Each planted defect fails for its own reason: a dropped note, a broken privacy route, a blank displayed label, an invalid Props value and missing required media.
4. Image metadata fields and keys the extractor writes by design give no `unresolved-ref` or `props-misfit`.
5. The recorded real extraction of the composition spine and the existing regression cases keep their current results.
