# Planning Brief

Issue: `issues/open/motion-driver-coverage/`
Seed: `issues/open/motion-driver-coverage.md`

## User Intent Snapshot

- **Requested change:** Close the design→development reveal-visibility escape: any element that ships hidden-by-default via reveal-choreography CSS must have a runtime driver in shipped JavaScript, or the build must HALT at a named blocking gate.
- **Outcome sought:** A consumer mockup carrying skill-library-sanctioned Tier-1 class-toggle reveal choreography either builds to a site where every hidden element gains its visible state at runtime, or the build HALTs before operator checkpoint review.
- **Why this matters now:** A real `local-business-website` consumer build shipped roughly 48 permanently invisible elements per route across 38 routes, passed every blocking gate including the architecture gate's motion mount check, and was only caught by human visual review.
- **Constraints and exclusions:** No consumer-app remediation; do not restrict mockup-side creative choreography; Tier 2/3 (GSAP/Motion.js) escalation paths are follow-up, not this issue; do not weaken mockup-side validation. Operator-locked in the grill round: scope is the vocabulary fix plus the deterministic gate (no boundary-reconciliation layer); the vocabulary fix reteaches Tier-1 as `data-animate`-based; no rendered computed-visibility smoke; the gate ships blocking immediately.
- **Decision trigger:** Planning is decided when the consultants have settled where the single shared reveal-coverage contract lives, the gate shape (widen Check 23 vs sibling check), and how both consuming kits honor the widened contract.

## Observed Symptom

On an assembled Astro site, dozens of elements per route rendered at computed `opacity: 0` permanently. Content existed in built HTML; the scroll-reveal choreography inherited from the approved mockup never fired. Components carried the mockup's `.reveal` classes verbatim (per extraction contract) and the global stylesheet carried the matching `opacity: 0` / `.visible` rules, but the only shipped reveal driver was the kit observer querying `[data-animate]` (`dev-build-astro/kit/pattern-motion-observer.js`). Every blocking gate passed, including Check 23 (`checkMotionMount`), which verifies observer mount/teardown/no-duplication — never driver coverage of shipped hide-by-default CSS.

## Expected Behavior

Every hide-by-default reveal selector in shipped CSS has a matching driver in shipped JS, or the build HALTs at a named blocking gate. The mockup-approved visual (all content visible after scroll-reveal) survives the design-to-development boundary, and deterministic gates detect when it does not.

## Violated Framework Intent

`framework-overview.md` (`## Verification`): cross-phase promises must name an existing enforcement layer before a downstream phase relies on them. The design tier makes an implicit cross-phase promise — "every element the mockup hides for reveal choreography will be revealed at runtime" — and no enforcement layer names or checks it. The motion-vocabulary contract (`_shared/libraries/motion-vocabulary/README.md`) establishes `data-animate` as the single framework-owned reveal namespace precisely so exactly one runtime can guarantee reveals; the failure shows a second, uncontracted reveal vocabulary flowing through the pipeline with no owner.

## Broken Systemic Contract

The reveal-visibility guarantee silently narrows at the design→development boundary:

1. **The mockup tier legitimizes a class-based reveal vocabulary.** `design-create-mockup/libraries/animation-strategy.md` teaches the Tier-1 pattern verbatim: `.reveal { opacity: 0 } / .reveal.visible` plus an inline mockup-local IntersectionObserver. `motion-patterns.md` forbids only `data-reveal` *attributes*; nothing forbids `.reveal`-style *classes*.
2. **Mockup-side visibility rests on a driver that does not travel.** The mockup passes its own validation because it carries its own inline observer. The three-vocabulary reveal selector (`[data-animate]`, `.reveal`, inline `opacity: 0`) exists in the CDN Resilience Contract ("Reveal selector" guard row; `kit/pattern-mockup-template.html` failsafe), which applies to Tier 2/3 only — a pure Tier-1 mockup's `.reveal` visibility rests solely on the mockup-local inline script.
3. **Component extraction carries the classes but strips the driver.** `design-create-components/subroutines/build/component-construction.md` requires class strings preserved verbatim and requires components to consume the shared motion observer rather than inlining a component-level observer. The mockup's inline script does not travel; the classes do.
4. **The build tier drives only the narrow vocabulary.** `dev-build-astro/kit/pattern-motion-observer.js` queries exactly `[data-animate]` and toggles `motion-visible`. Nothing ever adds `.visible` to `.reveal` elements.
5. **The gate verifies mount, not coverage.** Check 23 (`dev-build-astro/scripts/lib/architecture/motion-check.js`, blocking) asserts observer import/init/teardown, single motion CSS import, reduced-motion query — and *forbids* component-tier IntersectionObservers, closing the only channel that could have compensated. No check asserts that every hide-by-default selector in shipped CSS has a matching driver in shipped JS.

Net effect: the mockup promises visibility over three vocabularies, the build delivers one, and the gap is both unverified and (via the component-observer prohibition) uncompensatable.

## Scope

- The `design-create-mockup` → `design-create-components` → `dev-build-astro` pipeline in any blueprint that assembles Astro pages from approved mockups.
- `dev-create-pitch` consumes the same kit pattern family and inherits the same mount-only verification shape; per the motion-vocabulary ownership boundary (`README.md` `## Ownership Boundary`: runtime implementations live under `dev-build-astro/kit/` and `dev-create-pitch/kit/`), both consuming kits are in scope.
- Failure class is broader than `.reveal`: any hide-by-default choreography vocabulary the mockup legitimately carries (custom classes, inline `opacity: 0`) that is not `data-animate` has no build-side driver and no gate.

## Non-Goals

- Consumer-app remediation (the consumer's local observer widening is evidence, not deliverable).
- Restricting mockup-side creative choreography choices; the fix governs the handoff contract and verification, not design freedom.
- Tier 2/3 (GSAP / Motion.js) escalation-path analogues — follow-up issue territory.
- Weakening mockup-side validation (it correctly covers all three vocabularies where the mockup's own driver exists).
- The boundary-reconciliation layer (hide-by-default selector inventory/HALT at component extraction or component build) — operator excluded it in the grill round; the deterministic gate covers what it would catch.
- A rendered computed-visibility smoke test — operator deferred it as follow-up; this issue ships the static gate only.
- An advisory-first gate rollout — the gate registers blocking immediately.
- Finalize-time normalization of stray class-toggle choreography — the vocabulary fix is the retaught Tier-1 pattern, not a refine/finalize rewrite pass.

## Deliverables

Operator-locked to two layers plus their shared supports (grill round):

1. **Vocabulary fix at the source** — extend the motion-vocabulary constraint to cover class-based reveal vocabularies, and rewrite `animation-strategy.md` so the taught Tier-1 scroll-reveal pattern *is* `data-animate`-based. No finalize-time normalization pass.
2. **Deterministic verification** — widen Check 23 (or add a sibling blocking gate; consultants decide the shape) to statically assert every hide-by-default selector in shipped CSS has a matching driver selector in the shipped observer runtime. Blocking immediately; no rendered computed-visibility smoke.
3. **Single shared source of truth** for the reveal-selector coverage contract, consumed by mockup validation, the build-tier runtime, and the gate.
4. **Regression fixture** reproducing the escape (hide-by-default class in carried CSS, driver absent) that fails the relevant gate.
5. **Phase-contract naming** — the cross-phase visibility promise recorded in the blueprint's `## Phase Contracts` enforcement classification.

## Inputs Reviewed

- Seed report: `issues/open/motion-driver-coverage.md` (imported; all cited anchors re-resolved against live surfaces — see `## Doc/Code Tensions`).
- Configured grounding: `.claude/docs/reference-index.md` (partial: Skills section rows for the motion pipeline), `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `pattern-motion-observer.js:1` hardcodes `const motionSelector = '[data-animate]'` and toggles only `motion-visible` — confirmed the narrow driver vocabulary.
- `motion-check.js` (`checkMotionMount`) checks mount, single CSS import, reduced-motion query, and forbids component-tier `IntersectionObserver` — confirmed mount-only verification with the compensation channel closed.
- `animation-strategy.md` "IntersectionObserver + Class Toggle" teaches `.reveal { opacity: 0 } / .reveal.visible` with an inline observer as a Tier-1 pattern, while its own header says "Use `data-animate` plus optional `data-delay` for framework-owned reveal effects in every tier" — the library contradicts itself internally.
- `motion-patterns.md:5` forbids only `data-reveal` attributes — confirmed the class loophole.
- `component-construction.md` (steps 48, 65) requires class strings preserved verbatim (naming only `data-animate`/`data-delay` as motion attributes) and requires consuming the shared observer, not inlining one — confirmed the driver-stripping extraction.
- `motion-vocabulary/README.md` ownership boundary names `dev-build-astro/kit/` and `dev-create-pitch/kit/` as the two runtime homes — confirmed both kits must be considered.
- The three-vocabulary reveal selector row lives inside the CDN Resilience Contract (Tier 2/3 only) — a pure Tier-1 mockup has no failsafe obligation at all; its visibility promise rests entirely on the non-traveling inline script. This is stronger than the seed's framing.

## Decision Framing

Settled by the operator in the grill round: layer selection (vocabulary + gate, no boundary reconciliation), vocabulary-fix variant (reteach Tier-1 as `data-animate`; no finalize normalization), no rendered smoke, gate blocking immediately. These are not re-opened in consultant positions.

Forks the consultants must resolve:

1. **Where does the shared coverage contract live** so mockup validation, both kit runtimes, and the gate consume one source of truth — a new `_shared/libraries` artifact, an extension of `motion-vocabulary/README.md`, or a machine-readable sidecar (e.g., JSON/JS module) that scripts can import?
2. **Gate shape:** widen Check 23 versus add a sibling blocking check — and what exactly counts as a "hide-by-default selector" statically (opacity/visibility/transform-hidden outside reduced-motion media)?
3. **How `dev-create-pitch` honors the widened contract** without dragging pitch-kit internals into this issue's critical path.

## Detailed Checklist

Planning-phase checklist (execution contract to be finalized in synthesis):

### Workstream A — Vocabulary contract closure
- [ ] Update `_shared/libraries/motion-vocabulary/README.md` constraints to cover class-based reveal vocabularies, not just `data-reveal` attributes.
- [ ] Rewrite `design-create-mockup/libraries/animation-strategy.md` Tier-1 "IntersectionObserver + Class Toggle" pattern to be `data-animate`-based (operator-locked in the grill round).
- [ ] Sweep `design-create-mockup` sibling surfaces (`motion-patterns.md`, `gsap-patterns.md`, `kit/pattern-mockup-template.html`) for `.reveal`-pattern teaching that contradicts the closed contract, without weakening the Tier-2/3 CDN-resilience failsafe coverage.

### Workstream B — Deterministic gate
- [ ] Define the static analysis: enumerate hide-by-default selectors in shipped CSS (outside `prefers-reduced-motion` media) and assert each has a matching driver selector in the shipped observer runtime.
- [ ] Decide Check-23-widening vs sibling check (open consultant fork); register in `dev-build-astro/verification-gates.json` as blocking immediately (operator-locked).
- [ ] Regression fixture: carried CSS with hide-by-default class, driver absent → gate fails; driven equivalents → gate passes.
- [ ] Confirm fixture and gate wiring follow the existing fixture-runner conventions under `dev-build-astro/scripts/` and `framework:verify`.

### Workstream C — Shared source of truth and second kit
- [ ] Choose the single shared home for the reveal-selector coverage contract; wire mockup validation, `dev-build-astro/kit/pattern-motion-observer.js`, and the gate to it.
- [ ] Audit `dev-create-pitch/kit/` (`pattern-motion-observer.js` family, `verify-pitch-motion-mount.js`) and bring it under the same contract.

### Workstream D — Phase contracts
- [ ] Name the cross-phase visibility promise in the affected blueprints' `## Phase Contracts` sections with its enforcement layer.

### Verification and preservation
- [ ] `bun run framework:verify` passes with the new/widened gate and fixtures.
- [ ] Mockup-side validation is not weakened (three-vocabulary CDN-resilience coverage intact for Tier 2/3).
- [ ] Existing passing consumer-shape fixtures (pure `data-animate` builds) continue to pass the widened gate.
- [ ] Check 23's existing assertions (mount, teardown, single import, reduced-motion, no component observers) preserved.

## Acceptance Criteria

- A consumer mockup carrying skill-library-sanctioned Tier-1 class-toggle reveal choreography either builds to a site where every hidden element gains its visible state at runtime, or the build HALTs at a named blocking gate before checkpoint review.
- A regression fixture reproduces this escape (hide-by-default class in carried CSS, driver absent) and fails the relevant gate.
- The reveal-selector coverage contract (which vocabularies must be driven) is defined in exactly one shared source of truth consumed by mockup validation, the build-tier runtime, and the gate.
- Both consuming kits named by the motion-vocabulary ownership boundary (`dev-build-astro/kit/`, `dev-create-pitch/kit/`) honor the widened contract.
- The cross-phase visibility promise is named in the blueprint's `## Phase Contracts` enforcement classification.

## Constraints And Exclusions

- No consumer-app remediation is in scope; the consumer project's local runtime repair is evidence, not deliverable.
- Do not restrict mockup-side creative choreography choices; the fix governs the handoff contract and verification, not design freedom.
- Tier 2/3 (GSAP / Motion.js) escalation paths are follow-up; this issue is the Tier-1/class-toggle escape.
- Mockup-side validation is not the defect — do not weaken it.

## Done Means

Planning is done when both consultant positions plus rebuttals exist, synthesis has resolved the three open decision forks into one execution direction, and the operator has approved the synthesis to begin implementation planning.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; motion-pipeline skill rows (partial read: Skills section lines 1-114; remaining sections not needed for this issue).
- `.claude/docs/framework-overview.md` — vocabulary source for the `## Verification` cross-phase-promise contract and `## Phase Contracts` classification.
- `.claude/docs/llm-context.md` — vocabulary source for skill scoping and issue-lifecycle terms.
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` — the reveal-vocabulary contract, constraints list, and two-kit ownership boundary.
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md` — Tier-1 class-toggle teaching, CDN Resilience Contract, three-vocabulary reveal selector row.
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md` — attribute-only `data-reveal` prohibition.
- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` — failsafe selector covering `[data-animate]`, `.reveal`, inline `opacity: 0` (Tier 2/3 lane).
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — verbatim class preservation and shared-observer consumption requirements.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` — layout-level mount contract and component-observer prohibition rationale.
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` — the shipped driver; `[data-animate]`-only selector.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` — Check 23 `checkMotionMount`; mount-only assertions.
- `issues/.scripts/lifecycle.ts` — `createIssueState` used for issue-state creation.
- `issues/config.yaml` — grounding configuration and output-location verification.

## Doc/Code Tensions

Seed anchors re-resolved against live surfaces during this import pass; all four seed tensions confirmed, one refined:

1. **Confirmed** — `motion-vocabulary/README.md` (`## Constraints`) forbids `data-reveal` attributes only; `animation-strategy.md` ("IntersectionObserver + Class Toggle") teaches the `.reveal { opacity: 0 } / .reveal.visible` class-toggle as Tier-1. The exclusion list has a loophole the same skill's teaching library walks through.
2. **Confirmed with refinement** — the three-vocabulary reveal selector (`[data-animate]`, `.reveal`, inline `opacity: 0`) is contractually required only inside the CDN Resilience Contract ("Reveal selector" guard row; `pattern-mockup-template.html` failsafe), which applies to Tier 2/3 only. A pure Tier-1 mockup has no failsafe obligation; its visibility promise rests entirely on the mockup-local inline observer, which does not travel downstream. The build runtime (`pattern-motion-observer.js`) and Check 23 cover only `[data-animate]` — the guarantee narrows silently with no doc acknowledging it.
3. **Confirmed** — Check 23 (`motion-check.js`, component-observer scan) prohibits component-tier IntersectionObservers while `component-construction.md` requires class strings preserved verbatim and shared-observer consumption; the two honored contracts make the escape mandatory, not accidental.
4. **Carried forward (terminology)** — "the kit motion observer" = `dev-build-astro/kit/pattern-motion-observer.js`; "Check 23" = `checkMotionMount` in the blocking architecture-compliance gate; "the fidelity gate" is not a registered verification gate but review-time structural DOM comparison.

## Addendum Log

- 2026-07-11 — Issue imported from portable seed `issues/open/motion-driver-coverage.md`; all seed anchors re-resolved against live surfaces; state created at `P-draft`.
- 2026-07-11 — Planning grill round 1: operator locked layer scope (vocabulary + gate), Tier-1 reteach as the vocabulary fix, static gate only, and blocking-immediately rollout.
