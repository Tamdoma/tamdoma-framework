# Position

The implementation should treat the planning synthesis as authoritative and treat the current implementation brief as stale scaffolding. `implementation/plan.md` still says "Pending" and still names `_shared/libraries/motion-utilities/`, while the synthesized planning decision moved to a split host: shared vocabulary contract under `_shared/libraries/motion-vocabulary/`, Astro runtime assets under `dev-build-astro/kit/`, and pitch runtime assets plus a real pitch verifier under `dev-create-pitch/`. The first implementation-synthesis action should therefore be to rewrite `implementation/plan.md` from the synthesized planning checklist before any execution agent starts coding.

The right execution shape is a bounded framework patch, not a broad redesign. Tamdoma work flows through workspace blueprints, phases, skills, subroutines, and deterministic verification, so the implementation must update the producer skills, the generated-runtime owner, the pitch build path, and the blueprint Phase Contracts in one coherent chain rather than only documenting motion in one place (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`). The implementation should preserve `data-animate` as the single attribute API because the live mockup libraries already use it in `animation-strategy.md`, `motion-patterns.md`, and `gsap-patterns.md`; introducing `data-reveal` would create a parallel convention instead of fixing discoverability.

I recommend landing the work in eight ordered slices: design-system token/template carve-out, shared vocabulary contract, Astro runtime assets and verifier, pitch runtime assets and verifier, downstream design/mockup/component re-pointing, blueprint Phase Contracts, documentation/reference-index alignment, and regression verification. This follows the framework's split between skills as deliverable owners, subroutines as execution procedures, and script-level gates as deterministic verification (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

The implementation should not put browser CSS or JavaScript under `_shared/libraries/`. That folder currently contains contract/docs libraries such as `copywriting`, `humanizer-contract`, `impeccable-design-contract`, and `html-artifact-fidelity.md`; the live runtime-template pattern is in `dev-build-astro/kit/` with files like `pattern-layout-template.astro` and `pattern-component-template.astro`. The shared folder should define the vocabulary and ownership rules; runtime templates should live with the skill that mounts them into generated output (`.claude/docs/reference-index.md`, `.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

1. Refresh `implementation/plan.md` before execution. Replace the placeholder text with the synthesized execution contract from `planning/plan.md`, preserving the required `## Inherited Intent Snapshot`, `## Framework Anchors`, and `## Doc/Code Tensions` sections. This matters because `plan.md` is the canonical judge file for the phase, and the implementation plan currently points at an obsolete `_shared/libraries/motion-utilities/` host.

2. Update `design-create-design-system` narrowly. Amend the skill's current "animations are mockup-owned" language so choreography and aesthetic animation remain mockup-owned, while motion primitives and accessibility defaults become design-system-owned. Add a constrained `motion:` block next to the existing `accessibility.reduced_motion` block in `pattern-tokens-template.yaml`, and add a matching Motion section beside the existing Reduced Motion section in `design-system-template.md`. This is an explicit expansion of the token surface, not a silent reversal of the old exclusion (`.claude/docs/framework-overview.md`, `.claude/skills/_principles/principles-design.md`).

3. Create `.claude/skills/_shared/libraries/motion-vocabulary/` as a contract-only shared library. It should document allowed `data-animate` values, `data-delay`, tier ownership, reduced-motion expectations, no-scroll-jacking constraints, and the boundary between universal primitives and mockup choreography. The folder name fits the existing shared-library role better than `motion-utilities`, which sounds like runtime code (`.claude/docs/naming-convention.md`, `.claude/workflow/skill-shape-contract.md`).

4. Add Astro runtime templates under `dev-build-astro`. Add `kit/pattern-motion-styles.css` and `kit/pattern-motion-observer.js`, then update the relevant Astro template/mount guidance so generated projects import the motion CSS once through the existing global CSS path and initialize the observer at layout level. The observer should use `astro:page-load` and cleanup-compatible patterns because `pattern-layout-template.astro` enables View Transitions and `view-transitions-guide.md` requires DOM scripts to re-run after navigation. Extend `scripts/verify-astro-architecture.js` with a focused motion check rather than adding a separate verifier unless the function becomes unwieldy (`.claude/docs/validation.md`, `.claude/skills/_principles/principles-dev.md`).

5. Add the pitch equivalent as a real gate. `dev-create-pitch` has `kit/` and subroutines today, but no `scripts/` folder. Add a script such as `scripts/verify-pitch-motion-mount.js`, plus pitch-side runtime assets or a documented import of the Astro kit assets if the implementation proves reuse is cleaner. Update `subroutines/finalize/assemble-pitch-page.md` to mount and invoke that gate, but do not treat the markdown note as the enforcement layer. Skill-specific verification gates are a recognized validation layer, and Phase Contracts should point at script evidence (`.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

6. Re-point the design chain without broad rewriting. Update `design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, and `gsap-patterns.md` so they cite the shared vocabulary and stop presenting local-business-specific wording as the universal motion contract. Update component extraction/build instructions only where needed to preserve `data-animate` and `data-delay` attributes from mockups into components; this matches the existing design and dev principles that mockup/component transfer preserves `data-*` attributes and source markup fidelity (`.claude/skills/_principles/principles-design.md`, `.claude/skills/_principles/principles-dev.md`).

7. Add Phase Contracts in advisory form first, then promote after the runtime owners and verifiers exist. The live six blueprint files have Phase Contracts tables but no `design-system-motion` rows. Add advisory rows with the synthesized owner/promotion wording, run `bun run contracts:verify`, then promote rows to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence paths that satisfy `contracts-verify.ts` once `verify-astro-architecture.js` and `verify-pitch-motion-mount.js` exist (`.claude/docs/validation.md`, `.claude/workflow/orchestrator.md`).

8. Keep `test-audit-pbn-network` conservative. The live structural hash uses tag-name shape, and design-system uniqueness compares chosen design-system slug; shared `data-animate` attributes should not affect those metrics. Add or run a satellite-network regression fixture before editing the audit, and only add a narrow exclusion if the fixture proves a real false positive (`.claude/docs/validation.md`).

# Risks

- The current implementation brief is behind the planning synthesis. If an execution agent follows it literally, it will create the wrong shared host and underspecify the pitch verifier.
- The `motion:` token block is a deliberate design-system authority expansion. The implementation must word the carve-out tightly so it does not accidentally invite spacing, shadows, border radius, z-index, blur, or choreography into `tokens.yaml`.
- `verify-astro-architecture.js` is already large. Adding the motion check there is still the right default because Phase Contracts need a script-level gate, but the implementation should keep the motion check small, named, and testable.
- Pitch has no verifier-script convention yet. Adding `dev-create-pitch/scripts/verify-pitch-motion-mount.js` is justified by the planning decision, but it should follow the repo's existing script naming and package invocation style rather than inventing a new verification framework.
- Phase Contracts sequencing is easy to get wrong. Blocking rows that point at not-yet-created evidence will fail `contracts:verify`; advisory rows should land before promotion, and blocking evidence should land after the script files exist.
- The satellite-network audit should not be weakened preemptively. Its current structural hash ignores attributes, so changing the audit before a fixture fails would add policy surface without evidence.

# Simpler Alternative

If execution needs to shrink, the safe smaller cut is: refresh `implementation/plan.md`, add the design-system `motion:` primitives, add the shared `motion-vocabulary` contract, mount and verify Astro runtime motion for the five Astro-backed website blueprints, and leave pitch plus blocking Phase Contract promotion advisory until a follow-up. I do not recommend that as the main path because the planning acceptance criteria explicitly include `client-pitch-presentation`, but it is the smallest coherent partial delivery that would not corrupt the framework's ownership model.

# Checklist

- [ ] Rewrite `issues/I-draft-design-system-motion/implementation/plan.md` from the synthesized planning decision before implementation execution begins.
- [ ] Update `.claude/skills/design-create-design-system/SKILL.md` to carve in motion primitives/accessibility defaults while leaving choreography and visual effects mockup-owned.
- [ ] Add constrained `motion:` tokens to `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`.
- [ ] Add a Motion section to `.claude/skills/design-create-design-system/kit/design-system-template.md`.
- [ ] Create `.claude/skills/_shared/libraries/motion-vocabulary/README.md` as contract-only documentation for `data-animate`, `data-delay`, tier scope, reduced motion, and non-goals.
- [ ] Add `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css`.
- [ ] Add `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`.
- [ ] Add `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`.
- [ ] Update Astro template/mount guidance so the generated site imports motion CSS once and initializes the observer at layout level.
- [ ] Extend `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` with a focused motion mount and reduced-motion check.
- [ ] Add pitch runtime assets or documented reuse under `.claude/skills/dev-create-pitch/kit/`.
- [ ] Add `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`.
- [ ] Update `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` to mount pitch motion assets and invoke the verifier.
- [ ] Update `design-create-mockup` motion libraries to reference `_shared/libraries/motion-vocabulary/` and remove local-business-only framing.
- [ ] Update `design-create-components` analysis/build instructions to preserve `data-animate` and `data-delay` from source mockups.
- [ ] Update `.claude/docs/reference-index.md` for the new motion token surface, shared vocabulary library, Astro mount guide, and pitch verifier.
- [ ] Add advisory `design-system-motion` Phase Contracts rows to the six in-scope blueprints.
- [ ] Run `bun run contracts:verify` after advisory rows land.
- [ ] Promote rows to blocking only after the Astro and pitch verifier evidence paths exist.
- [ ] Run focused verifier tests or fixture checks for the Astro motion gate.
- [ ] Run a focused pitch verifier fixture.
- [ ] Run `bun run test:audit-pbn-network` or a focused satellite-network fixture before any audit exclusion.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun run framework:verify` before marking implementation ready.

## Rebuttal Addendum

Claude's independent implementation position is directionally right and should heavily shape synthesis. I agree with the dependency order, the split-host model, the `data-animate` retention, the need for a real pitch verifier, the `astro:page-load` / `astro:before-swap` lifecycle concern, and the refusal to weaken `test-audit-pbn-network` without a failing fixture. Those points fit the framework model: blueprints run phases through skills, skills own deliverables, subroutines own execution procedure, and deterministic verification belongs in scripts or explicit verification phases rather than narrative guidance (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`).

The main correction is Phase Contracts sequencing. Claude puts advisory-row creation after the runtime and verifier work, but advisory rows exist precisely to make the unowned cross-phase promise visible before the runtime owner is built. The implementation synthesis should add the advisory rows early in the execution plan, then promote them only after the Astro and pitch verifier evidence exists and passes. The live verifier supports that pattern: advisory rows need `owner created by issue <slug>` plus `Promotion criterion:`, while blocking `skill-gate-script` rows need evidence under `.claude/skills/<skill>/scripts/` or `.claude/skills/<skill>/test/` (`.claude/docs/validation.md`). Holding all rows advisory until both build paths pass is right; delaying advisory rows until after the runtime exists is weaker than the planning decision.

I also would soften Claude's exact generated-project wiring into an implementation constraint rather than a fixed code design. The synthesis should require the Astro runtime to mount through the existing global CSS and layout-level script path, and it should require View Transitions-safe lifecycle behavior. It should not over-specify the internal API as `initMotion()` / `teardownMotion()` until the implementer inspects the final template edit. The framework contract cares that the skill output is deterministic, mountable, and verifiable; it does not require those exact function names (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/validation.md`).

Claude's proposal to add an attribute-preservation check to `verify-mockup-fidelity.js` may be useful, but it should not be mandatory in the first implementation plan unless the implementer finds an actual extraction gap. The planning synthesis named `verify-astro-architecture.js` and a new pitch verifier as the script-level gates. Adding a third verifier surface changes blast radius and test cost. The safer synthesis is: update `design-create-components` instructions to preserve `data-animate` / `data-delay`, then add a focused verifier assertion only if the existing fidelity or architecture gates cannot cover the attribute-preservation contract (`.claude/docs/validation.md`, `.claude/skills/_principles/principles-design.md`, `.claude/skills/_principles/principles-dev.md`).

I agree with Claude that pitch should not use symlinks by default. The host-codebase pattern is per-skill kit assets, and `dev-create-pitch` currently has its own `kit/` and subroutine surface. The synthesis should still name the duplication risk: if Astro and pitch carry identical runtime assets, the implementation should either document the shared vocabulary as the source of truth or add a small fixture/check that keeps the two mount contracts aligned. Symmetry should not become silent copy drift (`.claude/docs/reference-index.md`, `.claude/workflow/skill-shape-contract.md`).

Two wording details should be tightened in synthesis. First, `.claude/docs/reference-index.md` does not have a top-level "Shared" section; shared library rows live inside the existing Skills table. The implementation plan should say where the row actually lands in the current index shape. Second, Phase Contracts rows should derive `produced_by` and `consumed_by` from each blueprint's real phase names rather than hard-coding `development-page-assembly` or an inferred pitch phase name. Blueprint phases are the authoritative phase surface, and `contracts:verify` checks them against the live blueprint shape (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator.md`).

So the merged implementation synthesis should mostly follow Claude, with these adjustments: rewrite `implementation/plan.md` first; add advisory Phase Contracts rows early; keep runtime mount internals flexible until the implementer edits the templates; make `verify-mockup-fidelity.js` an optional gap-driven enhancement rather than a guaranteed deliverable; place reference-index edits in the actual current table; and derive Phase Contracts phase names from the live blueprint files. That keeps the plan precise without turning the rebuttal into premature implementation code.

## Addendum Log

- `2026-05-20` - Placeholder file created during issue import via `tamdoma-consult-issue`. Substantive content pending until planning synthesis is approved.
- `2026-05-22` - Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, framework docs, and live framework surfaces without reading Claude's implementation position.
- `2026-05-22` - Codex implementation rebuttal addendum written against Claude's independent implementation position only.
