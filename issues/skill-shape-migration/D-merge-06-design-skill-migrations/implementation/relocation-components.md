# Components Relocation Table

| Current obligation | Keep in SKILL.md | Move to subroutine/library/kit | Verification |
|---|---|---|---|
| Design Thinking | no | `libraries/aesthetic-doctrine.md` | Anchor: `Before extracting components, understand the context and commit to preserving the variant's BOLD aesthetic direction:`; `grep -F` pass. |
| Frontend Aesthetics Guidelines | no | `libraries/aesthetic-doctrine.md` | Anchor: `Section Padding Ownership`; `grep -F` pass. |
| Tailwind-Only Rule | no | `libraries/tailwind-rule.md`, `subroutines/validation/visual-validation.md` | Anchor: `All visual properties MUST be expressed as Tailwind utility classes`; `grep -F` pass. |
| Tailwind Utility Gate | no | `subroutines/build/component-construction.md` | Anchor: `HALT: TAILWIND_GATE_FAILED -- component library contains no Tailwind utility classes.`; `grep -F` pass. Canonical owner restored to the planning brief's default owner; `libraries/tailwind-rule.md` now holds rule vocabulary only and `validation/visual-validation.md` records evidence rather than duplicating the gate. |
| Component Taxonomy 10-category table | no | `libraries/component-taxonomy.md` | Anchor: `The component library uses a **10-category taxonomy**`; `grep -F` pass. |
| Category assignment rules | no | `libraries/component-taxonomy.md`, `subroutines/analysis/gap-analysis.md` | Anchor: `One category per component`; `grep -F` pass. |
| Naming Convention | no | `libraries/naming-convention.md`, `kit/contracts.md` | Anchor: `Components use a prefix that identifies their role in the container + block pattern.`; `grep -F` pass. |
| Full Step 0 to Step 9 procedure | no | `subroutines/phases/whole-skill-default.md` and existing subroutines | Anchors: `**Step 4a -- Variant-Extracted Sections:**`, `### Step 4e: IA Navigation Component Requirements`, `### Step 5.5: Classify Image Eligibility`, `### Step 7b: Build Page Composition Specs`, `HALT: TAILWIND_GATE_FAILED -- component library contains no Tailwind utility classes.`; `grep -F` pass for each destination anchor. |
| Component library output contract | no | `subroutines/phases/whole-skill-default.md`, `subroutines/build/component-construction.md`, `kit/quickref.md` | Anchor: `_component-library.html`; `grep -F` pass. |
| Component map output contract | no | `subroutines/phases/whole-skill-default.md`, `subroutines/build/component-construction.md`, `kit/contracts.md` | Anchor: `_component-map.json`; `grep -F` pass. |
| Component notes output contract | no | `subroutines/phases/whole-skill-default.md`, `subroutines/build/component-construction.md`, `kit/quickref.md` | Anchor: `_component-notes.md`; `grep -F` pass. |
| Image Variants Independence Test | no | `subroutines/phases/whole-skill-default.md`, `subroutines/build/component-construction.md`, `kit/contracts.md` | Anchor: `Independence Test`; `grep -F` pass. |
| Content Shape Coverage Gate | no | `subroutines/analysis/gap-analysis.md`, `subroutines/build/component-construction.md` | Anchor: `No content shapes silently dropped`; `grep -F` pass. |
| IA Navigation Coverage Gate | no | `subroutines/analysis/gap-analysis.md`, `subroutines/build/component-construction.md` | Anchor: `HALT: NAV_COVERAGE_FAILED`; `grep -F` pass. |
| Paragraph Census | no | `subroutines/build/component-construction.md`, `kit/contracts.md` | Anchor: `Paragraph census`; `grep -F` pass. |
| `INVALID_HANDOFF: subroutine required` | no | removed; Direct Mode now routes through `phases/whole-skill-default` | `rg` pass: zero hits in both target skill trees. |
