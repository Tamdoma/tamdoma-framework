# Fork: scope (K2)

## Question
Which text does the rewrite cover: blueprints and workflow docs, the skill authoring surface, client-facing template text, and stale domain facts inside skills?

## Carries
Locks: CHART.md Forks taken. conservation-proof answers 1a-6a and round 2 1a-3a (every proposition kept, no-loss wins, diff audit loop, runs on the named set). Map: slots/map-merged.md K2, K6, K3 and section 3 exclusions (pins, #122 route work, frontmatter keys unchanged). Agreed exclusions (A,B,C): fixtures and `_fixtures`, generated meta-batch-slot files (generator only), unit briefs, handoff values and other runtime data, third-party docs.

## Findings
- better-than-training, repository, main `852bf22ef`, read 2026-10-05 (A,B,C): blueprints (13 files, ~435K) and workflow docs (37 files, ~279K) are read by the main session. `inject-context.ts:9` uses the blueprint only to resolve a route. No scripted judge reads them. Exact pins: `blueprint-checkpoint-cadence.test.ts:83-110`, `phase-contracts-coverage.ts:166-197`. Exception: `meta-create-blueprint/SKILL.md:176,313` reads `workspaces/global/blueprints/_template.md` in a fork.
- better-than-training, repository (C, B): authoring surface includes meta-create-blueprint (46,842) and meta-create-extension (20,333), missed by the map. meta-create-skill selects several templates (`SKILL.md:164-168`).
- better-than-training, Claude Code skills documentation, code.claude.com/docs/en/skills, read 2026-10-05 (B): descriptions are inputs to automatic skill selection. `scan-skill-shape.ts:645` checks only that a description exists (C). No selection test exists.
- better-than-training, Google Search Central "Pagination, incremental page loading", updated 2025-12-10, read 2026-10-05 (A,B): "Google no longer uses these tags, although these links may still be used by other search engines." Stale claim at `arch-create-ia/libraries/ecommerce-ia-guide.md:227,237-238`, audit check at `test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`, blueprint `ecommerce-website.md:691,1033`.
- better-than-training, Google SEO Starter Guide (updated 2025-12-10) and spam policies (updated 2026-08-28), read 2026-10-05 (B): duplicate URLs are not a manual penalty. Stale reason at `arch-create-ia/libraries/product-page-guide.md:21`.
- better-than-training, SkillsBench arXiv 2602.12670 (A,C): self-generated skill text scored -8.1 pp. A model's memory cannot mark a fact stale.
- Repository (C): the quoted routing question at `arch-create-ia/subroutines/detection/business-scope.md:81-89` is client-facing text. No source found that supports rewording client output for a model change.

## Round 3 (2026-10-05)
Sources: slots/scope-A.md, scope-B.md, scope-C.md, scope-merged.md (section 5 after rebuttals), scope-rebuttal-B.md, scope-rebuttal-C.md. Questions 1-5 presented, then rewritten in plainer words on request.

## Answer (2026-10-05)
Operator: "1a | 2a | 3a | 4a | 5a"
- 1a: blueprints and workflow docs are reference only, not reworded. A contradiction or stale-fact fix may edit a blueprint line in its own commit. `workspaces/global/blueprints/_template.md` is in scope as authoring surface (read in a fork by meta-create-blueprint). Reason: 713K characters with exact test pins and no judge.
- 2a: authoring skills (`_template`, meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, meta-create-extension, principles-meta) get the 1a rewrite of their own instructions now. Changing the style they teach is a separate leaf after the pilot is accepted, covering every template they select. `skill-shape-contract.md` edits are followed by a scanner run. Reason: a taught-style change is an intended meaning change and cannot share a diff with a no-loss rewrite.
- 3a: text copied into an output a person reads, or parsed downstream, is byte-stable: deliverable skeletons, quoted question strings, fenced output examples. Each leaf lists it per skill before the rewrite, and the independent auditor checks the list. Reason: the audit checks propositions, not how a client question reads.
- 4a: skill `description:` values are byte-stable. Other model-read files are in only with a named first-party reader, listed in the first leaf. Model text inside code (hook messages, injector headings) is out, recorded as a named gap. Reason: no test covers skill selection.
- 5a: stale facts are fixed in this chart. Each fix is its own commit with a dated outside source, before that skill's rewrite. The operator approves one list, line by line, each line one fact with every occurrence (e.g. rel=next/prev: arch-create-ia, test-audit-technical-seo, ecommerce-website blueprint). A model's memory is not a source. Reason: a fix inside a rewrite diff cannot be told apart from a loss.

## Amended (2026-10-05)
Operator standing rule from forks/contradictions.md (round 4 answer 3, round 5): no personal operator approval anywhere. 5a's "operator approves one list, line by line" is replaced: the second agent re-reads the dated primary source and confirms the quote, and a row with no confirmed quote is not fixed.
