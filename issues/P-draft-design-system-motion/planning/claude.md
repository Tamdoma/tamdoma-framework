# Position

The seed report names a real gap but mis-locates it. Motion vocabulary already exists in the framework — it lives inside `design-create-mockup/libraries/` and uses `data-animate`, not `data-reveal`. The gap is that this vocabulary is invisible at the design-system tier, gets re-derived per mockup variant, and never crystallizes as a token surface that downstream consumers can read declaratively (`.claude/skills/design-create-design-system/SKILL.md`; `.claude/skills/design-create-mockup/libraries/animation-strategy.md`).

My judged position is: **promote a narrow `motion` token section into `design-create-design-system`'s `tokens.yaml`, keep the canonical attribute API at the existing `data-animate` / `data-delay` vocabulary, and ship one shared reveal-observer primitive in `.claude/skills/_shared/libraries/motion-utilities/` that every in-scope website-producing blueprint mounts through its respective build path.** This honors the seed's intent without breaking the explicit ownership boundary in `design-create-design-system/SKILL.md` line 295 (`.claude/skills/design-create-design-system/SKILL.md`).

The contract applies uniformly to every website-producing blueprint in the framework — `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, and `client-pitch-presentation` — and is parametrized at the build-path layer for the two distinct build paths (`dev-build-astro` and `dev-create-pitch`). The current framework's local-business bias is visible in `design-create-mockup/libraries/motion-patterns.md` line 2, which self-labels as "Common animation patterns for local business website mockups"; that bias must dissolve as part of this work (`.claude/skills/design-create-mockup/libraries/motion-patterns.md`).

The seed's deeper complaint is correct: a "premium" design system that specifies color and typography but leaves easing curves and stagger intervals as per-variant creative decisions cannot deliver project-to-project consistency. But the seed's framing — that motion must move to the design-system tier at the *same* authority level as color — overshoots. Motion has both a vocabulary layer (durations, easings, distances, stagger interval, attribute API) and a creative layer (which sections animate, what tone, what tier of library). The vocabulary layer belongs in `tokens.yaml`. The creative layer stays where it is, in `design-create-mockup` (`.claude/skills/design-create-mockup/libraries/animation-strategy.md`).

# Recommended Direction

## Fork 1 — Ownership

Promote a `motion` section into `tokens.yaml` and the `design-system.md` deliverable, but scope it to *vocabulary only*: easing curves, duration scale, transform distances, stagger interval, attribute API names, reduced-motion contract. Do not promote choreography decisions ("hero fades up", "service cards stagger") to the token tier — those remain per-variant in `design-create-mockup`.

This requires a surgical edit to `.claude/skills/design-create-design-system/SKILL.md` line 295 ("Not in tokens..."). The exclusion list shrinks from `animations` to "animation choreography per-variant". The token tier owns *the motion vocabulary*; the mockup skill owns *how that vocabulary is applied per variant* (`.claude/skills/design-create-design-system/SKILL.md`).

The `motion` token shape I'd propose:

```yaml
motion:
  duration:
    instant: "0ms"
    fast: "180ms"
    base: "320ms"
    slow: "560ms"
    extended: "880ms"
  easing:
    standard: "cubic-bezier(0.4, 0, 0.2, 1)"
    emphasized: "cubic-bezier(0.2, 0, 0, 1)"
    decelerate: "cubic-bezier(0, 0, 0.2, 1)"
    accelerate: "cubic-bezier(0.4, 0, 1, 1)"
  transform:
    reveal_distance: "16px"
    scale_subtle: "1.02"
    scale_press: "0.98"
  stagger:
    base: "80ms"
    tight: "40ms"
    loose: "120ms"
  attribute_api:
    reveal: "data-animate"
    delay: "data-delay"
    section: "data-section"
  reduced_motion:
    duration: "0.01ms"
    transform: "none"
    iteration: "1"
```

This sits alongside `color`, `typography`, `accessibility`, and the optional `photo_treatment` block already present (`.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`).

## Fork 2 — Attribute API

Keep `data-animate` and `data-delay` as the canonical attribute pair. The seed proposes `data-reveal` and `data-reveal-stagger`, but renaming silently breaks every existing mockup variant pattern, every Motion.js example in `motion-patterns.md`, every GSAP example in `gsap-patterns.md`, and every consumer site already built (`.claude/skills/design-create-mockup/libraries/motion-patterns.md`; `.claude/skills/design-create-mockup/libraries/animation-strategy.md`).

`data-reveal-stagger` reframes naturally as `data-animate="fade-up"` with sibling `data-delay="N"` values. The seed's proposed semantics are already expressible in the existing attribute vocabulary. The cost of renaming exceeds the benefit.

Codify the attribute pair as a named token under `motion.attribute_api` (see Fork 1 yaml above) so it is referenceable from `tokens.yaml` and visible in the design-system documentation.

## Fork 3 — Reveal-Observer Primitive

Ship one canonical IntersectionObserver implementation as a shared library asset at `.claude/skills/_shared/libraries/motion-utilities/reveal-observer.js` (or `.ts` if there is a transpile step for shared shipped assets). This file becomes the single source of truth, replacing the narrative IntersectionObserver block at `.claude/skills/design-create-mockup/libraries/animation-strategy.md` lines 93-112 (`.claude/skills/design-create-mockup/libraries/animation-strategy.md`).

`dev-build-astro` mounts it through the existing plugin-class catalogue at `.claude/skills/_shared/constants/plugin-class-catalogue.json` so the build pipeline already enforces inclusion and CSS coverage (`.claude/skills/_shared/constants/plugin-class-catalogue.json`). The build emits one shared `<script src="/motion/reveal.js">` from the base layout. Components and pages opt in by adding `data-animate="fade-up"` to elements. No per-page inline observer scaffolding.

The observer respects `prefers-reduced-motion: reduce` internally, so reduced-motion enforcement collapses to a single source.

## Fork 4 — Reduced-Motion Centralization

Single-source the reduced-motion contract in `.claude/skills/_shared/libraries/motion-utilities/reduced-motion.css` (or as an inline block emitted by `dev-build-astro` into the base layout). The current three concurrent surfaces (design-system.md template CSS block, tokens.yaml accessibility section, per-tier patterns in `animation-strategy.md`) get rewritten to point at this single source.

Add a verification gate to `dev-build-astro`'s verification phase: every generated site must include the canonical reduced-motion block, byte-identical with the framework source. This is mechanically checkable and prevents drift.

## Fork 5 — Tier Scope

The new motion-tier deliverable applies fully to Tier 1 (Tailwind + IntersectionObserver), partially to Tier 2 (GSAP), and partially to Tier 3 (Motion.js). The token surface (durations, easings, stagger interval, transform distances) is consumed by all three tiers — the existing tier patterns in `animation-strategy.md`, `gsap-patterns.md`, `motion-patterns.md` are rewritten to read constants from the token surface rather than hard-coding values like `0.6s ease-out` (`.claude/skills/design-create-mockup/libraries/animation-strategy.md`; `.claude/skills/design-create-mockup/libraries/gsap-patterns.md`; `.claude/skills/design-create-mockup/libraries/motion-patterns.md`).

The reveal-observer primitive applies only to Tier 1. Tier 2 and Tier 3 continue to ship their own CDN-loaded libraries with the existing CDN Resilience Contract intact.

## Fork 6 — Blueprint Coverage

The shared motion vocabulary plus reveal-observer primitive must reach every in-scope website-producing blueprint. I walked each blueprint and recommend the following mount-point map:

| Blueprint | Build path | Mount approach |
|---|---|---|
| `local-business-website` | `dev-build-astro` | Base layout includes the shared reveal-observer JS and reduced-motion CSS via `dev-build-astro`'s layout-template path (`.claude/workspaces/website/blueprints/local-business-website.md`). |
| `national-brand-website` | `dev-build-astro` | Identical to local-business; same base-layout mount. |
| `ecommerce-website` | `dev-build-astro` | Identical to local-business; same base-layout mount. |
| `advertising-landing-page` | `dev-build-astro` | Same base-layout mount, but landing-page motion choreography is typically more conversion-focused. Token defaults apply unchanged; `arch-design-landing-wireframe` continues to own per-section choreography decisions (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/arch-design-landing-wireframe/`). |
| `satellite-network` | `dev-build-astro` per site | Same base-layout mount per site. Resolution for the uniqueness audit: the reveal-observer JS and reduced-motion CSS are plumbing — treat them like the framework's existing shared `_shared/libraries/` content and exclude their bytes from `test-audit-pbn-network`'s DOM-structural pairwise scoring. *Token values* (easings, durations, stagger intervals) flow from each site's design system, which is already deterministically varied by `arch-randomize-pbn-anatomy` and `design-pick-from-pool`. This way motion vocabulary is consistent within a site but varies across sites in the same network, satisfying the uniqueness audit (`.claude/workspaces/seo/blueprints/satellite-network.md`; `.claude/skills/test-audit-pbn-network/`; `.claude/skills/arch-randomize-pbn-anatomy/`; `.claude/skills/design-pick-from-pool/`). |
| `client-pitch-presentation` | `dev-create-pitch` -> Astro assembly -> `dev-cf-pages-deploy` | The pitch's Astro assembly mounts the shared reveal-observer and reduced-motion CSS from the same `_shared/libraries/motion-utilities/` host. The pitch path is different from `dev-build-astro`, so the wiring is recorded in `dev-create-pitch` separately rather than reused (`.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`; `.claude/skills/dev-create-pitch/`). |

The host path `.claude/skills/_shared/libraries/motion-utilities/` is build-path-agnostic by design. Each build path imports from the same source; only the mounting glue differs. This avoids the "library-per-blueprint" anti-pattern and keeps drift impossible by construction.

The two non-website blueprints (`backlink-portfolio-audit`, `technical-seo-audit`) are explicitly out of scope and do not need any change. `technical-seo-fix` is treated as out of scope unless synthesis judges it as a website-producing flow.

# Risks

- **Ownership-rule erosion.** Promoting motion to the token tier opens a door to promoting spacing, shadows, and border radius later. Mitigation: codify the "vocabulary vs choreography" split as a documented rule in `design-create-design-system/SKILL.md` so the next contributor cannot argue from precedent that *all* visual decisions belong in tokens.
- **Plugin-class catalogue mismatch.** `.claude/skills/_shared/constants/plugin-class-catalogue.json` exists as a cross-skill contract consumed by `dev-build-astro` and `test-verify`. Adding a motion-utilities entry must follow the same registration shape. If the catalogue grammar does not accommodate non-plugin shared assets, this approach needs a different host surface — perhaps `.claude/skills/_shared/libraries/motion-utilities/` referenced directly from `dev-build-astro` without the catalogue. Mitigation: read the catalogue schema before committing to the registration path.
- **Reduced-motion verification cost.** A byte-identical verification gate in `dev-build-astro` is mechanically simple but adds a new failure mode for consumer projects with legitimate reasons to extend the CSS. Mitigation: scope the byte-identity check to the canonical block only, allow consumer extensions in separate stylesheets, and document the extension pattern.
- **Existing mockup variants drift.** Several existing mockup variants probably hard-code easing curves and durations inline. Updating them to read from the token surface is a separate migration effort. Mitigation: do not block the issue on per-variant migration; allow inline values to coexist initially, with a documented deprecation horizon.
- **Seed report ownership claim residual risk.** Even after this judged position, a future reader of the original seed report will see "motion absent" and "data-reveal" framing. The planning synthesis must explicitly rewrite the symptom and recommended direction so the seed's vocabulary does not creep back in.
- **Satellite-network uniqueness regression.** Mounting byte-identical reveal-observer JS and reduced-motion CSS across every satellite site could trigger `test-audit-pbn-network`'s `DOM-structural pairwise` or `design-system uniqueness` audits if the audit treats the shared utilities as site-distinctive content. Mitigation: register the shared motion-utilities path as an audit-exclusion in `test-audit-pbn-network` (similar to how shared framework assets are typically excluded from uniqueness scoring), and document the exclusion in the audit skill's reference docs. Verify by running the network audit on a fixture network after the change.
- **Pitch-build path divergence.** The pitch blueprint uses `dev-create-pitch` plus a different Astro assembly than `dev-build-astro`. If the pitch path's layout template structure differs materially, the same mount-point pattern may not apply byte-identically. Mitigation: walk `dev-create-pitch`'s layout assembly path during implementation grounding and confirm the mount point before committing to a single mounting glue. Allow per-build-path mounting glue while keeping the host library shared.
- **Landing-page motion expectations differ from informational sites.** Advertising landing pages typically emphasize CTA-focused motion and conversion-focused choreography distinct from informational sites. Mitigation: token defaults remain neutral; `arch-design-landing-wireframe` (or its downstream mockup variant) is responsible for any landing-page-specific motion tone. The shared token surface does not force landing-page-flavored motion onto every blueprint.

# Simpler Alternative

Do not promote motion to `tokens.yaml`. Instead, harden `design-create-mockup/libraries/animation-strategy.md` into the single authoritative motion contract:

- Move the IntersectionObserver canonical pattern into a shared shipped asset under `.claude/skills/_shared/libraries/motion-utilities/`.
- Document the `data-animate` attribute API at the top of `animation-strategy.md`.
- Add a verification gate that every mockup variant references the shared reveal-observer.
- Add reduced-motion as a single-source CSS block in the shared library.
- Add a row in `.claude/docs/reference-index.md` under `Shared` pointing at the new motion-utilities folder.

This keeps the existing ownership rule intact ("design-create-design-system produces brand identity tokens only"), still solves the consumer-project consistency problem, and reduces the scope to library re-organization plus one new shared asset. The cost is that consumer documentation never mentions motion at the same authority level as color and typography — operators discover motion only by reading mockup-skill docs.

The simpler alternative is worth choosing if Codex argues convincingly that the ownership boundary is structurally important (separation of brand identity vs creative direction), or if Fork 1 is judged to be doing too much for the actual size of the problem.

# Checklist

## Resolve forks

- [ ] Confirm the token-shape proposal under `motion:` does not conflict with the schema enforcement in `.claude/skills/_shared/schemas/` or hook validation at `.claude/hooks/validation/`.
- [ ] Verify `.claude/skills/_shared/constants/plugin-class-catalogue.json` grammar accepts a motion-utilities entry, or pick an alternate host surface.
- [ ] Walk every mention of `data-animate` and `data-reveal` in `.claude/skills/design-create-mockup/libraries/` and `.claude/skills/design-create-components/` to confirm the rename cost analysis.

## Update framework surfaces

- [ ] Edit `.claude/skills/design-create-design-system/SKILL.md` to (a) shrink the line-295 exclusion list from "animations" to "animation choreography per-variant" and (b) add a Step 4.6 `Define Motion Vocabulary` block.
- [ ] Edit `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` to add the `motion:` section.
- [ ] Edit `.claude/skills/design-create-design-system/kit/design-system-template.md` to add a Motion section under section 4 (between Typography and Accessibility).
- [ ] Create `.claude/skills/_shared/libraries/motion-utilities/reveal-observer.js` (or `.ts`).
- [ ] Create `.claude/skills/_shared/libraries/motion-utilities/reduced-motion.css`.
- [ ] Create `.claude/skills/_shared/libraries/motion-utilities/README.md` documenting the attribute API and observer contract.
- [ ] Edit `.claude/skills/dev-build-astro/` to mount the reveal-observer and reduced-motion CSS via the base layout. This covers `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, and `satellite-network`.
- [ ] Edit `.claude/skills/dev-create-pitch/` to mount the same shared utilities through the pitch Astro-assembly path. This covers `client-pitch-presentation`.
- [ ] Rewrite `.claude/skills/design-create-mockup/libraries/animation-strategy.md` IntersectionObserver block to reference the shared library instead of duplicating the pattern.
- [ ] Update `.claude/skills/design-create-mockup/libraries/gsap-patterns.md` and `motion-patterns.md` to read durations/easings/stagger from the token surface. Rewrite `motion-patterns.md`'s line-2 self-label ("Common animation patterns for local business website mockups") to be blueprint-agnostic.
- [ ] Edit `.claude/skills/test-audit-pbn-network/` to exclude `.claude/skills/_shared/libraries/motion-utilities/`-sourced bytes from the `DOM-structural pairwise` and `design-system uniqueness` scoring, and document the exclusion in the audit skill's reference docs.

## Reference index and discoverability

- [ ] Add a `Shared` row in `.claude/docs/reference-index.md` for `.claude/skills/_shared/libraries/motion-utilities/`.
- [ ] Add a Motion section reference in `.claude/docs/framework-overview.md` if motion warrants top-level discoverability.

## Verification

- [ ] Add a `test-verify` or `dev-build-astro` verification step that asserts a generated site includes the canonical reduced-motion block and references the shared reveal observer.
- [ ] Confirm `prefers-reduced-motion: reduce` in a browser disables motion on a generated site without any per-component code, on at least one site produced by each of the three build paths: a generic `dev-build-astro` site, a pitch site, and a satellite-network site.
- [ ] Run `test-audit-pbn-network` against a fixture network after the change and confirm `design-system uniqueness` and `DOM-structural pairwise` audits still pass.

## Documentation tensions

- [ ] Rewrite the seed report's "motion absent" framing into the more accurate "motion vocabulary dispersed; design-system tier silent on motion" framing.
- [ ] Update consultant rebuttals to reference the live framework state, not the seed report's framing.

## Rebuttal Addendum

Pending. Will be written after Codex's independent position is in place, addressing only Codex's independent position (not Codex's eventual rebuttal addendum).

## Addendum Log

- `2026-05-20` — Initial independent planning position written from `issues/P-draft-design-system-motion/planning/plan.md` and live framework files; did not read `codex.md` per the standard review sequence.
- `2026-05-20` — Broadened in response to operator note "make sure this is valid for all website development related blueprints, not just the local business website blueprint." Added Fork 6 (Blueprint Coverage) with a per-blueprint mount-point map covering `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`, `satellite-network`, and `client-pitch-presentation`. Added satellite-network uniqueness risk and mitigation, pitch-build-path divergence risk, and landing-page motion-tone risk. Added dev-create-pitch and test-audit-pbn-network checklist items.
