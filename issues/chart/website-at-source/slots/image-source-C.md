# Image Source for Compositions — Slot C Notes

Systems view: #838 and #839 are two halves of one broken ownership boundary. Batch composition is barred from reading the client photo pool (`photo-map.json`), so models default to `variant: 'base'` or generated scenes; downstream, a script (`image-slot-assignment.ts assign`) tries to backfill slots by alphabetical filename order — impersonating a model choice — and enforces uniqueness across entities to contain its own blind picks, which then collides with legitimate family-shared images. Fixing ownership at composition lets us **delete** both the blind pool picker and the stale `FILENAME_CONFLICT` prose gate.

---

## Q1 (#838): Client Photo Pool Entry, Gallery Coverage, and Judgment of the Deterministic Pool Pick

### Systems Trace & Judgment of `image-slot-assignment.ts assign`
- **Producers of the defect:**
  1. `design-create-compositions/subroutines/build/page-composition.md:54,85,115-117` and `template-composition.md:123` explicitly skip media in batch (*"skipped in batch, keep `suggestion` text only"*), and `design-compose-batch/SKILL.md:22,24` omits `photo-map.json` from `batch.reads`, so batch composers cannot see client photos.
  2. `design-create-components/kit/contracts.md:112-126`, `scripts/verify-local-business-coverage.ts:58,139-140`, and `subroutines/analysis/gap-analysis.md:168` gate `comp-section-client-gallery` (and `comp-section-service-area-grid`) to four trades (`plumbing`, `hvac`, `electrical`, `roofing`), excluding pest control and every other local trade.
  3. `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:71,79` checks only *declared* image slots (`variant: 'base'` declares zero slots and passes silently).
- **Late sensor today:** Operator client review (Buffalo items 3, 6, 10: 130/134 pages had no hero, 133/134 unused client photos; Q7 b manual `apply-change` swapping `/services` and `/contact` heroes from generated scenes to client photos).
- **Judgment on `image-slot-assignment.ts assign` deterministic pool pick (`image-slot-assignment.ts:381-389`):**
  - **Verdict: YES — it violates standing design's model-choice line.** `eligible.find((e) => !claimed.has(decl.slot + '|' + e.source_path))` picks the first unclaimed photo by alphabetical `source_path` order. On Buffalo's `photo-map.json`, that blindly assigns `company/branded-car.webp`, `technician-basement-treatment.webp`, etc. to pages regardless of subject (e.g. ants vs. bed bugs) or dimensions (660 px card photos into 1440 px heroes). Alphabetical order is a script impersonating a model's fit choice with no single right answer from a named source.
  - **Proof from Buffalo:** Buffalo's verified `assignment-manifest.json` contains **283 slots, 283/283 `pool_revision: 'reviewed'`, and 0 pool picks** — every shipping image was chosen by the model, never by `assign`'s picker.
  - **Cost of removing vs. keeping it:** Keeping it perpetuates silent wrong-photo bindings and forces the `shared_identity` guard that broke #839. Removing it deletes ~30 lines from `image-slot-assignment.ts`, deletes pool-pick unit tests (Signpost 5a), updates `media-intake-spine.test.ts` Stage 3b (`pack/` uses reviewed fills, **no paid launch**), and updates `targeted/missing-slots.md` so repair workers pick from `photo-map.json` instead of copying a blind manifest pick. `site-media-publisher.ts:557-595` already resolves `pool_revision: 'reviewed'` photo-map entries (`commit a677740bbb`). One recorded fixture (`fixtures/image-slot-assignment/recordings/repair`) becomes semantically stale (see below).

### Pick, Reason, Cost, Buffalo → Canonical, Leaf & Fixtures
- **Verified Buffalo fix:**
  - Client photos indexed in `.spec/shared/business/media/web/photo-map.json` (93 entries) wired across 104/134 routes in compositions (`custom/services.json`, `custom/contact.json`, `custom/about-us.json`, `templates/*.json` `by_page`, `qa-reports/2026-11-22-dev-build-astro.md:37`).
  - `website/src/components/data-display/SectionClientGallery.astro` built and mounted on `/about-us` (`about-us.json:103-104`, QA report `:37`).
  - `assignment-manifest.json`: 283/283 slots `pool_revision: 'reviewed'`.
- **Becomes canonical in:**
  1. **Delete the 4-trade industry filter (pure removal):** Remove `localBusinessIndustries` (`plumbing|hvac|electrical|roofing`) from `design-create-components/kit/contracts.md:112-126` (drop `Industry Trigger` column), `scripts/verify-local-business-coverage.ts:58,139-140`, and `subroutines/analysis/gap-analysis.md:25-27,64,168`. Trigger `comp-section-client-gallery` and `comp-section-service-area-grid` for every `PLB|SAB` business with a `SERVICE` pageType. Update `kit/fixtures/local-business-coverage/plb-cleaning-negative-industry` (now positive; delete redundant negative case per 5a) and `coverage-runner-aggregation.test.ts`.
  2. **Wire `photo-map.json` into composition workers (fix at producer):**
     - `design-create-compositions/subroutines/prep/page-planner.md`: emit `pool_map_path` (`/.spec/shared/business/media/web/photo-map.json` when present on disk, else `null`) and optional `photo_notes_path` (`/.spec/shared/business/media/photos/README.md` when present, matching `design-create-components` Step 0.7) on every `manifest.yaml` unit.
     - `design-compose-batch/SKILL.md:22,24`: add `pool_map_path` (and `photo_notes_path`) to `batch.reads.create` and `batch.reads.repair`.
     - `design-create-compositions/subroutines/build/page-composition.md` (Input, Step 2, Step 5) and `template-composition.md` (Step 3:123): **delete** the *"skipped in batch, keep `suggestion` text only"* ban; instruct the composer to read `pool_map_path`, prefer fitting real client photos over generated scenes or `variant: 'base'` (checking `width`/`height` on `photo-map.json` entries so narrow photos stay in cards/side slots), and write `media_path` (custom) or `by_page`/family slot (template) directly.
  3. **Retire blind pool picking & surface factual unused-pool evidence:**
     - `_shared/scripts/image-slot-assignment.ts`: delete the alphabetical fallback (`:381-389`); `assign` compiles and byte-hashes only model-authored fills (`media_path`, `by_page`, and Q2's `shared_by_family`) into `assignment-manifest.json` (`pool_revision: 'reviewed'`), halting `SITE_MEDIA_DERIVATIVE_MISSING` on missing bytes. Unfilled declared slots remain `missing`/`suggestion_only` gaps in `check` and route to `missing-slots.md` where the model reads `pool_map_path` and chooses.
     - `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` + `image-slot-assignment.ts check`: emit **factual non-blocking inventory evidence** (same pattern as Gate 12 `EVIDENCE unbound-unit` in `check-candidate-bindings.js:727-729`): (a) every unclaimed non-logo `photo-map.json` entry (`source_path`, `width`, `height`), and (b) every `imageEligible: true` composition section (`_component-map.json`) rendered as `variant: 'base'`. No keyword or share heuristic — the audit model reviews that factual list and either records why remaining pool photos don't fit or emits `missing_slots` repairs before `dev-build-astro`.
- **Cost:** Medium; net deletes the 4-trade filter and alphabetical pool picker while keeping model-choice clean.
- **Leaf & dependency:** Own leaf `client-photo-source-and-gallery` (#838); **no `blocked-by`** on Q2 or `kit-chrome`.
- **Recorded fixtures affected:**
  - `.claude/hooks/tests/fixtures/image-slot-assignment/pack/` + `media-intake-spine.test.ts` Stage 3b: static pack updated to reviewed fills (**no paid launch**).
  - `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/{audit,repair}`: Stage 3a `audit` calls only `check` (still returns `['suggestion_only','empty_plural','missing']` if `check` prints inventory on a separate flag/channel); Stage 3a `repair` checks only the recorded JSON output, so both stay mechanically green, **but** `recordings/repair` becomes behaviorally stale (recorded old manifest-copy repair instead of `photo-map.json` model pick). Re-recording it via `capture.ts repair` needs **1 paid `claude -p` launch** — isolate as its own `by: standing` re-record leaf per Signpost 5a (currently gated by Needs N5).

### Rejected Options
- **Keep alphabetical pool picking in `assign`:** Script impersonating a model's photo-fit choice; puts wrong subjects and low-res photos into hero slots.
- **Scripted check flagging "generated image used while client photo exists" via filename/keyword matching:** Violates standing design's model-choice line (no keyword or text-match proxy for "fits a slot").
- **Add `"pest-control"` to the 4-trade list:** Still fails on the next local trade (landscaping, cleaning, locksmith); deletion is smaller and permanent.

### Evidence (read 2026-11-23)
- `operator` — `forks/seed-838.md` `## Taken`; `INTAKE.md` `#838`.
- `practitioner` — Buffalo `photo-map.json` (93 entries), `assignment-manifest.json` (283/283 `reviewed`), `qa-reports/2026-11-22-dev-build-astro.md:37,60-63`, `.temp/fixes15-merged.md:11,14,38-42`.
- `better-than-training` — HEAD `image-slot-assignment.ts:334-393`; `verify-local-business-coverage.ts:58,139-140`; `design-create-components/kit/contracts.md:110-131`; `page-composition.md:54,85,115-117`; `template-composition.md:123`; `design-compose-batch/SKILL.md:22,24`; `missing-slots.md:43-46`; `site-media-publisher.ts:557-595`; `media-intake-spine.test.ts:232-373`.

### Pitfalls & Removals
- **Soft low-res client photos placed in 1440 px heroes (Buffalo QA report F1: 660 px company photos soft at 1440):** *Removed by* option design: `photo-map.json` already records `width` and `height` per entry; composition instructions and factual inventory evidence surface dimensions so narrow photos go to cards/galleries, not full-bleed heroes.
- **Breaking `media-intake-spine.test.ts:249-250` Stage 3a `audit` JSON output:** *Removed by* leaf done-criterion: keep `check` stdout strictly `SlotGap[]` (emit unused-pool / `base`-variant evidence via a separate `--evidence` flag or stderr/audit helper) so Stage 3a stays green.
- **Local-business sites with zero supplied client photos forced to build an empty gallery:** *Removed by* `comp-section-client-gallery`'s existing `allows_absent_when` conditional contract (`section-shape-contract.ts:178`) or gating `comp-section-client-gallery` on `PLB|SAB` + `SERVICE` while keeping gallery section `conditional: true` when no client photos exist.

### Questions Not Asked by the Fork
1. Should `photo-intake-optimizer.ts` record a `source_origin: 'client' | 'generated'` field on `photo-map.json` entries (from the intake folder) so compositions and audits distinguish client photos from generated scenes without inspecting path substrings?

---

## Q2 (#839): One Approved Image Filling a Slot Across a Template Family

### Systems Trace
- **Producers of the defect:**
  1. HEAD already shipped `by_page` (`commit 88f0cf61ff`) and file-basename family keys (`37cb5058d8`, `b73c23412c`), so reviewed `by_page` entries are exempt from `shared_identity` (`image-slot-assignment.ts:350-365,430,555-558`). **However**, because C3 ("no sample fan-out", `contracts.md:361`, `image-slot-assignment.ts:318-320,440-442`, `extract-template-family.ts:506-508`) treats a scalar `media_path` on a template section as inert, composers must **duplicate the same `{ media_path, alt }` into every member's `by_page` key** (Buffalo repeated 1 photo 16–17 times per template section, 265 total `by_page` entries). Adding a member to `pages[]` breaks unless its duplicate copy is also added.
  2. `dev-build-astro/subroutines/phases/media-asset-integration.md:154-168` (`Step 3B`) and `whole-skill-default.md:633` (`Step 2B`) still enforce a contradictory prose **`HALT: FILENAME_CONFLICT`** on any image path assigned to multiple pages or service slugs.
- **Late sensor today:** Operator review / manual `by_page` expansion in mini-blueprint (Buffalo item 10, R54) and `media-asset-integration` Step 3B prose halt.

### Pick, Reason, Cost, Buffalo → Canonical, Leaf & Fixtures
- **Verified Buffalo fix:**
  - `templates/home.json` (`pages=16`), `templates/location.json` (`pages=5`, 1 office override + 4 shared town heroes), `templates/location-sanborn.json` (`pages=6`, 1 office override + 5 shared), `templates/service-location-bed-bugs*.json` (`pages=28` across 3 families sharing `hero-bed-bugs-1a065c49.webp` and `bed-bug-on-fabric-wide-5e1b1b88.webp`). Final audit (`qa-reports/...:41`): 26 town heroes share `truck-at-house`, 28 bed-bug geo pages share one pest hero, 0 `shared_identity` gaps.
- **Becomes canonical in:**
  1. **Explicit `shared_by_family` form (with optional `by_page` member overrides) on `template-composition-v1` `images[]`:**
     - Shape: `{ "slot": "image", "shared_by_family": { "media_path": "/.spec/...", "alt": "..." }, "by_page"?: { "<override_unit_id>": { "media_path": "...", "alt": "..." } } }`.
     - Preserves **C3 ("no sample fan-out")** — a bare scalar `media_path` on a template section remains inert/ignored, so accidental copy-paste from a sample page never fans out — while giving intentional family-wide images **one home** (Signpost 1a) and supporting Buffalo's exact office-override-plus-shared-towns pattern (`location.json`).
     - Update contracts & validators: `design-create-compositions/kit/contracts.md:86,356,361`, `subroutines/build/template-composition.md:124`, `subroutines/finalize/composition-validator.md:157,166,181-182`, and `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:86-87` (path-safety + `{ media_path, alt }` shape check on `shared_by_family`).
  2. **Shared script & extractor consumers (every consumer verified):**
     - `_shared/scripts/image-slot-assignment.ts`: `compositionDecls()` parses `shared_by_family`; `assignImageSlots()` resolves `decl.byPage?.[page] ?? decl.sharedByFamily` per member as `pool_revision: 'reviewed'` (real bytes hashed once per unique path, `SITE_MEDIA_DERIVATIVE_MISSING` on missing bytes, exempt from `shared_identity` in `checkComposition` and `checkWired`); `checkComposition()` reports `missing` only when neither `by_page[page]` nor `shared_by_family` covers a member.
     - `dev-build-astro/scripts/extract-template-family.ts:555-575`: resolve member `alt` as `by_page[slug]?.alt ?? shared_by_family?.alt` and strip `shared_by_family` alongside `by_page`; `media_path` continues entering via `loadAssignments()` (`assignment-manifest.json`).
     - `family-membership.ts`, `site-media-publisher.ts`, `dev-build-astro/scripts/lib/composition/image-prop-wiring.js`: **zero code changes required** (already keyed by template file basename and `pool_revision: 'reviewed'`, deduplicating published URLs by `source_identity`).
  3. **Delete contradictory prose `FILENAME_CONFLICT` halt (pure removal):**
     - Delete item 3 (`Filename-conflict rejection`) from `dev-build-astro/subroutines/phases/media-asset-integration.md:154-168` and the matching bullet in `whole-skill-default.md:633` (Signpost 3a: `image-slot-assignment.ts` is the sole image-slot authority; a second prose ban contradicts reviewed family sharing). Update `image-prop-wiring.md:165,211` and `dev-build-astro/kit/contracts.md:349` to note reviewed family-shared slots are legal.
- **Cost:** Small; ~40 lines across `image-slot-assignment.ts` and `extract-template-family.ts`, net deletes prose `FILENAME_CONFLICT` and 200+ duplicate `by_page` lines per large site.
- **Leaf & dependency:** Own leaf `shared-by-family-image-slot` (#839); **no `blocked-by`** on Q1 (file overlap only, not a semantic dependency) or `page-data-by-script` (#835).
- **Recorded fixtures affected:** None — existing `by_page`, C3 scalar-placeholder, and `media-intake-spine.test.ts` Stage 3a/3b fixtures stay green (**no paid launch**).

### Rejected Options
- **Allow bare scalar `media_path` on template sections to fan out:** Reverses C3 ("no sample fan-out"), letting an accidental sample-page `media_path` silently stamp every family member.
- **Keep `by_page`-only (do nothing to composition schema):** Forces 16–28 duplicate copies of one approved photo per template (violates 1a), breaks whenever `pages[]` changes, and leaves the contradictory `FILENAME_CONFLICT` prose halt live.
- **Allow `shared_by_family` only for specific `templateType`s (e.g. `LOCATION`, `SERVICE-LOCATION`):** Re-introduces a brittle type allowlist like the 4-trade list; any template family whose approved design shares a brand/service photo should use the same mechanism.

### Evidence (read 2026-11-23)
- `operator` — `forks/seed-839.md` `## Taken`; `INTAKE.md` `#839`.
- `practitioner` — Buffalo `templates/home.json`, `location.json`, `location-sanborn.json`, `service-location-bed-bugs*.json`, `logs/design/design-create-compositions/2026-11-21-5d8fa6a5-deea-4350-8b8f-96d624b63286.md`, `qa-reports/2026-11-22-dev-build-astro.md:41`.
- `better-than-training` — HEAD `image-slot-assignment.ts:318-320,350-365,430,440-442,546-578`; `image-slot-assignment.test.ts:650-690,750-908`; `extract-template-family.ts:506-575`; `site-media-publisher.ts:557-595`; `family-membership.ts:274-280`; `media-asset-integration.md:154-168`; `whole-skill-default.md:633`; commits `88f0cf61ff`, `37cb5058d8`, `b73c23412c`, `a677740bbb`.

### Pitfalls & Removals
- **Per-page alt text becoming generic across town/geo pages:** *Removed by* option design: allow optional `by_page[member].alt` (or `{ alt }` override without repeating `media_path`? Better: keep `by_page[member]` `{ media_path, alt }` for full overrides and document that `shared_by_family.alt` must describe the photo itself, never stuff town names).
- **Double-declaring `shared_by_family` alongside a bare scalar `media_path`:** *Removed by* leaf done-criterion: Gate 4 / `composition-slot-audit` treats scalar `media_path` on a template `shared_by_family` entry as inert (matching existing `by_page` rule at `contracts.md:361`) and asserts `shared_by_family` requires both non-empty `media_path` and `alt`.
- **Stale `shared_identity` wiring error when Q2 lands before Q1:** *Removed by* option design: `shared_by_family` emits `pool_revision: 'reviewed'`, which `checkComposition` (`:430`) and `checkWired` (`:555-558`) already exempt from `shared_identity`.

### Questions Not Asked by the Fork
1. In `image-slot-assignment.ts checkWired` (`:548-558`), once blind pool picking is deleted in Q1, can `sharedIdentityGaps()` (`:469-483`) be deleted completely (since every valid slot is `reviewed` and intentional sharing is legal on both custom and template pages), or should it remain only to catch unauthorized `src` collisions on unmanifested data files?
