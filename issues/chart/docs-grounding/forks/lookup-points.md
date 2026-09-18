# Lookup points

## Question
Q14. What triggers a required lookup: installed version newer than the skill's documented version, a named topic list per skill, or both? And which placements are in the first adoption?

### Carries
- Operator: "only in strategic places like subroutines and whenever it needs it".
- Candidate placements (B, S1-S6): dev-build-astro environment-check `:77-111` and whole-skill-default `:229-252` (version and migration evidence before skipping setup or generating config); content config and component-build `:43,57-66`; plugin-dependency-setup `:60-91`; analytics fetch-docs moved before desired-state choices; dev-cf-workers-deploy config generation at its pinned Wrangler version (`SKILL.md:168-169,256`); dev-lens-connector keeps its owned integration boundary (`SKILL.md:183`).

## Findings
- better-than-training (both): the surfaces above, read 2026-09-18.
- model-knowledge (both): "when uncertain" is not a trigger a worker can act on. Searched context7 and Astro AI-tooling docs; no source prescribes call placement.
- Recommendation (both): both triggers. A version gate at environment-check (installed vs documented) plus a short per-skill topic list. Pass package and installed version in the query. Routine reuse of an already validated pattern does not refetch per component.

## Taken
Operator 2026-09-18: "14a"
One shared trigger at three decision boundaries: dependency selection or upgrade, version-sensitive API use, unsupported or erroring pattern; query carries the real question and the version; evidence reused within a run; topic lists guide, never gate. Foreclosed: fixed per-skill topic list as gate.
