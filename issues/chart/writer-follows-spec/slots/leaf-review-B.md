# Leaf review, slot B
Evidence dated 2026-11-19. Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/`.

## status-pages-get-a-writer
S1. Criterion 3 ("title tag and H1 stating the outcome") has no home inside the leaf. The writer does not own either value.
- The H1 is `inputs.seo.h1` from the meta mapping (`skills/write-review-copy/subroutines/lanes/website.md:31`), and the lane never edits the title (`website.md:27`). The SEO plan's SECONDARY template is `[Page purpose]. [Key info]. [CTA if applicable].` (`skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md:165`).
- Consequence: the block gives the writer an order it cannot follow. When the mapped H1 does not state the outcome, the writer either breaks the H1 rule or the lock. Word the block as "write the hero around the spec's H1" and record the title and H1 wording as a finding for the SEO planning skill, or add that file to ownership.
S2. `inputs.offices[]` is not on the Step 2.6b allowed list, and the leaf does not add it.
- Step 2.6b halts with `CANONICAL_SOURCE_VIOLATION` on "structured arrays/objects whose field name and shape duplicate IA-owned entities" (`skills/write-content/subroutines/prep/extract-unit-specs.md:248`). The allowed list at `:250` has no `offices`. The reviews leaf adds its own field there. This one does not.
- Consequence: a model-read rule decides per run whether an office list is a canonical duplicate, and a halt stops all of prep. Add `offices[]` to `:250` in this leaf.
S3. The prep read of `facts/gbp-profiles.yaml` has no path today, and the file that would give it one is outside ownership.
- No line in `extract-unit-specs.md` or `skills/_shared/business-data-discovery.md` names `gbp-profiles` (grep, 0 hits). Step 2 lists what prep extracts (`extract-unit-specs.md:171-199`) with no office phone.
- Consequence: criterion 4 can pass on text alone only if the read is written into `extract-unit-specs.md` itself. State that, so the implementer does not edit the shared discovery file the reviews leaf also edits.
S4. A second test pins the old halt. `hooks/tests/custom-page-registration.test.ts:65,77` asserts `UNMAPPED_IA_PAGE` text in Step 4. The design names only the `map-unit-types.test.ts` flip.
- Consequence: none if Step 4 keeps the halt text for other types (it should). Name the test so the implementer does not delete the halt line while editing Step 4.
No dependency on the #721 or #722 leaves. `PAGE_TYPES` keeps set and order, since the CUSTOM rule is last (`skills/write-content/scripts/map-unit-types.ts:66,70`).

## page-assigned-reviews
R1. The halt names a fix that cannot run. `admin-add-business-records` is create-only: an existing file gives `HALT: BUSINESS_RECORD_EXISTS` (`skills/admin-add-business-records/SKILL.md:70,112`).
- Consequence: criterion 1's error text ("correct with `admin-add-business-records`") sends the operator into a second halt. The error should say to edit the record file by hand, and name its path.
R2. "A route no spec has" halts every Rewrite Mode run. Rewrite Mode works on the selected unit ids only (`extract-unit-specs.md:115`), and Step 5c "passes the selected unit ids" (`:778`).
- Consequence: if the new step gets the same selected set, every other route in the record is "a route no spec has" and the step exits 1. The script must check labels against every spec in `spec_output_path` and write only the selected ones, as Step 5b does (`:766`). Add a rewrite case to criterion 1.
R3. Listing the record in `write-content/SKILL.md` data categories (criterion 3) opens a second, model path for the same reviews.
- `SKILL.md:245` is the list the prep model reads as business data, next to `customers/testimonials`. The record holds pool rows and do-not-quote notes.
- Consequence: the prep model can place a pool or do-not-quote row into a spec's section brief. That breaks "on no other spec" in a way the script test cannot see. List the record in the discovery file as read by the script only, or state in the category line that prep never copies from it.
R4. The review lane can edit a carried quote, which breaks the checker change. The lane's byte-identical list holds frontmatter, markers and approved spans, not quotes (`website.md:22-26`). This leaf does not edit the lane, and the #722 leaf lands later.
- Consequence: one fixed typo inside a quote means the exact-match removal misses. The quote's names then reach the proper-noun scan, and a site with no evidence records halts with `MISSING_INPUT` (`skills/test-verify/scripts/proper-noun-core.ts:69`). Either add "carried review quotes" to that list here, or record the gap as a contract for the #722 leaf.
No other defect. The checker facts in the design match the source (`skills/test-verify/scripts/check-writing-pages.ts:116-122`).
