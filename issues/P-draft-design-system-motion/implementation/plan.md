# Implementation Plan — design-system-motion

## Inherited Intent Snapshot

- **Requested change:** Pending. Will inherit from `planning/plan.md` after planning synthesis resolves the five forks.
- **Execution outcome sought:** Pending. Expected shape: surgical edits to `design-create-design-system`, a new `_shared/libraries/motion-utilities/` host, and mount-point wiring in `dev-build-astro` with downstream re-pointing in `design-create-mockup` libraries.
- **Why this implementation matters now:** Pending. Consumer projects re-derive motion scaffolding (~75 lines plus per-component attribute sprinkles) on every run; codifying it once collapses that into shared-library consumption.
- **Constraints and exclusions:** Pending. Expected: no heavyweight animation library at the default tier, no scroll-jacking, no auto-animate-everything behavior.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: prefer reshaping `design-create-mockup/libraries/animation-strategy.md` and the existing reduced-motion blocks in `design-create-design-system` over building a parallel motion runtime.
- **Execution trigger:** Issue moves to `I-draft` only after planning synthesis completes and the issue root rename `P-synth -> I-draft` has been applied.

## Implementation Scope

Pending. Will be derived from the planning synthesis.

## Non-Goals

- Building a runtime animation framework or replacing CSS transitions / IntersectionObserver as the Tier 1 default.
- Migrating every existing mockup variant to read durations and easings from the new token surface in the same patch. A deprecation horizon is acceptable.
- Renaming the attribute API across the framework. The planning synthesis will pick `data-animate` vs `data-reveal`; only that decision propagates.

## Deliverables

Pending. Expected list (subject to planning synthesis):

- Edits to `.claude/skills/design-create-design-system/SKILL.md`, `kit/pattern-tokens-template.yaml`, `kit/design-system-template.md`.
- New `.claude/skills/_shared/libraries/motion-utilities/` host with reveal observer, reduced-motion CSS, and README.
- Edits to `.claude/skills/dev-build-astro/` base-layout templates and verification gates.
- Edits to `.claude/skills/design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`.
- A new row under `Shared` in `.claude/docs/reference-index.md`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending. Expected categories: ownership-rule erosion at the design-system tier; plugin-class catalogue grammar mismatch; reduced-motion verification cost; mockup-variant drift; seed-report framing creep.

## Ordered Execution Structure

Pending. Expected ordering:

1. Update `design-create-design-system` token surface and template to declare the `motion:` block (or simpler-alternative equivalent).
2. Create the shared `_shared/libraries/motion-utilities/` host with the canonical reveal observer and reduced-motion CSS.
3. Wire `dev-build-astro` to mount the shared utilities from the base layout and emit the verification gate.
4. Re-point `design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md` at the shared host. Replace the inline IntersectionObserver block with a reference.
5. Update `.claude/docs/reference-index.md` and any consumer-facing discoverability surfaces.
6. Run framework verification; confirm hooks pass.

## Review Addendum

Pending.

## Regression Checklist

Pending. Expected items:

- `dev-build-astro` build produces a site that includes the shared reveal observer and reduced-motion CSS.
- `prefers-reduced-motion: reduce` in a browser disables motion on a generated site without any per-component code.
- Existing mockup variants that hard-code easings and durations still render correctly; deprecation path documented.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass.
- `.claude/docs/reference-index.md` row added; merge-time docs audit passes.

## Rollout Notes

Pending. Expected: ship as a single framework patch with a documented deprecation horizon for inline mockup motion values.

## Done Means

- Pending. Expected: a consumer project run through the full blueprint emits a site with consistent motion vocabulary; `prefers-reduced-motion: reduce` is honored without per-component code; the framework reference index lists motion alongside color and typography; removing the motion primitive disables motion without breaking layouts.

## Framework Anchors

### Skills

- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-create-mockup/`
- `.claude/skills/design-create-components/`
- `.claude/skills/dev-build-astro/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/skill-shape-contract.md`

### Principles

- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_principles/principles-dev.md`

### Root Artifacts

- `issues/P-draft-design-system-motion/planning/plan.md` (inherited decision brief)

## Doc/Code Tensions

None observed during the implementation grounding pass. The implementation brief inherits the tensions recorded in the planning brief and will resolve them at execution time.

## Addendum Log

- `2026-05-20` — Placeholder implementation plan seeded during issue import. Will be fully populated after planning synthesis completes.
