# Row commit references after cherry-pick

Case: write-content-contradictions, review-B N1, 2026-10-05.

Evidence: the initial report mapped R13 to source commit 27e5667c4, while the reviewed branch carried df67a0cb1. Source objects remained locally available, so review could trace the patch. Rebase later changed that commit again.

Learning: after assembling or rebasing row commits, derive report commit references from the actual acceptance range. Preserve source hashes only as labelled history. Otherwise a report depends on unpushed source objects.
