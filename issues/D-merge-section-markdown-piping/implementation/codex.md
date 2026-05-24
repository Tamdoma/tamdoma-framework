# Position

The implementation phase should not execute from the current `implementation/plan.md` as written. That file is still the import-time placeholder, while `planning/plan.md` has already become the real inherited decision contract. The immediate implementation-phase job is therefore to synthesize an execution-grade `implementation/plan.md` from the planning decision before any code changes are run.

The planning decision is directionally sound and matches the live framework shape. Tamdoma work is organized as workspace -> blueprint -> phase -> skill -> subroutine, so a writer-to-render markdown contract that crosses `design-create-components`, `dev-build-astro`, `dev-create-pitch`, blueprint Phase Contracts, and verification gates is a framework-owned execution concern, not a consumer-project patch (`.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`). Phase Contracts are also the right place to declare cross-phase promises before downstream phases rely on them (`.claude/docs/framework-overview.md`; `.claude/docs/llm-context.md`).

The strongest implementation shape is a single contract source in the component map: add `markdownFields: string[]` on each relevant component map entry, then have `dev-build-astro` consume that slot for both component-generation guidance and source-side verification. The current planning text leaves "component map or generated data typings" open; implementation should close that choice in favor of the component map because the live verifier already reads `_component-map.json` for `contentArea.proseClasses`, and `design-create-components/kit/contracts.md` already documents optional per-component metadata beside `contentArea`.

The `contentArea` surface should remain prose-container styling and overflow metadata, not the render-type marker. Live docs define `contentArea` as optional and intentionally narrow for prose sections; overloading it would conflict with the existing block-first custom-page model in `design-create-components/kit/contracts.md` and `subroutines/build/component-construction.md`.

The verification work should be two separate blocking gates. `verify-astro-architecture.js` Check 13 should become the source-side gate that proves markdown-declared props are not rendered as bare `{prop}`. A new `verify-markdown-leak.js` gate should scan built HTML and prove rendered output has no user-visible markdown leaks. The framework already models deterministic verification and skill-specific verification-gate scripts as normal post-skill enforcement surfaces (`.claude/docs/validation.md`; `.claude/docs/phase-lifecycle.md`).

`dev-create-pitch` must be included in the first implementation plan. Its `SKILL.md` and `finalize/assemble-pitch-page.md` currently define an Astro page assembly path with no markdown piping contract, while the pitch blueprint uses `dev-create-pitch` phases separately from `dev-build-astro`. Leaving pitch out would preserve the same class of regression on a framework-owned Astro-emitting path.

# Recommended Direction

Rewrite the implementation plan around a tighter execution sequence:

1. Author the missing advisory Phase Contracts rows in all six blueprint files before runtime code changes.
2. Add `markdownFields: string[]` as a top-level optional component-map entry field in `design-create-components/kit/contracts.md`, then update component-construction guidance and examples to emit it for every writer-prose prop that may contain markdown.
3. Update `dev-build-astro` phase docs so component-build and page-assembly always route declared markdown fields through `md()` for block contexts and `mdInline()` for inline contexts.
4. Replace Check 13's fixed name allowlist in `verify-astro-architecture.js` with component-map-driven markdown-field enforcement.
5. Add `verify-markdown-leak.js` and register `markdown-leak-dist` in `dev-build-astro/verification-gates.json` as a blocking development gate.
6. Mirror the contract in `dev-create-pitch`, including a pitch-local output scan or a shared scanner invocation that is explicitly wired into pitch assembly verification.
7. Update `_principles/principles-dev.md` and `.claude/docs/reference-index.md` in the same change set so future skill authors can discover the contract through normal framework lookup surfaces (`.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`).
8. Promote the six blueprint Phase Contracts rows from advisory to blocking only once the runtime owner exists on disk and `framework:verify` can validate the evidence path.

The implementation plan should remove "component map or generated data typings" as an execution fork. Generated typings can carry helpful JSDoc, but the blocking source-side verifier should read one canonical field: component-map `markdownFields`.

# Risks

- The current implementation brief is not execution-grade. If implementation starts from it unchanged, the implementer will either improvise from planning context or miss the planning synthesis decisions.
- A name-based or dual-source markdown detector would recreate the original failure mode. The defect exists because semantic prop names such as `lead`, `quote`, and `statement` escaped the fixed allowlist.
- A dist-only scanner would catch shipped leakage late but would not prove the generator learned the contract. The source-side and output-side gates need to stay co-equal.
- A broad HTML attribute scan could create noisy failures from machine payloads or framework metadata. The scanner should check visible text plus declared writer-content-bearing attributes only.
- Adding `markdownFields` without fixture coverage risks a documentation-only contract. The implementation needs positive and negative fixtures for both component-map enforcement and rendered-output leak detection.
- Pitch is easy to miss because it is not under `dev-build-astro`, but it is still an Astro-emitting framework path. Excluding it would violate the blueprint-agnostic outcome in planning.

# Simpler Alternative

The smallest plausible alternative is to add only `verify-markdown-leak.js`, wire it into `dev-build-astro`, and document `md()` / `mdInline()` more prominently. I do not recommend that path. It catches the already-built symptom but leaves component generation and pitch assembly able to repeat the same mistake.

A better "small" version, if execution must be staged, is to land the component-map `markdownFields` contract plus both `dev-build-astro` gates first, then immediately follow with the pitch mirror before declaring the issue complete. The issue should not move to check with pitch deferred, because the planning acceptance criteria explicitly covers every Astro-emitting blueprint.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md` before implementation begins.
- [ ] Add the six advisory Phase Contracts rows first and verify `framework:verify` accepts the advisory shape.
- [ ] Add `markdownFields: string[]` to the component-map contract as the single render-type source of truth.
- [ ] Update `design-create-components` authoring guidance and examples so writer markdown fields are declared separately from `contentArea`.
- [ ] Update `dev-build-astro` component-build, content-extraction, and page-assembly guidance to consume `markdownFields`.
- [ ] Refactor `verify-astro-architecture.js` Check 13 to read `_component-map.json` and reject bare rendering of markdown-declared props.
- [ ] Expand nested paragraph detection so `md()` and `mdInline()` misuse are both covered in the intended contexts.
- [ ] Add and register `verify-markdown-leak.js` with script, style, pre, and code exclusion plus entity decoding.
- [ ] Add fixture coverage for a passing piped render and a failing bare render.
- [ ] Mirror the markdown-piping contract and output gate in `dev-create-pitch`.
- [ ] Update `_principles/principles-dev.md` and `.claude/docs/reference-index.md` for discoverability.
- [ ] Promote the six Phase Contracts rows to blocking only after the verifier script exists.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`.

## Rebuttal Addendum

Claude's implementation position is useful and largely compatible with the planning synthesis. I agree with its main correction: the placeholder `implementation/plan.md` must be rewritten before execution, and the implementation brief should close tactical choices that planning deliberately deferred. The live framework shape supports that: Tamdoma routes work through workspace, blueprint, phase, skill, and subroutine layers, so this issue needs an execution contract that names the exact skill-local surfaces and verification gates, not another planning recap (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`).

I also agree with Claude on three important implementation choices:

- `markdownFields: string[]` should be a top-level optional field on each `_component-map.json` component entry. That matches the existing top-level metadata pattern beside `astroComponent`, `status`, `source`, `category`, and `contentArea` in `design-create-components/kit/contracts.md`.
- Check 13 should read the component map as the single static render contract, not generated TypeScript comments or a second `_markdown-fields.json` registry. The live `verify-astro-architecture.js` already resolves `_component-map.json` for `contentArea.proseClasses`; reusing that path keeps the verifier aligned with the host codebase.
- `dev-create-pitch` must own its own enforcement lane rather than being checked by `dev-build-astro`. Skills are scoped as one deliverable class, and subroutines execute inside their parent skill rather than crossing into sibling skill ownership (`.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`).

Where I would tighten Claude's recommendation:

1. Do not mandate a new `_shared/utils/markdown-leak-walker.js` runtime helper in the implementation plan. The reference index exposes `_shared/libraries/`, `_shared/constants/`, `_shared/patterns/`, `_shared/schemas/`, and `_shared/subroutines/`, but this checkout does not have an established `_shared/utils/` runtime-helper lane. Planning also resolved this as per-skill enforcement for now. If the implementer discovers a live shared-runtime convention, extraction can be justified then; otherwise the execution plan should keep the two gate scripts skill-local and share only documentation or fixtures when needed (`.claude/docs/reference-index.md`; `.claude/workflow/skill-shape-contract.md`).
2. Do not add a new `// markdown` escape comment. The point of `markdownFields` is to make the markdown render type explicit in the component map. A file-local inverse escape would recreate a parallel authority path. Preserving the existing `// plain-text` escape is enough because it is already part of Check 13's live behavior; new markdown intent belongs in `markdownFields`, not comments.
3. If `dev-create-pitch/verification-gates.json` is introduced, its gate phases must match the pitch blueprint's actual phase names. The pitch blueprint has `assemble`, not `development`; a pitch gate registered for `phases: ["development"]` would not run. The existing pitch Phase Contracts row also uses `blocks_at_target: verify-pitch-motion-mount`, so the lifted motion gate should either keep that id or update the row in the same change. Verification gates run from the skill directory when a matching phase completes, and failing gates block progression before phase advance (`.claude/docs/validation.md`; `.claude/docs/phase-lifecycle.md`).
4. Do not require `markdownFields: []` on container components that do not render markdown fields themselves. Existing optional component-map fields are absent when not applicable. The stricter rule should be: if a component renders writer-authored markdown-bearing props, it must declare a non-empty `markdownFields`; if it only arranges child components, absence is acceptable.
5. Do not encode Claude's nine commit labels as a hard execution contract. The dependency order is right in spirit: Phase Contracts advisory rows first, component-map contract before dev-build consumption, dev-build gate before pitch mirror, then principles/reference-index and regression verification. But the implementation plan should specify ordered workstreams and atomic promotion constraints, not require one commit per sub-step. The issue lifecycle cares that the implementation is coherent and verified, not that the implementer slices history into exactly nine commits.
6. Do not defer all fixture work to a final Workstream F. Each new blocking verifier should land with a minimal positive and negative fixture at the point it becomes enforceable. The final regression pass can still aggregate all fixtures, but a gate without its own fixture is too easy to regress. Framework verification fixtures must live under `.claude/` or tracked `.spec/` fixture paths, not under mutable `issues/` artifacts (`.claude/docs/framework-overview.md`; `.claude/docs/validation.md`).
7. I disagree with Claude's "acceptable starting state" for pitch if `write-draft-pitch-copy` lacks markdown-type annotations. A pitch dist scanner alone would catch leaks late, but it would not make the pitch source-side contract real. If pitch has no existing markdown declaration surface, the implementation plan should either add the smallest pitch-local declaration source or mark that as a blocker before claiming the issue done. The planning acceptance criteria require blueprint-agnostic coverage across every Astro-emitting path.

One more correction to my own independent position: the pitch blueprint's promoted blocking row should use `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` as evidence if the pitch path owns its own gate. The five website, landing-page, and satellite paths should use `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`. That better matches the skill ownership boundary already visible in the pitch blueprint's `design-system-motion` row and the `skill-gate-script` evidence predicate in `contracts-verify.ts`.

My synthesis recommendation is therefore: accept Claude's top-level `markdownFields` placement, component-map-only Check 13 source of truth, and skill-local pitch gate direction; reject the new `// markdown` escape, the mandatory `_shared/utils` runtime lane, empty-array declarations for non-rendering containers, and mandatory commit slicing. The implementation plan should become an ordered, execution-grade brief with pitch-specific phase names and evidence paths, per-gate fixtures, and no new parallel authority surfaces.

## Addendum Log

- (entry) Placeholder scaffold created during issue import.
- 2026-05-24: Codex independent implementation position authored from `implementation/plan.md`, inherited `planning/plan.md`, framework documentation anchors, and live framework surfaces. Claude implementation position was not read.
- 2026-05-24: Codex rebuttal addendum authored against Claude's independent implementation position only. Claude rebuttal content was not read.
