# Design: seo-targets-ia-keyword

## Binding decisions, verbatim

Copied from the chart `issues/chart/local-page-plan/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #707 (issues/chart/local-page-plan/forks/seed-decision-707.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

This decision supersedes the title-tag part of "Expected behavior" below. The example title tag there ("Amherst Bed Bug Exterminator, Gone in 1-2 Treatments | Buffalo Exterminators") is the old loose style and no longer applies. Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research: Google Search Central title links, Zyppy 80,959-title study, Ahrefs rewrite studies, SearchPilot and SplitSignal split tests, Whitespark.

Terms: "title tag" is the HTML `<title>`. "H1" is the main on-page heading. Never say "title" alone.

Implement exactly this:
0. **Separator rule, every title tag on every page of every website type:** segments are joined by ` - ` (hyphen with one space each side). Never `|`, `:`, `•` or brackets. State it as its own rule line in `on-page-elements-guide.md` and apply it in every scope subroutine and template that shows a title tag example.
1. **One title tag rule, all scopes**, stated once in `test-audit-technical-seo/libraries/on-page-elements-guide.md:127-130` (bound to all three planning subroutines at `SKILL.md:226-237`). Each scope subroutine keeps only its slot values. Delete the copies at `subroutines/planning/meta-tag-generation.md:144-151,173-177`, `national-meta-tag-generation.md:146-153,177-179,203`, `ecommerce-meta-tag-generation.md:146-153,178-180,207` and `kit/planning-meta-mapping-template.md:75-80`.
2. **Commercial pages: strict.** `[IA keyword words in keyword order] - [City, ST] - [ending]`, separator ` - ` (hyphen with spaces, not `|`).
   - Local commercial (home/office landing, service, service-in-location, geo, commercial and industry hubs): place is `City, ST`, written once, never twice. The ending is one site-wide short call to action, e.g. `Bed Bug Exterminator - Lockport, NY - Call Us Today!`.
   - National commercial (service, solution, industry, comparison, pricing): no place, ending is the brand.
   - Ecommerce product: product name first, no price, no category name, ending is the store. Category and collection: category keyword, ending is the store.
3. **Non-commercial pages** (about, contact, blog or guide, legal, functional), all scopes: loose, `[page name or headline] - [Brand]`.
4. **Length:** no length limit. Put everything that matters (keyword and place) in the first 50 characters. The ending may run past that, and truncation is acceptable. Remove the 60-character title tag failure (`test-verify/scripts/meta-plan-summary.js:7,23`, `test-verify/subroutines/verify/meta-content-coverage.md:74`) for title tags. Description caps are unchanged.
5. **H1: loose.** Aimed at the audience and persuasion. Contains every IA keyword word with the same meaning, in any order and word form. A two-letter state code is optional in the H1. Never claim what no business record backs. Operator examples are examples, not templates. H1 quality is model judgment, with no script check.
6. **One script check only**, in the existing planning gate `test-audit-technical-seo/scripts/check-seo-plan.ts` (repair loop at `SKILL.md:446`): when `primary_keyword` is not `-`, every keyword word appears in the title tag, ignoring case and punctuation. Skip `-` rows. Order, separator, `City, ST` form, ending and place-twice stay model judgment. A dry run on the Buffalo Exterminators meta-mapping (126 keyword pages) gave 0 false faults. It catches this issue's failure, a title tag naming the wrong place.
7. Prerequisite: the keyword source fix in this issue. `primary_keyword` is the IA keyword cell, not the read query.

Rejected (do not reopen): an H1 keyword check (90 of 126 false faults on live data), a place-twice check, a pixel estimate, a fixed character range or minimum, a brand tail for local sites, and the `|` separator. The last was rejected on operator choice after the Zyppy finding that pipes are rewritten about twice as often as dashes.

seed decision from Tamdoma/tamdoma-framework#707, taken at import on 2026-11-19, not asked, decided by ivanjuras

##### Correction 2026-11-19 (A's, under the operator's grant of 2026-11-19T01:23:02Z "if you find holes in my decisions, you can fight it")

Item 6: the check takes the keyword from the page plan entry's `keyword` for the route (`check-seo-plan.ts` already loads the plan), not from the column the model writes. It skips routes whose plan keyword is `-`. A row fails when its `primary_keyword` differs from that keyword, or when a word of it is missing from the title tag. It is still one check in the same gate. Reason: the finding above. Everything else in items 0 to 7 is unchanged.

##### Correction 2026-11-25 (the watch's, under the operator's overnight grant of 2026-11-24 "you're given grants to everything ... keep pushing everything till the morning"; pending operator review)

Item 2's place slot, for a region keyword: picked O1 from implementation/report.md "check.fix 2026-11-25". When the plan keyword is a region keyword (an IA `/` or service hub cell holding a `market_regions` region, such as `pest control western new york`), its region words form the place segment, written once. A city or area keyword keeps `City, ST`. The current stage 7 recordings already follow this. Not chosen: O2 (two places in one title tag) and O3 (region keywords leave the IA cells, reversing brief criterion 4).

### Recordings and split (issues/chart/local-page-plan/forks/recordings-and-split.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 4a, 6a; operator values: price, speed). Proposed final shape, pending the peers' check.

1. Six leaves change no recorded model output. Each one regenerates only script outputs, such as the page-plan stamp, `plan.yaml` and `phrases.yaml`, and keeps every replay green.
2. The #707 leaf comes last and is blocked by the other six, because its re-record records their contract text. It lands the #707 text and check, then re-records stage 4 (buffalo, national, ecommerce, plus the two audit cases), then every later stage case whose replay or README trigger goes stale, one real run per case, never hand-patched. This follows A's reading of 4a: one real run after the input changes, not one per changing leaf.
3. Leaves and blocked-by. Each is consumed output, never file overlap.
   - page-plan-carries-identity (#694): none.
   - market-region-pick (#697): none.
   - one-main-keyword (#696): blocked by market-region-pick.
   - segment-pages-are-services (#703): blocked by status-pages-get-a-writer (writer-follows-spec, #718 maps SECONDARY).
   - geo-service-pages (#703): blocked by page-plan-carries-identity and one-main-keyword.
   - multi-office-home (#704): none.
   - seo-targets-ia-keyword (#707): blocked by all six.
4. The #707 leaf's paid launches wait on the same host allowance as writer-follows-spec. The other six hand off now.

Rejected: a re-record in each leaf (C, D; up to six paid cascades, and recordings do not merge); a separate trailing re-record leaf with #707 after it (stage 7 would be recorded twice, or main would go red in between).

##### Correction 2026-11-19 (A's, after the final-shape check and cost reading)

- Stage 5 evidence is a paid DataForSEO content-parsing batch (`.claude/hooks/tests/fixtures/ia-spine/README.md` stage 5, `--max-cost 0.05`). A fresh Buffalo IA run re-marks every saved result, so `parse-list.yaml` can change, and new pages then need a paid parse. N2 says none, so this is late need N9 (forks/signposts.md `## Needs`). The #707 leaf takes the operator-blocker stop when `parse-list.yaml` changes and N9 is not approved.
- Point 2 narrowed: stage 4 re-records only Buffalo plus the two audit cases, because the keyword and place rules these leaves change are local-route rules. National and e-commerce IA outputs only gain stamped fields from a script run after the session. The leaf adds that exception to the README, like the existing stage 2 exception. Stage 7 re-records all three cases (title tag rules apply to every scope). Stage 6 re-records Buffalo (its stage 4 input changes), and stage 5 re-records Buffalo only when `parse-list.yaml` changes.
- Estimate from recorded `meta.json`: Buffalo IA $1.82 and 4.0 min, audits $1.02 and 2.1 min, Buffalo wireframes $6.51 and 17.5 min, stage 7 three cases $7.77 and 20 min. That is about $17 and 44 min run one after another, plus parsing at most $0.05.
- Between the six leaves' merges and this leaf, stage 4, 6 and 7 recordings are formally stale (README triggers) while their replays stay green. This leaf removes that.

##### Charting observation 2026-11-19 (A, framework 1b553644e)

Free key-part observation for the six script leaves: `bun test ./.claude/hooks/tests/ia-spine.test.ts` run in the framework working tree by door seat A, with no credential and bun 1.4.4. Result: 131 pass, 0 fail, in 22.3 s. Every stage replay, including check-page-plan, plan-pages, build-phrases, plan-units and check-seo-plan on the recorded cases, passes at HEAD. Cleanup: none needed, since the test writes only temp dirs. Limits: it shows the recordings and checkers the leaves build on are valid today, not the leaves' new behavior. No capture driver was launched, so the paid re-record operations of seo-targets-ia-keyword are unobserved. That leaf waits on the same host allowance as writer-follows-spec (forks/writer-spec-lock-findings.md there, "Charting observation 2026-11-19") and on N9.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Split (point 3) changes. one-main-keyword: none. market-region-pick: blocked by one-main-keyword. geo-service-pages: blocked by page-plan-carries-identity only. seo-targets-ia-keyword: blocked by all six.
- Re-record order (B R7, C 7): after the Buffalo IA re-record, re-cut `evidence/buffalo/scope.yaml` and the two Buffalo wireframe input scopes (README hand edits reapplied as documented inputs, not recordings), rebuild the $0 stage 5 files (`digests.yaml`, `reads.yaml`, `counts.yaml`, the `thin_min_usable_page1` source), and only then compare `parse-list.yaml`. Tests pinned to cockroach routes follow the new routes.
- Stage 8 and 9 (D LR3): a downstream replay that only a capture not named in the grant could fix takes the operator-blocker stop, the same as stage 5 without N9.
- N9 widened to one search-volume task for market-region-pick (`--max-cost 0.1`) and one content-parsing batch for this leaf (`--max-cost 0.05`).

##### Charting observation 2026-11-19, second (A, framework 1b553644e)

Paid operation proof for N9: `bun --env-file=.env integrations/_runner.ts dataforseo search-volume --input <scratch>/tasks.json --out <scratch>/out --max-cost 0.1`. The task was `[{keywords: [pest control western new york, pest control buffalo niagara], location_code: 21167, language_code: en}]` and the identity was the framework repo DataForSEO credentials (names only). Not run: the host's permission classifier denied the launch ("Destructive or Unwanted Actions"). No call reached DataForSEO and no file was written, so no cleanup was needed. A does not retry or route around it. Limits: nothing about the task, cost or answer shape is observed. market-region-pick and seo-targets-ia-keyword wait for the operator's allowance of paid launches on this host.

### Page identity (the keyword field this leaf reads) (issues/chart/local-page-plan/forks/page-identity.md, Taken)

A's pick under full autopilot, 2026-11-19 (seed decision #694; signposts 2a, 3a, 7a; operator values: removing over adding). Proposed final shape, pending the peers' check.

1. A new script in `arch-create-ia/scripts/` stamps, from each tree row, onto its plan entry: `name`, `type` (TYPE column), `page_type` (pageType column), `keyword` (keyword column, `-` stays `-`), and `tree_parent` (route of the nearest ancestor row, absent on root rows). The IA SKILL runs it after the model writes `ia.md` and `page-plan.yaml`. The model writes none of these fields.
2. `check-page-plan.ts` recomputes the stamp with the same function and refuses a missing or different field, naming the stamp script to rerun. This is the existing check's tree comparison, like ROLE_TYPE_MISMATCH, not a new gate.
3. The row parser keeps the pageType column and lives in arch-create-ia. Outside arch-create-ia nothing parses tree rows: `plan-units.ts`, `map-unit-types.ts` (classify and `page_title` from the entry), `page-planner.md` and the wireframe stem lookup read the plan fields, and delete their row parsing in the same diff.
4. The three recorded ia-spine page plans are regenerated by running the stamp on the recorded `ia.md` files (script output, signposts 4a); the fixture README says so.
5. A tree row with no parseable prefix fails the stamp loud; an old plan without the fields fails consumers loud, naming the stamp (7a).
6. No Page Summary or Template Registry returns to `ia.md`. Chrome and content-area guidance per template is Off route (design-create-compositions).

Rejected: the model writes the fields and the check compares (C, D first maps; both moved to the stamp in rebuttal); B's lower-case `template` key (B moved to `page_type`).

##### Correction 2026-11-19 (A's, after the final-shape check; checks: slots/final-shape-B.md, -C.md, -D.md, brief final-shape-brief-<X>.md)

- Point 3 (C 4): `design-create-compositions/SKILL.md` gains a website-variant `page_plan_path` input, and the three website blueprints pass it to `composition-maps-prep`, so `page-planner.md` can read the plan.
- Points 1 and 5 (D FSD2): an empty prefix means a root row, and only inside `## Page Hierarchy`. The flat `## Page Inventory` form is refused, naming the tree form, and `contracts.md` stops offering it.

##### Correction 2026-11-19 (A's, after the leaf review; reviews: slots/leaf-review-B.md, -C.md, -D.md, brief leaf-review-brief-<X>.md)

- Point 4 (B R1, C 1): the stamp also covers the five other committed plan copies the later stages replay on. `evidence/{buffalo,national,ecommerce}/scope.yaml` are re-cut by `cut-scope.ts` from the stamped plans. `wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml` are re-cut and then get the README's documented hand edits.
- Point 3 (B R2, C 2): "nothing outside arch-create-ia parses tree rows" means skill modules. `url-rule.test.ts`, `map-unit-types.test.ts`, `keyword-duplicates.test.ts`, `keyword-intent.test.ts` and `workflow/scripts/run-batch-lane-trace.ts` move to the tree form plus a stamped plan. `write-content/subroutines/prep/extract-unit-specs.md` Step 4 passes the plan path to `map-unit-types.ts`.
- `classify` takes a plan entry. segment-pages-are-services calls it on the entry if this leaf has landed, and on the row otherwise. Whichever lands second converts the call (B R4).

##### Correction 2026-11-24 (A's, at the refresh before handoff; forks/recordings-and-split.md "N5 observation, second" and "Charting observation 2026-11-24")

- N5 is supplied. The door launched one paid `claude -p` with the capture drivers' argv at claude-opus-5-5 medium through `akrogon run-check`, and it answered. The capture operations keep their `by: standing` grant.
- The stage 5 content-parsing batch has no charting proof. A probe would be a second paid DataForSEO call, and N9 approves only the leaf's one batch, which is billing outside the standing scope. So the contract is cut to what is proven. When the fresh `parse-list.yaml` differs, the leaf makes no DataForSEO call and takes the operator-blocker stop, naming the changed entries. The N9 parsing grant entry is removed. The unused N9 parsing approval stays recorded in the signposts Needs.
- blocked-by is market-region-pick only. The other five chart leaves have merged.
- After the leaf review (slots/seo-leaf-review-B.md, -C.md, brief seo-leaf-review-brief-<X>.md), A's picks:
  - Item 1's line numbers are 2026-11-19 positions and have moved. A's reading: the copies to delete are the title tag rule copies, found by content. The H1 pointers that 373b2c3d55 left in each `### H1 (P4)` and the custom-page outcome-page title and H1 rules from 992da587b4 stay. The other reading, deleting the cited line ranges as written, would delete those. (B,C)
  - Every other copy of the title tag rule, the `|` separator and the 60-character or 50-60 character title tag target is in scope, per A's earlier reading that item 4 covers every failure site. They are listed under Owned surfaces. (B,C)
  - Re-recording follows each fixture's re-record trigger rather than a fixed list. Every recording this leaf or market-region-pick makes stale is re-recorded by one real run, and the report names each case left valid with the exception that covers it. This adds ia-spine stage 4 `titles`, `keyword-intent`, e-commerce once its IA guides change, and that case's downstream stages under their own triggers. (B)
  - Item 6 reads the stamped plan (page-identity point 5). The schema-spine family page plans are stamped by `stamp-page-plan.ts` at $0, and the three schema-spine producer stages are re-recorded, because their recorded meta-mappings hold `primary_keyword: "-"` on every route and would fail the check. The door proved the schema-spine launch at its parent pin (sonnet high, `--allowedTools Skill`). (C)
  - Tests that pin re-recorded output follow the fresh recording by its rule, never by a hand-patched value: `[ia-c2]`'s `/` cell, `plan-audit.test.ts` and the live-site audit tests over the Buffalo plan, `page-identity.test.ts`, and `keyword-intent.test.ts`'s read-query assertion on the e-commerce subroutine. (B,C)

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: Item 6 is a script check with one right answer (equality and word containment). It is proven on a synthetic meta-mapping with one deliberate break. Items 0 to 5 and 7 are model-facing text, read by the reviewing seat. The re-records are the leaf's real runs under its grant, because model-facing inputs changed in this leaf and the six before it. They are never hand-patched. Title tag and H1 quality stay the model's, with no proof attempted.

## Held disagreements

- not a decision, the decision stands. Against seed decision #707 item 1's cited line ranges. Fact: since 2026-11-19, 373b2c3d55 reduced each `### H1 (P4)` to a pointer at `on-page-elements-guide.md`, and 992da587b4 added custom-page outcome-page rules inside `meta-tag-generation.md`, so the cited ranges no longer hold only title tag copies. Evidence: slots/seo-leaf-review-C.md point 1.1, slots/seo-leaf-review-B.md. Consequence: deleting the ranges as written drops the H1 pointers and the outcome-page rules. Raised by C and B. State: A builds the decision by content (Correction 2026-11-24 above). Unanswered by the operator.

## Leaf architecture

Owned surfaces: `test-audit-technical-seo/libraries/on-page-elements-guide.md` (separator rule, one title tag rule, place-segment sentence, no length failure or "Character Limits" title bounds), the three planning subroutines (`meta-tag-generation.md`, `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md`: title tag rule copies deleted by content, slot values, H1 pointers and outcome-page rules kept, P1 Target Keyword = plan entry `keyword`), `kit/planning-meta-mapping-template.md` (the rule copy and both Target Keyword rows), `test-audit-technical-seo/SKILL.md` planning gate fault list, `test-audit-technical-seo/scripts/check-seo-plan.ts` (the one check, reading the stamped plan), and `test-verify/scripts/meta-plan-summary.js`, `test-verify/subroutines/verify/meta-content-coverage.md` (every `META_TITLE_OVERCAP` place: cross-reference step, FAIL threshold and Repairs mapping), `test-verify/scripts/verify-spec-contracts.ts` (`checkMetaContentCoverageSpec` title cap requirement) and `test-verify/scripts/test-meta-content-coverage-cases.ts`, with their tests (B,C).

Further title tag copies and length targets, all owned (B,C): `test-audit-technical-seo/kit/meta-mapping-template.md` (summary rows and "Title Tag Guidelines Used"), `test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (`page-title` rows), `test-audit-technical-seo/libraries/severity-classification.md` ("Title too long"), `test-audit-technical-seo/subroutines/phases/whole-skill-validation.md` and `whole-skill-planning.md`, `test-audit-deliverable/libraries/rules/testing.md` ("Planning Mode: Length Guidance Met" title part), `_shared/libraries/r1-r7-execution-method.md` On-Page Elements title length, the SEO planning "Generates" line of `workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md` and `ecommerce-website.md`, and `arch-create-ia/libraries/product-page-guide.md` and `ecommerce-ia-guide.md` title tag formulas.

Recordings and fixtures, all owned: the ia-spine recordings and README re-record exception sentence, `arch-create-wireframe/data/wireframe-defaults.json` `thin_min_usable_page1.source` (B,C), the `keyword-intent` fixture, the schema-spine family page plans (stamped) and producer recordings (C), and the tests that pin re-recorded output (listed in the correction above).

Open for the plan: whether the built site's page-title suffix (`dev-build-astro/kit/pattern-layout-template.astro` `fullTitle`, `dev-build-emdash/scripts/build-seed.ts` `titleSeparator`, both joining with a pipe) applies to a planned title tag. If it does, report it as a finding for a later chart. It is not this leaf's surface (B, seen, not traced).

Interfaces: the check reads the plan entry `keyword` per route through the `--plan` input it already loads. A row fails when its `primary_keyword` differs from it, or when a word of it is missing from the title tag (case and punctuation ignored). Routes whose plan keyword is `-` are skipped.

Re-record order, one real run each, side by side where independent. Each fixture's README re-record trigger decides what is stale. The order below is the expected set:
1. `capture-ia.ts --case buffalo`, `--audit accept`, `--audit refuse`, `--case titles` and `--keyword-intent`. Add `--case ecommerce` once the e-commerce IA guides change (B).
2. Re-cut `evidence/buffalo/scope.yaml` and the two Buffalo wireframe input scopes from the fresh plan, reapplying the README hand edits, which are documented inputs, not recordings. Rebuild the $0 stage 5 files (`digests.yaml`, `reads.yaml`, `counts.yaml`, the `thin_min_usable_page1` source in `wireframe-defaults.json`). Then compare `parse-list.yaml`. If it differs, stop for the operator with the changed entries named, making no DataForSEO call. The e-commerce case follows the same steps after its stage 4 re-record.
3. Stage 6 Buffalo (`capture-wireframes.ts`), and e-commerce when its trigger fires.
4. Stage 7 for buffalo, national and ecommerce (`capture-seo-planning.ts`).
5. Stamp the schema-spine family page plans (`stamp-page-plan.ts`), then `schema-spine/scripts/capture.ts --stage producer-local`, `producer-national` and `producer-ecommerce` (C).
6. Rerun every replay and check that reads re-recorded output. A stage 8 or 9 replay that only a capture not named in the grant could fix takes the operator-blocker stop. Tests pinned to re-recorded output follow it by its rule.

Stage 6 flags: README "Stage 6" (`--case buffalo --evidence-root <dir>` under `akrogon run-check`) (B).

State changes and consumers: write-content reads `primary_keyword` from the meta-mapping (`extract-unit-specs.md` keywords). The check now holds it equal to the plan keyword, so no writer change.

Exclusions: H1 checks, place-twice check and length bounds (rejected by the lock). National stage 4, covered by the README exception for local-route rule changes and script-stamped plan fields (forks/recordings-and-split.md correction). Buffalo consumer meta-mapping (no consumer edit).
