# Design: client-font-delivery

## Binding decisions, verbatim

### forks/client-fonts.md · T1-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T1-A: client fonts are client facts from any source. Google-only removed everywhere (F17). overused-font stops blocking. Client families are never flagged. For fonts we choose it is a hint in the planner's named-avoid list. Foreclosed: blocking ban for our picks (B).

### forks/client-fonts.md · T2-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T2-A: with no client fonts, each variant chooses its own as part of its direction. Supplied families and roles stay fixed, unspecified roles are free. The chosen variant's fonts and loading carry through refine, components and build (F19), no token rebuild, no pairing quota. Foreclosed: one design-system pair for all variants (B).

### forks/client-fonts.md · T3-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T3-A: each font carries a delivery note: family, faces used (with variable ranges and language coverage), source (local files, provider embed, Google, system) and license evidence. Local files when the license allows, provider embed when required, same faces in Lens and build. Build font setup, font check and CSP accept these sources. Verification adds focused Google, licensed-local, hosted-kit and system fixtures. Foreclosed: self-hosted only (B).

### forks/client-fonts.md · T4-A
Operator 2026-09-23: "1a | 2a | 3a | 4a"

- T4-A: a missing font license, account access or asset stops the run before variants are shown, naming the missing input and owner. No silent substitution. Open packages and system fonts need no prerequisite. Human-only prerequisite, conditional: the operator/client supplies commercial web rights, kit access or files when a job needs them. Foreclosed: approved stand-in (B).

Excluded here: T1-A's design-system, token, audit-rule and mockup-builder parts belong to design-facts-only, variant-brief-planner and isolated-variant-workers. Here T1-A covers only the Google-only lines in the files owned below. The `client_fonts` token shape belongs to design-facts-only. Copying client font files into `assets/` belongs to variant-brief-planner. The variant's font note belongs to isolated-variant-workers. Checking that fonts render in the variants belongs to rendered-variant-review. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins and E1-E6 are excluded.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: fixture self-tests for the build font check and the input check. Each negative fixture fails with its own message.
- Negative and edge cases: as listed in done-criteria 5 and 10. (B)
- Path base: every note names `assets_root`, relative to the directory that holds the note. Stages copy the files and change only `assets_root`, so `files[].path` and the face identity stay the same from variant to build. Components and build are agent steps, so the nested-local case is checked at each stage with that stage's check on a fixture shaped like that stage's output. (B)
- Kit access: the check reads the recorded `access` and never probes a provider over the network. The responsible owner fixes a `missing` status. (B)
- End-to-end artifact: font delivery here is checked on files, not in a browser. The real invocations are the two self-test commands on fixture projects and variant folders, with logs in `.temp/homepage-variant-process/client-font-delivery/`. Rendered font checks already run in rendered-variant-review and in the build's own verification.
- Human prerequisites: none for the leaf. T4-A's human-only prerequisite is per job (the operator or client supplies web rights, kit access or files). The leaf builds the check that asks for it. It does not need a real licensed font, because the fixtures use open fonts with fake license notes.
- Secrets: none. A provider-embed kit URL is not a secret. If a provider ever needs a token, it goes in the consumer repo `.env`, and this leaf does not add one.

## Leaf architecture
Owned surfaces:
- `.claude/skills/design-create-components/subroutines/build/component-construction.md`: 71-72 only. The rest of Step 1 belongs to variant-code-carry. (B)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md`: 141 only. Line 137 belongs to variant-code-carry. (B)
- `.claude/skills/design-create-components/kit/contracts.md`: a new `_font-delivery.json` section at the end of the file, after `## Naming Convention` (392-402). (B)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`: 150, 196. `subroutines/build/page-builder.md`: 187. `subroutines/finalize/page-assembler.md`: 105. `kit/contracts.md`: 115.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: new Step 6.6 between 180 and 181.
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`: new Step 6.1 between 161 and 163. Step 6 itself belongs to variant-code-carry. (B)
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`: new Step 2.9, after Step 2.6 and before Step 3. Steps 2.5, 2.6, 3 and 6 belong to rendered-variant-review. (B)
- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md`: frontmatter 1-27, Input 40-45, Process 47-131, Step 7.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: 760, 1035.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js`: 163-214. `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`: self-test table 239-243. New `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/`.
- `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`: 23, 72, 125, 143, 159-161. `libraries/tailwind-integration-reference.md`: 150-166. `libraries/performance-checklist.md`: ~755-765.
- New `.claude/skills/_shared/scripts/check-font-delivery.ts` and its fixtures in `.claude/skills/_shared/scripts/fixtures/font-delivery/`.
- `package.json`: new `test:font-delivery` and `test:font-inputs`, both added to `framework:verify:core`.
Interfaces:
- Font note container, the same in the variant `<head>` note, `_font-delivery.json` and `<project_path>/font-delivery.json`: `{assets_root, fonts: []}`. `assets_root` is relative to the directory that holds the note: `assets` in the variant, `_font-assets` in components, `public/fonts` in the build project. (B)
- Font entry, the same schema as `primitive.typography.client_fonts` plus `chosen_by: client|variant`: (B)
  - `family`: string. `roles`: string[]. (B)
  - `faces`: `{weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. (B)
  - `variable_axes`: `{tag: string, min: number, max: number}[]`. (B)
  - `language_coverage`: string[] of subset names, such as `latin` or `latin-ext`. (B)
  - `source`: `local|provider-embed|google|system`. (B)
  - `files`: `{path: string, weight_min: int, weight_max: int, style: normal|italic|oblique}[]`. `path` is relative to `assets_root`. (B)
  - `embed_url`: the exact embed URL, or null. (B)
  - `license_evidence`: string. (B)
  - `access`: `{status: granted|missing|not-needed, evidence: string, owner: client|operator}`. (B)
- Reads from isolated-variant-workers: `<script type="application/json" id="font-delivery">` in each variant `<head>`.
- Reads from variant-brief-planner: client font files in `[output_path]/assets/`.
- Writes beside `_component-map.json`: `_font-delivery.json` and `_font-assets/`. (B)
- Build copy: `<project_path>/font-delivery.json` and `public/fonts/`. (B)
- CLI: `check-font-delivery.ts --dir <dir>` and `--self-test`. (B)
- Output lines: `FONT_INPUT_MISSING family=<family> input=<license|kit-access|files> owner=<client|operator>` and `FONT_NOTE_STALE file=<file> family=<family>`. HALT literals `FONT_INPUT_MISSING` and `FONT_NOTE_STALE`. (B)
Exclusions: no token rebuild after selection. No font pairing rules. No change to how the variant builder picks fonts. No network probe of font providers and no Lens test. `_variant-code/` and `_motion-record.json` beside `_component-map.json` belong to variant-code-carry. (A)
Dependencies: none. The fixtures are hand-made variant folders, component folders and Astro-like `dist` trees. (B)
Credentials: none.
