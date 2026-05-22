# Planning Plan — design-system-motion

## User Intent Snapshot

- **Requested change:** Decide whether and how the framework should give motion the same authority level as color and typography in the design-system tier, including a canonical reveal utility, easing/duration tokens, a stagger convention, an attribute API, and a reduced-motion contract. **The contract must apply uniformly across every website-development blueprint, not only `local-business-website`.**
- **Outcome sought:** A consumer project running any website-development blueprint emerges with consistent, design-system-compliant motion out of the box, without per-project reinvention of IntersectionObserver scaffolding, easing constants, or `prefers-reduced-motion` enforcement.
- **Why this matters now:** A real consumer project re-derived ~50 lines of CSS + ~25 lines of inline JS plus `data-reveal` / `data-reveal-stagger` attribute sprinkling across 14 component templates to ship subtle premium motion. The framework already ships partial motion vocabulary in `design-create-mockup` libraries but does not surface a single canonical attribute API or reveal-observer primitive that survives into `dev-build-astro` output. The current `design-create-mockup/libraries/motion-patterns.md` even self-labels as "Common animation patterns for local business website mockups", which evidences the local-business-leaning bias the user explicitly called out (`.claude/skills/design-create-mockup/libraries/motion-patterns.md`).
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
  - `.claude/workspaces/website/blueprints/technical-seo-fix.md` (treat as out-of-scope unless the synthesis judges it as a website-producing flow)
- **Constraints and exclusions:**
  - No heavyweight animation library added at the framework default tier (GSAP, framer-motion remain Tier 2/3 escalations per `.claude/skills/design-create-mockup/libraries/animation-strategy.md`).
  - No scroll-jacking, parallax-default, or motion that interferes with the user's scroll.
  - No mandate that every section animate by default; the goal is consistent vocabulary, not forced motion.
  - The shared motion vocabulary must coexist with `test-audit-pbn-network`'s satellite-network uniqueness audits without forcing identical motion across satellite sites (see `## Findings` for the uniqueness tension).
- **Decision trigger:** Issue moves to `P-synth` once both consultant files contain substantive independent planning positions plus rebuttal addendums, and both clearly answer the six planning forks below.

- **Phase Contracts refresh.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` carries an advisory row for design-system and downstream build phases with `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Scope

- Reconcile the seed report's "motion is absent" framing against the live framework state: `design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`, and `design-create-design-system/kit/pattern-tokens-template.yaml` already encode motion contracts. Decide what is genuinely missing vs. what is misplaced.
- Decide ownership: do motion tokens become a first-class section of `tokens.yaml` produced by `design-create-design-system`, or do they remain a per-variant creative decision owned by `design-create-mockup`?
- Decide the canonical attribute API: keep the framework's existing `data-animate` vocabulary or rename to the seed report's proposed `data-reveal` / `data-reveal-stagger`. Avoid silently shipping two parallel attribute conventions.
- Decide whether to add a canonical reveal-observer primitive that survives into `dev-build-astro` builds (e.g., a shared layout-level script or component), and where in the framework it lives.
- Decide how `prefers-reduced-motion` enforcement is centralized so component generators and consumer projects do not have to re-state it.
- **Decide how the motion contract attaches to every in-scope website-producing blueprint, not just the local-business path.** This means walking each blueprint to confirm it eventually emits a site through `dev-build-astro` (or an equivalent build path) and that the mount-point for the shared reveal observer and reduced-motion CSS is identical or per-blueprint-parametrized.
- **Decide the interaction between the shared motion vocabulary and `test-audit-pbn-network`'s `design-system uniqueness` and `DOM-structural pairwise` cross-site audits** so satellite-network sites can consume the shared vocabulary while still satisfying network-uniqueness thresholds.

- Phase Contracts refresh: `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` owns the advisory Phase Contracts row for design-system and downstream build phases; promotion waits on `owner created by issue P-draft-design-system-motion` with `Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`

## Non-Goals

- Authoring per-page motion choreography or replacing `design-create-mockup`'s aesthetic-driven motion decisions.
- Banning Tier 2/3 (GSAP, Motion.js) from the framework. The seed's "native CSS + IntersectionObserver are sufficient" applies to the Tier 1 default tier only.
- Building a runtime animation framework. The decision is about vocabulary, attribute API, and reveal-observer scaffolding, not an animation runtime.

## Deliverables

- A merged decision recorded in this `plan.md` that resolves the five forks listed under `Decision Framing`.
- One coherent narrative of which framework files change, which stay, and what new framework primitives (if any) are introduced.
- An `Acceptance Criteria` block that a downstream `implementation/plan.md` can convert directly into an execution checklist.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-design-system-motion.md` (now superseded by this folder).
- `.claude/skills/design-create-design-system/SKILL.md` — current contract that explicitly excludes animations from `tokens.yaml` (line 295) but discusses a "tiered animation strategy" in the Frontend Aesthetics Guidelines (line 108) and includes a `reduced_motion` accessibility block.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` — confirms `reduced_motion: { duration: "0.01ms", transform: "none" }` already lives in `tokens.yaml`, and the comment block at lines 8-12 explicitly excludes `animations`.
- `.claude/skills/design-create-design-system/kit/design-system-template.md` — confirms a `Reduced Motion` CSS block at lines 125-133 already ships in the `design-system.md` deliverable.
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md` — defines the 3-tier strategy, `data-animate` attribute vocabulary, IntersectionObserver canonical pattern (lines 93-112), and `prefers-reduced-motion` enforcement for all 3 tiers.
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md` — concrete Motion.js patterns built around `data-animate` selectors.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` (line 64) and `subroutines/analysis/section-extraction.md` (line 27) — components inherit aesthetic decisions including animation tier from the chosen mockup variant.
- `.claude/docs/reference-index.md` — single lookup map for framework files.
- `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md` — vocabulary surfaces for skill, subroutine, blueprint, handoff terminology.

## Inherited Agreements

None. This is a fresh issue imported from a portable seed report.

## Findings

- **Motion is not absent — it is dispersed.** The seed report's "Motion was absent" framing collapses two distinct claims: (a) the design-system tokens.yaml carries only a thin `reduced_motion` accessibility block, and (b) the framework as a whole has no canonical reveal utility. Claim (a) is correct; claim (b) is not. The framework already documents `data-animate`, a canonical IntersectionObserver pattern, and per-tier reduced-motion enforcement — all inside `design-create-mockup/libraries/`.
- **Attribute-name fork.** The seed proposes `data-reveal` / `data-reveal-stagger`. The framework already uses `data-animate` plus `data-delay` and `data-section`. Shipping both would split the API; one must win.
- **Ownership fork.** The framework's current rule is explicit: `design-create-design-system` produces brand identity tokens only; spacing, shadows, animations are per-variant creative decisions for `design-create-mockup`. The seed proposes promoting motion to a first-class token tier alongside color and typography. This either (i) breaks the current ownership contract, (ii) requires a narrowly-scoped exception (motion tokens = vocabulary defaults, not creative direction), or (iii) keeps motion in the mockup tier but routes the resulting vocabulary into `tokens.yaml` as a downstream emission.
- **Reveal-observer placement fork.** The current canonical IntersectionObserver pattern lives in narrative form inside `animation-strategy.md`. It is copied into each mockup variant. The seed proposes shipping it as a framework primitive so consumer Astro builds can consume it once. Where it lives is open: (i) `.claude/skills/_shared/libraries/motion-utilities/`, (ii) a `dev-build-astro` layout-level partial, (iii) a separate runtime asset registered through the existing plugin-class catalogue at `.claude/skills/_shared/constants/plugin-class-catalogue.json`.
- **Reduced-motion fork.** The framework already enforces reduced-motion via three concurrent surfaces: design-system.md template CSS block, tokens.yaml accessibility section, and per-tier patterns in `animation-strategy.md`. The seed wants framework-level utility enforcement so component generators do not re-state it. The fork is whether the enforcement contract becomes a single shared library entry plus a verification gate, or whether it stays distributed and we only sharpen documentation.
- **Tier scope fork.** The seed says native CSS + IntersectionObserver are sufficient and rejects framer-motion / GSAP at the framework default tier. The framework's current 3-tier model already places Tier 1 (Tailwind + IntersectionObserver) as the default and Tier 2/3 as opt-in escalations. Whether the new motion-tier deliverable applies only to Tier 1, or extends consistently through all three tiers, is open.
- **Blueprint-coverage finding.** The framework has six website-producing blueprints across three workspaces (`website/`, `landing-pages/`, `seo/`, `pitch/`). The current motion contract is local-business-biased: `design-create-mockup/libraries/motion-patterns.md` self-labels as "Common animation patterns for local business website mockups". The `seo/satellite-network.md` blueprint produces multiple sites per network and is subject to `test-audit-pbn-network`'s `design-system uniqueness` and `DOM-structural pairwise` cross-site audits. The `pitch/client-pitch-presentation.md` blueprint produces a presentation site through `dev-create-pitch` plus `dev-cf-pages-deploy`, which is a different build path than `dev-build-astro`. The `landing-pages/advertising-landing-page.md` blueprint uses `arch-design-landing-wireframe` instead of generic `arch-create-wireframe`. Each of these has a distinct mount-point for the shared motion utilities.
- **Satellite-network uniqueness tension.** `test-audit-pbn-network` enforces design-system uniqueness and DOM-structural pairwise audits across satellite-network sites (`.claude/skills/test-audit-pbn-network/`). If the framework ships one canonical motion vocabulary and every satellite site consumes byte-identical reveal-observer JS plus identical easing/duration/stagger tokens, the audit's uniqueness scoring may fail. Resolution candidates: (i) the shared reveal-observer remains byte-identical (it is plumbing, not aesthetic content); the satellite-network uniqueness audit excludes the motion-utilities path from DOM-structural scoring; (ii) the motion *attribute API* is shared but per-site easing/duration values are drawn deterministically from the network's persona-derived palette by `arch-define-entity` and `design-pick-from-pool` so motion contributes to uniqueness instead of undermining it. This is a real planning fork (Fork 6) that affects whether motion tokens are blueprint-uniform or blueprint-parametrized.
- **Doc/code tension to record.** The seed claims the framework lacks a canonical reveal utility, IntersectionObserver scaffolding, and a `data-reveal` API. The live framework state is that all three exist under `design-create-mockup/libraries/` with `data-animate` rather than `data-reveal`. Recording this tension is part of the planning artifact under `## Doc/Code Tensions`.

- **Merged Phase Contracts surface.** Refreshed against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Until the runtime owner lands, `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` carries an advisory row for design-system and downstream build phases with `reason_blocking_not_owned: owner created by issue P-draft-design-system-motion. Promotion criterion: Runtime owner lands when the shared motion utility, reduced-motion contract, and build-time mount verification are in place.`. On promotion, the sibling implementer updates that row to blocking with `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, and evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`. If the row is missing or malformed, `contracts:verify` can fire: unknown-enforced-by, unknown-blocks-at-kind, enforced-by-mismatch, evidence-not-on-disk, evidence-predicate-fail, sibling-advisory-missing-issue-slug, sibling-advisory-missing-promotion-criterion. Meta-skill upkeep gate: meta-update-skill-subroutines.

## Decision Framing

Six real forks must be resolved before `P-synth`:

1. **Where does the motion vocabulary live?** Promote a `motion` section into `tokens.yaml` produced by `design-create-design-system`, or keep motion as per-variant creative decisions owned by `design-create-mockup` with a hardened vocabulary library shared between mockup and components?
2. **What is the canonical attribute API?** Keep `data-animate` (existing framework vocabulary) or rename to `data-reveal` (seed's proposal). Avoid emitting both. If keeping `data-animate`, the seed report's `data-reveal-stagger` reframes as a documented attribute pair (e.g., `data-animate="fade-up" data-delay="0.1"`).
3. **Is there a framework-shipped reveal-observer primitive?** If yes, where does it live, and how does `dev-build-astro` (plus the pitch-build path through `dev-create-pitch`) mount it into the base layout? If no, what is the documented per-mockup pattern reference that components and pages consume verbatim?
4. **How is `prefers-reduced-motion` centralized?** A single shared library entry plus a verification gate, or distributed enforcement with sharper documentation. Either way, the per-component restatement burden must drop to zero.
5. **What tier scope applies?** Tier 1 only (native CSS + IntersectionObserver), or all three tiers consistently. This decision shapes how aggressively the design-system motion contract constrains Tier 2/3 escalations from `animation-strategy.md`.
6. **How does the shared motion vocabulary reach every in-scope website blueprint without breaking blueprint-specific constraints?** Specifically:
   - `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page` — single-site builds through `dev-build-astro`. Expected: identical mount-point, identical token consumption.
   - `client-pitch-presentation` — pitch build through `dev-create-pitch` and `dev-cf-pages-deploy`. Expected: same shared motion library, mounted through the pitch's Astro assembly path.
   - `satellite-network` — multi-site network with `test-audit-pbn-network` cross-site uniqueness audits. Expected: shared reveal-observer plumbing is excluded from uniqueness scoring; motion *vocabulary values* are either (a) byte-shared with audit exclusion, or (b) per-site parametrized through the network's persona/design-pool inputs so motion contributes to uniqueness.

- **Phase Contracts row shape.** The `enforced_by` / `blocks_at_kind` choice is constrained by `.claude/workflow/scripts/contracts-verify.ts` `CROSS_CHECK_MATRIX`; this issue uses `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Detailed Checklist

### Phase 1 — Reconcile current state

- [ ] Confirm `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` already ships `reduced_motion` and verify the exact field shape (`duration`, `transform`).
- [ ] Confirm `.claude/skills/design-create-design-system/kit/design-system-template.md` already ships a `@media (prefers-reduced-motion: reduce)` CSS block in section 4.4.
- [ ] Document the actual `data-animate` API contract: which attributes exist (`data-animate`, `data-delay`, `data-section`, `.reveal` class), where they are referenced (`animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`), and which downstream skills consume them (`design-create-components`, `dev-build-astro`, mockup variants).
- [ ] Catalogue every framework file that currently mentions motion vocabulary and group by ownership: design-system, mockup, components, dev.

### Phase 2 — Resolve forks

- [ ] Fork 1 (ownership): decide token home and update the seed's "motion-tokens at design-system authority" framing against the current ownership rule.
- [ ] Fork 2 (attribute API): pick `data-animate` or `data-reveal` and record the rationale. Update `animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md` consistently if anything changes.
- [ ] Fork 3 (reveal-observer primitive): decide between a shared library, a `dev-build-astro` partial, or a registered plugin-class entry. Identify the consumer mount point in the base layout for both `dev-build-astro` (used by website + landing-pages + satellite-network) and the pitch path through `dev-create-pitch`.
- [ ] Fork 4 (reduced-motion centralization): decide single-source vs. distributed-but-verified. If single-source, identify the host file and the verification gate that prevents per-component restatement.
- [ ] Fork 5 (tier scope): decide whether the motion-tier deliverable is Tier 1-only or applies through Tiers 2 and 3.
- [ ] Fork 6 (blueprint coverage): walk every in-scope blueprint to identify the precise mount-point for the shared motion utilities and confirm the contract holds. Specifically: (a) `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page` consume through `dev-build-astro`'s base layout; (b) `client-pitch-presentation` consumes through the pitch's Astro assembly inside `dev-create-pitch`; (c) `satellite-network` consumes through `dev-build-astro` per site AND resolves the uniqueness-audit interaction in `test-audit-pbn-network`.

### Phase 3 — Acceptance and rollout shape

- [ ] Define the acceptance test: a project run through *any* in-scope website-development blueprint emits a site with consistent motion vocabulary, observable in `dev-build-astro` or pitch-build output.
- [ ] Define the `prefers-reduced-motion` acceptance test: motion can be stripped at the framework level without per-component code changes, for every in-scope blueprint.
- [ ] Define the discoverability acceptance test: motion appears alongside color and typography in the framework reference index at `.claude/docs/reference-index.md`.
- [ ] Define the satellite-network uniqueness test: `test-audit-pbn-network`'s `design-system uniqueness` and `DOM-structural pairwise` audits still pass after the shared motion utilities are mounted across all sites in a network.
- [ ] Document the rollback contract: removing the motion primitive must not break layouts.

## Acceptance Criteria

- A project produced via *any* in-scope website-development blueprint (`local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, `client-pitch-presentation`) emerges with one consistent motion vocabulary (single attribute API, shared easings, shared duration scale, shared stagger interval).
- `prefers-reduced-motion: reduce` is honored without per-component restatement on every in-scope blueprint; verification of this property is mechanizable.
- The framework reference index lists the motion tier in a location operators can find when navigating from color/typography entries.
- Removing the motion primitive from a generated site disables motion without breaking any layout, on every in-scope blueprint.
- `test-audit-pbn-network` still passes its `design-system uniqueness` and `DOM-structural pairwise` audits after the shared motion utilities are mounted on every satellite-network site.
- Both consultant files cite their framework anchors inline when asserting framework contracts.

- Phase Contracts refresh acceptance: `contracts:verify` passes with the advisory row in place now, then with a blocking row after promotion using `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

## Done Means

- This `plan.md` has been re-synthesized with five fork resolutions, an updated checklist, and an acceptance block tight enough for `implementation/plan.md` to inherit.
- Both `planning/claude.md` and `planning/codex.md` contain substantive independent positions and substantive rebuttal addendums.
- The issue root has been renamed from `P-draft-design-system-motion` to `P-synth-design-system-motion` once the substantive-consultant-file rule is satisfied.

- Phase Contracts refresh done means: the relevant planning and Claude consultant surfaces name `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, design-system and downstream build phases, `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, and meta-skill upkeep gate meta-update-skill-subroutines.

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

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/docs/naming-convention.md`

### Workflow

- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`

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

- **Seed says "motion absent", framework has dispersed motion contracts.** The seed report's `Observed Symptom` and `Violated Framework Intent` sections claim motion is omitted from the framework. The live state is that `design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, and `gsap-patterns.md` already define a 3-tier model, the `data-animate` attribute vocabulary, IntersectionObserver canonical patterns, and per-tier reduced-motion enforcement. Resolution: rewrite the symptom as "motion vocabulary is dispersed across `design-create-mockup` libraries and not visible at the design-system tier", not "motion is absent".
- **Seed proposes `data-reveal`, framework uses `data-animate`.** The seed introduces `data-reveal` and `data-reveal-stagger` as the canonical attribute API. The framework already uses `data-animate="fade-up"` with `data-delay="0.1"` as the canonical attribute pair. Resolution: pick one in synthesis; the planning brief currently records the conflict without picking, because the fork is a real consultant-level decision.
- **Seed says reveal-observer must ship at framework level; framework ships it as a narrative pattern.** The seed wants a canonical reveal utility shipped from the framework. The framework currently ships an IntersectionObserver pattern as narrative inside `animation-strategy.md`, copied per mockup variant. Resolution: this is exactly Fork 3 above.
- **Seed treats `design-create-design-system` as the canonical authority for "every visual choice"; framework explicitly excludes spacing, shadows, animations.** The seed quotes a contract that the design system specifies every visual choice. The framework's SKILL.md line 295 explicitly excludes animations, spacing, shadows, border radius from `tokens.yaml`. Resolution: synthesis must either narrow the seed's contract or amend the framework's ownership rule. Recorded for consultant rebuttal.
- **Seed implicitly scopes to a single consumer project; framework has six website-producing blueprints.** The seed report frames the gap as "every project that wants subtle premium animations has to rebuild..." — singular project. The framework actually has six website-producing blueprints with three distinct build paths (`dev-build-astro` for website/landing-pages/satellite-network, `dev-create-pitch` for pitch). `design-create-mockup/libraries/motion-patterns.md` line 2 even self-labels as "Common animation patterns for local business website mockups", which is exactly the local-business bias the user called out. Resolution: the planning brief and consultant positions must explicitly broaden the contract to every in-scope blueprint and confirm the mount-point on each distinct build path.

## Addendum Log

- `2026-05-20` — Issue created from `issues/P-draft-design-system-motion.md` via `tamdoma-consult-issue`. Seed report deleted in the same pass per the import flow's superseding rule.
- `2026-05-20` — Claude's independent planning position written. Codex's independent planning position still pending.
- `2026-05-20` — Scope broadened in response to operator note "make sure this is valid for all website development related blueprints, not just the local business website blueprint." Added in-scope and out-of-scope blueprint enumeration to the intent snapshot, added Fork 6 to `Decision Framing`, added the satellite-network uniqueness finding plus tension, and updated acceptance criteria and framework anchors accordingly.

- 2026-05-22: Refreshed by `I-ready-refresh-sibling-plans` against the merged `D-merge-phase-contract-coverage` Phase Contracts surface. Updated intent, scope, findings, decision framing, acceptance criteria, done means, and Claude planning position; Claude rebuttal reset for a fresh peer pass.

