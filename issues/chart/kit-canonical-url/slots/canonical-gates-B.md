# Canonical gates — slot B

Make the existing post-build checks reject the URL mismatch, then strengthen the 404 check. Keep explicit canonicals subject to the same route rule. The shared derivation and noindex suppression are already decided; this round settles enforcement, not whether to reopen those changes. No code or client build was changed.

Paths below are relative to `.claude/skills/dev-build-astro/` unless stated otherwise. All research was read **2026-09-29**.

## 1. Does the build get a gate for all three page URLs?

Yes. The destination already requires a failing gate; the remaining choice is where it lives. `scripts/verify-sitemap.js:35` compares normalized route names, while `verification-gates.json:69` registers that checker as blocking, so it is the natural owner of sitemap-to-page consistency.

**Research: operator tier · `issues/chart/kit-canonical-url/INTAKE.md:29` ·** The reported build passed its checks despite wrong canonicals. Template correctness alone is insufficient, which supports checking rendered HTML.

**Research: better-than-training tier · `scripts/verify-sitemap.js:62`, `:83`, `:86`; `scripts/sitemap-slice.js:7` ·** The checker handles flat and split sitemaps but never checks the URL tags. Its normalization removes `.html` and trailing slashes. That normalization must not be used to decide whether the emitted URLs are correct: it would erase the exact defect being checked.

- **1a (recommended): Extend the blocking `sitemap-shape` gate.** Read each indexable built page's actual head and require exactly one nonempty canonical, `og:url` and `twitter:url`, each equal to that page's clean, absolute sitemap URL. Fail on missing tags, duplicates, malformed/relative URLs, wrong origin/base/path, query/hash or generated-file suffix. Preserve existing sitemap coverage and noindex exclusion checks. One owner avoids two competing sitemap readers.
- **1b: Add a separate blocking `canonical-sitemap` gate.** Reuse sitemap discovery and HTML parsing, but report URL-tag failures separately. This gives a clearer gate name at the cost of another registered check and traversal. It must cover the same routes and both sitemap shapes.

**Mechanism:** Update `scripts/verify-sitemap.js`, its fixtures and `verification-gates.json:74` for 1a, or register the new script for 1b. Update the post-build invocation contract at `subroutines/phases/verification-gates.md:240` and `:292`. Use parsed head attributes, accepting the existing Twitter `name`/`property` authoring variants. The repository already uses `node-html-parser` in `.claude/skills/_shared/libraries/meta-slice/index.js:3`; do not count tag-shaped text in comments or scripts as metadata.

**Pitfalls:** Compare decoded HTML/XML attribute values, not source quote style, attribute order or whitespace. Do not normalize away path differences in observed URLs. Match sitemap entries to independently identified built routes, not to the canonical being tested, and reject a dirty sitemap URL even if all three tags repeat it. Derive site/base from the build's configuration, never from an untrusted tag. Existing framework gates run after compilation: this blocks workflow completion, but does not automatically change the exit code of a standalone `astro build` command.

## 2. Does `verify-404.js` require noindex and absence of all three URLs?

Yes. Today a nonempty `dist/404.html` without a refresh redirect passes, even if it has no robots directive and declares itself canonical (`scripts/verify-404.js:12`).

**Research: better-than-training tier · `scripts/verify-404.js:20`, `:26`, `:35`; `scripts/sitemap-slice.js:19` ·** The 404 checker lacks SEO assertions, and sitemap coverage skips `/404` outright. An indexable-page gate therefore cannot substitute for a dedicated 404 assertion.

**Research: better-than-training tier · [Google noindex documentation](https://developers.google.com/search/docs/crawling-indexing/block-indexing) ·** A robots noindex directive controls search indexing. It does not establish that the deployed server returns HTTP 404. This keeps the proposed local-artifact check separate from remote response verification.

- **2a (recommended): Extend `verify-404.js`.** Keep its file/nonempty/no-refresh checks. Require a head robots directive containing the actual `noindex` token and zero canonical, `og:url` and `twitter:url` tags, even empty ones. Update the existing blocking gate description and fixtures.
- **2b: Put those SEO assertions in the new URL gate instead.** Keep `verify-404.js` structural only, but explicitly check 404 there even though it is outside sitemap parity. This works, but splits ownership of the 404 contract.

**Pitfalls:** Accept `noindex, follow` and case/spacing variations. Do not accept a substring such as `not-noindex`, a comment, or a body example. Test each leaked tag separately, missing noindex, and the valid case. Suppression follows the taken lock; this is not a claim that social URL tags are universally forbidden on every noindex page. Satellite renderer residue remains off route.

## 3. May an explicit canonical differ from the page's own route?

I recommend no under this chart's destination. The optional `canonicalUrl` prop exists (`kit/pattern-layout-template.astro:24`), but an override must not become an escape from the gate.

**Research: operator tier · `issues/chart/kit-canonical-url/slots/canonical-gates-prompt.md`, Destination and Carries ·** The destination requires equality to the page's clean sitemap route. An exception would change that promise.

**Research: better-than-training tier · [Google canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) ·** Pointing a duplicate page at another canonical is legitimate SEO, but Google also advises keeping sitemap and canonical signals consistent. Therefore “different canonicals are always invalid” would be wrong; the restriction is this kit's selected contract.

- **3a (recommended): Keep the prop, enforce equality.** An omitted prop uses the shared helper. A supplied value passes only when it equals the page's own expected absolute URL, and all three tags agree. A differing value fails with expected and actual values. On noindex pages, suppression wins regardless of the prop.
- **3b: Permit intentional duplicate-page overrides.** This reopens the destination and sitemap-parity policy: duplicate source pages normally should not also be advertised as canonical sitemap entries. Before implementation, settle how an explicit duplicate declaration changes sitemap inclusion and expected social URLs. Do not let the presence of a prop silently bypass validation.

**Pitfalls:** Do not silently replace a wrong explicit value with the derived one; surface the disagreement. Do not globally ban every `.html` suffix: a real logical route may contain one, distinct from Astro's additional build suffix. Exact route equality resolves that distinction. Q3 must settle before the gate's acceptance fixtures are final.

## 4. Does the SEO library example follow the layout's noindex contract?

Yes, already locked. The example currently has no `noIndex` prop and unconditionally emits all three URL tags (`libraries/seo-structured-data.md:16`, `:44`, `:48`, `:59`). The choice is how to teach the settled contract without keeping a contradictory example.

**Research: operator tier · `canonical-gates-prompt.md`, Carries ·** The operator's derivation decision explicitly covers the layout, SEO library and test fixture, including shared suppression. This is a restatement, not a fresh yes/no permission request.

**Research: better-than-training tier · `kit/pattern-layout-template.astro:26`, `:53`, `:78`, `:84` ·** The layout already implements robots noindex and suppression for its existing URL tags. The example must now use that behavior and the selected shared URL helper.

- **4a (recommended): Update the complete example.** Add `noIndex`, emit robots noindex when true, and suppress canonical/OG/Twitter URLs together. Use the shared helper for the default. Keep the example's unrelated article metadata intact. Include it and the navigation fixture in regression coverage.
- **4b: Replace the duplicate URL-tag example with a reference to the canonical layout contract.** This removes a second implementation to drift, but makes the SEO example less standalone. Any remaining example that emits these tags still follows the lock.

**Pitfalls:** Do not enforce matching source text. Render indexable and noindex cases and inspect their behavior. A layout check alone cannot prove that a separate example or copied fixture follows the contract.

## Challenge check

The main risk is a checker that repeats the generator's mistake. Expected values must come from clean route/site evidence and frozen expected cases, not by applying the same helper to both sides. Cover root, nested and dynamic pages, configured base, encoded paths, missing/duplicate tags, wrong host, query/hash, split sitemaps and noindex pages. The existing finalizer's route reader collapses nested `index.html` (`kit/pattern-sitemap-finalizer.cjs:65`), so its mapping needs scrutiny for the file-format edge case identified in the previous round. Do not silently inherit that ambiguity.

Recommendation: **1a 2a 3a 4a**. No build or tests were run during this read-only round.

## Other material forks or fog

- **Gate entry point:** Does “build fails” mean the framework's existing post-build workflow blocks, or must direct consumer `astro build` also exit nonzero? The latter needs an additional consumer hook/script integration, not just registration in `verification-gates.json`.
- **Noindex pages beyond 404:** The lock suppresses all three URLs on every noindex page. Specify whether the URL gate checks their absence across all built noindex pages as well as the dedicated 404 assertion. I recommend that coverage so Q4 is enforced in output.
- **Origin/base and route evidence:** Agree the build-time site/base input and artifact-to-route mapping used by the checker, including a base-root index and legitimate `/section/index` route. Existing normalization is not proof of clean-route identity.

The already-listed client rebuild fork remains unanswered.
