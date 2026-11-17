# 2026-09-29 — 404 body duplicated in hero lede

Case: chrome-copy leaf, `render-page.ts` `render404`. The `not_found.body`
string from chrome.json feeds the hero lede (`hero-lede` variant prints the
page's metaDescription-like body under the heading) and is also prepended to
`bodyMarkdown`, so the sentence renders twice on the 404 page.

Evidence: rendered fixture output in `chrome-copy-e2e` shows the same
"Missing page copy for site-1." string in the `<p class="lede">` and again as
the first `<p class="text-role-body">` paragraph.

Learning: when one authored field feeds two visible slots, either give the
template a distinct lede field or accept and document the duplication; a
halved sentence budget in the copy contract is the cheap fix.

Applied 2026-11-17 by e3cef45a3f: retired the pooled render path (render404); site-package-render.ts renders the 404 body once
