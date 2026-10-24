# Fork notes brief: page-structure-rules (slot C)

You are consultant slot C for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-structure/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-structure/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (#343, #346, #348 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-structure/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main fe67110ec): .claude/skills/dev-render-satellite/scripts/render-page.ts (`heroModule`, `renderPage`, `render404`, `parseBodyBlocks`, `headingSlug`, `breadcrumbs`), render-sites.ts (`RENDERER_VERSION`), freeze-renderer.ts, photo-targets.ts and photo-image.ts (photo targets resolve against body section ids); .claude/skills/write-satellite-content/subroutines/targeted/page-kind-*.md; .claude/skills/write-satellite-content/scripts/assemble-page.ts and verify-network.ts (`authoredClientLinkFindings`); .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts and test/fixtures (page-kind-anatomies.example.json, bodies/); .claude/skills/test-audit-satellite-network/scripts/audit-core.ts (`firstRankedListItem`, `checkLinkPayload`); .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts; .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md.
- Locks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-titles/CHART.md (Forks taken, Off route); renderer pinning: fixes reach pinned sites only through an approved upgrade.

## Fork

Q1. Who owns each satellite page's one h1, and what happens to a body that still carries a top-level `# ` heading (new writes, already built sites on a pinned renderer, consumers carrying the local renderer 1.8.7 patch that moves the body h1 into the hero)? Options seen so far: (a) the renderer owns it from the sitemap title as today; templates stop asking for an H1; one exported body-h1 detector is used by `assemble-page.ts` (content-phase repair finding) and by `renderPage` (halt naming the page); pinned sites stay untouched and an upgraded site with old bodies halts loudly; (b) the body owns it: the renderer moves the body's first `# ` into the hero (the consumer patch); (c) the renderer silently strips or demotes a body h1; (d) any of these plus an h1-count check in the network audit.

Q2. How do the content phase and the network-build audit agree on where the ranked list of a `topn_list` page is? Options seen so far: (a) keep the heading-located list: the template states that the ranked-list h2 heading ends in the words "ranked list", one predicate in a shared module is used by the audit's `firstRankedListItem` and by a new `assemble-page.ts` check that the planned rank page's ranked-list section exists and its first numbered item holds the client link, as a content-phase repair finding; (b) find the list by structure (the body's first numbered list) in both places, with no heading dependency.

Q3. How do writers stop printing template section ids ("Hero", "Services summary", "CTA", "Footer", `## h2-sections`) as visible headings? Options seen so far: (a) remove the section ids from the writer-facing page-kind templates and describe each section's purpose in words, plus one line that every `##` heading is written for the reader; (b) keep the ids and add "these are planning names, never print them"; (c) keep the ids and add an `assemble-page.ts` finding when a heading's slug equals one of the page kind's section ids, read from the template.

Q4. How does the 404 page show its message once on hero variants that print a lede? Options seen so far: (a) the 404 hero prints no lede, the body keeps the message and return link (what `hero-plain` already shows); (b) the body keeps only the return link and the hero lede carries the message; (c) drop repeated text when lede and first paragraph are equal.

## Task

Write blind notes per question (Q1-Q4) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say: whether any code consumes the template section ids at runtime; whether the thank_you page or any other page shows the 404 duplicate shape by construction; how a renderer change is released (frozen version) and whether two parallel leaves touching the renderer would collide; how each done-criterion would be proven with the repo's existing tests and fixtures; and whether anything needs a live or outside call. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-page-structure/slots/page-structure-rules-C.md
