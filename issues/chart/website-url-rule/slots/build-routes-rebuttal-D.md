# Rebuttal: build-routes (slot D)

Disagreement only. Paths under `.claude/skills/`.

## Q1 route file count: (a) one root dispatcher (A,B,C)

I keep (d), one root rest file per family. The merged notes themselves carry the two costs of (a), and (d) has neither.

- The order check. B's wrong dispatcher rendered service members with the location renderer and passed both checks with exit 0. Under (a) that hole exists until the blocking check is rewritten to follow each family's renderer. That is a change to a blocking check's code, so it goes to the operator (signpost 4a). Under (d) `checkCompositionParity` keeps its one-family-per-file path unchanged.
- The pre-step. C needs the dispatcher written once from a generated member list before page batches, because parallel batches cannot share one file. That is a new generated file and a new ordering step. Under (d) each family's batch writes its own file, as it does today.

What (a) gains is one file instead of one per family. No function comes with that.

One correction to my own notes, measured this session on astro 7.3.3: a hyphen in the param name fails loudly. `src/pages/[...service-location].astro` stops the build with "parameter name must match /^[a-zA-Z0-9_$]+$/". So (d) needs one naming line: the file name is the family name with hyphens as underscores. The merged pitfall "hyphenated family names as a param name, untested (D)" can become "measured, invalid, underscore form built".

## Q3 flat inventory input: "The tree is required by the IA's audit (Critical), so no new refusal (A,D)"

I withdraw the reason I gave. No website blueprint dispatches test-audit-deliverable (map-merged M9), so the audit's Critical rule does not run on a normal build. The tree is required by arch-create-ia's own process step and checklist, which is producer text, not a check. C's line is the accurate one: accept `false` for an input without tree rows and name it in the criteria. No new refusal either way.

## Q2 "whether its shape is settled now (C)"

Not settled. A's check in the merged notes says `/{a}/{slug}` compiles but the entry is looked up by the matched slug alone, so the first segment is not part of the entry's identity. Two town pages `/botox/summit-nj` and `/fillers/summit-nj` then share one slug. Until a probe shows how an entry is identified, the leaf cannot state its contract. C's route-source half (fallback removal, pattern from `.page-map.json`) can still be written, but only for families whose members fit one `{slug}` segment.

## Q3 breadcrumbs (point 4)

Out of this chart, with one exception. The composition names only the breadcrumb component (`design-create-compositions/kit/contracts.md`, chrome `breadcrumbs`: component id or null), and no file names the trail's source, so there is no producer to fix here. The exception is the BreadcrumbList example in test-audit-technical-seo `schema-recommendations-template.md`, already on the Q4 list: its parent placeholder must read as the IA parent, not a truncated URL.
