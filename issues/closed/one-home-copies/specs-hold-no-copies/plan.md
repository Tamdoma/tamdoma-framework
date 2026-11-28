---
slug: specs-hold-no-copies
phase: plan.synthesis
slot: A
base: 9fc908d221a431b3377fb78eb37c9abf66d7e5f9
worktree: /home/ivan/.akrogon/worktrees/framework/specs-hold-no-copies
---

# Plan: specs-hold-no-copies

Unit specs stop carrying model-written record facts and SEO-plan text. Specs carry one pointer list (`inputs.record_paths`) and the manifest rows put those record files into `source_paths` after the voice sources, so writers and reviewers read each fact from its one home. Writers stop writing a `#` H1 line; the build reads the H1 from the SEO plan (h1-from-seo-plan, merged). Every affected client-voice-spine recording is re-recorded once under the leaf's standing grant.

## Decisions

- **D1 The pointer list key is `inputs.record_paths`.** Repo-rooted record-file paths, one list per spec, written by prep. Always written; never null. Canonical order per the D2 table. It is a path key, not a record copy, and joins `legal_source_path`, `product_record_path`, `voc.research_path` and `voice.sources` as the spec's reference keys.
- **D2 The record-file rule table.** `inputs.record_paths` per unit scope/type, resolved by prep while writing the spec. Business-folder paths are repo-rooted, deduplicated, in table order.

  | Unit | Entries after the core set |
  |---|---|
  | Any local unit (PLB/SAB), core set | `business/info.md`, then `team/overview.md`, then `locations/<office>/info.md` for every office of the business |
  | A unit whose page is about one service (`service-page`; a `geo_service`/`city_service` town page inherits its parent service) | plus `services/<service>.md`, resolved through `services/categories.md`'s file column; absent mapping or absent file, no entry |
  | `product-page` | `business/info.md`, plus `products/sample-products/<unit_id>.md` (the `product_record_path` value) |
  | `category-page` | `business/info.md`, plus `products/catalog-overview.md` |
  | `legal-page` | the core set for its scope, plus `legal/<unit_id>.md` when it exists, plus `legal/privacy-context.yaml` when it exists and parses |
  | National-scope units | untouched — see L1. The national template section of `extract-unit-specs.md` is not edited |

  `facts/gbp-profiles.yaml`, `facts/local.md` and `locations/<office>/geo-areas.md` never enter `record_paths`: they are consumed by prep-side scripts (`offices` deletion, `allocate-area-facts.ts`) and their product arrives through `inputs.area_facts`. `customers/google-reviews-by-page.md` likewise never enters: its product arrives through `inputs.reviews`.
- **D3 source_paths assembly.** `source_paths` = `inputs.voice.sources` in order, then `inputs.voc.research_path` when not null, then `inputs.record_paths` in order, deduplicated. `init-manifest.md` (the manifest-row prose at lines 114/124/134/145), `batch-lane.ts reconcile --add` (the `source_paths` construction at lines 801–812) and the repair-mode manifest join (lines 540–572, which already inherits row `source_paths` into repair units) all follow this one rule. `unit-outcomes.ts` `inputPathsOf` is **not** changed: it hashes `spec_path` and `context_paths` only, so record paths in `source_paths` never change a unit's revision — the design's accepted fact.
- **D4 `REWRITE_SOURCES_CHANGED` compares voice only.** `init-manifest.md` step 2 currently compares spec `inputs.voice.sources` against the manifest row's whole `source_paths`, which can never hold once `source_paths` gains voc and record entries. The comparison becomes: the row's first `len(inputs.voice.sources)` entries equal `inputs.voice.sources` in order. Everything else about the halt stays.
- **D5 Removed spec keys.** Prep stops writing, writer prose stops reading, and the carry scripts stop requiring every one of: `seo` (whole block incl. `h1`), `business` (incl. `usps`), `team`, `location_details`, `offices`, `support_contact`, `trust_signals`, `legal_source`, `privacy_context`, `business_address`, `contact_email`, `contact_phone`, `effective_date`, `purchase_facts`, `content_research`, `testimonials`, `first_visit_facts`, `service_facts`, `usps`, and every `product_*` copy (`product_name`, `product_category`, `product_description_brief`, `product_features`, `product_specifications`, `product_price`, `product_variants`, `usage_instructions`, `cross_sell`, `review_guidance`, `schema_hints`), `comparison_criteria`, `category_description_points`, `solution_fit`, `industry_challenges`. Kept: `inputs.area_facts` and `inputs.reviews` (script-carried verbatim rows), `internal_links`, `sections` and `sections.<id>.brief`, `page_brief`, `sibling_place`, `target_word_count`, `office_type`, `primary_service`/`primary_location` (IA display labels), `voice`, `voc`, `legal_source_path`, `product_record_path`, the new `record_paths`, and the new `privacy_context_path` (D7). `keywords` goes with the `seo` block. `content_research` is dropped outright, not replaced by a path key: no recorded fixture ever carries it non-null and no writer prose reads it.
- **D6 No `#` H1 on writer pages.** Writer-brief § 4 hero rule loses its `inputs.seo.h1` H1 line; the hero opens on the hook/display line. Writer-brief § 7 drops the "single H1" mention. `carry-wireframe-briefs.ts` stops writing `inputs.seo.h1` but keeps the meta-mapping H1 row check (`H1_MISSING`) and keeps writing `inputs.sections`/`page_brief`/lock links; `--meta-mapping` stays for that check. `check-writing-pages.ts` loses `heroH1Issues`, the `h1` extraction in `readSpec`, the `h1` parameter on `structureIssues` and the `seo` type field — a page with no `#` anywhere is structurally clean. `contracts.md` loses "Hero H1 canonical source", the `seo` input requirements and the `seo.h1` lines in every unit template. Prep Step 2.5 stops building the meta-mapping seo lookup entirely (nothing consumes it once `seo` is gone); the meta-mapping file remains a prep input only for the carry script's H1 row check.
- **D7 Legal pages read the record, not the copy.** `legal_source` and `privacy_context` copies go. `legal_source_path` stays as an inputs key; when set it is one `record_paths` entry and the writer writes the file at that path byte-identical where the spec-held copy used to go. `privacy_context` becomes a path key `inputs.privacy_context_path` (the record at `legal/privacy-context.yaml`), also in `record_paths` when present; the writer and reviewer read jurisdiction facts from the file. `LEGAL_SOURCE_EMPTY` stays as the prep admission halt with both path keys omitted. `business_address`/`contact_email`/`effective_date`/`contact_phone` copies are gone: legal units read `business/info.md` (core set) for them.
- **D8 `trust_signals` and `support_contact` are copies and go.** The commerce template (`extract-unit-specs.md` lines 700–701) and `commerce-functional.md` hold them as values, not references (`trust_signals: null` in the granite-run recordings, `[t1]` placeholders in templates). The template rows and the `(used when present)` lines are deleted; no path keys replace them. The trust-signals source files, when a business has them, are record files prep may add to a commerce unit's `record_paths` per the D2 table's product/category rows only — no new mechanism.
- **D9 Review lane reads records and drops rules 10–11's spec-key forms.** `lanes/website.md`: the Facts line and `## Input` section stop listing `inputs.purchase_facts` among spec-read facts; record facts are read from the business-folder records, which the review already reads under `business_data_path` plus each unit's `source_paths`. Rule 10 is re-keyed: compare every `state: known` purchase-facts entry in the **product record at `inputs.product_record_path`** against the visible copy; the `## Edits` source cites that record path. Rule 11 (hero H1 equals `inputs.seo.h1`) is deleted outright. Rule 4's not-repeat-defect sentence keeps the purchase-fact exemption, re-keyed to the record. Rule 9's citation of "unit spec fact fields" narrows to the surviving script-carried fields.
- **D10 `check-purchase-facts.ts` is deleted.** Script, its test file `capture-purchase-facts.test.ts`, its Step 5e/Step 2.9 mentions in `extract-unit-specs.md`, and the `PURCHASE_FACT_MISMATCH`/precedence pins in `repair-rule-text.test.ts` (criterion 10) — those pins are rewritten to whatever precedence surface survives (the review lane's rule-10 re-keying). `PRODUCT_RECORD_MISSING` admission stays exactly as-is.
- **D11 `write-batch` reads and work contract.** `batch.reads` becomes `create: [spec_path, source_paths]`, `review: [spec_path, path, source_paths]`, `repair: [spec_path, path, source_paths]` — repair gains `source_paths` because a repair worker must read the same records the create worker read, and batch-lane already joins row `source_paths` into repair units. `## Work` gains one line: the record files in `source_paths` are inputs to read, not facts already in hand. No other write-batch mechanics change.
- **D12 Targeted repair routes.** `violations.md` and `missing-sections.md` keep their input shapes (they already read the spec and the artifact). They gain one line: `source_paths` on the work item, when present, are readable records. No new inputs.
- **D13 Driver fixes.** `capture-website.ts` `plantRepeat` stops reading `sourceSpec.inputs.seo.title`; the exclusion title comes from the rewrite case's own `inputs/rewrite/meta-mapping.md` row for the plant source route (the SEO plan is the one home for that title). No other driver reads a removed spec key (verified by grep across all four capture scripts: the only `inputs.*` spec reads are `inputs.seo.title` here and the product-record reads in the ecommerce verdict, which read records, not specs).
- **D14 Re-record cascade order.** Strict order, each through `akrogon run-check`: happy → spec-sections → unique-pages → no-voc → no-voc-approved → stop → neutral → rebuild `inputs/refine/` + `inputs/repair/` from the new happy outputs → refine+repair (one launch) → review/website → verify/website → rewrite → ecommerce good → missing-record → missing-fact → omit-fact → contradict-fact → equivalent-fact → local recording → local sab-recording. The freshness ordering constraint (review/verify/refine/repair no earlier than happy) is satisfied; spec-sections/unique-pages/ecommerce/local embed no happy content and may sit anywhere after the prose edits land, but this fixed order keeps one story. `ecommerce --fixture broken` has no session and is not re-recorded.
- **D15 scope boundary at national.** Edits to `extract-unit-specs.md` cover the website/local/ecommerce/legal paths and the shared templates those flows use. The national spec template subsection is left byte-identical — `capture-national` is a design exclusion and national unit prose is not re-recorded, so the national template keeps its `business`/`team`/`usps` shape as legacy documentation of an unmigrated lane.
- **D16 plan-time criterion tests.** `.claude/hooks/tests/spec-record-pointers.test.ts` (committed at `e46a9fc304`, before product code) carries the mechanical contract: no forbidden keys in re-recorded specs, exact `record_paths` rule-table lists for the happy units, exact `source_paths` assembly, no `#` H1 on recorded pages, ecommerce pointer shape, prose pins (batch.reads repair, contracts.md, writer-brief, lanes/website.md, extract-unit-specs.md), and no `inputs.seo` read in `check-writing-pages.ts`. The detailed recorded-shape assertions live in the existing replay suites, which implementation updates in lockstep (U3).

## Open-for-the-plan answers (design's three questions)

1. **Which record files each unit type needs:** the D2 table. Derived from the prep copy behavior being deleted: `team/overview.md` fed `inputs.team` on every local unit; `business/info.md` fed `inputs.business`; the office `info.md` fed `location_details`/`offices` phones; the service file fed service-page fact sections; product records fed `purchase_facts` and `product_*`; legal files fed legal copies. Nothing beyond what the copies prove is added — a page typeset about the practice itself (homepage, contact, hubs, first-visit) gets the core set only. Facts a page needs beyond its records are an upstream record-assignment defect, not a spec-copy reason.
2. **The pointer list's key name:** `inputs.record_paths` (D1).
3. **`trust_signals` references or copies:** copies — removed outright (D8).

## Read first

- `issues/open/one-home-copies/specs-hold-no-copies/brief.md`, `design.md` (this leaf)
- `issues/open/one-home-copies/h1-from-seo-plan/plan.md` (merged dependency: build-side H1 reading)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (the prep doc — bulk of the edit)
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` (source_paths rows, REWRITE_SOURCES_CHANGED)
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 540–572 (repair join), 780–855 (reconcile --add)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`inputPathsOf` — unchanged, but read it before touching anything nearby)
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `carry-page-reviews.ts`, `check-purchase-facts.ts` (deleted)
- `.claude/skills/write-content/subroutines/units/*.md` (17 unit files)
- `.claude/skills/write-content/libraries/writer-brief.md` §§ 1–8
- `.claude/skills/write-content/kit/contracts.md`, `kit/quickref.md`
- `.claude/skills/write-batch/SKILL.md` (`batch.reads`, Turn 1, `## Work`)
- `.claude/skills/write-content/subroutines/targeted/violations.md`, `missing-sections.md`
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`
- `.claude/skills/test-verify/scripts/check-writing-pages.ts`, `find-repeated-passages.ts` (unchanged, but confirm no spec-key reads)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`plantRepeat`, D13), `capture-local.ts`, `capture-review.ts`, `capture-verify.ts`, and the four READMEs
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` (shared replay helpers)
- `learnings/LESSONS.md` — the defect-plant lesson (a plant must target structure another artifact asserts) and the authoring-surface grep lesson

## Interfaces

- `hook-state-tracking.ts` `buildDeclaredOutputAuthority` already derives `read_business_paths` from work items' `source_paths` and `pretool-read.ts` already admits listed business files and blocks unlisted ones (proof in readiness.yaml). No hook change — the mechanism this leaf feeds already exists; the leaf's job is to make `source_paths` carry the record paths.
- `batch-lane.ts` repair-mode manifest join already copies row `source_paths` into repair units. Interface exists; the leaf extends what `source_paths` contains.
- `parseMetaMapping`/`normalizeRouteKey` (`_shared/libraries/meta-slice/meta-mapping.js`) — already consumed by `carry-wireframe-briefs.ts`; the rewrite-case driver reads the same library for the D13 title exclusion.

## Waves

### Wave 1

**U1 — prep machinery and scripts.**
Owns: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `.claude/skills/write-content/subroutines/prep/init-manifest.md`, `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`, `.claude/skills/write-content/scripts/check-purchase-facts.ts` (deletion), `.claude/skills/_shared/scripts/batch-lane.ts`.
Edits: Steps 2/2.5/2.8/2.9 and the spec templates drop the D5 keys; Step 2 gains the `inputs.record_paths` construction per the D2 table; Step 2.6b's allowed-fields list drops the removed keys and adds `record_paths`; Step 2.8 legal copies become the D7 path keys; the ecommerce template drops the D8 commerce keys; national subsection untouched (D15). `init-manifest.md`: `source_paths` rows per D3, `REWRITE_SOURCES_CHANGED` per D4. `carry-wireframe-briefs.ts` stops writing `inputs.seo.h1` per D6 (keeps `H1_MISSING`). `batch-lane.ts` reconcile `--add` appends record paths after voice+research per D3. `check-purchase-facts.ts` deleted per D10.
Depends on: nothing. Shares `extract-unit-specs.md` commerce-functional overlap with U2 — see ownership note below.

**U2 — writer-side prose.**
Owns: `.claude/skills/write-content/subroutines/units/*.md` (all 17), `.claude/skills/write-content/libraries/writer-brief.md`, `.claude/skills/write-content/kit/contracts.md`, `.claude/skills/write-content/kit/quickref.md`, `.claude/skills/write-batch/SKILL.md`, `.claude/skills/write-content/subroutines/targeted/violations.md`, `.claude/skills/write-content/subroutines/targeted/missing-sections.md`, `.claude/skills/write-content/subroutines/units/commerce-functional.md`.
Edits: unit files' Allowed/Forbidden Reads tables move record files into the readable set via `source_paths` (`meta-mapping.md` forbidden-read rationale rewritten: nothing is extracted into specs anymore — the table now reads that spec keys are pointers and records come through `source_paths`); input lists drop D5 keys and document `record_paths`; writer-brief § 4 hero loses the H1 line (D6), § 5 record definition re-keys to surviving fields plus `source_paths` files, § 7 drops the single-H1 mention, legal verbatim references the file at `legal_source_path`; contracts.md drops the D6/D7 surfaces; write-batch `batch.reads` + `## Work` per D11; targeted routes per D12.
Depends on: nothing at edit time, but consistency with U1's key names is mandatory — D1/D2/D5/D7 names in this plan are the contract; both units implement against the plan text, not against each other.

**U3 — checker, review lane, drivers, replay tests.**
Owns: `.claude/skills/test-verify/scripts/check-writing-pages.ts`, `.claude/hooks/tests/check-writing-pages.test.ts`, `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `.claude/hooks/tests/repair-rule-text.test.ts`, `.claude/hooks/tests/capture-purchase-facts.test.ts` (deletion), `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (D13), `capture-local.ts`, `capture-review.ts`, `capture-verify.ts` (verify-only confirmation), the fixture READMEs, `.claude/hooks/tests/client-voice-spine.test.ts`, `.claude/hooks/tests/website-rewrite.test.ts`, `.claude/hooks/tests/website-writer-voice.test.ts`, `.claude/hooks/tests/website-writer-context.test.ts`, `.claude/hooks/tests/capture-ecommerce.test.ts`, `.claude/hooks/tests/capture-local-staging.test.ts`, `.claude/hooks/tests/ia-spine.test.ts` (`expectCarriedSpec` call sites), `.claude/hooks/tests/family-membership-spine.test.ts` (same), `.claude/hooks/tests/business-read-guard.test.ts` (extension, below).
Edits: D6 checker surgery + its test file's hero-H1 cases inverted; D9 lane edits; D10 pins; D13 driver; replay-test rewrites in lockstep with the re-recorded shapes (source_paths equality assertions gain the record paths; `expectCarriedSpec` drops the H1 argument; `WEB_UNDECLARED` flips to declared for `business/info.md` with a new undeclared control — `facts/pricing.md` shape per business-read-guard).
Depends on: nothing at edit time. The recording-shape rewrites land in the same commits as U4's re-records (see U4 boundary note).
Shared test resource with U4: the client-voice-spine fixture tree (U3 edits drivers+tests; U4 overwrites recordings). Disjoint file sets — U3 never writes `<case>/` recording content, U4 never edits drivers or tests.

Wave 1 ownership note: U1 and U2 both reference commerce keys in `extract-unit-specs.md`/`commerce-functional.md` — U1 owns the prep doc, U2 owns `commerce-functional.md` and the unit files. No file is shared. U1/U2/U3 have disjoint owned paths, no shared live resource, and no interdependency beyond the plan-fixed key names, so wave 1 holds all three.

### Wave 2

**U4 — the re-record cascade.**
Owns: every `<case>/` recording folder under `.claude/hooks/tests/fixtures/client-voice-spine/` (website happy/stop/neutral/no-voc/no-voc-approved/refine/repair/rewrite/spec-sections/unique-pages, ecommerce good/missing-record/missing-fact/omit-fact/contradict-fact/equivalent-fact, review/website, verify/website, local recording + sab-recording), plus `website/inputs/refine/` and `website/inputs/repair/` (rebuilt from new happy outputs).
Runs the D14 cascade in strict order, one `akrogon run-check` launch per case, count line in `implementation/report.md` before each launch. After each case lands, the U3-updated replay tests for that case must pass before the next case starts — a red replay means the recording or the test rewrite is wrong and the cascade stops there (restart boundary).
Depends on: U1+U2+U3 landed (the model-facing inputs ARE their output).
Serial-solo note: wave 2 holds exactly one unit; implement-issue's rule applies at the implement phase, not here.

## Docs

Agent docs edited in place are the owned files of U1–U3 — no separate doc step. Human-facing docs: none (`extract-unit-specs.md` frontmatter description line and the fixture README recapture lists are updated inside their owning units). One line per affected doc is in the unit ownership lists above.

## Verification

### Criterion 1: specs hold pointers, not copies (mechanical)

- **Boundary:** the re-recorded unit specs and manifests in the fixture tree.
- **Before:** specs carry `inputs.seo`/`business`/`team`/`location_details`/`purchase_facts` copies; `source_paths` is `[voice, voc]`; pages carry `#` H1s.
- **After:** no forbidden key anywhere in any re-recorded spec; `inputs.record_paths` exact per the D2 table; `source_paths` = voice + voc + record_paths; no `#` on any page.
- **Catches:** prep writing any copy key; the assembly rule regressing in init-manifest or reconcile; a writer re-adding the H1.
- **Test/command:** `.claude/hooks/tests/spec-record-pointers.test.ts` groups 1–4 — `bun test ./.claude/hooks/tests/spec-record-pointers.test.ts` (seconds). Red at plan time: `check-sr-c1-red-1795627048308-2695198.log` (0 pass / 13 fail — the file's 13 tests all fail on the copied-keys recordings, missing `record_paths`, spec-held purchase facts, H1-bearing pages, and the unedited prose).
- **Rerun trigger:** any edit to prep key emission, source_paths assembly, writer H1 behavior, or a re-record.
- **Decision-condition cases:** D3's assembly order condition (record paths after voc, never before) is proven by exact-array equality — order violations fail by construction, no separate case needed (traced: one expression builds the array in each of the three assembly sites, and the test compares exact arrays). D2's "absent service-file mapping means no entry" condition is reachable only with a broken fixture — the ecommerce broken-fixture gate test already halts pre-launch; a plant there would be invisible (lesson 2026-11-01), so no case: traced reason — prep never reads `record_paths` back; the list is write-only provenance consumed as reads, so a wrong entry is caught by the writer reading it or the read guard, not by a count.

### Criterion 2: writer-side prose and checker match the contract (mechanical)

- **Boundary:** the prose files and `check-writing-pages.ts` at HEAD.
- **Before:** batch.reads repair lacks source_paths; contracts.md teaches `inputs.seo.h1` as canonical; writer-brief § 4 writes the H1; lanes/website.md rules 10–11 key off spec copies; extract-unit-specs.md names `check-purchase-facts`; the checker compares H1s.
- **After:** every pin in spec-record-pointers group 5–6 holds.
- **Catches:** a re-recorded world where the prose still teaches copies (the lesson-2026-09-14 failure mode: authors keep teaching the blocked form).
- **Command:** same test file, groups 5–6. Red in the same log.
- **Size:** seconds. **Rerun trigger:** any edit to those files.
- **Decision-condition cases:** D9's rule-10 re-keying condition (the review must read purchase facts from the record, not the spec) is a model-facing prose condition — its case is the ecommerce re-records themselves: omit-fact/contradict-fact/equivalent-fact reviews only behave correctly if the reviewer reads the record (criterion 4's record check). D6's checker condition (no finding on a `#`-less page AND no finding demanded for a mismatch) is covered in `check-writing-pages.test.ts`: implementation rewrites the hero-H1 cases (lines 112–175) into absence cases — a page with no `#` returns zero structure findings, and a hero `#` line that matches nothing returns zero too. A deliberate-break case (a checker that still demands H1 equality) fails those tests by construction — the red form at planning is impossible because the violation cannot exist pre-change (today equality is the correct behavior); the behavior red is the group-6 source pin failing in the plan-time log.

### Criterion 3: the read guard covers the new reality (functional)

- **Boundary:** `pretool-read.ts` + `hook-state-tracking.ts` in a temp root (existing `business-read-guard.test.ts` harness) plus the client-voice-spine stage-3 batch test.
- **Before:** `WEB_UNDECLARED` = `business/info.md` (undeclared, blocked). After: `business/info.md` is declared for every happy unit — the stage-3 pretool-read test flips it to the allowed list, and a still-undeclared business file (`facts/pricing.md` or another file no unit's record_paths names) takes the blocked role.
- **Catches:** source_paths gaining record paths but the guard not seeing them, or the repair-item join dropping them.
- **Command:** `bun test ./.claude/hooks/tests/business-read-guard.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts` (minutes; the heavy file runs whole).
- **Extension to business-read-guard.test.ts:** one new case — a work item whose `source_paths` include a record path deep in the business tree (e.g. `locations/summit/info.md`) admits that read and blocks its sibling (`locations/summit/geo-areas.md`, deliberately never in record_paths per D2). This is the D2 negative condition case: geo-areas never enters record_paths, and the test would fail if it did — shown red at implementation time by the natural state (the test is new behavior). **Traced reason it cannot silently break:** the guard reads only `source_paths`; a record path missing from source_paths is a blocked read the writer hits loudly (exit 2), not a silent wrong.
- **Size:** minutes. **Rerun trigger:** hook or batch-lane edits.

### Criterion 4: the model-facing chain re-recorded and replaying (record + replay)

- **Model stages:** write-content prep, write-batch slot workers, write-review-copy (website lane), test-verify content-writing-verify, mockup-refine writer sync, apply-change repair — exactly the stages whose model-facing inputs this leaf edits.
- **Model-facing inputs:** the write-content prep docs and unit files, writer-brief, contracts/quickref, write-batch SKILL, lanes/website.md, targeted repair routes — i.e., U1+U2 outputs — plus the unchanged fixture inputs.
- **Recordings:** the D14 cascade list.
- **Replay consumers:** `client-voice-spine.test.ts`, `website-rewrite.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts` (prose pins), `capture-ecommerce.test.ts`, `capture-local-staging.test.ts`, plus `spec-record-pointers.test.ts`.
- **Record check (function only):** per case, meta.json holds the session labels, exit shapes, and the case-specific assertions already in the replay suites, updated for the new shapes.
- **Model-choice reading:** whether the writer weaves record facts well, whether the reviewer judges fact coverage correctly, and whether the ecommerce reviews insert/correct/omit purchase facts aptly are model choices — no test holds expected copy text. The reviewing seat reads: `website/happy/artifacts/.../pages/hollow-brook/*.md` against `business/` records, the `review/website` edit log, and `ecommerce/*/review/` diffs. What stays unproven: judgment quality beyond the fixture businesses.
- **Commands:** each recorder `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-<x>.ts --case <case>` through `akrogon run-check --name rec-specs-<case> -- <recorder>`. Replay: `bun test` on the consumer files above.
- **Size:** minutes per website case (happy ~10), ~30 for local recording; the cascade is hours wall-clock. Cost basis: the last happy record cost ~$2; 46 planned sessions.
- **Rerun trigger:** edits to any model-facing input file of the re-recorded stages, or the model pins.
- **Restart boundaries:** per case in D14 order — a failed case reruns from that case onward, plus refine/repair inputs rebuild if happy reruns.
- **Decision-condition cases:** the freshness condition (review/verify/refine/repair recordings no older than happy's) is structural in the fixed D14 order — the violation cannot exist when the order is followed, and implement's report.md count lines show the order (traced). The rebuild condition (refine inputs reflect the NEW happy homepage) is proven by the existing refine/repair replay assertions (`website-writer-voice.test.ts` approved-literal tests re-assert the new literals after re-record — implementation updates the expected literals from the new recording, and staleness fails them by construction).

### Criterion 5: whole-leaf checks stay green

- `bun run hooks:typecheck` (seconds) and `bun test` over the replay consumer files (minutes) — the exact file set in criterion 4 plus `spec-record-pointers.test.ts`, `check-writing-pages.test.ts`, `business-read-guard.test.ts`, `repair-rule-text.test.ts`, `batch-lane-*.test.ts` (reconcile/fixtures — confirm they pass unchanged or update if they pin source_paths assembly), `ia-spine.test.ts` and `family-membership-spine.test.ts` (the `expectCarriedSpec` and stage-8 pins). No whole-suite requirement beyond the brief.

## Grant and count lines

- **Grant:** readiness.yaml `grants[0]` (standing, 2026-11-23, "3b: every money or usage limit, no operator approval"): client-voice-spine recaptures through `akrogon run-check`, `claude -p` sessions launched by the capture-*.ts scripts, logged-in claude harness account on this machine, fixture businesses only, bounds none.
- **Budget sizing:** longest green capture-class run in `issues/timings.jsonl` is the local recording at 30.5 min (`local-recording-tie-rerecord :: capture-local-2/3/4`, 25.8–30.5 min). Ceiling per case launch: **62 minutes** (≥ 2× the longest green run of the same kind). Sessions: **46 planned** (happy 3, spec-sections 3, unique-pages 3, no-voc 1, no-voc-approved 1, stop 1, neutral 1, refine+repair 3, review/website 2, verify/website 1, rewrite 5, ecommerce 3+1+1+3+3+3=14, local 7+2=9 — implement recounts against each case's existing meta.json before launching and records the planned number; ceiling **46 + 9 spare = 55**). A session count past the ceiling or a case run past 62 minutes is a stop-and-report in `implementation/report.md`, not a red merge.
- **Planned case count:** 19 capture launches (refine+repair is one launch).
- Implement writes one count line per launch in `implementation/report.md` before each launch: `grants[0] client-voice-spine recaptures, case <name>, sessions planned <n>/<running total>`, and completes it after.
- Planning made one local (unpaid) test run: `sr-c1-red`. No paid launch.

## Limitations

- **L1:** national-scope units keep the copy contract. The national template in `extract-unit-specs.md` is unmigrated legacy text; a national prep run would produce copy-carrying specs a partially-migrated writer prose may mishandle. `capture-national` is excluded by the design; the migration of national is future work.
- **L2:** the Buffalo client repo signpost (design exclusion 6a) is untouched; nothing in this leaf runs against it.
- **L3:** reading several small record files per unit costs more input tokens than reading one compiled spec. Accepted by the seed decision (fewer artifacts beat fewer tokens); no measurement is planned.
- **L4:** `inputs.reviews`/`area_facts` remain verbatim row copies in specs (script-carried, per the brief). The one-home ideal is only fully realized for model-written facts.
- **L5:** the ecommerce `--fixture broken` gate case is not re-recorded (no sessions, no model-facing input).

## Notes for review

- **Brief vs fork conflict adjudicated:** the spec-copies fork text says script-carried blocks with a literal source "stay (`area_facts`, `reviews`, `purchase_facts`, `offices`)" while the brief removes `purchase_facts` and `offices` and deletes `check-purchase-facts.ts`. The brief is the leaf's authoritative finer-grained scope (it post-dates the fork and names the deletion explicitly), so `purchase_facts`/`offices` go. Recorded here per the conflict rule.
- `h1-from-seo-plan` is merged at the base; its build-side H1 reading is what makes D6 safe.
- The plan-time test file is committed at `e46a9fc304` before any product code, red log `implementation/check-sr-c1-red-1795627048308-2695198.log` (0 pass / 13 fail).
- Serial-solo: wave 2 is one unit; whether implement-issue runs workers or serial-solo is its own ruling by wave shape (wave 1 holds 3).

## Implementation notes

- **2026-11-26 check.fix F1 (D3–D4).** Refresh the selected writer manifest rows from their re-specced voice, VoC and record pointers before publishing the rewrite handoffs. Persist the same paths for repair. Keep the voice-prefix halt, unchanged sibling rows and their current outcomes. Reuse the reconcile source assembly and outcome transfer when the manifest request ID changes. Prove with the real rewrite and create CLIs in `batch-lane-rewrite.test.ts`.
- **2026-11-26 check.fix F2 (D2).** Buying guides and comparisons append the existing product record for each linked PRODUCT route in link order, using Step 4's mapped unit ID. Deduplicate and do not add unlinked products. Reuse prep's mandatory wireframe carry step on these two types so the record pointers can be proven offline by its real CLI in `recording-driver-inputs.test.ts`; no new paid capture or fact copies. Existing recording cases do not enter this branch.

- **2026-11-25 wave regrouping (serial-solo).** At implement start A applied the worker-protocol wave rule to the final plan's four units: U3's replay-test rewrites pin the final prose of U1/U2's docs (`website-writer-context.test.ts` quote-pins `extract-unit-specs.md` steps, `contracts.md`, `writer-brief`), so U3's prerequisite is U1+U2 landed and it cannot share their wave; U4 re-records into the fixture tree U3's replay tests read (shared test resource) and consumes every earlier unit's output, so it sits alone in the last wave. U1 and U2 both drive the in-flight shape of the writer contract the other's files must describe — `contracts.md`'s input lists (U2) and `extract-unit-specs.md`'s templates (U1) are two halves of one spec-key contract; editing them in parallel worktrees with no shared intermediate state would double-write the same key lists, and the wave rule counts the contract surface as a shared test resource since both are pinned by the same `spec-record-pointers` prose tests. Every wave therefore holds exactly one unit: the run is serial-solo under the implement-issue rule, A implements with no workers, and `subagent_spawn` being unavailable in this seat (`devin/swe-2-1-max` not in the worker registry) changes nothing about the grouping.
- **2026-11-25 model-choice readings** (plan-issue model-choice reading; no cases hold expected values for these): writer coverage quality, reviewer fact-coverage judgment, ecommerce purchase-fact edit aptness — see criterion 4's reading. The function checks (meta.json shape, exit codes, recorded-file presence, key absence, path equality) stay as planned.

- **2026-11-25 resumption budget.** The operator reopened implement after the 55-session stop. Under readiness.yaml grants[0] and the lifecycle count/spend rule, the cumulative ceiling for the resumed D14 local and SAB captures is 64: 55 already used, 7 local, 2 SAB. The original 62-minute case limit and all account, target, and fixture restrictions remain unchanged.

- **2026-11-26 local retry budget.** Ceiling 65 total (56 spent after one local S1 session crossed midnight, plus the 7-session retry and 2-session SAB). The worktree fix keeps the handoff log path across midnight, proven free before the retry.

- **2026-11-26 SAB resumption budget.** The operator reopened implement after the 65-session stop. Under readiness.yaml grants[0] and the lifecycle count/spend rule, resume D14 with a cumulative ceiling of 67: 65 already used plus two SAB sessions. Keep the 62-minute case limit and the existing account, target and fixture scope.

- **2026-11-26 SAB fixture-seed retry budget.** Under the standing grant and lifecycle count/spend rule, set the cumulative ceiling to 69 (67 spent, two for one SAB retry). The retained transcript identifies the distinct Step 5d fixture failure, reproduced and cleared without paid sessions before retrying. The account, fixture scope, and 62-minute case limit are unchanged.

- **2026-11-26 criterion 3 proof.** Exercise a real `reconcile --add` dispatch and a real `write-batch` repair dispatch at PreToolUse, each allowing its declared record and refusing an existing sibling, as brief done-criterion 3 requires. Extend the existing batch-lane reconcile fixture and read-hook harness.
- **2026-11-26 check.fix F4 (D3–D4, brief criterion 2).** Treat a changed rewrite source list as an inventory transition and advance the same generation that reconcile uses. An unchanged list still leaves the manifest identity and bytes alone. Use the real rewrite and create CLIs to remove and restore the selected page's record, with a new sibling completion recorded in between. Only the selected page remains pending after restoration. No changes to revision inputs, outcomes transfer, or fixture recordings.
- **2026-11-26 check.fix F8 (D11, brief criterion 3).** Replay the historical gate receipt with an explicit empty source list only in its materialized scratch manifest. Bind this adaptation to the known historical source-free seed, not to missing declarations in live repairs or other receipts. Preserve the raw receipt, its provenance and the recorded repairs envelope. The existing real-CLI replay tests in `gate-receipts-live-replay.test.ts` provide the red/green check, including when the original Git object is absent.
- **2026-11-26 rebase follow-up to F6 (D11).** Main at `93b904c256` adds a source-free DONE sidecar dispatch case. Its existing success assertion now trips the required repair-read declaration (`batch-missing-read` for `sidecar1`). Add the explicit empty list to that synthetic input only and keep the assertions. Reuse the eight affected land suites as proof.
