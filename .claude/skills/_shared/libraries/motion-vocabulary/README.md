# Motion Vocabulary Contract

This contract is the framework source of truth for reveal-motion vocabulary. It defines names and boundaries only; runtime CSS and browser JavaScript live in the consuming build skills.

Executable values and coverage analysis are single-sourced in `index.js`; prose consumers must reference that module instead of restating analyzer constants.

## Attribute Namespace

Use `data-animate` for framework-owned reveal effects.

Allowed values:

| Value | Meaning |
|---|---|
| `fade-up` | Fade in while moving up by `--motion-reveal-distance` |
| `fade-in` | Fade in without translation |
| `slide-left` | Fade in while moving from right to left |
| `slide-right` | Fade in while moving from left to right |
| `scale-in` | Fade in while scaling from a smaller state |

Use `data-delay` for stagger offsets. The value is a CSS time such as `100ms` or a seconds value such as `0.1`. When absent, the runtime uses the `--motion-stagger-step` CSS variable.

## Static Scope

Static coverage checks declared reveals only: hidden states on `data-animate` selectors and `data-animate` inline styles, plus the drivers that reveal them. Undeclared motion (hidden widgets, drawers, accordions on other selectors) is not statically checked; rendered probes own that coverage. Non-executable `<script>` types (`application/json`, `application/ld+json`, `importmap`, `speculationrules`, `text/plain`, and `src` bodies) are data blocks, never parsed as JavaScript; they keep their own gates (font delivery still reads `id="font-delivery"` independently).

## Constraints

- Do not introduce `data-reveal` or `data-reveal-stagger`.
- Do not introduce alternate class or attribute reveal namespaces that hide content without a connected runtime driver and visible terminal state.
- Do not use scroll-jacking, scroll pinning, or parallax as the default reveal behavior.
- Do not force every element to animate; authors opt in with `data-animate`.
- Do not duplicate IntersectionObserver setup in component files when the build path mounts the shared observer.
- Respect `prefers-reduced-motion: reduce` from the shared runtime and the design-system accessibility tokens.

## Ownership Boundary

Framework-owned:

- The `data-animate` namespace.
- The allowed effect values.
- The `data-delay` stagger convention.
- The runtime CSS variable names: `--motion-duration-fast`, `--motion-duration-base`, `--motion-duration-slow`, `--motion-ease-out`, `--motion-ease-in-out`, `--motion-spring`, `--motion-reveal-distance`, `--motion-stagger-step`.
- The reduced-motion short-circuit.

Mockup-owned:

- Which elements opt into motion.
- Per-section choreography and sequencing.
- Escalation to GSAP or Motion.js under the tiered animation strategy.
- Visual decisions such as spacing, shadows, border radius, blur, and layout.

Runtime implementations must live under the consuming skill kits, currently `dev-build-astro/kit/` and `dev-create-pitch/kit/`.
