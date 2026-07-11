# Planning Brief

Issue: `issues/open/motion-driver-coverage/`
Seed: `issues/open/motion-driver-coverage.md`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- **Requested change:** Close the design→development reveal-visibility escape: any element that ships hidden-by-default via reveal-choreography CSS must have a runtime driver in shipped JavaScript, or the build must HALT at a named blocking gate.
- **Outcome sought:** A consumer mockup carrying skill-library-sanctioned Tier-1 class-toggle reveal choreography either builds to a site where every hidden element gains its visible state at runtime, or the build HALTs before operator checkpoint review.
- **Why this matters now:** A real `local-business-website` consumer build shipped roughly 48 permanently invisible elements per route across 38 routes, passed every blocking gate including the architecture gate's motion mount check, and was only caught by human visual review.
- **Constraints and exclusions:** No consumer-app remediation; do not restrict mockup-side creative choreography; Tier 2/3 (GSAP/Motion.js) escalation paths are follow-up, not this issue; do not weaken mockup-side validation. Operator-locked in the grill round: scope is the vocabulary fix plus the deterministic gate (no boundary-reconciliation layer); the vocabulary fix reteaches Tier-1 as `data-animate`-based; no rendered computed-visibility smoke; the gate ships blocking immediately.
- **Decision trigger:** Planning is decided when the consultants have settled where the single shared reveal-coverage contract lives, the gate shape (widen Check 23 vs sibling check), and how both consuming kits honor the widened contract. **All three forks are now settled — see `## Judge Synthesis` and `## Decision`.**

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
- Restricting mockup-side creative choreography choices; the fix governs the handoff contract and verification, not design freedom. The coverage gate is a driver-coverage proof, **not** a vocabulary ban — demonstrably driven custom choreography passes.
- Tier 2/3 (GSAP / Motion.js) escalation-path analogues — follow-up issue territory. The shared module names its covered hide-property set so the follow-up extends one list rather than rediscovering it.
- Weakening mockup-side validation (it correctly covers all three vocabularies where the mockup's own driver exists).
- The boundary-reconciliation layer (hide-by-default selector inventory/HALT at component extraction or component build) — operator excluded it in the grill round; the deterministic gate covers what it would catch.
- A rendered computed-visibility smoke test — operator deferred it as follow-up; this issue ships the static gate only.
- An advisory-first gate rollout — the gate registers blocking immediately (with the fixture-evidence precondition in `## Decision` sequencing).
- Finalize-time normalization of stray class-toggle choreography — the vocabulary fix is the retaught Tier-1 pattern, not a refine/finalize rewrite pass.
- A generated `motion-contract.json` runtime artifact copied into consumer projects — rejected in synthesis (see Judge Synthesis, fork 1); kit observers keep hardcoded literals guarded by parity checks.
- Absorbing the pre-existing mount-logic duplication between `motion-check.js` and `verify-pitch-motion-mount.js` — real DRY debt, orthogonal to this escape.

## Deliverables

1. **Shared contract-and-analyzer module** — `_shared/libraries/motion-vocabulary/index.js`: one executable CommonJS module (meta-slice shape) exporting the contract constants and the parser-backed coverage analyzer with two pure entrypoints (`analyzeMockupHtml`, `analyzeAstroSourceTree`). README updated to explain and point at it, never restating executable values.
2. **Vocabulary fix at the source** — rewrite `animation-strategy.md`'s Tier-1 "IntersectionObserver + Class Toggle" teaching as `data-animate`-based; extend motion-vocabulary `## Constraints` from attribute-only prohibition to all alternate reveal namespaces without a shipped driver; sweep sibling mockup surfaces; preserve Tier-2/3 CDN-resilience failsafe breadth.
3. **Two sibling blocking gates** — `motion-coverage` (`dev-build-astro`, `development` phase) and `pitch-motion-coverage` (`dev-create-pitch`, `assemble` phase), thin wrappers over the shared analyzer. Check 23 byte-preserved.
4. **Mockup-validation consumer** — the existing per-variant validation lane calls `analyzeMockupHtml`, proving per-selector driver coverage where today it only proves an animation mechanism exists.
5. **Drift guards, both layers** — framework-level consistency fixture asserting both kit templates' `motionSelector`/`visibleClass` literals equal the module exports (wired into `framework:verify`); per-run shipped-observer validation inside both coverage gates reporting `MOTION_CONTRACT_DRIFT` on locally modified or stale observer copies.
6. **Shared regression fixture corpus** — one analyzer corpus (known-fail escapes, known-pass canonical and custom-driven and benign-dynamic shapes) plus one thin integration fixture per gate wrapper; corpus runs green before either gate registers blocking.
7. **Phase-contract naming** — the cross-phase reveal-visibility promise recorded in the affected blueprints' `## Phase Contracts` with the new gate as its enforcement layer.

## Inputs Reviewed

- Seed report: `issues/open/motion-driver-coverage.md` (imported; all cited anchors re-resolved against live surfaces — see `## Doc/Code Tensions`).
- Configured grounding: `.claude/docs/reference-index.md` (partial: Skills section rows for the motion pipeline), `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.
- Both consultant positions, both round-1 rebuttals, and both operator-requested round-2 rebuttals (`planning/claude.md`, `planning/codex.md`).
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `pattern-motion-observer.js:1-2` hardcodes `const motionSelector = '[data-animate]'` and `const visibleClass = 'motion-visible'`; the pitch kit copy is byte-identical — confirmed the narrow driver vocabulary in both consuming kits.
- `motion-check.js` (`checkMotionMount`) checks mount, single CSS import, reduced-motion query, and forbids component-tier `IntersectionObserver`; `verify-pitch-motion-mount.js` duplicates the same mount-only shape — confirmed mount-only verification with the compensation channel closed, in both lanes.
- `animation-strategy.md` teaches `.reveal { opacity: 0 } / .reveal.visible` with an inline observer as Tier-1 while its own header declares `data-animate` canonical — the library contradicts itself internally.
- `motion-patterns.md:5` forbids only `data-reveal` attributes — confirmed the class loophole.
- `component-construction.md` requires class strings preserved verbatim and shared-observer consumption, not inlining — confirmed the driver-stripping extraction.
- The three-vocabulary reveal failsafe applies to Tier 2/3 only; a pure Tier-1 mockup's visibility promise rests entirely on the non-traveling inline script.
- Host precedents that shaped the decision: `verify-h1-meta-content.js:7` consumes `_shared/libraries/meta-slice/` "to keep H1 slice logic single-sourced" (shared-module precedent); `verification-gates.json` registers `markdown-leak-dist` as "Co-equal blocking with architecture-compliance Check 13" (sibling-gate precedent); `humanizer-validator/scripts/verify-rule-consistency.ts` with drift fixtures (copied-artifact parity precedent); `package.json:77-86` already declares `@babel/parser`, `@babel/traverse`, `postcss`, `postcss-selector-parser` (zero new dependencies for parser-backed analysis).
- Pitch gates register in the `assemble` phase, not `development` (`dev-create-pitch/verification-gates.json`) — the pitch gate registration must not copy the astro shape verbatim.

## Judge Synthesis

Both consultants converged over two rebuttal rounds; each conceded real points to the other, and no fork survived to synthesis. The merged direction below records which position won each fork and why.

**Fork 1 — where the shared contract lives: one executable module (Claude's shape, Codex's serialization concern resolved in its favor of the module).** Codex initially proposed a canonical `reveal-driver-contract.json` copied into every generated project (`src/scripts/motion-contract.json`) and consumed by both observers at runtime. Claude showed the copy lane adds three moving parts per lane to keep two literals honest, and — decisively — a gate requiring the copied file would fail every existing pure-`data-animate` consumer build predating the copy step, colliding with the preservation criterion. Codex withdrew the copy lane in round 1 and, in round 2, also withdrew the separate JSON file: the canonical shape is one `_shared/libraries/motion-vocabulary/index.js` exporting contract constants **and** pure analysis functions, following `meta-slice`'s executable-CommonJS single-sourcing precedent. The README explains; the module is the only machine truth.

**Fork 2 — gate shape: sibling blocking gates (Claude's position; Codex withdrew Check-23 widening).** Codex initially preferred widening Check 23 into a "Motion Runtime Contract" check. Claude's grounds prevailed: the registry already prefers co-equal siblings for separable concerns (`markdown-leak-dist`), the parser-backed analyzer is the heaviest static analysis in the lane and deserves its own timeout budget outside `architecture-compliance`'s 30s envelope, the acceptance criterion demands a *named* blocking gate, and Codex's own risk 5 (widening obscures which half failed) conceded the diagnostic cost. Result: `motion-coverage` (astro, `development`) and `pitch-motion-coverage` (pitch, `assemble`), both thin wrappers; Check 23 byte-preserved.

**Analyzer rigor — parser-backed three-stage proof (Codex's position; Claude adopted it).** Claude's initial "pure string/AST-free" sketch and its "hidden selector must contain a driven token" coverage rule both fell: the first risked reproducing the mount-only failure as a string-match failure, the second was a vocabulary ban violating the do-not-restrict-choreography constraint. The merged analyzer uses the already-declared PostCSS/Babel parser families and proves a three-stage chain — candidate extraction (persistent pre-hide outside reduced-motion, excluding pseudo-elements and self-terminating keyframes/native states) → terminal-state proof (the rule or mutation that restores visibility; native CSS states may satisfy it without JS) → driver proof (literal shipped selector covering the hidden base plus literal mutation applying the proven terminal state). Failure codes: `MOTION_HIDE_WITHOUT_DRIVER`, `MOTION_TERMINAL_STATE_MISSING`, `MOTION_DRIVER_UNVERIFIABLE`, `MOTION_CONTRACT_DRIFT`, each with file and smallest selector/declaration locator. `data-animate` is the taught Tier-1 path, not a gate requirement; demonstrably driven custom choreography passes.

**Candidate-scoped fail-closed rule (Codex round-2 refinement, accepted).** `MOTION_DRIVER_UNVERIFIABLE` fires only when an actual pre-hide candidate's required driver proof depends on a computed selector or mutation the analyzer cannot resolve. Unrelated dynamic selectors elsewhere in the project are outside the evidence chain and never block. The canonical kit path stays statically provable (literal `querySelectorAll(motionSelector)` / `classList.add(visibleClass)`).

**Drift guards, two layers (Codex's per-run refinement, accepted by Claude in round 2).** The kit observers cannot import framework-internal paths (kit files are copied into consumer trees), so both keep hardcoded literals. Layer one: a framework-level consistency fixture (humanizer-validator drift-check precedent) asserts both kit templates' literals equal the module exports at `framework:verify` time. Layer two: each coverage gate validates the *shipped* observer copy's extracted selector/mutation against the module exports on every run — catching locally modified or stale copies the template fixture structurally cannot see — reporting `MOTION_CONTRACT_DRIFT`.

**Mockup-validation consumer (Codex's catch; Claude conceded).** Claude's checklist omitted the mockup-side consumer despite the acceptance criteria requiring it. Merged: the module's `analyzeMockupHtml` entrypoint is called from the existing per-variant validation lane; the astro and pitch gates call `analyzeAstroSourceTree`; all three wrappers share one analyzer fixture corpus.

**Preservation semantics (Codex round-2 refinement, accepted with Claude's sequencing).** "Existing consumer shapes stay green" is not unconditional grandfathering: canonical `data-animate` shapes and unrelated dynamic JavaScript must remain green, but a pre-existing fixture that genuinely carries unowned hide-by-default choreography becomes a deliberate known-fail proof, not an excuse to weaken the analyzer. Claude's sequencing precondition binds this: the full fixture corpus — including known-pass benign dynamic forms and the existing consumer-shape fixtures — runs and is triaged green/deliberate-red **before** either gate registers blocking, honoring the operator's blocking-immediately lock without blind-launching it.

## Decision

Adopted direction (all forks resolved; no user choice remains):

1. **One shared module**: `_shared/libraries/motion-vocabulary/index.js` — contract constants (driven selector `[data-animate]`, terminal class `motion-visible`, `data-delay` attribute, allowed effects, persistent-hide declaration predicates as an explicitly named property set — `opacity: 0`, `visibility: hidden`, enumerated fully-hidden transforms — reduced-motion exclusion semantics, self-driven CSS terminal states, stable failure codes) plus parser-backed pure analysis entrypoints `analyzeMockupHtml(...)` and `analyzeAstroSourceTree(...)`. No mode flags; no JSON sidecar; no runtime copy into consumer projects.
2. **Two sibling blocking gates** as thin wrappers: `dev-build-astro/scripts/verify-motion-coverage.js` registered as `motion-coverage` (blocking, `development`, own timeout budget) and `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` registered as `pitch-motion-coverage` (blocking, `assemble`, beside `pitch-motion-mount`). Check 23 and `verify-pitch-motion-mount.js` byte-preserved.
3. **Three-stage coverage proof** with candidate-scoped fail-closed `MOTION_DRIVER_UNVERIFIABLE`; every blocking error carries file, selector, declaration, and parser context.
4. **Two-layer drift guard**: framework:verify kit-template parity fixture + per-run shipped-observer validation in both gates (`MOTION_CONTRACT_DRIFT`).
5. **Mockup validation** calls `analyzeMockupHtml` from the existing per-variant validation lane.
6. **Doc reteach**: Tier-1 retaught as `data-animate`; motion-vocabulary constraints closed over class namespaces; template comments swept; Tier-2/3 failsafe breadth preserved.
7. **Phase contracts**: new reveal-visibility row in the four mockup-to-Astro blueprints (produced by `mockups-refine`, consumed by `development-page-assembly`, enforced by the `motion-coverage` gate); pitch blueprint's existing motion row reshaped to state driver coverage across assemble→publish; existing `design-system-motion` rows preserved; satellite blueprint receives the gate mechanically without claiming a mockup-refine handoff it lacks. Exact row shapes verified against the named blueprint files during implementation planning (neither consultant opened all five blueprints).
8. **Sequencing (execution precondition, not a fork)**: module + fixture corpus land first and run green/triaged; astro gate registers; doc reteach; pitch gate last as a mechanical thin consumer. No gate registers blocking before its fixture evidence exists.

## Dependencies

- Parser families already declared in `package.json` (`@babel/parser`, `@babel/traverse`, `postcss`, `postcss-selector-parser`) — zero new dependencies.
- Fixture-runner and `framework:verify` wiring conventions under `dev-build-astro/scripts/` and root `package.json`.
- Blueprint `## Phase Contracts` row shapes — to be verified during implementation planning.

## Detailed Checklist

### Workstream A — Shared contract module (lands first)
- [ ] Author `_shared/libraries/motion-vocabulary/index.js`: contract constants + `analyzeMockupHtml` / `analyzeAstroSourceTree` entrypoints sharing lower-level CSS-candidate, terminal-state, and JS-driver extraction (PostCSS / `postcss-selector-parser` / Babel AST).
- [ ] Candidate extraction: source CSS files, Astro/HTML `<style>` blocks, inline `style` attributes; exclude `prefers-reduced-motion: reduce` ancestry, non-content pseudo-elements, keyframes with visible terminal frames.
- [ ] Terminal-state proof: paired visible-state rule or mutation; native CSS states (hover/focus/open) satisfy without JS.
- [ ] Driver proof: literal shipped selector covering the hidden base + literal terminal mutation; candidate-scoped `MOTION_DRIVER_UNVERIFIABLE` for unresolvable proofs inside an evidence chain only.
- [ ] Emit `MOTION_HIDE_WITHOUT_DRIVER`, `MOTION_TERMINAL_STATE_MISSING`, `MOTION_DRIVER_UNVERIFIABLE`, `MOTION_CONTRACT_DRIFT` with file/selector/declaration/parser context.
- [ ] Update `motion-vocabulary/README.md`: constraints closed over alternate reveal namespaces; prose points at the module without restating executable values.

### Workstream B — Fixtures, then gates (fixtures strictly first)
- [ ] Shared analyzer fixture corpus: canonical `data-animate` pass; `.reveal` missing-driver fail; custom literal-driver pass; missing terminal state; candidate-scoped dynamic-selector fail; unrelated-dynamic-selector pass; reduced-motion exclusion; keyframe/native-state self-driven pass; grouped selectors; Astro `<style>`; inline style; benign hidden-by-default UI (dropdown/dialog) pass; malformed CSS/JS error contexts.
- [ ] Kit-template parity fixture: both kits' `motionSelector`/`visibleClass` literals equal module exports; wired into `framework:verify`.
- [ ] Run existing consumer-shape fixtures; triage: canonical shapes green, genuinely uncovered choreography documented as deliberate known-fail.
- [ ] `dev-build-astro/scripts/verify-motion-coverage.js` (thin wrapper: `analyzeAstroSourceTree` + shipped-observer drift check); register `motion-coverage` blocking in `development` in `verification-gates.json`; one wrapper integration fixture.
- [ ] Register fixture runner in `package.json` / `framework:verify` per existing conventions.

### Workstream C — Mockup consumer, doc reteach, pitch gate (pitch last)
- [ ] Call `analyzeMockupHtml` from the existing per-variant validation lane (variant assembler / visual validation); driven custom choreography passes.
- [ ] Rewrite `animation-strategy.md` Tier-1 "IntersectionObserver + Class Toggle" as `data-animate` + `data-delay` driven by the standard observer; the mockup-local inline observer presented as preview driver for the same vocabulary.
- [ ] Sweep `motion-patterns.md`, `gsap-patterns.md`, `pattern-mockup-template.html` for contradicting `.reveal` teaching; preserve Tier-2/3 CDN-resilience failsafe rows.
- [ ] `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` (thin wrapper over the same entrypoint + drift check); register `pitch-motion-coverage` blocking in `assemble`; one wrapper integration fixture; `verify-pitch-motion-mount.js` untouched.

### Workstream D — Phase contracts and reference index
- [ ] Add the reveal-visibility promise row to the four mockup-to-Astro blueprints (local business, national brand, ecommerce, advertising landing page): produced by `mockups-refine`, consumed by `development-page-assembly`, enforced by `motion-coverage`, with its failure codes; verify actual row shape against each live blueprint file first.
- [ ] Reshape the pitch blueprint's motion row to state runtime + driver coverage assemble→publish; do not duplicate rows; preserve `design-system-motion` rows.
- [ ] Satellite blueprint: gate applies mechanically; no false mockup-refine handoff claim.
- [ ] Update `.claude/docs/reference-index.md` for the new module, gates, and changed verifier ownership.

### Verification and preservation
- [ ] `bun run framework:verify` green with new gates, parity fixture, and corpus.
- [ ] Check 23 assertions byte-preserved; `verify-pitch-motion-mount.js` byte-preserved; existing gates unaffected.
- [ ] Mockup-side Tier-2/3 CDN-resilience coverage intact.
- [ ] Canonical `data-animate` consumer-shape fixtures pass both new gates unchanged; unrelated dynamic JS never blocks.
- [ ] Regression fixture reproducing the original escape (carried `.reveal` hide-by-default CSS, no driver) fails `motion-coverage` with `MOTION_HIDE_WITHOUT_DRIVER`.

## Acceptance Criteria

- A consumer mockup carrying skill-library-sanctioned Tier-1 class-toggle reveal choreography either builds to a site where every hidden element gains its visible state at runtime, or the build HALTs at a named blocking gate (`motion-coverage` / `pitch-motion-coverage`) before checkpoint review.
- A regression fixture reproduces this escape (hide-by-default class in carried CSS, driver absent) and fails the relevant gate.
- The reveal-selector coverage contract is defined in exactly one shared source of truth (`motion-vocabulary/index.js`) consumed by mockup validation, both kit runtimes (via the two-layer parity/drift guard), and both gates.
- Both consuming kits named by the motion-vocabulary ownership boundary honor the contract; drift in either the kit templates or a shipped observer copy is detected deterministically.
- Demonstrably driven custom choreography passes every consumer of the contract — the gate proves coverage, never bans vocabulary.
- The cross-phase visibility promise is named in the affected blueprints' `## Phase Contracts` enforcement classification.
- No gate registers blocking before the shared fixture corpus (including benign-dynamic and existing consumer shapes) is green or deliberately triaged.

## Constraints And Exclusions

- No consumer-app remediation is in scope; the consumer project's local runtime repair is evidence, not deliverable.
- Do not restrict mockup-side creative choreography choices; the fix governs the handoff contract and verification, not design freedom.
- Tier 2/3 (GSAP / Motion.js) escalation paths are follow-up; this issue is the Tier-1/class-toggle escape.
- Mockup-side validation is not the defect — do not weaken it.
- Kit pattern files are copied into consumer projects and must not import `.claude/skills/_shared/` paths.

## Done Means

Planning is done when the operator approves this synthesis, advancing the issue to implementation planning. The issue itself is done when the shared module, both blocking gates, the mockup-validation consumer, the doc reteach, the fixtures, and the phase-contract rows are shipped and `framework:verify` is green.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; motion-pipeline skill rows (partial read: Skills section; remaining sections not needed for this issue).
- `.claude/docs/framework-overview.md` — vocabulary source for the `## Verification` cross-phase-promise contract and `## Phase Contracts` classification.
- `.claude/docs/llm-context.md` — vocabulary source for skill scoping and issue-lifecycle terms.
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` — the reveal-vocabulary contract, constraints list, two-kit ownership boundary; confirmed prose-only (directory carries only README.md).
- `.claude/skills/_shared/libraries/meta-slice/index.js` — executable shared-module single-sourcing precedent for the contract home.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts` — copied-artifact drift-check precedent for the kit parity fixture.
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md` — Tier-1 class-toggle teaching, CDN Resilience Contract, three-vocabulary reveal selector row.
- `.claude/skills/design-create-mockup/libraries/motion-patterns.md` — attribute-only `data-reveal` prohibition.
- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` — failsafe selector covering `[data-animate]`, `.reveal`, inline `opacity: 0` (Tier 2/3 lane).
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` and `subroutines/validation/visual-validation.md` — the per-variant validation lane that gains the mockup analyzer call.
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — verbatim class preservation and shared-observer consumption requirements.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` — layout-level mount contract, kit copy lane, component-observer prohibition rationale.
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` — the shipped driver; `[data-animate]`/`motion-visible` literals at lines 1-2.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` — Check 23 `checkMotionMount`; mount-only assertions; byte-preserved by this issue.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` — meta-slice consumption precedent (line 7).
- `.claude/skills/dev-build-astro/verification-gates.json` — gate registration shapes; `markdown-leak-dist` co-equal sibling precedent; `architecture-compliance` timeout envelope.
- `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` — byte-identical pitch observer copy.
- `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js` — pitch mount-only verifier; byte-preserved by this issue.
- `.claude/skills/dev-create-pitch/verification-gates.json` — pitch gates register in the `assemble` phase.
- `package.json` — parser dependencies already declared (lines 77-86); fixture-runner registration surface.
- `issues/.scripts/lifecycle.ts` — lifecycle state authority.
- `issues/config.yaml` — grounding configuration and output-location verification.

## Doc/Code Tensions

Seed anchors re-resolved during import; consultant passes and synthesis confirmed against live surfaces:

1. **Confirmed** — `motion-vocabulary/README.md` (`## Constraints`) forbids `data-reveal` attributes only; `animation-strategy.md` ("IntersectionObserver + Class Toggle") teaches the `.reveal { opacity: 0 } / .reveal.visible` class-toggle as Tier-1. The exclusion list has a loophole the same skill's teaching library walks through. Deliverable 2 closes it.
2. **Confirmed with refinement** — the three-vocabulary reveal selector (`[data-animate]`, `.reveal`, inline `opacity: 0`) is contractually required only inside the CDN Resilience Contract (Tier 2/3). A pure Tier-1 mockup has no failsafe obligation; its visibility promise rests entirely on the mockup-local inline observer, which does not travel. The build runtime and Check 23 cover only `[data-animate]` — the guarantee narrows silently with no doc acknowledging it.
3. **Confirmed** — Check 23 prohibits component-tier IntersectionObservers while `component-construction.md` requires verbatim class preservation and shared-observer consumption; the two honored contracts make the escape mandatory, not accidental.
4. **Carried forward (terminology)** — "the kit motion observer" = `dev-build-astro/kit/pattern-motion-observer.js`; "Check 23" = `checkMotionMount` in the blocking architecture-compliance gate; "the fidelity gate" is not a registered verification gate but review-time structural DOM comparison.
5. **Confirmed during synthesis** — `animation-strategy.md`'s own header declares `data-animate` canonical for every tier while its Tier-1 example teaches `.reveal`; the internal contradiction is the doc-side root of the escape and is repaired by the reteach, not recorded as permanent tension.
6. **Confirmed during synthesis** — pitch and astro lanes register gates in different phases (`assemble` vs `development`); the pitch gate registration must use the pitch phase vocabulary (`dev-create-pitch/verification-gates.json`).

## Addendum Log

- 2026-07-11 — Issue imported from portable seed `issues/open/motion-driver-coverage.md`; all seed anchors re-resolved against live surfaces; state created at `P-draft`.
- 2026-07-11 — Planning grill round 1: operator locked layer scope (vocabulary + gate), Tier-1 reteach as the vocabulary fix, static gate only, and blocking-immediately rollout.
- 2026-07-11 — Both independent positions and rebuttal round 1 completed; state advanced to `P-synth`.
- 2026-07-11 — Operator-requested rebuttal round 2 completed on both sides; all forks closed by mutual movement.
- 2026-07-11 — Planning synthesis: brief rewritten as the merged decision (shared `motion-vocabulary/index.js` module, sibling `motion-coverage`/`pitch-motion-coverage` gates, three-stage proof with candidate-scoped fail-closed rule, two-layer drift guard, mockup-validation consumer, fixtures-before-gates sequencing). Awaiting operator approval to begin implementation planning.
