# Seeded Framework Issue

## User Intent Snapshot

The framework currently has a deterministic anti-AI-smell contract for the *write* domain (`_shared/libraries/humanizer-contract/`) that is consumed by audit and copy workflows. The *design* domain has no equivalent. The operator wants a portable, framework-owned anti-AI-slop quality gate applied uniformly across every design-prefixed skill in every blueprint, modeled on the upstream `pbakaus/impeccable` skill the operator just used by hand to fix a single-canonical homepage mockup. The hand-fix worked but is non-reproducible, non-portable, and undocumented as a framework contract.

The operator is explicit that this must be enforced as a design-phase sub-phase across all current and future blueprints, with strict blocking on the P0/P1/P2 severity bands, with workspace-level brand exceptions allowed but written.

## Observed Symptom

Design output produced by `design-` skills ships with AI-slop tells that no framework gate catches. Concrete tells observed in a finished single-canonical Phase 8 deliverable, all of which a human operator had to identify and patch manually using an externally-sourced critique skill:

- side-stripe accent borders on testimonial cards
- glassmorphism (`backdrop-blur`) on overlays and CTA secondary buttons
- gradient text headlines (`bg-clip-text` + `bg-gradient-*`)
- identical card grids with N+ siblings sharing exactly the same DOM shape
- the hero-metric trio template (large-number + label x3 row)
- centered-stack-default composition with no asymmetric variation
- generic Tailwind neutral body color (`#4a5568`) instead of brand-tinted slate
- duplicate stat rows immediately under the hero
- centered-stack hero-intros with no rhythm variation
- modal-first interaction triggers where inline disclosure would serve better
- nested-card surfaces (cards inside cards inside cards)
- color drift between sibling section dividers using mismatched neutrals
- broken or duplicate-vertex polygon clip-paths from speculative author moves

None of these are caught by any existing framework hook, skill, principle, schema validator, or checkpoint contract. The Phase 7 design-system, Phase 8 mockup, Phase 9 component, and Phase 10 composition skills all hand off without any anti-AI-slop verification. The four common-named per-skill `libraries/aesthetic-doctrine.md` files are silent on absolute bans, and the per-skill `subroutines/validation/visual-validation.md` does not bind a deterministic rule corpus.

## Expected Behavior

Every design-prefixed skill in every blueprint must dispatch a deterministic anti-AI-slop validation step bound to a single source-of-truth contract before its phase can reach a user checkpoint. The validation must:

- run pass-1 (static-source) deterministic regex/AST detection of absolute-ban patterns against the HTML, CSS, token files, and component manifest the design phase just produced
- run pass-2 (rendered) browser-core screenshot + LLM-judge critique against a documented heuristic rubric at desktop and mobile breakpoints, with structured-output findings
- HALT the orchestrator with a structured halt code on any P0/P1/P2 finding
- pass advisory P3 findings through to the user-facing report without blocking
- consult an optional workspace-level `impeccable-exceptions.md` for written, justified per-occurrence rule waivers
- emit a machine-readable `impeccable-audit.json` and a human-readable `impeccable-audit.md` (critique format: heuristic table, persona red flags, anti-pattern verdict, design health score)
- be surfaced as a dedicated `design-audit-impeccable` sub-phase in the blueprint phase sequence, inserted immediately after every design-prefixed phase, with its own checkpoint behavior

## Violated Framework Intent

Three framework intents are violated:

1. **Quality-gate parity across domains.** The write domain ships a deterministic anti-AI-smell humanizer contract at `_shared/libraries/humanizer-contract/` consumed by `analysis/anti-ai-smell` in `test-audit-backlink-portfolio`. The framework treats anti-AI-detection as a first-class contract for written work but does not treat it as a first-class contract for visual work. This is asymmetric.
2. **Phase-lifecycle verification.** `phase-lifecycle.md` documents that blueprints insert separate `test-verify` phases right after work phases producing risky output, and lists "after content writing", "after content extraction", "after component build", "after rendered page assembly" as common placements. The design phase outputs are exactly as risky for AI-slop tells as content phases, yet no analogous semantic check pattern is documented for design.
3. **Principles enforceability.** `_principles/principles-design.md` declares six normative principles ("design serves communication", "consistency builds trust", "less is more", "accessibility is non-negotiable", "show don't describe", "fidelity over interpretation") but ships no deterministic detector, no validator binding, and no rule corpus that turns those normative statements into enforceable phase gates. The principles are aspirational only.

## Why This Is Framework-Owned

The defect lives entirely inside `.claude/`:

- the missing library is a `_shared/libraries/` candidate
- the missing subroutine is a `_shared/subroutines/validation/` candidate
- the missing sub-phase is a blueprint-level surgery across `local-business-website`, `national-brand-website`, `e-commerce-website`, `advertising-landing-page`, the satellite-network blueprint, and any future blueprint that uses design-prefixed skills
- the missing rule corpus binds to design-skill output contracts, not to any consumer-project file
- the existing duplicated per-skill `libraries/aesthetic-doctrine.md` files violate DRY across `design-create-mockup/` and `design-create-components/` and need consolidation into the shared library

No consumer-project code change is needed to fix the framework contract. The bug is reproducible across every blueprint that includes design-prefixed phases. The fix is portable. Ownership is unambiguously framework.

## Broken Systemic Contract

The framework promises that:

1. Skills in the same controlled-verb category (`design-`) share a category principles file (`_principles/principles-design.md`).
2. Cross-skill quality contracts live in `_shared/libraries/<contract-name>/` with a documented INDEX.md/SKILL.md/rules/heuristics/two-pass-audit.md shape.
3. Deterministic phase-output verification is a first-class blueprint citizen via the `test-verify` insertion pattern.
4. The anti-AI-detection concern is a first-class quality concern (proven by the existence of `humanizer-contract`, `validation/anti-ai-smell`, and the `kit/humanizer-contract/INDEX.md` resolver pattern in `test-audit-backlink-portfolio`).

These four promises form a contract for the design domain by analogy with the write domain. That contract is unfulfilled.

## Scope Of The Framework Problem

### In scope

1. **New shared library**: `_shared/libraries/impeccable-design-contract/` mirroring the humanizer-contract shape:
   ```
   _shared/libraries/impeccable-design-contract/
     INDEX.md                  resolver registry mapping rule_id -> file
     SKILL.md                  contract definition (frontmatter + scope + bindings)
     bibliography.md           upstream sources, attributions, version pins
     caveat.md                 known false-positives and judgment calls
     exceptions.md             default zero-exception list (workspace can extend)
     upstream-provenance.json  vendored-from hash + last sync timestamp
     two-pass-audit.md         the static + rendered methodology
     rules/                    pass-1 deterministic detectors, one per concern
       side-stripe-borders.md
       glassmorphism.md
       gradient-text.md
       hero-metric-template.md
       identical-card-grids.md
       modal-first-trigger.md
       centered-stack-default.md
       nested-card-surface.md
       generic-neutral-body-color.md
       backdrop-blur-overlay.md
       duplicate-stat-row.md
       broken-clip-path.md
     heuristics/               pass-2 LLM-judge rubrics, structured by concern
       color-theory.md
       typography-laws.md
       layout-rhythm.md
       motion-restraint.md
       surface-confirmation.md
       persona-red-flags.md
     reference/                vendored upstream files verbatim with attribution
       critique.md             critique format (heuristic table, P0..P3, health score)
       audit.md                5-dimension scoring (a11y, perf, theming, responsive, anti-patterns)
       codex.md                anti-pattern catalog
       layout.md               layout laws
       (plus any upstream file the bootstrap discovers; see Acceptance Criteria)
   ```
2. **New shared subroutine**: `_shared/subroutines/validation/anti-ai-design-smell.md` that consumes the library and produces structured findings.
3. **New `design-audit-impeccable` design-prefixed audit dispatch** wired as a dedicated blueprint sub-phase line that the orchestrator inserts after every design-prefixed phase. Whether this is implemented as a thin skill (e.g., `test-audit-design-impeccable`) or as a blueprint-level subroutine dispatch using the existing skill-shape contract is a `consult-issue` decision; the seed names the surface, not the implementation.
4. **Existing per-skill files become thin redirects**:
   - `design-create-mockup/libraries/aesthetic-doctrine.md` → redirect to shared library
   - `design-create-components/libraries/aesthetic-doctrine.md` → redirect to shared library
   - `design-create-mockup/subroutines/validation/visual-validation.md` → invokes shared validator
5. **Blueprint surgery**: every blueprint that contains design-prefixed phases inserts a `design-audit-impeccable` line immediately after each design phase. Includes at minimum:
   - `local-business-website` (Phases 7, 8, 9, 10)
   - `national-brand-website` (Phases 7, 8, 9, 10)
   - `e-commerce-website` (Phases 7, 8, 9, 10)
   - `advertising-landing-page` (design-related phases)
   - `satellite-network-*` blueprints (every `design-pick-from-pool` and `design-bootstrap-image-slots` occurrence)
   - `client-pitch-presentation` (any design-prefixed phase)
6. **Principles update**: `_principles/principles-design.md` adds a section that binds the design domain to the impeccable-design-contract as the authoritative anti-AI-slop quality bar.
7. **Reference-index update**: `.claude/docs/reference-index.md` registers the new shared library under `## Shared` and the new validation subroutine, alongside any new audit skill if one is introduced.
8. **Schema awareness**: the blueprint schema admits the new sub-phase line shape without further changes if the audit is dispatched via a regular phase entry; if a new schema field is required to declare a phase as an impeccable-audit slot, that addition is in scope.
9. **Upstream-sync command**: a new admin-prefixed bootstrap skill (working name `admin-bootstrap-impeccable-contract`) modeled on `admin-bootstrap-operator-ds` and `admin-fetchmerge` that pulls the latest `pbakaus/impeccable` source, diffs against the local vendored copy, updates `upstream-provenance.json`, and surfaces drift for operator review.
10. **Phase-lifecycle doc update**: `.claude/docs/phase-lifecycle.md` adds "after every design-prefixed phase" to the documented common placements for adjacent verification phases.
11. **Pass-2 HALT-mode shipping policy**: the LLM-judge pass-2 ships in HALT mode under structured halt code `IMPECCABLE_PASS_2_HALT_MODE` until tool-use structured-output enforcement is contractually guaranteed, exactly mirroring the precedent in `test-audit-backlink-portfolio`'s `analysis/anti-ai-smell` validator. Pass-1 ships fully active on day one.
12. **Fixture corpus**: `_shared/libraries/impeccable-design-contract/fixtures/` with pass and fail samples for every rule, plus a verifier script that exercises the rule corpus against fixtures (mirroring `kit/fixtures/validation/` in the backlink-portfolio audit).

### Out of scope

- Consumer-project visual remediation: when this contract lands, in-flight workspaces (including the consumer that revealed the bug) are forward-only; their already-approved Phase 8 deliverables are not retroactively re-audited. The first opportunity for the new gate to bind is the next time a workspace touches a design-prefixed phase.
- New blueprint creation (this is a contract change, not a blueprint authoring task).
- Brand-token customization for any specific workspace (handled by `exceptions.md` on the workspace side, not by the framework contract).
- Generic Tailwind-CSS linting (the contract is anti-AI-slop-specific, not generic style lint).
- Authoring net-new critique rules beyond what upstream `pbakaus/impeccable` ships and what the operator's hand-applied fixes proved (vendor verbatim and only extend by documented finding).

## Recommended Direction

A six-step direction. `consult-issue` should expand each into the canonical issue planning surface.

1. **Inventory upstream impeccable.** Before any vendoring, the implementer enumerates every file in `pbakaus/impeccable/.claude/skills/impeccable/` at a pinned commit. The seed-issue author observed five reference files in the hand-application pass (`SKILL.md`, `reference/critique.md`, `reference/audit.md`, `reference/codex.md`, `reference/layout.md`) but cannot confirm completeness without an upstream tree walk. The implementer must record the commit hash and the full file list in `upstream-provenance.json`. Any file the seed-issue author missed (likely candidates: `reference/color.md`, `reference/typography.md`, `reference/motion.md`, `reference/components.md`, `examples/*`, `rubric.md`) is vendored verbatim under `reference/`.

2. **Stand up the shared library** with the structure documented in Scope, item 1. Pass-1 deterministic rule files are framework-authored (regex/AST detectors with concrete pattern signatures, severity, evidence-capture template). Pass-2 heuristic files and the reference/ tree are vendored verbatim from upstream with attribution.

3. **Author the shared validation subroutine** at `_shared/subroutines/validation/anti-ai-design-smell.md` that:
   - reads the design-phase artifacts the caller skill just emitted (HTML, CSS, token YAML, component manifest, composition JSON)
   - runs every pass-1 rule from the library against those artifacts
   - if any pass-1 finding lands at P0/P1/P2, emits `impeccable-audit.json` + `impeccable-audit.md` and halts with `IMPECCABLE_BLOCKED`
   - otherwise dispatches browser-core to render desktop (1440) + mobile (390) screenshots
   - invokes the LLM-judge pass-2 against the rendered images using the heuristics/ rubrics with structured output
   - emits the same two artifacts with merged findings
   - halts with `IMPECCABLE_PASS_2_HALT_MODE` until structured-output enforcement is wired up (regardless of pass-2 verdict)

4. **Consolidate the existing duplicated files.** Migrate `design-create-mockup/libraries/aesthetic-doctrine.md` and `design-create-components/libraries/aesthetic-doctrine.md` into the shared library, replacing each with a thin redirect that points to the new SSoT. Migrate the existing `design-create-mockup/subroutines/validation/visual-validation.md` to call the shared validator. Verify zero behavioral drift across affected skills' fixtures.

5. **Wire the sub-phase into blueprints.** For every blueprint with design-prefixed phases, insert a `design-audit-impeccable` line immediately after each design phase. Decide via `consult-issue` whether this is implemented as a thin skill or a blueprint-level subroutine dispatch. Whichever, the user-visible phase surface, log location, deliverable path (`design-audit-impeccable/<phase-id>/impeccable-audit.{json,md}`), and structured halt codes must be identical across blueprints.

6. **Ship the upstream-sync bootstrap.** Author `admin-bootstrap-impeccable-contract` modeled on `admin-bootstrap-operator-ds` (concurrency-locked, idempotent, validate-archive-rollback semantics). Bootstrap is operator-invocable; it never runs autonomously during phase execution.

## Acceptance Criteria

The seed report is considered fully addressed when:

1. The shared library `_shared/libraries/impeccable-design-contract/` exists with the structure in Scope item 1 and a vendored upstream-provenance entry referencing a specific `pbakaus/impeccable` commit hash.
2. The shared subroutine `_shared/subroutines/validation/anti-ai-design-smell.md` exists, dispatches both passes, emits both artifacts, and halts with the documented structured halt codes.
3. Every design-prefixed skill that produces a checkpointable output (`design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-pick-from-pool`, `design-bootstrap-image-slots`) has the impeccable audit running after it in at least one blueprint, with halt behavior verified end-to-end.
4. The two duplicated `aesthetic-doctrine.md` files have been migrated to redirects and `design-create-mockup/subroutines/validation/visual-validation.md` invokes the shared validator with no behavioral regression.
5. `_principles/principles-design.md` binds the impeccable-design-contract as the design domain anti-AI-slop quality bar.
6. `.claude/docs/reference-index.md` registers the new library and subroutine under `## Shared` with `Related Docs` columns pointing at `_principles/principles-design.md` and the affected design skills.
7. `.claude/docs/phase-lifecycle.md` documents "after every design-prefixed phase" as a documented common placement for verification phases.
8. The `admin-bootstrap-impeccable-contract` skill exists, is registered in `reference-index.md`, and can pull, diff, and update the upstream-provenance log.
9. A fixture corpus exists under `_shared/libraries/impeccable-design-contract/fixtures/` with pass and fail cases for every shipped pass-1 rule, plus a verifier script that exercises the corpus and is wired to `bun run framework:verify` (or an equivalent skill-local script).
10. Pass-1 ships fully active. Pass-2 ships in HALT mode with `IMPECCABLE_PASS_2_HALT_MODE`. Both behaviors are documented in `two-pass-audit.md`.
11. Workspace-level `impeccable-exceptions.md` waivers are honored, surfaced in audit reports, and require written justification per occurrence. The exceptions file path convention is documented under `.claude/docs/`.

## Constraints And Exclusions

1. **Forward-only.** No retroactive re-audit of in-flight workspaces. The Phase 8 single-canonical homepage that revealed this bug is not re-audited as part of this contract change.
2. **No mockup-creation side effects.** This contract change does not alter what mockups look like or how they are authored; it only adds a checking layer.
3. **No new model dependencies.** Pass-2 LLM-judge uses the same model lane the framework already uses; no new external service is introduced.
4. **No autonomous upstream sync.** The bootstrap command is operator-invocable only; it never fires during phase execution.
5. **No bypass flag.** Mirroring `test-audit-pbn-network`'s "strict halt-on-failure with no operator bypass flags" policy, the impeccable gate has no `--skip-impeccable` or equivalent. Waivers go through `impeccable-exceptions.md` with justification.
6. **No license-incompatible vendoring.** Before vendoring, the implementer must verify `pbakaus/impeccable`'s license permits redistribution under the framework's terms. Attribution lives in `bibliography.md` and per-file headers in `reference/`.
7. **Out of band for design-bootstrap-image-slots and design-pick-from-pool**: pass-2 LLM-judge is opt-out by default for PBN skills if rendered-output critique is contextually meaningless (deterministic-by-design picks). Pass-1 deterministic rules are still bound. This carve-out is a `consult-issue` decision, not pre-committed by the seed report.

## Sanitized Evidence Summary

A consumer project running the `local-business-website` blueprint at Phase 8 (`design-create-mockup`) was constrained to a single-canonical homepage by user direction. The first Phase 8 deliverable shipped with at least thirteen AI-slop tells across three categories: (a) absolute-ban surface treatments (side-stripe borders, glassmorphism backdrop-blur, gradient text), (b) compositional templates (hero-metric trio, identical card grids, centered-stack-default, nested-card surfaces, duplicate stat rows), and (c) chromatic and structural drift (generic Tailwind body neutral, broken polygon clip-path with duplicate vertex, mismatched divider neutrals between adjacent sections).

The operator manually fetched an externally-authored critique skill (`pbakaus/impeccable`), grounded against five of its reference files, and hand-applied thirteen surgical edits across the canonical homepage to mitigate every P0 and P1 tell, then re-rendered desktop and mobile via the framework's `browser-core` global skill to verify. The fix held but required a human operator, an external skill, and a non-reproducible patch sequence. No framework hook, skill, principle, schema, or checkpoint contract caught any of the thirteen tells before the operator did. The framework gave the operator no way to bind the patch knowledge into the framework so the next blueprint run would not repeat the same defects.

The repeated defect class crosses every design-prefixed phase boundary: the design-system phase did not document anti-slop tokens, the mockup phase produced the tells, the components phase would extract them into reusable shapes, and the compositions phase would propagate them across all generated pages. The class is structural; it lives between the design skills, not inside any one of them. That is the framework contract that is missing.

## Framework Context Anchors

### Skills

- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`
- `.claude/skills/_shared/libraries/humanizer-contract/two-pass-audit.md`
- `.claude/skills/_shared/libraries/humanizer-contract/exceptions.md`
- `.claude/skills/_shared/libraries/humanizer-contract/rules/` (full directory)
- `.claude/skills/_shared/libraries/humanizer-contract/heuristics/voice-and-rhythm.md`
- `.claude/skills/design-create-mockup/libraries/aesthetic-doctrine.md`
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`
- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-create-compositions/`
- `.claude/skills/design-pick-from-pool/`
- `.claude/skills/design-bootstrap-image-slots/`
- `.claude/skills/test-audit-backlink-portfolio/` (precedent for `analysis/anti-ai-smell` validator and HALT-mode policy)
- `.claude/skills/admin-bootstrap-operator-ds/` (precedent for vendored-bootstrap skill shape)
- `.claude/skills/admin-fetchmerge/` (precedent for upstream-sync operator command)

### Documentation

- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/phase-lifecycle.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md` (activation marker only)

### Principles

- `.claude/skills/_principles/principles-design.md`

### Root Artifacts

- None consulted from framework root; consumer-project state files were inspected as evidence and explicitly excluded from the framework scope.

## Doc/Code Tensions

1. **`_principles/principles-design.md` is normatively complete but operationally empty.** The file declares six design principles ("design serves communication", "consistency builds trust", "less is more", "accessibility is non-negotiable", "show, don't describe", "fidelity over interpretation") and a structural note on extraction fidelity. None of them name a deterministic detector, a rule corpus, a validator binding, or a checkpoint gate. The doc claims the principles guide all design skills, but no live design skill or subroutine actually loads the principles file as input. The principles are aspirational; the live code does not honor them as a contract.

2. **Phase-lifecycle doc documents `test-verify` insertion after content writing, content extraction, component build, and rendered page assembly — but not after raw design-phase output.** The doc says "If a blueprint needs semantic or fidelity checks, it inserts a separate `test-verify` phase right after the work phase that produced the risky output." Design-phase output is at least as risky for fidelity drift as content extraction, yet no analogous "after design-mockup" or "after design-components" placement is documented. The omission is structural.

3. **Symmetry break across category principles.** The write domain ships an enforceable anti-AI-smell contract (`_shared/libraries/humanizer-contract/` consumed by `validation/anti-ai-smell` in `test-audit-backlink-portfolio`). The design domain principles file is the same category-shape file (`_principles/principles-design.md`), but no analogous shared library or shared validator exists. The framework treats anti-AI-detection as a first-class quality concern in `principles-write` enforcement but not in `principles-design` enforcement.

4. **Duplicate `aesthetic-doctrine.md` across design skills.** The same conceptual file lives at both `design-create-mockup/libraries/aesthetic-doctrine.md` and `design-create-components/libraries/aesthetic-doctrine.md`. DRY violation across two sibling skills in the same category. The reference-index registers neither as a shared library because neither is shared — they are duplicated.

5. **`design-create-mockup/subroutines/validation/visual-validation.md` implies a validation contract that has no upstream cross-skill backing.** A skill-local validation subroutine named `visual-validation` exists, but there is no `_shared/libraries/` file it can bind to for visual quality rules. The subroutine is freestanding. Compare with `analysis/anti-ai-smell` in `test-audit-backlink-portfolio`, which explicitly binds `kit/humanizer-contract/INDEX.md` rules verbatim. The same binding pattern is absent for visual validation.

6. **Reference-index gap.** `.claude/docs/reference-index.md`'s `## Shared` section registers `humanizer-contract` for the write side but has no analogous design-side entry. The asymmetry is visible at the catalog layer.

7. **Naming-convention precedent for the audit skill.** `naming-convention.md` reserves `test-` for QA. The proposed `design-audit-impeccable` sub-phase is implementation-ambiguous: it could be `test-audit-design-impeccable` (test-prefixed skill) or a `design-`-prefixed subroutine dispatch. The naming-convention doc does not resolve which is canonical for cross-domain validators. This is a doc tension `consult-issue` must resolve before implementation begins.
