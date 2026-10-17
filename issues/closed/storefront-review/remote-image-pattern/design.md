# Design: remote-image-pattern

## Binding decisions, verbatim
Source chart: issues/chart/storefront-build-quality (CHART.md, INTAKE.md, GitHub Tamdoma/tamdoma-framework#201 to #204). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at 4eb9edec6, and the plan locates each place by function or heading.

Exclusions for this leaf: Href gate binds internal-link-check. First screen and Card link bind storefront-capture and storefront-judgments and are not copied. In Remote images, the Measurement bullet, the byte and unobserved rules and the measured added review time belong to storefront-capture (evidence) and storefront-judgments (judgment, review time). They are copied because this pattern is the rule the `image-delivery` judgment checks against. This leaf owns the Pattern bullet, item 2, the EmDash exclusion and the real Shopify rendition request.

### Fork: Remote images (issues/chart/storefront-build-quality/forks/remote-images.md)

#### Taken
2026-10-16, operator: "1a | 2a |"

1. 1a: a pattern plus a measurement, with no blocking static gate. Reason: the pattern removes the cause, and the review catches what escapes with judgment. Foreclosed: 1b offline static gate on size settings (C, withdrawn at rebuttal: a slot-sized original needs no settings and no static reader can tell it from a huge one).
   - Pattern (A,B,C): the kit image pattern gains a remote form that takes a URL with explicit dimensions and builds width-sized `srcset` through the CDN's own documented transformation (Shopify first and only; never a blind `?width=` append), with accurate `sizes`, `width`/`height`, lazy loading below the fold and high priority for the likely LCP image by placement. No build-time downloads. No provider registry until a live consumer names a second CDN. The performance checklist's raw remote `<img>` example (`performance-checklist.md:322-326`) is replaced by the pattern. image-coverage keeps its own source and allowlist scope.
   - Measurement (A,B,C): the existing finished-site capture visit records per image `currentSrc`, natural and rendered size, `srcset`/`sizes`, loading, fetchpriority and pixel ratio, taken before the JavaScript-disabled reload (`page-measure.mjs:717-720`). An `image-delivery` judgment in finished-site review reviews every image's evidence; natural width over 2x rendered width flags an image as a pointer, never a verdict or a coverage filter, and the leaf states which dimensions the ratio uses (`naturalWidth` is density-corrected). Unbounded remote URLs found in built HTML are passed to the review as a flag, never a block (C). A confirmed defect names its producer and is repaired before deploy.
   - Binding (A,B,C): valid variations stated beside the judgment: a high-density rendition, a zoom or lightbox original loaded on interaction, a full-width hero with a large desktop candidate, an `object-fit: cover` crop that needs extra width.
   - Binding (A,B,C): bytes are recorded when present; unavailable or zero values never establish cost. A missing measurement is unknown, never a pass and never a failure. Lazy images that never loaded are reported as unobserved, not force-loaded.
   - Binding: EmDash's own image transformation stays untouched; its rendered images get the same measurement.
   - Binding: the leaf proves one real Shopify rendition request returns the requested width, and records the measured added review time.
2. 2a: the same pattern also gives local images width candidates (`widths` or `layout`), after the leaf confirms on a real build that local images ship one size today (`pattern-optimized-image-template.astro:63-73`, `node_modules/astro/components/Image.astro:41-42`, medium confidence). Reason: the new measurement would otherwise keep flagging local images with no pattern to fix them. Foreclosed: 2b remote images only. If the real build shows local images already ship candidates, that part is dropped with the evidence recorded.

#### Proofs (from the same fork)
- Shopify rendition request, 2026-10-16T15:47Z, anonymous public read (no credential, no account; the leaf uses the same anonymous identity). Inputs: Shopify's public demo Storefront API `POST https://mock.shop/api` with `{products(first:1){edges{node{featuredImage{original:url w400:url(transform:{maxWidth:400}) w800:url(transform:{maxWidth:800})}}}}}` returned `https://cdn.shopify.com/mock-shop-production-media/_seeds/demostore/2b6e548b7deeed36367218be099c91d2366145fdac845fa32455c6ee502cdaea.jpg` and the same URL with `?width=400` and `?width=800`, so the documented `ImageTransformInput.maxWidth` transform is a `width` query parameter. `curl -sS <url>[?width=N]`: original 200 `image/jpeg` 4096x4096 419,062 bytes; `?width=400` 200 `image/jpeg` 400x400 9,786 bytes; `?width=800` 200 `image/jpeg` 800x800 32,939 bytes; `?width=400` with `Accept: image/avif,image/webp,image/*` 200 `image/webp` 400x400 7,736 bytes. Response headers: `timing-allow-origin: *`, `access-control-allow-origin: *`, `vary: Accept`, `cache-control: public, max-age=31557600`. Cleanup: downloaded files deleted from the session scratchpad. Limits: a Shopify demo-store media path (`/mock-shop-production-media/`), not a merchant `/s/files/` path or the Face Med Store; the Liquid `image_url` filter and `height`/`crop` parameters are not exercised; the `timing-allow-origin: *` header means Shopify CDN byte counts are visible to the capture for this host, which does not change the rule that unavailable or zero bytes never establish cost.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Writer and checker share one rule. This pattern is the writer's rule (rule owner: this leaf). storefront-judgments' `image-delivery` judgment checks against it and cites it. No second copy of the Shopify width rule exists.
- Criteria 1, 2 and 5 are proven by building a small Astro page with the repo's existing fixture-build tests (Astro fixture builds already run inside the action-activation, hero-small-h1, lead-trigger, mpa-navigation and declared-surfaces tests). No new runner. A test reads the built HTML and checks the property (each candidate's `width=` matches its `w` descriptor, other parameters kept, one width parameter), never a hand-copied width list (A,B).
- Criterion 3 is one real outside call with the anonymous identity the charting proof used. No credential.
- Criterion 4 is a real build, its HTML kept as evidence. If local images already ship candidates, the local part is dropped with that evidence (Remote images item 2).

## Leaf architecture
Existing (4eb9edec6, door Explore 2026-10-16, spot-checked):
- `dev-build-astro/kit/pattern-optimized-image-template.astro` accepts only imported local images and rejects string sources. It passes no `widths`, `densities` or `layout` to Astro's `<Image>`, which emits `srcset` only when those give candidates (`node_modules/astro/components/Image.astro`, astro 7.3.3).
- `dev-build-astro/kit/pattern-astro-config-template.mjs` selects the Sharp service with only a commented `domains` example. No remote domain is authorized, and this leaf keeps it so, since an authorized domain would make the build fetch.
- `dev-build-astro/libraries/performance-checklist.md` recommends the local-only wrapper and shows a raw remote `<img>` example. Its hero byte budgets have no check and are not changed here.
- `dev-build-astro/kit/emdash/pattern-emdash-image.astro` is EmDash's same-origin media wrapper, untouched.
- image-coverage (`test-verify/subroutines/verify/image-coverage.md`, `_shared/libraries/image-slot-coverage/INDEX.md`) fails an `http(s)` image source unless allowlisted and reads literal `<img src>`. Its `KNOWN_EXTERNAL` list is not sizing evidence.

Owned surfaces: the kit image pattern, the performance checklist example, and the tests that build pages with it.

Consumers of the changed state:
- No current caller passes a string source, since the pattern rejects it, so the remote form adds a path and changes no caller.
- If local images gain candidates, every local image's emitted HTML gains `srcset` and `sizes`. Readers of built `<img>` attributes include image-coverage and the finished-site capture. Open for the plan: list every check that reads `<img>` attributes and confirm the added `srcset` and `sizes` do not change its result.
- A remote-form image still emits a `src`, so image-coverage judges it under its own allowlist. Open for the plan: confirm image-coverage reads the remote form's `src` as it reads a raw `<img>`.

Open for the plan:
- Which URL forms count as Shopify CDN (`cdn.shopify.com`, store-domain `/cdn/shop/` paths) from Shopify's documentation.
- The prop interface: how a caller marks a below-fold or likely-LCP placement (Astro's own `loading` and `priority` props, or the pattern's own), how `sizes` is supplied, and the candidate width list.
- The local width-candidate setting (`widths`, `densities`, `layout` or a config default), chosen after criterion 4's build confirms one size.
- Which request instrumentation or recording local endpoint shows criterion 5's absence of attempts. An unreachable host alone does not, since a failed attempt can still leave a successful build (B).
