# Href gate, slot C view

Repo at main 4eb9edec6, read 2026-10-16. Short answer: yes, block, dist-wide, and resolve against a route inventory assembled only from machine sources — never a hand-kept allowlist.

## 1. Where internal links are checked today

| Check | What it actually covers | Gap it leaves |
|---|---|---|
| `verify-nav-closure.js` (`dev-build-astro/scripts/`) | Header/footer/logo/dropdown hrefs collected from the **navigation spec** (`lib/navigation/index.js:60-100`), resolved against sitemap-derived expected routes (`sitemap-slice.js:13-28`), with intent-manifest exclusions and orphans. In the post-build gate (`post-build-gate.md:295`) and `test:nav-closure` self-test (`package.json:83`). | Never reads the built HTML. Breadcrumbs, body and card links — the #201 class — are outside it entirely. |
| `sitemap-shape` + finalizer checks (`post-build-gate.md:295`) | The sitemap's own entries exist as pages. | Says nothing about links to non-sitemap pages. |
| Check 24 "Inline URL Synthesis Detector" (`post-build-gate.md:101`) | Blocks *deriving* hrefs from sibling slugs at source level. | A literal breadcrumb href to a missing page passes untouched. |
| Canonical checks (`verify-canonical-section-coherence` and peers in `framework:verify:rest-a`) | Canonical/og URL coherence in head. | Metadata, not navigational anchors. |
| `default-404` gate | A 404 page exists and is noindex. | Ensures the dead end is pretty, not that nothing leads there. |
| test-audit-technical-seo (Screaming Frog exports) and cast-draft-changelog | Post-deploy crawls and doc-link checks. | After the fact, and not blocking a build. This is how #201 was found — by hand, months later. |

So exactly one stage looks at links readers click, and it reads a spec, not the output. Nothing anywhere parses emitted anchors. That is the whole hole; the fix does not need a second system beside it.

## 2. Pages that are not in dist/, known without an allowlist

A route inventory can be assembled from four machine sources already in every such build, in this order:

1. **Built files**: every `dist/**/*.html` maps to its route (the `fileForRoute` convention crawl-compare already uses, `dev-build-emdash/scripts/crawl-compare.ts:186-192`), honoring `base` and `trailingSlash` from the built output's own shape (file form tells you which).
2. **`dist/_redirects`**: parse the same file Cloudflare parses; every source pattern (exact, splat `*`, `:placeholder`) is a live route, and its internal targets join the set to be resolved recursively. Astro `redirects:` config on a static build lands here or as meta-refresh pages, which are case 1.
3. **Source route tree**: `src/pages/**` file names are the route table Astro itself uses. `[param]` and `[...rest]` become single-segment and rest patterns; `prerender = false` in the file marks SSR routes that emit no dist file. This covers EmDash collection routes and the Shopify shop family from #186 with no declaration: the file's existence *is* the declaration.
4. **Sitemap as a subset check only**: the urlset is already validated (`sitemap-slice.js`); it is not the inventory (noindex pages are legitimately linked and absent, the exact false-failure class nav-closure already had to carve out).

What no machine source can know: paths on the same host served by a *different* system (a Shopify-hosted `/checkout` behind the same domain, a second Worker on a route). Those are the only legitimate residuals, and they have a non-allowlist answer: if it is served, something in the repo usually says so (a route file, a redirect, a Worker route in a wrangler config the gate can read). If truly nothing says so, the honest declaration is a redirect or a route stub — i.e. make reality legible to source 2 or 3 — not an exemption list. That is a feature: it forces the one place that knows to say so once, in the artifact that also serves it.

Fragments, queries, `mailto:`/`tel:`, protocol-relative and external hosts are classification, not scope: strip fragment and query for resolution (fragment *targets* are a different defect and mostly valid-by-omission in browsers — do not check them in v1), treat absolute URLs whose host equals the built site's origin (`.build-origin.json` `site`, read by conversion code today) as internal, everything else external and out of scope offline.

## 3. Recommendation and alternative

**Recommended: a new post-build gate script `verify-internal-links.js` beside `verify-nav-closure.js`, same findings style and fixture layout.** It walks dist HTML with the parser already in the tree (node-html-parser is what the sibling gates use), extracts `<a href>`, classifies internal per above, resolves against the four-source inventory, and emits `HREF_UNRESOLVED:<page>:<href>` findings. It runs where nav-closure runs (build verify for dev-build-astro sites, including EmDash's static output before conversion; SSR EmDash output is out of scope — its routes are the Worker's, already guarded differently). It reuses `normalizePathname` so trailing-slash and case behavior cannot drift from nav-closure's.

- What it can break: builds that today pass with dormant dead links in footers of old templates will fail until fixed — that is the point, but expect a first-run backlog on consumer sites, so the leaf ships it enabled for the framework's own fixture sites first if the gate registry's `enabled: false` mechanism needs a staging step (precedent at `post-build-gate.md:295`).
- What it invites later: pressure to grow an exemptions file. Refuse it structurally: the only escape is making the route real in one of the four sources (a redirect is three lines), so "exempt" and "fixed" cost the same.

**Alternative: adopt lychee** (https://lychee.cli.rs/, read 2026-10-16: single static Rust binary, natively checks HTML/Markdown, JSON output for CI). It is the mature practitioner tool for exactly this and would catch more (anchors, external if ever wanted). I reject it as the primary for three framework-specific reasons: it brings a new pinned outside binary into every consumer build (the stub-recordings fork exists because pinned-tool behavior differences bit us — a new pin is a new recording surface); its notion of resolvable is the filesystem plus its own `--base` handling, not our four-source inventory, so SSR and `_redirects` semantics still need a wrapper that re-implements the interesting half; and its config file (`lychee.toml` excludes) is precisely the hand-kept allowlist this fork should not create. If the in-house walk proves slow on the largest dists, revisit lychee as the extractor only, feeding our resolver.

Rejected also: extending nav-closure's spec to enumerate breadcrumb/body links (requires authoring a second copy of every link in a spec — duplication that drifts, the map's R2 loop), and sitemap-superset checking (false-fails every legitimately noindexed linked page).

## 4. Block or report

Block, for the internal-unresolved class only. The operator's 2026-10-16 direction is against determinism that "always fails" on form; this check is the opposite kind: a same-site anchor whose target resolves under no source is a defect with no valid variation (the brief's own framing, and check-retirement 1.3's test — it can state its outcome, "a visitor clicks and gets the 404 page", in one sentence). It is also the cheapest defect in the system to fix at the moment it is caught (the author is looking at the link), and the most expensive to find later (months, by hand, per #201). Two scope guards keep it honest: external links are never checked offline (no network in a build gate, ever), and unresolved *same-host* paths are the only blocking class — if the pilot measurement habit from agent-latitude applies anywhere, its false-block rate is what would reopen this, and the gate's own findings are already counted by the existing gate machinery.

## 5. Overlaps

- `issues/closed/website-verify-gates`: no overlap in mechanism (mockup coverage, census, slot fields); it is precedent that blind built-output gates get their own fixes rather than one omnibus gate — this fork follows that shape.
- `issues/closed/redirect-crawl-input`: adjacent input side (what a crawl is fed); the href gate's `_redirects` parsing should be shared with whatever reads crawl CSVs there, one parser — flag for the plan, not a merge candidate.
- `issues/chart/redirect-inventory`: real overlap on exactly one component, the `_redirects`/route inventory. That chart builds inventories from live crawls for migration; if it lands a route-inventory library, the gate should consume it rather than re-derive sources 2–3. Sequencing matters only there; neither blocks the other, since the gate's inventory is build-local and theirs is crawl-derived.
- `issues/chart/seo-crawl-exports`: Screaming Frog will keep finding these post-deploy (it found none here only because nobody crawled); the build gate makes that tier a backstop instead of the detector, which is its proper place. No shared code.
- Within-chart: card-link (photo/title not navigating) is the inverse defect in the same files — an anchor that should exist and does not. The href gate's HTML walk is the natural substrate for it, but the checks must stay separate findings: existence-of-target is decidable, "should this card be a link" is judgment until that fork says otherwise.
