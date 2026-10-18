# Brief: page-draw-preview

## What
One read-only function computes the planner's pool-dependent draws in config order: each site's persona cell, the sitemap group draw with the exclusions earlier sites pass on, and each page's dilutor count. network-plan calls it and keeps every write. Per site it returns the draws, or the failure with need and have. After a dependent failure, later dependent sites are marked blocked, never computed against an undepleted pool. An update without its state inputs is reported as uncertified (A,B).

## Why
`build-pools --check` copies the planner's model and drifts from it (#282, #285). One shared calculation lets the check and the planner agree by construction.

## Done-criteria
1. On the plumbing fixture network, network-plan's outputs are byte-identical before and after this change.
2. The function's draws equal network-plan's written draws for the same inputs, read from the plan output.
3. A pool too small for the second site's group draw returns the first site's draws, the second site's failure with need and have, and later dependent sites blocked. network-plan still halts with `PAGE_RECORD_GROUP_CAPACITY`.
4. The function writes no file.
5. An update input without its state inputs returns uncertified, naming the missing input.
