# Writing scope, merged (A, B) 2026-09-29

Sources: slots/writing-scope-A.md, slots/writing-scope-B.md.

## Findings
- F1. Three batch workers write copy: write-batch (page bodies), write-satellite-batch (satellite bodies), test-meta-tag-batch (title tags, meta descriptions). (A,B)
- F2. The other 9 batch workers produce wireframes, design, HTML, Astro, schema or reviews. Mockup variants keep supplied copy (`design-create-mockup/subroutines/build/variant-builder.md:132`). (A,B)
- F3. write-network-link-plan sources citations and allocates anchors. write-satellite-publish-cadence writes titles, topics and rationales, and bans article prose (`write-satellite-publish-cadence/kit/prompt-templates/new-article.md:3`). Planning, not page copy. (A,B)
- F4. cast-draft-changelog formats supplied narrative through `scripts/render-changelog.ts:8,23,55` rather than generating new prose. (A,B)
- F5. `_template` and meta-create-skill templates stay Opus/medium. Out of scope. (A,B)
- F6. test-audit-technical-seo has directly callable metadata routes (`SKILL.md:206`, `:212`, `:215`, `:340`), so it writes tags itself on those routes, not only through test-meta-tag-batch. Corrects A's "routes, does not write". (B)
- F7. design-create-mockup refine and dev-build-astro annotations apply copy edits. Pins are whole-skill, so moving them moves all their non-copy work too. (B)
- F9. write-satellite-content prep writes `chrome.json` itself: nav labels, 404 copy, footer text, optional strapline (`subroutines/phases/prep.md:52`, `subroutines/shared/chrome-copy-instruction.md:5`). Moving only its batch worker leaves that copy on Opus. (B)
- F8. Any batch worker in scope needs the batch-routing fork. Slots are Opus/medium and admission rejects model or effort mismatch (`effort-guard.ts:99`). (A,B)

## Options
- O1. All 8 write-* + test-meta-tag-batch, 9 skills. Includes the two planners by workflow wording. (B recommends)
- O2. 6 copy writers + test-meta-tag-batch, 7 skills. Planners stay Opus. (A recommends)
- O3. The 8 write-* by prefix, no test-meta-tag-batch. (A,B: not recommended)
- O4. All write-*, all 12 batch workers, cast-draft-changelog, 19 skills. Moves design, dev and review work. (A,B: not recommended)
- O5. O1 + test-audit-technical-seo, design-create-mockup, dev-build-astro, 12 skills. Covers every known copy route but moves those parents' non-copy work. (B)

## Disagreement
- Planners. A (untested expectation): they do research and allocation, and no source shows a Sonnet benefit for these tasks. B: the operator's "all writing skills" reads as the whole writing workflow.

## E1 check (B, slots/sonnet-effort-final-check-B.md)
- E1 wording stands. Implementation needs a per-skill model and effort oracle with a new operator-2026-09-29 basis, not a paired_check record. Low pins on write-satellite-content (and cadence, if moved) become high. A global `CLAUDE_CODE_EFFORT_LEVEL=high` is not the implementation. Checks: a direct Sonnet fork, a pooled slot run including repair, and an unchanged Opus batch. (B, A agrees)

## Rebuttal B (slots/writing-scope-rebuttal-B.md)
B1-B3 accepted by A and applied above.
