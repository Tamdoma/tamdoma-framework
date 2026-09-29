# Media B

Evidence: `E` = inspected EmDash checkout (core/Cloudflare source matches 1.0.1); `F` = `.claude/skills/dev-build-astro/`. Research only. Issue pages #2943/#3159 were unavailable; behavior below is source-checked.

## Q1: Ownership

**O1, recommended:** import every CMS-owned image into R2 through EmDash: hero, blocks, galleries, OG images, and agency-managed logo/favicon. Keep code-owned icons, ornamental SVGs, textures and other fixed design assets in Worker static assets. A decorative image coming from an editable `src/data` field still belongs in CMS. Keep R2 private and serve through EmDash. Preserve original bytes, media IDs, dimensions and per-use alt mapping; verify every rendered reference and admin picker after transfer. Do not globally deduplicate alt text along with identical image bytes.

**O2:** put every image in R2. Reject: adds CMS dependencies to fixed design assets without authoring value.

**F1:** Model an explicit sibling alt field for each block image and pass it to the rendering component. Native media selection alone cannot preserve different descriptions of the same image. `EmDashImage` accepts an alt override (`E/packages/core/src/components/EmDashImage.astro:49–50,235`). Preserve intentional decorative empty alt only where the existing design permits it; the current `SectionImage` contract requires nonempty alt (`F/subroutines/phases/image-prop-wiring.md:133`). SVG is excluded from default uploads and served as an attachment by the media safety policy; probe actual logo/favicon formats rather than silently converting approved artwork (`E/docs/src/content/docs/guides/media-library.mdx:63`; `packages/core/src/media/image-endpoint.ts:59–65`).

## Q2: Delivery

**O3, recommended:** EmDash's image component with the Cloudflare `IMAGES` binding reading R2 directly. Supply dimensions, correct `sizes`, bounded responsive widths, hero priority and below-fold lazy loading. Preserve originals without another lossy conversion. Compare actual generated renditions, visual crops and byte budgets against approved static output. Source-file identity and alt must match; transformed derivative bytes are not automatically identical to Sharp output.

The static kit uses Sharp and an Astro Image wrapper with dimensions/priority, but that wrapper supplies no explicit format or width candidates (`F/kit/pattern-astro-config-template.mjs:123–126`; `F/kit/pattern-optimized-image-template.astro:64–75`). Do not claim universal AVIF/WebP/srcset behavior without inspecting the built pages. Composition coverage checks image wiring/assets, not delivery speed (`F/scripts/verify-composition-coverage.js:17–18`). EmDash uses constrained Astro images when dimensions exist (`E/packages/core/src/components/EmDashImage.astro:270–282`).

**F2:** Add a narrow media-cache integration before handoff: bounded shared-cache lifetime with media-specific tags and invalidation on replacement, crop-overwrite and deletion; retain browser revalidation for mutable URLs. Prove warm image variants and dependent pages refresh. Stock code does not supply that proof: both file delivery and transformed responses use `public, max-age=0, must-revalidate` (`E/packages/core/src/media/image-endpoint.ts:57`; `packages/cloudflare/src/image-endpoint.ts:105–108`). Replacement overwrites the same storage key (`E/packages/core/src/astro/routes/api/media/[id]/replace.ts:88–95`). Do not set immutable caching on those URLs.

Cloudflare currently counts unique source/parameter combinations monthly, including binding calls. Free includes 5,000; new transforms beyond that fail with 9422. Paid includes 5,000 then $0.50/1,000, plus R2/Worker usage. Fixed variants reduce demand but cannot guarantee staying free; emitted widths alone do not prevent arbitrary transform URLs. Repeated identical binding calls no longer incur a new transformation charge. [Pricing](https://developers.cloudflare.com/images/pricing/), [binding/cache behavior](https://developers.cloudflare.com/images/optimization/binding/).

**O4:** pre-generate sizes at conversion. Preserves approved derivatives but misses later uploads unless another processing pipeline is added. **O5:** originals only. Fewer moving parts, but oversized client uploads undermine mobile performance.

## Q3: Large transfers

**O6, recommended:** use normal site transfer when total media exceeds 50 MiB. The limit is **per file**, configurable through `maxUploadSize`, not a package cap (`E/packages/core/src/transfer/format/limits.ts:32–33`; `docs/src/content/docs/guides/site-transfer.mdx:518–524`). Transfer uploads files separately and verifies digests. Do not prefill R2/media records or split imports into a target that must be empty.

**O7:** for an individual oversized file, raise the target limit after checking platform limits, then import normally. However, Images binding input is limited to 20 MB. A larger imported image still cannot use O3 unchanged. [Binding limit](https://developers.cloudflare.com/images/optimization/binding/). **O8:** approve a smaller source, regenerate the verified local package and comparison; never silently recompress to pass import.

External operations: R2/IMAGES binding deployment, optional paid-plan activation, local seed/media upload, protected export/import, receipt verification, image/header/browser probes, controlled replacement/deletion tests and cache purge. None executed here.
