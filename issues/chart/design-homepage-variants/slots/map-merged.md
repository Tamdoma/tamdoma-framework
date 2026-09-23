# Merged opening map (A + B)

## Destinations
- C1 `design-homepage-variants`: client brand facts (palette, logo, fonts) -> short distinct directions -> 3-4 isolated responsive variants -> review -> chosen variant flows to refine/components unchanged. Includes DNA deletion, reference-fidelity change, design-system prompt cleanup, context trimming, E2E run for a medical aesthetics (injectables + lasers) homepage with 3-4 variants. (both)
- C2 `opus-effort-tiers`: every skill on `claude-opus-5-5` with workload-based effort, applied on the paths that actually run, including pooled batch slots. (both) A reads the operator's "Another chart is using Opus 5.5 everywhere" as a request for this second chart; no such chart exists in `issues/chart/`. B assumed an existing chart. (A, verified by listing)

## Findings
- F1 Design system is already brand-only (colors, fonts, a11y, motion primitives). It still carries copied "commit to a bold aesthetic" prose that contradicts its own boundary (`design-create-design-system/SKILL.md:114-150` vs `:152`). (both)
- F2 Fonts: Google Fonts only (`subroutines/tokens/typography-scale.md:13-39`). A client font that is self-hosted or on the impeccable `overused-font` list (Inter, Roboto, Arial, Plus Jakarta Sans) conflicts with a blocking rule (`_shared/libraries/impeccable-design-contract/rules/overused-font.md`). (B)
- F3 DNA is an active contract: planner, whole-skill route, builder, assembler (`finalize/variant-assembler.md:72-77`), apply-change, contracts, quickref, template text in design-system, context-loading-coverage doc. No consumers outside the two design skills plus `docs/framework-overview.md`. (both, A grep)
- F4 Mandatory reference with one-to-one section order and spacing (`kit/contracts.md:59-67`, `SKILL.md:253`, `one_of exactly_one` on every manifest) is a stronger layout restriction than DNA. Added for website-run-defects A52-A54, a re-skin job. (both)
- F5 Isolation is not guaranteed: `units_per_agent_per_round: 8` puts 3 variants in one worker context. (both)
- F6 Pooled slots ignore worker pins. Blueprint batch dispatch invokes `meta-batch-slot-N` (`.claude/workflow/orchestrator/parallel.md:103`). Those skills set no model or effort, and `inject-context.ts --render` strips the worker's frontmatter. Variant building runs at the orchestrator session's model and effort, not at `design-variant-batch`'s `claude-opus-4-8`. (B found, A verified)
- F7 Count mismatch: blueprints promise 7-10 (files to variant-07), planner makes 3, skill says 5 per wave. (both)
- F8 Context cost: design-dna.md 50 KB, animation libraries about 45 KB loaded into every batch worker, mandatory industry WebSearches (whole-skill query hardcodes 2025). Actual spend has not been measured. (both, B bytes)
- F9 Downstream consumers read the chosen variant HTML and tokens, not DNA: components, page mockups (lock from chosen variant, `kit/contracts.md:104-139`), Lens, refine, content coverage, satellite tokens. (B)
- F10 Model/effort today: 63 opus-4-8, 11 fable-5-1, 1 sonnet, all medium. The only check is "model pinned without effort" (`contracts-verify.ts:323`). Claude Code honors skill `model` and `effort` for `context: fork` (code.claude.com/docs/en/skills). Operator decision 2026-09-12: pins stay per skill. (A)

## Research
- Opus 5.5 frontend: without direction it falls back on default styles, and "avoid a generic AI look" swaps one default for another. Naming specific observed patterns works. Iterate the list. (both) platform.claude.com/.../prompting-claude-opus-5-5
- Effort: medium default and matches Opus 5 at high. Low suits subagents and simple tasks. Use xhigh for runs over 30 minutes. Reserve xhigh and max for measured gains. (both) platform.claude.com/docs/en/build-with-claude/effort
- Practitioners: Anthropic Applied AI (Rajasekaran, Wei, Bricken): distributional convergence, a roughly 400-token aesthetics prompt, load context on demand. (A) Rajasekaran, harness design for long-running apps: a separate rendered evaluator helps, and long loops are costly. (B) Brad Frost: keep a thin brand token layer and let composition vary. (B)

## Forks, in order
C1:
1. `exploration-freedom`: reference fidelity during exploration, what stays fixed, what replaces DNA, and the variant count. These four reshape everything else.
2. `client-fonts`: non-Google and "overused" client fonts vs the Google-only and impeccable font rules.
3. `context-trim`: industry research and motion libraries, mandatory or on demand.
4. `pre-selection-review`: smell checks only, or one rendered distinctness comparison plus one repair.
5. `e2e-proof`: the medical aesthetics run. Fixture source, whether it includes a before/after against the current flow, and who judges.
C2:
6. `effort-table`: the tier per workload.
7. `slot-execution`: how pooled slots get the worker's model and effort.
8. `effort-enforcement`: whether contracts-verify pins the model to opus-5-5 and checks effort values.

## Dependency
The C1 E2E leaf is judged on Opus 5.5. It depends on C2's slot-execution leaf, or else the run uses the session model. No other ordering. (A) B says C1 needs no C2 dependency and wants design approaches compared at a fixed model. (B, held disagreement, resolved inside the e2e-proof fork)
