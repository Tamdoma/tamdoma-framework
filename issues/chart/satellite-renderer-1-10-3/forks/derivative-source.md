# Derivative source

## Question

Q1. Where are the hero WebP derivatives for the `srcset` made, given that the frozen bundle may import only built-in modules?

### Carries

- Locks: one new frozen version 1.10.3; frozen versions never edited; runtimes.json pins Bun 1.4.3. [hero-scope](hero-scope.md) Taken, [leaf-shape](leaf-shape.md) Taken.
- Intake lock under review: "Reuse the existing sharp encode in `.claude/skills/_shared/scripts/photo-intake-optimizer.ts:256-262`, while each surface keeps its own source ownership, derivative identity and provenance." (A,B after rebuttal B11)
- Raised by B's leaf review R3 (`slots/leaf-review-B.md`).

## Findings

- `.claude/skills/dev-render-satellite/test/record-expectations.ts` `importCheck` rejects every non-built-in import in a frozen `render.js`, so sharp cannot run inside the bundle. (B, confirmed by A)
- The optimizer's sharp pipeline is inline (`rotate → resize 1920 → toColorspace srgb → webp q80`), not an exported encoder. Photo-gate files the renderer reads under `06-images/pages/` are already its sRGB, oriented WebP output. (B, A)
- Bun 1.4.3 ships `Bun.Image` (`node_modules/bun-types/bun.d.ts`, `Image` doc block, read 2026-10-23): JPEG, PNG and WebP via statically linked libjpeg-turbo, libspng and libwebp, "no native module install, no `sharp`"; `Bun.Image.backend = "bun"` is "Byte-identical to a Linux build"; fixed op order `autoOrient → rotate → flip/flop → resize`, ICC profile preserved. It is a global, so `importCheck` passes. (A)
- No code in `.claude` uses `Bun.Image` today (grep 2026-10-23). (A)

### Proof: Bun.Image determinism and size

- Command: scratch script running `new Bun.Image(src).resize(w, 0, {fit: "inside", withoutEnlargement: true}).webp({quality: 80}).bytes()` twice per width with `Bun.Image.backend = "bun"`, comparing sha256.
- Identity: local user `ivan`, Bun 1.4.3, no network, no credential. Date 2026-10-23.
- Input 1: `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` (1600x900 JPEG). 640w 19,374 B, 1024w 45,406 B, 1600w 121,242 B; 2400 requested gives 1600w (no enlargement). Every pair identical.
- Input 2: the same photo first encoded the way the photo gate does (1920 inside, WebP q80), then derived: 640w 17,192 B, 1024w 34,774 B, 1600w 96,526 B. Every pair identical.
- Limits: one host and one Bun build; cross-machine identity rests on the documented "bun" backend claim, not a measurement. Scratch files removed after charting.
- Exchange: `slots/derivative-source-brief-B.md`, `slots/derivative-source-B.md`.
- B's blind notes did not arrive: the codex turn `01a167cb-c4b5-7013-8b67-47023bb9bf35` ended with "Selected model is at capacity" (`server_overloaded`), outcome `failure`, so B is dropped for the rest of the session under autopilot. The round ran single slot.

## Taken

A's pick under autopilot, 2026-10-23: 1a.

- The frozen bundle makes the hero `srcset` sizes itself with Bun's built-in `Bun.Image` (`Bun.Image.backend = "bun"`), reading the photo-gate file read-only: `resize(w, 0, {fit: "inside", withoutEnlargement: true})` then `.webp({quality: 80})`, for widths below the source width only, with the existing copied source file as the largest candidate. Each derivative is named by its own content hash in the `copyHashedAsset` pattern. This replaces the intake line "Reuse the existing sharp encode in photo-intake-optimizer.ts:256-262"; `photo-intake-optimizer.ts` is untouched.
- Reason: no dependency, no extraction and no second encoder path; `importCheck` passes as is, and the bytes depend only on the Bun version that `runtimes.json` already pins and `render-sites.ts` already enforces.
- Binding avoidance: repeated renders give identical derivative bytes (criterion 9's recorded expectations reproduce); no derivative wider than its source; source photo and `photos.json` unchanged.
- Rejected: 1b host-side shared sharp module (unpinned sharp version in frozen output, changed bundle input contract, second encoder); 1c photo-gate derivatives in `photos.json` (schema change and migration outside this release).
- Dissent: none recorded (B dropped before notes).
