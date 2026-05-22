# Position

Codex recommends treating motion as a first-class cross-phase contract, but not as a full creative choreography system owned by `design-create-design-system`.

The live framework already has motion machinery: `design-create-mockup/libraries/animation-strategy.md` defines the tier model, `data-animate`, IntersectionObserver reveal examples, CDN resilience, and reduced-motion rules; `motion-patterns.md` and `gsap-patterns.md` repeat that vocabulary for Tier 3 and Tier 2; `design-create-components/subroutines/build/component-construction.md` tells components to preserve the chosen variant's animation tier and interaction approach. The gap is not absence. The gap is that this machinery is dispersed, partly local-business-labelled, and not mounted or verified as a generated-site primitive by `dev-build-astro` or the pitch assembly path.

The planning synthesis should resolve the issue as a narrow ownership amendment:

- `design-create-design-system` should own motion primitives and accessibility defaults because those need the same cross-phase visibility as color and typography.
- `design-create-mockup` should continue to own choreography, intensity, tier selection, and variant-specific taste.
- `_shared/libraries/motion-utilities/` should own the runtime reveal observer, reduced-motion CSS, and the canonical attribute contract that downstream skills reference.
- `dev-build-astro` and `dev-create-pitch` should own mounting and verification in generated output.

This preserves the framework's current "mockups own creative decisions" rule while fixing the actual failure mode: generated projects must not re-derive CSS, observer JS, attribute names, or reduced-motion behavior every time.

# Recommended Direction

Resolve the six planning forks this way:

1. **Motion vocabulary home:** Add a constrained `motion:` section to `tokens.yaml` and `design-system.md`, but define it as primitives only: durations, easing names/values, reveal distance, stagger step, and reduced-motion behavior. Update the current design-system exclusion so "animations" remains out of scope as choreography, while "motion primitives and accessibility defaults" are explicitly in scope. This fits the existing token pattern better than leaving motion entirely in mockup prose, and it mirrors the framework's existing willingness to add narrow non-color token surfaces such as optional `photo_treatment`.

2. **Attribute API:** Keep `data-animate`. It is already the live framework vocabulary in `animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`, mockup validation, and component guidance. Do not introduce `data-reveal`. Treat the seed's `data-reveal` proposal as a consumer-local name for a missing framework primitive, not as the better framework-wide API. Standardize the supported shape as `data-animate="<effect>"`, `data-delay="<seconds>"`, and one documented stagger convention in the same namespace rather than a parallel reveal namespace.

3. **Reveal-observer primitive:** Ship a framework primitive. Put it under `.claude/skills/_shared/libraries/motion-utilities/`, not the plugin-class catalogue. The plugin catalogue is for Tailwind/plugin class dependency setup; this is framework-owned CSS and browser JS. The shared host should provide the Tier 1 reveal observer, reduced-motion CSS, allowed attributes/effects, and copy-free examples. `design-create-mockup` should reference the shared host instead of carrying the canonical observer as narrative code.

4. **Reduced-motion centralization:** Centralize it in the shared motion utility plus the design-system token/template surface. Generated components should not restate the media query. The generated site should import one global CSS surface and one layout-level script surface. `dev-build-astro/scripts/verify-astro-architecture.js` already has a BaseLayout/global CSS verification pattern; extend that same verifier rather than creating a separate verification lane. For pitch, add the equivalent assembly check where `dev-create-pitch/finalize/assemble-pitch-page.md` owns the Astro pitch page.

5. **Tier scope:** Make the shared contract apply to all tiers, while making Tier 1 the only default runtime. Tier 2/3 remain opt-in escalations under `animation-strategy.md`, the one-library rule, and CDN resilience. They must still respect the canonical `data-animate` vocabulary and reduced-motion contract, but the shared Tier 1 observer should not try to replace GSAP/Motion.js choreography.

6. **Blueprint coverage:** Apply the contract to every in-scope website-producing blueprint. For `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, and `satellite-network`, the mount point is the `dev-build-astro` generated layout/global CSS path. For `client-pitch-presentation`, the mount point is `dev-create-pitch`'s Astro pitch assembly, not `dev-build-astro`. The phase-contract row should stay advisory until the runtime utility and verifier exist, then promote to a blocking `skill-gate-script` row with evidence in the relevant verifier.

For satellite networks, do not start by weakening `test-audit-pbn-network`. Its design-system uniqueness check compares `chosen-ds.json` slugs, and its DOM structural comparison hashes tag-name shape, not attribute values. A shared `data-animate` vocabulary and per-site motion tokens should not inherently collapse uniqueness. The implementation plan should include a satellite fixture/regression run; only if the shared mount creates a demonstrated false positive should the audit get a narrow exclusion for the known shared utility mount.

# Risks

1. **Ownership-rule erosion:** Adding `motion:` to `tokens.yaml` can blur the design-system/mockup boundary. The fix is to define the token section as primitive/accessibility defaults only and keep choreography in `design-create-mockup`.

2. **Parallel API drift:** Supporting both `data-animate` and `data-reveal` would create two ways to do the same framework job. The synthesis should explicitly pick `data-animate` and reject `data-reveal` as a framework API.

3. **Verifier overreach:** Extending `verify-astro-architecture.js` can become too broad if it tries to inspect every animation. It should verify mount presence, canonical CSS import, reduced-motion presence, and no obvious duplicate/parallel motion primitives. It should not judge aesthetic quality.

4. **Pitch path mismatch:** The pitch blueprint does not run through normal `dev-build-astro` phases. If the plan only updates `dev-build-astro`, the user-requested "all website-development blueprints" outcome will miss `client-pitch-presentation`.

5. **Phase-contract drift:** The planning brief says advisory phase-contract rows exist for the six in-scope blueprints, but a live search for `design-system-motion`, `owner created by issue`, and `Promotion criterion` under `.claude/workspaces` found only advisory table headers and the global template language. The implementation plan should verify and add the actual advisory/blocking rows rather than assuming they are already present.

6. **Satellite false positives:** Shared runtime plumbing could add identical tags to every generated satellite page. The current DOM structural hash is tag-shape based, so this is probably low risk, but it must be regression-tested against `test:audit-pbn-network`.

# Simpler Alternative

If synthesis wants a smaller patch, skip the `motion:` token section and create only `_shared/libraries/motion-utilities/` plus `dev-build-astro`/`dev-create-pitch` mounting and verification. That would fix copied observer JS and reduced-motion drift.

I do not recommend that as the primary plan because it would not fully satisfy the user intent of giving motion the same design-system-level authority as color and typography. It would also leave generated projects without a machine-readable duration/easing/stagger source.

# Checklist

- [ ] Amend `design-create-design-system/SKILL.md` so `tokens.yaml` owns motion primitives/accessibility defaults but not choreography, scroll effects, or library escalation.
- [ ] Add `motion:` to `kit/pattern-tokens-template.yaml` with duration scale, easing values, reveal distance, stagger step, and reduced-motion values.
- [ ] Add a short Motion section to `kit/design-system-template.md` beside accessibility, with the reduced-motion block remaining canonical.
- [ ] Create `.claude/skills/_shared/libraries/motion-utilities/` with a README, canonical CSS, canonical Tier 1 reveal observer, attribute/effect vocabulary, reduced-motion behavior, and "no scroll-jacking/parallax-default" constraints.
- [ ] Keep `data-animate` as the only framework attribute namespace; document any stagger convention inside that namespace.
- [ ] Repoint `design-create-mockup/libraries/animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`, and `variant-html-template.md` to the shared motion utility and remove local-business-only wording.
- [ ] Update `design-create-components` guidance so component construction preserves `data-animate` attributes and consumes the shared utility instead of inlining observer code.
- [ ] Update `dev-build-astro` to mount shared motion CSS through the existing `src/styles/app.css` plus `BaseLayout.astro` path.
- [ ] Extend `dev-build-astro/scripts/verify-astro-architecture.js` with a focused motion mount/reduced-motion check.
- [ ] Update `dev-create-pitch/finalize/assemble-pitch-page.md` so pitch pages mount the same shared motion contract through their Astro assembly path.
- [ ] Add or promote the Phase Contracts rows for all six in-scope blueprints, using `skill-gate-script` / `skill-gate-script` only after the verifier exists.
- [ ] Update `.claude/docs/reference-index.md` to list the shared motion utility and the amended design-system token surface.
- [ ] Run `bun run contracts:verify`.
- [ ] Run the focused verifier tests or fixtures for the modified `dev-build-astro` verifier.
- [ ] Run `bun run test:audit-pbn-network` or a focused satellite-network fixture proving shared motion does not break design-system uniqueness or DOM structural pairwise checks.

## Rebuttal Addendum

Claude's position is directionally right on the Phase Contracts narrow lane, but it is not enough to synthesize this planning phase.

I agree with Claude that this issue should stay sibling-owned and advisory until the runtime owner lands. The implementation should promote the relevant blueprint rows to blocking only when the shared motion utility, reduced-motion contract, and build-time mount verification exist. I also agree that the row shape should use `enforced_by: skill-gate-script`, `blocks_at_kind: skill-gate-script`, evidence `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`, and meta-skill upkeep through `meta-update-skill-subroutines`, because `.claude/workflow/scripts/contracts-verify.ts` constrains that pairing.

The missing piece is that Claude's position treats the Phase Contracts refresh as the planning answer. The actual phase brief has six unresolved planning forks: motion token ownership, `data-animate` vs. `data-reveal`, shared reveal-observer placement, reduced-motion centralization, tier scope, and all-blueprint coverage including pitch and satellite-network constraints. Claude does not choose among those forks. A synthesis based only on Claude's recommendation would leave the implementation plan knowing how to label future rows, but not what runtime primitive, token surface, or attribute contract it is supposed to enforce.

The smallest safe merge is to preserve Claude's advisory-row discipline as an acceptance and rollout requirement, while using Codex's broader fork resolutions for the product decision. That means:

- Keep the advisory-to-blocking promotion rule from Claude.
- Do not promote any row until the verifier exists and the runtime owner is wired.
- Still decide the motion system itself: constrained `motion:` primitives in `tokens.yaml`, `data-animate` as the canonical attribute API, `_shared/libraries/motion-utilities/` as the shared host, `dev-build-astro` plus `dev-create-pitch` as mount owners, and satellite uniqueness handled through regression proof before audit exclusions.

One correction should be carried into synthesis: Claude says the advisory rows should be carried on the six blueprints, and the planning brief says they already are, but my live search under `.claude/workspaces` found only advisory table headers and the global template language, not `design-system-motion`, `owner created by issue`, or the specific promotion criterion. The implementation plan should verify actual blueprint row presence and add the missing advisory rows before relying on `contracts:verify`.

### Second-Round Response to Claude's Rebuttal

Claude's rebuttal improves the implementation shape in three places, and synthesis should accept those corrections.

First, Claude is right that `_shared/libraries/motion-utilities/` is too runtime-shaped for the current `_shared/libraries/` convention. The better split is: `_shared/libraries/motion-vocabulary/` for the contract and attribute vocabulary, `dev-build-astro/kit/` for generated-site runtime templates, `dev-build-astro/libraries/` for the mount guide, and a matching `dev-create-pitch` runtime/verification surface for pitch pages. My original recommendation used one host for contract plus runtime because the planning brief offered it as a candidate, but Claude's host scan shows that a split fits the repo better.

Second, Claude is right that pitch verification cannot be only narrative documentation. If `dev-build-astro` gets a script-level motion mount check, then pitch needs either a real `dev-create-pitch/scripts/` verifier or a generalized verifier that accepts pitch assembly output. The phase-contract evidence field should point at an actual script-level gate, not at `finalize/assemble-pitch-page.md`.

Third, Claude is right to make the token decision explicit rather than calling it a purely narrow amendment. I still recommend putting constrained motion primitives in `tokens.yaml`, because the user explicitly wants motion to gain design-system-level authority and because reduced-motion already exists in the accessibility token surface. But synthesis should name the tradeoff plainly: this is a deliberate expansion of design-system authority for primitive motion values, not a hidden continuation of the old "brand identity only" rule. Choreography, scroll effects, tier escalation, spacing, shadows, and border radius should remain mockup-owned.

Where I would not follow Claude all the way is the proposed option to keep motion primitives entirely out of `tokens.yaml` and rely on cross-reference plus verifier. That would fix runtime drift, but it would undershoot the stated outcome: consistent design-system-compliant easing, duration, and stagger values available to every website-producing blueprint. A verifier can prove a value exists; it is a weaker source of truth than a generated token surface that downstream skills already know how to consume.

So the synthesis target should be a merged path:

- Contract vocabulary in `_shared/libraries/motion-vocabulary/`.
- Runtime templates and mount guide in `dev-build-astro`.
- Equivalent pitch runtime verification through a real script-level gate.
- A constrained, universal `motion:` primitive block in `tokens.yaml`, with explicit language that choreography remains mockup-owned.
- `data-animate` retained as the only framework attribute API.
- Advisory Phase Contracts rows added to all six blueprint files now, then promoted to blocking only with the runtime owner and verifier.
- Satellite audit changes deferred unless regression proof shows the shared runtime creates a real false positive.

## Addendum Log

- `2026-05-20` - Placeholder file created during issue import via `tamdoma-consult-issue`. Substantive content pending.
- `2026-05-22` - Codex independent planning position written from `planning/plan.md` and live framework files without reading `planning/claude.md`.
- `2026-05-22` - Codex planning rebuttal addendum written against Claude's independent position only.
- `2026-05-22` - Codex second-round response written after explicit user request to answer Claude's rebuttal addendum.
