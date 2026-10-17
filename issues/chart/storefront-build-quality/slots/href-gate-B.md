# Href gate: Slot B

2026-10-16. Independent source review at `4eb9edec683936980a17d0847b046959c891e41b`. No peer returns read. Recommendations below are design judgments, not executed checker results. Consumer incident remains intake evidence, not independently reproduced.

## D1. Check emitted links, using the serving route model

Add one build-output check that inspects every `a[href]` in every emitted HTML document, including noindex and orphan documents. Resolve local navigation targets against the actual output and serving rules. This catches breadcrumb, body, card, header and footer links without requiring each author to declare links elsewhere. Include `area[href]` if image-map navigation exists. Do not claim it checks links generated only after JavaScript runs.

Block a proven missing internal destination. Do not equate “no HTML file” with “missing destination.” A PDF, valid redirect, or runtime route is a legitimate destination. Keep runtime-unknown results visible for agent review, distinct from a clean pass.

Prevented outcome: an emitted internal navigation link reaches a nonexistent destination. Valid variations: relative or same-origin absolute links, supported base/trailing-slash forms, downloadable files, and redirects with valid terminal targets. Record these beside the gate, without a new statement-format checker, per `issues/chart/agent-latitude/forks/check-retirement.md:32`.

## F1. Current coverage is narrower than emitted-anchor closure

Paths in this section are relative to `.claude/skills/`.

| Owner | Actual coverage | Gap for #201 |
|---|---|---|
| `dev-build-astro/scripts/verify-nav-closure.js:117-165` | Navigation-spec targets against built routes, plus indexable-page residency or explicit orphan intent. Missing spec returns success at 120-122. | Does not extract anchors from rendered pages. |
| `dev-build-astro/scripts/lib/navigation/index.js:60-99` | Logo, desktop links/CTAs, dropdown and mega-menu entries, footer columns. | Breadcrumb/body links and unrecorded footer links escape it. |
| `dev-build-astro/verification-gates.json:69-74` | Sitemap shape/parity and canonical, og:url, twitter:url equality against the build URL policy. | Metadata coverage is not body-link coverage. Keep its ownership. |
| `test-verify/subroutines/verify/nav-render-coverage.md:43-56` | Typed navigation panel census with sampled nested labels/hrefs in HTML. | Presence proof, not target resolution. |
| `test-verify/subroutines/verify/finished-site-review.md:67` | Captures build-record routes and rendered action inventories with hrefs. | Supplies review evidence, not an automatic all-target resolver. |
| `test-verify/subroutines/verify/redirect-continuity.md:38-49` | Old crawled-200 inventory vs approved redirect map and built redirects, including terminal-target checks. | Does not discover every new emitted link. |
| `dev-build-emdash/verification-gates.json:83-98,168-181` | Reuses nav closure over crawled output and checks sitemap shape. | Same spec-only link boundary. |

Other checks exist, but do not close the general build gap:
- `dev-build-astro/subroutines/phases/build-mockup.md:77` fetches transformed mockup HTML and covered local references under a prefix. Its implementation throws on unsuccessful fetches (`scripts/lib/mockup-prefix/index.js:766-783`). This is a mockup workflow, expressly outside the registered development hook gate, not the production-wide guarantee requested here.
- `test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:94,106,125-135,183` covers crawl findings for canonical/sitemap failures, link gaps, redirected links and broken redirect terminals. It depends on crawl evidence and the invoked SEO workflow.
- `cast-draft-changelog/SKILL.md:116` validates links cited in a changelog against changed page files, not site anchors.

## F2. “Not in dist” has legitimate cases

**Static Astro and ecommerce.** The ecommerce blueprint names product taxonomy and commerce pages, but does not establish that Shopify owns their public routes (`.claude/workspaces/website/blueprints/ecommerce-website.md:708-718`). Normal template families emit concrete routes through `getStaticPaths` (`dev-build-astro/subroutines/phases/page-assembly.md:240-256`). Headless Shopify data does not exempt a local product URL from existence checks. No general Shopify runtime exemption is evidenced in the inspected blueprint. The Face Med architecture is reported by intake only (`INTAKE.md:23-24`).

**EmDash and retained SSR.** EmDash deliberately runs server rendering on Workers, with per-request entry pages, unknown-slug 404s and runtime sitemap generation (`dev-build-astro/libraries/emdash-runtime-guide.md:7,24-35`). Conversion preserves site-owned SSR families and explicitly classifies products/categories as static storefront families (`dev-build-emdash/subroutines/convert.md:94`). It publishes a crawl output and passes that exact `built_root` to gates (`:128-132`). Use this snapshot where available. An uncrawled runtime URL needs runtime evidence, not a guessed HTML filename. A matching `[slug]` route alone proves no particular product exists.

**Redirects.** Read the actual emitted `_redirects` and the existing approved-map/continuity result where that extension applies. EmDash additionally owns a Worker redirect matcher (`dev-build-astro/libraries/emdash-runtime-guide.md:17,45`), so `_redirects` alone is insufficient. Resolve rule precedence and follow targets with loop detection. A matching redirect source does not prove its destination works. An intentional 410 may satisfy migration policy but remains a broken destination for an active site link.

**URL policy.** Reuse the existing build-origin `site`, `base`, `format`, `trailing_slash` values (`dev-build-astro/verification-gates.json:74`) and actual served output mapping. Resolve relative links using document URL and HTML base semantics. Preserve case and meaningful encodings. Strip query/fragment only for static file existence, not for query-sensitive runtime evidence. Do not blindly accept both `/x.html` and `/x/` because one happens to exist.

External primary evidence, accessed 2026-10-16: [Astro routing](https://docs.astro.build/en/guides/routing/) distinguishes generated `getStaticPaths` pages from on-demand routes and documents redirect output as HTML meta refresh or adapter host configuration. Therefore read resolved build output/adapter routing, not a regex over `astro.config` source. No blanket redirects-as-pages or SSR-prefix allowlist.

## D2. Scope and severity

1. **A1: Enumerate once.** Walk the current bound build root, reconcile required page identities with produced pages, and fail missing/unreadable expected output. Include emitted pages absent from the planned inventory. Zero links on a legitimate document is valid. Zero documents when pages were expected is not. This applies `issues/chart/agent-latitude/forks/file-shapes.md:51` without creating another inventory to maintain.
2. **A2: Resolve once per target.** Parse HTML, collect source document and href for diagnostics, deduplicate target work, and resolve relative, root-relative and same-origin absolute HTTP(S) URLs. Accept existing non-HTML files. Classify external URLs and non-navigation schemes without network validation in this gate. Check the page portion of fragment links. Fragment-ID semantics and client-side actions remain outside this missing-page fork.
3. **A3: Separate facts.** Emit resolved, broken, and unresolved-runtime results with source evidence and counts. Block missing static targets, redirect loops or missing terminals, and invalid required build inputs. Report unavailable runtime evidence, external availability and redirect-cleanup suggestions to the verifying agent. A timeout is not proof of a 404, and unresolved is not verified.
4. **A4: Use existing review.** Agents may resolve uncertainty using the actual runtime/adapter and review evidence. Unsupported serving semantics need an explicit review disposition before claiming complete verification, not a silent skip or a new universal allowlist. Do not automatically block all sites merely because one runtime feature is unsupported. Once a target is proven broken, fix the link/page/redirect before completion.

Run after final output exists and before its deployment consumer, consistent with `issues/chart/shared-contracts/forks/systemic-structure.md:29`. Do not impose output existence at admission before the build runs. Let test-verify consume the result for the same build rather than perform another identical full scan.

The new resolver should replace the dangling-target portion of nav closure once equivalent navigation cases pass. Retain its separate page-residency judgment and navigation-render checks. Otherwise a valid runtime/redirect target could pass the new check and still fail the old built-file-only check (`verify-nav-closure.js:162-165`). Do not broaden this into retirement of unrelated gates.

## O1. Recommended implementation and costs

A small HTML traversal plus existing URL/build/redirect owners is the preferred fit. Reuse parsers and resolved outputs already owned here, not a second source of truth. Scan cost is proportional to emitted HTML plus unique targets. The main risk is duplicating hosting semantics, so unsupported runtime behavior is reported rather than guessed. Include outcome cases for the reported breadcrumb failure, valid redirect, same-origin absolute URL under a base, supported slash form, PDF, known SSR route returning 404, missing expected output and legitimate zero-anchor HTML.

## O2. Real alternative: a served-build link checker

Run an established checker against the actual preview runtime, seeded with every known emitted/crawled document rather than only `/`. This handles server routes and redirect behavior more directly. It adds startup/request cost, runtime-data dependence and potential soft-404 success. A generic static file server is not evidence of Worker behavior. Client-only links still require rendered DOM discovery. This is preferable for runtime-heavy builds, but making every static build perform a remote crawl would add avoidable noise and latency.

[Lychee's maintained README](https://github.com/lycheeverse/lychee), accessed 2026-10-16, documents HTML input, offline local-file checks, `--root-dir` for absolute local paths, `--index-files`, extension fallback, input enumeration and ignored-file controls. It is a credible static-checking tool, not a drop-in Astro/Workers router. Its extension fallback can accept a path the host will not serve. Its default ignored-file behavior also needs deliberate handling for ignored build directories. Prove route-policy equivalence before adopting it as a blocker. No new dependency is justified solely by the tool name.

Report-only for every broken link is a weaker alternative: cheap to introduce but preserves the mechanism that let the breadcrumb defect survive. Conversely, unconditional file-existence blocking rejects valid runtime sites. The split above keeps objective defects blocking and contextual judgments with agents.

## F3. Existing work and remaining boundary

- `issues/closed/website-verify-gates/ISSUE.md:3-13` covers render/meta coverage, script firing and related blind/noisy gates, not emitted-link closure. Reuse its gate infrastructure rather than reopen all verification.
- `issues/closed/redirect-crawl-input/write-destination-inputs/brief.md:4-12` fixes admission of paths about to be written. It did not introduce a new link census.
- `issues/chart/redirect-inventory/CHART.md:3-15` owns crawl inventory handling and approved-profile uncertainty. Reuse its inventory when present. Do not make a static anchor scan depend on completing that chart.
- `issues/chart/seo-crawl-exports/CHART.md:3-15` owns SEO export completeness. The proposed local build check neither replaces that crawl nor needs its entire export tier.

Remaining implementation question: which currently supported deployment route models can the existing output readers resolve exactly? Inspect the selected site's build and adapter evidence before choosing offline resolution versus runtime requests. Do not ask operators to maintain an exception list. Card tap areas, remote-image optimization and first-screen layout stay outside this fork.
