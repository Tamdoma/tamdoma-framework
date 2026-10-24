# Merged notes: page-structure-rules

Main aa152acfc (B), de47ddc0e (C), fe67110ec (A), 2026-10-21. Blind notes: [B](page-structure-rules-B.md), [C](page-structure-rules-C.md).

## Q1 h1 owner

- (a) renderer owns the h1 from the planned title; templates stop asking for an H1; one token-based body-h1 detector shared by `assemble-page.ts` (repair finding) and `renderPage` (halt) (A,B,C). Reason: the title is already one planned chain (sitemap `display_title` -> brief `title` -> frontmatter -> hero h1, `<title>`, og:title, breadcrumbs) (B,C); a body `# ` is a second unplanned channel (C). Cost: five templates, one detector, one renderer freeze, recorded fixtures fixed (A,B,C).
- (b) rejected (A,B,C): second title source, two titles on one page, breaks satellite-page-titles locks.
- (c) rejected (A,B,C): hides invalid content; strip shifts `parseBodyBlocks` indexes and photo `<index>:before|after` targets, demote renames section ids (C).
- (d) rejected (B,C): `audit-core.ts` is current source, not frozen, so an ungated h1 count would fail pinned sites on rebuild; gated it duplicates the renderer halt (C). Prove one h1 in renderer tests (B).
- Evidence: `render-page.ts` `heroModule`, `createMarkdown`; `site-dist.ts` `collectSources`; `prepare-briefs.ts` + `assemble-page.ts` title chain; five templates ask for H1 (A,B,C); satellite-page-titles Forks taken and Off route (B,C); #343 (A,B,C); `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/*` all start with `# ` (C).
- Pitfalls: regex misses setext/nested h1 and fires in code fences -> markdown-it `heading_open` tag `h1` (B,C). Detector home -> one small pure module both import, no file reads at import, so the frozen bundle stays self-contained (C). One halt per page on a legacy upgrade -> check all collected sources at render start and halt once listing every page (C). Repairing old bodies changes hashes, indexes and photo targets -> repair runs the existing assembly, anchor-hash and photo-gate chain, never HTML edits (B,C). Consumer's local "1.8.7" names different code than the framework's frozen 1.8.7 -> consumer treats its patch as superseded on upgrade; framework cannot detect it (C). Recorded bodies fail the new finding -> leaf strips their `# ` lines and refreshes recorded pages (C).
- Open: consumer migration of already-written bodies is consumer work, off route per satellite-page-titles (B,C).

## Q2 ranked list

- (a) keep heading-located list; template states the ranked-list h2 ends in "ranked list"; one shared pure predicate; assembly checks after `injectClientLink` that the ranked-list section's first numbered item holds the planned client link (A,B,C). Cost: helper, assembly check, template line, paired fixtures (A,B,C).
- (b) rejected (A,B,C): breadcrumbs render an `<ol>` inside `<main>` before the body (`breadcrumbs`) and intro/methodology may number steps (B,C); audit is current source so a semantic change hits pinned sites at once (C).
- Evidence: `audit-core.ts` `firstRankedListItem`, `checkLinkPayload` (A,B,C); `verify-network.ts` `authoredClientLinkFindings` counts links, not position (A,B,C); `content-weaver-contract.ts` `rankItems` treats any `^\d+\.` line as a rank item, no section (C); `one-client-link-e2e-runner.ts` holds a third finder with exact `ranked-list` text (A,C); #348.
- Pitfalls: predicate alone does not make traversal equal -> share predicate and test both sides on the same scenarios (numbered intro, h3 between heading and list, intervening h2, nested list, missing list, client in item 2) (B); markdown side uses a markdown-it token walk mirroring the DOM walk, not `rankItems` (C). Check before injection sees the sentinel -> check the injected body (C). Double report when assembly already refused the link -> run only when a client link was injected (C). Scope -> gate on `topn_list` and `planned_topn_slug` (B,C). New finding kind with no repair route -> emit under existing `links` kind (C). E2E runner copy -> replace with the shared predicate (C).
- Open: writing rule for all topn pages, gate only on the planned rank page (B). Second check in verify-network (C, unasked); A: no, assembly always reruns after any body edit, a second copy is drift.

## Q3 section ids

- (a) remove ids from writer-facing templates; describe parts by purpose; one line that every `##` heading is for the reader (A,B,C). Reason: the ids are the copy source; the framework's own fixtures and helper write `## <id>` (B,C). Cost: all 15 templates, contract test and fixture bodies rewritten (A,B,C).
- (b) rejected (A,B,C): copying cue stays beside a negative instruction.
- (c) rejected (A,B,C): no runtime source of ids besides prose and a test fixture; false positives on real headings ("Verdict", "Next steps"); misses "Call to action"; conflicts with Q2's "Ranked list" (B,C).
- Evidence: no runtime consumer of `required_sections`, `optional_sections`, `body_link_host` (A,B,C); photo catalog comes from written h2s via `parseBodyBlocks` (A,B,C); `content-weaver-contract.test.ts` lockstep and recorded-body tests require literal ids (B,C).
- Pitfalls: some parts are not headings: home `hero` is opening prose under the h1, `footer` is renderer chrome -> each template marks a part as heading plus prose, prose only, or write nothing (C); B keeps the footer part's current content obligation and defers removing it. Host placement named by id -> name the host part by purpose (C). Lockstep test deleted -> replace with a check that fixture bodies carry no heading slugging to an anatomy id, `ranked-list` exempt (C); B: replace exact-name assertions with functional examples; no fixture proves writer quality, rendered review judges it (B,C). Headings change photo section ids -> templates affect new writes only, where assembly precedes photo planning (C).
- Open: whether writers need `required_sections` at all (C).

## Q4 404

- (a) not_found hero prints no lede; body keeps message and return link; `metaDescription` kept for meta/og (A,B,C). Cost: one renderer condition, four-variant test (A,B,C).
- (b) rejected (A,B,C): message vanishes on `hero-plain`. (c) rejected (A,B,C): generic text comparison for one synthetic page; silently changes authored pages.
- Evidence: `render404` is the only synthetic `PageSource` (C); thank_you and normal pages take meta and body separately, no duplicate by construction (B,C); "404 page" test uses `toContain`, never counts (C).
- Pitfalls: count inside `<body>` only, meta/og hold the text legitimately (B,C); do not blank `metaDescription` (B,C); geometry tests keep passing without a 404 special case (C).

## Release and split

- Renderer release: bump `RENDERER_VERSION` (1.9.1), run `freeze-renderer.ts`, commit bundle and recorded expectations; freeze refuses an existing version; sites move only through approved `renderer_upgrade` (B,C).
- Q1 renderer half and Q4 must share one renderer leaf or be ordered; parallel freezes collide (B,C). Q1 template edits and Q3 hit the same templates: one leaf or ordered (C).
- No live or outside call needed (A,B,C).

## Where slots differ

- Home footer part: C marks it write nothing (renderer-owned chrome); B keeps its current content obligation and defers.
- verify-network second check: C raises it; A declines.
