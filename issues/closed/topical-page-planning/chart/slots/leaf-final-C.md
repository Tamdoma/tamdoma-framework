# Leaf final check: C

Read 2026-09-28, framework main. All ten points from leaf-draft-review-C.md are taken or answered. Two cited lines in appended-page-records.brief.md are wrong.

F1. The Why lists four slug producers and cites `run-drip-cadence.ts:602`. That line is `assert(pages.length >= 2, ...)`. `grep -n slug run-drip-cadence.ts` finds no slug derivation anywhere in the file. The cadence script never slugifies a title. Replacement for the Why: "slugs are derived from titles in three places: `network-plan.ts:178` `slugifyTitle`, `write-satellite-content/scripts/prepare-briefs.ts:333,342` and `update-units.ts:44,51` (both)."

F2. Criterion 3 cites `update-cycle.ts:104` for replay of an accepted idea. Line 104 is inside the open-entry lookup. The replay rule is at `update-cycle.ts:137-140`, where a `new_article` entry keeps its `planned_slug` and a differing slug is rejected. Replacement: "(`update-cycle.ts:137-140`)".

Nothing else blocks.
