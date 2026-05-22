# Planning Plan — design-system-motion

## User Intent Snapshot

- **Requested change:** Give motion the same authority level as color and typography in the framework's design-system tier — canonical reveal utility, easing/duration tokens, stagger convention, attribute API, reduced-motion contract — uniformly across every website-producing blueprint, not only `local-business-website`.
- **Outcome sought:** A consumer project running any in-scope website-development blueprint emerges with consistent, design-system-compliant motion out of the box, without re-deriving IntersectionObserver scaffolding, easing constants, or `prefers-reduced-motion` enforcement.
- **Why this matters now:** A real consumer project re-derived ~50 lines of CSS + ~25 lines of inline JS plus `data-reveal` / `data-reveal-stagger` attribute sprinkling across 14 component templates to ship subtle premium motion. The framework already ships partial motion vocabulary inside `design-create-mockup/libraries/` but does not surface a single canonical attribute API or reveal-observer primitive that survives into `dev-build-astro` output. `.claude/skills/design-create-mockup/libraries/motion-patterns.md` even self-labels as "Common animation patterns for local business website mockups", which evidences the local-business-leaning bias the user explicitly called out.
- **In-scope blueprints (every website-producing blueprint in the framework):**
  - `.claude/workspaces/website/blueprints/local-business-website.md`
  - `.claude/workspaces/website/blueprints/national-brand-website.md`
  - `.claude/workspaces/website/blueprints/ecommerce-website.md`
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
  - `.claude/workspaces/seo/blueprints/satellite-network.md`
  - `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`
- **Out-of-scope blueprints (non-website-producing):**
  - `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
  - `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
  - `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- **Constraints and exclusions:**
  - No heavyweight animation library added at the framework default tier (GSAP, Motion.js remain Tier 2/3 escalations per `.claude/skills/design-create-mockup/libraries/animation-strategy.md`).
  - No scroll-jacking, parallax-default, or motion that interferes with the user's scroll.
  - No mandate that every section animate by default; the goal is consistent vocabulary, not forced motion.
  - The shared motion vocabulary must coexist with `test-audit-pbn-network`'s satellite-network uniqueness audits without forcing identical motion across satellite sites (see `## Findings`).
- **Decision trigger:** Planning synthesis is complete; the issue advances to `I-draft` when the operator approves this brief.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, the six in-scope blueprints listed above carry an advisory row for design-system and downstream build phases with `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Promote a narrow `motion:` primitive block to `tokens.yaml` and `design-system.md` (durations, easing names/values, reveal distance, stagger step, reduced-motion values). Choreography, scroll effects, and tier escalation stay mockup-owned.
- Ship a framework primitive for the Tier 1 reveal observer plus reduced-motion CSS, split across three host folders to fit the live host-folder roles: contract under `_shared/libraries/motion-vocabulary/`, runtime templates under `dev-build-astro/kit/pattern-motion-*`, mount guide under `dev-build-astro/libraries/motion-mount-guide.md`. The pitch path mirrors with `dev-create-pitch/kit/` runtime assets plus a real script-level gate.
- Keep `data-animate` as the only framework attribute namespace. Reject `data-reveal` / `data-reveal-stagger`. Document the stagger convention inside `data-animate` (`data-animate="fade-up" data-delay="0.1"`).
- Centralize `prefers-reduced-motion` in the shared motion utility plus the design-system token/template surface. Components do not restate the media query. Verification is mechanizable through extended verifier scripts on both build paths.
- Apply the contract uniformly to every in-scope blueprint by mounting the shared utility through each blueprint's actual build path:
  - `dev-build-astro` for `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`.
  - `dev-create-pitch` for `client-pitch-presentation`.
- Defer any change to `test-audit-pbn-network` until a satellite-network regression fixture proves the shared mount creates a real uniqueness false positive. The DOM-structural pairwise audit hashes tag-name shape, not attribute values, so shared `data-animate` is plausibly compatible.

- Phase Contracts refresh: the six in-scope blueprints own the advisory Phase Contracts row for design-system and downstream build phases; promotion waits on `owner created by issue P-draft-design-system-motion` with `Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`

## Non-Goals

- Authoring per-page motion choreography or replacing `design-create-mockup`'s aesthetic-driven motion decisions.
- Banning Tier 2/3 (GSAP, Motion.js) from the framework. The "native CSS + IntersectionObserver are sufficient" rule applies to the Tier 1 default runtime only.
- Building a runtime animation framework. The decision is about vocabulary, attribute API, and reveal-observer scaffolding — not an animation runtime.
- Lifting `spacing`, `shadows`, `border_radius`, `z_index`, or `blur` out of the mockup tier. The `motion:` precedent in `tokens.yaml` is bounded to motion primitives only.

## Deliverables

- This `plan.md` is the merged decision brief; the implementation phase converts the checklist below directly into an execution plan.
- The synthesis writes one coherent narrative of which framework files change, which stay, and what new framework primitives are introduced.
- The `Acceptance Criteria` block is execution-ready for `implementation/plan.md` to inherit verbatim.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-design-system-motion.md` (superseded by this folder).
- `.claude/skills/design-create-design-system/SKILL.md` — line 295 explicitly excludes "animations" from `tokens.yaml`; line 108 already discusses a "tiered animation strategy" in the Frontend Aesthetics Guidelines; includes a `reduced_motion` accessibility block.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` — confirms `reduced_motion: { duration: "0.01ms", transform: "none" }` already lives in `tokens.yaml` at line 175 (consumed by no downstream skill today, confirming new wiring is needed regardless of where motion primitives are stored); line 186 carries the `photo_treatment` precedent (optional non-color token).
- `.claude/skills/design-create-design-system/kit/design-system-template.md` — confirms a `Reduced Motion` CSS block at lines 125-133 already ships in the `design-system.md` deliverable.
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md` — defines the 3-tier strategy, `data-animate` vocabulary, IntersectionObserver canonical pattern, and `prefers-reduced-motion` enforcement across all three tiers.
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md`, `gsap-patterns.md` — concrete Motion.js / GSAP patterns built around `data-animate` selectors.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` (line 64) and `subroutines/analysis/section-extraction.md` (line 27) — components inherit aesthetic decisions including animation tier from the chosen mockup variant.
- `.claude/skills/_shared/libraries/` — host folder contents (`copywriting/`, `humanizer-contract/`, `humanizer-validator/`, `impeccable-design-contract/`, `html-artifact-fidelity.md`) confirm this host is for contracts/library docs, not runtime browser assets. The split-host placement decision follows from this.
- `.claude/skills/dev-build-astro/kit/` — already carries `pattern-layout-template.astro`, `pattern-component-template.astro`, `pattern-page-template.astro`, `pattern-optimized-image-template.astro`, and several others; the correct host for runtime templates.
- `.claude/skills/dev-build-astro/scripts/` — seven verifier scripts including `verify-astro-architecture.js`, `verify-astro-checksums.js`, `verify-composition-coverage.js`, `verify-mockup-fidelity.js`; verifier-extension lane is established.
- `.claude/skills/dev-create-pitch/` — `kit/` carries only `quickref.md` today; new pitch runtime + a pitch verifier script must be added to give symmetric mount-and-verify with `dev-build-astro`.
- `.claude/workflow/scripts/contracts-verify.ts` — `CROSS_CHECK_MATRIX` constrains the `enforced_by` / `blocks_at_kind` pairing used by the Phase Contracts row.
- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md` — lookup and vocabulary surfaces.

## Inherited Agreements

None. This is a fresh issue imported from a portable seed report.

## Findings

- **Motion is dispersed, not absent.** The seed report's framing collapses two distinct claims. (a) `tokens.yaml` carries only a thin `reduced_motion` accessibility block — true. (b) the framework has no canonical reveal utility — false. `data-animate`, the IntersectionObserver pattern, and per-tier reduced-motion enforcement already live in `design-create-mockup/libraries/`. The fix is consolidation and design-system-tier surfacing, not invention.
- **Attribute-name fork resolved.** Both consultants converged on keeping `data-animate`. The framework already uses it across `animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`. Renaming to `data-reveal` would split the API and orphan three live framework files. The seed report's `data-reveal` proposal is a symptom of low discoverability of the existing vocabulary.
- **Ownership fork resolved with deliberate expansion.** `design-create-design-system/SKILL.md:295` excludes animations alongside spacing/shadows/border-radius. Promoting a narrow `motion:` primitive block to `tokens.yaml` is a deliberate expansion of design-system authority for primitive motion values — not a hidden continuation of the brand-identity-only rule. Choreography, scroll effects, tier escalation, spacing, shadows, and border-radius remain mockup-owned. The expansion is justified on durability and machine-readability grounds: a structured YAML `motion:` block can be parsed by future skills and verifier scripts; a markdown cross-reference is brittle to refactors. (Note: the existing `reduced_motion` block at `pattern-tokens-template.yaml:175` is consumed by no downstream skill today — adding `motion:` does not inherit free consumption-path wiring; new consumption wiring must land in `dev-build-astro`, `design-create-mockup`, and `design-create-components` regardless of where the primitives are stored.)
- **Reveal-observer placement fork resolved with split host.** `_shared/libraries/` is contract/doc territory (copywriting/, humanizer-contract/, html-artifact-fidelity.md, etc.) — not a host for runtime browser assets. `dev-build-astro/kit/` is the established host for generated-site runtime templates (pattern-layout-template.astro, pattern-component-template.astro, pattern-optimized-image-template.astro). The deliverable splits across three hosts: (1) attribute-vocabulary contract under `.claude/skills/_shared/libraries/motion-vocabulary/`, (2) runtime templates under `.claude/skills/dev-build-astro/kit/pattern-motion-*`, (3) mount guide under `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`. The pitch path mirrors (2)/(3) inside `.claude/skills/dev-create-pitch/`.
- **Reduced-motion fork resolved with centralization + verifier.** Centralize in the shared motion utility plus the design-system token/template surface. Generated components do not restate the media query. Extend `dev-build-astro/scripts/verify-astro-architecture.js` for the Astro build path. For the pitch path, add a real script-level gate under `dev-create-pitch/scripts/` (Codex's original "the equivalent assembly check at `finalize/assemble-pitch-page.md`" was narrative documentation, not a verifier; symmetry requires a real script). The phase-contract evidence field points at an actual script-level gate.
- **Tier scope fork resolved.** The shared contract applies across all three tiers. Tier 1 is the only default runtime; Tier 2/3 remain opt-in escalations under `animation-strategy.md`, the one-library rule, and CDN resilience. Tier 2/3 must still respect the canonical `data-animate` vocabulary and reduced-motion contract; the Tier 1 observer does not try to replace GSAP/Motion.js choreography.
- **Blueprint-coverage fork resolved.** The contract attaches to every in-scope blueprint through its actual build path. Five blueprints mount through `dev-build-astro`; `client-pitch-presentation` mounts through `dev-create-pitch`. Both mount paths carry symmetric runtime + verifier surfaces.
- **Satellite-network conservatism.** The DOM-structural pairwise audit in `test-audit-pbn-network` hashes tag-name shape, not attribute values. A shared `data-animate` vocabulary plus per-site easing/duration values drawn from the persona-derived palette (via `arch-define-entity` and `design-pick-from-pool`) should survive uniqueness scoring without a carved exclusion. The implementation plan must include a satellite-network regression fixture; an audit exclusion is justified only if the fixture demonstrates a real false positive.
- **Advisory rows are not yet on disk.** A live search under `.claude/workspaces/` for `design-system-motion`, `Promotion criterion`, and `owner created by issue` returns only the global blueprint boilerplate at `.claude/workspaces/global/blueprints/_template.md:134`. No advisory rows for this issue exist on any of the six in-scope blueprint files today. Adding them is implementation work, not pre-existing state.
- **Workflow-file impact open as verify-and-record.** Promoting motion to a design-system-tier deliverable changes the `design-create-design-system` skill's shared output surface. Whether `.claude/workflow/orchestrator.md` and `.claude/workflow/skill-shape-contract.md` need updates is an implementation-plan verify-and-record action; the null result, if any, must be recorded explicitly so the next refresh pass does not re-litigate it.
- **Doc/code tension to record.** The seed claims the framework lacks a canonical reveal utility, IntersectionObserver scaffolding, and a `data-reveal` API. The live framework state is that all three exist under `design-create-mockup/libraries/` with `data-animate` rather than `data-reveal`. Captured in `## Doc/Code Tensions`.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, the six in-scope blueprints carry an advisory row for design-system and downstream build phases with `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Judge Synthesis

Both consultants converged on a merged path after one rebuttal round plus an explicitly-requested deeper second round. Every fork is resolved on evidence-weighted grounds; no fork remains as a user-decidable open question.

- **Fork 1 — token home.** Codex's outcome wins: a constrained, universal `motion:` block in `tokens.yaml` plus a corresponding Motion section in `design-system.md`. The winning reason is durability and machine-readability of a structured token surface (Claude's correction in Round 2 to Codex's original "downstream skills already consume tokens.yaml" reasoning, which the live grep at `pattern-tokens-template.yaml:175` does not support). Choreography stays in `design-create-mockup`. Spacing, shadows, border-radius, z-index, blur remain mockup-owned and are not lifted by this precedent.
- **Fork 2 — attribute API.** Both consultants agree: keep `data-animate`. Reject `data-reveal`. `data-animate="fade-up" data-delay="0.1"` covers the stagger convention.
- **Fork 3 — reveal-observer placement.** Merged with Claude's split-host correction: contract under `_shared/libraries/motion-vocabulary/`, runtime templates under `dev-build-astro/kit/pattern-motion-*`, mount guide under `dev-build-astro/libraries/motion-mount-guide.md`, pitch runtime under `dev-create-pitch/kit/`. Codex conceded the split in Round 2.
- **Fork 4 — reduced-motion centralization + verification.** Merged: centralize in the shared motion utility plus the design-system surface; extend `dev-build-astro/scripts/verify-astro-architecture.js` for the Astro path; add a real `dev-create-pitch/scripts/` verifier for the pitch path (Codex's original subroutine-doc note was upgraded to a script-level gate in Round 2).
- **Fork 5 — tier scope.** Both consultants agree: shared contract applies across all three tiers; Tier 1 is the only default runtime; Tier 2/3 remain opt-in.
- **Fork 6 — blueprint coverage.** Both consultants agree: every in-scope blueprint, per its actual build path; satellite-network audit changes deferred unless a regression fixture proves a real false positive.

Residual verify-and-record items (carried into the implementation plan, not blocking synthesis):

- Add the advisory Phase Contracts rows to all six in-scope blueprint files. They are not on disk today.
- Verify whether `.claude/workflow/orchestrator.md` and `.claude/workflow/skill-shape-contract.md` need updates when the design-system deliverable surface grows. Record the null result explicitly if no edits are needed.

## Decision

Adopt the merged path described under `Judge Synthesis`. The planning phase advances to `I-draft` on operator approval.

## Detailed Checklist

The checklist is implementation-execution-grade; the `implementation/plan.md` writer inherits this verbatim. The checklist is grouped by host surface so workstreams can run in dependency order.

### Phase 1 — Design-system surface (token + template)

- [ ] Amend `.claude/skills/design-create-design-system/SKILL.md` line 295 so the per-variant creative bucket continues to exclude choreography, scroll effects, spacing, shadows, border-radius, z-index, blur — but adds an explicit carve-out for "motion primitives and accessibility defaults" as in scope for `tokens.yaml` and `design-system.md`.
- [ ] Add a `motion:` block to `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` with: duration scale, easing names/values, reveal distance, stagger step, reduced-motion values. Place it adjacent to the existing `reduced_motion` accessibility block.
- [ ] Add a short Motion section to `.claude/skills/design-create-design-system/kit/design-system-template.md` beside accessibility (the reduced-motion CSS block at lines 125-133 remains canonical and gets a sibling Motion section).

### Phase 2 — Shared contract host

- [ ] Create `.claude/skills/_shared/libraries/motion-vocabulary/` with: README, the canonical `data-animate` attribute and effect vocabulary, allowed effects list, stagger convention (`data-delay`), explicit "no scroll-jacking / no parallax-default" constraints, and a one-paragraph contract on what is framework-owned vs. mockup-owned.
- [ ] Do not place runtime CSS or browser JS under `_shared/libraries/`. Keep the host contract/doc-only, consistent with `humanizer-contract/`, `impeccable-design-contract/`, `html-artifact-fidelity.md`.

### Phase 3 — Astro runtime + mount + verifier

- [ ] Add `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` (canonical reveal CSS + reduced-motion media query). Mount it through the existing `src/styles/app.css` and `BaseLayout.astro` paths already established in `pattern-layout-template.astro`.
- [ ] Add `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` (Tier 1 IntersectionObserver attached at layout level, reading `data-animate` attributes; honors `prefers-reduced-motion: reduce` by short-circuiting).
- [ ] Add `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` parallel to `view-transitions-guide.md` and `performance-checklist.md`. Document the mount-point in `BaseLayout.astro`, the global CSS import path, the reduced-motion contract, and the canonical attribute vocabulary cross-reference.
- [ ] Extend `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` with a focused motion mount check: layout-level observer import present, global motion CSS imported once, reduced-motion media query present, no duplicate parallel motion primitives in component-tier code. The verifier must not judge aesthetic quality.

### Phase 4 — Pitch runtime + verifier (symmetric to Astro)

- [ ] Add `.claude/skills/dev-create-pitch/kit/pattern-motion-styles.css` and `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` (or shared assets re-referenced from `dev-build-astro/kit/` if symbolic linking is the host-codebase pattern — verify before duplicating).
- [ ] Create `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js` (or equivalent name fitting the existing pitch-script naming convention) as the real script-level gate for pitch motion mount + reduced-motion + no-component-duplication. The phase-contract evidence field for `client-pitch-presentation` points at this script.
- [ ] Update `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` to reference the kit assets and the verifier. The narrative note is supporting documentation, not the gate.

### Phase 5 — Mockup, components, and downstream cleanup

- [ ] Repoint `.claude/skills/design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md` to the shared vocabulary contract. Remove local-business-only wording from `motion-patterns.md` line 2.
- [ ] Update `.claude/skills/design-create-mockup/libraries/variant-html-template.md` to reference the shared `data-animate` vocabulary as the framework default.
- [ ] Update `.claude/skills/design-create-components/subroutines/build/component-construction.md` and `subroutines/analysis/section-extraction.md` so components preserve `data-animate` attributes and consume the shared utility instead of inlining observer code.
- [ ] Update `.claude/docs/reference-index.md` to list: the `motion:` token surface, the `_shared/libraries/motion-vocabulary/` contract, the `dev-build-astro/libraries/motion-mount-guide.md`, and the `dev-create-pitch` motion verifier.

### Phase 6 — Phase Contracts rows on disk

- [ ] Add the advisory Phase Contracts row to all six in-scope blueprint files: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `satellite-network.md`, `client-pitch-presentation.md`. Row literals: `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion`; `Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`
- [ ] After Phase 3 and Phase 4 land, promote the rows to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence pointing at `verify-astro-architecture.js` (Astro blueprints) or `verify-pitch-motion-mount.js` (pitch blueprint).
- [ ] Run `bun run contracts:verify` and confirm clean output (no unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion findings).
- [ ] Meta-skill upkeep gate: meta-update-skill-subroutines.

### Phase 7 — Workflow verify-and-record

- [ ] Audit `.claude/workflow/orchestrator.md` for phase-transition declarations that name `design-create-design-system` outputs. Update if the growing deliverable surface changes a transition contract; record the null result explicitly if not.
- [ ] Audit `.claude/workflow/skill-shape-contract.md` for the `design-create-design-system` skill's declared deliverable shape. Update if motion-primitive ownership changes the declared shape; record the null result explicitly if not.

### Phase 8 — Regression and acceptance

- [ ] Run a focused fixture or test for the modified `verify-astro-architecture.js` to confirm the motion mount check fires correctly on a generated Astro site.
- [ ] Run a focused fixture for the new pitch motion verifier to confirm the pitch mount + reduced-motion + no-duplication checks pass on a generated pitch site.
- [ ] Run `bun run test:audit-pbn-network` or a focused satellite-network fixture: confirm `design-system uniqueness` and `DOM-structural pairwise` audits still pass with the shared motion utilities mounted across all sites. Only if the fixture demonstrates a real false positive, add a narrowly-scoped audit exclusion for the known shared utility mount path — and document the exclusion in `test-audit-pbn-network/SKILL.md`.
- [ ] Confirm the motion tier appears alongside color and typography in `.claude/docs/reference-index.md` navigation.
- [ ] Rollback test: confirm removing the motion primitive from a generated site disables motion without breaking layouts.

## Acceptance Criteria

- A project produced via any in-scope website-development blueprint (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, `client-pitch-presentation`) emerges with one consistent motion vocabulary: single attribute API (`data-animate`), shared easings, shared duration scale, shared stagger interval.
- `prefers-reduced-motion: reduce` is honored without per-component restatement on every in-scope blueprint; this property is mechanizably verified by `verify-astro-architecture.js` (Astro) and `verify-pitch-motion-mount.js` (pitch).
- `.claude/docs/reference-index.md` lists motion alongside color and typography so operators discover it without spelunking.
- Removing the motion primitive from a generated site disables motion without breaking any layout, on every in-scope blueprint.
- `test-audit-pbn-network` passes `design-system uniqueness` and `DOM-structural pairwise` audits after the shared motion utilities mount across all sites in a network; any audit-exclusion is justified by fixture-proven false positives only.
- Both consultant files cite their framework anchors inline when asserting framework contracts.
- `bun run contracts:verify` is clean against the advisory row state now and against the blocking row state after promotion.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- This `plan.md` records the six fork resolutions, the merged decision, the execution-grade checklist, and the acceptance block.
- Both `planning/claude.md` and `planning/codex.md` contain substantive independent positions and substantive rebuttal addendums (round 1 and round 2).
- The issue root has been renamed from `P-draft-design-system-motion` to `P-synth-design-system-motion`; on operator approval of this brief, it advances to `I-draft-design-system-motion`.

- Phase Contracts refresh done means: the six in-scope blueprints carry the advisory row now and the blocking row after promotion. Required literals: `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, meta-skill upkeep gate meta-update-skill-subroutines.

## Framework Anchors

### Skills

- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-create-mockup/`
- `.claude/skills/design-create-components/`
- `.claude/skills/dev-build-astro/`
- `.claude/skills/dev-create-pitch/`
- `.claude/skills/test-audit-pbn-network/`
- `.claude/skills/arch-design-landing-wireframe/`
- `.claude/skills/design-pick-from-pool/`
- `.claude/skills/arch-define-entity/`
- `.claude/skills/_shared/libraries/`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/workflow/scripts/contracts-verify.ts`

### Principles

- `.claude/skills/_principles/principles-design.md`

### Blueprints (in scope)

- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/workspaces/seo/blueprints/satellite-network.md`
- `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`

### Root Artifacts

- `issues/P-draft-design-system-motion.md` (source seed report; superseded by this folder)

## Doc/Code Tensions

- **Seed says "motion absent"; framework has dispersed motion contracts.** The live state is that `animation-strategy.md`, `motion-patterns.md`, and `gsap-patterns.md` already define a 3-tier model, the `data-animate` vocabulary, IntersectionObserver patterns, and per-tier reduced-motion enforcement. Resolution: synthesis reframes the symptom as "motion vocabulary is dispersed across `design-create-mockup` libraries and not visible at the design-system tier."
- **Seed proposes `data-reveal`; framework uses `data-animate`.** Resolution: synthesis picks `data-animate` as the only framework attribute namespace. The `data-reveal` proposal is recorded as the symptom of low discoverability of the existing vocabulary.
- **Seed says the reveal-observer must ship at the framework level; framework ships it as narrative pattern in `design-create-mockup`.** Resolution: synthesis ships it as a framework primitive split across three host folders (contract in `_shared/libraries/motion-vocabulary/`, runtime in `dev-build-astro/kit/` + `dev-create-pitch/kit/`, mount guide in `dev-build-astro/libraries/motion-mount-guide.md`).
- **Seed treats `design-create-design-system` as the canonical authority for "every visual choice"; framework's `SKILL.md:295` explicitly excludes animations, spacing, shadows, border-radius.** Resolution: synthesis carves a narrow exception for "motion primitives and accessibility defaults" only. Spacing, shadows, border-radius, z-index, blur stay mockup-owned. The precedent is bounded and recorded under `## Non-Goals`.
- **Seed implicitly scopes to a single consumer project; framework has six website-producing blueprints with two distinct build paths.** Resolution: synthesis names each in-scope blueprint and routes the mount-point through the actual build path (`dev-build-astro` for five, `dev-create-pitch` for `client-pitch-presentation`). Both build paths get symmetric runtime + verifier surfaces.
- **`reduced_motion` block at `pattern-tokens-template.yaml:175` is consumed by no downstream skill today.** Recorded so the implementation plan does not assume free consumption-path wiring when adding the new `motion:` block. New consumption wiring must land in `dev-build-astro`, `design-create-mockup`, and `design-create-components` as part of this issue's execution.
- **Advisory Phase Contracts rows for `design-system-motion` are not on disk under `.claude/workspaces/` today.** A live search returned only the global template boilerplate at `_template.md:134`. Resolution: adding the advisory rows to all six in-scope blueprints is a Phase 6 implementation item, not pre-existing state.

## Addendum Log

- `2026-05-20` — Issue created from `issues/P-draft-design-system-motion.md` via `tamdoma-consult-issue`. Seed report deleted in the same pass per the import flow's superseding rule.
- `2026-05-20` — Claude's independent planning position written. Codex's independent planning position still pending.
- `2026-05-20` — Scope broadened in response to operator note "make sure this is valid for all website development related blueprints, not just the local business website blueprint." Added in-scope and out-of-scope blueprint enumeration, Fork 6 to `Decision Framing`, satellite-network uniqueness finding plus tension, and updated acceptance criteria and framework anchors accordingly.
- `2026-05-22` — Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.
- `2026-05-22` — Both consultants wrote rebuttal addendums (Codex then Claude) targeting only the peer's independent position per the standard review sequence.
- `2026-05-22` — Deeper second-round rebuttal exchange written at explicit operator request. Codex conceded Fork 3 placement split, Fork 4 pitch-side script-level verifier, and the Fork 1 deliberate-expansion framing. Claude conceded Fork 1 outcome with the corrected reason (durability and machine-readability of the token surface, not free consumption-path inheritance).
- `2026-05-22` — Planning synthesis written. All six forks resolved on evidence-weighted grounds; no fork remains for user decision. `plan.md` rewritten as the merged decision brief; checklist regrouped by host surface in implementation execution order.
