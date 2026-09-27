# Design: variant-brief-planner

## Binding decisions, verbatim

### forks/exploration-freedom.md · Q1-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q1-A: reference optional. When the handoff marks the job a re-skin the reference binds as today; otherwise it is inspiration or absent and layout is free. Foreclosed: mandatory binding reference for every job.

### forks/exploration-freedom.md · Q3-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q3-A: the planner writes one short brief per variant, each committing to a different page structure, type hierarchy, color usage, image treatment and motion, plus a short named-avoid list from the impeccable rules and observed repeats; each variant builds in its own worker. DNA library, industry-fit table and fixed category trio deleted. Foreclosed: no planner (3-B), curated style list (3-C).
  Answer to the operator's question: the planner is `design-create-mockup/subroutines/prep/variant-planner.md`, the prep step the blueprint `mockups` phase runs (`route: variant-planner`) once before the variant workers. Today it writes `_variant-assignments.yaml` with DNA picks; under 3-A it writes the per-variant briefs each worker reads.

### forks/exploration-freedom.md · Q4-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q4-A: always 3 variants, fixed in all four blueprints, planner, finalizer and Lens expectations. The E2E run uses the same count. Foreclosed: 4 (4-B), configurable count.

### forks/context-trim.md · K1-A
Operator 2026-09-23: "1a | 2a | 3a | 4a - do the prototyping yourself, or leave it for the lifecycle part | 5a |"

- K1-A: the planner researches only to fill a real gap (unfamiliar audience, business, reference) and keeps the finding and source in the brief. No fixed queries, trend counts, year or per-variant searches. Foreclosed: no research (B), mandatory searches (C).

### forks/operator-guidance.md · G1-A
Operator 2026-09-23: "g1a"

- G1-A: one guidance step before the planner runs. Guidance already given is reused. If none was given, the operator is asked once for direction, things to avoid and optional references, and "explore freely" is a valid answer. The operator's words go into `handoff.inputs.client_direction`, declared in the skill and planner contract. Every brief keeps the hard requirements and avoids and reads the softer direction its own way. The variant-01 baseline rule is removed (`variant-planner.md:142-149`). A reference URL alone never means re-skin. Conflicting requirements are clarified before planning. Foreclosed: optional-only guidance (G1-B), variant-01 baseline (G1-C).

### forks/operator-guidance.md · Operator addition (industry bounds)
Operator 2026-09-23: "One more thing, when the agent explores freely, it has to explore within industry standards. So it shouldn't be building agency type layouts for a medical aesthetics company, for example."

- Free exploration (including "explore freely") stays inside the client's industry norms. The planner keeps its web research of the industry (`variant-planner.md:97-109`, Step 4). It turns that research into a short industry frame covering what visitors of this industry expect: tone, key sections, trust and booking patterns, and layout types that don't fit (for example agency or portfolio-style experimental layouts for a medical clinic). Every brief follows the frame, and variety happens inside it.
- The frame is researched per job, not taken from a fixed industry table. This keeps the chart's lock ("no hardcoded design") and Q3-A's deletion of the industry-fit table.
- The P2 review treats the frame's shared conventions like G1 hard requirements: sharing them is not a repeat that needs repair.

### forks/motion-design.md · M1-A
Operator 2026-09-23: "1a | 2a - but it also gets created with variants. The variants are shown to the client, always (through Lens, look it up) | 3a | 4a"

- M1-A: the brief states what moves, why, what drives it and what makes it distinct. The builder invents the choreography. A small reference seeded from sources/motion-techniques.md (corrected per F15) plus the useful parts of the three engine files is loaded on demand, written as examples, never a menu. Native CSS/WAAPI first, an engine only where the builder justifies it. It grows when a run exposes a gap. Foreclosed: effect catalogue (B), no reference (C), technique quotas per brief.

### forks/fable-review.md · V1-A
Operator 2026-09-23: "1a | 2a | 3a | 4a | 5a | 6a | effort chart: | 1a | 2a | Build: | 1a"

- V1-A: one self-contained HTML file per variant (`variant-NN-[slug].html`, motion CSS/JS inline), shared binary assets (logo copies, SVG textures, local fonts) in one sibling `assets/` folder referenced relatively. The assembler and content-verify globs ignore `assets/`. Evidence: generate-gallery.ts:14-17 lists top-level .html only. Other consumers are listed in slots/fable-review.md FB1. Foreclosed: folder per variant.

### forks/e2e-proof.md · Prototype evidence (finding for implementation)
- Finding for implementation: the planner must give each variant a different section order and name the layouts to avoid, not only a different look.

Excluded here: Q2-A, K5-A and T1-A belong to design-facts-only. M1-A's motion reference and the builder side belong to isolated-variant-workers. This leaf owns only M1-A's brief content (what moves, why, the driver, what makes it distinct). V1-A is copied here because the planner fills `assets/`; the builder side of V1-A belongs to isolated-variant-workers. K2-A, K3-A, K4-A, V1-A, V3-A, V6-A and M4-A belong to isolated-variant-workers. P1-A, P2-A (the revised brief after a converged review), V2-A, V4-A and V5-A belong to rendered-variant-review. M2-A and M3-A belong to variant-code-carry. T2-A, T3-A and T4-A belong to client-font-delivery. L1-A, L3-A and L4-A belong to landing-variant-route, including the landing blueprint count. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins, and E1-E6 are excluded. (A)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: `verify-variant-plan.ts --self-test` runs pass and fail fixtures on parsed data fields only: the count, readable files, complete inputs, non-empty briefs and declared IDs. No heading or wording checks. The hook tests cover `at_most_one`. The generator fixture runs through the real `make-batch-handoffs.sh` and `check-batch-reads.ts`. (B)
- Negative and edge cases: the wrong count, a missing or empty brief, a unit missing a key, a dangling `spec_path`, an undeclared requirement id, a missing requirement id, conflicting direction, `reskin` without a reference, and both reference keys. (B)
- Semantic cases are judged, not checked: the same structure in different words, and shared structure required by a hard requirement. They are examples in the planner's self-check step. rendered-variant-review holds the matching reviewer cases. (B)
- End-to-end artifact: the planner is an agent step, so the real invocations are the checker over fixture plans shaped like planner output, and the batch generator over the generator fixture. Log, plans and handoffs go to `.temp/homepage-variant-process/variant-brief-planner/`, and the check is the exit code. The generator's log dir is a `.spec` logs lane, because the generator rejects `.temp` log paths (`make-batch-handoffs.sh:121-124`). (B)
- Human prerequisites: none. The operator answers `client_direction` at runtime through the existing `MISSING_INPUT` flow (`.claude/workflow/orchestrator/halt.md:85-140`), which reuses guidance already given (Scenario A) or asks once (Scenario B).
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`: 1-305, except the `landing` input and the landing data block, which landing-variant-route owns. That covers one_of 21-24, the Google Fonts token read 85-89, Step 4 web research 97-109 (required per-job industry-frame research with sources, plus an optional gap step), DNA 111-140 (delete), the variant-01 baseline 142-149 (delete), the assignments schema 151-197, `units_per_batch: 8` at 199-215, the manifest 217-233, validation 282-298, and a new self-check step. (B)
- `.claude/skills/design-create-mockup/SKILL.md`: inputs 17-69 (add `client_direction` to `required` after 30, replace `variant_styles` 44-47 with `reskin`, one_of 66-69). The new `landing` input entry after 65 belongs to landing-variant-route. Also the library entry 75-76, the `design-dna.md` context_loading entries (90, 113, 119, 125, 134, 139), `research/industry-trends` 135-136 and row 218, `unique_inputs` 169-171, `parallel_notes` 172-175, the DNA ownership row 246 and the reference-constraint rule 253. (B)
- `.claude/skills/design-create-mockup/libraries/design-dna.md`: delete.
- `.claude/skills/design-create-mockup/subroutines/research/industry-trends.md`: delete.
- `.claude/skills/design-create-mockup/kit/contracts.md`: 5-19 (DNA notes), 21-29 (distribution trio), 59-67 (reference binding becomes re-skin only), 91-96 (variant metadata DNA), 151-158 (Trends Applied).
- `.claude/skills/design-create-mockup/kit/quickref.md`: 5, 61.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`: frontmatter 10-41 (inputs, one_of 30-33, output descriptions), Step 1 70-78, Step 4 97-116, Step 5 117-125, Step 7 Decisions line. (B)
- The one_of lines in `page-assembler.md:31`, `variant-builder.md:60`, `page-builder.md:60`, `whole-skill-page-mockups.md:45`, `whole-skill-mockup-refine.md:39` and `page-planner.md:22` (all under `.claude/skills/design-create-mockup/subroutines/`). One-line mode change only. `whole-skill-homepage-variants.md` is deleted by isolated-variant-workers and is not edited here. (B)
- `.claude/hooks/types/contracts.ts`: 23. `.claude/hooks/validation/validate-handoff-schema.ts`: 111, 673-680. Plus a new test in `.claude/hooks/tests/`.
- `.claude/workspaces/website/blueprints/local-business-website.md`: 335, 743, 745-748 (input list, adds `client_direction`) and 752. `national-brand-website.md`: 329, 754, 756-759 and 765. `ecommerce-website.md`: 328, 737, 739-742 and 746. The rest of each Phase 4b or 4e section belongs to isolated-variant-workers. (B)
- New: `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts`, `.claude/skills/design-create-mockup/test/variant-plan-fixtures/` (including `generator/`), and the `test:variant-plan` script in `package.json`. (B)
Interfaces:
- Brief path: `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`. Free Markdown that covers structure, type, colour, imagery, motion, fonts, avoids, hard requirements and the industry frame, plus research when it filled a gap. No fixed headings. (B)
- Manifest `[output_path]/manifest.yaml`: `blueprint` (repo-relative blueprint path), `output_dir` (the mockups directory, repo-absolute with a leading `/`) and `units[]`. Each unit: `unit_id`, `unit_type: variant`, `path: variant-NN-[slug].html`, `spec_path`, `tokens_path`, `content_files`, `ia_path`, `asset_paths`, `reference_path`. `path` is relative to `output_dir` and is the only key the generator rebases. All other paths are repo-relative. isolated-variant-workers consumes the same literals. (B)
- Generator command, the same literal in isolated-variant-workers apart from the leaf name: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/<leaf>/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`. (B)
- `_variant-assignments.yaml`: `meta.total_variants: 3`, `meta.business_type`, `client_direction`, `hard_requirements[]` (`id`, `text`), `industry_frame` (`summary`, `sources[]`), `research[]` (`finding`, `source`), `variants[]` (`id`, `slug`, `brief_path`, `path`, `section_ids[]`, `requirement_ids[]`). rendered-variant-review reads `hard_requirements`, `industry_frame` and `section_ids`. (B)
- `_batch-assignments.yaml`: `units_per_batch: 1` and `batches: [{batch_id, unit_ids}]`, one unit per batch. (B)
- `asset_paths`: files under `[output_path]/assets/`, copied there by the planner (logo copies, client font files). A client font file keeps its path under the tokens `assets_root`, so the variant note can use `assets_root: "assets"` with the same `files[].path`. Allowed types are `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf`. A client `.otf` ends `HALT: MISSING_INPUT` naming a `.woff2` or `.ttf` build of that font and the client as owner. (B)
- Handoff inputs: `handoff.inputs.client_direction` (string, required), `handoff.inputs.reskin` (boolean, optional).
- one_of mode literal: `at_most_one`.
- Fonts in the brief: client families from `primitive.typography.client_fonts.fonts` are fixed. The brief also lists fonts available to the variant: licensed local files already in `asset_paths` and hosted kits whose `access.status` is `granted`. Other roles are left to the variant. (B)
Exclusions:
- `whole-skill-homepage-variants.md` (deleted there), `variant-builder.md` beyond its one_of line, `kit/contracts.md` 49-57 and 69-89, the blueprint phase triple, the rest of each Phase 4b or 4e section and SKILL.md 159 belong to isolated-variant-workers. `variant-assembler.md` Step 2 belongs to isolated-variant-workers, and Steps 3 and 6 belong to rendered-variant-review. The landing blueprint, the `landing` input and the `landing-variants` route belong to landing-variant-route. The revised brief `variant-NN-brief-r1.md` is written by rendered-variant-review. (B)
- `bun run hooks:verify` rewrites `.claude/hooks/tests/context-loading-coverage.md`. This leaf commits the regenerated file. On a merge conflict, re-run `bun run hooks:verify` and commit its output. (A)
Dependencies: none. The brief, manifest and generator literals are fixed above and repeated in isolated-variant-workers. (B)
Credentials: none. The planner's research uses the existing WebSearch tool.
