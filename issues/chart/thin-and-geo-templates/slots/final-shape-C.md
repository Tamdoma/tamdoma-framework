# Final-Shape Check (Slot C), thin-and-geo-templates, 2026-11-22

- **`forks/geo-stem.md` (`Correction 2026-11-22`):**
  1. **Agree on re-recording stage 4 Buffalo IA** under N2: `ia-spine.test.ts` `[ia-c5]` runs `checkPlan(iaRun('buffalo'), ...)` over `fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` (where `geo_area` carries `reads: [homeRead.id]`) and directly asserts `expect(row.read).toBe(homeRead.id)` and `expect(entry!.reads).toEqual([homeRead.id])`; `[ia-c5]` must join the updated/deleted borrow assertions.
  2. **Disagree with `stamp-page-plan.ts` dropping `reads` on `geo_area`/`geo_service`:** `arch-create-ia/scripts/stamp-page-plan.ts` `STAMPED_KEYS` owns only tree-stamped keys and preserves model-authored `reads` (`rest`). If the stamp silently deletes geo `reads` before `check-page-plan.ts` runs, `arch-create-ia/scripts/ia-plan.ts` `entryProblems` (`READS_MISMATCH`) can never catch a model that wrongly writes `reads` on a geo page. Since stage 4 is re-recorded after `local-pages.md` drops geo `reads`, drop `borrows` from `STAMPED_KEYS` and let `check-page-plan.ts` refuse geo `reads`.

- **`forks/split-gate.md` (`Correction 2026-11-22`):**
  - **Misstates C's review and weakens #805:** `leaves-review-C.md` asked to *add* one-template-per-stem uniqueness alongside key validation, not drop key validation. Dropping the filename check lets a single misnamed `templates/service-location-7.json` holding all members of one stem pass, contradicting #805 ("A template file that is not a wireframe stem fails the composition gate") and `page-planner.md` Step 2b. Keep both: (a) every template's members resolve to one stem and no two templates share a stem; (b) `<key>` equals that stem (or lowercase `templateType` only when no other template shares that `templateType`).

- **`forks/thin-state.md` (`Correction 2026-11-22`):** no disagreement (`EXPR_STRUCTURE` confirmed in `_shared/libraries/page-measure.mjs`).

- **`forks/framing-plus-items.md` (`Correction 2026-11-22`):**
  - Bullet 2 adds writer recordings to the paid set for `write-content/kit/templates.md` and `extract-unit-specs.md`, but across `.claude/hooks/tests/fixtures/` `canonical_section_props`/`propsSource` appears in `client-voice-spine` only in raw prompt transcripts (no fixture unit spec uses `service-area-grid`); check before paying to re-record `client-voice-spine`. Also add `design-create-compositions/scripts/verify-composition-rules-fixtures.js` to bullet 3's `normalizeContentAuthority` callers.
