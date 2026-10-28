# Slot B final-shape check

## F1. Q1's package-only brand selector breaks frozen pooled measurement

The final shape preserves pooled header discovery but identifies every brand through `img.site-logo`. Frozen pooled renderer 1.11.0 emits `img.site-mark` with a sibling `span.brand-text` inside its home link, and emits no `site-logo`. The new missing-brand failure would therefore reject its supported rebuilds.

Keep identification of the existing pooled brand in the pooled measurement branch. This requires no frozen-bundle edit or arbitrary-link fallback.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `dev-render-satellite/renderers/1.11.0/render.js`, header emitter: `const brand = '<a class="text-role-heading" href="/"><img class="site-mark" ...><span class="brand-text">' ...`. Both the regular header and `.site-topbar` use this brand. Searching that bundle finds no `site-logo`.

## F2. Q1 equates a missing logo with a missing brand, and ignores unlinked brand text

The current package contract permits text-only branding and site-name text outside a logo's wrapping link. The proposed geometry covers neither case correctly. A text-only brand becomes a false missing-target failure. A visible logo beside clipped site-name text can produce a false unclipped result because that text is outside the chosen geometry.

Identify and measure the package's actual brand text as well as its logo, including text outside a logo link. If the intended solution instead requires every brand to use a logo and place all brand text inside its wrapping link, that is a new authoring constraint requiring an explicit disposition for existing valid packages. It cannot be treated as an existing renderer guarantee.

**Evidence — better-than-training, repository source inspected 2026-10-27:** `site-design.ts::checkPackageRender` permits zero `{{{logo}}}` bindings and rejects only more than one in chrome. `PAGE_KIND_BINDINGS.chrome` permits `{{site.name}}` without constraining its ancestry. `site-package-render.ts::expandPackageBindings` expands that text in its authored position and adds no brand wrapper. The final shape's logo-plus-wrapping-link lookup therefore does not cover the supported binding contract.
