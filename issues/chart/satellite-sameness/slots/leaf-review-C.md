# Leaf draft review, slot C

Reviewed as implementer against HEAD 1e5d75957, 2026-10-28. Tier better-than-training (inspected repo code). Disagreements only.

## ISSUE.md

none

## qa-disjoint-draws

### brief.md

1. Missing failure case: summed pool counts do not guarantee a disjoint draw exists. Questions are matched to topics by group (`jointSelection` in generate-sitemap.ts keys children by `slugify(record.group)` against topic keys, and halts `PAGE_RECORD_GROUP_CAPACITY` with a single need and have when no topic combination covers the child need, inspected 2026-10-28). A pool can pass criterion 3's summed count check and still fail the draw preflight once earlier sites consume the questions of the remaining topics, and that halt does not name which topic groups are thin. Criterion 1's "pools sized to the summed need" is therefore not a complete pass condition an implementer can build a fixture from. Add a criterion for the group-capacity case (summed totals sufficient, topic mix insufficient after exclusion, halt before plan), or define "sized" in criterion 1 as jointly satisfiable per topic group. Criterion 4's research instruction has the same hole: summed totals alone send research into a count-passes, draw-fails loop.
2. Criterion 4's second half names test fixture behavior ("the network-plan test pool sizing sums QA need") as a done-criterion. It can pass by editing the fixture alone. Criteria 1 and 3 already force the fixture change. Move it to design proof.

### design.md

none (the appendedPages question is correctly left to the plan: appended idea pages carry `record_id` equal to their planned slug, so the existing record channel already covers them, verified in site-draws.ts `appendedPages`.)

### readiness.yaml, state.yaml

none

## anchor-visible-target

### brief.md

1. Criterion 1 contradicts the Taken pick and cannot pass as written without changing it. It requires "its measured anchor names that heading's id". The measured anchor shape today is exactly `{target_visible, covered_by_pinned}` (`EXPR_ANCHOR_STATE` in page-measure.mjs, and the stub shape in satellite-site-capture.ts, both inspected 2026-10-28). There is no id field to name anything. Taken says no new measured shape. Adding an id field is a new shape, and it also creates two sources of truth: the capture job record already carries the planned `anchor_id`, which would then disagree with the measured resolved id on exactly the pages this leaf fixes. Drop the id-naming clause: scrolled position plus `target_visible true` on a fixture whose only visible heading is the later one proves the behavior. Or A changes Taken to allow the shape change and the criterion names which record wins.

### design.md

1. Same contradiction from the other side. Design lists "whether the measured record must name the resolved id (criterion 1 requires it be observable)" as open for the plan, while the brief makes it a pass condition and Taken forbids the shape change. An open point that decides a done-criterion is a guess left to the implementer. Settle it in the leaf before landing, per the brief item above.

### readiness.yaml, state.yaml

none

## reader-focused-copy

### brief.md

1. Missing failure case: the about page. Criterion 1's rule as stated ("never narrates the writer's inputs, missing sources or drafting constraints") carries no carve-out in the brief, but page-kind-about mandates stating the site's research method, and the content-review editor applies the Writing brief section to every passage including about pages. An implementer who writes the rule from criterion 1 alone creates two instructions that conflict on the about page, and the editor will strip mandated copy. Design's Exclusions line ("about-page method content keeps its page-kind rule") does not reach the rule text the editor reads. The criterion should require the rule text itself to exempt the surfaces where the site describes itself (about at minimum), or state that method the reader needs on an about page is inside criterion 1's existing ranking-or-review-method allowance.

### design.md

1. Guess left outside ownership: the open point "whether `editorial_identity.research_method` stays in non-about briefs (removing the field from non-about briefs is allowed if the plan finds it is the source)". Removing it means editing prepare-briefs brief construction, which is not in this leaf's owned surfaces, and no done-criterion covers a brief shape change or its consumers (every page-kind template splices `editorial_identity`). If the plan takes that branch, the leaf cannot pass within its stated ownership. Settle it here: the field stays, the rule governs how writers may use it. The map evidence supports that anyway: the field is a voice input on 14 kinds and mandated copy on one, so the defect is the missing rule, not the field's presence.

### readiness.yaml, state.yaml

none

## copy-repair-limit

### brief.md, design.md, readiness.yaml, state.yaml

none

## content-prune-replan

### brief.md

1. Missing failure case: criterion 5's own scenario is not fully closed. A stray evidence file for a non-sitemap slug does more in finalize than join the manifest. finalize-network.ts first loops over every evidence file in the directory and assembles any without a generation stamp into `pages/` (the uncommitted-evidence loop before manifest build, inspected 2026-10-28). With only the manifest criterion, a stray uncommitted evidence file still assembles an orphan page, which then halts the renderer with `CONTENT_ORPHANED`. That is one of the three harms in the brief's Why. Criterion 5 should also require that finalize neither assembles nor leaves a page for a non-sitemap slug.

### design.md

1. The owned change does not implement what its own consumer list states. Design says of finalize's assembly loop "stale evidence without a generation stamp must not be assembled", but Leaf architecture's finalize change is only "slugOrder without `extras`", and "loadSite may keep reading directories". Nothing in the stated change filters the assembly loop by sitemap. As written, an implementer following the architecture literally ships the orphan-assembly hole above. Name the assembly loop as an owned change, filtered to the same sitemap slug set.

### readiness.yaml, state.yaml

none

## contact-form-profiles

### brief.md

none (the 16-profile and 16-site numbers are Taken's product ceiling, not counts copied from a file, and criterion 4 reads the catalog.)

### design.md

1. Missed consumer: the committed fixture network fails the new check on day one, and its files are not in owned surfaces. The homepage-chain fixture sitemaps draw `standard` for site-1 and `detailed` for site-2, while all three fixture contact templates carry only name, email and message (seed sitemaps and site-packages templates under `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/`, inspected 2026-10-28). Standard requires phone, detailed requires phone and subject. Under criterion 2's exact-mismatch rule, the fixture packages fail `SITE_PACKAGE_CONTACT_FORM`, so the fixture-network and homepage-design suites go red for a reason no criterion names. Add the fixture templates (or their seed sitemaps' drawn profiles) to owned surfaces and state that bringing fixtures to their drawn profiles is part of the leaf, with the reason recorded as an expectation change.

### readiness.yaml, state.yaml

none
