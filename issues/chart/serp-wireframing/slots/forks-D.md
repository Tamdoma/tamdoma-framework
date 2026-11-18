# Slot D blind notes: serp-wireframing forks

Read 2026-11-15. No paid or live calls. No other slot's file read.

## Shape my picks form

1. `wireframes/<stem>.md` keeps today's format: ids and order only.
2. New public YAML beside it: one stem brief `wireframes/briefs/<stem>.yaml` and one page brief per read page `wireframes/briefs/<stem>/<route-key>.yaml`, same schema.
3. One shared reader (`_shared/libraries/wireframe/` plus a thin CLI). Every downstream reader goes through it.
4. A wireframe section id is also the rendered element id, so it is the jump target.
5. A stopped page is a batch unit without a complete outcome. The existing residue triage is the operator's choice and the waiver.

## Evidence (cited by code below)

Framework source, tier better-than-training, inspected 2026-11-15:

- E1 `.claude/hooks/validation/validate-section-contract.ts` (`KEBAB_CASE_PATTERN`, `SECTIONS_BLOCK_PATTERN`): the whole numbered line must be a kebab-case id. The same regex is copied in `arch-create-wireframe/scripts/verify-section-traceability.ts` `sectionIdsFromMarkdown`.
- E2 `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6: prose marked "Conceptual", no script, keys sections by `template-type` from a non-recursive glob, copies the list into the per-page unit spec `inputs.sections`. Workers read only the spec (`write-batch/SKILL.md`). The spec field `target_word_count` has no producer.
- E3 `design-create-compositions/subroutines/prep/page-planner.md` and `build/template-composition.md`: one composition per template type, per page only for CUSTOM. `dev-build-astro` reads no wireframe.
- E4 `design-create-compositions/scripts/check-candidate-bindings.js` (header comment, `buildInventory`) and `dev-build-astro/scripts/lib/composition/section-contract.js`: fragments resolve to writer heading slugs (`slugifyN1Heading`), mockup ids or mounted-component ids. Section ids are already Map keys there but not fragment sources. No kit template renders an `id` from a section id or a heading (low confidence for generated components).
- E5 `arch-create-wireframe/kit/contracts.md` Section Source Sidecar Contract: split stems exist (`unit_id` `<template_type>/<wireframe_stem>`). No file outside the skill reads `wireframe_stem` or the manifest.
- E6 `.claude/workflow/orchestrator/parallel.md` ("Every parallelizable blueprint phase is three phases", `advance-phase.ts --manifest` refuses until every unit has a complete current outcome or accepted residue), `_shared/log-facts-contract.md` (`PARTIAL`, `coverage.residue`, `units[].result done|failed|not_run`), `orchestrator/residue-triage.md` (operator answers `fix` or `good enough` per problem), `_shared/scripts/unit-outcomes.ts` (outcomes void when artifact or input revisions change). All three blueprints run wireframing as one phase.
- E7 `orchestrator/handoff-schema.md` (`handoff.route` override, `delta.items_in_scope`), `_shared/subroutines/targeted/apply-change.md`.
- E8 Shared reader pattern: `_shared/libraries/landing-census` with `_shared/scripts/read-landing-census.ts` ("rules live in that reader only"), `_shared/libraries/meta-slice` `parseMetaMapping`, `_shared/libraries/schema-plan`.
- E9 Defaults pattern: `<skill>/data/` files read by scripts (`test-audit-technical-seo/data/cwv-thresholds.yaml`, `write-satellite-publish-cadence/data/cadence-defaults.json` with value plus source per key).
- E10 `integrations/dataforseo/shared.ts`: answers are reused by fingerprint at cost 0, `--max-cost` guard, a task is `answered` on task status 20000 without looking at the page content. P-W1 and P28 (fork Findings).
- E11 ia-revamp contracts: `forks/page-plan.md` Taken (plan YAML with `page_role`, locks, up-link as parent route plus lock key, optional `serp {query, location}`, lock is a topic), `ia-skill-revamp/design.md` Leaf architecture (`detection/competitors` output shape "Open for the plan"), `competition-read-skill/brief.md` (results 1-20, hostname and pathname only), `business-facts-records/design.md` (three `facts/*.yaml`, none holds trust facts), `forks/trust-factors.md` Taken (the two roles drop if layouts key on pageType). File names for the plan, the reads and the settings file are not fixed anywhere. All five leaves sit at plan.synthesis.
- E12 `test-audit-technical-seo` planning routes: `meta-mapping.md` is per page and read by write-content prep, dev-build-astro and `test-verify/subroutines/verify/meta-content-coverage.md` (exact match). `content-cluster-map.md` has no skill reader. Planning has no H1 and reads no wireframe.
- E13 `write-content/kit/contracts.md` Hero H1 canonical sources (homepage H1 = business name), `units/core-homepage.md` hardcoded list, `test-verify/scripts/check-writing-pages.ts` allows `sections: null` for homepage.
- E14 `.claude/hooks/validation/business-write-gate.ts` and `admin-add-business-records/SKILL.md`: agent writes to business records are create-only outside `info-gathering`.
- E15 `write-research-voc/SKILL.md`: already gathers forums, Q&A and People-Also-Ask, and runs before IA.
- E16 Stale readers: `test-audit-deliverable/libraries/rules/architecture.md` demands "Section Contracts" with Required/Optional blocks. `ecommerce-website.md` body has no wireframing section and puts SEO planning first.

Outside sources:

- X1 practitioner-reported primary statement: John Mueller, "We don't use word count for ranking" (seroundtable.com/google-word-count-is-not-a-ranking-factor-27994.html).
- X2 practitioner: FAQ rich results stopped showing 2026-05-07 (searchenginejournal.com/google-drops-faq-rich-results/574429/). Google's own page not opened.
- X3 practitioner report of primary doc: Google builds title links from `<title>`, the main visual title and heading elements (searchengineland.com/google-publishes-new-help-documents-on-controlling-titles-and-descriptions-in-search-375057). Primary page developers.google.com/search/docs/appearance/title-link not opened.
- X4 practitioner: Sterling Sky, the page linked from the GBP affects local rankings and should mention all services with links to their pages (sterlingsky.ca/google-business-profile-landing-pages/).
- X5 practitioner: Chris Green study on AlsoAsked, answering PAA questions correlates with rank, no causal test (alsoasked.com/insights/paa-ranking-correlation).
- X6 model-knowledge: searched for a source for the page-1 vs page-2 differential and the 60% rule, found nothing stronger than vendor posts.

## wireframe-unit

### Q1. Unit

Pick: (c) two layers, with two changes. First, a lock never creates its own section. It is a topic hosted by a stem section, so every office's GBP landing page shares one stem. Second, a page without a read has no page brief and reads the stem brief. That one rule covers the CAPTCHA default, the no-query fixed layout and an accepted thin read. Own stems only by rule: homepage, and CUSTOM pages with a `serp` object (existing split-stem rows, E5). Cost: a page whose SERP wants a different shape than its siblings gets the pooled shape.

Rejected: (a) per page, because compositions and components are per template (E3), so 40 lists need 40 compositions or a reconcile step. (b) pooled only, because the writer loses the page's own query evidence and S17's per-page read is wasted.

Evidence: E3, E5, E11.

Pitfalls:
- A real outlier page is hidden by pooling. Removed by: the count script prints each page's fit to its stem list, and the model may split by the existing split row. Leaf criterion: Buffalo run lists fit per read page.
- A page added later re-pools the stem and changes pages already written. Removed by: `targeted` writes only a page brief against the existing list. Re-pooling happens only on a full rerun (end-to-end criterion).
- Split stems are unread downstream (E5). Removed by: the shared reader resolves route to stem.

### Q2. Fields

Pick: separate YAML briefs. The public markdown and the hook stay untouched, and the sidecar stays internal traceability. Kept: section id; `heading_directive`; `resolution_brief` with the first-sentence verdict, plus `must_include[]` items that each cite a digest reference; `blocks[]` from a closed vocabulary, no counts, stem level only; `banned_topics[]` at page level only, each with reason and counts; a script-computed `word_ceiling` per section that feeds the empty `target_word_count` slot (E2). Dropped: media counts, minimum words, per-section banned topics. Cost: intake criterion 2 is met without counts.

Rejected: enriching the markdown (E1: any text after the id breaks the hook, and two regex copies drift). Extending the sidecar (it is per stem and internal, the writer contract is per page).

Evidence: E1, E2, X1, P-W1.

Pitfalls:
- The writer never sees the brief. Removed by: prep copies it into the unit spec through the reader CLI. Criterion: a fixture unit spec holds the brief.
- `blocks` names something design cannot build. Removed by: the vocabulary lives in the section pattern libraries and the gate rejects unknown values.
- A word range gets padded to its minimum. Removed by: only a ceiling exists.

## evidence

### Q1. Which pages

Pick: reuse IA's marks. A script builds the parse list from marked competitors in positions 1-20, capped per read in settings, deduped by the integration's fingerprint reuse (E10). This chart asks ia-skill-revamp's plan for one thing: per read and position, `real_competitor: true|false` in a file a script can read. Forum and long-tail triggers come from VoC research (E15) and from rare topics on winners. Cost: wireframing waits on a shape that is not fixed yet.

Rejected: classify again (a second model pass per read and two denominators that can disagree with IA's merge evidence). Parse everything (double the calls against N3's 500, and directories and forums parse worst, P28).

Evidence: E10, E11, E15, P28.

Pitfalls:
- Blocked big brands vanish from consensus (Lawn Doctor in P28), and the integration still calls the task `answered` (E10). Removed by: the digest script decides `usable` from content and every count table shows its denominator. "Thin" is fewer usable winners than a named default.
- The marks shape lands late. Removed by: blocked-by ia-skill-revamp, with a fixture written to the agreed shape first.

### Q2. Parse output, blocks, depth

Pick: the digest holds ordered headings, words per block, a short excerpt and flags a script can count from text (question heading, step heading, `table_content` present, price pattern). The model picks `blocks` from what the section must resolve, with the table, steps and FAQ rules in one library. No media counts. Image slots already belong to design (`design-bootstrap-image-slots`, `_shared/scripts/image-slot-assignment.ts`). Cost: no image or video targets from competitors.

Rejected: `instant_pages` (a page-level image count cannot be placed on a section, and it adds one call per page). `on_page/raw_html` (a storage call plus an HTML parser, and JavaScript is off so accordions miscount). Extending the browser reader (changes a handed-off skill and adds page loads under S18 and S21).

Evidence: P-W1, P28, X1.

Pitfalls:
- Competitor sentences reach our pages. Removed by: capped excerpts, and briefs carry topics and entities only. Criterion: a script finds no long excerpt match in any brief.
- Digests overflow context. Removed by: caps in settings, and `batch-lane.ts fit` already refuses oversize units.

### Q3. Punish test

Pick: the counted input is, per read and topic, the usable competitor pages that mention it, split into winners (1-10) and page 2 (11-20). The model maps headings to topics from digests that show no rank. A script joins rank and counts. Named defaults: consistent means at least 3 page-2 pages and at least half of the usable ones; absent means at most 1 winner; fewer than 4 usable pages on either side is `inconclusive` and the lock stays. A drop leaves an `omission_waivers` entry with `source_tier: lock`, the lock key, the read and the four counts. The gate recomputes it and gains `UNADDRESSED_LOCK`. Banned topics use the same counts, plus `not_offered` from client facts. Defaults live in `arch-create-wireframe/data/wireframe-defaults.json` with a source per key (E9). Cost: with 10 pages a side the test rarely fires, which matches S1's default of keeping the lock.

Rejected: the keyword skill's settings file (another leaf owns it, its path is unnamed, and no other phase reads these keys). A model-judged drop without counts (S5).

Evidence: operator S1, E9, X6.

Pitfalls:
- The model maps topics toward the expected result. Removed by: rank hidden during mapping.
- Wording mismatch between a GBP category and competitor headings. Removed by: `facts/services.yaml` aliases feed the map.
- The same key appears in two settings files. Removed by: a grep criterion.

### Q4. SERP features

Pick: leave them out. Question evidence comes from question headings on winners and from VoC research. Cost: no AI Overview or pack signal, and the intake's "in the AI Overview means mandatory" rule goes.

Rejected: extending the reader (handed-off skill, and expanding PAA means more clicks under CAPTCHA risk). A DataForSEO SERP call (S8).

Evidence: X2, X5, E15. AI Overview content changing per request is model-knowledge.

Pitfall: VoC is absent. Removed by: it is an optional input here, and write-content already halts `NO_CUSTOMER_WORDS` without approval.

## stops-locks-trust

### Q1. Stopped page

Pick: each read page is a batch unit. A thin or failed read leaves the unit without a complete outcome and with a `THIN_READ` finding. The run returns `PARTIAL`, phase close refuses (E6), and the operator answers per page: `fix` (new query through IA `targeted`, the read through the competition skill's `targeted`, then wireframe `targeted` for that unit, E7) or `good enough` (the page uses the stem brief, and the acceptance record is the waiver). CAPTCHA-skipped and no-query pages are not units and are listed in the log. The blueprints split wireframing into prep, run and finalize, as parallel.md requires. `checkpoint` stays false.

Rejected: `checkpoint: true` (stops every build and breaks S19). A new `stopped` manifest status (unit-outcomes owns dispositions).

Evidence: E6, E7.

Pitfalls:
- A unit that prep never dispatches may not close with accepted residue. Removed by: a proof the door runs on the batch-lane trace fixture.
- A read arrives after acceptance. Removed by: the read file is a declared unit input, so its change voids the outcome.
- Merge prose names `in_progress` and `failed` rows with no behaviour. Removed by: merge reads unit outcomes.

### Q2. Lock to jump target

Pick: the section id is the anchor. The page brief records each lock as `{key, section_id}` or dropped. The shared reader answers lock key to fragment. write-content prep calls it when it builds `internal_links`. Dev renders each section root with `id` set to the section id. `check-candidate-bindings.js` adds section ids as a fragment source. A merged topic is the normal case, not an exception. Cost: the jump lands at the top of the host section.

Rejected: recording the writer's heading slug (it exists only after writing and review edits change it). Page top (drops the jump the operator kept).

Evidence: E4, E11.

Pitfalls:
- Built pages may render no heading or section ids today, so current fragment proofs may not hold in the browser. Removed by: a door proof that builds the composition-spine fixture and greps the output.
- A section id collides with a component id such as `main-content`. Removed by: a reserved list in the gate.

### Q3. Homepage and H1

Pick: the homepage always has a `home` stem, from evidence when the plan gives `serp` and from the fixed list otherwise (the list in `core-homepage.md` moves to the pattern library). SEO planning owns H1: an H1 column in `meta-mapping.md`, built from `serp.query` and place, carried by `parseMetaMapping` into the unit spec and checked by test-verify's exact match. Wireframing writes no directive for `hero`. Cost: H1 is fixed text and the subhead carries voice.

Rejected: the writer (title and H1 drift, and today's table puts the business name on a GBP landing page). A wireframing directive (a second owner beside the title's owner, and no exact check).

Evidence: X3, X4, E12, E13.

Pitfall: stuffed H1s. Removed by: only `serp.query` plus place, and the `phrases.yaml` homepage term and region for multi-city.

### Q4. Trust facts

Pick: one optional record `facts/trust.yaml` (licences, insurance, guarantees, pricing stance, disclosures) under the same checker and the same `info-gathering` step. It holds only operator-confirmed facts. Old-website claims are shown to the operator there as candidates. A disclosure is a client fact with the page types it must appear on, placed by fact. Wireframing lists `TRUST_FACT_GAP` residue recommended `harmless`. Fixed layouts key on TYPE plus pageType, so `trust_credentials_page` and `footer_support_hub` leave the role enum.

Rejected: a `verified` flag (lets unverified claims reach writers). `business/info.md` prose (no script can check it). A mid-run prompt (a forked skill cannot ask).

Evidence: E11, E14.

Pitfall: the create-only lane cannot update an existing file. Removed by: the gap text names the key and tells the operator to edit it.

## readers-seo

### Q1. Readers

Pick: a shared reader, yes (E8). Must change: write-content prep Step 2.6 and Step 5b plus the homepage unit, `check-writing-pages.ts` (homepage exemption), write-review-copy (brief and banned topics as review criteria), compositions `page-planner` and `check-candidate-bindings.js`, dev section `id`, the test-audit-deliverable rule pack (E16), `skill-dependencies.yaml`, all three blueprints, IA's Page Summary, per-page sections and Page Details. Check only: the hook, design-create-components, dev extract and assemble, `check-review-edit.ts`, landing and satellite skills. Cost: one more shared library.

Rejected: each reader parsing files itself (three formats already coexist in fixtures).

Pitfall: a reader bypasses the library. Removed by: a grep criterion for `## Sections` parsing outside it.

### Q2. SEO planning

Pick: it reads the page plan and, through the reader, the wireframes. It writes title, H1 and meta per page, and schema tied to sections that exist. It drops FAQPage (X2). It writes no media specs (slots are design's and come later) and no link map (IA's plan and navigation already own links, and `content-cluster-map.md` has no reader, E12). Cost: two intake bullets are declined.

Rejected: IA-only with H1 (schema cannot see sections). Leave as is (no H1 owner).

Pitfall: it mutates a wireframe. Removed by: unit outcomes void on artifact change (E6), so phase close catches it.

### Q3. Removals and leaves

Removals: the W15 list, plus the `WebSearch` tool and the two research caps, and `ia_gap` deleted. New closed tiers: `consensus`, `rare`, `lock`, `client_fact`, `default`.

Leaves:
1. `trust-facts-record`. Blocked by business-facts-records.
2. `wireframe-evidence`: parse list, digests, counts and defaults from committed reads and recorded answers. No model.
3. `wireframe-contract-readers`: brief schema, shared reader and every reader moved, on hand-written fixtures. Parallel to 2.
4. `wireframe-skill-revamp`: subroutines, gate, blueprint split, IA drops, recorded runs. Blocked by 2 and 3. Owns the spine stage by extending `ia-spine.test.ts`.
5. `seo-planning-narrow`. Blocked by 3, parallel to 4.
6. `serp-wireframe-e2e`: three site types, one page added through IA `targeted`, one mid-build rerun.

Pitfall: leaf 3 grows large. Removed by: its single outcome is that the existing spine fixtures pass on the new format and fail on the old.

## Questions the forks do not ask

- Q-D1. Which record says a service is not offered? `facts/services.yaml` has `always_page`, `never_page` and `aliases` only, and S1's first rule needs it.
- Q-D2. Is a stem list frozen once content writing starts?
- Q-D3. Can the IA checkpoint screen show reads with too few marked competitors, so the operator fixes queries at the one stop (S19)?
- Q-D4. What is the per-run parse cap, and what does the report say at the cap?
- Q-D5. Is a paid retry with browser rendering a named default for blocked winners? It needs a proof.
- Q-D6. Who fixes the e-commerce blueprint body (E16)?
