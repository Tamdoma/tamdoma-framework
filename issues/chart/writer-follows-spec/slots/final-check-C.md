# Final-shape check: writer-follows-spec, slot C (2026-11-19)

## `forks/review-assignment.md` (#720)

- **Point 5 breaks `check-writing-pages.ts` pre-check on sites without structured team records:** `check-writing-pages.ts:118` calls `requiresProperNounEvidence` (`proper-noun-core.ts:144-146`, 2026-11-19) on raw markdown *before* `validateProperNounSources`, and `loadEvidenceRecords` (`proper-noun-core.ts:69`) throws `ValidatorHalt('MISSING_INPUT')` (exit 2) when `business/` holds no `- name:`/`display_name:` records. *Consequence:* If Point 5 exempts `inputs.reviews` quotes only during `validateProperNounSources`, a verbatim review containing `"at X Studio"` or `"Dr. Y"` on a local site without `team/` roster fields aborts verify with exit 2. Review-quoted candidates must be excluded *before* `requiresProperNounEvidence` runs.
- **Point 2 omits `write-content/SKILL.md:245`:** `SKILL.md:245` (2026-11-19) still lists `customers/testimonials` as the only customer data category (`#720` Location). *Consequence:* Step 0.5 discovery instructions in `SKILL.md` contradict `_shared/business-data-discovery.md` and omit `customers/google-reviews-by-page.md`.
- **Point 1 omits non-route exclusion lines:** Buffalo `customers/google-reviews-by-page.md:513-520` (2026-11-11) carries `Do not quote` / `never quote` bullets alongside `Pool` and `Note:`. *Consequence:* Unless the parser matches only bullets whose label starts with `/`, an exclusion note citing a route risks being parsed as an assignment.

## `forks/status-page-order.md` (#718) & `seed-decision-718.md` correction

- **Point 3 (`inputs.phone`) omits optionality and consumer docs across scopes:** `custom-page.md:99-114`, `extract-unit-specs.md:712`, and `kit/contracts.md:257-268` (2026-11-19) list no `inputs.phone`, and `custom-page` serves all scopes (`map-unit-types.ts:66`, Signpost 5a), including phone-less national/ecommerce sites. *Consequence:* Without documenting `inputs.phone` as used-when-present in `extract-unit-specs.md`, `kit/contracts.md`, and `custom-page.md` `## Input`, phone-less sites risk prep failure or writers ignore the undocumented field.
- **Points 1 & 5 leave a merge-order gap on `inputs.seo.keywords`:** `custom-page.md:133,142` (2026-11-19) fails Step 1 if `inputs.seo.keywords` is missing or `null`, while Point 5 leaves relaxing it to `#721` D7 with no `blocked-by` edge. *Consequence:* If `#718` lands before `#721`, no-keyword `SECONDARY` specs omitting `seo.keywords` fail Step 1 unless `#718` also drops `inputs.seo.keywords` from `custom-page.md:133` (or prep guarantees `[]`).

## `forks/writer-spec-lock-findings.md` (#721) & `seed-decision-721.md` correction

- **Point 5 breaks `check-writing-pages.test.ts:102-107` and exposes `sectionBody` `-1` slice:** `check-writing-pages.test.ts:105-106` (2026-11-19) replaces `lbw`'s H1 with `# Services Teeth Cleaning` without updating the spec and expects `[]`; `check-writing-pages.ts:293` (`sectionBody`) slices at `page.indexOf(...)`, which returns the last character when the hero marker is absent (`-1`). *Consequence:* Adding `seo.h1` to `lbw` turns `check-writing-pages.test.ts:106` red unless that test updates `seo.h1` (or mutates an `## ` heading), and G1 must guard `sectionBody(page, heroId)` with `markers.includes(heroId)` to avoid a spurious H1-mismatch finding when the hero section is missing.

## `forks/write-batch-budget.md`

- **No defect.** `write-content/SKILL.md:108` (`units_per_agent_per_round`), `check-writing-pages.ts:270-271` (`section-missing`), and `write-batch/SKILL.md:34` (`missing_sections` repair) match the stated shape (checked 2026-11-19).
