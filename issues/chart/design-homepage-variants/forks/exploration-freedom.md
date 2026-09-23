# Exploration freedom

## Question
Q1 · When a client has a reference site, should variants still copy its section order and spacing?
Q2 · What is fixed before the variants start?
Q3 · What replaces the DNA file?
Q4 · How many variants per homepage?

### Carries
None at open. Related: forks/motion-design.md (opened by the Q3 answer).

## Findings
- Reference: `one_of exactly_one [reference_site_path, reference_url]` on the skill and every subroutine manifest; `kit/contracts.md:59-67` binds section order and spacing one-to-one; origin website-run-defects A52-A54 (re-skin job). (both)
- Design system is brand-only but carries aesthetic prose `design-create-design-system/SKILL.md:114-150`; motion primitives are tokens. Research: practitioner, Brad Frost, "Creating Themeable Design Systems" (bradfrost.com, read 2026-09-23): thin brand layer, composition varies. (B)
- DNA: 1795-line taxonomy, fixed recommended/adjacent/unconventional trio, all variants built in one batch context. Research: better-than-training, platform.claude.com prompting-claude-opus-5-5 #frontend-design-defaults (read 2026-09-23): without direction Opus 5.5 falls back on default styles; naming specific patterns to avoid works. (both)
- Count: blueprints 7-10, planner 3, skill 5 per wave. No practitioner source for an optimum. (both)
- Discovered after answer: motion primitive tokens are consumed by the build (`_shared/libraries/motion-vocabulary/README.md` owns `motion:` token names `duration_scale`, `easing`, `reveal_distance`, `stagger_step`, `enabled_by_default`; `dev-build-astro/kit/pattern-motion-observer.js`). Q2-A removal of motion tokens therefore needs a replacement source for those values; carried into forks/motion-design.md.

## Taken
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q1-A: reference optional. When the handoff marks the job a re-skin the reference binds as today; otherwise it is inspiration or absent and layout is free. Foreclosed: mandatory binding reference for every job.
- Q2-A: fixed before variants = client palette with derived scales, logo, client fonts, contrast rules. Design-system aesthetic prose and motion tokens removed; each variant decides color usage, type scale and motion. No post-selection token rebuild. Foreclosed: prose-only cleanup (2-B), post-selection consolidation step (2-C).
- Q3-A: the planner writes one short brief per variant, each committing to a different page structure, type hierarchy, color usage, image treatment and motion, plus a short named-avoid list from the impeccable rules and observed repeats; each variant builds in its own worker. DNA library, industry-fit table and fixed category trio deleted. Foreclosed: no planner (3-B), curated style list (3-C).
  Answer to the operator's question: the planner is `design-create-mockup/subroutines/prep/variant-planner.md`, the prep step the blueprint `mockups` phase runs (`route: variant-planner`) once before the variant workers. Today it writes `_variant-assignments.yaml` with DNA picks; under 3-A it writes the per-variant briefs each worker reads.
- Q4-A: always 3 variants, fixed in all four blueprints, planner, finalizer and Lens expectations. The E2E run uses the same count. Foreclosed: 4 (4-B), configurable count.
