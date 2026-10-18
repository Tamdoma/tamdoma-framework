# Brief 4 — U4: receiving contracts + landing blueprint split (wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/landing-composition-u4 (detached at leaf HEAD)

## 1. Goal

Plan D1 + D2: landing composition runs the website's three-phase topology; the prep/finalize receiving contracts gate their inputs on `blueprint` variants instead of IA/writer manifest (done-criteria 1 and 2's contract half).

## 2. Acceptance criteria

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` `phases:` frontmatter: `composition-maps` (`design-create-compositions`, `route: prep`) is replaced by three entries mirroring `local-business-website.md:111-124` exactly — `composition-maps-prep` (`design-create-compositions`, `checkpoint: false`, `route: prep`), `composition-maps` (`design-compose-batch`, `checkpoint: false`, `parallelizable: true`), `composition-maps-finalize` (`design-create-compositions`, `checkpoint: false`, `route: finalize`, `inputs: {output_path: /.spec/workspaces/[workspace]/deliverables/design/compositions/[project]/}`).
- Phase-table row `| composition-maps | design-create-compositions | prep | No |` (~:390) becomes the three rows matching website :559-561 (`composition-maps-prep | design-create-compositions | prep | No`, `composition-maps | design-compose-batch | execution | No`, `composition-maps-finalize | design-create-compositions | finalize | No`).
- Check rows `landing-composition-check` (PCC-LAND-012), `landing-composition-relational-audit` (PCC-LAND-013), `landing-composition-contrast-audit` (SCA-LAND-001), `landing-canonical-data-source-coverage` (PCC-LAND-026), `landing-image-prop-wiring` (IPW-LAND-001): producer-phase column `composition-maps` → `composition-maps-finalize`. Handoff row `local-business-component-audit-composition-handoff` (~:1423) consumer column `composition-maps` → `composition-maps-prep`.
- Phase 3d prose (~:747-774): rename `composition-maps` to the three-phase description matching website's Phase 4 prose (:982 area); input list drops `landing-page-variants.md`, uses `landing_copy_path` (landing copy deliverable dir) where `writer_content_path` stood, and names the census files (`landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md`) instead of manifest/IA; `_composition-notes.md` described at `output_path` root.
- `subroutines/prep/page-planner.md` `inputs:` frontmatter becomes exactly:
  ```yaml
  inputs:
    required:
    - component_map
    - offer_slug
    optional:
    - mockup_path
    variants:
    - when:
        blueprint:
        - advertising-landing-page
      required:
      - landing_copy_path
    - when:
        blueprint:
        - local-business-website
        - ecommerce-website
        - national-brand-website
      required:
      - ia_path
      - wireframes_path
      - writer_content_path
      - writer_manifest_path
    ```
  (`families_path` was never an input here — `compute-content-batch-assignments` writes the shared `family-path` file directly; keep the doc's existing prose about families.)
- `subroutines/finalize/composition-validator.md` `inputs:` becomes exactly:
  ```yaml
  inputs:
    required:
    - output_path
    - component_map
    - design_system_path
    optional:
    - unit_specs_path
    - component_root
    variants:
    - when:
        blueprint:
        - advertising-landing-page
      required:
      - landing_copy_path
      - offer_slug
    - when:
        blueprint:
        - local-business-website
        - ecommerce-website
        - national-brand-website
      required:
      - ia_path
      - writer_content_path
      - writer_manifest_path
    ```
- Both contracts' procedure text: where the website path reads IA/unit-spec/writer-manifest, add the landing path. Planner: under `landing_copy_path`, read the census via `bun .claude/skills/_shared/scripts/read-landing-census.ts <landing_copy_path>` — you create that tiny CLI in this unit (see below); NEVER reimplement census rules; `plan.yaml` = `custom_pages.pages:[{slug:'landing-page', url:'/<offer_slug>', content_file:'landing-page.md'}]`, `secondary_pages.pages` = disclaimer+privacy-policy SECONDARY entries, `template_types.count:0`, one batch `[landing-page]`, `page_type_counts` per the Output shape; manifest contract gains `custom` unit (`content_files: [<landing_copy_path>/landing-page.md]`, `members: null`, `wireframe_path: null`, `mockup_path` null when unbound); `binding.sources`/`content_source` for landing sections = kebab-cased census section ids (strip `(...)`, lowercase, non-alnum → `-`) in sequence order.
- Validator: under `landing_copy_path`, Gate 0 command becomes `bun .claude/skills/_shared/scripts/family-membership.ts check --compositions <output_path> --landing-census <landing_copy_path> --offer-slug <offer_slug>`; Gate 12 command becomes `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <landing_copy_path> <component_map> <output_path> - --landing-census <landing_copy_path> --offer-slug <offer_slug>` (the `-` is the absent ia_path positional). Keep website commands verbatim.
- Criterion-1 tests green: `bun test ./.claude/hooks/tests/landing-composition.test.ts` — the three `criterion 1` tests pass (prep + finalize drafts RESOLVE and admit; phase order check). Other tests green except `composition-spine`'s landing describe (recording is a later unit).

## 3. Read-first

- `.claude/workspaces/website/blueprints/local-business-website.md` :108-125 (phase shape to mirror), :555-575 (phase-table), :975-995 (Phase 4 prose), :1630-1645 (check rows).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` :104-115, :385-395, :740-780, :1420-1450.
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — inputs :6-27, procedure, Output yaml, manifest contract :159-197.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — inputs :10-36, Gate 0 :60-70, Gate 12/13 :300-330.
- `.claude/hooks/tests/landing-composition.test.ts` — the criterion-1 assertions your edits must satisfy (bind `landing_copy_path`, `component_map`, `offer_slug`; no `ia_path`/`writer_content_path`).
- `ponytail.md` in the implement-issue skill folder (at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md — absolute path).

## 4. Change list and interfaces

Owns: `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`, `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/skills/_shared/scripts/read-landing-census.ts` (new).

- `read-landing-census.ts`: argv[2] = census dir, prints `JSON.stringify(readLandingCensus(dir), null, 2)`; `LandingCensusError` → stderr + exit 1 naming the file; usage line on missing arg. Mirror `family-membership.ts`'s import/usage style. This is the one documented entry point subroutine docs cite for census reads (a `bun -e` incantation in a doc is the fragile option).

- `inputs.variants[].when.blueprint` matches `handoff.blueprint` verbatim — machinery already exists (`variantConditionMatches`); this is contract text only, no code.
- `variants` merge rule (verify in `subroutine-registry.ts` `mergeVariants` before editing): required union; optional union; `when:` + `required:`/`optional:` may coexist. If your read shows different merge semantics, return a mismatch naming the real rule.
- Keep every unchanged line byte-identical; these are contract docs read by resolvers.

## 5. Do-not

- Do not edit `check-candidate-bindings.js`, `family-membership.ts`, `offer-routes.ts`, `reserve-offer.ts`, or any `.claude/hooks/tests/*` file.
- Do not change website blueprint or website variant behavior.
- Do not add inputs (`wireframes_path`, `families_path`, `unit_specs_path`) to landing variants beyond the lists above; the leaf test asserts exact key sets.
- Mismatch path: return a mismatch with evidence to the plan author; the exception is a revised brief from A.

## 6. Ordered steps

1. Blueprint frontmatter + phase table + check rows (AC1-AC3).
2. Blueprint Phase 3d prose (AC4).
3. `page-planner.md` inputs + census procedure (AC5, AC7).
4. `composition-validator.md` inputs + Gate 0/12 landing commands (AC6, AC8).
5. Targeted tests (section 7).

Advisory: 3 files, under 24 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/landing-composition.test.ts` (criterion 1 must pass; all of 3-6 already pass).
- `bun test ./.claude/hooks/tests/receiving-contract-draft.test.ts ./.claude/hooks/tests/handoff-schema-variants.test.ts` (existing variant contract tests must stay green).
- `bun test ./.claude/hooks/tests/composition-spine.test.ts` (all but the landing describe green).

## 8. Done-when / report

Criterion 1 green, variant tests untouched, blueprint mirrors website topology. Commit with a `feat(landing-composition):`-style message naming the three-phase landing composition.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
