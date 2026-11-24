# Page Copy — Slot C Notes (#843, #844)

Date: 2026-11-23. Target HEAD: `/home/ivan/Work/infra/tamdoma/framework`. Port source (read-only): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`.

---

## Q1 (#843): Preventing Duplicate and Same-Form H1s Across a Template Family

### 1. Pick, Reason, and Cost

**Systems framing.** The defect is created in `test-audit-technical-seo` planning (`### H1 (P4)`), which writes `meta-mapping.md` — the sole canonical H1 source carried into `inputs.seo.h1` by `write-content/scripts/carry-wireframe-briefs.ts:59,102` and rendered verbatim. Fixing it at planning stops cloned H1s before writing, extraction, build, and browser QA.

**Separate deterministic checks (one right answer), model choice, and non-deciding evidence:**

1. **One right answer — script decides:**
   - **Blank H1:** Emit `META_PLAN_H1_MISSING:<route>` in `.claude/skills/test-verify/scripts/meta-plan-summary.js` (matching `SEO_PLAN_H1_MISSING` already in `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts:131`).
   - **Exact duplicate H1 across routes** (trimmed, collapsed whitespace, case-insensitive — identical to title/description logic in `meta-plan-summary.js:34-41`):
     - Emit `META_PLAN_H1_DUPLICATE:<route>` in `meta-plan-summary.js`.
     - Emit `SEO_PLAN_H1_DUPLICATE <route> duplicate H1 in meta-mapping.md` in `check-seo-plan.ts` (so P5 exits 1 before writing; add code to `test-audit-technical-seo/SKILL.md:447`).
     - Mirror both `META_PLAN_H1_*` codes — plus cross-route rendered duplicate `META_H1_DUPLICATE_ROUTE` (distinct from existing per-page `META_H1_DUPLICATE` for >1 `<h1>` on one page at `meta-content-coverage.md:78`) — in `test-verify/subroutines/verify/meta-content-coverage.md` FAIL and Repairs tables. This satisfies `test-verify/scripts/verify-spec-contracts.ts:128-155` (requires 1:1 parity between emitted `META_` codes and spec FAIL + Repairs rows).
2. **Model's choice — no script proxy:**
   - Whether sibling H1s in a template family share one sentence frame with only town or pest swapped (e.g., `"Pest Control in Alden, NY"` / `"Pest Control in Amherst, NY"`) vs. varied angles keeping the plain subject.
   - **Single canonical rule:** Add `## H1 Guidelines Applied` to `.claude/skills/test-audit-technical-seo/kit/planning-meta-mapping-template.md` (already referenced by all three planning subroutines): every route gets a unique plain-subject H1; siblings in one template family must vary structure and angle (e.g., offer, speed, ownership, scope, credential from business records) rather than swapping only town/service/product tokens into one frame; review `h1_by_template` from `meta-plan-summary.js` before finishing. Replace duplicated `### H1 (P4)` prose in `meta-tag-generation.md:174-176`, `ecommerce-meta-tag-generation.md:178-180`, and `national-meta-tag-generation.md:177-179` with a one-line pointer (keeping outcome-page wording only in `meta-tag-generation.md`), and add `- [ ] All H1s are unique` to their `## Validation` checklists.
3. **Evidence a script may compute without deciding:**
   - Parse existing `| **Template** |` rows in `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` (`parsePageMappingTables`, L86–91) into an optional `template: string` field (default `''`).
   - Emit `h1_by_template: Record<string, Array<{ route: string; h1: string }>>` in `meta-plan-summary.js` (sorted by template then route; `untyped` fallback when `template === ''`). Emit **zero** similarity scores, prefix ratios, token-diff flags, or violation codes — mirroring `find-repeated-passages.ts` candidates-as-evidence (`content-writing-coverage.md:63`).

**Buffalo verified fix -> canonical framework home:** Buffalo's verified `meta-mapping.md:60-71,106-115` turned ~116–124 cloned H1s into 134/134 unique, varied family H1s (e.g., `alden` `"Alden Pest Control for Homes and Businesses"`, `amherst` `"Pest Control in Amherst, NY With Same-Day Service"`, `cheektowaga` `"Your Cheektowaga Pest Control Team, On Call 24/7"`, `clarence` `"No-Contract Pest Control for Clarence"`, `depew` `"Depew Pest Control That Calls You Back Within 15 Minutes"`; verified 134/134 single unique H1s in `qa-reports/2026-11-22-dev-build-astro.md:26,41`). Exact uniqueness becomes canonical in `meta-plan-summary.js`, `check-seo-plan.ts`, and `meta-content-coverage.md`; family variation becomes canonical in `kit/planning-meta-mapping-template.md` backed by `h1_by_template`.

**Cost:** Low (~40 LOC across 3 scripts, one template section, trimmed pointers in 3 planning docs, synthetic tests). Zero extra runtime steps.

### 2. Rejected Options and Reasons

- **N-gram/prefix-share/token-swap regex for "same form":** Violates standing design's model-choice line (no count, share, keyword, or text-match proxy for a model's choice); misses 2-token swaps and false-positives short product/service H1s.
- **Copy the full variation rule into all three planning subroutines:** Violates signpost `1a` (one home per fact) and causes local/ecommerce/national drift.
- **Defer to `write-review-copy` or browser QA:** Late sensor; `write-review-copy/subroutines/lanes/website.md:32` locks hero H1 verbatim to `inputs.seo.h1`.
- **Reuse `META_H1_DUPLICATE` for cross-route duplicates:** Collides with per-page `META_H1_DUPLICATE` (`meta-content-coverage.md:78`).

### 3. Evidence (2026-11-23)

- **Tier 1 (HEAD code):** `meta-mapping.js:43-61,74,90` already parses `h1` (`META_MAPPING_H1_MISSING`); `meta-plan-summary.js:19-42` checks only `title`/`description`; `check-seo-plan.ts:128-135` checks `SEO_PLAN_H1_MISSING` only; `meta-content-coverage.md:70-103` checks mismatch + per-page `META_H1_DUPLICATE`, never cross-route uniqueness; `verify-spec-contracts.ts:128-155` enforces `META_` code parity.
- **Tier 1 (HEAD fixtures):** All 12 committed `meta-mapping.md` files pass with 0 blank and 0 exact duplicate H1s; `ia-spine/seo-planning/buffalo/output/meta-mapping.md:40-55` reproduces the pre-fix same-form defect (`"Pest Control in Alden, NY"`, `"Pest Control in Amherst, NY"`, ...).
- **Tier 2 (Buffalo verified walk):** `meta-mapping.md:60-71,106-115`; `qa-reports/2026-11-22-dev-build-astro.md:26,41`; `.temp/fixes15-merged.md:18`.

### 4. Pitfalls, Consumers, and Removals

- **Consumers:** `meta-mapping.js`, `meta-plan-summary.js`, `check-seo-plan.ts`, `test-audit-technical-seo/SKILL.md:447`, `kit/planning-meta-mapping-template.md`, `subroutines/planning/{meta,ecommerce-meta,national-meta}-tag-generation.md`, `meta-content-coverage.md`, `verify-spec-contracts.ts`, `meta-content-coverage.test.ts`, `test-meta-content-coverage-cases.ts`; downstream `carry-wireframe-briefs.ts:38`, `ia-spine.test.ts:5742`, `schema-spine.test.ts:350`, `client-voice-spine.test.ts:3246`, `family-membership-spine.test.ts:632` (unaffected by optional `template`).
- **Removals:** Delete duplicated `### H1 (P4)` prose across the three planning subroutines (replace with pointer to `kit/planning-meta-mapping-template.md`).
- **Pitfall:** Keep `| **Template** |` optional in `meta-mapping.js`; `meta-content-coverage.test.ts:65-74` omits it.

### 5. Extra Questions Not Asked

1. Should `meta-tag-generation.md:155-167`'s formulaic Meta Description `Format by Template Type` table also be audited in a later chart? `ia-spine/seo-planning/buffalo/output/meta-mapping.md:40-55` clones descriptions identically across towns too.
2. Should `h1_by_template` stay JSON-only in `meta-plan-summary.js` (recommended) rather than adding a per-template table to `meta-mapping.md`'s `## Summary`?

---

## Q2 (#844): Single Home for Prose Internal-Link Rules and Unit-Copy Cleanup

### 1. Pick, Reason, and Cost

**Systems framing.** The defect is created when `write-content` / `write-batch` writers consume `inputs.internal_links` rows stamped with exact page names (`carry-wireframe-briefs.ts:4-5,76` sets `anchor_text: target.name`; `extract-unit-specs.md` templates `anchor_text: "[suggested text]"`). Because `writer-brief.md` lacks any rule that links read inside a sentence, `anchor_text` is a hint, and copy never talks about the site's own pages — while 12 unit files impose bare `Minimum N internal links` checklists — writers drop verbatim page-name anchors into meta-page copy (*"Bed Bugs in Kenmore has its own page"*).

**Pick — single canonical home:**
- Add the rule to **`.claude/skills/write-content/libraries/writer-brief.md` § 7 Structural outputs** (extending `Real links only` at L45):
  1. Required `inputs.internal_links` entries link to `href` when present, else `to_route`, and read as natural parts of a real sentence about the customer's situation or service.
  2. `anchor_text` is a topic hint, never verbatim required copy — phrase the link to fit the sentence's grammar and voice.
  3. Never refer to the site's own pages or structure (*"has its own page"*, *"this page has everything"*, *"see our dedicated page"*); speak directly about the service, place, or topic.
- Align the field comment in `.claude/skills/write-content/kit/contracts.md:96-99` (`anchor_text: string # topic hint, not verbatim required copy`) and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (`[topic hint]`).
- **Automatic propagation with zero second copies:** `write-content/SKILL.md:69,74` injects `libraries/writer-brief.md` (`always`); `write-batch/SKILL.md:53-62,67,71` injects it into every worker; `write-review-copy/SKILL.md:107` and `lanes/website.md:10` read `writer_brief_path` whole (*"The writer brief is the rule. The review keeps no second copy of it."*).
- **No regex sensor:** Do **not** port Buffalo's `c1-dom-census.ts:327-346` 4-regex `meta_page_copy` scan into `check-writing-pages.ts` or hooks — it is a text-match proxy for prose judgment (violates standing design) and runs too late.

**Complete inventory of link-rule copies across `write-content` (all 17 unit files) and `write-batch`:**

- **11 unit files with `Insert links from inputs.internal_links:` + `Minimum N internal links` — DELETE all 11 blocks (plus matching `Minimum` validation bullets):**
  `buying-guide.md:307-311`, `case-study-page.md:282-286`, `category-page.md:266-272`, `commerce-functional.md:317-322`, `comparison-page.md:323-328`, `core-pricing.md:265-270`, `industry-page.md:292-297`, `product-page.md:333-337`, `resource-page.md:267-271`, `service-page.md:260-263`, `solution-page.md:308-313`.
- **1 unit file with `### Step 8: Add Internal Links` + `Minimum 3 internal links` — DELETE block, inline placeholders, and duplicate checklist lines:**
  `location-page.md:221-225` (+ L195, L199, L242, L261).
- **2 unit files with standalone `href`/`to_route` placement sentences — DELETE sentences (now in `writer-brief.md` § 7):**
  `core-homepage.md:136` (1st sentence only; keep `inputs.area_facts` sentences), `custom-page.md:197` (keep L189 form-error retry behavior).
- **3 unit files with no link-rule copy — keep untouched:** `core-about.md`, `legal-page.md`, `core-contact.md` (L139 is a section content note only).
- **`write-batch/SKILL.md`:** **0 copies** (injects `writer-brief.md` + unit subroutines) — keep untouched.

Total: **14 duplicate blocks/lines deleted**, replaced by **1** rule in `writer-brief.md` § 7.

**Buffalo verified fix -> canonical framework home:** Upstream `unit-specs/kenmore.yaml:82-93` fed `anchor_text: Bed Bugs in Kenmore` / `Cockroaches in Kenmore` / `Buffalo NY`; the verified rewrite in `location-pages/kenmore.md:29-42,47,109,114` (`website/src/data/home/kenmore.json:238`) and `location-pages/depew.md:112` (`depew.json:420` — `"Depew is one of the Erie County places that [Buffalo pest control](/) covers."`) drove `meta_page_copy` from 16 pages to `0/134` (`qa-reports/2026-11-22-dev-build-astro.md:42,47`). Canonical home: `write-content/libraries/writer-brief.md` § 7.

**Cost:** Net-negative LOC (~5 lines added to `writer-brief.md` + 2 schema comments; ~75 lines deleted across 14 unit files).

### 2. Rejected Options and Reasons

- **Port Buffalo's `c1-dom-census.ts:327-346` `meta_page_copy` regexes to `check-writing-pages.ts`:** Violates standing design's model-choice line and runs late.
- **Keep `Minimum N internal links` across the 12 unit files and append prose wording to each:** Violates signpost `1a`, conflicts with IA-supplied `inputs.internal_links`, and bloats `write-batch` context.
- **Rename `anchor_text` in YAML specs/`carry-wireframe-briefs.ts`:** Unnecessary breaking churn when defining `anchor_text` as a hint in `writer-brief.md` + `kit/contracts.md` fixes the behavior without schema migration.

### 3. Evidence (2026-11-23)

- **Tier 1 (HEAD):** `writer-brief.md:3,45`; `write-content/SKILL.md:69,74`; `write-batch/SKILL.md:53-62,67,71`; `write-review-copy/SKILL.md:107`; `lanes/website.md:10,20`; `carry-wireframe-briefs.ts:4-5,69-76`; `kit/contracts.md:96-99`; `check-writing-pages.ts:11,123-127`; line-by-line audit of all 17 `units/*.md`.
- **Tier 2 (Buffalo verified walk):** `unit-specs/kenmore.yaml:82-93`; `location-pages/kenmore.md:29-42,47,109,114`; `location-pages/depew.md:112`; `kenmore.json:238`; `depew.json:420`; `qa-reports/2026-11-22-dev-build-astro.md:42,47`; `.temp/fixes15-merged.md:20`.

### 4. Pitfalls, Consumers, and Removals

- **Consumers:** `writer-brief.md`, `write-content/SKILL.md`, `kit/contracts.md`, `extract-unit-specs.md`, `carry-wireframe-briefs.ts`, all 17 `units/*.md`, `write-batch/SKILL.md`, `write-review-copy/SKILL.md` + `lanes/website.md:10,20` (`"the spec's internal link"` repeat exemption stays consistent), `content-writing-coverage.md:63` (same), `check-writing-pages.ts` (untouched), `inject-context.test.ts:438`, `website-writer-context.test.ts:115`, `review-phase-placement.test.ts:45` (all stay green).
- **Removals:** All 14 unit-file link blocks/lines listed above.
- **Pitfall:** Preserve `units/custom-page.md:189` (form-error retry link) and `units/core-homepage.md:136`'s `inputs.area_facts` sentences.

### 5. Extra Questions Not Asked

1. Should `location-page.md:242,261` be replaced by the standard `- [ ] Structural outputs per libraries/writer-brief.md § Structural outputs` bullet used in `service-page.md:285` and `custom-page.md:219`? Yes — aligns all units to one pointer.
2. Does `write-draft-landing-copy` need a copy? No — landing pages have no `inputs.internal_links`.

---

## Leaf Placement, Dependencies, and Recorded Fixture Impact

### Leaves and Real Dependencies

Two independent leaves with disjoint files and zero dependency between them:

1. **`h1-uniqueness-and-variation` (#843):** Owns `meta-mapping.js`, `meta-plan-summary.js`, `check-seo-plan.ts`, `test-audit-technical-seo/SKILL.md`, `kit/planning-meta-mapping-template.md`, the three planning subroutines, `meta-content-coverage.md`, and synthetic unit tests (`meta-content-coverage.test.ts`, `ia-spine.test.ts`). **No `blocked-by` on `one-home-per-fact` (`#832`)** — HEAD `meta-mapping.js:57,74,90` and `carry-wireframe-briefs.ts:59,102` already parse and carry H1.
2. **`internal-link-prose-rule` (#844):** Owns `writer-brief.md`, `kit/contracts.md`, `extract-unit-specs.md`, and deletions across the 14 `units/*.md` files. **No `blocked-by`** on `#843`, `one-home-per-fact`, or `writer-follows-spec`.

### Recorded Fixtures and Paid Re-Record Audit (Signpost 5a, Needs N5)

- **Zero deterministic recordings break:** All 12 committed `meta-mapping.md` files (`ia-spine/seo-planning/*`, `schema-spine/recordings/producer-*`) already have 0 blank and 0 exact duplicate H1s; `writer-proof.test.ts` and `apply-change-recordings.test.ts` do not assert unit-file link blocks. Done-criterion proofs for both leaves run free locally (`meta-content-coverage.test.ts`, `verify-spec-contracts.ts`, `ia-spine.test.ts`, `website-writer-context.test.ts`, `skills:scan`).
- **Stale behavioral recordings needing a paid launch (`by: standing`, blocked by N5):**
  - `ia-spine/seo-planning/buffalo/output/meta-mapping.md:40-55` predates the P4 H1 variation rule and carries cloned `"Pest Control in [Town], NY"` H1s; live compliance proof needs paid `capture-seo-planning.ts`.
  - `writer-proof/recordings/writer/` (2026-10-09) predates the `writer-brief.md` § 7 link-prose rule; live compliance proof needs paid `capture-writer-proof.ts --writer` (or `client-voice-spine`).
  - Per signpost `5a` and N5, keep both re-records as separate `by: standing` leaves outside the implementation leaves.
