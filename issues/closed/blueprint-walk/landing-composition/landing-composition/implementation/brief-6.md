# Brief 6 — U6: extraction-prep variant + SKILL.md landing docs (wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u6 (detached at leaf HEAD)

## 1. Goal

Plan D7 tail: extraction prep's `compute-content-batch-assignments` resolves the family rule from the census under `landing_copy_path`; `design-create-compositions` SKILL.md + page-composition note name the landing inputs (done-criteria 2 and 4's doc half; criterion 4's runtime already landed in wave 1).

## 2. Acceptance criteria

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` `inputs:` gains `variants:` with a landing entry `when: {blueprint: [advertising-landing-page]}` requiring `landing_copy_path`, and the website entry `when: {blueprint: [local-business-website, ecommerce-website, national-brand-website]}` keeping `writer_content_path`, `writer_manifest_path`, `ia_path` required. Base required becomes `output_path` plus what both shapes share; base optional becomes `unit_specs_path` + `mockup_path`; `offer_slug` moves into the landing variant's required set (it binds from `blueprint_bindings` — verify binding resolution order in `resolveRequiredContext`/`validateHandoffSchema` variant rules before finalizing: `required` keys under a variant must resolve from handoff inputs; if `offer_slug` cannot resolve there the variant test fails and you return a mismatch, never move the key to base-required silently for the website case).
- Procedure text: under `landing_copy_path`, resolve families via `bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <composition root or the deliverable compositions dir> --landing-census <landing_copy_path> --offer-slug <offer_slug>`; SECONDARY stems (`disclaimer`, `privacy-policy`) take `membership: SECONDARY`, base `landing-page` takes `PRIMARY`. Website path keeps writer-manifest + secondary list. Offer-dir rules (`offer_dir` writes, `path_scope`) unchanged.
- `.claude/skills/design-create-compositions/SKILL.md` `input:`/`Output:` catalog: under `landing_copy_path` the prep route consumes `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md` (no writer manifest, no IA); batch units read `work.items` where `content_files` point into `<landing_copy_path>`; note `offer_slug` is a `blueprint_bindings` input on the landing blueprint.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`: `binding.sources` and `content_source` for landing units use the census-kebab section ids (strip `(...)`, lowercase, non-alnum→`-`, e.g. `Form (CTA)` → `form-cta`) in `section-sequence.md` order; `content_files` list the deliverable files (`landing-page.md`, legal files) — note only; the website rules stay.
- `bun test ./.claude/hooks/tests/landing-composition.test.ts` still 7/10 (criterion-1's three reds await U4; the rest green).

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — inputs, family-rule consumption (~:83-95), offer-dir rules.
- `.claude/skills/design-create-compositions/SKILL.md` — inputs catalog, Output rows, composition files block.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — `content_source`/`binding.sources` rules.
- `.claude/skills/_shared/scripts/family-membership.ts` — census flag usage text (wave-1 landed it).
- `.claude/skills/_shared/libraries/landing-census.ts` — file names the census produces.
- `ponytail.md` at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md.

## 4. Change list and interfaces

Owns: `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, `.claude/skills/design-create-compositions/SKILL.md`, `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`.

- These are contract docs; keep unrelated lines byte-identical.
- Kebab rule text must match `check-candidate-bindings.js`'s `kebabId` (strip `(...)`, lowercase, non-`[a-z0-9]` → `-`, collapse, trim).

## 5. Do-not

- Do not edit `family-membership.ts`, `check-candidate-bindings.js`, blueprint files, or tests.
- Do not weaken website-path text.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. compute-content-batch-assignments inputs + procedure (AC1-AC2).
2. SKILL.md catalog note (AC3).
3. page-composition sources note (AC4).
4. Targeted tests.

Advisory: 3 files, under 18 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/landing-composition.test.ts` (should be 7/10 green; record the criterion-1 reds as U4's).
- `bun test ./.claude/hooks/tests/receiving-contract-draft.test.ts` (variant merge tests green).

## 8. Done-when / report

Landing doc paths name census inputs consistently; website text unchanged. Commit with a `feat(landing-composition):`-style message.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
