# Writing scope: independent operator round B

Read 2026-09-29. Consulted INTAKE, writing-scope Question/Carries, related Taken sections, and current repository implementation. Did not read writing-scope Findings or other consultants' slot files. All source paths below are repository-relative.

## Fixed decisions

G1-C means switch now without a preceding paired evaluation. E1 means every moved skill uses `model: claude-sonnet-5-5` and `effort: high`. These are accepted operator decisions, not options to reopen. Sources: `issues/chart/sonnet-writing/forks/evidence-gate.md:24`, `issues/chart/sonnet-writing/forks/sonnet-effort.md:13`.

## Q1. Which exact skills move?

The lists below name product/workflow skills. Slot wrappers are execution infrastructure, not extra copy producers. Their model/effort and dispatch changes must follow the separate batch-routing decision. None of these options changes `_template` or future-skill defaults.

### O1. All eight write-* skills plus the metadata writer — recommended, 9 skills

`write-content`, `write-batch`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-satellite-batch`, `write-network-link-plan`, `write-satellite-publish-cadence`, `test-meta-tag-batch`.

Interpret “All writing skills and batches” as the writing workflow, including its planners, plus the genuine copy batch outside the naming family. This respects the broad wording without migrating unrelated code generation or reviews. It includes satellite parent prep, which writes site chrome. It does not pretend the two planners are long-form authors.

Boundary: `test-audit-technical-seo` direct metadata routes and annotation-driven edits in design/dev remain on their existing model. O1 is a writing-workflow policy, not a guarantee that every possible text edit runs on Sonnet. Choose O5 if that broader guarantee is intended.

### O2. Direct drafting skills and copy batches only, 7 skills

`write-content`, `write-batch`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-satellite-batch`, `test-meta-tag-batch`.

Excludes link planning and cadence planning. This is the narrowest functional copy-production choice offered in the fork, but is less faithful to “all writing skills” as a workflow-wide request. Direct mixed-purpose routes have the same boundary as O1.

### O3. Exact write-* family, 8 skills

`write-content`, `write-batch`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-satellite-batch`, `write-network-link-plan`, `write-satellite-publish-cadence`.

Easy to define, but excludes `test-meta-tag-batch` solely because its prefix is `test-`. I would not select this when the objective is writing behavior rather than naming consistency.

### O4. Broad reading: all write-* skills, all 12 batch workers, and client changelog, 19 skills

`write-content`, `write-batch`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-satellite-batch`, `write-network-link-plan`, `write-satellite-publish-cadence`, `test-meta-tag-batch`, `arch-template-build-batch`, `design-shape-extraction-batch`, `design-compose-batch`, `design-variant-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-schema-batch`, `test-check-batch`, `test-rendered-satellite-batch`, `cast-draft-changelog`.

This treats “batches” as an independent universal category and changelog as writing by its advertised purpose. It changes wireframing, design, Astro assembly, extraction, schema recommendations and review, not just copy. It can make one homogeneous Sonnet/high pool possible if wrappers also move, but routing convenience is not a reason to expand the product scope. It still does not migrate every non-batch copy-edit surface.

### O5. Writing workflow plus known mixed-purpose copy-edit surfaces, 12 skills

`write-content`, `write-batch`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-satellite-content`, `write-satellite-batch`, `write-network-link-plan`, `write-satellite-publish-cadence`, `test-meta-tag-batch`, `test-audit-technical-seo`, `design-create-mockup`, `dev-build-astro`.

Includes the parent SEO metadata routes and design/dev annotation edits. Because pins apply to whole skills, this also moves non-copy work performed by those three mixed-purpose parents. Their unrelated batch workers remain separate skills and do not move automatically. Prefer this only if “all writing” explicitly includes those mixed-purpose routes. Do not invent route-specific model overrides or split skills as an unrequested scope workaround.

## Why these boundaries

- **F1. Three batch workers author copy.** `write-batch` writes pages, `write-satellite-batch` writes bodies and evidence metadata and handles repairs, and `test-meta-tag-batch` generates search metadata. Sources: `.claude/skills/write-batch/SKILL.md:3`, `.claude/skills/write-satellite-batch/SKILL.md:3`, `.claude/skills/test-meta-tag-batch/SKILL.md:3` and `:18`. Their use of the pool is an execution detail, not a reason to include all other workers.
- **F2. The other nine batches have different jobs.** `arch-template-build-batch`, `design-shape-extraction-batch`, `design-compose-batch`, `design-variant-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-schema-batch`, `test-check-batch`, `test-rendered-satellite-batch`. Each skill's `SKILL.md:3` describes its wireframe, shape, JSON, HTML, extraction, Astro, schema or review output. Writing an artifact is not the same as authoring copy. Mockup variants explicitly preserve supplied copy (`.claude/skills/design-create-mockup/subroutines/build/variant-builder.md:132`).
- **F3. Both planners belong to the writing workflow without drafting page bodies.** Link planning discovers citations and allocates anchor types (`.claude/skills/write-network-link-plan/SKILL.md:5`). Cadence generates titles, topics and rationales but prohibits article prose (`.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md:3`). O1 includes them because of the operator's workflow-wide wording, not because prose benchmarks establish a gain for their planning tasks.
- **F4. Changelog is a misleading extra if classified by description alone.** It describes client-facing drafting (`.claude/skills/cast-draft-changelog/SKILL.md:4`), but current code parses supplied narrative and formats its claim text (`scripts/render-changelog.ts:8`, `:23`, `:55` in that skill). A model change does not replace the source text with newly generated prose. Exclude under O1. O4 makes inclusion explicit rather than silently treating it as necessary.
- **F5. Generic defaults are not writing scope.** `.claude/skills/_template/SKILL.md:7` includes architecture/dev examples, and `:25`/`:26` supplies Opus/medium defaults for every category. Keep that default, and the generic `meta-create-skill/kit/skill-template.md:7` and `partitioned-skill-template.md:7`, outside this migration. Validation must distinguish selected skills from generic defaults. If future writing defaults are desired, that is a separate policy decision, not an automatic global replacement.

## Pitfalls

- **R1. Parent-only or worker-only changes miss actual copy or block dispatch.** Satellite prep writes `chrome.json` (`.claude/skills/write-satellite-content/subroutines/phases/prep.md:52`). Workers execute through wrappers whose pin must match both model and effort (`.claude/hooks/infrastructure/effort-guard.ts:99`). O1/O2/O3/O5 require selective batch routing. O4 still requires changing wrappers to high.
- **R2. Do not claim O1 changes every metadata path.** The SEO parent's local/national/ecommerce metadata routes are independently callable (`.claude/skills/test-audit-technical-seo/SKILL.md:206`, `:212`, `:215`, `:340`). This is the concrete cost of leaving mixed-purpose parents out. O5 includes them transparently.
- **R3. Whole-skill pins cannot distinguish copy work from other work in mixed-purpose skills.** Mockup refinement derives a replacement string and dual-writes it (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:169`). Astro content annotations apply accepted text (`.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md:75`). O5 moves their full skill execution, not just those subroutines.
- **R4. The existing oracle would reject every selective option.** Global Opus expectation and default-medium effort live at `.claude/workflow/scripts/contracts-verify.ts:340`; the all-worker/all-slot comparison is at `:435`. Scope must be represented explicitly while preserving unrelated assignments. E1 also supersedes satellite parent's low pin. This is implementation work, not an argument to weaken E1.

## Research line

**E1 — Tier: primary, local implementation. Read 2026-09-29.** Sources: the three copy-worker descriptions in F1, planner instructions in F3, changelog rendering in F4, generic template in F5. Finding: artifact names alone produce the wrong migration set. There are 12 batch workers, three dedicated copy-writing batches, two write-prefixed planners, and known mixed-purpose text-edit routes. These sources determine scope more directly than an external model benchmark. No model-knowledge inference is needed for that inventory.

**Recommendation: O1, nine named skills at Sonnet 5.5 high, with its direct-route boundary stated explicitly.** It best matches the writing-workflow wording. Use O5 if the operator instead means every known model-authored copy route. Do not select O4 merely to avoid solving mixed-model slot routing.
