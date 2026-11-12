# Opening map, chart link-final-url, slot C

You are slot C, a consultant to the chart door (slot A, hc terminal t3k) in /home/ivan/Work/infra/tamdoma/framework. Think like a systems thinker: find the mechanism that lets an internal link point at a URL that is not the exact final URL the platform serves, so the link answers with a redirect after go-live. Two reports show it on two lanes: (1) satellites (#593): a body link `/contact/` passes assembly, audit, rendered review and deploy readiness, then deploy url-smoke halts `URL_SMOKE_FAILED` on a 307 because Workers `html_handling: "drop-trailing-slash"` redirects it, after the Worker is live; (2) websites (#600): the dev-build-astro post-build href-gate accepts a link that reaches a built page through a `_redirects` chain. Do not stop at the reported lines. The session prefers fixing the producer so the bad output cannot be made, and counts removing a mask in an existing check (a normalizer that hides the mismatch, an acceptance by design) as a change to what blocks (signposts 4a); it prefers the fix that leaves fewer parts and merges duplicated logic into one shared part (1a, 3a); for an internal fact one named record wins and every other place derives from it (7a); built networks get fixes forward through an existing path, no live migration (6a).

## Inputs

- Intake (operator words and reports #593, #600, verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-final-url/INTAKE.md
- The session's direction (signposts, A's picks, needs rows): /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-final-url/forks/signposts.md, sections "## Taken" and "## Needs". Row N4 (changes to what blocks) is pending; its link-final-url item reads "the producers write the exact final route; the masks in the satellite audit normalizer (#593) and the website href-gate redirect acceptance (#600) are removed". No live or paid call is approved.
- Live surfaces to inspect at HEAD 84e53c1e11 (both reports cite vendored consumer copies, so re-check each claim):
  - Satellite lane: .claude/skills/write-satellite-content/scripts/assemble-page.ts (url_path normalization, body link handling, link injection), .claude/skills/write-network-link-plan/ and the arch-plan-satellite-network link producer (where internal targets come from), .claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts (normalizedRoutePath and its callers), .claude/skills/dev-render-satellite/ (renderers, scripts/render-page.ts, site-dist.ts: how hrefs and canonicals are emitted), the rendered-review batch (.claude/skills/test-rendered-satellite-batch/), .claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts and readiness checks, .claude/skills/_shared/libraries/cf-workers-deploy/index.ts (html_handling), .claude/skills/_shared/libraries/file-route/ (route helpers), git log on these (closed #193)
  - Website lane: .claude/skills/dev-build-astro/scripts/verify-href-gate.js (followRedirect and the redirect acceptance), subroutines/phases/post-build-gate.md, verification-gates.json, kit/pattern-astro-config-template.mjs and kit/pattern-page-url.test.ts (trailingSlash, build.format), scripts/verify-nav-closure.js, scripts/fixtures/href-gate/, .claude/skills/dev-build-redirects/ (_redirects generation), the redirect-continuity redirect-rebuild phase in the website blueprint, how write-content and dev-build-astro produce internal hrefs (content JSON, components), git log (closed #201)
  - Who owns "the final URL" today on each lane: the record every producer should derive from (sitemap, route list, IA, build-published manifest).
- Consumer repos named in the reports (younger-you-aesthetics, buffalo-exterminators) are not on this machine; use framework fixtures and tests.
- Official references, with the date read: Cloudflare Workers static assets html_handling (auto-trailing-slash, force-trailing-slash, drop-trailing-slash, none), Cloudflare Pages/Workers _redirects, Astro trailingSlash and build.format, Google site-move and internal-link guidance.
- Related chart in this session: redirect-continuity (/home/ivan/Work/infra/tamdoma/framework/issues/chart/redirect-continuity/INTAKE.md, reports #598, #599, #601) owns redirect inventory and maps; do not take its scope, but name any overlap.
- Locks: none yet in this chart. The operator decides every change to what blocks (needs row N4). Never read .env files or token values (operator instruction, whole session).

Do not read other slots' map files.

## Return

A territory map, under 100 lines:
1. Verified at HEAD: each report claim still true or not, with file and function.
2. The underlying mechanism(s), in two or three sentences each. Is there one shared cause across both lanes (no single record of the final URL that producers and checks derive from)?
3. Material forks: each a question whose answer changes the outcome, with options, what each could break or invite later, and your pick with reason. Include: fix at the producer (normalize hrefs to the canonical form) versus refuse, where the one rule lives, what to do with the two masks, and whether any redirected internal link is legitimate (vanity paths, external redirects).
4. Practitioner questions and pitfalls over the work's lifetime (query strings and fragments, root path, file-like paths such as /sitemap.xml and assets, case, encoded characters, absolute self-links to the own domain, html_handling changes, built networks), with sources: tier, URL or path, date read.
5. Proposed split: leaves, each an independently checkable outcome, with real dependencies only.
6. Outside operations the leaves would name, and the smallest real observation that proves each (recorded real replies or local wrangler/miniflare behavior first, then free unauthenticated GETs).
7. Anything redundant that can go with the fix (duplicate route normalizers, masks, late-only checks).

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

## Report

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-final-url/slots/map-C.md, then run:

hc send t3k "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/link-final-url/slots/map-C.md"
