# Brief: hero-photo-width

## What

`photoImg` in `.claude/skills/dev-render-satellite/scripts/render-page.ts` gives every photo `<img>` an inline `max-width: min(100%, <W>px); max-height: <H>px` from its own `width`/`height` attributes, and `sizes` states the same bound (eager `(min-width: <W>px) <W>px, 100vw`, lazy `auto, (min-width: <W>px) <W>px, 100vw`). The change ships as a new frozen renderer version through `freeze-renderer.ts`; frozen bundles stay as they are.

## Why

The image model makes 1536x1024 photos and the renderer lets a design stretch them to 1920 px, so full-width heroes look soft on two of five homepages (Tamdoma/tamdoma-framework#632). No contract ties the displayed size to the source size.

## Done-criteria

1. On a fixture package whose design CSS sets `.photo-hero img { width: 100% }` and `object-fit: cover` on a tall box, the rendered photo box at 1920x1000 is no wider and no taller than the original in CSS px, and at 360x800 it is no wider than the viewport; the selected file's URL and its natural width and height, and the box position, are recorded (A,B). Proof: own Playwright test, red before and green after.
2. Eager and lazy photo `<img>` tags that carry `srcset` (B,C,D,E) carry a `sizes` value whose largest slot equals the photo's width, and lazy ones keep `auto` first. Proof: own test asserting the property on rendered output, replacing the literal pins in `site-dist-photos.test.ts`.
3. `RENDERER_VERSION` names a new frozen version whose bundle, closure and recorded expectations exist, new sites are told to use it, and previously tracked `renderers/<version>/` directories show no diff against the leaf base. Proof: the existing `package-freeze.test.ts` over the new bundle and `git diff --stat <base> -- .claude/skills/dev-render-satellite/renderers/` listing only the new version (B,C,D,E).
