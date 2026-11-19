# Design: status-pages-get-a-writer

## Binding decisions, verbatim

Copied from the chart `issues/chart/writer-follows-spec/`. Seed-decision Taken sections are copied whole; A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #718 (forks/seed-decision-718.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19): settled, not open for redesign

Reached after consulting Fable 5.2 (high) and Gemini 4 Neon (high) with web research. Every page type the framework plans must have a writer, in every scope. Status pages (form confirmation, form error, 404, unsubscribe) get minimal copy from one standard.

Implement exactly this (two edits):
1. `write-content/scripts/map-unit-types.ts:66`: the CUSTOM rule becomes `types: ['CUSTOM', 'SECONDARY']`, scope All. At `:70` drop the manual `'SECONDARY'` from `PAGE_TYPES`. URL rules (`:45-51`) still bind `/privacy`, `/terms`, `/contact` and `/about` first. Every other SECONDARY row then maps to `custom-page` in every scope with no URL list, including careers (`arch-create-ia/kit/contracts.md:32`) and returns or shipping (`contracts.md:46`), which also fail today.
2. `write-content/subroutines/units/custom-page.md` Step 4 (about `:159-181`): add one "Status pages" block, applied when the section briefs ask the page to report an outcome:
   - All status pages: 40-80 words, no hook, no sales copy. The title tag and H1 state the outcome, because a form redirect loads a new page. `noindex` stays with the SEO plan.
   - Confirmation (e.g. `/thank-you`): H1 says the request arrived. What happens next and when, with a time only from a record (Buffalo Exterminators: `goals/conversion.md` "We'll call you within 15 minutes"). Phone number for an urgent need. One link onward.
   - Error (e.g. `/form-error`): H1 says the form did not send and the request did not reach the business. No blame, no codes. A link back to the form to retry. The phone number as the sure route.
   - Other (404, unsubscribe): what happened and one way forward.

No new unit subroutine, unit type or spec field. `custom-page` already writes from section briefs, already writes this site's no-keyword hub pages, and the IA contract already sends 404 pages there (`contracts.md:248`).

Research behind the standard: GOV.UK confirmation pages and problem-with-the-service pages (design-system.service.gov.uk), Scottish Government form submission results page (designsystem.gov.scot, 2024-02), Baymard order confirmation (2023-11), NN/g error message guidelines (2023-05), WCAG 2.2 SC 3.3.1, 3.3.3 and 3.3.7, Google Search Central block-indexing (noindex works only when robots.txt does not block the page), Formspark `_error` redirect docs. No sound 2024-2026 conversion study was found.

Rejected (do not reopen): a new `units/utility-page.md` (about 8 files to register for 60-word pages), a URL whitelist or `page_function` enum (breaks on every new status route), retyping the pages to CUSTOM (asks design for a bespoke layout), mapping SECONDARY to `legal-page`.

Done test: `map-unit-types.ts <ia> LOCAL` maps `/thank-you` and `/form-error` to `custom-page`. `/privacy` and `/terms` still map to `legal-page`. A NATIONAL plan with `/careers` and an ECOMMERCE plan with `/returns` map with no `UNMAPPED_IA_PAGE`.

seed decision from Tamdoma/tamdoma-framework#718, taken at import on 2026-11-19, not asked, decided by ivanjuras

#### Correction 2026-11-19 (A's, under the operator's late message "if you find holes in my decisions, you can fight it and come up with better solutions")

The text above stays as taken. The corrections A made, with their facts and consequences, are in forks/status-page-order.md Taken point 3 (prep writes `inputs.phone` on custom-page units). Everything else in the decision binds as written.

#### Correction 2026-11-19, second (A's, under the same grant)

The first correction's parenthesis names `inputs.phone`; the field is `inputs.offices[]` (each office's `name` and `phone` from `facts/gbp-profiles.yaml`), per forks/status-page-order.md's correction after the final-shape check. The first correction's text stays.

### 718 status pages beside #721 (forks/status-page-order.md, Taken)

A's pick under full autopilot, 2026-11-19 (signposts 6a, 2a; operator values: removing over adding).

1. No blocked-by edge. One leaf owns both #718 edits. If it lands first, the #721 leaf keeps the Status pages block when it rewrites custom-page Step 4; if #721 lands first, this leaf places the block under the new Write the Page step. The rebase resolves the overlap.
2. The block is a custom-page constraint. The hero holds the H1 and the outcome lines only: no hook, no value proposition, no CTA button line, whatever the hero id.
3. Phone. Correction to the #718 lock (A's, under the operator's late message): prep writes the business phone from `business/info.md` into the existing field name `inputs.phone` on every custom-page unit, and the block uses it. Built as written, no status page could ever show the phone the lock requires, because no custom-page spec carries one. No new field name is introduced. Which office's phone a page shows is the place-pages chart's question (#710); it changes only the value, never the field.
4. Response time stays as the lock words it: "a time only from a record". No spec field carries one, so the framework page states none until a record reaches the writer. Recorded for the operator, not built.
5. `seo.keywords` is used-when-present on custom-page (the #721 leaf's D7 change; `[]` is valid). The mapper keeps `PAGE_TYPES` the same set, and the existing refusal expectation for `/careers` and `/help` flips. The leaf states that an unwireframed SECONDARY route now halts at Step 5c (`ROUTE_STEM_MISSING`/`H1_MISSING`), which names the missing input.

Rejected: blocked-by on the #721 leaf (no consumed output; parks the prep-unblocking fix behind the largest leaf); "phone when the spec carries it" (voids the lock's phone on every site); an `inputs.conversion` block (a new field shape for every page, the place-pages chart's question).
Standing dissent: B holds the edge (R6).

#### Correction 2026-11-19 (A's, after the final-shape check; Final-shape checks: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-follows-spec/slots/final-check-B.md`, `-C.md`, `-D.md` (brief `final-check-brief-<X>.md`).)

Replaces point 3. The canonical phone record is per office: `facts/gbp-profiles.yaml` `offices[].{name, phone}` (`admin-add-business-records/SKILL.md:84`), and the one real status brief asks for "the office phone numbers" (D D4). Prep copies every office's name and phone from that record into `inputs.offices[]` on custom-page and core-contact units, used when present, listed in the spec template and `kit/contracts.md` (B X4, C). This is the field the #721 lock already named for core-contact, so one field serves both units. The status block gives the office phone numbers from `inputs.offices`. The place-pages chart's per-route office (#710) picks from the same list.
Point 1 addition: this leaf also makes `seo.keywords` used-when-present in custom-page's own Step 1, so it works whichever leaf lands first (C).

### Exclusions

- forks/writer-spec-lock-findings.md and seed #721 belong to the writers-write-the-spec-sections leaf (charted in this chart, handed later); this leaf keeps the Status pages block a page-type constraint either way (see Leaf architecture, Rebase overlap).
- forks/review-assignment.md and seed #720 belong to page-assigned-reviews.
- forks/claim-rule.md, forks/town-pages.md and seed #722 belong to the writers-write-full-unique-pages leaf.
- forks/write-batch-budget.md is Off route (CHART.md): no batch sizing change here.
- Off route: a response-time field for status pages (forks/status-page-order.md).

/home/ivan/.akrogon/releases/f0f853a5974e0214db353ee44d2e846ad2e5c67c/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the mapper change is mechanical with one right answer and is proven by the mapper's own CLI test on hand IA files, with one deliberate break turning it red; the old refusal expectation for `/careers` and `/help` is a false expectation after the locked decision and is deleted or flipped with that reason. The Status pages block and the `inputs.offices` prep text are model-facing instructions: the reviewing seat reads the rendered worker and prep text; no script scans their wording and no paid call is bought for them. No existing recording is re-recorded: no committed client-voice-spine case writes a custom-page status unit (Open for the plan: confirm by reading which recordings carry custom-page units). No consumer repo is edited; fixtures are synthetic.

## Leaf architecture

Owned surfaces: `.claude/skills/write-content/scripts/map-unit-types.ts` (`TYPE_RULES`, `PAGE_TYPES`) and its CLI test under `.claude/hooks/tests/`; `.claude/skills/write-content/subroutines/units/custom-page.md` (Input list, Step 1 validation, the Status pages block in the step that writes the page); `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (the read of `facts/gbp-profiles.yaml`, the custom-page fields, Step 2.6b allowed list); `.claude/skills/write-content/kit/contracts.md` (custom-page fields: `inputs.offices`, `seo.keywords` used-when-present); `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md` (SECONDARY guidance: a page that reports an outcome gets a title and H1 stating it).

Interfaces: the CUSTOM rule becomes `types: ['CUSTOM', 'SECONDARY']`, scope All; `PAGE_TYPES` drops its manual `'SECONDARY'` and stays the same set in the same order. `inputs.offices: [{label, phone}]`: `phone` from `facts/gbp-profiles.yaml` `offices[].phone`; `label` the office's display name from its `business/locations/<name>/` record (gbp-profiles `name` is that folder slug and is never printed); an office with no display name gets its number without a label; the field is absent when gbp-profiles is absent (NATIONAL and ECOMMERCE today). Open for the plan: which locations record and field hold the display name.

State changes and consumers: `PAGE_TYPES` is read by `admin-add-business-records/scripts/business-facts.ts` (trust-file `page_types` check); the set must not change. The mapper test expecting `/careers` and `/help` SECONDARY rows to be refused is a false expectation after this change and flips with its reason. `custom-page-registration.test.ts` pins Step 4's `UNMAPPED_IA_PAGE` halt text, which stays for other unmapped types. Every SECONDARY row now maps, so an unwireframed SECONDARY route reaches prep Step 5c, whose `carry-wireframe-briefs.ts` stops with `ROUTE_STEM_MISSING` or `H1_MISSING`; that is the right owner. Step 2.6b's `CANONICAL_SOURCE_VIOLATION` reads the allowed list this leaf extends. The H1 the writer copies comes from the meta mapping via `inputs.seo.h1`; the meta-tag guidance this leaf edits is the model text that writes it.

Rebase overlap: the writers-write-the-spec-sections leaf rewrites custom-page's writing steps and adds the core-contact copy of `inputs.offices`. Whichever lands second keeps the Status pages block as a page-type constraint and one prep instruction for both unit types.

Exclusions: noindex stays with the SEO plan; no response-time field (forks/status-page-order.md Off route); core-contact's copy and read of `inputs.offices` (writers-write-the-spec-sections); which office's phone a page shows per route (place-pages chart, #710).
