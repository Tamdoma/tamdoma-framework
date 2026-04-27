# Subroutine Disposition

| Skill | Subroutine | Touched | Schema decision | Rationale |
|---|---|---:|---|---|
| design-create-mockup | `batch/variant-batch` | yes | preserved | Singular dispatch example was updated to plural; body schema did not need upgrade. |
| design-create-mockup | `build/page-builder` | no | deferred | Existing body already owns page build procedure; no schema change required for this migration. |
| design-create-mockup | `build/variant-builder` | no | deferred | Existing body already owns variant build procedure and gates. |
| design-create-mockup | `finalize/page-assembler` | no | deferred | Existing body remains owner for page finalization. |
| design-create-mockup | `finalize/variant-assembler` | no | deferred | Existing body remains owner for notes, validation, and photo treatments. |
| design-create-mockup | `phases/whole-skill-homepage-variants` | yes | upgraded | New proof-case shaped whole-skill phase subroutine for Direct Mode homepage flow. |
| design-create-mockup | `phases/whole-skill-page-mockups` | yes | upgraded | New proof-case shaped whole-skill phase subroutine for Direct Mode page mockup flow. |
| design-create-mockup | `prep/page-planner` | no | deferred | Existing body owns page-mockup preparation. |
| design-create-mockup | `prep/variant-planner` | yes | preserved | Singular JSON example was updated to plural; body schema did not need upgrade. |
| design-create-mockup | `research/industry-trends` | no | deferred | Existing body owns research. |
| design-create-mockup | `validation/above-the-fold` | yes | preserved | Singular helper wording was cleaned; schema unchanged. |
| design-create-mockup | `validation/mobile-first` | yes | preserved | Singular helper wording was cleaned; schema unchanged. |
| design-create-mockup | `validation/visual-validation` | yes | preserved | Singular helper wording was cleaned; schema unchanged. |
| design-create-components | `analysis/gap-analysis` | no | deferred | Existing body already owns content and IA coverage gates. |
| design-create-components | `analysis/section-extraction` | no | deferred | Existing body remains owner for variant section extraction. |
| design-create-components | `analysis/shape-merge` | no | deferred | Existing body remains owner for shape merge. |
| design-create-components | `batch/shape-extraction-batch` | yes | preserved | Leaf-static Task example was rewritten; schema unchanged. |
| design-create-components | `build/component-construction` | yes | preserved | Existing body owns construction, maps, notes, image independence, and now the canonical Tailwind Utility Gate per the planning owner table; schema unchanged. |
| design-create-components | `phases/whole-skill-default` | yes | upgraded | New proof-case shaped whole-skill phase subroutine for Direct Mode. |
| design-create-components | `prep/compute-batch-assignments` | yes | preserved | Singular dispatch example was updated to plural; schema unchanged. |
| design-create-components | `prep/content-shape-extraction` | no | deferred | Existing body remains owner for content shape extraction. |
| design-create-components | `validation/visual-validation` | yes | preserved | Singular helper wording was cleaned; schema unchanged. |

## Context-loading Decision

`design-create-components` intentionally keeps the four new component libraries as `default_load: true` under `context_loading.mode: legacy_full`. The framework context-loading coverage test requires required libraries in legacy-full skills to be default-loaded; this records the scope expansion rather than demoting the libraries and reintroducing the verification failure.
