# Design: renderer-page-structure

## Binding decisions, verbatim

From [page-structure-rules](../../../chart/satellite-page-structure/forks/page-structure-rules.md) Taken, A's pick under autopilot, 2026-10-21:

- Q1 (a): the renderer owns the one h1 from the planned title. The five templates stop asking for an H1. One pure body-h1 detector module (markdown-it `heading_open` tag `h1`, so setext and nested h1s count and code fences do not; no file reads at import, so the frozen bundle stays self-contained) is used by `assemble-page.ts` as a repair finding under an existing finding kind and by the renderer at render start, which halts once listing every page whose body has an h1. Pinned sites keep their frozen renderer; an approved upgrade over old bodies halts until those bodies are repaired through the existing assembly, anchor-hash and photo-gate chain. The consumer's local 1.8.7 patch is superseded on upgrade, with no compatibility path. No network-audit h1 count. Reason: deleting the second title channel at both gates makes two h1s impossible for new writes and loud for old bodies. Rejected: (b) body owns it, a second title source that breaks the satellite-page-titles locks; (c) strip or demote, a silent fallback that shifts photo targets and section ids; (d) audit h1 count, which runs as current source and would fail pinned sites, or duplicates the halt. Dissent: none.
- Q4 (a): on `not_found` the hero prints no lede on every variant; the body keeps the message and return link; `metaDescription` stays for meta and og tags. Reason: one visible copy with one condition. Rejected: (b) message lost on `hero-plain`; (c) generic text comparison. Dissent: none.

Exclusions: the detector module is body-h1-detector's; template edits, the assembly finding and recordings are writer-page-headings'; Q2 (ranked list) is ranked-list-rule's; Q3 (section ids) is writer-page-headings'. No network-audit h1 count (Q1 rejected d).

Carried locks: satellite-page-titles fixes the hero h1 text from the recorded `display_title`; this leaf changes the h1 count, never its text. Renderer pinning (satellite-network-simplify Q16): renderer fixes reach pinned sites only through an approved `renderer_upgrade`.

Off route for this leaf: thank_you and normal pages have no meta/body duplicate by construction; repairing already-built consumer bodies is consumer work.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Interpretation for this leaf: proofs run through the renderer's own tests at the real boundary (`renderSiteDist` over fixture site inputs and the rendered HTML), not unit tests of private helpers. The halt is a consequential negative and is a done-criterion; the 404 change is shown on all four variants. No model or outside call. The byte-identical criterion for older versions uses the existing recorded expectations (`record-expectations.ts`), not a new runner. Counting `<h1>` is scoped to `<body>`, because meta tags legitimately repeat text.

## Leaf architecture

- Owned surfaces: `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`renderSiteDist`, the halt after `collectSources` and before the prepare branch and the dist `rmSync`), `render-page.ts` (`heroModule`, `render404`), `render-sites.ts` (`RENDERER_VERSION`), the new frozen version directory written by `freeze-renderer.ts`, recorded expectations, and dev-render-satellite tests and fixtures.
- Literal interfaces: the halt uses the existing `halt(siteId, code, message)` path (`SiteRenderHalt`), with a new code; Open for the plan: the code name (suggested `BODY_H1_PRESENT`) and whether `run-sites.ts`/`render-sites.ts` halt listings need the code added anywhere they enumerate codes. The message lists each page as `<url_path> body line <n>: <text>` (line within the body after frontmatter, as `collectSources` passes it) and ends with the repair route.
- 404: `heroModule` receives the `PageSource`; the lede is omitted when `source.pageKind === 'not_found'`, on all variants including `hero-split` and the background-wrapped text. `render404` keeps `metaDescription: notFound.body` for the head tags.
- Changed precondition and its consumers: after this change every page source rendered at the new version must have no body h1. Consumers relying on fixture bodies at the current version: bodies actually rendered through `renderSiteDist` at the new version, that is dev-render-satellite's own tests and the `SiteInputs` used by `record-expectations.ts`. Excluded: recorded-dist fixtures such as those copied by `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`copyRecorded` of 04-content and 07-build, only stamping `RENDERER_VERSION`), whose input and dist hashes must stay unchanged (C). Open for the plan: inventory the rendered fixture bodies that carry an h1 and remove their h1 lines in this leaf; recorded model output is excluded (writer-page-headings re-records the spine's satellite-write recording; the spine renders no satellite page, checked in `.claude/hooks/tests/client-voice-spine.test.ts`). If a rendered fixture turns out to be recorded model output, the leaf stops as an operator blocker rather than hand-patching it.
- Photo targets: `parseBodyBlocks` indexes and `photo-targets.ts` targets are unchanged because the renderer strips nothing.
- Freeze collision: `freeze-renderer.ts` refuses an existing version; other open renderer leaves (satellite-visual-design) also freeze. The later merger refreezes at rebase under the next version (precedent in those leaves' designs, commit f4c0e6ac5).
- Detector import: `findBodyH1s` and `SATELLITE_MARKDOWN_OPTIONS` from body-h1-detector's module; `createMarkdown` constructs its instance from that constant (A,C).
