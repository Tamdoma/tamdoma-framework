# Rebuttal C on the merged map (2026-11-04)

The merged map states my map correctly. Three points.

## B Q3 open question: rebuilds do not reassemble

- `network-build` (`dev-render-satellite`, `render-sites.ts`) reads stored `04-content/pages/<slug>.md`; `assemble-page.ts` is never called there. Reassembly happens in two places only: `content-review` (`write-review-copy/subroutines/lanes/satellite.md` runs `assemble-page.ts <brief> <body>` per edited page) and `content-verify` (`verify-network.ts` runs `runReviewPageChecks` over every page and writes `04-content/briefs/repairs/<slug>.json`; the phase declares `repairs_with: write-satellite-batch`).
- Consequence for both Q2 options: a re-entry at `network-build` repairs nothing under O2a or O2b. B's transform also lives in assembly, so it gains nothing over the refusal for that entry. A re-entry at `content-review` flows into `content-verify` (linear workflow, blueprint Workflow section), which refuses all 14 bodies and emits their repairs. The leaf should name `content-review` as the required entry for sun-aesthetic.

## Q2: refusal route over an assembly transform

- O2a is code that edits frozen public copy outside the writer lane, keyed to an exact string that in #539 may be a whole sentence (`treatment_menu_breadth: number of 20 fixed ...`, Q1 fog). Replacing that occurrence leaves "Word for word, that rule is treatment menu breadth", a sentence no writer would keep, and #528's bodies carry the key inside a code span, so the transform must also unwrap markup. It is a permanent legacy branch for a transitional state, and B's own R2 names the URL and evidence-key collision risk.
- O2b reuses `assertMethodologyNote` and the repair lane that already exist and already decide pass or fail (4a). Cost is one writer repair of 14 pages. What would change my pick: the operator rules out a paid repair pass for this network. Then O2a, scoped to code spans and to the exact criterion string outside links.

## Q3: non-1 start

- B's O3a keeps rank 1 and frees framing only, and B's R3 records that identical openings remain. #544's expected behavior is "ranked pages across sites and cities don't share an identical opening run". With four shared heads and the start fixed at 1, every list of length four or more opens identically, so B's O3a does not answer the report; only O3b (heading) would land.
- A true-numbered slice (`<ol start>` = first item's rank, `assemble-page.ts` start check becomes start = index+1) is not a reorder, omits no rank dishonestly (the numbering shows what sits above), and keeps the planned page's client item and link. What would change my pick: A judges a list that opens at rank 3 a worse reader-facing oddity than the shared head. Then take O3b alone and record R3 as accepted sameness.
