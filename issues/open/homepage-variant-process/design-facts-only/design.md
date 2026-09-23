# Design: design-facts-only

## Binding decisions, verbatim

### forks/exploration-freedom.md · Q2-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q2-A: fixed before variants = client palette with derived scales, logo, client fonts, contrast rules. Design-system aesthetic prose and motion tokens removed; each variant decides color usage, type scale and motion. No post-selection token rebuild. Foreclosed: prose-only cleanup (2-B), post-selection consolidation step (2-C).

### forks/context-trim.md · K5-A
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K5-A: `principles-design.md` is rewritten to cover function only: accessibility, brand fidelity, readable content, working interactions and fidelity to the selected artifact through extraction and build. Taste mandates removed. side-tab, gradient-text, ai-color-palette, overused-font and gray-on-color become advisory named-avoid hints, with rule metadata and audit expectations updated. Real contrast failures stay blocking. Reaches every design-* skill. Foreclosed: keep blocking rules with per-occurrence exceptions (B).

### forks/client-fonts.md · T1-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T1-A: client fonts are client facts from any source. Google-only removed everywhere (F17). overused-font stops blocking. Client families are never flagged. For fonts we choose it is a hint in the planner's named-avoid list. Foreclosed: blocking ban for our picks (B).

Excluded here: Q1-A, Q3-A, Q4-A, K1-A, G1-A and the industry-bounds addition belong to variant-brief-planner. K2-A, K3-A, K4-A, V1-A, V3-A, V6-A, M1-A and M4-A variant-side belong to isolated-variant-workers. P1-A, P2-A, V2-A, V4-A and V5-A belong to rendered-variant-review. M2-A, M3-A and M4-A build parity belong to variant-code-carry. T2-A carry-through, T3-A build side and T4-A belong to client-font-delivery. L1-A, L3-A and L4-A belong to landing-variant-route. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins, and E1-E6 are excluded everywhere. (A)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: fixture tests only, run through package.json scripts. No vanity tests. Each rule change has a fixture that proves the new non-blocking result.
- The blueprint smoke runs on the single-phase fixture, the phase-triple fixture and the live blueprints. (A)
- Negative and edge cases: a real contrast failure still blocks. A rule file with schema drift still blocks. A client-listed family is never flagged. Operator-tooling system fonts still work.
- A phase triple whose content-verify is named from `mockups-prep` fails the smoke. (A)
- Photos with no client image rules get no photo treatment. This is an instruction change in an agent step, so it is checked by reading the owned lines, not by a script. (B)
- End-to-end artifact: this leaf has no browser flow. The real invocation is `bun run test:audit-design-impeccable`, which runs the audit on its fixtures. Its log goes to `.temp/homepage-variant-process/design-facts-only/audit-fixtures.log`, and the check is its exit code.
- Human prerequisites: none.
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/skills/design-create-design-system/SKILL.md`: 56-100 (inputs, no new input, 94 drops invented photo defaults), 114-150 (aesthetic prose, delete), 152 (Purpose, DNA mention), 207 (typography-scale row), 283-295 (Google-only Step 4), 297-310 (Step 4.5, client image rules only), 318 (tokens list, drop motion), 324 (motion exception), 401-406 (font validation), 408-409 (photo checklist), 432. (B)
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`: 108-113 (typography, becomes `client_fonts`), 189-203 (`motion:` block, delete), 205-220 (commented `photo_treatment` block, client rules only, no example defaults). (B)
- `.claude/skills/design-create-design-system/kit/design-system-template.md`: 102 (Google import line), 146-154 (motion rows).
- `.claude/skills/design-create-design-system/kit/quickref.md`: 36, 37, 42. (B)
- `.claude/skills/design-create-design-system/subroutines/tokens/typography-scale.md`: 1-69 (rewrite to record client fonts and the operator-tooling system mode).
- `.claude/skills/_principles/principles-design.md`: 1-28.
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`: 9-18 (rule table), YAML block from 20 (five rule entries).
- `.claude/skills/_shared/libraries/impeccable-design-contract/rules/{side-tab,gradient-text,ai-color-palette,overused-font,gray-on-color}.md`: frontmatter lines 1-12 each, plus the `overused-font.md` body so client families are exempt.
- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/{02-hard-fail-gradient-text,07-hard-fail-side-tab,08-hard-fail-ai-color-palette,09-hard-fail-overused-font,11-hard-fail-gray-on-color}/` plus one new client-font fixture.
- `.claude/skills/test-audit-design-impeccable/SKILL.md`: 72-82 (rule contract and severity table), Process step 3 (104), step 5 (106), step 9 (110) and step 10 (111). The Execution section (59-61), step 6 (107) and step 11 (112) belong to rendered-variant-review. (B)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`: 8 (`Severity`), ~125-127 (rule patterns), 185-247 (`hardFailBlocks`, `runBlueprintSmoke` and the smoke list). New `.claude/skills/test-audit-design-impeccable/test/blueprint-fixtures/single-phase.md` and `phase-triple.md`. (A)
- `.claude/skills/test-audit-deliverable/libraries/rules/design.md`: 19-26, 73-75.
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`: 95.
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`: 104.
Interfaces:
- `primitive.typography.client_fonts` in `tokens.yaml` = `{assets_root, fonts: []}`. `assets_root` is relative to the directory that holds the file. Each font entry has exactly these fields, the same literals as in isolated-variant-workers and client-font-delivery: (B)
  - `family`: string. `roles`: string[]. (B)
  - `faces`: `{weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. (B)
  - `variable_axes`: `{tag: string, min: number, max: number}[]`. (B)
  - `language_coverage`: string[] of subset names, such as `latin` or `latin-ext`. (B)
  - `source`: `local|provider-embed|google|system`. (B)
  - `files`: `{path: string, weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. `path` is relative to `assets_root`. (B)
  - `embed_url`: the exact embed URL, or null. (B)
  - `license_evidence`: string. (B)
  - `access`: `{status: granted|missing|not-needed, evidence: string, owner: client|operator}`. (B)
- Consumed by variant-brief-planner (fonts part of each brief), isolated-variant-workers (client families are fixed) and client-font-delivery (T4-A stop).
- `tokens.yaml` has no `motion:` block. variant-code-carry removes the README and typed-nav references to it. (A)
- Taste rule metadata: `severity: advisory`, `binds_to_pass: 1`, `failure_output.blocks_phase: false`. rendered-variant-review reports these as advisory.
- `photo_treatment` in `tokens.yaml` is optional. It holds only client-supplied image rules, and each rule names its source. With no client rules there is no block. (B)
Exclusions: Google Fonts lines in `design-create-mockup/kit/contracts.md`, `kit/pattern-mockup-template.html`, `libraries/variant-html-template.md`, `subroutines/build/variant-builder.md`, `subroutines/phases/whole-skill-homepage-variants.md` and `subroutines/prep/variant-planner.md` are removed by the leaves that rewrite those files. `subroutines/finalize/variant-assembler.md` Google Fonts lines belong to rendered-variant-review. Page-mockup, components and dev-build-astro font lines belong to client-font-delivery. The `typed-nav-rendering.md` motion-token reference belongs to variant-code-carry. Model and effort pins in `test-audit-design-impeccable/SKILL.md:7-8` are not touched. (A)
- Variant photo treatments stay with the variant builder and `variant-assembler.md` Step 6.5. This leaf does not touch them. (B)
Dependencies: none. The smoke passes on both phase shapes, so this leaf has no merge order with isolated-variant-workers or landing-variant-route. (A)
Credentials: none.
