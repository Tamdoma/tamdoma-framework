# Chart map brief, one-home-per-fact, slots A, B and C

Same brief for every seat. Work blind: do not read map-A.md, map-B.md or map-C.md in this folder until yours is written. You may read the shared opening map /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/map-merged.md (section "Forks per chart", the K4 and K1 lines, and "Removals" R10) as a carry.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule.

## Goal (operator's words, verbatim)

"find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible."

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/INTAKE.md: seeds #819, #832, #833, #808 copied verbatim. Working outcome (to be settled by this map): an operator decision changing a fact changes its one home (business record, SEO plan) through one route, later copies follow by script, and review-copy cannot write outside its folder or empty a section.

## Locks

1. Each seed's `## Operator decision` section in INTAKE.md, verbatim. #819, #808: "Fix this in the framework, not only on this site." #832: "Fix this in the framework, not only on this site. The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check." #833: "Fix this in the framework, not only on this site. On this site the operator edits the existing records by hand for now."
2. Session signposts, A's picks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/forks/signposts.md `## Taken` and `## Needs`. 1a: a fact's earliest producer is its one home (business record for facts, SEO plan for H1 and meta, writer page for copy); downstream is derived by script and stored downstream copies (unit-spec fact copies, H1 copies) are deleted. 3a one executable contract writer and checker import. 5a proof by committed fixtures and Buffalo replay, any paid re-record cut into its own leaf. 6a new walks only, no migration, no change to the Buffalo site.
3. Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md, "Standing design lines", especially the line on what a script may decide (a "fact removed" or "copy says the same thing" judgment is a model's choice unless a literal contract supplies one right answer).
4. Sibling chart page-data-by-script (K1, waiting on N2/N3, not handed off): /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/CHART.md `## Off route` (routes H1 one home `meta.h1` and #808's change to `check-review-edit.ts` here, ordered after its derivation leaf) and forks/page-data-design.md `## Taken` with both corrections (`meta` comes from the meta lookup; the derivation check mode runs inside `check-review-edit.ts`). Its leaf drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/ (page-data-derivation, page-data-build-entry).

## Live surfaces

- Framework repo (destination), main at HEAD: /home/ivan/Work/infra/tamdoma/framework. Entry: docs/reference-index.md. Cited in the seeds: `.claude/skills/write-content/kit/contracts.md` (hero H1 canonical source `inputs.seo.h1`), `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js`, the `META_PLAN_MISMATCH` check in `meta-content-coverage.md`, `.claude/skills/admin-add-business-records/SKILL.md` (create-only, `BUSINESS_RECORD_EXISTS`), the business-write hook and grant, `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (`recordLane`, the website comparison), `.claude/skills/write-review-copy/SKILL.md` (`outputs.deliverable_dir`), `subroutines/lanes/website.md`, `.claude/workflow/orchestrator/parallel.md` "Selected-page rewrite", write-content prep that builds unit specs from business records, `.claude/skills/test-audit-technical-seo/` (writes meta-mapping), `.claude/docs/canonical-data-sources.md`.
- Buffalo Exterminators repo (read only, never change it): "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators". Logs cited in the seeds under `.spec/workspaces/website/logs/` (dev-build-astro `cacb9df6`, `c7ca0489`; test-audit-technical-seo `455f3973`; write-review-copy `2dd69f69`), unit specs under `.spec/workspaces/website/context/writing/buffalo-exterminators/unit-specs/`, business records under `.spec/shared/business/`, meta-mapping under `.spec/workspaces/website/deliverables/testing/seo-planning/buffalo-exterminators/`.
- Closed or handed-off framework work touching this area (read briefs and check what main does now): charts issues/chart/business-write-grant, issues/chart/business-write-orchestrator (a later-phase record add after operator approval), issues/chart/client-review-integrations (#445 integrations file), issues/chart/review-copy-cost, issues/chart/rewrite-inputs-stamp, issues/chart/rewrite-candidate. Open chart issues/chart/wireframe-brief-control (operator overrides reaching page briefs; this chart uses its override path, not a second one): check its forks and drafts so this chart does not collide.

## Task

Write a proportional territory map for this chart only:

1. Per seed, what main does now for the cited mechanism (path and symbol), and whether a landed leaf already changed it: unchanged, partly fixed, or fixed.
2. Every place each fact type is stored today, from producer to built page: business facts (record, unit spec, writer page, page data, wireframe brief), H1 (meta-mapping, unit spec, writer page `#` line, page data), title and meta description. Which copies are read by whom, and which can be derived by script instead of stored.
3. The material forks still open after the locks and signposts, each as one question with two or three options, what each option removes, and what it could break or invite later. At least cover: the H1 home and how the writer page and page data read it (writer page carries no H1 vs writer `#` line derived by script vs page data reads `meta.h1` directly); the record change route (an amend mode of admin-add-business-records vs a decisions/overrides record that prep applies vs the existing business-write-orchestrator route), what triggers it and who approves it given the create-only write gate; what happens to stored downstream copies of a changed fact (unit specs re-derived by script at every prep vs unit specs stop copying facts and point to the record); whether "the writer page still says the removed fact" needs any check, and if so who decides (model choice vs literal match only where a literal contract exists); the review lane's write scope (check refuses any changed file outside `outputs.deliverable_dir` vs the write gate denies it) and the emptied-section rule (where it already lives, e.g. `blankShownCovered` in page data, and whether check-review-edit should import it rather than restate it).
4. Removals: steps, keys, copies, checks or rules this chart can delete, with evidence nothing else needs them (for example two of three H1 copies, `verify-h1-meta-content.js` if derivation makes it moot, the copy-review-to-copy-H1 step, unit-spec fact copies).
5. Proof: which done-criteria need a model stage, what committed recordings or Buffalo artifacts can replay them, and whether any leaf needs a paid re-record (name the recording and the model-facing input that changes).
6. Pitfalls over the work's lifetime (the amend route weakening the create-only gate, an H1 edited in two places by two skills, a later rewrite re-adding a fact from a VOC quote or testimonial, ordering against page-data-by-script's leaves) and what removes each.
7. A proposed leaf split by outcome with actual dependencies only, naming which leaves wait on page-data-by-script leaves and which need N2.
8. Foreseeable operator-only needs not already in signposts `## Needs`.

Cite path and symbol for every code claim. Mark low-confidence items. Keep it under 200 lines.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/one-home-per-fact/slots/map-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <return path>"
