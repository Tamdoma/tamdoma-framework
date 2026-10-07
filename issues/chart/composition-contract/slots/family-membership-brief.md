# family-membership brief (Round 17)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/composition-contract/slots/family-membership-B.md. Do not read family-membership-A.md.

## Intake
- #153 issues/seeds/153-*.md: extract-template-family.ts discoverPages (dev-build-astro/scripts/extract-template-family.ts:10,526-571) selects family pages by writer frontmatter page_type. Stopsol's writer marked 10 custom pages (404, proizvodi, cenovnik) page_type service, so they were pulled into SERVICE and halted. Stopsol local fix: select by composition pages[] slug, halt on a missing slug or empty list, decoy fixture.

## Question
Which record says which pages belong to a template family (composition pages[], writer page_type, or the plan/manifest), what key joins it to writer pages (slug, route, unit_id), and does every reader use the same one?

## Carries
- Standing lens: forks/shape-acceptance.md Taken (scripts check function, agent judges form; agent extraction replaces regex projectors, every page unit dispatched).
- Locks: forks/authority.md Taken (stable consumer ID per section, shared normalizer), forks/role-fields.md Taken (§G page_type hero table removed), forks/surfaces.md Taken (agent rendered review of the finished site).
- Related HEAD: design-create-compositions kit/contracts.md:98 (pages), finalize/composition-validator.md:248 (pages[] slug resolves to manifest unit_id), prep/page-planner.md:125-155 (unit_id = slug for CUSTOM, template-type name for template units); dev-build-astro prep/compute-content-batch-assignments.md:86 (classifies by page_type), finalize/coverage.md:55,73-74 (data path candidates by page_type), whole-skill-default.md:360-376; content-extraction.md:178.

## Ask
Inspect HEAD. Answer: (1) who produces family membership today and every reader that recomputes it differently; (2) which record should be the one authority and the join key, given writers can reuse page_type freely; (3) what function check guards it (a listed page with no writer page, a writer page in no family and no custom composition, a page in two families). 2-3 options per material question, one recommended, with what each could break later. Cite file:line.
