# Seeded Framework Issue

## User Intent Snapshot

A consumer project ran the full blueprint including `design-bootstrap-image-slots` (which defines where photographic content goes), `design-create-components` (which generates components with `image` props), and `dev-build-astro` page-assembly (which composes pages from components and data). The expectation was that the assembled site would render images in the slots the design system reserved for them.

## Observed Symptom

Every page rendered with the section-level image slots empty. Components fell through to their dark-rectangle fallback shapes (`bg-[#11183e]`, `bg-[#02091a]`, etc.), producing pages that looked architecturally correct but visually broken — large dark voids where the hero, owner photo, CTA banner, and service-card backgrounds were supposed to render. The site logo in the header also failed to load because the path was hard-coded into the component default but the asset was never staged to the build's `public/` directory.

## Expected Behavior

`design-bootstrap-image-slots` defines a contract: components accept `image: { src, alt }`. `dev-build-astro` page-assembly should honor that contract by wiring every available image asset to the matching slot. The framework's asset-staging step should copy any required shared image assets into the build's static-assets directory.

## Violated Framework Intent

There is no enforced bridge between "image slots defined" and "image slots wired". Page-assembly emits page templates that pass `heading`, `paragraphs`, `bullets`, `items`, and CTAs to components — but skips the `image` prop entirely, leaving it to default to null. Asset staging is also implicit: the framework assumes assets reach `public/` somehow, but no step in the blueprint actually performs the copy.

## Why This Is Framework-Owned

Every project that runs the full blueprint reproduces this. The defect is in the page-assembly subroutine's prop-wiring template, not in any one project's content. A consumer can locally patch every page template to add `image={...}` props, but the next project will regenerate the same gap because the assembly generator does not include images in its default prop-wiring set.

## Broken Systemic Contract

Two contracts:

1. `design-bootstrap-image-slots` defines image slots → `dev-build-astro` does not honor them at assembly time.
2. Shared asset folder (in this project: `.spec/shared/business/media/photos/` and `.spec/shared/homepagemockup/`) is treated as "available reference material" but never automatically staged to `public/`. There is no staging step that knows the convention.

## Scope Of The Framework Problem

- The page-assembly generator must include `image` in its default prop-wiring set when the target component declares an `image` prop.
- A new (or extended) framework subroutine must canonically stage shared photographic assets to the build's static-assets directory based on a documented convention.
- The image-prop wiring must read from a manifest produced upstream (whether that is `design-bootstrap-image-slots` output, an explicit `assets/manifest.json`, or both).

## Recommended Direction

1. Define an asset-manifest contract: a typed list of `{ slot, src, alt }` entries that the page-assembly step consumes.
2. Update `design-bootstrap-image-slots` to emit (or extend) that manifest.
3. Update `dev-build-astro` page-assembly to read the manifest and inject `image={...}` props on every matching component invocation.
4. Add a staging step that copies any referenced manifest assets into `public/` at build time.
5. Add a verifier rule: every `<img>` in the rendered HTML must resolve to a real file at build time, and no component that declares an `image` prop should fall through to its fallback shape on the production routes that have an image in the manifest.

## Acceptance Criteria

- A project run through the full blueprint produces a site with all hero, owner, CTA, and card images rendered, with no manual page-template editing.
- Removing or renaming a manifest entry produces a verifier failure, not a silent fallback.
- The asset-staging step is documented and idempotent.

## Constraints And Exclusions

- This issue does not propose image optimization, format negotiation, or responsive `srcset` generation. Those are downstream concerns.
- The fallback-shape design pattern in components (dark rectangle on null `src`) is intentional and not in scope to remove.
- This issue is specifically about wiring + staging, not about the visual treatment of images.

## Sanitized Evidence Summary

In a single project consuming the local-business-website blueprint, 6+ canonical section components shipped with `image` props, but every page template across 14 distinct routes passed zero image props. Adding image props to one page template took roughly 1 line per slot; doing it across all 14 templates took dozens of edits to converge to the visual state the design system was already designed for. No content data was missing — only the wiring. This is a generator-level omission, not a data-level one.
