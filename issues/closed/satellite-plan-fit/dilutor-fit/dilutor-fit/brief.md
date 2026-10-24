# Brief: dilutor-fit

## What
A research finalize judgment writes a page-to-citation eligibility artifact against the page-draw preview, bound by hashes of config, planned pages and citations. A fresh network-plan reads it at the loader boundary and fails on a missing or stale artifact naming the stale hash. Allocation keeps the configured count, picks only eligible URLs per page, allows reuse across pages, keeps per-page uniqueness, stays deterministic and fails naming page, subject, need and candidates. It never fills from unrelated citations. The fit rule is one definition stated in the judgment's instructions. The research sequence binds eligibility before pools are accepted, and pools present with eligibility absent resume at the fit step. Every existing page keeps its allocation through an update, for legacy and fitted networks. Appended pages and swaps keep their current rule, and update fit goes to a new seed. The topic_cluster template takes its link count from the brief (A,B).

## Why
Allocation takes site-wide unique slices of a hash-ordered pool (`link-allocator.ts:185`), which forces off-topic citations into prose (#292).

## Done-criteria
1. On the plumbing fixture with its recorded eligibility, every page's dilutors are in its eligible set, each page has its configured count with no repeats, and one URL may serve several pages.
2. A page with fewer eligible URLs than its count fails naming page, subject, need and candidates, and takes nothing from other pages' sets.
3. A missing artifact, or one whose config, page or citation hash differs, fails naming which.
4. The judgment marks a known suitable citation eligible and a known off-topic citation not eligible for the same page at its configured count. The recorded real judgment is reviewed against these expectations, and the limits of that review are stated.
5. A fresh fitted plan, snapshotted and then updated, keeps every existing page's dilutors except declared swaps, and a legacy network's update keeps its current append and swap results.
6. Pools frozen with eligibility absent resume at the fit step and complete, and never pass as fitted.
7. The topic_cluster template states the brief's `dilutors[]` length, not 2 to 4.
8. One full replay on the plumbing fixture runs the new finalize judgment with real model judgment, and network-plan, content-prep, writing and verify consume its artifact. The recorded artifact becomes the fixture's eligibility, with revision, date and capture command.
