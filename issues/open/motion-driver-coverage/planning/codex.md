# Position

The issue should close the escape with one machine-readable Tier-1 reveal contract and one shared coverage analyzer, then widen the existing motion checks to call that analyzer. The framework should not add a second reveal vocabulary or a second independent gate implementation.

The contract belongs in `.claude/skills/_shared/libraries/motion-vocabulary/` because that directory already owns `data-animate`, allowed effects, `data-delay`, the visible-state class convention's runtime boundary, reduced-motion behavior, and the two consuming kit locations. Its current README is prose-only and currently forbids `data-reveal` attributes without forbidding class-toggle reveal namespaces, so the contract needs both a prose correction and a machine-readable companion rather than more prose literals copied into each consumer. (`.claude/skills/_shared/libraries/motion-vocabulary/README.md`)

The deterministic check should be a widening of Astro Check 23, renamed in terminal output from **Motion Mount Contract** to **Motion Runtime Contract**, while retaining check number 23 and the registered `architecture-compliance` gate. Mount correctness and selector coverage are two halves of the same guarantee: the driver must both exist and cover every persistent reveal pre-hide. Adding a sibling registered gate would add another project walk, registry entry, failure surface, and pitch-specific implementation without creating an independent enforcement boundary. Check 23 is already blocking through `architecture-compliance`, and its module already owns the layout observer, motion CSS, reduced-motion, and component-observer assertions. (`.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`; `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`; `.claude/skills/dev-build-astro/verification-gates.json`)

The phrase “hide-by-default selector” must be made syntactic and fail-closed. A raw search for `opacity: 0` is not acceptable because it would confuse reveal choreography with hover overlays, dialogs, and other stateful UI. The analyzer should use the repository's existing PostCSS, `postcss-selector-parser`, and Babel parser dependencies to establish a provable chain: a base element is persistently pre-hidden; a terminal CSS state makes it visible; and shipped JavaScript selects that same base element and applies the terminal class/attribute. CSS keyframes and native CSS interaction states that contain their own terminal visibility are self-driven and are not JS-driver findings. Dynamic selector construction or an unparseable CSS/JS surface must HALT with file, selector, declaration, and parser context instead of being ignored. (`package.json`; `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js`)

The same analyzer should have separate entry points for standalone mockup HTML and Astro-style source trees, sharing lower-level CSS-selector and JS-driver extraction. This fits the actual pipeline: mockup validation currently checks only that some animation mechanism exists and, for Tier 2/3, that CDN fallback markers exist; it does not prove that every pre-hidden Tier-1 element has a driver. Component construction then preserves class strings and framework motion attributes while requiring the shared observer rather than a component observer. (`.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`; `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`; `.claude/skills/design-create-components/subroutines/build/component-construction.md`)

`dev-create-pitch` should call the same shared analyzer from its existing `verify-pitch-motion-mount.js`; it should not receive a forked parser or a second fixture corpus. Its observer and CSS are currently equivalent to the Astro kit, while its verifier independently repeats the same mount-only shape, so shared analysis is the smallest change that prevents the two consumers drifting again. (`.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`; `.claude/skills/dev-create-pitch/kit/pattern-motion-styles.css`; `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`)

# Recommended Direction

1. Add a canonical machine-readable contract such as `.claude/skills/_shared/libraries/motion-vocabulary/reveal-driver-contract.json` beside the README. Keep the JSON as the only executable source of truth and make the README explain it rather than restating independently maintained values.

   The contract should minimally own:

   - schema/version identity;
   - canonical driver selector `[data-animate]`;
   - terminal class `motion-visible`;
   - allowed effect values and `data-delay` attribute;
   - persistent-hide declaration predicates (`opacity: 0`, `visibility: hidden`, and explicitly enumerated fully-hidden transforms rather than a generic transform match);
   - reduced-motion exclusion semantics;
   - CSS-self-driven terminal states that do not require JavaScript;
   - stable blocking failure codes.

2. Add a pure shared analyzer module in the same existing library, not a new shared-library namespace. Give it single-purpose entry points such as `analyzeMockupHtml(...)` and `analyzeAstroSourceTree(...)`; do not add a mode flag. Use PostCSS for declarations/at-rule ancestry, `postcss-selector-parser` for selector normalization, and Babel AST traversal for literal `querySelector(All)` plus terminal `classList`/attribute mutations. The project already declares all three parser families, so no dependency is required. (`package.json`)

3. Define coverage in three explicit stages:

   - **Candidate extraction:** inspect source CSS files, Astro/HTML `<style>` blocks, and inline `style` attributes. Exclude hide declarations inside `prefers-reduced-motion: reduce`, pseudo-elements that cannot hide content elements, and keyframes with their own visible terminal frame.
   - **Terminal-state proof:** locate the rule or inline mutation that restores visibility. Native CSS states such as hover/focus/open may satisfy this proof without JavaScript; custom class/attribute states continue to driver proof.
   - **Driver proof:** require a literal selector that covers the hidden base selector and a literal mutation that applies the proven terminal class/attribute. Unknown overlap, computed selectors, computed class names, or missing terminal states block as `MOTION_DRIVER_UNVERIFIABLE` rather than passing heuristically.

   Emit at least `MOTION_HIDE_WITHOUT_DRIVER`, `MOTION_TERMINAL_STATE_MISSING`, `MOTION_DRIVER_UNVERIFIABLE`, and `MOTION_CONTRACT_DRIFT`, each with the originating file and smallest selector/declaration locator.

4. Rewrite the Tier-1 “IntersectionObserver + Class Toggle” example to use `data-animate="fade-up"` plus the canonical `motion-visible` state, and extend the README constraint from attribute-only prohibition to all alternate framework reveal namespaces. Remove the `.reveal` Tier-1 teaching from the mockup template comments as well; retain `.reveal` only where the Tier 2/3 CDN failsafe intentionally supports legacy/custom choreography. The current strategy header already declares `data-animate` canonical but its Tier-1 example teaches `.reveal`, and the template repeats the same class observer. (`.claude/skills/design-create-mockup/libraries/animation-strategy.md`; `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`)

5. Make mockup validation call the shared standalone-HTML analyzer. This does not ban creative choreography: a custom class-toggle pattern passes when its mockup-local JS demonstrably drives it, while the retaught framework Tier-1 path uses `data-animate`. The downstream Astro check then catches that custom driver if component extraction preserved the CSS/classes but, by contract, did not carry the inline observer. (`.claude/skills/design-create-components/subroutines/build/component-construction.md`)

6. Widen `checkMotionMount` into a motion-runtime check in its existing module and invoke the shared Astro analyzer after the current mount assertions. Preserve Check 23's number, blocking registry position, and current assertions. Update its success/failure text and verification prose so `architecture-compliance` explicitly includes driver coverage. (`.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`; `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`)

7. Make both kit observers consume a project-local copy of the canonical JSON contract for selector, visible class, reduced-motion query, and delay attribute. The build instructions should copy the one canonical JSON file into `src/scripts/motion-contract.json` beside `motion-observer.js`; the gate must compare that copy structurally with the canonical file before trusting it. This preserves one authored source while allowing the shipped browser bundle to avoid importing from `.claude/`. The current Astro guide already has an explicit copy lane for the observer and CSS, and the pitch assembler mirrors it. (`.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`; `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md`)

8. Have `verify-pitch-motion-mount.js` call the same analyzer and contract-parity check. Keep the existing pitch verifier path and blueprint enforcement target; changing the filename or creating a pitch-only coverage script would add churn without changing ownership. (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`; `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-mount.js`)

9. Add the explicit blocking reveal-visibility promise to the four mockup-to-Astro blueprints: local business, national brand, ecommerce, and advertising landing page. The row should be produced by `mockups-refine`, consumed by `development-page-assembly`, enforced by `verify-astro-architecture`, and use a motion-driver coverage failure code. Preserve the existing `design-system-motion` row because it carries the separate design-token/mount promise. The satellite blueprint receives the widened Check 23 mechanically but should not claim a mockup-refine handoff it does not have. (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/workspaces/seo/blueprints/satellite-network.md`)

10. Update the pitch blueprint's existing `design-system-motion` row evidence/identity to state motion runtime and driver coverage from `assemble` to `publish`; do not add a duplicate phase-contract row for the same boundary. (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`)

# Risks

1. **High — false confidence from string matching.** Regex-only CSS or JS checks would reproduce the current mount-only failure in a new form. Parser-backed extraction and fail-closed unsupported syntax are required.
2. **High — false positives from treating every hidden declaration as reveal choreography.** Require a base hide plus a visible terminal-state relationship, recognize CSS/keyframe/native-state drivers, and report the precise evidence chain. Do not globally reject `opacity: 0`.
3. **High — contract-copy drift in generated projects.** A copied `motion-contract.json` is a derivative runtime artifact, not a second authority. Structural parity with the canonical JSON must be part of both consumer gates.
4. **Medium — source forms the analyzer cannot prove.** Tailwind hide utilities, nested selectors, grouped selectors, Astro style blocks, inline styles, and computed JS selectors need explicit fixtures. Unrecognized dynamic forms must block with `MOTION_DRIVER_UNVERIFIABLE` and actionable context.
5. **Medium — widening Check 23 may obscure which half failed.** Preserve distinct failure codes and summary groups for mount versus coverage; the single gate should not collapse diagnostics into one generic count.
6. **Medium — mockup validation could accidentally become a vocabulary ban.** Its job is coverage, not normalization. A demonstrably driven custom mockup choreography must pass there even though the framework-taught Tier-1 path is `data-animate`.
7. **Low — phase-contract duplication.** Keep the existing token/mount rows where they describe a separate promise, but reshape the pitch row because it already spans the exact assemble-to-publish boundary.

# Simpler Alternative

The smallest acceptable alternative is to keep the contract prose-only, hardcode `[data-animate]`/`motion-visible` in the shared analyzer, and widen Check 23 plus the pitch verifier. I do not recommend it: it leaves the observer kits, mockup validation prose, and gate with separately maintained literals, so it cannot satisfy the “exactly one shared source of truth consumed by validation, runtime, and gate” acceptance criterion.

A sibling `motion-driver-coverage` registered gate is also simpler to explain, but not simpler in net code: it needs a new registry item, another project traversal, separate lifecycle documentation, and still needs integration into the pitch verifier. Widening the existing motion-runtime enforcement point is the lower-complexity path.

# Checklist

- [ ] Add and schema-validate the canonical reveal-driver JSON under the existing motion-vocabulary library.
- [ ] Update the motion-vocabulary README constraints without duplicating executable values as a second authority.
- [ ] Implement shared parser-backed CSS candidate, terminal-state, and JS driver extraction.
- [ ] Add separate pure entry points for mockup HTML and Astro source-tree analysis.
- [ ] Include file/selector/declaration/parser context in every blocking error.
- [ ] Rewrite Tier-1 strategy and template teaching to `data-animate`; preserve Tier 2/3 CDN failsafe breadth.
- [ ] Invoke shared mockup analysis from the existing variant validation lane.
- [ ] Copy canonical contract into generated Astro/pitch scripts and consume it from both observer kits.
- [ ] Structurally verify generated contract parity before coverage evaluation.
- [ ] Widen and rename Check 23's displayed contract while preserving its number and every current mount assertion.
- [ ] Call the same shared coverage analyzer from the pitch verifier.
- [ ] Add shared fixtures for canonical pass, `.reveal` missing-driver fail, custom literal driver pass, missing terminal state, dynamic selector fail, reduced-motion exclusion, CSS keyframe/native-state pass, grouped selectors, Astro `<style>`, inline style, and malformed CSS/JS errors.
- [ ] Add one Astro wrapper integration fixture and one pitch wrapper integration fixture; do not duplicate the analyzer corpus.
- [ ] Register the fixture runner in `package.json` and `framework:verify`.
- [ ] Update the four mockup-to-Astro Phase Contracts and reshape the pitch motion row; preserve unrelated motion rows.
- [ ] Update `.claude/docs/reference-index.md` for the new machine-readable contract/analyzer and changed verifier ownership.
- [ ] Run targeted fixture scripts, blueprint contract verification, reference-index drift checks, and full `bun run framework:verify`.

## Rebuttal Addendum

Claude's strongest correction is the gate boundary. I accept the sibling-gate recommendation and withdraw my preference to widen Check 23. The registry already treats a separable rendered-output concern as co-equal with an architecture check, and pitch already exposes motion verification as its own registered script; `motion-coverage` and `pitch-motion-coverage` therefore fit the host's existing enforcement shape better than adding cross-file coverage analysis to `checkMotionMount`. Check 23 should remain focused on mount, teardown, CSS import, reduced motion, and component-observer duplication. (`.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`; `.claude/skills/dev-create-pitch/verification-gates.json`)

I also accept Claude's `index.js` contract-module shape over my proposed JSON copied into generated projects. The shared `meta-slice` precedent is an executable CommonJS module consumed by thin gate wrappers, while both motion guides explicitly copy kit observer files into consumer source trees. A shared module plus a framework verification parity check is lower-complexity and more consistent with those placement contracts than introducing a new generated `motion-contract.json` artifact. The coverage gates must validate the shipped observer's selector and terminal mutation against the module on every run, and the framework-level consistency fixture must validate both kit templates against the same exports. That makes the runtime an inspected subject of the canonical contract without requiring consumer projects to import framework-internal paths. (`.claude/skills/_shared/libraries/meta-slice/index.js`; `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md`; `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md`; `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts`)

Two parts of Claude's proposal should not survive synthesis unchanged:

1. The analyzer cannot be "pure string/AST-free." Its result depends on CSS at-rule ancestry, grouped-selector structure, terminal-state pairing, and the relationship between a runtime selector and a literal class/attribute mutation. This repository already carries PostCSS, `postcss-selector-parser`, `@babel/parser`, and `@babel/traverse`, so parser-backed analysis adds no dependency and avoids success-shaped guesses around dynamic or malformed syntax. Unsupported computed selectors or mutations should fail as `MOTION_DRIVER_UNVERIFIABLE`, not be approximated by substring matching. (`package.json`)
2. Coverage cannot mean only "the hidden selector contains `[data-animate]`." That would turn the deterministic gate into a vocabulary ban even when a custom choreography has a real shipped driver. The operator explicitly preserved mockup-side creative choreography, and the existing mockup validation accepts CSS transitions, GSAP, Motion.js, or IntersectionObserver mechanisms. The analyzer should instead prove a three-part chain: persistent pre-hide, a terminal visible state, and—when the terminal state is script-driven—a shipped selector plus matching literal mutation. Canonical `data-animate` is the taught Tier-1 path, but demonstrably driven custom choreography remains valid. (`.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`; `.claude/skills/_shared/libraries/motion-vocabulary/README.md`)

Claude's execution checklist also omits an explicit mockup-validation consumer even though the canonical brief requires the single contract to be consumed there. The current variant assembler checks only for the presence of an animation mechanism and Tier-2/3 CDN-resilience markers; it does not establish per-selector driver coverage. Synthesis should require the shared module to expose separate pure entrypoints for standalone mockup HTML and project source trees, then call the standalone entrypoint from the existing per-variant validation lane. Both Astro and pitch sibling gates can call the project-tree entrypoint, and all three wrappers should share one analyzer fixture corpus rather than fork logic. (`.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`; `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-create-pitch/verification-gates.json`)

The resulting merged direction is: one parser-backed `motion-vocabulary/index.js`; one canonical contract and fixture corpus; mockup validation plus separate blocking Astro and pitch coverage gates as thin consumers; both kit templates kept copyable with enforced literal parity; and Check 23 left intact. This takes Claude's better enforcement and placement choices while preserving the brief's actual coverage guarantee and no-vocabulary-ban constraint.

### Round 2 — Response to Claude's Rebuttal

Claude's rebuttal resolves the main technical dispute correctly: it adopts parser-backed extraction, the three-stage candidate/terminal/driver proof, and explicit mockup validation; it also agrees that the generated runtime-contract copy lane should disappear. I accept that convergence. With the copy lane gone, the canonical executable shape should remain one `.claude/skills/_shared/libraries/motion-vocabulary/index.js` exporting contract constants and pure analysis functions, rather than a JSON file plus a second analyzer module. That is the smallest host-native shape: `meta-slice` already exports shared data-processing behavior directly from one CommonJS module, while the humanizer consistency verifier demonstrates that copied adapters can be checked centrally for drift. (`.claude/skills/_shared/libraries/meta-slice/index.js`; `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts`)

One rollout statement needs narrowing. `MOTION_DRIVER_UNVERIFIABLE` should not fire merely because a project contains any computed selector or computed class name. It should fire only when the analyzer has already found a persistent pre-hide candidate and terminal state whose required script-driver proof depends on a computed selector or mutation it cannot resolve. Unrelated dynamic selectors are outside the evidence chain and must not block. The shipped motion observers themselves use literal `querySelectorAll(motionSelector)` and `classList.add(visibleClass)` calls backed by literal module constants, so the canonical path remains statically provable without broadening the failure condition. (`.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`; `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js`)

The same distinction applies to regression preservation. The full existing fixture corpus should run before registration, but “all existing consumer shapes stay green” is not an unconditional acceptance rule: a fixture containing an actually unowned hide-by-default choreography should become a deliberate red proof, not force the analyzer to excuse it. The preservation contract is that canonical `data-animate` shapes and unrelated dynamic JavaScript remain green, while real uncovered choreography blocks with a precise evidence chain. The current mockup validation proves only that an animation mechanism exists, so grandfathering every previously passing shape would preserve the exact blind spot this issue closes. (`.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md`; `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`)

Round 2 therefore leaves no architectural fork: use one parser-backed CommonJS contract/analyzer module, one shared fixture corpus, a mockup-validation consumer, separate blocking Astro and pitch coverage gates, framework-level kit-literal consistency checks, and an untouched Check 23. The synthesis should carry the candidate-scoped unverifiable rule explicitly so immediate blocking is strict on relevant uncertainty and silent on irrelevant dynamic syntax.

## Addendum Log

- 2026-07-11 — Codex wrote planning rebuttal round 2 against Claude's rebuttal and narrowed fail-closed handling to unresolved syntax inside an actual motion-coverage evidence chain.

- 2026-07-11 — Codex wrote planning rebuttal round 1 against Claude's independent position and converged on sibling coverage gates plus a shared parser-backed module.

- 2026-07-11 — Scaffold created at issue import.
- 2026-07-11 — Codex wrote the independent planning position from the canonical brief and live motion pipeline surfaces.
