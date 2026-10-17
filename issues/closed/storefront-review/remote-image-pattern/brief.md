# Brief: remote-image-pattern

## What
- The kit image pattern (`dev-build-astro/kit/pattern-optimized-image-template.astro`) gains a remote form. It takes an image URL with explicit width and height. For a Shopify CDN URL it builds a width-sized `srcset` through Shopify's documented `width` URL parameter, keeping the URL's other query parameters and replacing an existing `width` with each candidate's width, never two width parameters (B), and emits accurate `sizes`, `width` and `height`, lazy loading for an image placed below the fold and high fetch priority for the likely LCP image by placement. A URL from any other host gets one `src` with its dimensions and no added parameter. Nothing is downloaded at build. No provider registry.
- The performance checklist's raw remote `<img>` example (`dev-build-astro/libraries/performance-checklist.md`) is replaced by the remote form.
- Local images: a real build first shows whether local images ship one size today. If they do, the local form passes width candidates (`widths` or `layout`) so Astro emits `srcset`. If they already ship candidates, the local part is dropped and the evidence recorded.
- EmDash's own image wrapper and transformation stay untouched. image-coverage keeps its own source and allowlist scope.
- This pattern is the rule storefront-judgments' `image-delivery` judgment checks against.

## Why
#202: the Face Med Store served Shopify CDN product images at full size on phones. The kit wrapper accepts only imported local images, no Shopify or CDN width handling exists in the framework, and the performance checklist shows a raw remote `<img>`. The local wrapper passes no candidate widths, so local images likely ship one size too (medium confidence, not rendered).

## Done-criteria
1. A page built with the remote form and a Shopify CDN URL has an `<img>` whose `srcset` lists `width=` candidates that keep the URL's other query parameters, and a source URL already carrying `width` gets each candidate's width in its place with no duplicate width parameter (B), with `sizes`, `width` and `height`, `loading="lazy"` when placed below the fold, and `fetchpriority="high"` when marked as the likely LCP image.
2. The same form with a URL from another host has one `src` with `width` and `height` and no added width parameter.
3. One real anonymous request for a candidate the remote form emitted returns an image of the requested width, recorded with the URL, status, content type and measured dimensions.
4. A real build records whether a local image ships one size. If it does, the same build after the change has `srcset` width candidates for that image. If it does not, the local form is unchanged and the report holds the built HTML that shows it.
5. Building a page that uses the remote form attempts no request to the image host, shown by request instrumentation or a recording local endpoint, not by a build that merely succeeds (B).
6. The performance checklist's remote image example uses the remote form.
