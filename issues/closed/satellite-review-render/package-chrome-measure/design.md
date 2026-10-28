# Design: package-chrome-measure

## Binding decisions, verbatim

### Review render (issues/chart/satellite-review-render/forks/review-render.md, `## Taken`; A's autopilot picks, not operator words)

### Correction (2026-10-27, leaf review F6, A's autopilot pick)

"Every text node in the header root outside the menu" means rendered text only: script, style, template and other non-rendered text are excluded from brand identity and geometry, because the renderer's menu script sits after `details.site-menu` inside the header (site-package-render.ts packageMenuHtml) (A,B).

**Q1 (A's pick).** Chrome is found only through renderer-owned elements. Menu links `details.site-menu a[href]` (no `nav`), toggle `details.site-menu > summary`. Header root: `.site-topbar`, then `.site-header` (frozen pooled rebuilds, whose current brand lookup stays as is), else the `header` containing `details.site-menu`; no first-header or first-link fallback. Package brand geometry: the `img.site-logo` rect plus every text node in the header root outside the menu, so text-only brands, logo-only brands and site-name text outside a logo link are all measured; `brand_text` is that text. Desktop header fit, scrolled and anchor checks use the same lookup; pinned = that header with computed position sticky or fixed. An unidentified chrome target is a reported failure, never a zero or clean pass. Capture identity: one hash over page-measure.mjs, satellite-site-capture.ts and prepare-rendered-review.ts replaces CAPTURE_CONTRACT_VERSION; each capture manifest records it, and the request fingerprint and peerCaptureCurrent compare it. Reason: renderer-owned hooks are the only stable markup across packages, and the hash removes the forgotten-bump failure class. Rejected: the two reported selector swaps only (header fit and pinned stay broken), a manual bump (recurs), requiring packages to adopt classes or attributes (measurement bug becomes redesign), screenshot prose overriding measurements. Dissent: none standing (B's F1/F2 adopted).

### Locks carried

- issues/closed/satellite-generated-design/renderer-package-cutover/design.md B-frozen: frozen renderers stay, usable only to rebuild already-built sites. Here: pooled pages are still measured, so the pooled lookup is kept and no frozen bundle changes.
- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q2 and Q3 (owned by package-layout-repair and responsive-photos); lock B-built.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: the measurement library is the product and already drives its own browser (blepsis via launchIsolatedBrowser). Criteria 1-4 are proven by a real invocation of that product API over small static package and pooled HTML pages, as the existing `page-measure-runtime.test.ts` and `page-measure.test.ts` cases do, with the measured JSON and screenshots of the criterion cases kept at a path the implementation report names (A,B). Wrapping the product's browser in a Playwright runner is not required: the standing rule's Playwright line covers browser flows a test drives, not a product that owns its browser. Held disagreement: B (leaf review F5) asks for the Playwright runner with trace (A). Criterion 5 is proven at the prep CLI or function boundary with temporary network fixtures. No new machinery. The existing pooled scenarios in `page-measure.test.ts` (`.site-header`, nested menu `nav`, brand clipping, menu-mode zero rows, long-label overflow) stay as the proof of criterion 4, and package cases are added beside them (A,B).

## Leaf architecture

Owned: `.claude/skills/_shared/libraries/page-measure.mjs` (EXPR_LAST_LINK_FOCUSED, EXPR_LAST_LINK_VISIBLE, EXPR_PHONE_HEADER, EXPR_HEADER_FIT, JS_PINNED_COVER, captureMenuOpen), `.claude/skills/_shared/libraries/satellite-site-capture.ts` (manifest gains the measurement identity), `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (requirementsFingerprint, peerCaptureCurrent, CAPTURE_CONTRACT_VERSION removed), their tests.

- Consumers of the measured field names: `verify-rendered-review.ts` measuredStateFailures and the rubric `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 2. Field names stay; this leaf changes no consumer. Open for the plan: whether a missing chrome target is expressed through existing fields (for example `toggle_visible: false`, `brand_clipped: true`) or one new field, which then needs those two consumers and the stub in satellite-site-capture.ts updated in this leaf.
- Desktop header fit on a package page measures the rendered row of the renderer menu's `ul` inside the header. Open for the plan: how menu mode (no rendered row) is told apart from a missing header, so criterion 3 does not turn a valid menu-mode header red.
- The identity hash must not depend on checkout path or line endings. Open for the plan: which existing hash helper (`hashFileBytes`) is reused.
- Package brand text: the menu emitter's `<script>` sits after `details.site-menu` inside the header; rendered-text collection excludes it (A,B).
- Excluded: renderer markup and package authoring rules (no new class or attribute required of packages); review routing (package-layout-repair).
