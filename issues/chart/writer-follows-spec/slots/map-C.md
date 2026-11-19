# Opening map: writer-follows-spec, slot C

## 1. Material forks still open

1. **#720 Record format for `customers/google-reviews-by-page.md`** (consumer evidence: Buffalo `customers/google-reviews-by-page.md`, 520 lines / 185 KB, 2026-11-11; `admin-add-business-records/SKILL.md` Step 2, 2026-11-19).
   - **F1a (pick):** Keep path `customers/google-reviews-by-page.md` (matching Lock `#720`) with a strict structured markdown format (parallel to `facts/local.md` parsed by `check-local-facts.ts`): explicit target sections/entries (route or semantic `{office, area, service}`), verbatim quote fields, and an explicit `## Exclusions` / `Do not quote` section, parsed deterministically by a prep slicer script into `inputs.reviews[]`.
   - **F1b:** Leave `customers/google-reviews-by-page.md` free-form prose and let the prep LLM slice it during `extract-unit-specs`.
   - **F1c:** Move to a new `facts/reviews-by-page.yaml` checked by `check-business-facts.ts`.
   - *Reason & cost:* F1a keeps verbatim quotes byte-exact (required by `writer-brief.md` § 2), keeps 185 KB out of worker context, and honors Lock `#720`'s exact filename; F1b risks LLM paraphrasing/truncation across 131 specs; F1c contradicts Lock `#720`'s path. Cost of F1a: ad-hoc prose files like Buffalo's 2026-11-11 file need one-time formatting to the declared layout at consumer upgrade.

2. **#720 Page-label-to-route resolution & unmatched targets** (Buffalo `google-reviews-by-page.md:6` labels Buffalo office `/locations/buffalo-ny/` from 2026-11-11 before IA `#704` merged it onto `/` on 2026-11-18; geo/service labels carry no URL).
   - **F2a (pick):** Two-phase deterministic resolution in prep: match explicit `/route` keys against `page-plan.yaml` routes first, else resolve semantic selectors (`office`, `area`, `service`) against `page-plan.yaml` (`offices[].office`, `office`, `area`, `services`, `pages`). Halt loud (`REVIEW_ROUTE_UNMATCHED`) on any target matching zero planned routes; unassigned planned pages get `inputs.reviews: []` (missing stays missing per Signpost 2a); `Pool` buckets stay unassigned unless explicitly bound.
   - **F2b:** Route-only keys matching `page-plan.yaml` routes verbatim; halt on any unmatched route.
   - **F2c:** Best-effort LLM mapping that silently skips unmatched labels and falls back to `Pool` rows or `customers/testimonials.md`.
   - *Reason & cost:* F2a solves the lifecycle mismatch (`admin-add-business-records` runs before `arch-create-ia`) while catching stale routes like `/locations/buffalo-ny/` loudly; F2b forces rewriting records whenever IA merges routes; F2c causes silent drops and duplicate sibling quotes. Cost of F2a: small selector-resolution helper in the slicer.

3. **#720 Delivery path to writers & isolation from `voc/research.md`** (`write-batch/SKILL.md:73`, `write-content/SKILL.md:245`, `_shared/business-data-discovery.md:32`, 2026-11-19).
   - **F3a (pick):** Embed each page's assigned reviews in its unit spec as `inputs.reviews[]` (parallel to `inputs.area_facts[]`, allowlisted in `extract-unit-specs.md` Step 2.6b, never in `source_paths`). Add one rule in `writer-brief.md` § 2: quote client reviews verbatim from `inputs.reviews` only, never from `voc/research.md` (which mixes competitor/market quotes); when `inputs.reviews` is `[]`, invent/borrow nothing and note under Open. When `google-reviews-by-page.md` exists, do not fall back to `customers/testimonials.md` for unassigned pages; when absent, keep existing `testimonials.md` behavior.
   - **F3b:** Pass `customers/google-reviews-by-page.md` in `source_paths` to `write-batch`.
   - **F3c:** Emit 131 sidecar markdown files under `unit-specs/reviews/` and pass via `source_paths`.
   - *Reason & cost:* F3b blows worker context (185 KB) and exposes sibling/excluded reviews; F3c adds file/manifest churn for no gain. Cost of F3a: modest unit-spec size growth (3-12 quotes/unit).

4. **#718 + #721 interaction in `custom-page.md` Step 4 & `inputs.seo.keywords`** (`custom-page.md:133,159-181`, Lock `#718`, Lock `#721` D1/D4/D7, 2026-11-19).
   - **F4a (pick):** Place `#718`'s Status pages block under `#721` D4's `### Step 4: Write the Page` as a page-type constraint explicitly specifying the minimal hero form (H1 + outcome/next step, no hook or sales copy — overriding D1's default hook/CTA lines even when the section id is `hero`), and drop `inputs.seo.keywords` from `custom-page.md:133`'s Required fields check (matching `#721` D7) so no-keyword `SECONDARY` status pages (`/thank-you`, `/form-error`, `/404`) do not fail Step 1.
   - **F4b:** Add the Status pages block verbatim without clarifying hero precedence or relaxing `inputs.seo.keywords` in `#718`.
   - *Reason & cost:* Without F4a, `#718` ("no hook, no sales copy") conflicts with `#721` D1's fixed hero form on non-`hero-minimal` status pages, and `#718` breaks standalone on empty/absent `seo.keywords` (`INTAKE.md:71`). Zero extra cost.

5. **#721 G1 `check-writing-pages.ts` H1 comparison vs existing fixtures** (`check-writing-pages.ts:45,276,314-326`, 2026-11-17; `fixtures/check-writing-pages/{lbw,nbw,ecom}/unit-specs/*.yaml`; `check-writing-pages.test.ts:105`).
   - **F5a (pick):** Match `^hero(-|$)` in `structureIssues`; whenever a spec includes a `^hero(-|$)` section, require non-empty `inputs.seo.h1` in `readSpec` (fail-loud per Signpost 7a) and fail `structure` if the hero `# H1` differs from `inputs.seo.h1` verbatim. Leave pages with no `^hero(-|$)` section (`#617` ecommerce) unflagged. Update the 3 synthetic `fixtures/check-writing-pages/` specs to carry `seo.h1` and update `check-writing-pages.test.ts:105` (which currently mutates `# Teeth Cleaning in Summit, NJ` to `# Services Teeth Cleaning` without updating the spec).
   - **F5b:** Compare against `inputs.seo.h1` only when present in the spec, skipping when omitted.
   - *Reason & cost:* F5b silently misses missing `seo.h1` in production; F5a enforces the contract loudly and fixes 3 tiny synthetic specs (not recordings). Note: `client-voice-spine/website/happy` unit specs already carry exact matching `seo.h1` (`2026-11-19` check).

6. **#721 second-order worker output budget (`signposts.md:17`)** (`write-content/SKILL.md:108`, `extract-unit-specs.md` Step 8.2, `batch-size-fit.test.ts:308`, Buffalo `bed-bugs.yaml`: 16 sections, 1,830 summed `word_ceiling` words).
   - **F6a (pick):** Keep `#721` strictly to its locked edits, and add a small Step 8.2 batch-packing rule (separate leaf or follow-up) capping each `write-batch` batch by section count / summed `word_ceiling` (e.g., max 8 units AND max ~48 sections or ~6,000 summed `word_ceiling` words) alongside `units_per_agent_per_round: 8`.
   - **F6b:** Reduce flat `units_per_agent_per_round` from 8 to 3-4 for all pages.
   - **F6c:** Leave unchanged until a live batch truncates.
   - *Reason & cost:* `batch-lane.ts fit` checks input prompt pages only (`batch-size-fit.test.ts:308`), never Turn-2 output tokens (`write-batch/SKILL.md:71`); 8 × 16-section pages = ~128 sections / ~14.6k words in one Write turn. F6a keeps 2-section legal/status pages at 8/batch while shrinking dense service pages to ~3/batch. Cost: ~2.5x batch dispatches on dense local sites (still parallelized by `parallel_max: 5`).

7. **Lock findings (concrete facts verified against HEAD `2026-11-19`):**
   - `#721` Done-when names "all 18 spec sections" for `bed-bugs.yaml`; Buffalo's live `unit-specs/bed-bugs.yaml` has **16 sections** (`hero`..`service-area-map`, 1,830 `word_ceiling`), and framework proofs must use a synthetic copy (Signpost 7a / Hard Limit N6).
   - `#721` D6 cites `write-content/SKILL.md:391-393`; on HEAD (`e52c06553`) those lines sit at `SKILL.md:318-320`.
   - Buffalo's uncommitted `.claude/skills/write-content/libraries/writer-brief.md` diff (`2026-11-19`) adds a § 5 trade-knowledge/missing-record paragraph belonging to `#712`, not Lock `#721`; `#721` must not copy it.

## 2. Practitioner questions

1. **#720 × `proper-noun-core.ts`:** Buffalo's `google-reviews-by-page.md:114` contains an `... Studio` business name inside a customer review; `proper-noun-core.ts:10-17,148-161` flags `Dr.`/`MD`/`... Studio|Clinic|LLC` and only parses headings/`- name:` bullets/tables in `.md`. Should `check-writing-pages.ts` allow proper nouns sourced from `inputs.reviews[]` so verbatim reviews never fail `proper-noun-source`?
2. **#720 Exclusions & `Pool` semantics:** Buffalo's file holds 14 `Pool <Pest>` buckets and 6 explicit `Do not quote` / `once at most` entries (lines 513-520). Confirm `Pool` rows are ignored unless assigned to a route, and `## Exclusions` entries are checked against assigned rows (halt if an excluded review is also assigned).
3. **#720 Step 2.6b & `kit/contracts.md`:** Confirm `inputs.reviews[]` is added to the Step 2.6b `CANONICAL_SOURCE_VIOLATION` allowlist (`extract-unit-specs.md`) and `kit/contracts.md` Common/Optional fields (tested by `website-writer-context.test.ts:309`).
4. **#721 Existing test pins:** `research-route.test.ts:78` pins `inputs.area_facts` in `location-page.md` (covered by D2); `custom-page-registration.test.ts:52-55` pins `custom-page` in `kit/quickref.md` scope decision trees — verify D5's deletion (`quickref.md:78-144`) keeps those trees intact and check exact HEAD line numbers in `kit/templates.md` before deleting skeletons.
5. **#718 Composition/build impact:** Mapping IA `TYPE: SECONDARY` to writer `custom-page` emits `custom-pages/<slug>.md` with `page_type: custom` while IA keeps `SECONDARY`; verify `design-create-compositions` keys bespoke vs shared layout on IA `TYPE` (`page-planner.md`), not writer `page_type`, so status pages do not accidentally request bespoke mockups.

## 3. Pitfalls over the work's lifetime

- **LLM quote paraphrasing / context blowup (`#720`):** Reading 185 KB prose in prep LLM or `source_paths` corrupts verbatim quotes or overflows batches -> **removed by** deterministic slicer script (F1a/F3a) + byte-identical quote unit test.
- **Silent review drop after IA route changes (`#720` × `#704`):** Pre-IA labels like `/locations/buffalo-ny/` go stale when IA merges `/` -> **removed by** two-phase route/selector matcher + `REVIEW_ROUTE_UNMATCHED` halt (F2a) + negative unit test.
- **Verbatim review tripping `proper-noun-source` (`#720` × `test-verify`):** Quoted customer mentions `Dr. X` or `... Studio` -> **removed by** feeding `inputs.reviews` text into `check-writing-pages.ts` proper-noun allowlist (or provenance-exempting quoted review attributions) + regression test.
- **Cross-page review duplication & VOC competitor-quote laundering (`#720`):** Same review on two location pages, or competitor quotes from `voc/research.md` used as testimonials -> **removed by** slicer duplicate-across-pages guard, per-unit `inputs.reviews[]` isolation, and `writer-brief.md` § 2 provenance rule.
- **Status-page hero clash & `seo.keywords` failure (`#718` × `#721`):** D1 fixed hero vs `#718` no-hook/no-sales, and `custom-page.md:133` requiring `seo.keywords` on no-keyword status pages -> **removed by** F4a minimal-hero constraint + removing `seo.keywords` from `custom-page.md` required list + rendered-context probe.
- **Silent H1 drift or red `check-writing-pages.test.ts` (`#721` G1):** Existing 3 fixtures lack `seo.h1`; `:105` mutates H1 -> **removed by** F5a (fail-loud `seo.h1` when `^hero(-|$)` exists, updated synthetic fixtures, new `hero-centered`/`hero-minimal`/no-hero tests).
- **Turn-2 output truncation on dense multi-section pages (`#721`):** 8 × 16-section pages exceed comfortable single-turn output -> **removed by** F6a Step 8.2 section/word-ceiling batch cap + unit test.
- **Real client review PII committed in framework repo (Hard Limit N6):** Copying Buffalo reviews into tests -> **removed by** done-criterion requiring synthetic reviewer names and quotes only.

## 4. Proof per leaf

- **`secondary-status-pages` (`#718`):**
  - *Script (`map-unit-types.ts`):* Unit tests in `map-unit-types.test.ts` — LOCAL `/thank-you`, `/form-error` -> `custom-page`; `/privacy`, `/terms` -> `legal-page`; NATIONAL `/careers` and ECOMMERCE `/returns` -> `custom-page` (exit 0).
  - *Instruction (`custom-page.md`):* Rendered `inject-context.ts write-batch` test on synthetic `/thank-you` spec (`keywords: []`) checking Status pages block present.
  - *Real model run:* **None** (locked Done test is script-only).
- **`writer-follows-spec-sections` (`#721`):**
  - *Scripts (`check-writing-pages.ts`, `inject-context.ts`):* `check-writing-pages.test.ts` cases for `hero`, `hero-centered`, `hero-minimal`, H1 mismatch, missing `seo.h1`, and no-hero ecommerce pass; rendered `write-batch` context tests for `service-page`, `location-page`, `legal-page`, `core-contact`, `custom-page` asserting zero fixed section lists/ids/min link counts, plus existing `research-route`, `custom-page-registration`, `website-writer-context`, `client-voice-spine` suites.
  - *Model (`write-batch`):* **1 bounded real `write-batch` run (N1 grant, max 1 retry)** required by `#721`'s locked Done-when: synthetic 16-section `service-page` (shaped like `bed-bugs.yaml`) + `hero-minimal` `legal-page`, verified by `check-writing-pages.ts` (all 16 sections in order, exact `seo.h1`; legal page has H1 + date, no hook/CTA).
- **`page-assigned-reviews` (`#720`):**
  - *Scripts (`slice-page-reviews.ts`, `check-writing-pages.ts`):* Unit tests on synthetic `customers/google-reviews-by-page.md` (N6: no real names/quotes) covering route match, semantic `{office, area, service}` match, `REVIEW_ROUTE_UNMATCHED` halt, `## Exclusions` enforcement, duplicate-review refusal, `[]` on unassigned pages, `testimonials.md` fallback only when file absent, and `proper-noun-source` pass on a quoted `Dr.`/`Studio` review.
  - *Model (`write-batch`):* **Optional 1-unit real run (N1 grant)** on 1 assigned + 1 unassigned synthetic unit to prove verbatim quote inclusion and zero VOC/invented fallback; deterministic script + rendered-context tests already cover the full data path.
- **`write-batch-section-budget` (if F6a taken):**
  - *Script/prep (Step 8.2):* Unit test proving 16-section specs split to <=3/batch while 2-section specs pack 8/batch. *Real model run:* **None**.

## 5. Proposed leaves

1. **`secondary-status-pages`** (`#718`): Map `SECONDARY` to `custom-page` in `write-content/scripts/map-unit-types.ts` (all scopes; drop manual `'SECONDARY'` in `PAGE_TYPES`), add Status pages block (with minimal-hero override and optional `seo.keywords`) to `subroutines/units/custom-page.md` Step 4, add `map-unit-types.test.ts` + rendered-context proofs. *Blocked-by:* none.
2. **`writer-follows-spec-sections`** (`#721`): Apply locked D1–D7 and G1–G3 across `writer-brief.md`, all 17 `units/*.md`, `kit/{quickref,templates,contracts}.md`, `write-content/SKILL.md` (`:318-320`), and `check-writing-pages.ts` (`^hero(-|$)` + verbatim `seo.h1` check + updated synthetic fixtures); prove via script tests + 1 bounded real `write-batch` run (N1) on synthetic 16-section service + `hero-minimal` legal specs. *Blocked-by:* none.
3. **`page-assigned-reviews`** (`#720`): Define structured `customers/google-reviews-by-page.md` contract (`admin-add-business-records`, `_shared/business-data-discovery.md`, `write-content/SKILL.md`), add deterministic prep slicer writing verbatim `inputs.reviews[]` per unit spec (route + semantic `page-plan.yaml` matching, loud `REVIEW_ROUTE_UNMATCHED` halt, `## Exclusions` + no-duplicate guards, `[]` when unassigned, Step 2.6b allowlist), add `inputs.reviews` vs `voc/research.md` rule in `writer-brief.md` § 2, and exempt/allowlist `inputs.reviews` proper nouns in `check-writing-pages.ts`/`proper-noun-core.ts`. *Blocked-by:* none.
4. **`write-batch-section-budget`** *(optional follow-up from `#721` risk, F6a)*: Bound `write-content` prep Step 8.2 batch packing by section count / summed `word_ceiling` alongside `units_per_agent_per_round: 8` with deterministic batch-split tests. *Blocked-by:* none.
