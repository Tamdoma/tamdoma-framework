# Brief: finding-producer

## What

#750 item 1. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main. `dev-build-astro/scripts/check-extracted-entries.js` names each finding's producer by the artifact that must change, replacing the fixed `PRODUCER = 'dev-extract-batch'`: binding-missing, binding-invalid and n1-unresolved → `design-create-compositions`; props-unavailable → `dev-build-astro`; `props-misfit` by the artifact that is wrong, since the kind alone cannot tell (B LR1, D LR6): a secondary page's data (`checkSecondaryUnit`, `content`, `meta.title`) or an extracted value that does not fit readable Props → `dev-extract-batch`; a shown prop the component lacks → `design-create-compositions`; every other kind → `dev-extract-batch`. Main and Buffalo have no `shown-not-in-Props` kind; Buffalo decides it at the binding call site (D LR6). This leaf also owns the producer of the loader's unreadable result inside this checker (final-check-B F2). No `REPAIR_OWNERS` row is added (pick 4).

Observable outcome: each finding line names the producer whose artifact is wrong.

## Why

#750: every finding was blamed on dev-extract-batch, so composition and component defects became operator residue.

## Done-criteria

1. #750 Expected behavior ("a later phase routes it back to its producer"), item 1: fixtures that vary the defective artifact while the finding kind stays `props-misfit` name the right producer each time (a secondary page missing `meta.title` and a wrong-shape extracted value → `dev-extract-batch`, a shown prop absent from Props → `design-create-compositions`), an unreadable Props form and a missing variant file (`props-unavailable`) name `dev-build-astro`, and a binding-invalid case names `design-create-compositions`. Proof: fixture cases in `bun run test:check-extracted-entries`, failing on main for every case not naming `dev-extract-batch`.
